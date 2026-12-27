import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { CARD_PACKETS, PREVIEWS, getGateState, listPreviews, validateQueue } from './gate-core.js';
import { createReview } from './review.js';

const fixture = JSON.parse(readFileSync(new URL('./content.json', import.meta.url)));
const [a, b, c] = fixture.map((story) => story.id);
const records = (ids) => ids.map((id) => ({ ...fixture.find((story) => story.id === id) }));

function controlled() {
  const calls = [];
  const review = createReview({ load(ids, signal) {
    return new Promise((resolve, reject) => calls.push({ ids, signal, resolve, reject }));
  } });
  return { review, calls };
}

test('packet bytes, previews and nested fields stay frozen across tool calls', () => {
  function frozen(value) {
    if (typeof value !== 'object') return;
    assert.ok(Object.isFrozen(value));
    Object.values(value).forEach(frozen);
  }
  frozen(CARD_PACKETS);
  frozen(PREVIEWS);
  assert.throws(() => { listPreviews()[0].media.count = 0; }, TypeError);
  assert.throws(() => { PREVIEWS[0].interaction.liked = false; }, TypeError);
  assert.equal(getGateState().hiddenByGateCount, 1);
});

test('the static files match the five eligible records and load in choice order', async (t) => {
  const ids = PREVIEWS.map((p) => p.cardId);
  assert.deepEqual(ids, fixture.map((story) => story.id));
  assert.deepEqual(readdirSync(new URL('./stories/', import.meta.url)).sort(), ids.map((id) => id + '.json'));
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (path, { signal }) => {
    assert.ok(signal instanceof AbortSignal);
    paths.push(path);
    return new Response(readFileSync(new URL(path, import.meta.url)));
  });
  const review = createReview();
  review.propose([b, c]);
  await review.reveal();
  assert.deepEqual(paths, []);
  review.toggle(c);
  review.toggle(a);
  assert.deepEqual(paths, []);
  assert.deepEqual((await review.reveal()).stories, records([c, a]));
  await review.reveal();
  assert.deepEqual(paths, ['./stories/gate-03.json', './stories/gate-01.json']);
  review.clear();
  ids.forEach(review.toggle);
  assert.deepEqual((await review.reveal()).stories, fixture);
});

test('a failed file cancels the batch and the next reveal retries', async (t) => {
  let failed = false;
  let firstSignal;
  t.mock.method(globalThis, 'fetch', async (path, { signal }) => {
    firstSignal ??= signal;
    if (!failed && path.includes(b)) {
      failed = true;
      return new Response(null, { status: 503 });
    }
    return new Response(readFileSync(new URL(path, import.meta.url)));
  });
  const review = createReview();
  review.toggle(a);
  review.toggle(b);
  assert.ok((await review.reveal()).error);
  assert.ok(firstSignal.aborted);
  assert.deepEqual(review.snapshot().stories, []);
  assert.deepEqual((await review.reveal()).stories, records([a, b]));
});

test('invalid inputs leave the current selection, proposal and request intact', async () => {
  assert.throws(() => createReview({ load: null }), TypeError);
  const { review, calls } = controlled();
  review.toggle(a);
  review.propose([c]);
  const task = review.reveal();
  const before = review.snapshot();
  for (const id of [null, {}, [a], 0, undefined, '', 'gate-muted', 'gate-99']) {
    assert.throws(() => review.toggle(id));
    assert.throws(() => review.propose([id]));
  }
  for (const ids of [null, a, {}, [a, a], [a, , b], new Array(1), Array(6).fill(a)]) {
    assert.throws(() => review.propose(ids));
  }
  assert.throws(() => validateQueue([]));
  assert.deepEqual(review.snapshot(), before);
  assert.equal(calls[0].signal.aborted, false);
  calls[0].resolve(records([a]));
  await task;
});

test('proposal edits never select, fetch, cancel or change an opened story', async () => {
  const { review, calls } = controlled();
  const proposal = [c, a];
  review.propose(proposal);
  proposal.pop();
  assert.deepEqual(await review.reveal(), {
    proposed: [c, a], selected: [], stories: [], loading: false, error: '',
  });
  assert.equal(calls.length, 0);
  [a, b, a, a].forEach(review.toggle);
  const task = review.reveal();
  review.propose([c]);
  assert.strictEqual(review.reveal(), task);
  assert.equal(calls.length, 1);
  assert.deepEqual(calls[0].ids, [b, a]);
  assert.ok(Object.isFrozen(calls[0].ids));
  assert.equal(calls[0].signal.aborted, false);
  const result = records([b, a]);
  calls[0].resolve(result);
  const saved = await task;
  result[0].text = 'changed';
  review.propose([]);
  assert.deepEqual(review.snapshot(), { ...saved, proposed: [] });
  assert.deepEqual(saved.stories, records([b, a]));
  assert.deepEqual(saved.proposed, [c]);
  for (const value of [saved, saved.stories, ...saved.stories, saved.selected, saved.proposed]) {
    assert.ok(Object.isFrozen(value));
  }
  review.toggle(b);
  assert.deepEqual(review.snapshot().stories, []);
  assert.deepEqual(review.snapshot().selected, [a]);
});

test('late success and failure cannot replace a newer request for the same IDs', async () => {
  const { review, calls } = controlled();
  review.toggle(a);
  const first = review.reveal();
  review.toggle(a);
  assert.equal((await first).loading, false);
  assert.ok(calls[0].signal.aborted);
  review.toggle(a);
  const second = review.reveal();
  review.propose([b]);
  review.clear();
  assert.deepEqual(await second, createReview().snapshot());
  assert.ok(calls[1].signal.aborted);
  review.toggle(a);
  const third = review.reveal();
  calls[0].resolve(records([a]));
  await Promise.resolve();
  assert.equal(review.snapshot().loading, true);
  assert.deepEqual(review.snapshot().stories, []);
  calls[2].resolve(records([a]));
  const opened = await third;
  assert.deepEqual(opened.stories, records([a]));
  calls[1].reject(Error('late'));
  await Promise.resolve();
  assert.deepEqual(review.snapshot(), opened);
});

test('invalid batches commit nothing, keep both lists and allow retry', async () => {
  const [x, y, z] = fixture;
  for (const invalid of [
    undefined, {}, [], [x], [x, y, z], [x, x], [y, x], [x, z], [x, null], [x, ,],
    [x, { ...y, name: '' }], [x, { ...y, handle: null }], [x, { ...y, text: ' ' }],
    [x, { ...y, image: 3 }],
  ]) {
    const { review, calls } = controlled();
    review.propose([c]);
    review.toggle(a);
    review.toggle(b);
    const task = review.reveal();
    calls[0].resolve(invalid);
    const failed = await task;
    assert.ok(failed.error);
    assert.deepEqual(failed, {
      selected: [a, b], proposed: [c], stories: [], loading: false, error: failed.error,
    });
    const retry = review.reveal();
    assert.equal(review.snapshot().error, '');
    calls[1].resolve([x, y]);
    assert.deepEqual((await retry).stories, [x, y]);
  }
});

test('a loader may throw or reject without leaving a request pending', async () => {
  let attempts = 0;
  const review = createReview({ load(ids) {
    if (++attempts === 1) throw Error('offline');
    if (attempts === 2) return Promise.reject(Error('offline'));
    return records(ids);
  } });
  review.toggle(b);
  assert.ok((await review.reveal()).error);
  assert.ok((await review.reveal()).error);
  assert.deepEqual((await review.reveal()).stories, records([b]));
});
