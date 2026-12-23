'use strict';
// Commute from every saved home to the destination chosen in the 출퇴근 경로 panel.
// Runs only on the user's click: Esri locates the homes and the workplace, then one
// OSRM table request returns both directions. Free-flow road times, never traffic.
// Results stay in memory: they come from coordinates that must not be stored.
// Loaded by candidate-library.js once a saved home exists.
(function(root){
 const PRECISE=Object.freeze(['PointAddress','Subaddress','StreetAddress','StreetAddressExt','POI']);
 const MILE=1609.344,MIN_WORKPLACE_SCORE=90;
 // Points are [latitude, longitude]; the workplace is the last one.
 function tableUrl(points){
  const path=points.map(([lat,lng])=>lng.toFixed(6)+','+lat.toFixed(6)).join(';');
  return 'https://router.project-osrm.org/table/v1/driving/'+path+'?annotations=duration,distance';
 }
 // One entry per home. null when either direction has no usable route.
 function parseTable(data,homes){
  if(data?.code!=='Ok'||!Array.isArray(data.durations)||!Array.isArray(data.distances))
   throw Error('경로 서비스 응답을 읽지 못했습니다.');
  const read=(matrix,from,to)=>{
   const n=matrix[from]?.[to];
   return typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
  };
  return Array.from({length:homes},(_,i)=>{
   const values=[read(data.durations,i,homes),read(data.durations,homes,i),read(data.distances,i,homes),read(data.distances,homes,i)];
   if(values.includes(null))return null;
   const [out,back,outMeters,backMeters]=values;
   return {outMinutes:Math.max(1,Math.round(out/60)),backMinutes:Math.max(1,Math.round(back/60)),
    outMiles:outMeters/MILE,backMiles:backMeters/MILE};
  });
 }
 function pickWorkplace(ranked){
  const best=ranked?.candidates?.[0];
  if(!best||!(best.score>=MIN_WORKPLACE_SCORE)||!PRECISE.includes(best.attributes?.Addr_type))return null;
  return {address:best.address,ll:[best.location.y,best.location.x]};
 }
 // A home placed only at its city or ZIP center would get a made-up commute.
 function isPrecise(item){return Array.isArray(item?.ll)&&PRECISE.includes(item.geocodeQuality?.matchType)}
 const model=Object.freeze({tableUrl,parseTable,pickWorkplace,isPrecise});
 if(typeof module==='object'&&module.exports){module.exports=model;return;}

 const book=root.CandidateBook,core=root.CommuteEvidenceCore;
 if(!book||!core||root.CandidateCommute)return;
 const $=id=>document.getElementById(id);
 const estimates=new Map();
 let workplace=null,fuelData=null,run=null;

 function destination(){
  const typed=$('destination')?.value.trim()||'';
  if(typed)return typed;
  const saved=root.WorkplaceDestinations?.list()||[];
  return saved.length===1?saved[0].address:'';
 }
 // An estimate is valid only for the same destination and the same located point.
 function estimateFor(item){
  const found=estimates.get(item.id);
  return found&&found.ll===item.ll&&found.destination===destination()?found:null;
 }
 function numberFrom(id){
  const text=$(id)?.value.trim();
  return text?Number(text):null;
 }
 // Uses the days, MPG and fuel grade of the existing monthly cost panel.
 function fuelFor(item){
  const estimate=estimateFor(item);
  if(!estimate||!fuelData)return null;
  const price=core.getLocalFuel({snapshot:fuelData.snapshot,counties:fuelData.counties,
   zip:item.geocodeQuality?.matchedZip,grade:$('smartFuelGrade')?.value||'regular'});
  const days=numberFrom('tollDays'),mpg=numberFrom('tollMpg');
  const {monthlyFuelUsd}=core.estimateKnownFuel({outboundMiles:estimate.outMiles,returnMiles:estimate.backMiles,
   mpg,gasPrice:price.price,days});
  return monthlyFuelUsd===null?null:{usd:monthlyFuelUsd,days,mpg,price:price.price,priceDate:price.priceDate};
 }
 function directions(item){
  const to=destination();
  if(!to)return [];
  return [['출근',{}],['퇴근',{reverse:true}],['유료도로 없이',{avoidTolls:true}]]
   .map(([label,options])=>({label,href:core.directionsLink(item.typedAddress,to,options)})).filter(x=>x.href);
 }

 async function loadFuel(signal){
  if(fuelData)return;
  try{
   const [snapshot,counties]=await Promise.all(['./data/aaa-dfw-fuel-prices.json','./county-scopes.json']
    .map(url=>root.TxBoundedJson.requestJson(url,{signal})));
   fuelData={snapshot,counties};
  }catch{/* The commute is still useful; the fuel row says it is unavailable. */}
 }
 async function locateWorkplace(text,signal){
  if(workplace?.text===text)return workplace;
  const found=pickWorkplace(rankTexasHomeCandidates(text,await geocodeAddress(text,signal)));
  if(!found)throw Error('직장 주소의 정확한 위치를 찾지 못했습니다. 번지, 도시, TX를 포함해 다시 입력하세요.');
  return workplace={text,...found};
 }
 async function calculate(){
  if(run)return;
  const to=destination();
  if(!to){
   book.announce('출퇴근 경로에서 직장을 고르거나 주소를 입력한 뒤 다시 누르세요.');
   $('officeSelect')?.focus();
   return;
  }
  run={to,controller:new AbortController()};
  const {signal}=run.controller;
  const stopIfAborted=()=>{if(signal.aborted)throw new DOMException('cancelled','AbortError')};
  let message;
  render();
  try{
   book.announce('직장 위치를 확인하는 중입니다…');
   const fuel=loadFuel(signal),work=await locateWorkplace(to,signal);
   const waiting=book.items().filter(x=>!x.ll).map(x=>x.id);
   for(const [i,id] of waiting.entries()){
    stopIfAborted();
    book.announce('저장된 집의 위치를 확인하는 중입니다… '+(i+1)+' / '+waiting.length);
    await book.ensureLocated(id,signal);
   }
   stopIfAborted();
   const all=book.items(),homes=all.filter(isPrecise);
   if(!homes.length)throw Error('위치를 정확히 확인한 집이 없습니다. 후보 주소에 번지, 도시, ZIP이 있는지 확인하세요.');
   book.announce('출근·퇴근 경로를 계산하는 중입니다…');
   const data=await root.TxProviderRequests.requestJson('osrm',tableUrl([...homes.map(x=>x.ll),work.ll]),{signal});
   await fuel;
   stopIfAborted();
   const results=parseTable(data,homes.length);
   estimates.clear();
   homes.forEach((home,i)=>{
    if(results[i])estimates.set(home.id,{...results[i],ll:home.ll,destination:to,approximate:!home.geocodeQuality.usableForSchoolCandidate});
   });
   const missed=all.filter(x=>!estimates.has(x.id));
   message='저장된 집 '+all.length+'곳 중 '+estimates.size+'곳의 통근을 계산했습니다. 교통량은 빠져 있어 출근 시간대에는 더 걸릴 수 있습니다.'+
    (missed.length?' 계산하지 못한 집: '+missed.map(x=>x.typedAddress).join(' / ')+'. 주소를 지도에서 확인하세요.':'');
  }catch(error){
   message=signal.aborted?'목적지가 바뀌어 통근 계산을 멈췄습니다. 다시 눌러 계산하세요.':
    '통근을 계산하지 못했습니다. '+(error.message||'잠시 후 다시 시도하세요.');
  }
  run=null;
  book.announce(message);
  book.refresh();
 }

 // ---- Button above the saved list ---------------------------------------
 const button=Object.assign(document.createElement('button'),{type:'button',className:'mini-btn',id:'candidateCommute'});
 const target=document.createElement('span'),note=document.createElement('p');
 target.className='candidate-commute-target';
 note.className='source';note.dataset.footnotesKeep='';
 note.textContent='누르면 직장 주소와 위치를 아직 확인하지 않은 집 주소가 Esri로, 좌표가 OSRM으로 전송됩니다. 결과는 저장하지 않으므로 새로고침하면 다시 계산하세요.';
 button.addEventListener('click',calculate);
 const bar=document.createElement('div');
 bar.className='candidate-commute';
 bar.append(button,target,note);
 function render(){
  const to=destination(),name=root.WorkplaceDestinations?.findByAddress(to)?.name;
  bar.hidden=!book.items().length;
  button.disabled=!!run;
  button.textContent=run?'통근 계산 중…':'저장된 집 통근 계산';
  target.textContent=!to?'목적지 없음 · 출퇴근 경로에서 직장을 고르세요':'목적지: '+(name||to)+
   (workplace?.text===to&&workplace.address!==to?' (지도 주소: '+workplace.address+')':'');
 }
 function destinationChanged(){
  if(run&&destination()!==run.to)run.controller.abort();
  if(estimates.size)book.refresh();else render();
 }
 root.CandidateCommute=Object.freeze({estimateFor,fuelFor,directions});
 document.querySelector('.candidate-library-bar')?.after(bar);
 $('destination')?.addEventListener('input',destinationChanged);
 $('officeSelect')?.addEventListener('change',destinationChanged);
 // The cost panel is built by another script, so listen where its fields bubble to.
 document.addEventListener('change',event=>{
  if(['tollDays','tollMpg','smartFuelGrade'].includes(event.target.id)&&estimates.size)book.refresh();
 });
 book.subscribe(render);
 book.refresh();
})(typeof window!=='undefined'?window:globalThis);
