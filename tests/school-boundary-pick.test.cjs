'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs');
const picker=require('../features/school-boundary-pick.js');
const poly=(school,district,grade='elementary',campusId)=>({
 type:'Feature',properties:{school,sourceDistrict:district,gradeLevel:grade,
  ...(campusId?{campusId}:{})},
 geometry:{type:'Polygon',coordinates:[[[-97,33],[-96,33],[-96,34],[-97,33]]]}
});
test('identity is district-and-grade scoped; never uses same name from a foreign ISD',()=>{
 const local={name:'Lincoln Elementary',district:'AISD',type:'elementary'};
 const foreign={name:'Lincoln Elementary',district:'FISD',type:'elementary'};
 const f=poly('Lincoln Elementary','AISD');
 assert.equal(picker.resolve(f,'AISD',[local,foreign]).school,local);
 assert.equal(picker.resolve(f,'FISD',[local,foreign]).status,'invalid');
 assert.equal(picker.resolve(poly('Lincoln Elementary','AISD','high'),'AISD',[local]).status,'unlinked');
});
test('Plano senior-high source geometry selects only a high campus in Plano',()=>{
 const plano={name:'Plano Senior High School',district:'PISD',type:'high'};
 const other={name:'Plano Senior High School',district:'FISD',type:'high'};
 const f=poly('Plano Senior High','PISD_LOOKUP','senior');
 assert.equal(picker.resolve(f,'PISD',[plano,other]).school,plano);
 assert.equal(picker.resolve(f,'FISD',[other]).status,'invalid');
});
test('two same-district catalog identities fail closed (no arbitrary first match)',()=>{
 const a={name:'Roosevelt Elementary',district:'FISD',type:'elementary'};
 const b={...a};
 const result=picker.resolve(poly('Roosevelt Elementary','FISD'),'FISD',[a,b]);
 assert.equal(result.status,'ambiguous');assert.equal(result.school,null);
});
test('source-provided campus ID is authoritative and mismatched ID never falls back to name',()=>{
 const exact={name:'Judy Rucker Elementary',district:'PROSPER',type:'elementary',id:'043912102'};
 const f=poly('JUDY RUCKER EL','PROSPER','elementary','043912102');
 assert.equal(picker.resolve(f,'PROSPER',[exact]).school,exact);
 f.properties.campusId='043912999';
 assert.equal(picker.resolve(f,'PROSPER',[exact]).status,'unlinked');
 f.properties.campusId='bad-id';
 assert.equal(picker.resolve(f,'PROSPER',[exact]).status,'invalid');
});
test('honoree surname-only GIS matches one Allen campus, never multiple candidates',()=>{
 const a={name:'Dr. Marvin Green Elementary',district:'AISD',type:'elementary'};
 const b={name:'Howard Green Elementary',district:'AISD',type:'elementary'};
 const f=poly('Green','AISD');
 assert.equal(picker.resolve(f,'AISD',[a]).school,a);
 assert.equal(picker.resolve(f,'AISD',[a,b]).status,'ambiguous');
 assert.equal(picker.resolve(poly('Green','FISD'),'FISD',[a]).status,'unlinked');
});
test('overlapping different school polygons block selection; same-school fragments are safe',()=>{
 const schoolA={name:'A'},schoolB={name:'B'};
 const inside=(_p,g)=>g?.within===true;
 const rows=[{school:schoolA,feature:{geometry:{within:true}}},
  {school:schoolA,feature:{geometry:{within:true}}}];
 assert.equal(picker.uniqueAtPoint(rows,[-96.5,33.5],inside).school,schoolA);
 rows.push({school:schoolB,feature:{geometry:{within:true}}});
 assert.equal(picker.uniqueAtPoint(rows,[-96.5,33.5],inside).status,'overlap');
 assert.equal(picker.uniqueAtPoint(rows,null,inside).status,'unavailable');
 assert.equal(picker.uniqueAtPoint(rows,[0,0],()=>false).status,'outside');
});
test('viewport bounding boxes exclude distant polygons and malformed coordinates',()=>{
 const f=poly('Test','AISD');
 assert.equal(picker.insideBounds(f.geometry,{west:-98,east:-95,south:32,north:35}),true);
 assert.equal(picker.insideBounds(f.geometry,{west:-94,east:-93,south:32,north:35}),false);
 f.geometry.coordinates[0][0][0]='malformed';
 assert.equal(picker.insideBounds(f.geometry,{west:-98,east:-95,south:32,north:35}),false);
});
test('current Prosper Jim Bridges zone may link by unique source name without a TEA rating ID',()=>{
 const zones=JSON.parse(fs.readFileSync('prosper-attendance-2026.geojson','utf8')).features;
 const bridge=zones.find(f=>f.properties.campusId==='043912048');
 assert.ok(bridge&&bridge.properties.sourceYearConfirmed);
 const newCampus={name:'Jim Bridges Middle School',district:'PROSPER',type:'middle'};
 assert.equal(picker.resolve(bridge,'PROSPER',[newCampus],()=>null).school,newCampus);
 assert.equal(picker.resolve(bridge,'PROSPER',[newCampus,{...newCampus}],()=>null).status,'ambiguous');
 const withWrongId={...newCampus,id:'043912999'};
 assert.equal(picker.resolve(bridge,'PROSPER',[withWrongId],()=>null).status,'unlinked');
 const historical=JSON.parse(JSON.stringify(bridge));historical.properties.sourceYearConfirmed=false;
 assert.equal(picker.resolve(historical,'PROSPER',[newCampus],()=>null).status,'unlinked');
});
test('all local official Prosper 31 source geometries retain strict distinct campus IDs',()=>{
 const data=JSON.parse(fs.readFileSync('prosper-attendance-2026.geojson','utf8'));
 assert.equal(data.features.length,31);
 const all=data.features.map(f=>({name:f.properties.school,district:'PROSPER',
  type:f.properties.gradeLevel,id:f.properties.campusId}));
 assert.equal(new Set(all.map(x=>x.id)).size,31);
 for(const feature of data.features){
  const match=picker.resolve(feature,'PROSPER',all);
  assert.equal(match.status,'matched',feature.properties.school);
  const wrong=picker.resolve(feature,'AISD',all);
  assert.equal(wrong.status,'invalid');
 }
});
test('all Allen historical source geometries must never select an unrelated district',()=>{
 const data=JSON.parse(fs.readFileSync('allen-attendance-historical.geojson','utf8'));
 assert.equal(data.features.length,20);
 const catalog=data.features.map(f=>({name:f.properties.school,district:'AISD',type:f.properties.gradeLevel}));
 for(const f of data.features){
  assert.equal(picker.resolve(f,'AISD',catalog).status,'matched',f.properties.school);
  assert.equal(picker.resolve(f,'FISD',catalog).status,'invalid');
  assert.equal(f.properties.current,false,'Historical is not current assignment');
 }
});
test('all configured source families are independently counted and ambiguous joins are visible',()=>{
 const prosper=JSON.parse(fs.readFileSync('prosper-attendance-2026.geojson','utf8')).features;
 const allen=JSON.parse(fs.readFileSync('allen-attendance-historical.geojson','utf8')).features;
 const schools=[
  ...prosper.map(f=>({name:f.properties.school,district:'PROSPER',type:f.properties.gradeLevel,id:f.properties.campusId})),
  ...allen.map(f=>({name:f.properties.school,district:'AISD',type:f.properties.gradeLevel}))
 ];
 const complete=picker.auditSources({PROSPER:prosper,AISD:allen},schools);
 assert.deepEqual(complete.totals,{sourceFeatures:51,matched:51,unlinked:0,ambiguous:0,invalid:0});
 assert.equal(complete.byDistrict.PROSPER.sourceFeatures,31);
 assert.equal(complete.byDistrict.AISD.sourceFeatures,20);
 const duplicate={...schools[0]};
 const blocked=picker.auditSources({PROSPER:prosper},[...schools,duplicate]);
 assert.equal(blocked.totals.ambiguous,1,'A duplicated campus record is never silently resolved');
 assert.equal(blocked.totals.matched,30);
});
test('explicit enable is required; static site must retain original script and reference warnings',()=>{
 const html=fs.readFileSync('index.html','utf8');
 const code=fs.readFileSync('features/school-boundary-pick.js','utf8');
 assert.match(html,/school-boundary-pick\.js\?v=1/);
 assert.match(code,/let enabled=false/);
 assert.match(code,/if\(!enabled\|\|!row\)return/);
 assert.match(code,/주소·학교 목록 필터 밖/);
 assert.match(code,/학교 위치·경계는 거주지 공식 배정 인증이 아닙니다/);
 assert.ok(!/localStorage|sessionStorage/.test(code));
});

test('browser resource budget waits for deferred first-party requests without altering core readiness timing',()=>{
 const code=fs.readFileSync('scripts/benchmark-tx-map-browser.cjs','utf8');
 const ready=code.indexOf('const readyAt=await page.evaluate(()=>performance.now())');
 const settled=code.indexOf("await page.waitForLoadState('networkidle'");
 const sampled=code.indexOf('const result=await page.evaluate((readyAt)=>{');
 assert.ok(ready>=0 && settled>ready && sampled>settled,
  'Network request counts must use a settled waterfall after recording readiness');
 assert.match(code,/coreReadyMs:readyAt/,'Do not inflate core map readiness by idle settling');
 assert.match(code,/after\.resourceRequests<=before\.resourceRequests\+5\+providerAdded\+mapFirstAdded\+approvedLayoutAdded/,
  'Do not broaden the asset budget to silence the performance regression');
});

test('Plano high and senior-high polygons are different attendance layers, not a false same-grade overlap',()=>{
 const high={name:'Plano High',district:'PISD',type:'high'};
 const senior={name:'Plano Senior High',district:'PISD',type:'high'};
 const rows=[
  {school:high,feature:{properties:{gradeLevel:'high'},geometry:{within:true}}},
  {school:senior,feature:{properties:{gradeLevel:'senior'},geometry:{within:true}}}
 ];
 const contains=(_p,g)=>g?.within===true;
 assert.equal(picker.uniqueAtPoint(rows,[-96.7,33.1],contains).status,'overlap',
  'Without source-grade separation, two normal Plano layers falsely conflict');
 assert.equal(picker.uniqueAtPoint(rows,[-96.7,33.1],contains,'high').school,high);
 assert.equal(picker.uniqueAtPoint(rows,[-96.7,33.1],contains,'senior').school,senior);
 assert.equal(picker.uniqueAtPoint(rows,[-96.7,33.1],contains,'elementary').status,'outside');
});

test('search, ZIP or rating filters cannot hide a second overlapping campus at the clicked grade',()=>{
 const shown={name:'A Elementary',district:'PROSPER',type:'elementary'};
 const hidden={name:'B Elementary',district:'PROSPER',type:'elementary'};
 const extraHigh={name:'C High',district:'PROSPER',type:'high'};
 const geo=(school,gradeLevel)=>({school,feature:{
  properties:{gradeLevel},geometry:{within:true}}});
 const sourceRows=[geo(shown,'elementary'),geo(hidden,'elementary'),geo(extraHigh,'high')];
 const contains=(_p,g)=>g.within;
 assert.equal(picker.uniqueAtPoint(sourceRows,[-96.7,33.1],contains,'elementary').status,'overlap',
  'All linked source polygons, not just rendered school buttons, must be checked');
 assert.equal(picker.uniqueAtPoint([sourceRows[0]],[-96.7,33.1],contains,'elementary').school,shown,
  'This is the unsafe filtered-only regression being prevented');
 const pickerSource=fs.readFileSync('features/school-boundary-pick.js','utf8');
 assert.match(pickerSource,/overlapRows\.push\(\{feature,school:match\.school\}\);\s*if\(!allowed\.has\(match\.school\)\)continue;/,
  'Keep overlap census independent from the displayed school list');
 assert.match(pickerSource,/uniqueAtPoint\(overlapRows,point,/,
  'Actual click handler must use the unfiltered census');
 assert.match(pickerSource,/row\.feature\?\.properties\?\.gradeLevel/,
  'Actual click must preserve source-specific High and Senior High grades');
 assert.match(pickerSource,/overlay\.clearLayers\(\);rows=\[\];overlapRows=\[\];/,
  'Address clear, refresh and toggle-off must not retain stale overlap polygons');
});

test('three-home-district school boundary picker remains informational and does not grant enrollment',()=>{
 const keys=picker.SOURCES.map(x=>x.district);
 assert.ok(keys.includes('PROSPER')&&keys.includes('AISD')&&keys.includes('043907'));
 const text=fs.readFileSync('features/school-boundary-pick.js','utf8');
 assert.match(text,/학교 위치·경계는 거주지 공식 배정 인증이 아닙니다/);
 assert.match(text,/주소·학교 목록 필터 밖/);
 assert.doesNotMatch(text,/APPROVED_AUTO_DISTRICTS\s*=|\.assignment\s*=/);
});

test('keyboard polygon activation cannot bypass the pointer geometry and overlap guard',()=>{
 const source=fs.readFileSync('features/school-boundary-pick.js','utf8');
 assert.match(source,/if\(!point\)\{\s*status\.textContent=.*?\s*return;/s,
  'When the polygon cannot yield a verified point, keyboard must fail closed');
 assert.match(source,/const center=shape\.getBounds\?\.\(\)\.getCenter\?\.\(\);/,
  'Keyboard selects a deterministic point of its rendered source shape');
 assert.match(source,/activate\(row,center&&Number\.isFinite\(center\.lng\)&&Number\.isFinite\(center\.lat\)/,
  'Keyboard must run the same conflict check, not jump to schoolClicked');
 assert.doesNotMatch(source,/activate\(row,null\)/,
  'No keyboard shortcut may bypass the same-grade overlap guard');
 // Actual shared predicate rejects missing/invalid hit, hidden same-grade
 // conflicts and geometry holes; it is not a residential enrollment grant.
 const a={name:'A'},b={name:'B'};
 const rows=[
  {school:a,feature:{properties:{gradeLevel:'elementary'},geometry:{hit:true}}},
  {school:b,feature:{properties:{gradeLevel:'elementary'},geometry:{hit:true}}}
 ];
 const contains=(_point,geometry)=>geometry.hit;
 assert.equal(picker.uniqueAtPoint(rows,null,contains,'elementary').status,'unavailable');
 assert.equal(picker.uniqueAtPoint(rows,[-96,33],contains,'elementary').status,'overlap');
 assert.equal(picker.uniqueAtPoint(rows,[-96,33],()=>false,'elementary').status,'outside');
});

test('school picker overlap notice stays visible across a delayed redraw',()=>{
 const s=fs.readFileSync('features/school-boundary-pick.js','utf8');
 assert.match(s,/function announce\(message\)\{feedback=message;status\.textContent=message;\}/);
 assert.match(s,/announce\(lookup\.status==='overlap'/);
 assert.match(s,/status\.textContent=feedback\|\|census/);
 assert.match(s,/enabled=!enabled;feedback=null/);
 assert.match(s,/schoolsourcechange',\(\)=>\{feedback=null/);
});
