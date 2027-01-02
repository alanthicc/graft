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
// projectile_profiles: preserved round-trip, carrier must be red
const rt=JSON.parse(JSON.stringify(pilot));
assert(rt.projectile_profiles.thorn.reaction.kind==='bloom');
assert.deepStrictEqual(C.validate(rt),[]);
bad=structuredClone(pilot); bad.emitters[4].pattern.sequence[0].compatibility='pink';
assert(C.validate(bad).some(e=>/carrier must be red/.test(e)),'pink carrier rejected');
bad=structuredClone(pilot); bad.projectile_profiles.thorn.reaction.kind='explode';
assert(C.validate(bad).some(e=>/reaction.kind/.test(e)));
assert(C.bulletsAt(pilot,18).some(x=>x.profile&&x.profile.reaction));
// first-fire exposed windows match audit (divers 1.83, gunship 2.62)
const ff=C.firstFire(pilot);
assert(Math.abs(ff['opening/diver-l'].exposed_s-1.83)<0.02,JSON.stringify(ff));
assert(Math.abs(ff['fence/gunship'].exposed_s-2.62)<0.02,JSON.stringify(ff));
// start-after-entry helper writes absolute start_s
let em2=structuredClone(pilot.emitters[0]); const abs=C.startAfterEntry(pilot,em2,0.5);
assert(Math.abs(abs-(ff['opening/diver-l'].entry_s+0.5))<0.002 && em2.start_s===abs);
// end epsilon: volley exactly on end_s fires (engine parity, 305 not 303)
const endVolley=C.bulletsAt(pilot,3.4).filter(x=>x.emitter.startsWith('opening-aim'));
assert(endVolley.some(x=>Math.abs(x.emitted_s-3.4)<1e-6),'end_s volley included');
assert.strictEqual(pilot.projectile_profiles.thorn.origin,'emitter');
assert.strictEqual(pilot.projectile_profiles.thorn.mode,'articulated');
console.log('encounter-core: all tests pass; pilot bullets@18s =',a.length);
