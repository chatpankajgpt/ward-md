
window.onerror = function(message, source, line, col, error) {
  document.body.innerHTML = '<pre style="background:#08141f;color:#fff;padding:16px;white-space:pre-wrap;">ERROR: ' + message + '\nLINE: ' + line + ':' + col + '\nSOURCE: ' + source + '\n' + (error && error.stack ? '\nSTACK:\n' + error.stack : '') + '</pre>';
};
// ── Early function definitions (FAB handlers) ──
// These must be defined before boot to be available on first interaction
window.showAdmitChoiceReady = false;
function showAdmitChoice(){
  // Delegate to actual implementation once loaded
  if(typeof _showAdmitChoiceImpl === 'function') {
    _showAdmitChoiceImpl();
  } else {
    showToast('Loading… try again');
  }
}


// ══════════════════════════════════════════════════
//  OPD VISIT
// ══════════════════════════════════════════════════

function vOpdVisit(){
  const p=getPatient(UI.patientId);
  if(!p)return'<div style="padding:20px">Patient not found</div>';
  const lastVisit=(p.opdVisits||[]).slice().sort(sortByDateDesc)[0];
  const activeTx=getTreatments(p).filter(t=>!t.stopped);
  const now=new Date();
  const hh=String(now.getHours()).padStart(2,'0');
  const mm=String(now.getMinutes()).padStart(2,'0');

  // Pre-fill meds from last visit or active treatments
  const prevMeds=(lastVisit?.medications||activeTx.map(t=>({
    id:t.id,name:t.name,dose:t.dose||'',route:t.route||'',freq:t.freq||'',
    action:'continue',newDose:'',newFreq:''
  })));

  window._opdMeds=prevMeds.map(m=>({...m}));
  window._opdNewMeds=[];
  window._opdInvs=[];

  const secHd=txt=>`<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;padding:14px 0 8px">${txt}</div>`;

  let html=`<div style="padding:12px">
  <div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:11px 13px;margin-bottom:14px">
    <div style="font-weight:800;font-size:16px">${esc(p.name)}</div>
    <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex} · ${esc((p.diagnoses||[]).join(', '))||'—'}</div>
    ${p.allergies&&!['none','nkda',''].includes((p.allergies||'').toLowerCase().trim())?`<div style="font-size:11px;color:var(--danger);font-weight:700;margin-top:4px">Allergy: ${esc(p.allergies)}</div>`:''}
  </div>

  ${secHd('Visit Details')}
  <div class="form-row">
    <div class="form-group"><label class="form-label">Date</label><input class="form-input" id="opd-date" type="date" value="${today()}"></div>
    <div class="form-group"><label class="form-label">Time</label><input class="form-input" id="opd-time" type="time" value="${hh}:${mm}"></div>
  </div>
  <div class="form-group"><label class="form-label">Chief Complaints</label>
    <textarea class="form-input" id="opd-cc" placeholder="e.g. Follow-up for HTN, knee pain worsening…" style="min-height:60px"></textarea></div>

  ${secHd('Vitals')}
  <div class="form-row">
    <div class="form-group"><label class="form-label">BP (mmHg)</label><input class="form-input" id="opd-bp" placeholder="120/80" inputmode="text"></div>
    <div class="form-group"><label class="form-label">HR (/min)</label><input class="form-input" id="opd-hr" type="number" inputmode="decimal" min="20" max="300" placeholder="72"><div class="val-hint">20-300</div></div>
  </div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">SpO2 (%)</label><input class="form-input" id="opd-spo2" type="number" inputmode="decimal" min="50" max="100" placeholder="98"><div class="val-hint">50-100</div></div>
    <div class="form-group"><label class="form-label">Temp (°C)</label><input class="form-input" id="opd-temp" type="number" inputmode="decimal" step="0.1" min="30" max="45" placeholder="37.0"><div class="val-hint">30-45</div></div>
  </div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">Weight (kg)</label><input class="form-input" id="opd-wt" type="number" inputmode="decimal" placeholder="70"></div>
    <div class="form-group"><label class="form-label">RR (/min)</label><input class="form-input" id="opd-rr" type="number" inputmode="decimal" min="4" max="80" placeholder="16"></div>
  </div>

  ${secHd('Assessment')}
  <div class="form-group"><label class="form-label">Examination findings</label>
    <textarea class="form-input" id="opd-exam" placeholder="General condition, relevant system findings…" style="min-height:65px"></textarea></div>
  <div class="form-group"><label class="form-label">Doctor's Assessment / Diagnosis</label>
    <textarea class="form-input" id="opd-dx" placeholder="Working diagnosis, clinical impression…" style="min-height:65px">${esc((p.diagnoses||[]).join('\n'))}</textarea></div>

  ${secHd('Medications')}
  <div id="opd-meds-list">
    ${prevMeds.map((m,i)=>`
    <div class="opd-med-row" id="opmr-${i}" style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:8px">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
        <div style="font-weight:700;font-size:14px">${esc(m.name)}</div>
        <div style="display:flex;gap:5px">
          <button onclick="setOpdMedAction(${i},'continue')" id="opma-c-${i}" class="opd-action-btn ${m.action==='continue'?'sel':''}" style="font-size:11px;padding:3px 8px">Continue</button>
          <button onclick="setOpdMedAction(${i},'modify')" id="opma-m-${i}" class="opd-action-btn ${m.action==='modify'?'sel':''}" style="font-size:11px;padding:3px 8px">Modify</button>
          <button onclick="setOpdMedAction(${i},'stop')" id="opma-s-${i}" class="opd-action-btn opd-stop ${m.action==='stop'?'sel':''}" style="font-size:11px;padding:3px 8px">Stop</button>
        </div>
      </div>
      <div style="font-size:12px;color:var(--text-muted)">${esc([m.dose,m.route,m.freq].filter(Boolean).join(' · '))}</div>
      <div id="opd-modify-${i}" style="display:${m.action==='modify'?'block':'none'};margin-top:8px">
        <div class="form-row">
          <div class="form-group"><label class="form-label">New dose</label><input class="form-input" id="opd-nd-${i}" value="${esc(m.dose||'')}" placeholder="New dose"></div>
          <div class="form-group"><label class="form-label">New freq</label><input class="form-input" id="opd-nf-${i}" value="${esc(m.freq||'')}" placeholder="OD/BD/TDS"></div>
        </div>
        <div class="form-group"><label class="form-label">Duration</label><input class="form-input" id="opd-dur-${i}" placeholder="e.g. 14 days / 1 month"></div>
      </div>
    </div>`).join('')}
  </div>
  <button onclick="showAddOpdMedModal()" class="btn btn-ghost btn-sm" style="margin-bottom:4px">+ Add New Medicine</button>
  <div id="opd-new-meds"></div>

  ${secHd('Investigations to Order')}
  <div id="opd-inv-tags" style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:8px"></div>
  <div style="display:flex;gap:8px">
    <input class="form-input" id="opd-inv-input" placeholder="Type investigation name…" style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();addOpdInv()}">
    <button onclick="addOpdInv()" class="btn btn-ghost btn-sm">Add</button>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">
    ${['CBC','LFT','RFT','HbA1c','Lipid Profile','TSH','Urine R/M','X-Ray','ECG','2D Echo','USG Abdomen'].map(t=>`<button onclick="addOpdInvQuick('${t}')" class="qpick-btn" style="font-size:11px">${t}</button>`).join('')}
  </div>

  ${secHd('Instructions & Follow-up')}
  <div class="form-group"><label class="form-label">Diet / Lifestyle Advice</label>
    <textarea class="form-input" id="opd-advice" placeholder="Low salt diet, fluid restriction, exercise…" style="min-height:55px"></textarea></div>
  <div class="form-group"><label class="form-label">Doctor's Note / Plan</label>
    <textarea class="form-input" id="opd-plan" placeholder="Overall management plan, referrals…" style="min-height:65px"></textarea></div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">Next Follow-up Date</label><input class="form-input" id="opd-fu-date" type="date"></div>
    <div class="form-group"><label class="form-label">Follow-up Instructions</label><input class="form-input" id="opd-fu-note" placeholder="Bring reports, fasting…"></div>
  </div>

  ${secHd('AI Assistance')}
  <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">
    <button class="btn-ai-action" onclick="opdAiSuggest('${p.id}','meds')">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></svg>
      Suggest Medications
    </button>
    <button class="btn-ai-action" onclick="opdAiSuggest('${p.id}','labs')">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></svg>
      Suggest Labs
    </button>
    <button class="btn-ai-action" onclick="opdAiSuggest('${p.id}','plan')">
      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></svg>
      Full OPD Plan
    </button>
  </div>
  <div id="opd-ai-out" style="margin-bottom:8px"></div>

  <div style="height:1px;background:var(--border);margin:14px 0"></div>
  <div style="display:flex;gap:10px">
    <button class="btn btn-primary btn-full" onclick="saveOpdVisit('${p.id}')">Save OPD Visit</button>
    <button class="btn btn-ghost btn-sm" onclick="saveAndPrintOpd('${p.id}')" style="white-space:nowrap">Save + Print</button>
  </div>
  </div>`;
  return html;
}


function setOpdMedAction(idx,action){
  if(!window._opdMeds)return;
  window._opdMeds[idx].action=action;
  ['continue','modify','stop'].forEach(a=>{
    const btn=document.getElementById('opma-'+a.charAt(0)+'-'+idx);
    if(btn)btn.classList.toggle('sel',a===action);
  });
  const modDiv=document.getElementById('opd-modify-'+idx);
  if(modDiv)modDiv.style.display=action==='modify'?'block':'none';
}

function addOpdInv(){
  const inp=document.getElementById('opd-inv-input');
  if(!inp||!inp.value.trim())return;
  addOpdInvQuick(inp.value.trim());
  inp.value='';
}

function addOpdInvQuick(name){
  if(!window._opdInvs)window._opdInvs=[];
  if(window._opdInvs.includes(name))return;
  window._opdInvs.push(name);
  renderOpdInvTags();
}

function removeOpdInv(name){
  window._opdInvs=(window._opdInvs||[]).filter(x=>x!==name);
  renderOpdInvTags();
}

function renderOpdInvTags(){
  const el=document.getElementById('opd-inv-tags');
  if(!el)return;
  el.innerHTML=(window._opdInvs||[]).map(n=>`<span style="background:var(--surface2);border:1px solid var(--border);border-radius:20px;padding:4px 10px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">${esc(n)}<button onclick="removeOpdInv('${n}')" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:14px;padding:0;line-height:1">×</button></span>`).join('');
}

function showAddOpdMedModal(){
  showModal('Add Medicine',`
    <div class="form-group"><label class="form-label">Medicine Name</label><input class="form-input" id="new-opd-med-name" placeholder="e.g. Amlodipine" autocapitalize="words"></div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Dose</label><input class="form-input" id="new-opd-med-dose" placeholder="5mg"></div>
      <div class="form-group"><label class="form-label">Route</label><select class="form-input" id="new-opd-med-route"><option>PO</option><option>IV</option><option>IM</option><option>SC</option><option>SL</option><option>TD</option><option>Inhaled</option></select></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Frequency</label><input class="form-input" id="new-opd-med-freq" placeholder="OD/BD/TDS"></div>
      <div class="form-group"><label class="form-label">Duration</label><input class="form-input" id="new-opd-med-dur" placeholder="30 days"></div>
    </div>
    <button class="btn btn-primary btn-full" onclick="confirmAddOpdMed()">Add</button>
  `);
}

function confirmAddOpdMed(){
  const name=document.getElementById('new-opd-med-name')?.value?.trim();
  if(!name){showToast('Name required');return;}
  if(!window._opdNewMeds)window._opdNewMeds=[];
  const med={id:uid(),name,dose:document.getElementById('new-opd-med-dose')?.value||'',
    route:document.getElementById('new-opd-med-route')?.value||'PO',
    freq:document.getElementById('new-opd-med-freq')?.value||'',
    duration:document.getElementById('new-opd-med-dur')?.value||''};
  window._opdNewMeds.push(med);
  // Add to UI
  const el=document.getElementById('opd-new-meds');
  if(el){
    el.innerHTML+= `<div style="background:var(--surface);border:1px solid var(--success)44;border-radius:var(--radius-sm);padding:8px 12px;margin-bottom:6px;display:flex;justify-content:space-between;align-items:center">
      <div><div style="font-weight:700">${esc(name)}</div><div style="font-size:12px;color:var(--text-muted)">${esc([med.dose,med.route,med.freq,med.duration].filter(Boolean).join(' · '))}</div></div>
      <span style="font-size:11px;color:var(--success);font-weight:700">NEW</span>
    </div>`;
  }
  closeModal();
}

async function opdAiSuggest(pid, type){
  const p=getPatient(pid);if(!p)return;
  const el=document.getElementById('opd-ai-out');if(!el)return;
  const apiKey=DB.settings?.claudeKey||'';
  if(!apiKey){el.innerHTML=`<div style="color:var(--warning);font-size:13px;padding:8px">Settings mein Claude API Key daalo.</div>`;return;}
  el.innerHTML=`<div class="loader"><span class="spinner"></span>AI thinking…</div>`;
  const context=buildPatientContext(p);
  const cc=document.getElementById('opd-cc')?.value||'';
  const dx=document.getElementById('opd-dx')?.value||'';
  const prompts={
    meds:`Based on this patient's history and today's complaints "${cc}", diagnoses "${dx}", suggest appropriate medications for the OPD prescription. Include dose, route, frequency and duration. Consider previous medications and renal/hepatic status. Be specific and practical for Indian clinical context.`,
    labs:`Based on this patient's diagnoses "${dx}" and complaints "${cc}", which investigations should be ordered today at OPD? Give specific tests with rationale.`,
    plan:`Generate a complete OPD management plan for today's visit. Chief complaints: "${cc}". Working diagnosis: "${dx}". Include medication review, investigations, lifestyle advice, red flags, and follow-up schedule.`
  };
  const system=`You are a senior physician reviewing an OPD patient. Be concise, clinical, and practical. Indian clinical context. Plain text only.\n\n${context}`;
  try{
    const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',
      headers:{'Content-Type':'application/json','x-api-key':apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
      body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:800,system,messages:[{role:'user',content:prompts[type]}]})});
    const data=await res.json();
    const text=data.content?.[0]?.text||'No response';
    el.innerHTML=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;font-size:13px;line-height:1.7;color:var(--text-dim)">${renderMd(text)}</div>`;
  }catch(e){el.innerHTML=`<div style="color:var(--danger);font-size:13px;padding:8px">AI unavailable. Check internet.</div>`;}
}

function saveOpdVisit(pid, andPrint=false){
  const p=getPatient(pid);if(!p)return;
  const date=document.getElementById('opd-date')?.value||today();
  const time=document.getElementById('opd-time')?.value||'00:00';
  const vitals={bp:document.getElementById('opd-bp')?.value||'',hr:document.getElementById('opd-hr')?.value||'',spo2:document.getElementById('opd-spo2')?.value||'',temp:document.getElementById('opd-temp')?.value||'',rr:document.getElementById('opd-rr')?.value||'',wt:document.getElementById('opd-wt')?.value||''};
  // Validate vitals
  const vErr=validateVitals(vitals);
  if(vErr.length){showToast('Invalid: '+vErr[0]);return;}

  // Collect medication decisions
  const medDecisions=(window._opdMeds||[]).map((m,i)=>({
    ...m,
    action:window._opdMeds[i].action,
    newDose:document.getElementById('opd-nd-'+i)?.value||m.dose,
    newFreq:document.getElementById('opd-nf-'+i)?.value||m.freq,
    duration:document.getElementById('opd-dur-'+i)?.value||''
  }));

  const visit={
    id:uid(),
    timestamp:new Date(date+'T'+time+':00').toISOString(),
    date,
    cc:document.getElementById('opd-cc')?.value||'',
    vitals,
    exam:document.getElementById('opd-exam')?.value||'',
    diagnosis:document.getElementById('opd-dx')?.value||'',
    medications:medDecisions,
    newMedications:window._opdNewMeds||[],
    investigations:window._opdInvs||[],
    advice:document.getElementById('opd-advice')?.value||'',
    plan:document.getElementById('opd-plan')?.value||'',
    followUpDate:document.getElementById('opd-fu-date')?.value||'',
    followUpNote:document.getElementById('opd-fu-note')?.value||''
  };

  if(!p.opdVisits)p.opdVisits=[];
  p.opdVisits.push(visit);

  // Order investigations
  visit.investigations.forEach(name=>{
    if(!p.investigations)p.investigations=[];
    p.investigations.push({id:uid(),name,orderedDate:date,status:'pending',result:'',structuredData:null,resultDate:null});
  });

  // Update diagnoses if changed
  const newDx=visit.diagnosis.split('\n').map(d=>d.trim()).filter(Boolean);
  if(newDx.length)p.diagnoses=newDx;
  createEncounter(pid,'followup',{
    status:'completed',
    startDate:date,
    endDate:date,
    sourceEncounterId:getLatestEncounter(pid)?.id||null,
    diagnoses:newDx.length?newDx:(p.diagnoses||[]),
    notes:[{id:uid(),timestamp:visit.timestamp,vitals:visit.vitals||{},io:{},subjective:visit.cc||'',plan:visit.plan||'',photos:[]}],
    investigations:(visit.investigations||[]).map(name=>({id:uid(),name,orderedDate:date,status:'pending',result:'',structuredData:null,resultDate:null})),
    treatments:[...((visit.medications||[]).map(m=>({id:m.id||uid(),category:'Other',name:m.name,dose:m.newDose||m.dose||'',route:m.route||'',freq:m.newFreq||m.freq||'',startDate:date,stopped:m.action==='stop'}))),...((visit.newMedications||[]).map(m=>({id:m.id||uid(),category:'Other',name:m.name,dose:m.dose||'',route:m.route||'',freq:m.freq||'',startDate:date,stopped:false})))],
    followUpDate:visit.followUpDate||'',
    followUpNote:visit.followUpNote||''
  });

  window._opdMeds=[];window._opdNewMeds=[];window._opdInvs=[];
  dbSave();
  showToast('OPD visit saved');
  if(andPrint)generateOpdPrescription(pid,visit);
  else navigate('follow-up');
}

function saveAndPrintOpd(pid){
  saveOpdVisit(pid, true);
}

function generateOpdPrescription(pid, visit){
  const p=getPatient(pid);if(!p)return;
  if(!visit){
    // Get last visit
    visit=(p.opdVisits||[]).slice().sort(sortByDateDesc)[0];
    if(!visit){showToast('No OPD visit found');return;}
  }

  const allMeds=[
    ...(visit.medications||[]).filter(m=>m.action!=='stop').map(m=>({
      name:m.name,
      dose:m.action==='modify'?(m.newDose||m.dose):m.dose,
      route:m.route,
      freq:m.action==='modify'?(m.newFreq||m.freq):m.freq,
      duration:m.duration||'',
      modified:m.action==='modify'
    })),
    ...(visit.newMedications||[]).map(m=>({...m,isNew:true}))
  ];

  const visitDate=new Date(visit.timestamp).toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'});

  const html=`<!DOCTYPE html><html><head><meta charset="UTF-8">
  <title>OPD Prescription — ${p.name}</title>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:Arial,sans-serif;color:#111;font-size:13px;padding:20px;max-width:620px;margin:0 auto}
    .header{border-bottom:3px solid #1a5276;padding-bottom:12px;margin-bottom:14px;display:flex;justify-content:space-between;align-items:flex-start}
    .hospital-name{font-size:18px;font-weight:800;color:#1a5276}
    .rx-symbol{font-size:28px;font-weight:900;color:#1a5276;margin:10px 0 6px}
    .pt-box{background:#f0f8ff;border:1px solid #bee3f8;border-radius:6px;padding:10px 14px;margin-bottom:14px}
    .sec-title{font-size:11px;font-weight:700;color:#1a5276;text-transform:uppercase;letter-spacing:1px;margin:14px 0 8px;padding-bottom:4px;border-bottom:1px solid #d0dde6}
    .med-row{display:flex;align-items:flex-start;padding:9px 0;border-bottom:1px solid #eee}
    .med-num{width:22px;height:22px;background:#1a5276;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;margin-right:10px;margin-top:2px}
    .med-name{font-size:14px;font-weight:700;color:#1a5276}
    .med-detail{font-size:12px;color:#555;margin-top:2px}
    .inv-chip{display:inline-block;background:#eaf2fb;border:1px solid #bee3f8;border-radius:12px;padding:3px 10px;font-size:11px;margin:2px 3px}
    .vitals-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:8px 0}
    .vital-cell{text-align:center;background:#f8fbff;border:1px solid #e0ecf8;border-radius:4px;padding:6px}
    .vital-val{font-size:14px;font-weight:700;color:#1a5276}
    .vital-lbl{font-size:9px;color:#666;text-transform:uppercase;margin-top:2px}
    .footer{margin-top:20px;padding-top:10px;border-top:2px solid #1a5276;display:flex;justify-content:space-between;align-items:flex-end}
    .sig-line{border-bottom:1px solid #333;width:180px;height:50px;margin-bottom:4px}
    .advice-box{background:#fff8e1;border:1px solid #ffe082;border-radius:5px;padding:8px 12px;font-size:12px;line-height:1.7}
    @media print{.no-print{display:none!important}@page{size:A5;margin:10mm}}
  </style></head><body>
  <div class="no-print" style="margin-bottom:14px;display:flex;gap:8px">
    <button onclick="window.print()" style="background:#1a5276;color:#fff;border:none;padding:8px 18px;border-radius:5px;cursor:pointer;font-weight:700">Print / Save PDF</button>
  </div>

  <div class="header">
    <div>
      <div class="hospital-name">${esc(DB.settings?.doctorName||'OPD Prescription')}</div>
      <div style="font-size:11px;color:#555;margin-top:3px">OPD Visit — ${visitDate}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:#333">
      <div>Date: <b>${visitDate}</b></div>
    </div>
  </div>

  <div class="rx-symbol">Rx</div>

  <div class="pt-box">
    <div style="font-size:15px;font-weight:700">${esc(p.name)}</div>
    <div style="font-size:12px;color:#555;margin-top:3px">${p.age}y ${p.sex} · ${esc((p.diagnoses||[]).join(', '))||'—'}</div>
    ${p.allergies&&!['none','nkda',''].includes((p.allergies||'').toLowerCase().trim())?`<div style="color:#c0392b;font-weight:700;font-size:12px;margin-top:4px">Allergy: ${p.allergies}</div>`:''}
  </div>

  ${visit.cc?`<div style="font-size:13px;margin-bottom:8px"><b>Complaints:</b> ${esc(visit.cc)}</div>`:''}

  ${(visit.vitals?.bp||visit.vitals?.hr||visit.vitals?.spo2)?`
  <div class="vitals-grid">
    ${visit.vitals.bp?`<div class="vital-cell"><div class="vital-val">${visit.vitals.bp}</div><div class="vital-lbl">BP</div></div>`:''}
    ${visit.vitals.hr?`<div class="vital-cell"><div class="vital-val">${visit.vitals.hr}</div><div class="vital-lbl">HR</div></div>`:''}
    ${visit.vitals.spo2?`<div class="vital-cell"><div class="vital-val">${visit.vitals.spo2}%</div><div class="vital-lbl">SpO2</div></div>`:''}
    ${visit.vitals.wt?`<div class="vital-cell"><div class="vital-val">${visit.vitals.wt}kg</div><div class="vital-lbl">Wt</div></div>`:''}
  </div>`:''}

  ${visit.diagnosis?`<div style="margin-bottom:8px"><b>Diagnosis:</b> ${esc(visit.diagnosis)}</div>`:''}

  ${allMeds.length?`<div class="sec-title">Medications</div>
  ${allMeds.map((m,i)=>`<div class="med-row">
    <div class="med-num">${i+1}</div>
    <div>
      <div class="med-name">${esc(m.name)}${m.isNew?'<span style="font-size:10px;color:#27ae60;margin-left:6px">NEW</span>':m.modified?'<span style="font-size:10px;color:#f39c12;margin-left:6px">MODIFIED</span>':''}</div>
      <div class="med-detail">${esc([m.dose,m.route,m.freq].filter(Boolean).join(' · '))}${m.duration?' · '+esc(m.duration):''}</div>
    </div>
  </div>`).join('')}`:''}

  ${(visit.investigations||[]).length?`<div class="sec-title">Investigations</div>
  <div style="padding:4px 0">${(visit.investigations||[]).map(i=>`<span class="inv-chip">${esc(i)}</span>`).join('')}</div>`:''}

  ${visit.advice?`<div class="sec-title">Advice</div><div class="advice-box">${esc(visit.advice).replace(/\n/g,'<br>')}</div>`:''}

  ${visit.plan?`<div style="margin-top:10px;font-size:13px"><b>Plan:</b> ${esc(visit.plan)}</div>`:''}

  ${visit.followUpDate?`<div style="margin-top:10px;font-size:13px;color:#1a5276;font-weight:700">Next Follow-up: ${new Date(visit.followUpDate).toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'})}${visit.followUpNote?' — '+visit.followUpNote:''}</div>`:''}

  <div class="footer">
    <div style="font-size:11px;color:#888">WardMD · ${visitDate}</div>
    <div style="text-align:right">
      <div class="sig-line"></div>
      <div style="font-size:11px;color:#555">${esc(DB.settings?.doctorName||'Doctor Signature')}</div>
    </div>
  </div>
  </body></html>`;

  const win=window.open('','_blank');
  if(!win){showToast('Allow popups for prescription');return;}
  win.document.write(html);win.document.close();
}
function generateOpdPrescriptionById(pid, visitId){
 const p=getPatient(pid);if(!p)return;
 const visit=(p.opdVisits||[]).find(v=>v.id===visitId);
 if(visit)generateOpdPrescription(pid,visit);
}


function showOpdHistory(pid){
  const p=getPatient(pid);if(!p)return;
  const visits=(p.opdVisits||[]).slice().sort(sortByDateDesc);
  if(!visits.length){showToast('No OPD visits');return;}
  showModal('OPD History — '+p.name,`
    <div style="max-height:70vh;overflow-y:auto">
    ${visits.map(v=>`
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <div style="font-weight:700;font-size:14px">${fmtDate(v.date)}</div>
          <button onclick="generateOpdPrescriptionById('${pid}','${v.id}')" class="btn btn-ghost btn-sm" style="font-size:11px">Print Rx</button>
        </div>
        ${v.cc?`<div style="font-size:12px;color:var(--text-dim);margin-bottom:4px">${esc(v.cc.slice(0,80))}${v.cc.length>80?'…':''}</div>`:''}
        ${v.vitals?.bp?`<div style="font-size:11px;color:var(--text-muted)">BP: ${v.vitals.bp} · HR: ${v.vitals.hr||'—'}</div>`:''}
        ${v.plan?`<div style="font-size:12px;color:var(--text-dim);margin-top:4px">Plan: ${esc(v.plan.slice(0,100))}…</div>`:''}
        ${v.followUpDate?`<div style="font-size:11px;color:var(--primary);margin-top:4px;font-weight:700">Follow-up: ${fmtDate(v.followUpDate)}</div>`:''}
      </div>`).join('')}
    </div>
  `);
}


// ══════════════════════════════════════════════════
//  VIEW: ARCHIVE
// ══════════════════════════════════════════════════
// DRUG CATEGORIES + QUICK PICKS
// ══════════════════════════════════════════════════
const CAT_CONFIG={'Antibiotic':{color:'#e63946',icon:'',abx:true},'Antidiabetic':{color:'#f4a261',icon:''},'Cardiac':{color:'#e84393',icon:''},'Antihypertensive':{color:'#9b5de5',icon:''},'ATT':{color:'#ff6b35',icon:''},'GI':{color:'#4cc9f0',icon:''},'Respiratory':{color:'#7ae582',icon:''},'IV Fluid':{color:'#00b4d8',icon:''},'Insulin':{color:'#ffd166',icon:''},'Special Protocol':{color:'#ff9f1c',icon:''},'Analgesic':{color:'#a8dadc',icon:''},'Other':{color:'#8ab4cc',icon:''}};
const DRUG_QUICKPICKS={'Antibiotic':{'Beta-lactams':['Amoxicillin-Clavulanate 625mg PO','Piperacillin-Tazobactam 4.5g IV','Ceftriaxone 1g IV','Ceftriaxone 2g IV','Cefuroxime 1.5g IV','Ceftazidime 1g IV','Cefoperazone-Sulbactam 1.5g IV','Meropenem 1g IV','Imipenem-Cilastatin 500mg IV','Ertapenem 1g IV'],'Anti-MRSA':['Vancomycin 1g IV','Teicoplanin 400mg IV','Linezolid 600mg IV','Linezolid 600mg PO','Colistin 2MU IV','Tigecycline 50mg IV'],'Oral':['Azithromycin 500mg PO','Doxycycline 100mg PO','Levofloxacin 750mg PO','Ciprofloxacin 500mg PO','Metronidazole 400mg PO'],'Antifungal':['Fluconazole 200mg IV','Fluconazole 150mg PO','Voriconazole 200mg IV','Amphotericin B 1mg/kg IV']},'Antidiabetic':{'Insulin':['Insulin Regular SC (Actrapid)','Insulin Glargine SC (Basalog)','Insulin NPH SC (Insulatard)','Insulin Aspart SC (Novorapid)','Insulin Lispro SC (Humalog)','Human Mixtard 30/70 SC'],'Oral':['Metformin 500mg PO','Metformin 1000mg PO','Glimepiride 1mg PO','Glimepiride 2mg PO','Glipizide 5mg PO','Gliclazide 80mg PO','Sitagliptin 100mg PO','Vildagliptin 50mg PO','Dapagliflozin 10mg PO','Empagliflozin 10mg PO','Pioglitazone 15mg PO']},'Cardiac':{'Antiplatelets/Statins':['Aspirin 75mg PO','Aspirin 150mg PO','Clopidogrel 75mg PO','Ticagrelor 90mg PO BD','Atorvastatin 40mg PO','Atorvastatin 80mg PO','Rosuvastatin 20mg PO','Rosuvastatin 40mg PO'],'BB/ACEi/ARB':['Metoprolol 25mg PO','Metoprolol 50mg PO','Carvedilol 3.125mg PO','Carvedilol 6.25mg PO','Bisoprolol 2.5mg PO','Bisoprolol 5mg PO','Ramipril 2.5mg PO','Ramipril 5mg PO','Enalapril 5mg PO','Telmisartan 40mg PO','Telmisartan 80mg PO'],'Diuretics/Others':['Furosemide 40mg PO','Furosemide 40mg IV','Furosemide 80mg IV','Torsemide 10mg PO','Spironolactone 25mg PO','Eplerenone 25mg PO','Digoxin 0.25mg PO','Amiodarone 200mg PO','Ivabradine 5mg PO']},'Antihypertensive':{'CCB/ARB':['Amlodipine 5mg PO','Amlodipine 10mg PO','Telmisartan 40mg PO','Telmisartan 80mg PO','Olmesartan 20mg PO','Losartan 50mg PO','Losartan 100mg PO','Cilnidipine 10mg PO'],'Others':['Hydrochlorothiazide 12.5mg PO','Chlorthalidone 12.5mg PO','Clonidine 100mcg PO','Prazosin 1mg PO','Hydralazine 25mg PO','Labetalol 100mg PO']},'ATT':{'Standard':['HRZE FDC Intensive phase PO','HR FDC Continuation phase PO','Isoniazid 300mg PO','Rifampicin 450mg PO','Rifampicin 600mg PO','Pyrazinamide 1500mg PO','Ethambutol 800mg PO','Pyridoxine 10mg PO'],'DR-TB':['Levofloxacin 750mg PO','Moxifloxacin 400mg PO','Linezolid 600mg PO','Clofazimine 100mg PO','Bedaquiline 400mg PO']},'GI':{'PPIs':['Pantoprazole 40mg IV','Pantoprazole 40mg PO','Rabeprazole 20mg PO','Omeprazole 20mg PO','Esomeprazole 40mg IV'],'Antiemetics':['Ondansetron 4mg IV','Ondansetron 8mg IV','Metoclopramide 10mg IV','Domperidone 10mg PO','Promethazine 25mg PO'],'Antispasmodics':['Hyoscine Butylbromide 20mg IV','Hyoscine Butylbromide 10mg PO','Dicyclomine 10mg PO','Mebeverine 135mg PO'],'Others':['Lactulose 15mL PO BD','Bisacodyl 10mg PO','Sucralfate 1g PO','Rifaximin 550mg PO','Norfloxacin 400mg PO']},'Respiratory':{'Bronchodilators':['Salbutamol 2.5mg NEB','Ipratropium 500mcg NEB','Salbutamol+Ipratropium NEB','Levosalbutamol 1.25mg NEB'],'Steroids':['Methylprednisolone 1mg/kg IV','Methylprednisolone 500mg IV','Prednisolone 40mg PO','Dexamethasone 8mg IV','Budesonide 1mg NEB'],'Others':['Aminophylline 250mg IV','Montelukast 10mg PO','N-Acetylcysteine 600mg PO']},'Analgesic':{'Common':['Paracetamol 1g IV','Paracetamol 650mg PO','Tramadol 50mg IV','Tramadol 100mg IV','Ibuprofen 400mg PO','Diclofenac 75mg IM','Morphine 5mg IV slow']},'IV Fluid':{'Isotonic':['Normal Saline 0.9% NS','Ringer Lactate RL','DNS 5% Dextrose NS','PlasmaLyte'],'Dextrose':['Dextrose 5% D5W','Dextrose 10% D10W','Dextrose 25% D25W'],'Colloids':['Human Albumin 20% 100mL','Hydroxyethyl Starch Voluven']},'Insulin':{'Protocols':['Insulin Regular IV Infusion DKA','Insulin Basal-Bolus SC','Sliding scale SC']},'Special Protocol':{'Anticoagulation':['Heparin IV Infusion','Enoxaparin 40mg SC OD','Enoxaparin 60mg SC OD','Enoxaparin 1mg/kg SC BD','Fondaparinux 2.5mg SC OD'],'Vasopressors':['Noradrenaline IV infusion','Adrenaline IV infusion','Dopamine IV infusion','Dobutamine IV infusion','Vasopressin 0.03u/min IV'],'Other':['Nitroglycerin NTG IV infusion','Labetalol IV infusion','Amiodarone 300mg IV load','Magnesium Sulphate IV','Calcium Gluconate 10% IV']},'Other':{'Common':['Dexamethasone 8mg IV','Hydrocortisone 100mg IV','Thiamine 100mg IV','Folic acid 5mg PO','Vitamin D3 60000IU PO weekly','Calcium 500mg PO BD']}};

// ══════════════════════════════════════════════════
// INVESTIGATION TEMPLATES
// ══════════════════════════════════════════════════
const INV_TEMPLATES = {
 'CBC with DC': {
 category: 'Haematology',
 fields: [
 {id:'hb', label:'Hb', unit:'g/dL', type:'number', step:'0.1'},
 {id:'tlc', label:'TLC', unit:'cells/μL', type:'number'},
 {id:'neut', label:'Neutrophils', unit:'%', type:'number'},
 {id:'lymph', label:'Lymphocytes', unit:'%', type:'number'},
 {id:'mono', label:'Monocytes', unit:'%', type:'number'},
 {id:'eosino',label:'Eosinophils', unit:'%', type:'number'},
 {id:'plt', label:'Platelets', unit:'×10³/μL', type:'number'},
 {id:'mcv', label:'MCV', unit:'fL', type:'number'},
 {id:'mchc', label:'MCHC', unit:'g/dL', type:'number'},
 {id:'pcv', label:'PCV', unit:'%', type:'number'},
 {id:'retic', label:'Retic count', unit:'%', type:'number', step:'0.1'},
 {id:'ps', label:'PS comment', unit:'', type:'text', span:'full', placeholder:'Microcytic hypochromic / normocytic…'},
 ]
 },
 'LFT': {
 category: 'Biochemistry',
 fields: [
 {id:'tbili', label:'T.Bilirubin', unit:'mg/dL', type:'number', step:'0.01'},
 {id:'dbili', label:'D.Bilirubin', unit:'mg/dL', type:'number', step:'0.01'},
 {id:'sgot', label:'SGOT/AST', unit:'U/L', type:'number'},
 {id:'sgpt', label:'SGPT/ALT', unit:'U/L', type:'number'},
 {id:'alp', label:'ALP', unit:'U/L', type:'number'},
 {id:'ggt', label:'GGT', unit:'U/L', type:'number'},
 {id:'tprot', label:'T.Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'alb', label:'Albumin', unit:'g/dL', type:'number', step:'0.1'},
 ]
 },
 'RFT + Electrolytes': {
 category: 'Biochemistry',
 fields: [
 {id:'urea', label:'Urea', unit:'mg/dL', type:'number'},
 {id:'creat', label:'Creatinine', unit:'mg/dL', type:'number', step:'0.01'},
 {id:'egfr', label:'eGFR', unit:'mL/min', type:'number'},
 {id:'na', label:'Sodium', unit:'mEq/L', type:'number'},
 {id:'k', label:'Potassium', unit:'mEq/L', type:'number', step:'0.1'},
 {id:'cl', label:'Chloride', unit:'mEq/L', type:'number'},
 {id:'hco3', label:'Bicarb', unit:'mEq/L', type:'number'},
 {id:'phos', label:'Phosphorus', unit:'mg/dL', type:'number', step:'0.1'},
 {id:'ca', label:'Calcium', unit:'mg/dL', type:'number', step:'0.1'},
 {id:'uricac',label:'Uric Acid', unit:'mg/dL', type:'number', step:'0.1'},
 ]
 },
 'ABG': {
 category: 'Biochemistry',
 fields: [
 {id:'ph', label:'pH', unit:'', type:'number', step:'0.001'},
 {id:'pco2', label:'pCO₂', unit:'mmHg', type:'number'},
 {id:'po2', label:'pO₂', unit:'mmHg', type:'number'},
 {id:'hco3abg', label:'HCO₃', unit:'mEq/L', type:'number'},
 {id:'be', label:'Base Exc', unit:'', type:'number', step:'0.1'},
 {id:'spo2abg', label:'SpO₂', unit:'%', type:'number'},
 {id:'lactate', label:'Lactate', unit:'mmol/L', type:'number', step:'0.1'},
 {id:'fio2', label:'FiO₂', unit:'%', type:'number'},
 {id:'abg_int', label:'Interpretation', unit:'', type:'text', span:'full', placeholder:'HAGMA / NAGMA / Resp acidosis…'},
 ]
 },
 'Blood glucose': {
 category: 'Biochemistry',
 fields: [
 {id:'bg', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'bgtype', label:'Type', unit:'', type:'text', placeholder:'FBS / PPBS / RBS'},
 ]
 },
 'HbA1c': {
 category: 'Biochemistry',
 fields: [{id:'hba1c', label:'HbA1c', unit:'%', type:'number', step:'0.1'}]
 },
 'Lipid profile': {
 category: 'Biochemistry',
 fields: [
 {id:'tc', label:'T.Cholesterol', unit:'mg/dL', type:'number'},
 {id:'ldl', label:'LDL', unit:'mg/dL', type:'number'},
 {id:'hdl', label:'HDL', unit:'mg/dL', type:'number'},
 {id:'tg', label:'Triglycerides', unit:'mg/dL', type:'number'},
 {id:'vldl',label:'VLDL', unit:'mg/dL', type:'number'},
 ]
 },
 'Thyroid profile': {
 category: 'Biochemistry',
 fields: [
 {id:'tsh', label:'TSH', unit:'μIU/mL', type:'number', step:'0.01'},
 {id:'t3', label:'T3', unit:'ng/dL', type:'number', step:'0.1'},
 {id:'t4', label:'T4', unit:'μg/dL', type:'number', step:'0.1'},
 {id:'ft4', label:'Free T4',unit:'ng/dL', type:'number', step:'0.01'},
 {id:'ft3', label:'Free T3',unit:'pg/mL', type:'number', step:'0.01'},
 ]
 },
 'PT/INR': {
 category: 'Haematology',
 fields: [
 {id:'pt', label:'PT', unit:'sec', type:'number', step:'0.1'},
 {id:'inr', label:'INR', unit:'', type:'number', step:'0.01'},
 {id:'aptt', label:'aPTT', unit:'sec', type:'number', step:'0.1'},
 ]
 },
 'Procalcitonin': {
 category: 'Biochemistry',
 fields: [{id:'pct', label:'PCT', unit:'ng/mL', type:'number', step:'0.01'}]
 },
 'D-dimer': {
 category: 'Haematology',
 fields: [{id:'ddimer', label:'D-dimer', unit:'ng/mL FEU', type:'number'}]
 },
 'Ferritin': {
 category: 'Biochemistry',
 fields: [{id:'ferritin', label:'Ferritin', unit:'ng/mL', type:'number'}]
 },
 'LDH': {
 category: 'Biochemistry',
 fields: [{id:'ldh', label:'LDH', unit:'U/L', type:'number'}]
 },
 'Urine R/M': {
 category: 'Urine',
 fields: [
 {id:'ur_colour', label:'Colour', unit:'', type:'text', placeholder:'Pale yellow / dark'},
 {id:'ur_pus', label:'Pus cells', unit:'/HPF', type:'text', placeholder:'0-2 / 5-10 / >50'},
 {id:'ur_rbc', label:'RBC', unit:'/HPF', type:'text', placeholder:'0-2 / occasional'},
 {id:'ur_cast', label:'Casts', unit:'', type:'text', placeholder:'None / granular / RBC'},
 {id:'ur_prot', label:'Protein', unit:'', type:'text', placeholder:'Nil / trace / 1+ / 2+'},
 {id:'ur_sugar', label:'Sugar', unit:'', type:'text', placeholder:'Nil / 1+'},
 {id:'ur_sg', label:'Sp. gravity', unit:'', type:'text', placeholder:'1.015'},
 {id:'ur_ep', label:'Epithelials', unit:'/HPF', type:'text', placeholder:'few / many'},
 ]
 },
 'Urine culture': {
 category: 'Urine',
 fields: [
 {id:'uc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / E. coli…'},
 {id:'uc_count', label:'Colony count', unit:'CFU/mL', type:'text'},
 {id:'uc_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full', placeholder:'Nitrofurantoin, Fosfomycin…'},
 {id:'uc_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'Ampicillin, Co-trimoxazole…'},
 ]
 },
 'Blood culture': {
 category: 'Microbiology',
 fields: [
 {id:'bc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / Klebsiella…'},
 {id:'bc_days', label:'Days to +ve', unit:'d', type:'number'},
 {id:'bc_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 {id:'bc_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'ESBL / CRKP / MRSA…'},
 ]
 },
 'Sputum C/S': {
 category: 'Microbiology',
 fields: [
 {id:'sp_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / H.influenzae…'},
 {id:'sp_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 {id:'sp_res', label:'Resistant to', unit:'', type:'textarea', span:'full'},
 ]
 },
 'CBNAAT': {
 category: 'Microbiology',
 fields: [
 {id:'cbnaat_res', label:'MTB Detected', unit:'', type:'text', placeholder:'Not detected / Detected'},
 {id:'rif_res', label:'Rifampicin resistance', unit:'', type:'text', placeholder:'Not detected / Detected / Indeterminate'},
 ]
 },
 'Sputum AFB': {
 category: 'Microbiology',
 fields: [
 {id:'afb1', label:'Sample 1', unit:'', type:'text', placeholder:'Negative / 1+ / 2+ / 3+'},
 {id:'afb2', label:'Sample 2', unit:'', type:'text', placeholder:'Negative / 1+ / 2+ / 3+'},
 {id:'afb3', label:'Sample 3', unit:'', type:'text', placeholder:'Negative / 1+ / 2+ / 3+'},
 ]
 },
 '2D Echo': {
 category: 'Cardiology',
 fields: [
 {id:'ef', label:'EF', unit:'%', type:'number'},
 {id:'rwma', label:'RWMA', unit:'', type:'text', placeholder:'Present/Absent, region'},
 {id:'mv', label:'Mitral Valve',unit:'', type:'text', placeholder:'Normal / MR mild/mod/severe'},
 {id:'av', label:'Aortic Valve',unit:'', type:'text', placeholder:'Normal / AS / AR grade'},
 {id:'tv', label:'Tricuspid', unit:'', type:'text', placeholder:'Normal / TR grade'},
 {id:'pap', label:'PASP', unit:'mmHg', type:'number'},
 {id:'pe', label:'Pericardial effusion',unit:'', type:'text', placeholder:'None / small / moderate / large'},
 {id:'ivc', label:'IVC', unit:'', type:'text', placeholder:'Collapsed / dilated / normal, collapsibility %'},
 {id:'lv', label:'LV size', unit:'', type:'text', placeholder:'Normal / dilated / hypertrophied'},
 {id:'diastolic', label:'Diastolic fn', unit:'', type:'text', placeholder:'Normal / Grade I/II/III dysfunction'},
 {id:'echo_note', label:'Additional notes', unit:'', type:'textarea', span:'full'},
 ]
 },
 'ECG': {
 category: 'Cardiology',
 fields: [
 {id:'ecg_rate', label:'Rate', unit:'/min', type:'number'},
 {id:'ecg_rhy', label:'Rhythm', unit:'', type:'text', placeholder:'Sinus / AF / Flutter…'},
 {id:'ecg_axis', label:'Axis', unit:'', type:'text', placeholder:'Normal / LAD / RAD'},
 {id:'ecg_pr', label:'PR interval',unit:'ms', type:'number'},
 {id:'ecg_qrs', label:'QRS', unit:'ms', type:'number'},
 {id:'ecg_qt', label:'QTc', unit:'ms', type:'number'},
 {id:'ecg_st', label:'ST changes',unit:'', type:'text', placeholder:'None / ST elevation V1-V4 / ST depression II,III,AVF'},
 {id:'ecg_t', label:'T waves', unit:'', type:'text', placeholder:'Normal / inverted in…'},
 {id:'ecg_other', label:'Other', unit:'', type:'textarea', span:'full', placeholder:'LBBB / RBBB / Q waves in…'},
 ]
 },
 'Chest X-ray PA': {
 category: 'Imaging',
 fields: [
 {id:'cxr_heart', label:'Heart', unit:'', type:'text', placeholder:'Normal size / cardiomegaly CTR _'},
 {id:'cxr_lung', label:'Lungs', unit:'', type:'text', placeholder:'Clear / consolidation / infiltrates / hyperinflation'},
 {id:'cxr_pl', label:'Pleura', unit:'', type:'text', placeholder:'No effusion / R/L effusion'},
 {id:'cxr_med', label:'Mediastinum',unit:'',type:'text', placeholder:'Normal / widened'},
 {id:'cxr_bones', label:'Bones/Soft tissue',unit:'',type:'text',placeholder:'Unremarkable'},
 {id:'cxr_imp', label:'Impression',unit:'', type:'textarea', span:'full'},
 ]
 },
 'USG abdomen': {
 category: 'Imaging',
 fields: [
 {id:'usg_liver', label:'Liver', unit:'', type:'text', placeholder:'Normal size/echotexture / hepatomegaly / fatty'},
 {id:'usg_gb', label:'Gallbladder',unit:'',type:'text',placeholder:'Normal / calculi / GB wall thick'},
 {id:'usg_bil', label:'Bile ducts',unit:'',type:'text', placeholder:'Normal CBD / dilated _mm'},
 {id:'usg_panc', label:'Pancreas', unit:'', type:'text', placeholder:'Normal / not visualised / bulky'},
 {id:'usg_spleen', label:'Spleen', unit:'', type:'text', placeholder:'Normal / splenomegaly _cm'},
 {id:'usg_kidney', label:'Kidneys', unit:'', type:'text', placeholder:'Bilateral normal / R _cm L _cm'},
 {id:'usg_free', label:'Free fluid',unit:'',type:'text', placeholder:'None / present in _'},
 {id:'usg_aorta', label:'Aorta', unit:'', type:'text', placeholder:'Normal calibre'},
 {id:'usg_imp', label:'Impression',unit:'',type:'textarea', span:'full'},
 ]
 },
 'HRCT Chest': {
 category: 'Imaging',
 fields: [
 {id:'ct_gs', label:'Ground glass', unit:'',type:'text',placeholder:'None / bilateral / unilateral, distribution'},
 {id:'ct_consol',label:'Consolidation', unit:'',type:'text',placeholder:'None / lobar / patchy'},
 {id:'ct_tib', label:'Tree-in-bud', unit:'',type:'text',placeholder:'Present / Absent'},
 {id:'ct_cav', label:'Cavitation', unit:'',type:'text',placeholder:'None / present in _'},
 {id:'ct_effus', label:'Pleural effusion',unit:'',type:'text',placeholder:'None / bilateral / R/L'},
 {id:'ct_ln', label:'Lymph nodes', unit:'',type:'text',placeholder:'Mediastinal / hilar / not enlarged'},
 {id:'ct_emp', label:'Emphysema', unit:'',type:'text',placeholder:'None / centrilobular / panlobular'},
 {id:'ct_imp', label:'Impression', unit:'',type:'textarea',span:'full'},
 ]
 },
 'CT Abdomen': {
 category: 'Imaging',
 fields: [
 {id:'cta_liver', label:'Liver', unit:'', type:'text'},
 {id:'cta_panc', label:'Pancreas', unit:'', type:'text'},
 {id:'cta_spleen', label:'Spleen', unit:'', type:'text'},
 {id:'cta_kidney', label:'Kidneys', unit:'', type:'text'},
 {id:'cta_bowel', label:'Bowel', unit:'', type:'text'},
 {id:'cta_lad', label:'Lymphadenopathy',unit:'',type:'text', placeholder:'None / mesenteric / paraaortic'},
 {id:'cta_free', label:'Free fluid', unit:'',type:'text', placeholder:'None / present'},
 {id:'cta_imp', label:'Impression', unit:'',type:'textarea', span:'full'},
 ]
 },
};

// ── NEW INVESTIGATION TEMPLATES ──
Object.assign(INV_TEMPLATES, {
 // ── HAEMATOLOGY ──
 'Peripheral Smear': {
 category:'Haematology',
 fields:[
 {id:'ps_rbc', label:'RBC morphology', unit:'', type:'text', span:'full', placeholder:'Normocytic normochromic / microcytic hypochromic / macrocytic…'},
 {id:'ps_wbc', label:'WBC morphology', unit:'', type:'text', span:'full', placeholder:'Normal / toxic granules / blasts seen…'},
 {id:'ps_plt', label:'Platelets', unit:'', type:'text', placeholder:'Adequate / reduced / giant platelets'},
 {id:'ps_para', label:'Parasites', unit:'', type:'text', placeholder:'Not seen / Plasmodium vivax / falciparum ring forms'},
 {id:'ps_imp', label:'Impression', unit:'', type:'text', span:'full', placeholder:'Iron deficiency anaemia / haemolytic…'},
 ]
 },
 'Reticulocyte count': {
 category:'Haematology',
 fields:[
 {id:'retic_pct', label:'Retic count', unit:'%', type:'number', step:'0.1'},
 {id:'retic_abs', label:'Abs. Retic', unit:'cells/μL', type:'number'},
 {id:'rci', label:'RCI', unit:'', type:'number', step:'0.1'},
 ]
 },
 'ESR': {
 category:'Haematology',
 fields:[{id:'esr', label:'ESR', unit:'mm/hr', type:'number'}]
 },
 'CRP': {
 category:'Haematology',
 fields:[{id:'crp', label:'CRP', unit:'mg/L', type:'number', step:'0.1'}]
 },
 'Fibrinogen': {
 category:'Haematology',
 fields:[{id:'fib', label:'Fibrinogen', unit:'mg/dL', type:'number'}]
 },
 'Bleeding time / Clotting time': {
 category:'Haematology',
 fields:[
 {id:'bt', label:'Bleeding time', unit:'min', type:'text', placeholder:'1-7 min'},
 {id:'ct', label:'Clotting time', unit:'min', type:'text', placeholder:'5-11 min'},
 ]
 },

 // ── BIOCHEMISTRY ──
 'Troponin I/T': {
 category:'Biochemistry',
 fields:[
 {id:'trop', label:'Troponin I/T', unit:'ng/mL', type:'number', step:'0.001'},
 {id:'trop_hs', label:'hs-Troponin', unit:'ng/L', type:'number', step:'0.1'},
 {id:'trop_t', label:'Type', unit:'', type:'text', placeholder:'Troponin I / hs-TnT'},
 ]
 },
 'CPK / CK-MB': {
 category:'Biochemistry',
 fields:[
 {id:'cpk', label:'Total CPK', unit:'U/L', type:'number'},
 {id:'ckmb', label:'CK-MB', unit:'U/L', type:'number'},
 {id:'ckmb_pct', label:'CK-MB %', unit:'%', type:'number', step:'0.1'},
 ]
 },
 'BNP / NT-proBNP': {
 category:'Biochemistry',
 fields:[
 {id:'bnp', label:'BNP', unit:'pg/mL', type:'number'},
 {id:'ntprobnp', label:'NT-proBNP', unit:'pg/mL', type:'number'},
 ]
 },
 'Serum Amylase / Lipase': {
 category:'Biochemistry',
 fields:[
 {id:'amylase', label:'Amylase', unit:'U/L', type:'number'},
 {id:'lipase', label:'Lipase', unit:'U/L', type:'number'},
 ]
 },
 'Serum Calcium / Phosphorus / Magnesium': {
 category:'Biochemistry',
 fields:[
 {id:'ca_s', label:'Calcium', unit:'mg/dL', type:'number', step:'0.1'},
 {id:'phos_s',label:'Phosphorus', unit:'mg/dL', type:'number', step:'0.1'},
 {id:'mg_s', label:'Magnesium', unit:'mg/dL', type:'number', step:'0.1'},
 {id:'pthi', label:'iPTH', unit:'pg/mL', type:'number', step:'0.1'},
 ]
 },
 'Vitamin B12 / Folate': {
 category:'Biochemistry',
 fields:[
 {id:'b12', label:'Vitamin B12', unit:'pg/mL', type:'number'},
 {id:'folate',label:'Folate', unit:'ng/mL', type:'number', step:'0.1'},
 ]
 },
 'Vitamin D (25-OH)': {
 category:'Biochemistry',
 fields:[{id:'vitd', label:'25-OH Vit D', unit:'ng/mL', type:'number', step:'0.1'}]
 },
 'Iron studies': {
 category:'Biochemistry',
 fields:[
 {id:'serum_fe', label:'Serum Iron', unit:'μg/dL', type:'number'},
 {id:'tibc', label:'TIBC', unit:'μg/dL', type:'number'},
 {id:'sat', label:'Sat %', unit:'%', type:'number', step:'0.1'},
 {id:'ferritin2',label:'Ferritin', unit:'ng/mL', type:'number'},
 ]
 },
 'Lactate': {
 category:'Biochemistry',
 fields:[{id:'lactate_s', label:'Serum Lactate', unit:'mmol/L', type:'number', step:'0.1'}]
 },
 'Serum Protein electrophoresis': {
 category:'Biochemistry',
 fields:[
 {id:'spe_alb', label:'Albumin', unit:'%', type:'number'},
 {id:'spe_alpha1',label:'α1', unit:'%', type:'number'},
 {id:'spe_alpha2',label:'α2', unit:'%', type:'number'},
 {id:'spe_beta', label:'β', unit:'%', type:'number'},
 {id:'spe_gamma',label:'γ', unit:'%', type:'number'},
 {id:'spe_m', label:'M band', unit:'', type:'text', placeholder:'Absent / present in γ region'},
 ]
 },
 'Ammonia': {
 category:'Biochemistry',
 fields:[{id:'ammonia', label:'Ammonia', unit:'μmol/L', type:'number'}]
 },
 'Uric acid': {
 category:'Biochemistry',
 fields:[{id:'ua', label:'Uric Acid', unit:'mg/dL', type:'number', step:'0.1'}]
 },
 'Blood glucose (serial)': {
 category:'Biochemistry',
 fields:[
 {id:'fbs', label:'Fasting', unit:'mg/dL', type:'number'},
 {id:'ppbs', label:'Post-prandial', unit:'mg/dL', type:'number'},
 {id:'rbs', label:'Random', unit:'mg/dL', type:'number'},
 {id:'pre_dinner', label:'Pre-dinner', unit:'mg/dL', type:'number'},
 {id:'bedtime', label:'Bedtime', unit:'mg/dL', type:'number'},
 ]
 },
 'Cortisol': {
 category:'Biochemistry',
 fields:[
 {id:'cort_am', label:'8 AM Cortisol', unit:'μg/dL', type:'number', step:'0.1'},
 {id:'cort_pm', label:'4 PM Cortisol', unit:'μg/dL', type:'number', step:'0.1'},
 ]
 },
 'Insulin fasting': {
 category:'Biochemistry',
 fields:[
 {id:'insulin_f', label:'Fasting Insulin', unit:'μIU/mL', type:'number', step:'0.1'},
 {id:'homa_ir', label:'HOMA-IR', unit:'', type:'number', step:'0.01'},
 ]
 },

 // ── SEROLOGY & IMMUNOLOGY ──
 'Dengue NS1/IgM/IgG': {
 category:'Serology',
 fields:[
 {id:'dns1',label:'NS1 Antigen', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'digm', label:'IgM', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'digg', label:'IgG', unit:'', type:'text', placeholder:'Positive / Negative'},
 ]
 },
 'Malaria (RDT / Smear)': {
 category:'Serology',
 fields:[
 {id:'mal_rdt', label:'RDT', unit:'', type:'text', placeholder:'P.vivax / P.falciparum / Negative'},
 {id:'mal_smear',label:'Smear', unit:'', type:'text', placeholder:'Not seen / Ring forms / Gametocytes'},
 {id:'mal_grade',label:'Parasite load', unit:'', type:'text', placeholder:'+/++/+++'},
 ]
 },
 'Typhoid (Widal / IgM)': {
 category:'Serology',
 fields:[
 {id:'widal_o', label:'Widal O', unit:'', type:'text', placeholder:'1:20 / 1:80 / 1:160'},
 {id:'widal_h', label:'Widal H', unit:'', type:'text', placeholder:'1:20 / 1:80 / 1:160'},
 {id:'typhi_igm',label:'Typhoid IgM', unit:'', type:'text', placeholder:'Positive / Negative'},
 ]
 },
 'Leptospira IgM': {
 category:'Serology',
 fields:[{id:'lepto', label:'Leptospira IgM', unit:'', type:'text', placeholder:'Positive / Negative / titre'}]
 },
 'HIV 1&2': {
 category:'Serology',
 fields:[
 {id:'hiv', label:'HIV 1&2 ELISA', unit:'', type:'text', placeholder:'Non-reactive / Reactive'},
 {id:'hiv_cd4', label:'CD4 count', unit:'cells/μL', type:'number'},
 ]
 },
 'HBsAg': {
 category:'Serology',
 fields:[
 {id:'hbsag', label:'HBsAg', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hbeag', label:'HBeAg', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hbcore', label:'Anti-HBc',unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hbvdna', label:'HBV DNA', unit:'IU/mL', type:'text', placeholder:'Not detected / <20 / quantitative'},
 ]
 },
 'Anti-HCV': {
 category:'Serology',
 fields:[
 {id:'hcv', label:'Anti-HCV', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hcvrna', label:'HCV RNA', unit:'IU/mL', type:'text', placeholder:'Not detected / quantitative'},
 {id:'hcv_gt', label:'Genotype', unit:'', type:'text', placeholder:'1a / 1b / 3 / 4…'},
 ]
 },
 'ANA / Anti-dsDNA': {
 category:'Serology',
 fields:[
 {id:'ana', label:'ANA', unit:'', type:'text', placeholder:'Positive / Negative / titre 1:80'},
 {id:'dsdna', label:'Anti-dsDNA', unit:'IU/mL', type:'text', placeholder:'Positive / Negative'},
 {id:'ana_pat',label:'ANA pattern',unit:'', type:'text', placeholder:'Homogenous / speckled / nucleolar'},
 ]
 },
 'ANCA': {
 category:'Serology',
 fields:[
 {id:'canca', label:'c-ANCA (PR3)', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'panca', label:'p-ANCA (MPO)', unit:'', type:'text', placeholder:'Positive / Negative'},
 ]
 },
 'Rheumatoid factor / Anti-CCP': {
 category:'Serology',
 fields:[
 {id:'rf', label:'Rheumatoid factor', unit:'IU/mL', type:'number'},
 {id:'anticcp',label:'Anti-CCP', unit:'U/mL', type:'text', placeholder:'Positive / Negative / titre'},
 ]
 },
 'Complement C3/C4': {
 category:'Serology',
 fields:[
 {id:'c3', label:'C3', unit:'mg/dL', type:'number'},
 {id:'c4', label:'C4', unit:'mg/dL', type:'number'},
 ]
 },
 'COVID-19 (RAT / RT-PCR)': {
 category:'Serology',
 fields:[
 {id:'covid_rat', label:'RAT', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'covid_pcr', label:'RT-PCR', unit:'', type:'text', placeholder:'Detected / Not detected'},
 {id:'covid_ct', label:'Ct value',unit:'', type:'text', placeholder:'e.g. 25.6 (N gene)'},
 ]
 },
 'Scrub typhus IgM': {
 category:'Serology',
 fields:[{id:'scrub', label:'Scrub typhus IgM', unit:'', type:'text', placeholder:'Positive / Negative / OD value'}]
 },
 'Brucella serology': {
 category:'Serology',
 fields:[
 {id:'bruc_rbt', label:'Rose Bengal test', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'bruc_sat', label:'SAT titre', unit:'', type:'text', placeholder:'1:80 / 1:160 / 1:320…'},
 ]
 },

 // ── LIVER SPECIFIC ──
 'Hepatitis panel': {
 category:'Hepatology',
 fields:[
 {id:'hep_hav', label:'Anti-HAV IgM', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hep_hev', label:'Anti-HEV IgM', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hep_hbsag',label:'HBsAg', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hep_hcv', label:'Anti-HCV', unit:'', type:'text', placeholder:'Positive / Negative'},
 ]
 },
 'AFP (Alpha-fetoprotein)': {
 category:'Hepatology',
 fields:[{id:'afp', label:'AFP', unit:'ng/mL', type:'number', step:'0.1'}]
 },
 'Liver biopsy': {
 category:'Hepatology',
 fields:[
 {id:'bx_grade', label:'Grade', unit:'', type:'text', placeholder:'Grade 0-4 (inflammation)'},
 {id:'bx_stage', label:'Stage', unit:'', type:'text', placeholder:'Stage 0-4 (fibrosis)'},
 {id:'bx_hist', label:'Histology', unit:'', type:'textarea', span:'full'},
 ]
 },

 // ── RENAL ──
 'Urine protein creatinine ratio': {
 category:'Nephrology',
 fields:[
 {id:'pcr', label:'Urine PCR', unit:'mg/mmol', type:'number', step:'0.1'},
 {id:'spot_prot', label:'Spot protein', unit:'mg/dL', type:'number'},
 {id:'spot_creat',label:'Spot creatinine', unit:'mg/dL', type:'number'},
 ]
 },
 '24-hr urine protein': {
 category:'Nephrology',
 fields:[
 {id:'upr_24', label:'24h protein', unit:'mg/day', type:'number'},
 {id:'upr_vol', label:'Urine volume', unit:'mL/24hr', type:'number'},
 ]
 },
 'Renal biopsy': {
 category:'Nephrology',
 fields:[
 {id:'rbx_if', label:'IF', unit:'', type:'textarea', span:'full', placeholder:'IgG +++ mesangial / IgA +…'},
 {id:'rbx_lm', label:'LM', unit:'', type:'textarea', span:'full'},
 {id:'rbx_em', label:'EM', unit:'', type:'textarea', span:'full'},
 {id:'rbx_dx', label:'Diagnosis', unit:'', type:'text', span:'full', placeholder:'IgA nephropathy / FSGS / MN…'},
 ]
 },

 // ── NEUROLOGY ──
 'CSF analysis': {
 category:'Neurology',
 fields:[
 {id:'csf_appear',label:'Appearance', unit:'', type:'text', placeholder:'Clear / turbid / xanthochromic'},
 {id:'csf_press', label:'Opening pressure',unit:'cmH₂O', type:'number'},
 {id:'csf_cell', label:'Cell count', unit:'/μL', type:'number'},
 {id:'csf_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytes / neutrophils / mixed'},
 {id:'csf_prot', label:'Protein', unit:'mg/dL', type:'number'},
 {id:'csf_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'csf_bgluc', label:'Blood glucose', unit:'mg/dL', type:'number'},
 {id:'csf_ratio', label:'CSF:Blood ratio',unit:'', type:'number', step:'0.01'},
 {id:'csf_afb', label:'AFB smear', unit:'', type:'text', placeholder:'Not seen / seen'},
 {id:'csf_ind', label:'India ink', unit:'', type:'text', placeholder:'Negative / Positive (Cryptococcus)'},
 {id:'csf_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'csf_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'EEG': {
 category:'Neurology',
 fields:[
 {id:'eeg_back', label:'Background activity', unit:'', type:'text', placeholder:'Normal alpha / diffuse slow wave activity'},
 {id:'eeg_dis', label:'Discharges', unit:'', type:'text', placeholder:'None / focal / generalised spike-wave'},
 {id:'eeg_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'MRI Brain': {
 category:'Neurology',
 fields:[
 {id:'mri_b_seq', label:'Sequences', unit:'', type:'text', placeholder:'T1 / T2 / FLAIR / DWI / CE'},
 {id:'mri_b_wm', label:'White matter', unit:'', type:'text', placeholder:'Normal / periventricular T2 hyperintensities'},
 {id:'mri_b_gm', label:'Grey matter', unit:'', type:'text', placeholder:'Normal / cortical atrophy'},
 {id:'mri_b_dif', label:'Diffusion', unit:'', type:'text', placeholder:'No restricted diffusion / acute infarct in…'},
 {id:'mri_b_enh', label:'Enhancement', unit:'', type:'text', placeholder:'None / ring / homogeneous'},
 {id:'mri_b_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // ── RESPIRATORY ──
 'Spirometry / PFT': {
 category:'Respiratory',
 fields:[
 {id:'fvc', label:'FVC', unit:'L', type:'number', step:'0.01'},
 {id:'fev1', label:'FEV1', unit:'L', type:'number', step:'0.01'},
 {id:'fev1fvc',label:'FEV1/FVC', unit:'%', type:'number', step:'0.1'},
 {id:'fef', label:'FEF 25-75%', unit:'L/s', type:'number', step:'0.01'},
 {id:'dlco', label:'DLCO', unit:'%pred', type:'number'},
 {id:'pft_pat',label:'Pattern', unit:'', type:'text', placeholder:'Normal / Obstructive / Restrictive / Mixed'},
 {id:'bdresp', label:'BD response', unit:'', type:'text', placeholder:'Positive (+12% / +200mL) / Negative'},
 ]
 },
 'Sputum routine': {
 category:'Respiratory',
 fields:[
 {id:'sp_colour', label:'Colour', unit:'', type:'text', placeholder:'Mucoid / purulent / bloodstained'},
 {id:'sp_grams', label:'Gram stain',unit:'', type:'text', placeholder:'Gram +ve cocci / Gram -ve rods / No organisms'},
 ]
 },
 'Pleural fluid analysis': {
 category:'Respiratory',
 fields:[
 {id:'pf_appear', label:'Appearance', unit:'', type:'text', placeholder:'Straw / turbid / haemorrhagic'},
 {id:'pf_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'pf_ldh', label:'LDH', unit:'U/L', type:'number'},
 {id:'pf_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'pf_cell', label:'Cell count', unit:'/μL', type:'number'},
 {id:'pf_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytic / neutrophilic'},
 {id:'pf_light', label:'Light\'s criteria', unit:'', type:'text', placeholder:'Exudate / Transudate'},
 {id:'pf_afb', label:'AFB', unit:'', type:'text', placeholder:'Not seen / seen'},
 {id:'pf_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'pf_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'pf_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells / adenocarcinoma cells…'},
 ]
 },
 'BALF / Bronchoscopy': {
 category:'Respiratory',
 fields:[
 {id:'bal_cell', label:'Cellularity', unit:'', type:'text', placeholder:'Macrophages / neutrophils / lymphocytes'},
 {id:'bal_afb', label:'AFB smear', unit:'', type:'text', placeholder:'Not seen / 1+ / 2+'},
 {id:'bal_cult', label:'BAL culture', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'bal_cyto', label:'Cytology', unit:'', type:'text', placeholder:'Benign / atypical cells'},
 {id:'bal_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // ── IMAGING (additional) ──
 'CT Head': {
 category:'Imaging',
 fields:[
 {id:'cth_bleed',label:'Bleed', unit:'', type:'text', placeholder:'None / ICH in _ / SAH / SDH / EDH'},
 {id:'cth_inf', label:'Infarct', unit:'', type:'text', placeholder:'None / hypodense area in…'},
 {id:'cth_mass', label:'Mass lesion', unit:'', type:'text', placeholder:'None / ring enhancing in…'},
 {id:'cth_vent', label:'Ventricles', unit:'', type:'text', placeholder:'Normal / dilated / midline shift'},
 {id:'cth_bone', label:'Bony changes', unit:'', type:'text', placeholder:'Normal / fracture in…'},
 {id:'cth_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'CECT Abdomen': {
 category:'Imaging',
 fields:[
 {id:'ceca_liver', label:'Liver', unit:'', type:'text', placeholder:'Normal / fatty / cirrhotic / lesion in…'},
 {id:'ceca_panc', label:'Pancreas', unit:'', type:'text', placeholder:'Normal / bulky / peripancreatic fat stranding'},
 {id:'ceca_spleen', label:'Spleen', unit:'', type:'text', placeholder:'Normal / splenomegaly _cm'},
 {id:'ceca_kidney', label:'Kidneys', unit:'', type:'text', placeholder:'Normal / hydronephrosis / stone in…'},
 {id:'ceca_nodes', label:'Nodes', unit:'', type:'text', placeholder:'Not enlarged / para-aortic / mesenteric…'},
 {id:'ceca_free', label:'Free fluid',unit:'', type:'text', placeholder:'None / mild / moderate ascites'},
 {id:'ceca_bowel', label:'Bowel', unit:'', type:'text', placeholder:'Normal / bowel wall thickening…'},
 {id:'ceca_imp', label:'Impression',unit:'', type:'textarea', span:'full'},
 ]
 },
 'USG KUB': {
 category:'Imaging',
 fields:[
 {id:'kub_right', label:'Right kidney', unit:'cm', type:'text', placeholder:'9.5 / normal / hydronephrosis'},
 {id:'kub_left', label:'Left kidney', unit:'cm', type:'text', placeholder:'9.5 / normal / hydronephrosis'},
 {id:'kub_stone', label:'Calculi', unit:'', type:'text', placeholder:'None / R renal pelvis _mm / ureter'},
 {id:'kub_blad', label:'Bladder', unit:'', type:'text', placeholder:'Normal / wall thickening / residual _mL'},
 {id:'kub_prostate',label:'Prostate', unit:'cc', type:'text', placeholder:'_cc / normal / enlarged BPH'},
 {id:'kub_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'MRI Spine': {
 category:'Imaging',
 fields:[
 {id:'mrs_level', label:'Level', unit:'', type:'text', placeholder:'C4-5 / L4-5 / L5-S1'},
 {id:'mrs_disc', label:'Disc', unit:'', type:'text', placeholder:'Normal / prolapse / bulge / HIVD'},
 {id:'mrs_canal', label:'Canal', unit:'', type:'text', placeholder:'Normal calibre / stenosis'},
 {id:'mrs_cord', label:'Cord signal', unit:'', type:'text', placeholder:'Normal / T2 hyperintensity at…'},
 {id:'mrs_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'PET-CT': {
 category:'Imaging',
 fields:[
 {id:'pet_site', label:'FDG-avid sites', unit:'', type:'textarea', span:'full', placeholder:'Mediastinal nodes SUVmax _ / liver lesion SUVmax _'},
 {id:'pet_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'Bone scan': {
 category:'Imaging',
 fields:[
 {id:'bscan_sites', label:'Uptake sites', unit:'', type:'textarea', span:'full', placeholder:'Increased uptake at L3 / no abnormal uptake'},
 {id:'bscan_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'Doppler (Venous)': {
 category:'Imaging',
 fields:[
 {id:'dvt_side', label:'Side', unit:'', type:'text', placeholder:'Right / Left / Bilateral'},
 {id:'dvt_site', label:'Site of DVT', unit:'', type:'text', placeholder:'Femoral / popliteal / calf veins'},
 {id:'dvt_comp', label:'Compressibility',unit:'',type:'text', placeholder:'Non-compressible / compressible'},
 {id:'dvt_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // ── TUMOR MARKERS ──
 'Tumor markers': {
 category:'Oncology',
 fields:[
 {id:'cea', label:'CEA', unit:'ng/mL', type:'number', step:'0.1'},
 {id:'ca125',label:'CA-125', unit:'U/mL', type:'number', step:'0.1'},
 {id:'ca199',label:'CA 19-9', unit:'U/mL', type:'number', step:'0.1'},
 {id:'ca153',label:'CA 15-3', unit:'U/mL', type:'number', step:'0.1'},
 {id:'afp_tm',label:'AFP', unit:'ng/mL', type:'number', step:'0.1'},
 {id:'psa', label:'PSA', unit:'ng/mL', type:'number', step:'0.01'},
 {id:'fpsa', label:'Free PSA',unit:'ng/mL', type:'number', step:'0.01'},
 {id:'bhcg', label:'β-hCG', unit:'mIU/mL', type:'number'},
 ]
 },

 // ── ENDOCRINE ──
 'FSH / LH / Testosterone': {
 category:'Endocrine',
 fields:[
 {id:'fsh', label:'FSH', unit:'mIU/mL', type:'number', step:'0.1'},
 {id:'lh', label:'LH', unit:'mIU/mL', type:'number', step:'0.1'},
 {id:'testo',label:'Testosterone',unit:'ng/dL', type:'number'},
 {id:'e2', label:'Estradiol', unit:'pg/mL', type:'number', step:'0.1'},
 ]
 },
 'Prolactin': {
 category:'Endocrine',
 fields:[{id:'prl', label:'Prolactin', unit:'ng/mL', type:'number', step:'0.1'}]
 },
 'IGF-1': {
 category:'Endocrine',
 fields:[{id:'igf1', label:'IGF-1', unit:'ng/mL', type:'number'}]
 },
 'ACTH': {
 category:'Endocrine',
 fields:[{id:'acth', label:'ACTH', unit:'pg/mL', type:'number', step:'0.1'}]
 },

 // ── STOOL ──
 'Stool routine': {
 category:'Stool',
 fields:[
 {id:'st_colour', label:'Colour', unit:'', type:'text', placeholder:'Brown / black / pale / bloody'},
 {id:'st_consist',label:'Consistency', unit:'', type:'text', placeholder:'Formed / loose / watery / mucoid'},
 {id:'st_rbc', label:'RBC', unit:'/HPF', type:'text', placeholder:'Nil / occasional / many'},
 {id:'st_pus', label:'Pus cells', unit:'/HPF', type:'text', placeholder:'0-2 / 5-10 / >10'},
 {id:'st_para', label:'Parasites', unit:'', type:'text', placeholder:'Not seen / E.histolytica cysts / Giardia'},
 {id:'st_fat', label:'Fat globules',unit:'', type:'text', placeholder:'Absent / present'},
 {id:'st_ob', label:'Occult blood',unit:'', type:'text', placeholder:'Negative / Positive'},
 ]
 },
 'Stool culture': {
 category:'Stool',
 fields:[
 {id:'stc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / Salmonella / E.coli O157…'},
 {id:'stc_sens', label:'Sensitivity', unit:'', type:'textarea', span:'full'},
 ]
 },
 'H. pylori (stool Ag / breath test)': {
 category:'Stool',
 fields:[
 {id:'hp_stool', label:'Stool Antigen', unit:'', type:'text', placeholder:'Positive / Negative'},
 {id:'hp_ubt', label:'Urea Breath Test', unit:'', type:'text', placeholder:'Positive / Negative'},
 ]
 },

 // ── CARDIOLOGY (additional) ──
 'Holter Monitor': {
 category:'Cardiology',
 fields:[
 {id:'holt_dur', label:'Duration', unit:'hr', type:'number'},
 {id:'holt_rate', label:'Mean HR', unit:'/min', type:'number'},
 {id:'holt_vt', label:'VT runs', unit:'', type:'text', placeholder:'None / _episodes of NSVT'},
 {id:'holt_svt', label:'SVT', unit:'', type:'text', placeholder:'None / _ episodes'},
 {id:'holt_pause',label:'Pauses', unit:'', type:'text', placeholder:'None / _sec at _'},
 {id:'holt_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'Exercise stress test': {
 category:'Cardiology',
 fields:[
 {id:'est_prot', label:'Protocol', unit:'', type:'text', placeholder:'Bruce / Modified Bruce'},
 {id:'est_mets', label:'METs achieved', unit:'METs', type:'number', step:'0.1'},
 {id:'est_max_hr',label:'Max HR', unit:'%MPHR', type:'number'},
 {id:'est_bp', label:'BP response', unit:'', type:'text', placeholder:'Normal / exaggerated rise'},
 {id:'est_st', label:'ST changes', unit:'', type:'text', placeholder:'None / 1mm horizontal ST depression in V4-V6'},
 {id:'est_sx', label:'Symptoms', unit:'', type:'text', placeholder:'Asymptomatic / angina at _ METs'},
 {id:'est_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'Treadmill Test (TMT)': {
 category:'Cardiology',
 fields:[
 {id:'tmt_res', label:'Result', unit:'', type:'text', placeholder:'Positive / Negative / Inconclusive'},
 {id:'tmt_stage', label:'Stage achieved', unit:'', type:'text', placeholder:'Stage III / completed 9 min'},
 {id:'tmt_st', label:'ST changes', unit:'mm', type:'text', placeholder:'1.5mm horizontal ST depression V4-V6 at _ METs'},
 {id:'tmt_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // ── RHEUMATOLOGY ──
 'Joint aspiration': {
 category:'Rheumatology',
 fields:[
 {id:'ja_colour', label:'Colour', unit:'', type:'text', placeholder:'Clear / yellow / bloody / green'},
 {id:'ja_visc', label:'Viscosity', unit:'', type:'text', placeholder:'High / low / very low'},
 {id:'ja_cell', label:'Cell count', unit:'/μL', type:'number'},
 {id:'ja_pct', label:'PMN %', unit:'%', type:'number'},
 {id:'ja_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'ja_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'ja_crystal',label:'Crystals', unit:'', type:'text', placeholder:'None / urate (gout) / CPPD (pseudogout)'},
 {id:'ja_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'ja_imp', label:'Impression', unit:'', type:'textarea', span:'full', placeholder:'Septic / inflammatory / crystal arthropathy / non-inflammatory'},
 ]
 },
 'DEXA scan': {
 category:'Rheumatology',
 fields:[
 {id:'dexa_ls', label:'Lumbar spine T-score', unit:'', type:'number', step:'0.1'},
 {id:'dexa_fn', label:'Femoral neck T-score', unit:'', type:'number', step:'0.1'},
 {id:'dexa_th', label:'Total hip T-score', unit:'', type:'number', step:'0.1'},
 {id:'dexa_imp', label:'Impression', unit:'', type:'text', placeholder:'Normal / Osteopenia / Osteoporosis'},
 ]
 },

 // ── MISCELLANEOUS ──
 'Wound swab C/S': {
 category:'Microbiology',
 fields:[
 {id:'ws_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / MRSA / Pseudomonas…'},
 {id:'ws_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 {id:'ws_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'Multi-drug resistant / ESBL…'},
 ]
 },
 'Fluid culture (ascites / pleural / pericardial)': {
 category:'Microbiology',
 fields:[
 {id:'fc_site', label:'Site', unit:'', type:'text', placeholder:'Ascites / Pleural / Pericardial'},
 {id:'fc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'fc_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 ]
 },
 'Ascitic fluid analysis': {
 category:'Hepatology',
 fields:[
 {id:'asc_appear', label:'Appearance', unit:'', type:'text', placeholder:'Clear / straw / turbid / bloody'},
 {id:'asc_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'asc_alb', label:'Albumin', unit:'g/dL', type:'number', step:'0.1'},
 {id:'asc_saag', label:'SAAG', unit:'g/dL', type:'number', step:'0.1'},
 {id:'asc_ldh', label:'LDH', unit:'U/L', type:'number'},
 {id:'asc_cell', label:'Cell count', unit:'/μL', type:'number'},
 {id:'asc_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytic / neutrophilic / mixed'},
 {id:'asc_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'asc_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'asc_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells / adenocarcinoma'},
 {id:'asc_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism…'},
 {id:'asc_imp', label:'Impression', unit:'', type:'textarea', span:'full', placeholder:'Portal hypertension / SBP / malignant'},
 ]
 },
 'Pericardial fluid analysis': {
 category:'Cardiology',
 fields:[
 {id:'peri_appear', label:'Appearance', unit:'', type:'text', placeholder:'Serous / haemorrhagic / exudate'},
 {id:'peri_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'peri_cell', label:'Cell count', unit:'/μL', type:'number'},
 {id:'peri_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'peri_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells…'},
 {id:'peri_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth…'},
 ]
 },
 'Bone marrow biopsy': {
 category:'Haematology',
 fields:[
 {id:'bm_cell', label:'Cellularity', unit:'%', type:'number'},
 {id:'bm_blast', label:'Blast %', unit:'%', type:'number'},
 {id:'bm_er', label:'E:M ratio', unit:'', type:'text', placeholder:'1:3 / 1:5 / reversed'},
 {id:'bm_mega', label:'Megakaryocytes', unit:'', type:'text', placeholder:'Adequate / decreased / increased'},
 {id:'bm_inf', label:'Infiltration', unit:'', type:'text', placeholder:'None / metastatic deposits / lymphoma'},
 {id:'bm_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'FNAC': {
 category:'Oncology',
 fields:[
 {id:'fnac_site', label:'Site', unit:'', type:'text', placeholder:'Cervical node / thyroid / breast lump'},
 {id:'fnac_hist', label:'Cytology', unit:'', type:'textarea', span:'full'},
 {id:'fnac_imp', label:'Impression', unit:'', type:'text', placeholder:'Benign reactive / suspicious / malignant'},
 ]
 },
 'HPE (Biopsy report)': {
 category:'Oncology',
 fields:[
 {id:'hpe_site', label:'Site', unit:'', type:'text'},
 {id:'hpe_gross', label:'Gross', unit:'', type:'textarea', span:'full'},
 {id:'hpe_micro', label:'Microscopy', unit:'', type:'textarea', span:'full'},
 {id:'hpe_ihc', label:'IHC', unit:'', type:'textarea', span:'full', placeholder:'ER/PR/HER2 / CD20 / TTF-1…'},
 {id:'hpe_dx', label:'Diagnosis', unit:'', type:'text', span:'full'},
 ]
 },
});

// Investigation categories for picker
const INV_CATEGORIES = {
 'Haematology': ['CBC with DC','Peripheral Smear','Reticulocyte count','ESR','CRP','PT/INR','D-dimer','Fibrinogen','Bleeding time / Clotting time','Bone marrow biopsy'],
 'Biochemistry': ['LFT','RFT + Electrolytes','ABG','Blood glucose','Blood glucose (serial)','HbA1c','Lipid profile','Thyroid profile','Troponin I/T','CPK / CK-MB','BNP / NT-proBNP','Serum Amylase / Lipase','Serum Calcium / Phosphorus / Magnesium','Vitamin B12 / Folate','Vitamin D (25-OH)','Iron studies','Procalcitonin','Ferritin','LDH','Lactate','Ammonia','Uric acid','Serum Protein electrophoresis','Cortisol','Insulin fasting'],
 'Serology': ['Dengue NS1/IgM/IgG','Malaria (RDT / Smear)','Typhoid (Widal / IgM)','Leptospira IgM','Scrub typhus IgM','Brucella serology','COVID-19 (RAT / RT-PCR)','HIV 1&2','HBsAg','Anti-HCV','ANA / Anti-dsDNA','ANCA','Rheumatoid factor / Anti-CCP','Complement C3/C4'],
 'Hepatology': ['Hepatitis panel','AFP (Alpha-fetoprotein)','Ascitic fluid analysis','Liver biopsy'],
 'Nephrology': ['Urine R/M','Urine culture','Urine protein creatinine ratio','24-hr urine protein','Renal biopsy'],
 'Microbiology': ['Blood culture','Sputum C/S','CBNAAT','Sputum AFB','Sputum routine','Wound swab C/S','Fluid culture (ascites / pleural / pericardial)'],
 'Stool': ['Stool routine','Stool culture','H. pylori (stool Ag / breath test)'],
 'Cardiology': ['ECG','2D Echo','Holter Monitor','Exercise stress test','Treadmill Test (TMT)','Pericardial fluid analysis'],
 'Respiratory': ['Spirometry / PFT','Pleural fluid analysis','BALF / Bronchoscopy'],
 'Neurology': ['CSF analysis','EEG','MRI Brain'],
 'Imaging': ['Chest X-ray PA','USG abdomen','USG KUB','HRCT Chest','CT Head','CT Abdomen','CECT Abdomen','MRI Spine','Doppler (Venous)','PET-CT','Bone scan'],
 'Endocrine': ['FSH / LH / Testosterone','Prolactin','IGF-1','ACTH'],
 'Rheumatology': ['Joint aspiration','DEXA scan'],
 'Oncology': ['Tumor markers','FNAC','HPE (Biopsy report)'],
};

// ══════════════════════════════════════════════════
// DATABASE
// ══════════════════════════════════════════════════
let DB = {
 patients: [],
 encounters: [],
 customDrugs: [],
 settings: { sheetsUrl:'', claudeKey:'', doctorName:'Dr. P' }
};

let GAS_SYNC_STATUS = 'offline';
let _gasSyncTimer = null;
let _gasSyncInFlight = false;
let _gasSyncQueued = false;
const GAS_SYNC_DEBOUNCE_MS = 1200;
const WARDMD_IDB_NAME = 'wardmd_offline';
const WARDMD_IDB_VERSION = 1;
const WARDMD_STORE_STATE = 'app_state';
const WARDMD_STORE_PATIENTS = 'patients';
const WARDMD_STORAGE_KEYS = { db:'db', chats:'chats', ui:'ui' };
let _wardDbPromise = null;

let UI = {
 view:'census', patientId:null, subTab:'overview', roundIdx:0, editMode:false,
 invTemplate:null, invEditId:null
};

// IndexedDB is the main offline store for the app.
function openWardMdStorage(){
 if(_wardDbPromise)return _wardDbPromise;
 _wardDbPromise=new Promise((resolve,reject)=>{
  if(!window.indexedDB){
   reject(new Error('IndexedDB not supported'));
   return;
  }
  const req=indexedDB.open(WARDMD_IDB_NAME,WARDMD_IDB_VERSION);
  req.onupgradeneeded=event=>{
   const db=event.target.result;
   if(!db.objectStoreNames.contains(WARDMD_STORE_STATE)){
    db.createObjectStore(WARDMD_STORE_STATE,{keyPath:'key'});
   }
   if(!db.objectStoreNames.contains(WARDMD_STORE_PATIENTS)){
    const patientStore=db.createObjectStore(WARDMD_STORE_PATIENTS,{keyPath:'id'});
    patientStore.createIndex('nameLower','nameLower',{unique:false});
   }
  };
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error('Failed to open IndexedDB'));
 });
 return _wardDbPromise;
}

function idbRequest(req){
 return new Promise((resolve,reject)=>{
  req.onsuccess=()=>resolve(req.result);
  req.onerror=()=>reject(req.error||new Error('IndexedDB request failed'));
 });
}

async function getStateRecord(key){
 const db=await openWardMdStorage();
 const tx=db.transaction(WARDMD_STORE_STATE,'readonly');
 return await idbRequest(tx.objectStore(WARDMD_STORE_STATE).get(key));
}

async function putStateRecord(key,value){
 const db=await openWardMdStorage();
 const tx=db.transaction(WARDMD_STORE_STATE,'readwrite');
 tx.objectStore(WARDMD_STORE_STATE).put({key,value});
 return await new Promise((resolve,reject)=>{
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error('IndexedDB write failed'));
  tx.onabort=()=>reject(tx.error||new Error('IndexedDB write aborted'));
 });
}

function normalizePatientForStore(patient){
 const diagnoses=Array.isArray(patient?.diagnoses)?patient.diagnoses.filter(Boolean):[];
 const treatmentList=Array.isArray(patient?.treatments)&&patient.treatments.length
  ?patient.treatments
  :(Array.isArray(patient?.antibiotics)?patient.antibiotics:[]);
 const diagnosisText=Array.isArray(patient?.diagnosis)
  ?patient.diagnosis.filter(Boolean).join(', ')
  :(patient?.diagnosis||diagnoses.join(', '));
 const treatmentText=Array.isArray(patient?.treatment)
  ?patient.treatment.filter(Boolean).join(', ')
  :(patient?.treatment||treatmentList.map(item=>{
   if(typeof item==='string')return item;
   if(item&&typeof item==='object')return item.name||item.drug||item.title||'';
   return '';
  }).filter(Boolean).join(', '));
 return {
  id:patient?.id||uid(),
  name:patient?.name||'',
  nameLower:(patient?.name||'').toLowerCase(),
  age:patient?.age||'',
  diagnosis:diagnosisText,
  treatment:treatmentText,
  // Keep the full patient so the current UI can continue using the same shape.
  raw:patient
 };
}

async function replacePatientsStore(patients){
 const db=await openWardMdStorage();
 const tx=db.transaction(WARDMD_STORE_PATIENTS,'readwrite');
 const store=tx.objectStore(WARDMD_STORE_PATIENTS);
 store.clear();
 (patients||[]).forEach(patient=>store.put(normalizePatientForStore(patient)));
 return await new Promise((resolve,reject)=>{
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error('Patient store update failed'));
  tx.onabort=()=>reject(tx.error||new Error('Patient store update aborted'));
 });
}

async function saveAllOfflineData(){
 ensureDbShape();
 syncLegacyPatientsToEncounters();
 await putStateRecord(WARDMD_STORAGE_KEYS.db,DB);
 await putStateRecord(WARDMD_STORAGE_KEYS.chats,window._aiChats||{});
 await putStateRecord(WARDMD_STORAGE_KEYS.ui,{
  view:UI.view,
  patientId:UI.patientId,
  subTab:UI.subTab,
  txCatFilter:UI.txCatFilter,
  _txCat:UI._txCat
 });
 await replacePatientsStore(DB.patients);
}

async function loadAllOfflineData(){
 const dbRecord=await getStateRecord(WARDMD_STORAGE_KEYS.db);
 const chatRecord=await getStateRecord(WARDMD_STORAGE_KEYS.chats);
 const uiRecord=await getStateRecord(WARDMD_STORAGE_KEYS.ui);
 if(dbRecord&&dbRecord.value&&typeof dbRecord.value==='object')DB=dbRecord.value;
 if(chatRecord&&chatRecord.value&&typeof chatRecord.value==='object')window._aiChats=chatRecord.value;
 if(uiRecord&&uiRecord.value&&typeof uiRecord.value==='object'){
  const s=uiRecord.value;
  UI.view='census';
  UI.patientId=null;
  UI.subTab=s.subTab||'overview';
  UI.txCatFilter=s.txCatFilter||'All';
  UI._txCat=s._txCat||'Antibiotic';
 }
 ensureDbShape();
}

// This runs once to rescue data from older localStorage-based builds.
async function migrateLegacyLocalStorage(){
 try{
  const existing=await getStateRecord(WARDMD_STORAGE_KEYS.db);
  if(existing&&existing.value)return;
 }catch(e){
  return;
 }
 try{
  const rawDb=localStorage.getItem('wardmd_v1');
  const rawChats=localStorage.getItem('wardmd_chats');
  const rawUi=localStorage.getItem('wardmd_ui');
  if(rawDb){
   try{DB=JSON.parse(rawDb);}catch(e){}
   ensureDbShape();
   syncLegacyPatientsToEncounters();
   await putStateRecord(WARDMD_STORAGE_KEYS.db,DB);
   await replacePatientsStore(DB.patients);
  }
  if(rawChats){
   try{window._aiChats=JSON.parse(rawChats);}catch(e){}
   await putStateRecord(WARDMD_STORAGE_KEYS.chats,window._aiChats||{});
  }
  if(rawUi){
   try{
    const s=JSON.parse(rawUi);
    await putStateRecord(WARDMD_STORAGE_KEYS.ui,{
     view:s.view||'census',
     patientId:s.patientId||null,
     subTab:s.subTab||'overview',
     txCatFilter:s.txCatFilter||'All',
     _txCat:s._txCat||'Antibiotic'
    });
   }catch(e){}
  }
  localStorage.removeItem('wardmd_v1');
  localStorage.removeItem('wardmd_chats');
  localStorage.removeItem('wardmd_ui');
 }catch(e){}
}

function dbSave(opts={}){
 ensureDbShape();
 syncLegacyPatientsToEncounters();
 saveAllOfflineData().catch(()=>{});
 if(!opts.skipRemoteSync)scheduleGasSync();
}
function scheduleGasSync(){
 if(_gasSyncTimer)clearTimeout(_gasSyncTimer);
 GAS_SYNC_STATUS='syncing';
 renderHeader();
 _gasSyncTimer=setTimeout(()=>{
  _gasSyncTimer=null;
  syncToGAS();
 },GAS_SYNC_DEBOUNCE_MS);
}
async function gasLoad(){
 try{
  const url=DB.settings?.sheetsUrl;
  if(!url)return;
  const res=await fetch(url+'?action=load');
  const remoteDb=await res.json();
  if(!res.ok||!remoteDb||typeof remoteDb!=='object')return;
  DB=remoteDb;
  ensureDbShape();
  dbSave({skipRemoteSync:true});
  GAS_SYNC_STATUS='synced';
  render();
 }catch(e){}
}
function dbLoad(){
 ensureDbShape();
 return loadAllOfflineData().catch(()=>{ensureDbShape();});
}

function chatSave(){
 try{
 // Only save text content — strip binary file data to keep storage small
 const clean={};
 Object.entries(window._aiChats||{}).forEach(([k,msgs])=>{
 clean[k]=msgs.map(m=>({role:m.role,content:m.content}));
 });
 window._aiChats=clean;
 putStateRecord(WARDMD_STORAGE_KEYS.chats,clean).catch(()=>{});
 }catch(e){}
}
function chatLoad(){
 return getStateRecord(WARDMD_STORAGE_KEYS.chats).then(record=>{
  if(record&&record.value&&typeof record.value==='object')window._aiChats=record.value;
 }).catch(()=>{});
}
function uiSave(){
 const saveView=['census','patient-detail'].includes(UI.view)?UI.view:'census';
 putStateRecord(WARDMD_STORAGE_KEYS.ui,{
  view:saveView,
  patientId:saveView==='patient-detail'?UI.patientId:null,
  subTab:UI.subTab,
  txCatFilter:UI.txCatFilter,
  _txCat:UI._txCat
 }).catch(()=>{});
}
function uiLoad(){
 return getStateRecord(WARDMD_STORAGE_KEYS.ui).then(record=>{
  if(record&&record.value&&typeof record.value==='object'){
   const s=record.value;
   UI.view='census';
   UI.patientId=null;
   UI.subTab=s.subTab||'overview';
   UI.txCatFilter=s.txCatFilter||'All';
   UI._txCat=s._txCat||'Antibiotic';
  }
 }).catch(()=>{});
}

// Small helper APIs for simple patient storage and search.
async function addPatientOffline(patientData){
 const patient=normalizePatientForStore(patientData);
 const db=await openWardMdStorage();
 const tx=db.transaction(WARDMD_STORE_PATIENTS,'readwrite');
 tx.objectStore(WARDMD_STORE_PATIENTS).put({
  id:patient.id,
  name:patient.name,
  nameLower:patient.name.toLowerCase(),
  age:patient.age,
  diagnosis:patient.diagnosis,
  treatment:patient.treatment,
  raw:patient
 });
 await new Promise((resolve,reject)=>{
  tx.oncomplete=()=>resolve(true);
  tx.onerror=()=>reject(tx.error||new Error('Patient add failed'));
  tx.onabort=()=>reject(tx.error||new Error('Patient add aborted'));
 });
 return patient;
}

async function fetchAllPatientsOffline(){
 const db=await openWardMdStorage();
 const tx=db.transaction(WARDMD_STORE_PATIENTS,'readonly');
 const rows=await idbRequest(tx.objectStore(WARDMD_STORE_PATIENTS).getAll());
 return (rows||[]).map(row=>({
  id:row.id,
  name:row.name,
  age:row.age,
  diagnosis:row.diagnosis||'',
  treatment:row.treatment||''
 }));
}

async function searchPatientsByNameOffline(nameQuery){
 const query=(nameQuery||'').trim().toLowerCase();
 if(!query)return fetchAllPatientsOffline();
 const patients=await fetchAllPatientsOffline();
 return patients.filter(patient=>patient.name.toLowerCase().includes(query));
}

// Expose a tiny offline API so future screens or Capacitor code can reuse it.
window.WardMDStorage={
 addPatient:addPatientOffline,
 fetchAllPatients:fetchAllPatientsOffline,
 searchPatientByName:searchPatientsByNameOffline
};

async function addPatient(patientData){return addPatientOffline(patientData);}
async function fetchAllPatients(){return fetchAllPatientsOffline();}
async function searchPatientByName(nameQuery){return searchPatientsByNameOffline(nameQuery);}

function registerOfflineSupport(){
 // Web builds can use a service worker for offline shell caching.
 // Capacitor usually skips this because it does not run on http/https.
 if(!('serviceWorker' in navigator))return;
 if(!/^https?:$/i.test(location.protocol))return;
 navigator.serviceWorker.register('./service-worker.js').catch(()=>{});
}

function ensureDbShape(){
 if(!Array.isArray(DB.patients))DB.patients=[];
 if(!Array.isArray(DB.encounters))DB.encounters=[];
 if(!Array.isArray(DB.customDrugs))DB.customDrugs=[];
 if(!DB.settings)DB.settings={ sheetsUrl:'', claudeKey:'', doctorName:'Dr. P' };
 if(!DB.settings.doctorName)DB.settings.doctorName='Dr. P';
 if(DB._encounterVersion!==1)DB._encounterVersion=1;
}

function createEncounter(patientId, type, seed={}){
 const encounter={
  id:seed.id||uid(),
  patientId,
  type,
  status:seed.status||(type==='ipd'?'active':'completed'),
  startDate:seed.startDate||today(),
  endDate:seed.endDate||'',
  sourceEncounterId:seed.sourceEncounterId||null,
  legacyRef:seed.legacyRef||'',
  ward:seed.ward||'',
  bed:seed.bed||'',
  diagnoses:[...(seed.diagnoses||[])],
  notes:cloneData(seed.notes)||[],
  investigations:cloneData(seed.investigations)||[],
  treatments:cloneData(seed.treatments)||[],
  movements:cloneData(seed.movements)||[],
  followUpDate:seed.followUpDate||'',
  followUpNote:seed.followUpNote||'',
  dischargeDate:seed.dischargeDate||'',
  dischargeCondition:seed.dischargeCondition||''
 };
 DB.encounters.push(encounter);
 return encounter;
}

function getEncounter(id){return (DB.encounters||[]).find(e=>e.id===id);}
function getPatientEncounters(patientId){return (DB.encounters||[]).filter(e=>e.patientId===patientId).slice().sort(sortByDateDesc);}
function getLatestEncounter(patientId, types=null){
 const list=getPatientEncounters(patientId).filter(e=>!types||(Array.isArray(types)?types:[types]).includes(e.type));
 return list[0]||null;
}
function getActiveIpdEncounters(){return (DB.encounters||[]).filter(e=>e.type==='ipd'&&e.status==='active').slice().sort(sortByDateDesc);}
function getRecentOpdEncounters(limit=50){return (DB.encounters||[]).filter(e=>e.type==='opd').slice().sort(sortByDateDesc).slice(0,limit);}
function getRecentFollowupEncounters(limit=50){return (DB.encounters||[]).filter(e=>e.type==='followup').slice().sort(sortByDateDesc).slice(0,limit);}

function syncEncounterFromPatient(p, encounter){
 if(!p||!encounter)return;
 encounter.ward=p.currentWard||encounter.ward||'';
 encounter.bed=p.bed||encounter.bed||'';
 encounter.startDate=p.admitDate||encounter.startDate||today();
 encounter.diagnoses=[...(p.diagnoses||[])];
 encounter.notes=cloneData(p.notes)||[];
 encounter.investigations=cloneData(p.investigations)||[];
 encounter.treatments=cloneData(getTreatments(p))||[];
 encounter.movements=cloneData(p.movements)||[];
 encounter.dischargeDate=p.dischargeDate||encounter.dischargeDate||'';
 encounter.dischargeCondition=p.dischargeCondition||encounter.dischargeCondition||'';
 if(p.discharged){
  encounter.status='discharged';
  encounter.endDate=p.dischargeDate||encounter.endDate||today();
 }else if(encounter.type==='ipd'){
  encounter.status='active';
  encounter.endDate='';
 }
}

function syncLegacyPatientsToEncounters(){
 ensureDbShape();
 const byLegacy=new Map((DB.encounters||[]).filter(e=>e.legacyRef).map(e=>[e.legacyRef,e]));
 DB.patients.forEach(p=>{
  if(!p)return;
  const primaryRef='legacy-primary:'+p.id;
  let primary=byLegacy.get(primaryRef);
  if(!primary){
   primary=createEncounter(p.id,p.currentWard==='OPD'?'opd':'ipd',{
    legacyRef:primaryRef,
    status:p.currentWard==='OPD'?'completed':(p.discharged?'discharged':'active'),
    startDate:p.admitDate||today(),
    endDate:p.dischargeDate||'',
    ward:p.currentWard||'',
    bed:p.bed||'',
    diagnoses:p.diagnoses||[],
    notes:p.notes||[],
    investigations:p.investigations||[],
    treatments:getTreatments(p),
    movements:p.movements||[],
    dischargeDate:p.dischargeDate||'',
    dischargeCondition:p.dischargeCondition||''
  });
   byLegacy.set(primaryRef,primary);
  }
  const activeEnc=p.activeEncounterId?getEncounter(p.activeEncounterId):null;
  if(activeEnc&&activeEnc.type==='ipd'&&!p.discharged){
   syncEncounterFromPatient(p,activeEnc);
  }else if(primary.type==='ipd'){
   syncEncounterFromPatient(p,primary);
   if(!p.activeEncounterId&&!p.discharged)p.activeEncounterId=primary.id;
  }

  (p.opdVisits||[]).forEach(v=>{
   const ref='legacy-opdvisit:'+p.id+':'+v.id;
   if(byLegacy.has(ref))return;
   createEncounter(p.id,'followup',{
    legacyRef:ref,
    status:'completed',
    startDate:v.date||today(),
    endDate:v.date||today(),
    diagnoses:(v.diagnosis||'').split(/\n|,/).map(x=>x.trim()).filter(Boolean),
    notes:[{id:v.id||uid(),timestamp:v.timestamp||new Date((v.date||today())+'T09:00:00').toISOString(),vitals:v.vitals||{},io:{},subjective:v.cc||'',plan:v.plan||'',photos:[]}],
    investigations:(v.investigations||[]).map(name=>({id:uid(),name,orderedDate:v.date||today(),status:'pending',result:'',structuredData:null,resultDate:null})),
    treatments:[...((v.medications||[]).map(m=>({id:m.id||uid(),category:'Other',name:m.name,dose:m.newDose||m.dose||'',route:m.route||'',freq:m.newFreq||m.freq||'',startDate:v.date||today(),stopped:false}))),...((v.newMedications||[]).map(m=>({id:m.id||uid(),category:'Other',name:m.name,dose:m.dose||'',route:m.route||'',freq:m.freq||'',startDate:v.date||today(),stopped:false})))],
    followUpDate:v.followUpDate||'',
    followUpNote:v.followUpNote||''
   });
  });
 });
}

// ══════════════════════════════════════════════════
// HELPERS
// ══════════════════════════════════════════════════
const uid = ()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const today = ()=>new Date().toISOString().slice(0,10);


// ── Clinical Input Validation ──
const VITAL_LIMITS = {
  hr:   {min:20,  max:300, label:'Heart Rate',       unit:'/min'},
  spo2: {min:50,  max:100, label:'SpO2',             unit:'%'},
  temp: {min:30,  max:45,  label:'Temperature',      unit:'°C', step:'0.1'},
  rr:   {min:4,   max:80,  label:'Respiratory Rate', unit:'/min'},
  sbp:  {min:40,  max:300, label:'Systolic BP',      unit:'mmHg'},
  dbp:  {min:20,  max:200, label:'Diastolic BP',     unit:'mmHg'},
};

const INV_LIMITS = {
  hb:    {min:1,   max:25,    label:'Haemoglobin',   unit:'g/dL'},
  tlc:   {min:100, max:100000,label:'TLC',            unit:'cells/µL'},
  plt:   {min:1,   max:1500,  label:'Platelets',     unit:'×10³/µL'},
  neut:  {min:0,   max:100,   label:'Neutrophils',   unit:'%'},
  lymph: {min:0,   max:100,   label:'Lymphocytes',   unit:'%'},
  mcv:   {min:50,  max:130,   label:'MCV',           unit:'fL'},
  pcv:   {min:5,   max:75,    label:'PCV',           unit:'%'},
  tbili: {min:0,   max:50,    label:'T.Bilirubin',   unit:'mg/dL'},
  dbili: {min:0,   max:30,    label:'D.Bilirubin',   unit:'mg/dL'},
  sgot:  {min:0,   max:5000,  label:'SGOT/AST',      unit:'U/L'},
  sgpt:  {min:0,   max:5000,  label:'SGPT/ALT',      unit:'U/L'},
  alp:   {min:0,   max:2000,  label:'ALP',           unit:'U/L'},
  tprot: {min:2,   max:12,    label:'Total Protein',  unit:'g/dL'},
  alb:   {min:0.5, max:8,     label:'Albumin',       unit:'g/dL'},
  urea:  {min:5,   max:500,   label:'Urea',          unit:'mg/dL'},
  creat: {min:0.2, max:30,    label:'Creatinine',    unit:'mg/dL'},
  egfr:  {min:0,   max:150,   label:'eGFR',          unit:'mL/min'},
  na:    {min:100, max:180,   label:'Sodium',        unit:'mEq/L'},
  k:     {min:1,   max:10,    label:'Potassium',     unit:'mEq/L'},
  cl:    {min:70,  max:130,   label:'Chloride',      unit:'mEq/L'},
  hco3:  {min:5,   max:50,    label:'Bicarbonate',   unit:'mEq/L'},
  rbs:   {min:20,  max:600,   label:'Blood Sugar',   unit:'mg/dL'},
  fbs:   {min:20,  max:600,   label:'FBS',           unit:'mg/dL'},
  ppbs:  {min:20,  max:800,   label:'PPBS',          unit:'mg/dL'},
  hba1c: {min:3,   max:20,    label:'HbA1c',         unit:'%'},
  ph:    {min:6.8, max:7.8,   label:'pH',            unit:''},
  pco2:  {min:10,  max:100,   label:'pCO2',          unit:'mmHg'},
  po2:   {min:20,  max:600,   label:'pO2',           unit:'mmHg'},
  inr:   {min:0.5, max:15,    label:'INR',           unit:''},
  pt:    {min:5,   max:120,   label:'PT',            unit:'sec'},
};

function validateVitals(vitals){
  const errors=[];
  if(vitals.hr){
    const v=parseFloat(vitals.hr);
    if(isNaN(v)||v<VITAL_LIMITS.hr.min||v>VITAL_LIMITS.hr.max)
      errors.push('HR must be '+VITAL_LIMITS.hr.min+'-'+VITAL_LIMITS.hr.max);
  }
  if(vitals.spo2){
    const v=parseFloat(vitals.spo2);
    if(isNaN(v)||v<VITAL_LIMITS.spo2.min||v>VITAL_LIMITS.spo2.max)
      errors.push('SpO2 must be '+VITAL_LIMITS.spo2.min+'-'+VITAL_LIMITS.spo2.max+'%');
  }
  if(vitals.temp){
    const v=parseFloat(vitals.temp);
    if(isNaN(v)||v<VITAL_LIMITS.temp.min||v>VITAL_LIMITS.temp.max)
      errors.push('Temp must be '+VITAL_LIMITS.temp.min+'-'+VITAL_LIMITS.temp.max+'°C');
  }
  if(vitals.rr){
    const v=parseFloat(vitals.rr);
    if(isNaN(v)||v<VITAL_LIMITS.rr.min||v>VITAL_LIMITS.rr.max)
      errors.push('RR must be '+VITAL_LIMITS.rr.min+'-'+VITAL_LIMITS.rr.max);
  }
  if(vitals.bp){
    const parts=vitals.bp.split('/');
    if(parts.length===2){
      const sbp=parseFloat(parts[0]);const dbp=parseFloat(parts[1]);
      if(isNaN(sbp)||sbp<VITAL_LIMITS.sbp.min||sbp>VITAL_LIMITS.sbp.max)
        errors.push('Systolic BP must be '+VITAL_LIMITS.sbp.min+'-'+VITAL_LIMITS.sbp.max);
      if(isNaN(dbp)||dbp<VITAL_LIMITS.dbp.min||dbp>VITAL_LIMITS.dbp.max)
        errors.push('Diastolic BP must be '+VITAL_LIMITS.dbp.min+'-'+VITAL_LIMITS.dbp.max);
      if(!isNaN(sbp)&&!isNaN(dbp)&&dbp>=sbp)
        errors.push('Diastolic BP must be less than Systolic');
    }
  }
  return errors;
}

function validateInvField(fieldId, value){
  const lim=INV_LIMITS[fieldId];
  if(!lim||!value||String(value).trim()==='')return null;
  const v=parseFloat(value);
  if(isNaN(v))return'Invalid number';
  if(v<lim.min||v>lim.max)return lim.label+': impossible value ('+lim.min+'-'+lim.max+' '+lim.unit+')';
  return null;
}

// Live validation feedback on input
function liveValidate(inputEl, fieldId, limits){
  if(!inputEl||!limits)return;
  const v=parseFloat(inputEl.value);
  const hint=inputEl.parentElement?.querySelector('.val-hint');
  if(inputEl.value===''){ 
    inputEl.classList.remove('val-error');
    if(hint)hint.textContent='';
    return;
  }
  if(isNaN(v)||v<limits.min||v>limits.max){
    inputEl.classList.add('val-error');
    if(hint){hint.textContent='Valid range: '+limits.min+'-'+limits.max+' '+limits.unit;hint.className='val-hint err';}
  } else {
    inputEl.classList.remove('val-error');
    if(hint)hint.textContent='';
  }
}

// ── Chronological sort helpers ──
const sortByDateDesc = (a, b) => new Date(b.timestamp||b.resultDate||b.orderedDate||b.date||0) - new Date(a.timestamp||a.resultDate||a.orderedDate||a.date||0);
const sortByDateAsc  = (a, b) => new Date(a.timestamp||a.resultDate||a.orderedDate||a.date||0) - new Date(b.timestamp||b.resultDate||b.orderedDate||b.date||0);


function fmtDate(d){if(!d)return'—';const dt=new Date(d+'T00:00:00');return dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'});}
function daysSince(d){if(!d)return 0;return Math.max(0,Math.floor((Date.now()-new Date(d+'T00:00:00'))/86400000));}
function hoursSince(iso){if(!iso)return 9999;return(Date.now()-new Date(iso))/3600000;}
const getPatient=id=>DB.patients.find(p=>p.id===id);
const activePatients=()=>DB.patients.filter(p=>!p.discharged&&p.currentWard!=='OPD');
const dischargedPatients=()=>DB.patients.filter(p=>p.discharged);
const getIpdDashboardPatients=()=>getActiveIpdEncounters().map(e=>getPatient(e.patientId)).filter(Boolean);

function getAlerts(p){
 const alerts=[];
 if(p.discharged)return alerts;
 const lastNote=(p.notes||[]).slice().sort(sortByDateDesc)[0];
 const admitHours=(Date.now()-new Date(p.admitDate+'T00:00:00'))/3600000;
 if(admitHours>24&&hoursSince(lastNote?.timestamp)>24)alerts.push({type:'danger',msg:'No entry >24h'});

 getTreatments(p).filter(t=>!t.stopped&&(t.category==='Antibiotic'||CAT_CONFIG[t.category]?.abx)).forEach(abx=>{
 const day=daysSince(abx.startDate)+1;
 if(abx.targetDays){
 if(day>abx.targetDays)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} — OVERDUE! Stop/review`});
 else if(day===abx.targetDays)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} — Last day, review now`});
 else if(day===abx.targetDays-1)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} — Review tomorrow`});
 else if(day>=7&&day%2===0)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day} — Long course, de-escalate?`});
 } else {
 // No target set — alert after day 5
 if(day>=7)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day} — No target set, review!`});
 else if(day>=5)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day} — Set target duration`});
 }
 });

 const pendCt=(p.investigations||[]).filter(i=>i.status==='pending').length;
 if(pendCt>0)alerts.push({type:'info',msg:`${pendCt} pending inv.`});

 // Critical lab value alerts
 scanInvAlerts(p).forEach(a=>alerts.push(a));

 // Hypo alert from glucose log
 const recentGlucose=(p.glucoseLog||[]).filter(e=>{
 return (Date.now()-new Date(e.ts))/3600000<8;
 });
 const hypo=recentGlucose.find(e=>e.value<70);
 const severe=recentGlucose.find(e=>e.value>300);
 if(hypo)alerts.push({type:'danger',msg:`BS ${hypo.value} mg/dL — HYPOGLYCEMIA (<8h ago)`});
 else if(severe)alerts.push({type:'warn',msg:`BS ${severe.value} mg/dL — Severe hyperglycemia`});

 return alerts;
}

function wardBadge(w){
 if(!w)return'';
 const map={ICU:'icu','Semi ICU':'step','General Ward 1':'ward','General Ward 2':'ward','Cabin 101':'dc','Cabin 102':'dc','Cabin 103':'dc','Cabin 104':'dc','Cabin 201':'dc','Cabin 202':'dc','Cabin 203':'dc','Ward':'ward','Step-down':'step',Discharged:'dc'};
 const cls=map[w]||'ward';
 const label={'General Ward 1':'GW-1','General Ward 2':'GW-2','Semi ICU':'SEMI ICU','Step-down':'SEMI ICU','Ward':'WARD',Discharged:'DC'}[w]||w.toUpperCase();
 return`<span class="badge badge-${cls}">${label}</span>`;
}

function abxProgColor(day,target){
 if(!target)return'';
 const pct=(day/target)*100;
 if(pct>=100)return'crit';
 if(pct>=80)return'warn';
 return'';
}

// ══════════════════════════════════════════════════
// REFERENCE RANGES + CLINICAL VALUE CHECKER
// ══════════════════════════════════════════════════
// Each entry: {lo, hi, crit_lo, crit_hi}
// lo/hi = lower/upper bound of normal range
// crit_lo/crit_hi = panic / critical values
// All absent keys mean "no lower/upper limit applies"
const REFERENCE_RANGES = {
 // ── CBC ──
 hb:        {lo:12,  hi:17,   crit_lo:7,    crit_hi:20},
 tlc:       {lo:4000,hi:11000,crit_lo:2000, crit_hi:30000},
 plt:       {lo:150, hi:400,  crit_lo:50,   crit_hi:1000},  // ×10³/μL
 neut:      {lo:40,  hi:75},
 lymph:     {lo:20,  hi:45},
 mono:      {lo:2,   hi:10},
 eosino:    {lo:1,   hi:6,    crit_hi:20},
 mcv:       {lo:80,  hi:100},
 mchc:      {lo:32,  hi:36},
 pcv:       {lo:36,  hi:50},
 retic:     {lo:0.5, hi:2.5},

 // ── LFT ──
 tbili:     {lo:0,   hi:1.2,  crit_hi:10},
 dbili:     {lo:0,   hi:0.3,  crit_hi:5},
 sgot:      {lo:0,   hi:40,   crit_hi:500},
 sgpt:      {lo:0,   hi:40,   crit_hi:500},
 alp:       {lo:40,  hi:130,  crit_hi:1000},
 ggt:       {lo:0,   hi:60,   crit_hi:500},
 tprot:     {lo:6.0, hi:8.3},
 alb:       {lo:3.5, hi:5.0,  crit_lo:2.0},

 // ── RFT + Electrolytes ──
 urea:      {lo:15,  hi:45,   crit_hi:200},
 creat:     {lo:0.6, hi:1.2,  crit_hi:10},
 egfr:      {lo:60,  hi:999,  crit_lo:15},
 na:        {lo:136, hi:145,  crit_lo:125, crit_hi:155},
 k:         {lo:3.5, hi:5.0,  crit_lo:3.0, crit_hi:6.0},
 cl:        {lo:98,  hi:107},
 hco3:      {lo:22,  hi:29,   crit_lo:15,  crit_hi:35},
 phos:      {lo:2.5, hi:4.5},
 ca:        {lo:8.5, hi:10.5, crit_lo:7.0, crit_hi:12.0},
 uricac:    {lo:2.4, hi:7.5,  crit_hi:12},

 // ── ABG ──
 ph:        {lo:7.35,hi:7.45, crit_lo:7.20, crit_hi:7.60},
 pco2:      {lo:35,  hi:45,   crit_lo:25,   crit_hi:70},
 po2:       {lo:80,  hi:100,  crit_lo:60},
 hco3abg:   {lo:22,  hi:26,   crit_lo:15,   crit_hi:35},
 be:        {lo:-2,  hi:2,    crit_lo:-10,  crit_hi:10},
 spo2abg:   {lo:95,  hi:100,  crit_lo:88},
 lactate:   {lo:0,   hi:2.0,  crit_hi:4.0},
 fio2:      {lo:21,  hi:100},

 // ── Blood glucose ──
 bg:        {lo:70,  hi:140,  crit_lo:50,   crit_hi:400},
 fbs:       {lo:70,  hi:100,  crit_lo:50,   crit_hi:300},
 ppbs:      {lo:70,  hi:140,  crit_lo:50,   crit_hi:400},
 rbs:       {lo:70,  hi:200,  crit_lo:50,   crit_hi:400},
 pre_dinner:{lo:70,  hi:130,  crit_lo:50,   crit_hi:400},
 bedtime:   {lo:80,  hi:140,  crit_lo:50,   crit_hi:400},

 // ── HbA1c ──
 hba1c:     {lo:0,   hi:5.7,  crit_hi:12},  // >5.7 pre-DM, >6.5 DM

 // ── Lipids ──
 tc:        {lo:0,   hi:200,  crit_hi:300},
 ldl:       {lo:0,   hi:130,  crit_hi:190},
 hdl:       {lo:40,  hi:999,  crit_lo:30},
 tg:        {lo:0,   hi:150,  crit_hi:500},
 vldl:      {lo:0,   hi:30},

 // ── Thyroid ──
 tsh:       {lo:0.4, hi:4.5,  crit_lo:0.1,  crit_hi:10},
 t3:        {lo:80,  hi:200},
 t4:        {lo:5.0, hi:12.0},
 ft4:       {lo:0.8, hi:1.8},
 ft3:       {lo:2.3, hi:4.2},

 // ── Coagulation ──
 pt:        {lo:11,  hi:14,   crit_hi:30},
 inr:       {lo:0.8, hi:1.2,  crit_hi:5.0},
 aptt:      {lo:25,  hi:40,   crit_hi:80},
 ddimer:    {lo:0,   hi:500,  crit_hi:2000},
 fib:       {lo:200, hi:400,  crit_lo:100},

 // ── Cardiac enzymes ──
 trop:      {lo:0,   hi:0.04, crit_hi:1.0},
 trop_hs:   {lo:0,   hi:14,   crit_hi:100},
 cpk:       {lo:20,  hi:200,  crit_hi:5000},
 ckmb:      {lo:0,   hi:25,   crit_hi:100},
 ckmb_pct:  {lo:0,   hi:6},
 bnp:       {lo:0,   hi:100,  crit_hi:400},
 ntprobnp:  {lo:0,   hi:300,  crit_hi:3000},

 // ── Pancreatic ──
 amylase:   {lo:25,  hi:125,  crit_hi:500},
 lipase:    {lo:0,   hi:60,   crit_hi:300},

 // ── Minerals / Vitamins ──
 ca_s:      {lo:8.5, hi:10.5, crit_lo:7.0, crit_hi:12.0},
 phos_s:    {lo:2.5, hi:4.5},
 mg_s:      {lo:1.7, hi:2.2,  crit_lo:1.2, crit_hi:3.0},
 pthi:      {lo:15,  hi:65},
 b12:       {lo:200, hi:900,  crit_lo:150},
 folate:    {lo:3.0, hi:17,   crit_lo:1.5},
 vitd:      {lo:30,  hi:100,  crit_lo:10},
 serum_fe:  {lo:60,  hi:170},
 tibc:      {lo:240, hi:450},
 sat:       {lo:15,  hi:50,   crit_lo:10},
 ferritin:  {lo:12,  hi:300,  crit_hi:1000},
 ferritin2: {lo:12,  hi:300,  crit_hi:1000},
 ldh:       {lo:140, hi:280,  crit_hi:1000},
 lactate_s: {lo:0.5, hi:2.0,  crit_hi:4.0},
 ammonia:   {lo:15,  hi:45,   crit_hi:100},
 pct:       {lo:0,   hi:0.5,  crit_hi:2.0},
 crp:       {lo:0,   hi:5,    crit_hi:200},
 esr:       {lo:0,   hi:20,   crit_hi:100},

 // ── Endocrine ──
 ua:        {lo:2.4, hi:7.5,  crit_hi:12},
 insulin_f: {lo:2,   hi:25},
 homa_ir:   {lo:0,   hi:2.5,  crit_hi:5},
 cort_am:   {lo:6,   hi:23,   crit_lo:3,  crit_hi:40},
 cort_pm:   {lo:3,   hi:16},
 prl:       {lo:2,   hi:25,   crit_hi:200},
 tsh:       {lo:0.4, hi:4.5,  crit_lo:0.1, crit_hi:10},
 fsh:       {lo:1.5, hi:12},
 lh:        {lo:1.7, hi:8.6},
 testo:     {lo:270, hi:1070},
 igf1:      {lo:115, hi:307},
 acth:      {lo:7,   hi:63},

 // ── Cardiology ──
 ef:        {lo:55,  hi:70,   crit_lo:35},
 pap:       {lo:15,  hi:35,   crit_hi:55},
 ecg_rate:  {lo:60,  hi:100,  crit_lo:40,  crit_hi:150},
 ecg_pr:    {lo:120, hi:200,  crit_hi:300},
 ecg_qrs:   {lo:60,  hi:120,  crit_hi:160},
 ecg_qt:    {lo:350, hi:450,  crit_hi:500},
 est_mets:  {lo:5,   hi:99},

 // ── PFT ──
 fev1fvc:   {lo:70,  hi:100},

 // ── Serum protein ──
 spe_alb:   {lo:55,  hi:68},
 spe_gamma: {lo:11,  hi:22},

 // ── Bone marrow ──
 bm_cell:   {lo:30,  hi:70},
 bm_blast:  {lo:0,   hi:5,    crit_hi:20},

 // ── DEXA (T-scores — lower is worse) ──
 dexa_ls:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},
 dexa_fn:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},
 dexa_th:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},

 // ── Joint fluid ──
 ja_cell:   {lo:0,   hi:2000, crit_hi:50000},
 ja_pct:    {lo:0,   hi:25,   crit_hi:75},

 // ── Renal ──
 pcr:       {lo:0,   hi:30,   crit_hi:300},
 upr_24:    {lo:0,   hi:150,  crit_hi:3500},
};

/**
 * checkRange(fieldId, rawValue) → {status, arrow, label}
 * status: 'normal' | 'low' | 'high' | 'critical'
 */
function checkRange(fieldId, rawValue){
 const ref=REFERENCE_RANGES[fieldId];
 const lim=INV_LIMITS[fieldId];
 const v=parseFloat(String(rawValue).replace(/[^0-9.\-]/g,''));
 if(isNaN(v))return{status:'normal',arrow:'',label:''};

 // Impossible value — data entry error (e.g. Hb=500)
 if(lim&&(v<lim.min||v>lim.max))
  return{status:'critical',arrow:'!!',label:'IMPOSSIBLE (valid: '+lim.min+'–'+lim.max+' '+lim.unit+')'};

 if(!ref)return{status:'normal',arrow:'',label:''};
 const {lo,hi,crit_lo,crit_hi}=ref;

 // Critical low
 if(crit_lo!==undefined && v<=crit_lo)
  return{status:'critical',arrow:'↓↓',label:'CRITICAL LOW'};
 // Critical high
 if(crit_hi!==undefined && v>=crit_hi)
  return{status:'critical',arrow:'↑↑',label:'CRITICAL HIGH'};
 // Low (below normal but not critical)
 if(lo!==undefined && v<lo)
  return{status:'low',arrow:'↓',label:'Low'};
 // High (above normal but not critical)
 if(hi!==undefined && v>hi)
  return{status:'high',arrow:'↑',label:'High'};

 return{status:'normal',arrow:'',label:''};
}

/**
 * scanInvAlerts(p) → array of {type, msg} for getAlerts()
 * Checks every done investigation for critical values.
 */
function scanInvAlerts(p){
 const alerts=[];
 (p.investigations||[]).filter(i=>i.status==='done'&&i.structuredData).forEach(inv=>{
  const tpl=INV_TEMPLATES[inv.name];
  if(!tpl)return;
  tpl.fields.filter(f=>f.type==='number'||f.type==='text').forEach(f=>{
   const raw=inv.structuredData[f.id];
   if(!raw||!String(raw).trim())return;
   const {status,arrow,label}=checkRange(f.id,raw);
   if(status==='critical'){
    alerts.push({type:'danger',msg:`${inv.name}: ${f.label} ${raw} ${f.unit||''} ${arrow} ${label}`});
   }
  });
 });
 return alerts;
}



function serializeInvResult(templateKey, data){
 const tpl = INV_TEMPLATES[templateKey];
 if (!tpl) return data.freeText || '';
 return tpl.fields
 .filter(f => data[f.id] && String(data[f.id]).trim())
 .map(f => {
 const lbl = f.label.split('(')[0].trim();
 const unit = f.unit ? ` ${f.unit}` : '';
 return `${lbl}: ${data[f.id]}${unit}`;
 }).join(' | ');
}

function esc(str){if(!str)return'';return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}

// ══════════════════════════════════════════════════
// RENDER ENGINE
// ══════════════════════════════════════════════════
function render(){
  uiSave();
  renderHeader();
  renderNav();
  // If modal is open, skip content re-render to prevent input loss
  if(document.getElementById('modal-overlay')?.classList.contains('active')){
    return;
  }
  renderContent();
}

function navigate(view,params={}){
 UI.view=view;
 if(params.id!==undefined)UI.patientId=params.id;
 if(params.subTab)UI.subTab=params.subTab;
 if(params.editMode!==undefined)UI.editMode=params.editMode;
 if(params.invTemplate!==undefined)UI.invTemplate=params.invTemplate;
 if(params.invEditId!==undefined)UI.invEditId=params.invEditId;
 if(!['census','opd-dashboard'].includes(view))UI._censusSearch='';
 render();
 document.getElementById("content")?.scrollTo(0,0);
}

function renderHeader(){
 const el=document.getElementById('header');
 const syncDot=`<span class="sync-status-wrap"><span class="sync-status-dot ${GAS_SYNC_STATUS}"></span></span>`;
 let left='',title='',right='';
 if(['census','opd-dashboard'].includes(UI.view)){
  const q=UI._censusSearch||'';
  const isIpd=UI.view==='census';
  const placeholder=isIpd?'Search IPD name, bed, diagnosis…':'Search OPD name, diagnosis…';
  el.innerHTML=`<div class="app-header with-search">
   <div class="hdr-top-row">
   <span class="hdr-logo">Ward<span>MD</span></span>
   <div style="display:flex;gap:6px">
     ${syncDot}
     ${isIpd?`<button class="btn btn-ghost btn-sm" onclick="navigate('ward-round')" title="Ward Round" style="font-size:16px">&#8635;</button>`:''}
     ${isIpd?`<button class="btn btn-ghost btn-sm" onclick="generateCensusReport()" title="Census Report" style="font-size:16px;font-weight:700">&#9776;</button>`:''}
     <button class="btn btn-ghost btn-sm" onclick="navigate('settings')" style="font-size:16px">&#9881;</button>
    </div>
   </div>
   <div class="hdr-search-row">
    <span class="search-icon">🔍</span>
    <input class="census-search-input" id="census-search-input"
     type="search" inputmode="search" autocomplete="off" autocorrect="off" spellcheck="false"
     placeholder="${placeholder}"
     value="${esc(q)}"
     oninput="censusSearch(this.value)">
    ${q?`<button class="search-clear" onclick="censusSearch('')" aria-label="Clear search">×</button>`:''}
   </div>
  </div>`;
  return;
 }
 if(UI.view==='patient-detail'){const p=getPatient(UI.patientId);left=`<button class="back-btn" onclick="navigate('census')">← Back</button>`;title=`<span class="hdr-title">${p?esc(p.name):'Patient'}</span>`;}
 else if(UI.view==='add-patient'){left=`<button class="back-btn" onclick="navigate('census')">× Cancel</button>`;title=`<span class="hdr-title">${UI.editMode?'Edit Patient':'Admit Patient'}</span>`;}
 else if(UI.view==='add-investigation'){left=`<button class="back-btn" onclick="navigate('patient-detail',{id:'${UI.patientId}',subTab:'investigations'})">← Back</button>`;title=`<span class="hdr-title">${UI.invTemplate||(UI.invEditId?'Edit Investigation':'Add Investigation')}</span>`;}
 else if(['add-note','add-antibiotic','movement'].includes(UI.view)){left=`<button class="back-btn" onclick="navigate('patient-detail',{id:'${UI.patientId}'})">← Back</button>`;const map={'add-note':'Add Note','add-antibiotic':'Antibiotic','movement':'Move Patient'};title=`<span class="hdr-title">${map[UI.view]}</span>`;}
 else if(UI.view==='ward-round'){left=`<button class="back-btn" onclick="navigate('census')">← Exit</button>`;title=`<span class="hdr-title"> Ward Round</span>`;}
 else if(UI.view==='dose-calc'){title=`<span class="hdr-title"> Dose Calculator</span>`;}
  else if(UI.view==='calc'){const cp=getPatient(UI.patientId);left=`<button class="back-btn" onclick="history.back()">← Back</button>`;title=`<span class="hdr-title">Calculators${cp?' — '+esc(cp.name):''}</span>`;}
 else if(UI.view==='follow-up'){title=`<span class="hdr-title"> Follow-up OPD</span>`;}
 else if(UI.view==='settings'){left=`<button class="back-btn" onclick="navigate('census')">← Back</button>`;title=`<span class="hdr-title">Settings</span>`;}
 else if(UI.view==='add-treatment'){left=`<button class="back-btn" onclick="navigate('patient-detail',{id:'${UI.patientId}'})">← Back</button>`;title=`<span class="hdr-title">Add Treatment</span>`;}
 else if(UI.view==='archive'){title=`<span class="hdr-title"> Patient Archive</span>`;right=`<div></div>`;}
 else if(UI.view==='opd-visit'){const op=getPatient(UI.patientId);left=`<button class="back-btn" onclick="navigate('patient-detail',{id:'${UI.patientId}'})">← Back</button>`;title=`<span class="hdr-title">OPD Visit${op?' — '+esc(op.name.split(' ')[0]):''}</span>`;}
 el.innerHTML=`<div class="app-header"><div style="min-width:70px">${left}</div><div style="text-align:center">${title}</div><div style="min-width:70px;text-align:right;display:flex;align-items:center;justify-content:flex-end;gap:6px">${syncDot}${right}</div></div>`;
}

function censusSearch(q){
 UI._censusSearch=q;
 // Re-render header to show/hide clear button without losing focus
 const inp=document.getElementById('census-search-input');
 const cursorPos=inp?.selectionStart;
 renderHeader();
 renderContent();
 // Restore focus and cursor after DOM update
 const newInp=document.getElementById('census-search-input');
 if(newInp){
  newInp.focus();
  try{newInp.setSelectionRange(q.length,q.length);}catch(e){}
 }
}

function renderNav(){
 const showNav=['census','opd-dashboard','ward-round','follow-up','dose-calc','archive'].includes(UI.view);
 const el=document.getElementById('bottom-nav');
 if(!showNav){el.innerHTML='';return;}
 const tabs=[
  {id:'census',icon:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/></svg>',label:'IPD'},
  {id:'opd-dashboard',icon:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>',label:'OPD'},
  {id:'follow-up',icon:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg>',label:'Follow-up'},
  {id:'archive',icon:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg>',label:'Archive'},
  {id:'dose-calc',icon:'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 3H5a2 2 0 0 0-2 2v4m6-6h10a2 2 0 0 1 2 2v4M9 3v18m0 0h10a2 2 0 0 0 2-2v-4M9 21H5a2 2 0 0 1-2-2v-4m0 0h18"/></svg>',label:'Doses'}
 ];
 el.innerHTML=`<div class="bottom-nav">${tabs.map(t=>`<button class="nav-btn ${UI.view===t.id?'active':''}" onclick="navigate('${t.id}')"><span class="nav-icon-wrap">${t.icon}</span><span>${t.label}</span></button>`).join('')}</div>`;
}

function vArchive(){
  const q=(UI._archiveQ||'').toLowerCase().trim();
  const all=dischargedPatients().slice().sort((a,b)=>new Date(b.dischargeDate||0)-new Date(a.dischargeDate||0));
  const filtered=q?all.filter(p=>
    p.name?.toLowerCase().includes(q)||
    (p.diagnoses||[]).some(d=>d.toLowerCase().includes(q))||
    (p.ipdNo||'').toLowerCase().includes(q)||
    (p.bed||'').toLowerCase().includes(q)||
    fmtDate(p.dischargeDate).toLowerCase().includes(q)
  ):all;

  const initResults=_renderArchiveList(filtered,'');
  return `<div style="min-height:100%;background:var(--bg)"><div style="padding:10px 12px 6px">
    <div style="position:relative">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" style="position:absolute;left:12px;top:50%;transform:translateY(-50%)"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input class="form-input" id="archive-search" placeholder="Search name, diagnosis, IPD…"
        style="padding-left:36px" value="${esc(q)}" autocomplete="off"
        oninput="archiveSearch(this.value)">
    </div>
  </div>
  <div id="archive-results">${initResults}</div></div>`;
}

function archiveSearch(q){
  UI._archiveQ=q;
  const el=document.getElementById('archive-results');
  if(!el)return;
  const qLow=q.toLowerCase().trim();
  const all=dischargedPatients().slice().sort((a,b)=>new Date(b.dischargeDate||0)-new Date(a.dischargeDate||0));
  const filtered=qLow?all.filter(p=>
    p.name?.toLowerCase().includes(qLow)||
    (p.diagnoses||[]).some(d=>d.toLowerCase().includes(qLow))||
    (p.ipdNo||'').toLowerCase().includes(qLow)||
    (p.bed||'').toLowerCase().includes(qLow)||
    fmtDate(p.dischargeDate).toLowerCase().includes(qLow)
  ):all;
  el.innerHTML=_renderArchiveList(filtered, qLow);
}

/** Renders the archive patient list HTML. filtered=Patient[], q=search query string for highlighting. */
function _renderArchiveList(filtered, q){
  let html='';
  if(!filtered.length && !q){
    return `<div class="empty-state">
      <div class="empty-icon"><svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="1.5"><polyline points="21 8 21 21 3 21 3 8"/><rect x="1" y="3" width="22" height="5"/><line x1="10" y1="12" x2="14" y2="12"/></svg></div>
      <div class="empty-title">Archive is empty</div>
      <div class="empty-sub">Discharged patients will appear here</div>
    </div>`;
  }

  if(!filtered.length){
    return `<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:14px">No results for "${esc(q)}"</div>`;
  }

  // Group by discharge month
  const groups={};
  filtered.forEach(p=>{
    const d=p.dischargeDate||'Unknown';
    const label=d!=='Unknown'?new Date(d).toLocaleDateString('en-IN',{month:'long',year:'numeric'}):'Unknown';
    if(!groups[label])groups[label]=[];
    groups[label].push(p);
  });

  Object.entries(groups).forEach(([month,pts])=>{
    html+=`<div class="sec-hd"><span class="sec-title">${month} (${pts.length})</span></div>`;
    pts.forEach(p=>{
      const los=p.admitDate&&p.dischargeDate?Math.max(0,Math.round((new Date(p.dischargeDate)-new Date(p.admitDate))/(86400000))):'?';
      const dx=(p.diagnoses||[]).slice(0,2).join(', ')||'No diagnosis';
      const opdCount=(p.opdVisits||[]).length;
      html+=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);margin:0 12px 8px;padding:12px 14px;opacity:0.85" onclick="navigate('patient-detail',{id:'${p.id}'})">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px">
          <div>
            <div style="font-weight:800;font-size:15px;font-family:var(--font-display)">${esc(p.name)}</div>
            <div style="font-size:11px;color:var(--text-muted);font-family:var(--font-mono);margin-top:2px">${p.age}y ${p.sex}${p.bed?' · Bed '+p.bed:''}${p.ipdNo?' · IPD: '+p.ipdNo:''}</div>
          </div>
          <div style="text-align:right;flex-shrink:0">
            <div style="font-size:11px;color:var(--text-muted)">DC: ${fmtDate(p.dischargeDate)}</div>
            <div style="font-size:11px;color:var(--text-muted);margin-top:2px">LOS: ${los}d</div>
          </div>
        </div>
        <div style="font-size:12px;color:var(--text-dim);margin-bottom:8px">${esc(dx)}</div>
        ${p.dischargeCondition?`<div style="display:inline-block;font-size:11px;font-weight:700;color:var(--success);background:color-mix(in srgb,var(--success) 12%,transparent);border:1px solid color-mix(in srgb,var(--success) 25%,transparent);border-radius:10px;padding:2px 8px;margin-bottom:8px">${esc(p.dischargeCondition)}</div>`:''}
        ${opdCount?`<div style="font-size:11px;color:var(--primary);margin-bottom:8px">${opdCount} OPD visit${opdCount>1?'s':''} on record</div>`:''}
        <div style="display:flex;gap:6px;flex-wrap:wrap" onclick="event.stopPropagation()">
          <button class="btn btn-primary btn-sm" onclick="navigate('opd-visit',{id:'${p.id}'})">OPD Visit</button>
          <button class="btn btn-ghost btn-sm" onclick="navigate('patient-detail',{id:'${p.id}'})">Full Record</button>
          <button class="btn btn-ghost btn-sm" onclick="restorePatient('${p.id}')">Restore to Active</button>
        </div>
      </div>`;
    });
  });

  return html;
}

// On first render show all
function vArchive_init(){
  setTimeout(()=>{
    const el=document.getElementById('archive-results');
    if(el){
      const all=dischargedPatients().slice().sort((a,b)=>new Date(b.dischargeDate||0)-new Date(a.dischargeDate||0));
      el.innerHTML=_renderArchiveList(all,'');
    }
  },10);
}

function restorePatient(pid){
  const p=getPatient(pid);if(!p)return;
  showModal('Restore: '+p.name,`
    <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:14px;font-size:13px">
      <div style="font-weight:700">${esc(p.name)}</div>
      <div style="color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex} · DC: ${fmtDate(p.dischargeDate||'')} · Dx: ${esc((p.diagnoses||[]).slice(0,2).join(', '))||'—'}</div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Ward</label>
        <select class="form-input" id="rs-ward">
          <option>General Ward 1</option><option>General Ward 2</option>
          <option>ICU</option><option>Semi ICU</option>
          <option>Cabin 101</option><option>Cabin 102</option><option>Cabin 103</option><option>Cabin 104</option>
          <option>Cabin 201</option><option>Cabin 202</option><option>Cabin 203</option>
        </select>
      </div>
      <div class="form-group"><label class="form-label">Bed</label>
        <input class="form-input" id="rs-bed" placeholder="e.g. 5">
      </div>
    </div>
    <div style="font-size:12px;color:var(--text-muted);background:var(--surface2);border-radius:var(--radius-xs);padding:8px 10px;margin-bottom:12px">
      Patient will be restored with existing history intact. Current admission date will be set to today.
    </div>
    <button class="btn btn-primary btn-full" onclick="confirmRestore('${pid}')">Restore to Active Census</button>
  `);
}

function confirmRestore(pid){
  const p=getPatient(pid);if(!p)return;
  // Archive previous discharge info
  if(!p.previousAdmissions)p.previousAdmissions=[];
  p.previousAdmissions.push({
    admitDate:p.admitDate,dischargeDate:p.dischargeDate,
    dischargeCondition:p.dischargeCondition||'',
    diagnoses:[...(p.diagnoses||[])]
  });
  // Restore
  p.discharged=false;
  p.dischargeDate=null;
  p.dischargeCondition=null;
  p.admitDate=today();
  p.currentWard=document.getElementById('rs-ward')?.value||'General Ward 1';
  p.bed=document.getElementById('rs-bed')?.value||'';
  const enc=createEncounter(pid,'ipd',{status:'active',startDate:p.admitDate,ward:p.currentWard,bed:p.bed});
  p.activeEncounterId=enc.id;
  dbSave();closeModal();
  navigate('census');
  showToast(p.name+' restored to active census');
}




// ══════════════════════════════════════════════════
//  CLINICAL CALCULATORS
// ══════════════════════════════════════════════════

// State stored in window._calc
window._calc = window._calc || {};

function insertCalcToNote(resultStr){
  if(UI.view === 'add-note'){
    // In add-note view — append to plan textarea
    const plan = document.getElementById('n-plan');
    const subj = document.getElementById('n-subj');
    const target = plan || subj;
    if(target){
      target.value = target.value ? target.value + '\n' + resultStr : resultStr;
      target.focus();
      showToast('Added to note');
    }
  } else if(UI.patientId){
    // Not in add-note — create a quick note
    const p = getPatient(UI.patientId);
    if(!p) return;
    if(!p.notes) p.notes = [];
    p.notes.push({
      id: uid(),
      timestamp: new Date().toISOString(),
      vitals: {},
      io: {},
      subjective: resultStr,
      plan: '',
      photos: []
    });
    dbSave();
    showToast('Saved to notes');
  } else {
    // No patient context — copy to clipboard
    navigator.clipboard?.writeText(resultStr).then(()=>showToast('Copied to clipboard'))
      .catch(()=>showToast(resultStr));
  }
}

/** Renders a segmented button control for the clinical calculator. Returns HTML string. id=state key, options=[{val,label}]. */
function _seg(id, label, options, selectedVal){
  return `<div style="margin-bottom:14px">
    <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px">${label}</div>
    <div style="display:flex;flex-wrap:wrap;gap:6px">
      ${options.map(o=>`
        <button onclick="window._calc['${id}']=${o.v};renderContent()"
          style="flex:1;min-width:fit-content;padding:10px 12px;border-radius:var(--radius-sm);font-size:13px;font-weight:700;cursor:pointer;border:2px solid ${window._calc[id]===o.v?'var(--primary)':'var(--border)'};background:${window._calc[id]===o.v?'var(--primary-glow)':'var(--surface2)'};color:${window._calc[id]===o.v?'var(--primary)':'var(--text-muted)'};transition:all 0.1s;text-align:center">
          <div style="font-size:11px;color:${window._calc[id]===o.v?'var(--primary)':'var(--text-muted)'}">${o.v}</div>
          <div style="font-size:12px;color:${window._calc[id]===o.v?'var(--text)':'var(--text-dim)'};margin-top:2px">${o.l}</div>
        </button>`).join('')}
    </div>
  </div>`;
}

/** Wraps calculator result content in a styled result card. Returns HTML string. */
function _calcCard(title, color, content_html){
  return `<div style="background:var(--surface);border:1px solid var(--border);border-left:4px solid ${color};border-radius:var(--radius-sm);margin:0 12px 12px;padding:14px">
    <div style="font-size:12px;font-weight:800;color:${color};text-transform:uppercase;letter-spacing:1px;margin-bottom:12px">${title}</div>
    ${content_html}
  </div>`;
}

/** Returns the "Insert to Note" button HTML for a calculator result string. */
function _addBtn(result){
  return `<button onclick="insertCalcToNote('${result.replace(/'/g,"&#39;")}')"
    style="width:100%;margin-top:12px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 14px;color:var(--primary);font-size:13px;font-weight:700;cursor:pointer;text-align:left;display:flex;align-items:center;gap:8px">
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
    Add to Note
    <span style="font-size:11px;color:var(--text-muted);font-weight:400;margin-left:4px">${result}</span>
  </button>`;
}

/** Computes GCS score from window._calc state. Returns {score, label, html} result card. */
function _gcsCalc(){
  const c = window._calc;
  const E = c.gcs_e ?? null;
  const V = c.gcs_v ?? null;
  const M = c.gcs_m ?? null;
  const total = (E!==null && V!==null && M!==null) ? E+V+M : null;
  const interp = total===null?''
    : total<=8?'Severe (intubation consider karein)'
    : total<=12?'Moderate'
    : total<=14?'Mild'
    : 'Normal (15)';
  const resultStr = total!==null ? `GCS: ${total}/15 (E${E}V${V}M${M}) — ${interp}` : null;

  return _calcCard('Glasgow Coma Scale (GCS)', 'var(--danger)',
    _seg('gcs_e','Eye Opening',[{v:1,l:'None'},{v:2,l:'Pain'},{v:3,l:'Voice'},{v:4,l:'Spontaneous'}], E) +
    _seg('gcs_v','Verbal Response',[{v:1,l:'None'},{v:2,l:'Sounds'},{v:3,l:'Words'},{v:4,l:'Confused'},{v:5,l:'Oriented'}], V) +
    _seg('gcs_m','Motor Response',[{v:1,l:'None'},{v:2,l:'Ext.'},{v:3,l:'Flex.'},{v:4,l:'Withdraw'},{v:5,l:'Localise'},{v:6,l:'Obeys'}], M) +
    (total !== null ? `
      <div style="background:${total<=8?'rgba(255,77,90,0.15)':total<=12?'rgba(255,196,34,0.12)':'rgba(34,212,106,0.12)'};border-radius:var(--radius-xs);padding:12px;text-align:center">
        <div style="font-size:32px;font-weight:900;font-family:var(--font-mono);color:${total<=8?'var(--danger)':total<=12?'var(--warning)':'var(--success)'}">${total}<span style="font-size:16px;color:var(--text-muted)">/15</span></div>
        <div style="font-size:13px;color:var(--text-dim);margin-top:4px">${interp}</div>
      </div>
      ${_addBtn(resultStr)}` : `<div style="font-size:13px;color:var(--text-muted);text-align:center;padding:8px">Select all options above</div>`)
  );
}

/** Computes qSOFA score from window._calc state. Returns result card HTML. */
function _qsofaCalc(){
  const c = window._calc;
  const rr = c.qsofa_rr ?? 0;
  const ms = c.qsofa_ms ?? 0;
  const sbp = c.qsofa_sbp ?? 0;
  const score = rr + ms + sbp;
  const interp = score >= 2 ? 'HIGH RISK — Sepsis likely, ICU review' : score === 1 ? 'Low risk — monitor closely' : 'Very low risk';
  const resultStr = `qSOFA: ${score}/3 (RR${rr}+MS${ms}+SBP${sbp}) — ${interp}`;

  return _calcCard('qSOFA Score (Sepsis Screening)', 'var(--warning)',
    `<div style="margin-bottom:14px">
      <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px">Respiratory Rate ≥22/min</div>
      <div style="display:flex;gap:8px">
        <button onclick="window._calc.qsofa_rr=0;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${rr===0?'var(--border)':'var(--border)'};background:${rr===0?'var(--surface2)':'var(--surface2)'};color:var(--text-muted)">No (0)</button>
        <button onclick="window._calc.qsofa_rr=1;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${rr===1?'var(--warning)':'var(--border)'};background:${rr===1?'rgba(255,196,34,0.15)':'var(--surface2)'};color:${rr===1?'var(--warning)':'var(--text-muted)'}">Yes (1)</button>
      </div>
    </div>
    <div style="margin-bottom:14px">
      <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px">Altered Mental Status (GCS &lt;15)</div>
      <div style="display:flex;gap:8px">
        <button onclick="window._calc.qsofa_ms=0;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${ms===0?'var(--border)':'var(--border)'};background:${ms===0?'var(--surface2)':'var(--surface2)'};color:var(--text-muted)">No (0)</button>
        <button onclick="window._calc.qsofa_ms=1;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${ms===1?'var(--warning)':'var(--border)'};background:${ms===1?'rgba(255,196,34,0.15)':'var(--surface2)'};color:${ms===1?'var(--warning)':'var(--text-muted)'}">Yes (1)</button>
      </div>
    </div>
    <div style="margin-bottom:12px">
      <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.8px;margin-bottom:8px">Systolic BP ≤100 mmHg</div>
      <div style="display:flex;gap:8px">
        <button onclick="window._calc.qsofa_sbp=0;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${sbp===0?'var(--border)':'var(--border)'};background:${sbp===0?'var(--surface2)':'var(--surface2)'};color:var(--text-muted)">No (0)</button>
        <button onclick="window._calc.qsofa_sbp=1;renderContent()" style="flex:1;padding:12px;border-radius:var(--radius-sm);font-weight:700;cursor:pointer;border:2px solid ${sbp===1?'var(--warning)':'var(--border)'};background:${sbp===1?'rgba(255,196,34,0.15)':'var(--surface2)'};color:${sbp===1?'var(--warning)':'var(--text-muted)'}">Yes (1)</button>
      </div>
    </div>
    <div style="background:${score>=2?'rgba(255,77,90,0.15)':score===1?'rgba(255,196,34,0.12)':'rgba(34,212,106,0.12)'};border-radius:var(--radius-xs);padding:12px;text-align:center">
      <div style="font-size:32px;font-weight:900;color:${score>=2?'var(--danger)':score===1?'var(--warning)':'var(--success)'};font-family:var(--font-mono)">${score}<span style="font-size:16px;color:var(--text-muted)">/3</span></div>
      <div style="font-size:13px;color:var(--text-dim);margin-top:4px">${interp}</div>
    </div>
    ${_addBtn(resultStr)}`
  );
}

/** Computes Wells PE score from window._calc state. Returns result card HTML. */
function _wellsCalc(){
  const c = window._calc;
  const items = [
    {k:'w_dvt', l:'Clinical signs of DVT', v:3},
    {k:'w_alt', l:'Alternative diagnosis less likely than PE', v:3},
    {k:'w_hr',  l:'Heart Rate >100 bpm', v:1.5},
    {k:'w_imm', l:'Immobilisation ≥3 days or surgery in last 4 weeks', v:1.5},
    {k:'w_dvthx',l:'Previous DVT/PE', v:1.5},
    {k:'w_haem',l:'Haemoptysis', v:1},
    {k:'w_ca',  l:'Active malignancy (last 6 months)', v:1},
  ];
  const score = items.reduce((sum,i)=> sum + (c[i.k]?i.v:0), 0);
  const interp = score>6?'High probability (>60%)': score>=2?'Moderate probability (20-40%)': 'Low probability (<5%)';
  const resultStr = `Wells PE Score: ${score} — ${interp}`;

  return _calcCard("Wells Score (PE Probability)", 'var(--accent)',
    items.map(item=>`
      <div onclick="window._calc['${item.k}']=!window._calc['${item.k}'];renderContent()"
        style="display:flex;align-items:center;gap:12px;padding:11px 10px;margin-bottom:6px;background:${c[item.k]?'var(--surface3)':'var(--surface2)'};border:1px solid ${c[item.k]?'var(--accent)55':'var(--border)'};border-radius:var(--radius-xs);cursor:pointer">
        <div style="width:22px;height:22px;border-radius:5px;border:2px solid ${c[item.k]?'var(--accent)':'var(--border)'};background:${c[item.k]?'var(--accent)':'transparent'};display:flex;align-items:center;justify-content:center;flex-shrink:0">
          ${c[item.k]?'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0c1a27" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>':''}
        </div>
        <span style="flex:1;font-size:13px;color:${c[item.k]?'var(--text)':'var(--text-dim)'}">${item.l}</span>
        <span style="font-size:13px;font-weight:700;color:${c[item.k]?'var(--accent)':'var(--text-muted)'};font-family:var(--font-mono)">+${item.v}</span>
      </div>`).join('') +
    `<div style="background:${score>6?'rgba(255,77,90,0.15)':score>=2?'rgba(255,196,34,0.12)':'rgba(34,212,106,0.12)'};border-radius:var(--radius-xs);padding:12px;text-align:center;margin-top:4px">
      <div style="font-size:28px;font-weight:900;color:${score>6?'var(--danger)':score>=2?'var(--warning)':'var(--success)'};font-family:var(--font-mono)">${score}</div>
      <div style="font-size:13px;color:var(--text-dim);margin-top:4px">${interp}</div>
    </div>
    ${_addBtn(resultStr)}`
  );
}

/** Computes CURB-65 pneumonia severity score from window._calc state. Returns result card HTML. */
function _curb65Calc(){
  const c = window._calc;
  const items = [
    {k:'c_conf',  l:'Confusion (new-onset)', v:1},
    {k:'c_urea',  l:'Urea >7 mmol/L (BUN >20 mg/dL)', v:1},
    {k:'c_rr',    l:'Respiratory Rate ≥30/min', v:1},
    {k:'c_bp',    l:'SBP <90 or DBP ≤60 mmHg', v:1},
    {k:'c_age',   l:'Age ≥65 years', v:1},
  ];
  const score = items.reduce((sum,i)=> sum + (c[i.k]?i.v:0), 0);
  const interp = score>=3?'Severe (hospitalise + consider ICU)': score===2?'Moderate (hospitalise)': 'Mild (consider outpatient)';
  const mortality = score===0?'<1%': score===1?'2.7%': score===2?'6.8%': score===3?'14%': score===4?'27.8%':'27.8%+';
  const resultStr = `CURB-65: ${score}/5 — ${interp} (mortality ~${mortality})`;

  return _calcCard('CURB-65 (CAP Severity)', 'var(--primary)',
    items.map(item=>`
      <div onclick="window._calc['${item.k}']=!window._calc['${item.k}'];renderContent()"
        style="display:flex;align-items:center;gap:12px;padding:11px 10px;margin-bottom:6px;background:${c[item.k]?'var(--surface3)':'var(--surface2)'};border:1px solid ${c[item.k]?'var(--primary)55':'var(--border)'};border-radius:var(--radius-xs);cursor:pointer">
        <div style="width:22px;height:22px;border-radius:5px;border:2px solid ${c[item.k]?'var(--primary)':'var(--border)'};background:${c[item.k]?'var(--primary)':'transparent'};display:flex;align-items:center;justify-content:center;flex-shrink:0">
          ${c[item.k]?'<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#0c1a27" stroke-width="3"><polyline points="20 6 9 17 4 12"/></svg>':''}
        </div>
        <span style="flex:1;font-size:13px;color:${c[item.k]?'var(--text)':'var(--text-dim)'}">${item.l}</span>
      </div>`).join('') +
    `<div style="background:${score>=3?'rgba(255,77,90,0.15)':score>=2?'rgba(255,196,34,0.12)':'rgba(34,212,106,0.12)'};border-radius:var(--radius-xs);padding:12px;text-align:center;margin-top:4px">
      <div style="font-size:28px;font-weight:900;color:${score>=3?'var(--danger)':score>=2?'var(--warning)':'var(--success)'};font-family:var(--font-mono)">${score}<span style="font-size:14px;color:var(--text-muted)">/5</span></div>
      <div style="font-size:13px;color:var(--text-dim);margin-top:4px">${interp}</div>
      <div style="font-size:12px;color:var(--text-muted);margin-top:2px">30-day mortality: ${mortality}</div>
    </div>
    ${_addBtn(resultStr)}`
  );
}

/** Computes BMI and ideal body weight from window._calc state. Returns result card HTML. */
function _bmiCalc(){
  const c = window._calc;
  const wt = parseFloat(c.bmi_wt)||0;
  const ht = parseFloat(c.bmi_ht)||0;
  const bmi = (wt>0&&ht>0) ? (wt/((ht/100)**2)).toFixed(1) : null;
  const interp = !bmi?'': bmi<18.5?'Underweight': bmi<23?'Normal': bmi<27.5?'Overweight (Asian cutoff)': bmi<30?'Obese Class I': 'Obese Class II+';
  const resultStr = bmi ? `BMI: ${bmi} kg/m² (${wt}kg, ${ht}cm) — ${interp}` : null;

  return _calcCard('BMI Calculator', 'var(--success)',
    `<div class="form-row">
      <div class="form-group"><label class="form-label">Weight (kg)</label>
        <input class="form-input" type="number" inputmode="decimal" placeholder="70" value="${c.bmi_wt||''}"
          oninput="window._calc.bmi_wt=this.value;renderContent();this.focus();this.setSelectionRange(this.value.length,this.value.length)"></div>
      <div class="form-group"><label class="form-label">Height (cm)</label>
        <input class="form-input" type="number" inputmode="decimal" placeholder="170" value="${c.bmi_ht||''}"
          oninput="window._calc.bmi_ht=this.value;renderContent();this.focus();this.setSelectionRange(this.value.length,this.value.length)"></div>
    </div>
    ${bmi ? `<div style="background:${bmi<18.5||bmi>=30?'rgba(255,77,90,0.12)':bmi>=23?'rgba(255,196,34,0.1)':'rgba(34,212,106,0.1)'};border-radius:var(--radius-xs);padding:12px;text-align:center">
      <div style="font-size:28px;font-weight:900;color:${bmi<18.5||bmi>=30?'var(--danger)':bmi>=23?'var(--warning)':'var(--success)'};font-family:var(--font-mono)">${bmi}</div>
      <div style="font-size:12px;color:var(--text-muted)">kg/m²</div>
      <div style="font-size:13px;color:var(--text-dim);margin-top:4px">${interp}</div>
    </div>
    ${_addBtn(resultStr)}` : ''}`
  );
}

/** Computes eGFR (CKD-EPI) and CrCl (Cockcroft-Gault) from window._calc state. Returns result card HTML. */
function _creatCalc(){
  const c = window._calc;
  const cr = parseFloat(c.cr_val)||0;
  const age = parseFloat(c.cr_age)||0;
  const wt = parseFloat(c.cr_wt)||0;
  const sex = c.cr_sex||'M';
  let egfr = null, crcl = null;
  if(cr>0&&age>0){
    // CKD-EPI
    const female = sex==='F';
    const k = female?0.7:0.9;
    const a = female?-0.241:-0.302;
    const crk = cr/k;
    egfr = 142 * Math.pow(Math.min(crk,1),a) * Math.pow(Math.max(crk,1),-1.200) * Math.pow(0.9938,age) * (female?1.012:1);
    egfr = egfr.toFixed(0);
    // Cockcroft-Gault
    if(wt>0) crcl = (((140-age)*wt)/(72*cr)*(sex==='F'?0.85:1)).toFixed(0);
  }
  const ckdStage = !egfr?'': egfr>=90?'G1 (Normal/High)': egfr>=60?'G2 (Mildly decreased)': egfr>=45?'G3a': egfr>=30?'G3b': egfr>=15?'G4 (Severely decreased)':'G5 (Kidney failure)';
  const resultStr = egfr ? `eGFR: ${egfr} mL/min/1.73m² (${ckdStage})${crcl?`, CrCl: ${crcl} mL/min`:''}` : null;

  return _calcCard('eGFR / CrCl (Renal Function)', 'var(--primary)',
    `<div class="form-row">
      <div class="form-group"><label class="form-label">Creatinine (mg/dL)</label>
        <input class="form-input" type="number" inputmode="decimal" step="0.1" placeholder="1.0" value="${c.cr_val||''}"
          oninput="window._calc.cr_val=this.value;renderContent();this.focus();this.setSelectionRange(this.value.length,this.value.length)"></div>
      <div class="form-group"><label class="form-label">Age (years)</label>
        <input class="form-input" type="number" inputmode="decimal" placeholder="50" value="${c.cr_age||''}"
          oninput="window._calc.cr_age=this.value;renderContent();this.focus();this.setSelectionRange(this.value.length,this.value.length)"></div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Weight (kg) — for CrCl</label>
        <input class="form-input" type="number" inputmode="decimal" placeholder="Optional" value="${c.cr_wt||''}"
          oninput="window._calc.cr_wt=this.value;renderContent();this.focus();this.setSelectionRange(this.value.length,this.value.length)"></div>
      <div class="form-group"><label class="form-label">Sex</label>
        <div style="display:flex;gap:8px">
          <button onclick="window._calc.cr_sex='M';renderContent()" style="flex:1;padding:10px;border-radius:var(--radius-xs);font-weight:700;cursor:pointer;border:2px solid ${sex==='M'?'var(--primary)':'var(--border)'};background:${sex==='M'?'var(--primary-glow)':'var(--surface2)'};color:${sex==='M'?'var(--primary)':'var(--text-muted)'}">Male</button>
          <button onclick="window._calc.cr_sex='F';renderContent()" style="flex:1;padding:10px;border-radius:var(--radius-xs);font-weight:700;cursor:pointer;border:2px solid ${sex==='F'?'var(--primary)':'var(--border)'};background:${sex==='F'?'var(--primary-glow)':'var(--surface2)'};color:${sex==='F'?'var(--primary)':'var(--text-muted)'}">Female</button>
        </div>
      </div>
    </div>
    ${egfr ? `<div style="background:${egfr<30?'rgba(255,77,90,0.15)':egfr<60?'rgba(255,196,34,0.12)':'rgba(34,212,106,0.12)'};border-radius:var(--radius-xs);padding:12px">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div><div style="font-size:11px;color:var(--text-muted)">CKD-EPI eGFR</div><div style="font-size:26px;font-weight:900;color:${egfr<30?'var(--danger)':egfr<60?'var(--warning)':'var(--success)'};font-family:var(--font-mono)">${egfr} <span style="font-size:12px;color:var(--text-muted)">mL/min</span></div><div style="font-size:11px;color:var(--text-dim)">CKD Stage: ${ckdStage}</div></div>
        ${crcl?`<div style="text-align:right"><div style="font-size:11px;color:var(--text-muted)">CrCl (C-G)</div><div style="font-size:22px;font-weight:800;color:var(--primary);font-family:var(--font-mono)">${crcl} <span style="font-size:11px">mL/min</span></div></div>`:''}
      </div>
    </div>
    ${_addBtn(resultStr)}` : ''}`
  );
}

function vCalc(){
  const sel = UI._calcSel || 'gcs';
  const calcs = [{id:'gcs',label:'GCS'},{id:'qsofa',label:'qSOFA'},{id:'curb65',label:'CURB-65'},{id:'wells',label:'Wells PE'},{id:'bmi',label:'BMI'},{id:'egfr',label:'eGFR/CrCl'}];

  let html = `<div style="padding:0">
    <div style="display:flex;overflow-x:auto;padding:10px 12px 6px;gap:6px;border-bottom:1px solid var(--border);scrollbar-width:none">
      ${calcs.map(c=>`<button onclick="UI._calcSel='${c.id}';renderContent()"
        style="flex-shrink:0;padding:8px 16px;border-radius:20px;font-size:13px;font-weight:700;cursor:pointer;white-space:nowrap;border:1px solid ${sel===c.id?'var(--primary)':'var(--border)'};background:${sel===c.id?'var(--primary-glow)':'var(--surface2)'};color:${sel===c.id?'var(--primary)':'var(--text-muted)'}">${c.label}</button>`).join('')}
    </div>`;

  // Patient context badge
  if(UI.patientId){
    const p = getPatient(UI.patientId);
    if(p) html += `<div style="padding:8px 14px;font-size:12px;color:var(--text-muted)">Patient: <b style="color:var(--primary)">${esc(p.name)}</b> · Results will be added to notes</div>`;
  }

  html += `<div style="padding-bottom:40px">`;
  if(sel==='gcs')    html += _gcsCalc();
  if(sel==='qsofa')  html += _qsofaCalc();
  if(sel==='curb65') html += _curb65Calc();
  if(sel==='wells')  html += _wellsCalc();
  if(sel==='bmi')    html += _bmiCalc();
  if(sel==='egfr')   html += _creatCalc();
  html += `</div></div>`;
  return html;
}

function renderContent(){
 const el=document.getElementById('content');
 const views={'census':vCensus,'opd-dashboard':vOpdDashboard,'patient-detail':vPatientDetail,'add-patient':vAddPatient,'add-note':vAddNote,'add-antibiotic':vAddAntibiotic,'add-treatment':vAddTreatment,'add-investigation':vAddInv,'ward-round':vWardRound,'follow-up':vFollowUp,'settings':vSettings,'movement':vMovement,'dose-calc':vDoseCalc,'opd-visit':vOpdVisit,'archive':()=>vArchive(),'calc':()=>vCalc()};
 const fn=views[UI.view];
 try{
 el.innerHTML=`<div class="view">${fn?fn():'<p style="padding:20px">Unknown view</p>'}</div>`;
 }catch(e){
 el.innerHTML=`<div style="padding:20px"><div style="color:var(--danger);font-weight:700;margin-bottom:8px"> Render error</div><div style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono);white-space:pre-wrap">${esc(String(e))}</div><button class="btn btn-primary" onclick="navigate('census')" style="margin-top:12px">← Go to Census</button></div>`;
 console.error('renderContent error:',e);
 }
}

// ══════════════════════════════════════════════════
// VIEW: CENSUS
// ══════════════════════════════════════════════════
function vCensus(){
 const active=getIpdDashboardPatients();
 const q=(UI._censusSearch||'').toLowerCase().trim();

 // Filter function — matches name, bed, ward, diagnoses
 const matches=q
  ?(p)=>{
   if(p.name?.toLowerCase().includes(q))return true;
   if(p.bed?.toLowerCase().includes(q))return true;
   if(p.currentWard?.toLowerCase().includes(q))return true;
   if((p.diagnoses||[]).some(d=>d.toLowerCase().includes(q)))return true;
   if(p.ipdNo?.toLowerCase().includes(q))return true;
   return false;
  }
  :()=>true;

 const icu=active.filter(p=>p.currentWard==='ICU').filter(matches);
 const step=active.filter(p=>['Semi ICU','Step-down'].includes(p.currentWard)).filter(matches);
 const ward=active.filter(p=>!['ICU','Semi ICU','Step-down'].includes(p.currentWard)).filter(matches);
 const totalFiltered=icu.length+step.length+ward.length;

 const dangerTotal=active.reduce((n,p)=>n+getAlerts(p).filter(a=>a.type==='danger').length,0);

 // Stats bar
 let html=`<div class="stats-row">
  <div class="stat-box"><div class="stat-val" style="color:var(--primary)">${active.length}</div><div class="stat-lbl">Total</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--danger)">${active.filter(p=>p.currentWard==='ICU').length}</div><div class="stat-lbl">ICU</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--warning)">${active.filter(p=>['Semi ICU','Step-down'].includes(p.currentWard)).length}</div><div class="stat-lbl">Semi ICU</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--success)">${active.filter(p=>!['ICU','Semi ICU','Step-down'].includes(p.currentWard)).length}</div><div class="stat-lbl">Wards</div></div>
 </div>`;

 if(dangerTotal>0&&!q){
  html+=`<div class="alert-banner"> ${dangerTotal} urgent alert${dangerTotal>1?'s':''} — review now</div>`;
 }

 // Search result summary
 if(q){
  if(totalFiltered===0){
   html+=`<div class="empty-state">
    <div class="empty-icon">🔍</div>
    <div class="empty-title">No matches for "${esc(q)}"</div>
    <div class="empty-sub">Try name, bed number, ward, or diagnosis</div>
   </div>`;
   html+=`<div style="height:80px"></div>`;
   html+=`<button class="fab" onclick="showAdmitChoice()">+</button>`;
   return html;
  }
  html+=`<div style="padding:8px 16px 2px;font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">
   <span style="color:var(--primary);font-weight:700">${totalFiltered}</span> of ${active.length} patients match
  </div>`;
 }

 if(active.length===0){
  html+=`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No active IPD patients</div><div class="empty-sub">Tap + to admit a patient</div></div>`;
 } else {
  [[' ICU',icu,'var(--danger)'],['🟡 Semi ICU / Step-down',step,'var(--warning)'],['🟢 Wards & Cabins',ward,'var(--success)']].forEach(([label,list,col])=>{
   if(!list.length)return;
   html+=`<div class="sec-hd"><span class="sec-title">${label}</span><span style="font-size:12px;font-family:var(--font-mono);font-weight:700;color:${col}">${list.length}</span></div>`;
   list.forEach(p=>{html+=ptCard(p,q);});
  });
 }

 // Recent discharges — show only last 3 when not searching
 if(!q){
  const dc=dischargedPatients().slice().sort(sortByDateDesc).slice(0,3);
  if(dc.length){
   html+=`<div class="sec-hd"><span class="sec-title">Recent DC</span><button class="btn btn-ghost btn-sm" onclick="navigate('archive')" style="font-size:11px">View All →</button></div>`;
   dc.forEach(p=>{html+=ptCard(p,'');});
  }
 }

 html+=`<div style="height:80px"></div>`;
 html+=`<button class="fab" onclick="showAdmitChoice()">+</button>`;
 return html;
}

function vOpdDashboard(){
 const q=(UI._censusSearch||'').toLowerCase().trim();
 const encounters=getRecentOpdEncounters(100).filter(e=>{
  const p=getPatient(e.patientId);
  if(!p)return false;
  if(!q)return true;
  if(p.name?.toLowerCase().includes(q))return true;
  if((e.diagnoses||[]).some(d=>d.toLowerCase().includes(q)))return true;
  if((p.diagnoses||[]).some(d=>d.toLowerCase().includes(q)))return true;
  if(String(p.contact||'').toLowerCase().includes(q))return true;
  return false;
 });
 const todayCount=encounters.filter(e=>(e.startDate||today())===today()).length;
 const reviewedCount=encounters.filter(e=>e.followUpDate).length;
 let html=`<div class="stats-row">
  <div class="stat-box"><div class="stat-val" style="color:var(--primary)">${encounters.length}</div><div class="stat-lbl">Recent OPD</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--success)">${todayCount}</div><div class="stat-lbl">Today</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--accent)">${reviewedCount}</div><div class="stat-lbl">With Review</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--warning)">${new Set(encounters.map(e=>e.patientId)).size}</div><div class="stat-lbl">Patients</div></div>
 </div>`;
 if(!encounters.length){
  html+=`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No OPD records found</div><div class="empty-sub">Use + → New OPD Case to create one</div></div>`;
 }else{
  html+=`<div class="sec-hd"><span class="sec-title">OPD Visits</span><span style="font-size:12px;font-family:var(--font-mono);font-weight:700;color:var(--primary)">${encounters.length}</span></div>`;
  encounters.forEach(enc=>{
   const p=getPatient(enc.patientId);if(!p)return;
   const dx=(enc.diagnoses||p.diagnoses||[]).slice(0,2).join(', ');
   const lastNote=(enc.notes||[]).slice().sort(sortByDateDesc)[0];
   html+=`<div class="pt-item" onclick="navigate('patient-detail',{id:'${p.id}'})">
    <div class="row" style="align-items:flex-start;gap:10px">
     <div style="flex:1;min-width:0">
      <div class="pt-name">${esc(p.name)}</div>
      <div class="pt-meta">${p.age||'—'}y ${p.sex||''} · ${fmtDate(enc.startDate||today())}${p.contact?' · '+esc(p.contact):''}</div>
      <div class="pt-dx">${dx?esc(dx):'<span style="color:var(--text-muted)">No diagnosis recorded</span>'}</div>
      ${lastNote?.plan?`<div style="font-size:12px;color:var(--text-dim);margin-top:6px;line-height:1.4">${esc(String(lastNote.plan).slice(0,90))}${String(lastNote.plan).length>90?'…':''}</div>`:''}
     </div>
     <div style="flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:6px">
      <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:10px;background:color-mix(in srgb,var(--success) 14%,transparent);color:var(--success)">OPD</span>
      ${enc.followUpDate?`<span style="font-size:10px;color:var(--text-muted)">FU ${fmtDate(enc.followUpDate)}</span>`:''}
     </div>
    </div>
   </div>`;
  });
 }
 html+=`<div style="height:80px"></div>`;
 html+=`<button class="fab" onclick="showAdmitChoice()">+</button>`;
 return html;
}

/** Wraps the matched portion of text in a cyan highlight span for census search. Returns safe HTML string. */
function _highlight(text, q){
 if(!q||!text)return esc(text||'');
 const idx=text.toLowerCase().indexOf(q.toLowerCase());
 if(idx===-1)return esc(text);
 return esc(text.slice(0,idx))
  +`<mark style="background:rgba(0,200,240,0.25);color:var(--primary);border-radius:2px;padding:0 1px">${esc(text.slice(idx,idx+q.length))}</mark>`
  +esc(text.slice(idx+q.length));
}

function ptCard(p,q=''){
 const alerts=getAlerts(p);
 const hasDanger=alerts.some(a=>a.type==='danger');
 const hasWarn=alerts.some(a=>a.type==='warn');
 const cls=hasDanger?'alert-red':hasWarn?'alert-yellow':'';
 const los=daysSince(p.admitDate);
 const activeTx=(p.treatments||p.antibiotics||[]).filter(t=>!t.stopped).slice(0,4);
 const diagText=(p.diagnoses||[]).slice(0,2).join(', ');
 const dcButtons=p.discharged?`
   <div style="display:flex;gap:6px;margin-top:10px" onclick="event.stopPropagation()">
     <button class="btn btn-primary btn-sm" onclick="navigate('opd-visit',{id:'${p.id}'})">OPD Visit</button>
   </div>`:'';
 return`<div class="pt-item ${cls}" onclick="navigate('patient-detail',{id:'${p.id}'})">
 <div class="row" style="align-items:flex-start;gap:10px">
 <div style="flex:1;min-width:0">
 <div class="pt-name">${_highlight(p.name,q)}</div>
 <div class="pt-meta">${p.age}y ${p.sex}${p.bed?' · Bed '+_highlight(p.bed,q):''} · Day ${los}${p.discharged?' · DC '+fmtDate(p.dischargeDate):''}</div>
 <div class="pt-dx">${diagText?_highlight(diagText,q):'<span style="color:var(--text-muted)">No diagnosis yet</span>'}</div></div>
 <div style="flex-shrink:0;display:flex;flex-direction:column;align-items:flex-end;gap:6px">
 ${wardBadge(p.discharged?'Discharged':p.currentWard)}
 </div></div>
 ${activeTx.length?`<div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:10px">${activeTx.map(t=>`<span style="font-size:10px;background:${catColor(t.category)}1a;border:1px solid ${catColor(t.category)}44;color:${catColor(t.category)};padding:2px 8px;border-radius:10px;font-weight:700;font-family:var(--font-mono)">${esc(t.name.split(' ')[0])}</span>`).join('')}</div>`:''}
 ${alerts.length?`<div class="chip-row" style="margin-top:8px">${alerts.map(a=>`<span class="badge ${a.type==='danger'?'badge-alert':a.type==='warn'?'badge-warn':'badge-pend'}">${esc(a.msg)}</span>`).join('')}</div>`:''}
 ${dcButtons}
 </div>`;
}

// ══════════════════════════════════════════════════
// VIEW: PATIENT DETAIL
// ══════════════════════════════════════════════════
function vPatientDetail(){
 const p=getPatient(UI.patientId);
 if(!p)return'<div style="padding:20px">Patient not found</div>';
 const tabs=[['overview','Ovrvw'],['history','Hx'],['treatment','Rx'],['investigations','Labs'],['notes','Notes'],['vitals','Vitals'],['glucose','BS'],['timeline','TL'],['ai-chat','AI']];
 let html=`<div class="sub-tabs">${tabs.map(([id,lbl])=>`<button class="sub-tab ${UI.subTab===id?'active':''}" onclick="setSubTab('${id}')">${lbl}</button>`).join('')}</div>`;
 const fn={overview:pdOverview,history:pdHistory,treatment:pdTreatment,investigations:pdInv,notes:pdNotes,vitals:pdVitals,glucose:pdGlucose,timeline:pdTimeline,'ai-chat':pdAiChat}[UI.subTab];
 html+=fn?fn(p):pdOverview(p);
 return html;
}

function pdOverview(p){
 const los = daysSince(p.admitDate);
 const alerts = getAlerts(p);
 const activeTx = getTreatments(p).filter(t=>!t.stopped);
 const lastNote = (p.notes||[]).slice().sort(sortByDateDesc)[0];
 const v = lastNote?.vitals||{};
 const pendInv = (p.investigations||[]).filter(i=>i.status==='pending');
 const doneInv = (p.investigations||[]).filter(i=>i.status==='done');
 const hasAllergy = p.allergies && !['none','nkda',''].includes(p.allergies.toLowerCase().trim());

 // ── Patient header card ──
 let html=`<div class="card" style="margin-top:10px">
 <div class="row" style="align-items:flex-start;gap:10px">
 <div style="flex:1;min-width:0">
 <div style="font-family:var(--font-display);font-weight:800;font-size:21px;line-height:1.1">${esc(p.name)}</div>
 <div style="font-family:var(--font-mono);font-size:12px;color:var(--text-muted);margin-top:4px">${p.age}y ${p.sex}${p.contact?' · '+p.contact:''}</div></div>
 <div style="display:flex;flex-direction:column;align-items:flex-end;gap:5px;flex-shrink:0">
 ${wardBadge(p.discharged?'Discharged':p.currentWard)}
 <span style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:var(--text-muted)">Day ${los}</span></div></div>
 <div class="divider" style="margin:12px 0"></div>
 <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:10px;margin-bottom:${hasAllergy||p.ipdNo||p.uhidNo?'12px':'0'}">
 <div><div class="form-label" style="margin-bottom:3px">Admitted</div><div style="font-family:var(--font-mono);font-size:12px;color:var(--text)">${fmtDate(p.admitDate)}</div></div>
 <div><div class="form-label" style="margin-bottom:3px">Bed</div><div style="font-family:var(--font-mono);font-size:14px;font-weight:700;color:var(--text)">${p.bed||'—'}</div></div>
 <div><div class="form-label" style="margin-bottom:3px">Ref. by</div><div style="font-size:12px;color:var(--text-dim);line-height:1.3">${esc(p.referredBy)||'—'}</div></div></div>
 ${hasAllergy?`<div style="padding:9px 12px;background:rgba(255,77,90,0.1);border-radius:var(--radius-xs);font-size:13px;color:var(--danger);font-weight:700;border:1px solid rgba(255,77,90,0.3);margin-bottom:8px"> ALLERGY: ${esc(p.allergies)}</div>`:''}
 ${(p.ipdNo||p.uhidNo||p.category||p.modeOfArrival||(p.departments||[]).length)?`<div style="display:flex;flex-wrap:wrap;gap:5px">
 ${p.ipdNo?`<span style="font-size:11px;background:var(--surface2);border:1px solid var(--border);padding:3px 9px;border-radius:10px;font-family:var(--font-mono);color:var(--text-dim)">IPD: ${esc(p.ipdNo)}</span>`:''}
 ${p.uhidNo?`<span style="font-size:11px;background:var(--surface2);border:1px solid var(--border);padding:3px 9px;border-radius:10px;font-family:var(--font-mono);color:var(--text-dim)">UHID: ${esc(p.uhidNo)}</span>`:''}
 ${p.category?`<span style="font-size:11px;background:rgba(0,200,240,0.1);border:1px solid rgba(0,200,240,0.25);color:var(--primary);padding:3px 9px;border-radius:10px;font-weight:700">${esc(p.category)}</span>`:''}
 ${p.modeOfArrival?`<span style="font-size:11px;background:var(--surface2);border:1px solid var(--border);padding:3px 9px;border-radius:10px;color:var(--text-dim)"> ${esc(p.modeOfArrival)}</span>`:''}
 ${(p.departments||[]).map(d=>`<span style="font-size:11px;background:var(--surface2);border:1px solid var(--border);padding:3px 9px;border-radius:10px;font-weight:600;color:var(--text-dim)">${esc(d)}</span>`).join('')}
 </div>`:''}
 </div>

 <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:0 14px 4px">
 ${p.discharged
  ?`<button class="btn btn-primary btn-sm" onclick="navigate('opd-visit',{id:'${p.id}'})" style="flex-direction:column;gap:2px;padding:10px 6px;border-radius:var(--radius-sm)"><span style="font-size:18px"></span><span style="font-size:10px;font-weight:700">OPD Visit</span></button>`
  :`<button class="btn btn-primary btn-sm" onclick="navigate('add-note',{id:'${p.id}'})" style="flex-direction:column;gap:2px;padding:10px 6px;border-radius:var(--radius-sm)"><span style="font-size:18px"></span><span style="font-size:10px;font-weight:700">Note</span></button>`}
 <button class="btn btn-ghost btn-sm" onclick="navigate('add-treatment',{id:'${p.id}'})" style="flex-direction:column;gap:2px;padding:10px 6px;border-radius:var(--radius-sm)"><span style="font-size:18px"></span><span style="font-size:10px;font-weight:700">Add Rx</span></button>
 <button class="btn btn-ghost btn-sm" onclick="navigate('add-investigation',{id:'${p.id}',invTemplate:null,invEditId:null})" style="flex-direction:column;gap:2px;padding:10px 6px;border-radius:var(--radius-sm)"><span style="font-size:18px"></span><span style="font-size:10px;font-weight:700">Add Lab</span></button></div>
 <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:0 14px 8px">
 <button class="btn btn-ghost btn-sm" onclick="navigate('movement',{id:'${p.id}'})" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm)"><span style="font-size:15px"></span><span style="font-size:10px">Move</span></button>
 <button class="btn btn-ghost btn-sm" onclick="navigate('add-patient',{id:'${p.id}',editMode:true})" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm)"><span style="font-size:15px"></span><span style="font-size:10px">Edit</span></button>
 <button class="btn btn-ghost btn-sm" onclick="generatePDF('${p.id}')" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm)"><span style="font-size:15px"></span><span style="font-size:10px">Full PDF</span></button>
 <button class="btn btn-ghost btn-sm" onclick="generateClinicalSummary('${p.id}')" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm);border-color:var(--primary)33"><span style="font-size:15px"></span><span style="font-size:10px;color:var(--primary)">Summary</span></button>
 <button class="btn btn-ghost btn-sm" onclick="navigate('calc',{id:'${p.id}'})" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm);border-color:var(--success)33"><span style="font-size:15px"></span><span style="font-size:10px;color:var(--success)">Calc</span></button>
 ${!p.discharged?`<button class="btn btn-sm" onclick="dischargePatient('${p.id}')" style="flex-direction:column;gap:2px;padding:8px 4px;border-radius:var(--radius-sm);background:rgba(255,77,90,0.12);border:1px solid rgba(255,77,90,0.3);color:var(--danger)"><span style="font-size:15px"></span><span style="font-size:10px">DC</span></button>`:'<div></div>'}
 </div>`;

 // ── Alerts ──
 if(alerts.length){
 html+=`<div style="padding:0 14px 6px">${alerts.map(a=>`<div style="display:flex;align-items:center;gap:10px;padding:10px 13px;margin-bottom:5px;background:${a.type==='danger'?'rgba(255,77,90,0.1)':'rgba(255,196,34,0.08)'};border-radius:var(--radius-xs);font-size:13px;color:${a.type==='danger'?'var(--danger)':'var(--warning)'};border:1px solid ${a.type==='danger'?'rgba(255,77,90,0.3)':'rgba(255,196,34,0.25)'};font-weight:600">${a.type==='danger'?'':''} ${esc(a.msg)}</div>`).join('')}</div>`;
 }

 // ── Diagnoses ──
 html+=`<div class="sec-hd"><span class="sec-title"> Diagnoses</span><button class="btn btn-ghost btn-sm" onclick="focusDx()">+ Add</button></div>
 <div class="card-body">
 ${!(p.diagnoses||[]).length?`<div style="font-size:13px;color:var(--text-muted);padding:6px 0">No diagnoses added yet</div>`:''}
 ${(p.diagnoses||[]).map((d,i)=>`<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 0;border-bottom:1px solid var(--border)33">
 <span style="font-size:14px;font-weight:600;color:var(--text)">${esc(d)}</span>
 <button onclick="removeDx(${i})" style="background:var(--surface2);border:1px solid var(--border);color:var(--text-muted);cursor:pointer;font-size:16px;line-height:1;padding:4px 10px;border-radius:6px;min-height:32px">×</button></div>`).join('')}
 <input class="form-input" id="dx-input" placeholder="Type diagnosis, press Enter…" onkeydown="if(event.key==='Enter')addDx()" style="margin-top:10px">
 ${p.comorbidities?`<div style="font-size:12px;color:var(--text-muted);margin-top:8px;padding-top:8px;border-top:1px solid var(--border)33"> Co-morbidities: ${esc(p.comorbidities)}</div>`:''}
 </div>`;

 // ── Last vitals ──
 const hasVitals = v.bp||v.hr||v.spo2||v.temp||v.rr||v.gcs;
 if(hasVitals){
 const dt = lastNote ? new Date(lastNote.timestamp) : null;
 const vitalItems=[
 v.bp&&{val:v.bp,lbl:'BP',unit:'mmHg'},
 v.hr&&{val:v.hr,lbl:'HR',unit:'/min'},
 v.spo2&&{val:v.spo2+'%',lbl:'SpO₂',unit:''},
 v.temp&&{val:v.temp+'°',lbl:'Temp',unit:'°C'},
 v.rr&&{val:v.rr,lbl:'RR',unit:'/min'},
 v.gcs&&{val:v.gcs,lbl:'GCS',unit:''},
 ].filter(Boolean);
 html+=`<div class="sec-hd"><span class="sec-title"> Vitals</span><span style="font-size:11px;font-family:var(--font-mono);color:var(--text-muted)">${dt?dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})+' '+dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}):''}</span></div>
 <div class="card-body"><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px">
 ${vitalItems.map(vi=>`<div class="vital-box"><div class="vital-val" style="font-size:${vi.val.length>5?'14px':'17px'}">${vi.val}</div><div class="vital-lbl">${vi.lbl}${vi.unit?' '+vi.unit:''}</div></div>`).join('')}
 </div></div>`;
 }

 // ── Active treatments — READ ONLY, prescription style ──
 html+=`<div class="sec-hd">
 <span class="sec-title"> Treatment</span>
 <button class="btn btn-ghost btn-sm" onclick="setSubTab('treatment')">Manage →</button></div>`;
 if(!activeTx.length){
 html+=`<div class="card-body" style="font-size:13px;color:var(--text-muted)">No active treatment</div>`;
 } else {
 html+=`<div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">`;
 activeTx.forEach((tx,idx)=>{
 const day=daysSince(tx.startDate)+1;
 const isAbx=CAT_CONFIG[tx.category]?.abx;
 const dayPct=isAbx&&tx.targetDays?Math.min(100,Math.round((day/tx.targetDays)*100)):null;
 const dayCol=dayPct!==null?(dayPct>=100?'var(--danger)':dayPct>=80?'var(--warning)':'var(--primary)'):'var(--text-muted)';
 const col=catColor(tx.category);
 html+=`<div style="display:flex;align-items:center;padding:9px 12px 9px 14px;${idx<activeTx.length-1?'border-bottom:1px solid var(--border)33':''};border-left:3px solid ${col}">
 <div style="flex:1;min-width:0">
 <span style="font-size:14px;font-weight:700">${esc(tx.name)}</span>
 ${[tx.dose,tx.route,tx.freq].filter(Boolean).length?`<span style="font-size:12px;color:var(--text-muted);margin-left:6px">${[tx.dose,tx.route,tx.freq].filter(Boolean).join(' · ')}</span>`:''}
 ${tx.rate?`<span style="font-size:12px;color:var(--primary);margin-left:6px">@ ${tx.rate} mL/hr</span>`:''}
 </div>
 <span style="font-family:var(--font-mono);font-size:12px;font-weight:700;color:${dayCol};flex-shrink:0;margin-left:8px">D${day}${isAbx&&tx.targetDays?`<span style="font-size:9px;color:var(--text-muted)">/${tx.targetDays}</span>`:''}</span></div>`;
 });
 html+=`</div>`;
 }

 // ── Investigations — READ ONLY ──
 html+=`<div class="sec-hd">
 <span class="sec-title"> Investigations</span>
 <button class="btn btn-ghost btn-sm" onclick="setSubTab('investigations')">Manage →</button></div>
 <div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">`;

 if(!pendInv.length&&!doneInv.length){
 html+=`<div style="padding:10px 12px;font-size:13px;color:var(--text-muted)">No investigations yet</div>`;
 }
 if(pendInv.length){
 pendInv.forEach((i,idx)=>{
 html+=`<div style="display:flex;align-items:center;justify-content:space-between;padding:8px 12px;${idx<pendInv.length-1||doneInv.length?'border-bottom:1px solid var(--border)':''}">
 <div style="display:flex;align-items:center;gap:8px">
 <span style="width:6px;height:6px;border-radius:50%;background:var(--warning);flex-shrink:0;display:inline-block"></span>
 <span style="font-size:13px;font-weight:600">${esc(i.name)}</span>
 <span style="font-size:11px;color:var(--text-muted)"> pending</span></div>
 <button class="btn btn-success btn-sm" onclick="openInvResultModal('${p.id}','${i.id}')"> Done</button></div>`;
 });
 }
 if(doneInv.length){
 doneInv.slice(-5).reverse().forEach((i,idx,arr)=>{
 html+=`<div style="padding:8px 12px;${idx<arr.length-1?'border-bottom:1px solid var(--border)33':''}">
 <div style="display:flex;align-items:baseline;justify-content:space-between">
 <div style="display:flex;align-items:center;gap:7px">
 <span style="width:6px;height:6px;border-radius:50%;background:var(--success);flex-shrink:0;display:inline-block"></span>
 <span style="font-size:13px;font-weight:600">${esc(i.name)}</span></div>
 <span style="font-family:var(--font-mono);font-size:10px;color:var(--text-muted)">${fmtDate(i.resultDate)}</span></div>
 ${i.result?`<div style="font-size:12px;color:var(--text-dim);margin-top:3px;padding-left:13px;line-height:1.5">${esc(i.result.slice(0,130))}${i.result.length>130?'…':''}</div>`:''}
 </div>`;
 });
 if(doneInv.length>5)html+=`<div style="padding:6px 12px;font-size:11px;color:var(--text-muted);border-top:1px solid var(--border)33">+${doneInv.length-5} more results in Inv. tab</div>`;
 }
 html+=`</div>`;

 // ── Last note ──
 if(lastNote?.plan||lastNote?.subjective){
 const dt=new Date(lastNote.timestamp);
 const hrsAgo=Math.round(hoursSince(lastNote.timestamp));
 html+=`<div class="sec-hd"><span class="sec-title"> Last Note</span><span style="font-size:11px;color:var(--text-muted)">${hrsAgo}h ago · <button onclick="setSubTab('notes')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:11px;text-decoration:underline">all notes</button></span></div>
 <div style="margin:0 12px 12px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:11px 13px;border-left:3px solid var(--primary)">
 <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);margin-bottom:5px">${dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})}</div>
 ${lastNote.subjective?`<div style="font-size:13px;color:var(--text-dim);margin-bottom:4px"><b style="color:var(--primary);font-size:11px">S</b> ${esc(lastNote.subjective.slice(0,120))}${lastNote.subjective.length>120?'…':''}</div>`:''}
 ${lastNote.plan?`<div style="font-size:13px;color:var(--text-dim)"><b style="color:var(--accent);font-size:11px">P</b> ${esc(lastNote.plan.slice(0,160))}${lastNote.plan.length>160?'…':''}</div>`:''}
 </div>`;
 }

 // AI discharge summary button
 const _dcLabel=p.discharged?'Generate Discharge Summary':'Draft Discharge Summary';
 html+=aiPanel(p.id,'discharge_summary',_dcLabel,'ai-dc-'+p.id);

 return html;
}



function pdHistory(p){
 const ah=p.admissionHistory||{};
 const cc=ah.chiefComplaints||[];
 const ge=ah.generalExam||{};
 const se=ah.systemicExam||{};
 const soc=ah.socialHistory||{};

 const secHd=txt=>`<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;padding:12px 14px 5px">${txt}</div>`;
 const hasData=(obj)=>obj&&Object.values(obj).some(v=>v&&String(v).trim());

 let html=`<div style="padding:10px 14px 6px;display:flex;justify-content:flex-end">
 <button class="btn btn-primary btn-sm" onclick="showEditHistoryModal('${p.id}')"> Edit History</button></div>`;

 // Chief Complaints
 html+=secHd('Chief Complaints');
 html+=`<div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">`;
 if(!cc.length){html+=`<div style="padding:10px 12px;font-size:13px;color:var(--text-muted)">Not recorded</div>`;}
 else{cc.forEach((c,i)=>{ html+=`<div style="display:flex;align-items:baseline;justify-content:space-between;padding:8px 12px;${i<cc.length-1?'border-bottom:1px solid var(--border)33':''}"><span style="font-size:14px;font-weight:600">${esc(c.complaint)}</span><span style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">${esc(c.duration)}</span></div>`; });}
 html+=`</div>`;

 // HPI + Family + Social
 if(ah.hpi||ah.familyHistory||soc.occupation||soc.tobaccoAlcohol){
 html+=secHd('History');
 html+=`<div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px">`;
 if(ah.hpi)html+=`<div style="margin-bottom:8px"><div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">History of Present Illness</div><div style="font-size:13px;color:var(--text-dim);margin-top:3px;line-height:1.6">${esc(ah.hpi)}</div></div>`;
 if(ah.familyHistory)html+=`<div style="margin-bottom:8px"><div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">Family History</div><div style="font-size:13px;color:var(--text-dim);margin-top:3px">${esc(ah.familyHistory)}</div></div>`;
 if(soc.occupation||soc.tobaccoAlcohol)html+=`<div><div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px">Social History</div><div style="font-size:13px;color:var(--text-dim);margin-top:3px">${soc.occupation?'Occupation: '+esc(soc.occupation):''}${soc.occupation&&soc.tobaccoAlcohol?' · ':''}${soc.tobaccoAlcohol?esc(soc.tobaccoAlcohol):''}</div></div>`;
 html+=`</div>`;
 }

 // General Examination
 const GE_FIELDS=[['pallor','Pallor'],['icterus','Icterus'],['cyanosis','Cyanosis'],['clubbing','Clubbing'],['lymph','Lymphadenopathy'],['jvp','JVP'],['oedema','Oedema feet'],['nourishment','Nourishment'],['distress','Distress'],['skinTurgour','Skin turgour']];
 const geHasData=GE_FIELDS.some(([k])=>ge[k]);
 if(geHasData){
 html+=secHd('General Examination');
 html+=`<div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">`;
 GE_FIELDS.filter(([k])=>ge[k]).forEach(([k,lbl],i,arr)=>{
 html+=`<div style="display:flex;justify-content:space-between;align-items:center;padding:7px 12px;${i<arr.length-1?'border-bottom:1px solid var(--border)33':''}"><span style="font-size:12px;color:var(--text-muted)">${lbl}</span><span style="font-size:13px;font-weight:600">${esc(ge[k])}</span></div>`;
 });
 html+=`</div>`;
 }

 // Systemic Examination
 const SE_FIELDS=[['rs','Respiratory System'],['cvs','Cardiovascular System'],['gi','Gastrointestinal System'],['neuro','Neurological System'],['gu','Genitourinary System']];
 const seHasData=SE_FIELDS.some(([k])=>se[k]);
 if(seHasData){
 html+=secHd('Systemic Examination');
 html+=`<div style="margin:0 14px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);overflow:hidden">`;
 SE_FIELDS.filter(([k])=>se[k]).forEach(([k,lbl],i,arr)=>{
 html+=`<div style="padding:8px 12px;${i<arr.length-1?'border-bottom:1px solid var(--border)33':''}"><div style="font-size:11px;color:var(--text-muted);font-weight:700;text-transform:uppercase;letter-spacing:0.4px;margin-bottom:2px">${lbl}</div><div style="font-size:13px;color:var(--text-dim)">${esc(se[k])}</div></div>`;
 });
 html+=`</div>`;
 }

 if(!cc.length&&!ah.hpi&&!geHasData&&!seHasData){
 html+=`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No history recorded</div><div class="empty-sub">Tap Edit History to fill in</div></div>`;
 }
 // AI DDx
 html+=aiPanel(p.id,'ddx','Suggest Differential Diagnosis','ai-ddx-'+p.id);
 return html;
}

function showEditHistoryModal(pid){
 const p=getPatient(pid);if(!p)return;
 if(!p.admissionHistory)p.admissionHistory={chiefComplaints:[],hpi:'',familyHistory:'',socialHistory:{},generalExam:{},systemicExam:{}};
 const ah=p.admissionHistory;const cc=ah.chiefComplaints||[];
 const ge=ah.generalExam||{};const se=ah.systemicExam||{};const soc=ah.socialHistory||{};

 const geFld=[['pallor','Pallor'],['icterus','Icterus'],['cyanosis','Cyanosis'],['clubbing','Clubbing'],['lymph','Lymphadenopathy'],['jvp','JVP'],['oedema','Oedema feet'],['nourishment','Nourishment'],['distress','Distress'],['skinTurgour','Skin turgour']];
 const seFld=[['rs','RS'],['cvs','CVS'],['gi','GI'],['neuro','Neuro'],['gu','GU']];

 const body=`
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:8px">Chief Complaints</div>
 <div id="cc-list">${cc.map((c,i)=>`<div style="display:flex;gap:6px;margin-bottom:6px"><input class="form-input" id="cc-c-${i}" value="${esc(c.complaint)}" placeholder="Complaint" style="flex:1"><input class="form-input" id="cc-d-${i}" value="${esc(c.duration)}" placeholder="Duration" style="width:100px"><button onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:18px;padding:0 4px">×</button></div>`).join('')}</div>
 <button class="btn btn-ghost btn-sm" onclick="addCCRow()" style="margin-bottom:12px">+ Add Complaint</button>

 <div style="height:1px;background:var(--border);margin:10px 0"></div>
 <div class="form-group"><label class="form-label">History of Present Illness</label><textarea class="form-input" id="h-hpi" style="min-height:65px">${esc(ah.hpi||'')}</textarea></div>
 <div class="form-group"><label class="form-label">Family History</label><input class="form-input" id="h-fam" value="${esc(ah.familyHistory||'')}"></div>
 <div class="form-row"><div class="form-group"><label class="form-label">Occupation</label><input class="form-input" id="h-occ" value="${esc(soc.occupation||'')}"></div><div class="form-group"><label class="form-label">Tobacco / Alcohol</label><input class="form-input" id="h-tob" value="${esc(soc.tobaccoAlcohol||'')}"></div></div>

 <div style="height:1px;background:var(--border);margin:10px 0"></div>
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:8px">General Examination</div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px">
 ${geFld.map(([k,lbl])=>`<div class="form-group"><label class="form-label">${lbl}</label><input class="form-input" id="ge-${k}" value="${esc(ge[k]||'')}" placeholder="+/-"></div>`).join('')}
 </div>

 <div style="height:1px;background:var(--border);margin:10px 0"></div>
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:8px">Systemic Examination</div>
 ${seFld.map(([k,lbl])=>`<div class="form-group"><label class="form-label">${lbl}</label><input class="form-input" id="se-${k}" value="${esc(se[k]||'')}" placeholder="B/L AE+, S1S2+…"></div>`).join('')}

 <button class="btn btn-primary btn-full" onclick="saveHistory('${pid}')"> Save History</button>
 `;
 showModal(' Admission History', body);
}

function addCCRow(){
 const list=document.getElementById('cc-list');if(!list)return;
 const i=list.children.length;
 const div=document.createElement('div');
 div.style.cssText='display:flex;gap:6px;margin-bottom:6px';
 div.innerHTML=`<input class="form-input" id="cc-c-${i}" placeholder="Complaint" style="flex:1"><input class="form-input" id="cc-d-${i}" placeholder="Duration" style="width:100px"><button onclick="this.parentElement.remove()" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:18px;padding:0 4px">×</button>`;
 list.appendChild(div);
}

function saveHistory(pid){
 const p=getPatient(pid);if(!p)return;
 if(!p.admissionHistory)p.admissionHistory={};
 const ah=p.admissionHistory;
 // Chief complaints
 const ccList=document.getElementById('cc-list');
 const cc=[];
 if(ccList){[...ccList.children].forEach((row)=>{
 const inputs=row.querySelectorAll('input');
 const c=inputs[0]?.value?.trim();
 const d=inputs[1]?.value?.trim();
 if(c)cc.push({complaint:c,duration:d||''});
 });}
 ah.chiefComplaints=cc;
 ah.hpi=document.getElementById('h-hpi')?.value||'';
 ah.familyHistory=document.getElementById('h-fam')?.value||'';
 ah.socialHistory={occupation:document.getElementById('h-occ')?.value||'',tobaccoAlcohol:document.getElementById('h-tob')?.value||''};
 const ge={};['pallor','icterus','cyanosis','clubbing','lymph','jvp','oedema','nourishment','distress','skinTurgour'].forEach(k=>{const v=document.getElementById('ge-'+k)?.value;if(v)ge[k]=v;});
 ah.generalExam=ge;
 const se={};['rs','cvs','gi','neuro','gu'].forEach(k=>{const v=document.getElementById('se-'+k)?.value;if(v)se[k]=v;});
 ah.systemicExam=se;
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'history'});
 showToast(' History saved');
}

function getTreatments(p){return p.treatments||(p.antibiotics||[]).map(a=>({...a,category:'Antibiotic'}));}
function catColor(cat){return(CAT_CONFIG[cat]||{color:'#8ab4cc'}).color;}
function catIcon(cat){return(CAT_CONFIG[cat]||{icon:''}).icon;}

function pdTreatment(p){
 const allTx=getTreatments(p);
 const active=allTx.filter(t=>!t.stopped);
 const stopped=allTx.filter(t=>t.stopped);
 const activeCats=[...new Set(active.map(t=>t.category))].filter(Boolean);
 let html=`<div style="padding:10px 14px 6px;display:flex;gap:8px;align-items:center">
 <button class="btn btn-primary btn-sm" style="flex-shrink:0" onclick="navigate('add-treatment',{id:'${p.id}'})">+ Add</button>
 <div style="font-size:12px;color:var(--text-muted)">${active.length} active</div></div>`;
 if(!allTx.length)return html+`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No treatment recorded</div><div class="empty-sub">Tap + to add drugs, fluids, or protocols</div></div>`;
 const cats=['All',...activeCats];
 if(activeCats.length>2)html+=`<div class="cat-filter">${cats.map(c=>`<button class="cat-pill ${(UI.txCatFilter||'All')===c?'active':''}" onclick="setTxCatFilter('${esc(c)}')">${esc(c)}</button>`).join('')}</div>`;
 const filter=UI.txCatFilter||'All';
 const shown=filter==='All'?active:active.filter(t=>t.category===filter);
 if(shown.length){
 const grouped={};shown.forEach(t=>{(grouped[t.category]=grouped[t.category]||[]).push(t);});
 Object.entries(grouped).forEach(([cat,drugs])=>{
 const col=catColor(cat);
 html+=`<div class="sec-hd"><span class="sec-title" style="color:${col}">${catIcon(cat)} ${esc(cat)}</span><span style="font-size:11px;color:var(--text-muted)">${drugs.length}</span></div>`;
 drugs.forEach(tx=>{html+=drugCard(p.id,tx);});
 });
 } else {html+=`<div style="padding:20px;text-align:center;color:var(--text-muted);font-size:13px">No drugs in this category</div>`;}
 if(stopped.length){
 html+=`<div class="sec-hd"><span class="sec-title"> Stopped (${stopped.length})</span></div>`;
 stopped.slice().reverse().forEach(tx=>{
 html+=`<div class="drug-card stopped" style="padding-left:14px">
 <div class="drug-cat-bar" style="background:${catColor(tx.category)}"></div>
 <div class="row"><span style="font-weight:700;font-size:14px;text-decoration:line-through;padding-left:10px">${esc(tx.name.split(' ')[0])}</span><span style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${daysSince(tx.startDate)}d</span></div>
 ${tx.stopReason?`<div style="font-size:11px;color:var(--text-muted);padding-left:10px;margin-top:2px">${esc(tx.stopReason)}</div>`:''}
 </div>`;
 });
 }
 if(allTx.length>0){
 html+=`<div class="divider"></div>`;
 html+=aiPanel(p.id,'drug_check','Check Drug Safety & Interactions','ai-drug-'+p.id);
 html+=aiPanel(p.id,'abx_suggest','Antibiotic Review & Stewardship','ai-abx-'+p.id);
 }
 return html;
}

function drugCard(pid,tx){
 const cat=tx.category||'Other';const isAbx=CAT_CONFIG[cat]?.abx;const col=catColor(cat);
 const day=daysSince(tx.startDate)+1;
 const dayClass=isAbx&&tx.targetDays?(day/tx.targetDays>=1?'crit':day/tx.targetDays>=0.8?'warn':''):'';
 const pct=isAbx&&tx.targetDays?Math.min(100,Math.round((day/tx.targetDays)*100)):null;
 return`<div class="drug-card" style="padding-left:14px">
 <div class="drug-cat-bar" style="background:${col}"></div>
 <div class="row" style="align-items:flex-start">
 <div style="flex:1;min-width:0">
 <div class="drug-name">${esc(tx.name)}</div>
 <div class="drug-meta">${[tx.dose,tx.route,tx.freq].filter(Boolean).join(' · ')}</div>
 <div style="font-size:11px;color:var(--text-muted);padding-left:10px;margin-top:2px">Since ${fmtDate(tx.startDate)}${tx.indication?' · '+esc(tx.indication):''}</div>
 ${tx.rate?`<div style="font-size:11px;color:var(--primary);padding-left:10px;margin-top:2px">@ ${esc(tx.rate)} mL/hr${tx.volume?' | '+esc(tx.volume)+'mL':''}</div>`:''}
 ${tx.culture?`<div style="font-size:11px;color:var(--success);padding-left:10px;margin-top:2px">C/S: ${esc(tx.culture)}</div>`:''}
 ${tx.protocolNote?`<div style="font-size:11px;color:var(--warning);padding-left:10px;margin-top:2px">${esc(tx.protocolNote)}</div>`:''}
 </div>
 <div style="text-align:center;min-width:50px;flex-shrink:0">
 <div class="drug-day ${dayClass}">${isAbx?`D${day}`:`D${day}`}</div>
 ${isAbx&&tx.targetDays?`<div style="font-size:10px;color:var(--text-muted)">of ${tx.targetDays}d</div>`:''}
 </div></div>
 ${pct!==null?`<div class="abx-prog"><div class="abx-prog-fill" style="width:${pct}%;background:${pct>=100?'var(--danger)':pct>=80?'var(--warning)':'var(--primary)'}"></div></div>`:''}
 <div class="gap-row" style="margin-top:9px;padding-left:10px">
 <button class="btn btn-ghost btn-sm" onclick="showStopTxModal('${pid}','${tx.id}')"> Stop</button>
 <button class="btn btn-ghost btn-sm" onclick="showEditTxModal('${pid}','${tx.id}')"> Edit</button>
 ${isAbx?`<button class="btn btn-ghost btn-sm" onclick="navigate('add-treatment',{id:'${pid}'})">↑↓ Esc/De-esc</button>`:''}
 </div></div>`;
}

function showEditTxModal(pid, txId){
 const p=getPatient(pid);
 const tx=getTreatments(p).find(t=>t.id===txId);
 if(!tx)return;
 const isAbx=CAT_CONFIG[tx.category]?.abx;
 const isFluid=tx.category==='IV Fluid';
 showModal(` Edit: ${esc(tx.name.split(' ')[0])}`,`
 <div class="form-group"><label class="form-label">Name</label>
 <input class="form-input" id="et-name" value="${esc(tx.name)}"></div>
 ${isFluid?`
 <div class="form-row">
 <div class="form-group"><label class="form-label">Rate (mL/hr)</label><input class="form-input" id="et-rate" type="number" value="${esc(tx.rate||'')}"></div>
 <div class="form-group"><label class="form-label">Volume (mL)</label><input class="form-input" id="et-volume" type="number" value="${esc(tx.volume||'')}"></div></div>
 <div class="form-group"><label class="form-label">Additives</label><input class="form-input" id="et-dose" value="${esc(tx.dose||'')}"></div>
 `:`
 <div class="form-row">
 <div class="form-group"><label class="form-label">Dose</label><input class="form-input" id="et-dose" value="${esc(tx.dose||'')}"></div>
 <div class="form-group"><label class="form-label">Route</label>
 <select class="form-input" id="et-route">
 ${['PO','IV','SC','IM','NEB','Inhaled','SL','TD'].map(r=>`<option ${tx.route===r?'selected':''}>${r}</option>`).join('')}
 </select></div></div>
 <div class="form-group"><label class="form-label">Frequency</label>
 <div style="display:flex;flex-wrap:wrap;gap:5px;margin-bottom:6px">
 ${['OD','BD','TDS','QID','SOS','STAT','Weekly','Infusion'].map(f=>`<button class="qpick-btn" onclick="document.getElementById('et-freq').value='${f}'">${f}</button>`).join('')}
 </div>
 <input class="form-input" id="et-freq" value="${esc(tx.freq||'')}"></div>
 `}
 <div class="form-row">
 <div class="form-group"><label class="form-label">Start Date</label>
 <input class="form-input" id="et-start" type="date" value="${tx.startDate||today()}"></div>
 ${isAbx?`<div class="form-group"><label class="form-label">Target Days</label>
 <input class="form-input" id="et-target" type="number" value="${tx.targetDays||''}"></div>`:'<div></div>'}
 </div>
 <div class="form-group"><label class="form-label">Indication</label>
 <input class="form-input" id="et-ind" value="${esc(tx.indication||'')}"></div>
 ${isAbx?`<div class="form-group"><label class="form-label">Culture / Sensitivity</label>
 <input class="form-input" id="et-culture" value="${esc(tx.culture||'')}"></div>`:''}
 ${tx.protocolNote!==undefined?`<div class="form-group"><label class="form-label">Protocol Note</label>
 <input class="form-input" id="et-protnote" value="${esc(tx.protocolNote||'')}"></div>`:''}
 <button class="btn btn-primary btn-full" onclick="saveEditTx('${pid}','${txId}','${tx.category}')"> Update</button>
 `);
}

function saveEditTx(pid, txId, cat){
 const p=getPatient(pid);
 const tx=getTreatments(p).find(t=>t.id===txId);
 if(!tx)return;
 const isFluid=cat==='IV Fluid';
 const isAbx=CAT_CONFIG[cat]?.abx;
 tx.name=document.getElementById('et-name')?.value?.trim()||tx.name;
 tx.startDate=document.getElementById('et-start')?.value||tx.startDate;
 tx.indication=document.getElementById('et-ind')?.value||'';
 if(isFluid){
 tx.rate=document.getElementById('et-rate')?.value||'';
 tx.volume=document.getElementById('et-volume')?.value||'';
 tx.dose=document.getElementById('et-dose')?.value||'';
 } else {
 tx.dose=document.getElementById('et-dose')?.value||'';
 tx.route=document.getElementById('et-route')?.value||tx.route;
 tx.freq=document.getElementById('et-freq')?.value||'';
 }
 if(isAbx) tx.targetDays=parseInt(document.getElementById('et-target')?.value)||null;
 if(isAbx) tx.culture=document.getElementById('et-culture')?.value||'';
 const pn=document.getElementById('et-protnote');if(pn)tx.protocolNote=pn.value;
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'treatment'});
 showToast(' Updated');
}

function pdInv(p){
 const pending=(p.investigations||[]).filter(i=>i.status==='pending').slice().sort(sortByDateDesc);
 const done=(p.investigations||[]).filter(i=>i.status==='done').slice().sort(sortByDateDesc);

 let html=`<div style="padding:12px 14px 8px;display:flex;align-items:center;gap:8px">
  <button class="btn btn-primary btn-sm" onclick="navigate('add-investigation',{id:'${p.id}',invTemplate:null,invEditId:null})">+ Add</button>
  <span style="font-size:12px;color:var(--text-muted)">${(p.investigations||[]).length} total · ${pending.length} pending · ${done.length} done</span>
 </div>`;

 // AI Suggestion panel — always visible at top
 html+=invSuggestPanel(p.id);

 if(!(p.investigations||[]).length){
  return html+`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No investigations recorded</div><div class="empty-sub">Use AI to suggest what to order, or tap + Add</div></div>`;
 }
 if(pending.length){
 html+=`<div class="sec-hd"><span class="sec-title"> Pending (${pending.length})</span></div>`;
 pending.forEach(inv=>{
 html+=`<div class="inv-card pending-card" style="color:var(--text)" onclick="openInvResultModal('${p.id}','${inv.id}')">
 <div class="row">
 <div><div style="font-weight:700;font-size:14px">${esc(inv.name)}</div><div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">Ordered ${fmtDate(inv.orderedDate)}</div></div>
 <div style="display:flex;gap:6px;align-items:center">
 <button class="btn btn-success btn-sm" onclick="event.stopPropagation();openInvResultModal('${p.id}','${inv.id}')"> Done</button>
 <button class="btn btn-sm" style="background:#5c0a0a;color:var(--danger);border:1px solid var(--danger)33;padding:6px 9px" onclick="event.stopPropagation();deleteInv('${p.id}','${inv.id}')"></button></div></div></div>`;
 });
 }
 if(done.length){
 html+=`<div class="sec-hd"><span class="sec-title"> Results</span></div>`;
 done.forEach(inv=>{
  // Count abnormal fields for the badge
  let critCount=0,warnCount=0;
  if(inv.structuredData&&INV_TEMPLATES[inv.name]){
   const tpl=INV_TEMPLATES[inv.name];
   tpl.fields.filter(f=>f.type==='number').forEach(f=>{
    const raw=inv.structuredData[f.id];
    if(!raw||!String(raw).trim())return;
    const {status}=checkRange(f.id,raw);
    if(status==='critical')critCount++;
    else if(status==='low'||status==='high')warnCount++;
   });
  }
  const badgeHtml=critCount>0
   ?`<span class="rv-badge rv-badge-crit">⚠ ${critCount} CRITICAL</span>`
   :warnCount>0
    ?`<span class="rv-badge rv-badge-warn">↕ ${warnCount} abnormal</span>`
    :'';
  html+=`<div class="inv-card done-card" onclick="editInv('${p.id}','${inv.id}')">
 <div class="row" style="margin-bottom:${inv.structuredData||inv.result?'8px':'0'}">
 <div style="flex:1;min-width:0">
  <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap">
   <span style="font-weight:700;font-size:14px">${esc(inv.name)}</span>
   ${badgeHtml}
  </div>
  <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted);margin-top:2px">${fmtDate(inv.resultDate||inv.orderedDate)}</div>
 </div>
 <div style="display:flex;gap:6px;align-items:center">
 <span style="font-size:11px;color:var(--text-muted);font-weight:600"> Edit</span>
 <button class="btn btn-sm" style="background:#5c0a0a;color:var(--danger);border:1px solid var(--danger)33;padding:6px 9px" onclick="event.stopPropagation();deleteInv('${p.id}','${inv.id}')"></button></div></div>
 ${renderInvResult(inv)}
 </div>`;
 });
 }
 // AI interpret
 if((p.investigations||[]).filter(i=>i.status==='done').length>0){
 html+=aiPanel(p.id,'inv_interpret','Interpret All Results','ai-inv-'+p.id);
 }
 return html;
}

function renderInvResult(inv){
 if(!inv.result&&!inv.structuredData)return'';
 if(inv.structuredData&&INV_TEMPLATES[inv.name]){
  const tpl=INV_TEMPLATES[inv.name];
  const d=inv.structuredData;
  const filled=tpl.fields.filter(f=>d[f.id]&&String(d[f.id]).trim());
  if(!filled.length)return'';
  const nonFull=filled.filter(f=>f.span!=='full'&&f.type!=='textarea');
  const full=filled.filter(f=>f.span==='full'||f.type==='textarea');
  let html='<div class="result-grid">';
  nonFull.forEach(f=>{
   const {status,arrow}=checkRange(f.id,d[f.id]);
   const cls=status==='critical'?'rv-critical':status==='low'?'rv-low':status==='high'?'rv-high':'';
   html+=`<div class="result-field${cls?' '+cls:''}">
    <div class="result-val">${esc(String(d[f.id]))}${arrow?`<span class="rv-arrow">${arrow}</span>`:''}
     <span class="result-unit"> ${f.unit||''}</span>
    </div>
    <div class="result-lbl">${esc(f.label)}</div>
   </div>`;
  });
  full.forEach(f=>{
   html+=`<div class="result-field full"><div class="result-lbl">${esc(f.label)}</div><div style="font-size:13px;color:var(--text-dim);margin-top:3px">${esc(String(d[f.id]))}</div></div>`;
  });
  html+='</div>';
  return html;
 }
 if(inv.result)return`<div style="font-size:13px;color:var(--text-dim);line-height:1.55">${esc(inv.result)}</div>`;
 return'';
}

function pdNotes(p){
 const notes=(p.notes||[]).slice().sort(sortByDateDesc);
 let html=`<div style="padding:12px 14px 8px;display:flex;align-items:center;justify-content:space-between">
 <button class="btn btn-primary btn-sm" onclick="navigate('add-note',{id:'${p.id}'})"> Today's Note</button>
 <span style="font-size:12px;color:var(--text-muted);font-family:var(--font-mono)">${notes.length} note${notes.length!==1?'s':''}</span></div>`;
 if(!notes.length)return html+`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No notes yet</div><div class="empty-sub">Add today's ward round note</div></div>`;
 notes.forEach(note=>{
 const dt=new Date(note.timestamp);
 const dStr=dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})+' · '+dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
 const v=note.vitals||{};
 const hasVitals=v.bp||v.hr||v.spo2||v.temp||v.rr||v.gcs;
 const hasIO=note.io&&(note.io.ivFluid!==undefined||note.io.urine!==undefined||note.io.misc!==undefined);
 html+=`<div class="note-card" style="margin:6px 14px">
 <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
 <div class="note-date">${dStr}</div>
 <button onclick="showEditNoteModal('${p.id}','${note.id}')" style="background:var(--surface3);border:1px solid var(--border);color:var(--text-muted);cursor:pointer;font-size:12px;font-weight:700;padding:5px 10px;border-radius:6px;min-height:30px"> Edit</button></div>
 ${hasVitals?`<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:8px">
 ${v.bp?`<div class="vital-box"><div class="vital-val" style="font-size:14px">${v.bp}</div><div class="vital-lbl">BP</div></div>`:''}
 ${v.hr?`<div class="vital-box"><div class="vital-val" style="font-size:14px">${v.hr}</div><div class="vital-lbl">HR</div></div>`:''}
 ${v.spo2?`<div class="vital-box"><div class="vital-val" style="font-size:14px">${v.spo2}%</div><div class="vital-lbl">SpO₂</div></div>`:''}
 ${v.temp?`<div class="vital-box"><div class="vital-val" style="font-size:14px">${v.temp}°</div><div class="vital-lbl">Temp</div></div>`:''}
 ${v.rr?`<div class="vital-box"><div class="vital-val" style="font-size:14px">${v.rr}</div><div class="vital-lbl">RR</div></div>`:''}
 ${v.gcs?`<div class="vital-box"><div class="vital-val" style="font-size:12px">${esc(v.gcs)}</div><div class="vital-lbl">GCS</div></div>`:''}
 </div>`:''}
 ${hasIO?`<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:0;margin:0 0 8px;background:var(--bg);border:1px solid var(--border);border-radius:var(--radius-xs);overflow:hidden">
 ${note.io.ivFluid!==undefined?`<div style="text-align:center;padding:8px 4px;border-right:1px solid var(--border)"><div style="font-family:var(--font-mono);font-size:14px;font-weight:600;color:var(--primary)">${note.io.ivFluid}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;margin-top:2px">IV In</div></div>`:'<div></div>'}
 ${note.io.urine!==undefined?`<div style="text-align:center;padding:8px 4px;border-right:1px solid var(--border)"><div style="font-family:var(--font-mono);font-size:14px;font-weight:600;color:var(--success)">${note.io.urine}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;margin-top:2px">Urine</div></div>`:'<div></div>'}
 ${note.io.misc!==undefined?`<div style="text-align:center;padding:8px 4px;border-right:1px solid var(--border)"><div style="font-family:var(--font-mono);font-size:14px;font-weight:600;color:var(--warning)">${note.io.misc}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;margin-top:2px">Misc</div></div>`:'<div></div>'}
 <div style="text-align:center;padding:8px 4px"><div style="font-family:var(--font-mono);font-size:14px;font-weight:600;color:var(--text-dim)">${(Number(note.io?.urine||0)+Number(note.io?.misc||0))}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;margin-top:2px">Out</div></div></div>`:''}
 ${note.subjective?`<div class="note-text"><span style="color:var(--primary);font-size:11px;font-weight:700;margin-right:5px;font-family:var(--font-mono)">S</span>${esc(note.subjective)}</div>`:''}
 ${note.plan?`<div class="note-text" style="margin-top:${note.subjective?'6px':'0'}"><span style="color:var(--accent);font-size:11px;font-weight:700;margin-right:5px;font-family:var(--font-mono)">P</span>${esc(note.plan)}</div>`:''}
 ${!note.subjective&&!note.plan&&!hasVitals&&!hasIO&&!(note.photos||[]).length?`<div style="color:var(--text-muted);font-size:13px">Empty note</div>`:''}
 ${(note.photos||[]).length?(()=>{
   (note.photos||[]).forEach(ph=>_cachePhoto(note.id,ph.id,ph.b64));
   return `<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:8px">${note.photos.map(ph=>`<img src="${ph.b64}" onclick="viewCachedPhoto('${note.id}','${ph.id}')" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border);cursor:pointer;-webkit-tap-highlight-color:transparent" />`).join('')}</div>`;
 })():''}
 </div>`;
 });
 html+=`<div style="height:12px"></div>`;
 html+=aiPanel(p.id,'daily_plan','Suggest Management Plan','ai-plan-'+p.id);
 return html;
}

function showEditNoteModal(pid, noteId){
 const p=getPatient(pid);
 const note=(p?.notes||[]).find(n=>n.id===noteId);
 if(!note)return;
 const v=note.vitals||{};
 // Pre-load existing photos into temp store
 window._editNotePhotos=[...(note.photos||[])];
 showModal('Edit Note',`
 <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Vitals</div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">BP (mmHg)</label><input class="form-input" id="en-bp" value="${esc(v.bp||'')}" placeholder="120/80"></div>
 <div class="form-group"><label class="form-label">HR (/min)</label><input class="form-input" id="en-hr" type="number" inputmode="decimal" min="20" max="300" value="${v.hr||''}" placeholder="72" oninput="liveValidate(this,'hr',VITAL_LIMITS.hr)"><div class="val-hint">20-300</div></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">SpO2 (%)</label><input class="form-input" id="en-spo2" type="number" inputmode="decimal" min="50" max="100" value="${v.spo2||''}" placeholder="98" oninput="liveValidate(this,'spo2',VITAL_LIMITS.spo2)"><div class="val-hint">50-100</div></div>
 <div class="form-group"><label class="form-label">Temp (°C)</label><input class="form-input" id="en-temp" type="number" inputmode="decimal" step="0.1" min="30" max="45" value="${v.temp||''}" placeholder="37.0" oninput="liveValidate(this,'temp',VITAL_LIMITS.temp)"><div class="val-hint">30-45</div></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">RR (/min)</label><input class="form-input" id="en-rr" type="number" inputmode="decimal" min="4" max="80" value="${v.rr||''}" placeholder="16" oninput="liveValidate(this,'rr',VITAL_LIMITS.rr)"><div class="val-hint">4-80</div></div>
 <div class="form-group"><label class="form-label">GCS / AVPU</label><input class="form-input" id="en-gcs" value="${esc(v.gcs||'')}" placeholder="E4V5M6"></div></div>
 <div style="height:1px;background:var(--border);margin:12px 0"></div>
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Intake / Output</div>
 <div class="form-row-3">
 <div class="form-group"><label class="form-label">IV Fluid (mL)</label><input class="form-input" id="en-iv" type="number" value="${note.io?.ivFluid??''}"></div>
 <div class="form-group"><label class="form-label">Urine (mL)</label><input class="form-input" id="en-urine" type="number" value="${note.io?.urine??''}"></div>
 <div class="form-group"><label class="form-label">Misc (mL)</label><input class="form-input" id="en-misc" type="number" value="${note.io?.misc??''}"></div></div>
 <div style="height:1px;background:var(--border);margin:10px 0"></div>
 <div class="form-group"><label class="form-label">Subjective</label>
 <textarea class="form-input" id="en-subj" style="min-height:65px">${esc(note.subjective||'')}</textarea></div>
 <div class="form-group"><label class="form-label">Assessment / Plan</label>
 <textarea class="form-input" id="en-plan" style="min-height:80px">${esc(note.plan||'')}</textarea></div>
 <div style="height:1px;background:var(--border);margin:10px 0"></div>
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Photos</div>
 <div id="edit-note-photo-preview"></div>
 <label style="display:flex;align-items:center;gap:8px;cursor:pointer;background:var(--surface2);border:1px dashed var(--border);border-radius:var(--radius-sm);padding:10px 14px;margin-bottom:4px">
   <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
   <span style="font-size:13px;color:var(--text-dim)">Add photo</span>
   <input type="file" accept="image/*" multiple style="display:none" onchange="editNotePhotoSelected(this)">
 </label>
 <div style="display:flex;gap:8px;margin-top:12px">
 <button class="btn btn-primary btn-full" onclick="saveEditNote('${pid}','${noteId}')">Update Note</button>
 <button class="btn btn-danger btn-sm" onclick="deleteNote('${pid}','${noteId}')">Del</button></div>
 `);
 // Render existing photos after modal renders
 setTimeout(()=>renderEditNotePhotos(), 50);
}

function renderEditNotePhotos(){
  const el=document.getElementById('edit-note-photo-preview');
  if(!el)return;
  const photos=window._editNotePhotos||[];
  if(!photos.length){el.innerHTML='';return;}
  el.innerHTML=`<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:8px">${photos.map(ph=>`
    <div style="position:relative">
      <img src="${ph.b64}" onclick="viewNotePhoto('${ph.b64}')" style="width:72px;height:72px;object-fit:cover;border-radius:8px;border:1px solid var(--border);cursor:pointer"/>
      <button onclick="removeEditNotePhoto('${ph.id}')" style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;background:var(--danger);border:none;color:#fff;font-size:12px;font-weight:700;cursor:pointer;line-height:1">x</button>
      <div style="font-size:9px;color:var(--text-muted);text-align:center;margin-top:2px">${ph.kb||''}KB</div>
    </div>`).join('')}</div>`;
}

function removeEditNotePhoto(id){
  window._editNotePhotos=(window._editNotePhotos||[]).filter(p=>p.id!==id);
  renderEditNotePhotos();
}

async function editNotePhotoSelected(input){
  const files=Array.from(input.files);
  if(!files.length)return;
  const el=document.getElementById('edit-note-photo-preview');
  if(el)el.innerHTML+='<div style="font-size:12px;color:var(--text-muted);padding:4px">Compressing...</div>';
  for(const file of files){
    try{
      const {b64,kb}=await compressImageToBase64(file,100);
      if(!window._editNotePhotos)window._editNotePhotos=[];
      window._editNotePhotos.push({id:uid(),b64,kb,name:file.name});
    }catch(e){showToast('Image error: '+file.name);}
  }
  input.value='';
  renderEditNotePhotos();
}

function saveEditNote(pid, noteId){
 const p=getPatient(pid);
 const note=(p?.notes||[]).find(n=>n.id===noteId);
 if(!note)return;
 const vitals={};
 [['bp','en-bp'],['hr','en-hr'],['spo2','en-spo2'],['temp','en-temp'],['rr','en-rr'],['gcs','en-gcs']].forEach(([k,id])=>{
 const v=document.getElementById(id)?.value;if(v)vitals[k]=v;
 });
 const vErr=validateVitals(vitals);
 if(vErr.length){showToast('Invalid: '+vErr[0]);return;}
 note.vitals=vitals;
 note.subjective=document.getElementById('en-subj')?.value||'';
 note.plan=document.getElementById('en-plan')?.value||'';
 const io={};
 const iv2=document.getElementById('en-iv')?.value;const ur2=document.getElementById('en-urine')?.value;const mi2=document.getElementById('en-misc')?.value;
 if(iv2!==''&&iv2!==undefined)io.ivFluid=Number(iv2);if(ur2!==''&&ur2!==undefined)io.urine=Number(ur2);if(mi2!==''&&mi2!==undefined)io.misc=Number(mi2);
 note.io=io;
 note.photos=window._editNotePhotos||[];
 window._editNotePhotos=[];
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'notes'});
 showToast('Note updated');
}

function deleteNote(pid, noteId){
 const p=getPatient(pid);if(!p)return;
 const note=(p.notes||[]).find(n=>n.id===noteId);if(!note)return;
 const dt=new Date(note.timestamp).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'});
 const preview=note.subjective||note.plan||'';
 window._pendingDeleteNote={pid,noteId};
 showModal(' Delete Note',`
  <div style="text-align:center;padding:8px 0 16px">
   <div style="font-size:32px;margin-bottom:8px">🗑️</div>
   <div style="font-size:13px;font-weight:700;color:var(--text-muted);margin-bottom:4px">${dt}</div>
   ${preview?`<div style="font-size:12px;color:var(--text-dim);margin-bottom:14px;padding:8px 12px;background:var(--surface2);border-radius:var(--radius-xs);text-align:left;max-height:60px;overflow:hidden">${esc(preview.slice(0,100))}${preview.length>100?'…':''}</div>`:''}
   <div style="font-size:13px;color:var(--text-dim);margin-bottom:18px">Yeh note permanently delete ho jayega.<br>Isko undo nahi kiya ja sakta.</div>
   <button class="btn btn-danger btn-full" onclick="confirmDeleteNote()"> Delete Note</button>
   <button class="btn btn-ghost btn-full" onclick="closeModal()" style="margin-top:8px">Cancel</button>
  </div>
 `);
}

function confirmDeleteNote(){
 const d=window._pendingDeleteNote;if(!d)return;
 window._pendingDeleteNote=null;
 const p=getPatient(d.pid);
 if(p)p.notes=(p.notes||[]).filter(n=>n.id!==d.noteId);
 dbSave();closeModal();
 navigate('patient-detail',{id:d.pid,subTab:'notes'});
 showToast('Note deleted');
}




function pdAiChat(p){
 const chatKey='aiChat_'+p.id;
 if(!window._aiChats)window._aiChats={};
 const msgs=window._aiChats[chatKey]||[];

 // Quick action buttons
 const quickBtns=[
 {label:'DDx suggest karo',key:'ddx_q'},
 {label:'Aaj ka plan',key:'plan_q'},
 {label:'Investigations interpret karo',key:'inv_q'},
 {label:'Drug safety check',key:'drug_q'},
 {label:'Discharge summary',key:'dc_q'},
 {label:'Antibiotic review',key:'abx_q'},
 ];
 window._quickPrompts={
 ddx_q:'What is the most likely diagnosis and differentials for this patient?',
 plan_q:'What should be the management plan for today?',
 inv_q:'Interpret the investigation results and suggest next steps.',
 drug_q:'Check the current medications for interactions and dose adjustments needed.',
 dc_q:'Draft a complete discharge summary for this patient.',
 abx_q:'Review the antibiotic therapy and suggest changes based on culture results.'
 };

 let html=`<div style="display:flex;flex-direction:column">
 ${msgs.length===0?`<div style="padding:10px 12px 6px;border-bottom:1px solid var(--border)">
 <div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:6px">Quick Ask</div>
 <div style="display:flex;flex-wrap:wrap;gap:5px">
 ${quickBtns.map(b=>`<button class="qpick-btn" style="font-size:11px" onclick="aiChatQuick('${p.id}','${b.key}')">${b.label}</button>`).join('')}
 </div></div>`:`<div style="padding:6px 12px;border-bottom:1px solid var(--border);display:flex;flex-wrap:wrap;gap:4px">
 ${quickBtns.map(b=>`<button class="qpick-btn" style="font-size:10px;padding:4px 8px" onclick="aiChatQuick('${p.id}','${b.key}')">${b.label}</button>`).join('')}
 </div>`}
 <div id="ai-chat-msgs" style="padding:12px;min-height:100px">
 ${msgs.length===0?`<div style="text-align:center;padding:30px 20px;color:var(--text-muted)"><div style="font-size:28px;margin-bottom:8px"></div><div style="font-size:13px">Patient context ready.<br>Kuch bhi poocho — diagnosis, plan, drug dose, interpretation…</div></div>`:''}
 ${msgs.map(m=>`
 ${m.role==='user'?
 `<div style="display:flex;justify-content:flex-end;margin-bottom:10px"><div style="background:var(--primary);color:#0c1a27;padding:9px 13px;border-radius:14px 14px 3px 14px;font-size:13px;max-width:78%">${esc(m.content)}</div></div>`
 :`<div style="display:flex;justify-content:flex-start;margin-bottom:10px">
 <div style="background:var(--surface2);border:1px solid var(--border);padding:9px 13px;border-radius:14px 14px 14px 3px;font-size:13px;max-width:88%;line-height:1.6;color:var(--text-dim)">${renderMd(m.content)}</div></div>`
 }
 `).join('')}
 <div id="ai-chat-typing" style="display:none;padding:8px 0">
 <div style="background:var(--surface2);border:1px solid var(--border);padding:9px 13px;border-radius:14px 14px 14px 3px;display:inline-block"><span class="spinner"></span><span style="font-size:12px;color:var(--text-muted)">AI is thinking…</span></div></div></div>
 <div style="padding:8px 12px 14px;border-top:1px solid var(--border);position:sticky;bottom:0;background:var(--surface);z-index:10;padding-bottom:calc(14px + env(safe-area-inset-bottom,0px))">
 <div style="display:flex;gap:6px;align-items:flex-end">
 <label style="cursor:pointer;flex-shrink:0;align-self:flex-end;height:40px;display:flex;align-items:center;justify-content:center;width:40px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm)" title="Upload image/PDF">
 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>
 <input type="file" accept="image/*,application/pdf" style="display:none" onchange="aiChatFileSelect(this,'${p.id}')"></label>
 <textarea id="ai-chat-input" class="form-input" placeholder="Poocho ya file upload karo…" style="flex:1;min-height:40px;max-height:100px;resize:none;line-height:1.4;padding:9px 12px" onkeydown="if(event.key==='Enter'&&!event.shiftKey){event.preventDefault();aiChatSendInput('${p.id}')}"></textarea>
 <button class="btn btn-primary btn-sm" onclick="aiChatSendInput('${p.id}')" style="flex-shrink:0;align-self:flex-end;height:40px;width:40px;padding:0;display:flex;align-items:center;justify-content:center">
 <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
 </button></div>
 <div id="ai-file-preview-${p.id}"></div></div></div>`;
 return html;
}



// ── File upload to AI chat ──
function aiChatFileSelect(input, pid){
 const file=input.files[0];if(!file)return;
 // Store file for sending, show preview
 window._pendingFile=window._pendingFile||{};
 window._pendingFile[pid]=file;
 const preview=document.getElementById('ai-file-preview-'+pid);
 if(preview){
 const fn=esc(file.name);
 preview.innerHTML='<div style="margin-top:6px;padding:6px 10px;background:var(--surface2);border:1px solid var(--border);border-radius:8px;display:flex;align-items:center;justify-content:space-between"><span style="font-size:12px;color:var(--primary)">\uD83D\uDCCE '+fn+'</span><button id="cancel-file-'+pid+'" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:18px;padding:0 4px">x</button></div>';
 setTimeout(()=>{const b=document.getElementById('cancel-file-'+pid);if(b)b.onclick=()=>aiCancelFile(pid);},50);
 }
 input.value='';
}

function aiCancelFile(pid){
 if(window._pendingFile)delete window._pendingFile[pid];
 const preview=document.getElementById('ai-file-preview-'+pid);
 if(preview)preview.innerHTML='';
}

async function aiChatUploadFile(file, pid, extraMsg){
 try{
  await _doFileUpload(file, pid, extraMsg||'');
 }catch(e){showToast(' File upload failed');}
}

async function aiChatUpload(input, pid){
 const file=input.files[0];if(!file)return;
 try{
  await _doFileUpload(file, pid, '');
 }catch(e){showToast(' File upload failed');}
}

/** Reads file as base64, sends to Claude API for analysis, pushes result to AI chat. Shared by aiChatUploadFile and aiChatUpload. */
async function _doFileUpload(file, pid, extraMsg){
 const p=getPatient(pid);if(!p)return;
 const chatKey='aiChat_'+pid;
 if(!window._aiChats)window._aiChats={};
 if(!window._aiChats[chatKey])window._aiChats[chatKey]=[];
 const msgs=window._aiChats[chatKey];

 // Show uploading
 msgs.push({role:'user',content:' '+file.name+' (analyzing…)'});
 UI.subTab='ai-chat';render();

 try{
 // Read file as base64
 const b64=await new Promise((res,rej)=>{
 const r=new FileReader();
 r.onload=e=>res(e.target.result.split(',')[1]);
 r.onerror=rej;
 r.readAsDataURL(file);
 });

 const isPDF=file.type==='application/pdf';
 const mediaType=isPDF?'application/pdf':file.type||'image/jpeg';

 // Update user message
 msgs[msgs.length-1]={role:'user',content:' '+file.name+(extraMsg?' — '+extraMsg:''),_file:{b64,mediaType,isPDF}};

 const context=buildPatientContext(p);
 const _key=DB.settings?.claudeKey||'';
 if(!_key){msgs.push({role:'assistant',content:' Settings mein Claude API Key daalo.'});window._aiChats[chatKey]=msgs;chatSave();UI.subTab='ai-chat';render();return;}

 const userContent=isPDF?[
 {type:'document',source:{type:'base64',media_type:'application/pdf',data:b64}},
 {type:'text',text:'Patient context:\n'+context+'\n\nAnalyze this report. Extract every value, identify abnormals, interpret clinically for this patient, and end with ACTION block to save results.'}
 ]:[
 {type:'image',source:{type:'base64',media_type:mediaType,data:b64}},
 {type:'text',text:'Patient context:\n'+context+'\n\nAnalyze this image/report. Extract every value, identify abnormals, interpret clinically for this patient, and end with ACTION block to save results.'}
 ];

 const res=await fetch('https://api.anthropic.com/v1/messages',{
 method:'POST',
 headers:{'Content-Type':'application/json','x-api-key':_key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
 body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:1000,
 system:'You are a senior physician analyzing a medical report for patient '+p.name+', '+p.age+'y '+p.sex+'.\n\nAfter analyzing, end your response with an ACTION block:\n[ACTION:{"type":"add_investigation_result","name":"CBC with DC","date":"YYYY-MM-DD","result":"Hb: 10 g/dL | TLC: 8000","structured":{"hb":"10","tlc":"8000"}}]\n\nExtract ALL values. Use exact investigation name. For CBC use keys: hb,tlc,plt,neut,lymph,mcv,pcv. For LFT: tbili,dbili,sgot,sgpt,alp,ggt,tprot,alb. For RFT: urea,creat,egfr,na,k,cl,hco3. For ABG: ph,pco2,po2,hco3abg,be,lactate. Be clinical and direct.',
 messages:[{role:'user',content:userContent}]})
 });
 const data=await res.json();
 const reply=data.content?.[0]?.text||'Could not analyze file.';
 msgs.push({role:'assistant',content:reply,_canApply:true,_pid:pid});
 }catch(e){
 msgs.push({role:'assistant',content:' File analysis failed: '+String(e)});
 }
 window._aiChats[chatKey]=msgs;
 chatSave();
 UI.subTab='ai-chat';render();
 setTimeout(()=>{const el=document.getElementById('ai-chat-msgs');if(el)el.scrollTop=el.scrollHeight;},100);
}

// ── AI-to-patient: parse AI suggestion and apply ──
function aiApplyToDiagnoses(pid,text){
 const p=getPatient(pid);if(!p)return;
 // Extract diagnosis lines from AI text
 const lines=text.split('\n');
 const dxLines=lines.filter(l=>/^[-•*\d]/.test(l.trim())&&l.length>3&&l.length<80);
 if(!dxLines.length){showToast(' Koi diagnosis nahi mili text mein');return;}
 showModal('Add Diagnoses from AI',`
 <div style="font-size:13px;color:var(--text-dim);margin-bottom:10px">Select which to add:</div>
 ${dxLines.map((l,i)=>{const dx=l.replace(/^[-•*\d.\s]+/,'').trim();return`<label style="display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--border)33;cursor:pointer"><input type="checkbox" id="dx-apply-${i}" checked style="width:16px;height:16px"><span style="font-size:13px">${esc(dx)}</span></label>`;}).join('')}
 <button class="btn btn-primary btn-full" style="margin-top:12px" onclick="confirmApplyDx('${pid}',${JSON.stringify(dxLines)})"> Add Selected</button>
 `);
}

function confirmApplyDx(pid,dxLines){
 const p=getPatient(pid);if(!p)return;
 let added=0;
 dxLines.forEach((l,i)=>{
 const cb=document.getElementById('dx-apply-'+i);
 if(cb&&cb.checked){
 const dx=l.replace(/^[-•*\d.\s]+/,'').trim();
 if(dx&&!(p.diagnoses||[]).includes(dx)){(p.diagnoses||=[]).push(dx);added++;}
 }
 });
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'overview'});
 showToast(' '+added+' diagnosis added');
}


function renderActionCard(m, pid, chatKey, idx){
 if(m._applied)return '';
 if(!m._action)return '';
 const summary=esc(aiActionSummary(m._action));
 // Store action data globally so onclick can access it
 window._pendingActions=window._pendingActions||{};
 window._pendingActions[chatKey+'_'+idx]={pid,chatKey,idx};
 return '<div style="margin-top:7px;background:#061a0f;border:2px solid var(--success);border-radius:12px;padding:10px 13px;max-width:82%">'+
 '<div style="font-size:12px;color:var(--success);font-weight:700;margin-bottom:5px"> Save to patient record?</div>'+
 '<div style="font-size:12px;color:var(--text-dim);margin-bottom:9px">'+summary+'</div>'+
 '<div style="display:flex;gap:8px">'+
 '<button onclick="aiConfirmApply(this)" data-pid="'+pid+'" data-chatkey="'+chatKey+'" data-idx="'+idx+'" style="background:var(--success);color:#0c1a27;border:none;border-radius:8px;padding:10px 20px;font-weight:700;font-size:14px;cursor:pointer"> Haan, Save Karo</button>'+
 '<button onclick="aiDismissAction(this)" data-pid="'+pid+'" data-chatkey="'+chatKey+'" data-idx="'+idx+'" style="background:var(--surface2);color:var(--text);border:1px solid var(--border);border-radius:8px;padding:10px 16px;font-weight:700;font-size:13px;cursor:pointer"> Nahi</button>'+
 '</div></div>';
}

function renderMd(text){
 if(!text)return'';
 return esc(text)
 .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>')
 .replace(/\n/g,'<br>');
}



function aiActionSummary(action){
 if(!action)return'';
 if(action.type==='add_diagnosis')return'Add diagnoses: '+( action.values||[]).join(', ');
 if(action.type==='add_investigation')return'Order investigations: '+(action.values||[]).join(', ');
 if(action.type==='add_investigation_result')return'Save result: '+action.name+(action.result?' — '+action.result.slice(0,60):'');
 if(action.type==='add_note')return'Add note: '+(action.plan||action.subjective||'').slice(0,80);
 return JSON.stringify(action).slice(0,80);
}

function aiConfirmApply(btn){
 const pid=btn.dataset.pid;const chatKey=btn.dataset.chatkey;const msgIdx=parseInt(btn.dataset.idx);
 const msgs=window._aiChats?.[chatKey];if(!msgs)return;
 const msg=msgs[msgIdx];if(!msg||!msg._action)return;
 const action=msg._action;
 msg._applied=true;msg._action=null;
 aiAutoApply(pid, action, chatKey);
 UI.subTab='ai-chat';render();
}

function aiDismissAction(btn){
 const pid=btn.dataset.pid;const chatKey=btn.dataset.chatkey;const msgIdx=parseInt(btn.dataset.idx);
 const msgs=window._aiChats?.[chatKey];if(!msgs)return;
 const msg=msgs[msgIdx];if(!msg)return;
 msg._action=null;
 UI.subTab='ai-chat';render();
 showToast('Cancelled');
}

function aiAutoApply(pid, action, chatKey){
 const p=getPatient(pid);if(!p||!action)return;
 const type=action.type;
 let msg='';

 if(type==='add_diagnosis'&&action.values?.length){
 const added=[];
 action.values.forEach(dx=>{
 const clean=dx.replace(/^[-•*\d.\s]+/,'').trim();
 if(clean&&!(p.diagnoses||[]).includes(clean)){(p.diagnoses||=[]).push(clean);added.push(clean);}
 });
 if(added.length){dbSave();msg=' Diagnoses added: '+added.join(', ');}
 else msg='ℹ Diagnoses already exist';
 }
 else if(type==='add_investigation'&&action.values?.length){
 action.values.forEach(inv=>{
 (p.investigations||=[]).push({id:uid(),name:inv,orderedDate:today(),status:'pending',result:'',structuredData:null,resultDate:null});
 });
 dbSave();msg=' Investigations ordered: '+action.values.join(', ');
 }
 else if(type==='add_investigation_result'){
 const invName=action.name||'Investigation';
 const invResult=action.result||'';
 const invDate=action.date&&action.date!=='YYYY-MM-DD'?action.date:today();
 const structured=action.structured||null;
 const existing=(p.investigations||[]).find(i=>i.name===invName&&i.status==='pending');
 if(existing){
 existing.status='done';existing.result=invResult;existing.resultDate=invDate;
 if(structured)existing.structuredData=structured;
 } else {
 (p.investigations||=[]).push({id:uid(),name:invName,orderedDate:invDate,status:'done',result:invResult,structuredData:structured,resultDate:invDate});
 }
 dbSave();msg=' '+invName+' result saved in Inv. tab';
 }
 else if(type==='add_note'&&(action.plan||action.subjective)){
 (p.notes||=[]).push({id:uid(),timestamp:new Date().toISOString(),vitals:{},subjective:action.subjective||'',plan:action.plan||''});
 dbSave();msg=' Note added';
 }

 if(msg){
 const msgs=window._aiChats[chatKey]||[];
 msgs.push({role:'assistant',content:msg,_isApply:true});
 window._aiChats[chatKey]=msgs;
 chatSave();
 UI.subTab='ai-chat';render();
 showToast(msg);
 setTimeout(()=>{const el=document.getElementById('ai-chat-msgs');if(el)el.scrollTop=el.scrollHeight;},100);
 }
}


function clearAiChat(pid){
 const chatKey='aiChat_'+pid;
 if(window._aiChats)delete window._aiChats[chatKey];
 chatSave();
 UI.subTab='ai-chat';render();
 showToast('Chat cleared');
}

function aiChatQuick(pid,key){
 const prompt=window._quickPrompts&&window._quickPrompts[key];
 if(prompt)aiChatSend(pid,prompt);
}

async function aiChatSendInput(pid){
 const inp=document.getElementById('ai-chat-input');
 if(!inp)return;
 const msg=inp.value.trim();
 const pendingFile=window._pendingFile?.[pid];
 if(!msg&&!pendingFile)return;
 inp.value='';
 try{
  // Clear file preview
  if(pendingFile){
  delete window._pendingFile[pid];
  const preview=document.getElementById('ai-file-preview-'+pid);
  if(preview)preview.innerHTML='';
  await aiChatUploadFile(pendingFile, pid, msg);
  } else {
  await aiChatSend(pid,msg);
  }
 }catch(e){
  showToast(' Message failed — check connection');
  console.error('aiChatSendInput error:',e);
 }
}

async function aiChatSend(pid, userMsg){
 const p=getPatient(pid);if(!p)return;
 const chatKey='aiChat_'+pid;
 if(!window._aiChats)window._aiChats={};
 if(!window._aiChats[chatKey])window._aiChats[chatKey]=[];
 const msgs=window._aiChats[chatKey];

 // Add user message and re-render
 msgs.push({role:'user',content:userMsg});
 UI.subTab='ai-chat';
 render();

 // Scroll to bottom + show typing
 setTimeout(()=>{
 const el=document.getElementById('ai-chat-msgs');
 if(el)el.scrollTop=el.scrollHeight;
 const typing=document.getElementById('ai-chat-typing');
 if(typing)typing.style.display='block';
 },50);

 // Build conversation history for API
 const context=buildPatientContext(p);
 const systemPrompt='You are a senior physician assistant who can update this patient record. Patient: '+p.name+', '+p.age+'y '+p.sex+'.\n\nIMPORTANT: When asked to add/update anything, include this at the very end of your response (single line, no line breaks inside):\n[ACTION:{"type":"add_diagnosis","values":["Dx1","Dx2"]}]\n\nTypes:\n- add_diagnosis: {"type":"add_diagnosis","values":["..."]}\n- add_investigation: {"type":"add_investigation","values":["CBC","LFT"]}\n- add_investigation_result: {"type":"add_investigation_result","name":"CBC with DC","date":"2026-03-19","result":"Hb:14","structured":{"hb":"14"}}\n- add_note: {"type":"add_note","plan":"...","subjective":"..."}\n\nDo NOT add line breaks inside the ACTION block. For read-only questions answer normally. Be direct. Use Indian drug names.\n\n'+context;

 const apiMessages=msgs.map(m=>({role:m.role,content:m.content}));

 try{
 const _key=DB.settings?.claudeKey||'';
 if(!_key){msgs.push({role:'assistant',content:' Settings mein Claude API Key daalo.'});window._aiChats[chatKey]=msgs;UI.subTab='ai-chat';render();return;}
 const res=await fetch('https://api.anthropic.com/v1/messages',{
 method:'POST',
 headers:{'Content-Type':'application/json','x-api-key':_key,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
 body:JSON.stringify({model:'claude-sonnet-4-20250514',max_tokens:800,system:systemPrompt,messages:apiMessages})
 });
 const data=await res.json();
 const reply=data.content?.[0]?.text||'Sorry, koi response nahi mila.';
 // Parse ACTION block
 // Find ACTION block - handle multiline
 const actionStart=reply.indexOf('[ACTION:');
 let actionMatch=null;let actionRaw=null;
 if(actionStart!==-1){
 const actionEnd=reply.lastIndexOf('}]');
 if(actionEnd>actionStart){
 actionRaw=reply.slice(actionStart+8,actionEnd+1).trim().replace(/\s+/g,' ');
 actionMatch={0:reply.slice(actionStart,actionEnd+2)};
 }
 }
 let actionData=null;let displayReply=reply;
 if(actionMatch){
 try{actionData=JSON.parse(actionRaw);displayReply=reply.replace(actionMatch[0],'').trim();}catch(e){console.warn('ACTION parse err:',e);actionData=null;}
 }
 msgs.push({role:'assistant',content:displayReply,_action:actionData,_pid:pid});
 // Store pending action — wait for doctor confirmation
 }catch(e){
 msgs.push({role:'assistant',content:' AI se connect nahi ho paya. Internet check karo.'});
 }

 window._aiChats[chatKey]=msgs;
 chatSave();
 UI.subTab='ai-chat';
 render();
 setTimeout(()=>{
 const el=document.getElementById('ai-chat-msgs');
 if(el)el.scrollTop=el.scrollHeight;
 },100);
}


function pdVitals(p){
 const notes=(p.notes||[]).slice().sort((a,b)=>new Date(a.timestamp)-new Date(b.timestamp));
 if(notes.length<2){
 return`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">Not enough data</div><div class="empty-sub">2+ notes with vitals needed for trends</div></div>`;
 }

 // Extract vitals series
 const series={bp_s:[],bp_d:[],hr:[],spo2:[],temp:[],rr:[]};
 const labels=[];
 notes.forEach(n=>{
 const v=n.vitals||{};
 const dt=new Date(n.timestamp);
 labels.push(dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})+'\n'+dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}));
 const bp=v.bp||'';const bpParts=bp.split('/');
 series.bp_s.push(bpParts[0]?parseFloat(bpParts[0]):null);
 series.bp_d.push(bpParts[1]?parseFloat(bpParts[1]):null);
 series.hr.push(v.hr?parseFloat(v.hr):null);
 series.spo2.push(v.spo2?parseFloat(v.spo2):null);
 series.temp.push(v.temp?parseFloat(v.temp):null);
 series.rr.push(v.rr?parseFloat(v.rr):null);
 });

 // Reference ranges for color coding
 const refs={
 bp_s:{min:90,max:140,label:'SBP mmHg',color:'#e74c3c'},
 bp_d:{min:60,max:90,label:'DBP mmHg',color:'#c0392b'},
 hr:{min:60,max:100,label:'HR /min',color:'#f39c12'},
 spo2:{min:94,max:100,label:'SpO₂ %',color:'#27ae60'},
 temp:{min:36.1,max:37.8,label:'Temp °C',color:'#8e44ad'},
 rr:{min:12,max:20,label:'RR /min',color:'#2980b9'}
 };

 // Latest values with trend arrows
 const latest=notes[notes.length-1].vitals||{};
 const prev=notes.length>1?notes[notes.length-2].vitals||{}:{};

 function trendArrow(curr,prevVal,low,high){
 if(!curr||!prevVal)return'';
 const diff=parseFloat(curr)-parseFloat(prevVal);
 const outRange=parseFloat(curr)<low||parseFloat(curr)>high;
 if(Math.abs(diff)<0.5)return'<span style="color:var(--success)">→</span>';
 return diff>0
 ?`<span style="color:${outRange?'var(--danger)':'var(--success)'}">↑</span>`
 :`<span style="color:${outRange?'var(--warning)':'var(--primary)'}">↓</span>`;
 }

 function statusColor(val,low,high){
 if(!val)return'var(--text-muted)';
 const v=parseFloat(val);
 if(v<low||v>high)return'var(--danger)';
 if(v<low*1.05||v>high*0.95)return'var(--warning)';
 return'var(--success)';
 }

 // Summary cards row
 const bpParts=(latest.bp||'').split('/');
 const cards=[
 {lbl:'BP',val:latest.bp||'—',color:statusColor(bpParts[0],90,140),trend:trendArrow(bpParts[0],(prev.bp||'').split('/')[0],90,140)},
 {lbl:'HR',val:latest.hr?latest.hr+' bpm':'—',color:statusColor(latest.hr,60,100),trend:trendArrow(latest.hr,prev.hr,60,100)},
 {lbl:'SpO₂',val:latest.spo2?latest.spo2+'%':'—',color:statusColor(latest.spo2,94,100),trend:trendArrow(latest.spo2,prev.spo2,94,100)},
 {lbl:'Temp',val:latest.temp?latest.temp+'°C':'—',color:statusColor(latest.temp,36.1,37.8),trend:trendArrow(latest.temp,prev.temp,36.1,37.8)},
 {lbl:'RR',val:latest.rr?latest.rr+'/min':'—',color:statusColor(latest.rr,12,20),trend:trendArrow(latest.rr,prev.rr,12,20)},
 ];

 let html=`<div style="padding:10px 12px">`;

 // Latest vitals summary
 html+=`<div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Latest Vitals</div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:7px;margin-bottom:14px">
 ${cards.map(c=>`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px">
 <div style="font-size:10px;color:var(--text-muted);font-weight:700;text-transform:uppercase;margin-bottom:3px">${c.lbl}</div>
 <div style="font-size:18px;font-weight:800;color:${c.color};font-family:var(--font-mono)">${c.val} ${c.trend}</div></div>`).join('')}
 </div>`;

 // Charts - use canvas
 const charts=[
 {key:'bp',label:'Blood Pressure (mmHg)',s1:series.bp_s,s2:series.bp_d,
 c1:'#e74c3c',c2:'#c0392b',l1:'SBP',l2:'DBP',refMin:90,refMax:140},
 {key:'hr',label:'Heart Rate (bpm)',s1:series.hr,
 c1:'#f39c12',l1:'HR',refMin:60,refMax:100},
 {key:'spo2',label:'SpO₂ (%)',s1:series.spo2,
 c1:'#27ae60',l1:'SpO₂',refMin:94,refMax:100},
 {key:'temp',label:'Temperature (°C)',s1:series.temp,
 c1:'#8e44ad',l1:'Temp',refMin:36.1,refMax:37.8},
 {key:'rr',label:'Respiratory Rate (/min)',s1:series.rr,
 c1:'#2980b9',l1:'RR',refMin:12,refMax:20},
 ];

 charts.forEach(ch=>{
 const hasData=ch.s1.some(v=>v!==null)||(ch.s2&&ch.s2.some(v=>v!==null));
 if(!hasData)return;
 html+=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:10px">
 <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px">${ch.label}</div>
 <canvas id="chart-${ch.key}-${p.id}" height="140" style="width:100%"></canvas></div>`;
 });

 html+=`</div>`;

 // Draw charts after render
 setTimeout(()=>drawVitalsCharts(p.id, labels, charts),80);
 return html;
}

function drawVitalsCharts(pid, labels, charts){
 charts.forEach(ch=>{
 const canvas=document.getElementById('chart-'+ch.key+'-'+pid);
 if(!canvas)return;
 const hasData=ch.s1.some(v=>v!==null)||(ch.s2&&ch.s2.some(v=>v!==null));
 if(!hasData)return;

 const ctx=canvas.getContext('2d');
 const W=canvas.offsetWidth||canvas.parentElement.offsetWidth||300;
 const H=140;
 canvas.width=W*window.devicePixelRatio||W;
 canvas.height=H*window.devicePixelRatio||H;
 ctx.scale(window.devicePixelRatio||1,window.devicePixelRatio||1);

 const PAD={t:10,r:10,b:40,l:40};
 const cW=W-PAD.l-PAD.r;const cH=H-PAD.t-PAD.b;
 const n=labels.length;
 if(n<1)return;

 // Get all values for range
 const allVals=[...ch.s1,...(ch.s2||[])].filter(v=>v!==null);
 if(!allVals.length)return;
 const vMin=Math.min(...allVals,ch.refMin||0)*0.97;
 const vMax=Math.max(...allVals,ch.refMax||100)*1.03;
 const vRange=vMax-vMin||1;

 const xPos=i=>PAD.l+(i/(n-1||1))*cW;
 const yPos=v=>PAD.t+cH-(((v-vMin)/vRange)*cH);

 // Background
 ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--surface').trim()||'#0e2235';
 ctx.fillRect(0,0,W,H);

 // Reference band
 if(ch.refMin&&ch.refMax){
 ctx.fillStyle='rgba(39,174,96,0.08)';
 ctx.fillRect(PAD.l,yPos(ch.refMax),cW,yPos(ch.refMin)-yPos(ch.refMax));
 // Ref lines
 ctx.strokeStyle='rgba(39,174,96,0.3)';ctx.lineWidth=1;ctx.setLineDash([4,4]);
 ctx.beginPath();ctx.moveTo(PAD.l,yPos(ch.refMax));ctx.lineTo(PAD.l+cW,yPos(ch.refMax));ctx.stroke();
 ctx.beginPath();ctx.moveTo(PAD.l,yPos(ch.refMin));ctx.lineTo(PAD.l+cW,yPos(ch.refMin));ctx.stroke();
 ctx.setLineDash([]);
 }

 // Grid lines Y
 ctx.strokeStyle='rgba(255,255,255,0.06)';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){
 const y=PAD.t+(i/4)*cH;
 ctx.beginPath();ctx.moveTo(PAD.l,y);ctx.lineTo(PAD.l+cW,y);ctx.stroke();
 const val=(vMax-(i/4)*vRange).toFixed(1);
 ctx.fillStyle='rgba(255,255,255,0.35)';ctx.font='9px monospace';ctx.textAlign='right';
 ctx.fillText(val,PAD.l-4,y+3);
 }

 // Draw lines
 [[ch.s1,ch.c1,ch.l1],[ch.s2,ch.c2,ch.l2]].forEach(([series,color,lbl])=>{
 if(!series||!color)return;
 // Fill under line
 ctx.beginPath();
 let started=false;
 series.forEach((v,i)=>{
 if(v===null)return;
 if(!started){ctx.moveTo(xPos(i),yPos(v));started=true;}
 else ctx.lineTo(xPos(i),yPos(v));
 });
 // Close path for fill
 const lastIdx=series.map((v,i)=>[v,i]).filter(([v])=>v!==null).pop();
 const firstIdx=series.map((v,i)=>[v,i]).filter(([v])=>v!==null)[0];
 if(lastIdx&&firstIdx){
 ctx.lineTo(xPos(lastIdx[1]),PAD.t+cH);
 ctx.lineTo(xPos(firstIdx[1]),PAD.t+cH);
 ctx.closePath();
 const grad=ctx.createLinearGradient(0,PAD.t,0,PAD.t+cH);
 grad.addColorStop(0,color+'44');grad.addColorStop(1,color+'00');
 ctx.fillStyle=grad;ctx.fill();
 }

 // Line
 ctx.beginPath();ctx.strokeStyle=color;ctx.lineWidth=2;ctx.lineJoin='round';
 started=false;
 series.forEach((v,i)=>{
 if(v===null){started=false;return;}
 if(!started){ctx.moveTo(xPos(i),yPos(v));started=true;}
 else ctx.lineTo(xPos(i),yPos(v));
 });
 ctx.stroke();

 // Dots + out-of-range highlight
 series.forEach((v,i)=>{
 if(v===null)return;
 const outRange=(ch.refMin&&v<ch.refMin)||(ch.refMax&&v>ch.refMax);
 ctx.beginPath();
 ctx.arc(xPos(i),yPos(v),outRange?4:3,0,Math.PI*2);
 ctx.fillStyle=outRange?'#e74c3c':color;
 ctx.fill();
 if(outRange){
 ctx.strokeStyle='#e74c3c';ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(xPos(i),yPos(v),6,0,Math.PI*2);ctx.stroke();
 }
 });
 });

 // X axis labels
 ctx.fillStyle='rgba(255,255,255,0.4)';ctx.font='8px sans-serif';ctx.textAlign='center';
 const step=Math.max(1,Math.floor(n/5));
 for(let i=0;i<n;i+=step){
 const parts=labels[i].split('\n');
 ctx.fillText(parts[0],xPos(i),H-PAD.b+12);
 if(parts[1])ctx.fillText(parts[1],xPos(i),H-PAD.b+22);
 }
 });
}


// ── Glucose log entry types ──
const GLUCOSE_TYPES=['Fasting','Pre-Breakfast','Post-Breakfast','Pre-Lunch','Post-Lunch','Pre-Dinner','Post-Dinner','Bedtime','Random','2hr PP'];

function pdGlucose(p){
 if(!p.glucoseLog)p.glucoseLog=[];
 const log=p.glucoseLog.slice().sort((a,b)=>new Date(a.ts)-new Date(b.ts)); // asc for chart

 // Stats
 const vals=log.map(e=>e.value);
 const avg=vals.length?Math.round(vals.reduce((s,v)=>s+v,0)/vals.length):null;
 const high=vals.length?Math.max(...vals):null;
 const low=vals.length?Math.min(...vals):null;
 const inRange=vals.filter(v=>v>=70&&v<=180).length;
 const tir=vals.length?Math.round((inRange/vals.length)*100):null;

 function glucoseColor(v){
 if(v<70)return'#e74c3c';
 if(v<100)return'#27ae60';
 if(v<=180)return'#f39c12';
 if(v<=250)return'#e67e22';
 return'#c0392b';
 }
 function glucoseLabel(v){
 if(v<70)return' HYPO';
 if(v<100)return'🟢 Normal';
 if(v<=140)return'🟡 Pre-meal OK';
 if(v<=180)return'🟡 Post-meal OK';
 if(v<=250)return'🟠 High';
 return' Very High';
 }

 let html=`<div style="padding:10px 12px">`;

 // Add entry button
 html+=`<button class="btn btn-primary btn-full" onclick="showGlucoseModal('${p.id}')" style="margin-bottom:12px">+ Add Blood Sugar Reading</button>`;

 if(!log.length){
 html+=`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No readings yet</div><div class="empty-sub">Add first blood sugar reading above</div></div>`;
 html+=`</div>`;return html;
 }

 // Stats bar
 html+=`<div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:7px;margin-bottom:14px">
 ${avg!==null?`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px;text-align:center"><div style="font-size:18px;font-weight:800;color:${glucoseColor(avg)};font-family:var(--font-mono)">${avg}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;font-weight:700">Avg</div></div>`:''}
 ${high!==null?`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px;text-align:center"><div style="font-size:18px;font-weight:800;color:${glucoseColor(high)};font-family:var(--font-mono)">${high}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;font-weight:700">High</div></div>`:''}
 ${low!==null?`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px;text-align:center"><div style="font-size:18px;font-weight:800;color:${glucoseColor(low)};font-family:var(--font-mono)">${low}</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;font-weight:700">Low</div></div>`:''}
 ${tir!==null?`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:9px;text-align:center"><div style="font-size:18px;font-weight:800;color:${tir>=70?'var(--success)':tir>=50?'var(--warning)':'var(--danger)'};font-family:var(--font-mono)">${tir}%</div><div style="font-size:9px;color:var(--text-muted);text-transform:uppercase;font-weight:700">In Range</div></div>`:''}
 </div>`;

 // Chart
 if(log.length>=2){
 html+=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:12px">
 <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;margin-bottom:8px">Trend (mg/dL)</div>
 <canvas id="glucose-chart-${p.id}" height="150" style="width:100%"></canvas></div>`;
 }

 // Log list — grouped by date
 const byDate={};
 log.slice().reverse().forEach(e=>{
 const d=e.ts.slice(0,10);
 if(!byDate[d])byDate[d]=[];
 byDate[d].push(e);
 });

 Object.entries(byDate).forEach(([date,entries])=>{
 const dt=new Date(date);
 html+=`<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;padding:8px 0 5px">${dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})}</div>`;
 entries.forEach(e=>{
 html+=`<div style="display:flex;align-items:center;justify-content:space-between;padding:9px 12px;background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);margin-bottom:6px">
 <div>
 <div style="font-size:13px;font-weight:600">${esc(e.type)}</div>
 <div style="font-size:10px;color:var(--text-muted);margin-top:2px">${new Date(e.ts).toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}${e.dose?' · '+esc(e.dose)+'U'+(e.insulinType?' '+esc(e.insulinType):''):''}${e.note?' · '+esc(e.note):''}</div></div>
 <div style="display:flex;align-items:center;gap:10px">
 <div>
 <div style="font-size:22px;font-weight:800;color:${glucoseColor(e.value)};font-family:var(--font-mono);text-align:right">${e.value}</div>
 <div style="font-size:9px;text-align:right;color:${glucoseColor(e.value)}">${glucoseLabel(e.value)}</div></div>
 <button onclick="deleteGlucose('${p.id}','${e.id}')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:18px;padding:4px"></button></div></div>`;
 });
 });

 html+=`</div>`;

 // Draw chart after render
 if(log.length>=2){
 setTimeout(()=>drawGlucoseChart(p.id, log),80);
 }
 return html;
}

function drawGlucoseChart(pid, log){
 const canvas=document.getElementById('glucose-chart-'+pid);
 if(!canvas)return;
 const W=canvas.offsetWidth||canvas.parentElement.offsetWidth||300;
 const H=150;
 canvas.width=W*(window.devicePixelRatio||1);
 canvas.height=H*(window.devicePixelRatio||1);
 const ctx=canvas.getContext('2d');
 ctx.scale(window.devicePixelRatio||1,window.devicePixelRatio||1);

 const PAD={t:10,r:10,b:44,l:44};
 const cW=W-PAD.l-PAD.r;const cH=H-PAD.t-PAD.b;
 const n=log.length;

 const vals=log.map(e=>e.value);
 const vMin=Math.min(...vals,60)*0.96;
 const vMax=Math.max(...vals,250)*1.04;
 const vR=vMax-vMin||1;

 const xPos=i=>PAD.l+(i/(n-1||1))*cW;
 const yPos=v=>PAD.t+cH-(((v-vMin)/vR)*cH);

 // BG
 ctx.fillStyle='#0e2235';ctx.fillRect(0,0,W,H);

 // Zones
 const zones=[
 {lo:250,hi:vMax,color:'rgba(192,57,43,0.15)'},
 {lo:180,hi:250,color:'rgba(230,126,34,0.12)'},
 {lo:70,hi:180,color:'rgba(39,174,96,0.10)'},
 {lo:vMin,hi:70,color:'rgba(231,76,60,0.15)'},
 ];
 zones.forEach(z=>{
 const y1=Math.max(PAD.t,yPos(Math.min(z.hi,vMax)));
 const y2=Math.min(PAD.t+cH,yPos(Math.max(z.lo,vMin)));
 ctx.fillStyle=z.color;ctx.fillRect(PAD.l,y1,cW,y2-y1);
 });

 // Ref lines
 [70,140,180,250].forEach(ref=>{
 if(ref<vMin||ref>vMax)return;
 ctx.strokeStyle='rgba(255,255,255,0.12)';ctx.lineWidth=1;ctx.setLineDash([3,5]);
 ctx.beginPath();ctx.moveTo(PAD.l,yPos(ref));ctx.lineTo(PAD.l+cW,yPos(ref));ctx.stroke();
 ctx.fillStyle='rgba(255,255,255,0.3)';ctx.font='8px monospace';ctx.textAlign='left';
 ctx.fillText(ref,PAD.l+2,yPos(ref)-2);
 });
 ctx.setLineDash([]);

 // Y axis
 ctx.strokeStyle='rgba(255,255,255,0.06)';ctx.lineWidth=1;
 for(let i=0;i<=4;i++){
 const y=PAD.t+(i/4)*cH;
 ctx.beginPath();ctx.moveTo(PAD.l,y);ctx.lineTo(PAD.l+cW,y);ctx.stroke();
 const val=Math.round(vMax-(i/4)*vR);
 ctx.fillStyle='rgba(255,255,255,0.35)';ctx.font='9px monospace';ctx.textAlign='right';
 ctx.fillText(val,PAD.l-4,y+3);
 }

 // Gradient fill
 const grad=ctx.createLinearGradient(0,PAD.t,0,PAD.t+cH);
 grad.addColorStop(0,'rgba(243,156,18,0.4)');grad.addColorStop(1,'rgba(243,156,18,0)');
 ctx.beginPath();
 log.forEach((e,i)=>{i===0?ctx.moveTo(xPos(i),yPos(e.value)):ctx.lineTo(xPos(i),yPos(e.value));});
 ctx.lineTo(xPos(n-1),PAD.t+cH);ctx.lineTo(xPos(0),PAD.t+cH);ctx.closePath();
 ctx.fillStyle=grad;ctx.fill();

 // Line
 ctx.beginPath();ctx.strokeStyle='#f39c12';ctx.lineWidth=2;ctx.lineJoin='round';
 log.forEach((e,i)=>{i===0?ctx.moveTo(xPos(i),yPos(e.value)):ctx.lineTo(xPos(i),yPos(e.value));});
 ctx.stroke();

 // Dots
 log.forEach((e,i)=>{
 const c=e.value<70||e.value>250?'#e74c3c':e.value>180?'#e67e22':'#f39c12';
 ctx.beginPath();ctx.arc(xPos(i),yPos(e.value),e.value<70||e.value>250?5:3,0,Math.PI*2);
 ctx.fillStyle=c;ctx.fill();
 if(e.value<70||e.value>250){
 ctx.strokeStyle=c;ctx.lineWidth=2;
 ctx.beginPath();ctx.arc(xPos(i),yPos(e.value),7,0,Math.PI*2);ctx.stroke();
 }
 });

 // X labels — date+time
 ctx.fillStyle='rgba(255,255,255,0.4)';ctx.font='8px sans-serif';ctx.textAlign='center';
 const step=Math.max(1,Math.floor(n/5));
 log.forEach((e,i)=>{
 if(i%step!==0)return;
 const dt=new Date(e.ts);
 ctx.fillText(dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short'}),xPos(i),H-PAD.b+12);
 ctx.fillText(dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'}),xPos(i),H-PAD.b+22);
 });
}

function showGlucoseModal(pid){
 const now=new Date();
 const hh=String(now.getHours()).padStart(2,'0');
 const mm=String(now.getMinutes()).padStart(2,'0');
 showModal(' Add Blood Sugar',`
 <div class="form-group"><label class="form-label">Reading (mg/dL) *</label>
 <input class="form-input" id="gl-val" type="number" placeholder="e.g. 126" autofocus></div>
 <div class="form-group"><label class="form-label">Type</label>
 <select class="form-input" id="gl-type">
 ${GLUCOSE_TYPES.map(t=>`<option>${t}</option>`).join('')}
 </select></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Date</label><input class="form-input" id="gl-date" type="date" value="${today()}"></div>
 <div class="form-group"><label class="form-label">Time</label><input class="form-input" id="gl-time" type="time" value="${hh}:${mm}"></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Insulin dose (units)</label>
 <input class="form-input" id="gl-dose" type="number" inputmode="decimal" placeholder="e.g. 6"></div>
 <div class="form-group"><label class="form-label">Insulin type</label>
 <select class="form-input" id="gl-insulin-type">
 <option value="">— None —</option>
 <option>Regular (Actrapid)</option>
 <option>NPH (Insulatard)</option>
 <option>Glargine (Lantus)</option>
 <option>Detemir (Levemir)</option>
 <option>Degludec (Tresiba)</option>
 <option>Aspart (NovoRapid)</option>
 <option>Lispro (Humalog)</option>
 <option>Glulisine (Apidra)</option>
 <option>30/70 Mixtard</option>
 <option>50/50 Mix</option>
 <option>Sliding Scale</option></select></div></div>
 <div class="form-group"><label class="form-label">Note — optional</label>
 <input class="form-input" id="gl-note" placeholder="e.g. after food, symptomatic"></div>
 <button class="btn btn-primary btn-full" onclick="saveGlucose('${pid}')"> Save Reading</button>
 `);
}

function saveGlucose(pid){
 const p=getPatient(pid);if(!p)return;
 const val=parseFloat(document.getElementById('gl-val')?.value);
 if(!val||isNaN(val)){showToast(' Value required');return;}
 const date=document.getElementById('gl-date')?.value||today();
 const time=document.getElementById('gl-time')?.value||'00:00';
 if(!p.glucoseLog)p.glucoseLog=[];
 p.glucoseLog.push({
 id:uid(),
 ts:new Date(date+'T'+time+':00').toISOString(),
 value:val,
 type:document.getElementById('gl-type')?.value||'Random',
 dose:document.getElementById('gl-dose')?.value||'',
 insulinType:document.getElementById('gl-insulin-type')?.value||'',
 note:document.getElementById('gl-note')?.value||''
 });
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'glucose'});
 showToast(' Reading saved');
}

function deleteGlucose(pid,entryId){
 const p=getPatient(pid);if(!p)return;
 window._pendingDeleteGlucose={pid,entryId};
 showModal('Delete Reading?',`
 <div style="text-align:center;padding:8px 0 16px">
 <div style="font-size:13px;color:var(--text-dim);margin-bottom:16px">This blood sugar entry will be permanently removed.</div>
 <button class="btn btn-danger btn-full" onclick="confirmDeleteGlucose()">Delete</button>
 <button class="btn btn-ghost btn-full" onclick="closeModal()" style="margin-top:8px">Cancel</button>
 </div>
 `);
}

function confirmDeleteGlucose(){
 const d=window._pendingDeleteGlucose;if(!d)return;
 window._pendingDeleteGlucose=null;
 const p=getPatient(d.pid);
 if(p)p.glucoseLog=(p.glucoseLog||[]).filter(e=>e.id!==d.entryId);
 dbSave();closeModal();
 navigate('patient-detail',{id:d.pid,subTab:'glucose'});
 showToast('Deleted');
}

function pdTimeline(p){
 const events=[];
 events.push({date:p.admitDate,label:'Admitted',sub:`${p.currentWard||'Ward'}, Bed ${p.bed||'—'}`,color:'var(--primary)'});
 (p.movements||[]).forEach(m=>events.push({date:m.date,label:`${m.from} → ${m.to}`,sub:m.note||'Transfer',color:'var(--warning)'}));
 getTreatments(p).forEach(t=>{
  events.push({date:t.startDate,label:`Started: ${t.name}`,sub:`${t.dose||''} ${t.route||''}`.trim(),color:'var(--success)'});
  if(t.stopped)events.push({date:t.stopDate||today(),label:`Stopped: ${t.name}`,sub:t.stopReason||'',color:'var(--danger)'});
 });
 (p.notes||[]).forEach(n=>{events.push({date:n.timestamp.slice(0,10),label:'Note',sub:(n.plan||'').slice(0,60)+((n.plan?.length>60)?'…':''),color:'var(--border)'});});
 if(p.discharged)events.push({date:p.dischargeDate,label:'Discharged',sub:'',color:'var(--success)'});
 events.sort((a,b)=>new Date(b.date)-new Date(a.date));
 let html='<div style="padding:12px 16px">';
 events.forEach((e,i)=>{
 html+=`<div class="tl-item"><div style="display:flex;flex-direction:column;align-items:center;flex-shrink:0">
 <div class="tl-dot" style="background:${e.color}"></div>
 ${i<events.length-1?`<div style="width:1px;background:var(--border);flex:1;min-height:30px;margin-top:4px"></div>`:''}
 </div><div style="padding-bottom:8px;flex:1">
 <div style="font-weight:700;font-size:14px">${esc(e.label)}</div>
 <div style="font-family:var(--font-mono);font-size:11px;color:var(--text-muted)">${fmtDate(e.date)}</div>
 ${e.sub?`<div style="font-size:12px;color:var(--text-dim);margin-top:3px">${esc(e.sub)}</div>`:''}
 </div></div>`;
 });
 return html+'</div>';
}

// ══════════════════════════════════════════════════
// VIEW: ADD / EDIT INVESTIGATION
// ══════════════════════════════════════════════════
function vAddInv(){
 // Edit mode — unchanged single-form flow
 if(UI.invEditId){
  const p=getPatient(UI.patientId);
  const inv=p?.investigations?.find(i=>i.id===UI.invEditId);
  if(!inv)return'<div style="padding:20px">Not found</div>';
  return renderInvForm(inv.name,inv.structuredData||null,inv.result||'',inv.orderedDate,true);
 }
 // Single template selected (from "Enter results now" path) → show form
 if(UI.invTemplate){return renderInvForm(UI.invTemplate,null,'',today(),false);}
 // Default: batch picker
 return renderTemplatePicker();
}

function renderTemplatePicker(){
 // Initialise selection set (preserve across filterTpl re-draws)
 if(!window._invSelections)window._invSelections=new Set();
 const p=getPatient(UI.patientId);
 const alreadyOrdered=new Set((p?.investigations||[]).filter(i=>i.status==='pending').map(i=>i.name));

 let html=`
 <div class="search-input-wrap" style="display:flex;gap:8px;align-items:center">
  <input class="form-input" id="tpl-search" placeholder="🔍  Search investigations…"
   oninput="filterTpl(this.value)" style="flex:1">
  <button class="btn btn-ghost btn-sm" onclick="clearInvSelections()" id="tpl-clear-btn"
   style="display:none;flex-shrink:0;white-space:nowrap">Clear</button>
 </div>

 <div style="padding:6px 14px 2px;font-size:11px;color:var(--text-muted)">
  Tap to select · Tap category to select all
 </div>

 <div id="tpl-list" style="padding-bottom:100px">`;

 Object.entries(INV_CATEGORIES).forEach(([cat,names])=>{
  html+=`<div class="tpl-section" id="tplsec-${esc(cat)}">
   <div class="tpl-section-title" onclick="toggleCatSelect('${esc(cat)}')"
    style="cursor:pointer;display:flex;align-items:center;justify-content:space-between;padding:10px 14px 6px">
    <span>${cat}</span>
    <span id="tplcat-count-${esc(cat)}" style="font-size:10px;color:var(--primary);font-family:var(--font-mono);font-weight:700"></span>
   </div>`;
  names.forEach(n=>{
   const isPending=alreadyOrdered.has(n);
   html+=`<div class="tpl-row" id="tplrow-${_tplId(n)}" data-name="${esc(n)}" data-cat="${esc(cat)}"
    onclick="toggleInvSel('${_tplId(n)}','${esc(n)}')"
    style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid var(--border)33;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:background 0.1s">
    <div class="tpl-checkbox" id="tplchk-${_tplId(n)}"
     style="width:22px;height:22px;border-radius:6px;border:2px solid var(--border-light);flex-shrink:0;display:flex;align-items:center;justify-content:center;transition:all 0.15s"></div>
    <div style="flex:1;min-width:0">
     <div style="font-size:13px;font-weight:700;color:var(--text)">${esc(n)}</div>
     ${isPending?`<div style="font-size:10px;color:var(--warning);margin-top:1px;font-weight:700">⏳ Already ordered</div>`:''}
    </div>
   </div>`;
  });
  html+=`</div>`;
 });

 // Free text row
 html+=`<div class="tpl-section" id="tplsec-__other__">
  <div class="tpl-section-title" style="padding:10px 14px 6px">Other</div>
  <div onclick="selectTemplate('__free__')"
   style="display:flex;align-items:center;gap:12px;padding:11px 14px;border-bottom:1px solid var(--border)33;cursor:pointer">
   <div style="width:22px;height:22px;border-radius:6px;border:2px solid var(--border-light);flex-shrink:0;display:flex;align-items:center;justify-content:center">
    <span style="font-size:14px;color:var(--primary)">+</span>
   </div>
   <div style="font-size:13px;font-weight:700;color:var(--text-dim)">Free text / Custom investigation</div>
  </div>
 </div>
 </div>

 <div id="tpl-confirm-bar" style="display:none;position:sticky;bottom:0;z-index:50;
  background:var(--surface);border-top:1px solid var(--border);
  padding:12px 14px calc(12px + env(safe-area-inset-bottom,0px))">
  <button class="btn btn-primary btn-full" onclick="confirmBatchInv()"
   style="font-size:15px;font-weight:800">
   <span id="tpl-confirm-label">Order 0 investigations</span>
  </button>
 </div>`;

 return html;
}

// Stable short ID for a template name (used as DOM id)
/** Converts an investigation template name to a safe DOM id string (replaces non-alphanumeric with _). */
function _tplId(name){return name.replace(/[^a-z0-9]/gi,'_');}

function toggleInvSel(domId, name){
 if(!window._invSelections)window._invSelections=new Set();
 const sel=window._invSelections;
 const chk=document.getElementById('tplchk-'+domId);
 const row=document.getElementById('tplrow-'+domId);
 if(!chk||!row)return;

 if(sel.has(name)){
  sel.delete(name);
  chk.style.background='';
  chk.style.borderColor='var(--border-light)';
  chk.innerHTML='';
  row.style.background='';
 } else {
  sel.add(name);
  chk.style.background='var(--primary)';
  chk.style.borderColor='var(--primary)';
  chk.innerHTML='<span style="color:var(--bg);font-size:13px;font-weight:900;line-height:1">✓</span>';
  row.style.background='var(--primary-glow)';
 }
 _updateBatchBar();
}

function toggleCatSelect(cat){
 if(!window._invSelections)window._invSelections=new Set();
 // Find all visible rows in this category
 const sec=document.getElementById('tplsec-'+cat.replace(/[^a-z0-9]/gi,'_'));
 // Fallback: find by data-cat
 const rows=[...document.querySelectorAll(`.tpl-row[data-cat="${cat}"]`)].filter(r=>r.style.display!=='none');
 if(!rows.length)return;
 const allSel=rows.every(r=>window._invSelections.has(r.dataset.name));
 rows.forEach(r=>{
  const name=r.dataset.name;
  const domId=_tplId(name);
  if(allSel){
   window._invSelections.delete(name);
   const chk=document.getElementById('tplchk-'+domId);
   if(chk){chk.style.background='';chk.style.borderColor='var(--border-light)';chk.innerHTML='';}
   r.style.background='';
  } else {
   window._invSelections.add(name);
   const chk=document.getElementById('tplchk-'+domId);
   if(chk){chk.style.background='var(--primary)';chk.style.borderColor='var(--primary)';chk.innerHTML='<span style="color:var(--bg);font-size:13px;font-weight:900;line-height:1">✓</span>';}
   r.style.background='var(--primary-glow)';
  }
 });
 _updateBatchBar();
}

/** Updates the sticky "Order X investigations" confirm bar and per-category selected counts in the batch picker. */
function _updateBatchBar(){
 const count=window._invSelections?window._invSelections.size:0;
 const bar=document.getElementById('tpl-confirm-bar');
 const lbl=document.getElementById('tpl-confirm-label');
 const clr=document.getElementById('tpl-clear-btn');
 if(bar)bar.style.display=count>0?'block':'none';
 if(lbl)lbl.textContent=`Order ${count} investigation${count!==1?'s':''}`;
 if(clr)clr.style.display=count>0?'flex':'none';
 // Update per-category counts
 if(window._invSelections){
  const catCounts={};
  window._invSelections.forEach(name=>{
   const row=document.querySelector(`.tpl-row[data-name="${name}"]`);
   if(row){const cat=row.dataset.cat;catCounts[cat]=(catCounts[cat]||0)+1;}
  });
  document.querySelectorAll('[id^="tplcat-count-"]').forEach(el=>{
   const cat=el.id.replace('tplcat-count-','');
   el.textContent=catCounts[cat]?`${catCounts[cat]} selected`:'';
  });
 }
}

function clearInvSelections(){
 if(!window._invSelections)return;
 window._invSelections.forEach(name=>{
  const domId=_tplId(name);
  const chk=document.getElementById('tplchk-'+domId);
  const row=document.getElementById('tplrow-'+domId);
  if(chk){chk.style.background='';chk.style.borderColor='var(--border-light)';chk.innerHTML='';}
  if(row)row.style.background='';
 });
 window._invSelections.clear();
 _updateBatchBar();
}

function confirmBatchInv(){
 const p=getPatient(UI.patientId);if(!p)return;
 if(!window._invSelections||window._invSelections.size===0){showToast('Select at least one investigation');return;}
 const date=today();
 let added=0;
 window._invSelections.forEach(name=>{
  // Don't add duplicates that are already pending
  const alreadyPending=(p.investigations||[]).some(i=>i.name===name&&i.status==='pending');
  if(alreadyPending)return;
  (p.investigations||=[]).push({id:uid(),name,orderedDate:date,status:'pending',result:'',structuredData:null,resultDate:null});
  added++;
 });
 const skipped=window._invSelections.size-added;
 window._invSelections.clear();
 dbSave();
 const msg=skipped>0
  ?`✓ ${added} ordered · ${skipped} already pending`
  :`✓ ${added} investigation${added!==1?'s':''} ordered`;
 showToast(msg);
 navigate('patient-detail',{id:UI.patientId,subTab:'investigations'});
}

function filterTpl(q){
 const list=document.getElementById('tpl-list');
 if(!list)return;
 const lq=q.toLowerCase().trim();
 if(!lq){
  list.querySelectorAll('.tpl-row,.tpl-section').forEach(el=>el.style.display='');
  return;
 }
 list.querySelectorAll('.tpl-row').forEach(row=>{
  const match=row.dataset.name.toLowerCase().includes(lq);
  row.style.display=match?'':'none';
 });
 list.querySelectorAll('.tpl-section').forEach(sec=>{
  const visible=[...sec.querySelectorAll('.tpl-row')].some(r=>r.style.display!=='none');
  sec.style.display=visible?'':'none';
 });
}

function selectTemplate(name){
 window._invSelections=new Set(); // clear batch state
 UI.invTemplate=name;
 render();
 document.getElementById('content')?.scrollTo(0,0);
}

function renderInvForm(name, existingData, existingFreeText, existingDate, isEdit){
 const tpl=INV_TEMPLATES[name];
 const isFree=name==='__free__'||!tpl;
 let html=`<div style="padding:12px">`;
 if(!isEdit&&tpl){
 html+=`<div style="font-size:13px;color:var(--text-muted);margin-bottom:12px;display:flex;align-items:center;gap:8px"><button class="btn btn-ghost btn-sm" onclick="navigate('add-investigation',{id:'${UI.patientId}',invTemplate:null,invEditId:null})">← Change</button><span>${esc(name)}</span></div>`;
 }
 html+=`<div class="form-group"><label class="form-label">Date Ordered</label><input class="form-input" id="inv-date" type="date" value="${existingDate||today()}"></div>`;
 if(isFree){
 html+=`<div class="form-group"><label class="form-label">Investigation Name</label><input class="form-input" id="inv-custom-name" value="${isEdit?esc(name):''}" placeholder="e.g. MRI Brain"></div>`;
 html+=`<div class="form-group"><label class="form-label">Result</label><textarea class="form-input" id="inv-free-result" style="min-height:110px" placeholder="Enter result…">${esc(existingFreeText)}</textarea></div>`;
 } else {
 html+=`<div class="result-grid">`;
 tpl.fields.forEach(f=>{
 const val=existingData?existingData[f.id]||'':'';
 const isFullRow=f.span==='full'||f.type==='textarea';
 html+=`<div class="form-group ${isFullRow?'result-field full':'result-field'}" style="${isFullRow?'grid-column:1/-1':''}">`;
 html+=`<label class="form-label">${esc(f.label)}${f.unit?` <span style="font-weight:400;text-transform:none;color:var(--text-muted)">${esc(f.unit)}</span>`:''}</label>`;
 if(f.type==='textarea'){
 html+=`<textarea class="form-input" id="invf-${f.id}" placeholder="${esc(f.placeholder||'')}" style="min-height:60px">${esc(String(val))}</textarea>`;
 } else {
 html+=`<input class="form-input" id="invf-${f.id}" type="${f.type}" ${f.step?`step="${f.step}"`:''} value="${esc(String(val))}" placeholder="${esc(f.placeholder||'')}">`;
 }
 html+=`</div>`;
 });
 html+=`</div>`;
 }
 const isEditMode=isEdit;
 html+=`<button class="btn btn-primary btn-full" style="margin-top:8px" onclick="saveInvForm(${isEditMode},'${esc(name)}')"> ${isEdit?'Update':'Save'} Investigation</button>`;
 html+=`</div>`;
 return html;
}

// ══════════════════════════════════════════════════
// VIEW: FORMS (Add Patient, Note, Antibiotic, Move)
// ══════════════════════════════════════════════════
function vAddPatient(){
 const p=UI.editMode&&UI.patientId?getPatient(UI.patientId):null;
 const v=f=>p?(p[f]||''):'';
 const DEPTS=['Medicine','Ortho','Cardiology','Gynaecology','Surgery'];
 const selDepts=p?.departments||[];
 setTimeout(()=>{ _selDepts=[...selDepts]; },0);
 return`<div style="padding:14px">
 <div class="form-section" style="padding-top:0;border-top:none">Patient Info</div>
 <div class="form-group"><label class="form-label">Full Name *</label><input class="form-input" id="f-name" value="${esc(v('name'))}" placeholder="Patient's full name" autocapitalize="words" autocomplete="off"></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Age (years)</label><input class="form-input" id="f-age" type="number" value="${v('age')}" placeholder="35" inputmode="numeric"></div>
 <div class="form-group"><label class="form-label">Sex</label><select class="form-input" id="f-sex"><option value="">—</option><option value="M" ${v('sex')==='M'?'selected':''}>Male</option><option value="F" ${v('sex')==='F'?'selected':''}>Female</option></select></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Admission Date</label><input class="form-input" id="f-admitDate" type="date" value="${v('admitDate')||today()}"></div>
 <div class="form-group"><label class="form-label">Ward</label>
 <select class="form-input" id="f-ward">
 <option value="" ${!v('currentWard')?'selected':''}>— Select —</option>
 ${['ICU','Semi ICU','General Ward 1','General Ward 2','Cabin 101','Cabin 102','Cabin 103','Cabin 104','Cabin 201','Cabin 202','Cabin 203'].map(w=>`<option value="${w}" ${v('currentWard')===w?'selected':''}>${w}</option>`).join('')}
 </select></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Bed No.</label><input class="form-input" id="f-bed" value="${v('bed')}" placeholder="12A"></div>
 <div class="form-group"><label class="form-label">Contact / Phone</label><input class="form-input" id="f-contact" value="${v('contact')}" type="tel" placeholder="98XXXXXXXX"></div></div>
 <div class="form-section">Hospital Details</div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">IPD No.</label><input class="form-input" id="f-ipd" value="${esc(v('ipdNo'))}" placeholder="75/26"></div>
 <div class="form-group"><label class="form-label">UHID No.</label><input class="form-input" id="f-uhid" value="${esc(v('uhidNo'))}" placeholder="16/26/26"></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Patient Category</label>
 <select class="form-input" id="f-cat">
 <option value="">— Select —</option>
 ${['Cash','ECHS','Ayushman Bharat','TPA'].map(c=>`<option value="${c}" ${v('category')===c?'selected':''}>${c}</option>`).join('')}
 </select></div>
 <div class="form-group"><label class="form-label">Mode of Arrival</label>
 <select class="form-input" id="f-mode">
 <option value="">—</option>
 ${['Walking','Wheelchair','Stretcher'].map(m=>`<option value="${m}" ${v('modeOfArrival')===m?'selected':''}>${m}</option>`).join('')}
 </select></div></div>
 <div class="form-group"><label class="form-label">Departments</label>
 <div style="display:flex;flex-wrap:wrap;gap:7px;margin-top:6px">
 ${DEPTS.map(d=>`<button type="button" class="qpick-btn ${selDepts.includes(d)?'sel':''}" id="dept-${d}" onclick="toggleDept('${d}')">${d}</button>`).join('')}
 </div></div>
 <div class="form-section">Clinical</div>
 <div class="form-group"><label class="form-label">Comorbidities / Past History</label><input class="form-input" id="f-comorbidities" value="${esc(v('comorbidities'))}" placeholder="HTN, T2DM, CKD…"></div>
 <div class="form-group"><label class="form-label">Drug Allergies</label><input class="form-input" id="f-allergies" value="${esc(v('allergies'))}" placeholder="NKDA / specify drug name"></div>
 <div class="form-group"><label class="form-label">Referred By</label><input class="form-input" id="f-ref" value="${esc(v('referredBy'))}" placeholder="Doctor / hospital name"></div>
 <button class="btn btn-primary btn-full" onclick="savePatient()" style="margin-top:8px">${UI.editMode?' Update Patient Details':' Admit Patient'}</button>
 <div style="height:20px"></div></div>`;
}

let _selDepts=[];
function toggleDept(d){
 if(!_selDepts)_selDepts=[];
 const btn=document.getElementById('dept-'+d);
 if(_selDepts.includes(d)){_selDepts=_selDepts.filter(x=>x!==d);if(btn)btn.classList.remove('sel');}
 else{_selDepts.push(d);if(btn)btn.classList.add('sel');}
}

function vAddNote(){
 const now=new Date();
 const hh=String(now.getHours()).padStart(2,'0');
 const mm=String(now.getMinutes()).padStart(2,'0');
 return`<div style="padding:14px">
 <div class="form-row">
 <div class="form-group"><label class="form-label">Date</label><input class="form-input" id="n-date" type="date" value="${today()}"></div>
 <div class="form-group"><label class="form-label">Time</label><input class="form-input" id="n-time" type="time" value="${hh}:${mm}"></div></div>
 <div class="form-section">Vitals</div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">BP (mmHg)</label><input class="form-input" id="v-bp" placeholder="120/80" inputmode="text"></div>
 <div class="form-group"><label class="form-label">HR (/min)</label><input class="form-input" id="v-hr" type="number" inputmode="decimal" min="20" max="300" placeholder="72" oninput="liveValidate(this,'hr',VITAL_LIMITS.hr)"><div class="val-hint">20-300</div></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">SpO2 (%)</label><input class="form-input" id="v-spo2" type="number" inputmode="decimal" min="50" max="100" placeholder="98" oninput="liveValidate(this,'spo2',VITAL_LIMITS.spo2)"><div class="val-hint">50-100</div></div>
 <div class="form-group"><label class="form-label">Temp (°C)</label><input class="form-input" id="v-temp" type="number" inputmode="decimal" step="0.1" min="30" max="45" placeholder="37.0" oninput="liveValidate(this,'temp',VITAL_LIMITS.temp)"><div class="val-hint">30-45</div></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">RR (/min)</label><input class="form-input" id="v-rr" type="number" inputmode="decimal" min="4" max="80" placeholder="16" oninput="liveValidate(this,'rr',VITAL_LIMITS.rr)"><div class="val-hint">4-80</div></div>
 <div class="form-group"><label class="form-label">GCS / AVPU</label><input class="form-input" id="v-gcs" placeholder="E4V5M6 / Alert"></div></div>
 <div class="form-section">Intake / Output</div>
 <div class="form-row-3">
 <div class="form-group"><label class="form-label">IV Fluid In (mL)</label><input class="form-input" id="io-iv" type="number" placeholder="0" inputmode="numeric"></div>
 <div class="form-group"><label class="form-label">Urine Out (mL)</label><input class="form-input" id="io-urine" type="number" placeholder="0" inputmode="numeric"></div>
 <div class="form-group"><label class="form-label">Misc Out (mL)</label><input class="form-input" id="io-misc" type="number" placeholder="0" inputmode="numeric"></div></div>
 <div class="form-section">Note</div>
 <div class="form-group"><label class="form-label">Subjective — How is patient today?</label><textarea class="form-input" id="n-subj" rows="3" placeholder="Patient c/o… Tolerating orally… Fever since…"></textarea></div>
 <div class="form-group"><label class="form-label">Assessment / Plan</label><textarea class="form-input" id="n-plan" rows="4" placeholder="Continue… Start… Watch for… Review…"></textarea></div>
 <div class="form-section">Photos</div>
 <div class="form-group">
   <label style="display:flex;align-items:center;gap:8px;cursor:pointer;background:var(--surface2);border:1px dashed var(--border);border-radius:var(--radius-sm);padding:11px 14px">
     <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
     <span style="font-size:13px;color:var(--text-dim)">Attach photo (X-Ray, report, wound…)</span>
     <input type="file" accept="image/*" multiple style="display:none" onchange="notePhotoSelected(this)">
   </label>
   <div id="note-photo-preview"></div>
   <div style="font-size:11px;color:var(--text-muted);margin-top:4px">Each image compressed to under 100KB</div>
 </div>
 ${uploadBlock('ipd-img-preview')}
 <button class="btn btn-primary btn-full" onclick="saveNote()" style="margin-top:4px"> Save Note</button></div>`;
}

function vAddAntibiotic(){
 const common=['Amoxicillin-Clavulanate','Piperacillin-Tazobactam','Meropenem','Imipenem-Cilastatin','Ceftriaxone','Cefuroxime','Ceftazidime','Cefoperazone-Sulbactam','Vancomycin','Teicoplanin','Linezolid','Colistin','Azithromycin','Doxycycline','Levofloxacin','Ciprofloxacin','Metronidazole','Fluconazole','Voriconazole','Amphotericin B','Tigecycline','Ertapenem'];
 return`<div style="padding:12px">
 <div class="form-group"><label class="form-label">Antibiotic *</label><input class="form-input" id="abx-name" placeholder="Name…"></div>
 <div class="inline-chips">${common.map(c=>`<button class="btn btn-ghost btn-sm" onclick="document.getElementById('abx-name').value='${c}'">${c}</button>`).join('')}</div>
 <div class="divider"></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Dose</label><input class="form-input" id="abx-dose" placeholder="1g / 4.5g…"></div>
 <div class="form-group"><label class="form-label">Route</label><select class="form-input" id="abx-route"><option>IV</option><option>PO</option><option>IM</option><option>Inhaled</option></select></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Frequency</label><input class="form-input" id="abx-freq" placeholder="TDS / OD / BD"></div>
 <div class="form-group"><label class="form-label">Start Date</label><input class="form-input" id="abx-start" type="date" value="${today()}"></div></div>
 <div class="form-group"><label class="form-label">Target Duration (days)</label><input class="form-input" id="abx-target" type="number" placeholder="7 (leave blank = open-ended)"></div>
 <div class="form-group"><label class="form-label">Indication</label><input class="form-input" id="abx-ind" placeholder="CAP / HAP / UTI / Empiric sepsis…"></div>
 <div class="form-group"><label class="form-label">Culture / Sensitivity</label><input class="form-input" id="abx-cs" placeholder="E. coli sensitive to…"></div>
 <button class="btn btn-primary btn-full" onclick="saveAbx()">+ Add Antibiotic</button></div>`;
}

function vMovement(){
 const p=getPatient(UI.patientId);
 if(!p)return'';
 return`<div style="padding:12px">
 <div style="margin-bottom:12px">Current: ${wardBadge(p.currentWard)} Bed <b>${p.bed||'—'}</b></div>
 <div class="form-group"><label class="form-label">Move To</label><select class="form-input" id="mv-to"><option value="ICU">ICU</option><option value="Semi ICU">Semi ICU</option><option value="General Ward 1">General Ward 1</option><option value="General Ward 2">General Ward 2</option><option value="Cabin 101">Cabin 101</option><option value="Cabin 102">Cabin 102</option><option value="Cabin 103">Cabin 103</option><option value="Cabin 104">Cabin 104</option><option value="Cabin 201">Cabin 201</option><option value="Cabin 202">Cabin 202</option><option value="Cabin 203">Cabin 203</option></select></div>
 <div class="form-group"><label class="form-label">Date</label><input class="form-input" id="mv-date" type="date" value="${today()}"></div>
 <div class="form-group"><label class="form-label">New Bed No.</label><input class="form-input" id="mv-bed" placeholder="Bed number"></div>
 <div class="form-group"><label class="form-label">Reason</label><input class="form-input" id="mv-note" placeholder="Improving, shifting to ward…"></div>
 <button class="btn btn-primary btn-full" onclick="saveMovement()"> Confirm Transfer</button></div>`;
}


function fillTxAndClearSearch(drug, cat){
  UI._txSearch='';
  if(cat)UI._txCat=cat;
  fillTx(drug);
  render();
  setTimeout(()=>{ document.getElementById('tx-name')?.focus(); }, 100);
}

function addCustomDrug(rawName){
  const name=rawName.trim();
  if(!name)return;
  if(!DB.customDrugs)DB.customDrugs=[];
  if(DB.customDrugs.some(d=>d.name.toLowerCase()===name.toLowerCase())){
    showToast('Already in My Drugs');return;
  }
  DB.customDrugs.push({name, category:UI._txCat||'Other', addedOn:today()});
  dbSave();
  // Also fill it into the name field
  fillTx(name);
  UI._txSearch='';
  render();
  showToast('Saved to My Drugs: '+name);
}

function removeCustomDrug(name){
  DB.customDrugs=(DB.customDrugs||[]).filter(d=>d.name!==name);
  dbSave();
  render();
  showToast('Removed from My Drugs');
}

function vAddTreatment(){
 const cats=Object.keys(CAT_CONFIG);
 const selCat=UI._txCat||'Antibiotic';
 const isAbx=CAT_CONFIG[selCat]?.abx;
 const isFluid=selCat==='IV Fluid';
 const isInsulin=selCat==='Insulin';
 const isProtocol=selCat==='Special Protocol';
 const txSearch=(UI._txSearch||'').toLowerCase().trim();

 // Build flat searchable list — all drugs + custom drugs
 const allDrugs=[];
 Object.entries(DRUG_QUICKPICKS).forEach(([cat,groups])=>{
   Object.entries(groups).forEach(([grp,drugs])=>{
     drugs.forEach(d=>allDrugs.push({name:d,cat,grp,custom:false}));
   });
 });
 (DB.customDrugs||[]).forEach(d=>allDrugs.push({name:d.name,cat:d.category||'Other',grp:'My Drugs',custom:true}));

 const searchResults=txSearch?allDrugs.filter(d=>d.name.toLowerCase().includes(txSearch)):[];
 const exactMatch=allDrugs.some(d=>d.name.toLowerCase()===txSearch);

 let html=`<div style="padding:12px">`;

 // ── Search bar ──
 html+=`<div class="form-group" style="margin-bottom:10px">
   <div style="position:relative">
     <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" style="position:absolute;left:12px;top:50%;transform:translateY(-50%)"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
     <input class="form-input" id="tx-search-input" placeholder="Search all medicines…" value="${esc(UI._txSearch||'')}"
       style="padding-left:36px" autocomplete="off" autocapitalize="none"
       oninput="UI._txSearch=this.value;renderContent();setTimeout(()=>{const el=document.getElementById('tx-search-input');if(el){el.focus();el.selectionStart=el.selectionEnd=el.value.length;}},10)">
   </div>
 </div>`;

 // ── Search results ──
 if(txSearch){
   html+=`<div style="margin-bottom:8px">`;
   if(searchResults.length){
     html+=`<div style="font-size:11px;color:var(--text-muted);margin-bottom:6px;font-weight:700;text-transform:uppercase;letter-spacing:0.5px">${searchResults.length} result${searchResults.length>1?'s':''}</div>`;
     html+=`<div style="display:flex;flex-wrap:wrap;gap:6px">`;
     searchResults.slice(0,20).forEach(d=>{
       const label=d.name.split(' ')[0];
       const sub=d.name.split(' ').slice(1).join(' ');
       html+=`<button class="qpick-btn${d.custom?' custom-drug-btn':''}" onclick="fillTxAndClearSearch('${esc(d.name)}','${esc(d.cat)}')" style="${d.custom?'border-color:var(--accent)44;color:var(--accent)':''}">
         ${esc(label)} <span style="font-size:10px;color:var(--text-muted)">${esc(sub)}</span>
         ${d.custom?`<span style="font-size:8px;color:var(--accent);margin-left:2px">★</span>`:''}
       </button>`;
     });
     html+=`</div>`;
   } else {
     html+=`<div style="font-size:13px;color:var(--text-muted);margin-bottom:8px">No match for "<b>${esc(UI._txSearch)}</b>"</div>`;
   }
   // Add to custom drugs option
   if(!exactMatch&&txSearch.length>1){
     html+=`<button onclick="addCustomDrug('${esc(UI._txSearch)}')" style="margin-top:8px;background:var(--surface2);border:1px dashed var(--accent);border-radius:var(--radius-sm);padding:8px 12px;color:var(--accent);font-size:13px;font-weight:700;cursor:pointer;width:100%;text-align:left">
       + Save "<b>${esc(UI._txSearch)}</b>" to My Drugs list
     </button>`;
   }
   html+=`</div><div class="divider"></div>`;
 }

 // ── Category pills ──
 html+=`<div class="form-group"><label class="form-label">Category</label><div class="qpick-row" style="margin-bottom:8px">${cats.map(c=>`<button class="qpick-btn ${selCat===c?'sel':''}" onclick="setTxCat('${c}')" style="${selCat===c?'background:'+catColor(c)+';border-color:'+catColor(c):'border-color:'+catColor(c)+'44;color:'+catColor(c)}">${catIcon(c)} ${c}</button>`).join('')}</div></div>`;

 // ── My custom drugs for this category ──
 const myDrugsForCat=(DB.customDrugs||[]).filter(d=>!d.category||d.category===selCat||selCat==='Other');
 const allMyDrugs=DB.customDrugs||[];
 if(allMyDrugs.length&&!txSearch){
   html+=`<div class="form-group"><label class="form-label" style="color:var(--accent)">My Drugs (${allMyDrugs.length})</label>`;
   html+=`<div class="qpick-row">${allMyDrugs.slice(0,30).map(d=>`
     <div style="display:flex;align-items:center;gap:3px">
       <button class="qpick-btn" onclick="fillTxAndClearSearch('${esc(d.name)}','${esc(d.category||selCat)}')" style="border-color:var(--accent)44;color:var(--accent)">
         ${esc(d.name.split(' ')[0])} <span style="font-size:10px;color:var(--text-muted)">${esc(d.name.split(' ').slice(1).join(' '))}</span>
         <span style="font-size:8px;color:var(--accent)">★</span>
       </button>
       <button onclick="removeCustomDrug('${esc(d.name)}')" style="background:none;border:none;color:var(--text-muted);cursor:pointer;font-size:13px;padding:0 2px;line-height:1" title="Remove">×</button>
     </div>`).join('')}</div>`;
   html+=`</div>`;
 }

 // ── Quick picks for selected category ──
 const picks=DRUG_QUICKPICKS[selCat]||{};
 if(Object.keys(picks).length&&!txSearch){
   html+=`<div class="form-group"><label class="form-label">Quick Pick</label>`;
   Object.entries(picks).forEach(([grp,drugs])=>{
     if(Object.keys(picks).length>1)html+=`<div style="font-size:10px;color:var(--text-muted);margin:6px 0 3px;font-weight:700;letter-spacing:0.5px;text-transform:uppercase">${esc(grp)}</div>`;
     html+=`<div class="qpick-row">${drugs.map(d=>`<button class="qpick-btn" onclick="fillTx('${esc(d)}')">${esc(d.split(' ')[0])} <span style="font-size:10px;color:var(--text-muted)">${esc(d.split(' ').slice(1).join(' '))}</span></button>`).join('')}</div>`;
   });
   html+=`</div>`;
 }
 html+=`<div class="divider"></div>`;
 html+=`<div class="form-group"><label class="form-label">Name *</label><input class="form-input" id="tx-name" placeholder="${isFluid?'NS 0.9%, RL…':isInsulin?'Insulin Regular IV Infusion…':'Drug name…'}" autocomplete="off"></div>`;
 if(isFluid){
 html+=`<div class="form-row"><div class="form-group"><label class="form-label">Rate (mL/hr)</label><input class="form-input" id="tx-rate" type="number" placeholder="80"></div><div class="form-group"><label class="form-label">Volume (mL)</label><input class="form-input" id="tx-volume" type="number" placeholder="500"></div></div>`;
 html+=`<div class="form-group"><label class="form-label">Additives</label><input class="form-input" id="tx-additive" placeholder="KCl 20mEq / Insulin 10u / MgSO4…"></div>`;
 } else {
 html+=`<div class="form-row"><div class="form-group"><label class="form-label">Dose</label><input class="form-input" id="tx-dose" placeholder="40mg / 1g / 0.1u/kg/hr…"></div><div class="form-group"><label class="form-label">Route</label><select class="form-input" id="tx-route"><option>PO</option><option>IV</option><option>SC</option><option>IM</option><option>NEB</option><option>Inhaled</option><option>SL</option><option>TD</option></select></div></div>`;
 html+=`<div class="form-group"><label class="form-label">Frequency</label><div class="qpick-row" style="margin-bottom:6px">${['OD','BD','TDS','QID','SOS','STAT','Weekly','Infusion'].map(f=>`<button class="qpick-btn" onclick="document.getElementById('tx-freq').value='${f}'">${f}</button>`).join('')}</div><input class="form-input" id="tx-freq" placeholder="OD / BD / TDS / Infusion…"></div>`;
 if(isProtocol||isInsulin)html+=`<div class="form-group"><label class="form-label">Protocol Note</label><input class="form-input" id="tx-protnote" placeholder="DKA protocol / dose titration / target…"></div>`;
 }
 html+=`<div class="form-row"><div class="form-group"><label class="form-label">Start Date</label><input class="form-input" id="tx-start" type="date" value="${today()}"></div>${isAbx?`<div class="form-group"><label class="form-label">Target Days</label><input class="form-input" id="tx-target" type="number" placeholder="7"></div>`:'<div></div>'}</div>`;
 html+=`<div class="form-group"><label class="form-label">Indication / Reason</label><input class="form-input" id="tx-ind" placeholder="${isAbx?'CAP / UTI / Empiric sepsis…':isFluid?'Maintenance / Resuscitation…':'Indication…'}"></div>`;
 if(isAbx)html+=`<div class="form-group"><label class="form-label">Culture / Sensitivity</label><input class="form-input" id="tx-cs" placeholder="No growth / E.coli sensitive to…"></div>`;
 html+=`<button class="btn btn-primary btn-full" onclick="saveTreatment()" style="margin-top:4px">+ Add to Treatment</button></div>`;
 return html;
}

function setTxCat(cat){UI._txCat=cat;render();}
function setTxCatFilter(c){UI.txCatFilter=c;render();}

function fillTx(drug){
 const el=document.getElementById('tx-name');if(el)el.value=drug;
 // Try to fill dose/route/freq from quick pick string
 const parts=drug.split(' ');
 const routes=['IV','PO','SC','IM','NEB','Inhaled','SL','TD'];
 const freqs=['OD','BD','TDS','QID','STAT','Weekly','Infusion'];
 parts.forEach(p=>{
 const u=p.toUpperCase();
 if(routes.includes(u)){const r=document.getElementById('tx-route');if(r)[...r.options].forEach(o=>{if(o.value.toUpperCase()===u)o.selected=true;});}
 if(freqs.includes(u)){const f=document.getElementById('tx-freq');if(f)f.value=p;}
 });
}


// ══════════════════════════════════════════════════
// VIEW: WARD ROUND
// ══════════════════════════════════════════════════

// ── Ward Round Checklist state (session only) ──
window._roundChecklist = window._roundChecklist || {};

function getRoundChecklist(pid){
 // Reset checklist each new day
 const today_key = 'wrc_' + pid + '_' + today();
 if(!window._roundChecklist[today_key]){
 window._roundChecklist[today_key] = {};
 }
 return window._roundChecklist[today_key];
}

function toggleCheckItem(pid, key){
 const cl = getRoundChecklist(pid);
 cl[key] = !cl[key];
 render();
}

function buildChecklist(p){
 const cl = getRoundChecklist(p.id);
 const items = [];

 // Always
 items.push({key:'vitals', label:'Vitals recorded today', critical:true});
 items.push({key:'note', label:'Progress note written', critical:true});
 items.push({key:'diet', label:'Diet / NPO status reviewed'});
 items.push({key:'mobility', label:'Mobility / physiotherapy discussed'});

 // If has pending investigations
 const pending = (p.investigations||[]).filter(i=>i.status==='pending');
 if(pending.length) items.push({key:'labs', label:`Review pending labs (${pending.length})`, critical:true});

 // If on antibiotics
 const abx = getTreatments(p).filter(t=>!t.stopped&&(t.category==='Antibiotic'||CAT_CONFIG[t.category]?.abx));
 if(abx.length) items.push({key:'abx', label:`ABX review — ${abx.map(a=>'D'+(daysSince(a.startDate)+1)+' '+a.name.split(' ')[0]).join(', ')}`, critical:true});

 // If diabetic
 const isDiabetic = (p.comorbidities||'').toLowerCase().includes('dm') ||
 (p.comorbidities||'').toLowerCase().includes('diabet') ||
 (p.diagnoses||[]).some(d=>d.toLowerCase().includes('diabet'));
 if(isDiabetic) items.push({key:'bsugar', label:'Blood sugar checked today', critical:true});

 // If has IV fluids
 const fluids = getTreatments(p).filter(t=>!t.stopped&&t.category==='IV Fluid');
 if(fluids.length) items.push({key:'fluids', label:'IV fluid rate & IO balance reviewed'});

 // ICU specific
 if(p.currentWard==='ICU'||p.currentWard==='Semi ICU'){
 items.push({key:'lines', label:'Lines / catheter / ET tube checked'});
 items.push({key:'sedation', label:'Sedation & analgesia reviewed'});
 items.push({key:'ventilator', label:'Ventilator settings reviewed'});
 }

 // General
 items.push({key:'family', label:'Family counselled / consent if needed'});
 items.push({key:'plan', label:'Plan discussed & documented'});
 items.push({key:'discharge', label:'Discharge planning discussed'});

 const done = items.filter(i=>cl[i.key]).length;
 return {items, done, total:items.length, cl};
}
function vWardRound(){
 const pts=activePatients().slice().sort((a,b)=>{
 const _wo={ICU:0,'Semi ICU':1,'Step-down':1,'General Ward 1':2,'General Ward 2':3,'Ward':2};
 const wa=_wo[a.currentWard]??4;const wb=_wo[b.currentWard]??4;
 const aa=getAlerts(a).filter(x=>x.type==='danger').length;
 const ab=getAlerts(b).filter(x=>x.type==='danger').length;
 if(aa!==ab)return ab-aa;
 return wa-wb;
 });
 if(!pts.length)return`<div class="empty-state"><div class="empty-icon"></div><div class="empty-title">No patients admitted</div></div>`;
 UI.roundIdx=Math.min(UI.roundIdx||0,pts.length-1);
 const p=pts[UI.roundIdx];
 const alerts=getAlerts(p);
 const deptStr=(p.departments||[]).join(' · ');
 const lastNote=(p.notes||[]).slice().sort(sortByDateDesc)[0];
 const allTx=getTreatments(p);const activeAbx=allTx.filter(t=>!t.stopped&&t.category==='Antibiotic');const otherTx=allTx.filter(t=>!t.stopped&&t.category!=='Antibiotic'&&t.category!=='IV Fluid');const fluids=allTx.filter(t=>!t.stopped&&t.category==='IV Fluid');
 const pendInv=(p.investigations||[]).filter(i=>i.status==='pending');
 const hrsLast=hoursSince(lastNote?.timestamp);
 return`
 <div class="round-progress">
 <button class="btn btn-ghost btn-sm" onclick="prevPt()" ${UI.roundIdx===0?'disabled':''}>← Prev</button>
 <span class="round-pager">${UI.roundIdx+1} / ${pts.length}</span>
 <button class="btn btn-ghost btn-sm" onclick="nextPt(${pts.length})" ${UI.roundIdx===pts.length-1?'disabled':''}>Next →</button></div>
 <div class="round-card">
 <div class="row" style="align-items:flex-start">
 <div><div style="font-family:var(--font-display);font-weight:800;font-size:22px">${esc(p.name)}</div>
 <div style="font-family:var(--font-mono);font-size:12px;color:var(--text-muted);margin-top:3px">${p.age}y ${p.sex} · Bed ${p.bed||'—'} · Day ${daysSince(p.admitDate)}</div>
 ${p.allergies&&p.allergies.toLowerCase()!=='none'&&p.allergies.toLowerCase()!=='nkda'&&p.allergies.trim()!==''?`<div style="font-size:12px;color:var(--danger);margin-top:4px;font-weight:700"> ALLERGY: ${esc(p.allergies)}</div>`:''}</div>
 ${wardBadge(p.currentWard)}
 </div>
 <div class="divider"></div>
 <div style="font-size:14px"><b>Dx:</b> ${esc((p.diagnoses||[]).join(', '))||'<span style="color:var(--text-muted)">—</span>'}</div>
 ${deptStr?`<div style="font-size:11px;color:var(--primary);margin-top:4px;font-weight:700">${esc(deptStr)}</div>`:''}${p.comorbidities?`<div style="font-size:12px;color:var(--text-muted);margin-top:3px">Co: ${esc(p.comorbidities)}</div>`:''}
 </div>
 ${alerts.length?`<div class="card-body" style="margin-top:8px">${alerts.map(a=>`<div style="padding:8px 12px;margin-bottom:4px;background:${a.type==='danger'?'#5c0a0a33':'#5c390033'};border-radius:8px;font-size:13px;color:${a.type==='danger'?'#fbb':'#ffd'}">${a.type==='danger'?'':''} ${esc(a.msg)}</div>`).join('')}</div>`:''}
 ${activeAbx.length?`<div class="sec-hd"><span class="sec-title"> Antibiotics</span></div><div class="card-body">${activeAbx.map(a=>{const day=daysSince(a.startDate)+1;const cls=abxProgColor(day,a.targetDays);return`<div class="card-inner row"><div><div style="font-weight:700">${esc(a.name)}</div><div style="font-size:11px;color:var(--text-muted)">${esc(a.dose)} ${a.route}</div></div><div class="abx-day ${cls}" style="font-size:20px">D${day}${a.targetDays?`<span style="font-size:10px;color:var(--text-muted)">/${a.targetDays}</span>`:''}</div></div>`;}).join('')}</div>`:'' }
 ${pendInv.length?`<div class="sec-hd"><span class="sec-title"> Pending (${pendInv.length})</span></div><div class="card-body">${pendInv.map(i=>`<div class="card-inner" style="font-size:13px">${esc(i.name)}</div>`).join('')}</div>`:''}
 <div class="sec-hd"><span class="sec-title"> Last Note</span></div>
 ${lastNote?`<div class="note-card" style="margin:0 12px 10px">
 <div class="note-date">${new Date(lastNote.timestamp).toLocaleDateString('en-IN',{day:'2-digit',month:'short'})} · ${Math.round(hrsLast)}h ago</div>
 ${lastNote.vitals?.bp||lastNote.vitals?.spo2?`<div style="font-size:12px;color:var(--text-dim);margin-top:4px">BP: ${lastNote.vitals?.bp||'—'} · HR: ${lastNote.vitals?.hr||'—'} · SpO₂: ${lastNote.vitals?.spo2||'—'}%${lastNote.vitals?.temp?' · '+lastNote.vitals?.temp+'°C':''}</div>`:''}
 ${lastNote.plan?`<div class="note-text">${esc(lastNote.plan)}</div>`:''}</div>`
 :`<div style="padding:8px 12px;font-size:13px;color:var(--danger)"> No note today — add one!</div>`}
 ${(()=>{
 const {items,done,total,cl}=buildChecklist(p);
 const pct=Math.round((done/total)*100);
 const color=pct===100?'var(--success)':pct>=60?'var(--warning)':'var(--danger)';
 return`<div style="margin:8px 12px 0">
 <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
 <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">Round Checklist</div>
 <div style="font-size:13px;font-weight:800;color:${color};font-family:var(--font-mono)">${done}/${total} ${pct===100?'':''}</div></div>
 <div style="height:4px;background:var(--surface2);border-radius:4px;margin-bottom:10px;overflow:hidden">
 <div style="height:100%;width:${pct}%;background:${color};border-radius:4px;transition:width 0.3s"></div></div>
 ${items.map(item=>`
 <div onclick="toggleCheckItem('${p.id}','${item.key}')" style="display:flex;align-items:center;gap:10px;padding:9px 10px;margin-bottom:5px;background:${cl[item.key]?'var(--surface2)':'var(--surface)'};border:1px solid ${cl[item.key]?'var(--success)33':'var(--border)'};border-radius:10px;cursor:pointer;-webkit-tap-highlight-color:transparent">
 <div style="width:22px;height:22px;border-radius:6px;border:2px solid ${cl[item.key]?'var(--success)':'var(--border)'};background:${cl[item.key]?'var(--success)':'transparent'};display:flex;align-items:center;justify-content:center;flex-shrink:0;transition:all 0.15s">
 ${cl[item.key]?'<span style="color:#0c1a27;font-size:13px;font-weight:900"></span>':''}
 </div>
 <span style="font-size:13px;color:${cl[item.key]?'var(--text-muted)':'var(--text)'};text-decoration:${cl[item.key]?'line-through':'none'};line-height:1.3">${esc(item.label)}${item.critical&&!cl[item.key]?'<span style="color:var(--danger);margin-left:4px;font-size:10px">●</span>':''}</span></div>`).join('')}
 </div>`;
 })()}
 <div style="padding:12px;display:flex;gap:8px;flex-wrap:wrap">
 <button class="btn btn-primary" onclick="navigate('add-note',{id:'${p.id}'})"> Add Note</button>
 <button class="btn btn-ghost btn-sm" onclick="navigate('patient-detail',{id:'${p.id}'})">Full Record →</button></div>`;
}

// ══════════════════════════════════════════════════
// VIEW: FOLLOW-UP
// ══════════════════════════════════════════════════
function vSettings(){
 const s=DB.settings;
 return`<div style="padding:14px">
 <div class="form-section" style="padding-top:0;border-top:none">Doctor & Clinic</div>
 <div class="form-group"><label class="form-label">Doctor Name</label><input class="form-input" id="s-dr" value="${esc(s.doctorName||'')}" placeholder="Dr. Name"></div>
 <div class="form-section">AI</div>
 <div class="form-group"><label class="form-label">Claude API Key</label><input class="form-input" id="s-claude" type="password" value="${esc(s.claudeKey||'')}" placeholder="sk-ant-…" autocomplete="off"></div>
 <div style="font-size:12px;color:var(--text-muted);margin-top:-8px;margin-bottom:14px;padding:8px 12px;background:var(--surface2);border-radius:var(--radius-xs);border:1px solid var(--border)">
 Your API key is stored locally on this device only. Required for AI features.
 </div>
 <div class="form-section">Google Sheets Sync</div>
 <div style="font-size:12px;color:var(--text-muted);margin-bottom:14px;padding:10px 12px;background:var(--surface2);border-radius:var(--radius-xs);border:1px solid var(--border)">
 Sync is configured on the server for all devices. This app will auto-load and auto-save to your Google Sheet when the backend has <code>GOOGLE_SCRIPT_URL</code>.
 </div>
 <button class="btn btn-primary btn-full" onclick="saveSettings()" style="margin-bottom:16px"> Save Settings</button>
 <div class="divider"></div>
 <div style="display:flex;flex-direction:column;gap:10px;margin-top:14px">
 <button class="btn btn-ghost btn-full" onclick="exportData()"> Export JSON Backup</button>
 <button class="btn btn-ghost btn-full" onclick="document.getElementById('imp-file').click()"> Import JSON Backup</button>
 <input type="file" id="imp-file" accept=".json" style="display:none" onchange="importData(this)">
 <button class="btn btn-ghost btn-full" onclick="syncToSheets()"> Sync to Google Sheets</button></div></div>`;
}

function vFollowUp(){
 const dueItems=(DB.encounters||[])
  .filter(e=>e.followUpDate)
  .slice()
  .sort((a,b)=>new Date(a.followUpDate||0)-new Date(b.followUpDate||0));
 const seen=new Set();
 const due=dueItems.filter(e=>{
  const key=e.patientId+'|'+e.followUpDate;
  if(seen.has(key))return false;
  seen.add(key);
  return true;
 }).slice(0,8);
 return`<div style="padding:12px">
 <div class="stats-row" style="margin-bottom:10px">
  <div class="stat-box"><div class="stat-val" style="color:var(--accent)">${dueItems.length}</div><div class="stat-lbl">Scheduled</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--danger)">${dueItems.filter(e=>e.followUpDate&&e.followUpDate<today()).length}</div><div class="stat-lbl">Overdue</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--success)">${getRecentFollowupEncounters(999).filter(e=>(e.startDate||'')===today()).length}</div><div class="stat-lbl">Seen Today</div></div>
  <div class="stat-box"><div class="stat-val" style="color:var(--primary)">${new Set(dueItems.map(e=>e.patientId)).size}</div><div class="stat-lbl">Patients</div></div>
 </div>
 ${due.length?`<div class="sec-hd"><span class="sec-title">Due Follow-ups</span><span style="font-size:12px;font-family:var(--font-mono);font-weight:700;color:var(--accent)">${due.length}</span></div>
 ${due.map(e=>{const p=getPatient(e.patientId);if(!p)return'';const overdue=e.followUpDate<today();return`<div class="pt-item" onclick="fuSelect('${p.id}')"><div class="pt-name">${esc(p.name)}</div><div class="pt-meta">${p.age||'—'}y ${p.sex||''} · Review ${fmtDate(e.followUpDate)}</div><div class="pt-dx">${esc((e.diagnoses||p.diagnoses||[]).slice(0,2).join(', '))||'—'}</div>${overdue?`<div class="chip-row" style="margin-top:6px"><span class="badge badge-alert">Overdue</span></div>`:''}</div>`;}).join('')}`:''}
 <div style="font-size:13px;color:var(--text-dim);margin-bottom:10px">Search any patient for OPD follow-up</div>
 <div class="form-group"><input class="form-input" id="fu-q" placeholder=" Name or diagnosis…" oninput="fuSearch(this.value)" autocomplete="off"></div>
 <div id="fu-results"></div>
 <div id="fu-detail"></div></div>`;
}

function fuSearch(q){
 const el=document.getElementById('fu-results');
 if(!q||q.length<2){el.innerHTML='';return;}
 const matches=DB.patients.filter(p=>p.name?.toLowerCase().includes(q.toLowerCase())||(p.diagnoses||[]).some(d=>d.toLowerCase().includes(q.toLowerCase())));
 if(!matches.length){el.innerHTML=`<div style="font-size:13px;color:var(--text-muted)">No patients found</div>`;return;}
 el.innerHTML=matches.map(p=>`<div class="pt-item" onclick="fuSelect('${p.id}')"><div class="pt-name">${esc(p.name)}</div><div class="pt-meta">${p.age}y ${p.sex} · ${p.discharged?'Discharged '+fmtDate(p.dischargeDate):'Admitted Day '+daysSince(p.admitDate)}</div><div class="pt-dx">${esc((p.diagnoses||[]).join(', '))||'—'}</div></div>`).join('');
}

async function fuSelect(id){
 const p=getPatient(id);if(!p)return;
 try{
  document.getElementById('fu-results').innerHTML='';
  document.getElementById('fu-q').value=p.name;
 const lastNote=(p.notes||[]).slice().sort(sortByDateDesc)[0];
 const allTx=getTreatments(p);const activeAbx=allTx.filter(t=>!t.stopped&&t.category==='Antibiotic');const otherTx=allTx.filter(t=>!t.stopped&&t.category!=='Antibiotic'&&t.category!=='IV Fluid');const fluids=allTx.filter(t=>!t.stopped&&t.category==='IV Fluid');
 document.getElementById('fu-detail').innerHTML=`
 <div class="card" style="margin-top:8px">
 <div style="font-family:var(--font-display);font-weight:800;font-size:20px">${esc(p.name)}</div>
 <div style="font-family:var(--font-mono);font-size:12px;color:var(--text-muted);margin-top:3px">${p.age}y ${p.sex} · ${p.discharged?'DC '+fmtDate(p.dischargeDate):'Day '+daysSince(p.admitDate)}</div>
 ${p.allergies&&!['none','nkda',''].includes((p.allergies||'').toLowerCase().trim())?`<div style="font-size:12px;color:var(--danger);font-weight:700;margin-top:4px">Allergy: ${esc(p.allergies)}</div>`:''}
 <div class="divider"></div>
 <div style="font-size:13px"><b>Diagnoses:</b> ${esc((p.diagnoses||[]).join(', '))||'—'}</div>
 ${p.comorbidities?`<div style="margin-top:4px;font-size:13px;color:var(--text-dim)"><b>Co:</b> ${esc(p.comorbidities)}</div>`:''}
 ${(p.opdVisits||[]).length?`<div style="margin-top:6px;font-size:12px;color:var(--primary);font-weight:700">${(p.opdVisits||[]).length} OPD visit${(p.opdVisits||[]).length>1?'s':''} on record</div>`:''}
 ${lastNote?`<div style="margin-top:8px;font-size:13px;color:var(--text-dim)"><b>Last seen:</b> ${new Date(lastNote.timestamp).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'})}<br>${esc(lastNote.plan||'')}</div>`:''}
 </div>
 <div style="padding:10px 12px;display:flex;gap:8px;flex-wrap:wrap">
 <button class="btn btn-primary" onclick="navigate('opd-visit',{id:'${id}'})">+ New OPD Visit</button>
 <button class="btn btn-ghost btn-sm" onclick="navigate('patient-detail',{id:'${id}'})">Full Record</button>
 ${(p.opdVisits||[]).length?`<button class="btn btn-ghost btn-sm" onclick="showOpdHistory('${id}')">OPD History</button>`:''}
 <button class="btn btn-danger btn-sm" onclick="confirmDeletePatient('${id}')">Delete</button></div>
 <div id="ai-out"></div>`;
 }catch(e){
  showToast(' Follow-up load failed');
  console.error('fuSelect error:',e);
 }
}

function confirmDeletePatient(id){
 const p=getPatient(id);if(!p)return;
 showModal(` Delete Patient`,`
 <div style="text-align:center;padding:8px 0 16px">
 <div style="font-size:32px;margin-bottom:8px"></div>
 <div style="font-family:var(--font-display);font-weight:800;font-size:18px;margin-bottom:6px">${esc(p.name)}</div>
 <div style="font-size:13px;color:var(--text-dim);margin-bottom:16px">Ye patient ka poora record permanently delete ho jayega.<br>Isko undo nahi kiya ja sakta.</div>
 <button class="btn btn-danger btn-full" onclick="deletePatient('${id}')"> Haan, Delete Karo</button>
 <button class="btn btn-ghost btn-full" onclick="closeModal()" style="margin-top:8px">Cancel</button></div>
 `);
}

function deletePatient(id){
 DB.patients=DB.patients.filter(p=>p.id!==id);
 dbSave();closeModal();
 // Clear follow-up search
 const q=document.getElementById('fu-q');if(q)q.value='';
 const r=document.getElementById('fu-results');if(r)r.innerHTML='';
 const d=document.getElementById('fu-detail');if(d)d.innerHTML='';
 showToast(' Patient deleted');
}

async function getAIPlan(id){
 try{
  await callAI(id, AI_PROMPTS.followup_plan.system, AI_PROMPTS.followup_plan.user, 'ai-out');
 }catch(e){
  const el=document.getElementById('ai-out');
  if(el)el.innerHTML=`<div style="padding:10px;color:var(--danger);font-size:13px"> AI unavailable. Check internet/settings.</div>`;
 }
}

function copyScript(){
 navigator.clipboard.writeText(APPS_SCRIPT_CODE).then(()=>showToast(' Copied!')).catch(()=>showToast('Select and copy manually'));
}

function showToast(msg){
 document.querySelector('.toast')?.remove();
 const t=document.createElement('div');t.className='toast';t.textContent=msg;
 document.body.appendChild(t);setTimeout(()=>t.remove(),2800);
}

// ══════════════════════════════════════════════════
// SWIPE NAVIGATION
// ══════════════════════════════════════════════════
const SUB_TABS = ['overview','history','treatment','investigations','notes','vitals','glucose','timeline','ai-chat'];

let _touchStartX = 0, _touchStartY = 0, _touchStartTime = 0;

document.addEventListener('touchstart', e => {
 _touchStartX = e.touches[0].clientX;
 _touchStartY = e.touches[0].clientY;
 _touchStartTime = Date.now();
}, { passive: true });

document.addEventListener('touchend', e => {
 if (UI.view !== 'patient-detail') return;
 // Ignore if a modal is open
 if (document.getElementById('modal-overlay')?.classList.contains('active')) return;

 const dx = e.changedTouches[0].clientX - _touchStartX;
 const dy = e.changedTouches[0].clientY - _touchStartY;
 const dt = Date.now() - _touchStartTime;

 // Must be fast enough (<400ms), horizontal dominant (|dx|>|dy|*1.5), and >50px
 if (dt > 400 || Math.abs(dx) < 50 || Math.abs(dx) < Math.abs(dy) * 1.5) return;

 const cur = SUB_TABS.indexOf(UI.subTab);
 if (cur === -1) return;

 if (dx < 0 && cur < SUB_TABS.length - 1) {
 // Swipe left → next tab
 setSubTab(SUB_TABS[cur + 1]);
 } else if (dx > 0 && cur > 0) {
 // Swipe right → prev tab
 setSubTab(SUB_TABS[cur - 1]);
 }
}, { passive: true });


// ══════════════════════════════════════════════════
// ANDROID BACK BUTTON — SOFTWARE STACK APPROACH
// ══════════════════════════════════════════════════

const _backStack = [];

/** Pushes current view/patient/subTab onto the software back-stack for Android back-button navigation. */
function _saveToStack(){
 _backStack.push({view:UI.view, patientId:UI.patientId, subTab:UI.subTab||'overview'});
 if(_backStack.length>50)_backStack.shift();
}

/** Detects if history.pushState is usable (blocked on content:// and file:// in some browsers). */
const _canPushState = (()=>{
 try{history.pushState({wardmd:true,test:1},'');history.back();return true;}catch(e){return false;}
})();

function pushHistoryState(){
 if(_canPushState){
  try{history.pushState({wardmd:true},'');}catch(e){}
 } else {
  // Fallback: use hash to create a back-button entry
  const h='#wmd'+(Date.now()%100000);
  try{history.pushState({wardmd:true},'',h);}catch(e){
   location.hash=h;
  }
 }
}

/** Pushes 30 dummy history entries so Android Chrome back button never exits the app. Called at boot and on each popstate. */
function _floodHistory(){
 if(_canPushState){
  try{for(let i=0;i<30;i++)history.pushState({wardmd:true,i},'');}catch(e){}
 } else {
  // On content:// protocol use onbeforeunload as safety net
  window.onbeforeunload=()=>{ if(UI.view!=='census'||_backStack.length>0){return '';}};
 }
}

// Override navigate
const _origNavigate = navigate;
window.navigate = function(view, params={}){
  if(view!=='add-treatment') UI._txSearch='';
  // Dirty flag guard for OPD form
  if(window._opdDirty && document.getElementById('modal-overlay')?.classList.contains('active')){
    // Store destination and ask via modal — confirm() is blocked on Android
    window._pendingNav={view,params};
    showModal('Unsaved Changes',`
      <div style="text-align:center;padding:8px 0 16px">
        <div style="font-size:32px;margin-bottom:10px">⚠️</div>
        <div style="font-size:15px;font-weight:700;margin-bottom:6px">Unsaved OPD Changes</div>
        <div style="font-size:13px;color:var(--text-dim);margin-bottom:18px">Agar bahar gaye toh yeh OPD form ka data clear ho jayega.</div>
        <button class="btn btn-danger btn-full" onclick="(function(){window._opdDirty=false;window._rxDrugs=[];closeModal();const n=window._pendingNav||{};window._pendingNav=null;_saveToStack();_origNavigate(n.view||'census',n.params||{});pushHistoryState();})()"> Leave — Changes Discard Karo</button>
        <button class="btn btn-ghost btn-full" onclick="closeModal();window._pendingNav=null;" style="margin-top:8px"> Stay — Wapas Jao Form Par</button>
      </div>
    `);
    return;
  }
 _saveToStack();
 _origNavigate(view, params);
 pushHistoryState();
};

window.addEventListener('popstate', e=>{
 // Strip any wmd hash we added — we don't want it in the URL
 if(location.hash.startsWith('#wmd')) history.replaceState(e.state,'',location.pathname);

 // Immediately re-flood so we never run out
 _floodHistory();

 // Modal open — close it
 if(document.getElementById('modal-overlay')?.classList.contains('active')){
  closeModal();
  return;
 }

 // Pop our software stack
 if(_backStack.length>0){
  const prev=_backStack.pop();
  if(UI.view==='patient-detail' && prev.view==='patient-detail' && prev.patientId===UI.patientId){
   UI.subTab=prev.subTab;
   render();
  } else {
   _origNavigate(prev.view,{id:prev.patientId,subTab:prev.subTab});
  }
 } else {
  // Stack empty — always land on census, never exit
  _origNavigate('census');
 }
});

// Intercept hash changes (fallback for content:// protocol)
window.addEventListener('hashchange',()=>{
 if(location.hash.startsWith('#wmd')){
  history.replaceState(null,'',location.pathname);
  // Treat as back press
  if(document.getElementById('modal-overlay')?.classList.contains('active')){
   closeModal();return;
  }
  if(_backStack.length>0){
   const prev=_backStack.pop();
   _origNavigate(prev.view,{id:prev.patientId,subTab:prev.subTab});
  } else {
   _origNavigate('census');
  }
 }
});

const VIEW_DEPTH = {
 census:0,'opd-dashboard':0,'ward-round':0,'follow-up':0,settings:1,'add-patient':1,
 'patient-detail':1,'add-note':2,'add-treatment':2,'add-investigation':2,movement:2,
};





function setSubTab(t){
 _saveToStack();
 UI.subTab=t;
 render();
 pushHistoryState();
 setTimeout(()=>{
 const active=document.querySelector('.sub-tab.active');
 if(active){
 active.scrollIntoView({behavior:'instant',block:'nearest',inline:'center'});
 document.getElementById('content')?.scrollTo(0,0);
 }
 },50);
}
function prevPt(){UI.roundIdx=Math.max(0,(UI.roundIdx||0)-1);render();}
function nextPt(n){UI.roundIdx=Math.min(n-1,(UI.roundIdx||0)+1);render();}
function focusDx(){document.getElementById('dx-input')?.focus();}

function savePatient(){
 const name=document.getElementById('f-name')?.value?.trim();
 if(!name){showToast(' Name required');return;}
 if(UI.editMode&&UI.patientId){
 const p=getPatient(UI.patientId);if(!p)return;
 Object.assign(p,{name,age:document.getElementById('f-age')?.value,sex:document.getElementById('f-sex')?.value,admitDate:document.getElementById('f-admitDate')?.value,currentWard:document.getElementById('f-ward')?.value,bed:document.getElementById('f-bed')?.value,contact:document.getElementById('f-contact')?.value,ipdNo:document.getElementById('f-ipd')?.value||'',uhidNo:document.getElementById('f-uhid')?.value||'',category:document.getElementById('f-cat')?.value||'',modeOfArrival:document.getElementById('f-mode')?.value||'',departments:[..._selDepts],comorbidities:document.getElementById('f-comorbidities')?.value,allergies:document.getElementById('f-allergies')?.value,referredBy:document.getElementById('f-ref')?.value});
 if(p.activeEncounterId){
  const enc=getEncounter(p.activeEncounterId);
  if(enc)syncEncounterFromPatient(p,enc);
 }
 dbSave();showToast(' Updated');navigate('patient-detail',{id:UI.patientId});
 } else {
 const id=uid();
 const p={id,name,age:document.getElementById('f-age')?.value,sex:document.getElementById('f-sex')?.value,admitDate:document.getElementById('f-admitDate')?.value||today(),currentWard:document.getElementById('f-ward')?.value||'Ward',bed:document.getElementById('f-bed')?.value,contact:document.getElementById('f-contact')?.value,ipdNo:document.getElementById('f-ipd')?.value||'',uhidNo:document.getElementById('f-uhid')?.value||'',category:document.getElementById('f-cat')?.value||'',modeOfArrival:document.getElementById('f-mode')?.value||'',departments:[..._selDepts],comorbidities:document.getElementById('f-comorbidities')?.value,allergies:document.getElementById('f-allergies')?.value,referredBy:document.getElementById('f-ref')?.value,diagnoses:[],antibiotics:[],investigations:[],movements:[],notes:[],discharged:false};
 const enc=createEncounter(id,'ipd',{legacyRef:'legacy-primary:'+id,status:'active',startDate:p.admitDate,ward:p.currentWard,bed:p.bed});
 p.activeEncounterId=enc.id;
 DB.patients.push(p);
 UI.patientId=id;dbSave();showToast(' Patient admitted');navigate('patient-detail',{id});
 }
}

function saveNote(){
 const p=getPatient(UI.patientId);if(!p)return;
 const vitals={};
 ['bp','hr','spo2','temp','rr','gcs'].forEach(k=>{const v=document.getElementById('v-'+k)?.value;if(v)vitals[k]=v;});
 // Build timestamp from form date + time inputs
 const noteDate=document.getElementById('n-date')?.value||today();
 const noteTime=document.getElementById('n-time')?.value||'00:00';
 const timestamp=new Date(noteDate+'T'+noteTime+':00').toISOString();
 // Collect I/O
 const io={};
 const ivVal=document.getElementById('io-iv')?.value;
 const urineVal=document.getElementById('io-urine')?.value;
 const miscVal=document.getElementById('io-misc')?.value;
 if(ivVal!==''&&ivVal!=null)io.ivFluid=Number(ivVal);
 if(urineVal!==''&&urineVal!=null)io.urine=Number(urineVal);
 if(miscVal!==''&&miscVal!=null)io.misc=Number(miscVal);
 const photos=[...(window._notePhotos||[]),(window._uploadedImages||[])].map(ph=>({id:ph.id,b64:ph.b64,kb:ph.kb}));
 window._notePhotos=[];window._uploadedImages=[];
 (p.notes||=[]).push({id:uid(),timestamp,vitals,io,subjective:document.getElementById('n-subj')?.value||'',plan:document.getElementById('n-plan')?.value||'',photos});
 dbSave();showToast(' Note saved');navigate('patient-detail',{id:UI.patientId,subTab:'notes'});
}

function saveAbx(){
 const p=getPatient(UI.patientId);if(!p)return;
 const name=document.getElementById('abx-name')?.value?.trim();
 if(!name){showToast(' Name required');return;}
 (p.antibiotics||=[]).push({id:uid(),name,dose:document.getElementById('abx-dose')?.value,route:document.getElementById('abx-route')?.value,freq:document.getElementById('abx-freq')?.value,startDate:document.getElementById('abx-start')?.value||today(),targetDays:parseInt(document.getElementById('abx-target')?.value)||null,indication:document.getElementById('abx-ind')?.value,culture:document.getElementById('abx-cs')?.value,stopped:false});
 dbSave();showToast(' Antibiotic added');navigate('patient-detail',{id:UI.patientId,subTab:'treatment'});
}

function saveInvForm(isEdit, templateName){
 const p=getPatient(UI.patientId);if(!p)return;
 const tpl=INV_TEMPLATES[templateName];
 const isFree=templateName==='__free__'||!tpl;
 const date=document.getElementById('inv-date')?.value||today();

 if(isEdit&&UI.invEditId){
 const inv=(p.investigations||[]).find(i=>i.id===UI.invEditId);
 if(!inv)return;
 if(tpl){
 const data={};tpl.fields.forEach(f=>{const el=document.getElementById('invf-'+f.id);if(el)data[f.id]=el.value;});
 inv.structuredData=data;inv.result=serializeInvResult(templateName,data);
 } else {
 inv.result=document.getElementById('inv-free-result')?.value||'';
 }
 inv.orderedDate=date;inv.status='done';inv.resultDate=date;
 dbSave();showToast(' Updated');navigate('patient-detail',{id:UI.patientId,subTab:'investigations'});
 return;
 }

 // New investigation
 let name=templateName;let structuredData=null;let result='';let status='pending';
 if(isFree){
 name=document.getElementById('inv-custom-name')?.value?.trim()||'Investigation';
 result=document.getElementById('inv-free-result')?.value?.trim()||'';
 if(result)status='done';
 } else {
 const data={};tpl.fields.forEach(f=>{const el=document.getElementById('invf-'+f.id);if(el)data[f.id]=el.value;});
 const hasData=Object.values(data).some(v=>String(v).trim());
 if(hasData){structuredData=data;result=serializeInvResult(templateName,data);status='done';}
 }
 (p.investigations||=[]).push({id:uid(),name,orderedDate:date,status,result:result||'',structuredData,resultDate:status==='done'?date:null});
 dbSave();showToast(' Added');navigate('patient-detail',{id:UI.patientId,subTab:'investigations'});
}

function saveMovement(){
 const p=getPatient(UI.patientId);if(!p)return;
 const from=p.currentWard;const to=document.getElementById('mv-to')?.value;
 (p.movements||=[]).push({from,to,date:document.getElementById('mv-date')?.value||today(),note:document.getElementById('mv-note')?.value});
 p.currentWard=to;const newBed=document.getElementById('mv-bed')?.value;if(newBed)p.bed=newBed;
 dbSave();showToast(` Moved to ${to}`);navigate('patient-detail',{id:UI.patientId});
}

function saveSettings(){
 DB.settings.doctorName=document.getElementById('s-dr')?.value;
 DB.settings.claudeKey=document.getElementById('s-claude')?.value;
 dbSave();showToast(' Saved');
}

function addDx(){
 const inp=document.getElementById('dx-input');const val=inp?.value?.trim();if(!val)return;
 const p=getPatient(UI.patientId);if(!p)return;
 (p.diagnoses||=[]).push(val);inp.value='';
 dbSave();navigate('patient-detail',{id:UI.patientId,subTab:'overview'});
}

function removeDx(idx){
 const p=getPatient(UI.patientId);if(!p)return;
 p.diagnoses.splice(idx,1);dbSave();navigate('patient-detail',{id:UI.patientId,subTab:'overview'});
}

function dischargePatient(id){
 const p=getPatient(id);if(!p)return;
 window._dcCondition=null; // always reset before opening
 showModal(' Discharge Patient',`
 <div style="padding:4px 0 8px">
 <div style="font-size:15px;font-weight:700;margin-bottom:4px">${esc(p.name)}</div>
 <div style="font-size:12px;color:var(--text-muted)">Day ${daysSince(p.admitDate)} · ${esc(p.currentWard)}</div></div>
 <div style="height:1px;background:var(--border);margin-bottom:14px"></div>

 <div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Discharge Condition</div>
 <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px" id="dc-condition-btns">
 ${['Stable','Improved','Recovered','Against Medical Advice','LAMA','Referred','Expired'].map(c=>`
 <button onclick="selectDcCondition(this,'${c}')" class="qpick-btn" id="dcc-${c.replace(/\s/g,'_')}">${c}</button>
 `).join('')}
 </div>

 <div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">Discharge Date</div>
 <div class="form-group" style="margin-bottom:14px">
 <input class="form-input" id="dc-date" type="date" value="${today()}"></div>

 <div style="height:1px;background:var(--border);margin-bottom:14px"></div>
 <div style="font-size:12px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:0.5px;margin-bottom:10px">After Discharge</div>

 <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--surface2);border-radius:10px;cursor:pointer;margin-bottom:8px">
 <input type="checkbox" id="dc-summary" checked style="width:18px;height:18px;accent-color:var(--primary)">
 <div>
 <div style="font-size:13px;font-weight:600">Generate Discharge Summary</div>
 <div style="font-size:11px;color:var(--text-muted)">AI-generated summary with PDF</div></div></label>
 <label style="display:flex;align-items:center;gap:10px;padding:10px;background:var(--surface2);border-radius:10px;cursor:pointer;margin-bottom:16px">
 <input type="checkbox" id="dc-rx" checked style="width:18px;height:18px;accent-color:var(--primary)">
 <div>
 <div style="font-size:13px;font-weight:600">Generate Discharge Prescription</div>
 <div style="font-size:11px;color:var(--text-muted)">Medicines to continue at home</div></div></label>

 <button class="btn btn-danger btn-full" onclick="confirmDischarge('${id}')"> Confirm Discharge</button>
 `);
}

function selectDcCondition(btn, val){
 document.querySelectorAll('#dc-condition-btns .qpick-btn').forEach(b=>b.classList.remove('sel'));
 btn.classList.add('sel');
 btn.dataset.val=val;
 window._dcCondition=val;
}

async function confirmDischarge(id){
 const p=getPatient(id);if(!p)return;
 const condition=window._dcCondition||'Stable';
 const dcDate=document.getElementById('dc-date')?.value||today();
 const doSummary=document.getElementById('dc-summary')?.checked;
 const doRx=document.getElementById('dc-rx')?.checked;

 try{
  // Discharge the patient
  p.discharged=true;p.dischargeDate=dcDate;
  p.dischargeCondition=condition;
  p.currentWard='Discharged';
  if(p.activeEncounterId){
   const enc=getEncounter(p.activeEncounterId);
   if(enc){
    syncEncounterFromPatient(p,enc);
    enc.status='discharged';
    enc.endDate=dcDate;
   }
  }
  dbSave();
  closeModal();
  window._dcCondition=null;
  showToast(' '+p.name+' discharged');

  // Generate requested documents
  if(doSummary||doRx){
   setTimeout(()=>{
    generateDischargeDocuments(id, doSummary, doRx);
   },300);
  } else {
   navigate('census');
  }
 }catch(e){
  showToast(' Discharge failed — please try again');
  console.error('confirmDischarge error:',e);
 }
}

async function generateDischargeDocuments(pid, doSummary, doRx){
 const p=getPatient(pid);if(!p)return;
 const apiKey=DB.settings?.claudeKey||'';
 try{
  // Always open PDF first
  if(doRx){
  generateDischargePrescription(pid);
  }

  if(doSummary){
  if(apiKey){
  showToast(' Generating discharge summary…');
  navigate('patient-detail',{id:pid,subTab:'overview'});
  // Trigger AI discharge summary
  setTimeout(()=>{
  callAI(pid, AI_PROMPTS.discharge_summary.system, AI_PROMPTS.discharge_summary.user, 'ai-dc-'+pid);
  },400);
  } else {
  generatePDF(pid);
  }
  } else {
  navigate('patient-detail',{id:pid,subTab:'overview'});
  }
 }catch(e){
  showToast(' Document generation failed');
  navigate('patient-detail',{id:pid,subTab:'overview'});
  console.error('generateDischargeDocuments error:',e);
 }
}

function generateDischargePrescription(pid){
 const p=getPatient(pid);if(!p)return;
 const activeTx=getTreatments(p).filter(t=>!t.stopped);

 const html=`<!DOCTYPE html><html><head><meta charset="UTF-8">
 <title>Discharge Prescription — ${p.name}</title>
 <style>
 body{font-family:Arial,sans-serif;margin:0;padding:20px;color:#111;font-size:13px;max-width:600px;margin:0 auto}
 .header{text-align:center;border-bottom:3px solid #1a5276;padding-bottom:12px;margin-bottom:16px}
 .hospital{font-size:16px;font-weight:800;color:#1a5276}
 .rx-title{font-size:22px;font-weight:800;color:#1a5276;margin:16px 0 4px}
 .patient-box{background:#f0f8ff;border:1px solid #bee3f8;border-radius:6px;padding:10px 14px;margin-bottom:16px}
 .drug-row{display:flex;align-items:flex-start;padding:10px 0;border-bottom:1px solid #eee}
 .drug-num{width:24px;height:24px;background:#1a5276;color:#fff;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:700;flex-shrink:0;margin-right:12px;margin-top:2px}
 .drug-name{font-size:15px;font-weight:700;color:#1a5276}
 .drug-detail{font-size:12px;color:#555;margin-top:3px}
 .footer{margin-top:24px;padding-top:12px;border-top:2px solid #1a5276;display:flex;justify-content:space-between;align-items:flex-end}
 .advice{background:#fff8e1;border:1px solid #ffe082;border-radius:6px;padding:10px 14px;margin:14px 0}
 @media print{button{display:none!important}}
 </style></head><body>
 <div class="header">
 <div class="hospital">${esc(DB.settings?.doctorName||'Global Hospital')}</div>
 <div style="font-size:11px;color:#555;margin-top:4px">Discharge Prescription</div></div>
 <div style="font-size:24px;font-weight:800;color:#1a5276;margin-bottom:8px">℞</div>
 <div class="patient-box">
 <div style="font-size:15px;font-weight:700">${esc(p.name)}</div>
 <div style="font-size:12px;color:#555;margin-top:3px">${p.age}y ${p.sex} · Admitted ${fmtDate(p.admitDate)} · Discharged ${fmtDate(p.dischargeDate)} · Condition: ${esc(p.dischargeCondition||'Stable')}</div>
 ${p.allergies&&!['none','nkda',''].includes(p.allergies.toLowerCase().trim())?`<div style="color:#c0392b;font-weight:700;font-size:12px;margin-top:6px"> ALLERGY: ${esc(p.allergies)}</div>`:''}
 </div>

 <div style="font-size:11px;font-weight:700;color:#888;text-transform:uppercase;letter-spacing:1px;margin-bottom:10px">Discharge Medications</div>
 ${activeTx.length?activeTx.map((tx,i)=>`
 <div class="drug-row">
 <div class="drug-num">${i+1}</div>
 <div>
 <div class="drug-name">${esc(tx.name)}</div>
 <div class="drug-detail">${[tx.dose,tx.route,tx.freq].filter(Boolean).join(' · ')}${tx.indication?' — '+esc(tx.indication):''}${tx.targetDays?' (Complete course)':''}</div></div></div>`).join(''):`<div style="color:#888;font-style:italic;padding:10px 0">No active medications</div>`}

 <div class="advice">
 <div style="font-weight:700;font-size:12px;margin-bottom:6px">ADVICE</div>
 <div style="font-size:12px;color:#555;line-height:1.7">
 • Take all medicines as prescribed. Do not stop without consulting.<br>
 • Follow-up as advised.<br>
 ${(p.diagnoses||[]).some(d=>d.toLowerCase().includes('diabet'))?'• Monitor blood sugar regularly.<br>':''}
 ${(p.diagnoses||[]).some(d=>d.toLowerCase().includes('hypert'))?'• Monitor BP daily.<br>':''}
 • Contact hospital immediately if condition worsens.
 </div></div>

 <div class="footer">
 <div style="font-size:11px;color:#888">Date: ${fmtDate(p.dischargeDate)}</div>
 <div style="text-align:right">
 <div style="height:50px;border-bottom:1px solid #333;width:160px;margin-bottom:4px"></div>
 <div style="font-size:11px;color:#555">${esc(DB.settings?.doctorName||'Doctor Signature')}</div></div></div>

 <div style="text-align:center;margin-top:16px">
 <button onclick="window.print()" style="background:#1a5276;color:#fff;border:none;padding:10px 24px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700"> Print Prescription</button></div></body></html>`;

 const win=window.open('','_blank');
 if(!win){showToast(' Allow popups to open prescription');return;}
 win.document.write(html);win.document.close();
}

function exportData(){
 const blob=new Blob([JSON.stringify(DB,null,2)],{type:'application/json'});
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=`wardmd-backup-${today()}.json`;a.click();showToast(' Exported');
}

function importData(inp){
 const f=inp.files[0];if(!f)return;
 const r=new FileReader();
 r.onload=e=>{try{DB=JSON.parse(e.target.result);dbSave();showToast(' Imported');navigate('census');}catch{showToast(' Invalid file');}};
 r.readAsText(f);
}


async function syncToGAS(){
 if(_gasSyncInFlight){_gasSyncQueued=true;return;}
 try{
  const url=DB.settings?.sheetsUrl;
  if(!url)return;
  _gasSyncInFlight=true;
  const res=await fetch(url,{
   method:'POST',
   headers:{'Content-Type':'application/json'},
   body:JSON.stringify(DB)
  });
  if(!res.ok)throw new Error('sync failed');
  GAS_SYNC_STATUS='synced';
  renderHeader();
  }catch(e){
  GAS_SYNC_STATUS='offline';
  renderHeader();
  }finally{
   _gasSyncInFlight=false;
   if(_gasSyncQueued){
    _gasSyncQueued=false;
    scheduleGasSync();
   }
  }
}

async function syncToSheets(){
 syncToGAS();
}

function saveTreatment(){
 const p=getPatient(UI.patientId);if(!p)return;
 const cat=UI._txCat||'Antibiotic';const isAbx=CAT_CONFIG[cat]?.abx;const isFluid=cat==='IV Fluid';
 const name=document.getElementById('tx-name')?.value?.trim();if(!name){showToast(' Name required');return;}
 const tx={id:uid(),category:cat,name,startDate:document.getElementById('tx-start')?.value||today(),indication:document.getElementById('tx-ind')?.value||'',stopped:false};
 if(isFluid){tx.rate=document.getElementById('tx-rate')?.value;tx.volume=document.getElementById('tx-volume')?.value;tx.dose=document.getElementById('tx-additive')?.value;tx.route='IV';}
 else{tx.dose=document.getElementById('tx-dose')?.value;tx.route=document.getElementById('tx-route')?.value;tx.freq=document.getElementById('tx-freq')?.value;if(document.getElementById('tx-protnote'))tx.protocolNote=document.getElementById('tx-protnote')?.value;}
 if(isAbx){tx.targetDays=parseInt(document.getElementById('tx-target')?.value)||null;tx.culture=document.getElementById('tx-cs')?.value||'';}
 if(!p.treatments)p.treatments=[];p.treatments.push(tx);
 dbSave();showToast(' Added');navigate('patient-detail',{id:UI.patientId,subTab:'treatment'});
}

function showStopTxModal(pid,txId){
 const p=getPatient(pid);const tx=getTreatments(p).find(t=>t.id===txId);if(!tx)return;
 const isAbx=CAT_CONFIG[tx.category]?.abx;
 showModal('Stop: '+esc(tx.name.split(' ')[0]),`
 <div class="form-group"><label class="form-label">Reason</label>
 <select class="form-input" id="stop-sel" onchange="document.getElementById('stop-custom').style.display=this.value==='custom'?'block':'none'">
 <option value="Course completed">Course completed</option>
 ${isAbx?'<option value="De-escalation">De-escalation</option><option value="Treatment failure">Treatment failure</option><option value="No growth">No growth on culture</option>':''}
 <option value="Clinical improvement">Clinical improvement</option>
 <option value="Adverse effect">Adverse effect / allergy</option>
 <option value="Switched to oral">Switched to oral</option>
 <option value="On discharge">On discharge</option>
 <option value="custom">Other…</option></select></div>
 <div class="form-group" id="stop-custom" style="display:none"><label class="form-label">Specify</label><input class="form-input" id="stop-custom-txt"></div>
 <div class="form-group"><label class="form-label">Stop Date</label><input class="form-input" id="stop-date" type="date" value="${today()}"></div>
 <button class="btn btn-danger btn-full" onclick="confirmStopTx('${pid}','${txId}')"> Confirm Stop</button>
 `);
}

function confirmStopTx(pid,txId){
 const p=getPatient(pid);const tx=getTreatments(p).find(t=>t.id===txId);if(!tx)return;
 const sel=document.getElementById('stop-sel')?.value;
 const reason=sel==='custom'?document.getElementById('stop-custom-txt')?.value||'—':sel;
 tx.stopped=true;tx.stopDate=document.getElementById('stop-date')?.value||today();tx.stopReason=reason;
 dbSave();closeModal();navigate('patient-detail',{id:pid,subTab:'treatment'});showToast(' Stopped');
}



function openInvResultModal(pid, invId){
 const p=getPatient(pid);const inv=(p?.investigations||[]).find(i=>i.id===invId);
 if(!inv)return;
 const tpl=INV_TEMPLATES[inv.name];
 let body='';
 if(tpl){
  body+=`<div class="result-grid">`;
  tpl.fields.forEach(f=>{
   const isFullRow=f.span==='full'||f.type==='textarea';
   const ref=REFERENCE_RANGES[f.id];
   const rangeHint=ref
    ?`<span style="font-size:9px;color:var(--text-muted);font-weight:400;text-transform:none;margin-left:4px">${ref.lo!==undefined&&ref.lo>0?ref.lo+' – ':'≤ '}${ref.hi!==undefined?ref.hi:''}</span>`
    :'';
   body+=`<div class="form-group ${isFullRow?'result-field full':'result-field'}" style="${isFullRow?'grid-column:1/-1':''}">`;
   body+=`<label class="form-label">${esc(f.label)}${f.unit?` <span style="font-weight:400;text-transform:none;color:var(--text-muted)">${esc(f.unit)}</span>`:''}${rangeHint}</label>`;
   if(f.type==='textarea'){
    body+=`<textarea class="form-input" id="mf-${f.id}" placeholder="${esc(f.placeholder||'')}" style="min-height:55px"></textarea>`;
   } else if(f.type==='number'){
    body+=`<input class="form-input" id="mf-${f.id}" type="number" ${f.step?`step="${f.step}"`:''}
     placeholder="${esc(f.placeholder||'')}"
     oninput="_liveRangeCheck(this,'${f.id}')">
    <div id="mfhint-${f.id}" style="font-size:10px;margin-top:3px;min-height:14px"></div>`;
   } else {
    body+=`<input class="form-input" id="mf-${f.id}" type="${f.type}" ${f.step?`step="${f.step}"`:''} placeholder="${esc(f.placeholder||'')}">`;
   }
   body+=`</div>`;
  });
  body+=`</div>`;
 } else {
  body+=`<div class="form-group"><label class="form-label">Result</label><textarea class="form-input" id="mf-free" style="min-height:80px" placeholder="Enter result…"></textarea></div>`;
 }
 body+=`<div class="form-group"><label class="form-label">Result Date</label><input class="form-input" id="mf-date" type="date" value="${today()}"></div>`;
 body+=`<button class="btn btn-success btn-full" onclick="saveInvResultModal('${pid}','${invId}')"> Save Result</button>`;
 showModal(` ${esc(inv.name)} Result`, body);
}

/** On-input handler for result entry modal: colours the input and shows a hint if the value is outside reference range. */
function _liveRangeCheck(input, fieldId){
 const hint=document.getElementById('mfhint-'+fieldId);
 if(!hint)return;
 const {status,arrow,label}=checkRange(fieldId,input.value);
 if(status==='critical'){
  hint.innerHTML=`<span style="color:var(--danger);font-weight:700">${arrow} ${label} — Verify and act immediately</span>`;
  input.style.borderColor='var(--danger)';
  input.style.color='var(--danger)';
 } else if(status==='low'||status==='high'){
  hint.innerHTML=`<span style="color:var(--warning);font-weight:700">${arrow} ${label}</span>`;
  input.style.borderColor='var(--warning)';
  input.style.color='var(--warning)';
 } else {
  hint.innerHTML='';
  input.style.borderColor='';
  input.style.color='';
 }
}


function saveInvResultModal(pid, invId){
 const p=getPatient(pid);const inv=(p?.investigations||[]).find(i=>i.id===invId);
 if(!inv)return;
 const tpl=INV_TEMPLATES[inv.name];
 if(tpl){
 const data={};
 const invErrors=[];
 tpl.fields.forEach(f=>{
   const el=document.getElementById('mf-'+f.id);
   if(el){
     data[f.id]=el.value;
     // Validate numeric fields
     if(f.type==='number'&&el.value){
       const err=validateInvField(f.id,el.value);
       if(err)invErrors.push(err);
     }
   }
 });
 if(invErrors.length){
   showToast('Invalid value: '+invErrors[0]);
   return;
 }
 inv.structuredData=data;
 inv.result=serializeInvResult(inv.name,data);
 } else {
 inv.result=document.getElementById('mf-free')?.value||'';
 }
 inv.status='done';
 inv.resultDate=document.getElementById('mf-date')?.value||today();
 dbSave();closeModal();
 navigate('patient-detail',{id:pid,subTab:'investigations'});
 showToast('Result saved');
}

function confirmDeleteInv(){
 const d=window._pendingDeleteInv;if(!d)return;
 window._pendingDeleteInv=null;
 const p=getPatient(d.pid);
 if(p)p.investigations=p.investigations.filter(i=>i.id!==d.invId);
 dbSave();closeModal();
 navigate('patient-detail',{id:d.pid,subTab:'investigations'});
 showToast('Deleted');
}

// Edit existing investigation

function showModal(title, bodyHtml){
  const overlay = document.getElementById('modal-overlay');
  if(!overlay) return;
  if(overlay._clearTimer){
    clearTimeout(overlay._clearTimer);
    overlay._clearTimer = null;
  }
  overlay.innerHTML = `<div class="modal-sheet">
    <div class="modal-handle" onclick="closeModal()" style="cursor:pointer"></div>
    <div class="modal-title">${title}</div>
    <div class="modal-body">${bodyHtml}</div>
  </div>`;
  overlay.classList.add('active');
  overlay.onclick = e => { if(e.target === overlay) closeModal(); };
  // Background stays interactive but render is blocked
}


function closeModal(){
  const overlay = document.getElementById('modal-overlay');
  if(overlay){
    if(overlay._clearTimer){
      clearTimeout(overlay._clearTimer);
    }
    overlay.classList.remove('active');
    // Delay clear so closing animation plays
    overlay._clearTimer = setTimeout(() => {
      overlay.innerHTML = '';
      overlay._clearTimer = null;
    }, 250);
  }
  // Restore
}

// Stop ABX modal

function editInv(pid, invId){
 UI.patientId=pid;UI.invEditId=invId;UI.invTemplate=null;
 navigate('add-investigation',{id:pid,invEditId:invId,invTemplate:null});
}

function deleteInv(pid,invId){
 const p=getPatient(pid);if(!p)return;
 const inv=(p.investigations||[]).find(i=>i.id===invId);if(!inv)return;
 window._pendingDeleteInv={pid,invId};
 showModal('Delete Investigation?',`
 <div style="text-align:center;padding:8px 0 16px">
 <div style="font-weight:700;font-size:15px;margin-bottom:6px">${esc(inv.name)}</div>
 <div style="font-size:13px;color:var(--text-dim);margin-bottom:16px">This investigation record will be permanently deleted.</div>
 <button class="btn btn-danger btn-full" onclick="confirmDeleteInv()">Delete</button>
 <button class="btn btn-ghost btn-full" onclick="closeModal()" style="margin-top:8px">Cancel</button>
 </div>
 `);
}

function markDone(pid,invId){
 const p=getPatient(pid);const inv=(p?.investigations||[]).find(i=>i.id===invId);
 if(!inv)return;
 openInvResultModal(pid,invId);
}



function generateCensusReport(){
 const active=activePatients();
 const discharged=DB.patients.filter(p=>p.discharged);
 const today_str=new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric',weekday:'long'});
 const now=new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});

 // Group by ward
 const wardOrder=['ICU','Semi ICU','General Ward 1','General Ward 2','Cabin 101','Cabin 102','Cabin 103','Cabin 104','Cabin 201','Cabin 202','Cabin 203'];
 const grouped={};
 wardOrder.forEach(w=>{grouped[w]=[];});
 active.forEach(p=>{
 if(!grouped[p.currentWard])grouped[p.currentWard]=[];
 grouped[p.currentWard].push(p);
 });

 // Stats
 const icu=active.filter(p=>p.currentWard==='ICU'||p.currentWard==='Semi ICU').length;
 const ward=active.filter(p=>!['ICU','Semi ICU'].includes(p.currentWard)).length;
 const alerts=active.filter(p=>getAlerts(p).some(a=>a.type==='danger')).length;

 const rowColor=(p)=>{
 const al=getAlerts(p);
 if(al.some(a=>a.type==='danger'))return'#fff3f3';
 if(al.some(a=>a.type==='warn'))return'#fffbf0';
 return'';
 };

 const wardSection=(wardName,patients)=>{
 if(!patients.length)return'';
 return`<div style="margin-bottom:20px">
 <div style="background:#1a5276;color:#fff;padding:5px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;border-radius:4px 4px 0 0">${wardName} (${patients.length})</div>
 <table style="width:100%;border-collapse:collapse;border:1px solid #d0dde6;border-top:none">
 <thead>
 <tr style="background:#eaf2fb">
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6;width:24px">#</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Patient</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Bed</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Diagnosis</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Day</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Dept</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Alerts</th>
 <th style="padding:7px 10px;text-align:left;font-size:11px;font-weight:700;color:#1a5276;border-bottom:1px solid #d0dde6">Plan</th></tr></thead>
 <tbody>
 ${patients.sort((a,b)=>(a.bed||'').localeCompare(b.bed||'')).map((p,i)=>{
 const al=getAlerts(p);
 const lastNote=(p.notes||[]).slice().sort(sortByDateDesc)[0];
 const plan=lastNote?.plan?.slice(0,60)+(lastNote?.plan?.length>60?'…':'');
 const alertStr=al.map(a=>`${a.type==='danger'?'':''} ${a.msg}`).join('<br>');
 return`<tr style="background:${rowColor(p)};border-bottom:1px solid #e8f0f7">
 <td style="padding:7px 10px;font-size:11px;color:#888">${i+1}</td>
 <td style="padding:7px 10px">
 <div style="font-size:13px;font-weight:700">${p.name}</div>
 <div style="font-size:11px;color:#666">${p.age}y ${p.sex}${p.ipdNo?' · IPD:'+p.ipdNo:''}</div>
 ${p.allergies&&!['none','nkda',''].includes(p.allergies.toLowerCase().trim())?`<div style="font-size:10px;color:#c0392b;font-weight:700"> ${p.allergies}</div>`:''}
 </td>
 <td style="padding:7px 10px;font-size:13px;font-weight:600">${p.bed||'—'}</td>
 <td style="padding:7px 10px;font-size:12px">${(p.diagnoses||[]).join(', ')||'—'}</td>
 <td style="padding:7px 10px;font-size:13px;font-weight:700;color:#1a5276;font-family:monospace">D${daysSince(p.admitDate)}</td>
 <td style="padding:7px 10px;font-size:11px;color:#555">${(p.departments||[]).join('<br>')||'—'}</td>
 <td style="padding:7px 10px;font-size:11px;line-height:1.5">${alertStr||'<span style="color:#27ae60"> Clear</span>'}</td>
 <td style="padding:7px 10px;font-size:11px;color:#555;font-style:italic">${plan||'—'}</td></tr>`;
 }).join('')}
 </tbody></table></div>`;
 };

 const html=`<!DOCTYPE html><html><head><meta charset="UTF-8">
 <title>Census Report — ${today_str}</title>
 <style>
 body{font-family:Arial,sans-serif;margin:0;padding:16px;color:#111;font-size:13px}
 @media print{
 .no-print{display:none!important}
 body{padding:8px}
 @page{margin:12mm;size:A4 landscape}
 }
 </style></head><body>

 <div class="no-print" style="margin-bottom:16px;display:flex;gap:10px;flex-wrap:wrap">
 <button onclick="window.print()" style="background:#1a5276;color:#fff;border:none;padding:9px 20px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700"> Print / Save PDF</button>
 ${navigator.share?`<button onclick="shareReport()" style="background:#27ae60;color:#fff;border:none;padding:9px 20px;border-radius:6px;cursor:pointer;font-size:14px;font-weight:700"> Share</button>`:''}
 </div>

 <div style="display:flex;justify-content:space-between;align-items:flex-start;border-bottom:3px solid #1a5276;padding-bottom:10px;margin-bottom:16px">
 <div>
 <div style="font-size:20px;font-weight:800;color:#1a5276">${esc(DB.settings?.doctorName||'Ward MD')}</div>
 <div style="font-size:13px;font-weight:700;color:#333;margin-top:2px">Daily Census Report</div>
 <div style="font-size:12px;color:#666;margin-top:2px">${today_str} · Generated ${now}</div></div>
 <div style="text-align:right">
 <div style="display:grid;grid-template-columns:repeat(4,auto);gap:12px">
 <div style="text-align:center"><div style="font-size:22px;font-weight:800;color:#1a5276">${active.length}</div><div style="font-size:10px;color:#666;text-transform:uppercase">Total</div></div>
 <div style="text-align:center"><div style="font-size:22px;font-weight:800;color:#e74c3c">${icu}</div><div style="font-size:10px;color:#666;text-transform:uppercase">ICU</div></div>
 <div style="text-align:center"><div style="font-size:22px;font-weight:800;color:#27ae60">${ward}</div><div style="font-size:10px;color:#666;text-transform:uppercase">Ward</div></div>
 <div style="text-align:center"><div style="font-size:22px;font-weight:800;color:${alerts>0?'#e74c3c':'#27ae60'}">${alerts}</div><div style="font-size:10px;color:#666;text-transform:uppercase">Alerts</div></div></div></div></div>

 ${active.length===0?`<div style="text-align:center;padding:40px;color:#888;font-size:16px">No active patients</div>`:''}

 ${wardOrder.map(w=>wardSection(w,grouped[w]||[])).join('')}
 ${Object.keys(grouped).filter(w=>!wardOrder.includes(w)&&grouped[w]?.length).map(w=>wardSection(w,grouped[w])).join('')}

 ${discharged.filter(p=>p.dischargeDate===today()).length?`
 <div style="margin-bottom:20px">
 <div style="background:#5d6d7e;color:#fff;padding:5px 12px;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1px;border-radius:4px 4px 0 0">Discharged Today (${discharged.filter(p=>p.dischargeDate===today()).length})</div>
 <table style="width:100%;border-collapse:collapse;border:1px solid #d0dde6;border-top:none">
 <tbody>${discharged.filter(p=>p.dischargeDate===today()).map(p=>`
 <tr style="border-bottom:1px solid #e8f0f7">
 <td style="padding:7px 10px;font-size:13px;font-weight:700">${p.name}</td>
 <td style="padding:7px 10px;font-size:12px;color:#555">${p.age}y ${p.sex}</td>
 <td style="padding:7px 10px;font-size:12px">${(p.diagnoses||[]).join(', ')||'—'}</td>
 <td style="padding:7px 10px;font-size:12px;color:#666">LOS: ${daysSince(p.admitDate)} days</td>
 <td style="padding:7px 10px;font-size:12px;color:#27ae60;font-weight:700">${esc(p.dischargeCondition||'Discharged')}</td></tr>`).join('')}
 </tbody></table></div>`:'' }

 <div style="border-top:1px solid #ddd;padding-top:8px;margin-top:16px;display:flex;justify-content:space-between;font-size:11px;color:#888">
 <div>WardMD · ${today_str}</div>
 <div>Page 1</div></div>

</body></html>`;

 const win=window.open('','_blank');
 if(!win){showToast(' Allow popups for report');return;}
 win.document.write(html);win.document.close();
}


// ══════════════════════════════════════════════════
// RE-ADMISSION
// ══════════════════════════════════════════════════
function reAdmitPatient(pid){
  const p=getPatient(pid);if(!p)return;
  showModal('Re-Admit: '+p.name,`
    <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:10px 12px;margin-bottom:14px;font-size:13px">
      <div style="font-weight:700">${esc(p.name)}</div>
      <div style="color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex} · DC: ${fmtDate(p.dischargeDate||'')} · Dx: ${esc((p.diagnoses||[]).slice(0,2).join(', '))||'—'}</div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Admission Date</label><input class="form-input" id="ra-date" type="date" value="${today()}"></div>
      <div class="form-group"><label class="form-label">Ward</label>
        <select class="form-input" id="ra-ward">
          <option>General Ward 1</option><option>General Ward 2</option>
          <option>ICU</option><option>Semi ICU</option>
          <option>Cabin 101</option><option>Cabin 102</option><option>Cabin 103</option><option>Cabin 104</option>
          <option>Cabin 201</option><option>Cabin 202</option><option>Cabin 203</option>
        </select>
      </div>
    </div>
    <div class="form-row">
      <div class="form-group"><label class="form-label">Bed No.</label><input class="form-input" id="ra-bed" placeholder="e.g. 5"></div>
      <div class="form-group"><label class="form-label">New IPD No.</label><input class="form-input" id="ra-ipd" placeholder="Optional"></div>
    </div>
    <div class="form-group"><label class="form-label">Reason for Re-admission</label>
      <textarea class="form-input" id="ra-reason" placeholder="e.g. Recurrence, complication, new complaint…" style="min-height:55px"></textarea>
    </div>
    <div style="font-size:12px;color:var(--text-muted);background:var(--surface2);border-radius:var(--radius-xs);padding:8px 10px;margin-bottom:12px">
      Demographics, diagnoses, comorbidities and allergies preserved. Treatments, notes and investigations start fresh.
    </div>
    <button class="btn btn-primary btn-full" onclick="confirmReAdmit('${pid}')">Confirm Re-Admission</button>
  `);
}

function confirmReAdmit(pid){
  const p=getPatient(pid);if(!p)return;
  const newDate=document.getElementById('ra-date')?.value||today();
  const reason=document.getElementById('ra-reason')?.value||'';

  // Archive summary note from previous admission
  const archiveNote={
    id:uid(),
    timestamp:new Date((p.dischargeDate||today())+'T23:59:00').toISOString(),
    vitals:{},
    subjective:'[Previous Admission] Admitted: '+fmtDate(p.admitDate)+' · DC: '+fmtDate(p.dischargeDate||'')+(p.dischargeCondition?' · '+p.dischargeCondition:'')+' · Dx: '+(p.diagnoses||[]).join(', '),
    plan:reason?'Re-admission reason: '+reason:''
  };

  // Save previous admission summary
  if(!p.previousAdmissions)p.previousAdmissions=[];
  p.previousAdmissions.push({
    admitDate:p.admitDate,
    dischargeDate:p.dischargeDate||today(),
    dischargeCondition:p.dischargeCondition||'',
    diagnoses:[...(p.diagnoses||[])],
    noteCount:(p.notes||[]).length,
    txCount:(p.treatments||[]).length,
    invCount:(p.investigations||[]).length
  });

  // Reset to new admission — keep demographics + history
  p.discharged=false;
  p.dischargeDate=null;
  p.dischargeCondition=null;
  p.admitDate=newDate;
  p.currentWard=document.getElementById('ra-ward')?.value||'General Ward 1';
  p.bed=document.getElementById('ra-bed')?.value||'';
  const newIpd=document.getElementById('ra-ipd')?.value;
  if(newIpd)p.ipdNo=newIpd;

  // Fresh clinical data
  p.treatments=[];
  p.notes=[archiveNote];
  p.investigations=[];
  p.movements=[];
  const enc=createEncounter(pid,'ipd',{status:'active',startDate:newDate,ward:p.currentWard,bed:p.bed,notes:[archiveNote]});
  p.activeEncounterId=enc.id;

  dbSave();closeModal();
  navigate('patient-detail',{id:pid,subTab:'overview'});
  showToast('Re-admitted: '+p.name);
}

// ══════════════════════════════════════════════════
// PDF GENERATION — browser print method
// ══════════════════════════════════════════════════
function generatePDF(pid){
 const p=getPatient(pid);if(!p)return;
 const ah=p.admissionHistory||{};
 const cc=ah.chiefComplaints||[];
 const ge=ah.generalExam||{};const se=ah.systemicExam||{};const soc=ah.socialHistory||{};
 const activeTx=getTreatments(p).filter(t=>!t.stopped);
 const stoppedTx=getTreatments(p).filter(t=>t.stopped);
 const doneInv=(p.investigations||[]).filter(i=>i.status==='done');
 const pendInv=(p.investigations||[]).filter(i=>i.status==='pending');
 const notes=p.notes||[];
 const hasAllergy=p.allergies&&!['none','nkda',''].includes((p.allergies||'').toLowerCase().trim());
 const los=daysSince(p.admitDate);

 // ── Helpers ──
 const esc2=s=>s?String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'):'';
 const row2=(l,v)=>v?`<tr><td class="lbl">${l}</td><td class="val">${esc2(v)}</td></tr>`:'';
 const sec2=t=>`<div class="sec-header"><span>${t}</span></div>`;
 const fmtD=d=>{if(!d)return'—';const dt=new Date(d+'T00:00:00');return dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'});};

 const html=`<!DOCTYPE html><html lang="en"><head>
 <meta charset="UTF-8">
 <meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${esc2(p.name)} — Case File · WardMD</title>
 <style>
 /* ── PRINT + SCREEN ── */
 @page{size:A4;margin:18mm 16mm 18mm 16mm}
 *{box-sizing:border-box;margin:0;padding:0}
 body{
 font-family:'Segoe UI',Arial,sans-serif;
 font-size:11pt;
 color:#1a1a2e;
 background:#fff;
 line-height:1.5;
 max-width:210mm;
 margin:0 auto;
 padding:20px 24px;
 }

 /* ── PRINT BUTTON ── */
 .print-bar{
 display:flex;gap:10px;align-items:center;
 margin-bottom:20px;
 padding:10px 14px;
 background:#f0f7ff;
 border:1px solid #b8d4f0;
 border-radius:8px;
 }
 .print-btn{
 background:#1a5276;color:#fff;border:none;
 padding:9px 20px;border-radius:6px;
 cursor:pointer;font-size:12pt;font-weight:700;
 display:flex;align-items:center;gap:6px;
 }
 .print-btn:hover{background:#154360}
 .print-note{font-size:10pt;color:#555}
 @media print{.print-bar{display:none!important}}

 /* ── DOCUMENT HEADER ── */
 .doc-header{
 display:grid;
 grid-template-columns:1fr auto;
 gap:16px;
 align-items:start;
 border-bottom:3px solid #1a5276;
 padding-bottom:14px;
 margin-bottom:0;
 }
 .pt-name{font-size:20pt;font-weight:800;color:#1a5276;line-height:1.1;letter-spacing:-0.3px}
 .pt-meta{font-size:10pt;color:#444;margin-top:4px}
 .pt-allergy{
 margin-top:8px;padding:5px 10px;
 background:#fdf2f2;border:1.5px solid #e74c3c;
 border-radius:5px;color:#c0392b;font-weight:700;font-size:10pt;
 display:inline-block;
 }
 .doc-ids{text-align:right;font-size:10pt;color:#333;line-height:1.8}
 .doc-ids b{color:#1a5276}

 /* ── SECTION HEADERS ── */
 .sec-header{
 display:flex;align-items:center;gap:8px;
 margin:16px 0 6px;
 }
 .sec-header span{
 background:#1a5276;color:#fff;
 padding:3px 12px 3px 10px;
 font-size:9pt;font-weight:700;
 letter-spacing:0.8px;text-transform:uppercase;
 border-radius:3px;
 }
 .sec-header::after{
 content:'';flex:1;height:1px;background:#d0dce8;
 }

 /* ── TABLES ── */
 table{width:100%;border-collapse:collapse;margin-bottom:4px}
 .lbl{
 color:#555;font-size:10pt;
 padding:4px 10px 4px 0;
 width:38%;vertical-align:top;
 }
 .val{
 font-size:11pt;font-weight:600;
 padding:4px 0;vertical-align:top;
 }
 tr:not(:last-child) td{border-bottom:1px solid #eef2f7}

 /* ── CHIEF COMPLAINTS ── */
 .cc-table{width:100%;border-collapse:collapse}
 .cc-table td{padding:5px 8px;font-size:11pt;border-bottom:1px solid #eef2f7}
 .cc-table .cc-dur{color:#1a5276;font-weight:700;text-align:right;width:120px;font-size:10pt}

 /* ── HPI ── */
 .hpi-text{
 font-size:11pt;line-height:1.7;
 padding:8px 10px;
 background:#f8fbff;
 border-left:3px solid #5dade2;
 border-radius:0 4px 4px 0;
 }

 /* ── DIAGNOSIS ── */
 .dx-item{
 display:flex;align-items:baseline;gap:8px;
 padding:5px 8px;border-bottom:1px solid #eef2f7;
 }
 .dx-num{color:#1a5276;font-weight:800;font-size:12pt;width:20px;flex-shrink:0}
 .dx-text{font-size:12pt;font-weight:700}

 /* ── DRUGS ── */
 .drug-table{width:100%;border-collapse:collapse}
 .drug-table th{
 background:#eaf2fb;color:#1a5276;
 font-size:9pt;font-weight:700;text-transform:uppercase;letter-spacing:0.5px;
 padding:5px 8px;text-align:left;border-bottom:2px solid #aed6f1;
 }
 .drug-table td{padding:6px 8px;font-size:10.5pt;border-bottom:1px solid #eef2f7;vertical-align:top}
 .drug-table tr:last-child td{border-bottom:none}
 .drug-name{font-weight:700;color:#154360}
 .drug-detail{color:#555;font-size:10pt}
 .drug-day{color:#1a5276;font-weight:700;font-size:10pt;white-space:nowrap}
 .drug-ind{color:#888;font-size:9.5pt;font-style:italic}
 .drug-stop{text-decoration:line-through;color:#888}

 /* ── INVESTIGATIONS ── */
 .inv-block{
 padding:7px 10px;
 border:1px solid #d5e8f5;
 border-left:4px solid #2e86c1;
 border-radius:4px;
 margin-bottom:7px;
 }
 .inv-name{font-weight:700;font-size:11pt;color:#154360}
 .inv-date{font-size:9.5pt;color:#888;margin-left:8px}
 .inv-result{font-size:10.5pt;color:#2c3e50;margin-top:4px;line-height:1.6}

 /* ── VITALS GRID ── */
 .vital-grid{
 display:grid;
 grid-template-columns:repeat(6,1fr);
 gap:6px;
 margin:6px 0;
 }
 .vital-cell{
 background:#eaf2fb;border:1px solid #aed6f1;
 border-radius:5px;padding:5px 4px;text-align:center;
 }
 .v-val{font-size:13pt;font-weight:800;color:#1a5276;line-height:1.1}
 .v-lbl{font-size:8pt;color:#666;text-transform:uppercase;letter-spacing:0.3px;margin-top:2px}

 /* ── I/O ── */
 .io-grid{
 display:grid;grid-template-columns:repeat(4,1fr);
 border:1px solid #d5e8f5;border-radius:5px;overflow:hidden;
 margin:5px 0;
 }
 .io-cell{padding:5px 6px;text-align:center;border-right:1px solid #d5e8f5}
 .io-cell:last-child{border-right:none}
 .io-val{font-size:12pt;font-weight:700;color:#1a5276}
 .io-lbl{font-size:8pt;color:#666;text-transform:uppercase}

 /* ── NOTE BOXES ── */
 .note-box{
 border:1px solid #d5e8f5;
 border-radius:6px;
 padding:10px 12px;
 margin-bottom:10px;
 page-break-inside:avoid;
 }
 .note-date{
 font-weight:700;color:#1a5276;font-size:10pt;
 border-bottom:1px solid #eef2f7;padding-bottom:5px;margin-bottom:7px;
 }
 .note-s{font-size:10.5pt;margin-bottom:4px}
 .note-p{font-size:10.5pt}
 .note-label{
 display:inline-block;width:18px;height:18px;
 border-radius:3px;text-align:center;line-height:18px;
 font-size:9pt;font-weight:800;margin-right:4px;
 }
 .note-label.s{background:#dbeafe;color:#1a5276}
 .note-label.p{background:#fef3cd;color:#b7791f}

 /* ── PENDING INVESTIGATIONS ── */
 .pend-chip{
 display:inline-block;
 padding:3px 9px;margin:2px 3px;
 background:#fef9e7;border:1px solid #f9ca24;
 border-radius:20px;font-size:10pt;color:#7d6608;font-weight:600;
 }

 /* ── FOOTER ── */
 .doc-footer{
 margin-top:20px;
 border-top:1px solid #ddd;
 padding-top:8px;
 font-size:9pt;color:#888;
 display:flex;justify-content:space-between;
 align-items:center;
 }

 /* ── PAGE BREAKS ── */
 .no-break{page-break-inside:avoid}
 @media print{
 body{padding:0;font-size:10.5pt}
 .note-box{page-break-inside:avoid}
 }
 </style></head><body>

 <div class="print-bar">
 <button class="print-btn" onclick="window.print()"> Print / Save PDF</button>
 <span class="print-note">Chrome mein: Print → Save as PDF → A4 size select karo</span></div>

 <div class="doc-header">
 <div>
 <div class="pt-name">${esc2(p.name)}</div>
 <div class="pt-meta">${p.age}y · ${p.sex==='M'?'Male':p.sex==='F'?'Female':p.sex||'—'} · ${esc2(p.currentWard||'—')} · Bed ${esc2(p.bed||'—')} · Day ${los}${p.contact?' · '+esc2(p.contact):''}</div>
 ${hasAllergy?`<div class="pt-allergy"> ALLERGY: ${esc2(p.allergies)}</div>`:''}
 </div>
 <div class="doc-ids">
 ${p.ipdNo?`IPD No: <b>${esc2(p.ipdNo)}</b><br>`:''}
 ${p.uhidNo?`UHID: <b>${esc2(p.uhidNo)}</b><br>`:''}
 ${p.category?`Category: <b>${esc2(p.category)}</b><br>`:''}
 Admitted: <b>${fmtD(p.admitDate)}</b>
 ${p.discharged&&p.dischargeDate?`<br>Discharged: <b>${fmtD(p.dischargeDate)}</b>`:''}
 ${p.referredBy?`<br>Ref. by: <b>${esc2(p.referredBy)}</b>`:''}
 </div></div>

 ${(p.comorbidities||p.modeOfArrival||(p.departments||[]).length)?`
 ${sec2('Patient Details')}
 <table>
 ${row2('Comorbidities / PMH', p.comorbidities)}
 ${row2('Departments', (p.departments||[]).join(', '))}
 ${row2('Mode of Arrival', p.modeOfArrival)}
 </table>`:''}

 ${cc.length?`
 ${sec2('Chief Complaints')}
 <table class="cc-table">
 ${cc.map(c=>`<tr><td>${esc2(c.complaint)}</td><td class="cc-dur">${esc2(c.duration)}</td></tr>`).join('')}
 </table>`:''}

 ${ah.hpi?`
 ${sec2('History of Present Illness')}
 <div class="hpi-text">${esc2(ah.hpi)}</div>`:''}

 ${ah.familyHistory||soc.occupation||soc.tobaccoAlcohol?`
 ${sec2('Family & Social History')}
 <table>
 ${row2('Family History', ah.familyHistory)}
 ${row2('Occupation', soc.occupation)}
 ${row2('Tobacco / Alcohol', soc.tobaccoAlcohol)}
 </table>`:''}

 ${Object.values(ge).some(v=>v)?`
 ${sec2('General Examination')}
 <table>
 ${[['Pallor','pallor'],['Icterus','icterus'],['Cyanosis','cyanosis'],['Clubbing','clubbing'],['Lymphadenopathy','lymph'],['JVP','jvp'],['Oedema feet','oedema'],['Nourishment','nourishment'],['Distress','distress'],['Skin turgour','skinTurgour']].filter(([,k])=>ge[k]).map(([l,k])=>row2(l,ge[k])).join('')}
 </table>`:''}

 ${Object.values(se).some(v=>v)?`
 ${sec2('Systemic Examination')}
 <table>
 ${[['Respiratory System','rs'],['Cardiovascular System','cvs'],['Gastrointestinal','gi'],['Neurological','neuro'],['Genitourinary','gu']].filter(([,k])=>se[k]).map(([l,k])=>row2(l,se[k])).join('')}
 </table>`:''}

 ${(p.diagnoses||[]).length?`
 ${sec2('Diagnoses')}
 ${(p.diagnoses||[]).map((d,i)=>`<div class="dx-item"><span class="dx-num">${i+1}.</span><span class="dx-text">${esc2(d)}</span></div>`).join('')}`:''}

 ${activeTx.length?`
 ${sec2('Active Treatment')}
 <table class="drug-table">
 <thead><tr><th>Drug</th><th>Dose · Route · Frequency</th><th>Day</th><th>Indication</th></tr></thead>
 <tbody>
 ${activeTx.map(t=>{
 const day=daysSince(t.startDate)+1;
 const detail=[t.dose,t.route,t.freq].filter(Boolean).join(' · ')+(t.rate?' @ '+t.rate+'mL/hr':'');
 return`<tr>
 <td><span class="drug-name">${esc2(t.name)}</span></td>
 <td><span class="drug-detail">${esc2(detail)||'—'}</span>${t.protocolNote?`<br><span style="color:#c0392b;font-size:9.5pt">* ${esc2(t.protocolNote)}</span>`:''}</td>
 <td><span class="drug-day">D${day}${t.targetDays?`/${t.targetDays}d`:''}</span></td>
 <td><span class="drug-ind">${esc2(t.indication||'')}</span></td></tr>`;
 }).join('')}
 </tbody></table>`:''}

 ${stoppedTx.length?`
 ${sec2('Stopped Medications')}
 <table class="drug-table">
 <thead><tr><th>Drug</th><th>Duration</th><th>Reason</th></tr></thead>
 <tbody>
 ${stoppedTx.map(t=>`<tr>
 <td><span class="drug-stop">${esc2(t.name)}</span></td>
 <td class="drug-detail">${daysSince(t.startDate)}d</td>
 <td class="drug-ind">${esc2(t.stopReason||'')}</td></tr>`).join('')}
 </tbody></table>`:''}

 ${doneInv.length?`
 ${sec2('Investigation Results')}
 ${doneInv.map(i=>`<div class="inv-block no-break">
 <div><span class="inv-name">${esc2(i.name)}</span><span class="inv-date">${fmtD(i.resultDate)}</span></div>
 ${i.result?`<div class="inv-result">${esc2(i.result)}</div>`:''}
 </div>`).join('')}`:''}

 ${pendInv.length?`
 ${sec2('Pending Investigations')}
 <div style="padding:4px 0">
 ${pendInv.map(i=>`<span class="pend-chip"> ${esc2(i.name)}</span>`).join('')}
 </div>`:''}

 ${notes.length?`
 ${sec2('Progress Notes')}
 ${notes.slice().reverse().map(n=>{
 const dt=new Date(n.timestamp);
 const v=n.vitals||{};
 const hasV=v.bp||v.hr||v.spo2||v.temp||v.rr||v.gcs;
 const hasIO=n.io&&(n.io.ivFluid!==undefined||n.io.urine!==undefined||n.io.misc!==undefined);
 const vCells=[
 v.bp&&{val:v.bp,lbl:'BP (mmHg)'},
 v.hr&&{val:v.hr,lbl:'HR (/min)'},
 v.spo2&&{val:v.spo2+'%',lbl:'SpO₂'},
 v.temp&&{val:v.temp+'°C',lbl:'Temp'},
 v.rr&&{val:v.rr,lbl:'RR (/min)'},
 v.gcs&&{val:v.gcs,lbl:'GCS/AVPU'},
 ].filter(Boolean);
 return`<div class="note-box no-break">
 <div class="note-date"> ${dt.toLocaleDateString('en-IN',{weekday:'short',day:'2-digit',month:'short',year:'numeric'})} &nbsp;·&nbsp; ${dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</div>
 ${hasV?`<div class="vital-grid" style="grid-template-columns:repeat(${Math.min(vCells.length,6)},1fr)">
 ${vCells.map(vc=>`<div class="vital-cell"><div class="v-val">${esc2(String(vc.val))}</div><div class="v-lbl">${vc.lbl}</div></div>`).join('')}
 </div>`:''}
 ${hasIO?`<div class="io-grid">
 <div class="io-cell"><div class="io-val" style="color:#2471a3">${n.io?.ivFluid??'—'}</div><div class="io-lbl">IV Fluid In (mL)</div></div>
 <div class="io-cell"><div class="io-val" style="color:#1e8449">${n.io?.urine??'—'}</div><div class="io-lbl">Urine Out (mL)</div></div>
 <div class="io-cell"><div class="io-val" style="color:#b7950b">${n.io?.misc??'—'}</div><div class="io-lbl">Misc Out (mL)</div></div>
 <div class="io-cell"><div class="io-val" style="color:#555">${Number(n.io?.urine||0)+Number(n.io?.misc||0)}</div><div class="io-lbl">Total Out (mL)</div></div></div>`:''}
 ${n.subjective?`<div class="note-s"><span class="note-label s">S</span>${esc2(n.subjective)}</div>`:''}
 ${n.plan?`<div class="note-p"><span class="note-label p">P</span>${esc2(n.plan)}</div>`:''}
 </div>`;
 }).join('')}`:''}

 <div class="doc-footer">
 <span>Generated by <b>WardMD</b></span>
 <span>${new Date().toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'})} · ${new Date().toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'})}</span>
 <span>Confidential — Medical Record</span></div></body></html>`;

 const win=window.open('','_blank');
 if(!win){showToast(' Popups allow karo PDF ke liye');return;}
 win.document.write(html);
 win.document.close();
 setTimeout(()=>win.document.title=`${p.name} — WardMD`,300);
}

// ══════════════════════════════════════════════════
// AI SYSTEM
// ══════════════════════════════════════════════════

function buildPatientContext(p){
 if(!p)return'';
 const ah=p.admissionHistory||{};
 const cc=(ah.chiefComplaints||[]).map(c=>`${c.complaint} (${c.duration})`).join(', ');
 const ge=ah.generalExam||{};const se=ah.systemicExam||{};const soc=ah.socialHistory||{};
 const activeTx=getTreatments(p).filter(t=>!t.stopped);
 const stoppedTx=getTreatments(p).filter(t=>t.stopped);
 const allInv=p.investigations||[];
 const notes=p.notes||[];

 // Daily I/O totals from notes
 const todayNotes=notes.filter(n=>n.timestamp.slice(0,10)===today());
 const totalIVIn=todayNotes.reduce((s,n)=>s+Number(n.io?.ivFluid||0),0);
 const totalUrineOut=todayNotes.reduce((s,n)=>s+Number(n.io?.urine||0),0);
 const totalMiscOut=todayNotes.reduce((s,n)=>s+Number(n.io?.misc||0),0);

 return [
 '═══ PATIENT FILE ═══',
 `Name: ${p.name} | Age: ${p.age}y ${p.sex} | Ward: ${p.currentWard} Bed ${p.bed||'—'} | Day: ${daysSince(p.admitDate)}`,
 `IPD: ${p.ipdNo||'—'} | UHID: ${p.uhidNo||'—'} | Category: ${p.category||'—'} | Arrival: ${p.modeOfArrival||'—'}`,
 `Departments: ${(p.departments||[]).join(', ')||'—'}`,
 `Allergies: ${p.allergies||'NKDA'} | Comorbidities: ${p.comorbidities||'None'}`,
 '',
 '── PRESENTING COMPLAINTS ──',
 cc||'Not recorded',
 ah.hpi?`
HPI: ${ah.hpi}`:'',
 '',
 '── HISTORY ──',
 `Family: ${ah.familyHistory||'Not recorded'}`,
 `Occupation: ${soc.occupation||'—'} | Tobacco/Alcohol: ${soc.tobaccoAlcohol||'—'}`,
 '',
 '── GENERAL EXAMINATION ──',
 Object.entries(ge).filter(([,v])=>v).map(([k,v])=>k+': '+v).join(' | ')||'Not recorded',
 '',
 '── SYSTEMIC EXAMINATION ──',
 ['rs','cvs','gi','neuro','gu'].filter(k=>se[k]).map(k=>k.toUpperCase()+': '+se[k]).join(' | ')||'Not recorded',
 '',
 '── DIAGNOSES ──',
 (p.diagnoses||[]).join(', ')||'Not recorded',
 '',
 '── ACTIVE TREATMENT ──',
 activeTx.map(t=>'['+t.category+'] '+t.name+' '+(t.dose||'')+' '+(t.route||'')+' '+(t.freq||'')+' Day '+(daysSince(t.startDate)+1)+(t.targetDays?' of '+t.targetDays+'d':'')+(t.indication?' ('+t.indication+')':'')+(t.culture?' C/S:'+t.culture:'')).join('\n')||'None',
 stoppedTx.length?('Stopped: '+stoppedTx.map(t=>t.name+' ('+(t.stopReason||'stopped')+')').join(', ')):'',
 '',
 '── INVESTIGATIONS ──',
 allInv.filter(i=>i.status==='done').map(i=>i.name+' ['+fmtDate(i.resultDate)+']: '+(i.result||'(done)')).join('\n')||'None done',
 allInv.filter(i=>i.status==='pending').length?('Pending: '+allInv.filter(i=>i.status==='pending').map(i=>i.name).join(', ')):'',
 '',
 '── TODAY I/O ──',
 `IV Fluid In: ${totalIVIn}mL | Urine Out: ${totalUrineOut}mL | Misc Out: ${totalMiscOut}mL | Total Out: ${totalUrineOut+totalMiscOut}mL`,
 '',
 '── NOTES (last 5) ──',
 (function(){
 var ns=notes.slice(-5).reverse();
 if(!ns.length)return 'No notes';
 return ns.map(function(n){
 var dt=new Date(n.timestamp);
 var v=n.vitals||{};
 var vt=[];
 if(v.bp)vt.push('BP:'+v.bp);
 if(v.hr)vt.push('HR:'+v.hr);
 if(v.spo2)vt.push('SpO2:'+v.spo2+'%');
 if(v.temp)vt.push('T:'+v.temp);
 var ds=dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short'})+' '+dt.toLocaleTimeString('en-IN',{hour:'2-digit',minute:'2-digit'});
 return '['+ds+'] '+vt.join(' ')+(n.subjective?' S:'+n.subjective:'')+(n.plan?' P:'+n.plan:'');
 }).join(' || ');
 })(),
 '',
 p.discharged?('Discharged: '+fmtDate(p.dischargeDate)):'',
 ].filter(l=>l!==null&&l!==undefined).join('\n');
}

// ── Generic AI call with full context ──
async function callAI(pid, systemPrompt, userPrompt, outputElId){
 const p=getPatient(pid);if(!p)return;
 const el=document.getElementById(outputElId);
 if(!el)return;
 el.innerHTML=`<div class="loader"><span class="spinner"></span>AI processing…</div>`;
 const context=buildPatientContext(p);
 try{
 const apiKey=DB.settings?.claudeKey||'';if(!apiKey){el.innerHTML=`<div style='padding:12px;color:var(--warning);font-size:13px'> Settings mein Claude API Key daalo pehle.</div>`;return;}
 const res=await fetch('https://api.anthropic.com/v1/messages',{method:'POST',headers:{'Content-Type':'application/json','x-api-key':apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},body:JSON.stringify({
 model:'claude-sonnet-4-20250514',max_tokens:1200,
 system:systemPrompt,
 messages:[{role:'user',content:context+'\n\n'+userPrompt}]
 })});
 const data=await res.json();
 const text=data.content?.[0]?.text||'No response.';
 el.innerHTML=`<div class="ai-box" style="margin:8px 0">${esc(text)}</div>`;
 }catch(e){el.innerHTML=`<div style="padding:10px;color:var(--danger);font-size:13px"> AI unavailable. Check internet/settings.</div>`;}
}

// ── AI Prompts ──
const AI_PROMPTS = {
 ddx:{
 system:`You are a senior internal medicine physician in India. Given the patient file, provide a structured differential diagnosis.
Format:
MOST LIKELY: [diagnosis] — reason in 1 line
DIFFERENTIALS:
1. [Dx] — key supporting features
2. [Dx] — key supporting features
3. [Dx] — key supporting features
SUGGESTED NEXT STEPS: [2-3 investigations to confirm]
Be concise. Indian clinical context. Plain text only.`,
 user:'Generate differential diagnosis based on this patient presentation.'
 },
 inv_interpret:{
 system:`You are a senior internal medicine physician. Interpret the investigation results in clinical context.
Format:
SIGNIFICANT FINDINGS: (abnormals + clinical relevance)
NORMAL: (briefly)
CLINICAL CORRELATION: (what this means for this patient)
ACTION REQUIRED: (specific steps — repeat tests, add treatment, specialist opinion)
Plain text. Concise.`,
 user:'Interpret the investigation results in context of this patient.'
 },
 drug_check:{
 system:`You are a clinical pharmacologist and physician. Review this patient's treatment list.
Format:
DRUG INTERACTIONS: (flag significant ones — severity)
DOSE ADJUSTMENTS NEEDED: (renal/hepatic/age-based)
ANTIBIOTIC STEWARDSHIP: (any de-escalation possible? culture-directed therapy?)
SUGGESTIONS: (add/stop/modify anything?)
SAFE: (drugs that look appropriate)
Plain text. Be specific.`,
 user:'Review the treatment list for this patient.'
 },
 daily_plan:{
 system:`You are a senior resident physician doing a ward round. Based on this patient's data, suggest today's management plan.
Format:
ASSESSMENT: (1-2 lines — how is patient doing?)
TODAY'S PLAN:
1. [Action item]
2. [Action item]
WATCH FOR: (red flags today)
TARGETS: (specific vitals/parameters to achieve)
Plain text. Practical. Indian hospital context.`,
 user:'Suggest management plan for this patient.'
 },
 discharge_summary:{
 system:`You are a senior physician writing a formal discharge summary.
Format:
DISCHARGE SUMMARY
Patient: [name, age, sex]
Admission: [date] | Discharge: [date] | LOS: [days]
Ward: [ward] | IPD No: [ipd] | UHID: [uhid]

PRESENTING COMPLAINTS: 
HISTORY OF PRESENT ILLNESS:
EXAMINATION FINDINGS:
INVESTIGATIONS: (significant results only)
DIAGNOSIS:
TREATMENT GIVEN:
CONDITION AT DISCHARGE:
DISCHARGE MEDICATIONS: (complete list with dose/route/frequency/duration)
FOLLOW-UP: (when + what to monitor + what to bring)
ADVICE: (diet, activity, red flags to return)

Be complete and formal. This is a medicolegal document.`,
 user:'Generate complete discharge summary for this patient.'
 },
 followup_plan:{
 system:`You are a senior internal medicine physician. Generate a concise, practical follow-up plan.
1. SUMMARY OF ADMISSION
2. WHAT TO ASSESS NOW (symptoms, exam findings)
3. INVESTIGATIONS TO CHECK/ORDER
4. MEDICATIONS: continue / stop / adjust (with specific doses)
5. RED FLAGS — when to readmit
Be direct and specific. Plain text.`,
 user:'Generate follow-up plan.'
 },
 inv_suggest:{
  system:`You are a senior internal medicine physician in India reviewing a patient's case to decide what investigations are needed next.

Analyse the patient file carefully:
- Note the working diagnoses and chief complaints
- Review existing investigation results (especially abnormals)
- Note pending investigations (do NOT re-suggest these)
- Consider the treatment given and clinical progress

Your response must follow this EXACT format — no deviations:

REASONING:
[2-3 concise lines: what clinical question is being answered by each group of tests]

URGENT — Order Immediately:
• [Investigation name]  — [one-line rationale]

RECOMMENDED — Within 24-48h:
• [Investigation name]  — [one-line rationale]

MONITORING — If above results come back abnormal:
• [Investigation name]  — [one-line rationale]

[INVLIST: Investigation 1 | Investigation 2 | Investigation 3]

Rules for [INVLIST]:
- Use EXACT names from this list only (others will be ignored):
  CBC with DC, LFT, RFT + Electrolytes, ABG, Blood glucose, HbA1c, Lipid profile, Thyroid profile, PT/INR, D-dimer, Troponin I/T, CPK / CK-MB, BNP / NT-proBNP, Serum Amylase / Lipase, Procalcitonin, Ferritin, LDH, CRP, ESR, Lactate, Vitamin D (25-OH), Vitamin B12 / Folate, Iron studies, Dengue NS1/IgM/IgG, Malaria (RDT / Smear), Typhoid (Widal / IgM), Leptospira IgM, Scrub typhus IgM, HIV 1&2, HBsAg, Anti-HCV, ANA / Anti-dsDNA, Rheumatoid factor / Anti-CCP, Blood culture, Urine culture, Urine R/M, Sputum C/S, CBNAAT, 2D Echo, ECG, Chest X-ray PA, USG abdomen, USG KUB, HRCT Chest, CT Head, CECT Abdomen, CT Abdomen, MRI Brain, Spirometry / PFT, Pleural fluid analysis, CSF analysis, Tumor markers, Bone marrow biopsy, Stool routine, H. pylori (stool Ag / breath test), Holter Monitor, Doppler (Venous), Ascitic fluid analysis, Peripheral Smear, Serum Calcium / Phosphorus / Magnesium, Urine protein creatinine ratio, Cortisol, FNAC, HPE (Biopsy report)
- Only include investigations NOT already pending or done
- Max 8 items total in [INVLIST]
- Do NOT include anything outside those exact names
- Plain text everywhere outside the [INVLIST] line`,
  user:'Based on this patient\'s current workup, suggest what investigations should be ordered next. Be specific to this clinical scenario.'
 },
 abx_suggest:{
 system:`You are an infectious disease consultant and antibiotic stewardship expert in India.
Format:
CURRENT ANTIBIOTICS ASSESSMENT:
RECOMMENDED THERAPY: (empiric or culture-directed)
DURATION: (exact days)
DE-ESCALATION POSSIBLE: (yes/no — what to)
MONITORING: (what to watch)
Indian antibiotic availability. Consider local resistance patterns.`,
 user:'Assess and recommend antibiotic therapy for this patient.'
 }
};

// ── AI Panel HTML builder ──
function aiPanel(pid, promptKey, label, outputId){
 return`<div id="${outputId}-wrap" style="margin:8px 12px">
 <button class="btn-ai-action" onclick="callAI('${pid}',AI_PROMPTS.${promptKey}.system,AI_PROMPTS.${promptKey}.user,'${outputId}')">
   <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></svg>
   ${label}
 </button>
 <div id="${outputId}" style="margin-top:6px"></div></div>`;
}


// ── AI Investigation Suggester ──
function invSuggestPanel(pid){
 return`<div id="inv-suggest-wrap" style="margin:8px 12px 4px">
  <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px">
   <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">AI Investigation Advisor</div>
   <button onclick="callInvSuggestAI('${pid}')" id="inv-suggest-btn" class="btn-ai-action">
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.22 4.22l2.12 2.12M17.66 17.66l2.12 2.12M2 12h3M19 12h3M4.22 19.78l2.12-2.12M17.66 6.34l2.12-2.12"/></svg>
    Suggest Next Labs
   </button>
  </div>
  <div id="inv-suggest-out"></div>
 </div>`;
}

async function callInvSuggestAI(pid){
 const p=getPatient(pid);if(!p)return;
 const btn=document.getElementById('inv-suggest-btn');
 const out=document.getElementById('inv-suggest-out');
 if(!out)return;

 // Disable button, show spinner
 if(btn){btn.disabled=true;btn.textContent='Analysing…';}
 out.innerHTML=`<div class="loader" style="padding:16px 0"><span class="spinner"></span>Reviewing patient workup…</div>`;

 const apiKey=DB.settings?.claudeKey||'';
 if(!apiKey){
  out.innerHTML=`<div style="padding:10px 0;color:var(--warning);font-size:13px">⚠ Settings mein Claude API Key daalo pehle.</div>`;
  if(btn){btn.disabled=false;btn.textContent='Suggest Next Labs';}
  return;
 }

 const context=buildPatientContext(p);

 try{
  const res=await fetch('https://api.anthropic.com/v1/messages',{
   method:'POST',
   headers:{'Content-Type':'application/json','x-api-key':apiKey,'anthropic-version':'2023-06-01','anthropic-dangerous-direct-browser-access':'true'},
   body:JSON.stringify({
    model:'claude-sonnet-4-20250514',
    max_tokens:1000,
    system:AI_PROMPTS.inv_suggest.system,
    messages:[{role:'user',content:context+'\n\n'+AI_PROMPTS.inv_suggest.user}]
   })
  });
  const data=await res.json();
  const text=data.content?.[0]?.text||'';
  _renderInvSuggestions(pid, text, out, btn);
 }catch(e){
  out.innerHTML=`<div style="padding:10px 0;color:var(--danger);font-size:13px">⚠ AI unavailable. Check internet/settings.</div>`;
  if(btn){btn.disabled=false;btn.textContent='Suggest Next Labs';}
 }
}

/** Parses AI response text, extracts [INVLIST:...] chips, and renders the interactive suggestion panel into `out` element. */
function _renderInvSuggestions(pid, text, out, btn){
 const p=getPatient(pid);
 if(btn){btn.disabled=false;btn.textContent='↻ Refresh';}

 // Parse [INVLIST: ...] from the AI response
 const invListMatch=text.match(/\[INVLIST:\s*([^\]]+)\]/i);
 const suggested=invListMatch
  ?invListMatch[1].split('|').map(s=>s.trim()).filter(Boolean)
  :[];

 // Strip the INVLIST line from display text
 const displayText=text.replace(/\[INVLIST:[^\]]*\]/gi,'').trim();

 // Get already-ordered / done investigations
 const alreadyPending=new Set((p.investigations||[]).filter(i=>i.status==='pending').map(i=>i.name));
 const alreadyDone=new Set((p.investigations||[]).filter(i=>i.status==='done').map(i=>i.name));

 // Build html
 let html=`<div style="background:linear-gradient(135deg,#071420,#0a1e2e);border:1px solid var(--primary)22;border-radius:var(--radius);padding:14px;margin-top:4px">`;

 // AI reasoning text
 html+=`<div style="font-size:12.5px;line-height:1.75;color:var(--text-dim);margin-bottom:${suggested.length?'12px':'0'}">${renderMd(displayText)}</div>`;

 if(suggested.length){
  // Suggestion chips
  html+=`<div style="border-top:1px solid var(--border);padding-top:10px;margin-bottom:10px">
   <div style="font-size:10px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Tap to order</div>
   <div style="display:flex;flex-wrap:wrap;gap:7px" id="inv-chips-${pid}">`;

  suggested.forEach(name=>{
   const isPending=alreadyPending.has(name);
   const isDone=alreadyDone.has(name);
   const state=isDone?'done':isPending?'pending':'new';
   const chipStyle={
    new:`background:var(--surface2);border:1.5px solid var(--primary)44;color:var(--text);cursor:pointer`,
    pending:`background:rgba(255,196,34,0.08);border:1.5px solid rgba(255,196,34,0.3);color:var(--warning);cursor:default`,
    done:`background:rgba(34,212,106,0.08);border:1.5px solid rgba(34,212,106,0.25);color:var(--success);cursor:default;opacity:0.7`,
   }[state];
   const icon=isDone?'✓ ':isPending?'⏳ ':'+ ';
   const onclick=state==='new'?`onclick="_orderSuggestedInv('${pid}','${esc(name)}',this)"`:'';
   html+=`<button id="chip-${_tplId(name)}" ${onclick}
    style="padding:7px 13px;border-radius:20px;font-size:12px;font-weight:700;font-family:var(--font-body);transition:all 0.15s;${chipStyle}">
    ${icon}${esc(name)}
   </button>`;
  });

  html+=`</div></div>`;

  // Order All button — only for "new" ones
  const newSuggestions=suggested.filter(n=>!alreadyPending.has(n)&&!alreadyDone.has(n));
  if(newSuggestions.length>1){
   html+=`<button class="btn btn-primary btn-full btn-sm"
    onclick="_orderAllSuggested('${pid}',${JSON.stringify(newSuggestions)})"
    style="font-size:13px">
    Order All ${newSuggestions.length} Suggested
   </button>`;
  }
 }

 html+=`</div>`;
 out.innerHTML=html;
}

/** Orders a single AI-suggested investigation, updates its chip to pending state without full re-render. */
function _orderSuggestedInv(pid, name, chipEl){
 const p=getPatient(pid);if(!p)return;
 // Guard: already pending?
 if((p.investigations||[]).some(i=>i.name===name&&i.status==='pending')){
  showToast('Already pending');return;
 }
 (p.investigations||=[]).push({id:uid(),name,orderedDate:today(),status:'pending',result:'',structuredData:null,resultDate:null});
 dbSave();
 // Update chip visually without full re-render
 if(chipEl){
  chipEl.style.background='rgba(255,196,34,0.08)';
  chipEl.style.borderColor='rgba(255,196,34,0.3)';
  chipEl.style.color='var(--warning)';
  chipEl.style.cursor='default';
  chipEl.textContent='⏳ '+name;
  chipEl.onclick=null;
 }
 // Update the "Order All" button
 const wrap=document.getElementById('inv-chips-'+pid);
 if(wrap){
  const stillNew=[...wrap.querySelectorAll('button')].filter(b=>b.textContent.trim().startsWith('+'));
  const orderAllBtn=wrap.parentElement?.nextElementSibling;
  if(orderAllBtn&&stillNew.length<=1){orderAllBtn.style.display='none';}
  if(orderAllBtn&&stillNew.length>1){orderAllBtn.textContent=`Order All ${stillNew.length} Suggested`;}
 }
 showToast(`✓ ${name} ordered`);
}

/** Batch-orders all new AI-suggested investigations in one dbSave() call, then navigates to Labs tab. */
function _orderAllSuggested(pid, names){
 const p=getPatient(pid);if(!p)return;
 let added=0;
 names.forEach(name=>{
  if(!(p.investigations||[]).some(i=>i.name===name&&i.status==='pending')){
   (p.investigations||=[]).push({id:uid(),name,orderedDate:today(),status:'pending',result:'',structuredData:null,resultDate:null});
   added++;
  }
 });
 dbSave();
 showToast(`✓ ${added} investigation${added!==1?'s':''} ordered`);
 // Refresh panel
 const out=document.getElementById('inv-suggest-out');
 const btn=document.getElementById('inv-suggest-btn');
 if(out&&btn){
  // Re-render chips with updated state
  const lastText=out.querySelector('.ai-box, div[style*="linear-gradient"]')?.innerText||'';
  if(lastText)_renderInvSuggestions(pid,out._lastText||lastText,out,btn);
 }
 // Navigate to inv tab to show newly ordered
 navigate('patient-detail',{id:pid,subTab:'investigations'});
}
// ════════════════════════════════════════════════

const DOSE_DRUGS = {

 // ════════════════ ANTIBIOTICS ════════════════

 'Amoxicillin-Clavulanate':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'1.2g q8h',hi:'1.2g q6h (severe)'},
         {route:'PO',std:'625mg q8h',hi:'1g BD (high-dose)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'10-30',dose:'IV 1.2g q12h / PO 625mg q12h',note:''},
         {gfr:'<10',dose:'IV 1.2g q24h / PO 625mg q24h',note:''}],
  notes:'Avoid in penicillin allergy. Monitor LFT on prolonged use. Do not use PO >875mg/dose.'},

 'Ampicillin-Sulbactam':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'1.5g (1g+0.5g) q6h',hi:'3g q6h (severe)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'15-29',dose:'1.5-3g q12h',note:''},
         {gfr:'5-14',dose:'1.5-3g q24h',note:''},
         {gfr:'HD',dose:'1.5g after each HD session',note:''}],
  notes:'Good for Acinetobacter (sulbactam component). Not effective against ESBL.'},

 'Piperacillin-Tazobactam':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'4.5g q8h',hi:'4.5g q6h (severe/Pseudomonas)'}],
  renal:[{gfr:'>40',dose:'4.5g q8h',note:''},
         {gfr:'20-40',dose:'4.5g q8h (3 doses/day max)',note:''},
         {gfr:'<20',dose:'4.5g q12h',note:''},
         {gfr:'HD',dose:'4.5g q12h + 2.25g after HD',note:''}],
  notes:'Extended infusion over 4h improves PK/PD for resistant organisms. Do not mix with aminoglycosides.'},

 'Cefuroxime':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'750mg q8h',hi:'1.5g q8h (severe)'},
         {route:'PO',std:'250-500mg BD'}],
  renal:[{gfr:'>20',dose:'Standard',note:''},
         {gfr:'10-20',dose:'750mg q12h IV',note:''},
         {gfr:'<10',dose:'750mg q24h IV',note:''},
         {gfr:'HD',dose:'750mg after each HD',note:''}],
  notes:'Good for CAP, UTI, skin infections. Not effective against MRSA or ESBL.'},

 'Ceftriaxone':{cat:'Antibiotic',basis:'none',
  doses:[{route:'IV/IM',std:'1-2g q24h',hi:'4g/day in 2 divided doses (meningitis/severe)'}],
  renal:[{gfr:'any',dose:'No adjustment needed',note:'Biliary excretion predominates'}],
  notes:'Do NOT mix with calcium-containing solutions (even in separate lines). Safe in renal failure.'},

 'Ceftazidime':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'1-2g q8h',hi:'2g q8h (Pseudomonas/severe)'}],
  renal:[{gfr:'>50',dose:'1-2g q8h',note:''},
         {gfr:'30-50',dose:'1g q12h',note:''},
         {gfr:'15-30',dose:'1g q24h',note:''},
         {gfr:'<15',dose:'500mg q24h',note:''},
         {gfr:'HD',dose:'1g after HD',note:''}],
  notes:'Anti-pseudomonal activity. Not active against MRSA or AmpC producers.'},

 'Cefoperazone-Sulbactam':{cat:'Antibiotic',basis:'hepatic',
  doses:[{route:'IV',std:'1.5g (1g+0.5g) q12h',hi:'3g q8-12h (MDR)'}],
  renal:[{gfr:'any',dose:'No renal adjustment (biliary excretion)',note:''},
         {gfr:'HD',dose:'Standard — not cleared by HD',note:''}],
  notes:'Good Acinetobacter coverage (sulbactam). Reduce cefoperazone in hepatic impairment. Monitor PT.'},

 'Cefepime':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'1-2g q12h',hi:'2g q8h (febrile neutropenia, Pseudomonas)'}],
  renal:[{gfr:'>60',dose:'2g q12h',note:''},
         {gfr:'30-60',dose:'2g q24h',note:''},
         {gfr:'11-29',dose:'1g q24h',note:''},
         {gfr:'<11',dose:'500mg q24h',note:''},
         {gfr:'HD',dose:'1g after HD (q24h on non-HD days)',note:''}],
  notes:'Extended spectrum cephalosporin. Good CNS penetration. Risk of neurotoxicity in renal failure.'},

 'Ertapenem':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV/IM',std:'1g q24h'}],
  renal:[{gfr:'>30',dose:'1g q24h',note:''},
         {gfr:'<30',dose:'500mg q24h',note:''},
         {gfr:'HD',dose:'500mg q24h — give after HD on HD days',note:''}],
  notes:'No Pseudomonas activity. Good for ESBL community-acquired infections. Once daily convenience.'},

 'Meropenem':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'1g q8h',hi:'2g q8h (CNS infection, severe sepsis)'}],
  renal:[{gfr:'>50',dose:'1-2g q8h',note:''},
         {gfr:'26-50',dose:'1g q12h',note:''},
         {gfr:'10-25',dose:'500mg q12h',note:''},
         {gfr:'<10',dose:'500mg q24h',note:''},
         {gfr:'HD',dose:'500mg q24h after HD',note:''}],
  notes:'DOC for ESBL/CRE. Extended infusion (3h) for resistant isolates. Do not mix with bicarbonate.'},

 'Imipenem-Cilastatin':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'500mg q6h',hi:'1g q8h (severe/CNS)'}],
  renal:[{gfr:'>70',dose:'500mg q6h',note:''},
         {gfr:'40-70',dose:'500mg q8h',note:''},
         {gfr:'20-40',dose:'250mg q8h',note:''},
         {gfr:'<20',dose:'250mg q12h',note:''},
         {gfr:'HD',dose:'250mg q12h after HD',note:''}],
  notes:'Broadest spectrum. Seizure risk at high doses/renal failure. Avoid monotherapy for Pseudomonas.'},

 'Vancomycin':{cat:'Antibiotic',basis:'weight+renal',
  doses:[{route:'IV',std:'15-20 mg/kg q12h',hi:'25-30 mg/kg loading dose for severe MRSA sepsis'},
         {route:'PO',std:'125-500mg q6h (C.diff only — NOT absorbed)'}],
  renal:[{gfr:'>50',dose:'15-20 mg/kg q12h',note:''},
         {gfr:'30-50',dose:'15-20 mg/kg q24h',note:'Monitor levels'},
         {gfr:'<30',dose:'Load 15-20 mg/kg, then by levels (q48-72h)',note:''},
         {gfr:'HD',dose:'25 mg/kg load, redose when level <15',note:'Not significantly dialysed'}],
  notes:'Target AUC/MIC 400-600. Trough 15-20 µg/mL. Infuse over ≥1h (avoid Red Man Syndrome). Nephrotoxic — avoid with other nephrotoxins.'},

 'Teicoplanin':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV/IM',std:'Loading: 6 mg/kg q12h x3 doses. Maintenance: 6 mg/kg q24h',hi:'12 mg/kg loading for severe/osteoarticular infection'}],
  renal:[{gfr:'>60',dose:'Standard',note:''},
         {gfr:'30-60',dose:'6 mg/kg q48h (from day 4)',note:''},
         {gfr:'<30',dose:'6 mg/kg q72h (from day 4)',note:''},
         {gfr:'HD',dose:'6 mg/kg q96h',note:''}],
  notes:'Once daily after loading. More convenient than vancomycin. Target trough >15 mg/L (>20 for bone/endocarditis).'},

 'Linezolid':{cat:'Antibiotic',basis:'none',
  doses:[{route:'IV',std:'600mg q12h'},
         {route:'PO',std:'600mg q12h (100% bioavailability)'}],
  renal:[{gfr:'any',dose:'No dose adjustment needed',note:'Metabolites accumulate in ESRD but not clinically significant'}],
  notes:'Bacteriostatic for Enterococcus, bactericidal for Staph. Max 28 days (thrombocytopenia, serotonin syndrome). MAOI properties — avoid tyramine-rich foods.'},

 'Daptomycin':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'4-6 mg/kg q24h (skin). 8-10 mg/kg q24h (bacteremia/endocarditis)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'4-6 mg/kg q48h',note:''},
         {gfr:'HD',dose:'4-6 mg/kg q48h — give after HD',note:''}],
  notes:'Inactivated by pulmonary surfactant — DO NOT use for pneumonia. Monitor CPK weekly (myopathy). Not for Gram-negative organisms.'},

 'Colistin':{cat:'Antibiotic',basis:'weight+renal',
  doses:[{route:'IV',std:'Loading: 9 MIU IV (all patients). Maintenance: CrCl>50: 4.5 MIU q12h; CrCl 30-50: 4.5 MIU q18h'}],
  renal:[{gfr:'>80',dose:'4.5 MIU q12h',note:''},
         {gfr:'50-79',dose:'4.5 MIU q12h',note:''},
         {gfr:'30-49',dose:'4.5 MIU q18h',note:''},
         {gfr:'<30',dose:'4.5 MIU q24h',note:''},
         {gfr:'HD',dose:'4.5 MIU after each HD',note:'NEPHROTOXIC — monitor SCr daily'}],
  notes:'Last resort for XDR Gram-negatives. Always give loading dose irrespective of renal function. Nephrotoxic and neurotoxic. Nebulised colistin for VAP adjunct.'},

 'Tigecycline':{cat:'Antibiotic',basis:'hepatic',
  doses:[{route:'IV',std:'Loading: 100mg. Maintenance: 50mg q12h',hi:'100mg q12h for HAP/VAP'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Bacteriostatic. Higher mortality in VAP/BSI — use only when no alternatives. Reduce maintenance by 50% in severe hepatic impairment.'},

 'Metronidazole':{cat:'Antibiotic',basis:'hepatic',
  doses:[{route:'IV',std:'500mg q8h',hi:'500mg q6h'},
         {route:'PO',std:'400mg TDS'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Reduce in severe hepatic impairment. Avoid alcohol (Antabuse effect). DOC for C.diff (PO), anaerobic infections, amoebiasis, giardiasis.'},

 'Azithromycin':{cat:'Antibiotic',basis:'none',
  doses:[{route:'IV',std:'500mg q24h x2-5 days then switch PO'},
         {route:'PO',std:'500mg OD x3-5 days'}],
  renal:[{gfr:'any',dose:'No adjustment needed',note:''}],
  notes:'QT prolongation risk — avoid with other QT drugs. Good atypical coverage. Hepatic failure: caution.'},

 'Doxycycline':{cat:'Antibiotic',basis:'none',
  doses:[{route:'PO',std:'100mg BD',hi:'Loading: 200mg OD or 100mg BD x1 day'},
         {route:'IV',std:'100mg q12h'}],
  renal:[{gfr:'any',dose:'No renal dose adjustment',note:'Safe in renal failure (faecal excretion)'}],
  notes:'Avoid with milk/antacids/iron (chelation). Photosensitivity. Useful for scrub typhus, brucellosis, LRTI, RMSF.'},

 'Ciprofloxacin':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'400mg q12h',hi:'400mg q8h (severe)'},
         {route:'PO',std:'500mg BD',hi:'750mg BD (severe/bone)'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'30-50',dose:'IV 400mg q12h / PO 500mg BD',note:''},
         {gfr:'<30',dose:'IV 200-400mg q18-24h / PO 250-500mg BD',note:''},
         {gfr:'HD',dose:'250-500mg q24h after HD',note:''}],
  notes:'QT prolongation. Tendinopathy risk. Avoid in children. Good for UTI, GI infections, Salmonella, anthrax. Resistance increasing in India.'},

 'Levofloxacin':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV/PO',std:'500mg OD',hi:'750mg OD (severe CAP, complicated UTI, anthrax)'}],
  renal:[{gfr:'>50',dose:'750mg OD',note:''},
         {gfr:'20-49',dose:'750mg loading, then 500mg q24h',note:''},
         {gfr:'10-19',dose:'750mg loading, then 250mg q24h',note:''},
         {gfr:'HD/CAPD',dose:'500mg loading, then 250mg q48h',note:''}],
  notes:'100% oral bioavailability — IV to PO switch 1:1. QT prolongation, glucose dysregulation. Good for CAP, ATT (MDR-TB), typhoid.'},

 'Clindamycin':{cat:'Antibiotic',basis:'hepatic',
  doses:[{route:'IV',std:'600mg q8h',hi:'900mg q8h (severe)'},
         {route:'PO',std:'300-450mg q6-8h'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Good anaerobic and Staph/Strep coverage. C.diff risk. Reduce in severe hepatic failure. Good for MRSA soft tissue infections.'},

 'Gentamicin':{cat:'Antibiotic',basis:'weight+renal',
  doses:[{route:'IV',std:'Once-daily: 5-7 mg/kg q24h. TDD regimen: 1.5 mg/kg q8h',hi:'Adjust by levels'}],
  renal:[{gfr:'>80',dose:'5-7 mg/kg q24h',note:''},
         {gfr:'50-80',dose:'5-7 mg/kg q36h',note:''},
         {gfr:'30-50',dose:'5-7 mg/kg q48h',note:''},
         {gfr:'<30',dose:'Based on levels (Cp<1 before next dose)',note:''},
         {gfr:'HD',dose:'2 mg/kg after each HD, check levels',note:''}],
  notes:'Once-daily dosing preferred (less nephrotoxic, equally effective). Ototoxic — avoid prolonged use. Monitor trough <1 µg/mL.'},

 'Amikacin':{cat:'Antibiotic',basis:'weight+renal',
  doses:[{route:'IV',std:'15-20 mg/kg OD',hi:'25 mg/kg OD (MDR-TB, severe MDR-GNB)'}],
  renal:[{gfr:'>60',dose:'15-20 mg/kg q24h',note:''},
         {gfr:'40-60',dose:'15 mg/kg q36h',note:''},
         {gfr:'20-40',dose:'15 mg/kg q48h',note:''},
         {gfr:'<20',dose:'Based on levels',note:''},
         {gfr:'HD',dose:'7.5 mg/kg after each HD',note:''}],
  notes:'Reserve for resistant GNB. More active than gentamicin against ESBL/MDR. Monitor renal and hearing. Target Cmax/MIC ≥8-10.'},

 'Trimethoprim-Sulfamethoxazole':{cat:'Antibiotic',basis:'renal',
  doses:[{route:'IV',std:'10-15 mg/kg/day TMP component in 3-4 divided doses (PCP)'},
         {route:'PO',std:'1 DS tab (160/800mg) BD (UTI/Nocardia/PCP prophylaxis)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'15-30',dose:'50% of standard dose',note:''},
         {gfr:'<15',dose:'Avoid if possible',note:'Avoid in severe renal failure'}],
  notes:'DOC for PCP (high dose IV). Hyperkalaemia (amiloride-like). Rash, Steven-Johnson risk. Avoid in G6PD deficiency at high doses.'},

 'Fluconazole':{cat:'Antifungal',basis:'renal',
  doses:[{route:'IV',std:'Loading: 800mg (12mg/kg). Maintenance: 400mg (6mg/kg) OD'},
         {route:'PO',std:'150mg single dose (vaginal candida). 200-400mg OD (systemic)'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'<50',dose:'50% of normal dose after loading',note:''},
         {gfr:'HD',dose:'100% dose after each HD session',note:''}],
  notes:'DOC for Candida (non-krusei, non-glabrata). Check species sensitivity. CYP2C9/3A4 inhibitor — many drug interactions.'},

 'Voriconazole':{cat:'Antifungal',basis:'hepatic',
  doses:[{route:'IV',std:'Loading: 6 mg/kg q12h x2 doses. Maintenance: 4 mg/kg q12h'},
         {route:'PO',std:'Loading: 400mg q12h x2 doses. Maintenance: 200mg q12h'}],
  renal:[{gfr:'>50',dose:'Standard IV',note:''},
         {gfr:'<50',dose:'Switch to PO (IV vehicle SBECD accumulates)',note:'PO bioavailability 96% — switch preferred'}],
  notes:'DOC for Aspergillus. Visual disturbances (fluoropsia). Monitor LFT. CYP2C19 polymorphisms affect levels — TDM useful. Photosensitivity.'},

 'Amphotericin B (conventional)':{cat:'Antifungal',basis:'renal',
  doses:[{route:'IV',std:'0.25 mg/kg OD initially, increase to 0.5-1 mg/kg OD over 2-4 days',hi:'1 mg/kg OD for life-threatening'}],
  renal:[{gfr:'any',dose:'Reduce dose or increase interval if SCr doubles',note:'Nephrotoxic — monitor daily SCr, K+, Mg2+'}],
  notes:'Pre-medicate: paracetamol + hydrocortisone + antihistamine. Aggressive electrolyte replacement. Liposomal form (3-5 mg/kg) less nephrotoxic — use in renal impairment.'},

 // ════════════════ CARDIAC ════════════════

 'Digoxin':{cat:'Cardiac',basis:'weight+renal',
  doses:[{route:'IV',std:'Digitalisation: 0.5mg then 0.25mg q6h (max 1mg). Maintenance: 0.125-0.25mg/day'},
         {route:'PO',std:'Maintenance: 0.0625-0.25mg OD'}],
  renal:[{gfr:'>50',dose:'0.125-0.25mg OD',note:''},
         {gfr:'10-50',dose:'0.0625-0.125mg OD',note:'Monitor levels q3-6 months'},
         {gfr:'<10',dose:'0.0625mg q48h',note:'High toxicity risk'},
         {gfr:'HD',dose:'Avoid or 0.0625mg post-HD',note:'Not removed by dialysis'}],
  notes:'Therapeutic range 0.5-2 ng/mL. Toxicity: N&V, yellow vision, arrhythmias. Hypokalaemia increases toxicity. Check levels 6-12h post-dose.'},

 'Amiodarone':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'IV',std:'Load: 300mg over 1h, then 900mg over 23h. Oral load: 200mg TDS x1wk, then BD x1wk, then OD'},
         {route:'PO',std:'Maintenance: 100-200mg OD'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Extremely long half-life (40-55 days). Monitor TFT, LFT, CXR every 6 months. Pulmonary toxicity, photosensitivity, corneal deposits, blue-grey discolouration.'},

 'Metoprolol':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'IV',std:'2.5-5mg q5min (max 15mg) — ACS/rate control'},
         {route:'PO',std:'25-200mg BD (succinate — OD). 50-200mg BD (tartrate)'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Reduce dose in severe hepatic impairment. Avoid in acute decompensated HF. Start low in HFrEF. Beta-1 selective.'},

 'Carvedilol':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'PO',std:'HF: Start 3.125mg BD, double every 2 weeks to max 25mg BD (≤85kg) or 50mg BD (>85kg)'},
         {route:'PO',std:'HTN: 12.5-25mg BD'}],
  renal:[{gfr:'any',dose:'No renal adjustment needed',note:''}],
  notes:'Non-selective BB + alpha-1 blocker. Reduce in severe hepatic impairment. Take with food. May mask hypoglycemia.'},

 'Bisoprolol':{cat:'Cardiac',basis:'renal',
  doses:[{route:'PO',std:'HF: Start 1.25mg OD, titrate to 10mg OD. HTN: 5-10mg OD'}],
  renal:[{gfr:'>20',dose:'Standard',note:''},
         {gfr:'<20',dose:'Max 10mg OD',note:''}],
  notes:'Most cardioselective beta-blocker. Once daily dosing. Preferred in HFrEF.'},

 'Ramipril':{cat:'Cardiac',basis:'renal',
  doses:[{route:'PO',std:'HF/post-MI: Start 1.25-2.5mg BD, titrate to 5mg BD. HTN: 2.5-10mg OD'}],
  renal:[{gfr:'>60',dose:'Standard',note:''},
         {gfr:'30-60',dose:'Start 1.25mg OD, max 5mg OD',note:''},
         {gfr:'<30',dose:'Start 1.25mg OD, max 5mg OD — monitor K+ and SCr',note:''}],
  notes:'Contraindicated in bilateral RAS, pregnancy. Monitor K+, SCr. Cough in 15-20% — switch to ARB. Reduces mortality in HFrEF and high CV risk.'},

 'Enalapril':{cat:'Cardiac',basis:'renal',
  doses:[{route:'PO',std:'HF: 2.5-20mg BD. HTN: 5-40mg OD or BD'},
         {route:'IV',std:'Enalaprilat: 1.25mg q6h (hypertensive urgency)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'Start 2.5mg OD, max 40mg/day',note:''}],
  notes:'ACEi — similar to ramipril. IV enalaprilat useful in hypertensive emergencies.'},

 'Telmisartan':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'PO',std:'40-80mg OD'}],
  renal:[{gfr:'any',dose:'No dose adjustment (biliary excretion)',note:'Use cautiously in severe renal impairment'}],
  notes:'Longest half-life ARB (24h). PPAR-gamma agonist activity may benefit metabolic syndrome. Contraindicated in pregnancy and bilateral RAS.'},

 'Amlodipine':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'PO',std:'5mg OD, increase to 10mg OD after 2 weeks if needed'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Reduce in severe hepatic impairment. Peripheral oedema dose-dependent. Safe in HFpEF and renal failure. Grapefruit juice increases levels.'},

 'Furosemide':{cat:'Cardiac',basis:'renal',
  doses:[{route:'IV',std:'20-40mg slow IV (<4mg/min)',hi:'80-200mg in resistant oedema. Infusion: 5-40mg/hr'},
         {route:'PO',std:'20-80mg OD or BD'}],
  renal:[{gfr:'>50',dose:'20-80mg standard',note:''},
         {gfr:'10-50',dose:'80-160mg (higher doses needed for tubular secretion)',note:''},
         {gfr:'<10',dose:'200-1000mg/day divided doses',note:'Massive doses may be needed'}],
  notes:'Inject slowly (<4mg/min) to avoid ototoxicity. Monitor K+, creatinine. Thiazide combination for resistant oedema.'},

 'Spironolactone':{cat:'Cardiac',basis:'renal',
  doses:[{route:'PO',std:'HF: 25-50mg OD. Hyperaldosteronism: 100-400mg OD. Ascites: 100-400mg OD'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'30-50',dose:'Use cautiously, start low',note:'Hyperkalaemia risk'},
         {gfr:'<30',dose:'Avoid or use with extreme caution',note:'High hyperkalaemia risk'}],
  notes:'Hyperkalaemia — monitor K+ closely with ACEi/ARB. Gynaecomastia in males. Reduces mortality in HFrEF (RALES trial).'},

 'Nitroglycerin':{cat:'Cardiac',basis:'none',
  doses:[{route:'IV',std:'Start 5-10 mcg/min, titrate by 5-10 mcg/min q5-10min to effect (max 200 mcg/min)'},
         {route:'SL',std:'0.4mg (1 tablet or 1 spray) q5min x3 doses (ACS)'},
         {route:'Topical',std:'2% ointment 0.5-2 inches q6-8h (angina prophylaxis)'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Adsorbed by PVC tubing — use glass syringe/non-PVC tubing. Tolerance develops in 24h (nitrate-free interval). Avoid in RV infarction, hypotension, sildenafil use.'},

 'Labetalol':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'IV',std:'Bolus: 20mg, repeat 40-80mg q10min (max 300mg). Infusion: 1-2 mg/min'},
         {route:'PO',std:'100-400mg BD'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Combined alpha + beta blocker. Drug of choice for hypertensive emergency in pregnancy (pre-eclampsia). Avoid in decompensated HF and bronchospasm.'},

 'Hydralazine':{cat:'Cardiac',basis:'renal',
  doses:[{route:'IV',std:'5-10mg q20min (max 20mg per episode) — hypertensive emergency'},
         {route:'PO',std:'25-75mg QID'}],
  renal:[{gfr:'>50',dose:'q8h',note:''},
         {gfr:'10-50',dose:'q8-16h',note:''},
         {gfr:'<10',dose:'q16-24h',note:''}],
  notes:'Drug of choice for hypertensive emergency in pregnancy (alternative to labetalol). Drug-induced lupus with long-term high doses.'},

 'Diltiazem':{cat:'Cardiac',basis:'hepatic',
  doses:[{route:'IV',std:'Bolus: 0.25 mg/kg over 2min; repeat 0.35 mg/kg if needed. Infusion: 5-15mg/hr'},
         {route:'PO',std:'SR: 120-360mg OD. Immediate release: 60-120mg TDS'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Rate control in AF/flutter. Reduce dose in hepatic impairment. Avoid in HFrEF, WPW, sick sinus syndrome without pacemaker.'},

 'Adenosine':{cat:'Cardiac',basis:'none',
  doses:[{route:'IV',std:'6mg rapid bolus, flush. If no effect: 12mg rapid bolus; repeat 12mg once more if needed'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'Half-life 10 seconds. Bronchoconstriction — use with caution in asthma/COPD. Warn patient of chest tightness/flushing. Theophylline blocks effect. Central line preferred.'},

 // ════════════════ ANTICOAGULANTS ════════════════

 'Heparin (UFH)':{cat:'Anticoagulant',basis:'weight',
  doses:[{route:'IV',std:'Bolus: 80 U/kg (max 5000U). Infusion: 18 U/kg/hr (max 1600 U/hr)'},
         {route:'SC',std:'Prophylaxis: 5000U q8-12h'}],
  renal:[{gfr:'any',dose:'No dose adjustment — monitor aPTT',note:''}],
  notes:'Target aPTT 60-100s (1.5-2.5x control). Monitor platelets q2-3 days (HIT risk Day 4-14). Antidote: Protamine 1mg per 100U heparin given in last 2-3h.'},

 'Enoxaparin':{cat:'Anticoagulant',basis:'weight+renal',
  doses:[{route:'SC',std:'Treatment: 1 mg/kg q12h. Prophylaxis: 40mg OD'},
         {route:'SC',std:'ACS (STEMI/NSTEMI): 1 mg/kg q12h (+ 30mg IV bolus for STEMI <75y)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'Treatment: 1 mg/kg q24h. Prophylaxis: 20mg OD',note:'Anti-Xa monitoring recommended'},
         {gfr:'HD',dose:'UFH preferred',note:''}],
  notes:'Anti-Xa monitoring in obesity (>150kg), pregnancy, extremes of weight, renal impairment. Target anti-Xa 0.5-1.0 IU/mL (q12h dosing).'},

 'Fondaparinux':{cat:'Anticoagulant',basis:'renal',
  doses:[{route:'SC',std:'Prophylaxis: 2.5mg OD. Treatment (VTE): 5mg OD (<50kg), 7.5mg OD (50-100kg), 10mg OD (>100kg)'},
         {route:'SC',std:'ACS (NSTEMI): 2.5mg OD'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'30-50',dose:'Use with caution',note:''},
         {gfr:'<30',dose:'Contraindicated',note:'Renally cleared — accumulation risk'}],
  notes:'No HIT risk. No antidote. Cannot be monitored by aPTT (anti-Xa needed). DOC for NSTEMI (OASIS-5 trial — less bleeding vs enoxaparin).'},

 'Warfarin':{cat:'Anticoagulant',basis:'weight',
  doses:[{route:'PO',std:'5mg OD initially (reduce to 2-3mg OD if elderly/malnourished/liver disease)'}],
  renal:[{gfr:'any',dose:'No dose adjustment — monitor INR',note:''}],
  notes:'Target INR 2-3 (AF, DVT/PE); 2.5-3.5 (mechanical heart valves). CYP2C9 metabolised — many interactions. Antidote: Vitamin K (slow) or 4F-PCC (urgent). Stop 5 days before procedures.'},

 'Rivaroxaban':{cat:'Anticoagulant',basis:'renal',
  doses:[{route:'PO',std:'VTE treatment: 15mg BD x21d, then 20mg OD. AF: 20mg OD with evening meal'},
         {route:'PO',std:'VTE prophylaxis (surgery): 10mg OD'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'30-50',dose:'Use caution (20→15mg OD for AF)',note:''},
         {gfr:'15-30',dose:'AF: 15mg OD. Avoid for VTE treatment',note:''},
         {gfr:'<15',dose:'Avoid',note:''}],
  notes:'Take with food (improves absorption). Antidote: Andexanet alfa (limited availability). No routine monitoring. Avoid in severe hepatic impairment.'},

 'Apixaban':{cat:'Anticoagulant',basis:'renal',
  doses:[{route:'PO',std:'VTE treatment: 10mg BD x7d, then 5mg BD. AF: 5mg BD (reduce to 2.5mg BD if ≥2: age≥80, wt≤60kg, SCr≥1.5mg/dL)'}],
  renal:[{gfr:'>25',dose:'Standard',note:''},
         {gfr:'<25',dose:'Avoid',note:''}],
  notes:'Least renal clearance among DOACs (27%). Most favourable bleeding profile (ARISTOTLE). Antidote: Andexanet alfa. Avoid with strong CYP3A4/P-gp inhibitors.'},

 // ════════════════ VASOPRESSORS / ICU ════════════════

 'Noradrenaline (Norepinephrine)':{cat:'Vasopressor',basis:'weight',
  doses:[{route:'IV infusion',std:'Start 0.01-0.1 mcg/kg/min. Titrate to MAP ≥65 mmHg',hi:'Up to 1-3 mcg/kg/min in refractory shock'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'First-line vasopressor in septic shock (Surviving Sepsis). Requires central line. Extravasation causes necrosis — use phentolamine locally if extravasted. Peripheral short-term acceptable in emergency.'},

 'Adrenaline (Epinephrine)':{cat:'Vasopressor',basis:'weight',
  doses:[{route:'IV bolus',std:'Cardiac arrest: 1mg (10mL of 1:10,000) q3-5min'},
         {route:'IV infusion',std:'Anaphylaxis/refractory shock: 0.05-0.5 mcg/kg/min'},
         {route:'IM',std:'Anaphylaxis: 0.5mg (0.5mL of 1:1000) IM lateral thigh — repeat q5-15min'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'DOC for anaphylaxis (IM). In cardiogenic shock: increases cardiac output but also SVR. Lactic acidosis at high doses (beta-2 mediated).'},

 'Dopamine':{cat:'Vasopressor',basis:'weight',
  doses:[{route:'IV infusion',std:'Low: 2-5 mcg/kg/min (dopaminergic — splanchnic). Mid: 5-10 mcg/kg/min (beta-1 — inotropic). High: 10-20 mcg/kg/min (alpha-1 — vasopressor)'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'NOT superior to noradrenaline for septic shock (increased arrhythmias). "Renal dose" dopamine NOT recommended. Second-line after noradrenaline. Tachyarrhythmias common.'},

 'Dobutamine':{cat:'Vasopressor',basis:'weight',
  doses:[{route:'IV infusion',std:'2-20 mcg/kg/min, titrate to cardiac output/clinical response'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Pure inotrope (beta-1 dominant). Used in cardiogenic shock, acute decompensated HF. Increases HR — arrhythmogenic. Tolerance develops after 72h.'},

 'Vasopressin':{cat:'Vasopressor',basis:'none',
  doses:[{route:'IV infusion',std:'Septic shock: Fixed dose 0.03-0.04 U/min (adjunct to noradrenaline — not titrated)'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Add as second vasopressor to spare noradrenaline. Higher doses (>0.04 U/min) associated with cardiac ischaemia. Can reduce noradrenaline requirements by ~25%.'},

 // ════════════════ ANALGESICS / SEDATION ════════════════

 'Paracetamol':{cat:'Analgesic',basis:'hepatic',
  doses:[{route:'IV',std:'1g q6-8h (max 4g/day; 3g/day in elderly/low weight)'},
         {route:'PO',std:'500-1000mg q4-6h (max 4g/day)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'q8h dosing (max 3g/day)',note:''}],
  notes:'Avoid/reduce in hepatic impairment, chronic alcohol use, malnutrition. Antidote: N-Acetylcysteine. IV no faster than paracetamol PO in terms of effect onset.'},

 'Morphine':{cat:'Analgesic',basis:'renal+hepatic',
  doses:[{route:'IV',std:'2-5mg q4h, titrate. Patient PCA: 1mg bolus, 5min lockout'},
         {route:'SC',std:'5-10mg q4h'},
         {route:'PO',std:'10-30mg IR q4h'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'10-50',dose:'Reduce by 25-50%, q6h',note:'M6G active metabolite accumulates'},
         {gfr:'<10',dose:'Avoid — use fentanyl or hydromorphone',note:'Severe CNS/respiratory depression risk'}],
  notes:'Start low, titrate slow. Naloxone 0.4mg IV for reversal. Caution in elderly, COPD, raised ICP.'},

 'Tramadol':{cat:'Analgesic',basis:'renal+hepatic',
  doses:[{route:'IV/IM',std:'50-100mg q6h (max 400mg/day)'},
         {route:'PO',std:'50-100mg q6h (max 400mg/day)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'50mg q12h, max 200mg/day',note:''},
         {gfr:'HD',dose:'50mg q12h after HD',note:''}],
  notes:'Lowers seizure threshold. Serotonin syndrome with SSRIs/SNRIs. Avoid in epilepsy. Reduce in severe hepatic impairment.'},

 'Fentanyl':{cat:'Analgesic',basis:'weight',
  doses:[{route:'IV bolus',std:'25-100 mcg q1-2h PRN (0.5-1 mcg/kg)'},
         {route:'IV infusion',std:'25-200 mcg/hr ICU sedation/analgesia'},
         {route:'Transdermal',std:'25 mcg/hr patch q72h (opioid-tolerant only)'}],
  renal:[{gfr:'any',dose:'No active metabolites — safe in renal failure',note:'Preferred opioid in CKD/ESRD'}],
  notes:'100x more potent than morphine. Safe in renal failure (no active metabolites). Rigid chest syndrome at high IV doses. Preferred in haemodynamically unstable patients.'},

 'Midazolam':{cat:'Sedation',basis:'hepatic',
  doses:[{route:'IV',std:'Procedural sedation: 1-2.5mg slow IV, titrate. ICU infusion: 0.02-0.1 mg/kg/hr'},
         {route:'IM/Buccal',std:'Status epilepticus: 0.2 mg/kg (max 10mg)'}],
  renal:[{gfr:'any',dose:'No dose adjustment. Active metabolite 1-OH midazolam accumulates in ESRD',note:''}],
  notes:'Paradoxical agitation in 5-10% (especially elderly). Flumazenil antidote (0.2mg IV). Short-acting benzodiazepine. Prolonged sedation in liver failure.'},

 'Ketamine':{cat:'Sedation',basis:'none',
  doses:[{route:'IV',std:'Procedural: 1-2 mg/kg IV over 1-2min. Dissociative: 0.5-1 mg/kg. Analgesic: 0.1-0.5 mg/kg'},
         {route:'IM',std:'4-5 mg/kg IM for procedural sedation'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Maintains airway reflexes and haemodynamics. Bronchodilator — useful in severe asthma. Increases BP, HR, ICP — avoid in raised ICP/uncontrolled hypertension. Emergence reactions (give midazolam 0.03 mg/kg IV concurrently). Laryngospasm rare.'},

 'Propofol':{cat:'Sedation',basis:'hepatic',
  doses:[{route:'IV',std:'Induction: 1-2 mg/kg. ICU sedation: 5-50 mcg/kg/min (0.3-3 mg/kg/hr)'},
         {route:'IV',std:'Procedural: 0.5-1 mg/kg boluses, titrate'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Propofol infusion syndrome at doses >5 mg/kg/hr for >48h (metabolic acidosis, rhabdomyolysis). Contains egg/soy lipids — caution in allergies. Maximum 4 mg/kg/hr for ICU sedation. Strict aseptic technique.'},

 'Lorazepam':{cat:'Sedation',basis:'hepatic',
  doses:[{route:'IV',std:'Anxiety/sedation: 1-4mg q6-8h. Status epilepticus: 0.1 mg/kg (max 4mg) IV'},
         {route:'PO/IM',std:'0.5-2mg BD-TDS'}],
  renal:[{gfr:'any',dose:'No renal adjustment (glucuronidation)',note:''}],
  notes:'Preferred benzodiazepine in liver disease (direct glucuronidation, no active metabolites). Flumazenil reversal. Vehicle propylene glycol may accumulate in prolonged high-dose IV use.'},

 // ════════════════ RESPIRATORY ════════════════

 'Salbutamol (Albuterol)':{cat:'Respiratory',basis:'none',
  doses:[{route:'NEB',std:'2.5mg (0.5mL of 0.5%) in 2.5mL NS q4-6h. Severe: q20min x3'},
         {route:'MDI',std:'2-4 puffs (100-200 mcg) q4-6h'},
         {route:'IV',std:'250 mcg/500mL NS infusion 3-20 mcg/min (life-threatening asthma)'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'Short-acting beta-2 agonist. Tachycardia, hypokalaemia at high doses. IV route rarely needed (HDU/ICU). MDI + spacer as effective as nebuliser in acute asthma.'},

 'Ipratropium':{cat:'Respiratory',basis:'none',
  doses:[{route:'NEB',std:'500 mcg q6-8h. Acute: q4-6h (combine with salbutamol)'},
         {route:'MDI',std:'40-80 mcg (2-4 puffs) QID'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'Anticholinergic. Additive effect with salbutamol in acute severe asthma/COPD. Caution in narrow-angle glaucoma (avoid nebulised form near eyes).'},

 'Aminophylline':{cat:'Respiratory',basis:'weight',
  doses:[{route:'IV',std:'Loading: 5 mg/kg over 20-30min (omit if on theophylline). Infusion: 0.5 mg/kg/hr'},
         {route:'PO',std:'Theophylline SR 200-400mg BD'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Narrow therapeutic index (target 10-20 mg/L). Toxicity: seizures, arrhythmias, vomiting. Many drug interactions (CYP1A2). Reduce in severe hepatic disease, CCF, elderly. Check levels.'},

 'Prednisolone':{cat:'Respiratory',basis:'none',
  doses:[{route:'PO',std:'Acute asthma/COPD: 40mg OD x5-7 days. Inflammatory conditions: 0.5-1 mg/kg/day'},
         {route:'PO',std:'Maintenance: 5-20mg OD'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Glucose monitoring in diabetics. Gastric protection (PPI) recommended. Taper if >3 weeks. Adrenal suppression risk. TB screening before starting if high risk.'},

 'Dexamethasone':{cat:'Respiratory',basis:'none',
  doses:[{route:'IV/PO',std:'Cerebral oedema: 10mg loading then 4mg q6h. ARDS/COVID: 6mg OD x10 days. Croup: 0.15-0.6 mg/kg IM/PO single dose'},
         {route:'IV',std:'Antiemetic: 8mg. Pre-intubation: 0.5 mg/kg'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'6-7x more potent than prednisolone. No mineralocorticoid activity. DOC for meningitis (0.15 mg/kg q6h x4 days started before/with antibiotics). Not for septic shock (unless adrenal insufficiency suspected).'},

 'Methylprednisolone':{cat:'Respiratory',basis:'none',
  doses:[{route:'IV',std:'Asthma: 40-125mg q6h. Spinal cord injury: 30 mg/kg bolus then 5.4 mg/kg/hr x23h. Pulse: 1g OD x3 days (SLE/vasculitis)'},
         {route:'PO',std:'4-48mg/day in divided doses'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'5x more potent than prednisolone. Minimal mineralocorticoid activity. Pulse therapy: hyperglycaemia, psychosis, arrhythmia risk.'},

 // ════════════════ NEUROLOGY ════════════════

 'Phenytoin':{cat:'Neurology',basis:'weight',
  doses:[{route:'IV',std:'Loading: 15-20 mg/kg (max 50 mg/min). Maintenance: 100mg TDS (or 5-7 mg/kg/day)'},
         {route:'PO',std:'100-300mg OD-TDS (highly variable)'}],
  renal:[{gfr:'any',dose:'Dose unchanged but free phenytoin increases in CKD',note:'Monitor free levels in renal failure'}],
  notes:'Infuse max 50 mg/min (hypotension, arrhythmia). Purple glove syndrome with IV. Many drug interactions (CYP inducer). Narrow therapeutic index (10-20 mg/L total; 1-2 mg/L free). Saturable kinetics — small dose changes cause large level changes.'},

 'Levetiracetam':{cat:'Neurology',basis:'renal',
  doses:[{route:'IV',std:'Loading: 1000-3000mg over 15min. Maintenance: 500-1500mg BD'},
         {route:'PO',std:'250-1500mg BD'}],
  renal:[{gfr:'>80',dose:'500-1500mg BD',note:''},
         {gfr:'50-80',dose:'500-1000mg BD',note:''},
         {gfr:'30-50',dose:'250-750mg BD',note:''},
         {gfr:'<30',dose:'250-500mg BD',note:''},
         {gfr:'HD',dose:'500-1000mg OD + 250-500mg supplement post-HD',note:''}],
  notes:'Drug of choice for acute seizures (no significant drug interactions, no liver metabolism). Behavioural side effects (irritability). Safe in liver disease.'},

 'Valproate':{cat:'Neurology',basis:'hepatic',
  doses:[{route:'IV',std:'Loading: 25-40 mg/kg over 5-10min. Maintenance: 15-30 mg/kg/day in divided doses (BID-QID)'},
         {route:'PO',std:'500-2000mg/day in 2-3 divided doses'}],
  renal:[{gfr:'any',dose:'No dose adjustment, but free fraction increases in renal failure',note:'Monitor free levels'}],
  notes:'Broad-spectrum AED. Hepatotoxicity (monitor LFT). CONTRAINDICATED in mitochondrial disease, liver failure. Thrombocytopenia. Teratogenic — avoid in women of childbearing age. Target 50-100 mg/L.'},

 'Haloperidol':{cat:'Neurology',basis:'hepatic',
  doses:[{route:'IV/IM',std:'Acute agitation: 2.5-5mg (elderly: 0.5-1mg), repeat q30min if needed'},
         {route:'PO',std:'2-20mg/day in 2-3 divided doses'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'QT prolongation — baseline ECG, avoid other QT drugs. EPS (dystonia, akathisia) — treat with benztropine 1-2mg IM. NMS rare but life-threatening. Reduce dose in elderly.'},

 // ════════════════ GI ════════════════

 'Pantoprazole':{cat:'GI',basis:'hepatic',
  doses:[{route:'IV',std:'40mg OD-BD. Active GI bleed: 80mg bolus then 8mg/hr x72h'},
         {route:'PO',std:'40mg OD (30min before breakfast)'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'Reduce to 20mg OD in severe hepatic impairment. 72h high-dose infusion post-endoscopy in Forrest 1a/1b bleeds.'},

 'Ondansetron':{cat:'GI',basis:'hepatic',
  doses:[{route:'IV',std:'4-8mg q6-8h (max 32mg/day in divided doses)'},
         {route:'PO',std:'4-8mg TDS'}],
  renal:[{gfr:'any',dose:'No renal adjustment',note:''}],
  notes:'QT prolongation — avoid with other QT drugs. Reduce to 8mg/dose in severe hepatic impairment. Serotonin syndrome risk with serotonergic drugs.'},

 'Metoclopramide':{cat:'GI',basis:'renal',
  doses:[{route:'IV/IM',std:'10mg q8h (max 30mg/day)'},
         {route:'PO',std:'10mg TDS 30min before meals'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'<50',dose:'50% dose reduction',note:'EPS risk increases'}],
  notes:'EPS (dystonia) — give benztropine for reversal. Tardive dyskinesia with prolonged use (>3 months). Contraindicated in Parkinson\'s, GI obstruction. Max 5 days continuous use.'},

 'Lactulose':{cat:'GI',basis:'none',
  doses:[{route:'PO',std:'Constipation: 15-30mL BD-TDS. Hepatic encephalopathy: 30-45mL q1-2h until bowel opens, then BD-QID (target 2-3 loose stools/day)'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'HE: reduces ammonia by acidifying colon. Electrolyte monitoring for long-term use. Bloating, flatulence common initially.'},

 'Octreotide':{cat:'GI',basis:'renal',
  doses:[{route:'IV',std:'Variceal bleed: 50 mcg bolus then 50 mcg/hr infusion x2-5 days. Dumping syndrome: 50-100 mcg SC TDS'},
         {route:'IM depot',std:'Carcinoid/acromegaly: 20-30mg monthly'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Reduces portal pressure, splanchnic flow. Start at same time as endoscopy for variceal bleed. Hyperglycaemia/hypoglycaemia. Gallstones with chronic use.'},

 'Terlipressin':{cat:'GI',basis:'renal',
  doses:[{route:'IV',std:'Variceal bleed: 2mg q4h (IV bolus or infusion) until bleeding controlled, then 1mg q4h x5 days'},
         {route:'IV',std:'Hepatorenal syndrome type 1: 0.5-1mg q6h, titrate to 2mg q6h'}],
  renal:[{gfr:'any',dose:'No dose adjustment',note:''}],
  notes:'Vasopressin analogue. Ischaemic side effects — caution in IHD/PVD. Effective for HRS type 1 (improves renal function). Reduces portal pressure in acute variceal haemorrhage.'},

 'Rifaximin':{cat:'GI',basis:'none',
  doses:[{route:'PO',std:'Hepatic encephalopathy: 550mg BD. Traveller\'s diarrhoea: 200mg TDS x3 days'}],
  renal:[{gfr:'any',dose:'No adjustment (minimal systemic absorption)',note:''}],
  notes:'Poorly absorbed gut antibiotic. Reduces HE recurrence (add to lactulose). Very low systemic side effects.'},

 // ════════════════ ANTIDIABETICS ════════════════

 'Metformin':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'PO',std:'500mg BD with meals, increase gradually. Target: 1-2g/day in divided doses',hi:'Max 3g/day'}],
  renal:[{gfr:'>45',dose:'Standard',note:''},
         {gfr:'30-45',dose:'500-1000mg/day max — use caution',note:'Monitor eGFR 3-6 monthly'},
         {gfr:'<30',dose:'CONTRAINDICATED',note:'Lactic acidosis risk'}],
  notes:'Stop 48h before contrast/surgery. Restart after confirming normal renal function post-procedure. Reduces CV events (UKPDS). Vitamin B12 deficiency with long-term use.'},

 'Glimepiride':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'PO',std:'1-2mg OD with breakfast, titrate to 4-8mg OD (max 8mg/day)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'<30',dose:'Avoid — hypoglycaemia risk (active metabolite accumulates)',note:''}],
  notes:'Second-generation sulfonylurea. Once-daily dosing. Less hypoglycaemia than glibenclamide. Avoid in elderly and renal impairment.'},

 'Sitagliptin':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'PO',std:'100mg OD'}],
  renal:[{gfr:'>50',dose:'100mg OD',note:''},
         {gfr:'30-50',dose:'50mg OD',note:''},
         {gfr:'<30',dose:'25mg OD',note:''},
         {gfr:'HD',dose:'25mg OD (administer at any time irrespective of HD timing)',note:''}],
  notes:'DPP-4 inhibitor. Weight neutral. Low hypoglycaemia risk. Pancreatitis (rare). Can be used throughout CKD with dose reduction.'},

 'Dapagliflozin':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'PO',std:'T2DM/HF/CKD: 10mg OD'}],
  renal:[{gfr:'>45',dose:'10mg OD (glycaemic effect requires eGFR >45)',note:''},
         {gfr:'25-45',dose:'10mg OD for HF/CKD benefit (not glycaemic)',note:''},
         {gfr:'<25',dose:'Avoid for glycaemia, continue 10mg for HF/CKD benefit if tolerated',note:''}],
  notes:'SGLT2 inhibitor. Reduces hospitalisation in HFrEF (DAPA-HF) and CKD progression (DAPA-CKD). Genital fungal infections, UTI. DKA (euglycaemic) risk — hold perioperatively. Osmotic diuresis (dehydration).'},

 'Empagliflozin':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'PO',std:'10mg OD (increase to 25mg OD for additional glycaemic control)'}],
  renal:[{gfr:'>30',dose:'Standard',note:''},
         {gfr:'20-30',dose:'10mg OD (cardioprotective/renoprotective benefit only)',note:''},
         {gfr:'<20',dose:'Avoid',note:''}],
  notes:'Reduces CV mortality and hospitalisation (EMPA-REG OUTCOME). Reduces CKD progression (EMPA-KIDNEY). Similar SGLT2 class effects — DKA, genital infections, volume depletion.'},

 'Insulin Regular (Actrapid)':{cat:'Antidiabetic',basis:'renal',
  doses:[{route:'IV infusion',std:'DKA/HHS: Start 0.1 U/kg/hr, titrate to glucose fall of 50-100 mg/dL/hr'},
         {route:'SC',std:'Sliding scale or fixed BD-TDS doses (pre-meal)'}],
  renal:[{gfr:'>60',dose:'Standard',note:''},
         {gfr:'<60',dose:'Reduce dose by 25-50% — hypoglycaemia risk',note:''}],
  notes:'In DKA: do NOT start insulin until K+>3.5 mEq/L. Target glucose 150-200 mg/dL (not normal) while DKA resolving. IV to SC overlap required.'},

 'Insulin Glargine':{cat:'Antidiabetic',basis:'weight',
  doses:[{route:'SC',std:'Insulin-naive: 0.1-0.2 U/kg OD at bedtime. Switching from NPH: 80% of total NPH dose'},
         {route:'SC',std:'Titration: increase by 2U every 3 days if FBS >130 mg/dL'}],
  renal:[{gfr:'>60',dose:'Standard',note:''},
         {gfr:'<60',dose:'Reduce by 25-50%, monitor closely',note:'Hypoglycaemia risk increases significantly'}],
  notes:'Peakless basal insulin. Once daily at SAME time. Clear solution — do not mix with other insulins. Rotate injection sites.'},

 // ════════════════ ELECTROLYTES / MISC CRITICAL ════════════════

 'Potassium Chloride':{cat:'Electrolyte',basis:'none',
  doses:[{route:'IV',std:'Mild-mod hypokalaemia: 20-40 mEq over 2-4h. Severe (<2.5): 40 mEq/hr in ICU with continuous monitoring'},
         {route:'PO',std:'20-60 mEq/day in divided doses (syrups/tablets)'}],
  renal:[{gfr:'any',dose:'Caution — dose guided by serial K+ monitoring',note:'Risk of hyperkalaemia in CKD'}],
  notes:'NEVER IV bolus (fatal arrhythmia). Central line for >20 mEq/hr (peripheral max 10 mEq/hr). Max concentration peripheral: 40 mEq/L. Painful IV — dilute well. Monitor ECG during rapid replacement.'},

 'Magnesium Sulphate':{cat:'Electrolyte',basis:'renal',
  doses:[{route:'IV',std:'Hypomagnesaemia: 1-2g over 1h, repeat prn. Eclampsia: 4-6g loading over 15-20min, then 1-2g/hr infusion. Torsades de Pointes: 2g over 5-10min'},
         {route:'IV',std:'Severe asthma: 1.2-2g over 20min'}],
  renal:[{gfr:'>30',dose:'Standard with monitoring',note:''},
         {gfr:'<30',dose:'Reduce dose, monitor Mg2+ levels closely',note:'Hypermagnesaemia risk'}],
  notes:'Loss of patellar reflexes at Mg 6-8 mEq/L. Respiratory arrest >10 mEq/L. Antidote: Calcium gluconate 10% 10mL IV. Monitor reflexes, RR, urine output.'},

 'Calcium Gluconate':{cat:'Electrolyte',basis:'none',
  doses:[{route:'IV',std:'Symptomatic hypocalcaemia: 1-2 ampules (10mL of 10% = 90mg elemental Ca) over 10-20min. Hyperkalaemia (cardiac protection): 10-20mL 10% over 2-3min — repeat prn'},
         {route:'PO',std:'1-3g elemental calcium/day in divided doses'}],
  renal:[{gfr:'any',dose:'Dose guided by serum calcium and clinical response',note:''}],
  notes:'Calcium chloride (10%) contains 3x more elemental Ca but more irritant (central line preferred). Cardiac protection in hyperkalaemia lasts 30-60min — bridge to K+-lowering therapy.'},

 'Sodium Bicarbonate':{cat:'Electrolyte',basis:'none',
  doses:[{route:'IV',std:'Metabolic acidosis (severe pH<7.1): 1-2 mEq/kg over 30-60min. Cardiac arrest: 1 mEq/kg bolus'},
         {route:'IV',std:'Hyperkalaemia: 50mEq (1 ampule) over 5-10min'}],
  renal:[{gfr:'any',dose:'Dose guided by ABG and serum bicarbonate',note:''}],
  notes:'Use rarely — mainly pH<7.1 or TCA overdose, hyperkalaemia. Risk of hypernatraemia, alkalosis, paradoxical CNS acidosis. In DKA: avoid (worsens cerebral oedema).'},

 'N-Acetylcysteine (NAC)':{cat:'Antidote',basis:'weight',
  doses:[{route:'IV',std:'Paracetamol overdose: 150 mg/kg in 200mL NS over 1h, then 50 mg/kg in 500mL over 4h, then 100 mg/kg in 1L over 16h'},
         {route:'PO',std:'Mucolytic: 600mg BD. Contrast nephropathy: 600mg BD x2 days (start day before)'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'Anaphylactoid reactions common (first bag) — slow infusion rate or antihistamine pretreatment. Give within 8-10h of paracetamol overdose for best effect. Also used in ARDS, contrast nephropathy.'},

 'Tranexamic Acid':{cat:'Antidote',basis:'renal',
  doses:[{route:'IV',std:'Major trauma/haemorrhage: 1g over 10min within 3h of injury, then 1g over 8h. Surgical: 10-15 mg/kg pre-incision, repeat q6-8h'},
         {route:'PO',std:'1-1.5g TDS (menorrhagia, haemophilia)'}],
  renal:[{gfr:'>60',dose:'Standard',note:''},
         {gfr:'20-60',dose:'Reduce by 25-50%',note:''},
         {gfr:'<20',dose:'Reduce to 25% of dose or avoid',note:''}],
  notes:'Antifibrinolytic. Reduce seizure threshold at high doses. Not effective if given >3h after injury (CRASH-2 trial). Contraindicated in DIC with fibrinolysis, subarachnoid haemorrhage (relative).'},

 'Thiamine (Vitamin B1)':{cat:'Antidote',basis:'none',
  doses:[{route:'IV',std:'Wernicke\'s encephalopathy: 500mg TDS x3 days, then 250mg OD x5 days (Pabrinex). Prophylaxis in at-risk: 100mg OD IV/IM'},
         {route:'PO',std:'Maintenance: 100mg TDS'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'ALWAYS give before glucose in alcoholics/malnourished (Wernicke\'s can be precipitated by glucose). IV/IM preferred when severe deficiency suspected (PO absorption unreliable in alcoholics).'},

 'Vitamin K (Phytomenadione)':{cat:'Antidote',basis:'none',
  doses:[{route:'IV',std:'Warfarin reversal (non-urgent): 1-3mg slow IV (over 10-20min). Urgent reversal: 5-10mg IV + 4F-PCC'},
         {route:'PO',std:'Warfarin reversal (INR 4.5-10): 1-2.5mg PO. Neonatal: 1mg IM x1 dose'}],
  renal:[{gfr:'any',dose:'No adjustment',note:''}],
  notes:'IV: give SLOWLY (anaphylaxis risk — max 1mg/min). Takes 6-12h for effect even IV. For immediate reversal use 4F-PCC (Octaplex) + Vit K. Does NOT reverse DOACs.'},

 // ════════════════ ATT (Anti-Tuberculosis) ════════════════

 'Isoniazid':{cat:'ATT',basis:'hepatic',
  doses:[{route:'PO',std:'5 mg/kg OD (max 300mg/day). Latent TB: 300mg OD x6-9 months'}],
  renal:[{gfr:'>10',dose:'Standard',note:''},
         {gfr:'<10',dose:'Use standard dose with monitoring',note:''}],
  notes:'Always give with Pyridoxine 10-25mg OD (peripheral neuropathy prevention). DRESS, drug-induced lupus, hepatotoxicity. CYP2E1/CYP3A4 inhibitor — increases phenytoin/carbamazepine levels.'},

 'Rifampicin':{cat:'ATT',basis:'hepatic',
  doses:[{route:'PO',std:'10 mg/kg OD (adult: 450mg OD <50kg, 600mg OD >50kg). Give 30min before food'}],
  renal:[{gfr:'any',dose:'No dose adjustment (biliary excretion)',note:''}],
  notes:'Powerful CYP inducer — reduces levels of OCP, warfarin, DOACs, PIs, cyclosporin, corticosteroids, many others. Orange-red discolouration of body fluids (urine, tears, sweat). Hepatotoxicity.'},

 'Pyrazinamide':{cat:'ATT',basis:'renal',
  doses:[{route:'PO',std:'25-35 mg/kg OD (max 2g/day)'}],
  renal:[{gfr:'>50',dose:'Standard',note:''},
         {gfr:'10-50',dose:'q48-72h OR same dose with careful monitoring',note:''},
         {gfr:'<10',dose:'q72h',note:''}],
  notes:'Used only in first 2 months (intensive phase). Causes hyperuricaemia (gout can precipitate). Hepatotoxic — monitor LFT monthly. Avoid in severe hepatic impairment.'},

 'Ethambutol':{cat:'ATT',basis:'renal',
  doses:[{route:'PO',std:'15-20 mg/kg OD (max 1.2g/day). Intensive phase first 2 months'}],
  renal:[{gfr:'>50',dose:'15-20 mg/kg OD',note:''},
         {gfr:'30-50',dose:'15-20 mg/kg q48h',note:''},
         {gfr:'<30',dose:'15-20 mg/kg q48-72h',note:''},
         {gfr:'HD',dose:'15-20 mg/kg after HD (3x/week)',note:''}],
  notes:'Monthly visual acuity and colour vision testing (optic neuritis). Avoid in pre-existing visual impairment. Renal impairment increases ocular toxicity risk significantly.'},

};


function vDoseCalc(){
 const cats=[...new Set(Object.values(DOSE_DRUGS).map(d=>d.cat))];
 const selCat=UI._dcCat||'All';
 const selDrug=UI._dcDrug||null;
 const drug=selDrug?DOSE_DRUGS[selDrug]:null;

 let html=`<div style="padding:12px">`;

 // Patient params
 html+=`<div style="background:var(--surface);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:12px">
 <div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;letter-spacing:1px;margin-bottom:8px">Patient Parameters</div>
 <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
 <div class="form-group"><label class="form-label">Weight (kg)</label><input class="form-input" id="dc-wt" type="number" inputmode="decimal" placeholder="70" value="${UI._dcWt||''}" oninput="UI._dcWt=this.value" onblur="render()"></div>
 <div class="form-group"><label class="form-label">eGFR/CrCl</label><input class="form-input" id="dc-gfr" type="number" inputmode="decimal" placeholder="60" value="${UI._dcGfr||''}" oninput="UI._dcGfr=this.value" onblur="render()"></div>
 <div class="form-group"><label class="form-label">Age (y)</label><input class="form-input" id="dc-age" type="number" inputmode="decimal" placeholder="50" value="${UI._dcAge||''}" oninput="UI._dcAge=this.value" onblur="render()"></div></div>
 <div class="form-row">
 <div class="form-group"><label class="form-label">Hepatic</label>
 <select class="form-input" id="dc-hep" onchange="UI._dcHep=this.value;render()">
 <option value="normal" ${(!UI._dcHep||UI._dcHep==='normal')?'selected':''}>Normal</option>
 <option value="mild" ${UI._dcHep==='mild'?'selected':''}>Mild (Child A)</option>
 <option value="moderate" ${UI._dcHep==='moderate'?'selected':''}>Moderate (Child B)</option>
 <option value="severe" ${UI._dcHep==='severe'?'selected':''}>Severe (Child C)</option></select></div>
 <div class="form-group"><label class="form-label">On HD?</label>
 <select class="form-input" id="dc-hd" onchange="UI._dcHd=this.value;render()">
 <option value="no" ${(!UI._dcHd||UI._dcHd==='no')?'selected':''}>No</option>
 <option value="yes" ${UI._dcHd==='yes'?'selected':''}>Yes — Haemodialysis</option>
 <option value="capd" ${UI._dcHd==='capd'?'selected':''}>Yes — CAPD</option></select></div></div></div>`;

 // Category filter
 html+=`<div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px">
 <button class="qpick-btn ${selCat==='All'?'sel':''}" onclick="UI._dcCat='All';UI._dcDrug=null;render()">All</button>
 ${cats.map(c=>`<button class="qpick-btn ${selCat===c?'sel':''}" onclick="UI._dcCat='${c}';UI._dcDrug=null;render()">${c}</button>`).join('')}
 </div>`;

 // Drug list
 const filteredDrugs=Object.keys(DOSE_DRUGS).filter(k=>selCat==='All'||DOSE_DRUGS[k].cat===selCat);
 html+=`<div style="margin-bottom:12px">`;
 filteredDrugs.forEach(name=>{
 const d=DOSE_DRUGS[name];
 const isSel=selDrug===name;
 html+=`<div onclick="UI._dcDrug=UI._dcDrug==='${name}'?null:'${name}';render()" style="padding:10px 12px;margin-bottom:5px;background:${isSel?'var(--surface2)':'var(--surface)'};border:1px solid ${isSel?'var(--primary)':'var(--border)'};border-radius:var(--radius-sm);cursor:pointer">
 <div style="display:flex;justify-content:space-between;align-items:center">
 <div>
 <span style="font-weight:700;font-size:14px">${esc(name)}</span>
 <span style="font-size:11px;color:var(--text-muted);margin-left:8px">${d.cat}</span></div>
 <span style="color:var(--primary);font-size:14px">${isSel?'▲':'▼'}</span></div>`;

 if(isSel&&drug){
 const wt=parseFloat(UI._dcWt)||70;
 const gfr=parseFloat(UI._dcGfr)||60;
 const onHD=UI._dcHd==='yes'||UI._dcHd==='capd';
 const hep=UI._dcHep||'normal';

 // Standard doses
 html+=`<div style="margin-top:10px;padding-top:10px;border-top:1px solid var(--border)33">`;
 html+=`<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;margin-bottom:6px">Standard Doses</div>`;
 drug.doses.forEach(r=>{
 html+=`<div style="background:var(--bg);border-radius:8px;padding:8px 10px;margin-bottom:6px">
 <div style="font-size:10px;font-weight:700;color:var(--text-muted);text-transform:uppercase">${r.route}</div>
 <div style="font-size:13px;font-weight:700;color:var(--text);margin-top:2px">${esc(r.std)}</div>
 ${r.hi?`<div style="font-size:11px;color:var(--warning);margin-top:2px">High dose: ${esc(r.hi)}</div>`:''}
 </div>`;
 // Weight-based calc
 if(drug.basis.includes('weight')&&r.std.includes('mg/kg')){
 const match=r.std.match(/(\d+(?:\.\d+)?)\s*(?:-\s*(\d+(?:\.\d+)?))?\s*mg\/kg/);
 if(match){
 const lo=parseFloat(match[1]);const hi=parseFloat(match[2]||match[1]);
 const calcLo=Math.round(lo*wt);const calcHi=Math.round(hi*wt);
 html+=`<div style="background:var(--primary)15;border:1px solid var(--primary)33;border-radius:6px;padding:6px 10px;margin-top:-2px;margin-bottom:6px">
 <div style="font-size:10px;color:var(--primary);font-weight:700">For ${wt}kg patient:</div>
 <div style="font-size:15px;font-weight:800;color:var(--primary);font-family:var(--font-mono)">${calcLo===calcHi?calcLo+'mg':calcLo+' – '+calcHi+' mg'}</div></div>`;
 }
 }
 });

 // Renal dose table
 if(drug.renal&&drug.renal.length>0){
 html+=`<div style="font-size:11px;font-weight:700;color:var(--primary);text-transform:uppercase;margin:10px 0 6px">Renal Dose Adjustment</div>`;
 // Highlight the relevant row
 const relevantGfr=onHD?'HD':gfr;
 drug.renal.forEach(r=>{
 const isMatch=onHD?(r.gfr==='HD'):
 r.gfr==='any'||r.gfr.includes('any')||
 (()=>{
 const ranges=r.gfr.split('-');
 if(r.gfr.startsWith('>'))return gfr>parseFloat(r.gfr.slice(1));
 if(r.gfr.startsWith('<'))return gfr<parseFloat(r.gfr.slice(1));
 if(ranges.length===2)return gfr>=parseFloat(ranges[0])&&gfr<=parseFloat(ranges[1]);
 return false;
 })();
 html+=`<div style="display:flex;gap:8px;padding:7px 10px;background:${isMatch?'var(--primary)20':'var(--surface)'};border:1px solid ${isMatch?'var(--primary)55':'var(--border)33'};border-radius:6px;margin-bottom:4px;${isMatch?'border-left:3px solid var(--primary)':''}">
 <div style="font-family:var(--font-mono);font-size:11px;font-weight:700;color:${isMatch?'var(--primary)':'var(--text-muted)'};min-width:65px;flex-shrink:0">eGFR ${r.gfr}</div>
 <div>
 <div style="font-size:12px;font-weight:${isMatch?'700':'400'};color:${isMatch?'var(--text)':'var(--text-dim)'}">${esc(r.dose)}</div>
 ${r.note?`<div style="font-size:11px;color:var(--warning);margin-top:1px">${esc(r.note)}</div>`:''}
 </div></div>`;
 });
 }

 // Clinical notes
 if(drug.notes){
 html+=`<div style="background:var(--warning)15;border:1px solid var(--warning)33;border-radius:8px;padding:8px 10px;margin-top:8px">
 <div style="font-size:10px;font-weight:700;color:var(--warning);text-transform:uppercase;margin-bottom:3px"> Clinical Notes</div>
 <div style="font-size:12px;color:var(--text-dim);line-height:1.6">${esc(drug.notes)}</div></div>`;
 }
 html+=`</div>`;
 }
 html+=`</div>`;
 });
 html+=`</div>`;
 html+=`<div style="font-size:11px;color:var(--text-muted);text-align:center;padding:8px">Always verify doses with current guidelines. Not a substitute for clinical judgment.</div>`;
 html+=`</div>`;
 return html;
}
// ══════════════════════════════════════════════════
// BOOT
// ══════════════════════════════════════════════════
(async function bootWardMd(){
 await Promise.resolve(registerOfflineSupport());
 await openWardMdStorage().catch(()=>null);
 await migrateLegacyLocalStorage();
 await dbLoad();
 if(DB.settings?.sheetsUrl)gasLoad();
 await chatLoad();
// Migrate old antibiotics array to treatments
DB.patients.forEach(p=>{
 if(!p.treatments&&(p.antibiotics||[]).length){p.treatments=p.antibiotics.map(a=>({...a,category:'Antibiotic'}));}
 if(!p.treatments)p.treatments=[];
});
syncLegacyPatientsToEncounters();
UI.subTab='overview';UI._txCat='Antibiotic';UI.txCatFilter='All';
// Restore last view state
await uiLoad();
// Validate: if restored view needs a patient, make sure that patient still exists
if(['patient-detail','add-note','add-treatment','add-investigation','movement'].includes(UI.view)){
 if(!UI.patientId||!getPatient(UI.patientId)){UI.view='census';UI.patientId=null;}
}
// Don't restore mid-form views on refresh — send to safe parent
if(['add-note','add-treatment','add-investigation','movement'].includes(UI.view)){
 UI.view='patient-detail';
}
// Always start at census — never restore a partial/transient view
UI.view='census';UI.patientId=null;UI.subTab='overview';
// Close any stale modal left by browser BFCache
const _bfModal=document.getElementById('modal-overlay');
if(_bfModal){_bfModal.classList.remove('active');_bfModal.innerHTML='';}
render();
// Flood browser history so Android back button never exits the app
setTimeout(_floodHistory,150);
})();

// ──────────────────────────────────────────────
//  KEYBOARD AWARENESS — visualViewport API
// ──────────────────────────────────────────────
(function(){
  if(!window.visualViewport){ return; }
  var _kbOpen = false;
  var THRESHOLD = 0.75; // keyboard = viewport < 75% of screen height

  function onViewport(){
    var ratio = window.visualViewport.height / window.screen.height;
    var isOpen = ratio < THRESHOLD;
    if(isOpen === _kbOpen) return;
    _kbOpen = isOpen;
    document.body.classList.toggle('keyboard-open', isOpen);
    if(isOpen){
      // Scroll focused input into view after keyboard animation (~300ms)
      setTimeout(function(){
        var el = document.activeElement;
        if(el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA')){
          el.scrollIntoView({behavior:'smooth', block:'center'});
        }
      }, 300);
    }
  }

  window.visualViewport.addEventListener('resize', onViewport);
  window.visualViewport.addEventListener('scroll', onViewport);
})();

// ══════════════════════════════════════════════════
//  NOTE PHOTO — Base64 compression
// ══════════════════════════════════════════════════

window._notePhotos = []; // temp store during note entry

async function compressImageToBase64(file, maxKB=100){
  return new Promise((resolve, reject)=>{
    const reader = new FileReader();
    reader.onload = e => {
      const img = new Image();
      img.onload = () => {
        let quality = 0.8;
        let W = img.width, H = img.height;

        // Max dimension 1200px
        const MAX = 1200;
        if(W > MAX || H > MAX){
          if(W > H){ H = Math.round(H * MAX/W); W = MAX; }
          else{ W = Math.round(W * MAX/H); H = MAX; }
        }

        const canvas = document.createElement('canvas');
        canvas.width = W; canvas.height = H;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, W, H);

        // Iteratively reduce quality until under maxKB
        const tryCompress = (q) => {
          const b64 = canvas.toDataURL('image/jpeg', q);
          const kb = Math.round((b64.length * 0.75) / 1024);
          if(kb <= maxKB || q <= 0.1){
            resolve({ b64, kb, w: W, h: H });
          } else {
            tryCompress(Math.max(0.1, q - 0.1));
          }
        };
        tryCompress(quality);
      };
      img.onerror = reject;
      img.src = e.target.result;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

async function notePhotoSelected(input){
  const files = Array.from(input.files);
  if(!files.length) return;

  const preview = document.getElementById('note-photo-preview');
  if(preview) preview.innerHTML = '<div style="font-size:12px;color:var(--text-muted);padding:4px 0">Compressing...</div>';

  for(const file of files){
    try{
      const {b64, kb, w, h} = await compressImageToBase64(file, 100);
      const id = uid();
      window._notePhotos.push({ id, b64, kb, name: file.name });
      renderNotePhotoPreviews();
    } catch(e){
      showToast('Image error: ' + file.name);
    }
  }
  input.value = ''; // reset so same file can be re-selected
}

function removeNotePhoto(id){
  window._notePhotos = (window._notePhotos||[]).filter(p => p.id !== id);
  renderNotePhotoPreviews();
}

function renderNotePhotoPreviews(){
  const el = document.getElementById('note-photo-preview');
  if(!el) return;
  if(!window._notePhotos.length){ el.innerHTML=''; return; }
  el.innerHTML = '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">' +
    window._notePhotos.map(p => `
      <div style="position:relative;display:inline-block">
        <img src="${p.b64}" style="width:80px;height:80px;object-fit:cover;border-radius:8px;border:1px solid var(--border)" />
        <button onclick="removeNotePhoto('${p.id}')"
          style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;background:var(--danger);border:none;color:#fff;font-size:12px;font-weight:700;cursor:pointer;display:flex;align-items:center;justify-content:center;line-height:1">x</button>
        <div style="font-size:9px;color:var(--text-muted);text-align:center;margin-top:2px">${p.kb}KB</div>
      </div>`).join('') + '</div>';
}


function viewNotePhoto(b64){
  if(!b64) return;
  // Full screen overlay - don't use showModal (b64 too large for innerHTML)
  let ov = document.getElementById('photo-viewer-overlay');
  if(!ov){
    ov = document.createElement('div');
    ov.id = 'photo-viewer-overlay';
    ov.style.cssText = 'position:fixed;inset:0;z-index:999;background:rgba(0,0,0,0.92);display:flex;align-items:center;justify-content:center;padding:16px';
    ov.onclick = ()=>{ ov.style.display='none'; ov.querySelector('img').src=''; };
    const img = document.createElement('img');
    img.style.cssText = 'max-width:100%;max-height:90vh;object-fit:contain;border-radius:8px';
    ov.appendChild(img);
    document.body.appendChild(ov);
  }
  ov.querySelector('img').src = b64;
  ov.style.display = 'flex';
}

// Photo cache for safe onclick references
window._photoCache = {};
/** Stores a base64 photo in the in-memory photo cache (window._photoCache[noteId][phId]). */
function _cachePhoto(noteId, phId, b64){ 
  if(!window._photoCache[noteId]) window._photoCache[noteId]={};
  window._photoCache[noteId][phId]=b64;
}
function viewCachedPhoto(noteId, phId){
  const b64 = window._photoCache?.[noteId]?.[phId];
  if(b64) viewNotePhoto(b64);
}

// ══════════════════════════════════════════════════

// ══════════════════════════════════════════════════
//  CLINICAL SUMMARY PDF (clean, focused export)
// ══════════════════════════════════════════════════
function generateClinicalSummary(pid){
  const p = getPatient(pid); if(!p) return;
  const e = s => s ? String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;') : '';
  const fd = d => { if(!d) return '—'; try{ return new Date(d).toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'numeric'}); }catch{ return d; } };
  const ft = ts => { try{ return new Date(ts).toLocaleString('en-IN',{day:'2-digit',month:'short',year:'2-digit',hour:'2-digit',minute:'2-digit'}); }catch{ return ts||''; } };

  const activeTx = getTreatments(p).filter(t=>!t.stopped);
  const doneInv  = (p.investigations||[]).filter(i=>i.status==='done').slice().sort(sortByDateDesc);
  const pendInv  = (p.investigations||[]).filter(i=>i.status==='pending');
  const notes    = (p.notes||[]).slice().sort(sortByDateDesc);
  const last3Vitals = notes.filter(n=>n.vitals&&Object.values(n.vitals).some(v=>v)).slice(0,3);
  const hasAllergy = p.allergies && !['none','nkda',''].includes((p.allergies||'').toLowerCase().trim());
  const los = daysSince(p.admitDate);
  const generatedAt = new Date().toLocaleString('en-IN',{day:'2-digit',month:'short',year:'numeric',hour:'2-digit',minute:'2-digit'});
  const doctor = DB.settings?.doctorName || 'WardMD';

  const sec = t => `<div class="sec"><div class="sec-title">${t}</div></div>`;

  const vitalRow = note => {
    const v = note.vitals || {};
    const cells = [
      v.bp   ? `<div class="vc"><div class="vv">${e(v.bp)}</div><div class="vl">BP</div></div>` : '',
      v.hr   ? `<div class="vc"><div class="vv">${e(v.hr)}</div><div class="vl">HR</div></div>` : '',
      v.spo2 ? `<div class="vc"><div class="vv">${e(v.spo2)}%</div><div class="vl">SpO2</div></div>` : '',
      v.temp ? `<div class="vc"><div class="vv">${e(v.temp)}°</div><div class="vl">Temp</div></div>` : '',
      v.rr   ? `<div class="vc"><div class="vv">${e(v.rr)}</div><div class="vl">RR</div></div>` : '',
      v.gcs  ? `<div class="vc"><div class="vv">${e(v.gcs)}</div><div class="vl">GCS</div></div>` : '',
    ].filter(Boolean).join('');
    return cells ? `<div class="vrow">${cells}</div>` : '';
  };

  const html = `<!DOCTYPE html><html lang="en"><head>
  <meta charset="UTF-8">
  <title>Clinical Summary — ${e(p.name)}</title>
  <style>
    @page { size:A4; margin:14mm 15mm 14mm 15mm }
    * { box-sizing:border-box; margin:0; padding:0 }
    body { font-family:Arial,'Helvetica Neue',sans-serif; font-size:11pt; color:#111; background:#fff; line-height:1.5; max-width:210mm; margin:0 auto; padding:18px 22px }

    /* print bar */
    .pbar { display:flex; gap:10px; align-items:center; background:#eef6ff; border:1px solid #b8d4f0; border-radius:7px; padding:10px 14px; margin-bottom:18px }
    .pbtn { background:#1a5276; color:#fff; border:none; padding:8px 18px; border-radius:5px; cursor:pointer; font-size:11pt; font-weight:700 }
    .pnote { font-size:9.5pt; color:#555 }
    @media print { .pbar { display:none!important } body { padding:0 } }

    /* header */
    .hdr { display:grid; grid-template-columns:1fr auto; gap:14px; border-bottom:3px solid #1a5276; padding-bottom:12px; margin-bottom:14px }
    .pt-name { font-size:19pt; font-weight:800; color:#1a5276; line-height:1.1 }
    .pt-sub  { font-size:10pt; color:#444; margin-top:4px }
    .allergy { display:inline-block; margin-top:6px; background:#fdf2f2; border:1.5px solid #e74c3c; border-radius:4px; padding:3px 10px; color:#c0392b; font-weight:700; font-size:9.5pt }
    .ids     { text-align:right; font-size:9.5pt; color:#333; line-height:1.9 }
    .ids b   { color:#1a5276 }

    /* section */
    .sec { display:flex; align-items:center; gap:8px; margin:14px 0 7px }
    .sec-title { background:#1a5276; color:#fff; padding:2px 12px; font-size:8.5pt; font-weight:700; letter-spacing:0.8px; text-transform:uppercase; border-radius:3px; white-space:nowrap }
    .sec::after { content:''; flex:1; height:1px; background:#d0dce8 }

    /* summary chips */
    .chips { display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px }
    .chip  { background:#eaf2fb; border:1px solid #aed6f1; border-radius:12px; padding:3px 10px; font-size:9.5pt; font-weight:600; color:#1a5276 }

    /* vitals */
    .vrow  { display:flex; flex-wrap:wrap; gap:5px; margin:5px 0 }
    .vc    { background:#eaf2fb; border:1px solid #aed6f1; border-radius:5px; padding:5px 8px; text-align:center; min-width:60px }
    .vv    { font-size:12pt; font-weight:800; color:#1a5276; line-height:1.1 }
    .vl    { font-size:8pt; color:#666; text-transform:uppercase; letter-spacing:0.3px; margin-top:2px }
    .vdate { font-size:9pt; color:#888; margin-bottom:4px; font-style:italic }

    /* medications */
    table.med { width:100%; border-collapse:collapse; font-size:10.5pt }
    table.med th { background:#eaf2fb; color:#1a5276; padding:5px 8px; text-align:left; font-size:9pt; text-transform:uppercase; letter-spacing:0.4px; border-bottom:2px solid #aed6f1 }
    table.med td { padding:6px 8px; border-bottom:1px solid #eef2f7; vertical-align:top }
    table.med tr:last-child td { border-bottom:none }
    .mname { font-weight:700; color:#154360 }
    .mdetail { font-size:9.5pt; color:#555 }
    .mday   { color:#1a5276; font-weight:700; font-size:9.5pt; white-space:nowrap }

    /* investigations */
    .inv-blk { border:1px solid #d5e8f5; border-left:4px solid #2e86c1; border-radius:4px; padding:7px 10px; margin-bottom:6px; page-break-inside:avoid }
    .iname { font-weight:700; font-size:10.5pt; color:#154360 }
    .idate { font-size:9pt; color:#888; margin-left:8px }
    .ires  { font-size:10pt; color:#2c3e50; margin-top:4px; line-height:1.6 }
    .pend-chip { display:inline-block; padding:2px 8px; margin:2px 3px; background:#fef9e7; border:1px solid #f9ca24; border-radius:12px; font-size:9.5pt; color:#7d6608; font-weight:600 }

    /* notes */
    .nbox  { border:1px solid #d5e8f5; border-radius:6px; padding:9px 11px; margin-bottom:8px; page-break-inside:avoid }
    .ndate { font-weight:700; color:#1a5276; font-size:9.5pt; border-bottom:1px solid #eef2f7; padding-bottom:5px; margin-bottom:6px }
    .nlbl  { display:inline-block; width:16px; height:16px; border-radius:3px; text-align:center; line-height:16px; font-size:8pt; font-weight:800; margin-right:4px }
    .nlbl.s { background:#dbeafe; color:#1a5276 }
    .nlbl.p { background:#fef3cd; color:#b7791f }
    .ntxt  { font-size:10.5pt; color:#222; margin-bottom:4px; line-height:1.6 }

    /* io */
    .iorow { display:flex; gap:0; border:1px solid #d5e8f5; border-radius:4px; overflow:hidden; margin:5px 0; width:fit-content }
    .ioc   { padding:4px 12px; text-align:center; border-right:1px solid #d5e8f5 }
    .ioc:last-child { border-right:none }
    .iov   { font-size:11pt; font-weight:700; color:#1a5276 }
    .iol   { font-size:8pt; color:#666; text-transform:uppercase }

    /* footer */
    .foot { margin-top:18px; border-top:1px solid #ddd; padding-top:8px; font-size:9pt; color:#888; display:flex; justify-content:space-between }
  </style></head><body>

  <div class="pbar">
    <button class="pbtn" onclick="window.print()">Print / Save PDF</button>
    <span class="pnote">Chrome → Print → Save as PDF → A4</span>
  </div>

  <div class="hdr">
    <div>
      <div class="pt-name">${e(p.name)}</div>
      <div class="pt-sub">${p.age}y · ${p.sex==='M'?'Male':p.sex==='F'?'Female':p.sex||'—'} · ${e(p.currentWard||'—')} · Bed ${e(p.bed||'—')} · Day ${los}${p.contact?' · '+e(p.contact):''}</div>
      ${hasAllergy ? `<div class="allergy">ALLERGY: ${e(p.allergies)}</div>` : ''}
    </div>
    <div class="ids">
      ${p.ipdNo  ? `IPD: <b>${e(p.ipdNo)}</b><br>` : ''}
      ${p.uhidNo ? `UHID: <b>${e(p.uhidNo)}</b><br>` : ''}
      Admitted: <b>${fd(p.admitDate)}</b>
      ${p.discharged&&p.dischargeDate ? `<br>DC: <b>${fd(p.dischargeDate)}</b>` : ''}
      ${p.referredBy ? `<br>Ref: <b>${e(p.referredBy)}</b>` : ''}
    </div>
  </div>

  ${sec('Clinical Snapshot')}
  <div class="chips">
    ${(p.diagnoses||[]).map(d=>`<span class="chip">${e(d)}</span>`).join('')}
    ${p.comorbidities?`<span class="chip" style="background:#fff8e1;border-color:#f9ca24;color:#7d6608">${e(p.comorbidities)}</span>`:''}
  </div>
  ${p.dischargeCondition?`<div style="font-size:10pt;color:#27ae60;font-weight:700;margin-top:4px">Discharge condition: ${e(p.dischargeCondition)}</div>`:''}

  ${last3Vitals.length ? sec('Latest Vitals (Last 3 Entries)') : ''}
  ${last3Vitals.map(n=>`
    <div class="vdate">${ft(n.timestamp)}</div>
    ${vitalRow(n)}
    ${n.io&&(n.io.ivFluid!==undefined||n.io.urine!==undefined)?`
    <div class="iorow" style="margin-top:4px">
      ${n.io.ivFluid!==undefined?`<div class="ioc"><div class="iov">${n.io.ivFluid}mL</div><div class="iol">IV In</div></div>`:''}
      ${n.io.urine!==undefined?`<div class="ioc"><div class="iov">${n.io.urine}mL</div><div class="iol">Urine</div></div>`:''}
      ${n.io.misc!==undefined?`<div class="ioc"><div class="iov">${n.io.misc}mL</div><div class="iol">Misc</div></div>`:''}
    </div>`:''}
    <div style="height:6px"></div>`).join('')}

  ${activeTx.length ? `
  ${sec('Active Medications')}
  <table class="med">
    <thead><tr><th>#</th><th>Drug</th><th>Dose · Route · Freq</th><th>Day</th><th>Indication</th></tr></thead>
    <tbody>
    ${activeTx.map((t,i)=>`<tr>
      <td style="color:#888;font-size:9pt">${i+1}</td>
      <td><div class="mname">${e(t.name)}</div></td>
      <td><div class="mdetail">${e([t.dose,t.route,t.freq].filter(Boolean).join(' · '))}</div></td>
      <td><div class="mday">D${daysSince(t.startDate)+1}${t.targetDays?'/'+t.targetDays:''}</div></td>
      <td><div class="mdetail">${e(t.indication||'')}</div></td>
    </tr>`).join('')}
    </tbody>
  </table>` : ''}

  ${doneInv.length ? `
  ${sec('Investigation Results')}
  ${doneInv.slice(0,10).map(inv=>`
    <div class="inv-blk">
      <div><span class="iname">${e(inv.name)}</span><span class="idate">${fd(inv.resultDate)}</span></div>
      <div class="ires">${e(inv.result||'').replace(/\n/g,'<br>')}</div>
    </div>`).join('')}` : ''}

  ${pendInv.length ? `
  <div style="margin-top:6px"><b style="font-size:10pt">Pending:</b> ${pendInv.map(i=>`<span class="pend-chip">${e(i.name)}</span>`).join('')}</div>` : ''}

  ${notes.length ? `
  ${sec('Clinical Notes — Full Timeline')}
  ${notes.map(note=>{
    const v = note.vitals||{};
    const hasV = v.bp||v.hr||v.spo2||v.temp||v.rr;
    const hasIO = note.io&&(note.io.ivFluid!==undefined||note.io.urine!==undefined||note.io.misc!==undefined);
    const photoCount = (note.photos||[]).length;
    return `<div class="nbox">
      <div class="ndate">${ft(note.timestamp)}</div>
      ${hasV ? vitalRow(note) : ''}
      ${hasIO ? `<div class="iorow">
        ${note.io.ivFluid!==undefined?`<div class="ioc"><div class="iov">${note.io.ivFluid}mL</div><div class="iol">IV In</div></div>`:''}
        ${note.io.urine!==undefined?`<div class="ioc"><div class="iov">${note.io.urine}mL</div><div class="iol">Urine</div></div>`:''}
        ${note.io.misc!==undefined?`<div class="ioc"><div class="iov">${note.io.misc}mL</div><div class="iol">Misc</div></div>`:''}
      </div>` : ''}
      ${note.subjective?`<div class="ntxt"><span class="nlbl s">S</span>${e(note.subjective)}</div>`:''}
      ${note.plan?`<div class="ntxt"><span class="nlbl p">P</span>${e(note.plan)}</div>`:''}
      ${photoCount?`<div style="font-size:9pt;color:#888;margin-top:4px">[${photoCount} photo${photoCount>1?'s':''} attached]</div>`:''}
    </div>`;
  }).join('')}` : ''}

  <div class="foot">
    <div>WardMD · Clinical Summary · Generated ${generatedAt}</div>
    <div>${e(doctor)}</div>
  </div>
  </body></html>`;

  const win = window.open('','_blank');
  if(!win){ showToast('Allow popups to export PDF'); return; }
  win.document.write(html);
  win.document.close();
}


// ══════════════════════════════════════════════════
//  FAB → ADMIT CHOICE MODAL
// ══════════════════════════════════════════════════

/** Renders the "New Admission vs OPD Visit" choice modal body. Called by showAdmitChoice after patient list is checked. */
function _showAdmitChoiceImpl(){
  showModal('',`
    <div style="padding:4px 0 8px">
      <div style="font-size:18px;font-weight:800;font-family:var(--font-display);color:var(--text);margin-bottom:4px">What would you like to do?</div>
      <div style="font-size:13px;color:var(--text-muted);margin-bottom:18px">Choose the type of entry</div>

      <div onclick="closeModal();navigate('add-patient',{editMode:false,admitType:'ipd'})"
        style="background:var(--surface2);border:1px solid var(--border);border-left:4px solid var(--primary);border-radius:var(--radius-sm);padding:16px;margin-bottom:10px;cursor:pointer;display:flex;align-items:center;gap:14px">
        <div style="width:44px;height:44px;background:var(--primary-glow);border-radius:var(--radius-xs);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>
        </div>
        <div style="flex:1">
          <div style="font-weight:800;font-size:15px;color:var(--text)">New IPD Admission</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px">Ward · Bed · Vitals · Consultant</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </div>

      <div onclick="closeModal();showQuickOPD()"
        style="background:var(--surface2);border:1px solid var(--border);border-left:4px solid var(--success);border-radius:var(--radius-sm);padding:16px;margin-bottom:10px;cursor:pointer;display:flex;align-items:center;gap:14px">
        <div style="width:44px;height:44px;background:color-mix(in srgb,var(--success) 12%,transparent);border-radius:var(--radius-xs);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--success)" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>
        </div>
        <div style="flex:1">
          <div style="font-weight:800;font-size:15px;color:var(--text)">New OPD Case</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px">Complaints · History · Prescription</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </div>

      <div onclick="closeModal();showQuickFollowup()"
        style="background:var(--surface2);border:1px solid var(--border);border-left:4px solid var(--accent);border-radius:var(--radius-sm);padding:16px;cursor:pointer;display:flex;align-items:center;gap:14px">
        <div style="width:44px;height:44px;background:color-mix(in srgb,var(--accent) 12%,transparent);border-radius:var(--radius-xs);display:flex;align-items:center;justify-content:center;flex-shrink:0">
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="var(--accent)" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-4.5"/></svg>
        </div>
        <div style="flex:1">
          <div style="font-weight:800;font-size:15px;color:var(--text)">Follow-up</div>
          <div style="font-size:12px;color:var(--text-muted);margin-top:2px">Search existing patient · Quick note</div>
        </div>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2"><polyline points="9 18 15 12 9 6"/></svg>
      </div>
    </div>
  `);
}

// ── Quick OPD — focused form ──
function showQuickOPD(){
  window._opdDirty = false;
  window._rxDrugs = []; // [{name, dose, freq, duration}]
  resetUploadImages();

  showModal('OPD — Digital Prescription Pad', `
    

    <div class="opd-section-hd">Patient</div>
    <div class="form-group">
      <input class="form-input" id="qopd-name" placeholder="Full Name *" autocapitalize="words" oninput="window._opdDirty=true">
    </div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
      <div class="form-group"><label class="form-label">Age</label><input class="form-input" id="qopd-age" type="number" inputmode="decimal" placeholder="35" oninput="window._opdDirty=true"></div>
      <div class="form-group"><label class="form-label">Sex</label>
        <select class="form-input" id="qopd-sex" onchange="window._opdDirty=true"><option value="M">Male</option><option value="F">Female</option><option value="Other">Other</option></select>
      </div>
      <div class="form-group"><label class="form-label">Contact</label><input class="form-input" id="qopd-contact" type="tel" inputmode="numeric" placeholder="Phone" oninput="window._opdDirty=true"></div>
    </div>

    <div class="opd-section-hd">Vitals</div>
    <div class="vital-strip">
      <div class="form-group"><label class="form-label">Wt (kg)</label><input class="form-input" id="qopd-wt" type="number" inputmode="decimal" placeholder="70"></div>
      <div class="form-group"><label class="form-label">BP</label><input class="form-input" id="qopd-bp" placeholder="120/80" inputmode="text"></div>
      <div class="form-group"><label class="form-label">Pulse</label><input class="form-input" id="qopd-hr" type="number" inputmode="decimal" placeholder="80"></div>
      <div class="form-group"><label class="form-label">Temp °C</label><input class="form-input" id="qopd-temp" type="number" step="0.1" inputmode="decimal" placeholder="37.0"></div>
    </div>

    <div class="opd-section-hd">Chief Complaints</div>
    <textarea class="form-input auto-textarea" id="qopd-cc"
      placeholder="e.g. Fever since 3 days, headache, bodyache…"
      oninput="window._opdDirty=true;autoResize(this)"></textarea>

    <div class="opd-section-hd">Examination</div>
    <textarea class="form-input auto-textarea" id="qopd-exam"
      placeholder="General: Conscious, oriented… CVS: S1S2 heard… RS: NVBS…"
      oninput="window._opdDirty=true;autoResize(this)"></textarea>

    <div class="opd-section-hd">Diagnosis / Impression</div>
    <textarea class="form-input auto-textarea" id="qopd-dx"
      placeholder="1. Viral URTI\n2. Rule out Dengue"
      oninput="window._opdDirty=true;autoResize(this)"></textarea>

    <div class="opd-section-hd">Rx — Treatment Plan</div>
    <div class="rx-section">
      <div id="qopd-drug-list"></div>

      <div class="rx-search-wrap">
        <input class="form-input" id="qopd-rx-input"
          placeholder="Type drug name to add…"
          autocomplete="off" autocapitalize="words"
          oninput="opdRxSearch(this.value)"
          onkeydown="if(event.key==='Enter'){event.preventDefault();opdRxAddManual()}"
          onfocus="opdRxSearch(this.value)">
        <div id="qopd-rx-dropdown" class="rx-dropdown" style="display:none"></div>
      </div>

      <div style="margin-top:10px">
        <label class="form-label" style="margin-bottom:4px">Advice / Instructions</label>
        <textarea class="form-input auto-textarea" id="qopd-advice"
          placeholder="Low salt diet, avoid cold water, rest…"
          oninput="autoResize(this)"></textarea>
      </div>
    </div>

    <div class="opd-section-hd">Follow-up</div>
    <div style="display:flex;gap:8px;align-items:flex-end">
      <div class="form-group" style="flex:1"><label class="form-label">Next Follow-up Date</label>
        <input class="form-input" id="qopd-fudate" type="date">
      </div>
      <div class="form-group" style="flex:2"><label class="form-label">Instructions</label>
        <input class="form-input" id="qopd-funote" placeholder="Bring reports, fasting…">
      </div>
    </div>

    ${uploadBlock('opd-img-preview')}

    <div style="display:flex;gap:8px;margin-top:14px" class="no-print">
      <button class="btn btn-primary btn-full" onclick="saveQuickOPD()">Save</button>
      <button class="btn btn-ghost btn-sm" onclick="saveQuickOPD(true)" style="white-space:nowrap">Save + Print</button>
    </div>
    <div style="height:8px"></div>
  `);
}

function autoResize(el){
  el.style.height='auto';
  el.style.height=Math.max(44,el.scrollHeight)+'px';
}

function opdRxSearch(q){
  const dd = document.getElementById('qopd-rx-dropdown');
  if(!dd) return;
  if(!q || q.length < 1){ dd.style.display='none'; return; }
  const qLow = q.toLowerCase();
  // Build flat drug list from DRUG_QUICKPICKS
  const matches = [];
  Object.values(DRUG_QUICKPICKS).forEach(groups=>{
    Object.values(groups).forEach(drugs=>{
      drugs.forEach(d=>{ if(d.toLowerCase().includes(qLow)) matches.push(d); });
    });
  });
  // Custom drugs
  (DB.customDrugs||[]).forEach(d=>{ if(d.name.toLowerCase().includes(qLow)) matches.push(d.name+'★'); });
  const top = [...new Set(matches)].slice(0,10);
  if(!top.length){ dd.style.display='none'; return; }
  dd.style.display='block';
  dd.innerHTML = top.map(d=>`<div class="rx-dd-item" onclick="opdRxSelect('${esc(d)}')">${esc(d)}</div>`).join('');
}

function opdRxSelect(drug){
  const dd = document.getElementById('qopd-rx-dropdown');
  if(dd) dd.style.display='none';
  const inp = document.getElementById('qopd-rx-input');
  if(inp) inp.value='';
  // Parse name/dose/route/freq from quickpick string
  const parts = drug.replace('★','').split(' ');
  const routes = ['IV','PO','SC','IM','NEB','SL','TD','Inhaled'];
  const freqs  = ['OD','BD','TDS','QID','STAT','SOS','Weekly','Infusion'];
  let name='', dose='', route='PO', freq='OD';
  parts.forEach((p,i)=>{
    if(routes.includes(p.toUpperCase())) route=p;
    else if(freqs.includes(p.toUpperCase())) freq=p;
    else if(i===0) name=p;
    else if(/\d/.test(p)&&!dose) dose=p;
  });
  if(!name) name=parts[0]||drug;
  const fullName = parts.slice(0, parts.findIndex(p=>routes.includes(p.toUpperCase())||freqs.includes(p.toUpperCase()))||parts.length).join(' ') || drug;

  if(!window._rxDrugs) window._rxDrugs=[];
  window._rxDrugs.push({id:uid(), name:fullName.replace('★',''), dose, route, freq, duration:'', instructions:''});
  renderRxDrugList();
  window._opdDirty=true;
}

function opdRxAddManual(){
  const inp = document.getElementById('qopd-rx-input');
  const val = inp?.value?.trim();
  if(!val) return;
  if(!window._rxDrugs) window._rxDrugs=[];
  window._rxDrugs.push({id:uid(), name:val, dose:'', route:'PO', freq:'OD', duration:'', instructions:''});
  renderRxDrugList();
  inp.value='';
  const dd=document.getElementById('qopd-rx-dropdown');
  if(dd) dd.style.display='none';
  window._opdDirty=true;
}

function removeRxDrug(id){
  window._rxDrugs=(window._rxDrugs||[]).filter(d=>d.id!==id);
  renderRxDrugList();
}

function renderRxDrugList(){
  const el=document.getElementById('qopd-drug-list');
  if(!el) return;
  if(!window._rxDrugs?.length){ el.innerHTML=''; return; }
  el.innerHTML = window._rxDrugs.map((d,i)=>`
    <div class="drug-row">
      <div style="font-size:11px;color:var(--primary);font-weight:800;width:18px;flex-shrink:0">${i+1}</div>
      <div style="flex:1;min-width:0">
        <div class="drug-name-badge">${esc(d.name)}</div>
        <div style="display:flex;gap:5px;margin-top:4px;flex-wrap:wrap">
          <input placeholder="Dose" value="${esc(d.dose)}" oninput="window._rxDrugs[${i}].dose=this.value"
            style="width:70px;background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 7px;font-size:12px;color:var(--text)">
          <select oninput="window._rxDrugs[${i}].route=this.value"
            style="background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 6px;font-size:12px;color:var(--text)">
            ${['PO','IV','SC','IM','NEB','SL','TD'].map(r=>`<option ${d.route===r?'selected':''}>${r}</option>`).join('')}
          </select>
          <select oninput="window._rxDrugs[${i}].freq=this.value"
            style="background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 6px;font-size:12px;color:var(--text)">
            ${['OD','BD','TDS','QID','SOS','STAT','Weekly'].map(f=>`<option ${d.freq===f?'selected':''}>${f}</option>`).join('')}
          </select>
          <input placeholder="Duration" value="${esc(d.duration)}" oninput="window._rxDrugs[${i}].duration=this.value"
            style="width:75px;background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 7px;font-size:12px;color:var(--text)">
        </div>
      </div>
      <button class="drug-remove" onclick="removeRxDrug('${d.id}')">×</button>
    </div>`).join('');
}

function saveQuickOPD(andPrint=false){
  // Dirty guard
  if(!document.getElementById('qopd-name')?.value?.trim()){
    showToast('Patient name required'); return;
  }
  const cc = document.getElementById('qopd-cc')?.value?.trim();
  if(!cc){ showToast('Chief complaints required'); return; }

  const pid = uid();
  const now = new Date();
  const vitals = {};
  const bp=document.getElementById('qopd-bp')?.value; if(bp)vitals.bp=bp;
  const hr=document.getElementById('qopd-hr')?.value; if(hr)vitals.hr=hr;
  const temp=document.getElementById('qopd-temp')?.value; if(temp)vitals.temp=temp;
  const wt=document.getElementById('qopd-wt')?.value;

  const exam = document.getElementById('qopd-exam')?.value?.trim()||'';
  const dxRaw = document.getElementById('qopd-dx')?.value?.trim()||'';
  const diagnoses = dxRaw ? dxRaw.split('\n').map(d=>d.replace(/^\d+\.\s*/,'').trim()).filter(Boolean) : [];
  const advice = document.getElementById('qopd-advice')?.value?.trim()||'';
  const fuDate = document.getElementById('qopd-fudate')?.value||'';
  const fuNote = document.getElementById('qopd-funote')?.value||'';
  const hx = '';
  const photos = [...(window._uploadedImages||[])].map(ph=>({id:ph.id,b64:ph.b64,kb:ph.kb}));

  // Build plan text from drug list
  const rxText = (window._rxDrugs||[]).map((d,i)=>
    `${i+1}. ${d.name}${d.dose?' '+d.dose:''} ${d.route} ${d.freq}${d.duration?' × '+d.duration:''}`
  ).join('\n');
  const fullPlan = [rxText, advice].filter(Boolean).join('\n\n');

  // Build treatments from drug list
  const treatments = (window._rxDrugs||[]).map(d=>({
    id:uid(), category:'Other', name:d.name, dose:d.dose||'', route:d.route||'PO',
    freq:d.freq||'OD', startDate:today(), stopped:false,
    indication:'OPD', targetDays:null
  }));

  const p = {
    id:pid, name:document.getElementById('qopd-name')?.value?.trim(),
    age:document.getElementById('qopd-age')?.value||'',
    sex:document.getElementById('qopd-sex')?.value||'M',
    contact:document.getElementById('qopd-contact')?.value||'',
    admitDate:today(), currentWard:'OPD', bed:'',
    comorbidities:'', allergies:'NKDA', referredBy:'',
    ipdNo:'', uhidNo:'', category:'Cash', modeOfArrival:'Walk-in',
    departments:['Medicine'], diagnoses,
    admissionHistory:{chiefComplaints:[{complaint:cc,duration:'today'}],hpi:'',familyHistory:'',socialHistory:{},generalExam:{},systemicExam:{}},
    treatments, investigations:[], movements:[],
    notes:[{id:uid(),timestamp:now.toISOString(),vitals,io:{},
      subjective:cc+(exam?'\nExam: '+exam:''),plan:fullPlan,photos}],
    glucoseLog:[], opdVisits:[], discharged:false, customDrugs:undefined
  };

  const encounter=createEncounter(pid,'opd',{
    legacyRef:'legacy-primary:'+pid,
    status:'completed',
    startDate:today(),
    endDate:today(),
    ward:'OPD',
    diagnoses,
    notes:p.notes,
    treatments,
    followUpDate:fuDate,
    followUpNote:fuNote
  });
  p.lastOpdEncounterId=encounter.id;
  DB.patients.push(p);

  if(fuDate){
    const visit={id:uid(),timestamp:now.toISOString(),date:today(),
      cc,vitals,exam,diagnosis:diagnoses.join(', '),
      medications:treatments.map(t=>({...t,action:'continue',newDose:'',newFreq:'',duration:t.duration||''})),
      newMedications:[],investigations:[],
      advice,plan:fullPlan,followUpDate:fuDate,followUpNote:fuNote};
    p.opdVisits.push(visit);
  }

  dbSave();
  window._rxDrugs=[];
  window._opdDirty=false;
  resetUploadImages();
  closeModal();

  if(andPrint && p.opdVisits.length){
    generateOpdPrescription(pid, p.opdVisits[0]);
  }
  navigate('patient-detail',{id:pid,subTab:'overview'});
  showToast('OPD saved: '+p.name);
}

function saveQuickOPDAndPrint(){ saveQuickOPD(true); }


// ── Quick Follow-up search modal ──
function showQuickFollowup(){
  showModal('Follow-up', `
    <div style="font-size:13px;color:var(--text-dim);margin-bottom:10px">Find an existing patient</div>
    <div style="position:relative;margin-bottom:12px">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--text-muted)" stroke-width="2" style="position:absolute;left:12px;top:50%;transform:translateY(-50%)"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
      <input class="form-input" id="qfu-search" placeholder="Name or diagnosis…" style="padding-left:36px" autocomplete="off"
        oninput="qfuSearch(this.value)" autofocus>
    </div>
    <div id="qfu-results"></div>
  `);
  setTimeout(()=>document.getElementById('qfu-search')?.focus(), 100);
}

function qfuSearch(q){
  const el = document.getElementById('qfu-results');
  if(!el) return;
  if(!q || q.length < 2){ el.innerHTML = ''; return; }
  const matches = DB.patients.filter(p =>
    p.name?.toLowerCase().includes(q.toLowerCase()) ||
    (p.diagnoses||[]).some(d=>d.toLowerCase().includes(q.toLowerCase()))
  ).slice(0, 8);
  if(!matches.length){
    el.innerHTML = `<div style="font-size:13px;color:var(--text-muted);padding:8px 0">No patients found</div>`;
    return;
  }
  el.innerHTML = matches.map(p=>`
    <div onclick="qfuSelect('${p.id}')"
      style="padding:11px 12px;background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-xs);margin-bottom:6px;cursor:pointer">
      <div style="display:flex;justify-content:space-between;align-items:center">
        <div>
          <div style="font-weight:700;font-size:14px;color:var(--text)">${esc(p.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex} · ${p.discharged?'DC '+fmtDate(p.dischargeDate):'Day '+daysSince(p.admitDate)}</div>
          <div style="font-size:12px;color:var(--text-dim);margin-top:1px">${esc((p.diagnoses||[]).join(', '))||'No diagnosis'}</div>
        </div>
        <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:10px;background:${p.discharged?'var(--surface3)':'color-mix(in srgb,var(--primary) 12%,transparent)'};color:${p.discharged?'var(--text-muted)':'var(--primary)'}">
          ${p.discharged?'DC':'Active'}
        </span>
      </div>
    </div>`).join('');
}

function qfuSelect(pid){
  const p = getPatient(pid);
  if(!p) return;

  const lastNote = (p.notes||[]).slice().sort(sortByDateDesc)[0];
  const lastVisit = (p.opdVisits||[]).slice().sort(sortByDateDesc)[0];
  const lastDx = (p.diagnoses||[]).join('\n')||'';
  const activeMeds = getTreatments(p).filter(t=>!t.stopped);
  const lastRxText = activeMeds.map((m,i)=>
    `${i+1}. ${m.name}${m.dose?' '+m.dose:''} ${m.route||''} ${m.freq||''}`.trim()
  ).join('\n');

  document.getElementById('qfu-results').innerHTML='';
  document.getElementById('qfu-search').value = p.name;

  const overlay = document.getElementById('modal-overlay');
  if(!overlay) return;
  overlay.querySelector('.modal-title').textContent = 'Follow-up — '+p.name;
  overlay.querySelector('.modal-body').innerHTML = `
    

    <div style="background:var(--surface2);border:1px solid var(--border);border-left:3px solid var(--accent);border-radius:var(--radius-xs);padding:10px 12px;margin-bottom:12px">
      <div style="display:flex;justify-content:space-between;align-items:flex-start">
        <div>
          <div style="font-weight:800;font-size:15px;color:var(--text)">${esc(p.name)}</div>
          <div style="font-size:11px;color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex} · Last: ${lastNote?ft(lastNote.timestamp):'Never'}</div>
        </div>
        <span style="font-size:11px;font-weight:700;padding:3px 9px;border-radius:10px;background:${p.discharged?'var(--surface3)':'color-mix(in srgb,var(--primary) 12%,transparent)'};color:${p.discharged?'var(--text-muted)':'var(--primary)'}">
          ${p.discharged?'DC':'Active'}
        </span>
      </div>
      ${lastDx?`<div style="font-size:12px;color:var(--text-dim);margin-top:6px"><b>Dx:</b> ${esc(lastDx.replace(/\n/g,', '))}</div>`:''}
      ${activeMeds.length?`
        <div style="margin-top:8px;display:flex;align-items:center;justify-content:space-between">
          <div style="font-size:11px;color:var(--text-muted)">On ${activeMeds.length} medication${activeMeds.length>1?'s':''}: ${activeMeds.slice(0,3).map(m=>esc(m.name.split(' ')[0])).join(', ')}${activeMeds.length>3?'…':''}</div>
          <button onclick="copyLastRx()" class="no-print"
            style="background:var(--surface3);border:1px solid var(--accent)44;border-radius:6px;padding:4px 10px;color:var(--accent);font-size:11px;font-weight:700;cursor:pointer;white-space:nowrap">
            Copy Last Rx
          </button>
        </div>`:''}
    </div>

    <div class="fu-section-hd">Vitals</div>
    <div style="display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:7px;margin-bottom:4px">
      <div class="form-group"><label class="form-label">Wt (kg)</label><input class="form-input" id="fu-v-wt" type="number" inputmode="decimal" placeholder="70"></div>
      <div class="form-group"><label class="form-label">BP</label><input class="form-input" id="fu-v-bp" placeholder="120/80" inputmode="text"></div>
      <div class="form-group"><label class="form-label">Pulse</label><input class="form-input" id="fu-v-hr" type="number" inputmode="decimal" placeholder="72"></div>
      <div class="form-group"><label class="form-label">Temp °C</label><input class="form-input" id="fu-v-temp" type="number" step="0.1" inputmode="decimal" placeholder="37"></div>
    </div>

    <div class="fu-section-hd">Today's Complaints</div>
    <textarea class="form-input" id="fu-note-subj"
      placeholder="Patient reports… Feeling better since last visit… New complaint…"
      style="min-height:65px;resize:none"
      oninput="this.style.height='auto';this.style.height=Math.max(65,this.scrollHeight)+'px';window._opdDirty=true"></textarea>

    <div class="fu-section-hd">Examination</div>
    <textarea class="form-input" id="fu-exam"
      placeholder="Gen: Comfortable, afebrile… CVS: S1S2 normal…"
      style="min-height:50px;resize:none"
      oninput="this.style.height='auto';this.style.height=Math.max(50,this.scrollHeight)+'px'"></textarea>

    <div class="fu-section-hd">Diagnosis</div>
    <textarea class="form-input" id="fu-dx"
      style="min-height:44px;resize:none"
      oninput="this.style.height='auto';this.style.height=Math.max(44,this.scrollHeight)+'px'">${esc(lastDx)}</textarea>

    <div class="fu-section-hd">Rx — Treatment Plan</div>
    <div class="fu-rx-section">
      <div id="fu-drug-list"></div>
      <div style="position:relative">
        <input class="form-input" id="fu-rx-input"
          placeholder="Type drug name to add…"
          autocomplete="off" autocapitalize="words"
          oninput="fuRxSearch(this.value)"
          onkeydown="if(event.key==='Enter'){event.preventDefault();fuRxAddManual()}">
        <div id="fu-rx-dropdown" class="rx-dropdown" style="display:none"></div>
      </div>
      <div style="margin-top:8px">
        <textarea class="form-input" id="fu-note-plan"
          placeholder="Continue Rx… Add advice… Review labs in 2 weeks…"
          style="min-height:55px;resize:none"
          oninput="this.style.height='auto';this.style.height=Math.max(55,this.scrollHeight)+'px'"></textarea>
      </div>
    </div>

    <div style="display:flex;gap:8px;align-items:flex-end;margin-bottom:8px">
      <div class="form-group" style="flex:1"><label class="form-label">Next Follow-up</label>
        <input class="form-input" id="fu-fudate" type="date">
      </div>
      <div class="form-group" style="flex:2"><label class="form-label">Instructions</label>
        <input class="form-input" id="fu-funote" placeholder="Bring reports, fasting…">
      </div>
    </div>

    ${uploadBlock('fu-img-preview')}

    <div style="display:flex;gap:8px;margin-top:4px" class="no-print">
      <button class="btn btn-primary btn-full" onclick="saveFollowUpNote('${pid}')">Save Follow-up</button>
      <button class="btn btn-ghost btn-sm" onclick="window.print()" style="white-space:nowrap">Print Rx</button>
      <button class="btn btn-ghost btn-sm" onclick="navigate('patient-detail',{id:'${pid}'})" style="white-space:nowrap">Full Record</button>
    </div>
  `;

  // Init drug list and copy last Rx data into memory
  window._fuDrugs = activeMeds.map(m=>({
    id:uid(), name:m.name, dose:m.dose||'', route:m.route||'PO', freq:m.freq||'OD', duration:''
  }));
  window._fuLastRxText = lastRxText;
  renderFuDrugList();
  resetUploadImages();
}

// Copy last Rx into plan textarea (append)
function copyLastRx(){
  const plan = document.getElementById('fu-note-plan');
  if(!plan||!window._fuLastRxText) return;
  plan.value = plan.value ? plan.value + '\n\n' + window._fuLastRxText : window._fuLastRxText;
  plan.style.height='auto';
  plan.style.height=Math.max(55,plan.scrollHeight)+'px';
  showToast('Last Rx copied to plan');
}

// Follow-up Rx drug search (reuse opdRxSearch logic)
function fuRxSearch(q){
  const dd = document.getElementById('fu-rx-dropdown');
  if(!dd) return;
  if(!q||q.length<1){dd.style.display='none';return;}
  const qLow=q.toLowerCase();
  const matches=[];
  Object.values(DRUG_QUICKPICKS).forEach(groups=>{
    Object.values(groups).forEach(drugs=>{
      drugs.forEach(d=>{if(d.toLowerCase().includes(qLow))matches.push(d);});
    });
  });
  (DB.customDrugs||[]).forEach(d=>{if(d.name.toLowerCase().includes(qLow))matches.push(d.name+'★');});
  const top=[...new Set(matches)].slice(0,10);
  if(!top.length){dd.style.display='none';return;}
  dd.style.display='block';
  dd.innerHTML=top.map(d=>`<div class="rx-dd-item" onclick="fuRxSelect('${esc(d)}')">${esc(d)}</div>`).join('');
}

function fuRxSelect(drug){
  const dd=document.getElementById('fu-rx-dropdown');if(dd)dd.style.display='none';
  const inp=document.getElementById('fu-rx-input');if(inp)inp.value='';
  const parts=drug.replace('★','').split(' ');
  const routes=['IV','PO','SC','IM','NEB','SL','TD','Inhaled'];
  const freqs=['OD','BD','TDS','QID','STAT','SOS','Weekly'];
  let route='PO',freq='OD',dose='';
  parts.forEach(p=>{if(routes.includes(p.toUpperCase()))route=p;else if(freqs.includes(p.toUpperCase()))freq=p;else if(/\d/.test(p)&&!dose)dose=p;});
  const name=parts.slice(0,parts.findIndex(p=>routes.includes(p.toUpperCase())||freqs.includes(p.toUpperCase()))!=-1?parts.findIndex(p=>routes.includes(p.toUpperCase())||freqs.includes(p.toUpperCase())):parts.length).join(' ')||drug.replace('★','');
  if(!window._fuDrugs)window._fuDrugs=[];
  window._fuDrugs.push({id:uid(),name,dose,route,freq,duration:''});
  renderFuDrugList();
}

function fuRxAddManual(){
  const inp=document.getElementById('fu-rx-input');
  const val=inp?.value?.trim();if(!val)return;
  if(!window._fuDrugs)window._fuDrugs=[];
  window._fuDrugs.push({id:uid(),name:val,dose:'',route:'PO',freq:'OD',duration:''});
  renderFuDrugList();inp.value='';
  const dd=document.getElementById('fu-rx-dropdown');if(dd)dd.style.display='none';
}

function removeFuDrug(id){
  window._fuDrugs=(window._fuDrugs||[]).filter(d=>d.id!==id);
  renderFuDrugList();
}

function renderFuDrugList(){
  const el=document.getElementById('fu-drug-list');if(!el)return;
  if(!window._fuDrugs?.length){el.innerHTML='';return;}
  el.innerHTML=window._fuDrugs.map((d,i)=>`
    <div class="drug-row">
      <div style="font-size:11px;color:var(--primary);font-weight:800;width:18px;flex-shrink:0">${i+1}</div>
      <div style="flex:1;min-width:0">
        <div class="drug-name-badge">${esc(d.name)}</div>
        <div style="display:flex;gap:5px;margin-top:4px;flex-wrap:wrap">
          <input placeholder="Dose" value="${esc(d.dose)}" oninput="window._fuDrugs[${i}].dose=this.value"
            style="width:70px;background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 7px;font-size:12px;color:var(--text)">
          <select oninput="window._fuDrugs[${i}].route=this.value"
            style="background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 6px;font-size:12px;color:var(--text)">
            ${['PO','IV','SC','IM','NEB','SL','TD'].map(r=>`<option ${d.route===r?'selected':''}>${r}</option>`).join('')}
          </select>
          <select oninput="window._fuDrugs[${i}].freq=this.value"
            style="background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 6px;font-size:12px;color:var(--text)">
            ${['OD','BD','TDS','QID','SOS','STAT','Weekly'].map(f=>`<option ${d.freq===f?'selected':''}>${f}</option>`).join('')}
          </select>
          <input placeholder="Duration" value="${esc(d.duration||'')}" oninput="window._fuDrugs[${i}].duration=this.value"
            style="width:75px;background:var(--surface2);border:1px solid var(--border);border-radius:5px;padding:3px 7px;font-size:12px;color:var(--text)">
        </div>
      </div>
      <button class="drug-remove" onclick="removeFuDrug('${d.id}')">×</button>
    </div>`).join('');
}

function saveFollowUpNote(pid){
  const p = getPatient(pid); if(!p) return;
  const subj = document.getElementById('fu-note-subj')?.value||'';
  const exam = document.getElementById('fu-exam')?.value||'';
  const dxRaw = document.getElementById('fu-dx')?.value?.trim()||'';
  const plan = document.getElementById('fu-note-plan')?.value||'';
  const fuDate = document.getElementById('fu-fudate')?.value||'';
  const fuNote = document.getElementById('fu-funote')?.value||'';
  const vitals = {};
  const bp=document.getElementById('fu-v-bp')?.value; if(bp)vitals.bp=bp;
  const hr=document.getElementById('fu-v-hr')?.value; if(hr)vitals.hr=hr;
  const temp=document.getElementById('fu-v-temp')?.value; if(temp)vitals.temp=temp;

  // Build Rx text from drug list
  const rxLines = (window._fuDrugs||[]).map((d,i)=>
    `${i+1}. ${d.name}${d.dose?' '+d.dose:''} ${d.route} ${d.freq}${d.duration?' × '+d.duration:''}`
  ).join('\n');
  const fullPlan = [rxLines, plan].filter(Boolean).join('\n\n');

  // Update diagnoses
  if(dxRaw) p.diagnoses = dxRaw.split('\n').map(d=>d.replace(/^\d+\.\s*/,'').trim()).filter(Boolean);

  const photos=[...(window._uploadedImages||[])].map(ph=>({id:ph.id,b64:ph.b64,kb:ph.kb}));
  const fuDrugsSnapshot=cloneData(window._fuDrugs)||[];
  window._uploadedImages=[]; window._fuDrugs=[];
  if(!p.notes)p.notes=[];
  const followNote={id:uid(),timestamp:new Date().toISOString(),vitals,io:{},
    subjective:subj+(exam?'\nExam: '+exam:''),plan:fullPlan,photos};
  p.notes.push(followNote);
  createEncounter(pid,'followup',{
    status:'completed',
    startDate:today(),
    endDate:today(),
    sourceEncounterId:getLatestEncounter(pid)?.id||null,
    diagnoses:p.diagnoses||[],
    notes:[followNote],
    treatments:fuDrugsSnapshot,
    followUpDate:fuDate,
    followUpNote:fuNote
  });

  // Add OPD visit record if follow-up date set
  if(fuDate){
    if(!p.opdVisits)p.opdVisits=[];
    p.opdVisits.push({id:uid(),timestamp:new Date().toISOString(),date:today(),
      cc:subj,vitals,exam,diagnosis:p.diagnoses.join(', '),
      medications:fuDrugsSnapshot,newMedications:[],investigations:[],
      advice:'',plan:fullPlan,followUpDate:fuDate,followUpNote:fuNote});
  }

  dbSave(); window._opdDirty=false;
  closeModal();
  navigate('patient-detail',{id:pid,subTab:'notes'});
  showToast('Follow-up saved');
}



// ══════════════════════════════════════════════════
//  AI AUTO-FILL + IMAGE UPLOAD SYSTEM
// ══════════════════════════════════════════════════

window._uploadedImages = []; // {id, b64, kb, name}

function resetUploadImages(){ window._uploadedImages = []; }

// Image picker + compress
async function handleImageUpload(inputEl, containerId){
  const files = Array.from(inputEl.files);
  if(!files.length) return;
  const btn = document.getElementById('ai-process-btn');
  if(btn) btn.style.display = 'none';

  for(const file of files){
    try{
      const {b64, kb} = await compressImageToBase64(file, 150);
      window._uploadedImages.push({id:uid(), b64, kb, name:file.name});
    }catch(e){ showToast('Error: '+file.name); }
  }
  inputEl.value='';
  renderUploadPreviews(containerId);

  // Show process button if we have images and API key
  if(window._uploadedImages.length && DB.settings?.claudeKey){
    const btn2 = document.getElementById('ai-process-btn');
    if(btn2) btn2.style.display='flex';
  }
}

function renderUploadPreviews(containerId){
  const el = document.getElementById(containerId);
  if(!el) return;
  if(!window._uploadedImages.length){ el.innerHTML=''; return; }
  el.innerHTML = `<div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:8px">
    ${window._uploadedImages.map(img=>`
      <div style="position:relative">
        <img src="${img.b64}" style="width:70px;height:70px;object-fit:cover;border-radius:8px;border:1px solid var(--border);cursor:pointer"
          onclick="viewNotePhoto('${img.id}')" />
        <button onclick="removeUploadImg('${img.id}','${containerId}')"
          style="position:absolute;top:-5px;right:-5px;width:20px;height:20px;border-radius:50%;background:var(--danger);border:none;color:#fff;font-size:12px;cursor:pointer;line-height:1">×</button>
        <div style="font-size:9px;color:var(--text-muted);text-align:center;margin-top:2px">${img.kb}KB</div>
      </div>`).join('')}
  </div>`;
  // Cache for viewing
  window._uploadedImages.forEach(img => {
    if(!window._photoCache) window._photoCache={};
    if(!window._photoCache['upload']) window._photoCache['upload']={};
    window._photoCache['upload'][img.id] = img.b64;
  });
}

function removeUploadImg(id, containerId){
  window._uploadedImages = window._uploadedImages.filter(i=>i.id!==id);
  renderUploadPreviews(containerId);
  if(!window._uploadedImages.length){
    const btn = document.getElementById('ai-process-btn');
    if(btn) btn.style.display='none';
  }
}

// The upload + process UI block — reusable in any form
function uploadBlock(containerId){
  return `
  <div style="margin:14px 0">
    <div style="height:1px;background:var(--border);margin-bottom:14px"></div>
    <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:8px">
      <div style="font-size:11px;font-weight:700;color:var(--text-muted);text-transform:uppercase;letter-spacing:1px">Upload Records</div>
    </div>
    <label style="display:flex;align-items:center;gap:10px;background:var(--surface2);border:1px dashed var(--border);border-radius:var(--radius-sm);padding:11px 14px;cursor:pointer;margin-bottom:8px">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--primary)" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><polyline points="21 15 16 10 5 21"/></svg>
      <div>
        <div style="font-size:13px;font-weight:600;color:var(--text)">Attach Reports / Prescriptions</div>
        <div style="font-size:11px;color:var(--text-muted)">Old prescriptions, lab reports, X-rays</div>
      </div>
      <input type="file" accept="image/*" multiple style="display:none" onchange="handleImageUpload(this,'${containerId}')">
    </label>
    <div id="${containerId}"></div>
    <button id="ai-process-btn"
      style="display:none;width:100%;margin-top:10px;background:linear-gradient(135deg,#0d2e3b,#0f3d52);border:1px solid var(--primary)55;border-radius:var(--radius-sm);padding:12px 16px;color:var(--primary);font-size:13px;font-weight:700;cursor:pointer;align-items:center;gap:8px;justify-content:center;animation:aiGlow 2s ease-in-out infinite"
      onclick="processWithAI('${containerId}')">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
      Process with AI — Auto-fill form
    </button>
  </div>`;
}

// Core AI parse function — sends images to Claude Vision API
async function processWithAI(containerId){
  if(!window._uploadedImages.length){ showToast('No images uploaded'); return; }
  const apiKey = DB.settings?.claudeKey;
  if(!apiKey){ showToast('Add Claude API key in Settings'); return; }

  const btn = document.getElementById('ai-process-btn');
  if(btn){ btn.disabled=true; btn.innerHTML='<span style="animation:spin 1s linear infinite;display:inline-block">⟳</span> AI analyzing medical records…'; }

  // Build content with all images
  const imgContent = window._uploadedImages.map(img=>({
    type:'image',
    source:{type:'base64', media_type:'image/jpeg', data:img.b64.split(',')[1]||img.b64}
  }));

  const systemPrompt = `You are a medical document parser. Extract information from the uploaded medical records (prescriptions, lab reports, discharge summaries, etc.) and return ONLY a JSON object with these exact keys:
{
  "complaints": "extracted chief complaints or symptoms as comma-separated string",
  "history": "relevant past history, comorbidities, surgical history",
  "diagnosis": "diagnosis or impression if found",
  "vitals": {"bp":"", "hr":"", "spo2":"", "temp":"", "rr":""},
  "medications": ["Tab Drug 500mg OD", "Cap Drug 250mg BD"],
  "investigations": ["Hb: 10.2 g/dL", "Sugar fasting: 180 mg/dL", "Na: 138 mEq/L"],
  "plan": "any follow-up instructions or plan found"
}
Return ONLY valid JSON. No explanation. Empty string if not found.`;

  try{
    const res = await fetch('https://api.anthropic.com/v1/messages',{
      method:'POST',
      headers:{
        'Content-Type':'application/json',
        'x-api-key':apiKey,
        'anthropic-version':'2023-06-01',
        'anthropic-dangerous-direct-browser-access':'true'
      },
      body:JSON.stringify({
        model:'claude-sonnet-4-20250514',
        max_tokens:1000,
        system: systemPrompt,
        messages:[{role:'user', content:[
          ...imgContent,
          {type:'text', text:'Extract all medical information from these documents and return as JSON.'}
        ]}]
      })
    });

    const data = await res.json();
    const raw = data.content?.[0]?.text||'{}';
    const clean = raw.replace(/```json|```/g,'').trim();
    let parsed = {};
    try{ parsed = JSON.parse(clean); }catch(e){ showToast('AI parsing error — fill manually'); return; }

    applyAIFill(parsed);

    if(btn){ btn.disabled=false; btn.innerHTML='<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg> AI fill applied — review & edit'; btn.style.background='linear-gradient(135deg,#0d3b2e,#164a36)'; btn.style.color='var(--success)'; }
    showToast('AI auto-filled the form');

  }catch(e){
    if(btn){ btn.disabled=false; btn.innerHTML='⚡ Retry AI Processing'; }
    showToast('Network error — try again');
  }
}

// Apply parsed data to whichever form fields are active
function applyAIFill(parsed){
  const append = (id, val) => {
    if(!val) return;
    const el = document.getElementById(id);
    if(!el) return;
    el.value = el.value ? el.value + '\n' + val : val;
  };

  // OPD form fields
  if(parsed.complaints) append('qopd-cc', parsed.complaints);
  if(parsed.history)    append('qopd-hx', parsed.history);
  if(parsed.plan)       append('qopd-plan', parsed.plan);
  if(parsed.diagnosis){
    const dxEl = document.getElementById('qopd-dx');
    if(dxEl && !dxEl.value) dxEl.value = parsed.diagnosis;
  }

  // Vitals (OPD)
  if(parsed.vitals){
    ['bp','hr','spo2','temp','rr'].forEach(k=>{
      if(parsed.vitals[k]){
        const el = document.getElementById('qopd-'+k) || document.getElementById('v-'+k);
        if(el && !el.value) el.value = parsed.vitals[k];
      }
    });
  }

  // IPD note form
  if(parsed.complaints) append('n-subj', parsed.complaints);
  if(parsed.plan)       append('n-plan', parsed.plan);

  // Follow-up note
  if(parsed.complaints) append('fu-note-subj', parsed.complaints);
  if(parsed.plan)       append('fu-note-plan', parsed.plan);

  // Medications — build text
  if(parsed.medications?.length){
    const medText = parsed.medications.join('\n');
    append('qopd-plan', medText);
    append('n-plan', medText);
    append('fu-note-plan', medText);
  }

  // Investigations — show as info
  if(parsed.investigations?.length){
    const invText = 'Labs: ' + parsed.investigations.join(', ');
    append('qopd-hx', invText);
    append('n-subj', invText);
    append('fu-note-subj', invText);
  }
}

// CSS for glow animation (injected once)
(function injectCalcCSS(){
  if(document.getElementById('ai-glow-style')) return;
  const s = document.createElement('style');
  s.id = 'ai-glow-style';
  s.textContent = `
    @keyframes aiGlow{0%,100%{box-shadow:0 0 8px rgba(0,200,240,0.2)}50%{box-shadow:0 0 18px rgba(0,200,240,0.5),0 0 4px rgba(0,200,240,0.3)}}
    @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
  `;
  document.head.appendChild(s);
})();


