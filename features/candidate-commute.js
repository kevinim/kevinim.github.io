'use strict';
// Road time from homes to the workplace and to the saved destinations A and B.
// Homes are the saved ones plus the address on the main search panel.
// With A or B saved, or once the user has pressed calculate for a workplace, missing times
// are calculated on their own; that button is the consent and says so. Otherwise it
// runs only on a click.
// Esri locates the addresses, then one OSRM table request returns both directions.
// Free-flow road times, never traffic. Results stay in memory: they come from
// coordinates that must not be stored.
// Loaded by candidate-library.js once a home or a destination is saved.
(function(root){
 const PRECISE=Object.freeze(['PointAddress','Subaddress','StreetAddress','StreetAddressExt','POI']);
 const MILE=1609.344,MIN_PLACE_SCORE=90;
 // Points are [latitude, longitude]; homes first, then destinations.
 function tableUrl(points){
  const path=points.map(([lat,lng])=>lng.toFixed(6)+','+lat.toFixed(6)).join(';');
  return 'https://router.project-osrm.org/table/v1/driving/'+path+'?annotations=duration,distance';
 }
 // Homes come first in the table, then destinations. Returns one list per home with
 // one entry per destination; null when either direction has no usable route.
 function parseTable(data,homes,destinations=1){
  if(data?.code!=='Ok'||!Array.isArray(data.durations)||!Array.isArray(data.distances))
   throw Error('경로 서비스 응답을 읽지 못했습니다.');
  const read=(matrix,from,to)=>{
   const n=matrix[from]?.[to];
   return typeof n==='number'&&Number.isFinite(n)&&n>=0?n:null;
  };
  return Array.from({length:homes},(_,i)=>Array.from({length:destinations},(_,k)=>{
   const to=homes+k;
   const values=[read(data.durations,i,to),read(data.durations,to,i),read(data.distances,i,to),read(data.distances,to,i)];
   if(values.includes(null))return null;
   const [out,back,outMeters,backMeters]=values;
   return {outMinutes:Math.max(1,Math.round(out/60)),backMinutes:Math.max(1,Math.round(back/60)),
    outMiles:outMeters/MILE,backMiles:backMeters/MILE};
  }));
 }
 function pickPlace(ranked){
  const best=ranked?.candidates?.[0];
  if(!best||!(best.score>=MIN_PLACE_SCORE)||!PRECISE.includes(best.attributes?.Addr_type))return null;
  return {address:best.address,ll:[best.location.y,best.location.x]};
 }
 // A home placed only at its city or ZIP center would get a made-up commute.
 function isPrecise(item){return Array.isArray(item?.ll)&&PRECISE.includes(item.geocodeQuality?.matchType)}
 const model=Object.freeze({tableUrl,parseTable,pickPlace,isPrecise});
 if(typeof module==='object'&&module.exports){module.exports=model;return;}

 const book=root.CandidateBook,core=root.CommuteEvidenceCore;
 if(!book||!core||root.CandidateCommute)return;
 const $=id=>document.getElementById(id);
 const SLOTS=Object.freeze(['commute',...book.store.DESTINATIONS]);
 // Keyed by the home's coordinates and the destination text, so a changed home or
 // destination simply has no estimate yet and an old one can never be shown for it.
 const estimates=new Map(),places=new Map();
 // What an automatic run already tried. Failures wait for the button, not a loop.
 const tried=new Set();
 let fuelData=null,run=null,timer=null,panelSeen=false,searchMessage='',calculated=false;

 function workplaceText(){
  const workplace=root.WorkplaceDestinations;
  if(!workplace)return '';
  if(workplace.current())return workplace.current();
  // Text that is not a complete address must not silently mean another place.
  const saved=$('destination')?.value.trim()?[]:workplace.list();
  return saved.length===1?saved[0].address:'';
 }
 const destination=slot=>slot==='commute'?workplaceText():book.destinations()[slot].address;
 const slotName=slot=>slot==='commute'?'직장':book.destinationLabel(slot);
 const wantedSlots=()=>SLOTS.filter(destination);
 const signature=()=>JSON.stringify(SLOTS.map(destination));
 const automatic=()=>book.store.DESTINATIONS.some(destination)||!!(workplaceText()&&root.WorkplaceDestinations.isAuto());
 const estimateKey=(ll,text)=>ll.join(',')+'|'+text;
 function estimateFor(item,slot='commute'){
  const text=destination(slot);
  const found=text&&item?.ll?estimates.get(estimateKey(item.ll,text)):null;
  return found?{...found,approximate:!item.geocodeQuality?.usableForSchoolCandidate}:null;
 }
 // Not tried yet since the last change. A failure is not pending: it waits for the button.
 function untried(item,slot){
  const text=destination(slot);
  if(!text||estimateFor(item,slot))return false;
  return item.ll?isPrecise(item)&&!tried.has(estimateKey(item.ll,text)):!tried.has(locateKey(item));
 }
 const isPending=(item,slot)=>automatic()&&untried(item,slot);
 // Read from the current homes each time, so adding or deleting one never leaves an old count.
 function summary(){
  const slots=wantedSlots(),saved=panelSeen?book.items():[];
  if(!slots.length)return '';
  const without=saved.filter(x=>!slots.some(slot=>estimateFor(x,slot)));
  const waiting=without.filter(x=>slots.some(slot=>untried(x,slot))),missed=without.filter(x=>!waiting.includes(x));
  const unknown=slots.filter(slot=>places.get(destination(slot))===null);
  return (saved.length?'저장된 집 '+saved.length+'곳 중 '+(saved.length-without.length)+'곳의 이동시간을 계산했습니다.':'이동시간을 계산했습니다.')+
   (waiting.length?automatic()?' 나머지 '+waiting.length+'곳은 계산하는 중입니다.':' 아직 계산하지 않은 '+waiting.length+'곳은 버튼을 눌러 계산하세요.':'')+
   ' 교통량은 빠져 있어 붐비는 시간에는 더 걸릴 수 있습니다.'+
   (unknown.length?' 위치를 찾지 못한 목적지: '+unknown.map(slotName).join(', ')+'. 주소를 확인하세요.':'')+
   (missed.length?' 계산하지 못한 집: '+missed.map(x=>x.typedAddress).join(' / ')+'. 주소를 지도에서 확인하세요.':'');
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
  const work=workplaceText();
  return [...(work?[['출근',work,{}],['퇴근',work,{reverse:true}],['유료도로 없이',work,{avoidTolls:true}]]:[]),
   ...book.store.DESTINATIONS.filter(destination).map(slot=>[slotName(slot),destination(slot),{}])]
   .map(([label,to,options])=>({label,href:core.directionsLink(item.typedAddress,to,options)})).filter(x=>x.href);
 }

 async function loadFuel(signal){
  if(fuelData)return;
  try{
   const [snapshot,counties]=await Promise.all(['./data/aaa-dfw-fuel-prices.json','./county-scopes.json']
    .map(url=>root.TxBoundedJson.requestJson(url,{signal})));
   fuelData={snapshot,counties};
  }catch{/* The commute is still useful; the fuel row says it is unavailable. */}
 }
 // null when the geocoder answered but found no exact place.
 async function locatePlace(text,signal){
  if(!places.has(text))places.set(text,pickPlace(rankTexasHomeCandidates(text,await geocodeAddress(text,signal))));
  return places.get(text);
 }
 // Saved homes wait until the comparison section is near the screen, so opening the
 // page for something else sends no saved address.
 function homes(){
  const searched=book.searched();
  return [...(panelSeen?book.items():[]),...(searched?[searched]:[])];
 }
 const locateKey=item=>'locate|'+item.typedAddress;
 function missing(){
  const texts=wantedSlots().map(destination);
  return homes().flatMap(item=>!item.ll?[locateKey(item)]:
   isPrecise(item)?texts.map(text=>estimateKey(item.ll,text)).filter(key=>!estimates.has(key)):[]);
 }
 function schedule(){
  clearTimeout(timer);
  if(run||!automatic())return;
  if(missing().some(key=>!tried.has(key)))timer=setTimeout(()=>calculate(false),400);
 }
 async function calculate(clicked){
  if(run)return;
  const slots=wantedSlots();
  calculated=false;
  if(!slots.length){
   status.textContent='목적지 A·B를 저장하거나 출퇴근 경로에서 직장을 고르거나 주소를 입력한 뒤 다시 누르세요.';
   return;
  }
  if(clicked){
   if(slots.includes('commute'))root.WorkplaceDestinations.allowAuto();
   tried.clear();panelSeen=true;
   for(const [text,place] of places)if(!place)places.delete(text);
  }
  const current=run={wanted:signature(),controller:new AbortController()};
  const {signal}=current.controller;
  const stopIfAborted=()=>{if(signal.aborted)throw new DOMException('cancelled','AbortError')};
  const planned=homes();
  let message='';
  render();
  try{
   status.textContent='목적지 위치를 확인하는 중입니다…';
   const fuel=slots.includes('commute')?loadFuel(signal):null,found=[],unknown=[];
   for(const slot of slots){
    stopIfAborted();
    const text=destination(slot),place=await locatePlace(text,signal);
    if(place)found.push({text,ll:place.ll});else unknown.push(slotName(slot));
   }
   if(!found.length)throw Error('목적지의 정확한 위치를 찾지 못했습니다. 번지, 도시, TX를 포함해 다시 입력하세요.');
   const waiting=planned.filter(x=>!x.ll);
   for(const [i,item] of waiting.entries()){
    stopIfAborted();
    status.textContent='저장된 집의 위치를 확인하는 중입니다… '+(i+1)+' / '+waiting.length;
    await book.ensureLocated(item.id,signal);
   }
   stopIfAborted();
   const all=homes(),origins=[...new Map(all.filter(isPrecise).map(x=>[x.ll.join(','),x])).values()];
   if(!origins.length)throw Error('위치를 정확히 확인한 집이 없습니다. 집 주소에 번지, 도시, ZIP이 있는지 확인하세요.');
   status.textContent='가는 길과 오는 길을 계산하는 중입니다…';
   const data=await root.TxProviderRequests.requestJson('osrm',tableUrl([...origins,...found].map(x=>x.ll)),{signal});
   await fuel;
   stopIfAborted();
   parseTable(data,origins.length,found.length).forEach((row,i)=>row.forEach((estimate,k)=>{
    if(estimate)estimates.set(estimateKey(origins[i].ll,found[k].text),estimate);
   }));
   calculated=true;
   searchMessage=unknown.length?'위치를 찾지 못한 목적지: '+unknown.join(', '):'';
  }catch(error){
   message=signal.aborted?'목적지가 바뀌어 계산을 멈췄습니다.'+(automatic()?'':' 다시 눌러 계산하세요.'):
    '이동시간을 계산하지 못했습니다. '+(error.message||'잠시 후 다시 시도하세요.');
   searchMessage=signal.aborted?'':message;
  }
  run=null;
  if(!signal.aborted){
   // Only what this run covered: a home added meanwhile still gets its own turn.
   const texts=slots.map(destination);
   for(const item of [...planned,...book.items().filter(x=>planned.some(p=>p.id&&p.id===x.id))]){
    tried.add(locateKey(item));
    if(item.ll)for(const text of texts)tried.add(estimateKey(item.ll,text));
   }
  }
  status.textContent=calculated?summary():message;
  book.refresh();
 }

 // ---- Button above the saved list, and one line under the address search --
 const make=(tag,props)=>Object.assign(document.createElement(tag),props);
 const button=make('button',{type:'button',className:'mini-btn',id:'candidateCommute'});
 const target=make('span',{className:'candidate-commute-target'}),note=make('p',{className:'source'});
 const status=make('p',{className:'source',id:'candidateCommuteStatus'});
 status.setAttribute('role','status');
 note.dataset.footnotesKeep=status.dataset.footnotesKeep='';
 button.addEventListener('click',()=>calculate(true));
 const bar=make('div',{className:'candidate-commute'});
 bar.append(button,target,status,note);
 const searchLine=make('p',{className:'source home-destination-times',id:'homeDestinationTimes',hidden:true});
 searchLine.setAttribute('role','status');searchLine.dataset.footnotesKeep='';
 function describe(slot){
  const text=destination(slot),place=places.get(text);
  const name=slot==='commute'?root.WorkplaceDestinations?.findByAddress(text)?.name||text:text;
  return slotName(slot)+': '+name+(place&&place.address!==text?' (지도 주소: '+place.address+')':'');
 }
 function renderSearchLine(){
  const searched=book.searched(),slots=automatic()?wantedSlots():[];
  searchLine.hidden=!searched||!slots.length;
  if(searchLine.hidden)return;
  const times=slots.map(slot=>[slot,estimateFor(searched,slot)]).filter(x=>x[1]);
  const text=times.length?'이 집에서 '+times.map(([slot,x])=>slotName(slot)+' 약 '+x.outMinutes+'분').join(', ')+' (교통량 제외)'+(searchMessage?'. '+searchMessage:''):
   !isPrecise(searched)?'집 위치가 정확하지 않아 목적지까지 이동시간을 계산하지 않았습니다.':
   run?'목적지까지 이동시간을 계산하는 중입니다…':searchMessage;
  if(searchLine.textContent!==text)searchLine.textContent=text;
 }
 function render(){
  const slots=wantedSlots();
  bar.hidden=!book.items().length;
  button.disabled=!!run;
  button.textContent=run?'이동시간 계산 중…':automatic()?'이동시간 다시 계산':'저장된 집 이동시간 계산';
  target.textContent=slots.length?slots.map(describe).join(' / '):'목적지 없음 · 목적지 A·B를 저장하거나 출퇴근 경로에서 직장을 고르세요';
  note.textContent=(automatic()?'주소를 검색하거나 집·목적지가 바뀌면 자동으로 다시 계산합니다. 이때':'누르면')+
   ' 목적지 주소와 위치를 아직 확인하지 않은 집 주소가 Esri로, 좌표가 OSRM으로 전송됩니다. 결과는 저장하지 않'+
   (automatic()?'고, 새로고침하면 이 비교 화면을 볼 때 다시 계산합니다.':'습니다. 한 번 누르면 그 뒤로는 직장 주소를 지울 때까지 주소를 검색하거나 집·직장이 바뀌거나 새로고침할 때 자동으로 다시 계산합니다.');
  if(calculated&&!run){
   const text=summary();
   if(status.textContent!==text)status.textContent=text;
  }
  renderSearchLine();
 }
 function changed(){
  if(run&&signature()!==run.wanted)run.controller.abort();
  render();
  schedule();
 }
 root.CandidateCommute=Object.freeze({estimateFor,isPending,hasWorkplace:()=>!!workplaceText(),fuelFor,directions,calculate:()=>calculate(true)});
 document.querySelector('.candidate-library-list')?.before(bar);
 // A search scrolls to the assigned-school panel; above it the line would be off screen.
 ($('homeAssignmentPriorityDescription')||$('homeStatus'))?.after(searchLine);
 root.WorkplaceDestinations?.subscribe(()=>book.refresh());
 // The search panel rewrites its status whenever its address is set or cleared.
 if($('homeStatus'))new MutationObserver(changed).observe($('homeStatus'),{childList:true,characterData:true,subtree:true});
 const panel=document.querySelector('.candidate-panel');
 if(panel)new IntersectionObserver((entries,observer)=>{
  if(!entries.some(x=>x.isIntersecting))return;
  observer.disconnect();panelSeen=true;schedule();
 },{rootMargin:'300px'}).observe(panel);
 // The cost panel is built by another script, so listen where its fields bubble to.
 document.addEventListener('change',event=>{
  if(['tollDays','tollMpg','smartFuelGrade'].includes(event.target.id)&&estimates.size)book.refresh();
 });
 book.subscribe(changed);
 book.refresh();
})(typeof window!=='undefined'?window:globalThis);
