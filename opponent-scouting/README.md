# Public opponent scouting (M8)

Uses the existing Comlink player endpoint and stat normalizer without writing personal data. Edit opponent-scouting/request.json on main or manually run Scout public SWGOH opponent. A known ally code is required. Optional memberName resolves an exact unambiguous player in that ally code's guild; expectedName and expectedGuild are identity guards. Initial request targets Romeo in AZVALOR. Raw roster stays in runner temporary storage; projected character stats/mods and raw skill tiers are saved under data/opponents. Raw skill tiers do not yet resolve zeta/omicron labels. No private game authentication needed for direct ally lookup.

Example after successful publication:
https://swgoh-data.mrfaberzen.workers.dev/v1/opponents/845941874/characters?ids=CAPTAINREX,HERASYNDULLAS3,SABINEWRENS3,EZRABRIDGERS3,CHOPPERS3&fields=id,name,speed,relic

Static fallback: https://jeffkites.github.io/Swgoh-data/data/opponents/845941874.json. Same query/filter/fields/mods semantics as personal API; ally code, player identity, retrieval timestamp and 24-hour freshness included. Public roster may differ from locked TW/GAC mods; compare defence relics/abilities and datacron separately. Apply verified mode/team speed bonuses manually using existing modding/model.mjs openingOrder; no automatic kit bonuses or prediction. Missing snapshot returns 503. No public anonymous refresh trigger.

Testing: node --test opponent-scouting/scouting.test.mjs character-api/live-route.test.mjs. CI tests on PR; main request change runs Comlink and publishes. Do not claim live until successful Actions and actual response.
