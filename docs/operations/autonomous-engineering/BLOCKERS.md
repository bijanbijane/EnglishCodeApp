# Blockers and Recovery

## B-001 — Previous Local D1 result not captured
- Status: RESOLVED
- Re-run completed with durable log /tmp/englishcode-d1-local-final.log; exit 0, runtime 215.90s.

## B-002 — npm version outside backend declared range
- Status: MITIGATED
- Global npm 11.20.0; backend requires >=10.9.2 <11.
- Use transient npm 10.9.2. Do not change global toolchain or manifests.

## B-003 — Notion roadmap historical status
- Status: RESOLVED
- A dated milestone was appended to the canonical Notion roadmap; the page was opened in the panel. Historical snapshots were preserved.
- PR #55 is closed; its domain-contract commit is present in main history.

## B-004 — Remote synchronization
- Status: RESOLVED
- Commit 8647c0d7795b013561e9e22207025017b8f1a6b8 pushed to origin/main. Post-push fetch confirmed matching SHA and clean working tree.
- No force push or branch-protection bypass.
