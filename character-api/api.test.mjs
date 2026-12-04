import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildSnapshot,query,freshness,staticRecord} from './core.mjs';
import {handle} from './worker.mjs';
const load=async p=>JSON.parse(await readFile(new URL('../data/'+p,import.meta.url)));
const source=await load('modding.json'),catalog=await load('unit-catalog.json'),refresh=await load('refresh.json');
const snap=buildSnapshot(source,catalog);
test('canonical names, aliases, partial lookup and batches',()=>{
 for(const [alias,id] of Object.entries({SLKR:'SUPREMELEADERKYLOREN',CLS:'COMMANDERLUKESKYWALKER',GAS:'GENERALSKYWALKER'}))assert.equal(query(snap,{},alias).character.id,id);
 assert.equal(query(snap,{},'Supreme Leader Kylo Ren').character.id,'SUPREMELEADERKYLOREN');
 assert.equal(query(snap,{ids:'SLKR,CLS,GAS,not-a-character'}).total,3);
 assert.deepEqual(query(snap,{ids:'SLKR,not-a-character'}).unmatched,['not-a-character']);
 assert.ok(query(snap,{q:'Skywalker'}).total>=3);
});
test('filter, sort, field projection and pages',()=>{
 const rows=query(snap,{minGear:'13',minRelic:'1',minSpeed:'150',sort:'speed',limit:'50'}).characters;
 assert.ok(rows.length);assert.ok(rows.every((c,i)=>c.gear===13&&c.relic>=1&&c.speed>=150&&(!i||rows[i-1].speed>=c.speed)));
 assert.deepEqual(Object.keys(query(snap,{fields:'id,speed'},'SLKR').character),['id','speed']);
 assert.equal(query(snap,{limit:'2',offset:'2'}).nextOffset,4);
 assert.ok(query(snap,{mods:'true'},'SLKR').character.mods.length<=6);
 assert.throws(()=>query(snap,{fields:'inventory'}),/Unknown field/);
 assert.throws(()=>query(snap,{limit:'100'}),/Invalid limit/);
 assert.throws(()=>query(snap,{fields:'mods'}),/mods=true/);
});
test('faction, unknowns, nested privacy and static record',()=>{
 const d=structuredClone(source),c=structuredClone(catalog);d.characters=d.characters.slice(0,1);
 const u=d.characters[0];u.inventory={token:'canary'};u.stats.equipped.speed=null;u.stats.equipped.token='canary';
 c.units[u.id].categories=['affiliation_rebels','conq_private'];
 const s=buildSnapshot(d,c);
 assert.equal(query(s,{faction:'Rebel'}).total,1);
 assert.equal(query(s,{minSpeed:'0'}).total,0);
 assert.equal(query(s,{fields:'speed'}).characters[0].speed,null);
 assert.ok(!JSON.stringify(s).includes('canary'));assert.ok(!JSON.stringify(s).includes('conq_private'));
 assert.equal(staticRecord(s,s.characters[0]).sourceTimestamp,d.refreshedAt);
});
test('freshness',()=>{
 const t=Date.parse(snap.sourceTimestamp);
 assert.equal(freshness(snap,snap.sourceTimestamp,t+1000).freshness,'fresh');
 assert.equal(freshness(snap,new Date(t+1000).toISOString(),t+1000).freshness,'stale');
 assert.equal(freshness(snap,snap.sourceTimestamp,t+86401000).freshness,'stale');
 assert.equal(freshness(snap,null,t).freshness,'unknown');
});
test('HTTP field selection, health, errors, read-only',async()=>{
 const get=async p=>p==='refresh.json'?refresh:snap;
 const call=(p,method='GET')=>handle(new Request('https://example.invalid'+p,{method}),get);
 const result=await call('/v1/characters/SLKR?fields=id,speed');assert.equal(result.status,200);
 const body=await result.json();assert.deepEqual(Object.keys(body.character),['id','speed']);assert.equal(body.sourceTimestamp,snap.sourceTimestamp);
 assert.ok(JSON.stringify(body).length<300);
 assert.equal((await call('/v1/health')).status,200);
 assert.equal((await call('/v1/characters?q=foo&q=bar')).status,400);
 assert.equal((await call('/v1/characters/not-a-character')).status,404);
 assert.equal((await call('/v1/characters','POST')).status,405);
 assert.equal((await call('/api/private/inventory')).status,404);
});
