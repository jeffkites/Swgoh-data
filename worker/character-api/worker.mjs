import {query,freshness} from './core.mjs';
const RAW='https://raw.githubusercontent.com/jeffkites/Swgoh-data/main/data/';
const PAGES='https://jeffkites.github.io/Swgoh-data/data/';
const GITHUB='https://api.github.com/repos/jeffkites/Swgoh-data/contents/data/';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*','x-content-type-options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:status===405?{...headers,allow:'GET'}:headers});
export async function handle(request,load) {
 let snapshot=null,latest=null;
 try {
  const url=new URL(request.url);
  if(request.method!=='GET')return json({sourceTimestamp:null,error:'GET only'},405);
  if(url.href.length>2048)return json({sourceTimestamp:null,error:'URL too long'},414);
  const single=/^\/v1\/characters\/([^/]+)$/.exec(url.pathname);
  if(!single&&!['/v1/characters','/v1/health'].includes(url.pathname))return json({sourceTimestamp:null,error:'Not found'},404);
  snapshot=await load('character-api/index.json');
  if(snapshot.schemaVersion!==1||!Array.isArray(snapshot.characters)||!snapshot.characters.length||snapshot.characters.length>1000||typeof snapshot.sourceTimestamp!=='string'||!Number.isFinite(Date.parse(snapshot.sourceTimestamp)))throw Error('Invalid source');
  try {latest=(await load('refresh.json')).refreshedAt;}catch{}
  const meta=freshness(snapshot,latest),params=Object.create(null);
  for(const [k,v] of url.searchParams){if(Object.hasOwn(params,k))return json({sourceTimestamp:meta.sourceTimestamp,error:'Duplicate query parameter'},400);params[k]=v;}
  if(url.pathname==='/v1/health')return Object.keys(params).length?json({sourceTimestamp:meta.sourceTimestamp,error:'Health accepts no parameters'},400):json(meta);
  let term=null;
  if(single){try{term=decodeURIComponent(single[1]);}catch{return json({sourceTimestamp:meta.sourceTimestamp,error:'Invalid path encoding'},400);}}
  return json({sourceTimestamp:meta.sourceTimestamp,freshness:meta.freshness,...query(snapshot,params,term)});
 } catch(e){return json({sourceTimestamp:snapshot?.sourceTimestamp??null,error:e.status?e.message:'Character source unavailable'},e.status??503);}
}
// Fixed public origins only. Never forward request headers, cookies or bindings.
export async function loadPublic(path){
 if(!['character-api/index.json','refresh.json'].includes(path)&&!/^opponents\/\d{9}\.json$/.test(path))throw Error('Invalid source path');
 const candidates=[
  {name:'raw',url:RAW+path,accept:'application/json'},
  {name:'pages',url:PAGES+path,accept:'application/json'},
  {name:'github',url:GITHUB+path+'?ref=main',accept:'application/vnd.github.raw+json'}
 ];
 for(const candidate of candidates){
  try{
   const res=await fetch(candidate.url,{headers:{Accept:candidate.accept,'User-Agent':'swgoh-character-api/1.0'},cf:{cacheEverything:true,cacheTtl:60,cacheTtlByStatus:{'200-299':60,'400-599':0}},redirect:'manual'});
   if(!res.ok){console.warn('Character source '+candidate.name+' HTTP '+res.status);continue;}
   const body=await res.text();
   if(body.length>5_000_000)throw Error('Source exceeds size limit');
   let data=JSON.parse(body);
   if(candidate.name==='github'&&data.encoding==='base64'&&typeof data.content==='string'){
    data=JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(data.content.replace(/\s/g,'')),c=>c.charCodeAt(0))));
   }
   const valid=path==='refresh.json'?typeof data.refreshedAt==='string'&&Number.isFinite(Date.parse(data.refreshedAt)):
    data.schemaVersion===1&&Array.isArray(data.characters)&&data.characters.length>0&&data.characters.length<=1000&&typeof data.sourceTimestamp==='string'&&Number.isFinite(Date.parse(data.sourceTimestamp));
   if(!valid)throw Error('Invalid source schema');
   return data;
  }catch{console.warn('Character source '+candidate.name+' unavailable');}
 }
 throw Error('All public sources unavailable');
}
export default {fetch(request){return handle(request,loadPublic);}};
