// Experimental scheduler. Inputs are already calculated; no game stats are calculated here.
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
  const unit = ready[0];
  unit.tm -= 100;
  return {unit, bonus: false};
}

export function selectAbility(unit, priority = null) {
  const available = unit.abilities.filter(a => a.remaining === 0);
  if (priority) {
    for (const id of priority) { const found = available.find(a => a.id === id); if (found) return found; }
    throw Error('no available ability in configured priority');
  }
  return [...available.filter(a => a.kind === 'special').reverse(), ...available.filter(a => a.kind === 'basic')][0] ?? null;
}

export function takeTurn(state, policies = [{}, {}]) {
  const turn = nextTurn(state), unit = turn.unit, policy = policies[unit.side] ?? {};
  // Placeholder convention: existing cooldowns tick at the start of the owner's turn.
  for (const ability of unit.abilities) ability.remaining = Math.max(0, ability.remaining - 1);
  const ability = selectAbility(unit, policy.abilities?.[unit.id] ?? null);
  if (!ability) throw Error('no ability available');
  const targets = state.units.filter(u => u.alive && u.side !== unit.side);
  const targetId = policy.target ?? targets[0]?.id ?? null;
  if (targetId && !targets.some(u => u.id === targetId)) throw Error('invalid target');
  ability.remaining = ability.cooldown;
  const event = {type: 'turn', actor: unit.id, bonus: turn.bonus, ability: ability.id, target: targetId, time: state.time};
  state.events.push(event);
  return event;
}

