import assert from 'node:assert/strict';
import {readFile,mkdir,writeFile,rename,rm} from 'node:fs/promises';
import path from 'node:path';
import {digest,openSource,readSource} from '../scripts/mechanics/source.mjs';
import {normalizeRoster,validateRosterDatabase} from '../scripts/modding/normalize.mjs';
import {buildSnapshot} from '../worker/character-api/core.mjs';
const files=['LICENSE','allVersions.json','gameData.json','statMod.json'];
const {player,catalog,sourceTimestamp,allyCode}=JSON.parse(await readFile(process.argv[2]));
assert.match(allyCode,/^\d{9}$/);
assert.equal(String(player.allyCode),allyCode);
const upstream=await openSource(undefined,undefined,files);
const definitions=await readSource(upstream,path.resolve(process.env.RUNNER_TEMP??'/tmp','swgoh-scout-definitions'),new Date().toISOString(),files);
assert.equal(definitions.provenance.gameVersion,catalog.versions.latestGamedataVersion,'Game-data mirror version mismatch');
const data=validateRosterDatabase(normalizeRoster(player,catalog,sourceTimestamp,definitions.collections,{
 playerSha256:digest(Buffer.from(JSON.stringify(player))),catalogSha256:digest(Buffer.from(JSON.stringify(catalog))),
 repository:definitions.provenance.repository,commit:upstream.commit,gameVersion:definitions.provenance.gameVersion,
 calculator:'@swgoh-utils/swgoh-stat-calc@1.0.1'
},allyCode),allyCode);
const snapshot={...buildSnapshot(data,catalog),allyCode,playerName:player.name,guildName:player.guildName??null,gameVersion:definitions.provenance.gameVersion};
const ids=new Set(snapshot.characters.map(c=>c.id)),abilityTiers=Object.create(null);
for(const u of player.rosterUnit){
 const id=u.definitionId.split(':')[0];if(!ids.has(id))continue;
 abilityTiers[id]=Array.isArray(u.skill)?u.skill.filter(s=>typeof s.id==='string'&&/^[A-Za-z0-9_-]+$/.test(s.id)&&Number.isInteger(s.tier)).map(s=>({id:s.id,tier:s.tier})):null;
}
snapshot.abilityTiers=abilityTiers;
const out=path.resolve(process.argv[3]??'data/opponents',allyCode+'.json');
await mkdir(path.dirname(out),{recursive:true});
const tmp=out+'.tmp';
try{await writeFile(tmp,JSON.stringify(snapshot)+'\n');await rename(tmp,out);}finally{await rm(tmp,{force:true});}
console.log('Published projection',allyCode,snapshot.characters.length,'characters',snapshot.sourceTimestamp);
