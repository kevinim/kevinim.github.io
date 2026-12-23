#!/usr/bin/env node
'use strict';
// Offline: the ISD comparison on the real index.html; outside requests are refused.
// SCREENSHOT_DIR saves the open panel at each width.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..'),shots=process.env.SCREENSHOT_DIR;
const TYPES={'.html':'text/html','.js':'text/javascript','.css':'text/css'};
const server=http.createServer((req,res)=>{
 const name=decodeURIComponent(req.url.split('?')[0]),file=path.join(root,path.normalize(name==='/'?'/index.html':name));
 if(!fs.existsSync(file)||!fs.statSync(file).isFile()){res.statusCode=404;return res.end();}
 res.setHeader('content-type',TYPES[path.extname(file)]||'application/json');res.end(fs.readFileSync(file));
});
(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1366]){
   const page=await browser.newPage({viewport:{width,height:900},deviceScaleFactor:shots?2:1});
   const errors=[],requested=[];let fail=true;
   page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(/Content Security Policy/.test(m.text()))errors.push(m.text())});
   page.on('request',r=>{if(r.url().includes('isd-compare'))requested.push(r.url())});
   await page.route(u=>u.origin!==new URL(url).origin,r=>r.abort());
   await page.route('**/data/isd-compare-2026.json*',r=>fail?r.fulfill({status:503,body:''}):r.fallback());
   await page.goto(url,{waitUntil:'load'});
   const panel=page.locator('#isdCompare'),summary=panel.locator('summary');
   await summary.waitFor();
   assert.equal(await panel.evaluate(e=>e.open),false);
   assert.equal(requested.length,1,'Closed panel loads only its script');
   assert.equal(await page.evaluate(()=>document.querySelector('#txCompareSection').firstElementChild.id),'isdCompare');
   await summary.click();
   await panel.getByText('불러오지 못했습니다').waitFor();
   fail=false;
   await summary.click();await summary.click();
   const table=panel.getByRole('table');
   await table.waitFor();
   await page.waitForFunction(()=>document.getElementById('isdCompareStyle')?.sheet);
   assert.deepEqual(await table.locator('thead th').allTextContents(),['항목','Allen ISD','McKinney ISD','Prosper ISD','Lewisville ISD']);
   assert.ok(await panel.getByText('같은 도시라도').isVisible(),'Address-first notice is visible');
   const row=name=>table.getByRole('row').filter({has:page.getByRole('rowheader',{name})});
   assert.match(await row('초등학교 등급').innerText(),/A 1곳 · B 7곳 · C 5곳 · D 4곳 · F 1곳/);
   assert.match(await row('2027–28 경계 변경').innerText(),/2027–28 경계 변경 여부 미확인/);
   assert.equal(await row('초등학교 등급').getByRole('cell').count(),4,'Table roles survive the phone layout');
   for(const link of await table.locator('a').all()){
    assert.match(await link.getAttribute('href'),/^https:\/\//);
    assert.equal(await link.getAttribute('rel'),'noopener noreferrer');
   }
   const fits=()=>page.evaluate(()=>{const h=document.querySelector('.isd-compare-holder');
    return h.scrollWidth<=h.clientWidth&&document.documentElement.scrollWidth<=innerWidth});
   assert.ok(await fits(),'No sideways scrolling at '+width);
   if(shots)await panel.screenshot({path:path.join(shots,'isd-'+width+'.png')});
   await page.getByLabel('Frisco ISD도 함께 보기').check();
   assert.equal(await table.locator('thead th').count(),6);
   assert.ok(await fits(),'No sideways scrolling with Frisco at '+width);
   await page.evaluate(()=>{document.documentElement.dataset.theme='light'});
   if(shots)await panel.screenshot({path:path.join(shots,'isd-light-'+width+'.png')});
   assert.deepEqual(errors,[]);
   await page.close();
  }
  console.log('PASS ISD comparison: lazy load, retry, 4 or 5 districts, phone and desktop');
 }finally{await browser.close();server.close()}
})().catch(error=>{console.error(error);process.exit(1)});
