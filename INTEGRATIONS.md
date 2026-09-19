# Sponsor integrations, in practice

`SPONSORS.md` argues *why* these four fit. This file shows *how* they are wired,
where each one is load-bearing in the pedagogy, and how to verify it — live and
offline. The rule from `CLAUDE.md` holds throughout: **every integration ships
with an offline fallback in the same commit, and a missing key degrades one
feature, never the app.** `GET /api/health` reports which mode each is in, so at
a demo table you always know what's live.

Each client is a small module under `server/src/integrations/` — the only place
LLM/third-party calls happen. No keys ever reach `web/` or `electron/`.

| Sponsor | Pedagogy touchpoint | Endpoint / module | Live path | Offline fallback |
|---|---|---|---|---|
| **Deepgram** | The Feynman gate is *spoken* | `POST /api/stt` · `stt.ts` | `nova-2` transcription of the recorded explanation | textarea |
| **ElevenLabs** | The probe is *asked out loud* | `POST /api/tts` · `tts.ts` | `eleven_turbo_v2_5` audio | render as text |
| **MongoDB Atlas** | Hop 4 similarity retrieval | `episodic.ts` (`record`/`search`) | Atlas Vector Search over past failures | substring match over `data/episodic.json` |
| **Modal** | The hole test runner | `POST /api/hole` · `sandbox.ts` | sandboxed run of user code | local `node:vm`, 2s timeout |

---

## Deepgram — the gate is spoken, not typed

**Why it's load-bearing, not decorative.** The Feynman technique *is* explaining
out loud. Typing the explanation is the degraded version of Scaffold's own
mechanic (SPEC §8). Making the gate voice-first is what makes the pedagogy
correct — the sponsor call is the feature, not a sticker on it.

**Path.** The gate UI records the mic → `POST /api/stt` with the raw audio bytes
→ `stt.ts` posts them to Deepgram's prerecorded endpoint (`nova-2`, smart-format,
punctuate) → the transcript is what the grader agent scores (SPEC §8 rubric).

**Fallback.** No `DEEPGRAM_API_KEY` → `/api/stt` returns `{ "fallback": "textarea" }`
and the gate shows a textarea. The pedagogy still runs; it's just the degraded
input SPEC §8 already names.

**Verify.**
```bash
# no key → fallback marker
curl -s -X POST localhost:8787/api/stt -H 'Content-Type: audio/webm' --data-binary @clip.webm
# with a key set in .env, the same call returns { "transcript": "...", "confidence": 0.9x }
```
Files: `server/src/integrations/stt.ts`.

## ElevenLabs — the probe is spoken back

**Why it's load-bearing.** In the self-correction loop the probe is asked while
the user's eyes stay on their code (SPEC §4, §8). Spoken probe + spoken teaching
turn + Deepgram input make the whole gate one voice loop — a far better demo than
two textareas, and pedagogically the point.

**Path.** `POST /api/tts { text }` → `tts.ts` → ElevenLabs returns `audio/mpeg`,
streamed straight back to the renderer to play.

**Fallback.** No `ELEVENLABS_API_KEY` / `ELEVENLABS_VOICE_ID` → the endpoint
returns `{ "fallback": "text", "text": "..." }` and the UI renders the probe as
text. Nothing blocks.

**Verify.**
```bash
# no key → { "fallback": "text", "text": "What does this function do?" }
curl -s -X POST localhost:8787/api/tts -H 'Content-Type: application/json' \
  -d '{"text":"What does this function do?"}'
# with a key → binary audio:
curl -s -X POST localhost:8787/api/tts -H 'Content-Type: application/json' \
  -d '{"text":"Explain what this saves."}' -o probe.mp3 && open probe.mp3
```
Files: `server/src/integrations/tts.ts`.

## MongoDB Atlas — the one real fix to the architecture

**Why it's load-bearing.** Hop 4 (SPEC §3) needs *similarity* retrieval over the
learner's past `gate_fail` / `probe_fail` explanations, so the loop finds "the
same mistake in different words." A JSON file physically cannot do that; Atlas
Vector Search can. This is the single integration that changes what the system
can do, not just how it does it.

**The invariant, resolved (per `CLAUDE.md` and `SPONSORS.md`).** The learner
model + concept graph stay a **JSON file** so a clean checkout boots with no
network. **Only** the vector-searched episodic store uses Atlas. That preserves
"it runs from a clean checkout" while buying the hop.

**Path.** `episodic.ts` exposes `record(entry)` and `search(queryText, {userId})`.
- Live: `embed()` (OpenAI `text-embedding-3-small`) vectorises the text, stored
  on the doc; `search` runs a `$vectorSearch` aggregation over the `embedding`
  field and returns hits scored by similarity.
- Fallback: append to `data/episodic.json` and substring-match over it.

**One-time Atlas setup (do this at hour 0 — allowlisting at hour 11 is a detour
you don't have).**
1. Create a free cluster; set `MONGODB_URI` (and `OPENAI_API_KEY` for vectors).
2. Add your IP to the Atlas Network Access allowlist.
3. Create an **Atlas Vector Search** index named `episodic_vector` on the
   `scaffold.episodic` collection: field `embedding`, `1536` dimensions, cosine
   similarity. (Override the name with `MONGODB_VECTOR_INDEX`.)

**Verify (works today via the fallback; identical API when live).**
```bash
npx tsx -e "import {record,search} from './server/src/integrations/episodic.ts';
await record({userId:'demo',conceptId:'json-serialization',kind:'gate_fail',
  text:'forgot you must stringify before localStorage',at:new Date().toISOString()});
console.log(await search('stringify',{userId:'demo'}));"
# -> [{ conceptId: 'json-serialization', score: ... }]
```
Files: `server/src/integrations/episodic.ts`, `embeddings.ts`.

## Modal — the test runner is real and safe

**Why it's load-bearing.** Executing the user's hole code is the soft spot in the
design (SPEC §2 L2, §7). Running it in a Modal sandbox makes it safe and lets
holes be more than trivial functions — you can hand over real logic without
running untrusted code on the host.

**Path.** `POST /api/hole { code, tests }` → `sandbox.ts`. With `MODAL_RUNNER_URL`
set it POSTs to the deployed Modal endpoint (`modal/modal_runner.py`), which runs
each of the three tests and returns `{ pass, expected, actual }` per test. The
result shape is identical to the fallback, so callers never branch.

**Fallback.** No runner URL → each test runs locally in a `node:vm` with a 2s
timeout. This is *not* a security boundary — which is exactly why Modal exists —
but it's fine for the demo's own trusted code and keeps the loop working offline.

**Deploy Modal.**
```bash
pip install modal && modal token new
modal deploy modal/modal_runner.py     # prints an https URL
# put it in .env:  MODAL_RUNNER_URL=https://...modal.run
```

**Verify (local fallback today; `"runner":"modal"` once the URL is set).**
```bash
curl -s -X POST localhost:8787/api/hole -H 'Content-Type: application/json' -d '{
  "code":"function add(a,b){return a+b}",
  "tests":[{"name":"pos","call":"add(2,3)","expect":"5"},
           {"name":"neg","call":"add(-1,-1)","expect":"-2"}]
}'
# -> { "pass": true, "results": [...], "runner": "local"|"modal", "ms": N }
```
Files: `server/src/integrations/sandbox.ts`, `modal/modal_runner.py`.

---

## OpenAI (tier 2, already wired)

Used only to embed episodic text for Atlas hop 4 (`embeddings.ts`). Optional:
without `OPENAI_API_KEY`, Atlas still stores entries and search degrades to text.
It's also the defensible choice for the **grader** later — grading with a
different model than the one that wrote the code is a real design point, not just
convenience (SPONSORS tier 2). Not skipped, just not the writer model.

## Deliberately not integrated

Per `SPONSORS.md`: Elastic (pick Atlas *or* Elastic for retrieval, not both),
Firecrawl (nice-to-have: scrape MDN into the concept graph), and everything in
the hardware / quant-recruiting / consumer-SaaS buckets. Adding any of them now
would be the bolt-on that judges notice.

---

## Verify the whole board at hour 0

```bash
curl -s localhost:8787/api/health | python3 -m json.tool
```
Every integration reports `"mode": "live"` or `"mode": "fallback"` with a
one-line reason. Set the four keys in `.env`, hit this once, and you know exactly
what will be live on stage — before you're tired. The app boots and demos in
**all-fallback** mode with zero keys, so hackathon wifi can never take it down.

| If this fails at the table | You fall back to | The demo still shows |
|---|---|---|
| Deepgram | textarea | the gate scoring + self-correction |
| ElevenLabs | on-screen text | the probe and the revision |
| Atlas | `episodic.json` substring | hop 4 retrieving a prior failure |
| Modal | local `node:vm` | tests passing/failing on your hole |
