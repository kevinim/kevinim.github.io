'use strict';
// Addresses and coordinates are held in memory only. Geocoding is triggered by submit.
let irvingReferenceLayer=null,dallasReferenceLayer=null;
let home=null,homeMarker=null,homeCandidates=[],homeRequest=null,homeRouteRequest=null,homeParcelRequest=null,homeOfficialRequest=null,mckinneyLiveRequest=null,homeVersion=0,homeRouteLayer=null,homeAutocomplete=null;

function ringContains(point,ring){
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [xi,yi]=ring[i],[xj,yj]=ring[j];
    if(((yi>point[1])!==(yj>point[1]))&&(point[0]<(xj-xi)*(point[1]-yi)/(yj-yi)+xi))inside=!inside;
  }
  return inside;
}
function geometryContains(point,geometry){
  if(!geometry)return false;
  const polygons=geometry.type==='Polygon'?[geometry.coordinates]:geometry.type==='MultiPolygon'?geometry.coordinates:[];
  return polygons.some(poly=>poly.length&&ringContains(point,poly[0])&&!poly.slice(1).some(r=>ringContains(point,r)));
}
function homeZipMatches(ll){
  const point=[ll[1],ll[0]];
  return DATA.filter(d=>{
    const featureCollection=state.polys[d.z]?.toGeoJSON();
    return featureCollection?.features?.some(f=>geometryContains(point,f.geometry));
  });
}
function homeFriscoMatches(ll){
  const point=[ll[1],ll[0]],seen=new Set();
  return (state.zoneData.FISD||[]).filter(f=>geometryContains(point,f.geometry)).filter(f=>{
    const key=f.properties.school+'|'+f.properties.grades;
    if(seen.has(key))return false;seen.add(key);return true;
  });
}
function homeZoneMatches(ll,district){
  const point=[ll[1],ll[0]],seen=new Set();
  return (state.zoneData[district]||[]).filter(f=>geometryContains(point,f.geometry)).filter(f=>{
    const key=f.properties.gradeLevel+'|'+f.properties.school;
    if(seen.has(key))return false;seen.add(key);return true;
  });
}
function schoolAssignmentFor(item){
 // Allen's official street-number table does not require a geocoded point.
 // Always exclude apartment split exceptions before showing any campus names.
 const split=allenSplitApartmentException(item?.typedAddress)||allenSplitApartmentException(item?.address);
 if(split)return {status:'apartment-split-review',district:'AISD',exception:split};
 if(!item?.geocodeQuality?.usableForSchoolCandidate){
  // No city-centroid inference: accept only the typed Allen/TX street address
  // with an unambiguous official school chain, strictly as a reference.
  const typed=String(item?.typedAddress||'').trim();
  const row=typed?window.allenAssignment?.(typed,null):null;
  return row?{district:'AISD',status:'unverified-year',allen:row,locationUnverified:true}
   :{status:'needs-address-verification'};
 }
 // Every polygon district in the registry is checked; no per-district list here.
 const polygons=Object.entries(DISTRICT_REGISTRY).map(([code,d])=>({district:code,status:districtPolygonStatus(code,state.liveFinder),features:d.address==='frisco'?homeFriscoMatches(item.ll):d.address==='polygon'?homeZoneMatches(item.ll,d.zoneKey):[]})).filter(p=>p.status);
 const found=resolveAssignment({polygons,allen:window.allenAssignment?.(item.address,item.ll),ready:state.zoneReady&&!window.allenAssignmentLoading?.(),failed:!!state.assignmentLoadFailed||!!window.allenAssignmentFailed?.()});
 if(!['current','finder-current'].includes(found.status))return found;
 if(found.district==='PISD'&&found.status==='finder-current'){
  const feeder=evaluatePlanoFeederAssignment(found.features,state.planoFeederReference);
  if(feeder.status!=='consistent')return {...found,status:'feeder-review',feeder};
 }
 const src=state.zoneData[districtZoneKey(found.district)]||[];
 const zoneKey=p=>p.school+'|'+p.gradeLevel+'|'+(p.grades||'');
 const near=zoneBoundaryProximity([item.ll[1],item.ll[0]],found.features,undefined,found.features.map(f=>src.filter(g=>zoneKey(g.properties)===zoneKey(f.properties))));
 return near?.review?{...found,status:found.status==='current'?'boundary-review':'finder-boundary-review',edge:near}:{...found,edge:near};
}
function assignmentRating(p,district){
 if(districtUsesCampusId(district)&&p.campusId){const byId=state.ratings.filter(r=>r.district===district&&r.id===p.campusId);if(byId.length===1)return byId[0]}
 const key=zoneNameKey(canonical(p.school));
 const hits=state.schools.filter(s=>s.district===district&&s.type===p.gradeLevel&&zoneNameKey(canonical(s.name))===key);
 return hits.length===1?scoreRecord(hits[0].name,district):scoreRecord(p.school,district);
}
function assignmentHtml(result){
 if(result.status==='apartment-split-review')return '<b>학군 경계가 건물·호수에 따라 갈리는 주소 · 학교 자동 배정 중단</b><br>'+escape(result.exception.note)+'<br><span class="source">집 주소의 지도 핀이나 Frisco/Allen 경계 도형만으로 학군을 결정할 수 없습니다. <a href="https://www.allenisd.org/page/findaschool" target="_blank" rel="noopener">Allen 공식 아파트 예외 목록 및 학교 확인</a>에서 건물과 호수를 검증하세요.</span>';
 if(result.status==='feeder-review'){
  const detail=result.feeder?.status==='source-unavailable'
   ?'공식 진학표 대조 자료를 읽지 못했습니다.'
   :result.feeder?.status==='ambiguous'
    ?'초등·중등·고등·Senior High 경계 후보가 한 학교로 특정되지 않습니다.'
    :'GIS의 초등·중등·고등·Senior High 조합이 Plano 공식 진학표의 어느 경로와도 일치하지 않습니다.';
  const observed=Object.entries(result.feeder?.observed||{}).map(([level,name])=>escape(level+': '+name)).join(' · ');
  return '<b>Plano 진학 경로 교차검증 필요 · 학교 자동 강조 중단</b><br>'+escape(detail)+
   (observed?'<br><span class="source">GIS 후보: '+observed+'</span>':'')+
   '<br><span class="source">공식 Finder의 주소별 결과를 확인하세요. 진학표 자체에 학년도 명시가 없어 2026–27 GIS 최신성을 확증하는 검증은 아닙니다. <a href="https://www.pisd.edu/district-resources/schools-facilities/schools-other-facilities/schoolfinder" target="_blank" rel="noopener">Plano SchoolFinder</a> · <a href="https://www.pisd.edu/district-resources/schools-facilities/schools-other-facilities/attendance-boundary-descriptions" target="_blank" rel="noopener">공식 진학표</a></span>';
 }
 if(result.status==='needs-address-verification')return '<b>주소 정밀도 확인 필요 · 자동 학교 배정을 표시하지 않습니다.</b><br>지도 핀이 실제 집·아파트 호수 위치인지 확인되지 않았습니다. 학군 공식 주소 검색기에서 다시 확인하세요.';
 if(result.status==='conflict')return '<b>확인 필요 · 서로 다른 학군 자료가 겹칩니다.</b><br>경계나 아파트별 예외를 학군 공식 검색기에서 확인하세요.';
 if(result.status==='loading')return '학교 배정 자료를 불러오는 중입니다.';
 if(result.status==='error')return '학교 배정 자료를 불러오지 못했습니다. 새로고침하거나 학군 공식 검색기에서 확인하세요.';
 if(result.status==='conditional-finder-only')return '<b>학교 자동 배정 미인증 · 공식 Finder 확인 필요</b><br><span class="source">현재 배포 범위에서는 집 주소에 대한 초·중·고 배정학교 또는 현행 경계를 자동 확정하지 않습니다. 지도상의 학교 위치·과거 구역·GIS 후보는 배정 근거가 아닙니다. 아래 공식 학군 검색기를 이용해 해당 주소와 학년을 확인하세요.</span>';
 if(result.status==='unavailable')return '자동 연결 자료가 없습니다. 학교가 없다는 뜻은 아닙니다. 아래 학군 공식 검색기에서 주소를 확인하세요.';
 if(result.district==='AISD')return '<b>확인 필요 · 앨런 공식 주소표 (학년도 미표기)</b><br>'+[[result.allen[2],'elementary','K–6'],[result.allen[3],'middle','7–8'],[result.allen[4],'freshman','9'],[result.allen[5],'high','10–12']].map(([n,type,g])=>escape(n+' · '+g)+' <b>'+escape(allenSchoolRating(n,type))+'</b>').join('<br>')+'<br><span class="source">학군 경계와 실제 배정, 건물·호수별 예외는 학군에 확인하세요.</span>';
 const frisco=result.district==='FISD',current=districtZoneDisplay(result.district,state.liveFinder)==='official',near=['boundary-review','finder-boundary-review'].includes(result.status);
 return '<b>'+(near?'경계 인접 · 학교 배정 확인 필요':districtInfo(result.district)?.label?.[result.status]||'공식 경계 참고 · '+(districtName(result.district,'ko')||result.district))+'</b><br>'+(near?'<span class="source">집 지도 핀이 현재 GIS 경계에서 약 '+result.edge.distanceMeters+'m 떨어져 있습니다. '+result.edge.thresholdMeters+'m 검토 구간이므로 주소·학년·건물별 배정을 공식 검색기로 확인하세요.</span><br>':'')+result.features.map(f=>{const p=f.properties;return escape(p.school+' · '+(p.grades||({elementary:'초등',middle:'중등',high:'고등'})[p.gradeLevel]||'학년 미확인'))+' <b>'+escape(ratingText(assignmentRating(p,result.district),{id:p.campusId,name:p.school,district:result.district,type:p.gradeLevel}))+'</b>'}).join('<br>')+(frisco&&result.features.some(f=>/nelson/i.test(f.properties.school))?'<br>넬슨 신규 학생은 웨스터 배정 예외 확인':'')+(current?'<br><span class="source">2026–27 공식 경계 기반 후보입니다. 실제 집 주소·학년·전학/특수 프로그램 예외·등록 자격은 학군 공식 검색기에서 확인하세요.</span>':'<br><span class="source">각 경계의 원본 연도와 학교별 확인 범위가 다릅니다. 현 학년도 배정은 공식 Finder에서 다시 확인하세요.</span>');
}
// McKinney evidence gate shared by the searched-home panel and comparison cards.
function mckinneyCrosscheckFor(item,raw){
 return window.McKinneyFinderCrosscheck?.crosscheck({
  raw,geocodePrecise:item.geocodeQuality?.usableForSchoolCandidate===true,
  sourceLive:state.liveFinder?.['043907']===true,
  registry:DISTRICT_REGISTRY,official:window.TrustedLinkPolicy?.official,
  schools:state.schools,ratings:state.ratings||[]
 })||null;
}
// Comparison cards must not show a school that the searched-home panel would
// withhold (boundary-adjacent, historical, retired or overlapping zones).
function candidateSchoolHtml(item,raw=schoolAssignmentFor(item)){
 if(raw.district==='AISD'&&raw.status==='unverified-year')return assignmentHtml(raw);
 const released=window.ConditionalSchoolRelease?.apply(raw)||{status:'conditional-finder-only'};
 if(released.status!=='conditional-finder-only')return assignmentHtml(released);
 const plan=window.SchoolReferencePreview?.plan(raw,DISTRICT_REGISTRY,window.TrustedLinkPolicy?.official);
 const cross=raw.district==='043907'?mckinneyCrosscheckFor(item,raw):null;
 const live=item.mckinneyLiveCheck;
 const view=raw.district!=='043907'?plan:live?.kind==='source-conflict'?live:cross;
 const alerts=window.SchoolReferencePreview?.alertHtml?.(plan,escape)||'';
 if(view?.kind!=='reference-only')return alerts+'<b>학교 후보 미표시 · 공식 Finder 확인 필요</b><br>'+
  escape(view?.reason||'학교 경계 자료를 확인하지 못했습니다.')+' 이 주소에 학교가 없다는 뜻은 아닙니다.';
 const levels={elementary:'초등',middle:'중등',high:'고등',senior:'Senior High'};
 const order=Object.values(levels),rank=c=>order.indexOf(c.levelText||c.level);
 const rows=[...view.candidates].sort((a,b)=>rank(a)-rank(b)).map(c=>{
  const level=c.levelText||c.level;
  const feature=raw.features.find(f=>String(f.properties.school).trim()===c.school&&levels[f.properties.gradeLevel]===level);
  const rating=feature?assignmentRating(feature.properties,raw.district):null;
  return escape(level+' · '+c.school+(c.grades?' ('+c.grades+')':''))+' <b>'+escape(ratingText(rating,{id:c.campusId,name:c.school,district:raw.district,type:feature?.properties.gradeLevel}))+'</b>';
 });
 const notes=[view.missing.length?'미확인 학교급: '+view.missing.join(', '):'',
  ...(view.sourceWarnings||[]),...(plan?.notices||[])].filter(Boolean);
 return alerts+'<b>GIS 참고 후보 · 배정 미인증 · '+escape(districtName(raw.district,'ko')||raw.district)+' '+escape(plan?.year||'2026–27 Finder')+'</b><br>'+
  rows.join('<br>')+'<br><span class="source">'+(notes.length?escape(notes.join(' '))+' ':'')+
  '실제 배정은 학군 공식 Finder에서 주소·학년·호수로 확인하세요.</span>';
}
function homeSchoolMatches(s){
 if(!home)return false;
 const result=home.assignment;
 // Allen: official address table (names, no polygons) -> highlight its campuses.
 if(result?.district==='AISD'&&result.status==='unverified-year')return allenRowMatchesSchool(s,result.allen,state.schools,canonical);
 if(!result||!['current','finder-current','boundary-review','finder-boundary-review'].includes(result.status)||result.district!==s.district)return false;
 const key=zoneNameKey(canonical(s.name)).replace(/\bk\s*4\b/g,'').trim();
 const schoolId=scoreRecord(s.name,s.district)?.id;
 return (result.features||[]).some(f=>schoolLevelMatchesAssignment(s,f.properties.gradeLevel)&&((schoolId&&f.properties.campusId===schoolId)||zoneNameKey(canonical(f.properties.school)).replace(/\bk\s*4\b/g,'').trim()===key));
}
function syncHomeClearVisibility(){
  const input=el('homeAddress'),button=el('homeClear');
  if(input&&button)button.hidden=!input.value.trim();
}
function clearIrvingReference(){
 if(irvingReferenceLayer&&map)map.removeLayer(irvingReferenceLayer);
 irvingReferenceLayer=null;
}
function clearDallasReference(){if(dallasReferenceLayer&&map)map.removeLayer(dallasReferenceLayer);dallasReferenceLayer=null;}
// UX-01: UI phase only; a successful geocode is never school assignment proof.
function setHomeSearchPhase(phase){
 const status=el('homeStatus');
 if(status?.dataset)status.dataset.phase=phase;
 const form=el('homeForm');
 form?.setAttribute?.('aria-busy',phase==='loading'?'true':'false');
}
function clearHome(){
  invalidateZipCommute();
  clearIrvingReference();clearDallasReference();
  document.getElementById('homeResidentialSchoolCrosscheck')?.remove?.();
  homeVersion++;failedGeocodeAllenAddress='';homeRequest?.abort();homeRouteRequest?.abort();homeParcelRequest?.abort();homeParcelRequest=null;homeOfficialRequest?.abort();homeOfficialRequest=null;mckinneyLiveRequest?.abort();mckinneyLiveRequest=null;home=null;homeCandidates=[];
  // Clearing an address invalidates its selected campus, focus ring and zone.
  if(typeof state!=='undefined'&&state.selectedSchool){
   state.selectedSchool=null;
   if(typeof schoolFocusGroup!=='undefined')schoolFocusGroup?.clearLayers();
   if(typeof updateSelectedSchoolList==='function')updateSelectedSchoolList();
   if(typeof drawDetail==='function')drawDetail();
   if(typeof drawBoundary==='function')drawBoundary();
  }
  if(map&&homeMarker)map.removeLayer(homeMarker);homeMarker=null;
  if(typeof homeZoneGroup!=='undefined'&&homeZoneGroup)homeZoneGroup.clearLayers();
  el('homeCandidates').replaceChildren();el('homeResult').replaceChildren();el('homeSchoolInfo').replaceChildren();el('homeStatus').textContent='';setHomeSearchPhase('idle');if(homeRouteLayer)homeRouteLayer.clearLayers();
  el('homeSearch').disabled=false;if(typeof renderAddressSchoolPriority==='function')renderAddressSchoolPriority();if(map){drawSchools();drawList()}
}
async function geocodeAddress(address,signal,suggestion=null){
  const body=new URLSearchParams({SingleLine:address,f:'json',outFields:'Match_addr,Addr_type,Region,Postal',maxLocations:'5',forStorage:'false'});
  if(suggestion?.text===address&&suggestion.magicKey){
   body.set('magicKey',suggestion.magicKey);body.set('countryCode','USA');
   body.set('searchExtent',TEXAS_SUGGEST_EXTENT);body.set('location','-96.8,33.1');body.set('returnCollections','false');
  }
  const json=await window.TxBoundedJson.requestJson('https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates',{method:'POST',body,signal});
  if(json.error)throw Error('주소 검색 서비스 오류');
  return (json.candidates||[]).filter(c=>Number.isFinite(c.location?.x)&&Number.isFinite(c.location?.y)&&c.location.x>=-107&&c.location.x<=-93&&c.location.y>=25&&c.location.y<=37);
}
function homeDirections(reverse){
  const destination=el('destination').value.trim(),point=home.ll.join(',');
  return 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(reverse?destination:point)+'&destination='+encodeURIComponent(reverse?point:destination)+'&travelmode=driving';
}

// Show ONE relevant Finder destination, never the entire directory as buttons.
// A district hinted by city/ZIP is only a navigation hint, not a school assignment.
function compactHomeFinderModel(address,raw){
 const a=String(address||''),valid=Object.keys(OFFICIAL).filter(k=>typeof OFFICIAL[k]==='string'&&OFFICIAL[k]);
 let nearby=[];
 if(/\bCarrollton\b/i.test(a))nearby=/\b75010\b/.test(a)?['LISD','CFB','057905']:['CFB','LISD','057905'];
 else if(/\bLewisville\b/i.test(a))nearby=['LISD'];
 else if(/\bFrisco\b/i.test(a))nearby=['FISD','LISD','PROSPER'];
 else if(/\bProsper\b/i.test(a))nearby=['PROSPER','FISD'];
 else if(/\bPlano\b/i.test(a))nearby=['PISD','LISD'];
 // McKinney is a postal city, not a single ISD. West McKinney homes may
 // belong to Frisco or Prosper; do not preselect a school district by city.
 else if(/\bMcKinney\b/i.test(a))nearby=['043907','FISD','PROSPER'];
 else if(/\bAllen\b/i.test(a))nearby=['AISD'];
 else if(/\bDallas\b/i.test(a))nearby=['057905'];
 else if(/\bIrving\b/i.test(a))nearby=['057912','CFB'];
 const evidence=raw?.district&&valid.includes(raw.district)&&
  ['current','finder-current','reference','unverified-year','boundary-review','finder-boundary-review'].includes(raw.status);
 const conflict=['conflict','needs-address-verification','apartment-split-review'].includes(raw?.status);
 // District jurisdiction is not elementary/middle/high attendance. Only use
 // Texas Legislative Council 2025-26 polygons as a cautious Finder LINK hint.
 // The 250m border guard disables a ZIP guess near a contested boundary.
 const loc=typeof home!=='undefined'&&home?.address===address&&home?.geocodeQuality?.usableForSchoolCandidate?home.ll:null;
 const geo=/\bCarrollton\b|\bFarmers Branch\b/i.test(a)&&loc?window.CfbJurisdiction?.lookup(loc):null;
 const geoGood=geo?.status==='district-reference'&&valid.includes(geo.district);
 const geoUncertain=geo?.status==='boundary-review'||geo?.status==='conflict';
 const ambiguousCarrolltonZip=/\bCarrollton\b/i.test(a)&&/\b75007\b/.test(a);
 const ambiguousMcKinney=/\bMcKinney\b/i.test(a);
 const likely=geoUncertain?'':geoGood?geo.district:evidence?raw.district:!conflict&&!ambiguousCarrolltonZip&&!ambiguousMcKinney?nearby.find(x=>valid.includes(x))||'':'';
 const near=[...new Set([...(geoGood?[geo.district]:[]),...(evidence?[raw.district]:[]),...nearby,...(raw?.status==='conflict'?(raw.matches||[]).map(m=>m.district):[])])].filter(x=>valid.includes(x));
 const other=valid.filter(x=>!near.includes(x)).sort((a,b)=>String(districtName(a,'ko')||a).localeCompare(String(districtName(b,'ko')||b),'ko'));
 const why=geoUncertain?'공식 2025–26 학군 외곽 경계 인접 · 배정 학군 확정 금지':
  geoGood?'Texas Legislative Council 2025–26 학군 외곽 GIS 참고 (학교 배정 아님)':
  evidence?'기존 GIS 참고자료 기반 후보':
  likely?'도시·ZIP 기준 첫 확인 후보':
  ambiguousCarrolltonZip?'Carrollton 75007은 위치에 따라 학군이 다를 수 있습니다. 아래에서 학군을 선택한 뒤 공식 Finder로 확인하세요.':
  ambiguousMcKinney?'McKinney는 도시명이며 McKinney·Frisco·Prosper ISD가 서로 다른 지역을 담당합니다. 2026–27 주소별 학군을 확인한 뒤 해당 교육청 검색기를 여세요.':'소속 학군 미확인';
 return {likely,near,other,why};
}
function compactHomeFinderHtml(address,raw){
 const m=compactHomeFinderModel(address,raw);
 const opts=keys=>keys.map(code=>'<option value="'+escape(code)+'"'+(code===m.likely?' selected':'')+'>'+escape(districtName(code,'ko')||code)+'</option>').join('');
 const url=m.likely?window.TrustedLinkPolicy?.official(OFFICIAL[m.likely]):null;
 return '<div class="field" id="homeCompactFinder" style="margin:12px 0">'+
 '<label for="homeFinderDistrict">학군별 공식 배정 확인</label>'+
 '<div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center">'+
 '<select id="homeFinderDistrict" aria-label="공식 검색 학군 선택" style="flex:1 1 190px;width:auto;min-width:0;max-width:100%">'+
 '<option value=""'+(m.likely?'':' selected')+'>학군 선택</option>'+
 (m.near.length?'<optgroup label="이 지역의 확인 후보">'+opts(m.near)+'</optgroup>':'')+
 '<optgroup label="다른 학군">'+opts(m.other)+'</optgroup></select>'+
 '<a id="homeFinderLaunch" class="btn" style="display:'+(url?'inline-flex':'none')+';align-items:center;justify-content:center;width:auto;min-height:38px;padding:9px 12px;background:#3158cd;color:#fff;text-decoration:none" target="_blank" rel="noopener noreferrer"'+(url?' href="'+escape(url)+'"':' hidden')+'>공식 검색기 열기 ↗</a></div>'+
 '<div id="homeFinderHint" class="source">'+escape(m.why)+' · 실제 배정은 공식 학군에서 주소로 확인</div></div>';
}
// A failed Esri request must not suppress Allen ISD's independent published
// street-range lookup. This keeps the address (never a URL/log entry) in memory.
let failedGeocodeAllenAddress='';
function renderAllenStreetReferenceWithoutGeocode(address){
 const panel=el('homeAssignmentPriority'),status=el('homeAssignmentPriorityStatus');
 const desc=el('homeAssignmentPriorityDescription'),cards=el('homeAssignmentPrioritySchools');
 if(!panel||!status||!desc||!cards||home)return false;
 const split=allenSplitApartmentException(address);
 const row=split?null:window.allenAssignment?.(address,null);
 if(!row&&!split){panel.hidden=true;return false}
 panel.hidden=false;cards.replaceChildren();
 if(split){
  status.textContent='학군 분할 아파트 · 건물·호수 확인 필요';
  desc.textContent=split.note+' 공식 주소표만으로 학교를 정할 수 없습니다.';
 }else{
  status.textContent='Allen 공식 주소표 후보 · 지도 주소 좌표 미확인';
  desc.textContent='지도 좌표 조회는 실패했지만 입력한 Allen 주소의 도로명·번지가 공식 표와 일치합니다. 초·중·9학년·고등학교 참고 후보이며 공식 자료 학년도는 미표기입니다. 입학 자격을 인증하지 않습니다.';
  for(const [idx,levelText,grades,level] of [
   [2,'초등','K–6','elementary'],[3,'중등','7–8','middle'],
   [4,'9학년','9','high'],[5,'고등','10–12','high']
  ]){
   const name=String(row[idx]||'').trim();if(!name)continue;
   const card=document.createElement('div');card.className='home-assignment-school';
   const heading=document.createElement('div');heading.className='home-school-main';
   const title=document.createElement('strong');title.textContent=name;
   const freshman=idx===4,meta=(state.schools||[]).filter(s=>
    s.district==='AISD'&&s.type===level&&
    /freshman/i.test(s.name)===freshman&&allenRowMatchesSchool(s,row,state.schools,canonical));
   const grade=meta.length===1?scoreRecord(meta[0].name,'AISD')?.rating:null;
   const noGrade=missingRatingInfo({id:meta[0]?.id,name,district:'AISD',type:level},grade,state.ratings?.length>0);
   const letter=noGrade?noGrade.badge:grade;
   const badge=document.createElement('span');badge.className='home-school-grade grade-'+(!noGrade?letter.toLowerCase():noGrade.kind==='not-rated'?'nr':'unknown');
   badge.textContent=letter;badge.setAttribute('aria-label',noGrade?noGrade.label:'TEA 2026 등급 '+letter);
   heading.append(title,badge);card.appendChild(heading);
   if(noGrade)card.appendChild(missingRatingNote(noGrade));
   const note=document.createElement('div');note.className='home-school-chips';
   const chip=document.createElement('span');chip.className='home-school-chip';chip.textContent=levelText+' · '+grades;note.appendChild(chip);
   const evidence=document.createElement('span');evidence.className='home-school-chip evidence';evidence.textContent='Allen 공식 주소표 참고';note.appendChild(evidence);
   card.appendChild(note);cards.appendChild(card);
  }
 }
 const official=document.createElement('a');official.className='cardlink';
 official.href='https://www.allenisd.org/page/findaschool';
 official.target='_blank';official.rel='noopener noreferrer';
 official.textContent='Allen ISD 공식 주소표에서 확인';
 cards.appendChild(official);
 const finder=el('homeAssignmentPriorityFinder');
 if(finder)finder.onclick=()=>el('homeCandidates')?.scrollIntoView({behavior:'auto',block:'start'});
 return !!row;
}
function refreshAllenNoGeocodeReference(){
 if(failedGeocodeAllenAddress&&!home)
  renderAllenStreetReferenceWithoutGeocode(failedGeocodeAllenAddress);
}
function showOfficialFinderWithoutGeocode(address,reason){
 failedGeocodeAllenAddress=String(address||'').trim();
 // Address geocoding failure is not evidence that a home has no schools.
 // Preserve an explicit official-district lookup path without faking a match.
 const panel=el('homeCandidates');
 if(!panel||typeof document.createElement!=='function')return;
 panel.replaceChildren();
 const status=document.createElement('p');
 status.className='source';
 status.setAttribute('role','status');
 status.textContent=reason+' 학교가 없는 지역이라는 뜻은 아닙니다. 해당 학군의 공식 주소 검색기로 다시 확인하세요.';
 const model=compactHomeFinderModel(address,{status:'unavailable'});
 const wrapper=document.createElement('div');wrapper.className='field';
 const label=document.createElement('label');label.htmlFor='homeFinderDistrict';
 label.textContent='학군별 공식 주소 검색';
 const row=document.createElement('div');
 row.style.display='flex';row.style.flexWrap='wrap';row.style.gap='8px';
 const select=document.createElement('select');
 select.id='homeFinderDistrict';
 select.setAttribute('aria-label','공식 검색 학군 선택');
 select.style.flex='1 1 190px';
 const placeholder=document.createElement('option');
 placeholder.value='';placeholder.textContent='학군 선택';
 select.appendChild(placeholder);
 for(const [labelText,keys] of [['이 지역의 확인 후보',model.near],['다른 학군',model.other]]){
  if(!keys.length)continue;
  const group=document.createElement('optgroup');group.label=labelText;
  for(const code of keys){
   const option=document.createElement('option');
   option.value=code;option.textContent=districtName(code,'ko')||code;
   group.appendChild(option);
  }
  select.appendChild(group);
 }
 select.value=model.likely||'';
 const link=document.createElement('a');link.id='homeFinderLaunch';
 link.className='btn';link.target='_blank';link.rel='noopener noreferrer';
 link.textContent='공식 검색기 열기';
 link.hidden=!model.likely;
 if(model.likely){
  const href=window.TrustedLinkPolicy?.official(OFFICIAL[model.likely]);
  if(href)link.href=href;else link.hidden=true;
 }
 const hint=document.createElement('p');hint.id='homeFinderHint';hint.className='source';
 hint.textContent=model.why+' · 우편주소의 도시명이 학교 학군을 확정하지 않습니다.';
 row.append(select,link);wrapper.append(label,row,hint);
 panel.append(status,wrapper);
 wireCompactHomeFinder();
 if(renderAllenStreetReferenceWithoutGeocode(address))
  el('homeStatus').textContent='지도 주소 검색은 실패했으나 Allen 공식 주소표에서 학교 후보를 찾았습니다. 지도 좌표와 실제 등록 자격은 미확인입니다.';
}
function wireCompactHomeFinder(){
 const input=el('homeFinderDistrict'),link=el('homeFinderLaunch'),hint=el('homeFinderHint');
 if(!input||!link)return;
 // Never put a residence in HTML or link href before a deliberate user click.
 // The existing picker unit harness has no DOM; preserve its change behavior.
 const supportsDom=typeof document!=='undefined'&&typeof document.createElement==='function'&&
  typeof link.insertAdjacentElement==='function';
 const button=supportsDom?document.createElement('button'):null;
 const note=supportsDom?document.createElement('p'):null;
 if(button&&note){
  button.type='button';button.id='mckinneyOfficialAddressSearch';
  button.className='mini-btn';button.textContent='선택 주소로 공식 검색 열기';
  button.hidden=true;link.insertAdjacentElement('afterend',button);
  note.className='source';note.id='mckinneyAddressSearchPrivacy';note.hidden=true;
  note.textContent='클릭하면 선택한 주소가 MetroStudy 공식 검색기 URL에 전송됩니다. 검색 결과를 이 대시보드가 자동 수신하거나 확정 배정으로 인증하지 않습니다.';
  link.parentElement?.after(note);
 }
 const canHandoff=()=>input.value==='043907'&&
  !!home?.address&&home.geocodeQuality?.usableForSchoolCandidate===true&&
  window.TrustedLinkPolicy?.official(OFFICIAL['043907'])===
  'https://portal.metrostudygis.com/arcgis/apps/webappviewer/index.html?id=ed198c434d47474b88709e98d1f0a125'&&
  typeof window.McKinneyFinderCrosscheck?.officialAddressHandoff==='function';
 const refresh=()=>{if(button&&note){const allowed=canHandoff();button.hidden=!allowed;note.hidden=!allowed}};
 button?.addEventListener('click',()=>{
  if(!canHandoff())return;
  const url=window.McKinneyFinderCrosscheck.officialAddressHandoff({
   district:input.value,
   officialUrl:window.TrustedLinkPolicy.official(OFFICIAL['043907']),
   homeAddress:home.address,
   usableForSchoolCandidate:home.geocodeQuality.usableForSchoolCandidate,
   explicitClick:true
  });
  if(!url){note.textContent='주소 형식 확인이 필요합니다. 공식 검색기에서 주소를 다시 입력하세요.';return}
  // Explicit first-party click is the only moment the chosen residence may
  // be sent to the vendor; never log, cache, prefetch, or persist the URL.
  window.open(url,'_blank','noopener,noreferrer');
 });
 input.addEventListener('change',()=>{
  const code=input.value,href=code&&DISTRICT_REGISTRY[code]?window.TrustedLinkPolicy?.official(OFFICIAL[code]):null;
  if(href){link.href=href;link.hidden=false;link.style.display='inline-flex';link.textContent=DISTRICT_REGISTRY[code]?.lookupKind==='official-inquiry'?'공식 안내 열기 ↗':'공식 검색기 열기 ↗'}
  else{link.hidden=true;link.style.display='none';link.removeAttribute('href')}
  if(hint)hint.textContent='선택한 학군의 공식 자료에서 주소·학년을 확인하세요. 아직 배정 미확인 상태입니다.';
  refresh();
 });
 refresh();
}

// Preserve advanced tools across a same-home asynchronous redraw.
// A new residence object is intentionally collapsed by default.
let lastAdvancedPanelHome=null;
function renderHome(){
  if(!home)return;
  const preserveAdvancedOpen=lastAdvancedPanelHome===home&&el('homeAdvancedSchoolTools')?.open===true;
  lastAdvancedPanelHome=home;
  const matches=homeZipMatches(home.ll),schools=homeFriscoMatches(home.ll);home.matches=schools;
  const zipText=matches.length?matches.map(d=>escape(d.z+' · '+d.name)).join(', '):'지도에 포함된 ZIP 경계를 확인하지 못했습니다.';
  // Conditional GO: historical reference GIS cannot authorize home assignment.
  const rawSchoolCandidate=schoolAssignmentFor(home);
  // Keep Allen's undated street-table schools as informational reference only.
  // ConditionalSchoolRelease.apply intentionally withholds any certification.
  home.allenAddressReference=rawSchoolCandidate?.district==='AISD'&&rawSchoolCandidate.status==='unverified-year'&&
    Array.isArray(rawSchoolCandidate.allen)?rawSchoolCandidate.allen:null;
  home.assignment=window.ConditionalSchoolRelease?.apply(rawSchoolCandidate)||
    {status:'conditional-finder-only',releaseScope:'informational-only'};
  // Reference-only research is separately opt-in, cannot set home.assignment,
  // cannot provide polygons/highlights, and is hidden if release policy is missing.
  const referencePlan=window.ConditionalSchoolRelease&&window.SchoolReferencePreview?.plan(
    rawSchoolCandidate,DISTRICT_REGISTRY,window.TrustedLinkPolicy?.official);
  // Current-year GIS can be disclosed as clearly labeled reference candidates,
  // without promoting the source to a certified residential assignment.
  // Keep this strictly in memory and never serialize a searched address.
  home.schoolReferencePlan=referencePlan||null;
  home.schoolSourceStatus=rawSchoolCandidate?.status||'unavailable';
  home.schoolSourceDistrict=rawSchoolCandidate?.district||'';
  // McKinney pilot: cross-check the currently loaded district-linked Finder
  // layers, grade-by-grade, against the verified campus directory. This never
  // constitutes a direct residence-enrollment grant or a Finder UI API response.
  home.mckinneyCrosscheck=mckinneyCrosscheckFor(home,rawSchoolCandidate);
  const referenceControl=referencePlan?.kind==='reference-only'
   ?'<div class="home-reference-control"><button id="homeReferencePreviewToggle" class="mini-btn" type="button" aria-controls="homeReferencePreviewResult" aria-expanded="'+(home.referencePreviewRequested?'true':'false')+'">GIS 경계·출처 상세 보기</button><div id="homeReferencePreviewResult" role="status" aria-live="polite"></div></div>'
   :'';

  const schoolText=home.allenAddressReference?'<b>Allen 공식 주소표에서 초·중·9학년·고등학교 후보를 찾았습니다.</b><br><span class="source">공식 주소표 학년도 미표기 · 입학 자격은 별도 확인'+(rawSchoolCandidate.locationUnverified?' · 집 주소 지도 좌표 미확인':'')+'. 아래 학교 카드를 먼저 확인하세요.</span>':home.mckinneyCrosscheck?.kind==='reference-only'?'<b>GIS 기준 예상 학교는 주소 검색 결과에 자동 표시됩니다.</b> <span class="source">실제 등록·전학·배정 예외는 교육청 공식 Finder에서 최종 확인하세요.</span>':['conditional-finder-only','unavailable'].includes(home.assignment.status)?'<b>학교 자동 배정 미인증 · 공식 Finder 확인 필요</b>':assignmentHtml(home.assignment);
  const official=compactHomeFinderHtml(home.address,rawSchoolCandidate);
  const office=el('destination').value.trim();
  const parcel=home.parcel||{status:'idle'};
  const message=parcel.status==='idle'?'별도 필지 주소 대조를 실행할 수 있습니다.':parcel.status==='checking'?'Collin CAD 필지 확인 중…':parcel.reason||'필지 확인 불가';
  const parcelPanel='<div class="small-note" style="margin-top:10px"><b>Collin CAD 필지 주소 대조 (학교 배정과 별개)</b><div class="source" role="status">'+escape(message)+(parcel.parcelAddress?' · 조회된 필지: '+escape(parcel.parcelAddress):'')+'</div><button class="mini-btn" type="button" id="parcelCheck"'+(parcel.status==='checking'?' disabled':'')+'>필지 주소 대조</button><div class="source">버튼을 누르면 집 핀의 좌표를 Collin CAD에 전송합니다. 필지 일치가 초·중·고 배정을 의미하지 않습니다.</div></div>';
  el('homeSchoolInfo').innerHTML='<hr class="rule"><h2>주소별 학교 확인</h2><div class="source">'+escape(home.address)+'</div><p>'+schoolText+'</p>'+official+referenceControl+
   '<details id="homeAdvancedSchoolTools" style="margin-top:12px"><summary>추가 검증 도구</summary>'+
   '<div id="homeMapAssignmentStatus" class="small-note home-map-assignment-status" role="status" aria-live="polite"></div>'+parcelPanel+officialReviewPanelHtml(home)+'</details>';
  // Preserve optional controls without exposing a large panel in the collapsed view.
  // Explicit visibility is needed because older dashboard CSS can override native details styles.
  const advanced=el('homeAdvancedSchoolTools');
  if(advanced){
   advanced.open=preserveAdvancedOpen;
   const syncAdvanced=()=>{for(const child of advanced.children)if(child.tagName!=='SUMMARY')child.style.display=advanced.open?'':'none'};
   advanced.addEventListener('toggle',syncAdvanced);syncAdvanced();
  }
  wireCompactHomeFinder();
  const referenceButton=el('homeReferencePreviewToggle');
  const referenceTarget=el('homeReferencePreviewResult');
  if(referenceButton&&referenceTarget){
   const showReference=()=>{
    if(!home?.referencePreviewRequested)return;
    window.SchoolReferencePreview.render(referenceTarget,referencePlan);
    referenceButton.setAttribute('aria-expanded','true');
   };
   referenceButton.addEventListener('click',()=>{
    if(!home||home.referencePreviewRequested)return;
    home.referencePreviewRequested=true;
    showReference();
   });
   showReference();
  }
  wireOfficialReviewPanel(home);
  const parcelButton=el('parcelCheck');if(parcelButton)parcelButton.onclick=checkHomeParcel;
  el('homeResult').innerHTML=office?'<div class="home-actions"><button type="button" class="mini-btn" id="homeRoute">집에서 운전시간 계산</button> <a class="cardlink" href="'+escape(homeDirections(false))+'" target="_blank" rel="noopener">집 → 회사 Google ↗</a> <a class="cardlink" href="'+escape(homeDirections(true))+'" target="_blank" rel="noopener">회사 → 집 ↗</a><div id="homeRouteStatus" class="source" role="status">집 주소 기준 · 교통량 미반영</div></div>':'목적지를 입력하세요.';
  const route=el('homeRoute');if(route)route.onclick=calculateHomeCommute;
  if(typeof drawHomeAssignmentMap==='function')drawHomeAssignmentMap();
  if(typeof renderAddressSchoolPriority==='function')renderAddressSchoolPriority();
  // Address-first, user-transcribed E/M/H (+ 9th/Senior High) crosscheck.
  // Never changes the certified school assignment or transmits a residence.
  window.HomeResidentialSchoolCheck?.mount?.(
   el('homeAssignmentPriority'),home,rawSchoolCandidate,DISTRICT_REGISTRY,
   window.TrustedLinkPolicy?.official
  );
}
async function checkHomeParcel(){
 if(!home)return;
 homeParcelRequest?.abort();
 const target=home,controller=new AbortController();
 homeParcelRequest=controller;target.parcel={status:'checking'};renderHome();
 try{
  const r=await fetch(buildCollinParcelUrl(target.ll),{signal:controller.signal,cache:'no-store'});
  if(!r.ok)throw Error('HTTP '+r.status);
  const json=await r.json();
  if(home!==target||controller.signal.aborted)return;
  target.parcel=assessCollinParcelResult(target.address,json);
 }catch(e){
  if(e.name==='AbortError'||home!==target)return;
  target.parcel={status:'error',reason:'Collin CAD 조회가 실패했습니다. 학군 공식 주소 검색기로 확인하세요.'};
 }finally{
  if(home===target&&!controller.signal.aborted){homeParcelRequest=null;renderHome();}
 }
}

function officialReviewPanelHtml(item){
 const a=item.assignment||{},prior=item.officialDraft||{},v=k=>escape(String(prior[k]||''));
 const district=prior.district||a.district||(item.dallasSpatial?.status==='ready'?'057905':item.irvingSpatial?.status==='ready'?'057912':'');
 const districts=[...new Set([...OFFICIAL_REVIEW_DISTRICTS,'057912','057905'])].map(x=>'<option value="'+x+'"'+(x===district?' selected':'')+'>'+escape(x==='057905'?'Dallas ISD':districtName(x)||x)+'</option>').join('');
 const level=prior.gradeLevel||'';
 const grades=OFFICIAL_REVIEW_LEVELS.map(x=>'<option value="'+x+'"'+(x===level?' selected':'')+'>'+escape(({elementary:'초등',middle:'중등',freshman:'9학년',high:'고등',senior:'Senior High'})[x])+'</option>').join('');
 const year=prior.schoolYear||'';
 const labels={'missing-input':'학군·학년·학교 이름을 입력하세요.','year-not-confirmed':'2026–27 학년도임을 확인하지 못해 비교 결과를 최신 배정 검증으로 취급하지 않습니다.','no-candidate':'대시보드에서 비교할 배정 후보가 없습니다. 공식 결과를 우선 확인하세요.','district-disagrees':'입력한 학군과 지도상 후보 학군이 다릅니다. 정밀 주소와 ISD 경계를 확인하세요.','no-unique-candidate':'해당 학년의 학교 후보가 없거나 여러 개라 1:1 대조가 불가능합니다.','name-unrecognized':'학교 이름을 정규화하지 못했습니다. 정확한 학교명을 다시 확인하세요.','manually-reported-match':'입력하신 공식 검색 결과의 학교명과 대시보드 후보가 일치합니다. 사용자 입력 기반 대조일 뿐 독립적인 공식 조회 확인은 아닙니다.','manually-reported-mismatch':'입력하신 공식 검색 결과와 대시보드 후보가 다릅니다. 대시보드 배정 후보를 신뢰하지 말고 공식 학군에 확인하세요.'};
 const result=item.officialReview;
 let msg=result?(['prosper','irving','dallas'].includes(result.kind)?result.message:labels[result.status]||'대조 결과 확인 필요'):'대조를 아직 실행하지 않았습니다. 공식 결과를 확인하고 직접 입력하세요.';
 const label=result?.kind==='prosper'?'Prosper 공개 API 조회 결과':result?.kind==='irving'?'Irving GIS 참고 경계와 사용자 입력 비교':result?.kind==='dallas'?'Dallas GIS 참고 경계와 사용자 입력 비교':'사용자가 입력한 공식 결과 대조';
 const officialUrl=district==='PISD'?PLANO_2026_27_EXPERIENCE:OFFICIAL[district]||null;
 const currentYearLink=['PISD','PROSPER','LISD'].includes(district);
 const safeOfficialUrl=window.TrustedLinkPolicy?.official(officialUrl); const officialLink=safeOfficialUrl?'<a class="cardlink" href="'+escape(safeOfficialUrl)+'" target="_blank" rel="noopener noreferrer">'+(currentYearLink?'2026–27 학군 검색기 열기':'학군 공식 주소 검색기 열기')+'</a>':'';
 const note=district==='057905'?'Dallas ISD 참고 경계와 공식 SchoolSite Locator의 학교명을 별도로 비교하세요. 최종 등록은 PowerSchool 주소별 배정에 따릅니다.':district==='057912'?'Irving 초등·중등·고등 참고 GIS 경계와 공식 School Locator 학교명을 비교할 수 있습니다. 공식 검색 결과는 사용자가 직접 입력하며 독립 검증은 아닙니다.':district==='LISD'?'Lewisville 아파트는 주소 대신 별도의 Find an Apartment 검색을 이용하세요.':district==='AISD'?'Allen 아파트 건물·호수 예외가 있으므로 학교 등록 담당자 확인이 필요합니다.':district==='PISD'?'Plano Jackson Elementary는 Coit Rd 동·서쪽에 따라 상급 학교가 달라집니다.':'검색기에 주소·학년을 입력한 뒤 나온 학교명을 복사하세요.';
 const showProsper=district==='PROSPER'&&['current','boundary-review'].includes(a.status);
 const showIrving=district==='057912'||/\bIrving\s*,?\s*(?:TX|Texas)/i.test(item.address||'');
 const irvingHref=showIrving?window.TrustedLinkPolicy?.official('https://iisd1.maps.arcgis.com/apps/instant/lookup/index.html?appid=f27bba7ee02141c58c8c9375431effa2'):null;
 const officialCampusMaps=[
  ['초등 공식 학교별 지도','https://www.irvingisd.net/departments-services/performance-outcomes-data/planning/current-campus-level-maps/elementary-school-boundary-map'],
  ['중등 공식 학교별 지도','https://www.irvingisd.net/departments-services/performance-outcomes-data/planning/current-campus-level-maps/middle-school-boundary-map'],
  ['고등 공식 학교별 지도','https://www.irvingisd.net/departments-services/performance-outcomes-data/planning/current-campus-level-maps/high-school-boundary-map']
 ];
 const campusMapLinks=showIrving?officialCampusMaps.map(([name,url])=>{
  const safe=window.TrustedLinkPolicy?.official(url);
  return safe?'<a class="cardlink" href="'+escape(safe)+'" target="_blank" rel="noopener noreferrer">'+escape(name)+'</a>':'';
 }).join(' '):'';
 const showDallas=district==='057905'||/\bDallas\s*,?\s*(?:TX|Texas)/i.test(item.address||'');
 const dallasUrl=window.TrustedLinkPolicy?.official('https://www.dallasisd.org/departments/demographic-studies/find-your-school/schoolsite-locator-interactive-map');
 const dallasMaps=window.TrustedLinkPolicy?.official('https://www.dallasisd.org/departments/demographic-studies/district-maps');
 const dallas=item.dallasSpatial;
 const dallasText=dallas?.status==='ready'?'Dallas ISD ArcGIS 참고 경계: 초등 '+dallas.names.elementary+' · 중등 '+dallas.names.middle+' · 고등 '+dallas.names.high+' (2026–27 배정 미인증).':dallas?.status==='error'?'Dallas GIS 확인 실패: '+dallas.reason+' · 공식 SchoolSite Locator에서 직접 확인하세요.':item.dallasChecking?'Dallas 공식 ArcGIS에서 참고 경계 확인 중…':'버튼을 누르면 선택한 좌표의 Dallas 초·중·고 참고 경계 3개를 일시적으로 표시합니다.';
 const irving=item.irvingSpatial;
 const irvingText=irving?.status==='ready'?'공식 Locator GIS 경계(학년도 확인 필요): 초등 '+irving.names.elementary+' · 중등 '+irving.names.middle+' · 고등 '+irving.names.high+' · 지도에 주황색 점선 참고 경계 표시.':irving?.status==='error'?'공식 원본 확인 실패: '+irving.reason+' · 공식 Locator에서 직접 확인하세요.':item.irvingChecking?'교육구 ArcGIS 원본 좌표 조회 중…':'클릭 시 집 핀 좌표를 Irving GIS 원본에 전송하고 이 화면에 초·중·고 참고 경계를 일시 표시합니다.';
 const dallasWarning=showDallas?'<div class="reference-gis-warning" role="note"><strong>주의 · Dallas 참고 GIS이며 현재 배정학교가 아닙니다</strong><div>공식 ArcGIS의 187개 경계(초등 135·중등 30·고등 22)는 2026년 7월에 편집됐지만 현행 적용 학년도는 인증되지 않았습니다. 주황색 점선과 학교명은 참고용입니다. 2026–27 배정·등록은 Dallas ISD SchoolSite Locator와 PowerSchool 주소별 기록으로 확인하세요.</div></div>':'';
 const referenceWarning=showIrving?'<div class="reference-gis-warning" role="note"><strong>주의 · 참고 GIS이며 현재 배정학교가 아닙니다</strong><div>Irving 초등 GIS 원본 2024–25, 중등 2025–26, 고등 현행 학년도 미인증. 지도에 표시되는 학교명과 주황색 점선은 참고용입니다. 2026–27 학교 배정·등록 자격은 공식 School Locator에서 주소와 학년별로 직접 확인하세요.</div></div>':'';
 return '<div class="small-note" id="officialReviewPanel" style="margin-top:10px"><b>공식 학군 주소 조회 결과 교차검증</b>'+referenceWarning+dallasWarning+
 '<div class="source">'+escape(note)+' 자료는 현재 화면에서만 유지되며 서버에 저장하지 않습니다.</div>'+officialLink+
 '<div class="field"><label for="officialReviewDistrict">학군</label><select id="officialReviewDistrict"><option value="">학군 선택</option>'+districts+'</select></div>'+
 '<div class="field"><label for="officialReviewLevel">학년 구분</label><select id="officialReviewLevel"><option value="">학년 선택</option>'+grades+'</select></div>'+
 '<div class="field"><label for="officialReviewName">공식 검색기에 표시된 학교명</label><input id="officialReviewName" maxlength="130" autocomplete="off" placeholder="학교 이름을 그대로 입력" value="'+v('schoolName')+'"></div>'+
 '<div class="field"><label for="officialReviewYear">공식 결과의 적용 학년도</label><select id="officialReviewYear"><option value="">학년도 미확인</option><option value="2026–27"'+(year==='2026–27'?' selected':'')+'>2026–27 확인</option><option value="older"'+(year==='older'?' selected':'')+'>이전 학년도·연도 불명</option></select></div>'+
 '<button type="button" class="mini-btn" id="officialManualCompare">입력한 결과와 비교</button>'+
 (showProsper?' <button type="button" class="mini-btn" id="officialProsperCheck"'+(item.officialChecking?' disabled':'')+'>Prosper 공식 좌표 조회</button>':'')+
 (irvingHref?'<a class="cardlink" href="'+escape(irvingHref)+'" target="_blank" rel="noopener noreferrer">Irving 공식 School Locator 직접 열기 ↗</a>':'')+
 (showIrving?'<div class="source">Irving ISD 공식 지도 원본: '+campusMapLinks+'</div>':'')+
 (showDallas?'<div class="source">Dallas ISD 공식 자료: '+(dallasUrl?'<a class="cardlink" href="'+escape(dallasUrl)+'" target="_blank" rel="noopener noreferrer">SchoolSite Locator ↗</a>':'')+' '+(dallasMaps?'<a class="cardlink" href="'+escape(dallasMaps)+'" target="_blank" rel="noopener noreferrer">2026–27 공식 PDF 지도 ↗</a>':'')+'</div><button type="button" class="mini-btn" id="officialDallasCheck"'+(item.dallasChecking?' disabled':'')+'>Dallas 참고 GIS 경계 표시 (배정 미인증)</button><div id="dallasSpatialStatus" class="source" role="status">'+escape(dallasText)+'</div><div class="source">버튼 클릭 시 선택 좌표만 교육구 ArcGIS에 전송합니다. 원본 GIS의 학년도는 미확인 상태이며 대시보드에 저장하지 않습니다.</div>':'')+
 (showIrving?' <button type="button" class="mini-btn" id="officialIrvingCheck"'+(item.irvingChecking?' disabled':'')+'>참고 GIS 경계 표시 (배정 미인증)</button><div class="source" id="irvingSpatialStatus" role="status">'+escape(irvingText)+'</div><div class="source">Irving 교육구 공식 Locator에서 현재 사용 중인 GIS를 조회하지만, 초등 2024–25·중등 2025–26 명칭의 원본이므로 2026–27 등록 배정 확정이 아닙니다. 외부 브라우저의 공식 School Locator에서 최종 확인하세요.</div>':'')+
 (showProsper?'<div class="source">Prosper 버튼을 누르면 집 핀 좌표가 학군이 연결한 Infofinder에 전송됩니다. 결과는 좌표의 학교 코드 비교이며 실제 주소·호수·등록 자격 확인은 아닙니다.</div>':'')+
 '<div class="source" id="officialReviewResult" role="status"><b>'+escape(label)+'</b> · '+escape(msg)+'</div></div>';
}
function wireOfficialReviewPanel(item){
 const get=id=>document.getElementById(id);
 const fields={district:'officialReviewDistrict',gradeLevel:'officialReviewLevel',schoolName:'officialReviewName',schoolYear:'officialReviewYear'};
 const update=()=>{
  if(home!==item)return;
  item.officialDraft=Object.fromEntries(Object.entries(fields).map(([k,v])=>[k,get(v)?.value||'']));
  item.officialReview=null;
  const status=get('officialReviewResult');if(status)status.textContent='입력 내용 변경됨 · 다시 비교 버튼을 눌러 확인하세요.';
 };
 for(const id of Object.values(fields))get(id)?.addEventListener('change',update);
 get('officialReviewDistrict')?.addEventListener('change',()=>{if(home===item)renderHome()});
 get('officialReviewName')?.addEventListener('input',update);
 get('officialManualCompare')?.addEventListener('click',()=>{
  update();if(home!==item)return;
  item.officialReview=item.irvingSpatial?.status==='ready'&&item.officialDraft.district==='057912'&&window.IrvingOfficialSpatial
   ?window.IrvingOfficialSpatial.compareReportedSchool(item.irvingSpatial,item.officialDraft)
   :item.dallasSpatial?.status==='ready'&&item.officialDraft.district==='057905'&&window.DallasAttendanceLive
   ?window.DallasAttendanceLive.compareReportedSchool(item.dallasSpatial,item.officialDraft)
   :{kind:'manual',...compareManualSchoolResult(item.assignment,item.officialDraft)};
  renderHome();
 });
 get('officialDallasCheck')?.addEventListener('click',async()=>{
  if(home!==item)return;
  if(!item.geocodeQuality?.usableForSchoolCandidate){
   item.dallasSpatial={status:'error',reason:'주소 위치 정확도가 충분하지 않습니다.'};renderHome();return;
  }
  if(!window.DallasAttendanceLive){item.dallasSpatial={status:'error',reason:'참고 GIS 모듈을 불러오지 못했습니다.'};renderHome();return}
  homeOfficialRequest?.abort();const ctrl=new AbortController();homeOfficialRequest=ctrl;
  item.dallasChecking=true;item.dallasSpatial=null;clearDallasReference();renderHome();
  try{
   // Source-linked, on demand: only point coordinates, never the complete address.
   const check=await window.DallasAttendanceLive.lookup([item.ll[1],item.ll[0]],ctrl.signal);
   if(home!==item||ctrl.signal.aborted)return;
   const colors={elementary:'#f59e0b',middle:'#fb923c',high:'#f97316'};
   dallasReferenceLayer=L.featureGroup().addTo(map);
   for(const feature of check.features){
    const layer=L.geoJSON(feature,{style:{color:colors[feature.properties.gradeLevel],weight:3,
     opacity:.86,dashArray:'7 5',fillOpacity:.035}}).addTo(dallasReferenceLayer);
    layer.bindPopup('<div class="reference-gis-popup"><strong>Dallas 참고 GIS · 학교 배정 미인증</strong><div>'+escape(feature.properties.school)+'</div><div>원본 수정일: '+escape(feature.properties.sourceVintage||'미확인')+'</div><div>2026–27 배정학교 확정 정보가 아닙니다. 공식 SchoolSite Locator에서 확인하세요.</div></div>');
   }
   item.dallasSpatial={status:'ready',names:check.names,yearCertified:false};
   if(dallasReferenceLayer.getBounds().isValid())
    map.fitBounds(dallasReferenceLayer.getBounds(),{padding:[22,22],maxZoom:12});
  }catch(err){
   if(ctrl.signal.aborted||home!==item)return;
   clearDallasReference();item.dallasSpatial={status:'error',reason:'정확한 초·중·고 참고 경계를 확인하지 못했습니다. 공식 지도 서비스 또는 SchoolSite Locator를 확인하세요.'};
  }finally{
   if(home===item&&!ctrl.signal.aborted){item.dallasChecking=false;homeOfficialRequest=null;renderHome()}
  }
 });
 get('officialIrvingCheck')?.addEventListener('click',async()=>{
  if(home!==item)return;
  if(!item.geocodeQuality?.usableForSchoolCandidate){
   item.irvingSpatial={status:'error',reason:'입력된 주소의 위치 정확도가 학교 배정 경계를 확인하기에 충분하지 않습니다'};renderHome();return;
  }
  if(!window.IrvingOfficialSpatial){item.irvingSpatial={status:'error',reason:'원본 조회 모듈이 로딩되지 않았습니다'};renderHome();return}
  homeOfficialRequest?.abort();const ctrl=new AbortController();homeOfficialRequest=ctrl;
  item.irvingChecking=true;item.irvingSpatial=null;clearIrvingReference();renderHome();
  try{
   // Only point coordinates are sent to the district-linked Esri GIS API, not
   // the house address. All features remain ephemeral and historical-labelled.
   const check=await window.IrvingOfficialSpatial.lookup([item.ll[1],item.ll[0]],ctrl.signal);
   if(home!==item||ctrl.signal.aborted)return;
   const colors={elementary:'#f59e0b',middle:'#fb923c',high:'#f97316'};
   irvingReferenceLayer=L.layerGroup().addTo(map);
   for(const feature of check.features){
    const layer=L.geoJSON(feature,{style:{color:colors[feature.properties.gradeLevel],weight:3,
     opacity:0.85,dashArray:'7 5',fillOpacity:0.04}}).addTo(irvingReferenceLayer);
    layer.bindPopup('<div class="reference-gis-popup"><strong>참고 GIS · 학교 배정 미인증</strong><div>'+escape(feature.properties.school)+'</div><div>원본 학년도: '+escape(feature.properties.sourceVintage||'미확인')+'</div><div>2026–27 배정학교 확정 정보가 아닙니다. 공식 Locator에서 확인하세요.</div></div>');
   }
   item.irvingSpatial={status:'ready',names:check.names};
  }catch(err){
   if(ctrl.signal.aborted||home!==item)return;
   clearIrvingReference();item.irvingSpatial={status:'error',reason:'좌표에 대응하는 3개 구역을 확인하지 못했거나 공식 원본이 변경됐습니다'};
  }finally{
   if(home===item&&!ctrl.signal.aborted){item.irvingChecking=false;homeOfficialRequest=null;renderHome()}
  }
 });
 get('officialProsperCheck')?.addEventListener('click',async()=>{
  if(home!==item)return;
  homeOfficialRequest?.abort();
  const ctrl=new AbortController();homeOfficialRequest=ctrl;item.officialChecking=true;renderHome();
  try{
   const response=await fetch(buildProsperOfficialPointUrl(item.ll),{cache:'no-store',signal:ctrl.signal});
   if(!response.ok)throw Error('HTTP '+response.status);
   const json=await response.json();if(home!==item||ctrl.signal.aborted)return;
   const verdict=compareProsperOfficialPoint(item.assignment,json);
   item.officialReview={kind:'prosper',...verdict,message:verdict.status==='official-point-codes-match'?'공식 Infofinder 좌표 조회 학교 코드가 GIS 후보 3개와 일치합니다. 실제 집 주소 배정은 별도 확인 필요.':verdict.status==='official-code-disagreement'?'공식 조회와 GIS 후보의 학교 코드가 불일치합니다. 주소·경계 재확인 필요.':'공식 조회 응답으로 대조를 완료하지 못했습니다.'};
  }catch(err){
   if(err.name==='AbortError'||home!==item)return;
   item.officialReview={kind:'prosper',status:'official-lookup-unavailable',message:'공식 조회를 브라우저에서 읽지 못했습니다(접근 제한 또는 네트워크 오류). 공식 검색기 링크로 확인하세요.'};
  }finally{
   if(home===item&&!ctrl.signal.aborted){item.officialChecking=false;homeOfficialRequest=null;renderHome();}
  }
 });
}

function refreshHomeOffice(){if(!home)return;invalidateZipCommute();homeVersion++;homeRouteRequest?.abort();if(homeRouteLayer)homeRouteLayer.clearLayers();renderHome()}
// Re-query the district-linked public WebMap once per explicitly selected,
// precisely geocoded residence. No household coordinates enter the GET URL.
function startMcKinneyLiveLookup(){
 if(!home||home.mckinneyLiveCheck||!window.McKinneyLiveAddressLookup||
    !home.geocodeQuality?.usableForSchoolCandidate||state.liveFinder?.['043907']!==true)return;
 const candidate=schoolAssignmentFor(home);
 if(candidate?.district!=='043907'||candidate.status!=='finder-current')return;
 const selected=home,controller=new AbortController();
 mckinneyLiveRequest?.abort();mckinneyLiveRequest=controller;
 selected.mckinneyLiveCheck={kind:'loading'};renderAddressSchoolPriority();
 window.McKinneyLiveAddressLookup.lookup({
  point:[selected.ll[1],selected.ll[0]],localCandidate:candidate,
  requestJson:(url,options)=>window.TxBoundedJson.requestJson(url,options),
  convert:data=>convertMetrostudyZones(data,MCKINNEY_FINDER),
  contains:geometryContains,signal:controller.signal
 }).then(result=>{
  if(home!==selected||controller.signal.aborted)return;
  selected.mckinneyLiveCheck=result;renderAddressSchoolPriority();drawSchools();drawList();
 }).catch(error=>{
  if(home!==selected||controller.signal.aborted||error?.name==='AbortError')return;
  selected.mckinneyLiveCheck={kind:'unavailable',code:'network-unavailable',
   reason:'McKinney 공개 GIS 재조회 실패 · 공식 검색기에서 최종 확인하세요.'};
  renderAddressSchoolPriority();
 }).finally(()=>{if(mckinneyLiveRequest===controller)mckinneyLiveRequest=null});
}
function refreshHomeSchools(){if(home){invalidateZipCommute();homeVersion++;homeRouteRequest?.abort();renderHome();startMcKinneyLiveLookup();drawSchools()}}
function useHomeCandidate(candidate,searchedAs=''){
  clearIrvingReference();clearDallasReference();
  if(!map){el('homeStatus').textContent='지도가 아직 준비되지 않았습니다. 잠시 후 주소 검색을 다시 눌러 주세요.';setHomeSearchPhase('error');return false}
  invalidateZipCommute();homeVersion++;homeRouteRequest?.abort();homeParcelRequest?.abort();homeParcelRequest=null;homeOfficialRequest?.abort();homeOfficialRequest=null;mckinneyLiveRequest?.abort();mckinneyLiveRequest=null;
  home={address:candidate.address,typedAddress:candidate.savedTypedAddress||el('homeAddress').value.trim(),searchedAs,ll:[candidate.location.y,candidate.location.x],geocodeQuality:candidate.savedGeocodeQuality||assessResidentialGeocode(el('homeAddress').value.trim(),candidate),parcel:candidate.savedParcel||{status:'idle'},officialReview:candidate.savedOfficialReview||null,officialDraft:candidate.savedOfficialDraft||null};
  // Fetch the static jurisdiction layer only for a searched Carrollton-area
  // address. Never include coordinates/address in the network URL; no stored PII.
  // A source-only district hint must never authorize per-campus assignments.
  if(/\bCarrollton\b|\bFarmers Branch\b/i.test(home.address)&&home.geocodeQuality?.usableForSchoolCandidate){
   const selectedHome=home;
   window.CfbJurisdiction?.load?.().then(()=>{if(home===selectedHome)renderHome()}).catch(()=>{});
  }
  el('homeCandidates').replaceChildren();
  if(homeMarker)map.removeLayer(homeMarker);
  homeMarker=L.marker(home.ll,{zIndexOffset:4000,icon:L.divIcon({className:'',html:'<svg class="house-pin" width="42" height="42" viewBox="0 0 42 42" aria-hidden="true"><path d="M4 19L21 4l17 15h-4v17H8V19z" fill="white" stroke="#a72e2e" stroke-width="2"/><path d="M3 19L21 3l18 16-3 3L21 9 6 22z" fill="#d63737" stroke="white" stroke-width="1.5"/><path d="M18 36V24h7v12" fill="#d63737"/></svg>',iconSize:[42,42],iconAnchor:[21,37]}),title:'HOME'}).addTo(map).bindPopup('<b>HOME</b><br>'+escape(home.address));
  const matches=homeZipMatches(home.ll);
  // Clear prior ZIP-school focus before showing assignment-specific evidence.
  if(typeof state!=='undefined')state.selectedSchool=null;
  if(typeof schoolFocusGroup!=='undefined')schoolFocusGroup?.clearLayers();
  if(matches.length===1)selectZip(matches[0].z,false);
  map.setView(home.ll,13);renderHome();startMcKinneyLiveLookup();drawSchools();drawList();
   if(typeof focusHomeAssignedSchools==='function')focusHomeAssignedSchools();el('homeStatus').textContent='검색 결과 위치를 지도에 표시했습니다. 주소와 핀을 확인하세요.';setHomeSearchPhase('ready');syncHomeClearVisibility();
   // Following a deliberate address selection, prioritize school assignment status.
   // Never auto-scroll to unrelated ZIP campuses or imply approval.
   const chosenMap=el('homeAssignmentPriority')||el('map');
   if(chosenMap&&typeof chosenMap.scrollIntoView==='function'&&typeof requestAnimationFrame==='function'){
    requestAnimationFrame(()=>{
     if(home&&chosenMap.isConnected){
      const reduce=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      chosenMap.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
     }
    });
   }
   return true;
}
// Similar addresses are shown rather than silently selecting an arbitrary school-zone pin.
function showHomeCandidateChoices(candidates){
 const panel=el('homeCandidates'),typed=el('homeAddress').value.trim();
 panel.replaceChildren();
 const intro=document.createElement('p');
 intro.className='source';
 intro.textContent=(candidates.length>1?'검색된 주소가 여러 개입니다. 실제 집 주소를 선택하세요.':'입력한 주소와 도로 이름, 방향 또는 도시가 다릅니다. 이 주소가 맞으면 누르고, 아니면 다시 입력하세요.')+' 선택 후에도 학군 공식 검색기 확인이 필요합니다.';
 panel.appendChild(intro);
 const options=document.createElement('div');
 options.className='lisd-apartment-results';
 for(const candidate of candidates){
  const button=document.createElement('button');
  button.type='button';
  button.className='lisd-apartment-choice';
  const confirmed=confirmedHomeAddress(typed,candidate);
  const quality=assessResidentialGeocode(confirmed,candidate);
  const label=document.createElement('strong');
  label.textContent=candidate.address;
  const detail=document.createElement('small');
  detail.textContent='일치도 '+(Number.isFinite(candidate.score)?Math.round(candidate.score):'미확인')+
   ' · '+(quality.usableForSchoolCandidate?'건물 주소 위치 후보':'학교 배정 자동 표시 제한');
  button.append(label,detail);
  button.addEventListener('click',()=>{
   // Like an autocomplete choice, the confirmed address becomes the entered address.
   el('homeAddress').value=confirmed;
   if(useHomeCandidate(candidate,typed)){
    homeCandidates=[];
    panel.replaceChildren();
    el('homeStatus').textContent='주소 직접 선택: '+candidate.address+' · '+(quality.usableForSchoolCandidate?'':'좌표 신뢰도 부족: '+quality.reason+' ')+'실제 학교 배정은 공식 학군 검색기로 검증하세요.';
   }
  });
  options.appendChild(button);
 }
 panel.appendChild(options);
}
async function searchHome(event,suggestion=null){
  event.preventDefault();const address=el('homeAddress').value.trim();
  homeAutocomplete?.dismiss();clearHome();
  if(!address){el('homeStatus').textContent='도로명과 도시, 텍사스 주를 포함한 주소를 입력하세요.';setHomeSearchPhase('error');el('homeAddress').focus();return}
  const version=homeVersion;homeRequest=new AbortController();el('homeSearch').disabled=true;el('homeStatus').textContent='주소를 검색 중입니다…';setHomeSearchPhase('loading');
  try{
    const result=await geocodeAddress(address,homeRequest.signal,suggestion);if(version!==homeVersion)return;
    const {candidates,requiresSelection}=rankTexasHomeCandidates(address,result);
    homeCandidates=candidates;
    if(!candidates.length){el('homeStatus').textContent='텍사스 주소를 찾지 못했습니다. 도시와 TX, ZIP을 포함해 다시 입력하세요.';setHomeSearchPhase('error');showOfficialFinderWithoutGeocode(address,'주소 검색 결과가 없습니다.');return}
    if(requiresSelection){
     showHomeCandidateChoices(candidates);
     el('homeStatus').textContent='서로 비슷한 주소 '+candidates.length+'개를 확인했습니다. 아래에서 정확한 집 주소를 선택하세요.';setHomeSearchPhase('choices');
     return;
    }
    const best=candidates[0];el('homeSearch').disabled=false;
    // One result on a road that differs from the typed one ("Teel Pkwy" / "N Teel Pkwy"): ask first.
    if(!assessResidentialGeocode(address,best).usableForSchoolCandidate&&confirmedHomeAddress(address,best)!==address){
     showHomeCandidateChoices([best]);
     el('homeStatus').textContent='입력한 주소와 조금 다른 주소를 찾았습니다. 아래 주소가 맞는지 확인하고 눌러 주세요.';setHomeSearchPhase('choices');
     return;
    }
    if(!useHomeCandidate(best))return;
    const requestedZip=[...address.matchAll(/\b\d{5}(?:-\d{4})?\b/g)].at(-1),returnedZip=[...best.address.matchAll(/\b\d{5}(?:-\d{4})?\b/g)].at(-1);const zipWarning=requestedZip&&returnedZip&&requestedZip[0].slice(0,5)!==returnedZip[0].slice(0,5)?' 입력한 ZIP과 검색된 ZIP이 다릅니다.':'';const quality=home.geocodeQuality;
    el('homeStatus').textContent='자동 선택: '+best.address+' · 일치도 '+(Number.isFinite(best.score)?Math.round(best.score):'미확인')+'.'+zipWarning+(quality?.usableForSchoolCandidate?' 건물 단위 위치 후보입니다. 등록 자격은 학군에 확인하세요.':' 좌표 신뢰도 부족: '+(quality?.reason||'공식 주소 검색을 이용하세요.'));
  }catch(error){if(error.name!=='AbortError'&&version===homeVersion){el('homeStatus').textContent=error.code==='timeout'?'주소 검색 시간이 초과되었습니다. 다시 검색해 주세요.':'주소 검색에 실패했습니다. 연결 상태를 확인한 뒤 다시 시도하세요.';setHomeSearchPhase('error');showOfficialFinderWithoutGeocode(address,'주소 지오코딩 서비스가 응답하지 않았습니다.');}}
  finally{if(version===homeVersion)el('homeSearch').disabled=false}
}
async function calculateHomeCommute(){
  if(!home)return;const office=el('destination').value.trim();if(!office)return;
  invalidateZipCommute();homeRouteRequest?.abort();homeRouteRequest=new AbortController();
  const origin=home,originLL=[...home.ll],operation=window.TxCommuteOperations.begin({mode:'home',address:office,zip:state.zip});
  const version=++homeVersion,button=el('homeRoute'),status=el('homeRouteStatus');
  const isCurrent=()=>version===homeVersion&&home===origin&&window.TxCommuteOperations.isCurrent(operation)&&office===el('destination').value.trim();
  button.disabled=true;status.textContent='회사 주소와 도로 경로를 확인 중입니다…';
  try{
    const hits=await geocodeAddress(office,operation.signal);if(!isCurrent())return;if(!hits.length)throw Error('회사 주소를 찾지 못했습니다.');
    const dest=hits[0].location;const coords=originLL[1]+','+originLL[0]+';'+dest.x+','+dest.y;
    const data=await window.TxProviderRequests.requestJson('osrm','https://router.project-osrm.org/route/v1/driving/'+coords+'?overview=full&geometries=geojson',{signal:operation.signal});if(!isCurrent())return;
    const seconds=data.routes?.[0]?.duration;if(!Number.isFinite(seconds))throw Error('경로를 찾지 못했습니다.');
    if(isCurrent()){routeRequestSeq++;if(routeGroup)routeGroup.clearLayers();if(targetMarker){map.removeLayer(targetMarker);targetMarker=null}state.dest=null;const line=data.routes?.[0]?.geometry;if(!line?.coordinates?.length)throw Error('경로 도형을 찾지 못했습니다.');if(!homeRouteLayer)homeRouteLayer=L.layerGroup().addTo(map);homeRouteLayer.clearLayers();const path=L.geoJSON(line,{style:{color:'#1757df',weight:5,opacity:.9}}).addTo(homeRouteLayer);const middle=line.coordinates[Math.floor(line.coordinates.length/2)];L.marker([middle[1],middle[0]],{interactive:false,icon:L.divIcon({className:'',html:'<span class="route-label">집 → 회사 '+Math.round(seconds/60)+'분</span>',iconSize:[130,30]})}).addTo(homeRouteLayer);L.marker([dest.y,dest.x],{icon:window.workDestinationIcon(L)}).addTo(homeRouteLayer).bindPopup('목적지: '+escape(office));map.fitBounds(path.getBounds(),{padding:[35,35],maxZoom:13});window.noteCommuteRouteDistance?.(data.routes?.[0]?.distance,'home');status.textContent='집 → 회사 약 '+Math.round(seconds/60)+'분 · OSRM 도로망 추정, 교통량 미반영. 실제 출근 시간은 Google Maps에서 확인하세요.';}
  }catch(error){if(error.name!=='AbortError'&&isCurrent())status.textContent='도로망 계산 실패: '+error.message+' Google Maps 링크로 확인하세요.'}
  finally{if(isCurrent()&&el('homeRoute'))el('homeRoute').disabled=false}
}
document.addEventListener('DOMContentLoaded',()=>{
  homeAutocomplete=attachTexasAddressSuggestions(el('homeAddress'),el('homeSuggestions'),item=>searchHome({preventDefault(){}},item));
  el('homeForm').addEventListener('submit',searchHome);
  el('homeClear').addEventListener('click',()=>{homeAutocomplete?.dismiss();el('homeAddress').value='';clearHome();syncHomeClearVisibility();el('homeAddress').focus()});
  el('homeAddress').addEventListener('input',()=>{if(home||homeCandidates.length||homeRequest)clearHome();syncHomeClearVisibility()});
  syncHomeClearVisibility();
});
