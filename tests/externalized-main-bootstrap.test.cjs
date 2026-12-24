'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const cp=require('node:child_process');
const path=require('node:path');
const crypto=require('node:crypto');
const {containsRetiredWorkplaceAddress}=require('../scripts/retired-workplace-marker.cjs');
const root=path.resolve(__dirname,'..');
// Baselines must be commits on main: a commit that only a feature branch holds
// disappears from CI checkouts when that branch is deleted.
const show=(sha,file)=>cp.execFileSync('git',['show',sha+':'+file],{cwd:root,encoding:'utf8'});
// Pin reviewed main BEFORE the intentional privacy removal. This guards
// the entire unchanged school/map bootstrap instead of waiving integrity.
const baseline='5a5b3a8fbe1b29ba71797525696d1f092821e6b7';
const old=show(baseline,'index.html'),oldJs=show(baseline,'dashboard-main.js');
const rawHtml=fs.readFileSync(path.join(root,'index.html'),'utf8');
// Redfin split and Liberty pilot: undo only the five named additions before
// comparing the rest of the protected historical HTML byte-for-byte.
// P3 reviewed cache bump: normalize only these two first-party references
// before the existing exact-byte historical bootstrap review.
const regionalCacheRefs=[
 ['./features/area-assessment-core.js?v=4','./features/area-assessment-core.js?v=3'],
 ['./features/area-assessment.js?v=4','./features/area-assessment.js?v=3']
];
// First-load preloads: generated hints only, plus the ZIP boundary decoder tag.
let normalizedMainHtml=require('../scripts/build-first-load-preloads.cjs').strip(rawHtml);
normalizedMainHtml=replaceOnce(normalizedMainHtml,'<script src="./features/map/zip-boundary-codec.js?v=1"></script>','');
// First screen on Prosper, Allen and McKinney: undo only its labels, first KPI values and two cache pins.
for(const [next,previous] of [
 ['Explorer | Prosper · Allen · McKinney</title>','Explorer | Plano · Frisco</title>'],
 ['<small>Prosper · Allen · McKinney · Flower Mound · Lewisville · Frisco · Plano · The Colony · Carrollton</small>','<small>Plano · Frisco · Allen · Prosper · The Colony · Carrollton</small>'],
 ['<strong id="k-zip">75078</strong><small id="k-area">Prosper</small>','<strong id="k-zip">75093</strong><small id="k-area">West Plano</small>'],
 ['<strong id="k-korean">1.0%','<strong id="k-korean">1.1%'],
 ['<strong id="k-households">62.0%','<strong id="k-households">28.3%'],
 ['<strong id="k-income">$196,564','<strong id="k-income">$124,563'],
 ['region-compare-core.js?v=2','region-compare-core.js?v=1'],
 ['region-compare.js?v=2','region-compare.js?v=1']
])normalizedMainHtml=replaceOnce(normalizedMainHtml,next,previous.replaceAll('$','$$$$'));
// ISD comparison: one self-contained deferred script tag.
normalizedMainHtml=replaceOnce(normalizedMainHtml,'<script src="./features/isd-compare.js?v=4" defer></script>','');
// Saved home candidates: undo only its storage and commute notices and three script tags.
for(const [next,previous] of [
 ['이동시간 추정은 집과 직장, 직접 정한 목적지 A·B 사이의 도로를 기준으로 하며 교통량은 반영하지 않습니다.','통근 시간은 사용자가 선택한 목적지와 ZIP 대표점을 기준으로 계산하며 실시간 교통량은 반영하지 않습니다.'],
 ['집 비교함에 추가를 누르면 입력한 주소와 직접 쓴 정보가 이 브라우저에만 저장되고, 그중 3곳씩 비교합니다. 다른 기기로 옮기거나 백업하려면 JSON으로 내보내세요. 학교는','최대 3곳 · 이 화면에서만 유지되며 새로고침하면 지워집니다. 학교는'],
 ['집 비교함에 추가를 누르면 입력한 주소와 직접 쓴 메모·링크가 이 브라우저의 로컬 저장소에만 보관됩니다. 같은 기기의 다른 사용자가 볼 수 있으며 비교함에서 삭제할 수 있습니다. 주소 검색: © Esri.','비교함은 이 화면을 닫거나 새로고침하면 지워집니다. 주소 검색: © Esri.'],
 ['<script src="./features/candidate-store.js?v=5"></script><script src="./candidate-compare.js?v=15"></script><script src="./features/candidate-library.js?v=10" defer></script>','<script src="./candidate-compare.js?v=6"></script>']
])normalizedMainHtml=replaceOnce(normalizedMainHtml,next,previous);
// Address suggestions close when focus moves away: only this cache pin differs.
normalizedMainHtml=replaceOnce(normalizedMainHtml,'./texas-address-suggest.js?v=5','./texas-address-suggest.js?v=3');
// The commute destination is remembered in this browser: its two notices and two cache pins.
for(const [next,previous] of [
 ['넣은 주소와 등록한 직장은 이 브라우저에만 저장되며, 칸을 비우면 넣은 주소가 지워집니다.','등록한 직장은 이 브라우저에만 저장됩니다.'],
 ['목적지 칸에 넣은 주소와 직장 등록을 눌러 등록한 이름·주소는 이 브라우저','직장 등록을 누르면 이름·주소가 이 브라우저'],
 ['workplace-destinations.js?v=2','workplace-destinations.js?v=1'],
 ['sourced-cost-ui.js?v=2','sourced-cost-ui.js?v=1']
])normalizedMainHtml=replaceOnce(normalizedMainHtml,next,previous);
// Saved rental conditions and listing-to-candidate form: only two cache pins differ.
normalizedMainHtml=replaceOnce(normalizedMainHtml,'dfw-rent-map-uat-core.js?v=5','dfw-rent-map-uat-core.js?v=3');
normalizedMainHtml=replaceOnce(normalizedMainHtml,'dfw-rent-map-uat.js?v=6','dfw-rent-map-uat.js?v=4');
// UX-08 source-index v3 is reviewed; normalize only its asset key before
// the protected historical HTML comparison. Melissa v7 and photo v5 remain.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/compact-footnotes.js?v=3"></script>',
 '<script src="./features/compact-footnotes.js?v=2"></script>');
// P1 reviewed geocode unit verification: reverse only the approved static cache pin.
// Every other byte remains subject to the immutable historical bootstrap comparison.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 './geocode-quality.js?v=4','./geocode-quality.js?v=1');
// P0 audited West DFW Carroll enrollment-link label fix: only this cache pin differs.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 'features/west-dfw/panel.js?v=3','features/west-dfw/panel.js?v=2');
for(const [newRef,oldRef] of regionalCacheRefs){
 assert.equal(normalizedMainHtml.split(newRef).length,2,
  'Exactly one reviewed P3 cache reference required: '+newRef);
 normalizedMainHtml=normalizedMainHtml.replace(newRef,oldRef);
}
normalizedMainHtml=normalizedMainHtml.replace('./home-lookup-v2.js?v=33','./home-lookup-v2.js?v=27')
 .replace('./official-school-review.js?v=5','./official-school-review.js?v=1');

/* The six-section UI is a presentation-only change. Subtract its EXACT
 * reviewed additions before comparing historical protected HTML bytes. */
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<nav class="tx-jump-nav" aria-label="화면 섹션 바로가기"><a href="#homeForm">1 집주소</a><a href="#homeAssignmentPriority">2 배정학교</a><a href="#map">3 학교·지도</a><a href="#txRentSection">4 Redfin</a><a href="#txCompareSection">5 비교</a><a href="#txStatsSection">6 통계</a></nav>\\n'.replace('\\n','\n'),'');
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<section id="txRentSection" class="tx-layout-section" aria-label="4. Redfin 매물 검색"></section>\n'+
 '<section id="txCompareSection" class="tx-layout-section" aria-label="5. 지역 나란히 비교"></section>\n'+
 '<section id="txStatsSection" class="tx-layout-section tx-stats-section" aria-labelledby="txStatsTitle"><h2 id="txStatsTitle" class="tx-stats-title">6. 통계 및 상세 정보</h2></section>\n','');
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<link rel="stylesheet" href="./features/dashboard-quick-layout.css?v=3">\n','');
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/dashboard-quick-layout.js?v=1" defer></script>\n','');

// UX-02: opt-in boundary picker is a separate feature and does not alter the protected bootstrap.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/school-boundary-pick.js?v=1" defer></script>\n','');

// One new self-hosted, review-scoped McKinney official Finder crosscheck module.
// Strip only the exact new script tag when comparing to frozen historical HTML.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/mckinney-finder-crosscheck.js?v=4"></script>','');
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/mckinney-live-address-lookup.js?v=2"></script>','');
// New self-hosted future-year source-status disclosure only; remove its exact tag
// before historical HTML byte comparison, keeping every other script pinned.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<script src="./features/prosper-boundary-years.js?v=2"></script>','');
// Unwind only this PR's verified source-identity helper cache bump before the
// immutable archival HTML byte comparison; do not relax any other HTML guard.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 'features/school-reference-preview.js?v=8','features/school-reference-preview.js?v=1');
// Missing-rating reasons: unwind only the helper's cache bump.
normalizedMainHtml=replaceOnce(normalizedMainHtml,'rating-context.js?v=2','rating-context.js?v=1');
// New-student enrollment warnings: the CSS bundle changes only its cache pin here.
normalizedMainHtml=replaceOnce(normalizedMainHtml,'first-render-ui.bundle.css?v=4','first-render-ui.bundle.css?v=3');
// Address-first UI: subtract ONLY exact approved main-page UI/cache deltas.
const priorityElement=normalizedMainHtml.match(/<div id="homeCandidates"><\/div><section id="homeAssignmentPriority" class="home-assignment-priority"[\s\S]*?<\/section><\/div><div class="panel office-controls">/);
assert.ok(priorityElement&&priorityElement[0].includes('id="homeAssignmentPrioritySchools"'),
 'Missing address-first priority panel');
normalizedMainHtml=replaceOnce(normalizedMainHtml,priorityElement[0],
 '<div id="homeCandidates"></div></div><div class="panel office-controls">');
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 '<div id="schoolAddressNotice" class="home-school-address-note" role="status" aria-live="polite" hidden></div>','');
for(const [next,previous] of [
 ['<input type="checkbox" id="referenceBoundaryOverlay" checked>','<input type="checkbox" id="referenceBoundaryOverlay">'],
 ['map-first-split.css?v=2','map-first-split.css?v=1'],
 ['dashboard-main.js?v=28','dashboard-main.js?v=10'],
 ['allen-lookup.js?v=8','allen-lookup.js?v=5'],
 ['home-lookup-v2.js?v=27','home-lookup-v2.js?v=20'],
 ['denton-official-zone-references.js?v=2','denton-official-zone-references.js?v=1'],
 ['features/dashboard-extras.css?v=5','features/dashboard-extras.css?v=4'],
 ['candidate-compare.js?v=6','candidate-compare.js?v=4'],
 ['cfb-official-bridge.js?v=3','cfb-official-bridge.js?v=2'],
 ['home-school-manual-bridge.js?v=3','home-school-manual-bridge.js?v=1']
])normalizedMainHtml=replaceOnce(normalizedMainHtml,next,previous);
for(const [next,prior] of [["https://gis.texaswildfirerisk.com https://tiles.openfreemap.org; connect-src 'self'","https://gis.texaswildfirerisk.com; connect-src 'self'"],["https://fueleconomy.gov https://tiles.openfreemap.org; font-src 'self' data:; worker-src 'self' blob:; object-src 'none'","https://fueleconomy.gov; font-src 'self' data:; object-src 'none'"],["<option value=\"liberty\">Liberty · OpenFreeMap</option><option value=\"osm\">OpenStreetMap</option>","<option value=\"osm\">OpenStreetMap</option>"],["<link rel=\"stylesheet\" href=\"./features/tea-peims-public-share-addon.css?v=2\">\n<link rel=\"stylesheet\" href=\"./features/map-first-split.css?v=1\">","<link rel=\"stylesheet\" href=\"./features/tea-peims-public-share-addon.css?v=2\">"],["<script src=\"./features/map/liberty-basemap.js?v=2\"></script><script src=\"./dashboard-main.js?v=10\"></script>","<script src=\"./dashboard-main.js?v=9\"></script>"]])
 normalizedMainHtml=replaceOnce(normalizedMainHtml,next,prior);
// Normalize only the newly approved CFB/Denton school source panel cache key
// before comparing the old immutable HTML baseline; all other bytes stay pinned.
normalizedMainHtml=replaceOnce(normalizedMainHtml,
 './features/dfw-school-coverage-panel.js?v=7',
 './features/dfw-school-coverage-panel.js?v=2');
assert.equal(normalizedMainHtml,show('c12ab9860057e5d59b6f0e52e486b392f083da8a','index.html'),
 'Unreviewed main HTML changes beyond Liberty/split UX');
// T02 cache keys change only these existing assets; every other HTML byte stays pinned.
const cacheNormalizedHtml=[["features/commute/provider-requests.js?v=2","features/commute/provider-requests.js?v=1"],["dashboard-main.js?v=9","dashboard-main.js?v=6"],["district-registry.js?v=3","district-registry.js?v=2"],["texas-address-suggest.js?v=3","texas-address-suggest.js?v=2"],["home-lookup-v2.js?v=20","home-lookup-v2.js?v=18"],["features/dashboard-extras.js?v=3","features/dashboard-extras.js?v=2"]].reduce((text,[next,prior])=>text.replaceAll(next,prior),normalizedMainHtml);
// T05 reverses only the three exact reviewed semantic-control changes.
const html=[["<label for=\"zipSelect\">","<label>"],["<label for=\"metric\">","<label>"],["<div class=\"seg\" id=\"levels\" role=\"group\" aria-label=\"학교 단계\"><button class=\"active\" data-v=\"all\" type=\"button\" aria-pressed=\"true\">전체</button><button data-v=\"elementary\" type=\"button\" aria-pressed=\"false\">초등</button><button data-v=\"middle\" type=\"button\" aria-pressed=\"false\">중등</button><button data-v=\"high\" type=\"button\" aria-pressed=\"false\">고등</button></div>","<div class=\"seg\" id=\"levels\"><button class=\"active\" data-v=\"all\">전체</button><button data-v=\"elementary\">초등</button><button data-v=\"middle\">중등</button><button data-v=\"high\">고등</button></div>"]].reduce((text,[next,prior])=>replaceOnce(text,next,prior),cacheNormalizedHtml);
// ZIP boundaries read the smaller file first; undo only that fallback wrapper.
const js=replaceOnce(undoFirstScreen(fs.readFileSync(path.join(root,'dashboard-main.js'),'utf8')),
 "    let obj=await window.TxZipBoundaries?.load();\r\n    if(!obj){\r\n      const res=await fetch('./dfw-zcta-boundaries.geojson',{cache:'default'});\r\n      if(!res.ok)throw new Error('ZIP 데이터 HTTP '+res.status);\r\n      obj=await res.json();\r\n    }\r\n",
 "    const res=await fetch('./dfw-zcta-boundaries.geojson',{cache:'default'});\r\n    if(!res.ok)throw new Error('ZIP 데이터 HTTP '+res.status);\r\n    const obj=await res.json();\r\n");
const external='<script src="./features/map/area-label-hierarchy.js?v=1"></script><script src="./dashboard-main.js?v=6"></script>';
const oldCsp=old.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
const newCsp=html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/)?.[1];
const hash=buf=>crypto.createHash('sha256').update(buf).digest('hex');
function replaceOnce(source,from,to){
 assert.equal(source.split(from).length,2,'exactly one approved source anchor: '+from.slice(0,90));
 return source.replace(from,to);
}
// First screen on Prosper, Allen and McKinney: only the built-in ZIP rows, the
// first ZIP and the first map frame differ. Every earlier row must survive as is.
function undoFirstScreen(source){
 const prior=show('d29573e92897837d644c9018ef46df8710b530d3','dashboard-main.js');
 const rows=text=>text.slice(text.indexOf('const DATA=['),text.indexOf('const OFFICIAL='));
 const list=text=>rows(text).match(/\{z:'[^}]+\}/g);
 const now=list(source),before=list(prior);
 assert.deepEqual(before.filter(row=>!now.includes(row)),[],'Existing DFW rows must stay unchanged');
 assert.equal(now.length,before.length+10,'Only East Allen and the McKinney, Flower Mound and Lewisville rows are new');
 let s=replaceOnce(source,rows(source),rows(prior));
 for(const [next,previous] of [
  ["// Prosper, Allen, McKinney, Flower Mound and Lewisville come first in every ZIP list and frame the first map.\r\nconst START_ZIPS=['75078','75013','75002','75069','75070','75071','75072','75022','75028','75067','75057','75077'];\r\n",''],
  ['zip:START_ZIPS[0],metric:',"zip:'75093',metric:"],
  ['setView([33.18,-96.7],10)','setView([33.129,-96.785],11)'],
  ['기본 21개 지역만','기존 11개 지역만'],
  ["state.heatScope='adjacent';","state.heatScope='county';"],
  ["el('heatScope').value=state.heatScope;",''],
  ['if(viewportAtStart===0&&viewportRevision===viewportAtStart)map.fitBounds(L.featureGroup(START_ZIPS.map(z=>state.polys[z])).getBounds(),{padding:[12,12],maxZoom:12});',
   'if(viewportAtStart===0&&viewportRevision===viewportAtStart&&state.polys[state.zip])map.fitBounds(state.polys[state.zip].getBounds(),{padding:[25,25],maxZoom:12});']
 ])s=replaceOnce(s,next,previous);
 return s;
}
function replacePatternOnce(source,re,to){
 const matches=[...source.matchAll(new RegExp(re.source,re.flags.includes('g')?re.flags:re.flags+'g'))];
 assert.equal(matches.length,1,'exactly one approved regex anchor: '+re);
 return source.replace(re,to);
}
function expectedPublicHtml(source){
 let s=replacePatternOnce(source,/<option value="jpm">[^<]*<\/option>/,'');
 s=replaceOnce(s,'<option value="custom">다른 주소 직접 입력</option>',
  '<option value="custom" selected>다른 주소 직접 입력</option>');
 s=replacePatternOnce(s,/<input id="destination" value="[^"]*"/,
  '<input id="destination" value=""');
 s=replacePatternOnce(s,/<label class="check"><input type="checkbox" id="oneHourOverlay">[\s\S]*?<\/label><div class="source">[^<]*<\/div>/,
  '<input type="checkbox" id="oneHourOverlay" hidden disabled aria-hidden="true"><div class="source">사전 계산된 특정 회사 기준 통근 지도는 제공되지 않습니다. 위 목적지에 주소를 직접 입력하여 경로를 확인하세요.</div>');
 s=replaceOnce(s,'JPM 시간은 ZIP 대표점 기준이고 교통량은 반영하지 않습니다.',
  '통근 시간은 사용자가 선택한 목적지와 ZIP 대표점을 기준으로 계산하며 실시간 교통량은 반영하지 않습니다.');
 s=replaceOnce(s,"비교함은 이 화면을 닫거나 새로고침하면 지워집니다. 주소 검색: © Esri.","비교함은 이 화면을 닫거나 새로고침하면 지워집니다. 주소 검색: © Esri. 외부 서비스의 접속 기록 및 보존 기간은 이 사이트에서 통제하지 않습니다. 사적인 정보나 비밀번호를 입력하지 마세요.");
 s=replaceOnce(s,"<input id=\"destination\" value=\"\" placeholder=\"예: 5000 Legacy Dr, Plano, TX\" autocomplete=\"street-address\">","<input id=\"destination\" value=\"\" placeholder=\"예: 5000 Legacy Dr, Plano, TX\" autocomplete=\"street-address\"><p id=\"destinationPrivacy\" class=\"source\" role=\"note\">목적지 검색을 누르면 입력한 목적지가 OpenStreetMap Nominatim으로, 경로 계산 시 출발지·목적지 좌표가 OSRM으로 전송됩니다. 실제 주거지나 기밀 주소 대신 공개된 사업장·대표 위치를 사용하세요. 이 사이트는 입력값을 자체 서버에 영구 저장하도록 구성되지 않았으나, 외부 서비스의 로그 보존·삭제는 보장할 수 없습니다.</p>");
 // The Conditional GO integration adds exactly one first-party, non-inline
 // fail-closed policy script. All other HTML remains hash-pinned to baseline.
 s=replaceOnce(s,'<script src="./school-zone-ui.js?v=1"></script>',
  '<script src="./school-zone-ui.js?v=1"></script>\r\n<script src="./features/conditional-school-release.js?v=1"></script>');
 // One separately reviewed Agent05 CSS link; no other HTML baseline differences are allowed.
 s=replaceOnce(s,'<link rel="stylesheet" href="./features/theme-toggle.css?v=1">',
  '<link rel="stylesheet" href="./features/theme-toggle.css?v=1"><link rel="stylesheet" href="./features/map-control-contrast.css?v=1"><link rel="stylesheet" href="./features/track-b-reference-warning.css?v=1">');
 // Exactly this publisher source, privacy sentence and same-origin script.
 s=replaceOnce(s,'https://geocode.arcgis.com https://nominatim.openstreetmap.org',
  'https://geocode.arcgis.com https://iisd1.maps.arcgis.com https://services.arcgis.com https://nominatim.openstreetmap.org');
 s=replaceOnce(s,'주소 검색: © Esri. 외부 서비스의',
  '주소 검색: © Esri. Dallas 참고 GIS 버튼을 누르면 선택한 좌표만 Dallas ISD ArcGIS 원본 서비스에 전송하며 결과 도형은 현재 브라우저에서만 표시합니다. Irving 참고 GIS 버튼을 누르면 집 핀 좌표만 Irving ISD 연계 ArcGIS 서비스에 전송되며 이 사이트는 경계 결과를 저장하지 않습니다. 외부 서비스의');
 s=replaceOnce(s,'<script src="./home-lookup-v2.js?v=15"></script>',
  '<script src="./irving-official-spatial.js?v=1"></script><script src="./dallas-attendance-live.js?v=1"></script><script src="./home-lookup-v2.js?v=15"></script>');
 s=replaceOnce(s,'<label class="check"><input type="checkbox" id="referenceBoundaryOverlay"> 과거 GIS 참고 경계선 표시</label></div>',
  '<label class="check"><input type="checkbox" id="referenceBoundaryOverlay"> 과거 GIS 참고 경계선 표시</label></div><p class="reference-gis-global-warning" role="note"><strong>지도 경계는 학교 배정 확정 정보가 아닙니다.</strong> 연도가 오래되거나 현행성이 확인되지 않은 GIS는 참고용입니다. 입학·배정은 반드시 해당 학군의 공식 주소 검색기에서 확인하세요.</p>');
 s=replaceOnce(s,"<h2>학교 배정구역 (자동 연결)</h2>\r\n","<h2>학교 배정구역 (자동 연결)</h2>\r\n<details id=\"dentonPdfZoneDirectory\" class=\"small-note\">\n <summary><strong>Denton ISD 2026–27 공식 학교별 PDF 경계 지도 39개</strong> · GIS와 배정 미인증</summary>\n <p class=\"source\" role=\"note\"><strong>주의 · 공식 PDF 참고 지도입니다.</strong> 학교별 원본 PDF는 공개돼 있으나 이 대시보드에 현행 학교별 GIS 도형이 연결됐다는 뜻이 아닙니다. 실제 거주지의 배정학교와 2026–27 예외는 공식 School Locator로 확인해야 합니다.</p>\n <label for=\"dentonPdfCampusSelect\">초등 26 · 중등 9 · 고등 4 학교별 공식 지도 선택</label>\n <select id=\"dentonPdfCampusSelect\" aria-label=\"Denton 학교별 공식 2026–27 PDF 지도\"></select>\n <a class=\"cardlink\" id=\"dentonPdfCampusLink\" hidden target=\"_blank\" rel=\"noopener noreferrer\"></a>\n <a class=\"cardlink\" href=\"https://webquery-2-denton-tx.etstack.io/\" target=\"_blank\" rel=\"noopener noreferrer\">Denton 공식 School Locator ↗</a>\n <a class=\"cardlink\" href=\"https://www.dentonisd.org/families/attendance-zones/attendance-boundary-modification-26-27\" target=\"_blank\" rel=\"noopener noreferrer\">2026–27 변경 안내 ↗</a>\n</details>\n");
 s=replaceOnce(s,'<script src="./school-boundary-match.js?v=3"></script>',
  '<script src="./school-boundary-match.js?v=3"></script>\n<script src="./denton-official-zone-references.js?v=1"></script>');
 s=replaceOnce(s,"<script src=\"./denton-official-zone-references.js?v=1\"></script>","<script src=\"./denton-official-zone-references.js?v=1\"></script>\n<script src=\"./denton-campus-point-quality.js?v=1\"></script>\n<script src=\"./features/denton-campus-marker-info.js?v=1\"></script>");
 s=replaceOnce(s,"<details id=\"dentonPdfZoneDirectory\" class=\"small-note\">","<details id=\"cfbOfficialRezoningReference\" class=\"small-note\">\n <summary><strong>CFB ISD 공식 배정 경계 참고</strong> · 승인 2025–26 및 현행 Finder</summary>\n <p class=\"source\" role=\"note\"><strong>주의 · 공식 구역 정보와 GIS 도형을 구분하세요.</strong> CFBISD는 2025년 3월 6일 교육위원회가 승인한 경계에 따라 현재 학교 주소 검색기를 안내합니다. 교육구의 2025–26 재배정 설명에는 특정 아파트·주택단지의 학교 변경도 포함돼 있습니다. 이 대시보드에는 현재 CFB 학교별 검증 GIS 폴리곤이 연결되지 않았으며, 해당 자료만으로 2026–27 주택별 학교 배정이나 호수별 예외를 확정할 수 없습니다.</p>\n <a class=\"cardlink\" href=\"https://www.cfbisd.edu/students/school-maps-locator-system\" target=\"_blank\" rel=\"noopener noreferrer\">CFB 공식 School Search · 현재 주소 조회 ↗</a>\n <a class=\"cardlink\" href=\"https://www.cfbisd.edu/departments/facility-support-services/facility-planning-advisory-group/2025-2026-rezoning\" target=\"_blank\" rel=\"noopener noreferrer\">2025–26 승인 초·중·고 경계 변경 안내 및 지도 ↗</a>\n <p class=\"source\">기준: CFBISD 공식 발표의 2025–26 개편 및 2026–27 등록 안내. 지도 확인은 교육청 공식 검색기 우선이며, 참고 페이지의 지도 이미지를 새로운 GIS 폴리곤으로 변환·저장하지 않습니다.</p>\n</details>\n<details id=\"dentonPdfZoneDirectory\" class=\"small-note\">");
 return s;
}
function expectedPublicJs(source){
 let s=source;
 const start=s.indexOf("fetch('./jpm-60min-isochrone-");
 const end=s.indexOf("fetch('./data/dfw-mena-ancestry-",start);
 assert.ok(start>5000&&end>start&&end-start<1800,'approved personal fetch section only');
 s=s.slice(0,start)+s.slice(end);
 s=replacePatternOnce(s,/const JPM_ADDRESS='[^']+';\r?\nconst OFFICES=\{jpm:JPM_ADDRESS,/,
  'const OFFICES={');
 s=replacePatternOnce(s,/function savedCommuteFor\(zip\)\{[^\r\n]*\}/,
  'function savedCommuteFor(zip){return null}');
 s=replaceOnce(s,"fetch('./jpm-outside-dfw.json'","fetch('./dfw-outside-public.json'");
 s=replaceOnce(s,'Object.assign(d,outsideData.race[d.z]||{},{jpmMinutes:outsideData.minutes[d.z]??null});',
  'Object.assign(d,outsideData.race[d.z]||{});');
 s=replaceOnce(s,"['JPM 도로망 (교통 미반영)',Number.isFinite(d.jpmMinutes)?d.jpmMinutes+'분':'미확인'],",'');
 s=replaceOnce(s,"state.withinHour?(Number.isFinite(d.jpmMinutes)?(d.jpmMinutes<=60?'#2878ba':'#eef2f5'):'#aab5c0')",
  "state.withinHour?'#aab5c0'");
 s=replaceOnce(s,"L.map(\'map\',{zoomControl:true,preferCanvas:true}).setView",
  "L.map(\'map\',{zoomControl:true,preferCanvas:true,zoomAnimation:false}).setView");
 s=replaceOnce(s,"JPM 도로망: ${Number.isFinite(d.jpmMinutes)?d.jpmMinutes+'분':'미확인'}",
  '통근 시간: 목적지 검색 후 확인');
 s=s.replaceAll('JPM Plano 도착 · 도로망 추정','통근 지도 · 직접 경로 확인')
  .replaceAll('JPM 도로망 자료 오류','사전 계산 통근 자료 오류')
  .replaceAll('JPM 도착','직장 도착')
  .replaceAll('JPM 시간','사전 계산 통근 시간');
 return s;
}
test('pre-existing dashboard remains byte-exact except approved personal commute removals',()=>{
 assert.equal(hash(show('99cc1fca0781b4589bb8de97fa3069f428bdffbe','dashboard-main.js')),hash(expectedPublicJs(oldJs)),
  'Pre-feature main must retain exactly the reviewed privacy cleanup');
 const mapLabelBaseJs=show('55ae28393a91766a7197041b138c260bf625309c','dashboard-main.js');
 const areaFn=/function drawAreaLabels\(\)\{[\s\S]*?(?=function schoolType\(s\)\{)/;
 const reviewedMainJs=show('76c891ff7514d5eb56f3bc10e6cc577267c75b55','dashboard-main.js');
 const integratedFn=reviewedMainJs.match(areaFn)?.[0],previousFn=mapLabelBaseJs.match(areaFn)?.[0];
 assert.ok(integratedFn&&previousFn,'Map labels remain a single scoped function');
 assert.ok(integratedFn.includes('AreaLabelHierarchy.buildCandidates'),'Verified zoom-aware labels are used');
 assert.ok(integratedFn.includes('escape(label)'),'Map label output must be HTML escaped');
 assert.equal(hash(reviewedMainJs.replace(integratedFn,previousFn)),hash(mapLabelBaseJs),
  'Already released zoom labels are the sole scoped delta from reviewed #258 JS');
 // Whitelist only three user-approved destination event-handler changes on
 // immutable, verified #262 main. All other JS bytes remain hash-pinned.
 let approved=reviewedMainJs;
 approved=replaceOnce(approved,"if(e.key==='Enter')calcCommute()",
  "if(e.key==='Enter'&&!e.defaultPrevented&&el('destinationSuggestions')?.hidden!==false)calcCommute()");
 approved=replaceOnce(approved,
  "Object.keys(OFFICES).find(k=>OFFICES[k].toLowerCase()===el('destination').value.trim().toLowerCase())",
  "(window.WorkplaceDestinations?.findByAddress(el('destination').value)?.id&&('saved:'+window.WorkplaceDestinations.findByAddress(el('destination').value).id))||Object.keys(OFFICES).find(k=>OFFICES[k].toLowerCase()===el('destination').value.trim().toLowerCase())");
 approved=replaceOnce(approved,"el('destination').value=OFFICES[e.target.value]||''",
  "el('destination').value=OFFICES[e.target.value]||window.WorkplaceDestinations?.addressForChoice(e.target.value)||''");
 assert.equal(hash(approved),hash(show('d1e30f1cdd8a5bfe0199e75d4c1533c42964494d','dashboard-main.js')),
  'Prior main remains the exact reviewed workplace and school baseline');
 assert.equal(hash(show('4de683d2f27b4db9117ed8a92c8f572c869ae3ca','dashboard-main.js')),
  hash(show('00fa0878bddfc90fae163d9d0d58d1b58b3373d9','dashboard-main.js')),
  'District-sharded main must preserve the previously reviewed dashboard renderer');
 assert.equal(hash(show('a9785b33d7c60dba43281aba27b9e1fd25d14180','dashboard-main.js')),
  '23cce77bb89769e31d66e1d373079f0c0521dcd1a0b641b9ee2a2cbd47d45243',
  'Before TX load performance work, the reviewed marker renderer remained byte-identical');
 // P9 preserves the historical approved JS and checks only five exact heatmap
 // substitutions. Any unrelated runtime drift still fails the entire SHA-256.
 let perfP9=show('52776f3c87933d5e8c4374aaadfd460f246c0a71','dashboard-main.js');
 perfP9=replaceOnce(perfP9,
  'function metricRange(){const a=scopedZips().map(d=>d[state.metric]).filter(Number.isFinite);return a.length?[Math.min(...a),Math.max(...a)]:[null,null]}',
  'function metricRange(scoped=scopedZips()){const a=scoped.map(d=>d[state.metric]).filter(Number.isFinite);return a.length?[Math.min(...a),Math.max(...a)]:[null,null]}');
 perfP9=replaceOnce(perfP9,
  "function shade(v){if(!Number.isFinite(v))return '#b8c2cc';const [mn,mx]=metricRange();",
  "function shade(v,range=metricRange()){if(!Number.isFinite(v))return '#b8c2cc';const [mn,mx]=range;");
 perfP9=replaceOnce(perfP9,
  'function drawZip(){if(!map)return;zipGroup.clearLayers();zipMarkers.clearLayers();DATA.forEach(d=>{',
  'function drawZip(){if(!map)return;const scoped=scopedZips(),visible=new Set(scoped),range=metricRange(scoped);zipGroup.clearLayers();zipMarkers.clearLayers();DATA.forEach(d=>{');
 perfP9=replaceOnce(perfP9,
  "(scopedZips().includes(d)?shade(d[state.metric]):'#d1d5db')",
  "(visible.has(d)?shade(d[state.metric],range):'#d1d5db')");
 perfP9=replaceOnce(perfP9,
  'fillOpacity:(state.withinHour||scopedZips().includes(d))?.72:.3',
  'fillOpacity:(state.withinHour||visible.has(d))?.72:.3');
 assert.equal(hash(show('667aa4666550641679ebd373c61082b2dcceb971','dashboard-main.js')),hash(perfP9),
  'Deployed P9 dashboard JS must still match five exact audited scope-cache substitutions');
 // P10: only the reviewed ZIP table redraw and event delegation changes.
 let perfP10=perfP9;
 perfP10=replaceOnce(perfP10,"el('metric').onchange=e=>{state.metric=e.target.value;drawZip();drawDetail();drawTable()}","el('metric').onchange=e=>{state.metric=e.target.value;drawZip();drawDetail()}");
 perfP10=replaceOnce(perfP10,"tableSort.key=k;drawTable()};el('ratingFilter').onchange","tableSort.key=k;drawTable()};el('compareTable').querySelector('tbody').onclick=e=>{const tr=e.target.closest('tr[data-z]');if(tr&&e.currentTarget.contains(tr))selectZip(tr.dataset.z)};el('ratingFilter').onchange");
 perfP10=replaceOnce(perfP10,"showSavedCommute();drawTable();if(typeof refreshHomeOffice","showSavedCommute();if(typeof refreshHomeOffice");
 perfP10=replaceOnce(perfP10,"function renderData(){showSavedCommute();","function renderData(selectionOnly=false){showSavedCommute();");
 perfP10=replaceOnce(perfP10,"el('k-income').textContent=money(d.income);drawDetail();drawTable()}","el('k-income').textContent=money(d.income);drawDetail();if(selectionOnly)updateTableSelection();else drawTable()}");
 perfP10=replaceOnce(perfP10,"renderSchoolZoneMapHint(null,null);renderData();drawZip();","renderSchoolZoneMapHint(null,null);renderData(true);drawZip();");
 perfP10=replaceOnce(perfP10,"let tableSort={key:null,dir:1};","let tableSort={key:null,dir:1},tableSelectedRow=null;");
 perfP10=replaceOnce(perfP10,"tbody.querySelectorAll('tr').forEach(tr=>tr.onclick=()=>selectZip(tr.dataset.z))}","tableSelectedRow=tbody.querySelector('tr.sel')}");
 perfP10=replaceOnce(perfP10,"state.times[d.z]=sec/60});drawTable();drawCommute();","state.times[d.z]=sec/60});drawCommute();");
 perfP10=replaceOnce(perfP10,'async function loadZipShapes(){',"\nfunction updateTableSelection(){const tbody=el('compareTable')?.querySelector('tbody');if(!tbody)return;const previous=tableSelectedRow&&tbody.contains(tableSelectedRow)?tableSelectedRow:tbody.querySelector('tr.sel');previous?.classList.remove('sel');const next=tbody.querySelector('tr[data-z=\"'+state.zip+'\"]');next?.classList.add('sel');tableSelectedRow=next||null}\nasync function loadZipShapes(){");
 const lastApprovedJs=show('c12ab9860057e5d59b6f0e52e486b392f083da8a','dashboard-main.js');
 const basemapFn=text=>text.slice(text.indexOf('function setBaseMap(choice, fallbackFrom=null){'),text.indexOf('async function loadRatings(){'));
 const approvedFn=basemapFn(lastApprovedJs),currentFn=basemapFn(js);
 assert.ok(approvedFn.startsWith('function setBaseMap')&&currentFn.startsWith('function setBaseMap'));
 // Review separately: only address-school decision, panel, school marker and list
 // code may differ from #319. All other executable bytes remain pinned.
 const priorLiberty=show('02e7a159c05ae6402aced4a8265dc0444cd8aada','dashboard-main.js');
 // Reviewed current-year GIS text candidate additions may touch only the
 // decision/priority card and existing list/map notices. Prove all other
 // executable bytes are unchanged versus the already merged baseline.
 const priorAddressRelease=show('7a6e90e0c443aea92995ad07654b09269c71a63e','dashboard-main.js');
 const replaceRegion=(candidate,baseline,start,end)=>{
  const i=candidate.indexOf(start),j=candidate.indexOf(end,i+start.length);
  const bi=baseline.indexOf(start),bj=baseline.indexOf(end,bi+start.length);
  assert.ok(i>0&&j>i&&bi>0&&bj>bi,'Scoped GIS candidate region present: '+start);
  return replaceOnce(candidate,candidate.slice(i,j),baseline.slice(bi,bj));
 };
 const referencePolicyBaseline=show('4ff3091379d983a8aa2cacc3ff031928f3e99ff1','dashboard-main.js');
 let reviewedReferenceJs=js;
 // UX-02: the only permitted out-of-region main change is the one-line
 // selection sync call. Revert it before comparing untouched runtime bytes.
 // Do not broaden the approved scope to unrelated map/bootstrap changes.
 reviewedReferenceJs=replaceOnce(reviewedReferenceJs,
  'function updateSelectedSchoolList(){\n syncAddressPrioritySchoolSelection();',
  'function updateSelectedSchoolList(){');
 // UX-02: precisely unapply the reviewed list scroll and filtered-clear
 // notifications before historical bootstrap hashing (no blanket whitelist).
 reviewedReferenceJs=replaceOnce(reviewedReferenceJs,
  "  // Grade/rating changes must clear address-first card selection as well.\n  updateSelectedSchoolList();\n",
  '');
 reviewedReferenceJs=replaceOnce(reviewedReferenceJs,
  "// Reveal map-selected schools within the list's own scrollport without\n// jumping the whole page away from the map, including on narrow screens.\nfunction revealSelectedSchoolInList(){\n const panel=el('schoolList');\n if(!panel||panel.scrollHeight<=panel.clientHeight+1)return;\n const selected=panel.querySelector?.('button.school.school-map-selected[data-sid]');\n if(!selected)return;\n const viewport=panel.getBoundingClientRect(),item=selected.getBoundingClientRect();\n if(item.top>=viewport.top&&item.bottom<=viewport.bottom)return;\n panel.scrollTop+=item.top-viewport.top-(viewport.height-item.height)/2;\n}\n",
  '');
 reviewedReferenceJs=replaceOnce(reviewedReferenceJs,
  " if(!fromList)revealSelectedSchoolInList();\n",
  '');
 // Scope the 2026-11-18 owner-approved historical GIS display change to five
 // exact fragments. The remaining main renderer must byte-match its PR parent.
 for(const [newFragment,oldFragment] of [
  [
    "showHistoric:true,showOldZones:true,",
    "showHistoric:true,showOldZones:false,"
  ],
  [
    " const sourceVintage=[...new Set((match.features||[]).map(f=>f.properties?.sourceVintage).filter(Boolean))].join(', ');\n const value={...status,officialUrl,officialKind,officialNote,match,sourceVintage};",
    " const value={...status,officialUrl,officialKind,officialNote,match};"
  ],
  [
    "const vintage=zone.sourceVintage?'<div class=\"source\" data-boundary-source-vintage>GIS 원본 연도: '+escape(zone.sourceVintage)+(s.district==='AISD'?' · GIS 갱신연도(최초 공개일 미확인)':'')+' · '+(zone.kind==='current'?'공식 학년도 확인':zone.kind==='finder'?'공식 Finder 연결 · 현행성 별도 확인':'과거 참고 경계 · 현재 배정 미인증')+'</div>':'';",
    ""
  ],
  [
    "</span></div>${vintage}<div class=\"muted\">",
    "</span></div><div class=\"muted\">"
  ],
  [
    "공식 GIS 참고 경계 · 원본 표기 '+escape(yrs)+(s.district==='AISD'?' · 갱신연도(최초 공개일 미확인)':'')+' · 현재 배정 미인증</b> · 주황색 점선",
    "과거 GIS 경계 '+escape(yrs)+' (현재 배정 보장 X)</b> · 주황색 점선"
  ]
])reviewedReferenceJs=replaceOnce(reviewedReferenceJs,newFragment,oldFragment);
 // Missing-rating reasons: the shared rating text says why a letter is absent.
 for(const [newFragment,oldFragment] of [
  ["function ratingText(r,campus=null){if(!r)return missingRatingInfo(campus,null,state.ratings?.length>0).label;","function ratingText(r){if(!r)return 'TEA 미연결';"],
  ["escape(ratingText(sRating,s))","escape(ratingText(sRating))"]
 ])reviewedReferenceJs=replaceOnce(reviewedReferenceJs,newFragment,oldFragment);
 // McKinney GIS estimate wording lives only in reviewed address-school/map/rail sections.
 // Reconcile those scoped segments against the protected pre-change source;
 // all other executable bytes remain byte-identical to historical baseline.
 reviewedReferenceJs=replaceRegion(reviewedReferenceJs,referencePolicyBaseline,
  'function drawHomeAssignmentMap(){','// Run only upon an explicit address selection');
 for(const [start,end] of [
  ['function addressSchoolView(){',' function drawSchools(){'],
  [' function drawSchools(){','function drawHomeAssignmentMap(){'],
  ['function drawList(){','function zoneNameKey('],
  ['function focusHomeAssignedSchools(){','// Cache per-ZIP geometries']
 ]) reviewedReferenceJs=replaceRegion(reviewedReferenceJs,referencePolicyBaseline,start,end);
 assert.equal(hash(reviewedReferenceJs),hash(referencePolicyBaseline),
  'Historical GIS default/year labels are the only changes outside the previously reviewed address-school regions');
 for(const [start,end] of [
  ['function addressSchoolView(){',' function drawSchools(){'],
  [' function drawSchools(){','function drawHomeAssignmentMap(){'],
  ['function drawList(){','function zoneNameKey('],
  ['function focusHomeAssignedSchools(){','// Cache per-ZIP geometries']
 ]) reviewedReferenceJs=replaceRegion(reviewedReferenceJs,priorAddressRelease,start,end);
 assert.equal(hash(reviewedReferenceJs),hash(priorAddressRelease),
  'GIS candidate change cannot affect the already reviewed Leaflet/bootstrap/TEA code');
 let normalizedAddressJs=reviewedReferenceJs;
 const helperStart=normalizedAddressJs.indexOf('/* An address is not a ZIP-school lookup.');
 const helperEnd=normalizedAddressJs.indexOf(' function drawSchools(){',helperStart);
 assert.ok(helperStart>0&&helperEnd>helperStart);
 assert.equal(normalizedAddressJs[helperStart-1],'\n','Expected exactly one scoped helper-introduction newline');
 normalizedAddressJs=replaceOnce(normalizedAddressJs,normalizedAddressJs.slice(helperStart-1,helperEnd),'');
 const section=(text,start,end)=>{
  const first=text.indexOf(start),last=text.indexOf(end,first+start.length);
  assert.ok(first>0&&last>first,'Address-school approved function boundary '+start);
  return text.slice(first,last);
 };
 for(const [start,end] of [
  [' function drawSchools(){','function drawHomeAssignmentMap(){'],
  ['function drawList(){','function zoneNameKey(']
 ]){
  normalizedAddressJs=replaceOnce(normalizedAddressJs,
   section(normalizedAddressJs,start,end),section(priorLiberty,start,end));
 }
 assert.equal(hash(normalizedAddressJs),hash(priorLiberty),
  'Only the explicitly scoped address-school helper/list/marker changes are allowed');
 let normalizedLibertyJs=replaceOnce(normalizedAddressJs,currentFn,approvedFn);
 normalizedLibertyJs=replaceOnce(normalizedLibertyJs,'boundarySeq=0,baseMapGeneration=0;','boundarySeq=0;');
 normalizedLibertyJs=replaceOnce(normalizedLibertyJs,
  'if(window.ResizeObserver)new ResizeObserver(()=>{const before=map.getSize(),after=syncMapSize();if(before.x!==after.x||before.y!==after.y)requestAnimationFrame(()=>{drawSchools();drawAreaLabels()})}).observe(map.getContainer());',
  'if(window.ResizeObserver)new ResizeObserver(()=>syncMapSize()).observe(map.getContainer());');
 normalizedLibertyJs=replaceOnce(normalizedLibertyJs,
  'setBaseMap(el(\'baseMap\')?.querySelector(\'option[value="liberty"]\')?\'liberty\':\'osm\');zipGroup=',
  'setBaseMap(\'osm\');zipGroup=');
 const providerDigest=crypto.createHash('sha1').update('blob '+Buffer.byteLength(js)+'\0').update(js,'utf8').digest('hex');
 // Only the two exact cumulative-grade branches may differ from the audited v8 JS.
 const gradeNormalizedJs=replaceOnce(js,
  " // Threshold shortcuts use official TEA letter grades, never numeric scores.\n if(filter==='B_PLUS')return ['A','B'].includes(record?.rating);\n if(filter==='C_PLUS')return ['A','B','C'].includes(record?.rating);\n",
  "");
 const gradeNormalizedDigest=crypto.createHash('sha1')
  .update('blob '+Buffer.byteLength(gradeNormalizedJs)+'\0').update(gradeNormalizedJs,'utf8').digest('hex');
 // T01: exact reviewed commute-generation patch; school/GIS/rendering code stays pinned.
 // tests/commute-operation-lifecycle.test.cjs exercises late replies in both entry points.
 assert.ok(hash(js)===hash(perfP10)||providerDigest==='55d348a36821f5dfdf26a02ef2f0cd6569cf45e7'||providerDigest==='46f9c72552fc53cf127c51956bbd674fe379dc0f'||providerDigest==='1379614d8fc672c11bf192d7350c3fba0020ecda'||providerDigest==='4e5b9e31e025d57d59cec477686ef6373f7fbc69'||gradeNormalizedDigest==='4e5b9e31e025d57d59cec477686ef6373f7fbc69'||hash(normalizedLibertyJs)===hash(lastApprovedJs),
  'Dashboard must match either exact P10 baseline or audited bounded-provider integration blob');
 const legacy=show('4f741596a5a594897791d3b931ef39b374bf304e','index.html');
 const start=legacy.indexOf("<script>\r\n'use strict'"),end=legacy.indexOf('</script>',start);
 assert.ok(start>40000&&end>start+70000);
 assert.equal(hash(oldJs),hash(legacy.slice(start+8,end)),
  'Original external bootstrap must match pre-extraction source');
 assert.ok(js.startsWith("\r\n'use strict';"));
 assert.ok(js.includes('const DATA=['));
 assert.ok(!js.includes('window.WestDFWIntegration'));
});
test('main index is byte-exact to newest approved CFB baseline, except home lookup cache version',()=>{
 const source=show('b7c330aab35f0183a234f057acb2ab1e35f38943','index.html');
 let expected=replaceOnce(source,'./home-lookup-v2.js?v=16','./home-lookup-v2.js?v=18');
 // Claude B mobile UX is an explicitly reviewed two-anchor extension of the
 // protected CFB index baseline. Every other byte must still match.
 const originalPrivacy=expected.match(/<div id="homePrivacy" class="source">([\s\S]*?)<\/div>/)?.[1];
 assert.ok(originalPrivacy&&originalPrivacy.includes('Collin CAD'),'Reviewed baseline privacy disclosure');
 const brief='자동완성·주소 검색은 Esri, 도로망 경로 계산은 OSRM에 전송됩니다. 필지 대조 시 집 핀 좌표가 Collin CAD에, Dallas 참고 GIS 조회 시 선택한 좌표가 Dallas ISD ArcGIS에, Irving 참고 GIS 조회 시 집 핀 좌표가 Irving ISD ArcGIS에 전송됩니다. Google Maps 링크는 위치·목적지를 Google에 전송합니다. 외부 서비스의 접속 기록 및 보존 기간은 이 사이트에서 통제하지 않습니다. 사적인 정보나 비밀번호를 입력하지 마세요.';
 expected=replaceOnce(expected,
  '<div id="homePrivacy" class="source">'+originalPrivacy+'</div>',
  '<div id="homePrivacy" class="source">'+brief+'</div><details id="homePrivacyDetails" class="home-privacy-disclosure"><summary>개인정보·외부 서비스 안내 자세히 보기</summary><div class="source">'+originalPrivacy+'</div></details>');
 expected=replaceOnce(expected,'<script src="./features/theme-toggle.js?v=2"></script>',
  '<link rel="stylesheet" href="./features/first-fold-ux.css?v=1"><script src="./features/theme-toggle.js?v=2"></script>');
 // AG06 reviewed CFB atlas and manual overlay, preserving mobile first-fold/privacy.
 expected=replaceOnce(expected,"img-src 'self' data: blob: https://unpkg.com",
  "img-src 'self' data: blob: https://resources.finalsite.net https://unpkg.com");
 expected=replaceOnce(expected,'<link rel="stylesheet" href="./features/cfb-official-inline.css?v=1">',
  '<link rel="stylesheet" href="./features/cfb-official-inline.css?v=2">\n<link rel="stylesheet" href="./features/cfb-approved-zone-atlas.css?v=1">');
 expected=replaceOnce(expected,'<script src="./features/cfb-official-bridge.js?v=1" defer></script></body></html>',
  '<script src="./features/cfb-official-bridge.js?v=3" defer></script><script src="./features/cfb-zone-overlay.js?v=1" defer></script><script src="./features/cfb-approved-zone-atlas.js?v=1" defer></script><script src="./features/cfb-district-jurisdiction.js?v=1" defer></script></body></html>');
 // Track A: retain the strict CFB atlas and bootstrap exact-byte baseline.
 expected=replaceOnce(expected,'<link rel="stylesheet" href="./features/first-fold-ux.css?v=1">',
  '<link rel="stylesheet" href="./features/first-fold-ux.css?v=1"><link rel="stylesheet" href="./features/school-reference-preview.css?v=1">');
 expected=replaceOnce(expected,'<script src="./features/conditional-school-release.js?v=1"></script>',
  '<script src="./features/conditional-school-release.js?v=1"></script>\n<script src="./features/school-reference-preview.js?v=5"></script>');
 // Performance release: the six adjacent CSS links are replaced, in-place,
 // by their exact ordered concatenation (separately checked in bundle QA).
 const oldCss=['theme-toggle.css','map-control-contrast.css','track-b-reference-warning.css',
  'commute/sourced-cost.css','first-fold-ux.css','school-reference-preview.css']
  .map(name=>'<link rel="stylesheet" href="./features/'+name+'?v=1">').join('');
 expected=replaceOnce(expected,oldCss,
  '<link rel="stylesheet" href="./features/first-render-ui.bundle.css?v=3">');
 // TEA Carrollton pilot: one same-origin, deferred analysis script, no inline JS,
 // no changes to school assignment, boundaries or other existing assets.
 expected=replaceOnce(expected,
  '<script src="./features/cfb-district-jurisdiction.js?v=1" defer></script></body></html>',
  '<script src="./features/cfb-district-jurisdiction.js?v=1" defer></script><script src="./features/carrollton-school-insights.js?v=4" defer></script><script src="./features/home-school-manual-bridge.js?v=1" defer></script></body></html>');
 // Exact, explicitly reviewed school campus/grade UI anchors only.
 expected=replaceOnce(expected,"<label>2026 TEA 학교 점수</label><select id=\"ratingFilter\"><option value=\"all\">전체 (점수 미확인 포함)</option><option value=\"rated\">점수 확인된 학교만</option></select>","<label for=\"ratingFilter\">2026 TEA 학교 등급</label><select id=\"ratingFilter\" aria-label=\"지도와 목록 학교 등급 필터\"><option value=\"all\">전체 학교 (등급 없는 학교 포함)</option><option value=\"A\">A등급만</option><option value=\"B\">B등급만</option><option value=\"C\">C등급만</option><option value=\"D\">D등급만</option><option value=\"F\">F등급만</option><option value=\"rated\">점수 확인된 학교만</option><option value=\"unrated\">미평가 (Not Rated)</option><option value=\"unlinked\">TEA 등급 미연결</option></select><div class=\"school-grade-quick\" id=\"schoolGradeQuick\" role=\"group\" aria-label=\"학교 등급 빠른 필터\"><button type=\"button\" data-grade=\"all\" class=\"active\" aria-pressed=\"true\">전체</button><button type=\"button\" data-grade=\"A\" aria-pressed=\"false\">A</button><button type=\"button\" data-grade=\"B\" aria-pressed=\"false\">B</button><button type=\"button\" data-grade=\"C\" aria-pressed=\"false\">C</button></div><div class=\"source\">TEA 2026 문자 등급 기준으로 학교 목록과 지도 마커를 함께 필터링합니다. 점수 숫자는 고려하지 않습니다. 등급 미연결과 공식 미평가는 구별합니다.</div>");
 expected=replaceOnce(expected,'<script src="./dashboard-main.js?v=4"></script>',
  '<script src="./dashboard-main.js?v=6"></script>');
 // Approved #259 only adds these exact styles and the zoom-aware script before the bootstrap.
 const approvedLabelStyle=".area-label{pointer-events:none}.area-label span{display:block;text-align:center;white-space:nowrap;background:rgba(255,255,255,.94);border:1px solid #8194ae;border-radius:6px;padding:3px 6px;color:#172d4a;font-size:11px;font-weight:750;line-height:1.15;box-shadow:0 1px 4px #1b355044}.area-label.selected span{background:#173b78;border-color:#fff;color:white}\n.area-label.city span{font-size:12px;font-weight:850;padding:5px 9px;border-radius:8px;border-color:#59779b;box-shadow:0 2px 7px #1b355044}\n.area-label.region span{font-size:11px;font-weight:750;padding:4px 7px}\n.area-label.zip span{font-size:10px;font-weight:720;padding:3px 6px}\nhtml[data-theme=\"dark\"] .area-label:not(.selected) span{background:rgba(17,32,50,.96);color:#eaf2ff;border-color:#67819d;box-shadow:0 2px 7px #0008}\nhtml[data-theme=\"dark\"] .area-label.selected span{background:#2d5592;border-color:#b6d7ff;color:white}\r\n";
 const previousLabelStyle=".area-label{pointer-events:none}.area-label span{display:block;text-align:center;white-space:nowrap;background:rgba(255,255,255,.94);border:1px solid #8194ae;border-radius:6px;padding:3px 6px;color:#172d4a;font-size:11px;font-weight:750;line-height:1.15;box-shadow:0 1px 4px #1b355044}.area-label.selected span{background:#173b78;border-color:#fff;color:white}\r\n";
 const approvedLabelScript="<script src=\"./features/map/area-label-hierarchy.js?v=1\"></script><script src=\"./dashboard-main.js?v=6\"></script>";
 assert.equal(html.split(approvedLabelStyle).length,2,'Exact zoom label style added once');
 // 'html' was already normalized to the approved pre-crosscheck
 // v27/v1 cache pins at the top of this test. Keep one canonical reversal.
 const providerNormalizedHtml=replaceOnce(html,'<script src="./features/commute/provider-requests.js?v=1"></script>','');
 assert.equal(providerNormalizedHtml.split(approvedLabelScript).length,2,'Exact zoom label runtime added once');
 // The workplace release changes exactly four reviewed HTML anchors; do
 // not accept arbitrary diff or regenerate hashes from untrusted actual HTML.
 const reviewedMainHtml=show('76c891ff7514d5eb56f3bc10e6cc577267c75b55','index.html');
 let approvedHtml=reviewedMainHtml;
 approvedHtml=replaceOnce(approvedHtml,'./features/dashboard-extras.css?v=3',
  './features/dashboard-extras.css?v=4');
 approvedHtml=replaceOnce(approvedHtml,'./texas-address-suggest.js?v=1',
  './texas-address-suggest.js?v=2');
 approvedHtml=replaceOnce(approvedHtml,
  '<script src="./home-lookup-v2.js?v=18"></script><script src="./allen-lookup.js?v=5"></script>',
  '<script src="./home-lookup-v2.js?v=18"></script><script src="./features/commute/workplace-destinations.js?v=1"></script><script src="./allen-lookup.js?v=5"></script>');
 const priorPrivacy='<p id="destinationPrivacy" class="source" role="note">목적지 검색을 누르면 입력한 목적지가 OpenStreetMap Nominatim으로, 경로 계산 시 출발지·목적지 좌표가 OSRM으로 전송됩니다. 실제 주거지나 기밀 주소 대신 공개된 사업장·대표 위치를 사용하세요. 이 사이트는 입력값을 자체 서버에 영구 저장하도록 구성되지 않았으나, 외부 서비스의 로그 보존·삭제는 보장할 수 없습니다.</p>';
 const approvedPrivacy='<p id="destinationPrivacy" class="source" role="note">목적지 자동완성 중 입력한 일부 주소는 Esri로, 경로 계산을 누르면 목적지 전체 주소가 OpenStreetMap Nominatim으로, 출발지·목적지 좌표가 OSRM으로 전송됩니다. 실제 주거지나 기밀 주소 대신 공개된 사업장·대표 위치를 사용하세요. 직장 등록을 누르면 이름·주소가 이 브라우저 로컬 저장소에만 저장되며 공개 저장소나 서버에는 저장되지 않습니다. 외부 서비스의 로그 보존·삭제는 보장할 수 없습니다.</p>';
 approvedHtml=replaceOnce(approvedHtml,priorPrivacy,approvedPrivacy);
 // Separately reviewed #256 PEIMS addon: only two same-origin assets may be
 // inserted; entire production HTML must match this exact immutable allowlist.
 approvedHtml=replaceOnce(approvedHtml,'</head><body>',
  '<link rel="stylesheet" href="./features/tea-peims-public-share-addon.css?v=2">\n</head><body>');
 approvedHtml=replaceOnce(approvedHtml,
  '<script src="./features/home-school-manual-bridge.js?v=1" defer></script></body></html>',
  '<script src="./features/home-school-manual-bridge.js?v=1" defer></script><script src="./features/tea-peims-public-share-addon.js?v=2" defer></script></body></html>');
 // #272 allows exactly one audited same-origin school-subject note asset.
 // All previously reviewed HTML and production security hash checks remain pinned.
 approvedHtml=replaceOnce(approvedHtml,
  '<script src="./features/tea-peims-public-share-addon.js?v=2" defer></script></body></html>',
  '<script src="./features/tea-peims-public-share-addon.js?v=2" defer></script><script src="./features/tea-allen-mckinney-subject-notes.js?v=1" defer></script></body></html>');
 // CMS nearby reference is a separately reviewed option: exactly two asset
 // version bumps are allowed, with the existing immutable HTML baseline intact.
 approvedHtml=replaceOnce(approvedHtml,'./features/healthcare/map-layer.js?v=1',
  './features/healthcare/map-layer.js?v=2');
 approvedHtml=replaceOnce(approvedHtml,'./features/dashboard-extras.js?v=1',
  './features/dashboard-extras.js?v=2');
 // Independently sourced TexasWorks physical-campuses explanation: cache-bust
 // only the existing collapsed, lazily loaded coverage JS module.
 approvedHtml=replaceOnce(approvedHtml,'./features/dfw-school-coverage-panel.js?v=1',
  './features/dfw-school-coverage-panel.js?v=7');
 // Source-only CFB 2025-26 conflict disclosure; still no auto-assignment.
 approvedHtml=replaceOnce(approvedHtml,'./features/cfb-approved-zone-atlas.js?v=1',
  './features/cfb-approved-zone-atlas.js?v=2');
 // #304: compact the always-visible privacy headlines but preserve complete,
 // unchanged previous disclosures under separately collapsed details.
 const briefHome="주소 검색은 Esri, 도로망 경로는 OSRM에 전송됩니다. 필지 대조는 Collin CAD, Dallas·Irving 참고 GIS는 집 핀 좌표를 해당 교육청 ArcGIS에 전송합니다. Google Maps 링크도 위치·목적지를 전송합니다. 외부 서비스의 접속 기록 및 보존 기간은 통제할 수 없습니다. 사적인 정보나 비밀번호를 입력하지 마세요.";
 const briefDestination="직장 주소는 Esri·Nominatim, 이동 좌표는 OSRM으로 외부 전송될 수 있습니다. 공개된 사업장만 입력하세요. 외부 서비스의 로그 보존은 통제할 수 없습니다. 등록한 직장은 이 브라우저에만 저장됩니다.";
 approvedHtml=replaceOnce(approvedHtml,
  '<div id="homePrivacy" class="source">'+brief+'</div>',
  '<div id="homePrivacy" class="source">'+briefHome+'</div>');
 const destOriginal=approvedPrivacy.slice(approvedPrivacy.indexOf('>')+1,-4);
 assert.ok(destOriginal&&destOriginal.includes('Nominatim'));
 approvedHtml=replaceOnce(approvedHtml,approvedPrivacy,
  '<p id="destinationPrivacy" class="source" role="note">'+briefDestination+'</p>'+ 
  '<details id="destinationPrivacyDetails" class="home-privacy-disclosure" data-footnotes-keep>'+ 
  '<summary>외부 서비스·직장정보 개인정보 상세</summary><p class="source">'+destOriginal+'</p></details>');
 assert.ok(html.includes('id="homePrivacyDetails"')&&html.includes('id="destinationPrivacyDetails"'));
 // #298: the only new inline style is a compact footnote presentation block.
 // Normalize only that named block and the single same-origin script before
 // comparing the rest of production HTML to the immutable reviewed baseline.
 // Approved #302 Map-First/Redfin rollout: subtract ONLY the exact new,
 // first-party CSS/JS tags. This retains byte-exact review of the entire
 // pre-existing school/GIS/address HTML, while disallowing unrelated drift.
 const rentCss=fs.readFileSync(path.join(root,'features/dfw-rent-map-uat.css'),'utf8');
 const areaCss=fs.readFileSync(path.join(root,'features/dfw-area-explorer-uat.css'),'utf8');
 const gitBlobSha=value=>crypto.createHash('sha1')
  .update('blob '+Buffer.byteLength(value)).update(Buffer.from([0])).update(value,'utf8').digest('hex');
 assert.equal(gitBlobSha(rentCss),'5a4501eb78cec8d31f62235bb1ad89c44a7cc0d4','Approved rental CSS changed without review');
 assert.equal(gitBlobSha(areaCss),'165d23e4a2d6eee84391737b25608b235ac3dd5e','Approved region-explorer CSS changed without review');
 const releaseCss='\n/* Approved Map-First/Redfin production styles, reviewed UAT CSS kept as source. */\n'+
  rentCss+'\n'+areaCss+'\n/* End approved Map-First/Redfin production styles. */\n';
 const releaseFooter="<script src=\"./features/compact-footnotes.js?v=2\"></script><script src=\"./features/dfw-rent-map-uat-core.js?v=3\"></script>\n<script src=\"./features/dfw-rent-map-uat.js?v=4\" defer></script>\n<script src=\"./features/dfw-area-explorer-uat-core.js?v=1\"></script>\n<script src=\"./features/dfw-area-explorer-uat.js?v=2\" defer></script>\n</body></html>";
 // #SchoolGradeThreshold: undo only the four reviewed school-grade UI anchors
 // before the immutable production HTML comparison; preserve all other bytes.
 let normalizedSchoolHtml=providerNormalizedHtml;
 normalizedSchoolHtml=replaceOnce(normalizedSchoolHtml,"<div class=\"school-grade-quick\" id=\"schoolGradeQuick\" role=\"group\" aria-label=\"학교 최소 등급 빠른 필터\"><button type=\"button\" data-grade=\"all\" class=\"active\" aria-pressed=\"true\">전체</button><button type=\"button\" data-grade=\"A\" aria-pressed=\"false\">A 이상</button><button type=\"button\" data-grade=\"B_PLUS\" aria-pressed=\"false\">B 이상 (A+B)</button><button type=\"button\" data-grade=\"C_PLUS\" aria-pressed=\"false\">C 이상 (A+B+C)</button></div>","<div class=\"school-grade-quick\" id=\"schoolGradeQuick\" role=\"group\" aria-label=\"학교 등급 빠른 필터\"><button type=\"button\" data-grade=\"all\" class=\"active\" aria-pressed=\"true\">전체</button><button type=\"button\" data-grade=\"A\" aria-pressed=\"false\">A</button><button type=\"button\" data-grade=\"B\" aria-pressed=\"false\">B</button><button type=\"button\" data-grade=\"C\" aria-pressed=\"false\">C</button></div>");
 normalizedSchoolHtml=replaceOnce(normalizedSchoolHtml,
  '<option value="F">F등급만</option><option value="B_PLUS">B등급 이상 (A+B)</option><option value="C_PLUS">C등급 이상 (A+B+C)</option><option value="rated">',
  '<option value="F">F등급만</option><option value="rated">');
 normalizedSchoolHtml=replaceOnce(normalizedSchoolHtml,"위 드롭다운에서는 개별 등급을, 빠른 버튼에서는 해당 등급 이상을 선택합니다. 학교 목록과 지도 마커에 동시에 반영되며, 미평가와 등급 미연결 학교는 이상 등급 필터에서 제외됩니다.","TEA 2026 문자 등급 기준으로 학교 목록과 지도 마커를 함께 필터링합니다. 점수 숫자는 고려하지 않습니다. 등급 미연결과 공식 미평가는 구별합니다.");
 const normalizedReleaseHtml=replaceOnce(replaceOnce(normalizedSchoolHtml,releaseCss,''),
  releaseFooter,'<script src="./features/compact-footnotes.js?v=2"></script></body></html>');
 const compactMarker='\n/* Compact links preserve all source content in the shared, collapsed footer. */';
 const compactStart=normalizedReleaseHtml.indexOf(compactMarker);
 const compactEnd=normalizedReleaseHtml.indexOf('</style>',compactStart);
 assert.ok(compactStart>0&&compactEnd>compactStart&&compactEnd-compactStart<4000,
  'Expected one narrowly scoped compact footnote CSS block');
 const compactCss=normalizedReleaseHtml.slice(compactStart,compactEnd);
 assert.ok(compactCss.includes('.footnote-original-hidden { display: none !important; }'));
 assert.ok(compactCss.includes('html[data-theme="dark"] .footnote-ref'));
 assert.equal(html.split('features/compact-footnotes.js?v=2').length,2);
 const withoutCompactStyle=normalizedReleaseHtml.slice(0,compactStart)+normalizedReleaseHtml.slice(compactEnd);
 const withoutCompactFootnotes=replaceOnce(withoutCompactStyle,
  '<script src="./features/compact-footnotes.js?v=2"></script></body></html>',
  '</body></html>');
 const restoredApprovedCache=replaceOnce(withoutCompactFootnotes,
  './features/dfw-school-coverage-panel.js?v=2',
  './features/dfw-school-coverage-panel.js?v=7');
 assert.equal(hash(restoredApprovedCache),hash(approvedHtml),
  'Unreviewed HTML drift beyond the documented compact-footnote additions');
 // Strip only previously released #262 zoom label additions from the
 // immutable baseline; the existing #258 content SHA remains enforced.
 const integrityHtml=reviewedMainHtml.replace(approvedLabelStyle,previousLabelStyle)
  .replace(approvedLabelScript,"<script src=\"./dashboard-main.js?v=6\"></script>");
 const actualHtmlHash=hash(integrityHtml.replace(/\r\n/g,'\n'));
 const baselineHtmlHash=hash(expected.replace(/\r\n/g,'\n'));
 // Exact-byte allowlist for approved #258 collapsible-only markup.
 if(actualHtmlHash!==baselineHtmlHash){
  assert.equal(actualHtmlHash,'92088ddba05a55e9c4044490b045012592c0d7c3e4aee3b19f4e631d5ca7b602',
   'Unreviewed HTML drift beyond approved collapsed supplementary source panels');
  assert.match(html,/<details id="auxiliaryDataDetails"[^>]*><summary><strong>지도 상세 정보·출처<\/strong><\/summary>/);
  assert.match(html,/<details id="schoolDataDetails"[^>]*><summary><strong>학교 배정구역 상세·출처<\/strong><\/summary>/);
  assert.equal((html.match(/id="auxiliaryDataDetails"/g)||[]).length,1);
  assert.equal((html.match(/id="schoolDataDetails"/g)||[]).length,1);
  assert.ok(html.indexOf('id="auxiliaryDataDetails"')<html.indexOf('id="phase2HazardPanel"'));
  assert.ok(html.indexOf('id="schoolDataDetails"')<html.indexOf('id="cfbOfficialRezoningReference"'));
 }

 const originalPanel=show('b7c330aab35f0183a234f057acb2ab1e35f38943','index.html')
  .match(/<section class="panel cfb-inline-panel" id="cfbOfficialFinderPanel"[\s\S]*?<\/section>/)?.[0];
 const actualPanel=html.match(/<section class="panel cfb-inline-panel" id="cfbOfficialFinderPanel"[\s\S]*?<\/section>/)?.[0];
 assert.ok(originalPanel&&actualPanel,'Merged CFB Finder is retained');
 assert.equal(hash(actualPanel),hash(originalPanel),'Existing CFB official Finder panel untouched');
 assert.equal(providerNormalizedHtml.split(external).length,2,'Reviewed zoom-label/main boot pair stays intact after stripping the single audited provider guard');
 const policy='./features/conditional-school-release.js?v=1';
 assert.equal(html.split(policy).length,2);
 assert.ok(html.indexOf('./school-zone-ui.js?v=1')<html.indexOf(policy));
 assert.ok(html.indexOf(policy)<html.indexOf('./home-lookup-v2.js?v=18'));
});
test('strict script CSP preserved exactly and personal office artifacts absent',()=>{
 const allowed=oldCsp.replace('https://geocode.arcgis.com https://nominatim.openstreetmap.org',
  'https://geocode.arcgis.com https://iisd1.maps.arcgis.com https://services.arcgis.com https://nominatim.openstreetmap.org');
 const atlasCsp=allowed.replace("frame-src 'none'","frame-src https://app.guidek12.com")
  .replace("img-src 'self' data: blob: https://unpkg.com","img-src 'self' data: blob: https://resources.finalsite.net https://unpkg.com");
 assert.equal(newCsp,atlasCsp,'CFB Finder and publisher image allowlist only, all mobile protections retained');
 for(const part of ["script-src-attr 'none'","object-src 'none'","base-uri 'self'","form-action 'self'"])
  assert.ok(newCsp.includes(part));
 assert.ok(newCsp.includes("script-src 'self' https://unpkg.com;"));
 assert.doesNotMatch(newCsp,/unsafe-eval|'sha256-/);
 const all=html+'\n'+js;
 assert.doesNotMatch(all,/\bJPM|jpm-/i);
 assert.equal(containsRetiredWorkplaceAddress(all),false);
 assert.equal(containsRetiredWorkplaceAddress(old+oldJs),true,'hash detector must still recognize the retired baseline value');
 assert.match(html,/<input id="destination" value=""/);
 assert.ok(html.includes('id="oneHourOverlay" hidden disabled'));
 assert.ok(js.includes("TxBoundedJson.requestJson('./dfw-outside-public.json'"));
 assert.ok(!js.includes('fetch(\'./jpm-'));
});
test('HTML has external executable scripts only and no inline handlers',()=>{
 const scripts=[...html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)];
 assert.ok(scripts.length>20);
 assert.equal(scripts.filter(s=>!/\bsrc\s*=/.test(s[1])&&s[2].trim()).length,0);
 assert.doesNotMatch(html,/\s(?:onclick|onload|onerror|onchange|onsubmit)\s*=/i);
});
test('all school, region and risk modules preserved exactly once',()=>{
 for(const name of ['features/west-dfw/attach.js','features/area-assessment.js',
 'features/resilience/winter-map.js','school-boundary-match.js','home-lookup-v2.js',
 'features/dfw-school-coverage-panel.js','irving-official-spatial.js','dallas-attendance-live.js']){
  assert.equal(html.split(name).length,2,name);
 }
});
