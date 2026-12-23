#!/usr/bin/env node
'use strict';
// Chromium stops looking ahead for scripts once a page sets its CSP in a <meta>
// tag, so index.html fetched about 75 scripts one after another. These hints
// start them together. They do not execute anything: script tags, their order
// and the CSP stay as they are. Rerun after changing any script tag or version:
// node scripts/build-first-load-preloads.cjs   (--check only verifies)
const fs=require('node:fs');
const path=require('node:path');
const PAGE=path.resolve(__dirname,'..','index.html');
const START='<!-- first-load preloads: scripts/build-first-load-preloads.cjs -->';
const END='<!-- /first-load preloads -->\n';
// Data that the start-up code always requests with fetch(url,{cache:'default'}).
const DATA=Object.freeze(['./dfw-demographics.json','./dfw-outside-public.json',
 './data/dfw-zcta-boundaries.compact.json','./schools.json','./tea-ratings-2026.json','./nces-locations-2024.json']);

function strip(html){
 const start=html.indexOf(START);
 if(start<0)return html;
 const end=html.indexOf(END,start);
 if(end<0||html.indexOf(START,start+1)>=0)throw Error('Broken first-load preload block');
 return html.slice(0,start)+html.slice(end+END.length);
}
function render(html){
 const page=strip(html),body=page.indexOf('<body');
 const tags=[...page.matchAll(/<script\b[^>]*\bsrc="([^"]+)"[^>]*>/g)].filter(m=>m.index>body);
 if(body<0||!tags.length)throw Error('index.html body scripts not found');
 const links=[...DATA.map(url=>`<link rel="preload" href="${url}" as="fetch" crossorigin>`),
  ...tags.map(([tag,url])=>{
   // Integrity and CORS mode must match the script tag or the file downloads twice.
   const integrity=tag.match(/\bintegrity="[^"]+"/)?.[0];
   return `<link rel="preload" href="${url}" as="script"${/\bcrossorigin\b/.test(tag)?' crossorigin':''}${integrity?' '+integrity:''}>`;
  })];
 const at=tags[0].index;
 return page.slice(0,at)+START+links.join('')+END+page.slice(at);
}
function run(){
 const actual=fs.readFileSync(PAGE,'utf8'),expected=render(actual);
 if(process.argv.includes('--check')){
  if(actual!==expected)throw Error('Stale preload list: run node scripts/build-first-load-preloads.cjs');
 }else if(actual!==expected)fs.writeFileSync(PAGE,expected);
 console.log('First-load preloads '+(process.argv.includes('--check')?'verified':'written'));
}
if(require.main===module)try{run()}catch(e){console.error(e.message);process.exitCode=1}
module.exports={DATA,strip,render};
