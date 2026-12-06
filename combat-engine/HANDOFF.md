# Combat engine handoff

M9.1 remains open on `feature/combat-engine` under the existing Codex claim. This update builds on `6e45f5aa326f8fcacfd55542bb173ea17c7282a2`. Use `git log -1 -- combat-engine/HANDOFF.md` to locate the handoff revision.

The public `takeTurn` entry point schedules and validates on a draft, then commits meter, time, bonus queue, cooldowns and the event to the existing state. Team ability and target decisions live in `combat-engine/policy.mjs`. The engine still exports `selectAbility` for existing callers. The baseline expects abilities in basic, special 1, special 2 order and prefers available specials in reverse order.

On Node v24.22.3, `node --test combat-engine/*.test.mjs` passed all nine tests. Four rejection cases compare the entire state before and after an invalid ability or target on a normal or bonus turn. Each compares the retry event and resulting state with a clean run. `git diff --check` passed.

Changed files include engine.mjs, policy.mjs, engine.test.mjs, COVERAGE.md and this handoff under combat-engine, plus the shared SWGOH-CONTROL.md and BUILD_PROGRESS.md.

Next, connect versioned read-only roster/scouting and ability/cooldown inputs, preserving source metadata and using supplied stats. Add seeded RNG and versioned output, then validate opening bonuses and simultaneous turns against battle evidence. M9.2 awaits review.

All matchups remain unreliable. Fixed enemy targeting, floating-point meter progression, stable-ID ties, FIFO bonus ordering, default ability priority and cooldown timing lack game validation. Kits, assists, shared uniques, Doom, Blessed, damage, death, modes and outcomes remain unsupported. See COVERAGE.md.
