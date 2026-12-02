'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const {audit,auditSensitiveScript,scanAssetReferences}=require('../scripts/audit-runtime-privacy-assets.cjs');
test('actual current pages have existing first-party dependencies and nonpersistent address scripts',()=>{
 const result=audit(path.resolve(__dirname,'..'));
 assert.deepEqual(result.errors,[],JSON.stringify(result.errors));
 assert.ok(result.referencedAssets>30);
 assert.equal(result.checkedPages,5,'Primary, legacy and all three public UAT entrypoints must be audited');
});
test('all public entrypoint privacy notices and declared CSP are in the checked surface',()=>{
 const pages=['index.html','reviewed.html','redfin-uat.html','rent-map-uat.html','school-grade-uat.html'];
 for(const page of pages){
  const html=fs.readFileSync(path.join(__dirname,'..',page),'utf8');
  assert.match(html,/<meta\s+http-equiv="Content-Security-Policy"/i,page);
  if(page==='reviewed.html')assert.match(html,/id="legacyPrivacyNotice"/,page);
  else{
   assert.match(html,/id="homePrivacy"/,page);
   assert.match(html,/id="destinationPrivacy"/,page);
  }
 }
});
test('asset scanner fails closed for unsafe schemes and protocol-relative scripts',()=>{
 const html='<script src="data:text/javascript,alert(1)"></script>'
  +'<script src="javascript:alert(1)"></script>'
  +'<script src="http://evil.example/x.js"></script>'
  +'<script src="ftp://evil.example/x.js"></script>'
  +'<script src="//evil.example/x.js"></script>'
  +'<script src="https://unpkg.com/example.js"></script>';
 const result=scanAssetReferences(html,path.resolve(__dirname,'..'),'synthetic.html');
 assert.equal(result.errors.length,5);
 assert.ok(result.errors.every(x=>x.includes('unsafe static asset URL scheme')));
});
test('bare local script references cannot silently bypass the path scanner',()=>{
 const root=path.resolve(__dirname,'..');
 const missing=scanAssetReferences('<script src="not-published-entry.js"></script>',root,'synthetic.html');
 assert.match(missing.errors.join(' '),/missing referenced static asset/);
 const safe=scanAssetReferences('<script src="trusted-link-policy.js"></script>',root,'synthetic.html');
 assert.deepEqual(safe.errors,[]);
 assert.deepEqual(safe.assets,['trusted-link-policy.js']);
});
test('every public HTML entrypoint rejects external script or stylesheet lacking SRI',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tx-remote-sri-check-'));
 try{
  fs.mkdirSync(path.join(root,'features'));
  fs.writeFileSync(path.join(root,'features','theme-toggle.js'),
   "const KEY='tx-dashboard-theme-v1';localStorage.setItem(KEY,next)");
  // Reviewed browser-local stores (2026-12-02) must keep their exact key/scope.
  fs.writeFileSync(path.join(root,'features','candidate-store.js'),
   "const KEY = 'tx-dashboard-candidates-v1';parcel: null, officialReview: null, officialDraft: null");
  fs.writeFileSync(path.join(root,'features','dfw-rent-map-uat-core.js'),
   "const FILTER_KEY='tx-dashboard-rent-filters-v1';FILTER_FIELDS");
  for(const name of ['home-lookup-v2.js','home-lookup.js','texas-address-suggest.js',
    'candidate-compare.js','collin-parcel-check.js','school-assignment.js'])
   fs.writeFileSync(path.join(root,name),'// synthetic inert input');
  const pages=['index.html','reviewed.html','redfin-uat.html','rent-map-uat.html','school-grade-uat.html'];
  for(const page of pages){
   const notice=page==='reviewed.html'?'id="legacyPrivacyNotice"':
    'id="homePrivacy" id="destinationPrivacy"';
   const bootstrap=page==='index.html'?'./home-lookup-v2.js?v=1 ./texas-address-suggest.js?v=1':'';
   fs.writeFileSync(path.join(root,page),
    '<meta http-equiv="Content-Security-Policy" content="default-src \'self\'">'
     +notice+bootstrap+'<script src="https://unpkg.com/example.js"></script>');
  }
  const blocked=audit(root);
  assert.equal(blocked.errors.filter(x=>/missing SRI\/crossorigin/.test(x)).length,5);
  for(const page of pages){
   const html=fs.readFileSync(path.join(root,page),'utf8');
   fs.writeFileSync(path.join(root,page),html.replace(
    '<script src="https://unpkg.com/example.js"></script>',
    '<script src="https://unpkg.com/example.js" integrity="sha256-synthetic" crossorigin="anonymous"></script>'));
  }
  assert.deepEqual(audit(root).errors,[],'A synthetic CDN pin plus unchanged privacy guards should pass');
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('asset scanner rejects symlinked dependencies, including a link into an outside directory',()=>{
 const dir=fs.mkdtempSync(path.join(os.tmpdir(),'tx-symlink-check-'));
 const outside=fs.mkdtempSync(path.join(os.tmpdir(),'tx-symlink-outside-'));
 try{
  fs.mkdirSync(path.join(dir,'assets'));
  fs.writeFileSync(path.join(outside,'sensitive.js'),'safe synthetic fixture only');
  fs.symlinkSync(path.join(outside,'sensitive.js'),path.join(dir,'assets','external.js'));
  fs.symlinkSync(outside,path.join(dir,'external-directory'),'dir');
  for(const file of ['./assets/external.js','./external-directory/sensitive.js']){
   const check=scanAssetReferences('<script src="'+file+'"></script>',dir,'synthetic.html');
   assert.ok(check.errors.some(x=>/unsafe symlink or external static asset target/.test(x)),file);
  }
 }finally{
  fs.rmSync(dir,{recursive:true,force:true});fs.rmSync(outside,{recursive:true,force:true});
 }
});
test('private address history cannot be added to browser storage without CI blocking it',()=>{
 for(const bad of ['window.localStorage.setItem("address",x)',
                   'sessionStorage.setItem("location",x)',
                   'indexedDB.open("homes")',
                   'document.cookie="search="+x',
                   'navigator.sendBeacon("/metrics",x)']){
  assert.equal(auditSensitiveScript('home-lookup-v2.js',bad).length,1);
 }
});
test('raw console telemetry and browser history mutations in address handlers are blocked',()=>{
 assert.match(auditSensitiveScript('texas-address-suggest.js','console.info(value)')[0],/console/);
 assert.match(auditSensitiveScript('home-lookup-v2.js','history.replaceState({}, "", value)')[0],/history/);
 assert.deepEqual(auditSensitiveScript('home-lookup-v2.js','input.textContent = value;'),[]);
});
test('local assets are checked without counting external CDN URLs',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tx-security-assets-'));
 try{
  fs.mkdirSync(path.join(root,'features'));
  fs.writeFileSync(path.join(root,'features','ok.js'),'');
  const valid=scanAssetReferences('<script src="./features/ok.js?v=5"></script><script src="https://unpkg.com/test.js"></script>',root,'index.html');
  assert.deepEqual(valid.errors,[]);
  assert.deepEqual(valid.assets,['features/ok.js']);
  const missing=scanAssetReferences('<script src="./missing.js?v=8"></script>',root,'index.html');
  assert.match(missing.errors.join(' '),/missing referenced static asset/);
  const traversal=scanAssetReferences('<script src="./../../private.js"></script>',root,'index.html');
  assert.match(traversal.errors.join(' '),/escaped publication root/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});

test('reviewed local stores fail the audit if their key or scope drifts',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tx-local-store-check-'));
 try{
  fs.mkdirSync(path.join(root,'features'));
  fs.writeFileSync(path.join(root,'features','candidate-store.js'),"const KEY = 'other';sessionStorage.x=1");
  const errors=audit(root).errors;
  assert.ok(errors.some(x=>/candidate-store\.js: local storage policy changed/.test(x)));
  assert.ok(errors.some(x=>/candidate-store\.js: local store must not use other persistence/.test(x)));
  assert.ok(errors.some(x=>/missing reviewed local store features\/dfw-rent-map-uat-core\.js/.test(x)));
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
