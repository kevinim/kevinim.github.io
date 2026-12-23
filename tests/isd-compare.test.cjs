'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const data=require('../data/isd-compare-2026.json');
const {build,level}=require('../scripts/build-isd-compare.cjs');
const ui=require('../features/isd-compare.js');
const {official}=require('../trusted-link-policy.js');
const byId=id=>data.districts.find(d=>d.id===id);

test('counts match the TEA files in the repository',()=>{
 assert.deepEqual(build(),data);
});
test('retired and non-zoned campuses are left out of the counts',()=>{
 assert.equal(byId('mckinney').tea.retiredExcluded,3);
 assert.equal(byId('prosper').tea.levels.elementary.campuses,20);
 for(const id of ['043901201','043907005','043907197','043912165'])assert.equal(level(id),null,id);
 // Mill Street became an early-childhood center in 2026-27; the other is a learning center.
 for(const id of ['061902141','061902144','061902005'])assert.equal(level(id),null,id);
 assert.equal(byId('lewisville').tea.levels.high.campuses,5);
 assert.equal(level('043905090'),'middle');
 for(const d of data.districts)for(const x of Object.values(d.tea.levels))
  assert.equal(Object.values(x.grades).reduce((a,b)=>a+b,0)+x.notRated,x.campuses,d.id);
});
test('every fact is confirmed with an approved source and date, or says 미확인',()=>{
 for(const d of data.districts)for(const [key,fact] of Object.entries(d.facts)){
  const at=d.id+'.'+key;
  assert.ok(['confirmed','partial','unknown'].includes(fact.status),at);
  if(fact.url)assert.equal(official(fact.url),fact.url,at);
  if(fact.status==='unknown')assert.match(fact.text,/미확인/,at);
  else{assert.ok(fact.url,at);assert.match(fact.checked,/^2026-\d\d-\d\d$/,at)}
 }
});
test('Frisco is a reference column, off until asked for',()=>{
 assert.deepEqual(ui.visible(data.districts,false).map(d=>d.id),['allen','mckinney','prosper','lewisville']);
 assert.equal(ui.visible(data.districts,true).length,5);
});
test('missing values read as 미확인, never as zero',()=>{
 assert.equal(ui.meetsCell({reported:0},4).value,'미확인');
 assert.deepEqual(ui.gradeCell({levels:{high:{grades:{A:0},notRated:0,score:null}}},'high'),{value:'미확인',note:'점수 미확인'});
 assert.equal(ui.gradeCell(byId('mckinney').tea,'elementary').value,'A 1곳 · B 7곳 · C 5곳 · D 4곳 · F 1곳');
});
test('the panel writes text only and keeps no visitor data',()=>{
 const source=fs.readFileSync(path.join(root,'features/isd-compare.js'),'utf8');
 assert.doesNotMatch(source,/innerHTML|insertAdjacentHTML|localStorage|sessionStorage|homeAddress/);
});
