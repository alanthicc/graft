// node docs/patterns/encounter-lab/tests/encounter-core.test.js
const assert=require('assert'),fs=require('fs'),path=require('path');
const C=require('../encounter-core.js');
const load=n=>JSON.parse(fs.readFileSync(path.join(__dirname,'..','samples',n),'utf8'));
const pilot=load('lab-pilot-high-orbit.json'), ribbon=load('ribbon-lesson-t2.json');
assert.deepStrictEqual(C.validate(pilot),[]); assert.deepStrictEqual(C.validate(ribbon),[]);
// pink/red semantics are hard rules, not labels
let bad=structuredClone(pilot); bad.emitters[0].pattern.sequence[0].graftable=false;
assert(C.validate(bad).some(e=>/graftable/.test(e)),'pink non-graftable rejected');
bad=structuredClone(pilot); bad.emitters[4].pattern.sequence[0].graftable=true;
assert(C.validate(bad).some(e=>/graftable/.test(e)),'red graftable rejected');
bad=structuredClone(pilot); bad.emitters[0].source.member='nope';
assert(C.validate(bad).some(e=>/unknown member/.test(e)));
bad=structuredClone(pilot); bad.emitters[1].id=bad.emitters[0].id;
assert(C.validate(bad).some(e=>/duplicate/.test(e)));
bad=structuredClone(pilot); bad.emitters[0].phases=['nope'];
assert(C.validate(bad).some(e=>/unknown phase/.test(e)));
// deterministic + scrub-stateless
const a=C.bulletsAt(pilot,18),b=C.bulletsAt(pilot,18);
assert.deepStrictEqual(a,b); assert(a.length>0);
assert(a.some(x=>x.compatibility==='pink'&&x.graftable));
assert(a.some(x=>x.compatibility==='red'&&!x.graftable));
// phase gating: release phase (t=10.5 in 12s clock) => no feeder/fence fire then
assert.strictEqual(C.phaseAt(pilot,10.5),'release');
assert(!C.bulletsAt(pilot,10.6).some(x=>x.emitted_s>10.4&&x.emitter.startsWith('feeder')));
// source death stops future emissions, in-flight persist
const dead=C.bulletsAt(pilot,20,{deadAt:{'feeder-l/loop-l':13}});
assert(!dead.some(x=>x.emitter==='feeder-l-ribbon'&&x.emitted_s>=13));
assert(C.bulletsAt(pilot,20).some(x=>x.emitter==='feeder-l-ribbon'&&x.emitted_s>=13));
// cooperating feeders offset by phase_offset_s
const em=pilot.emitters.filter(e=>e.id.startsWith('feeder'));
assert.strictEqual(em[1].phase_offset_s-em[0].phase_offset_s,0.14);
// angle convention: 90deg = straight down (+y, no x drift)
const down=C.bulletsAt(ribbon,5).filter(x=>Math.abs(x.vx)<1e-9);
assert(down.length&&down.every(x=>x.vy>0));
console.log('encounter-core: all tests pass; pilot bullets@18s =',a.length);
