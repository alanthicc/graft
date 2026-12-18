import assert from 'node:assert/strict';
import {readFileSync as read,writeFileSync as write,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const root=fileURLToPath(new URL('../../',import.meta.url));
const folder=join(root,'art/gen/bioarmour/hunter_v3/bank');
const source=JSON.parse(read(join(folder,'rig.json')));
const manifest=JSON.parse(read(join(root,'art/pixel/manifest.json')));
const sockets={nl:'nozzle_left',nr:'nozzle_right',tl:'sash_left',tr:'sash_right',cl:'chain_left',cr:'chain_right'};
const rings=[6,12,18].map((count,i)=>({
  count,radius:[18,27,36][i],spin:[.5,.36,.24][i],
  phase:Array.from({length:count},(_,j)=>2*Math.PI*j/count)
}));
const frames=[],data={};
for(let pose=0;pose<4;pose++)for(let angle=-45;angle<=45;angle+=15){
  const key='hb'+pose+'_'+(angle<0?'m':'p')+Math.abs(angle);
  const png=read(join(root,'art/pixel',key+'.png'));
  const {w,h,px,py}=manifest[key], row=source.bank[angle];
  assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20)],[w,h]);
  const [x,y]=row.piv;
  assert.deepEqual([w/2+px,h/2+py],[x,y]);
  const offsets={heart:[0,0]};
  for(const [k,label] of Object.entries(sockets)){
    const [a,b]=row[k];
    assert(x+a>=0 && x+a<w && y+b>=0 && y+b<h,key+' '+label);
    offsets[label]=[a,b];
  }
  frames.push({key,pose,angle,w,h,pivot:[x,y],offsets,sha256:createHash('sha256').update(png).digest('hex')});
  data[key]='data:image/png;base64,'+png.toString('base64');
}
const contract={version:1,reference:'godot/bio@1ab2623',units:'game pixels, +x right, +y down, offsets from heart',
  hitRadius:1.6,bulletFactor:.55,boltY:-14,boltHalfGap:[3,1.5],focusTarget:[1,.74],focusRate:10,rings,frames};
function slots(rings,rotation,scale){
  return rings.flatMap(({phase,radius},i)=>phase.map(p=>[Math.cos(rotation[i]+p)*radius*scale,Math.sin(rotation[i]+p)*radius*scale]));
}
assert.equal(frames.length,28);
for(const f of frames)for(const k of [1,.87,.74]){
  const points=slots(rings,[.4,.8,1.2],k);
  assert.equal(points.length,36);
  assert.equal(new Set(points.map(p=>p.map(Math.round).join(','))).size,36);
  points.forEach(([x,y],i)=>{
    assert(Math.abs(Math.hypot(x,y)-[18,27,36][i<6?0:i<18?1:2]*k)<1e-8);
    assert(x+f.pivot[0]>=0 && y+f.pivot[1]>=0 && x+f.pivot[0]<f.w && y+f.pivot[1]<f.h);
  });
}
const out=join(root,'.graft-local/hunter');
mkdirSync(out,{recursive:true});
write(join(out,'Hunter.sockets.json'),JSON.stringify(contract,null,2)+'\n');
const template=read(new URL('hunter.html',import.meta.url),'utf8');
write(join(out,'index.html'),template.replace('/*PAYLOAD*/',()=> 'const rig='+JSON.stringify(contract)+', art='+JSON.stringify(data)+'; const slots='+slots.toString()+';'));
console.log('PASS 28 bank/Focus frames, 168 attachment offsets, 36 slots at three scales per frame');
