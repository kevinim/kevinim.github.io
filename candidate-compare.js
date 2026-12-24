'use strict';

const CANDIDATE_PRIORITY_IDS=Object.freeze(['school','commute','destinationA','destinationB','hazards','healthcare','housing']);
const CANDIDATE_TRAVEL_IDS=Object.freeze(['commute','destinationA','destinationB']);
function destinationLabel(slot,destinations){
  const name=destinations?.[slot]?.name;
  return (slot==='destinationA'?'목적지 A':'목적지 B')+(name?' · '+name:'');
}
function normalizedCandidateAddress(value){
  return String(value||'').trim().replace(/\s+/g,' ').toLocaleLowerCase('en-US');
}
function parseCandidateMinutes(value){
  if(value===null||value===undefined||String(value).trim()==='')return null;
  const n=Number(value);
  return Number.isInteger(n)&&n>=1&&n<=240?n:null;
}
function parseCandidateRent(value){
 if(value===null||value===undefined||String(value).trim()==='')return null;
 const n=Number(value);return Number.isInteger(n)&&n>=1&&n<=30000?n:null;
}
function updateCandidateHousing(items,index,key,value){
 if(!Array.isArray(items)||!Number.isInteger(index)||index<0||index>=items.length||
   !['monthlyRent','photosReviewed'].includes(key))return items;
 return items.map((item,i)=>i===index?{...item,homeNotes:{...(item.homeNotes||{}),
   [key]:key==='photosReviewed'?value===true:parseCandidateRent(value)}}:item);
}
function housingCandidateFact(item){
 const notes=item?.homeNotes||{},rent=parseCandidateRent(notes.monthlyRent),photo=notes.photosReviewed===true;
 return {id:'housing',label:'임대료 · 매물 사진',state:rent===null&&!photo?'unknown':'entered',
  value:(rent===null?'월 임대료 미입력':'월 $'+rent.toLocaleString('en-US'))+' · 사진 '+(photo?'검토 표시':'미검토'),
  note:'직접 입력·선택한 매물 정보 · 사진·가격·가용성 별도 확인 · 서버 저장 안 함'};
}
function updateCandidateMinutes(items,index,key,value){
  if(!Array.isArray(items)||!Number.isInteger(index)||index<0||index>=items.length||
     !CANDIDATE_TRAVEL_IDS.includes(key))return items;
  const minutes=parseCandidateMinutes(value);
  return items.map((item,i)=>i===index?{...item,travelMinutes:{...(item.travelMinutes||{}),[key]:minutes}}:item);
}
// A condition is never marked verified using a campus marker, ZIP, GIS boundary,
// a user-entered trip estimate, or a city/county hazard/healthcare observation.
// estimate: optional free-flow road estimate; it never counts as a checked commute.
// destinations: {destinationA:{name,address,estimate,pending}, destinationB:{…}}.
// pending: the road estimate is still being calculated.
function candidateSuitability(item,assignment,estimate=null,destinations=null,pending=false){
  const status=assignment?.status||'unavailable';
  const disputed=['conflict','apartment-split-review','feeder-review',
    'boundary-review','finder-boundary-review','needs-address-verification'].includes(status);
  const schoolLoading=status==='loading';
  const school={
    id:'school',label:'초·중·고 B 이상',state:disputed?'conflict':schoolLoading?'loading':'unknown',
    value:disputed?'경계·배정 확인 필요':schoolLoading?'학교 자료 조회 중':'공식 배정 미확인',
    note:'TEA 2026 학업등급은 주소 배정 인증이 아님 · 공식 Finder에서 학년·호수 확인'
  };
  // The user's own mark. It never hides a dispute between the map sources.
  if(item?.assignmentCheckedOn){
    if(school.state==='unknown'){school.state='entered';school.value='공식 검색기에서 직접 확인 표시';}
    school.note='사용자 확인 표시 '+item.assignmentCheckedOn+' · 이 사이트가 배정을 인증한 것은 아님';
  }
  const minutes=item?.travelMinutes||{};
  const work=parseCandidateMinutes(minutes.commute);
  const commute={
    id:'commute',label:'Plano 직장 · 30분 목표',
    state:work===null?'unknown':work<=30?'entered-met':'entered-over',
    value:work===null?'이동시간 확인 필요':work<=30?'입력 기준 30분 이내':'입력 기준 30분 초과',
    note:work===null?'출근 시간대의 실제 경로를 측정해 입력':'사용자 입력 '+work+'분 · 도로·교통상황 검증 전'
  };
  if(work===null&&estimate){
    commute.state='estimated';
    commute.value=estimate.outMinutes>30?'교통량 없이도 30분 초과 추정':'교통량 제외 약 '+estimate.outMinutes+'분 추정';
    commute.note='출근 '+estimate.outMinutes+'분 · 퇴근 '+estimate.backMinutes+'분(OSRM 도로망). 출근 시간대에는 더 걸릴 수 있으니 실제 시간을 확인해 입력';
  }
  if(work===null&&!estimate&&pending){
    commute.value='이동시간 계산 중…';
    commute.note='집과 직장 위치, 도로 경로를 확인하고 있습니다';
  }
  function visit(id){
    const n=parseCandidateMinutes(minutes[id]),{address,estimate:road,pending:waiting}=destinations?.[id]||{};
    const fact={id,label:destinationLabel(id,destinations)};
    if(n!==null)return {...fact,state:'entered',value:'사용자 입력 '+n+'분',note:'이동수단·시간대 미검증 · 합격 기준 미설정'};
    if(road)return {...fact,state:'estimated',value:'교통량 제외 약 '+road.outMinutes+'분 추정',
      note:'가는 길 '+road.outMinutes+'분 · 오는 길 '+road.backMinutes+'분(OSRM 도로망). 붐비는 시간에는 더 걸릴 수 있음'};
    if(address&&waiting)return {...fact,state:'unknown',value:'이동시간 계산 중…',note:'집과 목적지 위치, 도로 경로를 확인하고 있습니다'};
    return {...fact,state:'unknown',value:'이동시간 확인 필요',note:'아직 계산하지 못함 · 주소와 경로 확인 필요'};
  }
  // A destination without an address or typed minutes takes no row, as in the table.
  const visits=['destinationA','destinationB'].filter(id=>destinations?.[id]?.address||parseCandidateMinutes(minutes[id])!==null);
  return [school,commute,...visits.map(visit),
    {id:'hazards',label:'재난·정전',state:'unknown',value:'주택별 확인 필요',
     note:'FEMA/NOAA 과거 집계는 개별 주소 위험·정전확률이 아님'},
    {id:'healthcare',label:'응급의료',state:'unknown',value:'운전시간 확인 필요',
     note:'CMS 병원 좌표의 직선거리는 실제 응급실 운영·도착시간이 아님'},
    housingCandidateFact(item)];
}
// Which of the five checks are still open for one saved home. No score and no ranking.
// Only what the user entered or marked closes a check: a map zone or a free-flow road
// estimate does not. Reference amounts do close the cost check, and are counted in its text.
// cost: CandidateCosts.summarize() result, or null while it is unavailable.
function remainingCandidateChecks(item,{workplace=false,estimated=false,pending=false,cost=null,visitLabels={},leaseLabels={}}={}){
  const minutes=parseCandidateMinutes(item?.travelMinutes?.commute),rent=parseCandidateRent(item?.homeNotes?.monthlyRent);
  const checked=item?.assignmentCheckedOn||'',visit=item?.visitStatus||'none',lease=item?.leaseStatus||'none';
  const missing=cost?.missing||[],guessed=(cost?.lines||[]).filter(x=>x.usd!==null&&x.basis!=='직접 입력').length;
  return [
    {id:'school',label:'배정',done:!!checked,detail:checked?checked+' 확인 표시':'공식 검색기 확인 전'},
    {id:'commute',label:'통근',done:minutes!==null,detail:minutes!==null?'직접 확인 '+minutes+'분':
      !workplace?'직장 미정':estimated?'교통량 제외 추정만 있음':pending?'추정 계산 중':'출근 시간대 확인 전'},
    {id:'cost',label:'비용',done:rent!==null&&!!cost&&!missing.length,detail:rent===null?'임대료 미입력':
      !cost?'항목별 금액 확인 전':missing.length?missing[0]+(missing.length>1?' 외 '+(missing.length-1)+'개':'')+' 금액 없음':
      guessed?'금액 있음 · 추정 '+guessed+'개 포함':'모두 직접 입력'},
    {id:'visit',label:'방문',done:visit==='visited'||visit==='declined',detail:visitLabels[visit]||visit},
    {id:'lease',label:'계약',done:lease==='done',detail:leaseLabels[lease]||lease}
  ];
}
function orderedCandidateSuitability(facts,priority){
  if(!CANDIDATE_PRIORITY_IDS.includes(priority))return facts;
  return facts.slice().sort((a,b)=>(a.id===priority?-1:0)-(b.id===priority?-1:0));
}

function addCandidate(items, candidate) {
  if (!Array.isArray(items)||!candidate||!normalizedCandidateAddress(candidate.address)||
      !Array.isArray(candidate.ll)||candidate.ll.length!==2||
      !candidate.ll.every(Number.isFinite)||items.length >= 3||
      items.some(x => normalizedCandidateAddress(x.address) === normalizedCandidateAddress(candidate.address))) return items;
  return [...items, { address: candidate.address, typedAddress:candidate.typedAddress||candidate.address, ll: [...candidate.ll], geocodeQuality: candidate.geocodeQuality ? {...candidate.geocodeQuality} : null, parcel: candidate.parcel?.status==='matched' ? {...candidate.parcel} : null, officialReview: candidate.officialReview ? {...candidate.officialReview} : null, officialDraft: candidate.officialDraft ? {...candidate.officialDraft} : null, mckinneyLiveCheck: candidate.mckinneyLiveCheck&&candidate.mckinneyLiveCheck.kind!=='loading' ? candidate.mckinneyLiveCheck : null }];
}
function removeCandidate(items, index) { return items.filter((_, i) => i !== index); }
if (typeof module !== 'undefined') module.exports = { addCandidate, removeCandidate, normalizedCandidateAddress, parseCandidateMinutes, updateCandidateMinutes, destinationLabel, candidateSuitability, remainingCandidateChecks, orderedCandidateSuitability, parseCandidateRent, updateCandidateHousing, housingCandidateFact };
if (typeof document !== 'undefined') {
  let comparisons = [];
  let focusPriority='school';
  // Without the store (UAT pages) candidates live only until the page is reloaded.
  const store=window.CandidateStore||null;
  const keepNote=store?'이 브라우저에 저장됩니다.':'새로고침하면 삭제됩니다.';
  let destinations={destinationA:{name:'',address:''},destinationB:{name:'',address:''}};
  const criterionNames={school:'학교',commute:'Plano 출근',hazards:'재난·정전',healthcare:'응급의료',housing:'임대·사진'};
  function housingInputs(item,index){
    const rent=parseCandidateRent(item?.homeNotes?.monthlyRent);
    const checked=item?.homeNotes?.photosReviewed===true?' checked':'';
    return '<details class="candidate-housing-entry"><summary>임대료 · 매물 사진 직접 확인</summary>'+
      '<div class="candidate-housing-fields">'+
      '<label>월 임대료 ($)<input type="number" inputmode="numeric" min="1" max="30000" step="1"'+
      ' data-candidate-rent="'+index+'" aria-label="후보 '+ (index+1)+' 월 임대료 (달러)"'+
      ' value="'+(rent??'')+'"></label>'+
      '<label class="candidate-housing-photos"><input type="checkbox" data-candidate-photos="'+index+'"'+checked+'>'+
      '<span>매물 사진 검토 표시</span></label></div>'+
      '<p>직접 작성한 확인 메모입니다. 매물 제공처·사진·실제 가격을 확인하세요. '+keepNote+'</p></details>';
  }
  function drawSuitability(item,assignment,index){
    const travel=window.CandidateCommute;
    // undefined: the time module is still loading; null: it could not be loaded.
    const pending=slot=>travel===undefined||!!travel?.isPending(item,slot);
    const facts=orderedCandidateSuitability(candidateSuitability(item,assignment,travel?.estimateFor(item),
      Object.fromEntries(Object.entries(destinations).map(([slot,x])=>[slot,{...x,estimate:travel?.estimateFor(item,slot),pending:pending(slot)}])),
      !!travel?.isPending(item,'commute')),focusPriority);
    const rows=facts.map(f=>'<div class="candidate-fit-row"><dt>'+escape(f.label)+'</dt>'+
      '<dd><span class="candidate-fit-state" data-state="'+f.state+'">'+escape(f.value)+'</span>'+
      '<small>'+escape(f.note)+'</small></dd></div>').join('');
    const minutes=item.travelMinutes||{};
    const fields=CANDIDATE_TRAVEL_IDS.map(key=>[key,key==='commute'?'Plano 출근':destinationLabel(key,destinations)])
      .map(([key,label])=>'<label>'+escape(label)+' (분)<input type="number" inputmode="numeric" min="1" max="240" step="1"'+
      ' data-candidate-minutes="'+key+'" data-candidate-index="'+index+'"'+
      ' aria-label="후보 '+ (index+1)+' '+escape(label)+' 이동시간(분)"'+
      ' value="'+(parseCandidateMinutes(minutes[key])??'')+'"></label>').join('');
    return '<section class="candidate-fit" aria-label="후보 '+ (index+1)+' 조건별 적합성">'+
      '<strong class="candidate-fit-title">조건별 적합성 · 미확인 항목 별도</strong>'+
      '<dl class="candidate-fit-list">'+rows+'</dl>'+
      '<details class="candidate-time-entry"><summary>이동시간 직접 입력 (선택)</summary>'+
      '<div class="candidate-time-fields">'+fields+'</div>'+
      '<p>사용자 입력값은 검증된 통근시간이 아닙니다. '+keepNote+'</p></details>'+housingInputs(item,index)+'</section>';
  }
  function ensureCandidateSuitabilityStyles(){
    if(document.querySelector('link[data-candidate-suitability-css]'))return;
    const css=document.createElement('link');
    css.rel='stylesheet';css.href='./features/candidate-suitability.css?v=3';
    css.dataset.candidateSuitabilityCss='1';
    document.head.appendChild(css);
  }
  function namePriorities(select=el('candidatePriority')){
    for(const option of select?.options||[]){
      const key=option.value,name=criterionNames[key];
      const empty=!name&&!destinations[key].address&&!comparisons.some(x=>parseCandidateMinutes(x.travelMinutes?.[key])!==null);
      option.textContent=(name||destinationLabel(key,destinations))+(empty?' (미설정)':'');
      option.disabled=empty;
    }
  }
  function mountPriority(){
    const status=el('candidateStatus');
    if(!status||el('candidatePriority'))return;
    const bar=document.createElement('div');bar.className='candidate-priority';
    const label=document.createElement('label');label.htmlFor='candidatePriority';
    label.textContent='비교에서 먼저 볼 조건';
    const select=document.createElement('select');select.id='candidatePriority';
    select.setAttribute('aria-label','주소 비교 조건 우선순위');
    for(const key of CANDIDATE_PRIORITY_IDS){
      const option=document.createElement('option');option.value=key;
      select.appendChild(option);
    }
    namePriorities(select);
    select.value=focusPriority;
    select.addEventListener('change',()=>{focusPriority=select.value;drawCandidates();});
    bar.append(label,select);
    const info=document.createElement('p');info.className='candidate-priority-note';
    info.textContent='총점·자동 순위 없음. 학교 배정·통근·지역 위험은 자료와 측정 수준을 각각 확인합니다. 인구 구성은 점수에 사용하지 않습니다.';
    bar.appendChild(info);status.after(bar);
  }
  // Rendering a focused input can dispatch a nested change event during
  // DOM replacement. One renderer owns the container at any moment.
  let drawingCandidates=false;
  function drawCandidates() {
    if(drawingCandidates)return;
    drawingCandidates=true;
    try {
    const container = el('candidateCards');
    const focused=focusedControl(container);
    if(focused)document.activeElement.blur();
    el('candidateCount').textContent = comparisons.length + ' / 3';
    if (!comparisons.length) {
      container.innerHTML = '<div class="candidate-empty">주소 검색 후 <b>비교함에 추가</b>를 누르면 여기에 표시됩니다.</div>';
      return;
    }
    // Prevent optional comparison CSS from increasing first-paint stylesheet count.
    ensureCandidateSuitabilityStyles();
    const expanded=[...container.querySelectorAll('.candidate-time-entry')].map(d=>d.open);
    const demographicsExpanded=[...container.querySelectorAll('.candidate-demographics')].map(d=>d.open);
    const housingExpanded=[...container.querySelectorAll('.candidate-housing-entry')].map(d=>d.open);
    container.innerHTML = comparisons.map((item, i) => {
      const zipMatches = item.ll?homeZipMatches(item.ll):[], d = zipMatches.length === 1 ? zipMatches[0] : null;
      const assignment=schoolAssignmentFor(item);
      const located=item.ll!==null;
      const schoolText = item.mckinneyLiveCheck?.kind==='loading'?'<b>매키니 공개 지도와 대조하는 중입니다…</b>':
        !located&&assignment.status==='needs-address-verification'?'<b>위치 확인 전</b><br>저장된 주소의 위치를 확인하면 학교 참고 자료가 표시됩니다.':candidateSchoolHtml(item,assignment);
      const locate=located?'':'<button type="button" class="mini-btn candidate-locate" data-locate="'+i+'"'+(book.isLocating(item.id)?' disabled':'')+'>'+
        (book.isLocating(item.id)?'위치 확인 중…':'위치·학교 조회')+'</button><small class="candidate-locate-note">누르면 이 주소가 Esri 주소 검색으로 전송됩니다.</small>';
      const typed=item.typedAddress||item.address;
      const matched=located&&normalizedCandidateAddress(typed)!==normalizedCandidateAddress(item.address)?'<small class="candidate-matched">지도 주소: '+escape(item.address)+'</small>':'';
      const rows = d ? [['ZIP 통계구역',escape(d.z+' · 대표 지명 '+displayPlace(d.name))],['전체 인구',d.pop == null ? '미공개' : fmt(d.pop)+'명'],['중위 연령',d.age == null ? '미공개' : d.age+'세'],['18세 미만',pct(d.kids)],['미성년자 동거 가구',pct(d.childHH)],['중위 가구 소득',money(d.income)],['백인 (비히스패닉)',pct(d.white)],['흑인 (비히스패닉)',pct(d.black)],['아시아계 (비히스패닉)',pct(d.asian)],['히스패닉',pct(d.hispanic)],['복수 인종 (비히스패닉)',pct(d.multiracial)],['미 원주민 (비히스패닉)',pct(d.native)],['태평양 제도계 (비히스패닉)',pct(d.pacific)],['기타 인종 (비히스패닉)',pct(d.other)],['한국계',pct(d.korean)],['인도계',pct(d.indian)],['중국계',pct(d.chinese)],['베트남계',pct(d.vietnamese)],['필리핀계',pct(d.filipino)]] : [['지역',located?'ZIP 경계 확인 필요':'위치 확인 후 표시']];
      return `<article class="candidate-card"><div class="candidate-heading"><strong>후보 ${i+1}</strong><button type="button" class="mini-btn" data-remove="${i}" aria-label="후보 ${i+1} ${store?'비교에서 빼기':'삭제'}">${store?'비교에서 빼기':'삭제'}</button></div><div class="candidate-address">${escape(typed)}</div>${matched}<div class="candidate-schools"><b>주소 연결 학교 · TEA 2026 예비 등급</b><br>${schoolText}</div>${locate}${drawSuitability(item,assignment,i)}<details class="candidate-demographics"><summary>ZIP 통계 참고 펼치기 · ACS 2024</summary><p class="candidate-demographics-note">ZIP/ZCTA 추정 통계이며 배정학교·주소별 위험 또는 주민 개개인을 뜻하지 않습니다.</p><dl>${rows.map(([label,value])=>`<div><dt>${label}</dt><dd>${value}</dd></div>`).join('')}</dl></details><button type="button" class="mini-btn candidate-open" data-open="${i}">지도에서 보기</button></article>`;
    }).join('');
    container.querySelectorAll('.candidate-time-entry').forEach((node,i)=>{node.open=!!expanded[i]});
    container.querySelectorAll('.candidate-demographics').forEach((node,i)=>{node.open=!!demographicsExpanded[i]});
    container.querySelectorAll('.candidate-housing-entry').forEach((node,i)=>{node.open=!!housingExpanded[i]});
    container.querySelectorAll('[data-candidate-minutes]').forEach(input=>input.addEventListener('change',()=>{
      const index=Number(input.dataset.candidateIndex),key=input.dataset.candidateMinutes;
      const raw=input.value,minutes=parseCandidateMinutes(raw);
      if(raw.trim()!==''&&minutes===null){
        announce('이동시간은 1~240분의 정수로 입력하거나 비워 주세요.');
        input.value=String(comparisons[index]?.travelMinutes?.[key]??'');
        return;
      }
      commitCompared(updateCandidateMinutes(comparisons,index,key,raw),
        '사용자 입력 이동시간을 비교 카드에 반영했습니다. 공식 측정·교통량 검증 결과는 아닙니다.');
    }));
    container.querySelectorAll('[data-candidate-rent]').forEach(input=>input.addEventListener('change',()=>{
      const index=Number(input.dataset.candidateRent),raw=input.value,rent=parseCandidateRent(raw);
      if(raw.trim()!==''&&rent===null){
        announce('월 임대료는 1~30,000달러 정수를 입력하거나 비워 주세요.');
        input.value=String(parseCandidateRent(comparisons[index]?.homeNotes?.monthlyRent)??'');
        return;
      }
      commitCompared(updateCandidateHousing(comparisons,index,'monthlyRent',raw),'직접 입력한 임대료를 반영했습니다. '+keepNote);
    }));
    container.querySelectorAll('[data-candidate-photos]').forEach(input=>input.addEventListener('change',()=>{
      commitCompared(updateCandidateHousing(comparisons,Number(input.dataset.candidatePhotos),'photosReviewed',input.checked),
        '사진 검토 여부를 반영했습니다. '+keepNote);
    }));
    container.querySelectorAll('[data-remove]').forEach(button => button.addEventListener('click', () => {
      const id=comparisons[+button.dataset.remove]?.id;
      if(store)book.setCompared(id,false);else book.remove(id);
    }));
    container.querySelectorAll('[data-locate]').forEach(button=>button.addEventListener('click',()=>book.locate(comparisons[+button.dataset.locate]?.id)));
    container.querySelectorAll('[data-open]').forEach(button => button.addEventListener('click', () => openOnMap(comparisons[+button.dataset.open])));
    if(focused)container.querySelector(focused)?.focus({preventScroll:true});
    } finally { drawingCandidates=false; }
  }
  // The control being used, so that a redraw can return focus to its new copy.
  function focusedControl(container){
    const active=document.activeElement;
    if(!active||!container.contains(active))return null;
    const keys=[...active.attributes].filter(a=>a.name.startsWith('data-'));
    return keys.length?keys.map(a=>'['+a.name+'="'+a.value+'"]').join(''):null;
  }

  // ---- Saved candidates -------------------------------------------------
  // library holds every saved home; comparisons is the part (max 3) on the cards.
  // Coordinates, geocode quality and school evidence stay in memory only.
  let library=[],undoState=null,nextCandidateId=1;
  const listeners=[],locating=new Set();
  function announce(message){el('candidateStatus').textContent=message;}
  function toRecord(item){
    return {address:item.typedAddress,listingUrl:item.listingUrl,monthlyRent:item.homeNotes?.monthlyRent,
      monthlyCosts:item.monthlyCosts,photosReviewed:item.homeNotes?.photosReviewed,travelMinutes:item.travelMinutes,assignmentCheckedOn:item.assignmentCheckedOn,visitStatus:item.visitStatus,
      leaseStatus:item.leaseStatus,memo:item.memo,compared:item.compared,createdAt:item.createdAt,updatedAt:item.updatedAt};
  }
  function fromRecord(record){
    const {monthlyRent,photosReviewed,...rest}=record;
    return {...rest,id:nextCandidateId++,typedAddress:record.address,ll:null,geocodeQuality:null,parcel:null,
      officialReview:null,officialDraft:null,mckinneyLiveCheck:null,homeNotes:{monthlyRent,photosReviewed}};
  }
  // Stored records replace the notes; a location already checked on this screen is kept.
  function withKnownLocations(records){
    return records.map(record=>{
      const item=fromRecord(record);
      const known=library.find(x=>normalizedCandidateAddress(x.typedAddress)===normalizedCandidateAddress(record.address));
      return known?{...item,id:known.id,address:known.address,...locationOf(known)}:item;
    });
  }
  function locationOf(item){
    return {ll:item.ll,geocodeQuality:item.geocodeQuality,parcel:item.parcel,officialReview:item.officialReview,
      officialDraft:item.officialDraft,mckinneyLiveCheck:item.mckinneyLiveCheck};
  }
  function setLibrary(next){library=next;comparisons=next.filter(x=>x.compared);}
  function setDestinations(next){destinations=next;namePriorities();}
  function commit(next,message,{undoable=false,places=destinations,say=announce}={}){
    undoState=undoable?{library,destinations}:null;
    setLibrary(next);setDestinations(places);
    const saved=!store||store.save(store.browserStorage(),library.map(toRecord),destinations);
    if(message||!saved)say((message||'')+(saved?'':' 이 브라우저에 저장하지 못했습니다. 새로고침하기 전에 JSON으로 내보내세요.'));
    redraw();
  }
  function commitCompared(updated,message){
    const now=new Date().toISOString();
    commit(library.map(x=>{
      const i=comparisons.indexOf(x);
      return i<0||updated[i]===x?x:{...updated[i],updatedAt:now};
    }),message);
  }
  function patchItem(id,patch){return library.map(x=>x.id===id?{...x,...patch}:x);}
  // Location results are not saved, so they never go through commit().
  function setLocation(id,patch){setLibrary(patchItem(id,patch));redraw();}
  // Replacing the cards between mouse-down and click would swallow the click that
  // caused a field to lose focus. Wait until the click has been delivered.
  let mouseDown=false,redrawWaiting=false;
  function redraw(){
    if(mouseDown){redrawWaiting=true;return;}
    drawCandidates();
    listeners.forEach(listener=>listener());
    checkMcKinneyLive();
  }
  document.addEventListener('mousedown',()=>{mouseDown=true;},true);
  document.addEventListener('mouseup',()=>{
    mouseDown=false;
    if(redrawWaiting){redrawWaiting=false;setTimeout(redraw,0);}
  },true);

  function openOnMap(item){
    if(!item)return;
    if(!item.ll){
      // Not located in this visit: run the normal address search and its choices.
      el('homeAddress').value=item.typedAddress;
      el('homeForm').requestSubmit();
      return;
    }
    el('homeAddress').value = item.typedAddress;
    useHomeCandidate({address:item.address,location:{y:item.ll[0],x:item.ll[1]},savedTypedAddress:item.typedAddress,savedGeocodeQuality:item.geocodeQuality,savedParcel:item.parcel,savedOfficialReview:item.officialReview,savedOfficialDraft:item.officialDraft});
    el('map').scrollIntoView({behavior:'smooth',block:'center'});
  }
  // A comparison card must withhold a school that the live McKinney layers dispute,
  // also when the home was re-located here instead of in the main search.
  function checkMcKinneyLive(){
    if(typeof state==='undefined'||!window.McKinneyLiveAddressLookup||state.liveFinder?.['043907']!==true)return;
    for(const item of comparisons){
      if(!item.ll||item.mckinneyLiveCheck||!item.geocodeQuality?.usableForSchoolCandidate)continue;
      const candidate=schoolAssignmentFor(item);
      if(candidate?.district!=='043907'||candidate.status!=='finder-current')continue;
      const {id,ll}=item;
      setLibrary(patchItem(id,{mckinneyLiveCheck:{kind:'loading'}}));
      window.McKinneyLiveAddressLookup.lookup({
        point:[ll[1],ll[0]],localCandidate:candidate,
        requestJson:(url,options)=>window.TxBoundedJson.requestJson(url,options),
        convert:data=>convertMetrostudyZones(data,MCKINNEY_FINDER),
        contains:geometryContains,signal:new AbortController().signal
      }).catch(()=>({kind:'unavailable'})).then(result=>{
        if(library.find(x=>x.id===id)?.ll===ll)setLocation(id,{mckinneyLiveCheck:result});
      });
    }
  }
  const book={
    store,
    items:()=>library,
    compared:()=>comparisons,
    canUndo:()=>!!undoState,
    destinations:()=>destinations,
    destinationLabel:slot=>destinationLabel(slot,destinations),
    // The address on the main search panel, saved or not.
    searched:()=>typeof home==='undefined'?null:home,
    isLocating:id=>locating.has(id),
    // The district's own school finder for a located home; null when the district is unclear.
    finderFor(item){
      if(!item?.ll||typeof DISTRICT_REGISTRY==='undefined')return null;
      const district=DISTRICT_REGISTRY[schoolAssignmentFor(item)?.district];
      const href=district&&window.TrustedLinkPolicy?.official(district.official);
      return href?{label:district.ko+' 학군 공식 검색기',href}:null;
    },
    subscribe(listener){listeners.push(listener);listener();},
    announce,openOnMap,refresh:redraw,
    // Returns false when the value is not acceptable; nothing is changed then.
    update(id,key,value){
      const item=library.find(x=>x.id===id);
      if(!item)return false;
      let patch;
      if(key==='monthlyRent'){
        const rent=parseCandidateRent(value);
        if(rent===null&&String(value).trim()!=='')return false;
        patch={homeNotes:{...item.homeNotes,monthlyRent:rent}};
      }else if(store.COSTS.includes(key)){
        const cost=store.monthlyCost(value);
        if(cost===null&&String(value).trim()!=='')return false;
        patch={monthlyCosts:{...item.monthlyCosts,[key]:cost}};
      }else if(key==='commute'){
        const minutes=parseCandidateMinutes(value);
        if(minutes===null&&String(value).trim()!=='')return false;
        patch={travelMinutes:{...item.travelMinutes,commute:minutes}};
      }else if(key==='assignmentChecked'){
        const now=new Date(),pad=n=>String(n).padStart(2,'0');
        patch={assignmentCheckedOn:value===true?now.getFullYear()+'-'+pad(now.getMonth()+1)+'-'+pad(now.getDate()):''};
      }else if(key==='listingUrl'){
        const url=store.listingUrl(value);
        if(url===null)return false;
        patch={listingUrl:url};
      }else if(['visitStatus','leaseStatus','memo'].includes(key))patch={[key]:value};
      else return false;
      commit(patchItem(id,{...patch,updatedAt:new Date().toISOString()}),'후보 정보를 저장했습니다.');
      return true;
    },
    setCompared(id,on){
      if(on&&comparisons.length>=3){announce('한 번에 3곳까지 비교합니다. 비교 중인 후보를 하나 빼고 선택하세요.');return false;}
      commit(patchItem(id,{compared:on}),on?'비교에 넣었습니다.':'비교에서 뺐습니다. 저장된 후보에는 그대로 있습니다.');
      return true;
    },
    remove(id){commit(library.filter(x=>x.id!==id),'후보를 삭제했습니다.',{undoable:true});},
    clear(){
      const kept=Object.values(destinations).some(x=>x.name||x.address);
      commit([],'저장된 후보를 모두 삭제했습니다.'+(kept?' 목적지 A·B는 남아 있습니다.':''),{undoable:true});
    },
    undo(){if(undoState)commit(undoState.library,'삭제를 되돌렸습니다.',{places:undoState.destinations});},
    // Returns the message for the form. Nothing changes when an address is rejected.
    setDestinations(input){
      const rejected=store.DESTINATIONS.find(slot=>store.destinationAddress(input[slot].address)===null);
      if(rejected)return {ok:false,slot:rejected,message:(rejected==='destinationA'?'목적지 A':'목적지 B')+' 주소에 번지와 TX가 있어야 합니다. 추천 주소를 고르거나 전체 주소를 입력하세요.'};
      const next=store.normalizeDestinations(input);
      const replaced=store.DESTINATIONS.filter(slot=>store.destinationReplaced(destinations[slot],next[slot]));
      const now=new Date().toISOString();let cleared=0,said='';
      const homes=library.map(item=>{
        const stale=replaced.filter(slot=>parseCandidateMinutes(item.travelMinutes?.[slot])!==null);
        if(!stale.length)return item;
        cleared+=stale.length;
        return {...item,updatedAt:now,travelMinutes:{...item.travelMinutes,...Object.fromEntries(stale.map(slot=>[slot,null]))}};
      });
      commit(homes,'목적지를 저장했습니다.'+(cleared?' 이전 목적지에 직접 입력한 시간 '+cleared+'개를 지웠습니다. 삭제 되돌리기로 복원할 수 있습니다.':''),
        {undoable:cleared>0,places:next,say:text=>{said=text}});
      return {ok:true,message:said};
    },
    // Save a home from a listing by its typed address, then look up its location.
    // Values left empty never erase what is already saved for the same home.
    async addListing(input){
      const fail=message=>({ok:false,message});
      const typed=String(input.address||'').trim(),rent=parseCandidateRent(input.monthlyRent),url=store.listingUrl(input.listingUrl);
      if(!/^\d+[a-z]?\s+\S.*(?:,|\d{5})/i.test(typed))return fail('번지, 도로명, 도시, ZIP이 있는 집 주소를 입력하세요.');
      if(url===null)return fail('매물 링크는 https:// 로 시작하는 전체 주소를 입력하세요.');
      if(rent===null&&String(input.monthlyRent??'').trim()!=='')return fail('월 임대료는 1~30,000달러 정수를 입력하거나 비워 주세요.');
      const now=new Date().toISOString(),room=comparisons.length<3;
      const record=store.normalizeRecord({address:typed,listingUrl:url,monthlyRent:rent,compared:room},now);
      if(!record)return fail('저장할 수 없는 형식의 주소입니다. 주소를 다시 확인하세요.');
      let item=library.find(x=>store.sameHome(x,record)),message;
      if(item){
        const patch={compared:item.compared||room,updatedAt:now};
        if(url)patch.listingUrl=url;
        if(rent!==null)patch.homeNotes={...item.homeNotes,monthlyRent:rent};
        message='이미 저장된 후보라 입력한 링크와 임대료만 갱신했습니다.';
        commit(patchItem(item.id,patch),message);
      }else{
        if(library.length>=store.MAX_SAVED)return fail('최대 '+store.MAX_SAVED+'곳까지 저장합니다. 필요 없는 후보를 삭제한 뒤 추가하세요.');
        item=fromRecord(record);
        message=room?'후보로 저장하고 비교에 넣었습니다.':'후보로 저장했습니다. 이미 3곳을 비교 중이라 비교에는 넣지 않았습니다.';
        commit([...library,item],message);
      }
      const saved=el('candidateStatus').textContent;
      if(library.find(x=>x.id===item.id)?.ll)return {ok:true,message:saved};
      await book.locate(item.id);
      return {ok:true,message:saved+' '+el('candidateStatus').textContent};
    },
    exportText:()=>store.exportJson(library.map(toRecord),destinations),
    importText(text){
      const parsed=store.parseImport(text);
      if(!parsed.ok){announce(parsed.error+' 저장된 후보는 바뀌지 않았습니다.');return false;}
      const current=library.map(toRecord),file=store.reconcileDestinations(current,destinations,parsed);
      const merged=store.mergeRecords(current,file.records);
      commit(withKnownLocations(merged.records),'가져오기 완료: 추가 '+merged.added+'곳, 갱신 '+merged.updated+'곳, 기존 유지 '+merged.kept+'곳'+
        (parsed.skipped?', 읽을 수 없거나 중복된 항목 '+parsed.skipped+'개 제외':'')+
        (merged.overLimit?', 최대 '+store.MAX_SAVED+'곳을 넘어 '+merged.overLimit+'곳 제외':'')+'.'+
        (file.adopted?' 파일에 있던 목적지도 가져왔습니다.':''),{places:file.destinations});
      return true;
    },
    // Both run only on the user's click and send one saved address to the geocoder.
    async locate(id){
      if(!library.some(x=>x.id===id)||locating.has(id))return;
      announce('주소 위치를 확인하는 중입니다…');
      let message;
      try{message=await locateItem(id);}
      catch{message='주소 위치를 확인하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도하세요.';}
      if(library.some(x=>x.id===id))announce(message);
    },
    // Rejects when the geocoder cannot be reached; an unclear address stays unlocated.
    async ensureLocated(id,signal){
      if(library.some(x=>x.id===id&&!x.ll)&&!locating.has(id))await locateItem(id,signal);
    }
  };
  // Returns the message for the user.
  async function locateItem(id,signal=new AbortController().signal){
    const {typedAddress}=library.find(x=>x.id===id);
    let patch=null;
    locating.add(id);redraw();
    try{
      const {candidates,requiresSelection}=rankTexasHomeCandidates(typedAddress,await geocodeAddress(typedAddress,signal));
      const best=candidates[0];
      if(!best)return '텍사스 주소를 찾지 못했습니다. 집 주소 검색에서 도시와 ZIP을 포함해 다시 검색하세요.';
      if(requiresSelection)return '비슷한 주소가 여러 개입니다. 지도에서 보기를 눌러 정확한 주소를 고른 뒤 집 비교함에 추가를 누르세요.';
      patch={address:best.address,ll:[best.location.y,best.location.x],geocodeQuality:assessResidentialGeocode(typedAddress,best),
        parcel:null,officialReview:null,officialDraft:null,mckinneyLiveCheck:null};
      return '위치를 확인해 학교 참고 자료를 연결했습니다. 실제 배정은 학군 공식 검색기로 확인하세요.';
    }finally{
      locating.delete(id);
      if(patch&&library.some(x=>x.id===id)){
        setLocation(id,patch);
        if(/\bCarrollton\b|\bFarmers Branch\b/i.test(patch.address))
          window.CfbJurisdiction?.load?.().then(redraw).catch(()=>{});
      }else redraw();
    }
  }
  function addHome(){
    if (!home) { announce('먼저 주소를 검색하고 지도 위치를 확인하세요.'); return; }
    const added=addCandidate([],home)[0];
    if(!added){announce('이 주소의 위치를 확인하지 못해 추가하지 않았습니다.');return;}
    // A home saved as "700 Coleman St" and then confirmed as "700 N Coleman St" is one home.
    const known=library.find(x=>store?store.sameHome(x,added):normalizedCandidateAddress(x.address)===normalizedCandidateAddress(added.address))||
      (store&&home.searchedAs?library.find(x=>normalizedCandidateAddress(x.typedAddress)===normalizedCandidateAddress(home.searchedAs)):null);
    const room=comparisons.length<3;
    if(known){
      if(!store){announce('이미 비교함에 있는 주소입니다.');return;}
      const confirmed=home.searchedAs?{typedAddress:added.typedAddress,
        ...(normalizedCandidateAddress(known.typedAddress)===normalizedCandidateAddress(added.typedAddress)?{}:{assignmentCheckedOn:''}),updatedAt:new Date().toISOString()}:{};
      commit(patchItem(known.id,{address:added.address,...confirmed,...locationOf(added),compared:known.compared||room}),
        '이미 저장된 후보입니다. 이번에 조회한 위치와 학교 자료로 갱신했습니다.');
      return;
    }
    if(!store&&!room){announce('최대 3곳까지 비교할 수 있습니다. 기존 후보를 삭제한 뒤 추가하세요.');return;}
    if(store&&library.length>=store.MAX_SAVED){announce('최대 '+store.MAX_SAVED+'곳까지 저장합니다. 필요 없는 후보를 삭제한 뒤 추가하세요.');return;}
    const now=new Date().toISOString();
    const item={...added,id:nextCandidateId++,listingUrl:'',assignmentCheckedOn:'',visitStatus:'none',leaseStatus:'none',memo:'',compared:room,createdAt:now,updatedAt:now};
    if(store&&!store.normalizeRecord(toRecord(item))){announce('저장할 수 없는 형식의 주소입니다. 주소를 다시 검색하세요.');return;}
    commit([...library,item],room?'후보 '+(comparisons.length+1)+'에 추가했습니다.'+(store?' '+keepNote:''):
      '후보로 저장했습니다. 이미 3곳을 비교 중이라 비교에는 넣지 않았습니다.');
  }
  function loadSaved(){
    const result=store.load(store.browserStorage());
    setLibrary(withKnownLocations(result.records));setDestinations(result.destinations);
    return result.error;
  }
  if(store)window.CandidateBook=book;
  window.refreshCandidateComparisons = () => { if (comparisons.length) redraw(); };
  document.addEventListener('DOMContentLoaded', () => {
    el('addComparison').addEventListener('click', addHome);
    mountPriority();
    if(store){
      const error=loadSaved();
      if(error==='unreadable')announce('저장된 후보를 읽지 못했습니다. 내보낸 JSON 파일이 있으면 가져오기로 복원하세요.');
      if(error==='unavailable')announce('이 브라우저에서는 저장 기능을 쓸 수 없습니다. 후보는 새로고침하면 지워집니다.');
      // Another tab saved: show its version instead of overwriting it later.
      window.addEventListener('storage',event=>{
        if(event.key!==store.KEY&&event.key!==null)return;
        undoState=null;loadSaved();redraw();
      });
    }
    redraw();
  });
}
