import assert from 'node:assert/strict';
import test from 'node:test';
import { PREVIEWS, explainPreview, getGateState, listPreviews, validateQueue } from './gate-core.js';

test('the agent-facing preview contains only packet-derived fields', () => {
  const serialized = JSON.stringify(PREVIEWS);
  assert.equal(PREVIEWS.length, 5);
  assert.equal(serialized.includes('gate-muted'), false);
  assert.equal(/author|topic|timestamp|full text/i.test(serialized), false);
  assert.deepEqual(Object.keys(PREVIEWS[0]).sort(), ['cardId', 'emotionBase', 'heat', 'interaction', 'layout', 'media', 'paletteSeed', 'textShape'].sort());
});

test('the gate rejects a repeated, unknown, or gated queue entry', () => {
  assert.deepEqual(validateQueue(['gate-01', 'gate-03']), ['gate-01', 'gate-03']);
  assert.throws(() => validateQueue(['gate-01', 'gate-01']), /must not repeat/);
  assert.throws(() => validateQueue(['gate-muted']), /unknown or gated/);
  assert.throws(() => validateQueue(['not-a-card']), /unknown or gated/);
});

test('preview explanations and state do not reveal full content', () => {
  const explanation = explainPreview('gate-01');
  assert.ok(explanation.reasons.some((reason) => reason.includes('viewer follows')));
  assert.deepEqual(explanation.notInferred, ['author identity', 'topic', 'timestamp', 'full text']);
  assert.equal(listPreviews(2).length, 2);
  assert.equal(getGateState(['gate-01']).humanReviewRequired, true);
});
