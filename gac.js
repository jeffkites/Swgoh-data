// GAC scouting dashboard. Private snapshots remain behind the existing Worker token.
(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const API = 'https://swgoh-data.mrfaberzen.workers.dev';
  const OWN_ALLY = '843153117';
  let latest = null;
  let names = {};
  let currentOpponentName = '';
  let currentOpponentKey = '';
  let lookupGeneration = 0;
  let plan = null;

  const normalizeCode = value => String(value || '').replace(/\D/g, '');
  const codeIsValid = value => /^[0-9]{9}$/.test(normalizeCode(value));
  const humanDate = value => value && !Number.isNaN(new Date(value).getTime())
    ? new Date(value).toLocaleString('en-AU', {dateStyle:'medium',timeStyle:'short'}) : 'Unknown';
  const unitName = id => names[id]?.name || names[id] || String(id || 'Unknown').replaceAll('_', ' ');
  const unitLabel = unit => unitName(unit.id) +
    (unit.relic > 0 ? ' R' + unit.relic : unit.gear > 1 ? ' G' + unit.gear : '');
  const add = (parent, tag, text, css) => {
    const el = document.createElement(tag);
    if (css) el.className = css;
    el.textContent = text;
    parent.append(el);
    return el;
  };
  const savedCodeKey = (name,guild) => 'gac-allycode:' + JSON.stringify([name.trim().toLowerCase(),String(guild||'').trim().toLowerCase()]);
  const notesKey = code => 'gac-scout-notes:' + code;

  function setLinks() {
    const code = normalizeCode($('gac-opp-code').value);
    const valid = codeIsValid(code);
    const links = [
      [$('gac-link-planner'), valid ? 'https://swgohtools.com/gac-planner/' + OWN_ALLY + '/' + code : 'https://swgohtools.com/gac-planner'],
      [$('gac-link-scout'), 'https://swgohtools.com/gac-scout'],
      [$('gac-link-history'), valid ? 'https://swgoh.gg/p/' + code + '/gac-history/' : 'https://swgoh.gg/']
    ];
    for (const [link, url] of links) {
      link.href = url;
      link.title = valid ? 'Opponent ' + code : 'Enter an opponent ally code first';
    }
    $('gac-code-status').textContent = valid
      ? 'Ready to scout ally code ' + code + '. Scout may ask you to paste the code.'
      : 'Enter the opponent’s 9-digit ally code to create player-specific links.';
  }

  function renderZones(containerId, zones, side) {
    const container = $(containerId);
    container.replaceChildren();
    if (!Array.isArray(zones) || !zones.length) {
      add(container, 'p', side === 'enemy'
        ? 'Opponent defense is hidden or not reported. Forecast candidates are shown separately below.'
        : 'No defence zones in this snapshot.', 'muted');
      return;
    }
    for (const [index, zone] of zones.entries()) {
      const box = add(container, 'article', '', 'gac-zone');
      const match = String(zone.id || '').match(/phase0?(\d+)_conflict0?(\d+)/);
      const area = match ? 'Row ' + Number(match[1]) + ' · zone ' + Number(match[2]) : 'Zone ' + (index + 1);
      const squads = zone.squads || [];
      const remaining = squads.filter(s => Number(s.status) !== 3 && (s.units || []).some(u => u.id));
      add(box, 'h4', area + ' · ' + (side==='home'&&Number(latest?.phase)===1 ? squads.filter(s=>(s.units||[]).some(u=>u.id)).length+' reported / '+(zone.capacity??'?')+' slots' : remaining.length+' remaining'));
      const score = Number(zone.score || 0);
      add(box, 'div', 'Score ' + score + (zone.attemptCompleted ? ' · attempts completed' : ''), 'muted');
      if (!squads.length) {
        add(box, 'p', 'No squads reported (may be unrevealed)', 'muted');
        continue;
      }
      for (const squad of squads.filter(s => (s.units || []).some(u => u.id))) {
        const p = add(box, 'p', '', 'gac-squad-line');
        const lead = squad.units?.[0];
        add(p, 'strong', lead ? unitName(lead.id) : 'Unknown leader');
        const remainingNames = (squad.units || []).slice(1).map(unitLabel);
        if (remainingNames.length) add(p, 'span', ' · ' + remainingNames.join(', '));
        if (Number(squad.status) === 3) add(p, 'span', ' · defeated', 'muted');
        if (squad.successfulDefends) add(p, 'span', ' · ' + squad.successfulDefends + ' holds', 'gac-hold');
        if (squad.datacronId) add(p, 'span', ' · datacron', 'muted');
      }
    }
  }

  function useResolvedCode(value, base) {
    const code = GacCoach.resolvedOpponentCode(base,value);
    if (!code || (codeIsValid($('gac-opp-code').value) && normalizeCode($('gac-opp-code').value)!==code)) return false;
    $('gac-opp-code').value = code;
    setLinks(); loadNotes();
    $('gac-code-status').textContent = 'Opponent ally code verified automatically: ' + code;
    return true;
  }
  async function readSavedSummary(token) {
    const response=await fetch(API+'/api/private/gac-summary',{headers:{Authorization:'Bearer '+token},cache:'no-store'});
    const result=await response.json();
    if(!response.ok) throw Error(result.error||'HTTP '+response.status);
    if(result.kind!=='gac') throw Error('Unexpected GAC summary format');
    return result;
  }
  function applyScout(saved,base) {
    const scout=GacCoach.verifiedScout(base,saved);
    if(!scout||!latest||GacCoach.matchKey(latest)!==GacCoach.matchKey(base))return false;
    latest.opponent={...latest.opponent,scout}; renderForecast();return true;
  }
  function waitForIdentity(base) {
    const generation=++lookupGeneration;
    const needCode=()=>!codeIsValid($('gac-opp-code').value);
    const needScout=()=>!GacCoach.verifiedScout(latest,latest);
    if(!GacCoach.matchKey(base)||!base.opponent?.playerId||(!needCode()&&!needScout())||!$('access-token').value)return;
    if(needCode())$('gac-code-status').textContent='Looking up opponent identity; manual entry still works.';
    let attempts=0;
    const active=()=>generation===lookupGeneration&&GacCoach.matchKey(latest)===GacCoach.matchKey(base)&&$('access-token').value&&(needCode()||needScout());
    const check=async()=>{
      if(!active())return;
      try{
        const saved=await readSavedSummary($('access-token').value);
        if(!active())return;
        if(needCode())useResolvedCode(saved,base);
        if(needScout())applyScout(saved,base);
      }catch{} // keep the live board
      if(!active())return;
      if(++attempts<12)setTimeout(check,15000);
      else {
        if(needCode())$('gac-code-status').textContent='Automatic lookup has not resolved yet. Load saved GAC later or enter the code manually.';
        if(needScout())$('gac-forecast').textContent='Verified opponent public roster not available yet. Load saved GAC later or use the historical scouting links.';
      }
    };
    check();
  }
  function renderSummary(value, fromLive = false) {
    if (!fromLive && latest && GacCoach.matchKey(latest) && Date.parse(value.sourceFetchedAt) < Date.parse(latest.sourceFetchedAt)) {
      if(!codeIsValid($('gac-opp-code').value))useResolvedCode(value,latest);
      applyScout(value,latest);
      $('gac-loading').textContent = 'Kept the newer board; refresh from game for the latest match.';
      return;
    }
    const previous=latest;
    latest = value;
    if(previous&&!GacCoach.verifiedScout(latest,latest)){const cached=GacCoach.verifiedScout(latest,previous);if(cached)latest.opponent={...latest.opponent,scout:cached};}
    const opponent = value.opponent || {};
    $('gac-opponent-name').textContent = opponent.name || 'Opponent unknown';
    $('gac-round').textContent = 'Round ' + (value.round ?? '?') +
      ' · ' + (Number(value.phase) === 1 ? 'Defense setup' : value.phase === 2 ? 'Attack' : value.phase === 5 ? 'Round transition / review' : 'Phase ' + (value.phase ?? '?'));
    $('gac-freshness').textContent = 'GAC data fetched ' + humanDate(value.sourceFetchedAt) +
      (fromLive ? ' · directly from the game' : ' · private GitHub summary');
    $('gac-guild').textContent = opponent.guild ? 'Guild: ' + opponent.guild : '';
    $('gac-end').textContent = value.matchEndsAt ? 'Match ends ' + humanDate(+value.matchEndsAt) : '';
    const key=GacCoach.matchKey(value)||JSON.stringify([opponent.name,opponent.guild]);
    if (key !== currentOpponentKey) {
      ++lookupGeneration;
      currentOpponentKey=key;
      currentOpponentName=opponent.name||'';
      const storedCode=currentOpponentName&&localStorage.getItem(savedCodeKey(currentOpponentName,opponent.guild));
      const fromGame=normalizeCode(opponent.allyCode);
      $('gac-opp-code').value=codeIsValid(fromGame)?fromGame:(storedCode||'');
      setLinks();loadNotes();
    }
    if(!codeIsValid($('gac-opp-code').value)) useResolvedCode(value,value);
    waitForIdentity(latest);
    renderZones('gac-enemy-zones', value.away?.zones, 'enemy');
    renderZones('gac-my-zones', value.home?.zones, 'home');
    renderPresets(); renderForecast(); renderCoach();
    $('gac-loading').textContent = fromLive ? 'Showing live game data; unrevealed zones are not attack targets.' : 'Showing saved data. A new round may not expose enemy placements until attack opens.';
  }

  const compactLive = data => GacCoach.compactLive(data);

  function renderLive(data) {
    const summary = compactLive(data);
    if (summary) renderSummary(summary, true);
  }

  const coachMessage = text => { $('gac-coach-message').textContent = text; };
  const teamNames = ids => (ids || []).map(unitName).join(' / ') || 'Not set';
  const makeOption = (select, value, label) => {const el = document.createElement('option'); el.value=value; el.textContent=label; select.append(el); return el;};
  const zoneLabel = id => { const m=String(id).match(/phase0?(\d+)_conflict0?(\d+)/); return m ? 'Row '+Number(m[1])+' · zone '+Number(m[2]) : String(id); };
  const presetZoneLabel = n => ['Front Top','Front Bottom','Fleet','Back'][n] || 'Saved zone '+String(n);
  function renderPresets(){
    const el=$('gac-my-presets');el.replaceChildren();
    const zones=GacCoach.savedDefense(latest);
    if(!zones.length){add(el,'p','No saved preset for this format was returned.','muted');return;}
    add(el,'p','Saved '+GacCoach.format(latest)+'v'+GacCoach.format(latest)+' preset · not proof of placement. Confirm in the game.','muted');
    const roster=new Map((latest.roster||[]).map(u=>[u.id,u]));
    for(const z of zones){
      const box=add(el,'article','','gac-zone');add(box,'h4',presetZoneLabel(z.number)+' · '+z.teams.length+'/'+(z.allowed??'?')+' saved');
      for(const t of z.teams){
        const line=add(box,'p','','gac-squad-line');add(line,'strong',unitName(t.units[0]));
        const details=t.units.slice(1).map(id=>roster.has(id)?unitLabel(roster.get(id)):unitName(id));
        if(details.length)add(line,'span',' · '+details.join(' / '));
        if(t.datacronId)add(line,'span',' · saved datacron','muted');
      }
      if(!z.teams.length)add(box,'p','No saved squad in this zone.','muted');
    }
  }
  function renderForecast(){
    const el=$('gac-forecast');el.replaceChildren();
    const scout=GacCoach.verifiedScout(latest,latest);
    if(!scout){add(el,'p','Waiting for a verified public roster. Opponent placements are hidden during setup. Use the scouting/history links for past defenses.','muted');return;}
    add(el,'p','Public opponent roster · '+humanDate(scout.fetchedAt)+'. Possible synergy squads, ranked by roster investment, not historic placement frequency. No zone or win rate inferred.','muted');
    const candidates=GacCoach.scoutCandidates(latest,names,scout);
    if(!candidates.length){add(el,'p','No complete curated candidate matched the reported roster. Do not assume this means no defenses.','muted');return;}
    for(const c of candidates){
      const box=add(el,'article','','gac-zone');add(box,'h4',c.label+(c.type===2?' · possible fleet core':' · possible squad'));
      add(box,'p',c.units.map(u=>c.type===2?unitName(u.id)+' '+(u.stars??'?')+'★':unitLabel(u)).join(' / '),'gac-squad-line');
    }
    add(el,'p','Confirmed attack targets remain separate. Check previous defense history before assuming any of these will be placed.','muted');
  }
  function renderCoach() {
    const panel = $('gac-coach-targets');
    panel.replaceChildren();
    const gate = GacCoach.planGate(latest);
    const key = GacCoach.matchKey(latest);
    if (key && (!plan || plan.key !== key)) {plan = GacCoach.newPlan(key); coachMessage('New match: previous session plan cleared.');}
    const rows = GacCoach.targetRows(latest,names);
    if (plan && key === plan.key) GacCoach.reconcile(latest,names,plan);
    const pending = rows.filter(r=>!r.defeated && r.confirmed && !(plan && GacCoach.hasReportedWin(plan,r.key)));
    const blocked=GacCoach.reservedDefense(latest), used=GacCoach.spent(plan);
    const locked=latest?.roster || [];
    const count=rows.filter(r=>r.defeated).length;
    $('gac-coach-status').textContent = rows.length+' observed defenses · '+count+' game-confirmed defeated · '+pending.length+' remaining to plan. '+(gate || (locked.length+' locked units · '+blocked.size+' deployed/reserved · '+used.size+' manually spent. Unknown or empty slots excluded.'));
    $('gac-coach-copy').disabled = !plan || key!==plan.key;
    $('gac-coach-extra').hidden = !!gate || !plan;
    if (gate || !plan) return;
    const spentSelect=$('gac-coach-spent-select');spentSelect.replaceChildren();
    makeOption(spentSelect,'','Choose a locked roster unit');
    for(const u of locked.slice().sort((a,b)=>unitName(a.id).localeCompare(unitName(b.id)))) if(!blocked.has(u.id)&&!used.has(u.id)) makeOption(spentSelect,u.id,unitName(u.id));
    $('gac-coach-spent-list').textContent = 'Manually spent: '+teamNames([...used]);
    for(const row of rows) {
      const card=add(panel,'article','','gac-coach-card');
      add(card,'h4',zoneLabel(row.zone)+' · '+teamNames(row.ids));
      add(card,'p',row.defeated?'Game-confirmed defeated':GacCoach.hasReportedWin(plan,row.key)?'Win reported by you; refresh to confirm':row.accessible?'Accessible now': 'Observed; not currently reported accessible', 'muted');
      if(row.defeated||GacCoach.hasReportedWin(plan,row.key)||!row.confirmed||!row.type) continue;
      const assignment=plan.assignments[row.key]||{primary:[],backup:[]};
      for(const kind of ['primary','backup']) {
        const detail=add(card,'details',''), label=kind==='primary'?'Primary':'Backup';
        add(detail,'summary',label+': '+teamNames(assignment[kind]));
        if(assignment[kind].length) {
          const error=GacCoach.validate(latest,names,plan,row,kind,assignment[kind]);
          if(error) add(detail,'p',error,'gac-coach-warning');
        }
        const slots=add(detail,'div','','gac-coach-slots');
        const selects=[];
        const max=row.type===2?8:GacCoach.format(latest);
        const roster=locked.filter(u=>names[u.id]?.combatType===row.type).sort((a,b)=>unitName(a.id).localeCompare(unitName(b.id)));
        for(let index=0;index<max;index++) {
          const wrap=add(slots,'label',row.type===2?(index===0?'Capital ship':(index<=3?'Starting ship '+index:'Reinforcement '+(index-3))):'Slot '+(index+1));
          const select=add(wrap,'select',''); select.setAttribute('aria-label',label+' slot '+(index+1)); selects.push(select);
          makeOption(select,'','— empty —');
          for(const u of roster) {
            if(row.type===2 && GacCoach.isCapital(names,u.id)!==(index===0)) continue;
            if(blocked.has(u.id)||used.has(u.id)) {
              if(assignment[kind].includes(u.id)) makeOption(select,u.id,unitName(u.id)+' · unavailable');
              continue;
            }
            const stat=u.stats?.[5];
            makeOption(select,u.id,unitLabel(u)+(stat!=null?' · '+stat+' speed':''));
          }
          select.value=assignment[kind][index]||'';
        }
        if(row.type===1 && typeof squadPlans!=='undefined') {
          const presetLabel=add(detail,'label','Saved squad (starting point, not a counter estimate)');
          const preset=add(presetLabel,'select','');
          makeOption(preset,'','Choose curated squad');
          const presets=squadPlans[GacCoach.format(latest)+'v'+GacCoach.format(latest)]||[];
          presets.forEach((p,i)=>makeOption(preset,String(i),p.name));
          preset.addEventListener('change',()=>{
            if(preset.value==='') return;
            const ids=presets[Number(preset.value)].members;
            const error=GacCoach.validate(latest,names,plan,row,kind,ids);
            if(error){coachMessage(error); return;}
            selects.forEach((select,i)=>select.value=ids[i]||'');
          });
        }
        const controls=add(detail,'div','','controls');
        const button=add(controls,'button','Save '+label.toLowerCase());button.type='button';
        button.addEventListener('click',()=>{
          const picked=selects.map(x=>x.value);
          // Keep lead / capital first and preserve fleet start/bench positions.
          if(picked.indexOf('')>=0 && picked.slice(picked.indexOf('')).some(Boolean)){coachMessage('Fill the lineup in order without gaps.');return;}
          const problem=GacCoach.assign(latest,names,plan,row,kind,picked.filter(Boolean));
          coachMessage(problem||label+' saved: '+teamNames(picked.filter(Boolean))); if(!problem) renderCoach();
        });
        const clear=add(controls,'button','Clear '+label.toLowerCase());clear.type='button';
        clear.addEventListener('click',()=>{const error=GacCoach.assign(latest,names,plan,row,kind,[]);coachMessage(error||label+' cleared.');if(!error)renderCoach();});
      }
      const note=add(card,'label','Target priority / notes');
      const input=add(note,'input','');input.type='text';input.maxLength=400;input.value=plan.notes[row.key]||'';
      input.addEventListener('input',()=>{plan.notes[row.key]=input.value;});
      const controls=add(card,'div','','controls');
      for (const outcome of ['won','lost']) {
        const b=add(controls,'button','Record '+outcome);b.type='button';b.disabled=!row.accessible || !assignment.primary.length;
        b.addEventListener('click',()=>{const error=GacCoach.record(latest,names,plan,row,outcome);coachMessage(error||'Recorded '+outcome+'. Used lineup marked spent; '+(outcome==='lost'?'backup becomes primary.':'refresh to confirm.'));if(!error)renderCoach();});
      }
    }
  }
  $('gac-coach-mark-spent').addEventListener('click',()=>{
    const id=$('gac-coach-spent-select').value;
    if(!id||!plan||GacCoach.planGate(latest)) return;
    plan.extraSpent.push(id); coachMessage(unitName(id)+' marked spent; review any reserved lineup containing this unit.');renderCoach();
  });
  $('gac-coach-copy').addEventListener('click',async()=>{
    if(!plan||GacCoach.matchKey(latest)!==plan.key)return;
    const rows=GacCoach.targetRows(latest,names);
    const output=['GAC coach · '+(latest.opponent?.name||'Unknown')+' · round '+latest.round,'Snapshot '+latest.sourceFetchedAt+' · locked '+humanDate(latest.lockedRosterAt),'Observed only; user-recorded outcomes are not game-confirmed. '+GacCoach.planGate(latest)];
    for(const row of rows) {
      const a=plan.assignments[row.key]||{};
      output.push(zoneLabel(row.zone)+': '+teamNames(row.ids)+(row.defeated?' [game defeated]':row.accessible?' [accessible]':' [not reported accessible]')+'\nPrimary: '+teamNames(a.primary)+' | Backup: '+teamNames(a.backup)+'\nTarget priority: '+(plan.notes[row.key]||'Not set'));
      for(const kind of ['primary','backup']) if(a[kind]?.length){const error=GacCoach.validate(latest,names,plan,row,kind,a[kind]);if(error)output.push(kind+' warning: '+error);}
    }
    output.push('Attempt history (entered by you): '+(plan.attempts.map(a=>teamNames(a.ids)+' vs '+teamNames(a.enemy)+' — '+a.result).join('\n')||'None'));
    output.push('Spent: '+teamNames([...GacCoach.spent(plan)]));
    const text=output.join('\n\n'); const box=$('gac-coach-export');
    try{await navigator.clipboard.writeText(text);box.hidden=true;coachMessage('Coach plan and results copied.');}catch{box.value=text;box.hidden=false;box.focus();box.select();coachMessage('Copy the selected plan and results.');}
  });

  function loadNotes() {
    const code = normalizeCode($('gac-opp-code').value);
    $('gac-scout-notes').value = codeIsValid(code) ? localStorage.getItem(notesKey(code)) || '' : '';
  }

  async function loadSavedGac() {
    const token = $('access-token').value;
    const status = $('gac-loading');
    if (!token) {
      status.textContent = 'Enter your dashboard key in the Private data tab first, then load the saved GAC.';
      return;
    }
    const button = $('gac-load');
    button.disabled = true;
    status.textContent = 'Loading private GAC summary…';
    try {
      const result=await readSavedSummary(token);
      renderSummary(result);
    } catch (error) {
      status.textContent = 'Unable to load saved GAC: ' + error.message;
    } finally {
      button.disabled = false;
    }
  }

  $('gac-load').addEventListener('click', loadSavedGac);
  $('gac-refresh').addEventListener('click', () => {
    if (!$('access-token').value) {
      $('gac-loading').textContent = 'First enter your access key under Private data.';
      return;
    }
    if (typeof loadPrivateData === 'function') loadPrivateData('gac', $('gac-refresh'));
  });
  $('gac-opp-code').addEventListener('input', () => {setLinks(); loadNotes();});
  $('gac-save-code').addEventListener('click', () => {
    const code = normalizeCode($('gac-opp-code').value);
    if (!currentOpponentName || !codeIsValid(code)) {
      $('gac-code-status').textContent = 'Load a matchup and enter a valid 9-digit ally code first.';
      return;
    }
    localStorage.setItem(savedCodeKey(currentOpponentName,latest?.opponent?.guild), code);
    $('gac-code-status').textContent = 'Saved ally code for ' + currentOpponentName + ' on this device.';
  });
  $('gac-save-notes').addEventListener('click', () => {
    const code = normalizeCode($('gac-opp-code').value);
    if (!codeIsValid(code)) {
      $('gac-notes-status').textContent = 'Enter a valid opponent ally code first.';
      return;
    }
    localStorage.setItem(notesKey(code), $('gac-scout-notes').value.slice(0, 16000));
    $('gac-notes-status').textContent = 'Scouting notes saved on this device only; not synced to GitHub.';
  });
  $('gac-copy').addEventListener('click', async () => {
    if (!latest) {
      $('gac-loading').textContent = 'Load your GAC snapshot first.';
      return;
    }
    const code = normalizeCode($('gac-opp-code').value);
    const describe = (name, zones) => (zones || []).map(z =>
      String(z.id || '') + ': ' + (z.squads || []).map(s =>
        (s.units || []).map(unitLabel).join(' / ') +
        (s.status === 3 ? ' [defeated]' : '')).join('; ')).join('\n');
    const text = [
      'GAC snapshot ' + humanDate(latest.sourceFetchedAt),
      'Opponent: ' + (latest.opponent?.name || 'Unknown') + (codeIsValid(code) ? ' · ally code ' + code : ''),
      'Round ' + (latest.round ?? '?') + ' phase ' + (latest.phase ?? '?'),
      'Opponent zones (observed):\n' + (describe('', latest.away?.zones)||'Hidden / unavailable'),
      'My confirmed placements:\n' + (describe('', latest.home?.zones)||'Not reported'),
      'My saved defense preset (not confirmed):\n' + (GacCoach.savedDefense(latest).map(z=>presetZoneLabel(z.number)+': '+z.teams.map(t=>teamNames(t.units)).join('; ')).join('\n')||'Not reported'),
      'Opponent forecast (roster candidates only; not historic or confirmed):\n' + (GacCoach.scoutCandidates(latest,names).map(c=>c.label+': '+teamNames(c.ids)).join('\n')||'No verified candidates'),
      'External scouting notes (unverified):\n' + $('gac-scout-notes').value
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      $('gac-loading').textContent = 'GAC scouting summary copied for ChatGPT.';
    } catch {
      $('gac-loading').textContent = 'Clipboard unavailable. Use a supported browser or copy the visible details.';
    }
  });
  fetch('data/unit-catalog.json').then(r => r.ok ? r.json() : null)
    .then(data => {names = data?.units || {}; if (latest) renderSummary(latest);}).catch(() => {});
  setLinks();
  window.GacScout = {renderLive, loadSavedGac};
})();
