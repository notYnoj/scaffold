// Proves the episodic store's offline fallback: record failures to a JSON file
// and retrieve them by substring. Uses a temp file via SCAFFOLD_EPISODIC_FILE so
// the repo's data/episodic.json is never touched. (Atlas vector search is the
// live path; it needs a cluster and is covered by the /api/health smoke check.)
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';

const TMP = join(tmpdir(), `scaffold-episodic-${randomUUID()}.json`);

before(() => {
  process.env.SCAFFOLD_EPISODIC_FILE = TMP;
  delete process.env.MONGODB_URI; // force the fallback path
});
after(async () => {
  await rm(TMP, { force: true });
});

test('reports fallback mode when MONGODB_URI is unset', async () => {
  const { episodicStatus } = await import('./episodic');
  assert.equal(episodicStatus().mode, 'fallback');
});

test('records failures and retrieves the matching one by substring', async () => {
  const { record, search } = await import('./episodic');
  const now = new Date().toISOString();
  await record({ userId: 'u1', conceptId: 'json-serialization', kind: 'gate_fail',
    text: 'forgot you must stringify the object before localStorage', at: now });
  await record({ userId: 'u1', conceptId: 'closures', kind: 'probe_fail',
    text: 'unsure what the inner function remembers', at: now });

  const hits = await search('stringify', { userId: 'u1' });
  assert.equal(hits.length, 1);
  assert.equal(hits[0].conceptId, 'json-serialization');
  assert.equal(hits[0].score, 1); // substring match reports full score
});

test('filters by userId and returns nothing for an unrelated query', async () => {
  const { record, search } = await import('./episodic');
  await record({ userId: 'u2', conceptId: 'closures', kind: 'gate_fail',
    text: 'scope confusion', at: new Date().toISOString() });

  assert.equal((await search('stringify', { userId: 'u2' })).length, 0);
  assert.equal((await search('scope', { userId: 'u1' })).length, 0);
});
