## 7 December 2026 — M9.1 Training Mode evidence

Owner-reported Han opening basic against Grand Inquisitor (~00:03) and first ordinary Han turn (~00:04) match prior equipped-speed-only prediction. Static API projection timestamp 2026-12-07T00:17:53Z verified Han 258 and Seventh Sister 226. Planned 212-speed Rey (Scavenger) mirror, no mod changes. Exact tie remains unverified. Local Node rerun: 20/20 using hash-matched test/code/request files and reduced example snapshots; full checkout and full diff check outstanding. See combat-engine/HANDOFF.md. No engine changes, M9.2, merge or deployment.

## 6 December 2026 - M9.1 headless trace

The experimental CLI reads both saved snapshot formats, records input hashes and selected cooldown sources, and emits seeded versioned events. The five-event example and all 20 combat tests passed. Controlled replay evidence remains outstanding.

## 6 December 2026 — M9.1 transactional turns

The scheduler now validates each turn on a draft before committing it. Team decision policies live in a separate module. All nine tests passed on the experimental branch, including four full-state rejection and retry cases. See combat-engine/HANDOFF.md for the remaining M9.1 work.

## 6 December 2026 — M9.1 foundation (experimental)

Added a synthetic scheduler, bonus queue, cooldown and configurable policy foundation with five passing Node tests. M9.1 is not complete; timing and game interactions remain unverified. See combat-engine/HANDOFF.md and COVERAGE.md. No production merge or deployment.


## 6 December 2026 — M8 publication

PR #6 merged as 406ae92. Scout run 47593133453 succeeded; opponent snapshot c8a0540, Romeo/AZVALOR, 192 characters at 01:27:12Z; Pages deploy 47593159352 succeeded. PR stat/browser, character API and scout checks passed. Personal refresh 47593133490 calculated and exported successfully but its push lost a race against scout publication; shared refresh concurrency now uses the same group. Dynamic opponent API live verification added; direct chat HTTP access unavailable. Existing personal API live smoke passed. Raw ability tiers and manual opening-speed bonuses remain limitations.

# Character database build progress

## 4 December 2026 — live API verification passed

M7 live verification passed on the rerun of [47287223335](https://github.com/jeffkites/Swgoh-data/actions/runs/47287223335), job 144942246259, at 2026-12-04T09:10:11Z (20:10 AEDT). Worker and Pages matched the 07:09:05Z snapshot: 241 characters, 241 faction coverage, fresh, SLKR speed 566, single lookup 116 bytes, static file 2,585 bytes, batch 3, First Order 11; equipped mods passed. Earlier HTTP 503 no longer reproduced; exact cause not established. M6 audit remains independent.

## 4 December 2026 — publication verification and follow-up

- Owner-approved PR #3 merged at `d9fd16f`; PR #4 merged at `e8be8fd` to use existing Cloudflare auto-deploy. Public Pages single-character SLKR JSON verified by Actions [47286926656](https://github.com/jeffkites/Swgoh-data/actions/runs/47286926656): 2,585 bytes, with source timestamp. Raw GitHub index was available at 492,808 bytes, 241 characters with complete faction coverage.
- The deployed /v1/health initially returned HTTP 503 (public source unavailable); existing /health returned 200. PR #5 fallback to fixed public raw/Pages/Contents origins passed API and privacy tests [47287143674](https://github.com/jeffkites/Swgoh-data/actions/runs/47287143674), merged `c132c77`. Live retest [47287223335](https://github.com/jeffkites/Swgoh-data/actions/runs/47287223335) failed: public Pages and raw data were verified, but /v1/health continued to return 503 after the fallback fix. Cloudflare runtime logs and deployment revision need inspection in the account; ChatGPT has no authenticated Cloudflare access. Static individual URLs are live and usable. Do not mark dynamic endpoint verified without successful live smoke results.
- Dashboard smoke initially failed due to stale assertions about SLKR abilities, target counts and squads. Test-only correction `81142ff` passed [47286872566](https://github.com/jeffkites/Swgoh-data/actions/runs/47286872566). M6 remains independent.


## 4 December 2026 — approved API publication

- Owner explicitly approved merge and deployment. PR #3 merged as `d9fd16f`; full API and existing stat/browser regressions passed. Refresh [47286254508](https://github.com/jeffkites/Swgoh-data/actions/runs/47286254508) passed, including verified stats and character JSON export. Saved 241 characters, 241 with category metadata, at 2026-12-04T07:04:30Z.
- Cloudflare direct deployment access unavailable in ChatGPT; use the documented existing GitHub-connected Worker, with an isolated public namespace and no private env access. Canonical API code moved into `worker/character-api/`; original imports re-export it. Production routing regression tests added. Separate standalone configuration retained. No private routes/configuration changed. Live verification pending.
- M6 remains a separate outstanding audit claim with no committed implementation.

## 4 December 2026 — API integration review

- Reviewed M6 against main: its only committed change is the original coordination claim; no stat audit code to integrate. Kept M6 untouched.
- Confirmed real game category families against published mechanics records (Jedi/Sith/Inquisitorius/Bounty Hunter use profession_; Droid/Geonosian use species_). Fixed faction projection/matching, explicit incomplete-coverage reporting and missing-metadata failure. Added defensive nested response projection, extended aliases, batch default of 20, stale-age handling, source size bound, schema details and regression tests.
- Added full static shard/index reconciliation in CI. No live deployment, refresh or main changes. At tested code commit `2574e63`, the [branch API CI](https://github.com/jeffkites/Swgoh-data/actions/runs/47285698200) and [PR API CI](https://github.com/jeffkites/Swgoh-data/actions/runs/47285707665) both passed: Node API, Python catalog tests, exporter, all 241 static shards and local HTTP single-file check. The first review run caught a fixture wrongly requiring owned Darth Revan; corrected to use synthetic membership fixtures. [Broader existing stat/UI regression](https://github.com/jeffkites/Swgoh-data/actions/runs/47285707417) was still running at handoff (roster validation and stat-calculation steps passed). [Draft PR #3](https://github.com/jeffkites/Swgoh-data/pull/3) is open, not merged. No deployment.

## 4 December 2026 — character search API (review branch)

- Added isolated read-only Worker, field-projected lookup/batch/filter/pagination, mod opt-in, freshness health, OpenAPI and individual JSON exporter. No calculator changes or deployment.
- Main base `b8bc63e`; source 241 characters, 2026-12-03T19:32:29Z. Existing catalog lacks faction tags; next normal refresh backfills categories from Comlink. Missing categories remain null until then.
- 22 pure query/projection/freshness/privacy assertions passed against saved snapshot and synthetic category/unknown fixtures in ChatGPT JavaScript. GitHub Actions [run 47274392432](https://github.com/jeffkites/Swgoh-data/actions/runs/47274392432) passed on `d9580d5`: Node API tests, Python refresh/category tests, exporter verification of saved input hashes/version/timestamp, and HTTP retrieval of the standalone SLKR JSON from a local server. This verifies one-record client retrieval without a roster download; live URLs remain intentionally unavailable until approved deployment/refresh. No access to other tools' uncommitted checkouts.
- M6 stat audit remains in progress on `codex/stat-audit-freshness`; reconcile workflow and docs before integration. No merge or deployment without approval.

## 1 December 2026 — weekly roster goals and squad review

- Reconciled the 30 November public snapshot (292 units) with the progression plan. The snapshot was already over 24 hours old and shows a broad remod, so readiness warnings are explicit.
- Progressed completed goals: GAS is now a 5★/G8 build project; Piett R9 closes Executor relic work; SLKR now needs its mod set restored and the owner-reported ultimate finished.
- Re-ranked the next journey path as Grand Inquisitor finish, then Jedi Knight Luke into Jabba. Updated current energy and Aurodium token choices without inferring private balances.
- Added separate duplicate-free Iden teams to both formats and GAS/Raddus build projects. Great Mothers remains protected in 5v5.
- Updated `GOALS.md`, `SQUADS.md`, `index.html`, `app.js`, `squads.js` and the non-browser plan/squad assertions. Main tabs and goal subtabs are unchanged.
- Checks: `node scripts/check-plan.cjs`, `node scripts/check-squads.cjs`, `node scripts/check-private-data.mjs` and `npm test` (16 tests) passed. No visual browser check was performed.

## 28 November 2026 — personal roster and modding

Jeff clarified the current task: readable stats for **his characters**, modding and speed/turn-order planning. Battle simulation is outside this task. Branch: `feature/mechanics-database`; existing review: PR #2.

### Completed

- Reconciled the published feature implementation and newer main roster snapshots. The earlier recovery checkpoint on `development/phase1-recovery` predates the mechanics implementation. No other local checkout or unfinished edits were changed.
- Reused the existing verified-source reader with an optional requested-file list. The personal builder reads only gameData/statMod definitions and source license/version metadata.
- Calculated all **233 owned characters** from the saved **27 November 2026, 12:45:24 pm AEDT** roster. The existing 421-profile mechanics library is a separate game reference.
- Added 13 readable stats, modless/equipped/mod contribution breakdowns, six-slot mod details, set summaries, search/filter/sort, filtered CSV and squad copying.
- Added manual five-character opening-order comparison with planned speed, flat speed bonuses and initial TM; unknown values, invalid entries and equal-time ties are explicit.
- Integrated optional stat calculation into the current public roster refresh. A failed or version-mismatched calculation preserves prior stats; the page detects stale stats without blocking roster refresh.
- Preserved main's four newer roster commits by using their exact saved input files. Production Worker code and configuration were not changed in this continuation.
- Updated a stale regression assertion that incorrectly prohibited Piett advancing beyond R6; the latest saved roster has him at R9.

### Evidence

- `npm test`: 16 tests passed, including real-calculator synthetic fixtures proving speed-set percentage applies before currently equipped gear speed, reduced bonuses for underlevelled sets, null-versus-zero, roster isolation and manual opening-order behavior.
- `node scripts/modding/build.mjs --source-repo ...`: 233 character records; zero character-wide calculation failures.
- `node scripts/modding/build.mjs --verify`: roster timestamps and both input hashes verified.
- Rebuilt with an empty source cache and again with the populated cache; both files exactly matched the committed stat snapshot.
- Inquisitor speed cross-check matches Jeff's reported speeds: Fifth 331; Seventh 288; Eighth 256; Second 237; Ninth 202.
- Existing progression, squad-allocation and private-data checks passed. The private-data test intentionally exercises safe failure responses with synthetic credentials.
- Local browser: search and Fifth Brother breakdown verified; five-character manual selection verified; moving Ninth to 400 puts her first, 331 reports an unresolved tie, initial TM 101% is rejected and 50% changes first-fill ordering.
- Full desktop and 390px phone browser suite passed in [GitHub CI](https://github.com/jeffkites/Swgoh-data/actions/runs/46139310313) at `33bd97d`. This covers all presets, filters, six mod slots, speed edits, TM, ties, the five-character limit, CSV and page width. The first CI run caught a malformed Inquisitors option; `33bd97d` corrected it, and the full suite then passed. The container's separate Chromium wrapper lacks its binary; cloud-browser checks and CI supplied the browser verification.
- The [existing mechanics pipeline](https://github.com/jeffkites/Swgoh-data/actions/runs/46139310286) also passed at `33bd97d`; PR publication was skipped as intended.

### Remaining review boundary

Implementation and verification are complete: code `ea00e17`, browser-selector fix `33bd97d`, PR #2 open for review. Subsequent handoff documentation does not change the tested source. Exact next step: review the personal modding page; do not merge, deploy the live dashboard or start a battle simulator automatically. The latest saved roster is over 24 hours old and correctly labelled; a fresh public refresh will update mods/stats together once this feature is merged.

Earlier source-download HTTP 403 failures were addressed by commits `eabe4f7` and `afdd6fd`; the latest pre-continuation mechanics CI at `8da9028` succeeded. Do not repeat that repair without a new failure.

## 28 November 2026 — live publication and refresh repair

Jeff reports that the live site still shows old data after refreshing and expects the new pages to be live. This supersedes the earlier pre-publication boundary above. Scope: publish the tested pages to the existing GitHub Pages site, repair the public roster refresh and verify fresh character stats. Preserve the production Worker configuration and keep battle simulation outside this task.

- His button-triggered refresh, run `46140557579`, fetched 285 units at 22:35:05 AEDT but failed before saving because the validator rejected a name equal to its ID. The canonical catalog contains the valid `STAP` → `STAP` mapping.
- Replaced that heuristic with catalog-based name/type/identity validation, before snapshot writes and in the workflow/dashboard browser check. Added four focused regression tests, including accepting STAP while rejecting unresolved definitions.
- All four Python tests, 16 JavaScript tests, progression checks and squad checks pass locally. Full PR checks and live publication verification are pending.
- Restored both Wrangler configuration files to the existing main versions so publishing these static pages does not change production Worker configuration.

### Publication completed

- Fix `3e5911d` passed PR checks; PR #2 merged as `3b4c6e9`.
- Main checks passed: character stats/browser `46141148712`, existing dashboard `46141148703`, mechanics publication `46141148661`.
- Refresh run `46141148715` succeeded, including the calculated-stat step. Commit `4fb0964` contains 285 roster units and 234 personal characters, with both snapshots dated **28 November 2026, 10:42:42 pm AEDT**. STAP is correctly named and accepted.
- Pages deployment `46141170862` succeeded for `4fb0964`. Browser verification at `https://jeffkites.github.io/Swgoh-data/modding/` showed 234 characters, the current timestamp, and Inquisitor speeds: Seventh 331, Fifth 315, Eighth 256, Ninth 244, Second 237.
- Reverified fresh snapshot hashes/timestamps with `node scripts/modding/build.mjs --verify`; progression and squad checks still pass.
- Live publication and refresh repair are complete. No active implementation claim remains; the earlier review boundary in this document is historical.
