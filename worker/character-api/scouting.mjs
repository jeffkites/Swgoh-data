import {query} from './core.mjs';
import {loadPublic} from './worker.mjs';
const headers={'content-type':'application/json; charset=utf-8','cache-control':'no-store','access-control-allow-origin':'*','x-content-type-options':'nosniff'};
const json=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:status===405?{...headers,allow:'GET'}:headers});
export async function handle(request,load=loadPublic,now=Date.now()){
 let stamp=null;
 try{
  const u=new URL(request.url);
  if(request.method!=='GET')return json({sourceTimestamp:null,error:'GET only'},405);
  if(u.href.length>2048)return json({sourceTimestamp:null,error:'URL too long'},414);
  const m=/^\/v1\/opponents\/(\d{9})\/characters(?:\/([^/]+))?$/.exec(u.pathname);
  if(!m)return json({sourceTimestamp:null,error:'Use a nine-digit ally code and /characters'},404);
  const [,code,term]=m,params=Object.create(null);
  for(const [k,v] of u.searchParams){if(Object.hasOwn(params,k))return json({sourceTimestamp:null,error:'Duplicate parameter'},400);params[k]=v;}
  let single=null;try{if(term)single=decodeURIComponent(term);}catch{return json({sourceTimestamp:null,error:'Invalid path encoding'},400);}
  const snapshot=await load('opponents/'+code+'.json');
  if(snapshot.allyCode!==code||snapshot.schemaVersion!==1||!Array.isArray(snapshot.characters)||!snapshot.characters.length||snapshot.characters.length>1000||!Number.isFinite(Date.parse(snapshot.sourceTimestamp)))throw Error('Invalid source');
  stamp=snapshot.sourceTimestamp;
  const ageSeconds=Math.floor((now-Date.parse(stamp))/1000);
  const freshness=ageSeconds< -300?'unknown':ageSeconds>86400?'stale':'fresh';
  return json({allyCode:code,playerName:snapshot.playerName,guildName:snapshot.guildName,sourceTimestamp:stamp,ageSeconds,freshness,...query(snapshot,params,single)});
 }catch(e){return json({sourceTimestamp:stamp,error:e.status?e.message:'Opponent snapshot unavailable; request a scouting refresh'},e.status??503);}
}
export default {fetch:request=>handle(request)};
