# Recovery Checkpoint

- Timestamp: 2026-11-29 23:13 +0330
- Repository: bijanbijane/EnglishCodeApp
- Remote: https://github.com/bijanbijane/EnglishCodeApp.git
- Branch: main
- Latest implementation commit: 8647c0d7795b013561e9e22207025017b8f1a6b8
- origin/main: 8647c0d7795b013561e9e22207025017b8f1a6b8
- Working tree: clean after push.
- Current task: start next roadmap milestone; A2 objective instructional/evidence slice is committed and synchronized.

## Verified changes
- Migration 0017: versioned learning outcomes, task mappings, review/publication workflow, append-only audit, exact attempt mapping snapshots.
- Migration 0018: immutable validated lesson learning content JSON.
- Backend: author/reviewer/admin role separation, self-review denial, publication guards, exact lesson/question ownership, attempt snapshots, server-derived item-level evidence and inference limits.
- Frontend: six-stage A2 instructional sequence, target expressions, objective/success criteria, self-check, MCQ assessment handoff.
- Guided/independent practice draft input is unscored, not sent to server, not persisted as performance evidence, and separate per stage; integration test verifies each draft survives navigation without leaking into the other stage.
- A2 seed 0012: additive v2 lesson and mapping; published v1 preserved.
- ADR-0005 and backend/product docs updated.
- Notion roadmap updated with a dated milestone, test evidence, scope limits, local-only database state, and next roadmap steps.

## Tests and exact results
- python3 scripts/verify_backend_sqlite.py: PASS (including idempotent seed 0012 and immutable v1/v2 checks).
- python3 -m py_compile scripts/verify_backend_sqlite.py scripts/verify_backend_d1_local.py: PASS; generated __pycache__ removed.
- Backend typecheck: PASS using transient npm 10.9.2.
- Backend Vitest: PASS, 26 files / 135 tests.
- Wrangler Local D1 integration: PASS, exit 0, runtime 215.90s. Confirms D1 progress rebuild atomicity and complete suite for Telegram HMAC/replay, sessions, A2 content/outcome, mapping author/review/publication, self-review denial, cross-lesson rejection, immutability, snapshots/evidence, rollback, legacy non-attribution, ownership, idempotency, concurrency, RBAC, pagination, rate limiting and frontend API compatibility.
- Frontend typecheck: PASS.
- Frontend Vitest: PASS, 13 files / 52 tests; rerun after separate per-stage practice drafts were added.
- Frontend build: PASS, 42 modules; content sync validated 2,138 vocabulary senses, 40 error-correction examples and one A2 lesson.
- git diff --check: PASS.
- Staged secret-pattern scan: no private-key, GitHub token, API key, or bearer-token patterns found.
- Remote push: PASS; GitHub reported main updated from 86838c9 to 8647c0d. Follow-up fetch confirmed HEAD equals origin/main and working tree clean.

## Safety
- Local D1 only. Migration 0018 applied locally. No remote database, Production config, secrets, deployment or paid infrastructure touched.
- Preserve published v1 and v2; never rewrite applied migrations.
- Do not force-push or bypass branch protection.

## Exact next actions
1. Re-read Notion roadmap and backend/product evidence constraints.
2. Inspect current repository for any newly landed remote commits and clean worktree before further edits.
3. Design the next A2 delayed-recall/transfer increment from explicit requirements: separate attempt, actual elapsed-time capture, new context/wording, aligned difficulty/response demand, documented equivalence, provenance and inference limits.
4. Do not claim retention or transfer until separate Local D1-tested flows produce valid observations.
5. Keep productive writing/speaking unscored until a separate evaluator, versioned rubric, provenance and access/retention controls are implemented.
