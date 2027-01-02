const test=require('node:test'), assert=require('node:assert/strict');
const C=require('../gac-coach.js');
const catalog=Object.fromEntries('ABCDEFGHIJK'.split('').map(id=>[id,{name:id,combatType:1}]));
Object.assign(catalog,{CAP:{combatType:2,categories:['shipclass_capitalship']},SHIP:{combatType:2},SHIP2:{combatType:2},ECAP:{combatType:2,categories:['shipclass_capitalship']},ESHIP:{combatType:2}});
const sq=(ids,status=1)=>({status,units:ids.map(id=>({id}))});
const z=(id,squads,state=3,capacity=3)=>({id,state,capacity,squads});
function snapshot(){
 const now=Date.now();
 return {event:'season-fixture',matchId:2,selectedMatchId:2,matchSelection:'exact',round:1,mapId:'4zone_3v3_test',phase:2,sourceFetchedAt:new Date(now).toISOString(),matchEndsAt:now+3600000,lockedRosterAt:now-3600000,opponent:{allyCode:'999999999'},
 home:{available:true,zones:[z('home',[sq(['A'])])]},away:{available:true,zones:[z('front1',[sq(['G','H','I'])]),z('front2',[sq(['J','K','H']),sq([])]),z('rear',[sq(['G','K','I'],3)],4),z('fleet',[sq(['ECAP','ESHIP'])]),z('unrevealed',[],1)]},
 roster:'ABCDEF'.split('').concat(['CAP','SHIP','SHIP2']).map(id=>({id,deployedZone:id==='B'?'home':null}))};
}
test('exact match, not first historical match; no roster fallbacks',()=>{
 const raw={data:{gacData:{currentMatchId:'2',tournamentEventId:'season-fixture',currentMatchEndTime:Date.now()+10000,lastRosterSaveTime:123,
 matchStatus:[{matchId:'1',opponent:{name:'Wrong'}},{matchId:2,opponent:{name:'Current'},matchState:2,tournamentMapId:'4zone_3v3_test',homeStatus:{duelStatus:[]},awayStatus:{duelStatus:[]}}],
 playerStatus:{tournamentRoster:[{unitDefId:'A:SEVEN_STAR',unitId:'a',unitRelicTier:7}],unitStatus:[{unitId:'a',deployedZoneId:'home'}]}}}};
 const s=C.compactLive(raw);assert.equal(s.opponent.name,'Current');assert.equal(s.matchSelection,'exact');assert.equal(s.roster[0].id,'A');assert.equal(s.roster[0].relic,5);assert.equal(s.roster[0].deployedZone,'home');
 raw.data.gacData.currentMatchId=3;assert.equal(C.matchKey(C.compactLive(raw)),null);
});
test('only observed defenders are included, with defeated and fleet evidence',()=>{
 const rows=C.targetRows(snapshot(),catalog);assert.equal(rows.length,4);assert.equal(rows.filter(r=>!r.defeated).length,3);assert.equal(rows.filter(r=>r.accessible).length,3);assert.equal(rows.find(r=>r.zone==='fleet').type,2);
});
test('reject stale, ended, phase, missing lock, unavailable match, and duplicate identities',()=>{
 for(const patch of [{sourceFetchedAt:'2020-01-01T00:00:00Z'},{matchEndsAt:1},{phase:5},{lockedRosterAt:null},{matchSelection:'unavailable'},{roster:[{id:'A'},{id:'A'}]},{home:{available:false}}]) assert.ok(C.planGate({...snapshot(),...patch}));
});
test('validate locked roster, deployed units, manual spent, format, fleet type, and cross-lineup reservations',()=>{
 const s=snapshot(), [one,two,,fleet]=C.targetRows(s,catalog),p=C.newPlan(C.matchKey(s));
 assert.equal(C.planGate(s),'');assert.match(C.validate(s,catalog,p,one,'primary',['A']),/deployed/);assert.match(C.validate(s,catalog,p,one,'primary',['B']),/deployed/);
 assert.match(C.validate(s,catalog,p,one,'primary',['G']),/locked/);assert.match(C.validate(s,catalog,p,one,'primary',['C','C']),/two slots/);
 assert.equal(C.assign(s,catalog,p,one,'primary',['C','D']),'');assert.match(C.assign(s,catalog,p,two,'primary',['D']),/already reserved/);
 assert.match(C.assign(s,catalog,p,one,'backup',['D']),/already reserved/);
 assert.equal(C.assign(s,catalog,p,one,'backup',['E']),'');assert.match(C.assign(s,catalog,p,fleet,'primary',['SHIP','CAP']),/capital/);
 assert.equal(C.assign(s,catalog,p,fleet,'primary',['CAP','SHIP']),'');
 assert.equal(C.record(s,catalog,p,one,'lost'),'');assert.deepEqual([...C.spent(p)],['C','D']);assert.deepEqual(p.assignments[one.key].primary,['E']);assert.match(C.validate(s,catalog,p,two,'primary',['C']),/spent/);
 assert.equal(C.record(s,catalog,p,one,'won'),'');assert.ok(C.hasReportedWin(p,one.key));assert.match(C.validate(s,catalog,p,one,'primary',['F']),/already reported won/);
 assert.notEqual(C.matchKey(s),C.matchKey({...s,matchId:3,selectedMatchId:3}));
});
test('refresh updates statuses without resetting history, never infers who attacked',()=>{
 const s=snapshot(),[one,two]=C.targetRows(s,catalog),p=C.newPlan(C.matchKey(s));
 assert.equal(C.assign(s,catalog,p,one,'primary',['C']),'');assert.equal(C.assign(s,catalog,p,two,'primary',['D']),'');
 assert.equal(C.record(s,catalog,p,one,'lost'),'');
 s.away.zones[1].squads[0].status=3;const rows=C.reconcile(s,catalog,p);
 assert.ok(rows.find(r=>r.key===two.key).defeated);assert.deepEqual(p.assignments[two.key].primary,[]);assert.deepEqual([...C.spent(p)],['C']);
});
test('resolved code matches exact match and player ID, never a previous round or same-name impostor',()=>{
 const base=snapshot();base.opponent={name:'Fixture',guild:'Fixture Guild',playerId:'synthetic-player-id',allyCode:null};
 const saved={...base,opponent:{...base.opponent,allyCode:'123456789',allyCodeSource:'comlink-player-id'}};
 assert.equal(C.resolvedOpponentCode(base,saved),'123456789');assert.equal(C.matchKey(base),C.matchKey(saved));
 assert.equal(C.resolvedOpponentCode(base,{...saved,matchId:3,selectedMatchId:3}),null);
 assert.equal(C.resolvedOpponentCode(base,{...saved,opponent:{...saved.opponent,playerId:'other'}}),null);
 assert.equal(C.resolvedOpponentCode(base,{...saved,opponent:{...saved.opponent,guild:'Other Guild'}}),null);
 assert.equal(C.resolvedOpponentCode(base,{...saved,opponent:{...saved.opponent,allyCode:'unverified'}}),null);
});
test('setup saved preset is format-specific and never counts as confirmed enemy target',()=>{
 const s=snapshot();s.phase=1;s.away={available:false,zones:[]};
 s.defensePresets=[{type:'5v5',zones:[{number:0,teams:[{units:['A','B','C','D','E']}]}]},{type:'3v3',zones:[{number:0,allowed:2,teams:[{units:['A','B','C']},{units:[]}]}]}];
 assert.equal(C.savedDefense(s).length,1);assert.equal(C.savedDefense(s)[0].teams.length,1);assert.deepEqual(C.savedDefense(s)[0].teams[0].units,['A','B','C']);
 assert.equal(C.targetRows(s,catalog).length,0);
});
test('scout roster requires exact current player identity and returns complete non-overlapping candidates only',()=>{
 const s=snapshot();s.opponent={playerId:'fixture-id',name:'Fixture',guild:'Fixture guild'};
 const ids=['GRIEVOUS','B1BATTLEDROIDV2','B2SUPERBATTLEDROID','PADMEAMIDALA','GENERALKENOBI','ANAKINKNIGHT','AHSOKATANO'];
 const names=Object.fromEntries(ids.map(id=>[id,{combatType:1}]));
 s.opponent.scout={source:'comlink-public-roster',playerId:'fixture-id',event:s.event,matchId:s.matchId,fetchedAt:new Date().toISOString(),units:ids.map(id=>({id,stars:7,level:85,gear:13,relic:5}))};
 const rows=C.scoutCandidates(s,names);assert.ok(rows.some(x=>x.label==='Grievous'));assert.ok(rows.some(x=>x.label==='Padme'));assert.equal(new Set(rows.flatMap(x=>x.ids)).size,rows.flatMap(x=>x.ids).length);
 assert.equal(C.verifiedScout(s,{...s,matchId:3,selectedMatchId:3}),null);
 assert.equal(C.verifiedScout(s,{...s,opponent:{...s.opponent,playerId:'other'}}),null);
 s.opponent.scout.units=s.opponent.scout.units.filter(u=>u.id!=='B2SUPERBATTLEDROID');assert.ok(!C.scoutCandidates(s,names).some(x=>x.label==='Grievous'));
});
