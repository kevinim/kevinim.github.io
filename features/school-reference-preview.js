'use strict';
// Explicit opt-in GIS reference preview. Never produces enrollment/assigned-school
// claims, map geometry, home highlights or changes ConditionalSchoolRelease.
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)Object.defineProperty(root,'SchoolReferencePreview',{value:api,writable:false,configurable:false});
})(typeof window!=='undefined'?window:null,function(){
 const CURRENT=Object.freeze({
  FISD:{status:'current',currency:'always',year:'2026–27',source:'Frisco ISD 공식 학교별 경계'},
  PROSPER:{status:'current',currency:'always',year:'2026–27',source:'Prosper ISD 공식 학교별 경계'},
  '043907':{status:'finder-current',currency:'live',year:'2026–27',source:'McKinney ISD 공식 Finder 연결 경계'}
 });
 // Current district-operated Finders whose linked *geometry* is not proved
 // equivalent to 2026–27. Live references only, never a current-year grant.
 const FINDER_VINTAGE=Object.freeze({
  PISD:{status:'finder-current',currency:'finder',year:'GIS 원본 2025–26',
   source:'Plano ISD SchoolFinder 연결 원본(2025–26 레이어)'},
  LISD:{status:'finder-current',currency:'finder',year:'고등 2025–26 / 초·중 적용년도 미확인',
   source:'Lewisville ISD School Locator 연결 GIS'}
 });
 const SOURCE_EVIDENCE=Object.freeze({
  FISD:{kind:'교육청 직접 제공 공식 학교별 경계',year:'2026–27 적용 학년도 확인',yearBasis:'GIS 최초 게시·갱신일은 별도 미확인'},
  PROSPER:{kind:'교육청 공식 Infofinder 학교별 GIS',year:'2026–27 적용 학년도 확인',yearBasis:'구역 학년도 확인 · 실제 등록 자격은 별도'},
  PISD:{kind:'현재 교육청 SchoolFinder가 연결한 GIS',year:'GIS 레이어 표기 2025–26',yearBasis:'Finder 현재 운영과 2026–27 경계 독립 인증은 별개'},
  LISD:{kind:'현재 교육청 School Locator가 연결한 GIS',year:'고등 레이어 2025–26 · 초·중 미확인',yearBasis:'Finder 제목의 2026–27은 개별 GIS 연도 증명이 아님'},
  '043907':{kind:'현재 교육청 School Zone Finder 연결 GIS',year:'Finder 2026–27 · 개별 레이어 원본 연도 분리 확인',yearBasis:'초등 일부 2026–27 표기 · 중·고는 레이어별 원본 확인 필요'}
 });
 const LEVEL=Object.freeze({elementary:'초등',middle:'중등',high:'고등',senior:'Senior High'});
 // Prosper ISD 2026–27 new-enrollment notices, NOT changes to published GIS zones.
 // Exact campus IDs come from Prosper's official Infofinder i 31-campus dataset.
 // closed = new students go elsewhere now; watch = the district is only considering it.
 // Recheck the source page and update PROSPER_CAPACITY_CHECKED together with this list.
 const PROSPER_CAPACITY_CHECKED='2026-12-23';
 const PROSPER_CAPACITY=Object.freeze({
  '043912117':Object.freeze({state:'closed',name:'Christie 초등학교',to:'Thomson 초등학교',extra:' 유치원(K)은 예외로 Christie에 등록할 수 있습니다.'}),
  '043912042':Object.freeze({state:'closed',name:'Reynolds 중학교',to:'Rushing 중학교',extra:' 학교 공사 때문입니다.'}),
  '043912046':Object.freeze({state:'closed',name:'Moseley 중학교',to:'Rushing 중학교',extra:''}),
  '043912114':Object.freeze({state:'watch',name:'Bryant 초등학교'}),
  '043912112':Object.freeze({state:'watch',name:'Johnson 초등학교'}),
  '043912115':Object.freeze({state:'watch',name:'Hall 초등학교'})
 });
 // Shown once under all warnings.
 const CAPACITY_ASK='계약 전에 학군에 확인하세요. Prosper ISD를 그만두었다가 다시 등록하는 학생도 신규 학생으로 봅니다.';
 function capacityAlert(campusId){
  const row=Object.hasOwn(PROSPER_CAPACITY,campusId)?PROSPER_CAPACITY[campusId]:null;
  if(!row)return null;
  return Object.freeze(row.state==='closed'?{state:'closed',campusId,
   title:'신규 등록 제한 · '+row.name,
   text:'2026–27학년도에 이 구역으로 새로 오는 학생은 '+row.name+'가 아니라 '+row.to+'로 배정됩니다.'+row.extra}:
   {state:'watch',campusId,title:'신규 등록 제한 검토 중 · '+row.name,
   text:'지금은 제한되지 않았지만 학군이 신규 등록을 막을지 지켜보는 학교입니다. 제한되면 새로 오는 학생은 다른 Prosper ISD 학교로 배정됩니다.'});
 }
 // 2027–28 middle/high changes approved 2026-11-16. The board recap names whole elementary
 // zones, not addresses, so a split zone never gets one school. No 2027–28 map is used.
 // Remove this block when the 2027–28 zones replace the 2026–27 ones.
 const PROSPER_NEXT_YEAR_SOURCE='https://app.smore.com/n/g5wmdj';
 const PROSPER_NEXT_YEAR=Object.freeze({
  '043912115':Object.freeze({zone:'Hall 초등 구역',text:'중학교는 새로 여는 Watkins 중학교, 고등학교는 Prosper 고등학교입니다.'}),
  '043912119':Object.freeze({zone:'Thomson 초등 구역',text:'집 위치에 따라 중학교가 새로 여는 Watkins 또는 Reynolds로 나뉩니다. 고등학교는 Prosper 고등학교입니다.'}),
  '043912120':Object.freeze({zone:'Smothermon 초등 구역',text:'집 위치에 따라 중학교는 새로 여는 Watkins 또는 Moseley, 고등학교는 Prosper 또는 Richland로 나뉩니다.'})
 });
 const MOSELEY='043912046';
 function nextYearAlert(campusIds){
  const row=campusIds.map(id=>Object.hasOwn(PROSPER_NEXT_YEAR,id)?PROSPER_NEXT_YEAR[id]:null).find(Boolean);
  if(row)return Object.freeze({state:'change',campusId:null,title:'2027년 가을부터 학교 변경 · '+row.zone,
   text:'2027–28학년도부터 '+row.text+' 아래 학교는 2026–27학년도 기준입니다.'});
  return campusIds.includes(MOSELEY)?Object.freeze({state:'change',campusId:null,title:'2027년 가을 변경 여부 확인 필요 · Moseley 중학교',
   text:'2027–28학년도부터 Moseley 중학교 구역의 일부가 새로 여는 Watkins 중학교로 바뀝니다. 고등학교도 바뀌는 동네가 있습니다. 이 집이 해당하는지는 학군에 확인하세요.'}):null;
 }
 // Near a zone edge the school itself is withheld, so the warning names none.
 const EDGE_ALERT=Object.freeze({state:'watch',campusId:null,title:'신규 등록 제한 여부 확인 필요',
  text:'Prosper ISD에는 새로 오는 학생의 등록을 제한하는 학교가 있습니다. 이 집은 학교 경계에 가까워 해당 여부를 표시할 수 없습니다. 2027년 가을에 중·고등학교가 바뀌는 구역인지도 함께 확인하세요.'});
 const PROSPER_CLOSED_SOURCE='https://www.prosper-isd.net/page/closed-to-enrollment';
 // Pin school code + grade + distinctive source-name token to the already
 // audited 31-campus 2026–27 Prosper GIS catalog. Do not infer campus identity
 // from a syntactically valid ID alone; otherwise a swapped name can display
 // the wrong enrollment-capacity warning for a different campus.
 const PROSPER_NAME_PIN=Object.freeze({
  elementary:Object.freeze({
   '101':'FOLSOM','102':'RUCKER','103':'BAKER','104':'COCKRELL',
   '105':'LIGHT FARMS','106':'WINDSONG RANCH','107':'HUGHES','108':'BOYER',
   '109':'SPRADLEY','110':'FURR','111':'STUBER','112':'JOHNSON',
   '113':'REEVES','114':'BRYANT','115':'HALL','116':'LILYANA',
   '117':'CHRISTIE','118':'JACKSON','119':'THOMSON','120':'SMOTHERMON'
  }),
  middle:Object.freeze({
   '041':'ROGERS','042':'REYNOLDS','043':'HAYS','044':'RUSHING',
   '045':'JONES','046':'MOSELEY','048':'BRIDGES'
  }),
  high:Object.freeze({
   '001':'PROSPER','005':'ROCK HILL','006':'WALNUT GROVE','007':'RICHLAND'
  })
 });
 function matchesProsperCampus(p){
  const required=PROSPER_NAME_PIN[p.gradeLevel]?.[p.schoolCode];
  if(!required||typeof p.school!=='string')return false;
  const normalized=' '+p.school.toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()+' ';
  return normalized.includes(' '+required+' ');
 }

 const REASONS=Object.freeze({
  'needs-address-verification':'주소 위치 정밀도가 충분하지 않습니다.',
  'apartment-split-review':'아파트·건물별 배정 예외가 있어 참고 후보를 표시하지 않습니다.',
  'feeder-review':'학년별 진학 조합이 불확실하여 후보를 표시하지 않습니다.',
  'conflict':'여러 학군의 경계 자료가 충돌해 후보를 표시하지 않습니다.',
  'boundary-review':'경계에 가까워 참고 후보를 표시하지 않습니다.',
  'finder-boundary-review':'경계에 가까워 참고 후보를 표시하지 않습니다.',
  'loading':'학교 경계 자료를 불러오는 중입니다.',
  'error':'학교 경계 자료를 불러오지 못했습니다.',
  'reference':'과거·저장본 경계로는 현행 참고 후보를 표시하지 않습니다.',
  'unverified-year':'학교 배정 자료의 적용 학년도가 확인되지 않았습니다.',
  'unavailable':'연결된 현행 학교별 경계 후보가 없습니다.'
 });
 function blocked(reason){
  return Object.freeze({kind:'unavailable',reason:reason||'공식 Finder에서 학년도·주소·학년별로 확인하세요.',candidates:Object.freeze([])});
 }
 function capacityUrl(official){
  const url=typeof official==='function'?official(PROSPER_CLOSED_SOURCE):null;
  return url===PROSPER_CLOSED_SOURCE?url:null;
 }
 function plan(raw,registry,official){
  if(!raw||typeof raw!=='object')return blocked('학교 자료가 없습니다.');
  if(Object.hasOwn(REASONS,raw.status)){
   const stop=blocked(REASONS[raw.status]),url=capacityUrl(official);
   return raw.district==='PROSPER'&&raw.status==='boundary-review'&&url
    ?Object.freeze({...stop,enrollmentAlerts:Object.freeze([EDGE_ALERT]),capacityNoticeUrl:url}):stop;
  }
  const cfg=CURRENT[raw.district]||FINDER_VINTAGE[raw.district],entry=registry?.[raw.district];
  const vintageLimited=Object.prototype.hasOwnProperty.call(FINDER_VINTAGE,raw.district);
  if(!cfg||!entry||raw.status!==cfg.status||entry.currency!==cfg.currency)
   return blocked('현행 학교별 GIS 출처를 독립 확인하지 못했습니다.');
  const safeUrl=typeof official==='function'?official(entry.official):null;
  if(!safeUrl||typeof safeUrl!=='string'||!safeUrl.startsWith('https://'))
   return blocked('검증된 교육청 공식 확인 링크가 없습니다.');
  const features=raw.features;
  if(!Array.isArray(features)||!features.length||features.length>16)
   return blocked('학교별 GIS 후보의 수나 구조가 불명확합니다.');
  const candidates=[],seen=new Set();
  for(const feature of features){
   const p=feature?.properties,g=feature?.geometry;
   if(feature?.type!=='Feature'||!['Polygon','MultiPolygon'].includes(g?.type)||
      !Array.isArray(g.coordinates)||!g.coordinates.length||
      typeof p?.school!=='string'||p.school.trim().length<2||p.school.length>120||
      !Object.hasOwn(LEVEL,p.gradeLevel))
    return blocked('학교별 도형 또는 학년 정보가 누락되어 참고 후보를 표시하지 않습니다.');
   // Even a source registered as current cannot promote a feature that
   // explicitly identifies itself as older, proposed or unverified.
   const vintage=String(p.schoolYear||p.sourceVintage||'').replace(/[–—]/g,'-').trim();
   if(vintageLimited){
    // The live Finder must yield precisely the expected publisher-mapped
    // older/uncertain source. A cached/future/altered schema fails closed.
    const accepted=raw.district==='PISD'
     ?p.sourceDistrict==='PISD'&&p.currentFinderSource===true&&
       p.yearVerified2627===false&&
       p.sourceVintage==='Current district Finder (source layer 2025–26)'
     :p.yearVerified2627===false&&p.verifiedYear==null&&
       p.sourceVintage===(p.gradeLevel==='high'
        ?'공식 검색기 연결 · 고등 레이어 2025–26 표기'
        :'공식 검색기 연결 · 학년도 미확인')&&
       (p.sourceYear==null||p.sourceYear==='2025-26');
    if(!accepted||p.current===true||p.sourceYearConfirmed===true||p.schoolYear)
     return blocked('공식 Finder 연결 GIS 원본의 학년도·출처가 변경되어 참고 표시를 중단했습니다.');
   }else if((vintage&&vintage!=='2026-27')||p.current===false||p.sourceYearConfirmed===false)
    return blocked('해당 학교 도형의 출처 학년도가 현행으로 검증되지 않았습니다.');
   const school=p.school.trim(),key=p.gradeLevel+'|'+school.toLocaleLowerCase('en-US');
   if(seen.has(key))return blocked('같은 학교·학년 후보가 중복되어 표시하지 않습니다.');
   if(raw.district==='043907'&&seen.has('level|'+p.gradeLevel))
    return blocked('McKinney 같은 학교급 경계가 중첩되어 공식 Finder 확인이 필요합니다.');
   if(raw.district==='043907')seen.add('level|'+p.gradeLevel);
   seen.add(key);
   const grades=typeof p.grades==='string'&&p.grades.length<=40?p.grades.trim():'';
   // Preserve only source-audited 2026–27 Prosper campus identities.
   // School zone evidence remains distinct from residential enrollment.
   const officialProsper=raw.district==='PROSPER'&&
    p.sourceDistrict==='PROSPER'&&p.current===true&&
    p.sourceYearConfirmed===true&&p.sourceVintage==='2026–27'&&
    p.schoolYear==='2026–27'&&
    /^043912[0-9]{3}$/.test(String(p.campusId||''))&&
    /^[0-9]{3}$/.test(String(p.schoolCode||''))&&
    p.campusId==='043912'+p.schoolCode&&matchesProsperCampus(p);
   if(raw.district==='PROSPER'&&!officialProsper)
    return blocked('Prosper 공식 GIS 캠퍼스 번호 또는 학교 코드가 일치하지 않습니다.');
   const yearNote=raw.district==='PISD'?'공식 SchoolFinder 연결 · 원본 GIS 레이어 2025–26':
    raw.district==='LISD'?(p.gradeLevel==='high'?'고등 GIS 2025–26 표기 · 주소 배정 미확인':
     '초·중 GIS 적용 학년도 미확인 · 주소 배정 미확인'):
    raw.district==='043907'?(p.gradeLevel==='elementary'&&p.yearVerified2627===true&&p.verifiedYear==='2026-27'
     ?'초등 GIS 원본 2026–27 확인 · 주소 배정 미인증':
     typeof p.sourceYear==='string'&&/^\d{4}-\d{2}$/.test(p.sourceYear)
      ?'GIS 레이어 학년도 '+p.sourceYear.replace('-','–')+' · 주소 배정 미인증'
      :'GIS 레이어 학년도 미확인 · Finder 운영 연도와 별개'):'';
   candidates.push(Object.freeze({school,level:LEVEL[p.gradeLevel],grades,
    ...(yearNote?{yearNote}:{}),
    // The Finder's own campus number: finds the TEA row, never certifies the campus.
    ...(raw.district==='LISD'&&/^061902[0-9]{3}$/.test(String(p.campusId||''))?{finderCampusId:String(p.campusId)}:{}),
    ...(officialProsper?{campusId:String(p.campusId),schoolCode:String(p.schoolCode)}:{})}));
  }
  const covered=new Set(features.map(f=>f.properties.gradeLevel));
  // Plano High (grades 9–10) and Senior High (grades 11–12) are distinct.
  // A Senior-only polygon cannot silently satisfy missing High coverage.
  const missing=['elementary','middle','high'].filter(level=>!covered.has(level)&&
   !(level==='high'&&raw.district!=='PISD'&&covered.has('senior'))).map(l=>LEVEL[l]);
  if(raw.district==='PISD'&&!covered.has('senior'))missing.push('Senior High');
  const notices=[];
  if(raw.district==='PISD')
   notices.push('Plano: GIS 원본은 2025–26 명칭입니다. 9–10학년 High와 11–12학년 Senior High를 따로 확인하고 Jackson/Coit Rd 분리 진학을 공식 Finder에서 검증하세요.');
  if(raw.district==='LISD')
   notices.push('Lewisville: 고등 GIS 2025–26 표기, 초·중 적용 학년도 미확인. 9학년 및 아파트·호수는 별도의 공식 Find an Apartment에서 확인해야 합니다.');
  // Only source-audited ID-linked Prosper GIS candidate schools can trigger
  // published capacity/registration notices. A zone shape never automatically
  // changes into a school enrollment or a transfer-granted campus.
  const enrollmentAlerts=raw.district==='PROSPER'
   ?candidates.map(c=>capacityAlert(c.campusId)).filter(Boolean):[];
  const capacityNoticeUrl=enrollmentAlerts.length?capacityUrl(official):null;
  const nextYear=raw.district==='PROSPER'?nextYearAlert(candidates.map(c=>c.campusId)):null;
  if(nextYear)enrollmentAlerts.push(nextYear);
  // Frisco's own 2026–27 locator warns that *new* students inside Nelson's
  // attendance zone may be assigned to Wester because Nelson is at capacity.
  // Reference names must never conceal that enrollment-specific exception.
  if(raw.district==='FISD'&&candidates.some(c=>/\bnelson\b/i.test(c.school)))
   notices.push('Frisco ISD 2026–27 예외: Nelson 구역 신규 등록 학생은 Wester Middle School 배정 대상입니다. 기존 재학생·전입 조건은 교육청에 확인하세요.');
  // McKinney official transfer/grandfather decisions affect individual
  // placements even when 2026–27 zoned-campus geometry is current.
  if(raw.district==='043907')
   notices.push('McKinney ISD: 기존 학생의 전학·잔류(grandfathering) 승인에 따라 실제 등록 학교가 경계 후보와 달라질 수 있습니다.');
  const evidence=SOURCE_EVIDENCE[raw.district];
  // Source authority, geometry vintage and official residence assignment
  // are distinct claims. Neither a Finder link nor a polygon grants enrollment.
  const provenance=Object.freeze({
   source:cfg.source,geometryKind:evidence.kind,geometryYear:evidence.year,
   yearBasis:evidence.yearBasis,officialAddressAssignment:'미인증 · 공식 주소별 검색 결과를 수신하지 않음',
   originalPublicationDate:'확인되지 않음'
  });
  return Object.freeze({
   kind:'reference-only',district:raw.district,source:cfg.source,year:cfg.year,
   provenance,
   referenceOnlyFinderVintage:vintageLimited,
   officialUrl:safeUrl,
   candidates:Object.freeze(candidates),
   missing:Object.freeze(missing),
   notices:Object.freeze(notices),
   enrollmentAlerts:Object.freeze(enrollmentAlerts),
   ...(capacityNoticeUrl?{capacityNoticeUrl}:{}),
   warning:vintageLimited
    ?'공식 검색기에 연결된 연도 불확실 GIS 참고 후보입니다. 2026–27 주소별 배정 인증이 아니며 아파트·학년·진학 예외는 공식 Finder에서 확인하세요.'
    :'GIS 위치 참고 후보이며 실제 주소별 배정학교가 아닙니다. 배정·전학·학년·아파트 예외는 공식 Finder에서 확인하세요.'
  });
 }
 function sourceLinks(model){
  return [...(model.capacityNoticeUrl===PROSPER_CLOSED_SOURCE?[[PROSPER_CLOSED_SOURCE,'Prosper ISD 공지 보기 ('+PROSPER_CAPACITY_CHECKED+' 확인)']]:[]),
   ...(model.enrollmentAlerts.some(a=>a.state==='change')?[[PROSPER_NEXT_YEAR_SOURCE,'2027년 가을 변경 발표 보기 ('+PROSPER_CAPACITY_CHECKED+' 확인)']]:[])];
 }
 // The re-enrollment sentence belongs to the capacity limits only.
 const askText=alerts=>alerts.some(a=>a.state!=='change')?CAPACITY_ASK:'계약 전에 학군에 확인하세요.';
 // One warning box for the address panel, the source details and saved homes.
 function alertBox(doc,model){
  const alerts=model?.enrollmentAlerts||[];
  if(!alerts.length)return null;
  const box=doc.createElement('div');
  box.className='enrollment-alerts';
  for(const alert of alerts){
   const item=doc.createElement('div');
   item.className='enrollment-alert '+(alert.state==='closed'?'is-closed':'is-watch');
   const title=doc.createElement('strong');title.textContent=alert.title;
   const text=doc.createElement('p');text.textContent=alert.text;
   item.appendChild(title);item.appendChild(text);box.appendChild(item);
  }
  const ask=doc.createElement('p');
  ask.className='enrollment-ask';ask.textContent=askText(alerts);box.appendChild(ask);
  for(const [url,label] of sourceLinks(model)){
   const link=doc.createElement('a');
   link.className='enrollment-source';link.textContent=label;
   link.setAttribute('href',url);
   link.setAttribute('target','_blank');link.setAttribute('rel','noopener noreferrer');
   box.appendChild(link);
  }
  return box;
 }
 // Same box as text for renderers that build a card as one HTML string.
 function alertHtml(model,escape){
  const alerts=model?.enrollmentAlerts||[];
  if(!alerts.length)return '';
  return '<div class="enrollment-alerts">'+alerts.map(a=>
   '<div class="enrollment-alert '+(a.state==='closed'?'is-closed':'is-watch')+'"><strong>'+escape(a.title)+'</strong><p>'+escape(a.text)+'</p></div>').join('')+'<p class="enrollment-ask">'+escape(askText(alerts))+'</p>'+
   sourceLinks(model).map(([url,label])=>'<a class="enrollment-source" href="'+escape(url)+'" target="_blank" rel="noopener noreferrer">'+escape(label)+'</a>').join('')+'</div>';
 }
 function render(target,model){
  if(!target||typeof target.replaceChildren!=='function')return false;
  const doc=target.ownerDocument;
  target.replaceChildren();
  function node(tag,cls,content){
   const el=doc.createElement(tag);
   if(cls)el.className=cls;
   if(content!=null)el.textContent=String(content);
   return el;
  }
  const wrap=node('section','school-reference-preview');
  wrap.setAttribute('role','region');
  wrap.setAttribute('aria-label','신뢰도 미인증 학교별 GIS 참고 후보');
  if(model?.kind!=='reference-only'){
   wrap.appendChild(node('p','school-reference-warning',model?.reason||'참고 자료가 없습니다. 공식 Finder에서 확인하세요.'));
   target.appendChild(wrap);return false;
  }
  wrap.appendChild(node('strong','school-reference-warning','GIS 참고 후보 · 실제 배정 미인증'));
  const prov=model.provenance;
  const evidence=node('div','school-reference-provenance');
  evidence.setAttribute('aria-label','GIS 출처 및 학교 배정 검증 상태');
  for(const [label,value] of [
   ['GIS 출처',prov?.source||model.source],
   ['경계 유형',prov?.geometryKind||'자료 확인 필요'],
   ['GIS 기준 연도',prov?.geometryYear||'미확인'],
   ['연도 해석',prov?.yearBasis||'자료 확인 필요'],
   ['최초 게시일',prov?.originalPublicationDate||'확인되지 않음'],
   ['주소 공식 배정',prov?.officialAddressAssignment||'미인증']
  ])evidence.appendChild(node('p','school-reference-source',label+' · '+value));
  wrap.appendChild(evidence);
  const list=node('ul','school-reference-list');
  for(const candidate of model.candidates){
   const item=node('li','',candidate.level+' · '+candidate.school+(candidate.grades?' ('+candidate.grades+')':''));
   // Keep the campus-specific source-year warning visible beside each candidate.
   if(candidate.yearNote)item.appendChild(node('small','school-reference-vintage',' · '+candidate.yearNote));
   list.appendChild(item);
  }
  wrap.appendChild(list);
  const alerts=alertBox(doc,model);
  if(alerts)wrap.appendChild(alerts);
  if(model.missing.length)wrap.appendChild(node('p','school-reference-warning','표시 불완전: '+model.missing.join('·')+' 자료 미확인'));
  for(const note of model.notices||[])wrap.appendChild(node('p','school-reference-warning',note));
  wrap.appendChild(node('p','school-reference-warning',model.warning));
  const link=node('a','cardlink','공식 학교배정 확인하기');
  link.setAttribute('href',model.officialUrl);
  link.setAttribute('target','_blank');
  link.setAttribute('rel','noopener noreferrer');
  wrap.appendChild(link);
  target.appendChild(wrap);return true;
 }
 return Object.freeze({plan,render,alertBox,alertHtml});
});
