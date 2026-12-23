#!/usr/bin/env node
'use strict';
/* Recompute the counted part ("tea") of data/isd-compare-2026.json from the
 * TEA files already in this repository. The "facts" part is reviewed by hand
 * and never touched here. No network access.
 *   node scripts/build-isd-compare.cjs          rewrite
 *   node scripts/build-isd-compare.cjs --check  fail if the file is stale */
const fs=require('node:fs'),path=require('node:path');
const ROOT=path.resolve(__dirname,'..'),OUT='data/isd-compare-2026.json';
const {RETIRED_CAMPUSES_2026}=require('../school-lifecycle.js');
const read=file=>JSON.parse(fs.readFileSync(path.join(ROOT,file),'utf8'));
// Early-childhood centers have no K–5 classes (Mill Street, 061902144, became one in 2026-27); the others are not schools a
// family is zoned to (juvenile justice, residential and credit-recovery).
const NOT_ELEMENTARY=new Set(['043901201','043907125','043912165','043905135','061902141','061902144']);
const NOT_ZONED=new Set(['043901003','043907005','043907006','043907197','043912002','043905003','061902005','061902007']);
const LEVELS=['elementary','middle','high'];
const GRADES=['A','B','C','D','F'];
function level(id){
 if(NOT_ELEMENTARY.has(id)||NOT_ZONED.has(id))return null;
 const n=Number(id.slice(6));
 return n<41?'high':n<101?'middle':'elementary';
}
function median(values){
 if(!values.length)return null;
 const v=[...values].sort((a,b)=>a-b),m=v.length>>1;
 return v.length%2?v[m]:(v[m-1]+v[m])/2;
}
function derive(code,sources){
 const retired=new Set(RETIRED_CAMPUSES_2026.map(x=>x.id).filter(Boolean));
 const all=sources.ratings.filter(x=>x.id.startsWith(code));
 const tea={levels:{},retiredExcluded:all.filter(x=>retired.has(x.id)).length};
 const active=all.filter(x=>!retired.has(x.id));
 for(const name of LEVELS){
  const rows=active.filter(x=>level(x.id)===name),scores=rows.map(x=>x.score).filter(Number.isFinite);
  tea.levels[name]={
   campuses:rows.length,
   grades:Object.fromEntries(GRADES.map(g=>[g,rows.filter(x=>x.rating===g).length])),
   notRated:rows.filter(x=>!GRADES.includes(x.rating)).length,
   score:scores.length?{min:Math.min(...scores),median:median(scores),max:Math.max(...scores)}:null
  };
 }
 const elementary=active.filter(x=>level(x.id)==='elementary');
 tea.elementaryMeets={};
 for(const subject of ['reading','math']){
  const values=elementary.map(x=>sources.staar[x.id]?.[subject])
   .filter(x=>x?.status==='reported').map(x=>x.value);
  tea.elementaryMeets[subject]={reported:values.length,min:values.length?Math.min(...values):null,
   median:median(values),max:values.length?Math.max(...values):null};
 }
 const cities={};
 for(const x of active.filter(x=>level(x.id))){
  const city=/,\s*([A-Z .]+),\s*TX/i.exec(sources.addresses.get(x.id)||'')?.[1];
  const key=city?city.trim().toLowerCase().replace(/\b[a-z]/g,c=>c.toUpperCase()).replace(/^Mckinney$/,'McKinney'):'';
  cities[key]=(cities[key]||0)+1;
 }
 tea.addressUnknown=cities['']||0;delete cities[''];
 tea.campusCities=Object.entries(cities).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]))
  .map(([city,campuses])=>({city,campuses}));
 return tea;
}
function build(){
 const current=read(OUT);
 const sources={ratings:read('tea-ratings-2026.json').data,
  staar:read('data/tea-staar-meets-2026-verified-batch.json').campuses,
  addresses:new Map(read('nces-locations-2024.json').data.map(x=>[x.id,x.address]))};
 return {...current,districts:current.districts.map(d=>({...d,tea:derive(d.code,sources)}))};
}
if(require.main===module){
 const next=JSON.stringify(build(),null,1)+'\n',file=path.join(ROOT,OUT);
 if(process.argv.includes('--check')){
  if(fs.readFileSync(file,'utf8')!==next){console.error(OUT+' is stale; run node scripts/build-isd-compare.cjs');process.exit(1)}
  console.log(OUT+' matches the TEA files');
 }else fs.writeFileSync(file,next);
}
module.exports={build,level};
