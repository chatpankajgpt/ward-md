// HELPERS
// ==================================================
const uid = ()=>Date.now().toString(36)+Math.random().toString(36).slice(2,5);
const today = ()=>new Date().toISOString().slice(0,10);
function cloneData(value){
 if(value===undefined||value===null)return value;
 return JSON.parse(JSON.stringify(value));
}


// -- Clinical Input Validation --
const VITAL_LIMITS = {
  hr:   {min:20,  max:300, label:'Heart Rate',       unit:'/min'},
  spo2: {min:50,  max:100, label:'SpO2',             unit:'%'},
  temp: {min:30,  max:45,  label:'Temperature',      unit:' deg C', step:'0.1'},
  rr:   {min:4,   max:80,  label:'Respiratory Rate', unit:'/min'},
  sbp:  {min:40,  max:300, label:'Systolic BP',      unit:'mmHg'},
  dbp:  {min:20,  max:200, label:'Diastolic BP',     unit:'mmHg'},
};

const INV_LIMITS = {
  hb:    {min:1,   max:25,    label:'Haemoglobin',   unit:'g/dL'},
  tlc:   {min:100, max:100000,label:'TLC',            unit:'cells/uL'},
  plt:   {min:1,   max:1500,  label:'Platelets',     unit:'x10^3/uL'},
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
      errors.push('Temp must be '+VITAL_LIMITS.temp.min+'-'+VITAL_LIMITS.temp.max+' deg C');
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
  if(!inputEl)return;
  const raw=String(inputEl.value||'').trim();
  const hint=inputEl.parentElement?.querySelector('.val-hint');
  if(raw===''){
    inputEl.classList.remove('val-error');
    inputEl.style.borderColor='';
    inputEl.style.color='';
    if(hint){hint.textContent='';hint.className='val-hint';}
    return;
  }
  if(typeof getVitalDisplayStatus==='function'){
    const review=getVitalDisplayStatus(fieldId, raw);
    if(review.status==='critical'){
      inputEl.classList.add('val-error');
      inputEl.style.borderColor='var(--danger)';
      inputEl.style.color='var(--danger)';
      if(hint){hint.textContent='CRITICAL - '+review.label;hint.className='val-hint err';}
      return;
    }
    if(review.status==='low'||review.status==='high'){
      inputEl.classList.remove('val-error');
      inputEl.style.borderColor='var(--warning)';
      inputEl.style.color='var(--warning)';
      if(hint){hint.textContent=(review.status==='low'?'LOW':'HIGH')+' - '+review.label;hint.className='val-hint err';}
      return;
    }
  }
  const v=parseFloat(raw);
  if(limits && (isNaN(v)||v<limits.min||v>limits.max)){
    inputEl.classList.add('val-error');
    inputEl.style.borderColor='var(--danger)';
    inputEl.style.color='var(--danger)';
    if(hint){hint.textContent='Valid range: '+limits.min+'-'+limits.max+' '+limits.unit;hint.className='val-hint err';}
  } else {
    inputEl.classList.remove('val-error');
    inputEl.style.borderColor='';
    inputEl.style.color='';
    if(hint){hint.textContent='';hint.className='val-hint';}
  }
}

// -- Chronological sort helpers --
const sortByDateDesc = (a, b) => new Date(b.timestamp||b.resultDate||b.orderedDate||b.date||0) - new Date(a.timestamp||a.resultDate||a.orderedDate||a.date||0);
const sortByDateAsc  = (a, b) => new Date(a.timestamp||a.resultDate||a.orderedDate||a.date||0) - new Date(b.timestamp||b.resultDate||b.orderedDate||b.date||0);


function fmtDate(d){if(!d)return'-';const dt=new Date(d+'T00:00:00');return dt.toLocaleDateString('en-IN',{day:'2-digit',month:'short',year:'2-digit'});}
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
 if(day>abx.targetDays)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} - OVERDUE! Stop/review`});
 else if(day===abx.targetDays)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} - Last day, review now`});
 else if(day===abx.targetDays-1)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day}/${abx.targetDays} - Review tomorrow`});
 else if(day>=7&&day%2===0)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day} - Long course, de-escalate?`});
 } else {
 // No target set - alert after day 5
 if(day>=7)alerts.push({type:'danger',msg:`${abx.name.split(' ')[0]}: D${day} - No target set, review!`});
 else if(day>=5)alerts.push({type:'warn',msg:`${abx.name.split(' ')[0]}: D${day} - Set target duration`});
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
 if(hypo)alerts.push({type:'danger',msg:`BS ${hypo.value} mg/dL - HYPOGLYCEMIA (<8h ago)`});
 else if(severe)alerts.push({type:'warn',msg:`BS ${severe.value} mg/dL - Severe hyperglycemia`});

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

// ==================================================
// REFERENCE RANGES + CLINICAL VALUE CHECKER
// ==================================================
// Each entry: {lo, hi, crit_lo, crit_hi}
// lo/hi = lower/upper bound of normal range
// crit_lo/crit_hi = panic / critical values
// All absent keys mean "no lower/upper limit applies"
const REFERENCE_RANGES = {
 // -- CBC --
 hb:        {lo:12,  hi:17,   crit_lo:7,    crit_hi:20},
 tlc:       {lo:4000,hi:11000,crit_lo:2000, crit_hi:30000},
 plt:       {lo:150, hi:400,  crit_lo:50,   crit_hi:1000},  // x10^3/uL
 neut:      {lo:40,  hi:75},
 lymph:     {lo:20,  hi:45},
 mono:      {lo:2,   hi:10},
 eosino:    {lo:1,   hi:6,    crit_hi:20},
 mcv:       {lo:80,  hi:100},
 mchc:      {lo:32,  hi:36},
 pcv:       {lo:36,  hi:50},
 retic:     {lo:0.5, hi:2.5},

 // -- LFT --
 tbili:     {lo:0,   hi:1.2,  crit_hi:10},
 dbili:     {lo:0,   hi:0.3,  crit_hi:5},
 sgot:      {lo:0,   hi:40,   crit_hi:500},
 sgpt:      {lo:0,   hi:40,   crit_hi:500},
 alp:       {lo:40,  hi:130,  crit_hi:1000},
 ggt:       {lo:0,   hi:60,   crit_hi:500},
 tprot:     {lo:6.0, hi:8.3},
 alb:       {lo:3.5, hi:5.0,  crit_lo:2.0},

 // -- RFT + Electrolytes --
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

 // -- ABG --
 ph:        {lo:7.35,hi:7.45, crit_lo:7.20, crit_hi:7.60},
 pco2:      {lo:35,  hi:45,   crit_lo:25,   crit_hi:70},
 po2:       {lo:80,  hi:100,  crit_lo:60},
 hco3abg:   {lo:22,  hi:26,   crit_lo:15,   crit_hi:35},
 be:        {lo:-2,  hi:2,    crit_lo:-10,  crit_hi:10},
 spo2abg:   {lo:95,  hi:100,  crit_lo:88},
 lactate:   {lo:0,   hi:2.0,  crit_hi:4.0},
 fio2:      {lo:21,  hi:100},

 // -- Blood glucose --
 bg:        {lo:70,  hi:140,  crit_lo:50,   crit_hi:400},
 fbs:       {lo:70,  hi:100,  crit_lo:50,   crit_hi:300},
 ppbs:      {lo:70,  hi:140,  crit_lo:50,   crit_hi:400},
 rbs:       {lo:70,  hi:200,  crit_lo:50,   crit_hi:400},
 pre_dinner:{lo:70,  hi:130,  crit_lo:50,   crit_hi:400},
 bedtime:   {lo:80,  hi:140,  crit_lo:50,   crit_hi:400},

 // -- HbA1c --
 hba1c:     {lo:0,   hi:5.7,  crit_hi:12},  // >5.7 pre-DM, >6.5 DM

 // -- Lipids --
 tc:        {lo:0,   hi:200,  crit_hi:300},
 ldl:       {lo:0,   hi:130,  crit_hi:190},
 hdl:       {lo:40,  hi:999,  crit_lo:30},
 tg:        {lo:0,   hi:150,  crit_hi:500},
 vldl:      {lo:0,   hi:30},

 // -- Thyroid --
 tsh:       {lo:0.4, hi:4.5,  crit_lo:0.1,  crit_hi:10},
 t3:        {lo:80,  hi:200},
 t4:        {lo:5.0, hi:12.0},
 ft4:       {lo:0.8, hi:1.8},
 ft3:       {lo:2.3, hi:4.2},

 // -- Coagulation --
 pt:        {lo:11,  hi:14,   crit_hi:30},
 inr:       {lo:0.8, hi:1.2,  crit_hi:5.0},
 aptt:      {lo:25,  hi:40,   crit_hi:80},
 ddimer:    {lo:0,   hi:500,  crit_hi:2000},
 fib:       {lo:200, hi:400,  crit_lo:100},

 // -- Cardiac enzymes --
 trop:      {lo:0,   hi:0.04, crit_hi:1.0},
 trop_hs:   {lo:0,   hi:14,   crit_hi:100},
 cpk:       {lo:20,  hi:200,  crit_hi:5000},
 ckmb:      {lo:0,   hi:25,   crit_hi:100},
 ckmb_pct:  {lo:0,   hi:6},
 bnp:       {lo:0,   hi:100,  crit_hi:400},
 ntprobnp:  {lo:0,   hi:300,  crit_hi:3000},

 // -- Pancreatic --
 amylase:   {lo:25,  hi:125,  crit_hi:500},
 lipase:    {lo:0,   hi:60,   crit_hi:300},

 // -- Minerals / Vitamins --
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

 // -- Endocrine --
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

 // -- Cardiology --
 ef:        {lo:55,  hi:70,   crit_lo:35},
 pap:       {lo:15,  hi:35,   crit_hi:55},
 ecg_rate:  {lo:60,  hi:100,  crit_lo:40,  crit_hi:150},
 ecg_pr:    {lo:120, hi:200,  crit_hi:300},
 ecg_qrs:   {lo:60,  hi:120,  crit_hi:160},
 ecg_qt:    {lo:350, hi:450,  crit_hi:500},
 est_mets:  {lo:5,   hi:99},

 // -- PFT --
 fev1fvc:   {lo:70,  hi:100},

 // -- Serum protein --
 spe_alb:   {lo:55,  hi:68},
 spe_gamma: {lo:11,  hi:22},

 // -- Bone marrow --
 bm_cell:   {lo:30,  hi:70},
 bm_blast:  {lo:0,   hi:5,    crit_hi:20},

 // -- DEXA (T-scores - lower is worse) --
 dexa_ls:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},
 dexa_fn:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},
 dexa_th:   {lo:-1.0,hi:4.0,  crit_lo:-2.5},

 // -- Joint fluid --
 ja_cell:   {lo:0,   hi:2000, crit_hi:50000},
 ja_pct:    {lo:0,   hi:25,   crit_hi:75},

 // -- Renal --
 pcr:       {lo:0,   hi:30,   crit_hi:300},
 upr_24:    {lo:0,   hi:150,  crit_hi:3500},
};

/**
 * checkRange(fieldId, rawValue)  {status, arrow, label}
 * status: 'normal' | 'low' | 'high' | 'critical'
 */
function checkRange(fieldId, rawValue){
 const ref=REFERENCE_RANGES[fieldId];
 const lim=INV_LIMITS[fieldId];
 const v=parseFloat(String(rawValue).replace(/[^0-9.\-]/g,''));
 if(isNaN(v))return{status:'normal',arrow:'',label:''};

 // Impossible value - data entry error (e.g. Hb=500)
 if(lim&&(v<lim.min||v>lim.max))
  return{status:'critical',arrow:'!!',label:'IMPOSSIBLE (valid: '+lim.min+'-'+lim.max+' '+lim.unit+')'};

 if(!ref)return{status:'normal',arrow:'',label:''};
 const {lo,hi,crit_lo,crit_hi}=ref;

 // Critical low
 if(crit_lo!==undefined && v<=crit_lo)
  return{status:'critical',arrow:'vv',label:'CRITICAL LOW'};
 // Critical high
 if(crit_hi!==undefined && v>=crit_hi)
  return{status:'critical',arrow:'^^',label:'CRITICAL HIGH'};
 // Low (below normal but not critical)
 if(lo!==undefined && v<lo)
  return{status:'low',arrow:'v',label:'Low'};
 // High (above normal but not critical)
 if(hi!==undefined && v>hi)
  return{status:'high',arrow:'^',label:'High'};

 return{status:'normal',arrow:'',label:''};
}

/**
 * scanInvAlerts(p)  array of {type, msg} for getAlerts()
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

function esc(str){if(!str)return'';return String(str).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');}

// ==================================================


