import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import assert from 'node:assert/strict';
const dir='.graft-local/', read=p=>fs.readFileSync(p,'utf8');
const bot=read('test/measure-bio.js').replace('now: () => Date.now()', 'now: () => sb.clock || 0');
const env={...process.env,STAGES:'2',SHIPS:'0',KIND:'bio',CAP:'60',SEEDS:'1',SEED0:'1'};
function run(file, script){
  fs.writeFileSync(dir+'parity.cjs',script);
  execFileSync(process.execPath,[dir+'parity.cjs',dir+'slice/'+file,dir+'report.json'],{env,stdio:'inherit'});
  const [r]=JSON.parse(read(dir+'report.json'));
  assert(!r.error,r.error);delete r.ms;
  return r;
}
const trace=bot.replace('update(1 / 60);',`update(1 / 60);
    globalThis.clock=frames*1000/60; (R.trace??=[]).push([player.x,player.y,graftCount(),score,enemies.map(e=>[e.type,e.x,e.y,e.hp,e.boxes]),eBullets.map(b=>[b.x,b.y,b.thorn])]);`);
const baseline=run('graft-test.html',trace);
assert(baseline.trace.length>=3500);
for(const mode of [1,2,3]){
  const test=trace.replace('setSeed();',`setSeed(); lab.mode=${mode};
    for(const name in labAsset.images) lab.images[name]={width:160,height:40};`)
    .replace('update(1 / 60);',`update(1 / 60);
    for(const e of enemies) if(e.foundry){labStep(e);R.seen=true;}`)
    .replace('if (k === \'measureText\')', "if (k === 'getImageData') return ()=>({data:[]}); if (k === 'measureText')");
  const result=run('index.html',test);
  assert(result.seen);delete result.seen;
  assert.equal(result.trace.length,baseline.trace.length);
  for(let i=0;i<result.trace.length;i++) assert.deepEqual(result.trace[i],baseline.trace[i],'Mismatch tick '+i);
  console.log('Mode',mode,'matches',result.trace.length,'ticks');
}
