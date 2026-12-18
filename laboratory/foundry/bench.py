"""Replay one held encounter under the real browser renderer, with a fixed pose trace."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import json,sys
out=Path('.graft-local')
tag=sys.argv[1]
html=(out/'slice'/('before.html' if tag.startswith('before') else 'index.html')).read_text(encoding='utf8')
marker='window.foundryLab=lab;'
assert html.count(marker)==1
js="""
window.bench=async()=>{
 const ready=performance.now();
 document.querySelectorAll('button').forEach(b=>{if(b.textContent==='Fly 60 s')b.click()});
 const t=performance.now();render();if(GL)GL.frame(cvs,1/60);const startup=performance.now()-t; for(let i=0;i<12;i++){render();if(GL)GL.frame(cvs,1/60);await new Promise(r=>requestAnimationFrame(r))} let e;
 for(let i=0;i<1600;i++){
   update(1/60);labTick();e=enemies.find(q=>q.foundry && q.y>95);if(e)break;
 }
 if(!e)throw Error('No heavy');
 const result={ready,startup,webgl:!!GL};
 const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 for(const mode of [1,2,3]){
  lab.mode=mode;
  let prev=await raf(), times=[], cpu=[];
  for(let i=0;i<151;i++){
    e.x=180+20*Math.sin(i*.06); e.y=120+8*Math.cos(i*.08);
    labStep(e);
    const a=performance.now();render();if(GL)GL.frame(cvs,1/60);cpu.push(performance.now()-a);
    const now=await raf();times.push(now-prev);prev=now;
  }
  const summary=a=>{const sorted=a.slice(31).sort((a,b)=>a-b);return [a[0],sorted[60],sorted[114],sorted[118],sorted[119]]};
  result[mode]={raf:summary(times),cpu:summary(cpu)};
 }
 return result;
};
"""
pagefile=out/'slice/bench.html'
pagefile.write_text(html.replace(marker,marker+js).replace('requestAnimationFrame(loop);',''),encoding='utf8')
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True)
 p=b.new_page(viewport={'width':1280,'height':850})
 p.on('pageerror',lambda e:print(str(e)))
 p.add_init_script('let labSeed=19; Math.random=()=>((labSeed=Math.imul(1664525,labSeed)+1013904223>>>0)/4294967296)')
 p.goto(pagefile.resolve().as_uri(),wait_until='domcontentloaded')
 p.get_by_text('Fly 60 s',exact=True).wait_for(timeout=60000)
 result=p.evaluate('bench()')
 result['bytes']=len(html.encode())
 print(json.dumps(result))
 (out/(tag+'.json')).write_text(json.dumps(result))
 b.close()
