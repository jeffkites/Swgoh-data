# SWGOH character data control document

Updated 28 November 2026 (Sydney). Use this file to coordinate work on the SWGOH character database across Codex, Google Antigravity, and Claude.

## M10.2 — Setup-phase defense planning (2 January 2027)

Completed setup-phase display and roster candidate forecast: [PR #10](https://github.com/jeffkites/Swgoh-data/pull/10) merged as `d00b9ed` following [dashboard CI](https://github.com/jeffkites/Swgoh-data/actions/runs/53293919069) success. Eight coach tests, 16 stat/mechanics tests, plan/squad/privacy checks and desktop/mobile browser checks passed. Matching saved defense preset is separate from placed squads and included in copy output; the private compaction job verifies and projects a compact public opponent roster once per match; first live run succeeded. Curated complete format-compatible templates ranked by reported roster investment are explicitly possible squads, not historic behavior, confirmed defenses, zones or counter rates. Attack planner still only accepts confirmed targets. No Worker, game write, calculator or combat-engine changes. Next: a genuine personal coach that recommends defense/offense allocation and target priority against confirmed teams using verified matchup evidence, and personal outcome history; avoid claiming historical scouting until an authorized source exists.

## M10.1 — Automatic opponent identity (2 January 2027)

Completed owner-requested identity lookup: [PR #9](https://github.com/jeffkites/Swgoh-data/pull/9) merged at `7bc22f3`; [dashboard CI](https://github.com/jeffkites/Swgoh-data/actions/runs/53292633710) passed after fixing direct-live precedence over saved timestamp clock skew. The separate private repository's tested compaction now resolves the current match's public player ID via Comlink; the first live run confirmed the exact account and populated the private summary. The GAC Scout checks the authenticated saved summary for a verified identity, bounds polling, retains the live board and manual entry, and keeps the match key stable when an ally code arrives. No raw identity or private data was added to public files. No Worker, stat calculator, game action or combat-engine changes. Next: personal outcome history and validated counter guidance.

## M10 — Personal GAC coach (2 January 2027)

Completed first read-only coach milestone, owner-approved publication: [PR #8](https://github.com/jeffkites/Swgoh-data/pull/8), merged as `29ab41d` after [dashboard CI](https://github.com/jeffkites/Swgoh-data/actions/runs/53290530376) passed, including synthetic sparse-board and desktop/mobile tests. Local five coach tests, 16 stat/mechanics tests, squad/plan/privacy checks and diff check passed. The old GAS fixed-G8 assertion now permits genuine progression while verifying exact gear against raw data. The first Pages run was superseded by a roster refresh; verify the newest Pages deployment. No Worker, combat-engine, calculator, private snapshot or account-action changes. Coach uses exact match ID, timestamp and locked roster, excludes empty/unrevealed slots, validates reservations and manual results, promotes backup on loss and copies a session-local plan. No fabricated win rates. Next: persist a user-controlled personal result history/export-import and reconcile game-side spent attacker evidence where available; keep coach independent from experimental simulation.

## M8 — Opponent scouting (6 December 2026)

Claim: ChatGPT / feature/opponent-scouting. Separate public Comlink snapshot, compact API route, CI and documentation; only parameterize account validation in the existing normalizer, no stat arithmetic changes. Do not overwrite personal snapshots or M6 changes. Owner requested integration and push. Implementation: separate refresh workflow and API, account guard parameterization, tests, OpenAPI, request for 845941874. PR checks passed; static publication verified; dynamic smoke pending. Guild lookup requires seed ally code; raw skill tiers and manual opening-order bonuses only.

## Active scope — owner's clarification

Jeff clarified that this build is for his own characters: readable equipped stats for modding, speed comparisons and turn-order planning. Battle simulation is outside this task. His latest request expects the pages to be live and reports stale data after a refresh. Publish the tested personal stat pages to the existing GitHub Pages site and fix the failed refresh, preserving the production Worker configuration.

| Active task | Status | Owner / branch / files | Acceptance check |
| --- | --- | --- | --- |
| M6. Equipped-stat audit and freshness validation | In progress on separate branch | Codex / codex/stat-audit-freshness / scripts/modding/, related tests and CI | Existing claim retained; do not change calculator or audit. |
| M7. Read-only character search API | Complete; live Worker and static files verified | ChatGPT / feature/character-search-api / character-api/, catalog category projection and additive refresh export step | Query, privacy, freshness, static shard tests; owner approved merge/deploy. Coordinate shared refresh workflow with M6. |

| Hunter Wind forecast always visible — 1 Dec | Complete; published and verified live | Codex / fix/always-visible-forecast / worker/hunter-forecasts.mjs, wind/index.html, wind/tests/check-forecasts.mjs, wind/README.md | Chart appears without expanding a dropdown; location/period controls work; both existing Pages copies updated. |
| M4. Personal roster stats and speed tuning | Complete; published | Codex / main / scripts/modding/, modding/, data/modding.json and roster refresh workflow | Live page verified with 234 personal characters and the fresh 28 November roster. |
| M5. Publish pages and repair roster refresh | Complete; verified live | Codex / main / scripts/refresh.py, focused validation tests and workflows, publication handoff | Four Python and 16 JavaScript tests, desktop/phone checks and dashboard checks passed. PR #2 merged; fresh roster/stats saved together; Pages deployment succeeded. |
| Weekly roster goals and squad review — 1 Dec | Complete; ready to publish | Codex / detached worktree from main / GOALS.md, SQUADS.md, app.js, squads.js, index.html, plan/squad checks | Reconciled the stale 30 Nov snapshot, progressed GAS/Executor/SLKR goals, updated live token choices and duplicate-free allocations. Plan, squad, privacy and 16 unit tests passed; no visual browser check performed. |
M7 handoff (4 Dec): `feature/character-search-api`; 22 pure assertions passed against saved snapshot; GitHub Actions [run 47274392432](https://github.com/jeffkites/Swgoh-data/actions/runs/47274392432) passed on `d9580d5`: Node API tests, Python refresh/category tests, exporter verification of saved input hashes/version/timestamp, and HTTP retrieval of the standalone SLKR JSON from a local server. This verifies one-record client retrieval without a roster download; live URLs remain intentionally unavailable until approved deployment/refresh. No deployment. M6 retains calculator and audit. Next: reconcile workflow/docs with M6, obtain owner approval. Current catalog lacks categories until normal refresh.

M7 integration review (4 Dec): checked M6 remote diff, only its claim is committed. Corrected game category families and unknown faction behavior; added defensive response projection, batch default, freshness and export integrity tests. M6 remains independent; reconcile shared docs/workflow when its changes are available. At tested code commit `2574e63`, the [branch API CI](https://github.com/jeffkites/Swgoh-data/actions/runs/47285698200) and [PR API CI](https://github.com/jeffkites/Swgoh-data/actions/runs/47285707665) both passed: Node API, Python catalog tests, exporter, all 241 static shards and local HTTP single-file check. The first review run caught a fixture wrongly requiring owned Darth Revan; corrected to use synthetic membership fixtures. [Broader existing stat/UI regression](https://github.com/jeffkites/Swgoh-data/actions/runs/47285707417) was still running at handoff (roster validation and stat-calculation steps passed). [Draft PR #3](https://github.com/jeffkites/Swgoh-data/pull/3) is open, not merged. No deployment. No merge or deploy authorized.

The historical mechanics handoff below records earlier work. The current checkout is at `/workspace/scratch/916878238eff/Swgoh-data` on main; other checkouts with unfinished edits are preserved.


## 4 December 2026 — publication verification and follow-up

- Owner-approved PR #3 merged at `d9fd16f`; PR #4 merged at `e8be8fd` to use existing Cloudflare auto-deploy. Public Pages single-character SLKR JSON verified by Actions [47286926656](https://github.com/jeffkites/Swgoh-data/actions/runs/47286926656): 2,585 bytes, with source timestamp. Raw GitHub index was available at 492,808 bytes, 241 characters with complete faction coverage.
- The deployed /v1/health initially returned HTTP 503 (public source unavailable); existing /health returned 200. PR #5 fallback to fixed public raw/Pages/Contents origins passed API and privacy tests [47287143674](https://github.com/jeffkites/Swgoh-data/actions/runs/47287143674), merged `c132c77`. Live retest [47287223335](https://github.com/jeffkites/Swgoh-data/actions/runs/47287223335) failed: public Pages and raw data were verified, but /v1/health continued to return 503 after the fallback fix. Cloudflare runtime logs and deployment revision need inspection in the account; ChatGPT has no authenticated Cloudflare access. Static individual URLs are live and usable. Do not mark dynamic endpoint verified without successful live smoke results.
- Dashboard smoke initially failed due to stale assertions about SLKR abilities, target counts and squads. Test-only correction `81142ff` passed [47286872566](https://github.com/jeffkites/Swgoh-data/actions/runs/47286872566). M6 remains independent.

## Live verification passed — 4 December 2026

M7 live verification passed on the rerun of [47287223335](https://github.com/jeffkites/Swgoh-data/actions/runs/47287223335), job 144942246259, at 2026-12-04T09:10:11Z (20:10 AEDT). Worker and Pages matched the 07:09:05Z snapshot: 241 characters, 241 faction coverage, fresh, SLKR speed 566, single lookup 116 bytes, static file 2,585 bytes, batch 3, First Order 11; equipped mods passed. Earlier HTTP 503 no longer reproduced; exact cause not established. M6 audit remains independent.

## Approved publication — 4 December 2026

PR #3 merged following owner approval; verified refresh and static export completed at 2026-12-04T07:04:30Z. The deployment follow-up uses the existing GitHub-connected Worker with a public-only route and no env access, because direct Cloudflare deployment credentials are unavailable. Branch `feature/character-api-live-route`; test before merging; verify actual live URLs. M6 remains untouched.

## Current handoff — 28 November 2026

- [PR #2](https://github.com/jeffkites/Swgoh-data/pull/2) merged as `3b4c6e9`; roster validation repair `3e5911d`; refreshed data commit `4fb0964`.
- [Personal stat and desktop/phone checks](https://github.com/jeffkites/Swgoh-data/actions/runs/46141148712), [dashboard checks](https://github.com/jeffkites/Swgoh-data/actions/runs/46141148703) and [mechanics publication](https://github.com/jeffkites/Swgoh-data/actions/runs/46141148661): succeeded.
- [Roster refresh](https://github.com/jeffkites/Swgoh-data/actions/runs/46141148715) succeeded, including stat calculation and saving. Both snapshots use **28 November 2026, 10:42:42 pm AEDT**: 285 roster units / 234 characters, including STAP.
- [Pages deployment](https://github.com/jeffkites/Swgoh-data/actions/runs/46141170862) succeeded. [Live personal stats](https://jeffkites.github.io/Swgoh-data/modding/) verified in the browser: Seventh 331, Fifth 315, Eighth 256, Ninth 244, Second 237.
- Production Worker code/configuration remain the same as before publication. Exact next step: use normal roster refresh after changing mods; if freshness stalls, inspect the refresh workflow and its stat-calculation step. Battle simulation remains outside this task.
- See the active M6 and M7 claims above. For new work, first read `BUILD_PROGRESS.md`, check branch/status and claim a bounded next task here.

## Hunter Wind — 1 December 2026

- Jeff requested the forecast chart always be shown. Replaced the disclosure with a permanent forecast card and load the Newcastle three-day widget on startup. Forecast navigation scrolls within the page; the optional external link is labelled “View on Seabreeze”.
- Canonical source: `worker/hunter-forecasts.mjs`; rebuilt `wind/index.html`; updated forecast checks and `wind/README.md`.
- `node wind/build.mjs`, all eight `node --test wind/tests/check-*.mjs` checks and `git diff --check` passed. Browser preview verified the chart, location switching, period switching and internal navigation; the Seabreeze seven-day image loaded successfully.
- Published source commit `cbc1bd2` in `jeffkites/Swgoh-data` and the identical page in `jeffkites/jeffkites.github.io` at `615a4d8`. Both Pages deployments succeeded (`46637261824`, `46637282115`); Check Hunter Wind `46637264600` succeeded. Live `https://jeffkites.github.io/wind/#forecasts` verified with the default chart displayed and no disclosure control. No implementation remains; refresh the existing phone tab to load the update. Local worktree: `/workspace/scratch/1da4e6cda7f5/hunter-wind`, branch `fix/always-visible-forecast`.

## Start and hand off

1. Open the same `Swgoh-data` checkout or obtain the latest shared branch and control document. Read this file, then run `git status -sb` and `git log -1 --oneline`. Read the latest handoff and inspect the relevant changes before repeating any work.
2. Pick one ready task and record your tool or name, branch, and file scope in its row. Save the claim before editing. Use one writer at a time in the same checkout. Across devices, share the claim first and give each parallel task its own branch and distinct file scope. If you cannot share a claim directly, have the person coordinating the work record it before you start.
3. Before stopping, update the task status and handoff with changed files, commands and results, any blocker, and the exact next step. Include the commit or PR when available. For unfinished local edits, record where the checkout is. Mark work done when its acceptance check passes.

Use the repo copy as the source of truth. Share it with the code on an authorized branch if working across devices. For a web chat without repo access, paste the current file and the public code or test output needed for the claim. Ask for a patch and a handoff update, then apply both to the repo before starting another session. Keep credentials, private player data, and raw game snapshots out of handoffs and public branches.

## Working across Codex, Antigravity, and Claude

Use each tool in its own app under your existing account. Start with Antigravity on the local checkout for M1. If its session ends mid-task, record the last file changed, the last check run, and the next command before resuming that same task in Codex. Update the claim to show who is picking it up.

Claude in the browser can review a patch or help diagnose a specific failure. Give it the latest handoff and the smallest relevant excerpt of public source or test output. Keep the patch owner responsible for applying any accepted fixes and recording the result. Once M1 passes, the next available tool can claim M2.

## Earlier mechanics state — 25 November 2026

- Branch `feature/mechanics-database` at base commit `6c23950`. The mechanics feature is in local edits, including the dashboard entry, workflow, browser UI, normalizers, and tests.
- `node --test mechanics/test/*.test.mjs` passed 10 tests on 25 November.
- `scripts/mechanics/units.mjs` is implemented and verified.
- `node scripts/mechanics/update.mjs` built and verified 421 unit profiles for game version `0.41.1:uE5ua8JhTzqQZSsu57R4Iw` into `mechanics/data/` (gitignored).
- `node scripts/mechanics/update.mjs --verify` passes and confirms all 421 unit profiles and dataset shard checksums.
- `node mechanics/test/browser.mjs --generated-data` passed all browser tests using Playwright & Chromium.
- Privacy boundary verified with `node scripts/check-private-data.mjs` (PASS).
- Workflow `.github/workflows/mechanics.yml` reviewed: verified that snapshot generation runs in CI and publishes isolated output to the dedicated `mechanics-db-v1` branch without committing raw data to `main`.
- The separate roster progression plan lives in [GOALS.md](GOALS.md). Mechanics field notes live in [docs/mechanics/combat-fields.md](docs/mechanics/combat-fields.md).

## Earlier mechanics work queue

| Task | Status | Owner / branch | Acceptance check |
| --- | --- | --- | --- |
| M1. Restore the unit/stat adapter | Completed | Google Antigravity / feature/mechanics-database (`scripts/mechanics/units.mjs`) | Recover prior work if available. Otherwise implement the `buildUnits` contract in `scripts/mechanics/units.mjs` using the source collections and snapshot schema. Run the mechanics tests and confirm the updater builds and verifies a snapshot. |
| M2. Verify the mechanics browser UI with generated data | Completed | Google Antigravity / feature/mechanics-database (`mechanics/test/browser.mjs`) | Run `node mechanics/test/browser.mjs --generated-data` with Playwright available and record results. |
| M3. Review the feature for GitHub delivery | Completed | Google Antigravity / feature/mechanics-database | Review the full diff and workflow, confirm generated data and credentials are excluded, and record the branch or PR and publication status. |

## Earlier mechanics handoff — 25 November 2026

- **Completed** — M1, M2, and M3 are all completed and verified:
  - **M1**: Implemented `scripts/mechanics/units.mjs` (`buildUnits`), normalized 421 unit profiles, and verified snapshot build.
  - **M2**: Ran `node mechanics/test/browser.mjs --generated-data` using Playwright & Chromium; all browser interaction, routing, and mobile viewport tests passed.
  - **M3**: Reviewed full diff and `.github/workflows/mechanics.yml`. Confirmed that generated snapshot directories (`/mechanics/data/`, staging, lock, backups) and `node_modules/` are cleanly excluded by `.gitignore`. Confirmed no player credentials, API tokens, or private keys are exposed or staged. Ran `node scripts/check-private-data.mjs` (PASS).
- **Next** — stage/commit local mechanics feature changes on `feature/mechanics-database` (`.github/workflows/mechanics.yml`, `.gitignore`, `AGENTS.md`, `CLAUDE.md`, `SWGOH-CONTROL.md`, `docs/`, `mechanics/`, `scripts/mechanics/`), push branch to remote, and open Pull Request into `main`.
- **Location** — local `Swgoh-data` checkout on `feature/mechanics-database` (`C:\Users\User\Documents\ChatGPT\S2goh\Swgoh-data`).

## 6 December 2026 — M8 publication

PR #6 merged as 406ae92. Scout run 47593133453 succeeded; opponent snapshot c8a0540, Romeo/AZVALOR, 192 characters at 01:27:12Z; Pages deploy 47593159352 succeeded. PR stat/browser, character API and scout checks passed. Personal refresh 47593133490 calculated and exported successfully but its push lost a race against scout publication; shared refresh concurrency now uses the same group. Dynamic opponent API live verification added; direct chat HTTP access unavailable. Existing personal API live smoke passed. Raw ability tiers and manual opening-speed bonuses remain limitations.
