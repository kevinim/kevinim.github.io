'use strict';
// Saved home candidates: validation, JSON backup and this browser's storage.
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
 const TRAVEL=Object.freeze(['commute','church','ballet']);

 const normalizedAddress=value=>String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US');
 function integer(value,max){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=max?n:null;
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
 function timestamp(value){
  const t=typeof value==='string'?Date.parse(value):NaN;
  return Number.isFinite(t)?new Date(t).toISOString():null;
 }
 // Returns a clean record, or null when it has no usable address.
 function normalizeRecord(raw,now=new Date().toISOString()){
  if(!raw||typeof raw!=='object'||Array.isArray(raw)||typeof raw.address!=='string')return null;
  const address=raw.address.trim().replace(/\s+/g,' ');
  if(!address||address.length>MAX_ADDRESS||/[\u0000-\u001f\u007f]/.test(address))return null;
  const travel=raw.travelMinutes&&typeof raw.travelMinutes==='object'?raw.travelMinutes:{};
  const updatedAt=timestamp(raw.updatedAt)||now;
  return {
   address,
   listingUrl:listingUrl(raw.listingUrl)||'',
   monthlyRent:integer(raw.monthlyRent,30000),
   photosReviewed:raw.photosReviewed===true,
   travelMinutes:Object.fromEntries(TRAVEL.map(key=>[key,integer(travel[key],240)])),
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
  if(typedA===typedB)return true;
  return !!a.address&&normalizedAddress(a.address)===normalizedAddress(b.address)&&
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
 function envelope(records,now){
  return {format:FORMAT,version:VERSION,savedAt:now,candidates:normalizeRecords(records,now).records};
 }
 function parseEnvelope(text){
  let data;
  try{data=JSON.parse(text)}catch{return {ok:false,error:'JSON 파일을 읽을 수 없습니다.'}}
  if(!data||data.format!==FORMAT||!Array.isArray(data.candidates))
   return {ok:false,error:'이 대시보드에서 내보낸 후보 파일이 아닙니다.'};
  if(data.version!==VERSION)return {ok:false,error:'지원하지 않는 버전의 후보 파일입니다.'};
  return {ok:true,...normalizeRecords(data.candidates)};
 }
 function exportJson(records,now=new Date().toISOString()){return JSON.stringify(envelope(records,now),null,2)+'\n'}
 function parseImport(text){
  if(typeof text!=='string'||text.length>MAX_IMPORT_BYTES)return {ok:false,error:'후보 파일이 너무 큽니다.'};
  const result=parseEnvelope(text);
  return result.ok&&!result.records.length?{ok:false,error:'파일에 가져올 수 있는 후보가 없습니다.'}:result;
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
  let text=null;
  try{text=storage?.getItem(KEY)??null}catch{return {records:[],error:'unavailable'}}
  if(text===null)return {records:[],error:storage?null:'unavailable'};
  const result=parseEnvelope(text);
  if(result.ok)return {records:result.records,error:null};
  // Keep the only copy aside before the next save replaces it.
  try{storage.setItem(UNREADABLE_KEY,text)}catch{}
  return {records:[],error:'unreadable'};
 }
 function save(storage,records,now=new Date().toISOString()){
  try{
   if(!storage)return false;
   if(records.length)storage.setItem(KEY,JSON.stringify(envelope(records,now)));
   else{storage.removeItem(KEY);storage.removeItem(UNREADABLE_KEY);}
   return true;
  }catch{return false}
 }
 function browserStorage(){try{return window.localStorage}catch{return null}}
 return Object.freeze({KEY,MAX_SAVED,MAX_COMPARED,MAX_MEMO,MAX_IMPORT_BYTES,VISIT,LEASE,
  normalizedAddress,listingUrl,normalizeRecord,sameHome,exportJson,parseImport,mergeRecords,load,save,browserStorage});
});
