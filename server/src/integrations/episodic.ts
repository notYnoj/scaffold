// MongoDB Atlas — the episodic store behind SPEC §3 hop 4 (SPONSORS tier 1).
// Hop 4 needs *similarity* retrieval over the learner's past gate/probe failures
// so it finds "the same mistake in different words". A JSON file physically
// cannot do that; Atlas Vector Search can. Per CLAUDE.md the learner model stays
// a JSON file — only this episodic store uses Atlas, and it degrades to a
// substring match over a JSON file when MONGODB_URI (or the embeddings key) is
// unset, so a clean checkout still boots with no network.
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import type { EpisodicEntry, EpisodicHit, IntegrationStatus } from '../../../shared/types';
import { embed, embeddingsLive } from './embeddings';

// Resolved at call time so a test can point it at a temp file via
// SCAFFOLD_EPISODIC_FILE without clobbering the repo's data/episodic.json.
function fallbackFile(): string {
  return (
    process.env.SCAFFOLD_EPISODIC_FILE ||
    fileURLToPath(new URL('../../../data/episodic.json', import.meta.url))
  );
}
const DB = process.env.MONGODB_DB || 'scaffold';
const COLLECTION = 'episodic';
const VECTOR_INDEX = process.env.MONGODB_VECTOR_INDEX || 'episodic_vector';

export function episodicLive(): boolean {
  return Boolean(process.env.MONGODB_URI);
}

// Vector search is only truly "live" when we can also embed the query.
function vectorLive(): boolean {
  return episodicLive() && embeddingsLive();
}

export function episodicStatus(): IntegrationStatus {
  return {
    key: 'mongodb',
    label: 'MongoDB Atlas — episodic store (hop 4 vector search)',
    mode: episodicLive() ? 'live' : 'fallback',
    detail: episodicLive()
      ? vectorLive()
        ? 'Atlas Vector Search over past gate/probe failures'
        : 'Atlas connected, no OPENAI_API_KEY — storing without vectors, search is text-only'
      : `No MONGODB_URI — substring match over ${path.basename(fallbackFile())} (fallback)`,
  };
}

// Lazily connect so the mongodb driver is only touched when Atlas is configured.
let collPromise: Promise<import('mongodb').Collection> | null = null;
async function getCollection() {
  if (!collPromise) {
    collPromise = (async () => {
      const { MongoClient } = await import('mongodb');
      const client = new MongoClient(process.env.MONGODB_URI!);
      await client.connect();
      return client.db(DB).collection(COLLECTION);
    })();
  }
  return collPromise;
}

// Record a failure as precedent for future hop-4 retrieval.
export async function record(entry: EpisodicEntry): Promise<void> {
  if (episodicLive()) {
    const coll = await getCollection();
    const embedding = embeddingsLive() ? await embed(entry.text) : undefined;
    await coll.insertOne({ ...entry, embedding });
    return;
  }
  const all = await readFallback();
  all.push(entry);
  await writeFallback(all);
}

// Retrieve prior failures similar to the current one. Vector search when live;
// substring match over the JSON file otherwise.
export async function search(
  queryText: string,
  opts: { userId?: string; limit?: number } = {},
): Promise<EpisodicHit[]> {
  const limit = opts.limit ?? 5;
  if (vectorLive()) {
    const coll = await getCollection();
    const queryVector = await embed(queryText);
    const pipeline: Record<string, unknown>[] = [
      {
        $vectorSearch: {
          index: VECTOR_INDEX,
          path: 'embedding',
          queryVector,
          numCandidates: 100,
          limit,
          ...(opts.userId ? { filter: { userId: opts.userId } } : {}),
        },
      },
      { $set: { score: { $meta: 'vectorSearchScore' } } },
    ];
    const docs = await coll.aggregate(pipeline).toArray();
    return docs.map((d) => ({
      userId: d.userId,
      conceptId: d.conceptId,
      kind: d.kind,
      text: d.text,
      at: d.at,
      score: typeof d.score === 'number' ? d.score : 0,
    }));
  }
  const q = queryText.toLowerCase();
  const all = await readFallback();
  return all
    .filter((e) => (!opts.userId || e.userId === opts.userId) && e.text.toLowerCase().includes(q))
    .slice(0, limit)
    .map((e) => ({ ...e, score: 1 }));
}

async function readFallback(): Promise<EpisodicEntry[]> {
  try {
    return JSON.parse(await readFile(fallbackFile(), 'utf8')) as EpisodicEntry[];
  } catch {
    return [];
  }
}

async function writeFallback(all: EpisodicEntry[]): Promise<void> {
  const file = fallbackFile();
  await mkdir(path.dirname(file), { recursive: true });
  await writeFile(file, JSON.stringify(all, null, 2));
}
