import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile,rename,rm} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {buildSnapshot,staticRecord} from './core.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
const hash=b=>createHash('sha256').update(b).digest('hex');
const read=async name=>{const bytes=await readFile(path.join(root,'data',name));return {bytes,data:JSON.parse(bytes)};};
const out=path.resolve(process.argv[2]??path.join(root,'data/character-api'));
const [mod,catalog,player,refresh]=await Promise.all(['modding.json','unit-catalog.json','player.json','refresh.json'].map(read));
assert.equal(mod.data.refreshedAt,refresh.data.refreshedAt,'Stats snapshot stale; retain last successful export');
assert.equal(mod.data.source.playerSha256,hash(player.bytes),'Player hash mismatch');
assert.equal(mod.data.source.catalogSha256,hash(catalog.bytes),'Catalog hash mismatch');
assert.equal(mod.data.source.gameVersion,catalog.data.versions.latestGamedataVersion,'Game version mismatch');
const snapshot=buildSnapshot(mod.data,catalog.data);
const temp=out+'.tmp-'+process.pid, backup=out+'.old-'+process.pid;
await mkdir(path.join(temp,'characters'),{recursive:true});
const put=(file,data)=>writeFile(path.join(temp,file),JSON.stringify(data)+'\n');
try{
 await put('index.json',snapshot);
 for(const c of snapshot.characters)await put('characters/'+c.id+'.json',staticRecord(snapshot,c));
 let existed=false;
 try{await rename(out,backup);existed=true;}catch(e){if(e.code!=='ENOENT')throw e;}
 try{await rename(temp,out);}catch(e){if(existed)await rename(backup,out);throw e;}
 if(existed)await rm(backup,{recursive:true,force:true});
}finally{await rm(temp,{recursive:true,force:true});}
console.log('Exported',snapshot.characters.length,'characters at',snapshot.sourceTimestamp);
