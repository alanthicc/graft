// Offline QA only. Compare first appearance on the 120 Hz clock in Muse's
// preview with the authored (pre-Fever) Godot trace, with a stationary aim.
const fs = require("node:fs");
const core = require(require("node:path").resolve(process.argv[2]));
const data = JSON.parse(fs.readFileSync(process.argv[3], "utf8"));
const log = fs.readFileSync(process.argv[4],"utf8");
const rows = log.split(/\r?\n/).filter(x=>x.startsWith("AUTHORED ")).map(x=>JSON.parse(x.slice(9)));
const wanted=[];
const errors=core.validate(data);
if (errors.length || !rows.length || !log.includes("LAB id=")) throw Error("bad sample, no trace, or incomplete flight: "+errors);
for (let tick=0;tick<=Math.ceil(data.duration_s*120);tick++) {
  const time=tick/120+1e-8;
  for(const shot of core.bulletsAt(data,time,{player:{x:180,y:545}})) {
    const due=Math.ceil(shot.emitted_s*120-.000001);
    if(due!==tick)continue;
    const age=time-shot.emitted_s;
    wanted.push([tick,shot.emitter,shot.x-age*shot.vx,shot.y-age*shot.vy,shot.vx,shot.vy,shot.compatibility==="red",true]);
  }
}
if(rows.length!==wanted.length) throw Error("preview="+wanted.length+" engine="+rows.length);
const order=(a,b)=>a[0]-b[0] || a[1].localeCompare(b[1]);
wanted.sort(order);
rows.sort(order);
for(let j=0;j<wanted.length;j++){
  let equal=rows[j].every((v,k)=>typeof v==="number"?Math.abs(v-wanted[j][k])<.001:v===wanted[j][k]);
  if(!equal)throw Error(JSON.stringify({index:j,js:wanted[j],godot:rows[j]}));
}
console.log("EDITOR PARITY",data.id,rows.length,"time/source/origin/velocity/compatibility/admission");
