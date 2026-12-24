'use strict';
// Saved home candidates and destinations A/B: validation, JSON backup and this browser's storage.
// Only what the user typed or selected is kept. Geocoder results (coordinates,
// matched address) and school names are never stored: the geocoder is called with
// forStorage=false, and a stored school could outlive its evidence.
// No network access here. candidate-compare.js owns the screen state.
(function(root,factory){
 const unit=typeof module==='object'&&module.exports
  ?require('../geocode-quality.js').residentialUnit
  :value=>root.residentialUnit(value);
 const api=factory(unit);
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.CandidateStore=api;
})(typeof window!=='undefined'?window:null,function(residentialUnit){
 const KEY='tx-dashboard-home-candidates-v1',UNREADABLE_KEY=KEY+':unreadable';
 const FORMAT='tx-home-candidates',VERSION=1;
 const MAX_SAVED=30,MAX_COMPARED=3,MAX_MEMO=2000,MAX_ADDRESS=200,MAX_URL=2048,MAX_IMPORT_BYTES=1024*1024;
 const VISIT=Object.freeze({none:'방문 미정',planned:'방문 예정',visited:'방문 완료',declined:'방문 안 함'});
 const LEASE=Object.freeze({none:'계약서 검토 전',reviewing:'계약서 검토 중',issue:'계약서 확인할 점 있음',done:'계약서 검토 완료'});
 const DESTINATIONS=Object.freeze(['destinationA','destinationB']);
 // Minutes typed before destinations A/B existed were for these two places.
 const LEGACY=Object.freeze({destinationA:{key:'church',name:'교회'},destinationB:{key:'ballet',name:'발레 수업'}});
 const MAX_NAME=40;
 // Monthly amounts the user typed besides the rent. null = not typed; 0 = nothing to pay.
 const COSTS=Object.freeze(['electricity','water','trash','insurance','fuel','gas','internet','tolls']),MAX_COST=5000;

 const normalizedAddress=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US');
 // "Allen, TX 75013" and "Allen, TX, 75013, USA" are one address. For comparing only;
 // what is stored stays as the user entered it.
 const addressKey=value=>normalizedAddress(value).replace(/[,\s]+/g,' ').trim()
  .replace(/ (?:usa|united states)$/,'').replace(/ texas(?= \d{5}(?:-\d{4})?$|$)/,' tx');
 function integer(value,max){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=max?n:null;
 }
 function monthlyCost(value){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);return Number.isInteger(n)&&n>=0&&n<=MAX_COST?n:null;
 }
 // '' = no link, null = rejected. The link is only opened by the user, never fetched.
 function listingUrl(value){
  const raw=String(value??'').trim();
  if(!raw)return '';
  if(raw.length>MAX_URL||!/^https:\/\//i.test(raw)||/[\u0000-\u0020\u007f\\]/.test(raw))return null;
  try{
   const url=new URL(raw);
   return url.protocol==='https:'&&!url.username&&!url.password&&url.hostname.includes('.')?url.href:null;
  }catch{return null}
 }
 function memoText(value){
  return String(value??'').replace(/\r\n?/g,'\n').replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,' ').slice(0,MAX_MEMO);
 }
 // The day the user marked the zoned schools as checked with the district. '' = not marked.
 function calendarDay(value){
  const s=typeof value==='string'?value:'',t=/^20\d{2}-\d{2}-\d{2}$/.test(s)?Date.parse(s+'T00:00:00Z'):NaN;
  return Number.isFinite(t)&&new Date(t).toISOString().startsWith(s)?s:'';
 }
 function timestamp(value){
  const t=typeof value==='string'?Date.parse(value):NaN;
  return Number.isFinite(t)?new Date(t).toISOString():null;
 }
 // An address needs a street number and the state, or the geocoder may guess.
 // '' = not set, null = rejected.
 function destinationAddress(value){
  const s=String(value??'').trim().replace(/\s+/g,' ');
  if(!s)return '';
  return s.length>=12&&s.length<=MAX_ADDRESS&&/\d/.test(s)&&/\b(?:TX|Texas)\b/i.test(s)&&!/[\u0000-\u001f\u007f]/.test(s)?s:null;
 }
 function normalizeDestinations(raw){
  return Object.fromEntries(DESTINATIONS.map(slot=>{
   const {name,address}=raw?.[slot]&&typeof raw[slot]==='object'?raw[slot]:{};
   return [slot,{name:String(name??'').replace(/[\u0000-\u001f\u007f]/g,' ').trim().slice(0,MAX_NAME),address:destinationAddress(address)||''}];
  }));
 }
 const isSet=destination=>!!(destination.name||destination.address);
 // Typed minutes belong to a place. They stay only while the place is the same.
 function sameDestination(a,b){
  return a.address&&b.address?addressKey(a.address)===addressKey(b.address):a.name===b.name;
 }
 // Filling in the address of a place that had only a name is not a new place.
 function destinationReplaced(previous,next){
  if(!isSet(previous))return false;
  return previous.address&&!next.address?true:!sameDestination(previous,next);
 }
 function travelOf(raw){
  const travel=raw&&typeof raw==='object'?raw:{};
  return Object.fromEntries([['commute',integer(travel.commute,240)],
   ...DESTINATIONS.map(slot=>[slot,integer(travel[slot]??travel[LEGACY[slot].key],240)])]);
 }
 // Returns a clean record, or null when it has no usable address.
 function normalizeRecord(raw,now=new Date().toISOString()){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||typeof raw.address!=='string')return null;
  const address=raw.address.trim().replace(/\s+/g,' ');
  if(!address||address.length>MAX_ADDRESS||/[\u0000-\u001f\u007f]/.test(address))return null;
  const updatedAt=timestamp(raw.updatedAt)||now;
  return {
   address,
   listingUrl:listingUrl(raw.listingUrl)||'',
   monthlyRent:integer(raw.monthlyRent,30000),
   monthlyCosts:Object.fromEntries(COSTS.map(key=>[key,monthlyCost(raw.monthlyCosts?.[key])])),
   photosReviewed:raw.photosReviewed===true,
   travelMinutes:travelOf(raw.travelMinutes),
   assignmentCheckedOn:calendarDay(raw.assignmentCheckedOn),
   visitStatus:Object.hasOwn(VISIT,raw.visitStatus)?raw.visitStatus:'none',
   leaseStatus:Object.hasOwn(LEASE,raw.leaseStatus)?raw.leaseStatus:'none',
   memo:memoText(raw.memo),
   compared:raw.compared===true,
   createdAt:timestamp(raw.createdAt)||updatedAt,
   updatedAt
  };
 }
 // The same text is the same home. Two spellings that the geocoder matched to one
 // building are the same home only when they name the same unit.
 function sameHome(a,b){
  const typedA=normalizedAddress(a.typedAddress||a.address),typedB=normalizedAddress(b.typedAddress||b.address);
  if(addressKey(typedA)===addressKey(typedB))return true;
  return !!a.address&&addressKey(a.address)===addressKey(b.address)&&
   residentialUnit(typedA)===residentialUnit(typedB);
 }
 function normalizeRecords(list,now){
  const records=[];let skipped=0,compared=0;
  for(const raw of Array.isArray(list)?list:[]){
   const record=normalizeRecord(raw,now);
   if(!record||records.length>=MAX_SAVED||records.some(x=>sameHome(x,record))){skipped++;continue;}
   if(record.compared&&++compared>MAX_COMPARED)record.compared=false;
   records.push(record);
  }
  return {records,skipped};
 }
 function envelope(records,destinations,now){
  return {format:FORMAT,version:VERSION,savedAt:now,destinations:normalizeDestinations(destinations),
   candidates:normalizeRecords(records,now).records};
 }
 // Files from before destinations A/B: name a slot only when minutes were typed for it.
 function legacyDestinations(candidates){
  return Object.fromEntries(DESTINATIONS.map(slot=>{
   const {key,name}=LEGACY[slot];
   return [slot,{name:candidates.some(x=>integer(x?.travelMinutes?.[key],240)!==null)?name:'',address:''}];
  }));
 }
 function parseEnvelope(text){
  let data;
  try{data=JSON.parse(text)}catch{return {ok:false,error:'JSON 파일을 읽을 수 없습니다.'}}
  if(!data||data.format!==FORMAT||!Array.isArray(data.candidates))
   return {ok:false,error:'이 대시보드에서 내보낸 후보 파일이 아닙니다.'};
  if(data.version!==VERSION)return {ok:false,error:'지원하지 않는 버전의 후보 파일입니다.'};
  return {ok:true,...normalizeRecords(data.candidates),
   destinations:data.destinations?normalizeDestinations(data.destinations):legacyDestinations(data.candidates)};
 }
 function exportJson(records,destinations,now=new Date().toISOString()){return JSON.stringify(envelope(records,destinations,now),null,2)+'\n'}
 function parseImport(text){
  if(typeof text!=='string'||text.length>MAX_IMPORT_BYTES)return {ok:false,error:'후보 파일이 너무 큽니다.'};
  const result=parseEnvelope(text);
  return result.ok&&!result.records.length?{ok:false,error:'파일에 가져올 수 있는 후보가 없습니다.'}:result;
 }
 // Before a merge: an empty slot takes the file's destination. When both sides
 // name different places, this browser's place stays and the file's minutes for
 // that slot are not used.
 function reconcileDestinations(current,destinations,file){
  const mine=normalizeDestinations(destinations),merged={...mine};let adopted=0;
  const conflicts=[];
  for(const slot of DESTINATIONS){
   if(!isSet(mine[slot])){merged[slot]=file.destinations[slot];if(isSet(merged[slot]))adopted++;}
   else if(!sameDestination(mine[slot],file.destinations[slot]))conflicts.push(slot);
   else if(!mine[slot].address&&file.destinations[slot].address){merged[slot]=file.destinations[slot];adopted++;}
  }
  const records=file.records.map(record=>{
   const known=current.find(x=>sameHome(x,record));
   return {...record,travelMinutes:{...record.travelMinutes,
    ...Object.fromEntries(conflicts.map(slot=>[slot,known?.travelMinutes?.[slot]??null]))}};
  });
  return {records,destinations:merged,adopted};
 }
 // Import never deletes: new homes are added and, for a home on both sides, the
 // most recently edited version wins. Current comparison choices are kept first.
 function mergeRecords(current,incoming){
  const records=current.map(x=>({...x}));let added=0,updated=0,kept=0,overLimit=0;
  for(const record of incoming){
   const index=records.findIndex(x=>sameHome(x,record));
   if(index>=0){
    if(record.updatedAt>records[index].updatedAt){records[index]={...record,compared:records[index].compared||record.compared};updated++;}
    else kept++;
   }else if(records.length>=MAX_SAVED)overLimit++;
   else{records.push({...record});added++;}
  }
  let slots=MAX_COMPARED-current.filter(x=>x.compared).length;
  records.forEach((record,i)=>{
   if(record.compared&&!current[i]?.compared&&--slots<0)record.compared=false;
  });
  return {records,added,updated,kept,overLimit};
 }
 function load(storage){
  const nothing=error=>({records:[],destinations:normalizeDestinations(null),error});
  let text=null;
  try{text=storage?.getItem(KEY)??null}catch{return nothing('unavailable')}
  if(text===null)return nothing(storage?null:'unavailable');
  const result=parseEnvelope(text);
  if(result.ok)return {records:result.records,destinations:result.destinations,error:null};
  // Keep the only copy aside before the next save replaces it.
  try{storage.setItem(UNREADABLE_KEY,text)}catch{}
  return nothing('unreadable');
 }
 function save(storage,records,destinations,now=new Date().toISOString()){
  try{
   if(!storage)return false;
   if(!records.length)storage.removeItem(UNREADABLE_KEY);
   if(records.length||Object.values(normalizeDestinations(destinations)).some(isSet))
    storage.setItem(KEY,JSON.stringify(envelope(records,destinations,now)));
   else storage.removeItem(KEY);
   return true;
  }catch{return false}
 }
 function browserStorage(){try{return window.localStorage}catch{return null}}
 return Object.freeze({KEY,MAX_SAVED,MAX_COMPARED,MAX_MEMO,MAX_IMPORT_BYTES,MAX_NAME,MAX_COST,COSTS,DESTINATIONS,VISIT,LEASE,
  normalizedAddress,listingUrl,monthlyCost,destinationAddress,normalizeDestinations,destinationReplaced,reconcileDestinations,normalizeRecord,sameHome,exportJson,parseImport,mergeRecords,load,save,browserStorage});
});
