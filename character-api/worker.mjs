import {query,freshness} from './core.mjs';
const ROOT='https://raw.githubusercontent.com/jeffkites/Swgoh-data/main/data/';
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
export default {fetch(request){return handle(request,async path=>{
 const res=await fetch(ROOT+path,{cf:{cacheEverything:true,cacheTtl:60},redirect:'error'});
 if(!res.ok)throw Error('Source unavailable');
 // Only fixed public paths are ever requested; refuse unexpectedly large sources.
 const body=await res.text();
 if(body.length>5_000_000)throw Error('Source exceeds size limit');
 return JSON.parse(body);
});}};
