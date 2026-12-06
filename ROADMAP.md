## Experimental combat engine — owner request, 6 December 2026

M9.1 foundation in progress on feature/combat-engine; see combat-engine/HANDOFF.md for the next task. The owner's current request authorizes isolated simulator development; previous scope exclusions below remain historical. No production merge or deployment without approval.

# Character database priorities

## Current deliverable — personal modding data

- Read the saved public roster and equipped mods.
- Calculate and display current stats, modless stats and mod contributions.
- Compare selected characters' opening speeds with explicitly entered bonuses/TM.
- Refresh these records alongside the existing roster and expose the snapshot age.

## Next useful increments

- Validate more displayed stats against current in-game screenshots, especially characters whose abilities change displayed or in-battle stats.
- Add saved personal speed targets and highlight how far the current equipped speed is from each target.
- Add verified squad-specific speed/turn-meter notes when requested, with source, mode, ability level and team conditions attached.

The existing game mechanics reference is supporting data. A battle simulator, combat engine and win-rate predictions are outside this character database task.

## Review increment — character API

M7: review isolated Worker and static export; coordinate with M6 audit. First approved normal refresh supplies faction categories and individual files. No separate refresh schedule or deployment before approval.

- M7 approved and merged; normal refresh generated individual character files. Complete live-route review and verify published URLs; M6 still independent.


- M7 complete: live Worker and static fallback verified 4 December 2026. M7 live verification passed on the rerun of [47287223335](https://github.com/jeffkites/Swgoh-data/actions/runs/47287223335), job 144942246259, at 2026-12-04T09:10:11Z (20:10 AEDT). Worker and Pages matched the 07:09:05Z snapshot: 241 characters, 241 faction coverage, fresh, SLKR speed 566, single lookup 116 bytes, static file 2,585 bytes, batch 3, First Order 11; equipped mods passed. Earlier HTTP 503 no longer reproduced; exact cause not established. M6 audit remains independent.
