# Backend Data Model

**Store:** Cloudflare D1 / SQLite.  
**Canonical schema:** forward-only SQL under `database/migrations/`.  
**Main migration sequence:** `0001`–`0018` (migration `0017_outcome_evidence_backend.sql` adds the first outcome/evidence backend slice; `0018_versioned_lesson_learning_content.sql` adds immutable instructional content).

## Identity and security

| Table | Purpose | Invariants |
|---|---|---|
| `users` | Internal application account | Provider-independent stable ID |
| `external_identities` | Provider subject mapping | Unique provider/subject; Telegram numeric ID stored as text |
| `sessions` | Bearer session lifecycle | Token hash only; expiry and revocation enforced |
| `telegram_auth_replays` | Telegram initData replay protection | Unique fingerprint; no raw initData |
| `auth_rate_limits` | Login abuse control | HMAC-derived IP bucket; fixed UTC minute; no raw IP |
| `user_roles` | Server-side role grants | Active grants are checked server-side; no public grant API |
| `admin_audit_events` | Privileged action history | Allowlisted metadata, append-only behavior and keyset indexes |

## Catalog and immutable content

| Table | Purpose | Invariants |
|---|---|---|
| `courses` | Course catalog | Public reads expose published courses only |
| `lessons` | Stable lesson identity | Published pointer references its own published version |
| `lesson_versions` | Lesson content versions | Draft before publish; validated `learning_content_json` and questions are immutable after publication |
| `questions` | Stable source question identity | Private answer key; never in public DTO |
| `question_versions` | Versioned assessment content | Immutable after parent lesson version is published |
| `assessment_policy_versions` | Versioned scoring configuration | Immutable policy rows |

## Review workflow

| Table | Purpose | Invariants |
|---|---|---|
| `content_review_requests` | Review state for a lesson version | One request per version; controlled state machine; no self-review |
| `content_review_events` | Review history | Append-only; actor may be anonymized on account deletion |

First-admin bootstrap and subsequent role grants/revocations remain owner-controlled. There is no public role-grant endpoint. See `ADMIN-BOOTSTRAP.md`.

## Outcome registry and task mappings

| Table | Purpose | Invariants |
|---|---|---|
| `learning_outcomes` | Versioned learning-outcome definitions | Composite identity `(outcome_id, version)`; server-validated JSON; draft/reviewed/published lifecycle; published versions immutable |
| `outcome_task_mappings` | Bind one exact outcome version to one exact lesson version | Composite foreign keys; bounded supported/excluded claims; controlled lifecycle; published versions immutable |
| `outcome_task_mapping_tasks` | Bind mapping versions to exact question versions and success criteria | Question version must belong to the exact mapped lesson version; first slice permits only `multiple_choice` / `selected_response` |
| `outcome_review_requests` | Review one exact outcome/mapping bundle | One request per mapping version; submitter, reviewer and publisher roles remain separate; conditional state transitions |
| `outcome_review_events` | Append-only outcome review/publication history | Actor references may be anonymized on account deletion; event rows cannot be updated/deleted |

`lesson_versions.outcome_mapping_required` defaults to `0` for legacy content. A lesson that sets it to `1` cannot start a learner attempt unless it has a published outcome mapping. The A2 Requesting Clarification development fixture opts in. Its seed metadata explicitly records that human review is not recorded; it is not approved production curriculum.

## Assessment and progress

| Table | Purpose | Invariants |
|---|---|---|
| `lesson_attempts` | User-owned attempt | Pins lesson and assessment-policy versions; explicit state |
| `attempt_questions` | Per-attempt immutable question snapshot | Question ID/type/prompt/options/answer key/order/weight |
| `attempt_outcome_mappings` | Per-attempt immutable outcome/mapping snapshot | Pins exact outcome/mapping/lesson versions and bounded claims in the same D1 batch as question snapshots |
| `attempt_answers` | Accepted answer | Unique attempt/question; validated and graded by backend |
| `user_progress` | Read projection | Updated only by winning completion transition |
| `learning_events` | Immutable learning facts | Append-only lesson-attempt completion events; unique event type/aggregate |

Attempts retain their own snapshots. Historical source content is not guessed or rewritten during version backfill.

Migration `0016_immutable_learning_events.sql` creates `learning_events`, adds lookup indexes, backfills qualifying completed attempts and prevents direct updates/deletes. Parent-user cascade remains available for a controlled account-erasure workflow. Event uniqueness on `(event_type, aggregate_id)` makes completion-event insertion idempotent.

Migration `0017_outcome_evidence_backend.sql` adds the outcome registry, exact-version task mappings, review/publication history, composite ownership keys, immutability/state-machine triggers, and immutable attempt mapping snapshots. Attempt creation inserts mapping snapshots after question snapshots in the same D1 batch; an injected D1 failure proves that earlier inserts roll back. Legacy attempts without mapping snapshots remain unattributed.

Migration `0018_versioned_lesson_learning_content.sql` adds a JSON-object `lesson_versions.learning_content_json` column. The `learning-core` contract validates a fixed instructional sequence (context, input, noticing, guided practice, independent practice, optional reflection), objective, measurable success criteria and target-language examples. Draft authoring can replace or preserve the field; publication freezes it with the lesson version. Public lesson reads and attempt reads expose only validated content from the exact published/attempt-pinned lesson version. Existing lessons default to `{}` and return `learningContent: null`. The synthetic A2 seed keeps the original v1 and mapping v1 immutable; seed 0012 adds v2 and mapping v2 for the staged instructional sequence.

Outcome observations are derived by joining `attempt_outcome_mappings`, `outcome_task_mapping_tasks`, `attempt_questions`, `attempt_answers`, and the owning `lesson_attempts` row. The backend uses only server-calculated `is_correct`; a supported claim is returned only for a correct response. This is item-level selected-response evidence, not a general evidence ledger or criterion aggregation engine.

The ledger currently represents `lesson_attempt_completed`; it is not a general event bus or a cumulative-assessment result store. The mutable `user_progress` table remains a projection. The existing rebuild script is SQLite-specific; a D1-compatible deterministic rebuild remains to be implemented.

## Retention

- Replay fingerprints: deleted after expiry in bounded batches.
- Rate-limit buckets: deleted after 48 hours in bounded batches.
- Unrevoked expired sessions: retained at least seven days after expiry.
- Revoked sessions: retained at least 30 days after revocation.
- Review and audit history is append-only; actor references may be anonymized to support account deletion.
- Published outcome/mapping definitions and mapping task rows are immutable; mapping/attempt snapshots retain exact version identity.
- Attempt mapping snapshots cascade with their owning attempt; evidence queries always enforce attempt ownership and exact lesson/question version joins.
- Learning events are retained as immutable facts while their owning account exists; parent-user deletion follows the controlled cascade path.

## Invariants

- Parameterized SQL only.
- Foreign keys, unique indexes, CHECK constraints and triggers enforce durable rules.
- UTC ISO-8601 timestamps.
- Synthetic fixtures only.
- Binary media belongs in private object storage only if that capability is separately approved; D1 stores metadata/object keys.
- Migrations are never rewritten after being applied to a shared database.

## Branch history warning

Older feature branches contain incompatible initial schemas and migration histories. Do not merge their old numbered migrations into main. Port code only after schema mapping and forward-only migration review.
