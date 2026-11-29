# ADR-0003: Flexible Three-Phase, Bilingual Learning Content Model

- **Status:** Accepted product direction; implementation deferred to subsequent phases.
- **Date:** 2026-11-29
- **Baseline:** `main` at `d66bf36e0b6102c0315ffe2415ec2ab927aa5ab7`
- **Decision owner:** EnglishCodeApp product owner

## Context

The product owner selected:
- CEFR coverage A1 through C2.
- Persian/English bilingual learning experience.
- Flexible lessons organized into three learner-facing phases.
- Text, image and audio media support.

The existing repository already has a dependency-free `packages/learning-core`, CEFR level types, seven exercise validators, an eight-stage lesson blueprint, an original A2 sample lesson, versioned lesson/question storage, server-side grading and an author/reviewer/publisher workflow. The existing backend authoring endpoint currently accepts multiple-choice questions; generalized activity delivery is not yet implemented.

The architecture must extend these assets without creating a competing curriculum model or weakening security and publication invariants.

## Decision

1. Use Learn → Practice → Apply as the stable learner-facing lesson phases.
2. Keep the current eight instructional stages as a pedagogical design vocabulary and map them by default:
   - Learn: Context, Input, Noticing.
   - Practice: Guided Practice, Feedback, Spaced Recall.
   - Apply: Production, Assessment.
3. Allow ordered, typed activities inside each phase. The three phases are stable; activity composition is flexible and validated.
4. Treat A1–C2 as first-class catalog, authoring and progress levels. Retain PRE_A1 type compatibility without placing it in the initial product scope.
5. Keep English as the target language and Persian as the initial support language. Use locale-keyed content fields, not duplicate lesson records. English stimulus is required when English is the learning target; Persian support text may be optional.
6. Model the four learner-facing skills while retaining finer CEFR modes (reception, production, interaction and mediation) as tags on outcomes and activities.
7. Reuse and extend the existing exercise contracts. Do not represent productive writing or speaking as artificial multiple-choice questions.
8. Define image/audio asset metadata and rights/provenance in the content contract, but do not activate R2 or any other new storage product in this phase.
9. Keep D1 as the transactional source of truth, published versions immutable, public DTOs answer-key-free, and grading/progress server-authoritative.
10. Implement the architecture in separately reviewed phases: TypeScript contracts and validators, D1/API mapping, learner player, authoring UI, then pilot lessons.

## Options considered

### A. Keep the existing eight stages as the visible lesson navigation

Rejected. It exposes too much pedagogical structure as UI, makes lessons feel rigid and creates unnecessary learner navigation. The eight stages remain useful authoring and instructional design concepts.

### B. Replace the eight-stage model with exactly three fixed content blocks

Rejected. It would lose useful instructional semantics and encourage the same activity pattern for every lesson. Three phases are containers; each can contain different typed activities and evidence.

### C. Keep three phases and map the existing stages inside them

Accepted. It preserves current investment, supports a simple learner experience and leaves room for different lesson compositions.

### D. Create separate lesson records for English and Persian

Rejected. It duplicates identity, publication and progress state. Locale-keyed fields keep one canonical lesson version and allow partial translations.

### E. Add all media binaries and learning activity payloads to D1

Rejected. D1 is a transactional relational store, not a binary object store. Media metadata belongs in the content model; binary storage is a separate future decision after cost and access review.

## Consequences

### Positive

- A consistent learner journey across A1–C2.
- A simple three-phase UI without flattening pedagogical detail.
- Reuse of existing CEFR, exercise and lesson-design foundations.
- One lesson identity with bilingual content and explicit translation review.
- Future support for reading, listening, writing, speaking and integrated tasks.
- A path to images/audio without introducing a new infrastructure dependency now.

### Trade-offs and risks

- The current eight-stage validator and future flexible phase blueprint need an explicit versioned compatibility strategy.
- The current database and admin API are question/MCQ-centric; heterogeneous activities need careful schema and snapshot design.
- Bilingual quality requires editorial review and locale completeness rules.
- Speaking and writing assessment cannot be reduced to deterministic answer keys; human rubric workflows may be needed.
- Audio/image hosting, access control, attribution, retention and Free quotas need a separate implementation decision.

## Constraints

- No edits to migrations already applied to shared databases.
- Any schema change is additive and forward-only after schema mapping.
- No raw answer keys or grading rules in public learner DTOs.
- No client-side authoritative grading or progress.
- No runtime dependency on third-party curriculum websites.
- No paid plan, provider, quota increase or billable fallback without explicit approval.
- No R2, Queues, KV, Durable Objects or AI dependency without a demonstrated need and a separate review.
- No Production deployment, remote migration or production configuration change under this ADR.

## Follow-up work

- Define strict versioned TypeScript contracts and JSON validators.
- Define safe candidate DTOs and private authoring payloads per activity type.
- Map the logical hierarchy to the existing D1 schema before adding tables.
- Extend authoring/review/publication and attempt snapshots for heterogeneous activities.
- Build accessible bilingual phase-based learner UI.
- Validate with three original pilot lessons before bulk curriculum creation.
