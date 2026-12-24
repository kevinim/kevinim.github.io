#!/usr/bin/env node
'use strict';
// Offline: saved candidates, reload, comparison table, JSON backup, undo and
// hostile text, on a synthetic page. The geocoder is stubbed; nothing leaves.
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const root=path.resolve(__dirname,'..');
const shell='<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'self\'; style-src \'self\' \'unsafe-inline\'">'+
 '<style>.candidate-cards{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}@media(max-width:720px){.candidate-cards{grid-template-columns:minmax(0,1fr)}}</style></head><body>'+
 '<form id="homeForm"><input id="homeAddress"></form><button id="addComparison">Add</button><div id="map"></div>'+
 '<section class="candidate-panel"><span id="candidateCount"></span><div id="candidateStatus" role="status"></div><div id="candidateCards" class="candidate-cards"></div></section>'+
 '<script src="/stub.js"></script><script src="/geocode-quality.js"></script><script src="/features/candidate-store.js"></script><script src="/candidate-compare.js"></script><script src="/features/candidate-library.js" defer></script></body></html>';
const stub=`
 window.el=id=>document.getElementById(id);
 window.escape=s=>String(s??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
 window.homeZipMatches=()=>[];window.geocodeCalls=[];
 window.schoolAssignmentFor=item=>item.geocodeQuality?{status:'finder-current'}:{status:'needs-address-verification'};
 window.candidateSchoolHtml=item=>'<b>GIS 후보 · 배정 미인증</b><br>Synthetic Elementary '+escape(item.address);
 window.useHomeCandidate=x=>{window.lastOpened=x.address;return true};
 window.geocodeAddress=async address=>{geocodeCalls.push(address);return window.geocodeResult(address)};
 window.geocodeResult=address=>[{address,score:100,location:{x:-96.7,y:33.1},attributes:{Region:'TX',Addr_type:'PointAddress'}}];
 window.setHome=(address,typedAddress=address)=>{window.home={address,typedAddress,ll:[33.1,-96.7],geocodeQuality:{usableForSchoolCandidate:true}}};
 document.addEventListener('submit',e=>{e.preventDefault();window.submitted=el('homeAddress').value});
`;
const server=http.createServer((req,res)=>{
 const name=req.url.split('?')[0];
 if(name==='/'){res.setHeader('content-type','text/html');return res.end(shell);}
 if(name==='/stub.js'){res.setHeader('content-type','text/javascript');return res.end(stub);}
 const file=path.join(root,path.normalize(name));
 if(!/\.(js|css)$/.test(name)||!fs.existsSync(file)){res.statusCode=404;return res.end();}
 res.setHeader('content-type',name.endsWith('.js')?'text/javascript':'text/css');res.end(fs.readFileSync(file));
});

(async()=>{
 await new Promise(done=>server.listen(0,'127.0.0.1',done));
 const url='http://127.0.0.1:'+server.address().port+'/';
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1366]){
   const context=await browser.newContext({viewport:{width,height:900},acceptDownloads:true});
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   page.on('console',m=>{if(m.type()==='error'&&!/404/.test(m.text()))errors.push(m.text())});
   const status=()=>page.locator('#candidateStatus').innerText();
   const add=async(address,typed)=>{await page.evaluate(([a,t])=>setHome(a,t),[address,typed||address]);await page.locator('#addComparison').click();};
   const row=address=>page.locator('.candidate-library-item',{hasText:address});
   const saved=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('tx-dashboard-home-candidates-v1'))?.candidates??null);
   await page.goto(url);
   assert.equal(await page.locator('link[data-candidate-library-css]').count(),0,'no optional CSS on first paint');
   assert.equal(await page.locator('#candidateExport').isVisible(),false);
   assert.equal(await saved(),null,'nothing is stored before the user adds a home');

   // Four homes: three compared, the fourth is saved only. Units are separate homes.
   await add('100 Oak St, Allen, TX 75013','100 Oak St Apt 5, Allen, TX 75013');
   await add('100 Oak St, Allen, TX 75013','100 Oak St Apt 6, Allen, TX 75013');
   await add('300 Elm St, Prosper, TX 75078');
   await add('400 Ash St, McKinney, TX 75070');
   assert.match(await status(),/이미 3곳을 비교 중/);
   assert.equal(await page.locator('.candidate-card').count(),3);
   assert.equal(await page.locator('.candidate-library-item').count(),4);
   await add('300 Elm St, Prosper, TX 75078');
   assert.match(await status(),/이미 저장된 후보/);
   assert.equal((await saved()).length,4);
   assert.doesNotMatch(JSON.stringify(await saved()),/33\.1|96\.7|Synthetic/,'no coordinates or schools stored');

   // Edit one home, then go straight to a button: the click must not be lost.
   const first=row('Apt 5');
   await first.locator('summary').click();
   await first.locator('[data-library-field=listingUrl]').fill('javascript:alert(1)');
   await first.locator('[data-library-field=monthlyRent]').click();
   assert.match(await status(),/https:\/\//);
   assert.equal(await first.locator('[data-library-field=listingUrl]').getAttribute('aria-invalid'),'true');
   await first.locator('[data-library-field=listingUrl]').fill('https://www.example.com/home/1');
   await first.locator('[data-library-field=visitStatus]').selectOption('visited');
   await first.locator('[data-library-field=leaseStatus]').selectOption('issue');
   await first.locator('[data-library-field=memo]').fill('<img src=x onerror=window.__xss=1> 마당 작음');
   await first.locator('[data-library-field=monthlyRent]').fill('2450');
   await page.locator('[data-remove="2"]').click();
   assert.equal(await page.locator('.candidate-card').count(),2,'click right after an edit still works');
   assert.match(await status(),/저장된 후보에는 그대로/);
   assert.equal((await saved())[0].monthlyRent,2450);
   await row('400 Ash').locator('.candidate-library-pick input').check();
   assert.equal(await page.locator('.candidate-card').count(),3);
   await row('300 Elm').locator('.candidate-library-pick input').click();
   assert.equal(await row('300 Elm').locator('.candidate-library-pick input').isChecked(),false,'a fourth comparison is refused');
   await page.locator('.candidate-time-entry summary').first().click();
   await page.locator('[data-candidate-index="0"][data-candidate-minutes=commute]').fill('28');
   await page.locator('[data-candidate-index="0"][data-candidate-minutes=destinationA]').focus();
   await page.locator('.candidate-housing-entry summary').nth(1).click();
   await page.locator('[data-candidate-rent="1"]').fill('2600');
   await page.locator('[data-candidate-rent="1"]').press('Tab');
   const table=page.locator('.candidate-table');
   assert.match(await table.locator('tr',{hasText:'월 임대료'}).innerText(),/\$2,450[\s\S]*가장 낮음[\s\S]*\$2,600[\s\S]*미입력/);
   assert.match(await table.innerText(),/28분/);
   assert.match(await table.innerText(),/방문 완료[\s\S]*계약서 확인할 점 있음[\s\S]*매물 보기[\s\S]*마당 작음/);
   assert.match(await table.locator('tr',{hasText:'학교 (참고)'}).innerText(),/배정 미인증[\s\S]*Synthetic Elementary/);
   assert.equal(await table.locator('a').first().getAttribute('rel'),'noopener noreferrer');

   // Reference monthly cost: estimates by city, a typed amount wins, the items open on request.
   const costRow=text=>table.locator('tr',{hasText:text}).innerText();
   const cost=first.locator('[data-library-field=gas]');
   assert.match(await costRow('월 총비용'),/약 \$2,806[\s\S]*빠짐: 통근 유류비, 가스, 인터넷, 통행료[\s\S]*약 \$2,956[\s\S]*임대료를 입력하면 계산/);
   assert.equal(await table.locator('tr',{hasText:'전기'}).count(),0);
   await page.locator('#candidateCostToggle').click();
   assert.equal(await page.evaluate(()=>document.activeElement.id),'candidateCostToggle');
   assert.match(await costRow('· 전기'),/\$164[\s\S]*텍사스 평균/);
   assert.match(await costRow('· 수도'),/\$154[\s\S]*Allen 요금표[\s\S]*\$173[\s\S]*McKinney 요금표/);
   assert.match(await table.innerText(),/이 동네 평균이 아닙니다/);
   assert.match(await first.innerText(),/월 \$2,450[\s\S]*참고 월 총비용 약 \$2,806/);
   // Typed amounts count at once, are saved on leaving, and a refused one changes nothing.
   // The third home has no rent yet, so no total is marked.
   assert.doesNotMatch(await costRow('월 총비용'),/가장 낮음/);
   await page.locator('[data-remove="2"]').click();
   assert.match(await costRow('월 총비용'),/약 \$2,806 가장 낮음/);
   await cost.fill('45');
   assert.match(await costRow('월 총비용'),/약 \$2,851 가장 낮음/,'an extra amount on the cheapest home keeps the mark while typing');
   assert.match(await costRow('월 총비용'),/약 \$2,851/);
   assert.match(await first.innerText(),/참고 월 총비용 약 \$2,851/);
   assert.equal((await saved())[0].monthlyCosts.gas,null);
   await cost.fill('');
   assert.match(await costRow('월 총비용'),/약 \$2,806/);
   await row('400 Ash').locator('.candidate-library-pick input').check();
   const size=selector=>table.locator(selector).first().evaluate(x=>parseFloat(getComputedStyle(x).fontSize));
   assert.ok(await size('.candidate-table-rent')>await size('.candidate-table-total')&&await size('.candidate-table-total')>=15,'the rent leads, the total stays easy to see');
   await cost.fill('-3');
   assert.match(await costRow('월 총비용'),/약 \$2,806/);
   await cost.press('Tab');
   assert.match(await status(),/월 비용은 0~5,000달러/);
   await cost.fill('60');await cost.press('Tab');
   await first.locator('[data-library-field=trash]').fill('0');
   await first.locator('[data-library-field=trash]').press('Tab');
   assert.match(await costRow('월 총비용'),/약 \$2,845/);
   assert.match(await costRow('· 가스'),/\$60[\s\S]*직접 입력[\s\S]*빠짐/);
   assert.deepEqual([(await saved())[0].monthlyCosts.gas,(await saved())[0].monthlyCosts.trash],[60,0]);
   if(process.env.SHOT){
    await page.locator('.candidate-panel').screenshot({path:process.env.SHOT+'-'+width+'.png'});
   }

   // Remaining checks: the state of each home, and each button opens the field that closes it.
   const check=(home,name)=>home.locator('[data-check='+name+']');
   const focusedField=()=>page.evaluate(()=>document.activeElement.dataset.libraryField);
   const second=row('Apt 6');
   assert.deepEqual(await first.locator('[data-check]').evaluateAll(list=>list.map(x=>x.dataset.check+':'+x.dataset.done)),
    ['school:false','commute:true','cost:false','visit:true','lease:false']);
   assert.match(await check(first,'commute').innerText(),/✓ 통근[\s\S]*직접 확인 28분/);
   assert.match(await check(first,'cost').innerText(),/통근 유류비 외 2개 금액 없음/);
   assert.match(await table.locator('tr',{hasText:'남은 확인'}).innerText(),/배정, 비용, 계약[\s\S]*배정, 통근, 비용, 방문, 계약/);
   for(const [name,field] of [['school','assignmentChecked'],['commute','commute'],['cost','fuel'],['visit','visitStatus'],['lease','leaseStatus']]){
    await check(second,name).click();
    assert.equal(await focusedField(),field);
   }
   await second.locator('[data-library-field=commute]').fill('300');
   await second.locator('[data-library-field=commute]').press('Tab');
   assert.match(await status(),/1~240분/);
   assert.equal(await check(second,'commute').getAttribute('data-done'),'false');
   await second.locator('[data-library-field=commute]').fill('35');
   await second.locator('[data-library-field=commute]').press('Tab');
   assert.equal(await check(second,'commute').getAttribute('data-done'),'true');
   await second.locator('[data-library-field=assignmentChecked]').check();
   assert.match(await check(second,'school').innerText(),/✓ 배정[\s\S]*20\d\d-\d\d-\d\d 확인 표시/);
   assert.match((await saved())[1].assignmentCheckedOn,/^20\d\d-\d\d-\d\d$/);
   assert.match(await page.locator('.candidate-card').nth(1).innerText(),/공식 검색기에서 직접 확인 표시/);
   await second.locator('[data-library-field=assignmentChecked]').uncheck();
   assert.equal((await saved())[1].assignmentCheckedOn,'');
   await second.locator('[data-library-field=assignmentChecked]').check();
   for(const key of ['fuel','gas','internet','tolls']){
    await second.locator('[data-library-field='+key+']').fill('0');
    await second.locator('[data-library-field='+key+']').press('Tab');
   }
   assert.match(await check(second,'cost').innerText(),/✓ 비용[\s\S]*추정 4개 포함/);
   await second.locator('[data-library-field=visitStatus]').selectOption('visited');
   await second.locator('[data-library-field=leaseStatus]').selectOption('done');
   assert.match(await table.locator('tr',{hasText:'남은 확인'}).innerText(),/배정, 비용, 계약[\s\S]*없음[\s\S]*배정, 통근/);
   if(process.env.SHOT)await page.locator('.candidate-panel').screenshot({path:process.env.SHOT+'-checks-'+width+'.png'});

   // Reload: notes return, location and schools need a deliberate lookup.
   await page.reload();
   assert.equal(await page.locator('.candidate-library-item').count(),4);
   assert.equal(await page.locator('.candidate-card').count(),3);
   assert.deepEqual(await page.evaluate(()=>geocodeCalls),[],'reload sends no address anywhere');
   assert.doesNotMatch(await page.locator('#candidateCards').innerText(),/Synthetic Elementary/);
   assert.equal(await row('Apt 6').locator('[data-check][data-done=true]').count(),5,'checks survive a reload');
   assert.match(await page.locator('.candidate-table').innerText(),/\$2,450[\s\S]*약 \$2,845/);
   await page.locator('[data-locate="0"]').click();
   await page.locator('.candidate-card').first().getByText('Synthetic Elementary').waitFor();
   assert.deepEqual(await page.evaluate(()=>geocodeCalls),['100 Oak St Apt 5, Allen, TX 75013']);
   await page.evaluate(()=>{geocodeResult=()=>[]});
   await page.locator('[data-locate="1"]').click();
   await page.getByText('텍사스 주소를 찾지 못했습니다').waitFor();
   assert.equal(await page.locator('[data-locate="1"]').isEnabled(),true);
   await page.locator('[data-open="1"]').click();
   assert.equal(await page.evaluate(()=>submitted),'100 Oak St Apt 6, Allen, TX 75013','unlocated home opens the normal search');

   // Backup, wipe, undo, restore.
   const [download]=await Promise.all([page.waitForEvent('download'),page.locator('#candidateExport').click()]);
   assert.match(download.suggestedFilename(),/^tx-home-candidates-\d{4}-\d{2}-\d{2}\.json$/);
   const file=await download.path(),backup=fs.readFileSync(file);
   await page.locator('#candidateClear').click();
   assert.equal(await page.evaluate(()=>localStorage.length),0,'delete all removes the stored addresses');
   await page.locator('#candidateUndo').click();
   assert.equal((await saved()).length,4);
   await row('400 Ash').locator('summary').click();
   await row('400 Ash').getByText('후보 삭제').click();
   assert.equal((await saved()).length,3);
   const upload=buffer=>page.locator('#candidateImportFile').setInputFiles({name:'b.json',mimeType:'application/json',buffer});
   await upload(Buffer.from('{"nope":1}'));
   await page.getByText('내보낸 후보 파일이 아닙니다').waitFor();
   assert.equal((await saved()).length,3);
   await upload(backup);
   await page.getByText('추가 1곳, 갱신 0곳, 기존 유지 3곳').waitFor();
   assert.equal((await saved()).length,4);

   // A second tab shows this tab's change instead of overwriting it.
   const other=await context.newPage();await other.goto(url);
   await row('300 Elm').locator('summary').click();
   await row('300 Elm').getByText('후보 삭제').click();
   await other.waitForFunction(()=>document.querySelectorAll('.candidate-library-item').length===3);

   assert.equal(await page.evaluate(()=>window.__xss),undefined);
   assert.equal(await page.locator('.candidate-panel img').count(),0,'memo stays text');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=2,'no horizontal overflow at '+width);
   assert.deepEqual(errors,[]);
   await context.close();
  }
 }finally{await browser.close();server.close();}
 console.log('PASS saved candidates 390/1366: save, reload, compare, link/status/memo, JSON backup, undo, second tab');
})().catch(error=>{console.error(error);process.exitCode=1;server.close();});
