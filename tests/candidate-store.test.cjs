'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const store=require('../features/candidate-store.js');
const T1='2026-12-01T00:00:00.000Z',T2='2026-12-02T00:00:00.000Z';
const record=(address,extra={})=>store.normalizeRecord({address,updatedAt:T1,...extra});
const A='10 Example Rd, Plano, TX 75024',B='20 Example Rd, Allen, TX 75013';
const places=(a={},b={})=>store.normalizeDestinations({destinationA:a,destinationB:b});
function memoryStorage(initial={}){
 const data=new Map(Object.entries(initial));
 return {data,getItem:k=>data.get(k)??null,setItem:(k,v)=>{data.set(k,v)},removeItem:k=>{data.delete(k)}};
}

test('saves and reloads every field the user entered',()=>{
 const storage=memoryStorage();
 const full=record('100 Example St, Allen, TX 75013',{listingUrl:'https://www.example.com/home/1',monthlyRent:2850,
  monthlyCosts:{electricity:180,water:null,trash:0,insurance:null,fuel:null,gas:60,internet:null,tolls:null},photosReviewed:true,travelMinutes:{commute:28,destinationA:15,destinationB:null},assignmentCheckedOn:'2026-12-24',visitStatus:'visited',leaseStatus:'issue',memo:'1층\n마당 작음',compared:true});
 const destinations=places({name:'교회',address:A});
 assert.equal(store.save(storage,[full],destinations),true);
 assert.deepEqual(store.load(storage),{records:[full],destinations,error:null});
});
test('destinations need a street number and state, and survive deleting every home',()=>{
 assert.equal(store.destinationAddress(''),'');
 assert.equal(store.destinationAddress(' 1  Main St, Plano, TX 75024 '),'1 Main St, Plano, TX 75024');
 for(const bad of ['교회','Plano, TX, USA','1 Main St, Plano','1 Main St, Plano, TX'+'x'.repeat(200)])assert.equal(store.destinationAddress(bad),null,bad);
 const storage=memoryStorage();
 store.save(storage,[],places({address:A}));
 assert.equal(store.load(storage).destinations.destinationA.address,A);
 store.save(storage,[],places());
 assert.equal(storage.data.size,0);
});
test('church and ballet minutes typed earlier move to A and B with their names',()=>{
 const old=JSON.stringify({format:'tx-home-candidates',version:1,savedAt:T1,candidates:[{address:'1 Main St',updatedAt:T1,travelMinutes:{commute:null,church:12,ballet:null}}]});
 const loaded=store.load(memoryStorage({[store.KEY]:old}));
 assert.deepEqual(loaded.records[0].travelMinutes,{commute:null,destinationA:12,destinationB:null});
 assert.deepEqual(loaded.destinations,places({name:'교회'}));
});
test('typed minutes follow the place, not the slot',()=>{
 const at=(name,address='')=>({name,address});
 assert.equal(store.destinationReplaced(at('교회'),at('교회',A)),false,'adding the address keeps them');
 assert.equal(store.destinationReplaced(at('교회',A),at('우리 교회',A)),false,'renaming keeps them');
 assert.equal(store.destinationReplaced(at(''),at('교회',A)),false);
 assert.equal(store.destinationReplaced(at('교회',A),at('교회',B)),true);
 assert.equal(store.destinationReplaced(at('교회',A),at('교회')),true);
 assert.equal(store.destinationReplaced(at('교회'),at('학원',B)),true);
});
test('import fills empty destinations and never mixes minutes of different places',()=>{
 const mine=[record('1 Main St',{travelMinutes:{destinationA:7}})];
 const file=store.parseImport(store.exportJson([record('1 main st',{travelMinutes:{destinationA:30,destinationB:9},updatedAt:T2}),
  record('2 Main St',{travelMinutes:{destinationA:31}})],places({address:B},{name:'학원',address:B})));
 const kept=store.reconcileDestinations(mine,places({address:A}),file);
 assert.deepEqual(kept.destinations,places({address:A},{name:'학원',address:B}));
 assert.deepEqual(kept.records.map(x=>[x.travelMinutes.destinationA,x.travelMinutes.destinationB]),[[7,9],[null,null]]);
 const fresh=store.reconcileDestinations([],places(),file);
 assert.equal(fresh.records[1].travelMinutes.destinationA,31);assert.equal(fresh.adopted,2);
});
test('files from before monthly costs still import, and bad amounts are dropped',()=>{
 const old={format:'tx-home-candidates',version:1,savedAt:T1,candidates:[{address:'1 Main St',monthlyRent:2500,updatedAt:T1}]};
 const parsed=store.parseImport(JSON.stringify(old));
 assert.equal(parsed.records[0].monthlyRent,2500);
 assert.ok(store.COSTS.every(key=>parsed.records[0].monthlyCosts[key]===null));
 const {monthlyCosts}=record('1 Main St',{monthlyCosts:{gas:0,water:-1,internet:'70',tolls:5001,trash:1.5,other:9}});
 assert.deepEqual(monthlyCosts,{electricity:null,water:null,trash:null,insurance:null,fuel:null,gas:0,internet:70,tolls:null});
});
test('geocoder output and school names are dropped before storage and export',()=>{
 const storage=memoryStorage();
 const item={address:'100 Example St, Allen, TX 75013',ll:[33.1,-96.6],geocodeQuality:{usableForSchoolCandidate:true},
  parcel:{status:'matched'},officialReview:{x:1},schools:['Synthetic Elementary'],mckinneyLiveCheck:{kind:'x'}};
 store.save(storage,[item]);
 for(const text of [storage.data.get(store.KEY),store.exportJson([item])])
  assert.doesNotMatch(text,/33\.1|-96\.6|geocode|parcel|official|school|mckinney/i);
});
test('the assignment mark is a real calendar day or nothing',()=>{
 for(const bad of [undefined,true,'','2026-02-30','2026-12-24T00:00:00Z','<b>',20261224])assert.equal(record('1 Main St',{assignmentCheckedOn:bad}).assignmentCheckedOn,'',String(bad));
 assert.equal(record('1 Main St',{assignmentCheckedOn:'2026-12-24'}).assignmentCheckedOn,'2026-12-24');
});
test('listing links accept only plain https addresses',()=>{
 assert.equal(store.listingUrl(''),'');
 assert.equal(store.listingUrl(' https://www.redfin.com/TX/Allen/home/1 '),'https://www.redfin.com/TX/Allen/home/1');
 for(const bad of ['http://example.com','javascript:alert(1)','https://user:pw@example.com/','https://localhost/x',
  'https://exa mple.com','data:text/html,x','redfin.com/x','https://e.com\\x','https://e.com/'+'a'.repeat(2100)])
  assert.equal(store.listingUrl(bad),null,bad.slice(0,40));
 assert.equal(record('100 Example St',{listingUrl:'javascript:alert(1)'}).listingUrl,'');
});
test('invalid field values fall back instead of being stored',()=>{
 const r=record('100 Example St',{monthlyRent:'2,850',travelMinutes:{commute:999},visitStatus:'__proto__',leaseStatus:'signed',memo:'x'.repeat(5000),compared:'yes'});
 assert.equal(r.monthlyRent,null);assert.equal(r.travelMinutes.commute,null);
 assert.equal(r.visitStatus,'none');assert.equal(r.leaseStatus,'none');
 assert.equal(r.memo.length,store.MAX_MEMO);assert.equal(r.compared,false);
 for(const bad of [null,[],'x',{},{address:' '},{address:5},{address:'x'.repeat(201)}])assert.equal(store.normalizeRecord(bad),null);
});
test('units of one building are different homes; spellings of one home are not',()=>{
 const at=(typedAddress,address)=>({typedAddress,address});
 assert.equal(store.sameHome(at('1 Main St Apt 5','1 Main St, Allen'),at('1 Main St Apt 6','1 Main St, Allen')),false);
 assert.equal(store.sameHome(at('1 Main Street','1 Main St, Allen'),at('1 main st','1 Main St, Allen')),true);
 assert.equal(store.sameHome(at(' 1  Main st '),at('1 MAIN ST')),true);
 assert.equal(store.sameHome(at('1 Main St'),at('2 Main St')),false);
});
test('import round-trips and rejects foreign, broken, newer or oversized files',()=>{
 const rows=[record('1 Main St',{memo:'a'}),record('2 Main St')];
 const back=store.parseImport(store.exportJson(rows));
 assert.equal(back.ok,true);assert.deepEqual(back.records,rows);
 for(const bad of ['','{','[]','null','{"candidates":[]}',JSON.stringify({format:'tx-home-candidates',version:2,candidates:[rows[0]]}),
  JSON.stringify({format:'tx-home-candidates',version:1,candidates:[]}),'x'.repeat(store.MAX_IMPORT_BYTES+1)]){
  const r=store.parseImport(bad);
  assert.equal(r.ok,false,bad.slice(0,30));assert.ok(r.error);
 }
 const mixed=store.parseImport(JSON.stringify({format:'tx-home-candidates',version:1,candidates:[rows[0],null,{address:'1 main st'}]}));
 assert.equal(mixed.records.length,1);assert.equal(mixed.skipped,2);
});
test('merge never deletes, keeps the newest edit and never compares more than three',()=>{
 const current=[record('1 Main St',{memo:'old',compared:true}),record('2 Main St',{memo:'newer',updatedAt:T2,compared:true}),record('9 Main St')];
 const incoming=[record('1 main st',{memo:'edited',updatedAt:T2}),record('2 Main St',{memo:'stale'}),
  record('3 Main St',{compared:true}),record('4 Main St',{compared:true})];
 const m=store.mergeRecords(current,incoming);
 assert.deepEqual([m.added,m.updated,m.kept,m.overLimit],[2,1,1,0]);
 assert.deepEqual(m.records.map(x=>x.memo),['edited','newer','','','']);
 assert.deepEqual(m.records.map(x=>x.compared),[true,true,false,true,false]);
 assert.equal(current[0].memo,'old');
 const many=Array.from({length:store.MAX_SAVED},(_,i)=>record((i+10)+' Oak St'));
 assert.equal(store.mergeRecords(many,[record('1 Main St')]).overLimit,1);
});
test('unreadable data is set aside, and blocked or full storage is reported',()=>{
 const storage=memoryStorage({[store.KEY]:'{broken'});
 assert.deepEqual(store.load(storage),{records:[],destinations:places(),error:'unreadable'});
 assert.equal(storage.data.get(store.KEY+':unreadable'),'{broken');
 assert.equal(store.load(null).error,'unavailable');
 assert.equal(store.load({getItem(){throw Error('denied')}}).error,'unavailable');
 assert.equal(store.save(null,[]),false);
 assert.equal(store.save({setItem(){throw Error('quota')}},[record('1 Main St')]),false);
 store.save(storage,[]);
 assert.equal(storage.data.size,0,'deleting every candidate leaves no address behind');
});
test('main page loads the store before the cards and discloses local storage',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
 const order=['geocode-quality.js','features/candidate-store.js','candidate-compare.js','features/candidate-library.js'].map(x=>html.indexOf('./'+x));
 assert.ok(order.every((n,i)=>n>0&&(!i||n>order[i-1])),String(order));
 assert.match(html,/이 브라우저의 로컬 저장소에만 보관됩니다/);
 assert.doesNotMatch(html,/비교함은 이 화면을 닫거나 새로고침하면 지워집니다/);
});

test('punctuation, the country and the spelled-out state do not make another home or destination',()=>{
 const typed='1222 Shadetree Ln, Allen, TX 75013';
 for(const other of ['1222 Shadetree Ln, Allen, TX, 75013, USA','1222 Shadetree Ln, Allen, Texas, 75013','1222  shadetree ln Allen TX 75013']){
  assert.equal(store.sameHome({address:typed},{address:other}),true,other);
  assert.equal(store.destinationReplaced({name:'',address:typed},{name:'',address:other}),false,other);
 }
 for(const other of ['1224 Shadetree Ln, Allen, TX 75013','1222 Shadetree Ln, Allen, TX 75002','1222 Shadetree Ln Apt 2, Allen, TX 75013'])
  assert.equal(store.sameHome({address:typed},{address:other}),false,other);
 assert.equal(store.normalizeRecord({address:typed}).address,typed,'stored as typed');
});
