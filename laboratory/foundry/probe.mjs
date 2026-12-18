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
  const modes=[];
  for(const mode of [1,2,3]){
    lab.mode=mode;g.render();
    if(!lab.canvas) throw Error('no drawing');
    const canvas=mode===3?lab.canvas:lab['mode'+(mode===1?3:2)];
    if(!canvas.getContext('2d').getImageData(canvas.width/2,canvas.height/2,1,1).data[3]) throw Error('empty');
    modes.push(mode);
  }
  document.title='PASS modes '+modes+' time '+g.stageT;
 }catch(e){clearInterval(timer);document.title='FAIL '+e.message;}
},50)
</script>`;
fs.writeFileSync(dir+'probe.html',html.replace('window.foundryLab=lab;', 'window.foundryLab=lab;window.probeTick=labTick;')+probe);
