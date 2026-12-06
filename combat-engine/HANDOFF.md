# Combat engine handoff

- Current milestone: M9.1, in progress. Branch: feature/combat-engine. Parent commit: 888234089ed1c7f84c83413e0df831a560f62c89; the current commit is the commit containing this document (resolve with git log).
- Completed: isolated synthetic battle state, scheduler, FIFO bonus queue, cooldown placeholders, per-team ability and focus target choices, turn events and reliability warning.
- Changed files: combat-engine/engine.mjs, engine.test.mjs, HANDOFF.md, COVERAGE.md, SWGOH-CONTROL.md, BUILD_PROGRESS.md, ROADMAP.md.
- Tests: Node v24.22.3, `node --test combat-engine/*.test.mjs`: 5 passed, 0 failed, 6 December 2026.
- Known bugs/limitations: invalid decision can mutate state before error; policy targets are enemy-only and fixed per team; no integration with actual data; float precision and ties are provisional; no input snapshots, versioned output or seeded random generator. No combat outcome is produced.
- Unsupported: all kit effects, opening bonuses, shared uniques, assists, turn-meter manipulation, Doom, Blessed, damage, targeting restrictions, death, modes and all later milestones. FIFO bonus order, tick timing, stable-ID ties and policy order are hypotheses, not validated game behaviour. Every state is marked unreliable.
- Design: state consumes supplied speed/ability data; it does not recalculate stats. Ability lists must be supplied in basic, special 1, special 2 order for the baseline reverse-special policy. Bonus turns preserve TM. All assumptions require evidence.
- Exact next task: finish M9.1 by making failed turns transactional, separating decision policy from scheduler, connecting read-only verified roster/scouting and selected ability/cooldown data, and testing known opening bonus and simultaneous-turn cases against evidence. Add seeded RNG and structured snapshot metadata before claiming milestone completion. Do not begin M9.2 until reviewed.
- Local scratch files: C:/Users/User/Documents/ChatGPT/S2goh/combat-engine-work; no Git checkout there because network DNS blocked. Existing feature/mechanics-database checkout contains unrelated edits and was left untouched. No merge or deployment.
