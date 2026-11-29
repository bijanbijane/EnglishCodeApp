# Backend Learning Capability Audit

**Audit date:** 29 November 2026  
**Audited baseline:** `main` at `d66bf36e0b6102c0315ffe2415ec2ab927aa5ab7`  
**Status:** Source-backed baseline audit, updated with the first domain-contract implementation; not a runtime or Local D1 test  
**Scope:** Public content, authoring/review/publication, objective attempts, grading, progress, and evidence readiness

> This audit describes code and schema visible on the stated main commit. Open PRs and feature branches are not treated as implemented baseline capabilities.

## 1. Executive finding

The current backend supports an end-to-end **published multiple-choice lesson** workflow with authenticated learner attempts, immutable attempt snapshots, server-side option validation/grading, idempotent answer retries, completion scoring, and a derived progress projection.

It does **not** yet provide a general learning-outcome registry, outcome-to-task mapping, criterion-level evidence ledger, delayed-recall scheduler, transfer-equivalence model, or explainable adaptive-decision record.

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
| Learning outcome registry | No outcome tables/API in audited schema or API contract; pure TypeScript outcome contract now exists in `packages/learning-core/src/outcomes.ts` | Domain contract implemented; persistence/API not implemented | Requires governance, publication workflow, and backend mapping |
| Outcome-to-question/activity linkage | Pure TypeScript `OutcomeTaskMapping` now binds exact outcome, lesson, question-version and criterion identifiers | Domain contract implemented; backend persistence and attempt snapshot attribution not implemented | Backend must verify question-to-lesson ownership and snapshot the mapping/version before it can attribute an attempt |
| Delayed recall scheduling | No review scheduling endpoint/state in audited API | Not implemented | Must not be implied by current progress history |
| Transfer probe/equivalence | No form-equivalence or transfer metadata contract | Not implemented | New wording alone is not proof of transfer |
| Criterion-level evidence | No general evidence record, evaluator provenance, uncertainty, or limitation contract | Not implemented | Existing score is an attempt-level percentage |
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
- `lesson_versions` and `question_versions` for versioned content;
- `assessment_policy_versions` for versioned scoring configuration;
- `lesson_attempts` and `attempt_questions` for owned attempts and immutable snapshots;
- `attempt_answers` for accepted objective answers;
- `user_progress` as a read projection;
- `learning_events` as an append-only completion fact.

Migration `0016_immutable_learning_events.sql` constrains the event type to `lesson_attempt_completed`, enforces uniqueness by event type and aggregate, and prevents direct updates/deletes. Its payload records attempt, lesson, lesson version, assessment policy version, score, and completion timestamp. It does not contain a versioned outcome reference, criterion-level result, task-form equivalence, evidence category, evaluator provenance, or adaptive policy decision.

The schema is sufficient for the current objective attempt flow. This audit does **not** establish a need for an immediate migration. First define and review the outcome/evidence contracts, then map the exact persistence gap to a forward-only migration if needed.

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

`packages/learning-core/src/lesson-design.ts` validates an eight-stage lesson blueprint and currently requires at least two attempts, a minimum score threshold of 70%, and delayed recall for its `mastery` field. That is a **content validator rule**, not a backend mastery engine or validated psychometric decision rule. The new product foundation must not inherit this threshold as a universal mastery criterion. Before using this blueprint for assessed learning, reconcile its fixed mastery gate with outcome-specific criteria and the evidence limits documented in the Learning Science Foundation.

## 6. Security and correctness invariants to preserve

- Derive attempt ownership from the authenticated session, never from client-supplied user IDs.
- Keep answer keys and explanations out of public pre-answer content DTOs.
- Preserve immutable published versions and attempt snapshots.
- Keep grading and score calculation server-side.
- Preserve same-answer idempotency and different-answer conflict behavior.
- Keep completion, progress update, and immutable completion event in the existing D1 batch semantics.
- Treat D1 write failure as failure; never show evidence/progress as saved when the batch did not commit.
- Do not add client-supplied CEFR level, outcome identity, score, role, or evaluator authority as trusted facts.
- Keep raw learner responses minimized and protected if future evidence records require them.

## 7. Recommended implementation sequence

### Gate A — domain contracts (no migration)

1. Review and freeze `OUTCOME-TAXONOMY.md`.
2. **Implemented in this branch:** typed outcome, success-criterion, evidence-requirement, and graph-edge contracts in `packages/learning-core/src/outcomes.ts`.
3. **Implemented in this branch:** pure validation for controlled vocabularies, positive version identity, observable criterion fields, evidence cardinality, known graph references, duplicate edges, and prerequisite-cycle detection.
4. **Implemented as a pure domain contract:** `OutcomeTaskMapping` pins an outcome version to lesson and question version identifiers and the applicable success criteria. Next, implement a backend-owned mapping persistence/publication workflow only after Local D1 transaction and snapshot behavior are tested; never accept outcome IDs or evaluator authority from learner answer submissions.
5. Keep evidence inference limits and the exact permitted A2 claim in the contract documentation.

The new contracts now include `OutcomeTaskMapping`, which binds an exact outcome version to lesson/question version identifiers, supported task/evidence types, criterion IDs, and bounded claims. The validator cannot prove the question belongs to the lesson; a backend authoring/publication workflow must perform that scoped lookup. The contracts do not provide persistence, API routes, publication governance, grading, learner evidence capture, or mastery decisions. Their tests are authored in `apps/backend/test/learning-core-outcomes.test.ts`; execution remains pending in a repository checkout.

### Gate B — backend mapping and tests

1. Map the proposed contract to the existing lesson/question/attempt IDs and versions.
2. Determine whether a minimal outcome reference can be carried in existing versioned content without schema change; do not overload unrelated fields.
3. Add tests proving public DTOs omit outcome-private fields and answer keys.
4. Add tests proving attempt evidence is attributable to the exact published lesson/question versions and authenticated owner.
5. Test D1 batch failure, concurrent completion, duplicate completion, and progress/event consistency in Local D1.

### Gate C — evidence and decisions

Only after Gate A/B review, design criterion-level evidence and a policy-versioned next-step decision. A new evidence table or event type is justified only by a concrete requirement that cannot be met safely by the existing immutable attempt snapshot and completion event.

Delayed recall requires an actual elapsed-time record and a separate attempt. Transfer requires a new context, aligned target/difficulty/response demands, and a documented equivalence rationale. Neither should be inferred from the existing `completed_count` or score.

## 8. Explicit non-goals for this audit

- No migration or database mutation.
- No new exercise submission or grading endpoint.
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
- `packages/learning-core/README.md`
- `packages/learning-core/src/types.ts`
- `packages/learning-core/src/lesson-design.ts`
- `packages/learning-core/src/exercises.ts`
- `packages/learning-core/src/outcomes.ts`
- `apps/backend/test/learning-core-outcomes.test.ts`
- `database/migrations/0010_content_review_workflow.sql`
- `database/migrations/0016_immutable_learning_events.sql`

This is a source inspection, not an execution test. Endpoint behavior, D1 concurrency, and batch atomicity still require the repository's prescribed test suite and real Local D1 integration.
