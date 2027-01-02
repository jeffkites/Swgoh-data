// Read-only, session-local GAC planning. No account writes or counter-rate estimates.
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GacCoach = api;
})(typeof globalThis === 'object' ? globalThis : this, function() {
  'use strict';
  const arr = v => Array.isArray(v) ? v : [];
  const base = id => String(id || '').split(':')[0];
  const num = v => v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v);
  const relic = v => num(v) === null ? null : Math.max(0, Number(v) - 2);
  const stats = u => Object.fromEntries(arr(u?.battleStat?.stat).filter(s => [1,5,28].includes(s.unitStatId)).map(s => [s.unitStatId, num(s.statValueDecimal) === null ? null : Math.round(Number(s.statValueDecimal) / 100) / 100]));
  const units = squad => arr(squad?.units).map(u => base(u?.id)).filter(Boolean);
  const catalogType = (catalog,id) => catalog[id]?.combatType;
  const isCapital = (catalog,id) => arr(catalog[id]?.categories).includes('shipclass_capitalship') || arr(catalog[id]?.categories).includes('role_capital');
  function compactLive(data, fetchedAt = new Date().toISOString()) {
    const g = data?.data?.gacData || data?.gacData;
    if (!g) return null;
    const m = arr(g.matchStatus).find(x => g.currentMatchId != null && x.matchId != null && String(x.matchId) === String(g.currentMatchId));
    const occupants = new Map(arr(g.playerStatus?.unitStatus).map(u => [u.unitId, u.deployedZoneId]));
    const zone = z => ({
      id: z.zoneStatus?.zoneId, state: num(z.zoneStatus?.zoneState), score: num(z.zoneStatus?.score), capacity: num(z.squadCapacity),
      squadCount: num(z.squadCount), defeatedCount: num(z.defeatedSquadCount), attemptCompleted: z.zoneAttemptCompleted,
      squads: arr(z.warSquad).map(w => ({
        status: num(w.squadStatus), power: num(w.power), successfulDefends: num(w.successfulDefends), datacronId: w.squad?.datacron?.id || null,
        units: arr(w.squad?.cell).map(c => {
          const b = c.unitBattleStat || c;
          return {id: base(c.unitDefId || b.unitDefId || c.unitBaseId), gear:num(b.tier), relic:relic(b.unitRelicTier), healthPct:num(c.unitState?.healthPercent), protectionPct:num(c.unitState?.shieldPercent), stats:stats(b)};
        })
      }))
    });
    const side = s => ({available: s != null, zones: arr(s?.duelStatus).map(zone)});
    return {
      kind:'gac', sourceFetchedAt:fetchedAt, event:g.tournamentEventId, matchId:g.currentMatchId,
      selectedMatchId:m?.matchId ?? null, matchSelection:m ? 'exact' : 'unavailable',
      mapId:m?.tournamentMapId ?? null, phase:num(m?.matchState), round:num(m?.currentRound),
      matchEndsAt:num(g.currentMatchEndTime), opponent:{name:m?.opponent?.name,guild:m?.opponent?.guildName,playerId:m?.opponent?.id||null,allyCode:m?.opponent?.allyCode},
      home:side(m?.homeStatus), away:side(m?.awayStatus), lockedRosterAt:num(g.lastRosterSaveTime),
      defensePresets:arr(g.territoryDefense).map(d=>({type:d.savedSquadConfigId,zones:arr(d.zoneDefense).map(z=>({number:z.savedSquadZoneNumber,allowed:z.squadsAllowed,teams:arr(z.defensiveSquad).map(t=>({units:arr(t.defensiveSquadUnit).map(u=>base(u.unitBaseId)).filter(Boolean),datacronId:t.datacronId||null}))}))})),
      roster:arr(g.playerStatus?.tournamentRoster).map(u => ({id:base(u.unitDefId), gear:num(u.tier), relic:relic(u.unitRelicTier), level:num(u.level), stats:stats(u), deployedZone:occupants.get(u.unitId) || null}))
    };
  }
  function matchKey(s) {
    return s?.matchSelection === 'exact' && s.event && s.matchId != null && s.selectedMatchId != null &&
      String(s.matchId) === String(s.selectedMatchId) ? JSON.stringify([s.event,String(s.matchId),String(s.round??'')]) : null;
  }
  function resolvedOpponentCode(base,saved) {
    if (!matchKey(base) || matchKey(base)!==matchKey(saved)) return null;
    const a=base.opponent||{}, b=saved.opponent||{};
    if (a.playerId && b.playerId && a.playerId!==b.playerId) return null;
    if (a.name!==b.name || a.guild!==b.guild) return null;
    if (b.allyCodeSource==='comlink-player-id' && (!a.playerId || a.playerId!==b.playerId)) return null;
    if (b.allyCodeSource && !['game','comlink-player-id'].includes(b.allyCodeSource)) return null;
    return /^[0-9]{9}$/.test(String(b.allyCode??'')) ? String(b.allyCode) : null;
  }
  function format(s) {
    const m = String(s?.mapId || '').match(/(?:^|_)(3v3|5v5)(?:_|$)/i);
    return m ? Number(m[1][0]) : null;
  }
  function savedDefense(s) {
    const n=format(s);
    if(!n)return [];
    return arr(arr(s?.defensePresets).find(d=>String(d.type).toLowerCase()===n+'v'+n)?.zones).map(z=>({
      number:num(z.number),allowed:num(z.allowed),teams:arr(z.teams).filter(t=>arr(t.units).filter(Boolean).length)
    }));
  }
  function verifiedScout(base,saved,now=Date.now()) {
    if(!matchKey(base)||matchKey(base)!==matchKey(saved))return null;
    const a=base.opponent||{},b=saved.opponent||{},d=b.scout;
    if(!a.playerId||a.playerId!==b.playerId||a.name!==b.name||a.guild!==b.guild||!d||
       d.source!=='comlink-public-roster'||d.playerId!==a.playerId||d.event!==base.event||String(d.matchId)!==String(base.matchId)||
       !Array.isArray(d.units)||!d.units.length||!Number.isFinite(Date.parse(d.fetchedAt))||now-Date.parse(d.fetchedAt)>86400000)return null;
    return d;
  }
  // Hand-curated synergy shells. These are possible teams, not a model of a player's
  // historical placement choices, datacrons, current lock or matchup win rate.
  const shells=[
    ['SLKR','SUPREMELEADERKYLOREN GENERALHUX KYLORENUNMASKED','FOSITHTROOPER FIRSTORDERTROOPER'],
    ['JMK','JEDIMASTERKENOBI COMMANDERAHSOKA GENERALKENOBI','AHSOKATANO PADMEAMIDALA'],
    ['Leia','GLLEIA CAPTAINDROGAN R2D2_LEGENDARY','OLDBENKENOBI BAZEMALBUS'],
    ['Jabba','JABBATHEHUTT BOUSHH KRRSANTAN','UNDERCOVERLANDO EMBO'],
    ['Rey','GLREY REYJEDITRAINING EPIXFINN','EPIXPOE BB8'],
    ['Lord Vader','LORDVADER MAULS7 ROYALGUARD','VADER GRANDADMIRALTHRAWN'],
    ['Ahsoka','GLAHSOKATANO EZRAEXILE GENERALSYNDULLA','SABINEWRENS3 HUYANG'],
    ['Baylan','BAYLANSKOLL SHINHATI MARROK',''],
    ['Queen Amidala','QUEENAMIDALA PADAWANOBIWAN MASTERQUIGON','SHAAKTI MACEWINDU'],
    ['Malgus','DARTHMALGUS DARTHREVAN DARTHMALAK','BASTILASHANDARK SITHMARAUDER'],
    ['Traya','DARTHTRAYA DARTHNIHILUS DARTHSION','SAVAGEOPRESS DARTHTALON'],
    ['Traya / Savage','DARTHTRAYA SAVAGEOPRESS DARTHNIHILUS','DARTHSION DARTHTALON'],
    ['Great Mothers','GREATMOTHERS MORGANELSBETH NIGHTSISTERSPIRIT','NIGHTTROOPER DEATHTROOPERPERIDEA'],
    ['Reva','THIRDSISTER GRANDINQUISITOR SEVENTHSISTER','FIFTHBROTHER EIGHTHBROTHER'],
    ['Grand Inquisitor','GRANDINQUISITOR SEVENTHSISTER NINTHSISTER','FIFTHBROTHER EIGHTHBROTHER'],
    ['Grievous','GRIEVOUS B1BATTLEDROIDV2 B2SUPERBATTLEDROID','MAGNAGUARD DROIDEKA'],
    ['Iden','IDENVERSIOEMPIRE DEATHTROOPER RANGETROOPER','STORMTROOPER SNOWTROOPER'],
    ['Enoch','CAPTAINENOCH NIGHTTROOPER DEATHTROOPERPERIDEA','SCOUTTROOPER_V3 TIEFIGHTERPILOT'],
    ['Dark Trooper Gideon','MOFFGIDEONS3 DARKTROOPER SCOUTTROOPER_V3','STORMTROOPER DEATHTROOPER'],
    ['Raddus','ADMIRALRADDUS JYNERSO CASSIANANDOR','K2SO BAZEMALBUS'],
    ['Talzin','MOTHERTALZIN DAKA NIGHTSISTERZOMBIE','ASAJVENTRESS MERRIN'],
    ['Mon Mothma','MONMOTHMA KYLEKATARN CAPTAINDROGAN','PAO HOTHREBELSCOUT'],
    ['GAS','GENERALSKYWALKER CT5555 CT7567','CT210408 ARCTROOPER501ST'],
    ['Palpatine','EMPERORPALPATINE MARAJADE VADER','GRANDADMIRALTHRAWN ROYALGUARD'],
    ['Geonosians','GEONOSIANBROODALPHA GEONOSIANSPY SUNFAC','POGGLETHELESSER GEONOSIANSOLDIER'],
    ['Bossk','BOSSK GREEFKARGA THEMANDALORIAN','BOBAFETT DENGAR'],
    ['Phoenix','HERASYNDULLAS3 CAPTAINREX CHOPPERS3','SABINEWRENS3 KANANJARRUSS3'],
    ['CLS','COMMANDERLUKESKYWALKER HANSOLO CHEWBACCALEGENDARY','C3POCHEWBACCA C3POLEGENDARY'],
    ['Padme','PADMEAMIDALA GENERALKENOBI ANAKINKNIGHT','AHSOKATANO C3POLEGENDARY'],
    ['Qui-Gon','QUIGONJINN ANAKINKNIGHT AHSOKATANO','MACEWINDU PLOKOON'],
    ['Kelleran','KELLERANBEQ MASTERQUIGON PADAWANOBIWAN','MACEWINDU PLOKOON'],
    ['Jedi Revan','JEDIKNIGHTREVAN JOLEEBINDO GRANDMASTERYODA','BASTILASHAN HERMITYODA'],
    ['Finn / Zorii','FINN ZORIIBLISS_V2 EPIXFINN','EPIXPOE RESISTANCETROOPER'],
    ['JTR','REYJEDITRAINING BB8 EPIXFINN','R2D2_LEGENDARY RESISTANCETROOPER'],
    ['Veers','VEERS ADMIRALPIETT DARKTROOPER','MOFFGIDEONS1 RANGETROOPER'],
    ['Bastila','BASTILASHAN GRANDMASTERYODA JOLEEBINDO','EZRABRIDGERS3 OLDBENKENOBI'],
    ['KRU','KYLORENUNMASKED GENERALHUX KYLOREN','FOSITHTROOPER FIRSTORDERTROOPER'],
    ['Ewoks','CHIEFCHIRPA WICKET EWOKELDER','LOGRAY PAPLOO'],
    ['Cere','CEREJUNDA FULCRUMAHSOKA CALKESTIS','TARONMALICOS KYLORENUNMASKED'],
    ['Dash','DASHRENDAR L3_37 YOUNGCHEWBACCA','YOUNGHAN YOUNGLANDO'],
    ['BAM','THEMANDALORIANBESKARARMOR KUIIL IG11','CARADUNE L3_37'],
    ['Darth Revan','DARTHREVAN BASTILASHANDARK DARTHMALAK','SITHMARAUDER HK47'],
  ];
  const fleets=[
    ['Executor','CAPITALEXECUTOR HOUNDSTOOTH RAZORCREST XANADUBLOOD'],
    ['Executor / Punishing One','CAPITALEXECUTOR HOUNDSTOOTH RAZORCREST PUNISHINGONE'],
    ['Home One','CAPITALMONCALAMARICRUISER RAVENSCLAW GHOST UWINGROGUEONE'],
    ['Home One (classic)','CAPITALMONCALAMARICRUISER GHOST PHANTOM2 MILLENNIUMFALCON'],
    ['Negotiator','CAPITALNEGOTIATOR JEDISTARFIGHTERANAKIN YWINGCLONEWARS UMBARANSTARFIGHTER'],
    ['Profundity','CAPITALPROFUNDITY OUTRIDER MILLENNIUMFALCON YWINGREBEL'],
    ['Malevolence','CAPITALMALEVOLENCE HYENABOMBER VULTUREDROID GEONOSIANSTARFIGHTER1'],
    ['Finalizer','CAPITALFINALIZER TIESILENCER COMMANDSHUTTLE TIEFIGHTERFIRSTORDER'],
    ['Chimaera','CAPITALCHIMAERA TIEADVANCED TIEBOMBERIMPERIAL TIEDEFENDER'],
    ['Executrix','CAPITALSTARDESTROYER TIEADVANCED TIEBOMBERIMPERIAL TIEFIGHTERIMPERIAL']
  ];
  function scoutCandidates(s,catalog,scout=verifiedScout(s,s)) {
    const n=format(s);if(!scout||!n)return [];
    const owned=new Map(arr(scout.units).map(u=>[u.id,u]));
    const strength=u=>Number(u.relic||0)+Number(u.gear||0)/10+Number(u.stars||0)/20;
    const make=(label,ids,type)=>{
      const units=ids.map(id=>owned.get(id));
      if(new Set(ids).size!==ids.length||units.some((u,i)=>!u||catalogType(catalog,ids[i])!==type||Number(u.level)<80||Number(u.stars)<3||(type===1&&Number(u.gear)<10)))return null;
      return {label,ids,type,units,score:Math.min(...units.map(strength))*10+units.map(strength).reduce((a,b)=>a+b,0)/units.length};
    };
    const candidates=shells.map(([label,three,extra])=>{const ids=(n===3?three:three+' '+extra).trim().split(/ +/);return ids.length===n?make(label,ids,1):null}).filter(Boolean).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label));
    const used=new Set(),selected=[];
    // Prefer a non-overlapping candidate pool; no forced zone placement or assumed GL usage.
    for(const c of candidates)if(!c.ids.some(id=>used.has(id))&&selected.length<10){selected.push(c);c.ids.forEach(id=>used.add(id));}
    const capitalSeen=new Set();
    const shipCandidates=fleets.map(([label,ids])=>make(label,ids.split(' '),2)).filter(Boolean).sort((a,b)=>b.score-a.score||a.label.localeCompare(b.label)).filter(x=>{if(capitalSeen.has(x.ids[0]))return false;capitalSeen.add(x.ids[0]);return true}).slice(0,3);
    return [...selected,...shipCandidates];
  }
  function targetRows(s, catalog = {}) {
    const result = [], seen = new Set();
    for (const z of arr(s?.away?.zones)) {
      if (!z.id) continue;
      for (const squad of arr(z.squads)) {
        const ids = units(squad);
        if (!ids.length) continue; // empty/unreported slot is never an attack target
        const key = JSON.stringify([z.id, ids]);
        if (seen.has(key)) continue;
        seen.add(key);
        const types = ids.map(id => catalogType(catalog,id));
        const type = types.every(t => t === 1) ? 1 : types.every(t => t === 2) ? 2 : null;
        result.push({key, zone:z.id, zoneState:num(z.state), squad, ids, type,
          defeated:num(squad.status) === 3, accessible:num(z.state) === 3 && num(squad.status) === 1,
          confirmed:num(squad.status) === 1 || num(squad.status) === 2 || num(squad.status) === 3});
      }
    }
    return result;
  }
  function planGate(s, now = Date.now()) {
    if (!matchKey(s)) return 'Exact current match unavailable; refresh from game.';
    if (num(s.phase) !== 2) return 'Attack phase is not reported; planning is paused.';
    if (!s.sourceFetchedAt || !Number.isFinite(Date.parse(s.sourceFetchedAt)) || now - Date.parse(s.sourceFetchedAt) > 24*60*60*1000) return 'Snapshot missing or older than 24 hours; refresh from game.';
    if (!num(s.matchEndsAt) || num(s.matchEndsAt) <= now) return 'Match ended or end time unknown; refresh from game.';
    if (!format(s)) return 'GAC format unknown; refresh from game.';
    if (s.home?.available !== true || s.away?.available !== true || !num(s.lockedRosterAt) || !arr(s.roster).length) return 'Locked roster or current placements unavailable; refresh from game.';
    if (arr(s.roster).some(u => !u.id) || new Set(s.roster.map(u=>u.id)).size !== s.roster.length) return 'Locked roster has missing or duplicate identities; planning paused.';
    return '';
  }
  function reservedDefense(s) {
    return new Set([...arr(s?.roster).filter(u => !!u.deployedZone).map(u => u.id),
      ...arr(s?.home?.zones).flatMap(z=>arr(z.squads).flatMap(units))]);
  }
  function newPlan(key) {return {key, assignments:Object.create(null), attempts:[], extraSpent:[], notes:Object.create(null)};}
  function spent(plan) {return new Set([...arr(plan?.extraSpent), ...arr(plan?.attempts).flatMap(a=>arr(a.ids))]);}
  function hasReportedWin(plan,key) {return arr(plan?.attempts).some(a=>a.target===key && a.result==='won');}
  function validate(s,catalog,plan,row,kind,ids) {
    const gate=planGate(s);
    if (gate) return gate;
    if (!row || row.defeated || !row.confirmed || !row.type || hasReportedWin(plan,row.key)) return 'Target unavailable or already reported won.';
    if (!['primary','backup'].includes(kind)) return 'Unknown assignment type.';
    if (!ids.length) return '';
    if (new Set(ids).size !== ids.length) return 'A unit cannot occupy two slots.';
    const max = row.type === 2 ? 8 : format(s);
    if (ids.length > max) return 'Too many units for this battle.';
    if (row.type === 2 && (!isCapital(catalog,ids[0]) || ids.length < 2 || ids.slice(1).some(id=>isCapital(catalog,id)))) return 'Choose a capital ship first and at least one combat ship.';
    const roster = new Set(s.roster.map(u => u.id)), blocked=reservedDefense(s), used=spent(plan);
    const active = new Set(targetRows(s,catalog).filter(r=>!r.defeated && !hasReportedWin(plan,r.key)).map(r=>r.key));
    for (const id of ids) {
      if (!roster.has(id)) return id + ' is not in the locked roster.';
      if (catalogType(catalog,id) !== row.type) return 'Character/ship type mismatch.';
      if (blocked.has(id)) return id + ' is deployed or reserved on defense.';
      if (used.has(id)) return id + ' has already been reported spent.';
      for (const [key,a] of Object.entries(plan.assignments)) {
        if (!active.has(key)) continue;
        for (const k of ['primary','backup']) {
          if (key===row.key && k===kind) continue;
          if (arr(a[k]).includes(id)) return id + ' is already reserved in another planned lineup.';
        }
      }
    }
    return '';
  }
  function assign(s,catalog,plan,row,kind,ids) {
    const error = validate(s,catalog,plan,row,kind,ids);
    if (error) return error;
    const current = plan.assignments[row.key] || {primary:[],backup:[]};
    plan.assignments[row.key] = {...current,[kind]:ids.slice()};
    return '';
  }
  function record(s,catalog,plan,row,result) {
    if (!['won','lost'].includes(result)) return 'Unknown result.';
    if (!row.accessible) return 'Battle not reported accessible; refresh the board.';
    const a=plan.assignments[row.key] || {}, ids=arr(a.primary);
    if (!ids.length) return 'Save the actual attack lineup first.';
    const error=validate(s,catalog,plan,row,'primary',ids);
    if (error) return error;
    plan.attempts.push({target:row.key, enemy:row.ids.slice(), zone:row.zone, ids:ids.slice(), result, at:new Date().toISOString()});
    plan.assignments[row.key]={primary:result==='lost'?arr(a.backup).slice():[],backup:[]};
    return '';
  }
  function reconcile(s,catalog,plan) {
    const rows=targetRows(s,catalog);
    const known=new Map(rows.map(r=>[r.key,r]));
    // Retain manually recorded attack history, but release unused allocations only when
    // the game explicitly reports a target defeated. Never infer attacker IDs from a win.
    for (const [key,a] of Object.entries(plan.assignments)) if (known.get(key)?.defeated || hasReportedWin(plan,key)) {
      plan.assignments[key]={...a,primary:[],backup:[]};
    }
    return rows;
  }
  return {compactLive,matchKey,resolvedOpponentCode,format,savedDefense,verifiedScout,scoutCandidates,targetRows,planGate,reservedDefense,newPlan,spent,hasReportedWin,validate,assign,record,reconcile,isCapital};
});
