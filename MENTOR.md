# Mentor integration — the second side of Scaffold

Until now Scaffold has been **student-side**: one learner building with the AI.
This adds the **mentor side** — the other half of the product, and the thing that
turns Scaffold from a personal tutor into a **training platform**.

## Why this matters (the long-game)

The endgame is industry: Scaffold as the system a company uses to **train new-hire
employees**. A new hire (the *student*) learns by building real things with the
AI; their manager or a senior engineer (the *mentor*) gets a live, honest picture
of what that person actually knows, what they're missing, and how fast they're
closing the gap — plus the ability to test them on demand. If onboarding a junior
becomes cheap, measurable, and low-risk, companies are far less hesitant to hire
them. **Mentor = manager/trainer. Student = new hire.** Build it so those words
map cleanly onto a real org.

## The two roles

| Role | Who, at scale | What they do in Scaffold |
|---|---|---|
| **Student** | New hire / junior | Builds with the AI, hits holes, passes the Feynman gate. Already built. |
| **Mentor** | Manager / senior eng | Watches a roster of students, sees each one's strengths & gaps, assigns or approves diagnostics. New. |

The good news: the mentor side is mostly a **read + orchestrate view over data the
student side already produces** — the `LearnerModel` (mastery per concept +
evidence timeline) and the concept graph. We are not inventing new pedagogy; we
are giving a second person a scoped window into it, plus a way to poke it.

## The flows

### 1. Accounts & identity
Each user has `{ id, name, role: 'student' | 'mentor' }`. For the hackathon this
can be a lightweight identity (pick/create a user, no passwords); at industry
scale it becomes real auth (SSO/OAuth, org membership). Design the UI as if auth
is real — a login screen and a role — even if the MVP fakes the credential check.

### 2. Linking (student ↔ mentor, mutual consent)
- A **student links a mentor**: enters the mentor's code/email → creates a
  `pending` link request.
- The **mentor accepts** (or declines) from their pending list.
- On accept the link becomes `accepted`; the mentor can now see that student.
- One mentor has many students; a student may have more than one mentor.
- Mutual consent is the rule — a mentor never sees a student who didn't opt in.

### 3. Mentor dashboard (the payoff)
For each linked student, derived entirely from their `LearnerModel` + `ConceptNode[]`:
- **Concept map** — the same force-directed view the student sees (mastery = fill).
- **Strengths** — highest-mastery concepts (what they're good at).
- **Gaps** — low-mastery concepts, and anything with recent `gate_fail` /
  `probe_fail` evidence (what they're lacking).
- **Growth edge** — the concept currently in the ZPD band (SPEC §2), i.e. what
  they're working on right now.
- **Activity timeline** — the `Evidence[]` log: holes completed/skipped, gate
  passes/fails, probes, with timestamps.

### 4. Diagnostics (mentor tests the student, on demand)
A **diagnostic** is a targeted assessment on specific concepts — a short set of
gate/probe questions, or a small build-with-one-hole task. Two ways to create one:
- **Mentor-authored** — the mentor picks concepts and assigns a check.
- **AI-generated, mentor-approved** — Scaffold proposes a diagnostic from the
  student's gaps; the mentor **reviews and checks off each item** before it's
  assigned (human-in-the-loop — the mentor stays in control of what "counts").

Assigned diagnostics show up for the student next session; results write back as
`Evidence` and surface on the mentor's dashboard. This is the loop that makes
Scaffold a *credential*, not just a tutor: a mentor can say "prove you understand
X" and get a graded, honest answer.

## How it maps onto what exists

- **No new persistence engine.** Per `CLAUDE.md`: users, links, and diagnostics
  live in the JSON store next to the learner model (no database). Atlas stays for
  episodic vectors only.
- **Reuses the grader** (`server/src/agent/grade.ts`) for diagnostic questions —
  a diagnostic item is a gate/probe scored the same way.
- **Reuses the learner model** — the dashboard is a scoped read; strengths/gaps
  are just queries over `mastery` and `evidence`.

## Proposed contract additions (`shared/types.ts` — change there first)

```ts
export type Role = 'student' | 'mentor';
export interface User { id: string; name: string; role: Role; }

export interface MentorLink {
  mentorId: string; studentId: string;
  status: 'pending' | 'accepted'; at: string;
}

export interface DiagnosticItem {
  conceptId: ConceptId;
  question: string;          // a gate/probe-style prompt
  approved: boolean;         // the mentor checked off on it
}
export interface Diagnostic {
  id: string; studentId: string; mentorId: string;
  source: 'mentor' | 'ai';
  status: 'proposed' | 'assigned' | 'completed';
  items: DiagnosticItem[];
  createdAt: string;
}

// A mentor's read view of one student, assembled from LearnerModel + graph.
export interface StudentSummary {
  student: User;
  strengths: ConceptId[];    // mastery high
  gaps: ConceptId[];         // mastery low or recent *_fail
  growthEdge?: ConceptId;    // the ZPD-band concept
  recent: Evidence[];        // newest first
}
```

## Proposed API sketch (SPEC §7 extension)

```
POST /api/auth/login        { name, role }            -> User            (MVP: pick/create)
POST /api/mentor/link       { studentId, mentorCode } -> MentorLink (pending)
POST /api/mentor/respond    { mentorId, studentId, accept } -> MentorLink
GET  /api/mentor/students   ?mentorId=                -> StudentSummary[]
GET  /api/mentor/student    ?mentorId=&studentId=     -> StudentSummary + ConceptNode[]
POST /api/diagnostic/generate { studentId, conceptIds? } -> Diagnostic (source:'ai', proposed)
POST /api/diagnostic/approve  { diagnosticId, itemApprovals } -> Diagnostic
POST /api/diagnostic/assign   { diagnosticId }        -> Diagnostic (assigned)
```

Every mentor endpoint must check the `accepted` link before returning a student's
data — a mentor only ever sees students who linked them.

## Build order (fits the existing stages)

1. **Roles + identity + the login screen** (fake credential check is fine for MVP).
2. **Linking**: student sends, mentor accepts. The JSON store for users + links.
3. **Mentor dashboard**: the read view (strengths / gaps / growth edge / timeline)
   over an existing seeded learner model. Reuse the concept-map component.
4. **Diagnostics**: mentor-authored first, then AI-generated + mentor check-off.

Ship 1→3 for a compelling demo ("here's what my new hire knows by Thursday");
diagnostics are the differentiator that follows.

## Scope discipline

This is a real second surface — keep the MVP honest: **mutual-consent linking, a
read-only mentor dashboard over the seeded learner model, and one diagnostic
flow.** Full auth, org hierarchies, and multi-mentor politics are industry-scale;
design toward them, don't build them at the hackathon.
