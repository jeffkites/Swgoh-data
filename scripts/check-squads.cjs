const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const plans = vm.runInNewContext(fs.readFileSync('squads.js','utf8') + '\nsquadPlans;');
const roster = JSON.parse(fs.readFileSync('data/dashboard.json','utf8'));
const ids = new Set(roster.units.map(u => u.id));
for (const [mode, squads] of Object.entries(plans)) {
  const used = new Set();
  for (const s of squads) {
    assert.equal(s.members.length, Number(mode[0]), `${s.name}: wrong format size`);
    assert.equal(new Set(s.members).size, s.members.length, `${s.name}: duplicate member`);
    for (const id of s.members) {
      assert.ok(ids.has(id), `${s.name}: unknown roster ID ${id}`);
      if (!s.project) { assert.ok(!used.has(id), `${mode}: reused ${id}`); used.add(id); }
    }
  }
}
const mothers5 = plans['5v5'].find(s => s.name==='Great Mothers');
assert.ok(mothers5.members.includes('NIGHTTROOPER') && mothers5.members.includes('DEATHTROOPERPERIDEA'));
const padme5 = plans['5v5'].find(s => s.name.startsWith('Padmé'));
assert.ok(padme5 && !padme5.project, 'Padmé/CAT should remain a planned main allocation while its moved mods are explicit');
const kelleran5 = plans['5v5'].find(s => s.name.startsWith('Kelleran'));
assert.ok(!kelleran5.members.includes('ANAKINKNIGHT') && !kelleran5.members.includes('AHSOKATANO'), 'JKA and Snips should remain in the Padmé main allocation');
assert.ok(!plans['5v5'].some(s=>s.members[0]==='CAPTAINENOCH'));
assert.ok(plans['3v3'].find(s=>s.members[0]==='CAPTAINENOCH').project);
assert.ok(plans['5v5'].find(s=>s.project && s.members.includes('HANSOLO')), 'Partially modded Han CLS must remain a project');
assert.ok(plans['5v5'].find(s=>s.members[0]==='KRRSANTAN').project, 'Hutt bundle must remain a readiness project');
assert.ok(plans['5v5'].find(s=>s.name.startsWith('Bounty Hunters')).members.includes('FENNECSHAND'));
for(const mode of Object.keys(plans)) {
  assert.ok(!plans[mode].find(s=>s.members[0]==='SUPREMELEADERKYLOREN').project, mode + ': SLKR should be a main allocation');
  assert.ok(!plans[mode].find(s=>s.members[0]==='GRIEVOUS').project, mode + ': Grievous should be a conditional main allocation');
  assert.ok(!plans[mode].find(s=>s.members[0]==='IDENVERSIOEMPIRE').project, mode + ': Iden should be a separate main allocation');
  assert.ok(plans[mode].find(s=>s.members[0]==='GENERALSKYWALKER').project, mode + ': unlocked GAS must remain a readiness project');
  assert.ok(plans[mode].find(s=>s.name.includes('KRU alternative')).project, mode + ': KRU alternative should be an overlapping project');
}
console.log('PASS: both formats have valid IDs, duplicate-free main allocations, separate Iden teams, project-gated GAS/CLS/Hutts, and protected Mothers.');
