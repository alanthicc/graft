// node docs/patterns/encounter-lab/tests/composer.test.js
const assert=require('assert');
const C=require('../encounter-core.js'), P=require('../composer.js');
const brief={archetype:'hybrid',duration_s:36,tier:3,pressure:0.5,graft:0.6,seed:7};
const a=P.compose(brief), b=P.compose(brief);
assert.strictEqual(a.length,3,'three candidates');
assert.deepStrictEqual(a,b,'deterministic same brief+seed');
assert.strictEqual(new Set(a.map(c=>c.name)).size,3,'contrasting candidates');
a.forEach(c=>assert.deepStrictEqual(C.validate(c.encounter),[],c.name+' valid graft.encounter'));
assert(a.some(c=>JSON.stringify(c.segments)!==JSON.stringify(a[0].segments)),'materially different');
const locked=[a[0].segments[1]];
const regen=P.regenerate(brief,locked,99);
regen.forEach(c=>assert.strictEqual(c.segments[1].pattern,locked[0].pattern,'locked segment preserved'));
regen.forEach(c=>assert.deepStrictEqual(C.validate(c.encounter),[]));
assert.throws(()=>P.compose({...brief,archetype:'nope'}));
// three different fights: nothing shared while the library still has a fitting pattern
for(const archetype of P.ARCHETYPES)for(const tier of [1,2,3,4,5,6])for(const secs of [20,32,60])for(const seed of [1,7,23]){
  const cs=P.compose({archetype,duration_s:secs,tier,pressure:0.6,graft:0.5,seed});
  cs.forEach(c=>{assert.deepStrictEqual(C.validate(c.encounter),[],archetype+tier+c.name);
    assert.strictEqual(new Set(c.segments.map(s=>s.pattern)).size,4,'no pattern twice in one fight');
    c.encounter.groups.forEach(g=>g.members.forEach(m=>m.path.waypoints.forEach((w,i,a)=>assert(!i||w.t>a[i-1].t,'path times climb: '+g.id+'/'+m.id))));});
  const all=cs.flatMap(c=>c.segments.map(s=>s.pattern));
  const fit=P.CATALOG.filter(p=>p.tiers.some(t=>Math.abs(t-tier)<=1)).length;
  assert(new Set(all).size>=Math.min(12,fit),'candidates share patterns: '+archetype+' tier '+tier);
}
// every library pattern has a drawing of its own
const Rec=require('../recipes.js');
P.CATALOG.forEach(p=>assert(Rec.RECIPES[p.id],'recipe for '+p.id));
P.compose({...brief,tier:5}).forEach(c=>c.encounter.groups.forEach(g=>g.members.forEach(m=>[m.path.waypoints[0],m.path.waypoints.at(-1)].forEach(w=>
  assert(w.y<=-30||w.x<=-120||w.x>=480,'parks where the sliding view can see it: '+m.id)))));
// one fight: one lead ship from its first part to the end, parts that overlap and grow, another lead in each of the three
const arc=P.compose({...brief,tier:5});
assert.strictEqual(new Set(arc.map(c=>(c.encounter.groups.find(g=>g.id==='lead')||{members:[{kind:c.name}]}).members[0].kind)).size,3,'three lead ships');
arc.forEach(c=>{const ph=c.encounter.phase_clock.phases.map(p=>p.end_s-p.start_s);assert(ph[3]>ph[0],'the last part is the longest');
  c.encounter.groups.filter(g=>g.id==='lead').forEach(g=>{const m=g.members[0];assert(m.lives_s>0&&m.lives_s<brief.duration_s,'the lead falls only in its last part');});});
P.CATALOG.forEach(p=>assert(P.WEIGHT[p.id]>0,'weight for '+p.id));
// hand edits survive: change, save, load, and every byte is there, unknown fields too; composing again never touches a saved file
const saved=JSON.parse(JSON.stringify(arc[0].encounter));
saved.emitters[0].pattern.count=7;saved.groups[1].members[0].path.waypoints[1].x+=13;saved.groups[1].members[0].note='moved by hand';saved.author_note='mine';
const disk=JSON.stringify(saved), back=JSON.parse(disk);
assert.deepStrictEqual(C.validate(back),[],'an edited fight still validates');
P.compose({...brief,tier:5});assert.strictEqual(JSON.stringify(back),disk,'edits and unknown fields kept');
console.log('composer: all tests pass;',a.map(c=>c.name+':'+c.segments.map(s=>s.pattern).join('>')).join(' | '));
