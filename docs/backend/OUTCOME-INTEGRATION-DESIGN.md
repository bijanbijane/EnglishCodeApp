# Outcome Backend Integration Design

**Status:** First A2 objective slice implemented locally on `main`; Wrangler Local D1 integration passed, including forced snapshot rollback. Not deployed or applied to any remote database.
**Design baseline:** `main` at `86838c9bf033950254eb85f5789108f157f7b9e2` before implementation (PR #55 merged; domain contracts are present).
**Related work:** PR #55 — Learning Science Foundation and pure `OutcomeTaskMapping` domain contract
**Scope:** First backend integration increment for the A2 clarification-selection outcome
**Runtime constraints:** Cloudflare Workers + D1; Free-first; no new paid or optional infrastructure

## 1. Purpose

Connect the versioned learning-outcome and task-mapping contracts in Learning Core to the existing authoring, publication, attempt, and grading workflows.

This first backend integration increment is deliberately narrow: an authenticated learner selects an appropriate clarification expression in a published written-dialogue MCQ task. The system may record evidence that the learner selected the keyed response for that exact task and criterion. This increment does not implement delayed recall or transfer; those are subsequent A2 MVP capabilities and may be added only through separately versioned, backend-supported objective tasks with explicit evidence requirements. No increment may claim spontaneous speaking, broad A2 proficiency, retention, transfer, or mastery unless the corresponding evidence path is implemented and validated.

This document is an implementation design, not evidence that the behavior exists.

## 2. Verified baseline constraints

The inspected `main` implementation provides:

- `lesson_versions` and immutable `question_versions`, with each question version scoped to a lesson version.
- Author-created lesson drafts, reviewer decisions, and admin publication in the existing admin module.
- Role checks for `content_author`, `content_reviewer`, and `admin`; an author cannot review their own submission.
- Attempt creation that selects the current published lesson version and snapshots its questions into `attempt_questions`.
- Server-side MCQ grading; identical answer retries are idempotent in `attempt_answers`, while conflicting second answers return 409.
- Attempt creation itself currently generates a fresh UUID per POST and is not idempotent across repeated create requests.
- Immutable `learning_events` for completed attempts only (migration `0016`).

The current review request table is lesson-version-specific. It should not be silently repurposed for outcomes without a separately reviewed schema and authorization design.

## 3. First-slice scope and non-goals

### In scope

1. Persist versioned learning outcomes.
2. Persist versioned mappings from one exact outcome version to one exact lesson version and its question versions.
3. Apply the existing author/reviewer/publisher separation to outcome and mapping publication.
4. Verify every mapped question version belongs to the specified lesson version before approval/publication.
5. Snapshot the published mapping and outcome version when an attempt starts.
6. Attribute objective answer evidence only through the server-owned attempt snapshot and the existing server-side grading result.
7. Keep public learner responses free of answer keys, reviewer-only data, and authoring metadata.

### Explicitly out of scope

- Free-response, writing, speaking, peer interaction, or AI grading.
- Delayed-recall scheduling, transfer equivalence, spaced repetition orchestration, or adaptive decisions in this increment. Delayed-recall and transfer tasks remain subsequent A2 MVP work, not evidence delivered by this design.
- Mastery probabilities, CEFR score conversion, certification, or generalized proficiency claims.
- New infrastructure (R2, Queues, KV, Durable Objects, external providers).
- Any remote migration, remote D1 mutation, deployment, or production operation.

## 4. Persistence design and implemented schema

The design below was reconciled against the current schema and implemented as forward-only migration `0017_outcome_evidence_backend.sql`. It has been exercised through SQLite migration verification and Wrangler Local D1 integration; no shared or remote database has been migrated.

### 4.1 `learning_outcomes`

Implemented fields:

- `outcome_id TEXT NOT NULL` — stable logical outcome identifier shared by all versions.
- `version INTEGER NOT NULL CHECK(version > 0)`.
- `status TEXT NOT NULL CHECK(status IN ('draft','reviewed','published','retired'))`; `reviewed` means the exact version has an approved reviewer decision, while publication remains admin-only.
- `definition_json TEXT NOT NULL CHECK(json_valid(definition_json))` — canonical validated Learning Core contract.
- `created_by_user_id`, `created_at`, `published_at`.
- `PRIMARY KEY(outcome_id, version)`; do not make `outcome_id` alone unique or the table cannot store multiple versions.

Published rows must be immutable. A new definition is a new version, never an update to a published row. The JSON contract must be validated server-side with the pure Learning Core validator before persistence and again at publication boundaries.

### 4.2 `outcome_task_mappings`

Implemented fields:

- `mapping_id TEXT NOT NULL` — stable logical mapping identifier shared by all versions.
- `version INTEGER NOT NULL CHECK(version > 0)`.
- `outcome_id TEXT NOT NULL`, `outcome_version INTEGER NOT NULL`.
- `lesson_version_id TEXT NOT NULL REFERENCES lesson_versions(id) ON DELETE RESTRICT`.
- `status TEXT NOT NULL CHECK(status IN ('draft','reviewed','published','retired'))`; reviewer approval and admin publication remain separate transitions.
- `supported_claim TEXT NOT NULL`.
- `excluded_claims_json TEXT NOT NULL CHECK(json_valid(excluded_claims_json))`.
- `created_by_user_id`, `created_at`, `published_at`.
- Foreign key `(outcome_id, outcome_version)` to `learning_outcomes(outcome_id, version)`.
- `PRIMARY KEY(mapping_id, version)`; do not use `mapping_id` alone as the primary key.
- `UNIQUE(mapping_id, version, lesson_version_id)` for task-row ownership.
- `UNIQUE(mapping_id, version, outcome_id, outcome_version)` as the exact mapping/outcome parent key.

### 4.3 `outcome_task_mapping_tasks`

Implemented fields:

- `mapping_id TEXT NOT NULL`, `mapping_version INTEGER NOT NULL`.
- `lesson_version_id TEXT NOT NULL`.
- `question_version_id TEXT NOT NULL REFERENCES question_versions(id) ON DELETE RESTRICT`.
- `task_type TEXT NOT NULL CHECK(task_type = 'multiple_choice')`.
- `evidence_type TEXT NOT NULL CHECK(evidence_type = 'selected_response')`.
- `success_criterion_ids_json TEXT NOT NULL CHECK(json_valid(success_criterion_ids_json))`.
- Composite primary key `(mapping_id, mapping_version, question_version_id)`.
- Foreign key `(mapping_id, mapping_version, lesson_version_id)` to `outcome_task_mappings(mapping_id, version, lesson_version_id)`.
- Foreign key `(question_version_id, lesson_version_id)` to `question_versions(id, lesson_version_id)`; the migration must create the required unique index on the referenced parent columns first.

The publication service must still execute a scoped ownership check equivalent to (the database composite foreign key is defense in depth, not a replacement for useful validation errors):

```sql
SELECT qv.id
FROM question_versions qv
WHERE qv.lesson_version_id = ?
  AND qv.id IN (...);
```

The number of returned rows must equal the number of unique submitted question-version IDs. Do not trust client-supplied lesson, outcome, author, status, or role values.

### 4.4 Review and publication record

Do not reuse the lesson-version-specific review tables. For this first slice, review one exact mapping bundle that binds one exact outcome version to one exact lesson version:

- `outcome_review_requests`: `review_request_id TEXT PRIMARY KEY`, `mapping_id`, `mapping_version`, `outcome_id`, `outcome_version`, `submitted_by_user_id`, `status` (`pending`, `approved`, `rejected`, `published`), `reviewer_user_id`, `submitted_at`, and `decided_at`.
- Use one composite foreign key `(mapping_id, mapping_version, outcome_id, outcome_version)` to the corresponding four-column unique key on `outcome_task_mappings`; do not use two independent foreign keys that could bind a valid mapping to a different valid outcome. Enforce one review request per mapping version.
- A pending request has no reviewer or decision timestamp. An approved/rejected/published request has a decision timestamp; the reviewer must differ from the submitter. The service must additionally reject a reviewer who authored either the referenced outcome or mapping.
- `outcome_review_events`: append-only events for submission and reviewer decisions, with actor, request ID, timestamp, action, and bounded metadata. Privileged publication is also recorded through the existing admin audit mechanism.
- A rejected mapping is revised as a new mapping version and submitted as a new request. Never rewrite a reviewed or published version to resubmit it.

The reviewer approves/rejects the exact pair; only an admin may publish that approved pair. Publish the outcome and mapping in one D1 batch, with conditional state checks and audit insertion. A review decision must not itself publish content.

### 4.5 `attempt_outcome_mappings`

Implemented snapshot table populated during attempt creation, in the same D1 batch as `lesson_attempts` and `attempt_questions`:

- `attempt_id TEXT NOT NULL`.
- `lesson_version_id TEXT NOT NULL` — copied from the server-selected parent attempt, never supplied by the learner.
- `mapping_id TEXT NOT NULL`, `mapping_version INTEGER NOT NULL`.
- `outcome_id TEXT NOT NULL`, `outcome_version INTEGER NOT NULL`.
- `supported_claim TEXT NOT NULL`.
- `excluded_claims_json TEXT NOT NULL CHECK(json_valid(excluded_claims_json))`.
- Primary key `(attempt_id, mapping_id, mapping_version)`.
- Composite foreign key `(attempt_id, lesson_version_id)` to `lesson_attempts(id, lesson_version_id)`. The migration must first provide a matching parent UNIQUE key if the current table does not already expose one.
- Composite foreign key `(mapping_id, mapping_version, lesson_version_id)` to `outcome_task_mappings(mapping_id, version, lesson_version_id)`.
- Composite foreign key `(mapping_id, mapping_version, outcome_id, outcome_version)` to `outcome_task_mappings(mapping_id, version, outcome_id, outcome_version)`.

These constraints jointly prevent attaching a mapping from one lesson version to an attempt pinned to another lesson version, and prevent the snapshot from pairing a valid mapping with a different outcome version. They are in addition to server-side selection of published mappings; foreign keys cannot enforce the mapping's publication status.

Only mappings published for the exact selected `lesson_version_id` may be snapshotted. The learner request must not choose a mapping or lesson version. The server resolves the attempt's lesson version and eligible published mappings, then copies that exact lesson version into each snapshot row.

For backward compatibility, attempts created before this feature have no mapping snapshot and remain unattributed. Never infer their mapping retrospectively from the lesson's current publication.

## 5. Evidence attribution

For this first slice, avoid duplicating the existing answer ledger. Evidence can be derived by joining:

- `attempt_outcome_mappings` (the immutable attribution snapshot),
- `outcome_task_mapping_tasks` (published mapping-to-question relation),
- `attempt_questions` (the exact question version in the attempt),
- `attempt_answers` (the accepted response and server-calculated correctness),
- `lesson_attempts` (owner, lifecycle, completion state, and pinned lesson version).

A qualifying observation requires all joins to match the same attempt and question version. Join `attempt_outcome_mappings.lesson_version_id` to `lesson_attempts.lesson_version_id` as an explicit evidence-query predicate even though the composite foreign key also enforces it at write time. Join the mapped question's lesson version to that same value as well. The server-calculated `is_correct` is the outcome; never accept a client-provided correctness flag.

Do not count an attempt as evidence merely because it was created or completed. Report the exact task, criterion, mapping version, outcome version, timestamp, and bounded claim. A criterion mapped to multiple questions needs an explicit aggregation rule before the system may report criterion satisfaction. Until then, report item-level observations only.

The current MCQ grader provides objective correctness but not independent evaluation of discourse quality, pragmatic appropriateness beyond the keyed item, or spontaneous production. Evidence is therefore conditional on the reviewed item and its answer key.

## 6. API and authorization

Implemented in `apps/backend/src/modules/outcomes/routes.ts`, following the existing Hono module conventions:

- Author endpoints create draft outcome/mapping versions; revisions create a new version rather than editing a submitted or published version.
- Reviewer endpoints read draft material and record approve/reject decisions; authors cannot review their own submissions.
- Admin publication endpoints publish only approved, fully validated versions.
- Learner attempt endpoints remain unchanged at the request-contract level; mapping selection is server-side.
- `GET /attempts/:attemptId` and `POST /attempts/:attemptId/complete` expose bounded evidence summaries only after verifying attempt ownership and completion.

All writes require session and database-backed role checks. Audit events must identify actor, resource/version, action, request ID, and bounded metadata. Public content DTOs must not expose answer keys, excluded/internal review metadata, or unpublished versions.

Do not make the current lesson review table polymorphic as a shortcut. Reuse shared validation/audit helpers where practical, but keep resource-specific state transitions explicit.

## 7. Atomicity, immutability, and quota behavior

- Create an attempt, its question snapshots, and its mapping snapshots atomically in one D1 batch. The current learning route relies on ordered `changes() = 1` gating: the `attempt_questions` insert follows the `lesson_attempts` insert immediately. Do not insert a mapping-snapshot statement between those two statements; preserve the dependency or replace it with an explicitly tested gating mechanism.
- If any required write fails, do not return a successful attempt response.
- Preserve current answer-submission semantics: an identical answer retry returns the stored result, while a different second answer conflicts. Attempt creation currently generates a fresh UUID per POST and is not idempotent across repeated create requests; this design does not claim otherwise. If creation idempotency is required, define and test a scoped idempotency key as a separate API/schema decision.
- Published outcome and mapping versions are immutable. Enforce this in both service logic and SQLite triggers.
- Mapping publication is valid only while the referenced lesson version and question versions are immutable and published.
- No auto-upgrade, paid fallback, or success-shaped response after D1 quota/write failure.
- Preserve user deletion and retention semantics. A complete account-erasure workflow is not yet implemented. The existing `learning_events` parent-user cascade is only one component; review all new snapshot/evidence foreign keys and retention/anonymization behavior as part of a future, explicit account-erasure design before migration.

## 8. Implementation sequence

1. **Local checkout and baseline verification:** inspect current `main`, worktree, package scripts, all migrations, schema, admin/learning route patterns, and tests. Run the documented checks before edits.
2. **Schema reconciliation:** verify candidate keys, foreign keys, cascades, triggers, indexes, D1 batch behavior, and deletion/retention semantics against the complete current schema. Produce a forward-only migration only for proven gaps.
3. **Domain/persistence layer:** add typed repositories and server-side validation; repositories own SQL and mapping.
4. **Governance workflow:** add author/reviewer/admin transitions, self-review protection, conditional state changes, and audit coverage.
5. **Attempt snapshot:** add server-side mapping snapshot insertion to the existing attempt batch. Missing or invalid mapping must never corrupt an otherwise valid lesson attempt; define whether a lesson is allowed to publish without a mapping (for legacy content, yes; for the first A2 outcome slice, require it through an explicit publication rule).
6. **Evidence query:** derive item-level observations from immutable snapshots and server-grading records; expose only bounded claims.
7. **Tests:** Local D1 migration, publication immutability, exact version joins, cross-lesson question rejection, role boundaries, self-review, concurrent publication, attempt batch rollback, owner isolation, retry idempotency, quota/write failure, and public DTO privacy.
8. **Documentation and CI:** update API/data-model/security docs and run all backend quality gates. Open a focused PR; do not merge it automatically.

## 9. Acceptance criteria

- [x] A published outcome version is immutable and retrievable by exact ID/version.
- [x] A mapping cannot reference a missing outcome version, lesson version, or question version.
- [x] A question from another lesson version is rejected even if its ID is valid.
- [x] Mapping criteria must exist in the exact referenced outcome version.
- [x] Only supported MCQ/selected-response tasks can be published in this slice.
- [x] Author, reviewer, and publisher responsibilities remain separated; self-review is denied.
- [x] A learner cannot submit or override mapping IDs, versions, outcome IDs, correctness, or roles.
- [x] Attempt and mapping snapshots are written atomically and remain tied to exact outcome, mapping, and lesson versions through composite foreign keys and evidence-query joins.
- [x] Legacy attempts without snapshots remain unattributed.
- [x] Public learner DTOs do not reveal answer keys or private review data.
- [x] Evidence statements are item-level and include inference limits; no mastery/CEFR certification claim is emitted.
- [x] D1 failure cannot produce a false success response or partial attempt.
- [x] Local D1, backend typecheck/Vitest/SQLite, and frontend typecheck/tests/build pass locally. GitHub Actions CI has not been run against this uncommitted worktree.

## 10. Current implementation status

Implemented on the local `main` checkout:

- Forward-only migration `0017_outcome_evidence_backend.sql` adds `learning_outcomes`, `outcome_task_mappings`, `outcome_task_mapping_tasks`, `outcome_review_requests`, `outcome_review_events`, and `attempt_outcome_mappings`.
- The migration adds exact composite foreign keys, supporting indexes, JSON/enum checks, outcome/mapping state transitions, published-version immutability, append-only review events, immutable attempt mapping snapshots, and `lesson_versions.outcome_mapping_required` (default `0` for legacy lessons).
- Role-protected APIs implement outcome draft/version creation, mapping draft/version creation, review submission, reviewer queue/detail/decision, and admin publication. Public reads expose only an exact published outcome version.
- Mapping validation checks criterion references and exact question-to-lesson ownership. Reviewers cannot be the submitter, mapping author, or outcome author.
- Attempt creation inserts published mapping snapshots after question snapshots in the same D1 batch. Lessons that opt into `outcome_mapping_required=1` cannot start without a published mapping; legacy lessons remain compatible and their attempts stay unattributed.
- Item-level observations are derived from the exact attempt/mapping/question snapshots and server-graded answer ledger. A supported claim is returned only for a correct response; excluded claims remain explicit. No duplicate answer/evidence ledger is introduced.
- Synthetic development seeds add A2 Requesting Clarification v1 and an additive v2 instructional-content upgrade. The v2 seed preserves immutable v1, copies exact question versions, and creates mapping v2. Seed review metadata is not a record of human pedagogical approval; this is not approved production curriculum or a validated CEFR assessment.
- Frontend completion results display item-level observations and inference limits without claiming proficiency or mastery.

Backend typecheck, 26 Vitest files / 135 tests, SQLite migration/seed/invariant verification, frontend typecheck/tests/build, and the full Wrangler Local D1 integration suite have passed. Local D1 coverage includes outcome authoring/review/publication, exact-version retrieval, cross-lesson rejection, published immutability, mapping snapshots, item-level evidence, forced snapshot-batch rollback, legacy-attempt non-attribution, and progress rebuild. No remote D1 operation, migration, deployment, or production change has been performed.

Still out of scope: delayed recall scheduling, parallel-form equivalence, transfer probes, constructed/performance evaluation, speaking/writing scoring, adaptive decisions, CEFR score conversion, and broad mastery/proficiency claims.


### Versioned A2 instructional content — 2026-11-29

Migration `0018_versioned_lesson_learning_content.sql` adds validated `learning_content_json` to immutable lesson versions. The A2 Requesting Clarification seed now includes a six-stage learner sequence (context, input, noticing, guided practice, independent practice, reflection), measurable success criteria, and functional clarification phrases. Public lesson and authenticated attempt DTOs expose only validated content from the published/attempt-pinned lesson version; admin authoring can replace or preserve it and reviewer details can inspect it. Independent writing practice is explicitly unscored and is not treated as performance evidence.

The frontend presents the instructional sequence before the MCQ assessment, then displays server-derived item-level evidence with explicit inference limits. Final local validation: backend typecheck; 26 Vitest files / 135 tests; SQLite migration/immutability verifier; Wrangler Local D1 integration (194.22s); frontend typecheck; 13 Vitest files / 52 tests; Vite production build (42 modules). No GitHub Actions CI, remote migration, deployment, or production change has been performed.
