# Engineering Decisions

## D-001 — Keep implementation on main
The owner explicitly requires all local implementation on main and prohibits workaround branches. Preserve the existing dirty worktree; do not reset or stash blindly.

## D-002 — Do not infer test success from process start
Remote process creation and a prior running PID are not test evidence. Record PASS only with captured final output and exit code.

## D-003 — Treat the Notion roadmap as planning context, repository as implementation authority
Notion's Outcome/Mapping section still reports PR #55 open and describes contracts-only work. GitHub shows PR #55 closed, and its outcome-contract commit is present in current main history; update the stale Notion status after the local implementation commit.

## D-004 — Keep learning evidence narrowly bounded
A selected-response MCQ can support only item-level recognition/selection under the sampled written-dialogue conditions. It must not imply spontaneous speaking, transfer, retention, mastery, or broad CEFR proficiency.

## D-005 — Keep costs and remote environments isolated
Only local D1 is in current execution scope. Do not run remote D1, deployment, or secret mutation commands.
