# Mechanic coverage

| Mechanic | Status | Evidence / limitation |
| --- | --- | --- |
| Input state and linear meter progression | Implemented but unverified | Synthetic tests only; game tick granularity unknown |
| Meter overflow | Approximate | Carries overflow; game behaviour not validated |
| Bonus turns | Approximate | FIFO and meter preservation placeholders |
| Equal-meter priority | Approximate | Stable ID only, explicitly not game behaviour |
| Cooldowns | Approximate | Start-of-turn decrement placeholder |
| Baseline ability and target choice | Implemented but unverified | Experimental policy; no claim of game AI fidelity |
| Transactional rejected turns | Verified on synthetic battles | Invalid ability and target policies preserve full state on normal and bonus turns. Each retry matches a clean run. |
| Character kits, combat effects, damage and outcome | Unsupported | All matchups unreliable |
| Opening bonuses, assists, shared uniques, Doom and Blessed | Unsupported | No real battle validation |
