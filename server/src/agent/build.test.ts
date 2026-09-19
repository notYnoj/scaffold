// Proves the L0 build agent turns model output into a valid BuildStep.
// Tests the pure parser, so no API key or network is needed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBuildStep } from './build';

test('parses clean JSON into an L0 BuildStep', () => {
  const raw = JSON.stringify({
    summary: 'A counter',
    edits: [{ path: 'index.html', kind: 'create', code: '<h1>hi</h1>', narration: 'the page' }],
  });
  const step = parseBuildStep(raw, 'make a counter');
  assert.equal(step.fadeLevel, 'L0_NARRATE');
  assert.equal(step.request, 'make a counter');
  assert.equal(step.edits.length, 1);
  assert.equal(step.edits[0].path, 'index.html');
  assert.equal(step.edits[0].narration, 'the page');
  assert.ok(step.id.length > 0);
  assert.ok(step.trace.length >= 1);
});

test('strips a ```json fence around the JSON', () => {
  const raw = '```json\n' + JSON.stringify({ edits: [{ path: 'a.html', kind: 'create', code: '<p>x</p>' }] }) + '\n```';
  const step = parseBuildStep(raw, 'x');
  assert.equal(step.edits[0].path, 'a.html');
});

test('every L0 edit carries no concepts yet (attribution is block 5-7)', () => {
  const raw = JSON.stringify({ edits: [{ path: 'i.html', kind: 'create', code: '<b>a</b>', concepts: ['closures'] }] });
  const step = parseBuildStep(raw, 'x');
  assert.equal(step.edits[0].concepts.length, 0);
});

test('normalizes an invalid kind to "create"', () => {
  const raw = JSON.stringify({ edits: [{ path: 'i.html', kind: 'nonsense', code: '<b>a</b>' }] });
  const step = parseBuildStep(raw, 'x');
  assert.equal(step.edits[0].kind, 'create');
});

test('drops empty-code edits and throws when nothing is left', () => {
  const raw = JSON.stringify({ edits: [{ path: 'a', kind: 'create', code: '   ' }] });
  assert.throws(() => parseBuildStep(raw, 'x'), /no edits/);
});

test('throws on unparseable output', () => {
  assert.throws(() => parseBuildStep('not json at all', 'x'), /unparseable/);
});
