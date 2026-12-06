import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createBattle, takeTurn} from './engine.mjs';

const example = new URL('./example.json', import.meta.url);
const cli = fileURLToPath(new URL('./trace.mjs', import.meta.url));
function invoke(path) {
  const result = spawnSync(process.execPath, [cli, path], {encoding: 'utf8'});
  if (result.status !== 0) throw Error(result.stderr || result.error?.message);
  return JSON.parse(result.stdout);
}

test('headless example reads both snapshot formats and preserves the published opening restriction', async () => {
  const trace = invoke(fileURLToPath(example));
  assert.deepEqual(trace, invoke(fileURLToPath(example)));
  const request = JSON.parse(await readFile(example));
  assert.equal(trace.schemaVersion, 1);
  assert.equal(trace.requestVersion, 1);
  assert.equal(trace.seed, request.seed);
  for (const [side, role] of ['personal', 'opponent'].entries()) {
    const bytes = await readFile(new URL(request[role].file, example));
    const data = JSON.parse(bytes);
    assert.equal(trace.sources[side].sha256, createHash('sha256').update(bytes).digest('hex'));
    const row = data.characters.find(c => c.id === request[role].units[0].id);
    assert.equal(trace.selections[side].speed, row.stats.equipped.speed);
    assert.deepEqual(trace.selections[side].abilities, request[role].units[0].abilities);
  }
  assert.equal(trace.reliable, false);
  assert.equal(trace.events.length, 5);
  assert.deepEqual(trace.events[0], {type:'turn', actor:'personal:HANSOLO', target:'opponent:VADER', ability:'Quick Draw', bonus:true, time:0});
  assert.equal(trace.events[1].bonus, false);
});

async function fixture(t) {
  const folder = await mkdtemp(join(tmpdir(), 'combat-trace-'));
  t.after(() => rm(folder, {recursive:true, force:true}));
  const request = JSON.parse(await readFile(example));
  request.opening = [];
  request.turns = 1;
  const snapshots = {};
  for (const role of ['personal','opponent']) {
    const selected = request[role].units[0];
    selected.tm = 100;
    selected.abilities = [{id:'basic',kind:'basic',level:1,cooldown:0,source:'synthetic fixture',evidence:'synthetic'}];
    const data = snapshots[role] = {schemaVersion:1, characters:[{id:selected.id, problem:null, stats:{equipped:{speed:100}}}]};
    if (role === 'personal') Object.assign(data, {refreshedAt:'2026-12-01T00:00:00Z',source:{calculator:'fixture',commit:'fixture',gameVersion:'fixture'}});
    else Object.assign(data, {sourceTimestamp:'2026-12-01T00:00:00Z',sourceSchemaVersion:1,gameVersion:'fixture'});
    request[role].file = role + '.json';
  }
  async function run() {
    for (const [role, data] of Object.entries(snapshots)) await writeFile(join(folder, request[role].file), JSON.stringify(data));
    const path = join(folder, 'request.json');
    await writeFile(path, JSON.stringify(request));
    return invoke(path);
  }
  return {request, snapshots, run};
}

test('synthetic simultaneous turns use overflow, then speed, then seeded choice', async t => {
  const {request,snapshots,run} = await fixture(t);
  request.seed = 0;
  const first = await run();
  assert.deepEqual(await run(), first);
  assert.notEqual(first.finalRngState, request.seed);
  request.seed = 1000;
  assert.notEqual((await run()).events[0].actor, first.events[0].actor);
  snapshots.personal.characters[0].stats.equipped.speed = 101;
  const faster = await run();
  assert.equal(faster.events[0].actor, 'personal:HANSOLO');
  assert.equal(faster.finalRngState, request.seed);
  request.opponent.units[0].tm = 110;
  assert.equal((await run()).events[0].actor, 'opponent:VADER');
});

for (const [name, mutate, error] of [
  ['request version', r => r.schemaVersion++, /request version/],
  ['snapshot version', (_, s) => s.opponent.sourceSchemaVersion++, /stat provenance/],
  ['source', (_, s) => delete s.personal.source.commit, /stat provenance/],
  ['missing speed', (_, s) => delete s.opponent.characters[0].stats.equipped.speed, /equipped speed/],
  ['flagged stats', (_, s) => s.personal.characters[0].problem = 'unverified', /equipped speed/],
  ['missing cooldown', r => delete r.personal.units[0].abilities[0].cooldown, /cooldown/],
  ['unverified cooldown', r => r.opponent.units[0].abilities[0].evidence = 'unknown', /cooldown/],
  ['ability source', r => delete r.personal.units[0].abilities[0].source, /ability provenance/],
]) {
  test('headless request rejects ' + name, async t => {
    const {request,snapshots,run} = await fixture(t);
    mutate(request,snapshots);
    await assert.rejects(run(), error);
  });
}

test('a rejected seeded tie preserves the draw for retry', () => {
  const unit = id => ({id, speed:100, abilities:[{id:'basic',kind:'basic',cooldown:0}]});
  const state = createBattle([[unit('a')],[unit('b')]]);
  state.rng = 0;
  const clean = structuredClone(state);
  assert.throws(() => takeTurn(state,[{target:'missing'},{target:'missing'}]), /invalid target/);
  assert.deepEqual(state, clean);
  assert.deepEqual(takeTurn(state), takeTurn(clean));
  assert.deepEqual(state, clean);
});
