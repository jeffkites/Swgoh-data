# M9.1 experimental combat handoff

Codex owns M9.1 on `feature/combat-engine`. The snapshot and trace change builds on `ed4af87`. Find its revision with `git log -1 -- combat-engine/trace.mjs`. The branch has no production integration.

## Run a trace

From the repository root run `node combat-engine/trace.mjs combat-engine/example.json`. The command writes one JSON trace to stdout. It reads personal and scouting projections from paths relative to the request. To reproduce a run, retain the request and both snapshot files and match their SHA-256 hashes in the trace. Node v24.22.3 produced five events in the example. All 20 checks passed with `node --test combat-engine/*.test.mjs` and `git diff --check` passed.

Use the example as the version 1 request format. Supply a uint32 seed, a turn limit, and two teams with selected units and activated abilities in basic, then special order. Policy keys and event actors use personal:ID or opponent:ID. For each ability, provide its selected level, cooldown in owner turns, source and evidence class (published or synthetic). Treat a basic with no reuse delay as cooldown zero. Supply null for an unknown cooldown; the runner rejects it. Published selections describe the requested level. The snapshots do not establish that every unit owns that level. Raw opponent skill tiers, when present, are retained without translating them. Synthetic selections are for controlled scheduler checks. The caller is responsible for checking cited ability sources.

The adapter reads equipped speed directly. Missing or flagged stats, unsupported schema versions and missing provenance stop the run. The trace records snapshot versions, timestamps and content hashes, selected speeds/abilities, seed, RNG algorithm and final RNG state. An omitted initial meter or remaining cooldown starts at zero. A supplied opening action queues one bonus turn restricted to its named ability. Competing opening bonuses are unsupported by this CLI.

## Evidence and next acceptance gate

The example manually selects Han's opening Quick Draw while Deadeye is available. The published kit specifies a basic-only opening bonus. Vader's selected special uses the published level-eight cooldown. This exercise checks scheduling only. [Han Solo kit](https://swgoh.gg/units/han-solo/) · [Vader kit](https://swgoh.gg/units/darth-vader/)

The 2020 developer announcement orders ready units by overflow, then speed, with random selection for an exact tie. Synthetic fixtures isolate all three cases. The version 1 CLI uses a local deterministic LCG for that last choice. The original unseeded engine API keeps its stable-ID tie convention. Game RNG, tick timing, bonus interactions and downstream effects remain unverified. [Developer announcement](https://swgoh.gg/news/turn-meter-speed-overflow-changes/)

M9.1 remains open for controlled replay comparison. Capture the mode/build, both locked teams, equipped speeds, active leaders/uniques/modifiers and ability tiers. For the Han fixture, show encounter start, Han's available actions, his first basic and the next ordinary actor, with no competing opener. For the simultaneous fixture, capture the triggering action, both effective speeds and exact pre-selection meters/overflow plus the next actor. Rounded UI bars alone cannot establish an exact tie. For equal speed and overflow, repeat the identical setup and record both winners to check eligibility; individual game RNG draws cannot be matched to the simulator seed. Store a redacted trace or timestamped replay reference and compare the observed turns before closing M9.1. A public Han-versus-Han report lacks the exact meter state. [Player report](https://forums.ea.com/discussions/swgoh-strategy-and-tips-en/han-solo-v-han-solo/3982647)

Changed files are trace.mjs, trace.test.mjs, example.json, engine.mjs, this handoff, COVERAGE.md, SWGOH-CONTROL.md and BUILD_PROGRESS.md. Damage, status application, kits, death and outcomes remain outside this scheduler. All output carries reliable=false. M9.2 awaits review.

## 7 December 2026 — Han Training Mode fixture

Status: awaiting the matching recording. Before inspecting the available video, the version 1 example at `4997db2` predicted **personal Han Solo** as the first normal actor. Reproduce with `node combat-engine/trace.mjs combat-engine/example.json`. With Han at 258 equipped speed and opposing Vader at 239, the trace emits Han's queued Quick Draw at time zero and Han's ordinary Deadeye at time 0.3875968992248062 (scheduler units). These are example inputs. The prediction for the recorded Training Mode lineup is still pending.

Evidence reviewed: at 00:00–00:09 the 29 November recording shows the Dark Times Grand Inquisitor event screen. At 00:27 it shows an Inquisitor squad in battle. This recording cannot establish a Han opening or a first ordinary actor for the requested encounter. No comparison result is available.

To finish this fixture, obtain the Training Mode setup and an uninterrupted clip through the first ordinary turn. Capture both full lineups, equipped speeds, relevant ability ranks (including Shoots First and Quick Draw), leaders and active mode/kit modifiers, plus the opening target. Record the setup timestamps and build the trace request from those values. Flag any modifier the engine cannot represent. Save the predicted first ordinary actor before viewing the outcome, then record timestamps for Han's opening basic and the next ordinary actor, distinguishing assists and bonus actions. Compare the predicted and observed actors even if they differ.

The simultaneous-turn fixture remains a separate gate. Rounded meter percentages cannot establish equal overflow.
