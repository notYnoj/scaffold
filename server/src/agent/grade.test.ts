// Proves the Feynman gate grader applies the SPEC §8 pass rule correctly.
// Tests the pure parser, so no API key or network is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseGateResult } from './grade';

test('a strong explanation passes (total >= 8, mechanism >= 2) -> apply', () => {
  const raw = JSON.stringify({ scores: { mechanism: 3, dataflow: 3, necessity: 2, edge: 1 }, missingLink: 'edge cases' });
  const g = parseGateResult(raw);
  assert.equal(g.total, 9);
  assert.equal(g.passed, true);
  assert.equal(g.nextAction, 'apply');
});

test('total >= 8 but mechanism < 2 fails (mechanism gate) -> reframe', () => {
  const raw = JSON.stringify({ scores: { mechanism: 1, dataflow: 3, necessity: 3, edge: 3 }, missingLink: 'what it actually does' });
  const g = parseGateResult(raw);
  assert.equal(g.total, 10);
  assert.equal(g.passed, false);
  assert.equal(g.nextAction, 'reframe');
});

test('a weak explanation fails -> reframe, with a missing link', () => {
  const raw = JSON.stringify({ scores: { mechanism: 1, dataflow: 1, necessity: 0, edge: 0 }, missingLink: 'the data flow is unclear' });
  const g = parseGateResult(raw);
  assert.equal(g.passed, false);
  assert.equal(g.missingLink, 'the data flow is unclear');
});

test('out-of-range and missing scores are clamped to 0..3', () => {
  const raw = JSON.stringify({ scores: { mechanism: 9, dataflow: -2, edge: 2 }, missingLink: '' });
  const g = parseGateResult(raw);
  assert.equal(g.scores.mechanism, 3);
  assert.equal(g.scores.dataflow, 0);
  assert.equal(g.scores.necessity, 0); // missing -> 0
  assert.equal(g.scores.edge, 2);
  assert.ok(g.missingLink.length > 0); // empty missingLink gets a default
});

test('throws on unparseable grader output', () => {
  assert.throws(() => parseGateResult('the explanation was pretty good honestly'), /unparseable/);
});
