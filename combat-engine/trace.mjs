import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {dirname, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createBattle, queueBonusTurn, takeTurn} from './engine.mjs';

function requireValue(condition, message) {
  if (!condition) throw Error(message);
}

async function readInput(path) {
  const bytes = await readFile(path);
  return {data: JSON.parse(bytes), sha256: createHash('sha256').update(bytes).digest('hex')};
}

export async function runTrace(requestPath) {
  const {data: request, sha256: requestHash} = await readInput(requestPath);
  requireValue(request.schemaVersion === 1, 'unsupported request version');
  requireValue(Number.isInteger(request.seed) && request.seed >= 0 && request.seed <= 0xffffffff, 'expected uint32 seed');
  requireValue(Number.isInteger(request.turns) && request.turns >= 0 && request.turns <= 1000, 'expected 0–1000 turns');
  const teams = [], sources = [], selections = [];
  for (const [side, role] of ['personal', 'opponent'].entries()) {
    const {file, units} = request[role];
    const {data, sha256} = await readInput(resolve(dirname(requestPath), file));
    requireValue(data.schemaVersion === 1, 'unsupported ' + role + ' snapshot version');
    const timestamp = side ? data.sourceTimestamp : data.refreshedAt;
    const gameVersion = side ? data.gameVersion : data.source?.gameVersion;
    requireValue(typeof gameVersion === 'string' && gameVersion && Number.isFinite(Date.parse(timestamp)), 'missing snapshot provenance');
    requireValue(side ? data.sourceSchemaVersion === 1 : Boolean(data.source?.calculator && data.source?.commit), 'unsupported or missing stat provenance');
    sources.push({role, schemaVersion: data.schemaVersion, sourceSchemaVersion: data.sourceSchemaVersion ?? data.schemaVersion,
      sha256, timestamp, gameVersion, calculator: data.source?.calculator ?? null, definitionCommit: data.source?.commit ?? null});
    teams.push(units.map(({id, abilities, tm = 0}) => {
      const rows = data.characters.filter(row => row.id === id);
      const row = rows[0];
      const speed = row?.stats?.equipped?.speed;
      requireValue(rows.length === 1 && row.problem === null && Number.isFinite(speed) && speed > 0, 'missing or unverified equipped speed for ' + id);
      for (const ability of abilities) {
        requireValue(typeof ability.source === 'string' && ability.source.trim() && Number.isInteger(ability.level) && ability.level > 0, 'missing ability provenance for ' + id);
        requireValue(['published','synthetic'].includes(ability.evidence) && Number.isInteger(ability.cooldown) && ability.cooldown >= 0, 'unknown or unverified cooldown for ' + id);
      }
      const actor = role + ':' + id;
      selections.push({actor, speed, tm, abilities, ownedSkillTiers: data.abilityTiers?.[id] ?? null});
      return {id: actor, speed, tm, abilities};
    }));
  }
  const state = createBattle(teams);
  state.rng = request.seed;
  const opening = request.opening ?? [];
  requireValue(Array.isArray(opening) && opening.length <= 1, 'competing opening bonuses are unsupported');
  for (const {actor, source, ability} of opening) {
    requireValue(typeof source === 'string' && source.trim() && state.units.find(u => u.id === actor)?.abilities.some(a => a.id === ability), 'unknown opening source, actor or ability');
    queueBonusTurn(state, actor);
  }
  for (let i = 0; i < request.turns; i++) {
    const policies = structuredClone(request.policies ?? [{}, {}]);
    if (i < opening.length) {
      const {actor, ability} = opening[i];
      const {side} = state.units.find(u => u.id === actor);
      const policy = policies[side] ?? {};
      policies[side] = {...policy, abilities: {...policy.abilities, [actor]: [ability]}};
    }
    takeTurn(state, policies);
  }
  return {schemaVersion: 1, requestVersion: request.schemaVersion, requestHash, sources, selections, opening,
    seed: request.seed, rngAlgorithm: 'lcg32-v1', finalRngState: state.rng, reliable: false, unsupported: state.unsupported,
    events: state.events};
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try { console.log(JSON.stringify(await runTrace(process.argv[2]), null, 2)); }
  catch (error) { console.error(error.message); process.exitCode = 1; }
}
