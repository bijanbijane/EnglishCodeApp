# Branch coverage matrix — 2026-11-28

## Scope and method

- Repository: `bijanbijane/EnglishCodeApp`; destination: `main`.
- Snapshot after PR #45 was squash-merged. Main SHA at snapshot: `28f0338948991e05a34e00ea0b17d48b1456d174`.
- Remote branch inventory: 49 branches including `main` (48 non-main). The GitHub branch search returned 49 entries and no next page. Local-only branches cannot be observed through the connected GitHub repository API and are not claimed as inspected.
- For each remote branch, the tip SHA was fetched and its compare against the current `main` was run. Ahead/behind are commit-ancestry counts, not unique behavioral changes. Squash-merged changes can remain ahead in ancestry while their tree/content is already in main; these were assessed against merged PRs and current-main artifacts where evidence was available.
- Merge base and compare distances are recorded for traceability. The matrix is a dated checkpoint; refresh before any subsequent integration.
- No force-push, branch deletion, remote database write, migration, secret mutation, production action or paid service activation was performed.

## Status vocabulary

- **Fully integrated** — the branch's useful change set is represented in main, with merged PR or mainline evidence.
- **Partially integrated — remaining items tracked** — some behavior is present; residual changes need separate validation/review.
- **Reimplemented in main** — the old implementation is superseded by the current architecture; useful behavior was retained through a current implementation.
- **Already present in main — verified** — branch tip is an ancestor of main or the feature is evidenced by the current main artifact / merged PR.
- **Blocked** — a specific security, privacy, cost, editorial or technical gate prevents safe integration.

## Branch coverage

| Remote branch | Tip SHA | Merge base | Ahead / behind | Unique change area observed | Disposition / evidence |
|---|---|---|---:|---|---|
| `main` | `28f0338948991e05a34e00ea0b17d48b1456d174` | — | 0 / 0 | Current baseline | Baseline |
| `backend/dev-live-smoke` | `87bc70a7fb17c88073d73c7e01fe2f8a9f969cea` | `688ef4f59dba3d8465bd30b84cfb9ea07fc428f4` | 1 / 94 | Development HTTP smoke script variant | Fully integrated — current main smoke script covers the same six HTTP/privacy checks and adds bounded retry handling; main blob SHA `98682c597ec64ad329be9dd159de7477aba47ad2` |
| `backend/dev-live-smoke-v2` | `61202451cb7033a5c600d0cf4c96de598a5b27f3` | `b5967103ba46b1479008fc3dd862385ace4a7607` | 1 / 90 | Earlier smoke script variant | Fully integrated — current main smoke script is a behavioral superset with bounded retry handling; main blob SHA `98682c597ec64ad329be9dd159de7477aba47ad2` |
| `backend/dev-live-smoke-v3` | `33128a6495cbaa35895df59bb301c89f258f8508` | `29c2b756d21aa0282d704d196acd8226dfad7bed` | 1 / 89 | Latest smoke script variant | Fully integrated — current main smoke script is a behavioral superset with bounded retry handling; main blob SHA `98682c597ec64ad329be9dd159de7477aba47ad2` |
| `ci/backend-wrangler-dry-run` | `33ff18b109cb629b2bc4caf6418585e436e618ad` | `15b9b47c32e5f0a04542d946d61679f62b15f47c` | 1 / 15 | Backend CI Wrangler dry-run | Already present in main — verified against current backend CI policy |
| `docs/a1-assessment-mainline-reconciliation` | `1adc37f6a80ffca3795d72d7415b2b35bac1e4a2` | `15b9b47c32e5f0a04542d946d61679f62b15f47c` | 1 / 15 | Assessment contract reconciliation | Partially integrated — A1 contract docs were added with PR #28; remaining branch wording requires comparison with current contracts |
| `docs/backend-architecture-v2` | `2f3ebb4149d95503680b348955624b159e233b3e` | `60b0e22c04667e148f64e631ae9bd5ff09b1f084` | 1 / 742 | Legacy backend architecture and implementation plan | Reimplemented in main — current modular backend architecture supersedes V2; no wholesale merge |
| `docs/backend-status-refresh-2026-11-27` | `108985dbde2a25e942116938396d79d0e85abb50` | `f3671f2194e562fc194d23e9602b768455d8e483` | 20 / 21 | Backend status, migration and operations docs | Partially integrated — branch PR #23 closed unmerged; stale status claims must be reconciled, not copied wholesale |
| `docs/mainline-status-and-migrations-0016` | `0682e34bcb3dfa7b167bb65d3379bcc7b1bb327c` | `15b9b47c32e5f0a04542d946d61679f62b15f47c` | 3 / 15 | Migration 0016 documentation | Partially integrated — main includes migration 0016 and current migration guidance; residual wording needs diff review |
| `docs/mainline-status-refresh-2026-11-28` | `f46bee464d78e3ebfa95d152e6a2843281ba76ef` | `15b9b47c32e5f0a04542d946d61679f62b15f47c` | 7 / 15 | Mainline architecture/data-model/status docs | Partially integrated — current docs have moved beyond this snapshot; retain only still-accurate deltas |
| `docs/reconcile-main-baseline-2026-11-28` | `e3ece4b2658c815c24859824adeddd5c50743434` | `533cab6821b39191338473e8fb13ce89c8013589` | 6 / 7 | Baseline SHA references in six docs | Already present in main — verified in current baseline documentation |
| `feat/a1-foundations-curriculum` | `726d638f1209c46489e0f79e1bfe8bc09d5d942c` | `f3671f2194e562fc194d23e9602b768455d8e483` | 33 / 21 | Nine A1 units, 45 lessons, 180 MCQ items, seed/SQL verification and assessment docs | Fully integrated — PR #28 merged as `9798020de379c438db5485661299ab2f79d12c58`; remains a partial recognition-focused A1 foundation, not a four-skill course |
| `feat/admin-author-version-pagination` | `7f3b064d43f2d6a8552f22971379044043e285e6` | `38c1f73076f0bd36c77971564891704ea5f85dcb` | 4 / 41 | Author version pagination | Fully integrated — PR #26's corrected keyset pagination merged as `4e52df5910e913b7af95733a8ca3f40aa2ee738b` |
| `feat/backend-admin-reads` | `1b77a8f4c1ca57dec34558a67d02a1a1ac538d73` | `1f75d5a47409744ee503be209d829cb57943c842` | 2 / 674 | Admin audit feed, review pagination and indexes | Reimplemented in main — current admin routes and later migrations provide the compatible behavior; old migration numbers conflict with current history |
| `feat/backend-architecture-v3` | `1f75d5a47409744ee503be209d829cb57943c842` | `1f75d5a47409744ee503be209d829cb57943c842` | 0 / 674 | Backend architecture V3 baseline | Already present in main — verified; branch tip is an ancestor |
| `feat/backend-domain-foundation` | `60b0e22c04667e148f64e631ae9bd5ff09b1f084` | `60b0e22c04667e148f64e631ae9bd5ff09b1f084` | 0 / 742 | Domain foundation baseline | Already present in main — verified; branch tip is an ancestor |
| `feat/backend-foundation` | `963ed19ea2453f5ba6e14b185e62222804b1fe8d` | `0f4f06c0ef80a6bdd461df06c9dd044eacb17f2d` | 36 / 800 | Legacy backend scaffold, auth and migrations 0001/0002 | Reimplemented in main — current modular architecture and auth flow supersede this incompatible scaffold |
| `feat/backend-progress-projection-rebuild` | `cb289e62a660201948d84749bd1409752b2c186f` | `23ab4815ef7b074f525797501bc64e8cac18c7f2` | 12 / 5 | Internal D1 progress rebuild helper and tests | Fully integrated — PR #41 merged as `9c46846f2bfdf57d6314f5820dc41fc728213aa0`; Local D1 rollback validation completed in PR #44 |
| `feat/backend-review-pagination-main` | `8cf8afc3f3a307939421ae858963ba3ba57ca436` | `7ba3d97d29f520a6e5cb86e6965d0df7342896e3` | 20 / 175 | Admin review pagination, audit feed, old migration 0011 and deployment docs | Reimplemented in main — compatible admin behavior is present; old migration 0011 conflicts with current migration numbering |
| `feat/curated-course-source-integration` | `d5099790751b51497b1e2f314a1a91b526cff11c` | `f3671f2194e562fc194d23e9602b768455d8e483` | 77 / 21 | Licensed samples, vocabulary/error-correction datasets and grammar exercise pack | Partially integrated — PR #21's safe learning-library subset merged; PR #22 closed unmerged. Grammar answer keys and grading run in the browser, violating server-authoritative grading. Keep assessed exercises blocked until grading/answer keys move server-side; retain attribution/licence obligations |
| `feat/frontend-architecture-audit` | `6fe1c7ff45c3d9bbb28eac38fb63f0234a6fcf25` | `60b0e22c04667e148f64e631ae9bd5ff09b1f084` | 10 / 742 | Frontend architecture and Telegram host decision docs | Reimplemented in main — current React/Vite structure and accepted architecture docs supersede the old branch |
| `feat/frontend-learning-history` | `ece2cfd38e5a1540d916857308b1eeaba0b1d7d1` | `87d36b7a74aebbfeb3a4bd1c1f34e521c430486b` | 18 / 6 | Paginated learner history API hook and UI | Fully integrated — PR #40 merged as `23ab4815ef7b074f525797501bc64e8cac18c7f2` |
| `feat/frontend-modular-foundation` | `8b97a1e8fcd2496c898480c62eda1466872f92c8` | `995ffc52eba1d8331882b7ecf6458a8b2c3580e9` | 56 / 466 | Older frontend module layout, design tokens and worker config | Reimplemented in main — current React 19/Vite app and extracted hooks/platform adapter supersede the old structure; review only any still-missing accessibility token behavior |
| `feat/immutable-learning-events` | `30fded8726f936f7a8c3ce89703f696e52c093e5` | `d889f768015cbec7cf5a3bc847ea731ac4f01027` | 16 / 40 | Alternative immutable event ledger plus author pagination | Fully integrated — canonical event ledger is PR #25; author pagination is PR #26. Do not merge this duplicate 0016 migration path |
| `feat/immutable-learning-events-mainline` | `facb4e2882caa030aa9a00b9653bd8650ae9afd0` | `f3671f2194e562fc194d23e9602b768455d8e483` | 21 / 21 | Canonical immutable completion events and migration 0016 | Fully integrated — PR #25 merged as `732199089f82fe57b2fea89f33fcdedad1713e45`; migration 0016 is present in main |
| `feat/minimal-app-foundation` | `661effff51d1582db197b46639c1bb768fd75de1` | `49c19b17a78129a68c10a467cf894593959ad205` | 1 / 798 | Early lesson/answer vertical slice | Reimplemented in main — current API, attempts and React application supersede this initial scaffold |
| `feat/open-learning-content-module` | `13a8984639555b7f2b0f05a447b8f4b83d51f319` | `f3671f2194e562fc194d23e9602b768455d8e483` | 65 / 21 | Supplementary open learning content, source register and content sync | Fully integrated — PR #21 merged as `06925ec6e28030b35348a1fdbabcc001e5074382` |
| `feat/server-side-exercise-contracts` | `42426bd78b9a2b1ec345c3fb99d27811c60cb636` | `15b9b47c32e5f0a04542d946d61679f62b15f47c` | 4 / 15 | Learning-core exercise contracts and backend exercise tests | Fully integrated — both `packages/learning-core/src/exercises.ts` and `apps/backend/test/learning-exercises.test.ts` are present in main with byte-identical Git blob SHAs to this branch (`9cce7ff917ffcfd62ffbca9e97f066ad948ccfef` and `7bdc2fa526f8a73237a8d9a3fefa8d757b783c22`) |
| `feat/telegram-learning-experience` | `6fe1c7ff45c3d9bbb28eac38fb63f0234a6fcf25` | `60b0e22c04667e148f64e631ae9bd5ff09b1f084` | 10 / 742 | Telegram Mini App and frontend architecture docs | Reimplemented in main — current platform adapter and accepted docs supersede this old documentation branch |
| `feat/telegram-start-mini-app-launch` | `84389d31ab1217b1bb1ee7dbd46f581a167d11e1` | `ac348f70a6839abeb38241fb5561debc60881d7d` | 3 / 49 | Webhook Mini App launch button changes | Reimplemented in main — PR #24 adds environment-bound HTTPS URL validation and safe omission on invalid config |
| `feat/telegram-webhook-dev` | `dbaf2c6e6d5c5ddc048d9e81067b9e9afd8a1b49` | `dbaf2c6e6d5c5ddc048d9e81067b9e9afd8a1b49` | 0 / 55 | Development Telegram webhook | Already present in main — verified; branch tip is an ancestor |
| `fix/author-version-pagination-order` | `1f821e690e5c90bd47c4b7db4eadc89b354d080a` | `f3671f2194e562fc194d23e9602b768455d8e483` | 12 / 21 | Stable author-version keyset pagination and tie-break ordering | Fully integrated — PR #26 merged as `4e52df5910e913b7af95733a8ca3f40aa2ee738b` |
| `fix/backend-npm10-vitest-install` | `a15a662d06ad62bbd44097d8a9d44a9681c5abd2` | `f3671f2194e562fc194d23e9602b768455d8e483` | 5 / 21 | npm 10 / Vitest installation workaround | Reimplemented in main — compatible npm 10.9.2 workflow and audit path are present through later mainline CI changes; no need to merge this branch |
| `fix/backend-p0-correctness` | `d9734f916712b81719f822c8356ac3e7aa7f734a` | `d9734f916712b81719f822c8356ac3e7aa7f734a` | 0 / 728 | Backend P0 correctness fixes | Already present in main — verified; branch tip is an ancestor |
| `fix/telegram-mini-app-url-config` | `c9c4c87a9c481e311d9ab72f16908f47f8bc7c59` | `f3671f2194e562fc194d23e9602b768455d8e483` | 14 / 21 | Environment-aware Mini App URL with HTTPS validation | Fully integrated — PR #24 merged as `56134fc9697df8fd4d875c36aece846a8aa27aff` |
| `fix/telegram-webhook-reapply-secret` | `742ff205d87fab34590b01ef95da8e2280ceb465` | `acb7590a7c370302bbf18cffedd852a026f350a8` | 2 / 54 | Webhook secret re-registration behavior | Fully integrated — main always reapplies the configured secret, verifies URL and exact allowed_updates, and reports reconfigured vs registered; current main setup flow is stronger than this older branch |
| `fix/telegram-webhook-reapply-secret-v2` | `3c627147a94e6999b68d9a9e5d9c2af56000c3a3` | `3c627147a94e6999b68d9a9e5d9c2af56000c3a3` | 0 / 52 | Follow-up webhook secret reconfiguration | Already present in main — verified; branch tip is an ancestor |
| `infra/cloudflare-dev-wrangler` | `392ef400701cdd751c77c0030fcf67a822449412` | `7ba3d97d29f520a6e5cb86e6965d0df7342896e3` | 2 / 175 | Development Worker environment/bindings | Reimplemented in main — current isolated dev Worker/D1 bindings supersede this older configuration |
| `infra/cloudflare-free-tier-foundation` | `dd5976a47ef680af8a2ba5a242939827b5ffde93` | `f3671f2194e562fc194d23e9602b768455d8e483` | 117 / 21 | Workers AI speech transcription, microphone UI, migration 0017 and quota controls | Blocked — PR #20 remains Draft/open. Requires explicit owner approval for audio processing/privacy and cost envelope, real Telegram/Android/browser validation, actual development quota smoke, and canonical migration 0016 ordering. No paid fallback or production activation |
| `integration/branch-consolidation` | `f07d50fa92c1f0af94a595aabe592ecb2513e3ce` | `f07d50fa92c1f0af94a595aabe592ecb2513e3ce` | 0 / 579 | Prior consolidation branch | Already present in main — verified; PR #8 was merged and branch tip is an ancestor |
| `integration/complete-branch-consolidation-2026-11` | `019834eedd72c9b8739e2b19ac048d33a6c53a8e` | `f3671f2194e562fc194d23e9602b768455d8e483` | 18 / 21 | Operational branch audit and integration notes | Fully integrated — PR #29 merged; `docs/operations/branch-consolidation-audit-2026-11-27.md` exists in main |
| `refactor/frontend-attempt-lifecycle` | `e6b11372b725f4c882cac19c553f3c39afa399c3` | `3d2bdae1d5e5d8eb7d95efdf52e52bb7c38b5289` | 4 / 9 | Attempt lifecycle hook and stale-response protection | Fully integrated — PR #37 merged as `4689d9643bc505482d4392424753cdd82c67a7cd` |
| `refactor/frontend-course-catalog-hook` | `1ff6fabe408c6df6c67cd3ee3127488023d2d0d5` | `4689d9643bc505482d4392424753cdd82c67a7cd` | 3 / 8 | Course catalogue hook and stale request suppression | Fully integrated — PR #38 merged as `533cab6821b39191338473e8fb13ce89c8013589` |
| `refactor/frontend-progress-hook` | `15d34f0ea55239b57b94b245cfca24eff8db395d` | `502da527dde925345015831772c4870cf3590537` | 4 / 10 | Learner progress hook and stale-response suppression | Fully integrated — PR #36 merged as `3d2bdae1d5e5d8eb7d95efdf52e52bb7c38b5289` |
| `refactor/frontend-telegram-platform-adapter` | `32f56c60f51ce0fd2021b721e5fd7aa7d0361c2b` | `e3bc5e5c19f995df234c2f0f4546b613c61d8685` | 3 / 11 | Telegram host bridge isolation | Fully integrated — PR #35 merged as `502da527dde925345015831772c4870cf3590537` |
| `test/backend-concurrent-answer-conflicts` | `a563cf946541ab11729700b18a5739a73b5160fc` | `9c46846f2bfdf57d6314f5820dc41fc728213aa0` | 2 / 4 | Concurrent conflicting answer-write Local D1 test | Fully integrated — PR #42 merged as `bb6270f9f153fca54c00f1d6a4e5072f82d0e144` |
| `test/d1-content-review-negative-paths` | `d8692edc296b7093b0e4e8ffc6560c797c146bff` | `2bab5afcb5993ded4a46eccea6223cf2000fb095` | 3 / 1 | Pending/rejected review publication denial, self-review denial and public-content immutability | Fully integrated — PR #45 merged as `28f0338948991e05a34e00ea0b17d48b1456d174`; Backend CI succeeded on exact PR head |
| `test/d1-progress-history-isolation` | `675648d29c675022135189b4903ea7b05012ef07` | `bb6270f9f153fca54c00f1d6a4e5072f82d0e144` | 2 / 3 | Cross-user progress/history isolation | Fully integrated — PR #43 merged as `fdb469a7d803a39083cde5ff56c545ac298a10fe` |
| `test/d1-progress-rebuild-rollback` | `a4d849db208155cbeb96dc4a1d1419be6d7bf862` | `fdb469a7d803a39083cde5ff56c545ac298a10fe` | 11 / 2 | Real Local D1 progress-rebuild atomic rollback harness | Fully integrated — PR #44 merged as `2bab5afcb5993ded4a46eccea6223cf2000fb095` |

## Merge and PR ledger

| PR | Result | Destination evidence |
|---|---|---|
| #8 | Merged | Prior branch-consolidation baseline |
| #15 | Merged | Development Telegram webhook |
| #21 | Merged | `06925ec6e28030b35348a1fdbabcc001e5074382` |
| #24 | Merged | `56134fc9697df8fd4d875c36aece846a8aa27aff` |
| #25 | Merged | `732199089f82fe57b2fea89f33fcdedad1713e45` |
| #26 | Merged | `4e52df5910e913b7af95733a8ca3f40aa2ee738b` |
| #28 | Merged | `9798020de379c438db5485661299ab2f79d12c58` |
| #29 | Merged | Branch audit document |
| #35–#38 | Merged | Frontend platform/progress/attempt/catalog hooks |
| #40–#44 | Merged | Learner history and Local D1 maintenance/concurrency coverage |
| #45 | Merged in this execution | `28f0338948991e05a34e00ea0b17d48b1456d174` |
| #20 | Open Draft; blocked | Audio privacy/cost/device and migration-order gates |
| #22 | Closed unmerged; blocked | Client-side answer-key exposure / grading authority violation |
| #23 | Closed unmerged | Stale documentation snapshot; reconcile only still-current statements |
| #27 | Closed unmerged | CI fix is superseded by current main workflow |

## Validation evidence and limits

- PR #45 exact head: `d8692edc296b7093b0e4e8ffc6560c797c146bff`; Backend CI workflow run `46176332673` completed with conclusion `success`.
- PR #45 changed only `scripts/verify_backend_d1_local.py` and `docs/backend/IMPLEMENTATION-PLAN.md`; no runtime endpoint, schema, migration, seed, secret or environment configuration changed.
- PR #45 was merged with expected-head SHA protection. Merge commit: `28f0338948991e05a34e00ea0b17d48b1456d174`.
- A post-merge workflow-run lookup returned no run for the merge commit; this is not evidence of a post-merge CI pass. The exact PR-head Backend CI is the validated evidence.
- This connector-only session did not provide a local checkout/runtime. Local npm commands, full local D1/SQLite suite, frontend typecheck/build and a full local Git diff were not executed in this session. Do not report them as passed.
- Existing mainline PRs listed above have their own merge and exact-head validation records; re-run CI after any later code change.
- Main's combined status lookup at the checkpoint returned no status entries. No status was inferred from an empty result.

## Remaining work

1. Compare the three smoke-script variants against main byte-for-byte and behaviorally; port only any missing safe checks, then validate in the development Build Runner.
2. Reconcile remaining documentation-only branch deltas with current migration 0016 and current main SHA; discard stale status statements.
3. Compare `feat/server-side-exercise-contracts` against main. Port useful pure contracts/tests only after confirming server-side answer-key ownership and adding executable backend integration evidence.
4. Review webhook secret re-registration behavior from `fix/telegram-webhook-reapply-secret` against current setup flow; preserve any missing idempotent retry behavior with regression tests.
5. Keep PR #20 blocked until explicit owner privacy/cost approval, real device validation, development inference smoke and migration dependency review are complete.
6. Keep PR #22's browser-side answer-key/grading implementation out of assessed learning. Reimplement its useful exercise behavior behind backend-owned answer keys, immutable attempts, server grading and idempotent progress before reconsidering.
7. Re-run exact-head CI and local validation for every newly ported code change. Never rewrite applied migrations or use remote/production D1 for validation.

## Current result

- Remote branches inventoried: 48 non-main + main.
- PR #45 safely merged during this execution.
- This matrix does not claim every remote branch is fully integrated: the remaining partial and blocked rows are explicit work items.


## Addendum — targeted content identity checks (2026-11-28)

- The three development smoke-script branch variants were fetched and compared with main. Main's `scripts/smoke_backend_dev.mjs` (blob `98682c597ec64ad329be9dd159de7477aba47ad2`) exercises the same six HTTP and answer-material privacy checks as the branch variants and adds bounded retry behavior for transient 404/502/503/504/network failures. The branch versions are therefore superseded by the more resilient main implementation; no patch is needed.
- `packages/learning-core/src/exercises.ts` from `feat/server-side-exercise-contracts` and main has the same blob SHA `9cce7ff917ffcfd62ffbca9e97f066ad948ccfef`.
- `apps/backend/test/learning-exercises.test.ts` from that branch and main has the same blob SHA `7bdc2fa526f8a73237a8d9a3fefa8d757b783c22`.
- These exact blob matches upgrade those rows from pending comparison to verified integration. The remaining blocked items in PR #20 and PR #22 are unchanged.


## Addendum — Telegram webhook secret reconciliation (2026-11-28)

- Compared `apps/backend/src/modules/telegram/webhook.ts` from `fix/telegram-webhook-reapply-secret` with current main.
- The source branch's essential behavior is present in main: setup always calls `setWebhook` with the configured `secret_token`, then verifies the resulting webhook URL and message updates.
- Current main strengthens the flow by reading `getWebhookInfo` before mutation, distinguishing `registered` from `reconfigured`, and requiring the allowed-updates list to be exactly `["message"]` rather than merely containing `message`.
- No patch is needed; this branch is upgraded to Fully integrated based on behavior review. No Telegram API call or remote webhook mutation was performed.


## Addendum — documentation merge checkpoint (2026-11-28)

- PR #46 added this 48-branch inventory and was merged as `9500e30e460e9642b52d88d369dd1a8b405805f6`.
- PR #47 verified the exact Git blob identity of the server-side exercise contracts/tests and confirmed the current smoke script supersedes the three legacy branch variants; merged as `a5f6e6843b46281594aa3a4469708b425df0fb7a`.
- PR #48 verified the current Telegram webhook setup reapplies the configured secret and performs stricter post-registration checks; merged as `956402ff085e768ca1afb6bd9570ce19f57d4201`.
- Current main SHA at this checkpoint: `956402ff085e768ca1afb6bd9570ce19f57d4201`.
- Main combined-status lookup returned no status entries for this final documentation merge. This is not evidence of a green post-merge CI run.
- No application code, database schema, migration, seed, secret, runtime environment or deployment was changed by PRs #46–#48.
