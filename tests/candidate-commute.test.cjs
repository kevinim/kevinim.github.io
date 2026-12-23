'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {tableUrl,parseTable,pickPlace,isPrecise}=require('../features/candidate-commute.js');
const {candidateSuitability}=require('../candidate-compare.js');
const {assertDestination}=require('../features/commute/provider-requests.js');

test('one allowed OSRM request covers every home and the workplace, longitude first',()=>{
 const url=tableUrl([[33.1,-96.7],[33.2,-96.8],[33.07,-96.82]]);
 assert.equal(new URL(assertDestination('osrm',url)).pathname,
  '/table/v1/driving/-96.700000,33.100000;-96.800000,33.200000;-96.820000,33.070000');
});
test('outbound and return are read separately; a missing direction gives no estimate',()=>{
 const data={code:'Ok',durations:[[0,9,1500],[9,0,null],[1740,600,0]],distances:[[0,9,16093.44],[9,0,5],[17702.784,5,0]]};
 const [[first],[second]]=parseTable(data,2);
 assert.deepEqual([first.outMinutes,first.backMinutes],[25,29]);
 assert.ok(Math.abs(first.outMiles-10)<1e-9&&Math.abs(first.backMiles-11)<1e-9);
 assert.equal(second,null);
 for(const bad of [null,{},{code:'NoTable'},{code:'Ok',durations:[[0]]}])assert.throws(()=>parseTable(bad,1));
});
test('one home and two destinations: each destination keeps its own pair of times',()=>{
 const grid=[[0,600,1200],[660,0,9],[null,9,0]];
 const [[a,b]]=parseTable({code:'Ok',durations:grid,distances:grid},1,2);
 assert.deepEqual([a.outMinutes,a.backMinutes],[10,11]);
 assert.equal(b,null);
});
test('workplace and homes need a real address point, not a city or ZIP center',()=>{
 const hit=(Addr_type,score=100)=>({candidates:[{address:'1 Main St, Plano, TX',score,location:{x:-96.8,y:33},attributes:{Addr_type}}]});
 assert.deepEqual(pickPlace(hit('PointAddress')),{address:'1 Main St, Plano, TX',ll:[33,-96.8]});
 for(const bad of [hit('Locality'),hit('Postal'),hit('PointAddress',80),{candidates:[]}])assert.equal(pickPlace(bad),null);
 assert.equal(isPrecise({ll:[33,-96],geocodeQuality:{matchType:'Subaddress'}}),true);
 assert.equal(isPrecise({ll:[33,-96],geocodeQuality:{matchType:'Postal'}}),false);
 assert.equal(isPrecise({ll:null,geocodeQuality:{matchType:'PointAddress'}}),false);
});
test('a free-flow estimate never counts as a checked commute and a typed time wins',()=>{
 const fact=(item,estimate)=>candidateSuitability(item,{},estimate).find(x=>x.id==='commute');
 const short=fact({},{outMinutes:22,backMinutes:24}),long=fact({},{outMinutes:31,backMinutes:30});
 assert.equal(short.state,'estimated');assert.match(short.value,/교통량 제외 약 22분/);
 assert.equal(long.state,'estimated');assert.match(long.value,/30분 초과 추정/);
 assert.equal(fact({travelMinutes:{commute:35}},{outMinutes:22,backMinutes:24}).state,'entered-over');
});
