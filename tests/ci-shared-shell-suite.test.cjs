'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {suite,plan,shardOf}=require('../scripts/ci/run-shared-shell-suite.cjs');

const root=path.resolve(__dirname,'..');
const directory=path.join(root,'.github/workflows');
const SELF='shared-shell-qa.yml';
const workflows=new Map(fs.readdirSync(directory).filter(n=>n.endsWith('.yml'))
 .map(name=>[name,fs.readFileSync(path.join(directory,name),'utf8')]));

function prPaths(source){
 const block=/^  pull_request:.*\n((?:(?:    .*|\s*#.*|\s*)\n)*)/m.exec(source);
 if(!block)return [];
 const lines=block[1].split('\n');
 const start=lines.findIndex(l=>/^    paths:/.test(l));
 if(start<0)return [];
 if(lines[start].includes('['))return [...lines[start].matchAll(/'([^']+)'/g)].map(m=>m[1]);
 const out=[];
 for(const line of lines.slice(start+1)){
  if(/^    \w/.test(line))break;
  const m=/^      - ['"]?([^'"]+?)['"]?\s*$/.exec(line);
  if(m)out.push(m[1]);
 }
 return out;
}
function matches(pattern,file){
 const re=pattern.replace(/[.+^${}()|[\]\\]/g,'\\$&').replaceAll('**','\0').replaceAll('*','[^/]*').replaceAll('\0','.*');
 return new RegExp('^'+re+'$').test(file);
}
// GitHub evaluates path patterns in order; a later "!" pattern excludes the file again.
const triggers=(paths,file)=>paths.reduce((on,p)=>p.startsWith('!')?(on&&!matches(p.slice(1),file)):(on||matches(p,file)),false);

test('a shared file starts the consolidated suite and only the documented exceptions',()=>{
 for(const file of suite.sharedPaths){
  assert.ok(fs.existsSync(path.join(root,file)),'stale shared path '+file);
  assert.ok(triggers(prPaths(workflows.get(SELF)),file),'suite does not run for '+file);
  for(const [name,source] of workflows){
   if(name===SELF||suite.retainedOwnTrigger[name])continue;
   assert.ok(!triggers(prPaths(source),file),
    name+' lists shared file '+file+'; add its checks to scripts/ci/shared-shell-suite.json instead');
  }
 }
});

test('the suite runs every check of the workflows it replaced for shared files',()=>{
 const executed=[...plan('static'),...plan('browser')].join('\n');
 const has=file=>executed.split(/[\s"';&|()]+/).includes(file);
 for(const name of suite.consolidatedWorkflows){
  const source=workflows.get(name);
  assert.ok(source,'consolidated workflow was removed: '+name+'; drop it from the list deliberately');
  for(const job of source.split(/^(?=  [\w-]+:\s*$)/m)){
   if(/^    if:.*event_name == 'workflow_dispatch'/m.test(job))continue;
   for(const m of job.matchAll(/^(?!\s*#).*?\bnode (--test |--check )?((?:[\w./*-]+\.(?:cjs|mjs|js)(?!\w)\s*)+)/gm)){
    for(const file of m[2].trim().split(/\s+/)){
     if(suite.notInSuite[file])continue;
     assert.ok(has(file),name+' runs '+file+' but the shared suite does not');
    }
   }
  }
 }
});

test('suite entries exist, are unique and are all covered by the three browser shards',()=>{
 for(const list of [suite.syntax,suite.nodeTests,suite.static,suite.browser])
  assert.equal(new Set(list).size,list.length,'duplicate suite entry');
 const files=[...plan('static'),...suite.browser].join(' ').match(/(?:scripts|tests)\/[\w./-]+\.(?:cjs|mjs)/g);
 for(const file of [...files,...suite.syntax])assert.ok(fs.existsSync(path.join(root,file)),'missing '+file);
 const shards=[...workflows.get(SELF).matchAll(/'(\d\/\d)'/g)].map(m=>m[1]);
 assert.deepEqual(shards.flatMap(s=>shardOf(suite.browser,s)).sort(),[...suite.browser].sort());
 assert.throws(()=>shardOf(suite.browser,'4/3'));
});
