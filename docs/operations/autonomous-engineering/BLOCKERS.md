# Blockers and Recovery

## B-001 — Previous Local D1 result not captured
- Status: RESOLVED
- Re-run completed with durable log /tmp/englishcode-d1-local-final.log; exit 0, runtime 215.90s.

## B-002 — npm version outside backend declared range
- Status: MITIGATED
- Global npm 11.20.0; backend requires >=10.9.2 <11.
- Use transient npm 10.9.2. Do not change global toolchain or manifests.

## B-003 — Notion roadmap historical status
- Status: IN_PROGRESS
- Notion roadmap last edited 2026-11-28 still contains historical entries stating PR #55 open/unmerged and backend persistence unimplemented.
- GitHub PR #55 is closed and domain-contract commit e091165db13f92e594aa9618b3a6125710508f12 is present in main history.
- Append a dated milestone and current correction; preserve historical entries as historical snapshots.

## B-004 — Remote synchronization
- Status: PENDING
- No commit/push yet. Re-verify repository, branch and status before commit; fetch origin and inspect before push.
- Never force-push or bypass protection.
