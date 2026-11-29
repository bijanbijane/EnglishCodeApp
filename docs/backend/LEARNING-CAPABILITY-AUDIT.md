# Backend Learning Capability Audit

**Audit date:** 29 November 2026
**Pre-implementation baseline:** `main` at `86838c9bf033950254eb85f5789108f157f7b9e2`
**Implementation audit:** local `main` after migrations `0017_outcome_evidence_backend.sql` and `0018_versioned_lesson_learning_content.sql`
**Status:** Source-backed audit plus passing Wrangler Local D1 integration; no remote migration or deployment
**Scope:** Public content, authoring/review/publication, objective attempts, grading, progress, and evidence readiness

> The baseline is commit 86838c9; the implementation status below also includes the inspected, currently uncommitted local main worktree. Do not interpret those local changes as already present on remote main. Open PRs and feature branches are not treated as implemented baseline capabilities.

## 1. Executive finding

The backend supports an end-to-end **published multiple-choice lesson** workflow with authenticated learner attempts, immutable attempt snapshots, server-side option validation/grading, idempotent answer retries, completion scoring, and a derived progress projection. Migration `0017` adds versioned outcome/mapping persistence, author/reviewer/admin governance, exact-version attempt mapping snapshots, and server-derived item-level outcome observations. Migration `0018` adds validated instructional content to immutable lesson versions; the A2 Requesting Clarification v2 slice serves that content before its selected-response assessment.

It still does **not** provide a general evidence ledger with criterion aggregation/uncertainty, delayed-recall scheduling, transfer-equivalence model, constructed/performance evaluation, or explainable adaptive-decision record.

The seven exercise validators in `packages/learning-core/src/exercises.ts` are content-shape validators. They do not add backend authoring, publication, answer submission, grading, or evidence support for those exercise kinds.

## 2. Capability matrix

| Capability | Main implementation evidence | Status | Boundary |
|---|---|---|---|
| Published course/lesson reads | `apps/backend/src/modules/content/routes.ts`; content repository | Implemented | Public routes select published versions only |
| Public question DTO | Content route maps question ID/type/prompt/options/position | Implemented | Omits answer key and explanation |
| Lesson-version authoring | `apps/backend/src/modules/admin/routes.ts` | Implemented | Parser accepts only `multiple_choice`; answer key and explanation are private authoring fields |
| Review submission and decision | Admin routes + `content_review_requests/events` | Implemented | Role-protected; self-review is forbidden; review state is constrained |
| Admin publication | Admin routes and immutable published-version model | Implemented | Publication is an administrative action after approval |
| Learner attempt creation | `apps/backend/src/modules/learning/routes.ts` | Implemented | Requires session and a published lesson containing question versions |
| Attempt snapshot | `attempt_questions` | Implemented | Pins question/version/prompt/options/answer key/order/weight |
| Answer submission | Learning answer route | Implemented | Accepts a string option ID; validates membership in the snapshot options |
| Server-side grading | Learning answer route | Implemented | Equality against the private answer key; objective MCQ only |
| Idempotent answer retry | Unique attempt/question + conflict readback | Implemented | Same answer returns existing result; different answer conflicts |
| Attempt completion and score | Learning completion route | Implemented | Weighted objective percentage; unanswered questions count as incorrect |
| Progress projection | `user_progress` and completion batch | Implemented | Projection updates on the winning completion transition |
| Immutable learning event | Migration `0016`, `learning_events` | Implemented | Only `lesson_attempt_completed`; not a general evidence ledger |
| Learning outcome registry | `learning_outcomes`; exact-version public read; role-protected draft/version APIs | Implemented for versioned definitions | Outcome definitions remain provisional pending descriptor/pedagogical review |
| Outcome-to-question/activity linkage | `outcome_task_mappings`, `outcome_task_mapping_tasks`; scoped question ownership and publication validation | Implemented for MCQ/selected-response | Only exact published lesson/question versions; no free-response or performance tasks |
| Delayed recall scheduling | No review scheduling endpoint/state in audited API | Not implemented | Must not be implied by current progress history |
| Transfer probe/equivalence | No form-equivalence or transfer metadata contract | Not implemented | New wording alone is not proof of transfer |
| Criterion-level evidence | Derived from `attempt_outcome_mappings`, exact mapping tasks, `attempt_questions`, and server-graded `attempt_answers` | Item-level selected-response observations implemented | No aggregation rule, uncertainty model, delayed evidence, or general evidence ledger; claims remain bounded to sampled items |
| Adaptive decision record | No policy-versioned continue/practice/review/remediate/reassess record | Not implemented | Frontend recommendation must not be presented as backend decision |
| Scored writing/speaking/interaction | No constructed/performance evaluator workflow in audited API | Not implemented | May be formative/unscored only until governance and evaluator controls exist |

## 3. Exact supported vertical slice

The smallest defensible A2 implementation using the current backend is:

1. A published lesson version contains one or more multiple-choice question versions.
2. The learner starts an authenticated attempt; the backend pins the published lesson and assessment-policy versions and snapshots its questions.
3. The learner submits an option ID for a question in that owned, in-progress attempt.
4. The backend validates that the option exists in the attempt snapshot and compares it to the private answer key.
5. Same-answer retries are idempotent; a different answer for an already answered question returns conflict.
6. Completion computes a weighted percentage, updates `user_progress`, and inserts an idempotent `lesson_attempt_completed` event in the D1 batch.

For A2 Requesting Clarification, this path can support only a claim such as:

**“The learner selected a contextually appropriate clarification expression in the sampled written-dialogue multiple-choice task.”**

It does not support claims about spontaneous speaking, real-time conversational repair, independent writing, broad A2 proficiency, delayed retention, or transfer until those are separately designed and measured.

## 4. Schema and data-model observations

The current data model includes:
- `lesson_versions` and `question_versions` for versioned content; migration `0017` adds `outcome_mapping_required` (default `0` for legacy lessons);
- `assessment_policy_versions` for versioned scoring configuration;
- `lesson_attempts` and `attempt_questions` for owned attempts and immutable snapshots;
- `attempt_answers` for accepted objective answers;
- `learning_outcomes` and `outcome_task_mappings` for exact versioned outcome/task governance;
- `outcome_review_requests` and append-only `outcome_review_events` for review/publication history;
- `attempt_outcome_mappings` for immutable, exact-version attempt attribution;
- `user_progress` as a read projection;
- `learning_events` as an append-only completion fact.

Migration `0016_immutable_learning_events.sql` continues to record only `lesson_attempt_completed` and the completion/progress fact. Migration `0017_outcome_evidence_backend.sql` separately persists versioned outcome definitions, mapping/review state, exact question ownership, and immutable attempt mapping snapshots. Evidence observations are derived from those snapshots and `attempt_answers`; a duplicate answer ledger is deliberately avoided. Composite foreign keys and Local D1 tests verify lesson/question/attempt version alignment and batch rollback.

The A2 lesson opts into `outcome_mapping_required=1`; legacy lesson versions default to `0` and remain unattributed. The A2 seed is a synthetic development fixture whose review metadata explicitly says human review is not recorded.

## 5. Learning Core boundary

`packages/learning-core/src/exercises.ts` defines these content types:
- multiple-choice;
- gap-fill;
- reorder;
- transformation;
- error-spotting;
- matching;
- flashcard.

The validators check authoring-data shape and answer-bearing fields. The package README explicitly states that these validators do not implement backend submission or grading. Keep answer-bearing content server-side. Do not expose validated exercise packs to the frontend as if they were safe learner DTOs.

`packages/learning-core/src/lesson-design.ts` validates an eight-stage lesson blueprint and currently requires at least two attempts, a minimum score threshold of 70%, and delayed recall for its `mastery` field. That is a **content validator rule**, not a backend mastery engine or validated psychometric decision rule. The A2 clarification slice intentionally does not inherit this threshold or emit a mastery decision. Before using the blueprint for assessed learning, reconcile its fixed gate with outcome-specific criteria and the evidence limits documented in the Learning Science Foundation.

## 6. Security and correctness invariants to preserve

- Derive attempt ownership from the authenticated session, never from client-supplied user IDs.
- Keep answer keys and explanations out of public pre-answer content DTOs.
- Preserve immutable published versions and attempt snapshots.
- Keep grading and score calculation server-side.
- Preserve same-answer idempotency and different-answer conflict behavior.
- Keep completion, progress update, and immutable completion event in the existing D1 batch semantics.
- Snapshot only server-selected published outcome mappings in the attempt-creation D1 batch; never accept mapping identity or correctness from learner input.
- Derive item-level observations only from exact snapshots and server-calculated correctness; do not infer delayed recall, transfer, or mastery.
- Treat D1 write failure as failure; never show evidence/progress as saved when the batch did not commit.
- Do not add client-supplied CEFR level, outcome identity, score, role, or evaluator authority as trusted facts.
- Keep raw learner responses minimized and protected if future evidence records require them.

## 7. Recommended implementation sequence

### Gate A — domain contracts (implemented; pedagogical review remains open)

1. Review and freeze `OUTCOME-TAXONOMY.md`.
2. **Implemented in this branch:** typed outcome, success-criterion, evidence-requirement, and graph-edge contracts in `packages/learning-core/src/outcomes.ts`.
3. **Implemented in this branch:** pure validation for controlled vocabularies, positive version identity, observable criterion fields, evidence cardinality, known graph references, duplicate edges, and prerequisite-cycle detection.
4. **Implemented end to end for the first slice:** `OutcomeTaskMapping` is persisted and published through role-protected APIs; question ownership is checked against the exact lesson version; learner attempts snapshot only server-selected published mappings. Never accept outcome IDs or evaluator authority from learner answer submissions.
5. Keep evidence inference limits and the exact permitted A2 claim in the contract documentation.

The domain contracts bind an exact outcome version to lesson/question version identifiers, supported task/evidence types, criterion IDs, and bounded claims. The backend now performs the scoped question-to-lesson lookup, author/reviewer/admin transitions, publication, attempt snapshotting, and item-level evidence derivation. Domain tests and Local D1 integration pass. The contracts still do not implement delayed recall, transfer, performance evaluation, or mastery decisions.

### Gate B — backend mapping and tests (implemented for the first A2 slice)

1. Map the proposed contract to the existing lesson/question/attempt IDs and versions.
2. Determine whether a minimal outcome reference can be carried in existing versioned content without schema change; do not overload unrelated fields.
3. Add tests proving public DTOs omit outcome-private fields and answer keys.
4. Add tests proving attempt evidence is attributable to the exact published lesson/question versions and authenticated owner.
5. Test D1 batch failure, concurrent completion, duplicate completion, and progress/event consistency in Local D1.

### Gate C — delayed evidence and decisions (future work)

After pedagogical/descriptor review of the A2 pilot, design delayed evidence and any policy-versioned next-step decision. A new evidence table or event type is justified only by a concrete requirement that cannot be met safely by the existing immutable attempt snapshot and completion event.

Delayed recall requires an actual elapsed-time record and a separate attempt. Transfer requires a new context, aligned target/difficulty/response demands, and a documented equivalence rationale. Neither should be inferred from the existing `completed_count` or score.

## 8. Explicit non-goals for this audit

- No remote D1 migration, Production database mutation, or deployment.
- No new exercise submission or grading endpoint beyond the first MCQ/selected-response slice.
- No free-text, speech, AI grading, or learner profiling.
- No scheduler, queue, KV, R2, Durable Object, or paid provider.
- No claim of mastery, CEFR certification, efficacy, or transfer.
- No merge, deployment, remote operation, or production change.

## 9. Source files reviewed

- `docs/backend/API.md`
- `docs/backend/DATA-MODEL.md`
- `apps/backend/src/app.ts`
- `apps/backend/src/modules/content/routes.ts`
- `apps/backend/src/modules/learning/routes.ts`
- `apps/backend/src/modules/admin/routes.ts`
- `apps/backend/src/modules/outcomes/routes.ts`
- `apps/backend/src/modules/outcomes/repository.ts`
- `packages/learning-core/README.md`
- `packages/learning-core/src/types.ts`
- `packages/learning-core/src/lesson-design.ts`
- `packages/learning-core/src/exercises.ts`
- `packages/learning-core/src/outcomes.ts`
- `apps/backend/test/learning-core-outcomes.test.ts`
- `database/migrations/0010_content_review_workflow.sql`
- `database/migrations/0016_immutable_learning_events.sql`
- `database/migrations/0017_outcome_evidence_backend.sql`
- `database/seeds/0011_a2_requesting_clarification.sql` (legacy v1 fixture)
- `database/seeds/0012_a2_requesting_clarification_v2.sql` (versioned instructional-content upgrade; preserves v1)
- `scripts/verify_backend_sqlite.py`
- `scripts/verify_backend_d1_local.py`

This audit combines source inspection with passing backend typecheck/unit tests, SQLite migration/invariant verification, frontend typecheck/tests/build, and Wrangler Local D1 integration covering the A2 workflow, review/publication, exact-version mapping, evidence attribution, snapshot rollback, and legacy non-attribution. It does not certify pedagogical validity, broad CEFR proficiency, delayed retention, transfer, or Production behavior.


## 2026-11-29 — Versioned instructional content

Migration 0018 adds `lesson_versions.learning_content_json`. A validated learning-core contract now models the objective, success criteria, target expressions and ordered context/input/noticing/guided-practice/independent-practice/optional-reflection stages. Draft authoring can replace or preserve the field; reviewer details can inspect it; public lesson reads expose only published validated content. Attempt reads return content from the exact immutable lesson version pinned by the attempt. This adds learner-facing instruction, not productive-response grading, delayed recall, transfer equivalence, or adaptive decisions. See ADR-0005.
