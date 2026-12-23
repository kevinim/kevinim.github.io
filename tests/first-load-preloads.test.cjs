'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const codec=require('../features/map/zip-boundary-codec.js');
const boundaries=require('../scripts/build-zip-boundary-compact.cjs');
const preloads=require('../scripts/build-first-load-preloads.cjs');
const {context,response,flush}=require('./helpers/bounded-context.cjs');
const root=path.resolve(__dirname,'..');
const read=file=>fs.readFileSync(path.join(root,file),'utf8');
const html=read('index.html');

test('compact ZIP boundaries are current and decode to the exact original coordinates',()=>{
 assert.equal(read(boundaries.OUTPUT),boundaries.render());
 assert.deepEqual(codec.decode(JSON.parse(read(boundaries.OUTPUT))),JSON.parse(read(boundaries.SOURCE)));
 assert.equal('./'+boundaries.OUTPUT,codec.FILE);
});
test('damaged compact ZIP boundaries are rejected instead of drawn',()=>{
 const good=JSON.parse(read(boundaries.OUTPUT));
 for(const bad of [null,{},{...good,format:'other'},{...good,zips:[]},{...good,x:good.x.slice(0,-1)},
  {...good,lengths:good.lengths.slice(1)},{...good,zips:[['75001',[[[good.lengths.length]]]]]}])
  assert.throws(()=>codec.decode(bad));
});
test('a failed compact file falls back to the original GeoJSON',async()=>{
 const urls=[],h=context(async url=>{urls.push(url);return response({type:'FeatureCollection',features:[]})});
 h.ctx.window.TxZipBoundaries={load:async()=>null};
 h.run('drawZip=()=>{};');
 await h.ctx.loadZipShapes();await flush();
 assert.ok(urls.includes('./dfw-zcta-boundaries.geojson'));
});
test('every body script has one preload with the same URL, CORS mode and integrity',()=>{
 assert.equal(html,preloads.render(html),'run node scripts/build-first-load-preloads.cjs');
 const scripts=[...html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)].map(m=>m[1]).slice(1);
 const hints=[...html.matchAll(/<link rel="preload" href="([^"]+)" as="script"/g)].map(m=>m[1]);
 assert.deepEqual(hints,scripts);
 assert.match(html,/<link rel="preload" href="https:\/\/unpkg\.com\/leaflet@1\.9\.4\/dist\/leaflet\.js" as="script" crossorigin integrity="sha256-/);
});
test('preloaded data is what the start-up code requests with the default cache',()=>{
 const source=read('dashboard-main.js')+read('features/map/zip-boundary-codec.js');
 for(const url of preloads.DATA){
  assert.ok(fs.existsSync(path.join(root,url)),url);
  assert.ok(source.includes(`'${url}'`),url);
 }
 assert.ok(read('features/denton-campus-marker-info.js').includes("fetch('./nces-locations-2024.json',{cache:'default'})"),
  'The second reader reuses the first download');
});
