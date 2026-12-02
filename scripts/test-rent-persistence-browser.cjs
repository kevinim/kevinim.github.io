#!/usr/bin/env node
'use strict';
// Rent filter + home-candidate persistence and fail-closed rent->school link.
// Synthetic, non-residential data only; geocoders and routing are blocked.
// Requires the repo served at SITE_URL (default http://127.0.0.1:8765/).
const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const base=process.env.SITE_URL||'http://127.0.0.1:8765/';
const FILTER_KEY='tx-dashboard-rent-filters-v1',CANDIDATE_KEY='tx-dashboard-candidates-v1';
const CHECKS=['rentMapDogs','rentMapCats','rentMapParking','rentMapLaundry','rentMapFurnished','rentMapPool','rentMapAC','rentMapDishwasher'];
const POINT=[33.0574,-96.7963];// public roadway area in Plano; not a residence
async function ready(page){
 await page.waitForFunction(()=>window.__rentMapUatReady===true,null,{timeout:80000});
}
async function state(page){return page.locator('#rentSchoolLink').getAttribute('data-state');}
(async()=>{
 const browser=await chromium.launch({headless:true,args:['--no-sandbox']});
 try{
  for(const width of [390,1366]){
   const context=await browser.newContext({viewport:{width,height:900}});
   const page=await context.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.route('**/*',route=>{
    const host=new URL(route.request().url()).hostname;
    return host==='127.0.0.1'||host==='localhost'||host==='unpkg.com'?route.fallback():route.abort('blockedbyclient');
   });
   await page.goto(base,{waitUntil:'domcontentloaded',timeout:90000});
   await ready(page);
   // 1. Fresh browser: empty filters, nothing stored, fail-closed school link.
   assert.equal(await page.locator('#rentMapMinPrice').inputValue(),'');
   assert.match(await page.locator('#rentMapHouses').getAttribute('href'),/\/houses-for-rent$/);
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),FILTER_KEY),null);
   assert.equal(await state(page),'no-address');
   assert.equal(await page.locator('#rentSchoolLinkSchools li').count(),0);
   assert.match(await page.locator('#rentSchoolLinkFinder').innerText(),/공식 학군 Finder/);
   // 2. All 13 filters + one candidate with rent notes.
   await page.fill('#rentMapMinPrice','1800');await page.fill('#rentMapMaxPrice','3200');
   await page.selectOption('#rentMapMinBeds','3');await page.selectOption('#rentMapMaxBeds','4');
   await page.locator('.rent-map-more summary').click();
   await page.selectOption('#rentMapMinBaths','2');
   for(const id of CHECKS)await page.check('#'+id);
   const before=await page.locator('#rentMapHouses').getAttribute('href');
   assert.match(before,/min-price=1\.8k,max-price=3\.2k,min-beds=3,max-beds=4,min-baths=2,has-pool,dogs-allowed,cats-allowed,air-conditioning,washer-dryer-in-unit,has-dishwasher,has-parking,is-furnished$/);
   await page.evaluate(ll=>{home={address:'1 Synthetic Test Way, Plano, TX 75093',typedAddress:'1 Synthetic Test Way, Plano, TX',ll,
    geocodeQuality:{usableForSchoolCandidate:false,reason:'synthetic'},parcel:{status:'idle'},officialReview:null,officialDraft:null};},POINT);
   await page.click('#addComparison');
   await page.locator('.candidate-housing-entry summary').first().click();
   const rent=page.locator('[data-candidate-housing="monthlyRent"][data-candidate-index="0"]');
   await rent.fill('2400');await rent.dispatchEvent('change');
   // 3. Reload: filters, Redfin link and candidate survive; home does not.
   await page.reload({waitUntil:'domcontentloaded',timeout:90000});
   await ready(page);
   assert.equal(await page.locator('#rentMapHouses').getAttribute('href'),before,'identical Redfin link after reload');
   for(const id of CHECKS)assert.equal(await page.locator('#'+id).isChecked(),true,id+' restored');
   await page.waitForFunction(()=>document.querySelectorAll('.candidate-card').length===1,null,{timeout:30000});
   const card=await page.locator('.candidate-card').first().innerText();
   assert.match(card,/1 Synthetic Test Way/);assert.match(card,/월세 \$2,400/);
   const stored=await page.evaluate(k=>localStorage.getItem(k),CANDIDATE_KEY);
   assert.ok(stored&&!/"assignment"|"officialReview":\{|"parcel":\{/.test(stored),'no school/parcel state persisted');
   assert.equal(await state(page),'no-address','reload never restores a searched home into the school link');
   // 4. Mirrors the canonical address panel only for the same ZIP; text only.
   await page.waitForFunction(ll=>typeof homeZipMatches==='function'&&homeZipMatches(ll).length===1,POINT,{timeout:60000});
   const zip=await page.evaluate(ll=>homeZipMatches(ll)[0].z,POINT);
   await page.selectOption('#zipSelect',zip);await page.dispatchEvent('#zipSelect','change');
   await page.waitForTimeout(800);
   await page.evaluate(ll=>{
    home={address:'1 Synthetic Test Way',ll,geocodeQuality:{usableForSchoolCandidate:false}};
    const panel=document.getElementById('homeAssignmentPriority');panel.hidden=false;
    document.getElementById('homeAssignmentPriorityStatus').textContent='GIS 후보 · 배정 미인증';
    const cards=document.getElementById('homeAssignmentPrioritySchools');cards.replaceChildren();
    for(const name of ['<img src=x onerror="window.__xss=1"> Synthetic Elementary','Synthetic Middle']){
     const c=document.createElement('div');c.className='home-assignment-school';
     const h=document.createElement('div');h.className='home-school-main';
     const s=document.createElement('strong');s.textContent=name;h.appendChild(s);c.appendChild(h);
     const chips=document.createElement('div');chips.className='home-school-chips';
     const chip=document.createElement('span');chip.className='home-school-chip';chip.textContent='초등';
     chips.appendChild(chip);c.appendChild(chips);cards.appendChild(c);
    }
   },POINT);
   await page.waitForFunction(()=>document.getElementById('rentSchoolLink').dataset.state==='mirrored',null,{timeout:10000});
   assert.equal(await page.locator('#rentSchoolLinkSchools li').count(),2);
   assert.equal(await page.locator('#rentSchoolLinkSchools img').count(),0,'mirrored names are text, never HTML');
   assert.equal(await page.evaluate(()=>window.__xss),undefined);
   const other=await page.evaluate(z=>[...document.querySelectorAll('#zipSelect option')].map(o=>o.value).find(v=>/^\d{5}$/.test(v)&&v!==z),zip);
   await page.selectOption('#zipSelect',other);await page.dispatchEvent('#zipSelect','change');
   await page.waitForFunction(()=>['zip-mismatch','withheld'].includes(document.getElementById('rentSchoolLink').dataset.state),null,{timeout:10000});
   assert.equal(await page.locator('#rentSchoolLinkSchools li').count(),0,'other ZIP never shows this address schools');
   // 5. Explicit clearing removes both stores.
   await page.click('#rentMapResetFilters');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),FILTER_KEY),null);
   await page.click('#candidateClearAll');
   assert.equal(await page.evaluate(k=>localStorage.getItem(k),CANDIDATE_KEY),null);
   assert.equal(await page.evaluate(()=>sessionStorage.length),0);
   assert.equal(await page.evaluate(()=>document.cookie),'');
   assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth)<=1,'no horizontal overflow');
   assert.match(await page.locator('#schoolMapStatus').innerText(),/학교|마커/);
   assert.deepEqual(errors,[]);
   console.log('PASS '+width+'px rent filters (13) + candidate persistence, fail-closed rent->school link');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error('FAIL rent persistence browser:',error.message);process.exit(1);});
