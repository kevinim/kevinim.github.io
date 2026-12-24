
'use strict';
// Prosper, Allen, McKinney, Flower Mound and Lewisville come first in every ZIP list and frame the first map.
const START_ZIPS=['75078','75013','75002','75069','75070','75071','75072','75022','75028','75067','75057','75077'];
const DATA=[
{z:'75078',name:'Prosper',pop:53011,korean:1.0,indian:11.2,chinese:3.1,vietnamese:.7,filipino:1.0,kids:33.1,childHH:62.0,income:196564,age:36.6,ll:[33.237,-96.789]},
{z:'75013',name:'West Allen',pop:49796,korean:4.6,indian:12.1,chinese:7.1,vietnamese:2.9,filipino:.5,kids:24.9,childHH:41.5,income:146891,age:38.9,ll:[33.108,-96.689]},
{z:'75002',name:'East Allen',pop:75057,korean:0.7,indian:5.3,chinese:3.4,vietnamese:1.3,filipino:1.1,kids:25.8,childHH:42.4,income:137037,age:39.5,ll:[33.090,-96.609]},
{z:'75069',name:'East McKinney',pop:40032,korean:0.6,indian:0.9,chinese:1,vietnamese:0.3,filipino:0.5,kids:21.5,childHH:27.3,income:85327,age:38.9,ll:[33.178,-96.590]},
{z:'75070',name:'South McKinney',pop:64078,korean:1.5,indian:12.6,chinese:2.6,vietnamese:1.4,filipino:1.5,kids:25.4,childHH:39.3,income:112352,age:35.6,ll:[33.172,-96.695]},
{z:'75071',name:'North McKinney',pop:72964,korean:1.7,indian:5,chinese:1.6,vietnamese:1.3,filipino:1.8,kids:26.8,childHH:43.5,income:132447,age:37.5,ll:[33.246,-96.631]},
{z:'75072',name:'West McKinney',pop:55087,korean:0.6,indian:7.6,chinese:1.9,vietnamese:0.7,filipino:1.6,kids:28,childHH:47.6,income:165682,age:39.6,ll:[33.186,-96.704]},
{z:'75022',name:'West Flower Mound',pop:26090,korean:3.5,indian:10.7,chinese:2.3,vietnamese:0.5,filipino:1.1,kids:25.6,childHH:40.3,income:177357,age:44.2,ll:[33.035,-97.125]},
{z:'75028',name:'East Flower Mound',pop:49094,korean:1.5,indian:6.7,chinese:1.6,vietnamese:1.1,filipino:0.8,kids:23.8,childHH:37.2,income:149436,age:43.5,ll:[33.033,-97.060]},
{z:'75067',name:'South Lewisville',pop:66913,korean:2.7,indian:2.5,chinese:2.1,vietnamese:0.8,filipino:0.8,kids:22.5,childHH:30.9,income:78752,age:35.2,ll:[33.014,-97.000]},
{z:'75057',name:'East Lewisville',pop:17958,korean:1.1,indian:0.8,chinese:0.5,vietnamese:0.5,filipino:0.3,kids:25.9,childHH:32.6,income:82803,age:32.4,ll:[33.051,-96.975]},
{z:'75077',name:'Highland Village',pop:42950,korean:1.1,indian:2.3,chinese:2.9,vietnamese:1.1,filipino:1.4,kids:22.8,childHH:36.1,income:127211,age:40.5,ll:[33.081,-97.061]},
{z:'75093',name:'West Plano',pop:47954,korean:1.1,indian:8.3,chinese:5.7,vietnamese:.7,filipino:1.6,kids:19.4,childHH:28.3,income:124563,age:43.3,ll:[33.019,-96.815]},
{z:'75024',name:'NW Plano',pop:45652,korean:1.9,indian:27.8,chinese:5.6,vietnamese:1.5,filipino:.9,kids:21,childHH:32.7,income:117088,age:38.2,ll:[33.078,-96.825]},
{z:'75025',name:'North Plano',pop:53202,korean:1.4,indian:22.3,chinese:7.8,vietnamese:2.3,filipino:1.1,kids:23.9,childHH:42.1,income:143260,age:41.1,ll:[33.095,-96.745]},
{z:'75035',name:'East Frisco',pop:89682,korean:1.9,indian:27.7,chinese:3.5,vietnamese:1.4,filipino:1.4,kids:29.5,childHH:56.3,income:166590,age:38.7,ll:[33.155,-96.752]},
{z:'75034',name:'West Frisco',pop:53818,korean:2.3,indian:12.2,chinese:2.2,vietnamese:.8,filipino:1.2,kids:20.3,childHH:30.1,income:111122,age:35.9,ll:[33.113,-96.86]},
{z:'75036',name:'SW Frisco',pop:33496,korean:2.0,indian:21.5,chinese:2.7,vietnamese:1.2,filipino:.9,kids:25.7,childHH:43.5,income:151645,age:41.9,ll:[33.103,-96.912]},
{z:'75033',name:'North Frisco',pop:52795,korean:1.3,indian:10.2,chinese:1.9,vietnamese:1.1,filipino:1.1,kids:31.8,childHH:58.2,income:174762,age:36.5,ll:[33.185,-96.834]},
{z:'75056',name:'The Colony',pop:69628,korean:3.8,indian:7.4,chinese:1.8,vietnamese:2.5,filipino:1.0,kids:20.4,childHH:30.7,income:119682,age:37.4,ll:[33.089,-96.887]},
{z:'75010',name:'Carrollton North',pop:33326,korean:7.5,indian:7.7,chinese:2.6,vietnamese:3.1,filipino:1.7,kids:20.5,childHH:31.6,income:107317,age:38.4,ll:[33.045,-96.918]}
];
const OFFICIAL=Object.fromEntries(Object.entries(DISTRICT_REGISTRY).map(([k,v])=>[k,v.official]));
const schoolZoneCache=new WeakMap();
function schoolSourceReady(district){
 const source=typeof districtZoneKey==='function'?districtZoneKey(district):district;
 const progress=state.sourceStatus?.[source];
 return progress?progress.polygon!=='loading':state.zoneReady;
}
function schoolDisplayMode(s){
 const features=(state.zoneData[districtZoneKey(s.district)]||[]).filter(f=>f.properties?.gradeLevel===s.type);
 const verified=features.length>0&&features.every(f=>f.properties.yearVerified2627===true&&f.properties.verifiedYear==='2026-27');
 return districtZoneDisplay(s.district,state.liveFinder,s.type,{verifiedYear:verified?'2026-27':null});
}
function schoolZoneInfo(s){
 const source=window.SchoolBoundaryMatch.boundarySchoolSource(s.district);
 const shapes=state.zoneData[source]||[],failed=!!state.zoneLoadErrors[source],sourceReady=schoolSourceReady(s.district);
 const mode=schoolDisplayMode(s);
 const districtRecord=districtInfo(s.district),officialUrl=window.TrustedLinkPolicy?.official(OFFICIAL[s.district])||null;
 const officialKind=districtRecord?.lookupKind||'address-search',officialNote=districtRecord?.officialNote||null;
 const prev=schoolZoneCache.get(s);
 if(prev?.shapes===shapes&&prev.ready===sourceReady&&prev.failed===failed&&prev.mode===mode&&prev.officialUrl===officialUrl)return prev.value;
 const match=window.SchoolBoundaryMatch.findSchoolBoundary(s,shapes,(name,district)=>scoreRecord(name,district));
 const status=window.SchoolZoneUI.classify({matchStatus:match.status,sourceReady,sourceFailed:failed,displayMode:mode,officialUrl,officialKind,schoolType:s.type});
 const sourceVintage=[...new Set((match.features||[]).map(f=>f.properties?.sourceVintage).filter(Boolean))].join(', ');
 const value={...status,officialUrl,officialKind,officialNote,match,sourceVintage};
 schoolZoneCache.set(s,{shapes,ready:sourceReady,failed,mode,officialUrl,value});
 return value;
}
function schoolZoneLinkLabel(kind){
 return kind==='choice-process'?'학군 학교 선택·신청 안내':kind==='official-map'?'학군 공식 배정 지도':kind==='official-inquiry'?'학군 공식 배정 지도·문의':kind==='finder-guidance'?'학군 공식 배정 조회 안내':'학군 공식 주소 검색기';
}
function renderSchoolZoneMapHint(s,zone){
 const banner=el('schoolZoneMapHint');if(!banner)return;
 banner.replaceChildren();
 if(!s||!zone||['current','finder','historical'].includes(zone.kind)){banner.hidden=true;return;}
 banner.hidden=false;
 const title=document.createElement('strong');title.textContent=s.name+' — '+zone.label;banner.appendChild(title);
 const detail=document.createElement('p');detail.textContent=zone.explanation+' 학교 위치 마커는 배정 범위가 아닙니다.';banner.appendChild(detail);
 if(zone.officialUrl){
  const link=document.createElement('a');
  if(window.TrustedLinkPolicy.setOfficialAnchor(link,zone.officialUrl)){
   link.textContent=schoolZoneLinkLabel(zone.officialKind)+' 열기';banner.appendChild(link);
  }
 }
 if(zone.officialNote){const note=document.createElement('p');note.className='school-zone-note';note.textContent=zone.officialNote;banner.appendChild(note);}
}

const PROSPER_MAPS={elementary:'https://aptg.co/vgDpkm',middle:'https://aptg.co/ty_VGv',high:'https://aptg.co/hmz4Ps'};
const FISD_MAPS={elementary:'https://www.friscoisd.org/docs/default-source/attendance-zones/2026-27/2026-27-elementary-school.pdf?sfvrsn=692050e1_3',middle:'https://sf1.friscoisd.org/docs/default-source/attendance-zones/2026-27/2026-27-middle-school.pdf?sfvrsn=4e66667_3',high:'https://www.friscoisd.org/docs/default-source/attendance-zones/2026-27/2026-27-high-school.pdf?sfvrsn=1bf3f52f_3'};
const RATINGS={}; // School-level numeric ratings are not yet verified against TEA.
const FALLBACK_SCHOOLS=[
{name:'Wakeland High School',type:'high',district:'FISD',address:'10700 Legacy Dr, Frisco TX 75034'},
{name:'Reedy High School',type:'high',district:'FISD',address:'3003 Stonebrook Pkwy, Frisco TX 75034'},
{name:'Centennial High School',type:'high',district:'FISD',address:'6901 Coit Rd, Frisco TX 75035'},
{name:'Independence High School',type:'high',district:'FISD',address:'10555 Independence Pkwy, Frisco TX 75035'},
{name:'Liberty High School',type:'high',district:'FISD',address:'15250 Rolater Rd, Frisco TX 75035'},
{name:'Lebanon Trail High School',type:'high',district:'FISD',address:'5151 Ohio Dr, Frisco TX 75035'},
{name:'Lawler Middle School',type:'middle',district:'FISD'},
{name:'Nelson Middle School',type:'middle',district:'FISD'},
{name:'Talley Elementary School',type:'elementary',district:'FISD'},
{name:'McSpedden Elementary School',type:'elementary',district:'FISD'},
{name:'Plano West Senior High School',type:'high',district:'PISD'},
{name:'Plano Senior High School',type:'high',district:'PISD'},
{name:'Plano East Senior High School',type:'high',district:'PISD'},
{name:'Rice Middle School',type:'middle',district:'PISD'},
{name:'Robinson Middle School',type:'middle',district:'PISD'},
{name:'Jasper High School',type:'high',district:'PISD'},
{name:'Curtis Middle School',type:'middle',district:'AISD'},
{name:'Ereckson Middle School',type:'middle',district:'AISD'},
{name:'Allen High School',type:'high',district:'AISD'}
];
let state={zoneData:{},zoneReady:false,zoneLoadErrors:{},showHistoric:true,showOldZones:true,liveFinder:{},ratings:[],ratingFilter:'all',zip:START_ZIPS[0],metric:'korean',level:'all',showZip:true,showSchools:true,allen:false,schools:[],selectedSchool:null,dest:null,times:{},schoolQuery:'',polys:{},uploaded:null,boundaries:[],initDone:false};
const el=id=>document.getElementById(id),fmt=v=>v==null?'미공개':Number(v).toLocaleString('en-US'),money=v=>v==null?'미공개':v===250001?'$250,000 이상':'$'+fmt(v),pct=v=>v==null?'미공개':v.toFixed(1)+'%',escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function toast(s){let e=el('toast');e.textContent=s;e.style.display='block';clearTimeout(toast.t);toast.t=setTimeout(()=>e.style.display='none',4000)}
let outsideData=null,isochroneData=null,isochroneLayer=null,countyData=null;
state.heatScope='adjacent';
let map=null,zipGroup,schoolGroup,schoolFocusGroup,zoneGroup,homeZoneGroup,routeGroup,targetMarker,zipMarkers,areaLabels,placeNames={},baseTiles=null,baseErrors=0,activeBase='osm',boundarySeq=0,baseMapGeneration=0;const col={elementary:'#315bd3',middle:'#078b7d',high:'#c08038'};
function ratingKey(n){return n.toLowerCase().replace(/\b(school|h s|h s\.|h\.s\.|el|ms|high school|middle school|elementary school)\b/g,s=>s.includes('high')||s==='h s'||s==='h.s.'?'high':s==='ms'?'middle':s==='el'?'elementary':'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
function canonical(n){return String(n||'').toLowerCase().replace(/\bh\.?\s*s\.?\b/g,'high').replace(/\bm\.?\s*s\.?\b/g,'middle').replace(/\bsr\.?\b/g,'senior').replace(/\b(?:elem|el)\b/g,'elementary').replace(/\bschool\b/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ')}
function scoreRecord(n,district=''){const key=district+'|'+canonical(n);const matches=state.ratingIndex?.get(key);return matches?.length===1?matches[0]:null}
function score(n,district=''){return scoreRecord(n,district)?.score??null}
function schoolPassesRatingFilter(s){
 const filter=state.ratingFilter;
 if(filter==='all')return true;
 const record=scoreRecord(s.name,s.district);
 if(filter==='rated')return record?.score!=null;
 if(filter==='unrated')return record?.rating==='Not Rated';
 if(filter==='unlinked')return !record;
 // Threshold shortcuts use official TEA letter grades, never numeric scores.
 if(filter==='B_PLUS')return ['A','B'].includes(record?.rating);
 if(filter==='C_PLUS')return ['A','B','C'].includes(record?.rating);
 return ['A','B','C','D','F'].includes(filter)&&record?.rating===filter;
}
function clearSelectedSchoolIfFiltered(){
 if(!state.selectedSchool)return;
 if((state.level!=='all'&&state.selectedSchool.type!==state.level)
    ||!schoolPassesRatingFilter(state.selectedSchool)){
  state.selectedSchool=null;
  schoolFocusGroup?.clearLayers();
  drawDetail();drawBoundary();
  // Grade/rating changes must clear address-first card selection as well.
  updateSelectedSchoolList();
 }
}
function ratingText(r,campus=null){if(!r)return missingRatingInfo(campus,null,state.ratings?.length>0).label;if(r.rating==='Not Rated'){const p=r.prior2025;return '2026 미평가'+(unratedExplanation(r)?' · '+unratedExplanation(r):'')+(p?` · 2025 ${p.rating} ${p.score}${p.paired?' (학군 연계)':''}`:'')}return (r.score===null?`${r.rating} · 점수 미공개`:`${r.rating} · ${r.score}`)+(r.paired2026?' (연계 평가)':'')}
function scoreSource(n,district=''){return scoreRecord(n,district)?.official||'https://txschools.gov/'}
function getZip(){return DATA.find(x=>x.z===state.zip)}
function niceMetric(v,k=state.metric){return k==='income'?money(v):pct(v)}
function metricLabel(k){return ({korean:'한국계',indian:'인도계',chinese:'중국계',vietnamese:'베트남계',white:'비히스패닉 백인',black:'비히스패닉 흑인',asian:'비히스패닉 아시아계',hispanic:'히스패닉',multiracial:'비히스패닉 복수 인종',kids:'18세 미만',childHH:'미성년자 동거 가구',income:'중위 가구 소득'})[k]}
function scopedZips(){
 if(state.heatScope==='all'||!countyData)return DATA;
 const primary=countyData.zipCounty[state.zip], info=countyData.counties[primary];
 if(!primary||!info)return [];
 const allowed=new Set([primary,...(state.heatScope==='adjacent'?info.neighbors:[])]);
 return DATA.filter(d=>allowed.has(countyData.zipCounty[d.z]));
}
const placeKorean={'Denison':'데니슨','Gunter':'건터','Sherman':'셔먼','Bailey':'베일리','Bells':'벨스','Bonham':'본햄','Howe':'하우','Tom Bean':'톰 빈','Trenton':'트렌턴','Collinsville':'콜린스빌','Southmayd':'사우스메이드','Ector':'엑터','Gainesville':'게인즈빌','Addison':'애디슨','Allen':'앨런','Alvarado':'앨버라도','Alvord':'앨버드','Anna':'애나','Argyle':'아가일','Arlington':'알링턴','Balch Springs':'발치 스프링스','Bardwell':'바드웰','Bedford':'베드퍼드','Blooming Grove':'블루밍 그로브','Blue Ridge':'블루 리지','Briar':'브라이어','Bridgeport':'브리지포트','Burleson':'벌리슨','Caddo Mills':'캐도 밀스','Campbell':'캠벨','Carrollton':'캐럴턴','Carter':'카터','Cedar Hill':'시더 힐','Celeste':'셀레스트','Celina':'셀라이나','Chico':'치코','Cleburne':'클리번','Colleyville':'콜리빌','Commerce':'커머스','Coppell':'코펠','Crandall':'크랜들','Cresson':'크레슨','Cross Roads':'크로스 로즈','Cumby':'컴비','Dallas':'댈러스','DeSoto':'드소토','Decatur':'디케이터','Dennis':'데니스','Denton':'덴턴','Duncanville':'던컨빌','Elmo':'엘모','Ennis':'에니스','Euless':'율리스','Farmers Branch':'파머스 브랜치','Farmersville':'파머스빌','Fate':'페이트','Ferris':'페리스','Flower Mound':'플라워 마운드','Forney':'포니','Fort Worth':'포트워스','Frisco':'프리스코','Frost':'프로스트','Garland':'갈랜드','Garner':'가너','Godley':'고들리','Grand Prairie':'그랜드 프레리','Grandview':'그랜드뷰','Grapevine':'그레이프바인','Greenville':'그린빌','Gun Barrel City':'건 배럴 시티','Haltom City':'할텀 시티','Hickory Creek':'히커리 크리크','Highland Park':'하이랜드 파크','Highland Village':'하이랜드 빌리지','Hurst':'허스트','Hutchins':'허친스','Irving':'어빙','Italy':'이탈리','Jacksboro':'잭스버로','Josephine':'조세핀','Joshua':'조슈아','Kaufman':'코프먼','Keene':'킨','Keller':'켈러','Kennedale':'케네데일','Krum':'크럼','Ladonia':'라도니아','Lancaster':'랭커스터','Lavon':'러본','Leonard':'레너드','Lewisville':'루이스빌','Little Elm':'리틀 엘름','Lone Oak':'론 오크','Lucas':'루커스','Mabank':'메이번크','Mansfield':'맨스필드','Maypearl':'메이펄','McKinney':'매키니','McLendon-Chisholm':'매클렌던 치좀','Melissa':'멜리사','Mesquite':'메스키트','Midlothian':'미들로디언','Milford':'밀퍼드','Millsap':'밀샙','Mineral Wells':'미네랄 웰스','Murphy':'머피','Myrtle Springs':'머틀 스프링스','Nevada':'너베이다','New Fairview':'뉴 페어뷰','North Richland Hills':'노스 리치랜드 힐스','Northlake':'노스레이크','Palmer':'파머','Paradise':'패러다이스','Pecan Acres':'피칸 에이커스','Pecan Gap':'피칸 갭','Pecan Plantation':'피칸 플랜테이션','Perrin':'페린','Pilot Point':'파일럿 포인트','Plano':'플레이노','Ponder':'폰더','Princeton':'프린스턴','Prosper':'프로스퍼','Red Oak':'레드 오크','Richardson':'리처드슨','Rio Vista':'리오 비스타','Rockwall':'록월','Rosser':'로서','Rowlett':'라울렛','Royse City':'로이스 시티','Sachse':'색시','Sanger':'생어','Scurry':'스커리','Seagoville':'시고빌','Southlake':'사우스레이크','Sunnyvale':'서니베일','Sunset':'선셋','Terrell':'테럴','The Colony':'더 콜로니','Tool':'툴','Valley View':'밸리 뷰','Van Alstyne':'밴 앨스타인','Venus':'비너스','Watauga':'와토가','Waxahachie':'왁사해치','Weatherford':'웨더퍼드','West Tawakoni':'웨스트 타와코니','Whitewright':'화이트라이트','Wilmer':'윌머','Wolfe City':'울프 시티','Wylie':'와일리'};
const countyKorean={'Dallas':'댈러스','Collin':'콜린','Denton':'덴턴','Grayson':'그레이슨','Rockwall':'록월','Tarrant':'태런트','Ellis':'엘리스','Kaufman':'코프먼','Hunt':'헌트','Van Zandt':'밴 잰트','Henderson':'헨더슨','Fannin':'패닌','Hopkins':'홉킨스','Delta':'델타','Parker':'파커','Johnson':'존슨','Wise':'와이즈','Hood':'후드','Palo Pinto':'팔로 핀토','Somervell':'서머벨','Cooke':'쿡','Montague':'몬태규','Jack':'잭','Navarro':'나바로'};
function countyName(name){if(el('countyLanguage').value==='en')return name;const key=name.replace(/ County$/,'');return countyKorean[key]?countyKorean[key]+' 카운티':name}
function displayPlace(name){
 if(el('countyLanguage').value==='en')return name;
 if(name.endsWith(' County'))return countyName(name);
 const direct=placeKorean[name];if(direct)return direct;
 const directions={'North':'북부','South':'남부','East':'동부','West':'서부','NW':'북서부','SW':'남서부','NE':'북동부','SE':'남동부'};
 const prefix=name.match(/^(North|South|East|West|NW|SW|NE|SE) (.+)$/);
 if(prefix&&placeKorean[prefix[2]])return placeKorean[prefix[2]]+' '+directions[prefix[1]];
 const suffix=name.match(/^(.+) (North|South|East|West)$/);
 if(suffix&&placeKorean[suffix[1]])return placeKorean[suffix[1]]+' '+directions[suffix[2]];
 return name;
}
function updatePlaceOptions(){for(const option of el('zipSelect').options){const d=DATA.find(x=>x.z===option.value);if(d)option.textContent=d.z+' · '+displayPlace(d.name)}}
function scopeDescription(){if(state.heatScope==='all')return '전체 지도 지역';if(!countyData)return '카운티 자료 로딩 중 · 전체 기준';const c=countyData.counties[countyData.zipCounty[state.zip]];if(!c)return '대표 카운티 미확인';return countyName(c.name)+(state.heatScope==='adjacent'?' 및 인접 카운티':'')}
function metricRange(scoped=scopedZips()){const a=scoped.map(d=>d[state.metric]).filter(Number.isFinite);return a.length?[Math.min(...a),Math.max(...a)]:[null,null]}
function shade(v,range=metricRange()){if(!Number.isFinite(v))return '#b8c2cc';const [mn,mx]=range;if(mn===null)return '#b8c2cc';const t=mx===mn?.5:Math.max(0,Math.min(1,(v-mn)/(mx-mn)));const lo=[247,251,255],hi=[8,81,156];return '#'+lo.map((n,i)=>Math.round(n+(hi[i]-n)*t).toString(16).padStart(2,'0')).join('')}
function drawHeatLegend(){const [min,max]=metricRange(),box=el('heatLegend');if(!box)return;if(state.withinHour){box.innerHTML='<b>통근 지도 · 직접 경로 확인</b><div>빨간 점선: 60분 도달선 · Valhalla/OSM</div><div class="heat-values"><span>파란색: 60분 이내</span><span>흰색: 60분 초과</span><span>회색: 미확인</span></div><div>2026-11-04 도로망 기반 추정 · 교통량 미반영 · 파란 ZIP은 대표점 기준, ZIP 일부만 도달선에 포함될 수 있음</div>';return;}box.innerHTML='<b>'+escape(metricLabel(state.metric))+'</b> · ZIP별 비교 <span style="color:#667892">(회색: 자료 없음)</span><div class="heat-scale" aria-hidden="true"></div><div class="heat-values"><span>낮음 '+(min===null?'미공개':niceMetric(min))+'</span><span>높음 '+(max===null?'미공개':niceMetric(max))+'</span></div><div>2020–2024 ACS 추정치 · '+escape(scopeDescription())+' · '+scopedZips().filter(d=>Number.isFinite(d[state.metric])).length+'개 ZIP 기준 · 범위 밖은 옅은 회색</div>'}

let schoolListSearchTimer=null;
function init(){DATA.forEach(d=>{let o=document.createElement('option');o.value=d.z;o.textContent=`${d.z} · ${d.name}`;el('zipSelect').appendChild(o)});el('zipSelect').value=state.zip;el('zipSelect').onchange=e=>selectZip(e.target.value);el('metric').onchange=e=>{state.metric=e.target.value;drawZip();drawDetail()};el('heatScope').value=state.heatScope;el('heatScope').onchange=e=>{state.heatScope=e.target.value;drawZip()};el('schoolScope').onchange=()=>drawList();el('countyLanguage').onchange=()=>{updatePlaceOptions();renderData();drawZip();drawCommute();window.refreshCandidateComparisons?.()};el('compareTable').querySelector('thead').onclick=e=>{const b=e.target.closest('button[data-sort]');if(!b)return;const k=b.dataset.sort;tableSort.dir=tableSort.key===k?-tableSort.dir:1;tableSort.key=k;drawTable()};el('compareTable').querySelector('tbody').onclick=e=>{const tr=e.target.closest('tr[data-z]');if(tr&&e.currentTarget.contains(tr))selectZip(tr.dataset.z)};el('ratingFilter').onchange=e=>{
 state.ratingFilter=e.target.value;
 for(const btn of document.querySelectorAll('#schoolGradeQuick button[data-grade]')){
  const on=btn.dataset.grade===state.ratingFilter;
  btn.classList.toggle('active',on);
  btn.setAttribute('aria-pressed',String(on));
 }
 clearSelectedSchoolIfFiltered();drawSchools();drawList();
};
el('schoolGradeQuick').onclick=e=>{
 const btn=e.target.closest('button[data-grade]');
 if(!btn)return;
 el('ratingFilter').value=btn.dataset.grade;
 el('ratingFilter').dispatchEvent(new Event('change',{bubbles:true}));
};el('zipOverlay').onchange=e=>{state.showZip=e.target.checked;drawZip()};el('oneHourOverlay').onchange=e=>{state.withinHour=e.target.checked;drawZip();drawIsochrone();if(state.withinHour&&isochroneLayer)map.fitBounds(isochroneLayer.getBounds(),{padding:[20,20]})};el('schoolOverlay').onchange=e=>{state.showSchools=e.target.checked;drawSchools()};
// Map-level hazard chips: one tap shows that FEMA hazard; tapping the active
// chip turns it off. Detailed settings stay in the collapsed side panel.
const hazardChips=[...document.querySelectorAll('#hazardMapQuickToggle .hazard-chip')];
const updateHazardShortcut=()=>{
 const on=el('femaHazardEnabled').checked,type=el('femaHazardType').value;
 for(const b of hazardChips)b.setAttribute('aria-pressed',String(on&&b.dataset.hazard===type));
};
for(const b of hazardChips)b.onclick=()=>{
 const toggle=el('femaHazardEnabled'),type=el('femaHazardType');
 const turnOff=toggle.checked&&type.value===b.dataset.hazard;
 if(type.value!==b.dataset.hazard){type.value=b.dataset.hazard;type.dispatchEvent(new Event('change',{bubbles:true}))}
 if(toggle.checked===turnOff){toggle.checked=!turnOff;toggle.dispatchEvent(new Event('change',{bubbles:true}))}
 updateHazardShortcut();
};
for(const id of ['femaHazardEnabled','femaHazardType','nfhlEnabled','txwrapWHPEnabled']){
 el(id).addEventListener('change',()=>queueMicrotask(updateHazardShortcut));
}
updateHazardShortcut();el('historicOverlay').onchange=e=>{state.showHistoric=e.target.checked;drawBoundary();drawHomeAssignmentMap()};el('referenceBoundaryOverlay').onchange=e=>{state.showOldZones=e.target.checked;drawBoundary();drawHomeAssignmentMap()};el('levels').onclick=e=>{const b=e.target.closest('button');if(!b)return;state.level=b.dataset.v;[...el('levels').children].forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b))});clearSelectedSchoolIfFiltered();drawSchools();drawList()};el('schoolSearch').oninput=e=>{state.schoolQuery=e.target.value.toLowerCase();clearTimeout(schoolListSearchTimer);schoolListSearchTimer=setTimeout(drawList,140)};el('schoolSearchClear').onclick=()=>{clearTimeout(schoolListSearchTimer);el('schoolSearch').value='';state.schoolQuery='';drawList()};el('schoolList').addEventListener('click',event=>{const button=event.target?.closest?.('button.school[data-sid]');if(!button||!el('schoolList').contains(button))return;const idx=Number(button.dataset.sid);if(Number.isInteger(idx)&&state.schools[idx])schoolClicked(state.schools[idx],true)});el('calcCommute').onclick=calcCommute;el('destination').onkeydown=e=>{if(e.isComposing||e.keyCode===229)return;if(e.key==='Enter'&&!e.defaultPrevented&&el('destinationSuggestions')?.hidden!==false)calcCommute()};el('destination').oninput=()=>{invalidateZipCommute();el('officeSelect').value=(window.WorkplaceDestinations?.findByAddress(el('destination').value)?.id&&('saved:'+window.WorkplaceDestinations.findByAddress(el('destination').value).id))||Object.keys(OFFICES).find(k=>OFFICES[k].toLowerCase()===el('destination').value.trim().toLowerCase())||'custom';state.times={};state.dest=null;drawCommute();if(routeGroup)routeGroup.clearLayers();if(map&&targetMarker){map.removeLayer(targetMarker);targetMarker=null}showSavedCommute();if(typeof refreshHomeOffice==='function')refreshHomeOffice()};el('officeSelect').onchange=e=>{el('destination').value=OFFICES[e.target.value]||window.WorkplaceDestinations?.addressForChoice(e.target.value)||'';el('destination').oninput();if(e.target.value==='custom')el('destination').focus()};el('baseMap').onchange=e=>setBaseMap(e.target.value);
loadSavedCommute();renderData();drawList();if(window.L){map=L.map('map',{zoomControl:true,preferCanvas:true,zoomAnimation:false}).setView([33.18,-96.7],10);setBaseMap(el('baseMap')?.querySelector('option[value="liberty"]')?'liberty':'osm');zipGroup=L.featureGroup().addTo(map);schoolGroup=L.featureGroup().addTo(map);zoneGroup=L.featureGroup().addTo(map);homeZoneGroup=L.featureGroup().addTo(map);routeGroup=L.featureGroup().addTo(map);zipMarkers=L.featureGroup().addTo(map);areaLabels=L.layerGroup().addTo(map);schoolFocusGroup=L.featureGroup().addTo(map);window.createFemaHazardOverlay?.(map,document);window.healthcareOverlayController=window.initHealthcareMap?.(map,document);window.winterOverlayController=window.initWinterHazardMap?.(map,document);window.createNFHLFloodOverlay?.(map,document);window.createTxWrapWHPOverlay?.(map,document);window.createNoaaStormHistory?.(document);window.createCrimeCityMap?.(map,document);map.on('movestart',claimMapViewport);map.on('moveend',()=>{drawSchools();drawAreaLabels()});if(window.ResizeObserver)new ResizeObserver(()=>{const before=map.getSize(),after=syncMapSize();if(before.x!==after.x||before.y!==after.y)requestAnimationFrame(()=>{drawSchools();drawAreaLabels()})}).observe(map.getContainer());fetch('./county-scopes.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(data=>{countyData=data;drawZip();drawList()}).catch(e=>{console.error('카운티 비교자료 오류:',e);el('heatScope').value='all';state.heatScope='all';el('heatScope').disabled=true;el('heatScopeStatus').textContent='카운티 자료를 불러오지 못해 전체 범위로 비교합니다. 새로고침해 주세요.';drawZip()});fetch('./data/dfw-mena-ancestry-2024.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(obj=>{menaData=obj;drawDetail()}).catch(e=>console.error('중동·아랍계 조상 자료 오류:',e));fetch('./dfw-race-2024.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(obj=>{for(const d of DATA)Object.assign(d,obj.data[d.z]||{});drawZip();drawDetail();window.refreshCandidateComparisons?.()}).catch(e=>{console.error('인구 구성 자료 오류:',e);el('mapLoadStatus').textContent='인구 구성 자료를 불러오지 못했습니다. 새로고침해 주세요.'});fetch('./zcta-place-names.json').then(r=>{if(!r.ok)throw Error('HTTP '+r.status);return r.json()}).then(data=>{placeNames=data;for(const d of DATA)if(d.name.endsWith(' County')&&data[d.z])d.name=data[d.z];updatePlaceOptions();renderData();drawAreaLabels()}).catch(e=>console.error('지역명 자료를 불러오지 못했습니다:',e));loadZipShapes();Promise.all([loadBoundaryData(),loadSchools().then(loadRatings).then(loadExtra2026SchoolLocations)]).then(()=>{addFriscoBoundarySchools();addProsperCurrentSchools();window.schoolBoundaryAuditReady=true;renderSchoolBoundaryCoverageAudit()});setTimeout(()=>map.invalidateSize(),250)}else{el('map').innerHTML='<div style="padding:30px;color:#53647a">미리보기 또는 브라우저에서 지도 라이브러리 로딩에 실패했습니다. GitHub Pages 정식 주소를 이용하거나 브라우저 연결을 확인하세요. 아래 인구 비교표와 기본 학교 목록은 사용할 수 있습니다.</div>';el('mapLoadStatus').textContent='Leaflet 지도를 로드하지 못했습니다.';state.schools=FALLBACK_SCHOOLS.filter(s=>!isRetiredCampus(s));drawList();}}

function setBaseMap(choice, fallbackFrom=null){
 if(!map)return;
 const generation=++baseMapGeneration;
 const sources={
   osm:{name:'OpenStreetMap',url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',opts:{attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',maxZoom:19}},
   esri:{name:'Esri Streets',url:'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',opts:{attribution:'Tiles &copy; Esri',maxZoom:18}}
 };
 const liberty=choice==='liberty'&&!!window.TXLibertyBasemap;
 choice=liberty?'liberty':Object.hasOwn(sources,choice)?choice:'osm';
 const cfg=liberty?sources.osm:sources[choice],status=el('tileStatus');
 if(baseTiles)map.removeLayer(baseTiles);
 activeBase=choice;baseErrors=0;el('baseMap').value=choice;
 status.hidden=!fallbackFrom&&!liberty;
 status.textContent=liberty?'Liberty 벡터 지도를 불러오는 중입니다. 잠시 OpenStreetMap 배경으로 표시합니다.':
  fallbackFrom ? fallbackFrom+' 타일 오류로 '+cfg.name+' 배경을 사용합니다. 일부 지도가 보이지 않으면 지도 배경을 직접 변경하세요.' : '';
 const layer=L.tileLayer(cfg.url,{...cfg.opts,keepBuffer:2});
 baseTiles=layer;
 layer.on('tileerror',()=>{
   if(baseTiles!==layer||generation!==baseMapGeneration)return;
   baseErrors++;
   if(liberty)return; // Keep the visible OSM fallback until vector startup finishes.
   status.hidden=false;
   status.textContent=cfg.name+' 지도 타일을 불러오지 못했습니다. 연결을 확인하거나 다른 지도 배경을 선택하세요.';
   if(baseErrors===3 && !fallbackFrom){
     setBaseMap(choice==='osm'?'esri':'osm',cfg.name);
   }
 });
 layer.addTo(map);
 if(!liberty)return;
 window.TXLibertyBasemap.create(map).then(vector=>{
   if(generation!==baseMapGeneration){if(map.hasLayer(vector))map.removeLayer(vector);return}
   baseTiles=vector;
   if(map.hasLayer(layer))map.removeLayer(layer);
   status.textContent='';
   status.hidden=true;
 }).catch(error=>{
   if(generation!==baseMapGeneration)return;
   console.warn('Liberty vector basemap unavailable; retaining OSM:',error?.message||error);
   activeBase='osm';
   el('baseMap').value='osm';
   status.hidden=false;
   status.textContent='Liberty 지도를 불러오지 못해 OpenStreetMap으로 전환했습니다. 지도 배경에서 다시 시도할 수 있습니다.';
 });
}
async function loadRatings(){
 try{
  // Independent static TEA ratings and NCES locations travel in parallel.
  // Official live Finder/ArcGIS calls retain their existing no-store policy.
  const [ratingsResult,locationsResult]=await Promise.allSettled([
   fetch('./tea-ratings-2026.json',{cache:'default'}).then(async res=>{
    if(!res.ok)throw Error('2026 rating HTTP '+res.status);
    return res.json();
   }),
   fetch('./nces-locations-2024.json',{cache:'default'}).then(async res=>{
    if(!res.ok)throw Error('HTTP '+res.status);
    return res.json();
   })
  ]);
  if(ratingsResult.status!=='fulfilled')throw ratingsResult.reason;
  const j=ratingsResult.value;
  if(j.year!==2026||!Array.isArray(j.data))throw Error('rating schema');
  state.ratings=j.data.filter(r=>/^\d{9}$/.test(r.id)&&['A','B','C','D','F','Not Rated'].includes(r.rating));
  let locationById=new Map();
  try{
   if(locationsResult.status!=='fulfilled')throw locationsResult.reason;
   const lj=locationsResult.value;
   if(!Array.isArray(lj.data))throw Error('location schema');
   locationById=new Map(lj.data.map(x=>[x.id,x]));
  }catch(e){console.error('NCES location data:',e);toast('학교 위치 자료 일부를 불러오지 못했습니다.')}
  state.ratingIndex=new Map();
  for(const r of state.ratings){for(const key of new Set([canonical(r.name),canonical(r.officialName)])){const k=r.district+'|'+key;const values=state.ratingIndex.get(k)||[];values.push(r);state.ratingIndex.set(k,values)}}
  addVerifiedAliases(state.ratingIndex,state.schools,state.ratings,(name,district)=>district+'|'+canonical(name));
  const existingById=new Map();for(const x of state.schools)if(x.id)existingById.set(x.id,existingById.has(x.id)?null:x);
  const existingByKey=new Map();for(const x of state.schools){const k=x.district+'|'+canonical(x.name);existingByKey.set(k,existingByKey.has(k)?null:x)}
  for(const r of state.ratings){
   if(isRetiredCampus(r))continue;
   const type=schoolType(r.name)||'other',location=locationById.get(r.id),key=r.district+'|'+canonical(r.name);
   const existing=(existingById.get(r.id)?.district===r.district?existingById.get(r.id):null)||(state.ratingIndex.get(key)?.length===1?existingByKey.get(key):null);
   if(existing){existing.address=existing.address||r.address||location?.address;existing.ll=existing.ll||location?.ll;existing.districtName=r.districtName}
   else state.schools.push({name:r.name,type,district:r.district,districtName:r.districtName,address:r.address||location?.address,ll:location?.ll,source:location?'NCES 2024–25 / TEA 2026 예비':'2026 TEA 예비 평가'});
  }
  state.schools.sort((a,b)=>a.name.localeCompare(b.name));
  drawSchools();drawList();
 }catch(e){console.error('2026 TEA rating data:',e);toast('학교 평가 데이터 로딩에 실패했습니다. 공식 TEA 링크를 사용하세요.')}
}

async function loadExtra2026SchoolLocations(){
 const paths=['./schools2026-1.json','./schools2026-2.json','./schools2026-3.json','./schools2026-4.json'];
 const resp=await Promise.allSettled(paths.map(async path=>{
  const r=await fetch(path,{cache:'default'});if(!r.ok)throw Error('HTTP '+r.status+' '+path);
  const j=await r.json();if(!Array.isArray(j.data))throw Error('Invalid schools file '+path);
  return j.data;
 }));
 let inserted=0;
 for(const entry of resp){
  if(entry.status==='rejected'){console.warn('2026 school location batch unavailable:',entry.reason);continue}
  for(const s of entry.value){
   if(Array.isArray(s.ll)&&Number.isFinite(s.ll[0])&&Number.isFinite(s.ll[1])&&s.ll[0]>32.8&&s.ll[0]<33.7&&s.ll[1]>-97.4&&s.ll[1]<-96.35){addSchool(s);inserted++}
  }
 }
 state.schools.sort((a,b)=>a.name.localeCompare(b.name));
 if(typeof refreshHomeSchools==='function')refreshHomeSchools();drawSchools();drawList();
 console.info('Verified 2026 campus coordinates processed:',inserted);
}

async function geocodeSchool(s){
 if(!s.address)return false;
 try{
  const q=new URLSearchParams({SingleLine:s.address,sourceCountry:'USA',maxLocations:'1',outFields:'Addr_type',f:'json'});
  const res=await fetch('https://geocode.arcgis.com/arcgis/rest/services/World/GeocodeServer/findAddressCandidates?'+q);
  if(!res.ok)throw Error('HTTP '+res.status);
  const j=await res.json();const x=j.candidates?.[0];
  if(!x||x.score<85||!x.location)throw Error('정확한 주소 좌표를 확인하지 못함');
  const lat=x.location.y,lon=x.location.x;
  if(!(lat>32.8&&lat<33.7&&lon> -97.3&&lon< -96.35))throw Error('대상 지역 밖 좌표');
  s.ll=[lat,lon];drawSchools();drawList();return true;
 }catch(e){console.warn('School geocoding error:',s.name,e);return false}
}

function renderData(selectionOnly=false){showSavedCommute();const d=getZip();el('k-zip').textContent=d.z;el('k-area').textContent=displayPlace(d.name);el('k-korean').textContent=pct(d.korean);el('k-households').textContent=pct(d.childHH);el('k-income').textContent=money(d.income);drawDetail();if(selectionOnly)updateTableSelection();else drawTable()}
function selectZip(z,fly=true){claimMapViewport();if(z!==state.zip)invalidateZipCommute({keepDestination:true});state.zip=z;el('zipSelect').value=z;state.selectedSchool=null;schoolFocusGroup?.clearLayers();renderSchoolZoneMapHint(null,null);renderData(true);drawZip();drawList();drawCommute();if(map){syncMapSize();const p=state.polys[z];if(p){map.stop();map.fitBounds(p.getBounds(),{maxZoom:12,padding:[18,18],animate:false})}else{map.stop();map.setView(getZip().ll,12,{animate:false})}}drawSchools();if(state.dest)drawSelectedRoute()}
// Middle Eastern / Arab ancestry (ACS B04006). Federal race tables count these
// residents as White, so they are shown separately from the race breakdown.
// Self-reported ancestry allows two answers per person: rows are never summed.
let menaData=null;
const MENA_ROWS=[['아랍계','arab'],['이란계','iranian'],['터키계','turkish'],['이스라엘계','israeli'],['아르메니아계','armenian']];
const ARAB_ROWS=[['이집트','egyptian'],['레바논','lebanese'],['팔레스타인','palestinian'],['시리아','syrian'],['이라크','iraqi'],['요르단','jordanian'],['모로코','moroccan'],['기타 아랍계','otherArab'],['아랍계(국가 미기재)','arabOther']];
function menaShare(r,key){
 const total=r?.total?.[0],[est,moe]=r?.[key]||[];
 if(!(total>0)||est==null)return {text:'미공개',width:0};
 const share=est/total*100,noisy=est>0&&moe!=null&&moe/1.645/est>0.4;
 return {text:share.toFixed(1)+'%'+(noisy?' ※':''),width:Math.min(100,share/8*100),title:'추정 '+est.toLocaleString('en-US')+'명 ± '+(moe??'?')+' (90% 오차범위)'};
}
function menaHtml(z){
 const r=menaData?.data?.[z];
 if(!r)return menaData?'<p class="source">이 ZIP의 중동·아랍계 조상 자료가 없습니다.</p>':'';
 const bar=([label,key])=>{const s=menaShare(r,key);return `<div class="brow" title="${s.title||''}"><div class="btop"><span>${label}</span><span>${s.text}</span></div><div class="track"><div class="fill" style="width:${s.width}%"></div></div></div>`};
 const sub=ARAB_ROWS.map(([label,key])=>{const s=menaShare(r,key);return `<div class="race-row" title="${s.title||''}"><span>${label}</span><strong>${s.text}</strong></div>`}).join('');
 return '<div id="menaAncestry" style="margin-top:18px;font-size:12px;font-weight:800">중동·아랍계 (조상 응답)</div><div class="bars">'+MENA_ROWS.map(bar).join('')+'</div>'
  +'<details class="small-note" style="margin-top:8px"><summary>아랍계 세부 (국가별)</summary>'+sub+'</details>'
  +'<p class="source">미국 인구조사 인종 기준에서 중동·북아프리카계는 “백인”에 포함되어 위 인구 구성에 따로 나오지 않습니다. 이 항목은 ACS 2020–2024 B04006의 본인 응답 조상(ancestry) 기준이며, 한 사람이 두 개까지 답할 수 있어 항목끼리 더하지 않습니다. ※ 표시는 ZIP 단위 표본 오차가 큰 추정치입니다.</p>';
}
// Wide "선택 ZIP 상세" card under the map: subgroup breakdowns (and city crime
// trends when that module is loaded) side by side, so the right column stays
// about as tall as the map instead of becoming a long narrow scroll.
function drawZipInsights(d){
 const box=el('zipInsights');if(!box||!d)return;
 const arr=[['한국계',d.korean],['인도계',d.indian],['중국계',d.chinese],['베트남계',d.vietnamese],['필리핀계',d.filipino]];
 const asian='<div class="insight-title">아시아계 세부 구성</div><div class="bars">'+arr.map(([x,y])=>`<div class="brow"><div class="btop"><span>${x}</span><span>${pct(y)}</span></div><div class="track"><div class="fill" style="width:${Math.min(100,y/32*100)}%"></div></div></div>`).join('')+'</div><p class="source">민족 상세 데이터는 복수 선택 응답을 포함할 수 있어 합계가 전체 Asian 수치와 정확히 일치하지 않을 수 있습니다.</p>';
 const cards=[asian,menaHtml(d.z),window.crimeZipHtml?.(d.z)||''].filter(Boolean);
 box.innerHTML='<div class="insights-head"><h2>선택 ZIP 상세</h2><span class="pill">'+escape(d.z+' · '+displayPlace(d.name))+'</span></div><div class="insights-grid">'+cards.map(c=>'<div class="insight-card">'+c+'</div>').join('')+'</div>';
}
function drawDetail(){const d=getZip();drawZipInsights(d);if(state.selectedSchool){const s=state.selectedSchool;const sRating=scoreRecord(s.name,s.district);const sScore=sRating?.score??null;const zone=schoolZoneInfo(s),finder=zone.officialUrl;const vintage=zone.sourceVintage?'<div class="source" data-boundary-source-vintage>GIS 원본 연도: '+escape(zone.sourceVintage)+(s.district==='AISD'?' · GIS 갱신연도(최초 공개일 미확인)':'')+' · '+(zone.kind==='current'?'공식 학년도 확인':zone.kind==='finder'?'공식 Finder 연결 · 현행성 별도 확인':'과거 참고 경계 · 현재 배정 미인증')+'</div>':'';const lookup=finder?'<a class="cardlink" target="_blank" rel="noopener noreferrer" href="'+escape(finder)+'">'+escape(schoolZoneLinkLabel(zone.officialKind))+' ↗</a>'+(zone.officialNote?'<p class="school-zone-note">'+escape(zone.officialNote)+'</p>':''):'<div class="source">이 학교의 공식 주소별 학군 Finder 링크는 아직 검증되지 않았습니다. 소속 학군에 직접 확인하세요.</div>';el('detailContent').innerHTML=`<h3>${escape(s.name)}</h3><div class="school-zone-head"><span class="school-zone-label ${zone.kind}">${escape(zone.label)}</span></div>${vintage}<div class="muted">${({high:'고등학교',middle:'중학교',elementary:'초등학교'})[s.type]||'학교'} · ${escape(s.districtName||s.district||'학군 미확인')} · 2026 TEA 예비: <b>${escape(ratingText(sRating,s))}</b></div>${s.address?`<div style="margin-top:10px;font-size:12px">${escape(s.address)}</div>`:''}<div class="source">학교 위치 출처: ${escape(s.source||'좌표·연도 미검증')} · 지도 핀은 현재 배정을 보장하지 않습니다.</div><hr class="rule"><div class="eyebrow">학교 배정 안내</div><p class="muted" style="margin:9px 0">학교 위치나 오래된 경계만으로 현재 배정이 보장되지 않습니다. 학군별 공식 주소 검색·지도·학교 선택·문의 절차를 통해 확인하세요.</p><div class="notice" id="zoneNotice">${s.district==='AISD'?'Allen 공개 GIS 경계는 메타데이터가 과거 연도로 표시됩니다. <b>최신 배정 확인이 필요</b>합니다.':'최신 2026–27 학교별 배정구역은 공식 학군에서 주소로 확인해야 합니다. 과거 GIS 표시가 있더라도 현재 배정 근거로 사용할 수 없습니다.'}</div>${lookup}<details><summary>학교 출처와 지도 보기</summary><a class="cardlink" target="_blank" rel="noopener" href="${escape(window.TrustedLinkPolicy?.withFallback(scoreSource(s.name,s.district),'https://txschools.gov/')||'https://txschools.gov/')}">${sScore===null?'TEA 성적 확인':'2026 점수 출처'} ↗</a>${(s.district==='FISD'||s.district==='PROSPER')?`<a class="cardlink" target="_blank" rel="noopener" href="${escape(window.TrustedLinkPolicy?.withFallback(s.district==='FISD'?FISD_MAPS[s.type]:PROSPER_MAPS[s.type],OFFICIAL[s.district])||'https://txschools.gov/')}">공식 배정구역 안내 ${({elementary:'초등',middle:'중등',high:'고등'})[s.type]} 배정구역 확인 ↗</a>`:''}<a class="cardlink" target="_blank" rel="noopener" href="https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.address||s.name+', Texas')}">학교 위치 확인 ↗</a></details><div style="margin-top:18px"><button class="btn secondary" data-clear-school>ZIP 통계로 돌아가기</button></div>`;drawBoundary();return}
let html=`<h3>${escape(displayPlace(d.name))} <span style="font-size:12px;color:#7a8b9c;font-weight:500">${d.z}</span></h3><div class="muted">인구조사 우편번호 통계구역 · 표본 추정치</div><div class="stat-list">`;
const stats=[['전체 인구',fmt(d.pop)+'명'],['중위 연령',d.age==null?'미공개':d.age+'세'],['18세 미만 인구',pct(d.kids)],['미성년자 동거 가구',pct(d.childHH)],['중위 가구 소득',money(d.income)]];html+=stats.map(([x,y])=>`<div class="statrow"><span>${x}</span><strong>${y}</strong></div>`).join('')+'</div>';const race=[['백인 (비히스패닉)',d.white],['흑인 (비히스패닉)',d.black],['아시아계 (비히스패닉)',d.asian],['히스패닉 (모든 인종)',d.hispanic],['복수 인종 (비히스패닉)',d.multiracial],['미 원주민 (비히스패닉)',d.native],['태평양 제도계 (비히스패닉)',d.pacific],['기타 인종 (비히스패닉)',d.other]];html+='<div style="font-size:12px;font-weight:800;margin:14px 0 6px">전체 인구 구성</div>'+race.map(([name,value])=>'<div class="race-row"><span>'+escape(name)+'</span><strong>'+pct(value)+'</strong></div>').join('')+'<div class="source">ACS 2020–2024 B03002; 반올림으로 합계가 100%와 다를 수 있습니다. 지도 아래 “선택 ZIP 상세”의 아시아계·중동계 세부 항목은 복수 응답을 포함하므로 위 구성과 직접 합산하지 않습니다.</div>';el('detailContent').innerHTML=html;if(map)zoneGroup?.clearLayers()}
window.clearSchool=()=>{state.selectedSchool=null;schoolFocusGroup?.clearLayers();updateSelectedSchoolList();drawDetail();drawBoundary();drawSchools()};
let tableSort={key:null,dir:1},tableSelectedRow=null;
function drawTable(){const table=el('compareTable'),tbody=table.querySelector('tbody');let rows=DATA.slice();if(tableSort.key){const k=tableSort.key,dir=tableSort.dir;rows.sort((a,b)=>{const x=a[k],y=b[k];if(x==null||y==null)return x==null?(y==null?0:1):-1;return (typeof x==='number'?x-y:String(x).localeCompare(String(y)))*dir})}table.querySelectorAll('th').forEach(th=>{th.removeAttribute('aria-sort');if(th.dataset.sort===tableSort.key)th.setAttribute('aria-sort',tableSort.dir===1?'ascending':'descending')});tbody.innerHTML=rows.map(d=>`<tr data-z="${d.z}" class="${d.z===state.zip?'sel':''}"><td><button type="button" class="mini-btn" data-zip-select="${d.z}" aria-current="${d.z===state.zip?'true':'false'}"><b>${d.z}</b><br><span>${escape(displayPlace(d.name))}</span></button></td><td>${pct(d.korean)}</td><td>${pct(d.indian)}</td><td>${pct(d.chinese)}</td><td>${pct(d.kids)}</td><td>${pct(d.childHH)}</td><td>${money(d.income)}</td></tr>`).join('');tableSelectedRow=tbody.querySelector('tr.sel')}

function updateTableSelection(){const tbody=el('compareTable')?.querySelector('tbody');if(!tbody)return;const previous=tableSelectedRow&&tbody.contains(tableSelectedRow)?tableSelectedRow:tbody.querySelector('tr.sel');previous?.classList.remove('sel');previous?.querySelector?.('[data-zip-select]')?.setAttribute('aria-current','false');const next=tbody.querySelector('tr[data-z="'+state.zip+'"]');next?.classList.add('sel');next?.querySelector?.('[data-zip-select]')?.setAttribute('aria-current','true');tableSelectedRow=next||null}
let viewportRevision=0;
function claimMapViewport(){viewportRevision++}
async function loadZipShapes(){
  const viewportAtStart=viewportRevision;
  try{
    let obj=await window.TxZipBoundaries?.load();
    if(!obj){
      const res=await fetch('./dfw-zcta-boundaries.geojson',{cache:'default'});
      if(!res.ok)throw new Error('ZIP 데이터 HTTP '+res.status);
      obj=await res.json();
    }
    if(outsideData?.shapes?.features)obj.features.push(...outsideData.shapes.features);
    if(obj.type!=='FeatureCollection'||!Array.isArray(obj.features))throw new Error('GeoJSON 형식 오류');
    const expected=new Set(DATA.map(d=>d.z));
    const found=new Set();
    for(const f of obj.features){
      const z=String(f.properties?.ZCTA5CE20||'');
      if(!expected.has(z)||!f.geometry)continue;
      const shape=L.geoJSON(f);
      if(!shape.getBounds().isValid())continue;
      state.polys[z]=shape;
      found.add(z);
      const centroid=shape.getBounds().getCenter();
      DATA.find(x=>x.z===z).ll=[centroid.lat,centroid.lng];
    }
    if(found.size!==DATA.length)throw new Error('ZIP 경계 '+found.size+'/'+DATA.length+'개');
    drawZip();drawList();
    if(viewportAtStart===0&&viewportRevision===viewportAtStart)map.fitBounds(L.featureGroup(START_ZIPS.map(z=>state.polys[z])).getBounds(),{padding:[12,12],maxZoom:12});
    el('mapLoadStatus').innerHTML='<b>'+found.size+'개 ZIP 통계 경계 표시</b><br>DFW 11개 카운티와 주변 후보 ZIP. ZIP과 학교 배정구역은 다릅니다.';
  }catch(e){
    console.error('ZIP boundary loading failed:',e);
    drawZip();
    el('mapLoadStatus').textContent='ZIP 경계를 불러오지 못했습니다. 구역명 마커를 대신 표시합니다: '+e.message;
  }
}
function drawZip(){if(!map)return;const scoped=scopedZips(),visible=new Set(scoped),range=metricRange(scoped);zipGroup.clearLayers();zipMarkers.clearLayers();DATA.forEach(d=>{const p=state.polys[d.z];if(p&&state.showZip){p.setStyle({color:d.z===state.zip?'#1e4298':'#99a8ba',weight:d.z===state.zip?2.8:1.1,opacity:.9,fillColor:state.withinHour?'#aab5c0':(visible.has(d)?shade(d[state.metric],range):'#d1d5db'),fillOpacity:(state.withinHour||visible.has(d))?.72:.3});p.off('click').on('click',()=>selectZip(d.z,false));p.bindTooltip(`<b>${d.z}</b> ${escape(displayPlace(d.name))}<br>${metricLabel(state.metric)}: ${niceMetric(d[state.metric])}<br>통근 시간: 목적지 검색 후 확인`,{sticky:true});zipGroup.addLayer(p)}else if(!p){const icon=L.divIcon({className:'',html:`<div class="mapmark zip" style="width:41px;border-radius:10px">${d.z}</div>`,iconSize:[41,27],iconAnchor:[20,14]});L.marker(d.ll,{icon}).addTo(zipMarkers).on('click',()=>selectZip(d.z))}});drawAreaLabels();drawHeatLegend()}
function drawIsochrone(){
  if(!map)return;
  if(isochroneLayer){map.removeLayer(isochroneLayer);isochroneLayer=null}
  if(state.withinHour&&isochroneData)isochroneLayer=L.geoJSON(isochroneData,{interactive:false,style:{color:'#c53030',weight:3,opacity:1,fill:false,dashArray:'7 5'}}).addTo(map);
}
function drawAreaLabels(){
  if(!map||!areaLabels)return;
  areaLabels.clearLayers();
  if(!state.showZip)return;
  const bounds=map.getBounds(),size=map.getSize(),occupied=[];
  // Use only visible ZIP representative points; no school or zone layers change.
  const visible=DATA.filter(d=>state.polys[d.z]&&bounds.contains(d.ll));
  const candidates=window.AreaLabelHierarchy
    ? window.AreaLabelHierarchy.buildCandidates(visible,placeNames,map.getZoom(),state.zip)
    : visible.map(d=>({name:placeNames[d.z]||d.name,zip:d.z,level:'zip',ll:d.ll,selected:d.z===state.zip}));
  for(const candidate of candidates){
    const suffix=candidate.zip?' · '+candidate.zip:'';
    const raw=candidate.name.endsWith(suffix)&&suffix
      ?candidate.name.slice(0,-suffix.length):candidate.name;
    const label=displayPlace(raw)+(suffix&&candidate.name.endsWith(suffix)?suffix:'');
    if(!label)continue;
    const width=Math.min(190,Math.max(70,label.length*7+16)),height=25;
    const p=map.latLngToContainerPoint(candidate.ll);
    const rect={left:p.x-width/2-5,right:p.x+width/2+5,top:p.y-height/2-5,bottom:p.y+height/2+5};
    if(rect.left<0||rect.right>size.x||rect.top<0||rect.bottom>size.y)continue;
    if(occupied.some(r=>rect.left<r.right&&rect.right>r.left&&rect.top<r.bottom&&rect.bottom>r.top))continue;
    occupied.push(rect);
    const icon=L.divIcon({className:'area-label '+candidate.level+(candidate.selected?' selected':''),
      html:'<span>'+escape(label)+'</span>',iconSize:[width,height],iconAnchor:[width/2,height/2]});
    L.marker(candidate.ll,{icon,interactive:false,keyboard:false,
      zIndexOffset:candidate.selected?3000:2000}).addTo(areaLabels);
  }
}
function schoolType(s){const a=(s||'').toLowerCase().replace(/\bh\s+s\b/g,'high').replace(/\bm\s+s\b/g,'middle');if(/elementary|\bel\b|primary|kindergarten|\bk-5\b|\bk-6\b/.test(a))return'elementary';if(/middle|intermediate|junior high|\bms\b/.test(a))return'middle';if(/high|senior|freshman|\bhs\b/.test(a))return'high';return null}
function normalizeSchool(raw){if(!raw.name)return null;let type=raw.type||schoolType(raw.name+' '+(raw.grades||'')+' '+(raw.stype||''));if(type===null)type=schoolType(raw.stype);if(!type)return null;let district=raw.district||'';if(!district){const a=(raw.addr||'').toLowerCase();district=a.includes('allen')?'AISD':a.includes('frisco')?'FISD':a.includes('plano')?'PISD':a.includes('prosper')?'PROSPER':''}return {...raw,type,district}}
async function loadSchools(){
  state.schools=FALLBACK_SCHOOLS.filter(s=>!isRetiredCampus(s)).map(s=>({...s,source:'검증 필요한 초기 학교 목록'}));
  drawList();
  let loaded=0;
  try{
    const res=await fetch('./schools.json',{cache:'default'});
    if(!res.ok)throw new Error('학교 데이터 HTTP '+res.status);
    const obj=await res.json();
    if(!Array.isArray(obj.schools))throw new Error('학교 데이터 형식 오류');
    for(const raw of obj.schools){
      const s=normalizeSchool(raw);
      if(!s||isRetiredCampus(s)||!Array.isArray(s.ll)||!Number.isFinite(s.ll[0])||!Number.isFinite(s.ll[1]))continue;
      addSchool(s);
      loaded++;
    }
    if(!loaded)throw new Error('학교 좌표 0개');
  }catch(e){console.error('School location dataset:',e);toast('학교 지도 위치 데이터를 읽지 못했습니다. 기본 목록은 유지됩니다.')}
  state.schools.sort((a,b)=>a.name.localeCompare(b.name));
  drawSchools();
  drawList();
  el('schoolCount').textContent=state.schools.length+'개 학교 · 위치 '+state.schools.filter(s=>s.ll).length+'개 · 2026 점수 '+state.schools.filter(s=>score(s.name,s.district)!==null).length+'개';
}
function addSchool(s){if(isRetiredCampus(s))return;const key=canonical(s.name);if(!key)return;const ex=state.schools.find(a=>canonical(a.name)===key&&(!a.district||!s.district||a.district===s.district));if(ex){ex.ll=s.ll||ex.ll;ex.address=s.address||ex.address;ex.district=s.district||ex.district;ex.source=s.source;return}state.schools.push(s)}
function gradeTag(s){return s.type==='high'?'고등':s.type==='middle'?'중등':s.type==='elementary'?'초등':'기타'}
// A school-site location is a distinct item from any enrollment boundary.
// Use a dedicated overlay so viewport marker redraws and grade/rating filters
// cannot make an explicitly selected campus disappear.
function updateSelectedSchoolList(){
 syncAddressPrioritySchoolSelection();
 const panel=el('schoolList');
 if(!panel)return;
 for(const button of panel.querySelectorAll('button.school[data-sid]')){
  const school=state.schools[Number(button.dataset.sid)];
  const selected=!!school&&school===state.selectedSchool;
  button.classList.toggle('school-map-selected',selected);
  button.setAttribute('aria-pressed',String(selected));
 }
}
// Reveal map-selected schools within the list's own scrollport without
// jumping the whole page away from the map, including on narrow screens.
function revealSelectedSchoolInList(){
 const panel=el('schoolList');
 if(!panel||panel.scrollHeight<=panel.clientHeight+1)return;
 const selected=panel.querySelector?.('button.school.school-map-selected[data-sid]');
 if(!selected)return;
 const viewport=panel.getBoundingClientRect(),item=selected.getBoundingClientRect();
 if(item.top>=viewport.top&&item.bottom<=viewport.bottom)return;
 panel.scrollTop+=item.top-viewport.top-(viewport.height-item.height)/2;
}
function focusSelectedSchoolCampus(s,fromList=false){
 if(!map||!schoolFocusGroup)return false;
 schoolFocusGroup.clearLayers();
 const ll=s?.ll;
 const valid=Array.isArray(ll)&&ll.length===2&&ll.every(Number.isFinite)
  &&ll[0]>25&&ll[0]<37&&ll[1]>-107&&ll[1]<-93;
 if(valid){
  const ring=L.circleMarker(ll,{radius:23,color:'#facc15',weight:5,
   fillColor:'#facc15',fillOpacity:.12,interactive:false}).addTo(schoolFocusGroup);
  const icon=L.divIcon({className:'',html:'<span class="selected-school-campus-pin" aria-hidden="true">학교</span>',
   iconSize:[36,36],iconAnchor:[18,18]});
  const marker=L.marker(ll,{icon,title:s.name,keyboard:true,zIndexOffset:5000}).addTo(schoolFocusGroup);
  // Leaflet string tooltips are HTML. Use a Text node to prevent school-name injection.
  const caption=document.createElement('span');
  caption.textContent=s.name;
  marker.bindTooltip(caption,{permanent:true,direction:'top',offset:[0,-20],
   className:'selected-school-campus-tooltip',opacity:1}).openTooltip();
  ring.bringToFront();
  syncMapSize();
  map.stop();
  map.setView(ll,Math.max(map.getZoom(),14),{animate:false});
 }
 if(fromList){
  const mapPanel=map.getContainer().closest('.mapbox')||map.getContainer();
  const reduced=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  mapPanel.scrollIntoView?.({behavior:reduced?'auto':'smooth',block:'start'});
 }
 const notice=el('schoolMapStatus');
 if(notice)notice.textContent=valid
  ?'선택한 학교 위치: '+s.name+' · 노란색 원·학교명으로 강조했습니다. 학교 위치는 참고용이며 주소별 배정 경계가 아닙니다.'
  :'선택한 학교 '+(s?.name||'')+'의 건물 좌표가 확인되지 않았습니다. 경계가 있더라도 학교 위치를 뜻하지 않습니다.';
 return valid;
}
async function schoolClicked(s,fromList=false){
 if(!s)return;
 claimMapViewport();state.selectedSchool=s;
 updateSelectedSchoolList();
 if(!fromList)revealSelectedSchoolInList();
 // Preserve existing source/year warnings and user-selected boundary overlay.

 drawDetail();
 if(map){
  drawBoundary();
  // A boundary may be geographically far larger than the campus point.
  // Always prioritize the actual campus location for the list's "where is it?" action.
  const focused=focusSelectedSchoolCampus(s,fromList);
  if(!focused&&!s.address)toast('학교 건물 위치 좌표 미확인. 배정 경계는 학교 건물 위치가 아닙니다.');
 }else toast('지도 로딩 실패. 학군 공식 Finder에서 주소를 확인하세요.');
 if(!s.ll&&s.address){
  toast('학교 건물 좌표를 확인하는 중입니다.');
  await geocodeSchool(s);
  if(state.selectedSchool!==s)return; // Late request cannot move newly selected campus.
  if(!focusSelectedSchoolCampus(s,false))
   toast('학교 건물 위치 좌표를 확인하지 못했습니다. 상세정보와 공식 사이트를 참고하세요.');
 }
}
// Leaflet caches the container size and only re-reads it on window resize or
// invalidateSize(). A container that was hidden/0×0 at init, or resized by
// layout without a window resize, leaves getBounds() describing the wrong area.
function syncMapSize(){
 const c=map.getContainer(),s=map.getSize();
 if(s.x!==c.clientWidth||s.y!==c.clientHeight)map.invalidateSize({debounceMoveend:true});
 return map.getSize();
}
// Keep only on-screen cluster entries strongly referenced. Individual school markers
 // are weakly cached and survive pan/zoom/filter changes without new click handlers.
 const schoolMarkerIds=new WeakMap(),schoolPinCache=new WeakMap(),schoolPinIcons=new Map();
 const schoolActiveMarkers=new Map();
 let schoolMarkerNextId=0;
 function schoolMarkerId(s){
  let id=schoolMarkerIds.get(s);
  if(id===undefined){id=++schoolMarkerNextId;schoolMarkerIds.set(s,id)}
  return id;
 }
 function schoolPinIcon(s,homeActive,compact){
  const cls=homeActive?(homeSchoolMatches(s)?'home-match':'nearby'):s.type;
  const rating=scoreRecord(s.name,s.district)?.rating;
  const letter=['A','B','C','D','F'].includes(rating)?rating:'';
  const signature=cls+'|'+letter+'|'+(compact?'compact':'full');
  let icon=schoolPinIcons.get(signature);
  if(!icon){
   const badge=!compact&&letter?'<small class="school-map-grade-badge grade-'+letter.toLowerCase()+'">'+letter+'</small>':'';
   const glyph=compact?'':s.type==='elementary'?'초':s.type==='middle'?'중':'고';
   const diameter=compact?14:27,anchor=Math.floor(diameter/2);
   icon=L.divIcon({className:'',html:'<div class="mapmark '+cls+(compact?' mapmark-compact':'')+'">'+glyph+badge+'</div>',
    iconSize:[diameter,diameter],iconAnchor:[anchor,anchor]});
   schoolPinIcons.set(signature,icon);
  }
  return icon;
 }
 function schoolPinMarker(s,homeActive,compact){
  const icon=schoolPinIcon(s,homeActive,compact);
  let entry=schoolPinCache.get(s);
  if(!entry){
   const marker=L.marker(s.ll,{icon,title:s.name,schoolMembers:[s]});
   marker.on('click',()=>schoolClicked(marker.options.schoolMembers[0]));
   entry={marker,icon};
   schoolPinCache.set(s,entry);
  }else{
   if(entry.icon!==icon){entry.marker.setIcon(icon);entry.icon=icon}
   const ll=entry.marker.getLatLng();
   if(ll.lat!==s.ll[0]||ll.lng!==s.ll[1])entry.marker.setLatLng(s.ll);
   if(entry.marker.options.title!==s.name){
    entry.marker.options.title=s.name;
    const element=entry.marker.getElement();
    if(element)element.setAttribute('title',s.name);
   }
   entry.marker.options.schoolMembers=[s];
  }
  return entry.marker;
 }
 function schoolClusterMarker(members,key){
  const center=L.latLngBounds(members.map(s=>s.ll)).getCenter();
  let marker=schoolActiveMarkers.get(key);
  if(!marker){
   const icon=L.divIcon({className:'school-cluster-marker',
    html:'<span class="school-cluster-bubble" aria-hidden="true">'+members.length+'</span>',
    iconSize:[40,40],iconAnchor:[20,20]});
   marker=L.marker(center,{icon,keyboard:true,
    title:members.length+'개 학교 · 눌러서 확대',schoolMembers:members});
   // Read the current map zoom and marker position, never stale closure values.
   marker.on('click',()=>{map.stop();map.setView(marker.getLatLng(),Math.min(16,map.getZoom()+2),{animate:false})});
  }else{
   if(!marker.getLatLng().equals(center))marker.setLatLng(center);
   marker.options.schoolMembers=members;
  }
  return marker;
 }
 function reconcileSchoolMarkerLayers(next){
  // Do not destroy Leaflet markers or their DOM while they remain visible.
  for(const [key,marker] of schoolActiveMarkers){
   if(next.has(key))continue;
   if(schoolGroup.hasLayer(marker))schoolGroup.removeLayer(marker);
   schoolActiveMarkers.delete(key);
  }
  for(const [key,marker] of next){
   if(!schoolGroup.hasLayer(marker))schoolGroup.addLayer(marker);
   schoolActiveMarkers.set(key,marker);
  }
 }

/* An address is not a ZIP-school lookup. Campus location, historical GIS,
 * and TEA grades never establish residential assignment. The official Finder
 * manual selection is explicitly distinct from certified auto-assignment. */
function addressSchoolView(){
 const searchedHome=typeof home!=='undefined'?home:null;
 if(!searchedHome)return null;
 if(window.ConditionalSchoolRelease?.decide?.(searchedHome.assignment)?.allowed===true)
  return {kind:'certified',schools:state.schools.filter(s=>homeSchoolMatches(s))};
 const manual=window.HomeSchoolManualBridge?.selectedSchools?.(searchedHome);
 const all=new Set(state.schools);
 const schools=Array.isArray(manual)?[...new Set(manual.filter(s=>all.has(s)))]:[];

 if(schools.length)return {kind:'manual',schools};
 // Allen's published street-range table lists four grade bands, but no
 // explicit academic year. Make its schools visible as reference candidates,
 // never as certified assignments or current-year GIS boundaries.
 const allen=searchedHome.allenAddressReference;
 if(searchedHome.schoolSourceDistrict==='AISD'&&searchedHome.schoolSourceStatus==='unverified-year'&&
    Array.isArray(allen)&&allen.length>=6&&searchedHome.assignment?.status==='conditional-finder-only'){
  const row=allen;
  const specs=[
   [2,'elementary','초등','K–6',false],
   [3,'middle','중등','7–8',false],
   [4,'high','9학년','9',true],
   [5,'high','고등','10–12',false]
  ];
  const candidates=specs.map(([slot,level,levelText,grades,freshman])=>{
   const name=String(row[slot]||'').trim();
   const matches=name?state.schools.filter(s=>s.type===level&&
    /freshman/i.test(s.name)===freshman&&
    allenRowMatchesSchool(s,row,state.schools,canonical)):[];
   return {name,school:matches.length===1?matches[0]:null,level,levelText,grades,
    yearNote:'Allen 공식 주소표 학년도 미표기 · 현재 학년도 배정 미인증'};
  }).filter(c=>c.name);
  if(candidates.length)return {kind:'allen-reference',schools:[],candidates,
   reference:{officialUrl:'https://www.allenisd.org/page/findaschool',
    notice:'학교명은 Allen ISD 공개 주소표의 후보입니다. 학년도·건물·호수·전학 예외는 공식 교육청에 확인하세요.'}};
 }
 // McKinney pilot: live Finder GIS is crossed with campus directory metadata.
 // This is never a verified residential enrollment result.
 const mc=searchedHome.mckinneyCrosscheck;
 const liveCheck=searchedHome.mckinneyLiveCheck||null;
 if(liveCheck?.kind==='source-conflict')return {kind:'unverified',schools:[],
  reason:liveCheck.reason+' · 공식 Finder 주소 검색 결과를 다시 확인하세요.',sourceStatus:'error'};
 if(mc?.kind==='reference-only')return {kind:'mckinney-reference',schools:[],
  candidates:mc.candidates.map(c=>({name:c.school,school:c.matchedSchool||null,
   levelText:c.levelText,grades:'',yearNote:c.yearNote,campusId:c.campusId,verifiedRating:c.verifiedRating,identityKind:c.identityKind})),
  reference:mc,liveCheck};
 if(mc?.kind==='unavailable'&&searchedHome.schoolSourceDistrict==='043907')
  return {kind:'unverified',schools:[],reason:mc.reason,sourceStatus:mc.code};
 // Current-year official GIS zones may identify *reference candidates*, not
 // an enrollment grant. The school directory match must be one-to-one by
 // district + level + normalized campus name; never infer from ZIP or proximity.
 const plan=searchedHome.schoolReferencePlan;
 if(plan?.kind==='reference-only'&&
    ((plan.year==='2026–27'&&['FISD','PROSPER','043907'].includes(plan.district))||
     (plan.referenceOnlyFinderVintage===true&&['PISD','LISD'].includes(plan.district)))&&
    Array.isArray(plan.candidates)){
  const levelMap={'초등':'elementary','중등':'middle','고등':'high','Senior High':'high'};
  const candidates=plan.candidates.map(c=>{
   const level=levelMap[c.level]||'other';
   // TEA names end in "EL" or "H S"; canonical() spells them out before the level word is dropped.
   const nameKey=name=>zoneNameKey(canonical(name)),key=nameKey(c.school);
   const pool=level==='other'?[]:state.schools.filter(s=>s.district===plan.district&&s.type===level);
   // Lewisville's Finder shortens some names (VALLEY RIDGE for STEM ACADEMY AT VALLEY RIDGE EL),
   // so its own campus number is tried first. It links the school, never the enrollment.
   const finderRows=plan.district==='LISD'&&/^061902[0-9]{3}$/.test(String(c.finderCampusId||''))?
    (state.ratings||[]).filter(r=>r.district==='LISD'&&r.id===c.finderCampusId):[];
   const byNumber=finderRows.length===1?pool.filter(s=>s.id?s.id===finderRows[0].id:canonical(s.name)===canonical(finderRows[0].name)):[];
   const hits=byNumber.length===1?byNumber:!key?[]:pool.filter(s=>nameKey(s.name)===key);
   // Official 2026–27 Prosper polygons carry TEA campus IDs. Refuse a
   // contradictory campus ID and show its official TEA grade even when a
   // separate building pin cannot be matched to the directory.
   const campusId=plan.district==='PROSPER'&&/^043912[0-9]{3}$/.test(String(c.campusId||''))?String(c.campusId):null;
   const ratingRows=campusId&&Array.isArray(state.ratings)?
    state.ratings.filter(r=>r.district==='PROSPER'&&r.id===campusId):[];
   const school=hits.length===1&&(!campusId||!hits[0].id||hits[0].id===campusId)?hits[0]:null;
   return {name:c.school,level,levelText:c.level,grades:c.grades||'',
    yearNote:typeof c.yearNote==='string'?c.yearNote:'',
    school,campusId,verifiedRating:ratingRows.length===1?ratingRows[0].rating:null};
  });
  // Informational-only scope: reference cards and separate GIS-candidate campus
  // locations are allowed, but no enrollment assignment or certified polygons.
  // The reference rail must never become view.schools.
  return {kind:'gis-reference',schools:[],candidates,reference:plan};
 }
 return {kind:'unverified',schools:[],reason:plan?.reason||'',sourceStatus:searchedHome.schoolSourceStatus||'unavailable'};
}
function referenceCandidateSchoolRecords(view){
 if(!['gis-reference','mckinney-reference','allen-reference'].includes(view?.kind))return [];
 const registry=new Set(state.schools),seen=new Set(),schools=[];
 for(const candidate of view.candidates||[]){
  const school=candidate.school;
  if(!school||!registry.has(school)||seen.has(school)||
     (candidate.campusId&&school.id&&candidate.campusId!==school.id))continue;
  seen.add(school);schools.push(school);
 }
 return schools.slice(0,12);
}
function referenceCandidateSchoolLocations(view){
 return referenceCandidateSchoolRecords(view).filter(s=>Array.isArray(s.ll)&&s.ll.length===2&&s.ll.every(Number.isFinite));
}
// Campus locations are NOT address-assignment locations. Reference markers are
// independent of certified residential school and attendance-boundary layers.
let referenceCampusGroup=null;
function drawReferenceCampusMarkers(view){
 if(!map)return 0;
 if(!state.showSchools||!home?.geocodeQuality?.usableForSchoolCandidate||
    !['gis-reference','mckinney-reference','allen-reference'].includes(view?.kind)){
  referenceCampusGroup?.clearLayers();
  return 0;
 }
 if(!referenceCampusGroup)referenceCampusGroup=L.layerGroup().addTo(map);
 referenceCampusGroup.clearLayers();
 const candidates=referenceCandidateSchoolLocations(view);
 for(const school of candidates){
  const rawRating=scoreRecord(school.name,school.district)?.rating;
  const letter=['A','B','C','D','F'].includes(rawRating)?rawRating:'?';
  const typeLabel=school.type==='elementary'?'초':school.type==='middle'?'중':'고';
  const icon=L.divIcon({
   className:'tx-reference-campus-icon',
   html:'<span class="tx-reference-campus-pin grade-'+letter.toLowerCase()+'" aria-hidden="true"><span class="tx-reference-campus-level">'+typeLabel+'</span><strong>'+letter+'</strong></span>',
   iconSize:[48,52],iconAnchor:[24,46]
  });
  const marker=L.marker(school.ll,{icon,keyboard:true,zIndexOffset:2800,
   title:(view.kind==='allen-reference'?'Allen 주소표 참고 학교 위치':'GIS 참고 학교 위치')+' · 배정 미인증 · '+school.name}).addTo(referenceCampusGroup);
  marker.bindTooltip((view.kind==='allen-reference'?'Allen 주소표 참고 학교 위치':'GIS 후보 학교 위치')+' · '+escape(school.name)+' · 배정 미인증',
   {direction:'top',offset:[0,-40],className:'tx-reference-campus-tooltip'});
  marker.on('click',()=>schoolClicked(school));
 }
 return candidates.length;
}
// UX-01: Show a visible, non-certifying placeholder for every absent grade band.
// A missing GIS/campus row is not proof that a residence has no assigned school.
function addressSchoolCardSlots(view,entries){
 // Source conflicts/unavailable whole-address lookups retain the empty fail-closed state.
 if(view?.kind==='unverified')return entries;
 const district=view?.reference?.district||
  (typeof home!=='undefined'?home?.schoolSourceDistrict:'')||'';
 const bands=district==='PISD'?['초등','중등','고등','Senior High']:
  view?.kind==='allen-reference'||district==='AISD'||district==='LISD'?
   ['초등','중등','9학년','고등']:['초등','중등','고등'];
 const slots=[],used=new Set();
 for(const band of bands){
  let found=false;
  entries.forEach((entry,index)=>{
   if(!used.has(index)&&entry.levelText===band){
    used.add(index);slots.push(entry);found=true;
   }
  });
  if(!found)slots.push({levelText:band,missing:true});
 }
 entries.forEach((entry,index)=>{if(!used.has(index))slots.push(entry)});
 return slots;
}
// UX-02: Link selected campus objects to the address-first rail without
// inferring school assignment from marker location, ZIP, or TEA rating.
const addressPrioritySchoolCards=new Map();
function syncAddressPrioritySchoolSelection(){
 const selected=typeof state!=='undefined'?state.selectedSchool:null;
 const hasAddress=typeof home!=='undefined'&&!!home;
 for(const [school,nodes] of addressPrioritySchoolCards){
  for(const card of nodes){
   const active=hasAddress&&selected===school&&card.isConnected!==false;
   card.classList.toggle('school-map-selected',active);
   card.setAttribute('aria-current',active?'true':'false');
   const indicator=card.querySelector?.('.home-school-selected-indicator');
   if(indicator)indicator.hidden=!active;
  }
 }
}
function missingRatingNote(info){
 const note=document.createElement('p');note.className='home-school-no-grade';
 const label=document.createElement('b');label.textContent=info.label;
 const why=document.createElement('span');why.textContent=info.note;
 note.append(label,why);
 return note;
}
function renderAddressSchoolPriority(){
 const panel=el('homeAssignmentPriority');
 if(!panel)return;
 addressPrioritySchoolCards.clear();
 const view=addressSchoolView();
 panel.hidden=!view;
 if(!view){
  // Clearing a searched address must remove stale campus content from the DOM,
  // not merely hide it. No historical residence-specific school cards retained.
  el('homeAssignmentPriorityStatus')?.replaceChildren();
  el('homeAssignmentPriorityDescription')?.replaceChildren();
  el('homeAssignmentPrioritySchools')?.replaceChildren();
  return;
 }
 const status=el('homeAssignmentPriorityStatus');
 const desc=el('homeAssignmentPriorityDescription');
 const cards=el('homeAssignmentPrioritySchools');
 cards.replaceChildren();
 if(view.kind==='certified'){
  status.textContent='공식 검증 완료';
  desc.textContent='이 주소의 공식 검증 배정학교만 표시합니다. 학교 건물의 ZIP은 실제 배정 구역과 다를 수 있습니다.';
 }else if(view.kind==='manual'){
  status.textContent='사용자 선택 · 검증 전';
  desc.textContent='공식 Finder 결과를 직접 선택한 학교만 표시합니다. 이 대시보드가 주소 배정을 독립 인증한 것은 아닙니다. 같은 ZIP의 다른 학교는 숨겼습니다.';

 }else if(view.kind==='mckinney-reference'){
  status.textContent=view.liveCheck?.kind==='source-matched'?'GIS 기준 예상 배정학교 · 공개 GIS 재조회 일치':
   view.liveCheck?.kind==='loading'?'GIS 기준 예상 배정학교 · 공개 GIS 재조회 중':
   'GIS 기준 예상 배정학교 · 최종 확인 별도';
  const missing=view.reference.missing?.length?' · 미확인 학교급: '+view.reference.missing.join(', '):'';
  desc.textContent='선택한 주소의 좌표와 McKinney 공식 GIS 경계를 대조해 초·중·고 예상 학교를 자동 표시합니다. 전학·잔류·등록 예외와 최종 배정은 교육청 공식 Finder에서 확인하세요.'+missing+
   (view.reference.sourceWarnings?.length?' · '+view.reference.sourceWarnings.join(' · '):'')+
   (view.liveCheck?.kind==='source-matched'?' · '+view.liveCheck.notice+
      (view.liveCheck.warnings?.length?' · '+view.liveCheck.warnings.join(', '):''):
    view.liveCheck?.kind==='loading'?' · 공개 GIS 원본 자동 재조회 중입니다.':
    view.liveCheck?.kind==='unavailable'?' · 추가 조회 실패 · 공식 Finder로 확인하세요.':'');
 }else if(view.kind==='allen-reference'){
  status.textContent='Allen 공식 주소표 후보 · 학년도 미표기';
  desc.textContent='Allen ISD 공개 주소표에서 검색 주소와 숫자 범위가 일치하는 학교명입니다. 초등 K–6, 중등 7–8, Lowery 9학년, Allen High 10–12학년을 구분합니다. 실제 2026–27 배정은 공식 검색기에서 확인해야 하며, 2019/2023 과거 경계는 자동 적용하지 않습니다.';
 }else if(view.kind==='gis-reference'){
  const vintageLinked=view.reference?.referenceOnlyFinderVintage===true;
  const prosper=view.reference?.district==='PROSPER';
  const complete=prosper&&['초등','중등','고등'].every(l=>
   view.candidates.filter(c=>c.levelText===l).length===1);
  status.textContent=vintageLinked?
   '공식 Finder 연결 GIS 참고 후보 · 원본 학년도 미검증':
   complete?'Prosper 2026–27 공식 GIS 기반 참고 학교 · 실제 배정 미인증':
   '2026–27 GIS 후보 · 배정 미인증';
  const gaps=view.reference.missing?.length?' · 자료가 없는 학교급: '+view.reference.missing.join(', '):'';
  desc.textContent=vintageLinked?
   '선택한 주소의 정밀 위치와 현행 공식 Finder에 연결된 GIS를 대조한 참고 후보입니다. 원본 GIS 학년도는 2026–27로 독립 확인되지 않았고 실제 공식 주소 조회 결과도 아닙니다. '+(view.reference.notices||[]).join(' ')+gaps:
   complete?'선택한 집 주소의 위치를 공식 2026–27 GIS 초·중·고 경계에 대조해 참고 학교 3곳과 점선 경계를 자동 표시합니다. 공식 주소 검색 결과가 아니며 등록·전학·건물별 예외는 별도 확인해야 합니다.':
   '집 위치가 포함된 2026–27 학교 경계의 참고 후보입니다. 주소별 배정 확정이 아닙니다.'+gaps;
 }else{
  status.textContent=view.sourceStatus==='loading'?'학교 경계 자료 확인 중':view.sourceStatus==='error'?'학교 경계 자료 조회 실패':'배정 미확인';
  desc.textContent='이 주소에 대한 현재 학년도 학교 배정 결과를 자동으로 확인하지 못했습니다. 학교가 없다는 뜻이 아닙니다. '+(view.reason||'공식 학군 주소 검색기에서 확인해 주세요.')+' · ZIP 내 다른 학교는 표시하지 않습니다.';
 }

 const cardsToShow=view.kind==='mckinney-reference'?view.candidates:
  ['gis-reference','allen-reference'].includes(view.kind)
   ?view.candidates.map(c=>({name:c.name,school:c.school,levelText:c.levelText,grades:c.grades,yearNote:c.yearNote,
     campusId:c.campusId,verifiedRating:c.verifiedRating}))
  :view.schools.map(s=>({name:s.name,school:s,
    levelText:s.type==='elementary'?'초등':s.type==='middle'?'중등':'고등',grades:''}));
 const enrollmentAlerts=window.SchoolReferencePreview?.alertBox?.(document,home?.schoolReferencePlan);
 if(enrollmentAlerts)cards.appendChild(enrollmentAlerts);
 for(const entry of addressSchoolCardSlots(view,cardsToShow)){
  if(entry.missing){
   const card=document.createElement('div');card.className='home-assignment-school';
   card.setAttribute('aria-label',entry.levelText+' 학교급 자료 미확인 · 학교가 없다는 뜻 아님');
   card.setAttribute('data-missing-band',entry.levelText);
   const heading=document.createElement('div');heading.className='home-school-main';
   const name=document.createElement('strong');
   name.textContent=entry.levelText+' · 확인 필요';
   const grade=document.createElement('span');
   grade.className='home-school-grade grade-unknown';
   grade.textContent='—';
   grade.setAttribute('aria-label','TEA 학교 등급 미확인 · 해당 학교급 정보 미연결');
   heading.append(name,grade);card.appendChild(heading);
   const chips=document.createElement('div');chips.className='home-school-chips';
   const evidence=document.createElement('span');evidence.className='home-school-chip evidence';
   evidence.textContent='학교 없음 아님 · 공식 확인 필요';
   chips.appendChild(evidence);card.appendChild(chips);
   cards.appendChild(card);
   continue;
  }
  const card=document.createElement('div');card.className='home-assignment-school';
  const school=entry.school;
  const rawGrade=entry.verifiedRating||(
   school&&typeof scoreRecord==='function'?scoreRecord(school.name,school.district)?.rating:null);
  const noGrade=missingRatingInfo({id:entry.campusId||school?.id,name:entry.name,
   district:school?.district||view.reference?.district,type:school?.type},rawGrade,state.ratings?.length>0);
  const grade=noGrade?noGrade.badge:rawGrade;
  const heading=document.createElement('div');heading.className='home-school-main';
  const name=document.createElement('strong');name.textContent=entry.name;
  const badge=document.createElement('span');
  badge.className='home-school-grade grade-'+(!noGrade?grade.toLowerCase():noGrade.kind==='not-rated'?'nr':'unknown');
  badge.textContent=grade;
  badge.setAttribute('aria-label',noGrade?noGrade.label:'TEA 2026 등급 '+grade);
  heading.append(name,badge);card.appendChild(heading);
  if(noGrade)card.appendChild(missingRatingNote(noGrade));
  const chips=document.createElement('div');chips.className='home-school-chips';
  const level=document.createElement('span');level.className='home-school-chip';
  level.textContent=entry.levelText||'학교급 미확인';chips.appendChild(level);
  const evidence=document.createElement('span');evidence.className='home-school-chip evidence';
  evidence.textContent=view.kind==='certified'?'주소 배정 검증':
   view.kind==='manual'?'공식 Finder 직접 선택':
   view.kind==='allen-reference'?'공식 주소표 후보 · 학년도 미표기':
   view.kind==='mckinney-reference'?'GIS 예상 학교 · 공식 확인 별도':
   view.kind==='gis-reference'&&view.reference?.district==='PROSPER'?'공식 GIS 예상 · 최종 배정 별도':
   view.kind==='gis-reference'&&view.reference?.referenceOnlyFinderVintage===true?'구연도/불명확 GIS 참고 · 배정 미인증':
   view.kind==='gis-reference'?'GIS 후보 · 배정 미인증':'확인 필요';
  chips.appendChild(evidence);
  if(school){
   const hasCampusPoint=Array.isArray(school.ll)&&school.ll.length===2&&school.ll.every(Number.isFinite);
   if(hasCampusPoint||view.kind==='gis-reference'){
    const mapButton=document.createElement('button');
    mapButton.type='button';mapButton.className='home-school-map-button';
    mapButton.textContent=hasCampusPoint?'지도 위치 보기':'배정구역 참고 보기';
    mapButton.setAttribute('aria-label',entry.name+(hasCampusPoint?' 학교 건물 위치 보기':' GIS 참고 경계 보기 · 학교 건물 좌표 미확인')+' · 주소 배정 보증 아님');
    mapButton.onclick=()=>schoolClicked(school,true);
    chips.appendChild(mapButton);
   }
  }
  card.appendChild(chips);
  const extras=[entry.grades?'해당 학년: '+entry.grades:'',
   entry.campusId?'캠퍼스 ID: '+entry.campusId:'',
   entry.identityKind==='TEA-campus-id'?'TEA Campus ID 대조':
   entry.identityKind==='TEA-name-only'?'TEA 학교명 대조(번호 미확인)':
   entry.identityKind==='directory-name-only'?'학교명 대조(번호 미확인)':'',
   entry.yearNote||'',noGrade?.evidence||''].filter(Boolean);
  if(extras.length){
   const details=document.createElement('details');details.className='home-school-evidence';
   const summary=document.createElement('summary');summary.textContent='확인 근거';
   const explanation=document.createElement('p');explanation.textContent=extras.join(' · ');
   details.append(summary,explanation);card.appendChild(details);
  }
  // Only an exact source-linked catalog object may connect this rail to the
  // interactive map; missing and unlinked reference names stay plain text.
  const linkable=school&&(
   ['certified','manual'].includes(view.kind)
    ?view.schools.includes(school)
    :referenceCandidateSchoolRecords(view).includes(school));
  if(linkable){
   const indicator=document.createElement('span');
   indicator.className='home-school-selected-indicator';
   indicator.textContent='지도에서 선택됨';
   indicator.hidden=true;
   indicator.setAttribute('aria-hidden','true');
   card.appendChild(indicator);
   const existing=addressPrioritySchoolCards.get(school)||[];
   existing.push(card);addressPrioritySchoolCards.set(school,existing);
  }
  cards.appendChild(card);
 }
 syncAddressPrioritySchoolSelection();

 if(['gis-reference','mckinney-reference','allen-reference'].includes(view.kind)){
  const source=document.createElement('small');
  source.textContent=['mckinney-reference','allen-reference'].includes(view.kind)?view.reference.notice:
   (view.reference.notices||[]).join(' ')||'주소별 예외·전학·모집정원은 공식 교육청에서 확인하세요.';
  cards.appendChild(source);
  const anchor=document.createElement('a');
  anchor.className='cardlink';
  anchor.href=view.reference.officialUrl;
  anchor.target='_blank';anchor.rel='noopener noreferrer';
  anchor.textContent=view.kind==='allen-reference'?'Allen 공식 주소표·학교 배정 확인':'2026–27 학군 공식 주소 검색기에서 최종 확인';
  cards.appendChild(anchor);
 }
 // The future-year board vote, obtainable GIS and address-lookup API are
 // distinct. Surface source status only for Prosper, without altering the
 // certified assignment gate or transcribing a private residential address.
 if(home?.schoolSourceDistrict==='PROSPER'||view?.reference?.district==='PROSPER')
  window.ProsperBoundaryYears?.render?.(cards,'PROSPER');
 const button=el('homeAssignmentPriorityFinder');
 if(button)button.onclick=()=>{
  const bridge=el('homeManualSchoolBridge');
  if(bridge&&!bridge.hidden){
   const details=bridge.querySelector('details.home-manual-school-details');
   if(details)details.open=true;
   bridge.scrollIntoView({behavior:'auto',block:'start'});
  }else el('homeSchoolInfo')?.scrollIntoView({behavior:'auto',block:'start'});
 };
}
 function drawSchools(){
  if(!map)return;
  // Clear temporary GIS outlines on a new/cleared address.
  if(!home)prosperReferenceZoneGroup?.clearLayers();
  const addressView=addressSchoolView(),homeActive=addressView?.kind==='certified';
  const referenceMarkers=drawReferenceCampusMarkers(addressView);
  if(addressView&&state.selectedSchool&&!addressView.schools.includes(state.selectedSchool)&&
     !referenceCandidateSchoolRecords(addressView).includes(state.selectedSchool)){
   state.selectedSchool=null;schoolFocusGroup?.clearLayers();drawDetail();updateSelectedSchoolList();
  }
  const legend=el('schoolLegend');
  if(legend){
   legend.classList.toggle('matching',homeActive);
   const html=addressView?'<span>'+(homeActive?'공식 검증 배정학교':addressView.kind==='allen-reference'?'Allen 주소표 후보 · 학년도 미표기':addressView.kind==='mckinney-reference'?'GIS 예상 학교 · 공식 확인 별도':addressView.kind==='gis-reference'?'GIS 참고 후보 · 배정 미인증':'공식 Finder에서 직접 선택 · 배정 미인증')+'</span>':'<span>초등</span><span>중등</span><span>고등</span><span>숫자 그룹을 누르면 확대</span>';
   if(legend.innerHTML!==html)legend.innerHTML=html;
  }
  const notice=el('schoolMapStatus'),zoom=map.getZoom();
  if(!state.showSchools){
   reconcileSchoolMarkerLayers(new Map());
   if(notice)notice.textContent='학교 마커 표시가 꺼져 있습니다. 목록에서 선택한 학교는 노란색 위치 강조로 표시합니다.';
   return;
  }
  // Preserve the hidden-container viewport guardrail: map.getBounds() cannot
  // represent a collapsed/zero-size map until invalidateSize().
  const size=syncMapSize();
  const bounds=map.getBounds();
  // In address mode only verified/manual selections render, never ZIP campus points.
  const eligible=addressView?addressView.schools.filter(s=>s.ll&&s.type!=='other')
   :state.schools.filter(s=>s.ll&&s.type!=='other'&&
    (state.level==='all'||s.type===state.level)&&schoolPassesRatingFilter(s));
  const visible=addressView?eligible:eligible.filter(s=>bounds.contains(s.ll));
  const displayed=visible;
  if(!size.x||!size.y){
   reconcileSchoolMarkerLayers(new Map());
   if(notice)notice.textContent='지도가 아직 화면에 배치되지 않아 학교 마커를 계산하지 않았습니다. 지도가 보이면 자동으로 다시 표시합니다.';
   return;
  }
  const clusterMode=zoom<=12&&displayed.length>45;
  const compactMode=!clusterMode&&zoom<=13&&displayed.length>45;
  const groups=[];
  if(clusterMode){
   const cells=new Map(),cellSize=zoom<=10?75:60;
   for(const s of displayed){
    const p=map.latLngToContainerPoint(s.ll);
    const key=Math.floor(p.x/cellSize)+':'+Math.floor(p.y/cellSize);
    if(!cells.has(key))cells.set(key,[]);
    cells.get(key).push(s);
   }
   for(const members of cells.values())groups.push(members);
  }else for(const s of displayed)groups.push([s]);
  const next=new Map();
  for(const members of groups){
   if(clusterMode&&members.length>1){
    const key='cluster:'+members.map(schoolMarkerId).sort((a,b)=>a-b).join(',');
    next.set(key,schoolClusterMarker(members,key));
    continue;
   }
   const s=members[0];
   next.set('school:'+schoolMarkerId(s),schoolPinMarker(s,homeActive,clusterMode||compactMode));
  }
  reconcileSchoolMarkerLayers(next);
  if(notice){
   if(addressView){
    notice.textContent=['gis-reference','mckinney-reference','allen-reference'].includes(addressView.kind)
     ?(addressView.kind==='allen-reference'?'Allen 공식 주소표 참고 학교 위치 ':'GIS 참고 학교 위치 ')+referenceMarkers+'개 표시 · 주소별 배정 미인증 · 집 핀과 학교 건물 좌표는 서로 다른 정보입니다.':
     (addressView.kind==='certified'?'주소별 공식 검증 배정학교 ':'주소별 직접 선택 참고학교 ')+eligible.length+'개 표시 · 다른 ZIP 학교 숨김 · '+(addressView.kind==='certified'?'공식 검증':'배정 미인증');
   }else{
   notice.textContent=(clusterMode?'학교 '+displayed.length+'개를 '+groups.length+'개 위치 그룹으로 표시 · 숫자를 눌러 확대 · ':compactMode?'학교 '+displayed.length+'개를 작은 점으로 표시 · 확대하면 등급 배지 · ':'학교 마커 '+displayed.length+'개 표시 · ')+'등록 '+state.schools.length+'개 · 필터 적합 '+eligible.length+'개 · 화면 내 '+visible.length+'개 · ZIP '+state.zip+' · Zoom '+zoom+' · 지도 '+size.x+'×'+size.y+' · 학교 위치는 배정 확정 정보가 아닙니다.'+(state.selectedSchool?' · 선택: '+state.selectedSchool.name+(Array.isArray(state.selectedSchool.ll)?' (노란색 학교 위치 마커)':' (학교 좌표 미확인)'):'');
   }
  }
 }
// Owner-approved informational GIS overlay (2026-11-20).
// Separate from certified residence assignment; never alter home.assignment.
function prosperReferenceZonePlan(selected,raw){
 const plan=selected?.schoolReferencePlan;
 if(!selected?.geocodeQuality?.usableForSchoolCandidate||
    plan?.kind!=='reference-only'||plan.district!=='PROSPER'||plan.year!=='2026–27'||
    !Array.isArray(plan.missing)||plan.missing.length!==0||
    !Array.isArray(plan.candidates)||plan.candidates.length!==3||
    raw?.district!=='PROSPER'||raw.status!=='current'||
    !Array.isArray(raw.features)||raw.features.length!==3)return null;
 const expected=new Map(),seen=new Set();
 const levels={'초등':'elementary','중등':'middle','고등':'high'};
 for(const item of plan.candidates){
  const level=levels[item?.level];
  if(!level||expected.has(level)||typeof item.school!=='string'||
     !/^043912[0-9]{3}$/.test(String(item.campusId||''))||
     !/^[0-9]{3}$/.test(String(item.schoolCode||'')))return null;
  expected.set(level,item);
 }
 if(expected.size!==3)return null;
 for(const feature of raw.features){
  const p=feature?.properties,g=feature?.geometry;
  const item=expected.get(p?.gradeLevel);
  if(feature?.type!=='Feature'||!item||seen.has(p.gradeLevel)||
     !['Polygon','MultiPolygon'].includes(g?.type)||!Array.isArray(g.coordinates)||!g.coordinates.length||
     p.sourceDistrict!=='PROSPER'||p.current!==true||p.sourceYearConfirmed!==true||
     p.schoolYear!=='2026–27'||p.sourceVintage!=='2026–27'||
     p.school!==item.school||String(p.campusId)!==item.campusId||
     String(p.schoolCode)!==item.schoolCode)return null;
  seen.add(p.gradeLevel);
 }
 return seen.size===3?raw.features:null;
}
let prosperReferenceZoneGroup=null;
function drawProsperAddressReferenceZones(selected){
 prosperReferenceZoneGroup?.clearLayers();
 const raw=selected&&typeof schoolAssignmentFor==='function'?schoolAssignmentFor(selected):null;
 const features=prosperReferenceZonePlan(selected,raw);
 if(!features||!map)return false;
 if(!prosperReferenceZoneGroup)prosperReferenceZoneGroup=L.layerGroup().addTo(map);
 const colors={elementary:'#12a394',middle:'#4387d1',high:'#c7833b'};
 for(const feature of features){
  const level=feature.properties.gradeLevel,school=feature.properties.school;
  // Non-interactive dashed outlines distinguish GIS references from certified zones.
  L.geoJSON(feature,{interactive:false,style:{
   color:colors[level],weight:2,dashArray:'6 5',fillColor:colors[level],fillOpacity:.055
  }}).addTo(prosperReferenceZoneGroup);
 }
 return true;
}
function drawHomeAssignmentMap(){
 if(!map||!homeZoneGroup)return;
 homeZoneGroup.clearLayers();
 prosperReferenceZoneGroup?.clearLayers();
 const selected=typeof home!=='undefined'&&home?home:null;
 const status=el('homeMapAssignmentStatus');
 if(!selected){if(status)status.textContent='';return;}
 const assignment=selected.assignment;
 // Public 2026–27 Prosper GIS is authorized for a labelled REFERENCE overlay,
 // not a verified address-specific enrollment decision. No third-party request.
 const referenceVisible=drawProsperAddressReferenceZones(selected);
 if(referenceVisible){
  if(status){
   status.textContent='Prosper 2026–27 공식 GIS 기반 초·중·고 참고 경계 3개 표시 · 실제 주소별 배정 미인증 · 아파트·전학·학년 예외는 공식 검색기에서 확인하세요.';
   status.dataset.evidence='prosper-2026-gis-reference';
   status.dataset.visible='true';
  }
  return;
 }
 // Do not promote source-backed reference GIS into residential enrollment.
 if(window.ConditionalSchoolRelease?.decide?.(assignment)?.allowed!==true){
  if(status){
   status.textContent='주소별 자동 배정은 아직 인증되지 않았습니다. 학군 공식 Finder를 이용하세요. 지도 참조 경계는 학교 배정 확정이 아닙니다.';
   status.dataset.evidence='conditional-hold';
   status.dataset.visible='false';
  }
  return;
 }
 const mode=assignment?.district?districtZoneDisplay(assignment.district,state.liveFinder):'historical';
 const plan=window.HomeAssignmentMap?.plan(assignment,mode);
 if(!plan){if(status)status.textContent='지도 학교 후보 표시 기능을 불러오지 못했습니다.';return;}
 const visible=plan.features.length>0&&state.showHistoric;
 if(visible){
  const current=plan.kind==='current-gis';
  L.geoJSON({type:'FeatureCollection',features:plan.features},{
   interactive:false,
   style:{color:current?'#087f69':'#285ac0',weight:4,
    dashArray:plan.review?'5 5':current?null:'9 5',
    fillColor:current?'#70cbb4':'#8db6f8',fillOpacity:.20}
  }).addTo(homeZoneGroup);
 }
 if(status){
  status.textContent=plan.message+(plan.features.length&&!state.showHistoric?' 배정 경계 표시 토글이 꺼져 있습니다.':'');
  status.dataset.evidence=plan.kind;
  status.dataset.visible=String(visible);
 }
}
// Run only upon an explicit address selection, never on a map move/async reload.
function focusHomeAssignedSchools(){
 if(!map||!home||!state.showSchools||!home.geocodeQuality?.usableForSchoolCandidate)return;
 const view=addressSchoolView();
 const approved=window.ConditionalSchoolRelease?.decide?.(home.assignment)?.allowed===true;
 const schools=approved?state.schools.filter(s=>s.ll&&homeSchoolMatches(s)):
  view?.kind==='manual'?view.schools.filter(s=>Array.isArray(s.ll)&&s.ll.length===2&&s.ll.every(Number.isFinite)):
  referenceCandidateSchoolLocations(view);
 if(!schools.length||schools.length>12)return;
 const all=[home.ll,...schools.map(s=>s.ll)];
 if(all.some(ll=>!Array.isArray(ll)||ll.length!==2||!ll.every(Number.isFinite)))return;
 const bounds=L.latLngBounds(all);
 // Do not zoom to a stale or cross-district outlier. Geometry is for display only.
 if(bounds.getNorthEast().distanceTo(bounds.getSouthWest())>70000)return;
 map.stop();map.fitBounds(bounds,{maxZoom:13,padding:[55,55],animate:false});
}

// Cache per-ZIP geometries and school membership; invalidate on layer or point changes.
const schoolZipGeometries=new Map(),schoolZipMembership=new WeakMap();
function schoolScopeZipCandidates(){
 const scope=el('schoolScope').value;
 if(scope==='all')return null;
 if(scope==='zip')return [state.zip];
 const county=countyData?.zipCounty?.[state.zip];
 return county?DATA.filter(d=>countyData.zipCounty[d.z]===county).map(d=>d.z):[];
}
function schoolWithinScope(s,zips=schoolScopeZipCandidates()){
 if(zips===null)return true;
 if(!s.ll)return false;
 return zips.some(zip=>{
  const layer=state.polys[zip];
  if(!layer||!layer.getBounds().contains(s.ll))return false;
  let spatial=schoolZipGeometries.get(zip);
  if(!spatial||spatial.layer!==layer){
   const geo=layer.toGeoJSON();
   spatial={layer,geometries:(geo.features||[geo]).map(f=>f.geometry).filter(Boolean)};
   schoolZipGeometries.set(zip,spatial);
  }
  let results=schoolZipMembership.get(s);
  if(!results){results=new Map();schoolZipMembership.set(s,results);}
  const prior=results.get(zip);
  if(prior?.spatial===spatial&&prior.lat===s.ll[0]&&prior.lng===s.ll[1])return prior.inside;
  const inside=spatial.geometries.some(g=>geometryContains([s.ll[1],s.ll[0]],g));
  results.set(zip,{spatial,lat:s.ll[0],lng:s.ll[1],inside});
  return inside;
 });
}
function drawList(){const view=addressSchoolView(),scopeZips=schoolScopeZipCandidates(),schoolIndexes=new Map(state.schools.map((s,i)=>[s,i]));let items=view?view.schools.slice():state.schools.filter(s=>schoolWithinScope(s,scopeZips)&&(state.level==='all'||s.type===state.level)&&schoolPassesRatingFilter(s)&&(!state.schoolQuery||s.name.toLowerCase().includes(state.schoolQuery)));const railReference=!!view&&['gis-reference','mckinney-reference','allen-reference'].includes(view.kind);if(railReference)items=referenceCandidateSchoolRecords(view);const box=el('schoolList');box.classList.toggle('broad',!view&&el('schoolScope').value!=='zip');const notice=el('schoolAddressNotice');if(notice){notice.hidden=!view;if(view)notice.textContent=view.kind==='certified'?'공식 검증된 배정학교만 표시합니다. 학교 건물의 ZIP은 배정 구역이 아닙니다.':view.kind==='manual'?'공식 Finder 결과를 직접 선택한 학교만 표시합니다. 주소별 배정은 독립 인증되지 않았습니다.':view.kind==='allen-reference'?'Allen 공식 주소표 학교명 후보입니다(학년도 미표기). 다른 ZIP 학교는 숨기며 실제 배정은 교육청에서 확인해야 합니다.':view.kind==='mckinney-reference'?'주소의 공식 GIS 경계에서 계산한 예상 학교를 표시합니다. 실제 등록 배정은 교육청에서 확인하며, 다른 ZIP 학교는 숨겼습니다.':view.kind==='gis-reference'?'아래는 공식 GIS 경계와 학교 목록이 연결된 참고 후보입니다. 실제 배정학교로 인증되지 않았으며 ZIP 안의 다른 학교는 숨겼습니다.':'주소별 배정 미확인 · 같은 ZIP 안의 다른 학교를 모두 숨겼습니다. 위의 배정학교 확인 버튼을 사용하세요.';}const groups=[['elementary','초등학교'],['middle','중학교'],['high','고등학교'],['other','기타 학교']];box.innerHTML=items.length?'<div class="school-groups">'+groups.map(([type,label])=>{const group=items.filter(s=>(['elementary','middle','high'].includes(s.type)?s.type:'other')===type).sort((a,b)=>{const ar=scoreRecord(a.name,a.district),br=scoreRecord(b.name,b.district),order={'A':0,'B':1,'C':2,'D':3,'F':4};return (order[ar?.rating]??5)-(order[br?.rating]??5)||((br?.score??-1)-(ar?.score??-1))||a.name.localeCompare(b.name)});if(!group.length)return '';return `<section class="school-group"><h3>${label} · ${group.length}</h3>${group.map(s=>{const r=scoreRecord(s.name,s.district),grade=r&&['A','B','C','D','F'].includes(r.rating)?'grade-'+r.rating.toLowerCase():'nr',zone=schoolZoneInfo(s);return `<button class="school ${state.selectedSchool===s?'school-map-selected':''} ${typeof home!=='undefined'&&home&&view?.kind==='certified'&&homeSchoolMatches(s)?'home-match':''}" aria-pressed="${state.selectedSchool===s}" data-sid="${schoolIndexes.get(s)}"><span><b>${escape(s.name)}${view?(view.kind==='certified'?'<span class="match-label">공식 검증 배정학교</span>':railReference?'<span class="other-label">'+(view.kind==='allen-reference'?'공식 주소표 후보 · 학년도 미표기':view.kind==='mckinney-reference'?'GIS 예상 학교 · 공식 확인 별도':'GIS 참고 후보 · 배정 미인증')+'</span>':'<span class="other-label">직접 선택 · 배정 미인증</span>'):''}</b><small>${gradeTag(s)} · ${escape(s.districtName||s.district||'배정 학군 확인 필요')}${s.ll?' · 클릭하면 학교 위치 강조':' · 위치 미확인 · 클릭 시 주소 좌표 확인'}</small><small class="school-zone-label ${zone.kind}">${escape(zone.label)}</small></span><span class="score ${grade}">${escape(ratingText(r,s))}</span></button>`}).join('')}</section>`}).join('')+'</div>':view?'<div class="muted" role="status" style="padding:14px">'+(['gis-reference','mckinney-reference','allen-reference'].includes(view.kind)?'공식 출처 후보에 연결된 학교 위치 정보가 없습니다. 집주소의 공식 배정은 교육청 Finder에서 확인하세요.':'주소별 배정학교 미확인 · ZIP 안에 있는 다른 학교를 배정학교로 표시하지 않습니다. 학군 공식 Finder에서 확인해 주세요.')+'</div>':'<div class="muted" style="padding:14px">검색 결과 없음</div>';el('schoolCount').textContent=view?(items.length?items.length+'개 · '+(view.kind==='certified'?'배정 검증':view.kind==='allen-reference'?'주소표 참고 후보':view.kind==='mckinney-reference'?'GIS 예상 학교':view.kind==='gis-reference'?'GIS 참고 후보':'직접 선택'):view.kind==='allen-reference'?'주소표 참고 후보 '+view.candidates.length+'개 · 배정 미확인':['gis-reference','mckinney-reference'].includes(view.kind)?'GIS 참고 후보 '+view.candidates.length+'개 · 배정 미확인':'배정 미확인'):items.length+'개 학교'}


function zoneNameKey(name){
 return String(name||'').toLowerCase().replace(/\b(dr|doctor|elementary|middle|senior|sr|high|school|campus)\b/g,'').replace(/[^a-z0-9]+/g,' ').trim().replace(/\s+/g,' ');
}
function convertFriscoZones(data){
 const types={'Elementary':'elementary','Middle School':'middle','High School':'high'};
 if(!Array.isArray(data)||!data.length)throw Error('Frisco 경계 데이터 형식 오류');
 return data.map((z,i)=>{
  if(!z.name||!z.grades||!types[z.type]||!Array.isArray(z.border)||!z.border.length)throw Error('Frisco 경계 항목 오류 '+i);
  const coordinates=z.border.map(poly=>poly.map(ring=>{
   if(!Array.isArray(ring)||ring.length<3)throw Error('Frisco 경계 좌표 오류 '+i);
   const points=ring.map(([lng,lat])=>{
    if(!Number.isFinite(lng)||lng>=-96||lng<=-98||!Number.isFinite(lat)||lat<=32||lat>=34)throw Error('Frisco 경계 좌표 범위 오류 '+i);
    return [lng,lat];
   });
   const a=points[0],b=points[points.length-1];
   if(a[0]!==b[0]||a[1]!==b[1])points.push(a);
   return points;
  }));
  return {type:'Feature',properties:{school:z.name,gradeLevel:types[z.type],grades:z.grades,sourceVintage:'2026–27',address:z.address,location:z.location},geometry:{type:'MultiPolygon',coordinates}};
 });
}
// Official Lewisville locator embeds Web Mercator rings; preserve islands and holes.
// Same MetroStudy finder format serves Lewisville and McKinney ISD; cfg holds
// the district-specific layer titles, elementary field, TEA prefix and vintage.
const LEWISVILLE_FINDER={label:'루이스빌',prefix:'061902',layers:[['Elementary_Boundaries','ELEM_PLAN1','elementary'],['Middle_Boundaries','MID_NAME','middle'],['High_Boundaries','HIGH_NAME','high']],vintage:level=>level==='high'?'공식 검색기 연결 · 고등 레이어 2025–26 표기':'공식 검색기 연결 · 학년도 미확인'};
const MCKINNEY_FINDER={label:'매키니',prefix:'043907',layers:[['Elementary Boundaries','ELEM_NAME','elementary'],['Middle Boundaries','MID_NAME','middle'],['High Boundaries','HIGH_NAME','high']],vintage:()=>'2026–27 공식 School Zone Finder'};
function convertMetrostudyZones(webmap,cfg=LEWISVILLE_FINDER){
 const specs=cfg.layers;
 // The locator's Schools layer uses the three-digit TEA campus suffix. Only use
 // a campus identity when its locator name and school level are unambiguous.
 const campusIndex=new Map(),classes={ELEM:'elementary',MID:'middle',HIGH:'high'};
 const campuses=webmap.operationalLayers?.find(l=>l.title==='Schools')?.featureCollection?.layers?.[0]?.featureSet?.features||[];
 for(const f of campuses){const a=f.attributes||{},level=classes[a.CLASS],n=String(a.NAME||'').trim().toUpperCase(),id=Number(a.CAMPUS_ID);if(!level||!n||!Number.isInteger(id)||id<1||id>999)continue;const k=level+'|'+n,items=campusIndex.get(k)||[];items.push(cfg.prefix+String(id).padStart(3,'0'));campusIndex.set(k,items)}
 const out=[];for(const [title,field,level] of specs){const layer=webmap.operationalLayers?.find(l=>l.title===title)?.featureCollection?.layers?.[0];if(!layer?.featureSet?.features)throw Error(cfg.label+' 경계 레이어 없음: '+title);
 for(const f of layer.featureSet.features){const name=f.attributes?.[field];if(!name||!f.geometry?.rings?.length)continue;
 const rings=f.geometry.rings.filter(r=>r.length>=4).map(r=>r.map(([x,y])=>{const ll=L.CRS.EPSG3857.unproject(L.point(x,y));return [ll.lng,ll.lat]}));
 const area=r=>Math.abs(r.reduce((v,p,i)=>{const q=r[(i+1)%r.length];return v+p[0]*q[1]-q[0]*p[1]},0));
 const ordered=rings.map(r=>({r,area:area(r),parent:null,depth:0})).sort((a,b)=>b.area-a.area);
 for(let i=0;i<ordered.length;i++){const child=ordered[i];const parents=ordered.slice(0,i).filter(p=>ringContains(child.r[0],p.r));if(parents.length){child.parent=parents.reduce((a,b)=>a.area<b.area?a:b);child.depth=child.parent.depth+1}}
 const polys=ordered.filter(r=>r.depth%2===0).map(r=>[r.r,...ordered.filter(h=>h.parent===r&&h.depth%2===1).map(h=>h.r)]);if(!polys.length)continue;
 const ids=campusIndex.get(level+'|'+String(name).trim().toUpperCase())||[];
 const sourceYearRaw=f.attributes?.SCHL_YEAR??null;
 const sourceYear=typeof sourceYearRaw==='string'&&/^\d{4}[-–]\d{2}$/.test(sourceYearRaw)?sourceYearRaw.replace('–','-'):null;
 const yearVerified2627=cfg===MCKINNEY_FINDER&&level==='elementary'&&sourceYear==='2026-27';
 out.push({type:'Feature',properties:{school:name,gradeLevel:level,campusId:ids.length===1?ids[0]:null,sourceVintage:cfg.vintage(level,sourceYear),sourceYearRaw,sourceYear,verifiedYear:yearVerified2627?'2026-27':null,yearVerified2627},geometry:{type:'MultiPolygon',coordinates:polys}});
 }}return out;
}
// External finders (Frisco, MetroStudy for Lewisville/McKinney, Plano ArcGIS)
// are read live. Without a limit, one hung server keeps Promise.all pending
// and every district shows "loading" forever. Timeout -> error message +
// official finder link (Plano falls back to its stored copy).
const ZONE_FETCH_TIMEOUT_MS=window.__zoneFetchTimeoutMs||20000;
const zoneFetch=(url,opt={})=>window.TxBoundedJson.requestJson(url,{...opt,timeoutMs:ZONE_FETCH_TIMEOUT_MS})
 .then(body=>({ok:true,status:200,json:async()=>body}));
let zoneDatasetResults=[],zoneDatasetMessages={};
function notifySchoolSourceStatus(){
 if(window.dispatchEvent&&window.CustomEvent)window.dispatchEvent(new CustomEvent('schoolsourcechange'));
 if(state.selectedSchool)drawBoundary();
 drawSchools();drawList();
}
async function loadBoundaryData(onlyDistricts=null){
 // Keep the separately published official feeder chains independent of live GIS.
 // Missing/invalid reference never silently validates an address assignment.
 const allowed=['FISD','LISD','PISD_LOOKUP','043907','PROSPER','AISD'];
 const selectedKeys=new Set(Array.isArray(onlyDistricts)?onlyDistricts.filter(x=>allowed.includes(x)):allowed);
 if(!selectedKeys.size)return;
 state.zoneReady=false;
 state.sourceStatus??={};state.sourceStatus.CFB??={polygon:'error',feeder:'not-required',errorCode:'no-authorized-source'};
 if(!Array.isArray(onlyDistricts))zoneDatasetMessages={};
 const revisions=new Map();
 for(const district of selectedKeys){
  const progress={polygon:'loading',feeder:district==='PISD_LOOKUP'?'loading':'not-required'};
  state.sourceStatus[district]=progress;revisions.set(district,progress);
  delete state.zoneLoadErrors[district];state.liveFinder[district]=false;
 }
 const feederRevision=revisions.get('PISD_LOOKUP');
 if(feederRevision)state.planoFeederReference=null;
 const feederPromise=feederRevision&&window.TxBoundedJson.requestJson('./plano-official-feeder-reference-2026.json',{cache:'no-store'})
  .then(j=>{if(state.sourceStatus.PISD_LOOKUP!==feederRevision)return;if(!validPlanoFeederReference(j))throw Error('unexpected feeder source');state.planoFeederReference=j;state.sourceStatus.PISD_LOOKUP.feeder='ready'})
  .catch(err=>{if(state.sourceStatus.PISD_LOOKUP!==feederRevision)return;state.planoFeederReference=null;state.sourceStatus.PISD_LOOKUP.feeder='error';console.warn('Plano feeder source unavailable',err)})
  .finally(()=>{if(state.sourceStatus.PISD_LOOKUP!==feederRevision)return;if(state.zoneReady){renderBoundaryDatasetStatus();if(typeof refreshHomeSchools==='function')refreshHomeSchools()}notifySchoolSourceStatus()});
 const sources=[
  {district:'FISD',url:'https://static.friscoisd.org/js/json/school.borders.2627.json',label:'프리스코 2026–27 (공식 검색기)'},
  {district:'LISD',url:'https://portal.metrostudygis.com/arcgis/sharing/rest/content/items/03c099e24d304c4fa0f4ce8a76c10062/data?f=json',label:'루이스빌 현재 공식 Finder 지도 (고등학교 2025–26 표기)'},
  {district:'PISD_LOOKUP',url:'./plano-locator-reference.geojson',label:'플레이노 현재 공식 Finder GIS (원본 2025–26)'},
  {district:'043907',url:'https://portal.metrostudygis.com/arcgis/sharing/rest/content/items/23b28d101ba947498650f6c7b9ef251b/data?f=json',label:'매키니 2026–27 공식 School Zone Finder'},
  {district:'PROSPER',url:'./prosper-attendance-2026.geojson',label:'프로스퍼 2026–27 (공식 검색기 · 31개 학교 배정구역)'},

  {district:'AISD',url:'./allen-attendance-historical.geojson',label:'Allen 2019·2023'}
 ];
 const activeSources=sources.filter(x=>selectedKeys.has(x.district));
 const results=await Promise.all(activeSources.map(async x=>{
  const revision=revisions.get(x.district);
  try{
   if(x.district==='PISD_LOOKUP'){
     try{
      const zones=await loadPlanoLiveFinder(zoneFetch);if(state.sourceStatus[x.district]!==revision)return null;
      state.zoneData.PISD_LOOKUP=zones;state.liveFinder.PISD_LOOKUP=true;
      return x.label+': '+zones.length+'개 · 공식 서비스 실시간 확인';
     }catch(err){console.warn('Plano official Finder live read failed; cached reference only',err)}
    }
    const r=await zoneFetch(x.url,{cache:'no-store'});
   if(!r.ok)throw Error('HTTP '+r.status);
   const j=await r.json();if(state.sourceStatus[x.district]!==revision)return null;
   if(x.district==='FISD')state.zoneData.FISD=convertFriscoZones(j);
   else if(x.district==='LISD'){state.zoneData.LISD=convertMetrostudyZones(j,LEWISVILLE_FINDER);if(state.zoneData.LISD.length<19)throw Error('Incomplete Lewisville Finder map');state.liveFinder.LISD=true;}
   else if(x.district==='043907'){
    // Every elementary piece must carry the finder's 2026-27 school year.
    const elem=j.operationalLayers?.find(l=>l.title==='Elementary Boundaries')?.featureCollection?.layers?.[0]?.featureSet?.features||[];
    if(!elem.length||elem.some(f=>f.attributes?.SCHL_YEAR!=='2026-27'))throw Error('매키니 2026–27 학년도 검증 실패');
    const zones=convertMetrostudyZones(j,MCKINNEY_FINDER);
    const count=lv=>new Set(zones.filter(f=>f.properties.gradeLevel===lv).map(f=>f.properties.school)).size;
    if(count('elementary')<15||count('middle')!==5||count('high')!==3)throw Error('매키니 Finder 학교 수 불일치');
    state.zoneData['043907']=zones;state.liveFinder['043907']=true;
   }
   else if(x.district==='PROSPER'){
    if(j.type!=='FeatureCollection'||j.metadata?.sourceYear!=='2026–27'||j.metadata?.currentYearConfirmed!==true||j.features?.length!==31||new Set(j.features.map(f=>f.properties?.campusId)).size!==31||j.features.some(f=>f.properties?.current!==true||f.properties?.sourceDistrict!=='PROSPER'||f.properties?.sourceVintage!=='2026–27'||f.geometry?.type!=='MultiPolygon'))throw Error('프로스퍼 최신 학년도/학교별 경계 검증 실패');
    state.zoneData.PROSPER=j.features;
   }
   else{
    if(j.type!=='FeatureCollection'||!Array.isArray(j.features))throw Error('GeoJSON 형식 오류');
    state.zoneData[x.district]=j.features.filter(f=>f.geometry&&f.properties?.school);
   }
   return x.label+': '+state.zoneData[x.district].length+'개'+(x.district==='PISD_LOOKUP'?' · 저장된 과거 참고본 (현재 공식 조회 실패)':'');
  }catch(e){if(state.sourceStatus[x.district]!==revision)return null;console.error('Zone data '+x.label,e);state.zoneData[x.district]=[];state.zoneLoadErrors[x.district]=e.message;return x.label+': 오류 ('+e.message+')'}finally{
   if(state.sourceStatus[x.district]===revision){
   state.sourceStatus[x.district].polygon=state.zoneLoadErrors[x.district]?'error':'ready';
   if(state.zoneLoadErrors[x.district])state.sourceStatus[x.district].errorCode='source-unavailable';
   notifySchoolSourceStatus();
   }
  }
 }));
 // Feeder is optional and separately bounded; completed polygons stay usable.
 state.assignmentLoadFailed=Object.values(state.zoneLoadErrors).some(Boolean);state.zoneReady=Object.values(state.sourceStatus).every(x=>x.polygon!=='loading');window.refreshCandidateComparisons?.();
 results.forEach((message,i)=>{const key=activeSources[i].district;if(message&&state.sourceStatus[key]===revisions.get(key))zoneDatasetMessages[key]=message});
 zoneDatasetResults=sources.map(x=>zoneDatasetMessages[x.district]).filter(Boolean);renderBoundaryDatasetStatus();
 if(state.selectedSchool)drawBoundary();
 if(typeof refreshHomeSchools==='function')refreshHomeSchools();drawSchools();drawList();
}
function renderBoundaryDatasetStatus(){
 el('zoneDatasetStatus').innerHTML=zoneDatasetResults.map(escape).join('<br>')+
  '<br>Plano 공식 진학표 점검: '+(state.planoFeederReference?'11개 경로 로딩 완료 · 집주소별 초·중·고·Senior High 자동 대조':'검증 자료 로딩 실패 · Plano 집주소 자동 학교 강조 중단')+
  '<br><b>2026–27 GIS 독립 검증: Frisco·Prosper 2곳 · 공식 Finder 연결 GIS: Plano·Lewisville 2곳(연도 불일치 가능) · Allen 주소표 공식 조회 검증 · CFB GuideK12 공식 주소 Finder는 주소 후보 선택 후 초·중·고 결과 2건 검증. 개별 호수와 상충하는 진학표는 학군 담당자 확인이 필요합니다.</b>';
}

function addFriscoBoundarySchools(){
 for(const f of state.zoneData.FISD||[]){
  if(isRetiredCampus({district:'FISD',name:f.properties?.school}))continue;
  const p=f.properties, key=zoneNameKey(p.school).replace(/\bk\s*4\b/g,'').trim();
  const ll=p.location&&Number.isFinite(p.location.lat)&&Number.isFinite(p.location.lng)?[p.location.lat,p.location.lng]:null;
  const existing=state.schools.find(s=>s.district==='FISD'&&s.type===p.gradeLevel&&zoneNameKey(s.name).replace(/\bk\s*4\b/g,'').trim()===key);
  if(existing){if(!existing.ll&&ll)existing.ll=ll;if(!existing.address&&p.address)existing.address=p.address;continue}
  addSchool({name:p.school,type:p.gradeLevel,district:'FISD',address:p.address,ll,source:'Frisco ISD 2026–27'});
 }
 state.schools.sort((a,b)=>a.name.localeCompare(b.name));
 if(typeof refreshHomeSchools==='function')refreshHomeSchools();drawSchools();drawList();
}
function addProsperCurrentSchools(){
 addSchool({name:'Jim Bridges Middle School',type:'middle',district:'PROSPER',address:'3225 East Frontier Parkway, Prosper, TX 75078',source:'Prosper ISD 2026–27 new campus; TEA rating not established'});
 state.schools.sort((a,b)=>a.name.localeCompare(b.name));drawSchools();drawList();
}
function renderSchoolBoundaryCoverageAudit(){
 if(!state.zoneReady)return null;
 const schools=state.schools.filter(s=>['elementary','middle','high'].includes(s.type));
 const summary={total:schools.length,matched:0,missing:0,
  byDistrict:{},byReason:{},missingSchools:[],
  note:'Counts are for the live loaded campus directory and currently loaded polygon sources; they are not claims about which schools a resident can enroll in.'};
 for(const school of schools){
  const source=window.SchoolBoundaryMatch.boundarySchoolSource(school.district);
  const polygons=state.zoneData[source]||[];
  const match=window.SchoolBoundaryMatch.findSchoolBoundary(school,polygons,(name,district)=>scoreRecord(name,district));
  const reason=state.zoneLoadErrors[source]?'source-fetch-failed':match.status;
  const district=summary.byDistrict[school.district]||(summary.byDistrict[school.district]={total:0,matched:0,missing:0,reasons:{}});
  district.total++;
  if(reason==='matched'){summary.matched++;district.matched++}
  else{
   summary.missing++;district.missing++;
   summary.byReason[reason]=(summary.byReason[reason]||0)+1;
   district.reasons[reason]=(district.reasons[reason]||0)+1;
   summary.missingSchools.push({school:school.name,district:school.district,
    type:school.type,reason,availablePolygons:polygons.length});
  }
 }
 const coreCodes=['FISD','PISD','AISD','LISD','PROSPER','CFB'];
 const coreDistricts=coreCodes.map(x=>summary.byDistrict[x]||{total:0,matched:0,missing:0});
 summary.targetSix={
  districts:coreCodes,
  total:coreDistricts.reduce((n,v)=>n+v.total,0),
  matched:coreDistricts.reduce((n,v)=>n+v.matched,0),
  missing:coreDistricts.reduce((n,v)=>n+v.missing,0),
  missingSchools:summary.missingSchools.filter(x=>coreCodes.includes(x.district))
 };
 summary.otherDistricts={total:summary.total-summary.targetSix.total,
  missing:summary.missing-summary.targetSix.missing};
 window.schoolBoundaryCoverage=summary;
 const target=el('schoolBoundaryCoverageAudit');
 if(target){
  const reasonLabels={'no-district-polygon-source':'학교별 경계 GIS 미연결',
   'no-grade-polygon-source':'해당 학교급 경계 없음',
   'school-not-in-polygon-source':'학교명·도형 원본 불일치 또는 미수록',
   'special-campus-no-standard-zone':'선발·학년전용·전환 학교',
   'source-fetch-failed':'이번 세션 지도 원본 로딩 실패',
   'not-a-zoned-campus':'일반 배정학교 이외 유형'};
  target.replaceChildren();
  const title=document.createElement('strong');
  title.textContent='주요 6개 학군 '+summary.targetSix.total+'개 중 지도 경계 표시 '+summary.targetSix.matched+
   '개 · 미표시 '+summary.targetSix.missing+'개';
  target.appendChild(title);
  const reasons=document.createElement('div');reasons.className='source';
  const coreReasons={};
  for(const item of summary.targetSix.missingSchools)coreReasons[item.reason]=(coreReasons[item.reason]||0)+1;
  reasons.textContent=Object.entries(coreReasons)
   .map(([reason,count])=>(reasonLabels[reason]||reason)+' '+count+'개').join(' · ')||'미표시 사유 없음';
  target.appendChild(reasons);
  const note=document.createElement('small');note.className='source';
  note.textContent='현재 로드된 학교·경계 원본 기준. 6개 학군 외 학교 '+summary.otherDistricts.total+'개는 별도 범위로 집계(현재 배정 GIS 미지원 '+summary.otherDistricts.missing+'개). 개별 학교 선택 시 사유 각주를 표시하며, 배정선을 추측해 만들지 않습니다.';
  target.appendChild(note);
 }
 return summary;
}
window.getSchoolBoundaryCoverage=()=>window.schoolBoundaryCoverage||renderSchoolBoundaryCoverageAudit();
function drawBoundary(){
 if(!map)return;
 ++boundarySeq;zoneGroup.clearLayers();
 const s=state.selectedSchool;
 if(!s){renderSchoolZoneMapHint(null,null);return;}
 const note=el('zoneNotice');
 const zoneDisplay=schoolDisplayMode(s);
 const officialYear=zoneDisplay==='official',finderLinked=zoneDisplay==='finder';
 const historical=!officialYear&&!finderLinked;
 const sourceFailed=!!state.zoneLoadErrors[districtZoneKey(s.district)];
 if(!sourceFailed&&((historical&&!state.showOldZones)||(!historical&&!state.showHistoric))){
   if(note)note.textContent='배정 경계선 표시를 직접 끈 상태입니다. 학교·학군 설정에서 해당 경계선 표시를 켜면 지도에 표시합니다.';
   return;
 }
 const geo=sourceFailed?[]:state.zoneData[districtZoneKey(s.district)]||[];
 const match=window.SchoolBoundaryMatch.findSchoolBoundary(s,geo,(name,district)=>scoreRecord(name,district));
 renderSchoolZoneMapHint(s,schoolZoneInfo(s));
 const found=match.features;
 if(found.length){
  const current=officialYear;
  const layer=L.geoJSON({type:'FeatureCollection',features:found},{style:{color:current?'#087f69':finderLinked?'#285ac0':'#d37125',weight:3,dashArray:current||finderLinked?null:'7 5',fillColor:current?'#70cbb4':finderLinked?'#8db6f8':'#ffc078',fillOpacity:.25}}).addTo(zoneGroup);
  if(layer.getBounds().isValid())map.fitBounds(layer.getBounds(),{padding:[28,28],maxZoom:13});
  const yrs=[...new Set(found.map(f=>f.properties?.sourceVintage).filter(Boolean))].join(', ');
  const grades=[...new Set(found.map(f=>f.properties?.grades).filter(Boolean))].join(', ');
  if(note)note.innerHTML=s.district==='043907'&&officialYear?'<b>McKinney ISD 2026–27 공식 School Zone Finder 배정구역</b> · 2025년 12월 교육위원회 승인 지도 기준입니다. 5·8·12학년 기존 학교 유지(grandfather) 등 예외가 있으니 실제 주소는 학군 Finder로 확인하세요.':s.district==='043907'?'<b>McKinney 공식 Finder 참고 GIS</b> · '+escape(yrs)+' · 중·고등학교의 2026–27 현행성은 별도 확인이 필요합니다. 실제 주소와 학년은 공식 Finder에서 확인하세요.':s.district==='PISD'&&finderLinked?'<b>Plano 현행 공식 Finder가 사용하는 배정선</b> · 원본 레이어는 2025–26 명칭입니다. 실제 주소·학년·호수는 Finder로 확인하세요.':s.district==='LISD'&&finderLinked?'<b>Lewisville 현행 공식 Finder가 사용하는 배정선</b> · 고등 레이어의 내부 연도는 2025–26. 실제 주소·아파트 호수는 Finder로 확인하세요.':s.district==='PROSPER'?'<b>Prosper 공식 검색기 배정구역 2026–27 · '+escape(yrs)+'</b> · 초등 20개, 중등 7개, 고등 4개 전체 구역 원본을 학군 검색기 좌표와 교차 검증했습니다. 녹색 도형은 배정구역 참고이며 실제 집 주소·학년·특수 프로그램/예외·등록 자격은 공식 Prosper ISD 검색기로 확인하세요.':current?'<b>Frisco 공식 검색기 경계 '+escape(yrs)+'</b> · 녹색 도형, 학년 '+escape(grades)+(grades.includes(',')?' (여러 학년의 구역을 함께 표시)':'')+'. 배정 예외와 정원 제한이 있을 수 있으므로 학군에 최종 확인하세요.':'<b style="color:#ab531b">공식 GIS 참고 경계 · 원본 표기 '+escape(yrs)+(s.district==='AISD'?' · 갱신연도(최초 공개일 미확인)':'')+' · 현재 배정 미인증</b> · 주황색 점선 '+found.length+'개 도형 표시. 실제 2026–27 배정은 해당 주소로 공식 학군 검색에서 확인하세요.';
  if(note&&s.district==='FISD'&&window.SchoolBoundaryMatch.boundarySchoolKey(s.name)==='isbell'){
   const gradeLabels=[...new Set(found.map(f=>f.properties?.grades).filter(Boolean))];
   const explain=document.createElement('small');explain.className='source boundary-footnote';
   explain.textContent='Isbell 세부 학년 주의: 현재 연결된 공식 도형 '+found.length+'개는 '+(gradeLabels.join(', ')||'학년 미표기')+' 구역입니다. 전체 K–5 구역을 나타낸다는 뜻이 아니며, 2026–27 공식 주소 검색에서 정확한 학년별 배정을 확인하세요.';
   note.appendChild(explain);
  }
  if(note&&s.district==='PISD'&&/\bJackson\b/i.test(s.name))note.innerHTML+='<br><b>Jackson Elementary 진학 경로 예외:</b> Coit Rd 동쪽은 Wilson Middle → Vines High → Plano Senior, 서쪽은 Frankford Middle → Shepton High → Plano West Senior입니다. 정확한 주소로 학군 공식 SchoolFinder를 확인하세요.';
 }else if(!schoolSourceReady(s.district)&&districtInfo(s.district)?.zoneKey){
  if(note)note.textContent='배정구역 데이터를 불러오는 중입니다…';
 }else if(note){
  const source=window.SchoolBoundaryMatch.boundarySchoolSource(s.district);
  const loadError=state.zoneLoadErrors[source]||null;
  const sourceVintage=[...new Set(geo.map(f=>f.properties?.sourceVintage).filter(Boolean))].join(', ');
  const failure=window.SchoolBoundaryMatch.boundaryMissingExplanation(s,match,sourceVintage,loadError);
  note.replaceChildren();
  const heading=document.createElement('strong');heading.textContent=failure.reason;note.appendChild(heading);
  const footnote=document.createElement('small');footnote.className='source boundary-footnote';
  footnote.textContent='경계 미표시 각주 · '+failure.footnote;note.appendChild(footnote);
  if(failure.sourceUrl&&window.TrustedLinkPolicy?.official(failure.sourceUrl)){
   const sourceLink=document.createElement('a');sourceLink.href=window.TrustedLinkPolicy.official(failure.sourceUrl);
   sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.className='cardlink';
   sourceLink.textContent=failure.sourceLinkLabel||'미표시 원인 공식 근거 확인';note.appendChild(sourceLink);
  }
 }
}

const OFFICES={capitalone:'7933 Preston Road, Plano, TX 75024',usaa:'7300 Parkwood Blvd, Plano, TX 75024',schwab:'3000 Schwab Way, Westlake, TX 76262',fidelity:'1 Destiny Way, Westlake, TX 76262'};
function savedCommuteFor(zip){return null}
function averageMinutes(values){return Array.isArray(values)&&values.length===2&&values.every(Number.isFinite)?Math.round((values[0]+values[1])/120):null}
function commuteTableText(zip){const r=savedCommuteFor(zip);if(r){const am=averageMinutes(r.outbound),pm=averageMinutes(r.return);return am===null||pm===null?'미확인':`${am}분 · ${pm}분`}return state.times[zip]===undefined?'—':`도로망 ${Math.round(state.times[zip])}분`}
function showSavedCommute(){const box=el('commuteCache');if(!box)return;box.textContent='목적지 검색 시 입력한 목적지 주소가 OpenStreetMap Nominatim에, ZIP 대표점과 목적지 좌표가 OSRM 경로 서버에 전송됩니다. 집 주소나 개인정보는 목적지 칸에 입력하지 마세요. 직접 계산은 교통량을 반영하지 않습니다. Google Maps에서 출발 요일과 시간을 선택해 확인할 수 있습니다. ';if(el('destination').value.trim()){for(const [label,reverse] of [['출근 경로 ↗',false],['퇴근 경로 ↗',true]]){const a=document.createElement('a');a.href=gmaps(getZip(),reverse);a.target='_blank';a.rel='noopener';a.textContent=label;a.style.marginRight='12px';box.appendChild(a)}}}
async function loadSavedCommute(){showSavedCommute()}

let zipCommutePending=null;
function invalidateZipCommute({keepDestination=false}={}){
 window.TxCommuteOperations.invalidate();
 routeRequestSeq++;
 zipCommutePending=null;
 state.times={};
 if(!keepDestination)state.dest=null;
 if(routeGroup)routeGroup.clearLayers();
 if(!keepDestination&&map&&targetMarker){map.removeLayer(targetMarker);targetMarker=null}
 window.clearCommuteRouteDistance?.();
 const button=el('calcCommute');if(button)button.disabled=false;
 const homeButton=el('homeRoute');if(homeButton)homeButton.disabled=false;
}
function isCurrentZipCommute(operation){
 return window.TxCommuteOperations.isCurrent(operation)
  &&operation.snapshot.zip===state.zip
  &&operation.snapshot.address===el('destination').value.trim();
}
function beginZipCommute(){
 const address=el('destination').value.trim();
 if(zipCommutePending&&isCurrentZipCommute(zipCommutePending))return null;
 invalidateZipCommute();
 const d=getZip();
 const operation=window.TxCommuteOperations.begin({mode:'zip',address,zip:d.z,origin:{...d,ll:[...d.ll]}});
 zipCommutePending=operation;el('calcCommute').disabled=true;
 return operation;
}
async function calcCommute(){if(typeof home!=='undefined'&&home&&homeZipMatches(home.ll).some(d=>d.z===state.zip)){const origin=home,zip=state.zip,address=el('destination').value.trim(),task=calculateHomeCommute(),version=homeVersion;await task;if(home!==origin||homeVersion!==version||state.zip!==zip||el('destination').value.trim()!==address)return;el('routeStatus').textContent=state.zip+' · '+(el('homeRouteStatus')?.textContent||'집 주소 경로를 확인하지 못했습니다.');return}if(typeof homeRouteLayer!=='undefined'&&homeRouteLayer)homeRouteLayer.clearLayers();let addr=el('destination').value.trim();if(!addr){toast('회사 주소 또는 목적지를 먼저 입력해주세요.');return}const operation=beginZipCommute();if(!operation)return;el('routeStatus').textContent='목적지 위치 확인 중…';try{const q=new URLSearchParams({q:/\b(TX|Texas)\b/i.test(addr)?addr:addr+', Texas',format:'jsonv2',limit:'1',countrycodes:'us'});let j=await window.TxProviderRequests.requestJson('nominatim','https://nominatim.openstreetmap.org/search?'+q,{signal:operation.signal});if(!isCurrentZipCommute(operation))return;if(!j.length)throw Error('주소를 찾을 수 없습니다. 더 구체적인 주소를 입력하세요');let p=[+j[0].lat,+j[0].lon];state.dest={ll:p,address:j[0].display_name};routeGroup.clearLayers();if(targetMarker)map.removeLayer(targetMarker);targetMarker=L.marker(p,{icon:window.workDestinationIcon(L)}).addTo(map).bindPopup('통근 목적지: '+escape(addr));el('routeStatus').textContent='도로망 기반 ZIP별 시간을 계산 중…';const commuteData=[operation.snapshot.origin];const coords=commuteData.map(d=>d.ll).concat([p]).map(ll=>ll[1].toFixed(6)+','+ll[0].toFixed(6)).join(';');let base='https://router.project-osrm.org/table/v1/driving/'+coords;let qs=new URLSearchParams({sources:commuteData.map((_,i)=>i).join(';'),destinations:String(commuteData.length),annotations:'duration'});const result=await window.TxProviderRequests.requestJson('osrm',base+'?'+qs,{signal:operation.signal});if(!isCurrentZipCommute(operation))return;if(result.code!=='Ok')throw Error('도로 경로를 찾지 못했습니다');state.times={};commuteData.forEach((d,i)=>{const sec=result.durations?.[i]?.[0];if(Number.isFinite(sec))state.times[d.z]=sec/60});drawCommute();await drawSelectedRoute(operation);}catch(e){if(!isCurrentZipCommute(operation)||e.name==='AbortError')return;el('routeStatus').textContent='예상 시간 계산 실패: '+e.message+' (Google Maps 링크로 직접 확인 가능)'}finally{if(zipCommutePending===operation)zipCommutePending=null;if(isCurrentZipCommute(operation))el('calcCommute').disabled=false}}
function gmaps(d,reverse=false){const dest=el('destination').value.trim()||state.dest?.address||'',zipPoint=d.ll[0]+','+d.ll[1];return 'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(reverse?dest:zipPoint)+'&destination='+encodeURIComponent(reverse?zipPoint:dest)+'&travelmode=driving'}
function drawCommute(){const d=getZip(),v=state.times[d.z];el('routeStatus').innerHTML=Number.isFinite(v)?'<b>선택 ZIP 대표점 · 교통량 미반영</b><div class="commuteline"><span>'+escape(d.z+' · '+displayPlace(d.name))+'</span><b>'+Math.round(v)+'분</b><a href="'+escape(gmaps(d))+'" target="_blank" rel="noopener">Google ↗</a></div>':''}

let routeRequestSeq=0;
async function drawSelectedRoute(operation=null){if(!map||!state.dest)return;const request=operation||window.TxCommuteOperations.begin({mode:'zip',zip:state.zip,address:el('destination').value.trim()});const seq=++routeRequestSeq;routeGroup.clearLayers();const d=getZip(),p=state.dest.ll;try{const uri='https://router.project-osrm.org/route/v1/driving/'+d.ll[1]+','+d.ll[0]+';'+p[1]+','+p[0]+'?overview=full&geometries=geojson';const j=await window.TxProviderRequests.requestJson('osrm',uri,{signal:request.signal});if(!isCurrentZipCommute(request))return;if(seq!==routeRequestSeq||d.z!==state.zip)return;const line=j.routes?.[0]?.geometry;if(line){window.noteCommuteRouteDistance?.(j.routes?.[0]?.distance,'zip');L.geoJSON(line,{style:{color:'#1d57d4',weight:4,opacity:.8}}).addTo(routeGroup);const mid=line.coordinates[Math.floor(line.coordinates.length/2)],minutes=j.routes?.[0]?.duration;if(mid&&Number.isFinite(minutes))L.marker([mid[1],mid[0]],{interactive:false,icon:L.divIcon({className:'',html:'<span class="route-label">ZIP 대표점 '+Math.round(minutes/60)+'분</span>',iconSize:[120,30]})}).addTo(routeGroup)}}catch(e){if(isCurrentZipCommute(request)&&seq===routeRequestSeq&&e.name!=='AbortError')console.warn('route overlay',e)}}
// Start both independent public static datasets together, but commit rows in
// deterministic DFW-then-neighbor order before Leaflet and search UI initialize.
function loadInitialDashboardSources(){
 return Promise.allSettled([
  window.TxBoundedJson.requestJson('./dfw-demographics.json',{cache:'default'}),
  window.TxBoundedJson.requestJson('./dfw-outside-public.json',{cache:'default'})
 ]);
}

document.addEventListener('DOMContentLoaded',async()=>{
 const [dfwResult,neighborResult]=await loadInitialDashboardSources();
 try{
  if(dfwResult.status!=='fulfilled')throw dfwResult.reason;
  const j=dfwResult.value;
  if(j.year!==2024||!Array.isArray(j.data)||j.data.length!==292)throw Error('DFW 데이터 형식 오류');
  const existing=new Map(DATA.map(d=>[d.z,d]));
  for(const row of j.data){
   const prior=existing.get(row.z);
   if(prior){const name=prior.name;Object.assign(prior,row,{name})}
   else DATA.push(row);
  }
 }catch(e){
  console.error('DFW demographics:',e);
  toast('DFW 통계 데이터를 불러오지 못해 기본 21개 지역만 표시합니다.');
 }
 try{
  if(neighborResult.status!=='fulfilled')throw neighborResult.reason;
  const neighbor=neighborResult.value;
  if(!Array.isArray(neighbor.data)||!Array.isArray(neighbor.shapes?.features)||!neighbor.race||typeof neighbor.race!=='object')throw Error('주변 ZIP 데이터 형식 오류');
  outsideData=neighbor;
  for(const d of outsideData.data){Object.assign(d,outsideData.race[d.z]||{});DATA.push(d)}
 }catch(e){
  console.error('주변 ZIP 자료 오류:',e);
  toast('DFW 바깥 일부 ZIP을 불러오지 못했습니다.');
 }
 init();
});

document.addEventListener('click',event=>{const button=event.target?.closest?.('button[data-clear-school]');if(button){event.preventDefault();clearSchool()}});
