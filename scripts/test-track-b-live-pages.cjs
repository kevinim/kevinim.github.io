#!/usr/bin/env node
'use strict';
// Strict read-only smoke against the ACTUALLY DEPLOYED GitHub Pages site.
// Never submits residential addresses, records students, or rehosts GIS.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
const base=(process.env.DASHBOARD_BASE_URL||'https://kevinim.github.io/').replace(/\/?$/,'/');
const outdir='artifacts/track-b-live-pages';fs.mkdirSync(outdir,{recursive:true});
async function run(){
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 const report={target:base,checkedAt:new Date().toISOString(),status:'running',checks:[],errors:[]};
 try{
  for(const width of [1366,390]){
   const page=await browser.newPage({viewport:{width,height:850},deviceScaleFactor:1});
   const errors=[];page.on('pageerror',e=>errors.push(String(e?.message||e)));
   await page.goto(base+'?track-b-live-qa='+Date.now(),{waitUntil:'domcontentloaded',timeout:80000});
   await page.waitForFunction(()=>{
    if(typeof state==='undefined'||!state?.ratingIndex||!window.DentonCampusMarkerInfo)return false;
    return window.DentonCampusMarkerInfo.loadState==='ready'&&
     typeof map!=='undefined'&&!!map&&!!window.DallasAttendanceLive&&
     window.DentonZonePdfReference?.ROWS?.length===39&&
     typeof schoolClicked==='function'&&state.schools.length>1500;
   },null,{timeout:100000});
   const theme=await page.evaluate(()=>document.documentElement.dataset.theme);
   assert.equal(theme,'dark',width+': default dark theme disappeared');
   const permits=await page.evaluate(()=>window.ConditionalSchoolRelease.releaseSummary().currentYearResidentialDistrictApprovals);
   assert.equal(permits,0,'Uncertified residential assigned-school results must remain disabled');
   // Ensure real Allen ISD markers remain visible on the selected ZIP, not only other ISDs.
   await page.locator('#zipSelect').selectOption('75013');
   await page.waitForFunction(()=>typeof state!=='undefined'&&state.zip==='75013'&&
    schoolGroup.getLayers().length>0,null,{timeout:30000});
   const allen=await page.evaluate(()=>{
    const layers=schoolGroup.getLayers();
    const represented=layers.flatMap(x=>x.options?.schoolMembers||[]);
    // Before rollout Pages may still serve the previous one-marker-per-school
    // code, while preview/after rollout uses member-preserving clusters.
    const oldSchoolTitles=new Set(layers.map(x=>x.options?.title));
    const inside=state.schools.filter(s=>s.district==='AISD'&&s.ll&&
     ['elementary','middle','high'].includes(s.type)&&map.getBounds().contains(s.ll));
    return {inside:inside.length,drawn:inside.filter(s=>represented.includes(s)||oldSchoolTitles.has(s.name)).length};
   });
   assert.ok(allen.inside>0,'No Allen campus in selected ZIP bounds');
   assert.equal(allen.drawn,allen.inside,'Allen visible school markers regressed');
   // McKinney regression: synthetic E/M/H GIS candidates must ALL show
   // building pins, without turning reference data into certified enrollment.
   // Runs against Pages-loaded code, uses no resident address or network lookup.
   const mckinney=await page.evaluate(()=>{
    const previous={assignmentFor:schoolAssignmentFor,schools:state.schools,
     ratings:state.ratings,liveFinder:state.liveFinder['043907'],homeValue:home,
     selectedSchool:state.selectedSchool,
     center:map.getCenter(),zoom:map.getZoom()};
    try{
     const names=[
      ['elementary','BENNETT','DEAN AND MILDRED BENNETT EL','043907120','B',[33.186041,-96.717459]],
      ['middle','DOWELL','DOWELL MIDDLE','043907043','A',[33.196628,-96.695767]],
      ['high','BOYD','MCKINNEY BOYD H S','043907007','A',[33.202935,-96.678444]]
     ];
     const polygon={type:'MultiPolygon',coordinates:[[[[-96.8,33.1],[-96.6,33.1],
      [-96.6,33.3],[-96.8,33.1]]]]};
     const raw={district:'043907',status:'finder-current',features:names.map(
      ([level,short])=>({type:'Feature',properties:{gradeLevel:level,school:short,
       sourceYearRaw:level==='elementary'?'2026-27':null,
       ...(level==='elementary'?{verifiedYear:'2026-27'}:{})},
       geometry:polygon}))};
     schoolAssignmentFor=()=>raw;
     state.liveFinder['043907']=true;
     state.schools=names.map(([type,,name,,,ll])=>({name,type,district:'043907',ll}));
     state.ratings=names.map(([, ,name,id,rating])=>({id,name,district:'043907',
      rating,score:rating==='A'?92:87}));
     home={address:'SYNTHETIC TEST LOCATION — NOT A RESIDENCE',
      ll:[33.19,-96.7],geocodeQuality:{usableForSchoolCandidate:true},
      parcel:{status:'idle'}};
     map.setView([33.19,-96.7],12,{animate:false});
     renderHome();drawSchools();drawList();
     const cards=[...document.querySelectorAll(
      '#homeAssignmentPrioritySchools .home-assignment-school')];
     const view=addressSchoolView();
     // Actual Leaflet marker -> priority card, then priority card -> map.
     const bennettMarker=referenceCampusGroup?.getLayers().find(m=>
      m.options?.title?.includes('BENNETT'));
     bennettMarker?.fire('click');
     const mapToCard={selected:state.selectedSchool?.name,
      cards:cards.filter(c=>c.classList.contains('school-map-selected')).map(c=>
       c.querySelector('strong')?.textContent),
      current:cards.filter(c=>c.getAttribute('aria-current')==='true').length};
     cards[1]?.querySelector('button.home-school-map-button')?.click();
     const cardToMap={selected:state.selectedSchool?.name,
      cards:cards.filter(c=>c.classList.contains('school-map-selected')).map(c=>
       c.querySelector('strong')?.textContent),
      current:cards.filter(c=>c.getAttribute('aria-current')==='true').length};
     state.selectedSchool=null;updateSelectedSchoolList();
     const cleared=cards.every(c=>c.getAttribute('aria-current')==='false'&&
      !c.classList.contains('school-map-selected'));
     return {mapToCard,cardToMap,cleared,
      labels:cards.map(c=>c.querySelector('strong')?.textContent),
      buttons:cards.filter(c=>!!c.querySelector('button.home-school-map-button')).length,
      pins:referenceCampusGroup?.getLayers().length||0,
      linked:referenceCandidateSchoolLocations(view).map(s=>s.name),
      certified:view.schools.length};
    }finally{
     schoolAssignmentFor=previous.assignmentFor;
     state.schools=previous.schools;state.ratings=previous.ratings;
     state.liveFinder['043907']=previous.liveFinder;
     home=previous.homeValue;state.selectedSchool=previous.selectedSchool;
     map.setView(previous.center,previous.zoom,{animate:false});
     renderHome();drawSchools();drawList();
    }
   });
   assert.deepEqual(mckinney.labels,['BENNETT','DOWELL','BOYD'],
    'Live McKinney E/M/H GIS reference cards are incomplete');
   assert.equal(mckinney.buttons,3,'All three McKinney reference cards need map buttons');
   assert.equal(mckinney.pins,3,'All three McKinney campus pins must render');
   assert.deepEqual(mckinney.linked,
    ['DEAN AND MILDRED BENNETT EL','DOWELL MIDDLE','MCKINNEY BOYD H S']);
   assert.equal(mckinney.certified,0,'GIS references are not enrollment certification');
   // PR smoke reads the EXISTING Pages deployment before this PR merges.
   // Enforce new UX-02 behavior on actual deployment-status/scheduled/manual
   // runs, and also during PR runs once CSS v2 is already live. Never call
   // pre-merge old Pages a failed new-feature release.
   const ux02LiveExpected=process.env.GITHUB_EVENT_NAME!=='pull_request'||
    (await page.locator('link[href*="dashboard-quick-layout.css?v=2"]').count())>0;
   if(ux02LiveExpected){
    assert.deepEqual(mckinney.mapToCard,{selected:'DEAN AND MILDRED BENNETT EL',
     cards:['BENNETT'],current:1},'Marker click must select only linked reference card');
    assert.deepEqual(mckinney.cardToMap,{selected:'DOWELL MIDDLE',
     cards:['DOWELL'],current:1},'Address card click must synchronize map selection');
    assert.equal(mckinney.cleared,true,'Cleared campus must leave no stale selected card');
   }
   // Prosper regression: exercise the actual Pages-loaded 2026-27 E/M/H
   // district GIS and rendered address-first reference cards at both widths.
   // Use a PUBLIC district office point, never a residential address.
   await page.waitForFunction(()=>window.schoolBoundaryAuditReady===true&&
    state.zoneData?.PROSPER?.length===31,null,{timeout:30000});
   const prosper=await page.evaluate(()=>{
    const zones=state.zoneData.PROSPER;
    const counts={elementary:0,middle:0,high:0};
    for(const zone of zones)counts[zone.properties.gradeLevel]++;
    const codes=new Set(zones.map(z=>z.properties.campusId));
    const linked=zones.filter(z=>state.ratings.some(r=>r.district==='PROSPER'&&
     r.id===z.properties.campusId)).length;
    const bridge=state.schools.find(s=>s.district==='PROSPER'&&
     s.name==='Jim Bridges Middle School');
    const bridgeMatch=bridge&&window.SchoolBoundaryMatch.findSchoolBoundary(
     bridge,zones,(name,district)=>scoreRecord(name,district));
    // District headquarters: 605 E 7th St, Prosper. The saved official
    // Infofinder point-query fixture expects Rucker/Reynolds/Prosper.
    const facility=[33.239374474268,-96.794813152773];
    const matches=homeZoneMatches(facility,'PROSPER');
    const expectedCodes=matches.map(z=>z.properties.schoolCode).sort();
    const reference=window.SchoolReferencePreview?.plan(
     {district:'PROSPER',status:'current',features:matches},
     DISTRICT_REGISTRY,url=>window.TrustedLinkPolicy?.official(url));
    const previousHome=home;
    try{
     home={address:'PUBLIC PROSPER ISD HQ — NOT A RESIDENCE',ll:facility,
      geocodeQuality:{usableForSchoolCandidate:true},
      assignment:{status:'conditional-finder-only'},
      schoolReferencePlan:reference};
     renderAddressSchoolPriority();
     const view=addressSchoolView();
     const cards=[...document.querySelectorAll(
      '#homeAssignmentPrioritySchools .home-assignment-school')];
     return {counts,uniqueCampuses:codes.size,teaLinked:linked,
      bridgeHasNoFabricatedPin:!!bridge&&!Array.isArray(bridge.ll),
      bridgeZoneMatched:bridgeMatch?.status==='matched'&&bridgeMatch.features.length===1,
      expectedCodes,referenceKind:reference?.kind,
      levels:reference?.candidates.map(c=>c.level).sort(),
      cardNames:cards.map(c=>c.querySelector('strong')?.textContent),
      referenceNames:reference?.candidates.map(c=>c.school),
      referenceEntries:reference?.candidates.map(c=>({school:c.school,level:c.level})),
      certified:view?.schools.length,
      cardBadges:cards.map(c=>c.querySelector('.home-school-grade')?.textContent),
      warning:document.getElementById('homeAssignmentPriorityStatus')?.textContent};
    }finally{
     home=previousHome;renderAddressSchoolPriority();drawSchools();drawList();
    }
   });
   assert.deepEqual(prosper.counts,{elementary:20,middle:7,high:4});
   assert.equal(prosper.uniqueCampuses,31);
   assert.equal(prosper.teaLinked,30,'New 2026-27 Bridges campus lacks a 2026 TEA rating');
   assert.ok(prosper.bridgeHasNoFabricatedPin,'Never invent the new middle building location');
   assert.ok(prosper.bridgeZoneMatched,'Bridges official 2026-27 middle zone must remain selectable');
   assert.deepEqual(prosper.expectedCodes,['001','042','102'],
    'District headquarters public point must map to all three official school codes');
   assert.equal(prosper.referenceKind,'reference-only');
   assert.deepEqual(prosper.levels,['고등','중등','초등']);
   // The UX-01 address-first rail intentionally sorts campus cards by grade
   // band, while Infofinder's source response can use an unrelated order.
   const bandRank={'초등':0,'중등':1,'9학년':2,'고등':3,'Senior High':4};
   const expectedCardNames=prosper.referenceEntries.slice().sort((a,b)=>
    (bandRank[a.level]??99)-(bandRank[b.level]??99)).map(x=>x.school);
   assert.deepEqual(prosper.cardNames,expectedCardNames,
    'Actual Pages must retain all Prosper schools in E/M/H presentation order');
   assert.deepEqual([...prosper.cardNames].sort(),[...prosper.referenceNames].sort(),
    'Presentation order must never change the official candidate membership');
   assert.equal(prosper.certified,0,'GIS reference must not become a residential assignment');
   assert.match(prosper.warning,/배정 미인증/);
   assert.equal(prosper.cardBadges.length,3,'Each level needs an explicit TEA grade badge');
   // UX-02: exercise the actual published polygon-picker on the same live
   // Pages build; the PR event may legitimately still see the prior release.
   let polygonPicker='previous-Pages-version',shortlistCount=0,overlapMouse=false,overlapKeyboard=false;
   if(await page.locator('script[src*="school-boundary-pick.js?v=1"]').count()){
    await page.waitForSelector('#schoolBoundaryPickToggle',{timeout:30000});
    await page.locator('#schoolScope').selectOption('all');
    await page.locator('#schoolBoundaryPickLevel').selectOption('elementary');
    await page.locator('#schoolBoundaryPickToggle').click();
    const preparation=await page.evaluate(()=>{
     const f=state.zoneData.PROSPER?.find(x=>x.properties?.campusId==='043912101');
     if(!f) return {error:'Prosper Folsom official polygon missing'};
     const result=window.TXSchoolBoundaryPick?.resolve(f,'PROSPER',state.schools,
      s=>scoreRecord(s.name,s.district));
     if(result?.status!=='matched')return {error:'school identity '+result?.status};
     map.setView([33.226183,-96.7847555],14,{animate:false});
     return {name:result.school.name,code:f.properties.campusId};
    });
    assert.ok(!preparation.error,JSON.stringify(preparation));
    await page.locator('#map').scrollIntoViewIfNeeded();
    await page.waitForFunction(()=>
     map.getPane('txSchoolPickPane')?.querySelectorAll('path[role="button"]').length>0,
     null,{timeout:30000});
    const clickAt=await page.evaluate(()=>{
     const point=map.latLngToContainerPoint([33.226183,-96.7847555]);
     const rect=map.getContainer().getBoundingClientRect();
     return {x:rect.left+point.x,y:rect.top+point.y};
    });
    await page.mouse.click(clickAt.x,clickAt.y);
    await page.waitForFunction(name=>state.selectedSchool?.name===name,
     preparation.name,{timeout:20000});
    const selected=await page.evaluate(()=>({
     census:window.TXSchoolBoundaryPick.auditSources(state.zoneData,state.schools,
      school=>scoreRecord(school.name,school.district)),
     name:state.selectedSchool?.name,
     pressed:[...document.querySelectorAll('#schoolList button.school[aria-pressed="true"]')]
      .map(n=>n.textContent),
     roleStatus:document.getElementById('schoolBoundaryPickStatus')?.textContent,
     arias:map.getPane('txSchoolPickPane')?.querySelectorAll('path[role="button"][tabindex="0"]').length||0
    }));
    assert.equal(selected.name,preparation.name);
    assert.equal(selected.census.byDistrict.PROSPER.sourceFeatures,31);
    assert.equal(selected.census.byDistrict.AISD.sourceFeatures,20);
    assert.ok(selected.census.totals.sourceFeatures>=51,'Source-wide polygon audit disappeared');
    assert.ok(selected.pressed.some(n=>n.includes(preparation.name)),
      'Polygon-selected school must also be selected in the school list');
    assert.match(selected.roleStatus,/배정 인증이 아닙니다/);
    assert.ok(selected.arias>0,'Boundary targets must be keyboard accessible');
    // Browser regression for #446/#447: a second same-grade school whose
    // synthetic geometry overlaps Folsom remains a conflict EVEN WHEN school
    // search hides it. No data file is changed and no home address is queried.
    await page.locator('#schoolSearch').fill(preparation.name);
    try{
     const injected=await page.evaluate((point)=>{
      const zones=state.zoneData.PROSPER||[];
      const folsom=zones.find(x=>x.properties?.campusId==='043912101');
      const rucker=zones.find(x=>x.properties?.campusId==='043912102');
      if(!folsom||!rucker||zones.length!==31)throw Error('Pinned source fixture unavailable');
      window.__txSchoolPickerRestore=()=>{
       state.zoneData.PROSPER=zones;
       window.dispatchEvent(new Event('schoolsourcechange'));
      };
      state.zoneData.PROSPER=[...zones,{...rucker,geometry:folsom.geometry}];
      state.selectedSchool=null;schoolFocusGroup?.clearLayers();
      updateSelectedSchoolList();drawBoundary();
      map.stop();map.setView(point,14,{animate:false});
      window.dispatchEvent(new Event('schoolsourcechange'));
      return {count:state.zoneData.PROSPER.length};
     },[33.226183,-96.7847555]);
     assert.equal(injected.count,32,'Test-only overlap was not installed');
     await page.waitForFunction(name=>{
      const list=[...document.querySelectorAll('#schoolList button.school[data-sid]')];
      return list.some(x=>x.textContent.includes(name))&&
       !list.some(x=>x.textContent.includes('JUDY RUCKER'))&&
       map.getPane('txSchoolPickPane')?.querySelectorAll('path[role="button"]').length>0;
     },preparation.name,{timeout:15000});
     await page.locator('#map').scrollIntoViewIfNeeded();
     const xy=await page.evaluate(()=>{
      const pos=map.latLngToContainerPoint([33.226183,-96.7847555]);
      const rect=map.getContainer().getBoundingClientRect();
      return {x:rect.left+pos.x,y:rect.top+pos.y};
     });
     const hit=await page.evaluate(({x,y})=>{
      const e=document.elementFromPoint(x,y);
      return {tag:e?.tagName,role:e?.getAttribute('role'),
       pane:e?.closest('.leaflet-pane')?.className||''};
     },xy);
     assert.equal(hit.role,'button','Synthetic overlap click target covered by '+JSON.stringify(hit));
     await page.evaluate(()=>{
      const status=document.getElementById('schoolBoundaryPickStatus');
      const path=map.getPane('txSchoolPickPane')?.querySelector('path[role="button"]');
      status.dataset.qaClick='no';
      path?.addEventListener('click',()=>{status.dataset.qaClick='yes';},{capture:true,once:true});
     });
     await page.mouse.click(xy.x,xy.y);
     const afterMouse=await page.evaluate(()=>({
      selected:state.selectedSchool?.name||null,
      message:document.getElementById('schoolBoundaryPickStatus')?.textContent||'',
      svgClick:document.getElementById('schoolBoundaryPickStatus')?.dataset.qaClick
     }));
     assert.equal(afterMouse.svgClick,'yes','Actual SVG click handler never received the click');
     assert.equal(afterMouse.selected,null,'Hidden same-grade school overlap was bypassed with mouse');
     assert.match(afterMouse.message,/겹칩니다|중첩/);
     overlapMouse=true;
     const focused=page.locator('#map .leaflet-pane path[role="button"]').first();
     await focused.focus();await page.keyboard.press('Enter');
     const afterKeyboard=await page.evaluate(()=>({
      selected:state.selectedSchool?.name||null,
      message:document.getElementById('schoolBoundaryPickStatus')?.textContent||''
     }));
     assert.equal(afterKeyboard.selected,null,'Keyboard bypassed hidden school overlap');
     assert.match(afterKeyboard.message,/겹칩니다|중첩|내부 확인에 실패/);
     overlapKeyboard=true;
    }finally{
     await page.locator('#schoolSearch').fill('');
     await page.evaluate(()=>{window.__txSchoolPickerRestore?.();
      delete window.__txSchoolPickerRestore;
      state.selectedSchool=null;updateSelectedSchoolList();drawList();});
    }
    await page.locator('#schoolBoundaryPickToggle').click();
    assert.equal(await page.locator('#schoolBoundaryPickToggle').getAttribute('aria-pressed'),'false');
    polygonPicker='PASS';
    // Exercise the actual Pages school-list click handler and source/grade
    // identity for E/M/H in each of the three user-shortlisted ISDs.
    // These are SCHOOL DIRECTORY interactions, not home-to-school assignments.
    await page.locator('#levels button[data-v="all"]').click();
    const shortlist=await page.evaluate(()=>{
     state.schoolQuery='';state.level='all';drawList();
     const picker=window.TXSchoolBoundaryPick;
     const tested=[];
     const poly={type:'Polygon',coordinates:[[[-96.5,33.3],[-96.4,33.3],
      [-96.4,33.4],[-96.5,33.3]]]};
     for(const district of ['PROSPER','AISD','043907']){
      for(const grade of ['elementary','middle','high']){
       const school=state.schools.find(s=>s.district===district&&s.type===grade
        &&Array.isArray(s.ll)&&s.ll.length===2&&s.ll.every(Number.isFinite)
        &&picker.resolve({type:'Feature',properties:{school:s.name,
         gradeLevel:grade,sourceDistrict:district},geometry:poly},
         district,state.schools).school===s);
       if(!school)throw Error('Missing unique '+district+'/'+grade+' directory identity');
       const button=[...document.querySelectorAll('#schoolList button.school[data-sid]')]
        .find(b=>state.schools[Number(b.dataset.sid)]===school);
       if(!button)throw Error('School list omitted '+district+'/'+grade);
       button.click(); // The real DOM handler, not a direct schoolClicked() call.
       const selected=state.selectedSchool===school&&
        button.getAttribute('aria-pressed')==='true'&&
        document.querySelector('#detailContent h3')?.textContent===school.name;
       if(!selected)throw Error('List/map/detail did not synchronize '+district+'/'+grade);
       if(window.ConditionalSchoolRelease.releaseSummary().currentYearResidentialDistrictApprovals!==0)
        throw Error('Unapproved address school certification');
       tested.push({district,grade,selected:true});
      }
     }
     state.selectedSchool=null;updateSelectedSchoolList();drawDetail();drawSchools();
     return tested;
    });
    assert.equal(shortlist.length,9,'3 ISDs x 3 grades not all browser-tested');
    assert.ok(shortlist.every(x=>x.selected));
    shortlistCount=shortlist.length;

   }else if(process.env.GITHUB_EVENT_NAME!=='pull_request'){
    assert.fail('Deployed Pages is missing mandatory UX-02 boundary picker asset');
   }
   // Official source-only CFB disclosure.
   if(await page.locator('#schoolDataDetails').count())await page.locator('#schoolDataDetails > summary').click();
   const cfb=page.locator('#cfbOfficialRezoningReference');
   await cfb.locator('summary').click();
   const cfbLinks=await cfb.locator('a').evaluateAll(all=>all.map(a=>a.href));
   assert.equal(cfbLinks.length,2);
   assert.ok(cfbLinks.every(x=>x.startsWith('https://www.cfbisd.edu/')));
   assert.match(await cfb.innerText(),/학교별 검증 GIS 폴리곤이 연결되지 않았으며/);
   // Public Denton 39-school official PDF references, exact campus ID.
   const zone=page.locator('#dentonPdfZoneDirectory');
   await zone.locator(':scope > summary').click();
   assert.equal(await page.locator('#dentonPdfCampusSelect option').count(),40);
   await page.locator('#dentonPdfCampusSelect').selectOption('061901127');
   const bellPdf=await page.locator('#dentonPdfCampusLink').getAttribute('href');
   assert.match(bellPdf,/^https:\/\/resources\.finalsite\.net\/images\/.+BellES-ZoneMap_26-27\.pdf$/);
   await page.evaluate(()=>{
    const s=state.schools.find(x=>x.district==='061901'&&scoreRecord(x.name,x.district)?.id==='061901127');
    if(!s||!s.ll)throw Error('Original NCES Bell campus point not found');
    schoolClicked(s);
   });
   await page.waitForFunction(()=>document.getElementById('dentonCampusProvenance')?.dataset.campusId==='061901127',null,{timeout:25000});
   const bell=await page.evaluate(()=>{
    const node=document.getElementById('dentonCampusProvenance');
    return {status:node.dataset.pointStatus,text:node.textContent,
     pdf:node.querySelector('a')?.href,
     originalMarkerCount:state.schools.filter(x=>x.district==='061901'&&scoreRecord(x.name,x.district)?.id==='061901127').length};
   });
   assert.equal(bell.status,'historical-two-source');
   assert.match(bell.pdf,/BellES-ZoneMap_26-27\.pdf$/);
   assert.equal(bell.originalMarkerCount,1,'Never duplicate Denton campus marker');
   await page.evaluate(()=>{
    const s=state.schools.find(x=>x.district==='061901'&&scoreRecord(x.name,x.district)?.id==='061901051');
    if(!s||!s.ll)throw Error('Original NCES Cheek campus marker missing');
    schoolClicked(s);
   });
   await page.waitForFunction(()=>document.getElementById('dentonCampusProvenance')?.dataset.campusId==='061901051',null,{timeout:25000});
   const cheek=await page.evaluate(()=>{
    const n=document.getElementById('dentonCampusProvenance');
    return {status:n.dataset.pointStatus,text:n.textContent,url:n.querySelector('a')?.href};
   });
   assert.equal(cheek.status,'historical-exception');
   assert.match(cheek.text,/마커 좌표 미인증/);
   assert.match(cheek.url,/CheekMS-ZoneMap_26-27\.pdf$/);
   // Dallas direct publisher GIS and Irving module must still be present without current-year enrollment certification.
   const sources=await page.evaluate(()=>({
    dallas:window.DallasAttendanceLive?.SOURCES?.length||0,
    irving:!!window.IrvingOfficialSpatial,
    dallasUnverified:window.DallasAttendanceLive?.SOURCES?.every(x=>!!x.level),
    globalWarning:document.querySelector('.reference-gis-global-warning')?.textContent||'',
    overflow:document.documentElement.scrollWidth-innerWidth
   }));
   assert.equal(sources.dallas,3);assert.equal(sources.irving,true);
   assert.match(sources.globalWarning,/학교 배정 확정 정보가 아닙니다/);
   if(width<=390)assert.ok(sources.overflow<=4,'Mobile page horizontal overflow '+sources.overflow);
   assert.deepEqual(errors,[],'Live Pages browser page errors '+errors.join('; '));
   await page.screenshot({path:path.join(outdir,'track-b-live-'+width+'.png'),timeout:25000});
   report.checks.push({width,defaultDark:true,allen,cfbOfficialLinks:2,
    dentonPdfCatalog:39,mckinneyPins:mckinney.pins,prosperLevels:prosper.counts,prosperPublicSchoolCodes:prosper.expectedCodes,bellStatus:bell.status,cheekStatus:cheek.status,
    dallasSourceLayers:3,irvingModule:true,residentialGrants:0,polygonPicker,
    shortlistDirectoryGrades:shortlistCount,hiddenOverlapMouse:overlapMouse,
    hiddenOverlapKeyboard:overlapKeyboard,mobileOverflowPx:sources.overflow});
   await page.close();
  }
  report.status='PASS';
  console.log('TRACK_B_LIVE_PRODUCTION_PASS '+JSON.stringify(report.checks));
 }catch(e){report.status='FAIL';report.errors.push(String(e.stack||e));console.error('TRACK_B_LIVE_PRODUCTION_FAIL',String(e.stack||e));process.exitCode=1}
 finally{
  fs.writeFileSync(path.join(outdir,'track-b-live-report.json'),JSON.stringify(report,null,2)+'\n');
  await browser.close();
 }
}
run().catch(e=>{console.error(e);process.exitCode=1});
