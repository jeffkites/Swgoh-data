// Experimental scheduler. Inputs are already calculated; no game stats are calculated here.
import {chooseDecision} from './policy.mjs';
export {selectAbility} from './policy.mjs';
export function createBattle(teams) {
  if (!Array.isArray(teams) || teams.length !== 2) throw Error('exactly two teams required');
  const ids = new Set();
  const units = teams.flatMap((team, side) => team.map(unit => {
    if (!unit.id || ids.has(unit.id)) throw Error('unit IDs must be unique');
    ids.add(unit.id);
    if (!Number.isFinite(unit.speed) || unit.speed <= 0 || !Number.isFinite(unit.tm ?? 0) || (unit.tm ?? 0) < 0) throw Error('invalid speed or turn meter');
    if (!Array.isArray(unit.abilities) || !unit.abilities.some(a => a.kind === 'basic')) throw Error('basic ability required');
    const abilityIds = new Set();
    const abilities = unit.abilities.map(a => {
      if (!a.id || abilityIds.has(a.id) || !['basic', 'special'].includes(a.kind) || !Number.isInteger(a.cooldown) || a.cooldown < 0 || !Number.isInteger(a.remaining ?? 0) || (a.remaining ?? 0) < 0) throw Error('invalid ability');
      abilityIds.add(a.id);
      return {...a, remaining: a.remaining ?? 0};
    });
    return {id: unit.id, side, speed: unit.speed, tm: unit.tm ?? 0, alive: true, abilities};
  }));
  if (teams.some(t => !t.length)) throw Error('empty team');
  return {units, bonusTurns: [], events: [], time: 0, reliable: false,
    unsupported: ['game tie-breaking', 'bonus-turn ordering and interactions', 'cooldown timing validation', 'targeting restrictions', 'all character abilities and effects', 'damage and battle outcomes']};
}

export function queueBonusTurn(state, unitId) {
  if (!state.units.some(u => u.id === unitId && u.alive)) throw Error('unknown or inactive unit');
  state.bonusTurns.push(unitId);
}

export function nextTurn(state) {
  while (state.bonusTurns.length) {
    const id = state.bonusTurns.shift();
    const unit = state.units.find(u => u.id === id && u.alive);
    if (unit) return {unit, bonus: true};
  }
  const living = state.units.filter(u => u.alive);
  if (!living.length) throw Error('no active units');
  const delay = Math.max(0, Math.min(...living.map(u => (100 - u.tm) / u.speed)));
  for (const u of living) u.tm += delay * u.speed;
  state.time += delay;
  // Stable ID is a deterministic placeholder, not a claim about game tie-breaking.
  const ready = living.filter(u => u.tm >= 100 - 1e-9).sort((a,b) => b.tm - a.tm || a.id.localeCompare(b.id));
  let unit = ready[0];
  if (state.rng !== undefined) {
    const top = ready.filter(candidate => candidate.tm === unit.tm);
    const speed = Math.max(...top.map(candidate => candidate.speed));
    const tied = top.filter(candidate => candidate.speed === speed);
    unit = tied[0];
    if (tied.length > 1) {
      state.rng = (Math.imul(1664525, state.rng) + 1013904223) >>> 0;
      unit = tied[Math.floor(state.rng / 0x100000000 * tied.length)];
    }
  }
  unit.tm -= 100;
  return {unit, bonus: false};
}

export function takeTurn(state, policies = [{}, {}]) {
  // Schedule and validate against a private draft before touching the caller's state.
  const draft = structuredClone(state);
  const turn = nextTurn(draft), unit = turn.unit;
  // Placeholder convention: existing cooldowns tick at the start of the owner's turn.
  for (const ability of unit.abilities) ability.remaining = Math.max(0, ability.remaining - 1);
  const {ability, targetId} = chooseDecision(draft, unit, policies);
  ability.remaining = ability.cooldown;
  const event = {type: 'turn', actor: unit.id, bonus: turn.bonus, ability: ability.id, target: targetId, time: draft.time};
  // Commit only the fields changed by scheduling/cooldowns, preserving existing references.
  state.time = draft.time;
  if (draft.rng !== undefined) state.rng = draft.rng;
  state.bonusTurns.splice(0, state.bonusTurns.length, ...draft.bonusTurns);
  for (let i = 0; i < state.units.length; i++) {
    state.units[i].tm = draft.units[i].tm;
    for (let j = 0; j < state.units[i].abilities.length; j++) {
      state.units[i].abilities[j].remaining = draft.units[i].abilities[j].remaining;
    }
  }
  state.events.push(event);
  return event;
}

