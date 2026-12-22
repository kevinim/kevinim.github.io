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
 assert.ok(!/sessionStorage|document\.cookie|fetch\s*\(/.test(code));
 assert.ok(!/rentcast|api\.redfin|scrap/i.test(code));
});

function memoryStorage(){
 const data=new Map();
 return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)};
}
test('rental conditions survive a reload and hold no ZIP or address',()=>{
 const storage=memoryStorage();
 assert.equal(core.loadFilters(storage),null);
 assert.equal(core.saveFilters(storage,{minPrice:'2000',minBeds:'0',minBaths:'2.5',dogs:true,cats:false}),true);
 assert.deepEqual(JSON.parse(storage.data.get(core.FILTER_KEY)),{version:1,filters:{minPrice:2000,minBeds:0,minBaths:2.5,dogs:true}});
 const loaded=core.loadFilters(storage);
 assert.equal(loaded.minBeds,0);assert.equal(loaded.dogs,true);assert.equal(loaded.maxPrice,null);
 assert.throws(()=>core.saveFilters(storage,{minPrice:3000,maxPrice:2000}),RangeError);
 assert.equal(core.loadFilters(storage).minPrice,2000,'an invalid range keeps the last usable conditions');
 core.saveFilters(storage,{});
 assert.equal(storage.data.size,0,'reset removes the stored record');
});
test('damaged, foreign or blocked storage falls back to no conditions',()=>{
 for(const text of ['{','null','[]','{"version":2,"filters":{"minPrice":1}}','{"version":1,"filters":{"minPrice":"1,has-pool"}}']){
  const storage=memoryStorage();storage.data.set(core.FILTER_KEY,text);
  assert.equal(core.loadFilters(storage),null,text);
 }
 const blocked={getItem(){throw Error('no')},setItem(){throw Error('no')},removeItem(){throw Error('no')}};
 assert.equal(core.loadFilters(blocked),null);assert.equal(core.loadFilters(null),null);
 assert.equal(core.saveFilters(blocked,{dogs:true}),false);assert.equal(core.saveFilters(null,{}),false);
});
test('a condition Redfin does not apply is reported and left out of the link',()=>{
 const check={checkedAt:'2026-12-22',results:{minPrice:'applied',furnished:'unsupported',maxBeds:'unsupported'}};
 const f={minPrice:2000,maxBeds:3,furnished:true,pool:true};
 assert.deepEqual(core.filtersInState(f,'unsupported',check),['maxBeds','furnished']);
 assert.deepEqual(core.filtersInState(f,'unchecked',check),['pool']);
 assert.equal(core.redfinUrl('75093','houses',f,check),
  'https://www.redfin.com/zipcode/75093/rentals/filter/property-type=house,min-price=2k,has-pool');
 assert.equal(core.redfinUrl('75093','houses',{furnished:true},check),'https://www.redfin.com/zipcode/75093/houses-for-rent');
});
test('every recorded check names a real condition, a known result and a date',()=>{
 const entries=Object.entries(core.FILTER_CHECK.results);
 for(const [key,result] of entries){
  assert.ok(Object.hasOwn(core.FILTER_LABELS,key),key);
  assert.ok(['applied','unsupported'].includes(result),result);
 }
 if(entries.length)assert.match(core.FILTER_CHECK.checkedAt,/^20\d\d-\d\d-\d\d$/);
});
