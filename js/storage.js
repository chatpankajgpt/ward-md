// ==================================================
// DATABASE
// ==================================================
let DB = {
 patients: [],
 encounters: [],
 customDrugs: [],
 opdTemplates: [],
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
 view:'dashboard', patientId:null, subTab:'overview', roundIdx:0, editMode:false,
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
  ? patient.treatments
  : (Array.isArray(patient?.antibiotics)?patient.antibiotics:[]);
 const diagnosisText=Array.isArray(patient?.diagnosis)
  ? patient.diagnosis.filter(Boolean).join(', ')
  : (patient?.diagnosis||diagnoses.join(', '));
 const treatmentText=Array.isArray(patient?.treatment)
  ? patient.treatment.filter(Boolean).join(', ')
  : (patient?.treatment||treatmentList.map(item=>{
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
  const clean={};
  Object.entries(window._aiChats||{}).forEach(([k,msgs])=>{
   clean[k]=(msgs||[]).map(m=>{
    const row={role:m.role,content:m.content};
    if(m._pid!==undefined)row._pid=m._pid;
    if(m._isApply)row._isApply=true;
    if(m._applied)row._applied=true;
    if(m._canApply)row._canApply=true;
    if(m._action)row._action=m._action;
    return row;
   });
  });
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
 if(!Array.isArray(DB.opdTemplates))DB.opdTemplates=[];
 if(!DB.settings)DB.settings={ sheetsUrl:'', claudeKey:'', doctorName:'Dr. P' };
 if(!DB.settings.doctorName)DB.settings.doctorName='Dr. P';
 if(DB._encounterVersion!==1)DB._encounterVersion=1;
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



