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
console.log('composer: all tests pass;',a.map(c=>c.name+':'+c.segments.map(s=>s.pattern).join('>')).join(' | '));
