'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {assessResidentialGeocode}=require('../geocode-quality.js');
// Synthetic addresses only: no household is queried or stored.
function hit(address,zip,type='PointAddress'){
 return {address,score:98,location:{x:-96.7,y:33.2},
  attributes:{Match_addr:address,Addr_type:type,Region:'Texas',Postal:zip}};
}
const usable=(typed,address,zip,type)=>assessResidentialGeocode(typed,hit(address,zip,type)).usableForSchoolCandidate;

test('a different numbered road with the same house number and ZIP fails closed',()=>{
 for(const [typed,returned,zip] of [
  ['100 County Road 123, McKinney, TX 75071','100 County Road 124, McKinney, Texas, 75071','75071'],
  ['100 State Highway 121, Allen, TX 75013','100 State Highway 5, Allen, Texas, 75013','75013'],
  ['100 W US Highway 380, Prosper, TX 75078','100 W US Highway 75, Prosper, Texas, 75078','75078'],
  ['100 County Road 123 McKinney TX 75071','100 County Road 124, McKinney, Texas, 75071','75071']
 ]){
  assert.equal(usable(typed,returned,zip),false,typed);
  assert.equal(usable(typed,typed.replace(' McKinney TX',', McKinney, TX'),zip),true,typed);
 }
});
test('trailing direction and words after a road suffix are part of the street name',()=>{
 assert.equal(usable('100 Synthetic Dr N, Allen, TX 75002','100 Synthetic Dr S, Allen, Texas, 75002','75002'),false);
 assert.equal(usable('100 Synthetic Dr N, Allen, TX 75002','100 Synthetic Dr N, Allen, Texas, 75002','75002'),true);
 assert.equal(usable('100 Synthetic Trail Run, Allen, TX 75002','100 Synthetic Trail, Allen, Texas, 75002','75002'),false);
 assert.equal(usable('100 Synthetic Trail Cove, Allen, TX 75002','100 Synthetic Trl Cv, Allen, Texas, 75002','75002'),true);
});
test('a street typed without a comma still matches when only its city, state and ZIP follow',()=>{
 for(const typed of ['100 Synthetic St Allen TX 75002','100 Synthetic Street Allen, TX 75002','100 Synthetic St TX 75002','100 Synthetic St 75002'])
  assert.equal(usable(typed,'100 Synthetic St, Allen, Texas, 75002','75002'),true,typed);
});
test('without a ZIP a typed city cannot be replaced by a different returned city',()=>{
 assert.equal(usable('100 Synthetic St, Allen, TX','100 Synthetic St, Frisco, Texas, 75034','75034'),false);
 assert.equal(usable('100 Synthetic St Allen TX','100 Synthetic St, Frisco, Texas, 75034','75034'),false);
 // No typed city: existing behavior, ties are resolved by the choice list.
 assert.equal(usable('100 Synthetic St','100 Synthetic St, Frisco, Texas, 75034','75034'),true);
 assert.equal(usable('100 Synthetic St, Allen, TX','100 Synthetic St, Allen, Texas, 75002','75002'),true);
 // A matching ZIP is stronger evidence than a postal-city alias.
 assert.equal(usable('100 Synthetic St, Fairview, TX 75069','100 Synthetic St, McKinney, Texas, 75069','75069'),true);
});
test('an autocomplete ", USA" suffix does not bypass the ZIP comparison',()=>{
 assert.equal(usable('100 Synthetic St, Allen, TX, 75002, USA','100 Synthetic St, Allen, Texas, 75013','75013'),false);
 assert.equal(usable('100 Synthetic St, Allen, TX, 75002, USA','100 Synthetic St, Allen, Texas, 75002','75002'),true);
});
test('a typed building or bare unit number cannot be satisfied by a building-less point',()=>{
 for(const typed of ['100 Synthetic St Bldg 8, Allen, TX 75002','100 Synthetic St, Building 8, Allen, TX 75002','100 Synthetic St, 204, Allen, TX 75002'])
  assert.equal(usable(typed,'100 Synthetic St, Allen, Texas, 75002','75002'),false,typed);
 assert.equal(usable('100 Synthetic St Bldg 8 Apt 204, Allen, TX 75002','100 Synthetic St, Apt 204, Allen, Texas, 75002','75002','Subaddress'),false);
 assert.equal(usable('100 Synthetic St Bldg 8 Apt 204, Allen, TX 75002','100 Synthetic St, Bldg 8, Apt 204, Allen, Texas, 75002','75002','Subaddress'),true);
});
