'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');

const directory=path.resolve(__dirname,'../.github/workflows');
const workflows=new Map(fs.readdirSync(directory).filter(n=>n.endsWith('.yml'))
  .map(name=>[name,fs.readFileSync(path.join(directory,name),'utf8')]));
const alwaysOn=new Set(['verify-main-dashboard.yml','public-release-security.yml']);
const existingConcurrency=new Set(['tx-browser-performance.yml','denton-pdf-vector-poc.yml','denton-eight-point-gis-audit-qa.yml']);
const narrowlyScoped=[
  'audit-external-api-contract.yml','audit-gis-upload-links.yml','audit-school-provenance.yml',
  'audit-visitor-xss.yml','integration-west-dfw-qa.yml','provider-resilience-contract.yml',
  'school-data-preflight.yml','denton-eight-point-gis-audit-qa.yml',
  'live-official-school-sources.yml'
];
function prEvent(source){
 const lines=source.split(/\r?\n/);
 const start=lines.findIndex(l=>l==='  pull_request:');
 if(start<0)return null;
 const selected=[];
 for(let i=start+1;i<lines.length;i++){
  const l=lines[i];
  if(l && !l.startsWith(' ') && !l.startsWith('#'))break;
  if(/^  [A-Za-z_][\w-]*:/.test(l))break;
  selected.push(l);
 }
 return selected.join('\n');
}
test('the protected verify job remains an unfiltered, read-only main PR and main push check',()=>{
 const y=workflows.get('verify-main-dashboard.yml');
 assert.match(y,/^  pull_request:\s*\n    branches: \[main\]/m);
 assert.match(y,/^  push:\s*\n    branches: \[main\]/m);
 assert.equal(prEvent(y).includes('paths:'),false,'required verify cannot be path-skipped');
 assert.match(y,/^  verify:\s*$/m,'required check name verify must not change');
 assert.match(y,/^permissions:\s*\n  contents: read/m);
 assert.match(y,/node --test tests\/ci-workflow-efficiency\.test\.cjs/);
});
test('every main-bound PR still has core security checks and full-history scanning on main',()=>{
 const y=workflows.get('public-release-security.yml');
 assert.equal(prEvent(y).includes('paths:'),false,'cross-cutting PR security gate cannot be path-skipped');
 assert.match(y,/^  push:\s*\n    branches: \[main\]/m);
 assert.match(y,/^  schedule:/m);
 assert.match(y,/^  pr-change-secrets:/m);
 assert.match(y,/^  privacy-regression:/m);
 assert.match(y,/^  public-preview-browser-qa:/m);
 assert.match(y,/^  full-history-secrets:\s*\n(?:\s*#.*\n)*    if: \$\{\{ github\.event_name != 'pull_request' \}\}/m);
 assert.match(y,/^      - name: Scan PR change history with Gitleaks Action/m);
});
test('all PR workflows isolate the current PR and cancel only stale PR runs',()=>{
 // 2026-12-02: intentional consolidation (7 verify-tea-* -> verify-tea.yml).
 // Shrinking is allowed only through reviewed merges guarded below.
 assert.ok(workflows.size>=90,'unexpected workflow inventory shrink');
 let prCount=0,scoped=0,automatic=0;
 const labels=new Map();
 for(const [name,y] of workflows){
  const label=y.match(/^name:\s*(.*)$/m)?.[1]?.trim();
  assert.ok(label,'Missing workflow name '+name);
  const normalized=label.toLowerCase();
  assert.ok(!labels.has(normalized),'two workflows have the same concurrency name: '+labels.get(normalized)+' and '+name);
  labels.set(normalized,name);
  const p=prEvent(y);
  if(p===null)continue;
  prCount++;
  if(p.includes('paths:'))scoped++;
  else assert.ok(alwaysOn.has(name),'unscoped PR work must be justified: '+name);
  assert.match(y,/^concurrency:\s*$/m,'no per-PR concurrency: '+name);
  if(!existingConcurrency.has(name)){
   assert.match(y,/^  group: tx-ci-\$\{\{ github\.workflow \}\}-\$\{\{ github\.event_name \}\}-\$\{\{ github\.event\.pull_request\.number \|\| github\.ref \}\}/m,'not isolated by PR: '+name);
   assert.match(y,/^  cancel-in-progress: \$\{\{ github\.event_name == 'pull_request' \}\}/m,'main/schedule must never auto-cancel: '+name);
   automatic++;
  }
 }
 assert.ok(prCount>=95,'lost PR quality checks');
 assert.ok(scoped>=prCount-2,'too many unconditional PR workflows');
 assert.ok(automatic>=85,'expected widespread stale-PR cancellation coverage');
});
test('scoped source/security audits still cover all their own workflow and source changes',()=>{
 for(const name of narrowlyScoped){
  const src=workflows.get(name),p=prEvent(src);
  assert.ok(p&&p.includes('paths:'),'missing path filter: '+name);
  assert.ok(p.includes(name),'PR must self-test when workflow changes: '+name);
  assert.ok(src.includes('workflow_dispatch:'),'manual deep recheck must remain: '+name);
 }
});
test('one Pages postdeploy listener covers both live school browser probes',()=>{
 const consolidated=workflows.get('track-b-live-production-smoke.yml');
 const targeted=workflows.get('cfb-live-pages-smoke.yml');
 assert.match(consolidated,/^  deployment_status:\s*$/m);
 assert.doesNotMatch(consolidated,/^  workflow_run:/m,'dynamic Pages workflow_run is unreliable');
 assert.match(consolidated,/github\.event\.deployment_status\.state == 'success'/);
 assert.match(consolidated,/node scripts\/test-track-b-live-pages\.cjs/);
 assert.match(consolidated,/node scripts\/test-cfb-official-inline-live-browser\.cjs/);
 assert.match(consolidated,/^  workflow_dispatch:/m);
 assert.doesNotMatch(targeted,/^  deployment_status:/m,'CFB must not independently queue on every Pages status');
 assert.match(targeted,/^  pull_request:/m,'CFB source changes must still be tested');
 assert.match(targeted,/^  workflow_dispatch:/m,'manual CFB verification must remain available');
});
test('workflow YAML does not introduce PR privilege escalation',()=>{
 for(const [name,y] of workflows){
  assert.doesNotMatch(y,/^\s*pull_request_target:/m,'elevated trigger: '+name);
  assert.doesNotMatch(y,/write-all/,'write-all permissions: '+name);
 }
});


test('McKinney source health is rate-limited to weekly while source-change and manual checks remain',()=>{
 const y=workflows.get('mckinney-official-finder-source-qa.yml');
 assert.ok(y,'McKinney source monitor must remain configured');
 assert.ok(y.includes('  pull_request:'),'retain pull request source-change coverage');
 assert.ok(y.includes('    branches: [main]'),'retain main PR source guard');
 assert.ok(y.includes('    paths:'),'retain source-aware PR filter');
 assert.ok(y.includes('  workflow_dispatch:'),'retain on-demand check');
 const crons=y.split('\n').filter(line=>line.trim().startsWith('- cron:'));
 assert.equal(crons.length,1,'no duplicate source monitor schedules');
 const cron=crons[0].split("'")[1].trim().split(' ');
 assert.equal(cron.length,5,'valid five-part weekly cron');
 assert.equal(cron[2],'*');
 assert.equal(cron[3],'*');
 assert.ok(['0','1','2','3','4','5','6'].includes(cron[4]),'one weekday, not daily');
 assert.ok(y.includes("cancel-in-progress: ${{ github.event_name == 'pull_request' }}"),'retain stale-PR cancellation');
});

test('relocation extras browser QA is scoped to actual modules rather than every feature',()=>{
 const y=workflows.get('verify-relocation-extras.yml');
 const p=prEvent(y);
 assert.ok(p&&p.includes('    paths:'),'preserve narrow source-dependent PR trigger');
 assert.ok(!p.includes("'features/**'"),'unrelated GIS/reference feature edit must not install full workplace Chromium suite');
 for(const source of [
  "'index.html'","'home-lookup-v2.js'","'features/dashboard-extras.js'",
  "'features/dashboard-extras.css'","'features/commute/**'","'features/healthcare/**'",
  "'features/resilience/**'","'features/map/**'",
  "'.github/workflows/verify-relocation-extras.yml'"
 ])assert.ok(p.includes(source),'missing exercised UI/feature dependency: '+source);
 assert.ok(y.includes('  workflow_dispatch:'),'retain manual full-suite verification');
});

test('static source-only audits never spend runner minutes rechecking unchanged snapshots',()=>{
 const immutableAudits=[
  'audit-actions-write-scopes.yml','audit-external-api-contract.yml',
  'audit-gis-upload-links.yml','audit-school-provenance.yml',
  'audit-visitor-xss.yml'
 ];
 for(const file of immutableAudits){
  const y=workflows.get(file);
  assert.ok(y,'missing protected source audit: '+file);
  assert.match(y,/^  pull_request:/m,'retain review-time checks: '+file);
  assert.ok(prEvent(y).includes('paths:'),'source-aware PR trigger needed: '+file);
  assert.match(y,/^  workflow_dispatch:/m,'retain on-demand deep audit: '+file);
  assert.doesNotMatch(y,/^  schedule:/m,'unchanged static sources must not rerun by cron: '+file);
 }
});

test('expensive GIS upload Chromium suite runs only when its actual source surfaces change',()=>{
 const y=workflows.get('audit-gis-upload-links.yml');
 const p=prEvent(y);
 assert.ok(!p.includes("'features/**'")&&!p.includes("'data/**'"),
  'unrelated TEA/healthcare source edits do not affect this isolated upload browser');
 for(const dep of ["'index.html'","'reviewed.html'","'dashboard-main.js'",
  "'home-lookup-v2.js'","'district-registry.js'","'trusted-link-policy.js'",
  "'school-boundary-match.js'","'features/reviewed-bootstrap.js'",
  "'features/geojson-upload-guard.js'","'.github/workflows/audit-gis-upload-links.yml'"])
  assert.ok(p.includes(dep),'missing actual GIS/link guard dependency '+dep);
});

test('API provider contract source audit is not triggered by unrelated UI features',()=>{
 const p=prEvent(workflows.get('audit-external-api-contract.yml'));
 assert.ok(!p.includes("'features/**'"));
 assert.ok(p.includes("'features/reviewed-bootstrap.js'"));
 assert.ok(p.includes("'backend/**'"));
});

test('live source, privacy, headers, deployment and release security still have scheduled safeguards',()=>{
 for(const name of ['mckinney-official-finder-source-qa.yml',
  'live-official-school-sources.yml','live-public-privacy.yml',
  'audit-live-public-headers.yml','track-b-live-production-smoke.yml',
  'public-release-security.yml']){
  assert.match(workflows.get(name),/^  schedule:/m,
   'must retain live source or release monitoring: '+name);
 }
});

test('XSS negative-browser PR filter includes every source the browser/static suites inspect',()=>{
 const yaml=workflows.get('audit-visitor-xss.yml'),p=prEvent(yaml);
 assert.ok(p&&p.includes('    paths:'));
 assert.ok(!p.includes("'features/**'")&&!p.includes("'data/**'"),
  'unrelated source or TEA dataset changes must not install redundant isolated Chromium');
 const {SINK_LIMITS}=require('../scripts/audit-visitor-xss-sinks.cjs');
 for(const file of Object.keys(SINK_LIMITS))
  assert.ok(p.includes("'"+file+"'"),'missing checked XSS source: '+file);
 for(const dep of [
  'candidate-compare.js','texas-address-suggest.js',
  'features/candidate-suitability.css',
  'scripts/test-visitor-xss-browser.cjs',
  'scripts/test-candidate-suitability-browser.cjs',
  'scripts/test-csp-isolation-browser.cjs',
  'scripts/audit-visitor-xss-sinks.cjs','scripts/audit-csp-readiness.cjs',
  'tests/audit-visitor-xss.test.cjs','tests/audit-csp-readiness.test.cjs'
 ])assert.ok(p.includes("'"+dep+"'"),'missing actual browser/static XSS dependency: '+dep);
 assert.match(yaml,/^  workflow_dispatch:/m,'retain manual full XSS browser suite');
});

test('Track B isolated Chromium does not fetch Ubuntu apt packages on every PR',()=>{
 const y=workflows.get('track-b-live-production-smoke.yml');
 assert.ok(y);
 assert.match(y,/playwright install chromium/);
 assert.doesNotMatch(y,/playwright install --with-deps chromium/,
  'Avoid recurring apt mirror download failures and expensive system font installs');
 assert.match(y,/node scripts\/test-track-b-live-pages\.cjs/);
 assert.match(y,/github\.event_name != 'deployment_status'/);
});

test('mandatory public-preview browser still runs but never downloads apt font dependencies',()=>{
 const y=workflows.get('public-release-security.yml');
 assert.match(y,/^  pull_request:/m,'required security PR path stays unfiltered');
 assert.match(y,/^  push:/m,'required main security scan stays unfiltered');
 assert.match(y,/^  public-preview-browser-qa:/m);
 assert.match(y,/node scripts\/test-public-preview-browser\.cjs/);
 assert.match(y,/node scripts\/test-family-entry-browser\.cjs/);
 assert.match(y,/playwright install chromium/,'browser binary is still installed');
 assert.doesNotMatch(y,/playwright install --with-deps chromium/,
   'Avoid failing external apt mirror downloads before mandatory browser QA');
});

test('consolidated TEA workflow keeps every former check, runs the browser test once, and pins actions',()=>{
 const y=workflows.get('verify-tea.yml');
 assert.ok(y,'consolidated TEA workflow must exist');
 for(const old of ['verify-tea-2026-extracts.yml','verify-tea-2026-missingness-qa.yml','verify-tea-academic-uat-layer.yml',
  'verify-tea-display-quality-guard.yml','verify-tea-integration-progress-release.yml',
  'verify-tea-peims-2025-26-enrollment-total-audit.yml','verify-tea-school-profiles.yml'])
  assert.equal(workflows.has(old),false,'superseded workflow re-added: '+old);
 for(const check of ['scripts/verify-tea-2026-extracts.cjs','tests/tea-2026-official-extracts.test.cjs',
  'tests/tea-2026-missingness-independent-qa.test.cjs','tests/tea-academic-uat-panel.test.cjs',
  'scripts/build-tea-academic-uat-progress.cjs --check','tests/carrollton-school-insights.test.cjs',
  'tests/tea-peims-priority-campus.test.cjs','tests/tea-display-quality-guard.test.cjs',
  'tests/tea-campus-enrichment-pipeline.test.cjs','scripts/build-tea-district-profiles.cjs --check',
  'tests/tea-district-profiles.test.cjs','scripts/build-tea-profile-progress.cjs --check',
  'tests/tea-integration-progress-release.test.cjs','tests/tea-peims-enrollment-total-audit-allen-mckinney.test.cjs',
  'tests/tea-peims-2025-26-gender-parity-audit.test.cjs','tests/tea-peims-2025-26-statewide-parity-audit.test.cjs'])
  assert.ok(y.includes(check),'consolidation dropped: '+check);
 assert.equal(y.split('node scripts/test-carrollton-tea-insights-browser.cjs').length,2,'browser test runs exactly once');
 assert.match(y,/bash scripts\/ci-run-suite\.sh/,'failures publish command + assertion summary');
 assert.match(y,/fail-fast: false/,'one failing suite must not hide the others');
});
test('checkout and setup-node use one immutable SHA pin each across all workflows',()=>{
 const pins=new Map();
 for(const [name,y] of workflows)for(const m of y.matchAll(/uses:\s*(actions\/(?:checkout|setup-node))@([^\s#]+)/g)){
  assert.match(m[2],/^[0-9a-f]{40}$/,'mutable action ref in '+name);
  (pins.get(m[1])||pins.set(m[1],new Set()).get(m[1])).add(m[2]);
 }
 assert.deepEqual([...pins.get('actions/checkout')],['d23441a48e516b6c34aea4fa41551a30e30af803']);
 assert.deepEqual([...pins.get('actions/setup-node')],['949feb2413d6458794dcd2491c4babbbce0c15c1']);
});
test('CI suite runner reports the failing command and first assertion',()=>{
 const src=fs.readFileSync(path.resolve(__dirname,'../scripts/ci-run-suite.sh'),'utf8');
 assert.match(src,/GITHUB_STEP_SUMMARY/);assert.match(src,/::error title=/);
 assert.match(src,/Failing command/);assert.match(src,/PS4="\+CMD: "/);
 assert.doesNotMatch(src,/\benv\b\s*$|printenv|set\s+-o\s+allexport/m,'never dumps environment');
});
