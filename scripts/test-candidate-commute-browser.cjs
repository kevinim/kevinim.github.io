#!/usr/bin/env node
'use strict';
// Offline: travel times from homes to the workplace and to destinations A and B,
// on the real index.html. Esri and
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
 point('6000 Tennyson Pkwy, Plano, TX 75024',-96.81,33.07),point('10 Example Rd, Plano, TX 75025',-96.75,33.09),
 point('20 Example Rd, Allen, TX 75013',-96.69,33.11),point('30 Example Rd, Frisco, TX 75034',-96.83,33.15),
 point('500 Fir St, Allen, TX 75013',-96.71,33.12),point('600 Gum St, Allen, TX 75013',-96.72,33.13)];
const HOMES=['100','300','500','600'].map(n=>PLACES.find(p=>p.address.startsWith(n+' '))).map(p=>p.location.x.toFixed(6)+','+p.location.y.toFixed(6));
// Later homes are 10 minutes farther and later destinations 5 minutes farther.
function tableAnswer(target){
 const points=decodeURIComponent(new URL(target).pathname).split('/').pop().split(';'),homes=points.filter(p=>HOMES.includes(p)).length;
 const grid=(out,back)=>points.map((_,i)=>points.map((_,j)=>i===j?0:i<homes&&j>=homes?out(i,j-homes):j<homes&&i>=homes?back(j,i-homes):1));
 return {code:'Ok',durations:grid((h,d)=>1320+600*h+300*d,(h,d)=>1380+600*h+300*d),
  distances:grid((h,d)=>24140.16+8046.72*h,(h,d)=>25749.504+8046.72*h)};
}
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
   const geocoded=[],routed=[],errors=[];let failRoute=false,holdRoute=null,suggested=0;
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
     return route.fulfill({json:tableAnswer(target)}).catch(()=>{});
    }
    if(target.includes('/GeocodeServer/suggest')){
     suggested++;
     return route.fulfill({json:{suggestions:[{text:'5000 Legacy Dr, Plano, TX, 75024',magicKey:'synthetic'}]}});
    }
    return route.abort();
   });
   await page.addInitScript(saved=>{if(!localStorage.length)localStorage.setItem('tx-dashboard-home-candidates-v1',saved)},SAVED);
   await page.goto(url,{waitUntil:'load'});
   const button=page.locator('#candidateCommute'),status=page.locator('#candidateCommuteStatus'),table=page.locator('.candidate-table');
   await button.waitFor();
   assert.deepEqual([geocoded.length,routed.length],[0,0],'opening the page sends no saved address');
   await button.click();
   assert.match(await status.innerText(),/직장을 고르거나/);
   assert.equal(geocoded.length,0,'no destination, no request');
   // Without a workplace its two rows are left out and the table says how to fill them.
   assert.doesNotMatch(await table.innerText(),/통근 추정 \(|월 유류비 추정|미계산/);
   await page.locator('.candidate-panel').getByRole('button',{name:'직장 정하기'}).click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'candidateWorkplace','the workplace is set beside the table');
   const workplaceForm=page.locator('.candidate-workplace');
   await page.locator('#candidateWorkplace').fill('5000 Leg');
   await workplaceForm.getByRole('button',{name:'저장하고 통근 계산'}).click();
   assert.match(await workplaceForm.innerText(),/번지와 TX가 있는 주소/);
   assert.equal(geocoded.length,0,'an incomplete workplace is not looked up');
   assert.doesNotMatch(await table.innerText(),/미설정|목적지 없음/,'unset destinations take no rows');
   assert.match(await table.locator('thead').innerText(),/후보 1[\s\S]*후보 2/,'homes are numbered; letters belong to destinations');

   const setDestination=value=>page.evaluate(v=>{const e=document.getElementById('destination');e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))},value);
   await setDestination('5000 Legacy Dr, Plano, TX');
   assert.match(await table.locator('tr',{hasText:'통근 추정'}).innerText(),/미계산/);
   await button.click();
   await page.getByText('3곳 중 2곳의 이동시간을 계산했습니다').waitFor();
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

   // Open cost items include fuel, so the lines add up to the total.
   await page.locator('#candidateCostToggle').click();
   assert.equal(await table.locator('tr',{hasText:'· 통근 유류비'}).count(),1);
   assert.equal(await table.locator('tr',{hasText:'월 유류비 추정'}).count(),0,'fuel is listed once');
   await page.locator('#candidateCostToggle').click();
   const stored=await page.evaluate(()=>JSON.stringify(localStorage));
   assert.deepEqual(JSON.parse(await page.evaluate(()=>localStorage.getItem('tx-dashboard-workplace-current-v1'))),{address:'5000 Legacy Dr, Plano, TX',auto:true});
   assert.doesNotMatch(stored,/33\.1|96\.7|outMinutes|1320/,'no coordinate or estimate is stored');
   assert.ok(await page.evaluate(()=>document.querySelector('.candidate-panel').scrollWidth-document.querySelector('.candidate-panel').clientWidth)<=2,'no overflow at '+width);
   if(process.env.SHOT_DIR)await page.locator('.candidate-panel').screenshot({path:path.join(process.env.SHOT_DIR,'commute-'+width+'.png')});

   // A failed recalculation keeps the previous result; a new destination hides it.
   failRoute=true;await button.click();
   await page.getByText('이동시간을 계산하지 못했습니다').waitFor();
   assert.equal(geocoded.length,4,'known locations are not sent again');
   assert.match(await table.innerText(),/출근 약 22분/);
   failRoute=false;
   let release;holdRoute=new Promise(done=>{release=done});
   await button.click();
   await page.getByText('가는 길과 오는 길을 계산하는 중입니다').waitFor();
   await setDestination('6000 Tennyson Pkwy, Plano, TX');
   await page.getByText('목적지가 바뀌어').waitFor();
   release();holdRoute=null;
   assert.doesNotMatch(await table.innerText(),/출근 약 22분/,'an estimate for another workplace is never shown');
   // The button said that later runs start by themselves.
   await table.getByText('출근 약 22분').waitFor();

   // Destinations A and B: saving them starts the calculation without another click.
   const form=page.locator('.candidate-destinations'),line=page.locator('#homeDestinationTimes');
   const place=slot=>({name:form.locator('fieldset').nth(slot).locator('input').first(),address:page.locator('#destination'+'AB'[slot]+'Address')});
   const save=()=>form.getByRole('button',{name:'목적지 저장'}).click();
   const tableRow=text=>table.locator('tr',{hasText:text+' (교통량 제외)'});
   await form.locator('summary').click();
   await place(0).name.fill('교회');
   await place(0).address.fill('Plano 어딘가');
   await save();
   assert.match(await form.innerText(),/번지와 TX가 있어야/);
   let before=[geocoded.length,routed.length];
   await place(0).address.fill('10 Example Rd, Plano, TX 75025');
   await place(1).address.fill('20 Example Rd, Allen, TX 75013');
   await save();
   assert.match(await form.innerText(),/목적지를 저장했습니다/);
   assert.doesNotMatch(await page.locator('#candidateStatus').innerText(),/목적지를 저장했습니다/,'the notice is shown once');
   assert.match(await tableRow('목적지 A · 교회').innerText(),/계산 중…/);
   assert.match(await cards.nth(0).innerText(),/목적지 A · 교회[\s\S]*이동시간 계산 중…/);
   await tableRow('목적지 A · 교회').getByText('가는 길 약 27분').waitFor();
   assert.match(await tableRow('목적지 B').innerText(),/가는 길 약 32분 · 오는 길 약 33분/);
   assert.equal(routed.length,before[1]+1,'one request for the workplace, A and B');
   assert.deepEqual(geocoded.slice(before[0]).filter(x=>!x.startsWith('400 ')),['10 Example Rd, Plano, TX 75025','20 Example Rd, Allen, TX 75013']);
   assert.match(await cards.nth(0).innerText(),/목적지 A · 교회[\s\S]*교통량 제외 약 27분 추정/);
   if(process.env.SHOT_DIR)await page.locator('.candidate-panel').screenshot({path:path.join(process.env.SHOT_DIR,'destinations-'+width+'.png')});
   const stored2=await page.evaluate(()=>localStorage.getItem('tx-dashboard-home-candidates-v1'));
   assert.match(stored2,/10 Example Rd/);
   assert.doesNotMatch(stored2,/33\.09|96\.75|outMinutes/,'the destination is stored as typed, without its location');
   await page.waitForTimeout(900);
   assert.equal(routed.length,before[1]+1,'a home that cannot be placed does not cause repeated requests');

   // Searching another address shows its times; saving that home needs no new request.
   await page.evaluate(()=>{
    // What useHomeCandidate leaves behind; it needs the map library, which is not loaded here.
    home={address:'500 Fir St, Allen, TX 75013',typedAddress:'500 Fir St, Allen, TX 75013',ll:[33.12,-96.71],
     geocodeQuality:{usableForSchoolCandidate:true,matchType:'PointAddress'}};
    document.getElementById('homeAssignmentPriority').hidden=false;
    document.getElementById('homeStatus').textContent='검색 결과 위치를 지도에 표시했습니다.';
   });
   await line.getByText(/이 집에서 직장 약 \d+분, 목적지 A · 교회 약 \d+분, 목적지 B 약 \d+분/).waitFor();
   if(process.env.SHOT_DIR)await page.locator('.home-controls').screenshot({path:path.join(process.env.SHOT_DIR,'searched-'+width+'.png')});
   const afterSearch=routed.length;
   await page.evaluate(()=>document.getElementById('addComparison').click());
   await page.locator('.candidate-library-item',{hasText:'500 Fir St'}).getByText(/목적지 B \d+분/).waitFor();
   assert.match(await status.innerText(),/저장된 집 4곳 중 3곳/,'the count includes the home that was just added');
   await page.waitForTimeout(900);
   assert.equal(routed.length,afterSearch);
   // A home saved before its times arrive is counted at once, not after the next run.
   let releaseNew;holdRoute=new Promise(done=>{releaseNew=done});
   await page.evaluate(()=>{
    home={address:'600 Gum St, Allen, TX 75013',typedAddress:'600 Gum St, Allen, TX 75013',ll:[33.13,-96.72],
     geocodeQuality:{usableForSchoolCandidate:true,matchType:'PointAddress'}};
    document.getElementById('addComparison').click();
   });
   assert.match(await status.innerText(),/저장된 집 5곳 중 3곳의 이동시간을 계산했습니다. 나머지 1곳은 계산하는 중/);
   releaseNew();holdRoute=null;
   await page.getByText('저장된 집 5곳 중 4곳의 이동시간을 계산했습니다. 교통량').waitFor();
   await page.locator('.candidate-library-item',{hasText:'600 Gum St'}).locator('summary').click();
   await page.locator('.candidate-library-item',{hasText:'600 Gum St'}).getByRole('button',{name:'후보 삭제'}).click();
   assert.match(await status.innerText(),/저장된 집 4곳 중 3곳/,'deleting a home updates the count');
   await page.evaluate(()=>clearHome());
   await line.waitFor({state:'hidden'});

   // Another place: old times disappear at once and minutes typed for the old place are cleared, with undo.
   await page.locator('.candidate-time-entry summary').first().click();
   await page.locator('[data-candidate-index="0"][data-candidate-minutes=destinationA]').fill('19');
   await page.locator('[data-candidate-index="0"][data-candidate-minutes=destinationA]').press('Tab');
   assert.match(await cards.nth(0).innerText(),/사용자 입력 19분/);
   failRoute=true;
   await place(0).address.fill('30 Example Rd, Frisco, TX 75034');
   await save();
   assert.match(await form.innerText(),/직접 입력한 시간 1개를 지웠습니다/);
   assert.match(await tableRow('목적지 A · 교회').innerText(),/계산 중…/);
   assert.match(await tableRow('목적지 B').innerText(),/가는 길 약 32분/,'the unchanged destination keeps its time');
   await page.getByText('이동시간을 계산하지 못했습니다').first().waitFor();
   const failed=routed.length;
   assert.match(await tableRow('목적지 A · 교회').innerText(),/미계산/,'a failure is not shown as still running');
   await page.waitForTimeout(900);
   assert.equal(routed.length,failed,'a failed automatic run waits for the button');
   failRoute=false;await button.click();
   await tableRow('목적지 A · 교회').getByText('가는 길 약').first().waitFor();
   await page.locator('#candidateUndo').click();
   assert.match(await cards.nth(0).innerText(),/사용자 입력 19분/);
   assert.equal(await place(0).address.inputValue(),'10 Example Rd, Plano, TX 75025','undo brings back the place too');

   // After a reload the times return once the comparison section is on screen: at once
   // on a computer, after scrolling on a phone.
   before=[geocoded.length,routed.length];
   await page.setViewportSize({width,height:500});
   // A plain reload would return to the scroll position, which counts as looking at it.
   await page.evaluate(()=>{history.scrollRestoration='manual'});
   await page.reload({waitUntil:'load'});
   await button.waitFor({state:'attached'});
   await page.waitForTimeout(900);
   if(width===390)assert.deepEqual([geocoded.length,routed.length],before,'a section off screen sends no saved address');
   await page.locator('.candidate-panel').scrollIntoViewIfNeeded();
   await tableRow('목적지 A · 교회').getByText('가는 길 약').first().waitFor();
   assert.equal(await page.locator('#destination').inputValue(),'6000 Tennyson Pkwy, Plano, TX','the workplace survives a reload');
   await table.getByText('출근 약').first().waitFor();
   // Half-typed text changes nothing until a suggestion is picked, and the pick closes the list.
   const field=page.locator('#destination'),workLink=()=>table.getByRole('link',{name:'후보 1 출근 경로'}).getAttribute('href');
   const oldLink=await workLink();
   await field.click();await field.fill('');await field.pressSequentially('5000 Leg');
   await page.locator('#destinationSuggestions button').waitFor();
   assert.equal(await workLink(),oldLink);
   assert.equal(await page.locator('#commuteCache a').count(),0);
   const asked=suggested;
   await page.locator('#destinationSuggestions button').click();
   assert.equal(new URL(await workLink()).searchParams.get('destination'),'5000 Legacy Dr, Plano, TX, 75024');
   assert.equal(await page.locator('#commuteCache a').count(),2);
   await page.waitForTimeout(600);
   assert.equal(await page.locator('#destinationSuggestions').isVisible(),false);
   assert.equal(suggested,asked,'the picked address is not searched again');
   await page.locator('#destinationClear').click();
   assert.equal(await page.evaluate(()=>localStorage.getItem('tx-dashboard-workplace-current-v1')),null,'emptying the field forgets the address');
   // Set from the comparison: saved, listed and calculated in one step.
   await page.locator('.candidate-panel').getByRole('button',{name:'직장 정하기'}).click();
   await page.locator('#candidateWorkplace').fill('6000 Tennyson Pkwy, Plano, TX');
   await workplaceForm.getByRole('button',{name:'저장하고 통근 계산'}).click();
   await table.getByText('출근 약').first().waitFor();
   assert.equal(await field.inputValue(),'6000 Tennyson Pkwy, Plano, TX');
   assert.equal(await workplaceForm.isVisible(),false);
   assert.ok(await page.evaluate(()=>document.querySelector('.candidate-panel').scrollWidth-document.querySelector('.candidate-panel').clientWidth)<=2,'no overflow with destinations at '+width);
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();server.close();}
 console.log('PASS saved-home commute 390/1366: workplace on click, A and B automatic, searched home, typed minutes, reload, failure and destination change');
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
