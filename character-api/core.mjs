// Projection only: no stat calculator.
const KEYS=["speed","health","protection","physicalDamage","specialDamage","potency","tenacity","armor","resistance","physicalCritChance","specialCritChance","critDamage","critAvoidance"];
const ALIASES={"slkr":"SUPREMELEADERKYLOREN","cls":"COMMANDERLUKESKYWALKER","gas":"GENERALSKYWALKER","gi":"GRANDINQUISITOR","hoda":"HERMITYODA","crex":"CAPTAINREX","gmy":"GRANDMASTERYODA"};
const BASIC=["id","name","gear","relic","speed"];
export const FIELDS=["id","name","stars","level","gear","relic","factions","stats","problem","speed","health","protection","physicalDamage","specialDamage","potency","tenacity","armor","resistance","physicalCritChance","specialCritChance","critDamage","critAvoidance","mods","sets"];
function key(v){return String(v).normalize("NFKD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]/g,"");}

function num(v){return typeof v==="number"&&Number.isFinite(v)?v:null;}

function statMap(v){return Object.fromEntries(KEYS.map(k=>[k,num(v?.[k])]));}

function modStat(v){return {id:num(v?.id),value:num(v?.value)};}

function modRow(m){return {slot:num(m.slot),setId:typeof m.setId==="string"&&/^\d+$/.test(m.setId)?m.setId:null,rarity:num(m.rarity),level:num(m.level),tier:num(m.tier),primary:modStat(m.primary),secondaries:Array.isArray(m.secondaries)?m.secondaries.slice(0,4).map(modStat):null};}

function setRow(s){return {id:typeof s.id==="string"&&/^\d+$/.test(s.id)?s.id:null,pieces:num(s.pieces),required:num(s.required),complete:num(s.complete),maxLevel:num(s.maxLevel)};}

export function buildSnapshot(data,catalog){
 if(data.schemaVersion!==1||!Number.isFinite(Date.parse(data.refreshedAt))||!Array.isArray(data.characters)||!data.characters.length||data.characters.length>1000)throw Error("Invalid character source");
 const ids=new Set();
 const characters=data.characters.map(c=>{
 if(!/^[A-Z0-9_-]+$/i.test(c.id)||ids.has(c.id.toUpperCase())||typeof c.name!=="string"||!c.name)throw Error("Invalid identity");
 ids.add(c.id.toUpperCase());
 const def=catalog.units?.[c.id];if(def?.combatType!==1||def.name!==c.name)throw Error("Catalog identity mismatch");
 const factions=Array.isArray(def.categories)?[...new Set(def.categories.filter(x=>typeof x==="string"&&/^(affiliation_[a-z0-9_]+|(?:ls_|ds_)?unaligned_force_user)$/.test(x)))].sort():null;
 return {id:c.id,name:c.name,stars:num(c.stars),level:num(c.level),gear:num(c.gear),relic:num(c.relic),factions,stats:{equipped:statMap(c.stats?.equipped),withoutMods:statMap(c.stats?.withoutMods),fromMods:statMap(c.stats?.fromMods)},problem:c.problem?"Source reports unknown or unsupported stats":null,mods:Array.isArray(c.mods)?c.mods.slice(0,6).map(modRow):null,sets:Array.isArray(c.sets)?c.sets.slice(0,6).map(setRow):null};
 });
 return {schemaVersion:1,sourceTimestamp:data.refreshedAt,sourceSchemaVersion:data.schemaVersion,characters};
}

export function freshness(snapshot,latest,now=Date.now()){
 const t=Date.parse(snapshot?.sourceTimestamp),l=Date.parse(latest),age=Number.isFinite(t)?Math.floor((now-t)/1000):null;
 return {sourceTimestamp:snapshot?.sourceTimestamp??null,schemaVersion:snapshot?.schemaVersion??null,sourceSchemaVersion:snapshot?.sourceSchemaVersion??null,characterCount:snapshot?.characters?.length??null,ageSeconds:age,latestRosterTimestamp:Number.isFinite(l)?latest:null,freshness:age===null||!Number.isFinite(l)?"unknown":age< -300||t>l?"unknown":t<l||age>86400?"stale":"fresh",factionCoverage:snapshot?.characters?.filter(c=>Array.isArray(c.factions)).length??null};
}

function fail(message,status=400){const e=Error(message);e.status=status;throw e;}

export function query(snapshot,p={},single=null){
 const allowed=["q","ids","faction","minRelic","maxRelic","minGear","maxGear","minSpeed","maxSpeed","sort","order","fields","limit","offset","mods"];
 for(const k of Object.keys(p))if(!allowed.includes(k))fail("Unknown query parameter");
 if(single!==null&&Object.keys(p).some(k=>!["fields","mods"].includes(k)))fail("Single lookup accepts fields and mods only");
 const int=(k,min,max,d)=>{if(p[k]===undefined)return d;if(!/^\d+$/.test(p[k])||Number(p[k])<min||Number(p[k])>max)fail("Invalid "+k);return Number(p[k]);};
 const list=(v,max)=>{if(typeof v!=="string"||v.length>1024)fail("Invalid list");const a=v.split(",").map(s=>s.trim());if(a.length>max||a.some(s=>!s||s.length>100))fail("Invalid list");return [...new Set(a)];};
 if(p.mods!==undefined&&!["true","false"].includes(p.mods))fail("mods must be true or false");
 const withMods=p.mods==="true",fields=p.fields===undefined?[...BASIC,...(withMods?["mods","sets"]:[])]:list(p.fields,FIELDS.length);
 if(fields.some(k=>!FIELDS.includes(k)))fail("Unknown field");
 if(!withMods&&fields.some(k=>k==="mods"||k==="sets"))fail("mods=true required for equipped mod details");
 const limit=int("limit",1,withMods?10:50,10),offset=int("offset",0,1000,0);
 const sort=p.sort??"name",order=p.order??(sort==="name"||sort==="id"?"asc":"desc");
 if(!["id","name","relic","gear","stars","level",...KEYS].includes(sort)||!["asc","desc"].includes(order))fail("Invalid sort or order");
 if(p.q!==undefined&&p.ids!==undefined)fail("Use q or ids, not both");
 const get=(c,k)=>KEYS.includes(k)?c.stats.equipped[k]:c[k],all=snapshot.characters;
 const lookup=(term,partial)=>{
 const k=key(term);if(!k||term.length>100)fail("Invalid character search");
 const alias=Object.hasOwn(ALIASES,k)?ALIASES[k]:null;
 if(alias)return all.filter(c=>c.id===alias);
 const exact=all.filter(c=>key(c.id)===k||key(c.name)===k);
 return exact.length||!partial?exact:all.filter(c=>key(c.name).includes(k)||key(c.id).includes(k));
 };
 let rows=all,unmatched=[];
 if(single!==null){rows=lookup(single,false);if(!rows.length)fail("Character not found",404);if(rows.length!==1)fail("Ambiguous character",409);}
 else if(p.q!==undefined)rows=lookup(p.q,true);
 else if(p.ids!==undefined){const selected=new Map();for(const term of list(p.ids,20)){const matches=lookup(term,true);if(!matches.length)unmatched.push(term);for(const c of matches)selected.set(c.id,c);}rows=[...selected.values()];}
 if(p.faction!==undefined){
 if(p.faction.length>100||!key(p.faction))fail("Invalid faction");
 let wanted=key(p.faction).replace(/^affiliation/,"");
 const aliases={rebel:"rebels",inquisitors:"inquisitorius",inquisitor:"inquisitorius",bountyhunters:"bountyhunter",nightsisters:"nightsister",imperialtroopers:"imperialtrooper"};
 if(Object.hasOwn(aliases,wanted))wanted=aliases[wanted];
 rows=rows.filter(c=>c.factions?.some(f=>{const k=key(f).replace(/^affiliation/,"");return k===wanted||k+"s"===wanted||k===wanted+"s";}));
 }
 for(const [field,min,max] of [["relic",0,20],["gear",1,13],["speed",0,2000]]){
 const cap=field[0].toUpperCase()+field.slice(1),lo=int("min"+cap,min,max,null),hi=int("max"+cap,min,max,null);
 if(lo!==null&&hi!==null&&lo>hi)fail("Invalid "+field+" range");
 if(lo!==null||hi!==null)rows=rows.filter(c=>{const v=get(c,field);return v!==null&&v!==undefined&&(lo===null||v>=lo)&&(hi===null||v<=hi);});
 }
 rows=[...rows].sort((a,b)=>{const x=get(a,sort),y=get(b,sort);if(x==null&&y!=null)return 1;if(y==null&&x!=null)return -1;const d=x==null?0:typeof x==="string"?x.localeCompare(y):x-y;return d*(order==="asc"?1:-1)||a.id.localeCompare(b.id);});
 const records=rows.slice(offset,offset+limit).map(c=>Object.fromEntries(fields.map(k=>[k,get(c,k)??null])));
 return single!==null?{character:records[0]}:{total:rows.length,offset,limit,nextOffset:offset+records.length<rows.length?offset+records.length:null,characters:records,...(p.ids!==undefined?{unmatched}:{})};
}

export function staticRecord(snapshot,c){return {schemaVersion:snapshot.schemaVersion,sourceSchemaVersion:snapshot.sourceSchemaVersion,sourceTimestamp:snapshot.sourceTimestamp,character:c};}
