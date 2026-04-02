// -- Early function definitions (FAB handlers) --
// These must be defined before boot to be available on first interaction
window.showAdmitChoiceReady = false;
function showAdmitChoice(){
  // Delegate to actual implementation once loaded
  if(typeof _showAdmitChoiceImpl === 'function') {
    _showAdmitChoiceImpl();
  } else {
    showToast('Loading... Please try again.');
  }
}


// ==================================================
//  OPD VISIT
// ==================================================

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
    <div style="font-size:12px;color:var(--text-muted);margin-top:2px">${p.age}y ${p.sex}  -  ${esc((p.diagnoses||[]).join(', '))||'-'}</div>
    ${p.allergies&&!['none','nkda',''].includes((p.allergies||'').toLowerCase().trim())?`<div style="font-size:11px;color:var(--danger);font-weight:700;margin-top:4px">Allergy: ${esc(p.allergies)}</div>`:''}
  </div>

  ${secHd('Visit Details')}
  <div class="form-row">
    <div class="form-group"><label class="form-label">Date</label><input class="form-input" id="opd-date" type="date" value="${today()}"></div>
    <div class="form-group"><label class="form-label">Time</label><input class="form-input" id="opd-time" type="time" value="${hh}:${mm}"></div>
  </div>
  <div class="form-group"><label class="form-label">Chief Complaints</label>
    <textarea class="form-input" id="opd-cc" placeholder="e.g. Follow-up for HTN, knee pain worsening..." style="min-height:60px"></textarea></div>

  ${secHd('Vitals')}
  <div class="form-row">
    <div class="form-group"><label class="form-label">BP (mmHg)</label><input class="form-input" id="opd-bp" placeholder="120/80" inputmode="text"></div>
    <div class="form-group"><label class="form-label">HR (/min)</label><input class="form-input" id="opd-hr" type="number" inputmode="decimal" min="20" max="300" placeholder="72"><div class="val-hint">20-300</div></div>
  </div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">SpO2 (%)</label><input class="form-input" id="opd-spo2" type="number" inputmode="decimal" min="50" max="100" placeholder="98"><div class="val-hint">50-100</div></div>
    <div class="form-group"><label class="form-label">Temp ( deg C)</label><input class="form-input" id="opd-temp" type="number" inputmode="decimal" step="0.1" min="30" max="45" placeholder="37.0"><div class="val-hint">30-45</div></div>
  </div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">Weight (kg)</label><input class="form-input" id="opd-wt" type="number" inputmode="decimal" placeholder="70"></div>
    <div class="form-group"><label class="form-label">RR (/min)</label><input class="form-input" id="opd-rr" type="number" inputmode="decimal" min="4" max="80" placeholder="16"></div>
  </div>

  ${secHd('Assessment')}
  <div class="form-group"><label class="form-label">Examination findings</label>
    <textarea class="form-input" id="opd-exam" placeholder="General condition, relevant system findings..." style="min-height:65px"></textarea></div>
  <div class="form-group"><label class="form-label">Doctor's Assessment / Diagnosis</label>
    <textarea class="form-input" id="opd-dx" placeholder="Working diagnosis, clinical impression..." style="min-height:65px">${esc((p.diagnoses||[]).join('\n'))}</textarea></div>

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
      <div style="font-size:12px;color:var(--text-muted)">${esc([m.dose,m.route,m.freq].filter(Boolean).join('  -  '))}</div>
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
    <input class="form-input" id="opd-inv-input" placeholder="Type investigation name..." style="flex:1" onkeydown="if(event.key==='Enter'){event.preventDefault();addOpdInv()}">
    <button onclick="addOpdInv()" class="btn btn-ghost btn-sm">Add</button>
  </div>
  <div style="display:flex;flex-wrap:wrap;gap:5px;margin-top:8px">
    ${['CBC','LFT','RFT','HbA1c','Lipid Profile','TSH','Urine R/M','X-Ray','ECG','2D Echo','USG Abdomen'].map(t=>`<button onclick="addOpdInvQuick('${t}')" class="qpick-btn" style="font-size:11px">${t}</button>`).join('')}
  </div>

  ${secHd('Instructions & Follow-up')}
  <div class="form-group"><label class="form-label">Diet / Lifestyle Advice</label>
    <textarea class="form-input" id="opd-advice" placeholder="Low salt diet, fluid restriction, exercise..." style="min-height:55px"></textarea></div>
  <div class="form-group"><label class="form-label">Doctor's Note / Plan</label>
    <textarea class="form-input" id="opd-plan" placeholder="Overall management plan, referrals..." style="min-height:65px"></textarea></div>
  <div class="form-row">
    <div class="form-group"><label class="form-label">Next Follow-up Date</label><input class="form-input" id="opd-fu-date" type="date"></div>
    <div class="form-group"><label class="form-label">Follow-up Instructions</label><input class="form-input" id="opd-fu-note" placeholder="Bring reports, fasting..."></div>
  </div>

  ${secHd('Assist')}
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
  el.innerHTML=(window._opdInvs||[]).map(n=>`<span style="background:var(--surface2);border:1px solid var(--border);border-radius:20px;padding:4px 10px;font-size:12px;font-weight:600;display:flex;align-items:center;gap:6px">${esc(n)}<button onclick="removeOpdInv('${n}')" style="background:none;border:none;color:var(--danger);cursor:pointer;font-size:14px;padding:0;line-height:1">x</button></span>`).join('');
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
      <div><div style="font-weight:700">${esc(name)}</div><div style="font-size:12px;color:var(--text-muted)">${esc([med.dose,med.route,med.freq,med.duration].filter(Boolean).join('  -  '))}</div></div>
      <span style="font-size:11px;color:var(--success);font-weight:700">NEW</span>
    </div>`;
  }
  closeModal();
}

async function opdAiSuggest(pid, type){
  const p=getPatient(pid);if(!p)return;
  const el=document.getElementById('opd-ai-out');if(!el)return;
  const apiKey=DB.settings?.claudeKey||'';
  if(!apiKey){el.innerHTML=`<div style="color:var(--warning);font-size:13px;padding:8px">Add Claude API key in Settings.</div>`;return;}
  el.innerHTML=`<div class="loader"><span class="spinner"></span>Assist thinking...</div>`;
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
  }catch(e){el.innerHTML=`<div style="color:var(--danger);font-size:13px;padding:8px">Assist unavailable. Check internet.</div>`;}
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
  <title>OPD Prescription - ${p.name}</title>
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
      <div style="font-size:11px;color:#555;margin-top:3px">OPD Visit - ${visitDate}</div>
    </div>
    <div style="text-align:right;font-size:12px;color:#333">
      <div>Date: <b>${visitDate}</b></div>
    </div>
  </div>

  <div class="rx-symbol">Rx</div>

  <div class="pt-box">
    <div style="font-size:15px;font-weight:700">${esc(p.name)}</div>
    <div style="font-size:12px;color:#555;margin-top:3px">${p.age}y ${p.sex}  -  ${esc((p.diagnoses||[]).join(', '))||'-'}</div>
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
      <div class="med-detail">${esc([m.dose,m.route,m.freq].filter(Boolean).join('  -  '))}${m.duration?'  -  '+esc(m.duration):''}</div>
    </div>
  </div>`).join('')}`:''}

  ${(visit.investigations||[]).length?`<div class="sec-title">Investigations</div>
  <div style="padding:4px 0">${(visit.investigations||[]).map(i=>`<span class="inv-chip">${esc(i)}</span>`).join('')}</div>`:''}

  ${visit.advice?`<div class="sec-title">Advice</div><div class="advice-box">${esc(visit.advice).replace(/\n/g,'<br>')}</div>`:''}

  ${visit.plan?`<div style="margin-top:10px;font-size:13px"><b>Plan:</b> ${esc(visit.plan)}</div>`:''}

  ${visit.followUpDate?`<div style="margin-top:10px;font-size:13px;color:#1a5276;font-weight:700">Next Follow-up: ${new Date(visit.followUpDate).toLocaleDateString('en-IN',{day:'2-digit',month:'long',year:'numeric'})}${visit.followUpNote?' - '+visit.followUpNote:''}</div>`:''}

  <div class="footer">
    <div style="font-size:11px;color:#888">WardMD  -  ${visitDate}</div>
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
  showModal('OPD History - '+p.name,`
    <div style="max-height:70vh;overflow-y:auto">
    ${visits.map(v=>`
      <div style="background:var(--surface2);border:1px solid var(--border);border-radius:var(--radius-sm);padding:12px;margin-bottom:8px">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px">
          <div style="font-weight:700;font-size:14px">${fmtDate(v.date)}</div>
          <button onclick="generateOpdPrescriptionById('${pid}','${v.id}')" class="btn btn-ghost btn-sm" style="font-size:11px">Print Rx</button>
        </div>
        ${v.cc?`<div style="font-size:12px;color:var(--text-dim);margin-bottom:4px">${esc(v.cc.slice(0,80))}${v.cc.length>80?'...':''}</div>`:''}
        ${v.vitals?.bp?`<div style="font-size:11px;color:var(--text-muted)">BP: ${v.vitals.bp}  -  HR: ${v.vitals.hr||'-'}</div>`:''}
        ${v.plan?`<div style="font-size:12px;color:var(--text-dim);margin-top:4px">Plan: ${esc(v.plan.slice(0,100))}...</div>`:''}
        ${v.followUpDate?`<div style="font-size:11px;color:var(--primary);margin-top:4px;font-weight:700">Follow-up: ${fmtDate(v.followUpDate)}</div>`:''}
      </div>`).join('')}
    </div>
  `);
}


// ==================================================
//  VIEW: ARCHIVE
// ==================================================
// DRUG CATEGORIES + QUICK PICKS
// ==================================================
const CAT_CONFIG={'Antibiotic':{color:'#e63946',icon:'',abx:true},'Antidiabetic':{color:'#f4a261',icon:''},'Cardiac':{color:'#e84393',icon:''},'Antihypertensive':{color:'#9b5de5',icon:''},'ATT':{color:'#ff6b35',icon:''},'GI':{color:'#4cc9f0',icon:''},'Respiratory':{color:'#7ae582',icon:''},'IV Fluid':{color:'#00b4d8',icon:''},'Insulin':{color:'#ffd166',icon:''},'Special Protocol':{color:'#ff9f1c',icon:''},'Analgesic':{color:'#a8dadc',icon:''},'Other':{color:'#8ab4cc',icon:''}};
const DRUG_QUICKPICKS={'Antibiotic':{'Beta-lactams':['Amoxicillin-Clavulanate 625mg PO','Piperacillin-Tazobactam 4.5g IV','Ceftriaxone 1g IV','Ceftriaxone 2g IV','Cefuroxime 1.5g IV','Ceftazidime 1g IV','Cefoperazone-Sulbactam 1.5g IV','Meropenem 1g IV','Imipenem-Cilastatin 500mg IV','Ertapenem 1g IV'],'Anti-MRSA':['Vancomycin 1g IV','Teicoplanin 400mg IV','Linezolid 600mg IV','Linezolid 600mg PO','Colistin 2MU IV','Tigecycline 50mg IV'],'Oral':['Azithromycin 500mg PO','Doxycycline 100mg PO','Levofloxacin 750mg PO','Ciprofloxacin 500mg PO','Metronidazole 400mg PO'],'Antifungal':['Fluconazole 200mg IV','Fluconazole 150mg PO','Voriconazole 200mg IV','Amphotericin B 1mg/kg IV']},'Antidiabetic':{'Insulin':['Insulin Regular SC (Actrapid)','Insulin Glargine SC (Basalog)','Insulin NPH SC (Insulatard)','Insulin Aspart SC (Novorapid)','Insulin Lispro SC (Humalog)','Human Mixtard 30/70 SC'],'Oral':['Metformin 500mg PO','Metformin 1000mg PO','Glimepiride 1mg PO','Glimepiride 2mg PO','Glipizide 5mg PO','Gliclazide 80mg PO','Sitagliptin 100mg PO','Vildagliptin 50mg PO','Dapagliflozin 10mg PO','Empagliflozin 10mg PO','Pioglitazone 15mg PO']},'Cardiac':{'Antiplatelets/Statins':['Aspirin 75mg PO','Aspirin 150mg PO','Clopidogrel 75mg PO','Ticagrelor 90mg PO BD','Atorvastatin 40mg PO','Atorvastatin 80mg PO','Rosuvastatin 20mg PO','Rosuvastatin 40mg PO'],'BB/ACEi/ARB':['Metoprolol 25mg PO','Metoprolol 50mg PO','Carvedilol 3.125mg PO','Carvedilol 6.25mg PO','Bisoprolol 2.5mg PO','Bisoprolol 5mg PO','Ramipril 2.5mg PO','Ramipril 5mg PO','Enalapril 5mg PO','Telmisartan 40mg PO','Telmisartan 80mg PO'],'Diuretics/Others':['Furosemide 40mg PO','Furosemide 40mg IV','Furosemide 80mg IV','Torsemide 10mg PO','Spironolactone 25mg PO','Eplerenone 25mg PO','Digoxin 0.25mg PO','Amiodarone 200mg PO','Ivabradine 5mg PO']},'Antihypertensive':{'CCB/ARB':['Amlodipine 5mg PO','Amlodipine 10mg PO','Telmisartan 40mg PO','Telmisartan 80mg PO','Olmesartan 20mg PO','Losartan 50mg PO','Losartan 100mg PO','Cilnidipine 10mg PO'],'Others':['Hydrochlorothiazide 12.5mg PO','Chlorthalidone 12.5mg PO','Clonidine 100mcg PO','Prazosin 1mg PO','Hydralazine 25mg PO','Labetalol 100mg PO']},'ATT':{'Standard':['HRZE FDC Intensive phase PO','HR FDC Continuation phase PO','Isoniazid 300mg PO','Rifampicin 450mg PO','Rifampicin 600mg PO','Pyrazinamide 1500mg PO','Ethambutol 800mg PO','Pyridoxine 10mg PO'],'DR-TB':['Levofloxacin 750mg PO','Moxifloxacin 400mg PO','Linezolid 600mg PO','Clofazimine 100mg PO','Bedaquiline 400mg PO']},'GI':{'PPIs':['Pantoprazole 40mg IV','Pantoprazole 40mg PO','Rabeprazole 20mg PO','Omeprazole 20mg PO','Esomeprazole 40mg IV'],'Antiemetics':['Ondansetron 4mg IV','Ondansetron 8mg IV','Metoclopramide 10mg IV','Domperidone 10mg PO','Promethazine 25mg PO'],'Antispasmodics':['Hyoscine Butylbromide 20mg IV','Hyoscine Butylbromide 10mg PO','Dicyclomine 10mg PO','Mebeverine 135mg PO'],'Others':['Lactulose 15mL PO BD','Bisacodyl 10mg PO','Sucralfate 1g PO','Rifaximin 550mg PO','Norfloxacin 400mg PO']},'Respiratory':{'Bronchodilators':['Salbutamol 2.5mg NEB','Ipratropium 500mcg NEB','Salbutamol+Ipratropium NEB','Levosalbutamol 1.25mg NEB'],'Steroids':['Methylprednisolone 1mg/kg IV','Methylprednisolone 500mg IV','Prednisolone 40mg PO','Dexamethasone 8mg IV','Budesonide 1mg NEB'],'Others':['Aminophylline 250mg IV','Montelukast 10mg PO','N-Acetylcysteine 600mg PO']},'Analgesic':{'Common':['Paracetamol 1g IV','Paracetamol 650mg PO','Tramadol 50mg IV','Tramadol 100mg IV','Ibuprofen 400mg PO','Diclofenac 75mg IM','Morphine 5mg IV slow']},'IV Fluid':{'Isotonic':['Normal Saline 0.9% NS','Ringer Lactate RL','DNS 5% Dextrose NS','PlasmaLyte'],'Dextrose':['Dextrose 5% D5W','Dextrose 10% D10W','Dextrose 25% D25W'],'Colloids':['Human Albumin 20% 100mL','Hydroxyethyl Starch Voluven']},'Insulin':{'Protocols':['Insulin Regular IV Infusion DKA','Insulin Basal-Bolus SC','Sliding scale SC']},'Special Protocol':{'Anticoagulation':['Heparin IV Infusion','Enoxaparin 40mg SC OD','Enoxaparin 60mg SC OD','Enoxaparin 1mg/kg SC BD','Fondaparinux 2.5mg SC OD'],'Vasopressors':['Noradrenaline IV infusion','Adrenaline IV infusion','Dopamine IV infusion','Dobutamine IV infusion','Vasopressin 0.03u/min IV'],'Other':['Nitroglycerin NTG IV infusion','Labetalol IV infusion','Amiodarone 300mg IV load','Magnesium Sulphate IV','Calcium Gluconate 10% IV']},'Other':{'Common':['Dexamethasone 8mg IV','Hydrocortisone 100mg IV','Thiamine 100mg IV','Folic acid 5mg PO','Vitamin D3 60000IU PO weekly','Calcium 500mg PO BD']}};

// ==================================================
// INVESTIGATION TEMPLATES
// ==================================================
const INV_TEMPLATES = {
 'CBC with DC': {
 category: 'Haematology',
 fields: [
 {id:'hb', label:'Hb', unit:'g/dL', type:'number', step:'0.1'},
 {id:'tlc', label:'TLC', unit:'cells/uL', type:'number'},
 {id:'neut', label:'Neutrophils', unit:'%', type:'number'},
 {id:'lymph', label:'Lymphocytes', unit:'%', type:'number'},
 {id:'mono', label:'Monocytes', unit:'%', type:'number'},
 {id:'eosino',label:'Eosinophils', unit:'%', type:'number'},
 {id:'plt', label:'Platelets', unit:'x10^3/uL', type:'number'},
 {id:'mcv', label:'MCV', unit:'fL', type:'number'},
 {id:'mchc', label:'MCHC', unit:'g/dL', type:'number'},
 {id:'pcv', label:'PCV', unit:'%', type:'number'},
 {id:'retic', label:'Retic count', unit:'%', type:'number', step:'0.1'},
 {id:'ps', label:'PS comment', unit:'', type:'text', span:'full', placeholder:'Microcytic hypochromic / normocytic...'},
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
 {id:'pco2', label:'pCO2', unit:'mmHg', type:'number'},
 {id:'po2', label:'pO2', unit:'mmHg', type:'number'},
 {id:'hco3abg', label:'HCO3', unit:'mEq/L', type:'number'},
 {id:'be', label:'Base Exc', unit:'', type:'number', step:'0.1'},
 {id:'spo2abg', label:'SpO2', unit:'%', type:'number'},
 {id:'lactate', label:'Lactate', unit:'mmol/L', type:'number', step:'0.1'},
 {id:'fio2', label:'FiO2', unit:'%', type:'number'},
 {id:'abg_int', label:'Interpretation', unit:'', type:'text', span:'full', placeholder:'HAGMA / NAGMA / Resp acidosis...'},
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
 {id:'tsh', label:'TSH', unit:'uIU/mL', type:'number', step:'0.01'},
 {id:'t3', label:'T3', unit:'ng/dL', type:'number', step:'0.1'},
 {id:'t4', label:'T4', unit:'ug/dL', type:'number', step:'0.1'},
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
 {id:'uc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / E. coli...'},
 {id:'uc_count', label:'Colony count', unit:'CFU/mL', type:'text'},
 {id:'uc_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full', placeholder:'Nitrofurantoin, Fosfomycin...'},
 {id:'uc_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'Ampicillin, Co-trimoxazole...'},
 ]
 },
 'Blood culture': {
 category: 'Microbiology',
 fields: [
 {id:'bc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / Klebsiella...'},
 {id:'bc_days', label:'Days to +ve', unit:'d', type:'number'},
 {id:'bc_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 {id:'bc_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'ESBL / CRKP / MRSA...'},
 ]
 },
 'Sputum C/S': {
 category: 'Microbiology',
 fields: [
 {id:'sp_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / H.influenzae...'},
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
 {id:'ecg_rhy', label:'Rhythm', unit:'', type:'text', placeholder:'Sinus / AF / Flutter...'},
 {id:'ecg_axis', label:'Axis', unit:'', type:'text', placeholder:'Normal / LAD / RAD'},
 {id:'ecg_pr', label:'PR interval',unit:'ms', type:'number'},
 {id:'ecg_qrs', label:'QRS', unit:'ms', type:'number'},
 {id:'ecg_qt', label:'QTc', unit:'ms', type:'number'},
 {id:'ecg_st', label:'ST changes',unit:'', type:'text', placeholder:'None / ST elevation V1-V4 / ST depression II,III,AVF'},
 {id:'ecg_t', label:'T waves', unit:'', type:'text', placeholder:'Normal / inverted in...'},
 {id:'ecg_other', label:'Other', unit:'', type:'textarea', span:'full', placeholder:'LBBB / RBBB / Q waves in...'},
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

// -- NEW INVESTIGATION TEMPLATES --
Object.assign(INV_TEMPLATES, {
 // -- HAEMATOLOGY --
 'Peripheral Smear': {
 category:'Haematology',
 fields:[
 {id:'ps_rbc', label:'RBC morphology', unit:'', type:'text', span:'full', placeholder:'Normocytic normochromic / microcytic hypochromic / macrocytic...'},
 {id:'ps_wbc', label:'WBC morphology', unit:'', type:'text', span:'full', placeholder:'Normal / toxic granules / blasts seen...'},
 {id:'ps_plt', label:'Platelets', unit:'', type:'text', placeholder:'Adequate / reduced / giant platelets'},
 {id:'ps_para', label:'Parasites', unit:'', type:'text', placeholder:'Not seen / Plasmodium vivax / falciparum ring forms'},
 {id:'ps_imp', label:'Impression', unit:'', type:'text', span:'full', placeholder:'Iron deficiency anaemia / haemolytic...'},
 ]
 },
 'Reticulocyte count': {
 category:'Haematology',
 fields:[
 {id:'retic_pct', label:'Retic count', unit:'%', type:'number', step:'0.1'},
 {id:'retic_abs', label:'Abs. Retic', unit:'cells/uL', type:'number'},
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

 // -- BIOCHEMISTRY --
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
 {id:'serum_fe', label:'Serum Iron', unit:'ug/dL', type:'number'},
 {id:'tibc', label:'TIBC', unit:'ug/dL', type:'number'},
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
 {id:'spe_alpha1',label:'1', unit:'%', type:'number'},
 {id:'spe_alpha2',label:'2', unit:'%', type:'number'},
 {id:'spe_beta', label:'', unit:'%', type:'number'},
 {id:'spe_gamma',label:'', unit:'%', type:'number'},
 {id:'spe_m', label:'M band', unit:'', type:'text', placeholder:'Absent / present in  region'},
 ]
 },
 'Ammonia': {
 category:'Biochemistry',
 fields:[{id:'ammonia', label:'Ammonia', unit:'umol/L', type:'number'}]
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
 {id:'cort_am', label:'8 AM Cortisol', unit:'ug/dL', type:'number', step:'0.1'},
 {id:'cort_pm', label:'4 PM Cortisol', unit:'ug/dL', type:'number', step:'0.1'},
 ]
 },
 'Insulin fasting': {
 category:'Biochemistry',
 fields:[
 {id:'insulin_f', label:'Fasting Insulin', unit:'uIU/mL', type:'number', step:'0.1'},
 {id:'homa_ir', label:'HOMA-IR', unit:'', type:'number', step:'0.01'},
 ]
 },

 // -- SEROLOGY & IMMUNOLOGY --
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
 {id:'hiv_cd4', label:'CD4 count', unit:'cells/uL', type:'number'},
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
 {id:'hcv_gt', label:'Genotype', unit:'', type:'text', placeholder:'1a / 1b / 3 / 4...'},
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
 {id:'bruc_sat', label:'SAT titre', unit:'', type:'text', placeholder:'1:80 / 1:160 / 1:320...'},
 ]
 },

 // -- LIVER SPECIFIC --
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

 // -- RENAL --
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
 {id:'rbx_if', label:'IF', unit:'', type:'textarea', span:'full', placeholder:'IgG +++ mesangial / IgA +...'},
 {id:'rbx_lm', label:'LM', unit:'', type:'textarea', span:'full'},
 {id:'rbx_em', label:'EM', unit:'', type:'textarea', span:'full'},
 {id:'rbx_dx', label:'Diagnosis', unit:'', type:'text', span:'full', placeholder:'IgA nephropathy / FSGS / MN...'},
 ]
 },

 // -- NEUROLOGY --
 'CSF analysis': {
 category:'Neurology',
 fields:[
 {id:'csf_appear',label:'Appearance', unit:'', type:'text', placeholder:'Clear / turbid / xanthochromic'},
 {id:'csf_press', label:'Opening pressure',unit:'cmH2O', type:'number'},
 {id:'csf_cell', label:'Cell count', unit:'/uL', type:'number'},
 {id:'csf_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytes / neutrophils / mixed'},
 {id:'csf_prot', label:'Protein', unit:'mg/dL', type:'number'},
 {id:'csf_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'csf_bgluc', label:'Blood glucose', unit:'mg/dL', type:'number'},
 {id:'csf_ratio', label:'CSF:Blood ratio',unit:'', type:'number', step:'0.01'},
 {id:'csf_afb', label:'AFB smear', unit:'', type:'text', placeholder:'Not seen / seen'},
 {id:'csf_ind', label:'India ink', unit:'', type:'text', placeholder:'Negative / Positive (Cryptococcus)'},
 {id:'csf_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism...'},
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
 {id:'mri_b_dif', label:'Diffusion', unit:'', type:'text', placeholder:'No restricted diffusion / acute infarct in...'},
 {id:'mri_b_enh', label:'Enhancement', unit:'', type:'text', placeholder:'None / ring / homogeneous'},
 {id:'mri_b_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // -- RESPIRATORY --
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
 {id:'pf_cell', label:'Cell count', unit:'/uL', type:'number'},
 {id:'pf_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytic / neutrophilic'},
 {id:'pf_light', label:'Light\'s criteria', unit:'', type:'text', placeholder:'Exudate / Transudate'},
 {id:'pf_afb', label:'AFB', unit:'', type:'text', placeholder:'Not seen / seen'},
 {id:'pf_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism...'},
 {id:'pf_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'pf_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells / adenocarcinoma cells...'},
 ]
 },
 'BALF / Bronchoscopy': {
 category:'Respiratory',
 fields:[
 {id:'bal_cell', label:'Cellularity', unit:'', type:'text', placeholder:'Macrophages / neutrophils / lymphocytes'},
 {id:'bal_afb', label:'AFB smear', unit:'', type:'text', placeholder:'Not seen / 1+ / 2+'},
 {id:'bal_cult', label:'BAL culture', unit:'', type:'text', placeholder:'No growth / organism...'},
 {id:'bal_cyto', label:'Cytology', unit:'', type:'text', placeholder:'Benign / atypical cells'},
 {id:'bal_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },

 // -- IMAGING (additional) --
 'CT Head': {
 category:'Imaging',
 fields:[
 {id:'cth_bleed',label:'Bleed', unit:'', type:'text', placeholder:'None / ICH in _ / SAH / SDH / EDH'},
 {id:'cth_inf', label:'Infarct', unit:'', type:'text', placeholder:'None / hypodense area in...'},
 {id:'cth_mass', label:'Mass lesion', unit:'', type:'text', placeholder:'None / ring enhancing in...'},
 {id:'cth_vent', label:'Ventricles', unit:'', type:'text', placeholder:'Normal / dilated / midline shift'},
 {id:'cth_bone', label:'Bony changes', unit:'', type:'text', placeholder:'Normal / fracture in...'},
 {id:'cth_imp', label:'Impression', unit:'', type:'textarea', span:'full'},
 ]
 },
 'CECT Abdomen': {
 category:'Imaging',
 fields:[
 {id:'ceca_liver', label:'Liver', unit:'', type:'text', placeholder:'Normal / fatty / cirrhotic / lesion in...'},
 {id:'ceca_panc', label:'Pancreas', unit:'', type:'text', placeholder:'Normal / bulky / peripancreatic fat stranding'},
 {id:'ceca_spleen', label:'Spleen', unit:'', type:'text', placeholder:'Normal / splenomegaly _cm'},
 {id:'ceca_kidney', label:'Kidneys', unit:'', type:'text', placeholder:'Normal / hydronephrosis / stone in...'},
 {id:'ceca_nodes', label:'Nodes', unit:'', type:'text', placeholder:'Not enlarged / para-aortic / mesenteric...'},
 {id:'ceca_free', label:'Free fluid',unit:'', type:'text', placeholder:'None / mild / moderate ascites'},
 {id:'ceca_bowel', label:'Bowel', unit:'', type:'text', placeholder:'Normal / bowel wall thickening...'},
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
 {id:'mrs_cord', label:'Cord signal', unit:'', type:'text', placeholder:'Normal / T2 hyperintensity at...'},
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

 // -- TUMOR MARKERS --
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
 {id:'bhcg', label:'-hCG', unit:'mIU/mL', type:'number'},
 ]
 },

 // -- ENDOCRINE --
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

 // -- STOOL --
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
 {id:'stc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / Salmonella / E.coli O157...'},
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

 // -- CARDIOLOGY (additional) --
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

 // -- RHEUMATOLOGY --
 'Joint aspiration': {
 category:'Rheumatology',
 fields:[
 {id:'ja_colour', label:'Colour', unit:'', type:'text', placeholder:'Clear / yellow / bloody / green'},
 {id:'ja_visc', label:'Viscosity', unit:'', type:'text', placeholder:'High / low / very low'},
 {id:'ja_cell', label:'Cell count', unit:'/uL', type:'number'},
 {id:'ja_pct', label:'PMN %', unit:'%', type:'number'},
 {id:'ja_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'ja_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'ja_crystal',label:'Crystals', unit:'', type:'text', placeholder:'None / urate (gout) / CPPD (pseudogout)'},
 {id:'ja_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism...'},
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

 // -- MISCELLANEOUS --
 'Wound swab C/S': {
 category:'Microbiology',
 fields:[
 {id:'ws_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / MRSA / Pseudomonas...'},
 {id:'ws_sens', label:'Sensitive to', unit:'', type:'textarea', span:'full'},
 {id:'ws_res', label:'Resistant to', unit:'', type:'textarea', span:'full', placeholder:'Multi-drug resistant / ESBL...'},
 ]
 },
 'Fluid culture (ascites / pleural / pericardial)': {
 category:'Microbiology',
 fields:[
 {id:'fc_site', label:'Site', unit:'', type:'text', placeholder:'Ascites / Pleural / Pericardial'},
 {id:'fc_org', label:'Organism', unit:'', type:'text', placeholder:'No growth / organism...'},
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
 {id:'asc_cell', label:'Cell count', unit:'/uL', type:'number'},
 {id:'asc_type', label:'Cell type', unit:'', type:'text', placeholder:'Lymphocytic / neutrophilic / mixed'},
 {id:'asc_gluc', label:'Glucose', unit:'mg/dL', type:'number'},
 {id:'asc_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'asc_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells / adenocarcinoma'},
 {id:'asc_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth / organism...'},
 {id:'asc_imp', label:'Impression', unit:'', type:'textarea', span:'full', placeholder:'Portal hypertension / SBP / malignant'},
 ]
 },
 'Pericardial fluid analysis': {
 category:'Cardiology',
 fields:[
 {id:'peri_appear', label:'Appearance', unit:'', type:'text', placeholder:'Serous / haemorrhagic / exudate'},
 {id:'peri_prot', label:'Protein', unit:'g/dL', type:'number', step:'0.1'},
 {id:'peri_cell', label:'Cell count', unit:'/uL', type:'number'},
 {id:'peri_ada', label:'ADA', unit:'U/L', type:'number'},
 {id:'peri_cyto', label:'Cytology', unit:'', type:'text', placeholder:'No malignant cells...'},
 {id:'peri_cult', label:'Culture', unit:'', type:'text', placeholder:'No growth...'},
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
 {id:'hpe_ihc', label:'IHC', unit:'', type:'textarea', span:'full', placeholder:'ER/PR/HER2 / CD20 / TTF-1...'},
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



