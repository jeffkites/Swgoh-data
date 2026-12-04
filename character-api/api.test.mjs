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

test('game category families, aliases, and partial/missing coverage',()=>{
 // Source tags confirmed in the published mechanics unit records for these characters.
 const fixture=structuredClone(source),defs=structuredClone(catalog);
 const tags={
  SUPREMELEADERKYLOREN:['affiliation_firstorder','unaligned_force_user','ds_unaligned_force_user'],
  GENERALSKYWALKER:['affiliation_501st','affiliation_republic','profession_jedi'],
  GRANDINQUISITOR:['affiliation_empire','profession_inquisitorius'],
  BOSSK:['profession_bountyhunter','profession_scoundrel'],
  MOTHERTALZIN:['affiliation_nightsisters'],
  HERMITYODA:['profession_jedi'],
  DARTHREVAN:['profession_sith','affiliation_sithempire'],
  GEONOSIANBROODALPHA:['species_geonosian','affiliation_separatist']
 };
 // Synthetic membership fixtures; do not require the owner to have unlocked each character.
 const template=fixture.characters[0];
 fixture.characters=Object.keys(tags).map(id=>({...structuredClone(template),id,name:defs.units[id].name}));
 for(const [id,t] of Object.entries(tags))defs.units[id].categories=t;
 const s=buildSnapshot(fixture,defs);
 for(const [f,id] of [['First Order','SUPREMELEADERKYLOREN'],['Galactic Republic','GENERALSKYWALKER'],['Jedi','HERMITYODA'],['Sith','DARTHREVAN'],['Inquisitors','GRANDINQUISITOR'],['Bounty Hunters','BOSSK'],['Nightsisters','MOTHERTALZIN'],['Geonosian','GEONOSIANBROODALPHA'],['Dark Side Unaligned Force User','SUPREMELEADERKYLOREN']]){
  const result=query(s,{faction:f,fields:'id'});
  assert.ok(result.characters.some(c=>c.id===id),f);
  assert.equal(result.factionUnknown,0);
 }
 const missing=structuredClone(s);missing.characters[0].factions=null;
 assert.equal(query(missing,{faction:'Jedi'}).factionUnknown,1);
 for(const c of missing.characters)c.factions=null;
 assert.throws(()=>query(missing,{faction:'Jedi'}),e=>e.status===503);
});
test('defensive response privacy, including nested source fields',()=>{
 const s=structuredClone(snap),u=s.characters.find(c=>c.id==='SUPREMELEADERKYLOREN');
 u.stats.equipped.token='canary';u.stats.inventory='canary';
 u.mods[0].instanceId='canary';u.mods[0].primary.credential='canary';u.factions=['affiliation_firstorder','conq_private'];
 u.inventory='canary';
 const result=query(s,{mods:'true',fields:'id,stats,mods,sets,factions'},'SLKR');
 assert.ok(!JSON.stringify(result).includes('canary'));assert.ok(!JSON.stringify(result).includes('conq_private'));
 assert.ok(!JSON.stringify(staticRecord(s,u)).includes('canary'));
});
test('batch defaults, stale without latest timestamp, and HTTP source failures',async()=>{
 assert.equal(query(snap,{ids:'SLKR,CLS,GAS'}).limit,20);
 assert.equal(query(snap,{ids:'SLKR,CLS,GAS',mods:'true'}).limit,10);
 const t=Date.parse(snap.sourceTimestamp);
 assert.equal(freshness(snap,null,t+86401000).freshness,'stale');
 const res=await handle(new Request('https://example.invalid/v1/characters/SLKR'),async()=>{throw Error('private transport detail');});
 assert.equal(res.status,503);assert.deepEqual(await res.json(),{sourceTimestamp:null,error:'Character source unavailable'});
 const get=async p=>p==='refresh.json'?refresh:{...snap,characters:snap.characters.map(c=>({...c,factions:null}))};
 const faction=await handle(new Request('https://example.invalid/v1/characters?faction=Jedi'),get);
 assert.equal(faction.status,503);assert.equal((await faction.json()).sourceTimestamp,snap.sourceTimestamp);
});
