# Test Results

Execution date: 2026-11-29 (local Mac; +0330)

| Command | Result |
|---|---|
| python3 scripts/verify_backend_sqlite.py | PASS; migrations and SQLite invariants, A2 v1/v2 seed replay and immutability |
| python3 -m py_compile scripts/verify_backend_sqlite.py scripts/verify_backend_d1_local.py | PASS |
| Backend npm run typecheck (transient npm 10.9.2) | PASS |
| Backend Vitest | PASS; 26 files, 135 tests |
| python3 scripts/verify_backend_d1_local.py | PASS; exit 0; 215.90s |
| Frontend npm run typecheck | PASS |
| Frontend npm test | PASS; 13 files, 52 tests (rerun after per-stage practice draft change) |
| Frontend npm run build | PASS; Vite 42 modules; content sync validated 2,138 vocabulary senses, 40 error-correction examples, one A2 lesson |
| git diff --check | PASS |
| staged secret-pattern scan | PASS; no matching private key/token/bearer patterns |
| git push origin main | PASS; remote main updated and re-fetched SHA matched local |

Local D1 suite confirmed D1 progress rebuild rollback and successful projection; Telegram HMAC/replay; session issue/revoke; published A2 content/outcome; mapping authoring/review/approval/admin publication; self-review denial; cross-lesson mapping rejection; published mapping immutability; exact attempt mapping snapshots; server-derived evidence and inference limits; forced snapshot batch rollback; legacy-attempt non-attribution; answer-key privacy; ownership; answer idempotency; concurrent completion; concurrent login replay; same-identity convergence; RBAC grant/revocation; review/audit cursor pagination; rate limiting/Retry-After; frontend API response compatibility.

The above are local validations only. No remote D1, Production deployment, or live Telegram bot validation was performed.
