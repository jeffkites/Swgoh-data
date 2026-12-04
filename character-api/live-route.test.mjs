import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import worker from '../worker/index.js';
import {buildSnapshot} from './core.mjs';
const load=async p=>JSON.parse(await readFile(new URL('../data/'+p,import.meta.url)));
const [source,catalog,refresh]=await Promise.all(['modding.json','unit-catalog.json','refresh.json'].map(load));
const snapshot=buildSnapshot(source,catalog);
const root='https://raw.githubusercontent.com/jeffkites/Swgoh-data/main/data/';
const env=new Proxy({}, {get(){throw Error('Public route must not read bindings');}});
test('production route: fixed public source paths, no bindings, compact responses',async()=>{
 const previous=globalThis.fetch,calls=[];
 globalThis.fetch=async (url,options)=>{
  calls.push(String(url));assert.equal(options.headers.Authorization,undefined);assert.equal(options.headers.Cookie,undefined);assert.equal(options.headers.Accept,'application/json');assert.equal(options.redirect,'manual');
  if(url===root+'character-api/index.json')return Response.json(snapshot);
  if(url===root+'refresh.json')return Response.json(refresh);
  throw Error('Unexpected upstream request');
 };
 const call=(path,method='GET')=>worker.fetch(new Request('https://example.invalid'+path,{method}),env);
 try{
  const res=await call('/v1/characters/SLKR?fields=id,speed');assert.equal(res.status,200);
  const body=await res.json();assert.deepEqual(Object.keys(body.character),['id','speed']);assert.equal(body.character.id,'SUPREMELEADERKYLOREN');
  assert.equal(body.sourceTimestamp,snapshot.sourceTimestamp);assert.ok(JSON.stringify(body).length<300);
  assert.equal(res.headers.get('Access-Control-Allow-Origin'),'*');
  assert.equal((await call('/v1/health')).status,200);
  const before=calls.length;
  assert.equal((await call('/v1/characters/SLKR','POST')).status,405);
  assert.equal((await call('/v1/characters/SLKR/extra')).status,404);
  assert.equal(calls.length,before);
  assert.deepEqual(calls,[root+'character-api/index.json',root+'refresh.json',root+'character-api/index.json',root+'refresh.json']);
  const legacy=await call('/health');assert.equal(legacy.status,200);assert.equal((await legacy.json()).service,'swgoh-private-api');
 }finally{globalThis.fetch=previous;}
});

test('public source fallback on raw upstream errors',async()=>{
 const previous=globalThis.fetch,calls=[];
 globalThis.fetch=async(url,options)=>{
  calls.push(String(url));assert.equal(options.headers.Authorization,undefined);
  if(url.startsWith(root))return new Response('unavailable',{status:503});
  const pages='https://jeffkites.github.io/Swgoh-data/data/';
  if(url===pages+'character-api/index.json')return Response.json(snapshot);
  if(url===pages+'refresh.json')return Response.json(refresh);
  throw Error('Unexpected upstream request');
 };
 try{
  const res=await worker.fetch(new Request('https://example.invalid/v1/health',{headers:{Authorization:'Bearer must-not-forward'}}),env);
  assert.equal(res.status,200);assert.equal((await res.json()).characterCount,snapshot.characters.length);
  assert.equal(calls.length,4);assert.ok(calls.every(u=>u.startsWith(root)||u.startsWith('https://jeffkites.github.io/Swgoh-data/data/')));
 }finally{globalThis.fetch=previous;}
});
test('GitHub public contents fallback and safe total failure',async()=>{
 const previous=globalThis.fetch;
 globalThis.fetch=async(url,options)=>{
  assert.equal(options.headers.Authorization,undefined);
  if(!url.startsWith('https://api.github.com/'))return new Response('unavailable',{status:503});
  assert.equal(options.headers.Accept,'application/vnd.github.raw+json');
  return Response.json(url.includes('index.json')?snapshot:refresh);
 };
 try{
  const r=await worker.fetch(new Request('https://example.invalid/v1/health'),env);
  assert.equal(r.status,200);
  globalThis.fetch=async()=>{throw Error('private error detail');};
  const bad=await worker.fetch(new Request('https://example.invalid/v1/health'),env);
  assert.equal(bad.status,503);assert.deepEqual(await bad.json(),{sourceTimestamp:null,error:'Character source unavailable'});
 }finally{globalThis.fetch=previous;}
});
