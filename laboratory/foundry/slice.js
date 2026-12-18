// Injected only into the generated lab build. No random draws or gameplay writes.
const lab = {mode:3, size:150, active:false, frames:[], images:{}, poses:new WeakMap()};
function labPose(rig, angle) {
  const i=rig.angles.reduce((best,a,j)=>Math.abs(a-angle)<Math.abs(rig.angles[best]-angle)?j:best,0);
  return {i, sockets:rig.anchors_normalized[i]};
}
function labStep(e) {
  let s=lab.poses.get(e);
  if(!s) {
    s={x:e.x,y:e.y,v:0,chains:[],bank:0,hp:e.hp};
    lab.poses.set(e,s);
  }
  const dx=e.x-s.x, dy=e.y-s.y, kick=e.hp<s.hp?2:0;
  const push=s.v-dx;
  s.bank+=.16*(Math.max(-30,Math.min(30,dx*100))-s.bank);
  Object.assign(s,{x:e.x,y:e.y,v:dx,hp:e.hp,pose:labPose(labAsset.rig,s.bank)});
  s.pose.sockets.forEach(([u,v],i)=>{
    const x=u*220,y=v*233, side=i%2?1:-1, length=i<2?17:14;
    const points=s.chains[i]??=Array.from({length:9},(_,j)=>[x,y-j*length,x,y-j*length]);
    points[0]=[x,y,x,y];
    for(let j=1;j<points.length;j++) {
      const [a,b,px,py]=points[j];
      points[j]=[a+.94*(a-px)+push+side*(i<2?.17:.08),
        b+.94*(b-py)-.17-Math.max(0,dy)*.05+kick,a,b];
    }
    for(let pass=0;pass<6;pass++) for(let j=1;j<points.length;j++) {
      const a=points[j-1], b=points[j], X=b[0]-a[0], Y=b[1]-a[1];
      const f=(1-length/(Math.hypot(X,Y)||1))*(j===1?1:.5);
      if(j>1){a[0]+=X*f;a[1]+=Y*f;}
      b[0]-=X*f;b[1]-=Y*f;
    }
  });
}
function labCanvas(w,h){
  const c=document.createElement('canvas'); c.width=w;c.height=h;return c;
}
function labDraw(e){
  const s=lab.poses.get(e);
  if(!lab.mode || !s) return false;
  const rig=labAsset.rig, k=s.pose.i, w=rig.frame_width,h=rig.frame_height;
  const canvas=lab.canvas??=labCanvas(300,360), g=canvas.getContext('2d');
  g.clearRect(0,0,300,360);g.save();g.translate(40,100);
  const tex=n=>lab.images['source/'+n+'.png'];
  s.chains.forEach((points,i)=>{
    const cloth=i<2, im=tex(cloth?(i?'sash_right':'sash_left'):'link');
    for(let j=1;j<points.length;j++){
      const [x,y]=points[j-1], [a,b]=points[j], len=Math.hypot(a-x,b-y);
      g.save();g.translate(x,y);g.rotate(Math.atan2(b-y,a-x));
      if(cloth) g.drawImage(im,(j-1)*im.width/8,0,im.width/8,im.height,0,-9,len+1,18);
      else g.drawImage(im,0,-4,len+1,8);
      g.restore();
    }
    if(!cloth){
      const [x,y]=points.at(-1);
      g.drawImage(tex('bell'),x-7,y-21,14,24);
    }
  });
  g.drawImage(lab.images[labAsset.atlas],k%rig.columns*w,Math.floor(k/rig.columns)*h,w,h,0,0,w,h);
  g.restore();
  const scale=lab.size/w;
  let image=canvas;
  if(lab.mode!==3){
    const factor=lab.mode===1?3:2, q=lab.mode===1?32:12;
    image=lab['mode'+factor]??=labCanvas(300/factor,360/factor);
    const p=image.getContext('2d',{willReadFrequently:true});
    p.clearRect(0,0,image.width,image.height);
    p.drawImage(canvas,0,0,image.width,image.height);
    const data=p.getImageData(0,0,image.width,image.height);
    for(let j=0;j<data.data.length;j++) if(j%4!==3) data.data[j]=Math.round(data.data[j]/q)*q;
    p.putImageData(data,0,0);
  }
  ctx.save();ctx.imageSmoothingEnabled=lab.mode===3;
  ctx.drawImage(image,Math.round(e.x-150*scale),Math.round(e.y-216.5*scale),300*scale,360*scale);
  ctx.restore();
  // Preserve the existing firing cues and mark destructible half positions.
  shellVeins(e);
  ctx.save();
  for(const side of ['L','R']){
    const half=e.halves[side], sign=side==='L'?-1:1;
    if(e.brk[side] || !half || half.dead) continue;
    const hit=half.flashT>0 || e.flashT>0;
    ctx.strokeStyle=hit?'#fff':'#cfab89';
    ctx.globalAlpha=hit?1:.65;
    ctx.lineWidth=hit?3:1.5;
    const center=sign>0?0:Math.PI, arc=1.18*Math.max(.1,half.hp/half.hp0);
    ctx.beginPath();ctx.arc(half.x,half.y,22,center-arc,center+arc);ctx.stroke();
  }
  ctx.restore();
  return true;
}
function labTick(){
  if(!lab.active || state!=='play') return;
  for(const e of enemies) if(e.foundry && !e.dead && !e.gone) labStep(e);
  if(stageT>=60){lab.active=false;togglePause();lab.label.textContent='60 s complete';}
}
function labFrame(now){
  if(lab.active && state==='play' && lab.last) lab.frames.push(now-lab.last);
  lab.last=now;
}
if(typeof window!=='undefined' && typeof document.body?.append==='function'){
  const bar=document.createElement('div');
  bar.style.cssText='position:fixed;top:12px;left:12px;display:grid;gap:6px;min-width:120px;z-index:99999;background:#16191f;color:white;padding:12px;border:1px solid #43505a;border-radius:8px;font:13px system-ui';
  document.body.append(bar);
  function button(text,fn){
    const b=document.createElement('button');b.textContent=text;b.style.cssText='background:#263440;color:#f5efe2;border:1px solid #526675;border-radius:4px;padding:7px;cursor:pointer';b.onclick=()=>{fn();b.blur()};bar.append(b);return b;
  }
  const launch=button('Loading Kagura',()=>{
    startStage=2;startKind='bio';startGame();talk=null;lesson=null;
    lab.active=true;lab.frames=[];lab.last=0;lab.label.textContent='High Orbit';
  });
  launch.disabled=true;
  for(const [i,name] of ['Reference','Classic','Neo Arcade','Modern'].entries())
    button(name,()=>{lab.mode=i;lab.label.textContent=name;});
  button('150 / 220',()=>{lab.size=370-lab.size;lab.label.textContent=lab.size+' px';});
  lab.label=document.createElement('span');lab.label.textContent=' Modern 150';bar.append(lab.label);
  Promise.all(Object.entries(labAsset.images).map(async ([name,url])=>{
    const im=new Image();im.src=url;await im.decode();lab.images[name]=im;
  })).then(()=>{launch.disabled=false;launch.textContent='Fly 60 s';})
    .catch(err=>{launch.textContent='Asset error';console.error(err);});
  window.foundryLab=lab;
}
