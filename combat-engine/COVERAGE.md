# Mechanic coverage

| Mechanic | Status | Evidence / limitation |
| --- | --- | --- |
| Input state and linear meter progression | Implemented but unverified | Synthetic tests only; game tick granularity unknown |
| Meter overflow | Approximate | Carries overflow; game behaviour not validated |
| Bonus turns | Approximate | FIFO and meter preservation placeholders |
| Equal-meter priority | Approximate | Seeded trace orders by overflow and speed, then uses local RNG for exact ties. Unseeded API uses stable ID. Synthetic cases only; Rey mirror capture planned, exact in-game tie unverified. |
| Cooldowns | Approximate | Start-of-turn decrement placeholder |
| Baseline ability and target choice | Implemented but unverified | Experimental policy; no claim of game AI fidelity |
| Transactional rejected turns | Verified on synthetic battles | Invalid ability and target policies preserve full state on normal and bonus turns. Each retry matches a clean run. |
| Character kits, combat effects, damage and outcome | Unsupported | All matchups unreliable |
| Automatic kit triggers, assists, shared uniques, Doom and Blessed | Unsupported | No validation of these interactions; Han observation is first-actor evidence only |
| Version 1 personal and opponent projections | Tested offline | Reads supplied equipped speed, rejects flagged or missing data, fingerprints both files |
| Selected ability levels and cooldowns | Source-labelled | Published or explicitly synthetic selections. Unknown cooldowns block execution. Owned level may be unknown. |
| Seeded replay and version 1 trace | Tested offline | Same inputs give the same events and RNG state, including after a rejected tie |
| Manual opening bonus | Source-backed fixture | One supplied Han basic precedes ordinary turns. Dec 7 owner-reported Training Mode observation matches equipped-speed-only first-actor prediction (Han 258, Seventh Sister 226); no independent locked-input replay. |
