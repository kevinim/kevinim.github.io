'use strict';
// Runs the consolidated checks listed in shared-shell-suite.json.
// Usage: run-shared-shell-suite.cjs static | browser [shard/total]
// Every command runs even after a failure, so one PR run reports all regressions at once.
const fs=require('node:fs');
const path=require('node:path');
const {spawnSync}=require('node:child_process');
const ROOT=path.resolve(__dirname,'../..');
const COMMAND_TIMEOUT_MS=6*60*1000;
const suite=JSON.parse(fs.readFileSync(path.join(__dirname,'shared-shell-suite.json'),'utf8'));

function shardOf(commands,spec='1/1'){
 const m=/^([1-9]\d*)\/([1-9]\d*)$/.exec(spec);
 if(!m||Number(m[1])>Number(m[2]))throw new Error('invalid shard '+spec);
 return commands.filter((_,i)=>i%Number(m[2])===Number(m[1])-1);
}
function plan(mode,shard){
 if(mode==='browser')return shardOf(suite.browser,shard);
 if(mode==='static')return [
  ...suite.syntax.map(f=>'node --check '+f),
  'node --test '+suite.nodeTests.join(' '),
  ...suite.static
 ];
 throw new Error('mode must be static or browser');
}
function main([mode,shard]){
 const results=[];
 for(const command of plan(mode,shard)){
  const label=command.length>110?command.slice(0,107)+'...':command;
  console.log('::group::'+label);
  const started=Date.now();
  const r=spawnSync('bash',['-eo','pipefail','-c',command],{cwd:ROOT,stdio:'inherit',timeout:COMMAND_TIMEOUT_MS,killSignal:'SIGKILL'});
  const ok=r.status===0;
  console.log('::endgroup::');
  if(!ok)console.log('::error::FAILED '+label+(r.error?' ('+r.error.code+')':''));
  results.push({label,ok,seconds:(Date.now()-started)/1000});
 }
 const failed=results.filter(r=>!r.ok);
 const rows=results.filter(r=>!r.ok||r.seconds>=1).map(r=>`| ${r.ok?'pass':'FAIL'} | ${r.seconds.toFixed(1)} | \`${r.label.replaceAll('|','\\|')}\` |`);
 const summary=['### Shared shell QA: '+[mode,shard].filter(Boolean).join(' '),`${results.length-failed.length}/${results.length} commands passed`,'','| Result | Seconds | Command |','| --- | --- | --- |',...rows,''].join('\n');
 console.log(summary);
 if(process.env.GITHUB_STEP_SUMMARY)fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY,summary);
 return failed.length?1:0;
}
if(require.main===module)process.exit(main(process.argv.slice(2)));
module.exports={plan,shardOf,suite};
