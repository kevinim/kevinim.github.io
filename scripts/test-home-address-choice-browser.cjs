#!/usr/bin/env node
'use strict';
// Offline, on the real index.html: a street typed without its direction, the choice
// list, the schools and warnings after the choice, and saving the confirmed home.
// Public school buildings stand in for homes; the geocoder is synthetic.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const leaflet=fs.readFileSync(require.resolve('leaflet/dist/leaflet.js'));
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0]),file=path.join(root,path.normalize(name==='/'?'/index.html':name));
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end();}
 res.setHeader('content-type',TYPES[path.extname(file)]||'application/json');res.end(fs.readFileSync(file));
});
const point=(address,x,y)=>({address,score:100,location:{x,y},
 attributes:{Match_addr:address,Addr_type:'PointAddress',Region:'TX',Postal:/\d{5}$/.exec(address)[0]}});
const NORTH=point('700 N Coleman St, Prosper, Texas, 75078',-96.8002,33.2424);
const SOUTH=point('700 S Coleman St, Prosper, Texas, 75078',-96.8002,33.23);
const HALL=point('1001 N Star Meadow Dr, Prosper, Texas, 75078',-96.836949,33.244559);
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  await Promise.all([390,1366].map(async width=>{
   const context=await browser.newContext({viewport:{width,height:900}}),page=await context.newPage(),errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   await page.route(u=>u.origin!==new URL(url).origin,async route=>{
    const target=route.request().url();
    if(target.endsWith('/leaflet.js'))return route.fulfill({contentType:'text/javascript',headers:{'access-control-allow-origin':'*'},body:leaflet});
    if(!target.includes('/findAddressCandidates'))return route.abort();
    const text=new URLSearchParams(route.request().postData()).get('SingleLine');
    return route.fulfill({json:{candidates:/Coleman/.test(text)?(/ N /.test(text)?[NORTH]:[NORTH,SOUTH]):[HALL]}});
   });
   await page.goto(url,{waitUntil:'load'});
   const panel=page.locator('#homeAssignmentPriority'),choices=page.locator('#homeCandidates button');
   const search=async text=>{await page.locator('#homeAddress').fill(text);await page.locator('#homeSearch').click();await choices.first().waitFor();};
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tx-dashboard-home-candidates-v1')).candidates);

   // A listing is saved before its direction is known.
   await page.evaluate(()=>CandidateBook.addListing({address:'700 Coleman St, Prosper, TX 75078',monthlyRent:'2500',listingUrl:''}));
   await search('700 Coleman St, Prosper, TX 75078');
   assert.equal(await choices.count(),2);
   assert.doesNotMatch(await panel.innerText(),/Reynolds/,'no school before the choice');
   await choices.filter({hasText:'700 N Coleman'}).click();
   await panel.getByText('신규 등록 제한 · Reynolds 중학교').waitFor();
   assert.match(await panel.innerText(),/RUCKER[\s\S]*Reynolds Middle School[\s\S]*Prosper High School/);
   assert.match(await page.locator('#homeAddress').inputValue(),/^700 N Coleman St/);
   await page.locator('#addComparison').click();
   const homes=await saved();
   assert.equal(homes.length,1,'the confirmed home replaces the unclear one');
   assert.match(homes[0].address,/^700 N Coleman St/);assert.equal(homes[0].monthlyRent,2500);
   assert.match(await page.locator('.candidate-card').innerText(),/신규 등록 제한 · Reynolds/);

   // One result on a different road name: ask, then show the fall 2027 change.
   await search('1001 Star Meadow Dr, Prosper, TX 75078');
   assert.equal(await choices.count(),1);
   assert.match(await page.locator('#homeStatus').innerText(),/아래 주소가 맞는지 확인/);
   assert.doesNotMatch(await panel.innerText(),/Hall/);
   await choices.first().click();
   await panel.getByText('2027년 가을부터 학교 변경 · Hall 초등 구역').waitFor();
   assert.equal(await panel.getByRole('link',{name:/2027년 가을 변경 발표/}).getAttribute('href'),'https://app.smore.com/n/g5wmdj');
   await page.locator('#addComparison').click();
   assert.match(await page.locator('.candidate-card').nth(1).innerText(),/2027년 가을부터 학교 변경[\s\S]*Watkins/);
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=2,'no horizontal overflow at '+width);
   if(process.env.SHOT){await page.evaluate(()=>{document.documentElement.dataset.theme='light'});await panel.screenshot({path:process.env.SHOT+width+'.png'});}
   assert.deepEqual(errors,[]);
   await context.close();
  }));
 }finally{await browser.close();server.close();}
 console.log('PASS address choice 390/1366: missing direction, confirmation, schools, enrollment and fall 2027 warnings, saved home');
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
