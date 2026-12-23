#!/usr/bin/env node
'use strict';
// Offline: commute estimates for saved homes on the real index.html. Esri and
// OSRM answers are synthetic and every other outside request is refused.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0]),file=path.join(root,path.normalize(name==='/'?'/index.html':name));
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end();}
 res.setHeader('content-type',TYPES[path.extname(file)]||'application/json');res.end(fs.readFileSync(file));
});
const point=(address,x,y,Addr_type='PointAddress')=>({address,score:100,location:{x,y},
 attributes:{Match_addr:address,Addr_type,Region:'TX',Postal:/\d{5}$/.exec(address)?.[0]||''}});
const PLACES=[point('100 Oak St, Allen, TX 75013',-96.7,33.1),point('300 Elm St, Prosper, TX 75078',-96.8,33.24),
 point('McKinney, TX 75070',-96.65,33.18,'Locality'),point('5000 Legacy Dr, Plano, TX 75024',-96.82,33.08),
 point('6000 Tennyson Pkwy, Plano, TX 75024',-96.81,33.07)];
const NOW='2026-12-22T18:00:00Z';
const home=(address,compared,extra={})=>({address,compared,updatedAt:NOW,...extra});
const SAVED=JSON.stringify({format:'tx-home-candidates',version:1,savedAt:NOW,candidates:[
 home('100 Oak St, Allen, TX 75013',true),home('300 Elm St, Prosper, TX 75078',true,{travelMinutes:{commute:41}}),
 home('400 Ash St, McKinney, TX 75070',false)]});

(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1366]){
   const context=await browser.newContext({viewport:{width,height:900}});
   const page=await context.newPage();
   const geocoded=[],routed=[],errors=[];let failRoute=false,holdRoute=null;
   page.on('pageerror',e=>errors.push(e.message));
   await page.clock.setFixedTime(NOW);
   await page.route(u=>u.origin!==new URL(url).origin,async route=>{
    const request=route.request(),target=request.url();
    if(target.includes('/findAddressCandidates')){
     const asked=new URLSearchParams(request.postData());
     assert.equal(asked.get('forStorage'),'false');
     const text=asked.get('SingleLine');geocoded.push(text);
     const number=text.split(' ')[0],hit=PLACES.find(p=>p.address.startsWith(number+' '))||PLACES[2];
     return route.fulfill({json:{candidates:[hit]}});
    }
    if(target.startsWith('https://router.project-osrm.org/table/')){
     routed.push(target);
     if(holdRoute)await holdRoute;
     if(failRoute)return route.fulfill({status:503,body:''}).catch(()=>{});
     return route.fulfill({json:{code:'Ok',durations:[[0,1,1320],[1,0,1920],[1380,1980,0]],
      distances:[[0,1,24140.16],[1,0,32186.88],[25749.504,33796.224,0]]}}).catch(()=>{});
    }
    return route.abort();
   });
   await page.addInitScript(saved=>{if(!localStorage.length)localStorage.setItem('tx-dashboard-home-candidates-v1',saved)},SAVED);
   await page.goto(url,{waitUntil:'load'});
   const button=page.locator('#candidateCommute'),status=page.locator('#candidateStatus'),table=page.locator('.candidate-table');
   await button.waitFor();
   assert.deepEqual([geocoded.length,routed.length],[0,0],'opening the page sends no saved address');
   await button.click();
   assert.match(await status.innerText(),/직장을 고르거나/);
   assert.equal(geocoded.length,0,'no destination, no request');

   const setDestination=value=>page.evaluate(v=>{const e=document.getElementById('destination');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},value);
   await setDestination('5000 Legacy Dr, Plano, TX');
   assert.match(await table.locator('tr',{hasText:'통근 추정'}).innerText(),/미계산/);
   await button.click();
   await page.getByText('3곳 중 2곳의 통근을 계산했습니다').waitFor();
   assert.match(await status.innerText(),/계산하지 못한 집: 400 Ash St/,'a city-center match gets no commute');
   assert.equal(geocoded.length,4);assert.equal(routed.length,1);
   assert.equal(decodeURIComponent(new URL(routed[0]).pathname),
    '/table/v1/driving/-96.700000,33.100000;-96.800000,33.240000;-96.820000,33.080000');
   const row=await table.locator('tr',{hasText:'통근 추정'}).innerText();
   assert.match(row,/출근 약 22분 · 퇴근 약 23분[\s\S]*15\.0 \/ 16\.0마일[\s\S]*가장 짧음[\s\S]*출근 약 32분 · 퇴근 약 33분/);
   assert.match(await table.locator('tr',{hasText:'출근 시간 (직접 확인)'}).innerText(),/미입력[\s\S]*41분/,'typed time is kept apart');
   const cards=page.locator('.candidate-card');
   assert.match(await cards.nth(0).innerText(),/교통량 제외 약 22분 추정/);
   assert.match(await cards.nth(1).innerText(),/입력 기준 30분 초과/);
   assert.match(await page.locator('.candidate-library-item').first().innerText(),/통근 추정 22분/);
   const links=table.locator('tr',{hasText:'Google 지도 경로'}).locator('a');
   assert.equal(await links.count(),6);
   assert.equal(new URL(await links.nth(1).getAttribute('href')).searchParams.get('destination'),'100 Oak St, Allen, TX 75013');
   assert.equal(new URL(await links.nth(2).getAttribute('href')).searchParams.get('avoid'),'tolls');

   // Fuel follows the existing cost panel, or says why it is missing.
   const snapshot=JSON.parse(fs.readFileSync(path.join(root,'data/aaa-dfw-fuel-prices.json'),'utf8'));
   const fuelRow=()=>table.locator('tr',{hasText:'월 유류비 추정'}).innerText();
   const fresh=Date.parse(NOW)-Date.parse(snapshot.metadata.priceDate+'T12:00:00Z')<=30*86400000;
   if(fresh){
    const expected=days=>Math.round(31*days/28*snapshot.metro.Dallas.regular);
    assert.ok((await fuelRow()).includes('약 $'+expected(12)));
    await page.evaluate(()=>{const e=document.getElementById('tollDays');e.value='20';e.dispatchEvent(new Event('change',{bubbles:true}))});
    assert.ok((await fuelRow()).includes('약 $'+expected(20)));
   }else assert.match(await fuelRow(),/유가 자료/);

   const stored=await page.evaluate(()=>JSON.stringify(localStorage));
   assert.doesNotMatch(stored,/Legacy|33\.1|96\.7|outMinutes|1320/,'no workplace, coordinate or estimate is stored');
   assert.ok(await page.evaluate(()=>document.querySelector('.candidate-panel').scrollWidth-document.querySelector('.candidate-panel').clientWidth)<=2,'no overflow at '+width);
   if(process.env.SHOT_DIR)await page.locator('.candidate-panel').screenshot({path:path.join(process.env.SHOT_DIR,'commute-'+width+'.png')});

   // A failed recalculation keeps the previous result; a new destination hides it.
   failRoute=true;await button.click();
   await page.getByText('통근을 계산하지 못했습니다').waitFor();
   assert.equal(geocoded.length,4,'known locations are not sent again');
   assert.match(await table.innerText(),/출근 약 22분/);
   failRoute=false;
   let release;holdRoute=new Promise(done=>{release=done});
   await button.click();
   await page.getByText('경로를 계산하는 중입니다').waitFor();
   await setDestination('6000 Tennyson Pkwy, Plano, TX');
   await page.getByText('목적지가 바뀌어').waitFor();
   release();holdRoute=null;
   assert.doesNotMatch(await table.innerText(),/출근 약 22분/,'an estimate for another workplace is never shown');
   await button.click();
   await page.getByText('3곳 중 2곳의 통근을 계산했습니다').waitFor();
   assert.match(await table.innerText(),/출근 약 22분/);
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();server.close();}
 console.log('PASS saved-home commute 390/1366: click-only requests, both directions, fuel, links, no storage, failure and destination change');
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
