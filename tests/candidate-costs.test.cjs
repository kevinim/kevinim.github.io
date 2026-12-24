'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const costs=require('../features/candidate-costs.js');
const store=require('../features/candidate-store.js');
const near=(actual,expected)=>assert.ok(Math.abs(actual-expected)<.005,actual+' is not '+expected);
const line=(summary,key)=>summary.lines.find(x=>x.key===key);

test('the store keeps exactly the items that the cost module shows',()=>{
 assert.deepEqual(costs.ITEMS.map(x=>x.key),[...store.COSTS]);
});
test('the city is read only from its place before the state or ZIP',()=>{
 for(const address of ['1 Main St, Allen, TX 75013','1 Main St, Allen, TX, 75013, USA','1 Main St Allen TX','1 Main St, allen, Texas 75013-1234','1 Main St, Allen 75013'])
  assert.equal(costs.cityOf(address),'Allen',address);
 assert.equal(costs.cityOf('9 Oak Dr, McKinney, TX 75071'),'McKinney');
 assert.equal(costs.cityOf('1 Main St, Flower  Mound, TX 75028'),'Flower Mound');
 assert.equal(costs.cityOf('1 Main St, Lewisville, TX 75067'),'Lewisville');
 for(const address of ['1 Lewisville Dr, Highland Village, TX 75077','1 Allen St, Plano, TX 75024','1 Prosper Trl, Frisco, TX 75033','1 Main St, McAllen, TX 78501','1 Main St, Allen','',null])
  assert.equal(costs.cityOf(address),null,String(address));
});
test('water, sewer and drainage follow each published rate table',()=>{
 near(costs.waterBill('Allen'),27.08+6.5*6.15+45.68+6.5*5.52+5.25);
 near(costs.waterBill('McKinney'),21.60+7*5.45+7.50+31.20+8*8.65+5.50);
 near(costs.waterBill('Prosper'),16.42+8*5.50+44.72+8*7.71+4);
 near(costs.waterBill('Flower Mound'),49.46+6*5.62+28.53+6*5.80+6.50);
 // Flower Mound prints $63.33 as the largest sewer bill without a winter average.
 near(costs.waterBill('Flower Mound',16000),49.46+8*5.62+5*7.60+8.65+63.33+6.50);
 // Lewisville prints the new-customer sewer maximum, $30.59.
 near(costs.waterBill('Lewisville'),19.79+8*4.08+30.5875+7);
 near(costs.waterBill('Lewisville',9000),19.79+8*4.08+4.70+30.5875+7);
 // Allen prints its largest sewer bill, $92.60; McKinney bills sewer for 8,000 gallons at most.
 near(costs.waterBill('Allen',12000),27.08+10.5*6.15+92.60+5.25);
 near(costs.waterBill('Allen',1000),27.08+45.68+5.25);
 near(costs.waterBill('McKinney',21000),21.60+7*5.45+13*7.50+9.50+31.20+8*8.65+5.50);
});
test('the total is the rent plus the whole-dollar lines, and names what is missing',()=>{
 const result=costs.summarize({address:'1 Main St, Allen, TX 75013',rent:2500,costs:{}});
 assert.deepEqual(result.lines.filter(x=>x.usd!==null).map(x=>[x.key,x.usd,x.basis]),
  [['electricity',164,'텍사스 평균'],['water',154,'Allen 요금표'],['trash',21,'Allen 요금표'],['insurance',17,'텍사스 평균']]);
 assert.equal(result.total,2500+164+154+21+17);
 assert.deepEqual(result.missing,['통근 유류비','가스','인터넷','통행료']);
 const elsewhere=costs.summarize({address:'1 Main St, Frisco, TX 75033',rent:2500});
 assert.deepEqual(elsewhere.missing.slice(0,2),['수도·하수·배수','쓰레기']);
});
test('typed amounts win, zero counts as known, and no rent means no total',()=>{
 const input={address:'1 Main St, Prosper, TX 75078',rent:3000,fuelUsd:61.4,costs:{electricity:210,trash:0,tolls:0,gas:null}};
 const result=costs.summarize(input);
 assert.deepEqual([line(result,'electricity').usd,line(result,'electricity').basis,line(result,'electricity').estimate.usd],[210,'직접 입력',164]);
 assert.equal(line(result,'trash').usd,0);
 assert.equal(line(result,'fuel').usd,61);
 assert.deepEqual(result.missing,['가스','인터넷']);
 assert.equal(costs.summarize({...input,rent:null}).total,null);
});
test('the lowest total is marked only when no missing item could change it',()=>{
 const home=(address,extra={},rent=2500)=>costs.summarize({address,rent,costs:extra});
 const allen=home('1 Main St, Allen, TX 75013'),prosper=home('1 Main St, Prosper, TX 75078');
 assert.equal(costs.cheapest([allen,prosper]),Math.min(allen.total,prosper.total));
 assert.equal(costs.cheapest([allen,home('1 Main St, Frisco, TX 75033')]),null,'Frisco leaves out water and trash');
 // The cheapest home counts one item more than the others and is still cheapest.
 const low=home('1 Main St, Allen, TX 75013',{tolls:30},2300);
 assert.equal(costs.cheapest([low,allen]),low.total);
 // The other home counts tolls; the tolls of the cheapest are unknown.
 assert.equal(costs.cheapest([allen,home('1 Main St, Allen, TX 75013',{tolls:30})]),null);
 assert.equal(costs.cheapest([allen,allen]),null);
 assert.equal(costs.cheapest([allen,home('1 Main St, Allen, TX 75013',{},null)]),null);
 assert.equal(costs.cheapest([allen]),null);
});
test('the note names its sources and warns once the rate tables are old',()=>{
 const note=costs.explain(['Allen',null],'2026-12-23');
 assert.match(note.text,/텍사스 평균이며 이 동네 평균이 아닙니다/);
 assert.match(note.text,/Allen 요금표/);assert.doesNotMatch(note.text,/McKinney 요금표|오래되어/);
 assert.ok(note.links.length===3&&note.links.every(([,url])=>url.startsWith('https://')));
 assert.match(costs.explain(['Lewisville']).text,/신규 고객 상한/);
 assert.match(costs.explain(['Prosper'],'2027-10-01').text,/오래되어/);
});
