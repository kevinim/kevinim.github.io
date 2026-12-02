'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const os=require('node:os');
const path=require('node:path');
const vm=require('node:vm');
const test=require('node:test');
const {containsRetiredWorkplaceAddress}=require('../scripts/retired-workplace-marker.cjs');
const {sanitizeExtractedAssets,verifyExternalCspIntegrity,safeFiles,validatePreviewOutput}=require('../scripts/build-public-preview.cjs');
const original=fs.readFileSync('index.html','utf8');
const originalJs=fs.readFileSync('dashboard-main.js','utf8');
const safe=sanitizeExtractedAssets(original,originalJs);
const preview=safe.html+'\n'+safe.js;
test('public preview removes personal default office and fixed commute sources',()=>{
 assert.equal(/\bJPM|jpm-/i.test(preview)||containsRetiredWorkplaceAddress(preview),false);
 assert.equal(preview.includes("TxBoundedJson.requestJson('./dfw-outside-public.json'"),true);
 assert.equal(/<input id="destination" value=""/.test(preview),true);
 assert.equal(preview.includes('<option value="custom" selected>'),true);
 assert.equal(preview.includes("fetch('./jpm-road"),false);
 assert.equal(preview.includes('nominatim.openstreetmap.org'),false);
 assert.equal(preview.includes('const hits=await geocodeAddress(addr,operation.signal)'),true);
});
test('preview retains required map, school and address search hooks',()=>{
 for(const id of ['homeForm','homeAddress','officeSelect','oneHourOverlay','schoolList','map','destination']) {
  assert.equal(preview.includes('id="'+id+'"'),true,'Missing '+id);
 }
 for(const mod of ['home-lookup-v2.js','school-assignment.js','phase2a-nfhl-flood.js','texas-address-suggest.js'])
  assert.equal(preview.includes(mod),true,'Missing '+mod);
});
test('public preview external sanitized script compiles with zero inline execution',()=>{
 const inline=[...safe.html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)]
   .filter(x=>!/\bsrc=/.test(x[1])&&x[2].trim());
 assert.equal(inline.length,0);
 assert.ok(safe.html.includes('<script src="./dashboard-main.js?v=23"></script>'));
 new vm.Script(safe.js);
});
test('public preview explains third-party disclosure without promising no logs',()=>{
 assert.equal(preview.includes('외부 제공업체의 로그·보존 기간까지 통제하지 않습니다'),true);
 assert.equal(preview.includes('운영 배포가 승인되지 않았습니다'),true);
});
test('fails closed on unrecognized personalized template',()=>{
 assert.throws(()=>sanitizeExtractedAssets(original.replace('id="oneHourOverlay"','id="changedOverlay"'),originalJs),/template|personal|anchor/i);
});


test('source and sanitized preview remain external-only with strict CSP',()=>{
 const before=verifyExternalCspIntegrity(original),after=verifyExternalCspIntegrity(safe.html);
 assert.equal(before.inlineHashes,0);assert.equal(after.inlineHashes,0);
 for(const s of [before.policy,after.policy]){
  assert.ok(s.includes("script-src-attr 'none'"));
  assert.ok(s.includes("object-src 'none'"));
  const script=s.split(';').map(x=>x.trim()).find(x=>x.startsWith('script-src '));
  assert.ok(script);
  assert.ok(!script.includes('unsafe-inline'));
  assert.ok(!s.includes('sha256-'));
 }
});
test('sanitized public bootstrap is actually transformed and no private original is copied',()=>{
 assert.notEqual(safe.js,originalJs);
 assert.ok(safe.js.length>45000,'Unexpectedly empty sanitized bootstrap');
 assert.equal(/\bJPM|jpm-/i.test(safe.js)||containsRetiredWorkplaceAddress(safe.js),false);
 assert.ok(safe.js.includes("TxBoundedJson.requestJson('./dfw-outside-public.json'"));
 assert.ok(safe.html.includes('./features/area-assessment.js'));
 assert.ok(safe.html.includes('./features/west-dfw/official-finder.js'));
});
test('tampering with sensitive template or injecting personal markers fails closed',()=>{
 assert.throws(()=>sanitizeExtractedAssets(original,originalJs.replace('const OFFICES=','const JPM_ADDRESS="private";const OFFICES=')),/private|personal|identifier/i);
 assert.throws(()=>sanitizeExtractedAssets(original,originalJs+'\\n// JPM_ADDRESS'),/private office reference|personal|identifier/i);
});
test('fail closed on unsafe or unexpected source policy',()=>{
 assert.throws(()=>sanitizeExtractedAssets(original.replace("script-src-attr 'none'","script-src-attr 'unsafe-inline'"),originalJs),/CSP|unsafe|protect/i);
 assert.throws(()=>sanitizeExtractedAssets(original.replace("https://unpkg.com;","https://unpkg.com 'sha256-AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=';"),originalJs),/CSP|inline|hash/i);
});
test('legacy uploaded-GeoJSON modules never ship in the curated public preview',()=>{
 const selected=safeFiles();
 for(const file of ['features/reviewed-bootstrap.js','features/geojson-upload-guard.js','dashboard-main.js']){
  assert.ok(!selected.includes(file),'privacy/release isolation required for '+file);
 }
});

test('SEC-04 internal CFB raster QA worksheets stay in source but never ship in curated public preview',()=>{
 const selected=safeFiles();
 for(const p of [
  'data/cfb-ag02-high-gcps.json',
  'data/cfb-ag02-middle-gcps.json',
  'data/cfb-ag03-contour-label-review.json'
 ]){
  assert.equal(fs.existsSync(p),true,'source research file retained: '+p);
  assert.equal(selected.includes(p),false,'internal QA must not be redistributed: '+p);
 }
 assert.equal(selected.includes('schools.json'),true,'actual school data must not be accidentally removed');
});

test('SEC-04 exact 12 no-key candidate review keeps three browser assets and nine offline QA datasets out of public preview',()=>{
 const selected=safeFiles();
 const internalOnly=[
  'data/cfb-ag03-official-finder-reconfirmed-public-samples-2026.json',
  'data/cfb-ag03-zone-roster-review.json',
  'data/cfb-geometry-source-triage-2026.json',
  'data/denton-public-modelhome-finder-holdouts-2026.json',
  'data/denton-public-residential-finder-holdouts-2026.json',
  'data/dfw-incremental-school-approval-evidence-2026.json',
  'data/school-data-release-lock.json',
  'data/tea-peims-2025-26-gender-parity-audit-1343.json',
  'data/tea-cfb-lisd-academic-2026-verified-batch02.json'
 ];
 assert.equal(internalOnly.length,9);
 assert.ok(selected.includes('data/tea-cfb-lisd-academic-2026-verified-batch01.json'),
  'source-pinned TEA academic batch01 must remain until separately reviewed');
 for(const file of internalOnly){
  assert.ok(fs.existsSync(file),'developer QA evidence must be retained: '+file);
  assert.ok(!selected.includes(file),'developer-only QA record leaked into public build: '+file);
 }
 // These three are loaded by the Denton marker / West DFW panel browser modules.
 for(const file of [
  'data/denton-campus-public-points-2026.json',
  'data/denton-eight-campus-coordinate-exceptions-2026.json',
  'data/west-dfw-districts-2026.json'
 ]){
  assert.ok(fs.existsSync(file),'runtime source unexpectedly removed: '+file);
  assert.ok(selected.includes(file),'runtime browser dependency must remain: '+file);
 }
});

test('SEC-01 preview rebuild cannot erase unrelated source, repository or ancestor directories',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tx-public-preview-output-'));
 try{
  fs.mkdirSync(path.join(root,'dist'));
  assert.equal(validatePreviewOutput('dist/public-preview',root).out,
   path.join(root,'dist','public-preview'));
  assert.equal(validatePreviewOutput(path.join(root,'dist','public-preview'),root).out,
   path.join(root,'dist','public-preview'));
  for(const unsafe of ['.', 'data', 'features', 'dist', 'dist/..',
   'dist/other', 'dist/public-preview/../other', '../outside']){
   assert.throws(()=>validatePreviewOutput(unsafe,root),/exactly dist\/public-preview/,unsafe);
  }
  const target=path.join(root,'dist','public-preview');
  fs.symlinkSync(os.tmpdir(),target,'dir');
  assert.throws(()=>validatePreviewOutput('dist/public-preview',root),/Unsafe preview output target/);
  fs.rmSync(target);
  fs.writeFileSync(target,'synthetic existing file must not be overwritten');
  assert.throws(()=>validatePreviewOutput('dist/public-preview',root),/Unsafe preview output target/);
 }finally{fs.rmSync(root,{recursive:true,force:true});}
});
test('SEC-01 preview rebuild rejects a symlinked dist parent before recursively deleting output',()=>{
 const root=fs.mkdtempSync(path.join(os.tmpdir(),'tx-public-preview-parent-'));
 const outside=fs.mkdtempSync(path.join(os.tmpdir(),'tx-public-preview-unrelated-'));
 try{
  fs.mkdirSync(path.join(outside,'public-preview'));
  fs.writeFileSync(path.join(outside,'public-preview','must-survive.txt'),'fixture');
  fs.symlinkSync(outside,path.join(root,'dist'),'dir');
  assert.throws(()=>validatePreviewOutput('dist/public-preview',root),/Unsafe preview output parent/);
  assert.equal(fs.readFileSync(path.join(outside,'public-preview','must-survive.txt'),'utf8'),'fixture');
 }finally{
  fs.rmSync(root,{recursive:true,force:true});
  fs.rmSync(outside,{recursive:true,force:true});
 }
});
