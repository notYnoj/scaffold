// Proves the hole test runner's local fallback (node:vm) grades code correctly.
// No MODAL_RUNNER_URL is set in tests, so runHole uses the local executor.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { runHole } from './sandbox';

test('a correct implementation passes all three tests', async () => {
  const out = await runHole('function add(a,b){return a+b}', [
    { name: 'pos', call: 'add(2,3)', expect: '5' },
    { name: 'neg', call: 'add(-1,-1)', expect: '-2' },
    { name: 'zero', call: 'add(0,0)', expect: '0' },
  ]);
  assert.equal(out.runner, 'local');
  assert.equal(out.pass, true);
  assert.equal(out.results.filter((r) => r.pass).length, 3);
});

test('a wrong implementation fails and reports actual vs expected', async () => {
  const out = await runHole('function add(a,b){return a-b}', [
    { name: 'pos', call: 'add(2,3)', expect: '5' },
  ]);
  assert.equal(out.pass, false);
  assert.equal(out.results[0].expected, '5');
  assert.equal(out.results[0].actual, '-1');
});

test('a runtime error is caught as a failing test, not a crash', async () => {
  const out = await runHole('function f(){ throw new Error("boom") }', [
    { name: 'err', call: 'f()', expect: '1' },
  ]);
  assert.equal(out.pass, false);
  assert.match(out.results[0].error ?? '', /boom/);
});

test('an infinite loop is killed by the 2s timeout (the safety property)', async () => {
  const out = await runHole('function loop(){ while(true){} }', [
    { name: 'hang', call: 'loop()', expect: '1' },
  ]);
  assert.equal(out.pass, false);
  assert.ok(out.results[0].error, 'a timeout should surface as an error');
});

test('string expectations work with or without quotes', async () => {
  const out = await runHole('function greet(){ return "hi" }', [
    { name: 'quoted', call: 'greet()', expect: '"hi"' },
    { name: 'bare', call: 'greet()', expect: 'hi' },
  ]);
  assert.equal(out.pass, true);
});
