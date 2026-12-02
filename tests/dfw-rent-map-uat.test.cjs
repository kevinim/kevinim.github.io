'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const core=require('../features/dfw-rent-map-uat-core.js');
test('Redfin links are ZIP-scoped and HTTPS without user data',()=>{
 assert.equal(core.redfinUrl('75093','houses'),'https://www.redfin.com/zipcode/75093/houses-for-rent');
 assert.equal(core.redfinUrl('75034','apartments'),'https://www.redfin.com/zipcode/75034/apartments-for-rent');
 assert.equal(core.redfinUrl('75093','not-supported'),'');
 for(const invalid of ['','abc','75093%2F..','75093/evil','75093?x=1','075093','75093\nabc'])assert.equal(core.redfinUrl(invalid,'houses'),'');
});
test('Redfin rental deep links use Redfin-confirmed price and bedroom format',()=>{
 const f={minPrice:2000,maxPrice:3500,minBeds:3};
 assert.equal(core.redfinUrl('75093','houses',f),
   'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=house,min-price=2k,max-price=3.5k,min-beds=3');
 assert.equal(core.redfinUrl('75093','apartments',{minPrice:1500,maxPrice:3000,minBeds:2,maxBeds:3}),
   'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=multifamily,min-price=1.5k,max-price=3k,min-beds=2,max-beds=3');
 assert.equal(core.redfinUrl('75034','houses',{maxPrice:2750}),
   'https://www.redfin.com/zipcode/75034/rentals/filter/property-type=house,max-price=2.75k');
 assert.equal(core.redfinUrl('75034','houses',{minBeds:0,maxBeds:0}),
   'https://www.redfin.com/zipcode/75034/rentals/filter/property-type=house,min-beds=0,max-beds=0');
 assert.equal(core.redfinUrl('75034','houses',{maxPrice:900}),
   'https://www.redfin.com/zipcode/75034/rentals/filter/property-type=house,max-price=900');
 assert.equal(core.redfinUrl('75034','houses',{maxPrice:''}),
   'https://www.redfin.com/zipcode/75034/houses-for-rent');
});
test('Rental filter ranges and malicious inputs are rejected safely',()=>{
 const cases=[
   {minPrice:4000,maxPrice:3000},
   {minBeds:4,maxBeds:2},
   {minPrice:'1000,property-type=house'},
   {maxPrice:'2500/min-beds=5'},
   {minPrice:-100},
   {maxPrice:50001},
   {minBeds:6},
   {maxBeds:99},
   {maxPrice:'NaN'}
 ];
 for(const f of cases)assert.throws(()=>core.redfinUrl('75093','houses',f),RangeError);
});
test('Redfin advanced rental filters match verified source controls',()=>{
  assert.equal(core.redfinUrl('75093','houses',{minPrice:2000,maxPrice:3500,minBeds:3,minBaths:2,dogs:true,parking:true,laundry:true}),
    'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=house,min-price=2k,max-price=3.5k,min-beds=3,min-baths=2,dogs-allowed,washer-dryer-in-unit,has-parking');
  assert.equal(core.redfinUrl('75093','apartments',{cats:true,furnished:true,pool:true,ac:true,dishwasher:true}),
    'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=multifamily,has-pool,cats-allowed,air-conditioning,has-dishwasher,is-furnished');
  assert.equal(core.redfinUrl('75093','houses',{minBaths:'1.5'}),
    'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=house,min-baths=1.5');
  assert.equal(core.redfinUrl('75093','houses',{dogs:false,cats:false}),
    'https://www.redfin.com/zipcode/75093/houses-for-rent');
  for(const bad of ['0','0.5','7','1.75','2,has-pool','invalid'])
    assert.throws(()=>core.redfinUrl('75093','houses',{minBaths:bad}),RangeError);
});
test('Redfin brand image and advanced filters are available in approved production and preview',()=>{
  const js=fs.readFileSync('features/dfw-rent-map-uat.js','utf8');
  const html=fs.readFileSync('rent-map-uat.html','utf8');
  const index=fs.readFileSync('index.html','utf8');
  assert.match(js,/rent-map-redfin-icon/);
  assert.match(js,/data:image\/png;base64,/);
  assert.match(js,/<details class="rent-map-more">/);
  assert.match(js,/rentMapMinBaths/);
  assert.match(index,/features\/dfw-rent-map-uat\.js/);
  assert.match(core.redfinUrl('75093','houses'),/^https:\/\/www\.redfin\.com\//);
  assert.doesNotMatch(html.match(/img-src [^;]+/)?.[0]||'',/redfin\.com/,'UAT favicon should be inline too');
});
test('City navigation uses a stable deduplicated set and constrained coordinates',()=>{
 const ids=core.cities.map(x=>x.key);
 assert.equal(new Set(ids).size,ids.length);
 assert.ok(ids.includes('plano')&&ids.includes('frisco')&&ids.includes('allen')&&ids.includes('carrollton'));
 for(const city of core.cities){assert.ok(city.lat>32.7&&city.lat<33.5);assert.ok(city.lng>-97.4&&city.lng<-96.4);assert.ok(city.zoom>=9&&city.zoom<=12);}
 assert.equal(core.cityByKey('invalid'),null);
});
test('Reference markers are region-level context, not individual home markers',()=>{
 assert.equal(core.referencePlaces.length,3);
 for(const place of core.referencePlaces){assert.match(place.detail,/대략적 위치/);assert.ok(!/^\d+\s/.test(place.detail));}
});
test('Map scale descriptions reflect zoom levels',()=>{
 assert.equal(core.mapScaleLabel(10),'도시 중심 보기');
 assert.equal(core.mapScaleLabel(12),'세부 지역 보기');
 assert.equal(core.mapScaleLabel(15),'도로·학교 상세 보기');
});
test('approved production and noindex UAT share a vetted rental search module',()=>{
 const index=fs.readFileSync('index.html','utf8');
 const preview=fs.readFileSync('rent-map-uat.html','utf8');
 assert.match(index,/features\/dfw-rent-map-uat\.js/);
 assert.ok(preview.includes('features/dfw-rent-map-uat.js'));
 assert.ok(preview.includes('features/dfw-rent-map-uat-core.js'));
 assert.ok(preview.includes('name="robots" content="noindex,nofollow"'));
 assert.ok(preview.includes('homeForm')&&preview.includes('zipSelect'));
 assert.ok(index.includes('homeForm')&&index.includes('zipSelect'));
 assert.doesNotMatch(index.match(/img-src [^;]+/)?.[0]||'',/redfin\.com/,'No third-party image origin needed for approved favicon');
 const code=fs.readFileSync('features/dfw-rent-map-uat.js','utf8');
 assert.ok(!/localStorage|sessionStorage|document\.cookie|fetch\s*\(/.test(code));
 assert.ok(!/rentcast|api\.redfin|scrap/i.test(code));
});
function memoryStorage(){
 const m=new Map();
 return {map:m,getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v)),removeItem:k=>m.delete(k)};
}
test('rental filters persist all 13 fields in browser storage and default to empty',()=>{
 const st=memoryStorage();
 assert.deepEqual(core.loadRentFilters(st),core.emptyFilters(),'no saved state -> empty filters');
 assert.equal(core.isEmptyFilters(core.loadRentFilters(st)),true);
 const all={minPrice:'1800',maxPrice:'3200',minBeds:'3',maxBeds:'4',minBaths:'2',dogs:true,cats:true,parking:true,
  laundry:true,furnished:true,pool:true,ac:true,dishwasher:true};
 assert.equal(core.saveRentFilters(st,all),true);
 const saved=JSON.parse(st.getItem(core.FILTER_KEY));
 assert.deepEqual(Object.keys(saved).sort(),[...core.FILTER_FIELDS].sort(),'exactly the 13 filters are stored');
 assert.ok(!/zip|address|listing|75\d{3}/i.test(st.getItem(core.FILTER_KEY)),'no ZIP/address/listing persisted');
 const restored=core.loadRentFilters(st);
 // Reload round-trip produces the identical Redfin deep link with all 13 filters.
 assert.equal(core.redfinUrl('75093','houses',restored),core.redfinUrl('75093','houses',all));
 assert.equal(core.redfinUrl('75093','houses',restored),
  'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=house,min-price=1.8k,max-price=3.2k,min-beds=3,max-beds=4,min-baths=2,has-pool,dogs-allowed,cats-allowed,air-conditioning,washer-dryer-in-unit,has-dishwasher,has-parking,is-furnished');
 core.saveRentFilters(st,core.emptyFilters());
 assert.equal(st.getItem(core.FILTER_KEY),null,'clearing all filters removes the key');
});
test('corrupt or hostile saved filters fall back to empty instead of building a link',()=>{
 for(const raw of ['{bad json','[]','null','"x"','{"minPrice":"1000,has-pool"}','{"minPrice":99999999}','{"minBeds":4,"maxBeds":2}','{"minBaths":0.5}']){
  const st=memoryStorage();st.setItem(core.FILTER_KEY,raw);
  const f=core.loadRentFilters(st);
  assert.equal(core.isEmptyFilters(f),true,raw);
  assert.equal(core.redfinUrl('75093','houses',f),'https://www.redfin.com/zipcode/75093/houses-for-rent');
 }
 assert.equal(core.saveRentFilters(null,{minPrice:'1'}),false,'no storage available is a safe no-op');
 const throwing={getItem(){throw new Error('denied')},setItem(){throw new Error('quota')},removeItem(){throw new Error('x')}};
 assert.deepEqual(core.loadRentFilters(throwing),core.emptyFilters());
 assert.equal(core.saveRentFilters(throwing,{minPrice:'1'}),false);
 assert.throws(()=>core.normalizeRentalFilters({minPrice:'1',maxPrice:'0'}),RangeError);
});
test('rent -> school link is fail-closed: a ZIP alone never names a school',()=>{
 const schools=[{name:'Example Elementary',detail:'초등'},{name:'Example Middle',detail:'중등'},{name:'Example High',detail:'고등'}];
 const noAddr=core.rentSchoolLinkModel({selectedZip:'75093',homePresent:false,schools});
 assert.equal(noAddr.state,'no-address');assert.deepEqual(noAddr.schools,[]);
 assert.match(noAddr.detail,/ZIP만으로는 배정 초·중·고를 정할 수 없습니다/);
 assert.equal(core.rentSchoolLinkModel({selectedZip:'',homePresent:true,homeZips:['75093'],schools}).state,'no-zip');
 const mismatch=core.rentSchoolLinkModel({selectedZip:'75093',homePresent:true,homeZips:['75024'],schools});
 assert.equal(mismatch.state,'zip-mismatch');assert.deepEqual(mismatch.schools,[]);
 for(const homeZips of [[],['75093','75024'],['bad']])
  assert.equal(core.rentSchoolLinkModel({selectedZip:'75093',homePresent:true,homeZips,schools}).state,'zip-unknown');
 const withheld=core.rentSchoolLinkModel({selectedZip:'75093',homePresent:true,homeZips:['75093'],priorityHidden:true,schools});
 assert.equal(withheld.state,'withheld');assert.deepEqual(withheld.schools,[]);
 assert.equal(core.rentSchoolLinkModel({selectedZip:'75093',homePresent:true,homeZips:['75093'],schools:[]}).state,'withheld');
 const ok=core.rentSchoolLinkModel({selectedZip:'75093',homePresent:true,homeZips:['75093'],priorityStatus:'GIS 후보 · 배정 미인증',schools});
 assert.equal(ok.state,'mirrored');assert.equal(ok.schools.length,3);
 assert.equal(ok.title,'GIS 후보 · 배정 미인증','status text is mirrored verbatim from the address panel');
 for(const m of [noAddr,mismatch,withheld,ok])assert.match(m.finderNote,/공식 학군 Finder/);
});
test('rent panel UI keeps storage behind core helpers and mirrors the canonical assignment panel',()=>{
 const ui=fs.readFileSync('features/dfw-rent-map-uat.js','utf8');
 const coreSrc=fs.readFileSync('features/dfw-rent-map-uat-core.js','utf8');
 assert.ok(!/localStorage|sessionStorage|indexedDB|document\.cookie|sendBeacon|fetch\s*\(/.test(ui),'UI never touches storage directly');
 assert.ok(!/sessionStorage|indexedDB|document\.cookie|sendBeacon|fetch\s*\(/.test(coreSrc));
 assert.equal((coreSrc.match(/localStorage/g)||[]).length,2,'single guarded localStorage accessor');
 assert.match(coreSrc,/const FILTER_KEY='tx-dashboard-rent-filters-v1'/);
 assert.match(ui,/homeAssignmentPriority/);
 assert.match(ui,/rentSchoolLinkModel/);
 assert.ok(!/schoolAssignmentFor|resolveAssignment|DISTRICT_REGISTRY/.test(ui),'no second assignment engine in the rent panel');
 assert.ok(!/innerHTML\s*=\s*[^'"]*(?:sc\.|model\.|snap\.)/.test(ui),'mirrored school text is never written as HTML');
 assert.ok(!/\bUAT\b/.test(ui.replace(/DfwRentMapUatCore|__rentMapUatReady|rentMapUatPanel|MAP & RENTALS · UAT|rent-map-uat|DFW 지도 방향 및 렌트 검색 UAT/g,'')),'no stray UAT label outside the noindex preview branch');
});
