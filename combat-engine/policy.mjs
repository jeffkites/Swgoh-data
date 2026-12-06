// Experimental baseline only; this is not verified game AI.
export function selectAbility(unit, priority = null) {
  const available = unit.abilities.filter(a => a.remaining === 0);
  if (priority) {
    for (const id of priority) { const found = available.find(a => a.id === id); if (found) return found; }
    throw Error('no available ability in configured priority');
  }
  return [...available.filter(a => a.kind === 'special').reverse(), ...available.filter(a => a.kind === 'basic')][0] ?? null;
}

export function chooseDecision(state, unit, policies) {
  const policy = policies[unit.side] ?? {};
  const ability = selectAbility(unit, policy.abilities?.[unit.id] ?? null);
  if (!ability) throw Error('no ability available');
  const targets = state.units.filter(u => u.alive && u.side !== unit.side);
  const targetId = policy.target ?? targets[0]?.id ?? null;
  if (targetId && !targets.some(u => u.id === targetId)) throw Error('invalid target');
  return {ability, targetId};
}
