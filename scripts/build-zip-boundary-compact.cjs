#!/usr/bin/env node
'use strict';
// Lossless, dependency-free re-encoding of dfw-zcta-boundaries.geojson for the
// first page load. --check fails when the output no longer matches its source.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {FORMAT,decode}=require('../features/map/zip-boundary-codec.js');
const ROOT=path.resolve(__dirname,'..');
const SOURCE='dfw-zcta-boundaries.geojson';
const OUTPUT='data/dfw-zcta-boundaries.compact.json';
const SCALE=1e5;

// Inverse of readSteps in the codec.
function writeStep(step){
 let value=step<0?-2*step-1:2*step,text='';
 for(;value>=32;value>>=5)text+=String.fromCharCode(63+(32|value&31));
 return text+String.fromCharCode(63+value);
}

function encode(collection){
 const zips=collection.features.map(f=>({zip:f.properties.ZCTA5CE20,multi:f.geometry.type==='MultiPolygon',
  polygons:f.geometry.type==='MultiPolygon'?f.geometry.coordinates:[f.geometry.coordinates]}));
 const rings=zips.flatMap(z=>z.polygons.flat());
 // Split lines where they start or where more than two lines meet.
 const neighbors=new Map(),nodes=new Set();
 const link=(a,b)=>{if(!neighbors.has(a))neighbors.set(a,new Set());neighbors.get(a).add(b)};
 for(const ring of rings){
  nodes.add(String(ring[0]));
  for(let i=1;i<ring.length;i++){
   const a=String(ring[i-1]),b=String(ring[i]);
   link(a,b);link(b,a);
  }
 }
 for(const [point,near] of neighbors)if(near.size!==2)nodes.add(point);
 const lengths=[],known=new Map();
 let x='',y='',lastX=0,lastY=0;
 const reference=points=>{
  const key=points.join(' '),reversed=points.slice().reverse().join(' ');
  if(known.has(key))return known.get(key);
  if(known.has(reversed))return ~known.get(reversed);
  for(const point of points){
   const nextX=Math.round(point[0]*SCALE),nextY=Math.round(point[1]*SCALE);
   x+=writeStep(nextX-lastX);y+=writeStep(nextY-lastY);
   lastX=nextX;lastY=nextY;
  }
  known.set(key,lengths.push(points.length)-1);
  return lengths.length-1;
 };
 const encodeRing=ring=>{
  const refs=[];
  let start=0;
  for(let i=1;i<ring.length;i++)if(i===ring.length-1||nodes.has(String(ring[i]))){
   refs.push(reference(ring.slice(start,i+1)));start=i;
  }
  return refs;
 };
 const lines=zips.map(z=>{
  const polygons=z.polygons.map(p=>p.map(encodeRing));
  return z.multi?[z.zip,polygons,1]:[z.zip,polygons];
 });
 return {format:FORMAT,source:SOURCE,scale:SCALE,zips:lines,lengths,x,y};
}
function render(){
 const source=JSON.parse(fs.readFileSync(path.join(ROOT,SOURCE),'utf8'));
 const compact=encode(source);
 assert.deepEqual(decode(compact),source,'Compact ZIP boundaries must decode to the exact source');
 return JSON.stringify(compact)+'\n';
}
function run(){
 const out=path.join(ROOT,OUTPUT),text=render();
 if(process.argv.includes('--check'))
  assert.ok(fs.existsSync(out)&&fs.readFileSync(out,'utf8')===text,'Stale '+OUTPUT+': run node scripts/build-zip-boundary-compact.cjs');
 else fs.writeFileSync(out,text);
 console.log(OUTPUT+': '+Buffer.byteLength(text)+' bytes, identical to '+SOURCE+' after decoding');
}
if(require.main===module)run();
module.exports={SOURCE,OUTPUT,encode,render};
