'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {plan}=require('../features/school-reference-preview.js');
const registry={'043907':{currency:'live',official:'https://example.org/finder'}};
const feature=(school,gradeLevel)=>({
 type:'Feature',
 properties:{school,gradeLevel},
 geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}
});
const run=features=>plan({district:'043907',status:'finder-current',features},registry,x=>x);
const normal=[
 feature('Example Elementary','elementary'),
 feature('Example Middle','middle'),
 feature('Example High','high')
];

test('McKinney shows one candidate at each grade without claiming residence assignment',()=>{
 const result=run(normal);
 assert.equal(result.kind,'reference-only');
 assert.deepEqual(result.missing,[]);
 assert.deepEqual(result.candidates.map(x=>x.level),['초등','중등','고등']);
 assert.match(result.provenance.officialAddressAssignment,/미인증/);
 assert.equal(Object.hasOwn(result,'address'),false);
});

test('McKinney rejects multiple candidate schools of the same grade regardless of distinct names or order',()=>{
 for(const level of ['elementary','middle','high']){
  for(const replacement of ['Other '+level,normal.find(f=>f.properties.gradeLevel===level).properties.school]){
   const extra=feature(replacement,level);
   for(const features of [[...normal,extra],[extra,...normal]]){
    const result=run(features);
    assert.equal(result.kind,'unavailable',level+' / '+replacement);
    assert.match(result.reason,/(중첩|중복)/);
    assert.equal(result.candidates.length,0);
   }
  }
 }
});

test('McKinney preserves partial school-grade coverage and rejects only duplicate grade candidates',()=>{
 const partial=run(normal.slice(0,2));
 assert.equal(partial.kind,'reference-only');
 assert.deepEqual(partial.missing,['고등']);
 assert.equal(run([normal[0]]).kind,'reference-only');
 assert.equal(run([normal[0],feature('Another Elementary','elementary')]).kind,'unavailable');
});

test('other districts retain their independent candidate policy',()=>{
 const reg={FISD:{currency:'current',official:'https://example.org/frisco'}};
 const raw={district:'FISD',status:'current',features:[
  feature('School A','elementary'),feature('School B','elementary')
 ]};
 const result=plan(raw,reg,x=>x);
 assert.equal(result.kind,'reference-only');
 assert.deepEqual(result.missing,['중등','고등']);
});
