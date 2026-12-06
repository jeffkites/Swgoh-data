import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../worker/character-api/scouting.mjs';
import worker from '../worker/index.js';
const code='845941874',stamp='2026-12-06T00:00:00Z';
const snapshot={allyCode:code,playerName:'Ромео',guildName:'AZVALOR',schemaVersion:1,sourceTimestamp:stamp,characters:[{id:'CAPTAINREX',name:'Captain Rex',gear:13,relic:7,stats:{equipped:{speed:300}}}]};
const req=(p,m='GET')=>new Request('https://test.invalid'+p,{method:m});
const base='/v1/opponents/'+code+'/characters';
test('opponent batch, single, stale and invalid',async()=>{
 const load=async path=>{assert.equal(path,'opponents/'+code+'.json');return snapshot;};
 const r=await handle(req(base+'?ids=crex&fields=id,speed'),load,Date.parse(stamp)+1000);
 assert.equal(r.status,200);const b=await r.json();assert.equal(b.freshness,'fresh');assert.equal(b.allyCode,code);assert.deepEqual(b.characters,[{id:'CAPTAINREX',speed:300}]);
 const s=await handle(req(base+'/crex?fields=id,speed'),load,Date.parse(stamp)+90000000);assert.equal((await s.json()).freshness,'stale');
 assert.equal((await handle(req(base,'POST'),()=>{throw Error('no load');})).status,405);
 assert.equal((await handle(req('/v1/opponents/abc/characters'),()=>{throw Error('no load');})).status,404);
 assert.equal((await handle(req(base),async()=>({...snapshot,allyCode:'111111111'}))).status,503);
});
test('production routing uses public origins and no env',async()=>{
 const prior=globalThis.fetch;
 globalThis.fetch=async(url,opts)=>{assert.equal(url,'https://raw.githubusercontent.com/jeffkites/Swgoh-data/main/data/opponents/'+code+'.json');assert.equal(opts.headers.Authorization,undefined);return Response.json(snapshot);};
 try{const r=await worker.fetch(req(base+'?ids=crex&fields=id,speed'),new Proxy({},{get(){throw Error('env read');}}));assert.equal(r.status,200);assert.equal((await r.json()).characters[0].speed,300);}finally{globalThis.fetch=prior;}
});
