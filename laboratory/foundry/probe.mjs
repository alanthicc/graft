import fs from 'node:fs';
const dir='.graft-local/slice/';
const html=fs.readFileSync(dir+'index.html','utf8');
const probe=`<script>
window.onerror=(msg)=>document.title='FAIL '+msg;
let tries=0;
const timer=setInterval(()=>{
 try {
  if(++tries>200) throw Error('timeout');
  if(!window.foundryLab) return;
  const btn=[...document.querySelectorAll('button')].find(b=>b.textContent==='Fly 60 s');
  if(!btn) return;
  clearInterval(timer);
  btn.click();
  const g=window.__graft, lab=window.foundryLab;
  let e;
  for(let n=0;n<1600;n++){
    g.update(1/60);probeTick();
    e=g.enemies.find(q=>q.foundry && q.y>90);
    if(e) break;
  }
  if(!e) throw Error('missing encounter '+g.stageT+' '+g.state);
  window.heavy=e;
  if(stress.labBoxes(e).map(b=>b[2]).join(',')!=='34,22,22')throw Error('collision mismatch');
  const modes=[];
  function replay(){
    const copy={...e}, path=[];
    let worst=0,penetration=0;
    for(let i=0;i<240;i++){
      copy.y=i<50?i*3:i<100?150:150-(i-100)*2;
      copy.x=i<90?i*2:180-(i-90)*2;
      for(const side of ['L','R'])copy.halves={...copy.halves,[side]:{...e.halves[side],x:copy.x+(side==='L'?-44:44),y:copy.y-2}};
      if(i===80)copy.hp--;
      stress.labStep(copy);
      const pose=lab.poses.get(copy);
      pose.chains.forEach((pts,k)=>{
        for(let j=1;j<pts.length;j++){
          const [x,y]=pts[j], [a,b]=pts[j-1];
          if(!Number.isFinite(x+y))throw Error('unstable');
          worst=Math.max(worst,Math.abs(Math.hypot(x-a,y-b)-(k<2?8.5:9)));
          if(j>=5)for(const [cx,cy,r] of stress.labBoxes(copy))penetration=Math.max(penetration,r-Math.hypot(x-cx,y-cy));
          path.push(x,y);
        }
      });
    }
    window.diagnostics={worst,penetration};
    return JSON.stringify(path);
  }
  if(replay()!==replay())throw Error('nondeterministic');
  if(diagnostics.worst>1e-6 || diagnostics.penetration>0)throw Error(JSON.stringify(diagnostics));
  const ports=stress.labPorts(e);
  if(ports[0][0]!==e.x-3 || ports[0][1]!==e.y+45 || ports[1][1]!==e.y-13)throw Error('port mismatch');
  for(const mode of [1,2,3]){
    lab.mode=mode;g.render();
    if(!lab.canvas) throw Error('no drawing');
    const canvas=lab.canvas;
    if(!canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]) throw Error('empty');
    if(canvas.width!==(mode===1?120:240))throw Error('scale');
    modes.push(mode);
  }
  document.title='PASS modes '+modes+' time '+g.stageT;
 }catch(e){clearInterval(timer);document.title='FAIL '+e.message;}
},50)
</script>`;
fs.writeFileSync(dir+'probe.html',html.replaceAll('requestAnimationFrame(loop);','').replace('window.foundryLab=lab;', 'window.foundryLab=lab;window.probeTick=labTick;window.paint=()=>{render();if(GL)GL.frame(cvs,1/60)};window.stress={labStep,labBoxes,labPorts};')+probe);
