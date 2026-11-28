'use strict';
const assert=require('node:assert/strict');
const {plan}=require('../features/school-reference-preview.js');
const registry={'043907':{currency:'live',official:'https://example.org/finder'}};
const feature=(school,gradeLevel)=>({type:'Feature',properties:{school,gradeLevel},geometry:{type:'Polygon',coordinates:[[[0,0],[1,0],[1,1],[0,0]]]}});
const run=features=>plan({district:'043907',status:'finder-current',features},registry,x=>x);
const normal=[feature('Example Elementary','elementary'),feature('Example Middle','middle'),feature('Example High','high')];
assert.equal(run(normal).kind,'reference-only');
assert.deepEqual(run(normal).missing,[]);
for(const level of ['elementary','middle','high']){
 const result=run([...normal,feature('Other '+level,level)]);
 assert.equal(result.kind,'unavailable');
 assert.match(result.reason,/중첩/);
 assert.equal(result.candidates.length,0);
}
assert.equal(run(normal.slice(0,2)).kind,'reference-only');
assert.deepEqual(run(normal.slice(0,2)).missing,['고등']);
console.log('McKinney overlap regression passed');
