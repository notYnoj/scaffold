# Sponsor integrations — what actually fits

Rule for the day: an integration earns its place only if the architecture in
`SPEC.md` already wanted it. Bolt-ons read as prize-chasing and judges notice.

## Tier 1 — build with these

| Sponsor | Where it goes | Why it is not a bolt-on |
|---|---|---|
| **Deepgram** | Speech-to-text for the Feynman gate | The Feynman technique is *explain it out loud*. Typing is the degraded version. This is the single best fit on the list. |
| **ElevenLabs** | Voice for teaching turns and probes | Keeps the user's eyes on their code while the probe is asked. Pairs with Deepgram for a full spoken loop. |
| **MongoDB Atlas** | Learner model + **vector search for the episodic store** (SPEC §3 hop 4) | Hop 4 needs similarity retrieval over past gate failures. A JSON file cannot do that. See the invariant note below. |
| **Modal** | Sandboxed execution of the user's hole code against the 3 tests | Running arbitrary user code in the browser is the soft spot in the design. Modal makes the test runner real and safe. |

## Tier 2 — cheap additions if time allows

| Sponsor | Use |
|---|---|
| **Elastic** | Alternative to Atlas for hybrid search over concept docs + past failures. Pick one, not both. |
| **Firecrawl** | Scrape MDN into the concept graph so hop 6 explanations are grounded in real docs rather than model memory. |
| **OpenAI** | Embeddings for the episodic store (cheap), or as the grader model so the grader is not the same model that wrote the code. |
| **Mintlify** | Docs for the repo. Low effort, occasionally its own prize. |

## Invariant conflict — read before adopting MongoDB

`CLAUDE.md` says persistence is one JSON file and forbids a database. That
invariant exists to kill setup cost, not because JSON is right. Atlas is a
connection string, and it buys hop 4 properly. **If you take MongoDB, amend the
invariant in `CLAUDE.md` explicitly** so Claude Code does not fight you on it —
keep the file store as the fallback for the learner model, and use Atlas for
the vector-searched episodic store only.

## Thematically adjacent — good conversations, not integrations

Cognition, Sierra, Decagon, AfterQuery, CREAO — all building agents. Worth
talking to at their tables about the self-correction loop; none of them are
something you install.

## Ignore for this project

- **Hardware:** Arduino, Espressif, PCBWay, SendCutSend, Hackster.io, ASUS
- **Quant/finance recruiting:** Jane Street, Citadel, HRT, D.E. Shaw, Optiver,
  Bridgewater, SCM, Arrowstreet, Voloridge, Quantco, TREX Quant, Dimensional
- **VC/networking:** Y Combinator, Greylock
- **Wrong domain:** Visa, Ramp, Dropbox, Klaviyo, GiveCampus, Notability, Pylon
