# Read-only character API

Isolated read-only module, no secrets or private bindings. Production uses the existing GitHub-connected Cloudflare Worker at https://swgoh-data.mrfaberzen.workers.dev (only the /v1/health and /v1/characters namespaces). The standalone Wrangler configuration remains available for future independent hosting; no separate deployment is required. It reads a generated projection of the existing verified modding snapshot, never recalculates stats. The existing roster refresh generates the index and individual files.

## Example URLs (BASE = https://swgoh-data.mrfaberzen.workers.dev)

- `BASE/v1/health`
- `BASE/v1/characters/SLKR?fields=id,name,speed,relic`
- `BASE/v1/characters?ids=SLKR,CLS,GAS&fields=id,name,speed`
- `BASE/v1/characters?q=skywalker&limit=5`
- `BASE/v1/characters?faction=First%20Order&minRelic=5&minSpeed=250&sort=speed&limit=10`
- `BASE/v1/characters?minGear=12&sort=speed&order=desc&offset=10&limit=10`
- `BASE/v1/characters/CLS?mods=true&fields=id,name,stats,mods,sets`

Default fields: id,name,gear,relic,speed. mods and sets require mods=true; up to 10 records with mods, otherwise 50. Batch up to 20 terms; default 20 records for batches without mods (otherwise default 10); unknown terms reported. Follow nextOffset until null. Single path is exact; q accepts partial. Numeric sort descending by default; names ascending. Unknowns sort last and do not satisfy numeric filters. Percentages are ratios (0.5 = 50%). No battle bonuses inferred. Faction filters use canonical affiliation, profession, species and unaligned-force-user tags (including Jedi, Sith, Inquisitorius, Bounty Hunter, Droid and Geonosian). Galactic Republic maps to republic. Absent categories remain null. If all candidate faction data is missing, faction searches return 503 rather than an incorrect zero-match response; otherwise factionUnknown counts omitted candidates. Health reports faction coverage.

Static fallback: https://jeffkites.github.io/Swgoh-data/data/character-api/characters/SUPREMELEADERKYLOREN.json — only one record with its timestamp, including equipped mods. Check timestamp age before use. Worker cache 60 seconds; fixed public raw GitHub, Pages, and GitHub Contents sources are tried in that order. No private request headers or credentials are forwarded; stale after 24 hours or when stats precede latest roster. Freshness unknown if latest roster timestamp unavailable, unless snapshot age already exceeds 24 hours. Errors without a loaded source carry null timestamp. See [OpenAPI](openapi.json).

Review: run `node --test character-api/api.test.mjs` and `node character-api/export.mjs /tmp/swgoh-character-api`. Export verifies existing input hashes, game version and timestamps before replacing files. M6 owns the calculator and stat audit; reconcile shared refresh workflow and docs before merge. The approved refresh populated current categories. The known faction category families were checked against published mechanics records on mechanics-db-v1; they are test fixtures only, not used to populate current personal records. The production Worker adds only the isolated public route; website and refresh schedule are unchanged.
