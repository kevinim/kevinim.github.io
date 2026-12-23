'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const release=require('../features/conditional-school-release.js');
const preview=require('../features/school-reference-preview.js');
const mckinney=require('../features/mckinney-finder-crosscheck.js');
const {addCandidate}=require('../candidate-compare.js');
const src=fs.readFileSync('home-lookup-v2.js','utf8');
const start=src.indexOf('function assignmentHtml(result){'),end=src.indexOf('function homeSchoolMatches(s){',start);
assert.ok(start>0&&end>start);
const mckinneyUrl='https://portal.metrostudygis.com/arcgis/apps/webappviewer/index.html?id=ed198c434d47474b88709e98d1f0a125';
const names={AISD:'앨런',PROSPER:'프로스퍼',PISD:'플레이노','043907':'매키니'};
const sandbox={
 window:{ConditionalSchoolRelease:release,SchoolReferencePreview:preview,McKinneyFinderCrosscheck:mckinney,
  TrustedLinkPolicy:{official:url=>url}},
 DISTRICT_REGISTRY:{PROSPER:{currency:'always',official:'https://www.prosper-isd.net/page/attendance-boundaries/'},
  PISD:{currency:'finder',official:'https://www.pisd.edu/'},'043907':{currency:'live',official:mckinneyUrl}},
 state:{liveFinder:{'043907':true},schools:[],ratings:[]},
 escape:s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;'),
 districtName:code=>names[code],districtInfo:()=>({label:{}}),districtZoneDisplay:()=>'official',
 assignmentRating:p=>p.school,ratingText:r=>r?'등급':'미연결',allenSchoolRating:()=>'A',
 schoolAssignmentFor:()=>{throw Error('card passes its own assignment')}
};
const html=vm.runInNewContext(src.slice(start,end)+'\ncandidateSchoolHtml',sandbox);
const prosper=JSON.parse(fs.readFileSync('prosper-attendance-2026.geojson','utf8')).features;
const chain=['elementary','middle','high'].map(level=>prosper.find(f=>f.properties.gradeLevel===level));
const zone=(school,gradeLevel,extra={})=>({type:'Feature',geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]},
 properties:{school,gradeLevel,sourceYear:'2026-27',...extra}});
const item={geocodeQuality:{usableForSchoolCandidate:true}};

test('comparison card labels a clean GIS chain as an uncertified reference',()=>{
 const out=html(item,{district:'PROSPER',status:'current',features:chain});
 assert.match(out,/GIS 참고 후보 · 배정 미인증/);
 for(const f of chain)assert.ok(out.includes(f.properties.school),f.properties.school);
});
test('saved home card shows the new-student warning before its schools',()=>{
 const christie=prosper.find(f=>f.properties.campusId==='043912117');
 const out=html(item,{district:'PROSPER',status:'current',features:[christie,...chain.slice(1)]});
 assert.match(out,/^<div class="enrollment-alerts">[\s\S]*Christie[\s\S]*Thomson[\s\S]*GIS 참고 후보/);
 assert.match(html(item,{district:'PROSPER',status:'boundary-review',features:chain}),/^<div class="enrollment-alerts">[\s\S]*학교 후보 미표시/);
});
test('comparison card withholds schools near a zone boundary and from historical polygons',()=>{
 for(const raw of [
  {district:'PROSPER',status:'boundary-review',edge:{distanceMeters:20,thresholdMeters:150},features:chain},
  {district:'043907',status:'finder-boundary-review',edge:{distanceMeters:20,thresholdMeters:150},features:[zone('Finch','elementary')]},
  {district:'PISD',status:'reference',features:[zone('Haggar','elementary')]}
 ]){
  const out=html(item,raw);
  assert.match(out,/학교 후보 미표시/,raw.status);
  for(const f of raw.features)assert.ok(!out.includes(f.properties.school),f.properties.school);
 }
});
test('comparison card applies the McKinney retired-campus, overlap and live-conflict gates',()=>{
 const good=[zone('Finch','elementary'),zone('Faubion','middle'),zone('Boyd','high')];
 const raw=features=>({district:'043907',status:'finder-current',features});
 assert.match(html(item,raw(good)),/초등 · Finch[\s\S]*중등 · Faubion[\s\S]*고등 · Boyd/);
 for(const features of [[zone('Eddins','elementary'),...good.slice(1)],[zone('Webb','elementary'),...good]]){
  const out=html(item,raw(features));
  assert.match(out,/학교 후보 미표시/);
  assert.ok(!/Eddins|Webb|Finch|Boyd/.test(out));
 }
 const conflict={kind:'source-conflict',reason:'학교명 불일치'};
 const saved=addCandidate([],{address:'100 Synthetic St',ll:[33.2,-96.6],geocodeQuality:item.geocodeQuality,mckinneyLiveCheck:conflict})[0];
 const out=html(saved,raw(good));
 assert.match(out,/학교명 불일치/);assert.ok(!out.includes('Finch'));
});
test('Allen address-table result and hard warnings keep their existing text',()=>{
 assert.match(html(item,{district:'AISD',status:'unverified-year',allen:['x','1','Evans','Ereckson','Lowery','Allen High School']}),/학년도 미표기[\s\S]*Evans/);
 assert.match(html(item,{status:'needs-address-verification'}),/주소 정밀도 확인 필요/);
 assert.match(html(item,{status:'conflict',matches:[]}),/서로 다른 학군 자료가 겹칩니다/);
});
