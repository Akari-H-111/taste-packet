import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { PREVIEWS } from '../Taste Gate/gate-core.js';
import { createReview } from '../Taste Gate/review.js';

const lean = spawnSync('lean', ['+leanprover/lean4:v4.34.1', '--run', fileURLToPath(new URL('Gate.lean', import.meta.url))],
  { encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 });
if (lean.error) throw lean.error;
if (lean.status !== 0) throw Error(lean.stderr + lean.stdout.slice(0, 2048));
const lines = lean.stdout.trimEnd().split('\n');
const source = readFileSync(new URL('Gate.lean', import.meta.url), 'utf8');
const theorems = [...source.matchAll(/^theorem (\w+)/gm)];
assert.ok(theorems.length > 0);
let index = 0;
for (const [, name] of theorems) {
  assert.equal(lines[index++], `'Gate.${name}' does not depend on any axioms`);
}
console.log(`Checked ${theorems.length} Lean theorems with no axiom dependencies.`);
function compare(...values) {
  assert.equal(values.join(' '), lines[index], `Lean output at line ${index + 1}`);
  index++;
}

const fixture = JSON.parse(readFileSync(new URL('../Taste Gate/content.json', import.meta.url)));
const byId = new Map(fixture.map((story) => [story.id, story]));
const cards = PREVIEWS.map((p) => p.cardId);
assert.deepEqual(cards, ['gate-01', 'gate-02', 'gate-03', 'gate-04', 'gate-05']);

function* orders(prefix = []) {
  yield prefix;
  for (const id of cards) {
    if (!prefix.includes(id)) yield* orders([...prefix, id]);
  }
}

const queues = [...orders()];
assert.equal(queues.length, 326);
const digits = (ids) => ids.map((id) => id.at(-1)).join('');
function snapshot(review) {
  const { selected, proposed, stories, error, loading } = review.snapshot();
  assert.ok(Number(loading) + Number(!!error) + Number(!!stories.length) <= 1);
  const status = loading ? 'L' : error ? 'E' : digits(stories.map((story) => story.id)) || '-';
  return [digits(selected), digits(proposed), status].join('/');
}

let retries = 0;
for (const ids of queues) {
  for (const proposal of queues) {
    const requests = [];
    const review = createReview({ load(chosen) {
      requests.push(digits(chosen));
      return chosen.map((id) => byId.get(id));
    } });
    ids.forEach(review.toggle);
    review.propose(proposal);
    const ready = snapshot(review);
    const task = review.reveal();
    const pending = snapshot(review);
    await task;
    assert.equal(requests.length, Number(ids.length > 0));
    compare(ready, requests.join(), pending, snapshot(review));
  }
  if (!ids.length) continue;
  for (const id of cards) {
    const respond = [];
    const review = createReview({ load: () => new Promise((resolve) => respond.push(resolve)) });
    ids.forEach(review.toggle);
    const old = review.reveal();
    review.toggle(id);
    const changed = snapshot(review);
    review.toggle(id);
    const current = review.reveal();
    respond[0](ids.map((card) => byId.get(card)));
    await old;
    const stale = snapshot(review);
    respond[1](null);
    await current;
    const failed = snapshot(review);
    const retry = review.reveal();
    const loading = snapshot(review);
    respond[2](review.snapshot().selected.map((card) => byId.get(card)));
    await retry;
    const opened = snapshot(review);
    review.clear();
    compare(changed, stale, failed, loading, opened, snapshot(review));
    retries++;
  }
}
assert.equal(index, lines.length);
console.log(`Matched ${queues.length ** 2} selection/proposal pairs and ${retries} cancellation and retry traces.`);
