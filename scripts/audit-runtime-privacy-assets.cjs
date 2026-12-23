#!/usr/bin/env node
'use strict';
// Agent 06: read-only source audit. Never print address text, credentials, or request URLs.
const fs=require('node:fs');
const path=require('node:path');
const ROOT=path.resolve(__dirname,'..');
const PAGES=Object.freeze(['index.html','reviewed.html','redfin-uat.html','rent-map-uat.html','school-grade-uat.html']);
const ADDRESS_SCRIPTS=[
 'home-lookup-v2.js','home-lookup.js','texas-address-suggest.js',
 'candidate-compare.js','features/candidate-library.js','features/candidate-commute.js','features/candidate-costs.js','collin-parcel-check.js','school-assignment.js'
];
const PERSISTENCE=/\b(?:localStorage|sessionStorage|indexedDB|document\.cookie|navigator\.sendBeacon)\b/;
const LOGGING=/\bconsole\.(?:log|info|warn|error|debug)\s*\(/;
const HISTORY=/\b(?:history\.(?:pushState|replaceState)|location\.(?:assign|replace))\s*\(/;
function auditSensitiveScript(filename,source){
 const errors=[];
 if(PERSISTENCE.test(source))errors.push(filename+': address flow accesses persistent storage or a telemetry beacon');
 if(LOGGING.test(source))errors.push(filename+': address flow contains console logging; review for typed address leakage');
 if(HISTORY.test(source))errors.push(filename+': address flow alters browser navigation history');
 return errors;
}
// Saved home candidates are the one address flow allowed to persist, and only in
// this module: two named localStorage keys, no network, no geocoder output.
function auditCandidateStore(source){
 const name='features/candidate-store.js',errors=[];
 if(!source.includes("const KEY='tx-dashboard-home-candidates-v1',UNREADABLE_KEY=KEY+':unreadable';"))
  errors.push(name+': candidate storage key changed; review the disclosure first');
 for(const [,key] of source.matchAll(/\.setItem\(([^,]+),/g))
  if(!['KEY','UNREADABLE_KEY'].includes(key))errors.push(name+': writes an unreviewed storage key');
 if(/\b(?:sessionStorage|indexedDB|document\.cookie|sendBeacon|fetch|XMLHttpRequest|WebSocket)\b/.test(source))
  errors.push(name+': candidate storage must stay local and offline');
 if(LOGGING.test(source)||HISTORY.test(source))errors.push(name+': candidate address may leak to console or history');
 return errors;
}
function scanAssetReferences(html,root,page){
 const errors=[],assets=[];
 for(const tag of html.match(/<(?:script|link)\b[^>]*>/gi)||[]){
  const found=/\b(?:src|href)\s*=\s*["']([^"']+)["']/i.exec(tag);
  if(!found)continue;
  const url=found[1];
  // A new inline scheme or insecure URL must never be skipped as an
  // "external CDN" dependency. Existing HTTPS providers remain unchanged.
  // Only explicit HTTPS external assets or paths within the publication root
  // are valid. Scan bare relative references too (not merely "./" paths).
  const https=/^https:\/\//i.test(url);
  const scheme=/^[a-z][a-z0-9+.-]*:/i.test(url);
  if(url.startsWith('//')||(scheme&&!https)||/^[?#]/.test(url)){
   errors.push(page+': unsafe static asset URL scheme');continue;
  }
  if(https)continue;
  let pathname;
  try{pathname=decodeURIComponent(url.split(/[?#]/,1)[0]);}
  catch{errors.push(page+': malformed local asset reference');continue;}
  const absolute=path.resolve(root,pathname.replace(/^\/+/,''));
  if(absolute!==root&&!absolute.startsWith(root+path.sep)){
   errors.push(page+': asset path escaped publication root');continue;
  }
  const rel=path.relative(root,absolute).replace(/\\/g,'/');
  assets.push(rel);
  if(!fs.existsSync(absolute)){
   errors.push(page+': missing referenced static asset '+rel);continue;
  }
  // A symlinked script or stylesheet can resolve outside the audited
  // publication directory even when its textual href appears harmless.
  // Reject direct symlinks as well as paths through symlinked directories.
  try{
   const stat=fs.lstatSync(absolute);
   const real=fs.realpathSync(absolute),realRoot=fs.realpathSync(root);
   if(stat.isSymbolicLink()||(real!==realRoot&&!real.startsWith(realRoot+path.sep))){
    errors.push(page+': unsafe symlink or external static asset target');continue;
   }
   if(!stat.isFile())errors.push(page+': referenced static asset is not a file '+rel);
  }catch{
   errors.push(page+': static asset target cannot be verified');
  }
 }
 return {errors,assets};
}
function audit(root=ROOT){
 const errors=[],assets=[];
 for(const page of PAGES){
  const file=path.join(root,page);
  if(!fs.existsSync(file)){errors.push('missing public entrypoint '+page);continue;}
  const html=fs.readFileSync(file,'utf8');
  // Cover all public family/UAT entrypoints, not just the primary/legacy page.
  // Meta CSP and notices are partial controls; they are not HTTP headers or auth.
  if(!/<meta\s+http-equiv="Content-Security-Policy"(?:\s|>)/i.test(html))
   errors.push(page+': missing document CSP declaration');
  if(page==='reviewed.html'){
   if(!html.includes('id="legacyPrivacyNotice"'))
    errors.push(page+': missing legacy external-provider disclosure');
  }else if(!html.includes('id="homePrivacy"')||!html.includes('id="destinationPrivacy"')){
   errors.push(page+': missing address or destination external-provider disclosure');
  }
  // Any externally loaded executable script or stylesheet needs pinned SRI.
  // This includes all three UAT pages; the older XSS audit covered only two.
  for(const tag of html.match(/<(?:script|link)\b[^>]*>/gi)||[]){
   const isScript=/^<script\b/i.test(tag),isStylesheet=/^<link\b/i.test(tag)&&
    /\brel\s*=\s*["']stylesheet["']/i.test(tag);
   if(!isScript&&!isStylesheet)continue;
   const m=/\b(?:src|href)\s*=\s*["'](https:\/\/[^"']+)["']/i.exec(tag);
   if(!m)continue;
   if(!/\bintegrity\s*=\s*["']sha(?:256|384|512)-[^"']+["']/i.test(tag)||
      !/\bcrossorigin\s*=\s*["'][^"']*["']/i.test(tag))
    errors.push(page+': remote script or stylesheet missing SRI/crossorigin');
  }
  const result=scanAssetReferences(html,root,page);
  errors.push(...result.errors);assets.push(...result.assets);
 }
 for(const file of ADDRESS_SCRIPTS){
  const absolute=path.join(root,file);
  if(!fs.existsSync(absolute)){errors.push('missing address flow '+file);continue;}
  errors.push(...auditSensitiveScript(file,fs.readFileSync(absolute,'utf8')));
 }
 const theme=path.join(root,'features/theme-toggle.js');
 if(!fs.existsSync(theme))errors.push('missing theme preference module');
 else{
  const source=fs.readFileSync(theme,'utf8');
  if(!source.includes("const KEY='tx-dashboard-theme-v1'")||
     !source.includes('localStorage.setItem(KEY,next)')){
   errors.push('theme storage policy changed: inspect before permitting persistence');
  }
 }
 const index=path.join(root,'index.html');
 if(fs.existsSync(index)){
  const html=fs.readFileSync(index,'utf8');
  if(html.includes('./features/candidate-store.js?'))
   errors.push(...auditCandidateStore(fs.readFileSync(path.join(root,'features/candidate-store.js'),'utf8')));
  for(const name of ['home-lookup-v2.js','texas-address-suggest.js'])
   if(!html.includes('./'+name+'?'))errors.push('main page lacks required address handler '+name);
 }
 return {errors,checkedPages:PAGES.length,addressScripts:ADDRESS_SCRIPTS.length,
   referencedAssets:assets.length,uniqueAssets:new Set(assets).size};
}
if(require.main===module){
 const r=audit(process.argv[2]?path.resolve(process.argv[2]):ROOT);
 console.log(JSON.stringify({status:r.errors.length?'FAIL':'PASS',checkedPages:r.checkedPages,
  addressScripts:r.addressScripts,referencedAssets:r.referencedAssets,
  uniqueAssets:r.uniqueAssets,errorCount:r.errors.length,errors:r.errors},null,2));
 if(r.errors.length)process.exitCode=1;
}
module.exports={audit,auditSensitiveScript,auditCandidateStore,scanAssetReferences};
