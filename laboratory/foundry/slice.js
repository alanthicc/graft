// Only the isolated lab builder loads this module.
const lab={mode:3,overlay:false,active:false,frames:[],images:{},poses:new WeakMap()};
function labPose(rig,angle){
  const i=rig.angles.reduce((best,a,j)=>Math.abs(a-angle)<Math.abs(rig.angles[best]-angle)?j:best,0);
  return {i,sockets:rig.anchors_normalized[i]};
}
function labBoxes(e){
  const boxes=[];
  for(const obj of [e,e.halves.L,e.halves.R]){
    if(!obj || obj.dead || obj.gone)continue;
    for(const [x,y,r] of obj.boxes||[]) boxes.push([obj.x-e.x+x,obj.y-e.y+y,r]);
  }
  return boxes;
}
function labStep(e){
  const {rig,spec}=labAsset;
  let s=lab.poses.get(e);
  if(!s){
    s={x:e.x,y:e.y,vx:0,vy:0,chains:[],bank:0,hp:e.hp};
    lab.poses.set(e,s);
  }
  const dx=e.x-s.x,dy=e.y-s.y, ax=s.vx-dx,ay=s.vy-dy,hit=e.hp<s.hp;
  s.bank+=.16*(Math.max(-30,Math.min(30,dx*100))-s.bank);
  Object.assign(s,{x:e.x,y:e.y,vx:dx,vy:dy,hp:e.hp,pose:labPose(rig,s.bank)});
  const boxes=labBoxes(e), [w,h]=spec.runtime;
  spec.materials.forEach(({index,side,length,width,pendant},i)=>{
    const [u,v]=s.pose.sockets[index],x=(u-rig.pivot[0])*w,y=(v-rig.pivot[1])*h;
    const pts=s.chains[i]??=Array.from({length:9},(_,j)=>[x+side*j*3,y-j*length,x+side*j*3,y-j*length]);
    pts[0]=[x,y,x,y];
    for(let j=1;j<pts.length;j++){
      const [a,b,px,py]=pts[j],weight=j/8;
      const drag=pendant ? .92 : .87;
      const forceX=ax*.36-dx*.1+side*(pendant ? .04 : .16)+(hit?side*weight*1.7:0);
      const forceY=ay*.38-dy*.12-.32+(hit?weight*1.5:0);
      pts[j]=[a+drag*(a-px)+forceX,b+drag*(b-py)+forceY,a,b];
    }
    // Four hidden links route the socket under the shoulder. Free links stay outside.
    for(let pass=0;pass<18;pass++)for(let j=1;j<pts.length;j++){
      const a=pts[j-1],b=pts[j],X=b[0]-a[0],Y=b[1]-a[1];
      const f=(1-length/(Math.hypot(X,Y)||1))*(j===1?1:.5);
      if(j>1){a[0]+=X*f;a[1]+=Y*f;}
      b[0]-=X*f;b[1]-=Y*f;
      if(j>1 && pass<5){
        const p=pts[j-2];
        b[0]+=.06*(2*a[0]-p[0]-b[0]); b[1]+=.06*(2*a[1]-p[1]-b[1]);
      }
      if(j>=5)for(const [cx,cy,r] of boxes){
        const U=b[0]-cx,V=b[1]-cy,d=Math.hypot(U,V),limit=r+width/2;
        if(d<limit){b[0]=cx+U*limit/(d||1);b[1]=cy+V*limit/(d||1);}
      }
    }
    // Finish from the fixed socket outward, retaining exact link lengths.
    for(let j=1;j<pts.length;j++){
      const a=pts[j-1],b=pts[j],angle=Math.atan2(b[1]-a[1],b[0]-a[0]);
      b[0]=a[0]+length*Math.cos(angle);b[1]=a[1]+length*Math.sin(angle);
    }
  });
}
function labCanvas(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function labMaterial(g,pts,m,tex){
  const image=tex(m.texture),w=m.width;
  for(let j=1;j<pts.length;j++){
    const [x,y]=pts[j-1],[a,b]=pts[j],angle=Math.atan2(b-y,a-x);
    g.save();g.translate(x,y);g.rotate(angle);
    const len=Math.hypot(a-x,b-y);
    if(m.pendant){
      g.drawImage(image,-.5,-w/2,len+1,w);
      if(j===pts.length-1){
        g.translate(len,0);g.rotate(-Math.PI/2);
        g.drawImage(tex(m.pendant),-4.5,-1,9,14);
      }
    }else{
      // Overlap each seam by the projected turn of its outer edge.
      const neighbor=pts[j+1]||[2*a-x,2*b-y];
      const turn=Math.atan2(neighbor[1]-b,neighbor[0]-a)-angle;
      const seam=.8+Math.abs(Math.sin(turn/2))*w*.5;
      g.drawImage(image,(j-1)*image.width/8,0,image.width/8,image.height,-.6,-w/2,len+.6+seam,w);
    }
    g.restore();
  }
}
function labPorts(e){
  const {spiral,ring,dart}=labAsset.spec.shell.ports;
  const gap=shellGap(e);
  const ports=[spiral,ring,[dart[0][0]-gap,dart[0][1]],[dart[1][0]+gap,dart[1][1]]];
  for(const side of ['L','R']) ports.push(...SHELL_ORBS[side]);
  return ports.map(([u,v])=>bioAt(e,'bio_r5',u,v));
}
function labDraw(e){
  const s=lab.poses.get(e);
  if(!lab.mode || !s)return false;
  const {rig,spec}=labAsset,scale=lab.mode===1?2:1,k=s.pose.i;
  const tex=key=>lab.images[lab.mode+'/'+key];
  const canvas=lab['buffer'+scale]??=labCanvas(240/scale,240/scale);
  lab.canvas=canvas;
  const g=canvas.getContext('2d');
  g.clearRect(0,0,canvas.width,canvas.height);
  g.save();g.scale(1/scale,1/scale);g.translate(120,120);
  g.imageSmoothingEnabled=lab.mode===3;
  spec.materials.forEach((m,i)=>labMaterial(g,s.chains[i],m,tex));
  g.restore();
  const [w,h]=spec.runtime.map(n=>n/scale),cut=spec.shell.split/scale;
  const ox=canvas.width/2-w/2,oy=canvas.height/2-h/2,gap=Math.round(shellGap(e)/scale);
  const sx=k%rig.columns*w,sy=Math.floor(k/rig.columns)*h;
  // Expose recessed rails when the shoulder slides. Never stretch a column of hull pixels.
  for(const side of [-1,1]){
    if(e.brk[side<0?'L':'R'])continue;
    const edge=side<0?cut:w-cut;
    if(gap){
      const left=ox+edge+(side<0?-gap:0);
      for(const offset of [-16,0]){
        const top=oy+h/2+offset/scale;
        g.fillStyle='#1e2229';g.fillRect(left-2,top, gap+4,8/scale);
        g.fillStyle='#886f65';g.fillRect(left-2,top+2/scale,gap+4,2/scale);
      }
    }
    const start=side<0?0:w-cut;
    g.drawImage(tex('atlas'),sx+start,sy,cut,h,ox+start+side*gap,oy,cut,h);
  }
  g.drawImage(tex('atlas'),sx+cut,sy,w-2*cut,h,ox+cut,oy,w-2*cut,h);
  ctx.save();ctx.imageSmoothingEnabled=false;
  ctx.drawImage(canvas,Math.round(e.x)-120,Math.round(e.y)-120,240,240);
  shellVeins(e);
  const ports=labPorts(e);
  for(const [i,[x,y]] of ports.entries()){
    if(i===1 && (e.tt<.3 || (e.tt-.3)%2.6<1.9))continue;
    if(i>=4 && !e.brk[i<6?'L':'R'] && !e.op)continue;
    if((i===2 && e.brk.L)||(i===3 && e.brk.R))continue;
    ctx.fillStyle='#251c20';ctx.fillRect(Math.round(x)-3,Math.round(y)-3,6,6);
    ctx.fillStyle=i===0 && e.op>.5?'#f29a2a':'#c4b27c';
    ctx.fillRect(Math.round(x)-1,Math.round(y)-1,2,2);
  }
  for(const side of ['L','R']){
    const half=e.halves[side];
    if(!half||half.dead||half.gone||e.brk[side])continue;
    const hit=half.flashT>0||e.flashT>0,arc=1.18*Math.max(.1,half.hp/half.hp0);
    ctx.globalAlpha=hit ? .62 : .46;
    ctx.strokeStyle=hit?'#fff':'#cfab89';ctx.lineWidth=hit?3:1.5;
    const center=side==='R'?0:Math.PI;
    ctx.beginPath();ctx.arc(half.x,half.y,half.boxes[0][2],center-arc,center+arc);ctx.stroke();
  }
  ctx.globalAlpha=1;
  if(lab.overlay){
    ctx.lineWidth=1;ctx.strokeStyle='#81ff96';
    for(const [x,y,r] of labBoxes(e)){
      ctx.beginPath();ctx.arc(e.x+x,e.y+y,r,0,2*Math.PI);ctx.stroke();
    }
    ctx.strokeStyle='#fff';
    for(const [x,y] of ports)ctx.strokeRect(x-4,y-4,8,8);
  }
  ctx.restore();return true;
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
  button('Collision overlay',()=>{lab.overlay=!lab.overlay;lab.label.textContent=lab.overlay?'Boxes + ports':'Overlay off';});
  lab.label=document.createElement('span');lab.label.textContent=' Modern';bar.append(lab.label);
  Promise.all(Object.entries(labAsset.images).map(async ([name,url])=>{
    const im=new Image();im.src=url;await im.decode();lab.images[name]=im;
  })).then(()=>{launch.disabled=false;launch.textContent='Fly 60 s';})
    .catch(err=>{launch.textContent='Asset error';console.error(err);});
  window.foundryLab=lab;
}
