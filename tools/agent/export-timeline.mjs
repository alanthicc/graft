// Usage: node tools/agent/export-timeline.mjs src/game/11a2-bioarmour.js > docs/high-orbit/timeline.json
// Export TL2B to plain data by running each entry against recording stubs.
import fs from 'fs'; import vm from 'vm';
const src = fs.readFileSync(process.argv[2], 'utf8').split('\n');
const start = src.findIndex(l => l.startsWith('const TL2B = ['));
let end = start; while (!src[end].startsWith('];')) end++;
const body = src.slice(start, end + 1).join('\n');
const calls = []; let base = 0;
const rec = name => (...a) => { calls.push({ dt: +base.toFixed(3), fn: name, args: a.map(x => typeof x === 'function' ? '<fn>' : x) }); };
const ctx = new Proxy({ W: 360, H: 640, Math, later: (dt, f) => { const b = base; base += dt; f(); base = b; } }, {
  has: () => true,
  get: (o, k) => (k in o ? o[k] : (typeof k === 'string' ? rec(k) : undefined)),
});
const TL = vm.runInContext(body.replace('const TL2B =', 'TL2B =') + '\nTL2B', vm.createContext(ctx));
// section headings from the comments
const sections = []; src.slice(start, end).forEach((l, i) => { const m = l.match(/^\s*\/\/ (\d+) · ([^—]+)/); if (m) sections.push({ line: i, n: +m[1], name: m[2].trim() }); });
const out = TL.map(([t, f, gate]) => { calls.length = 0; base = 0; f(); return { t, gate: gate || null, spawns: calls.slice() }; });
let si = -1; const lines = src.slice(start, end); let k = 0;
for (let i = 0; i < lines.length; i++) { const s = sections.find(x => x.line === i); if (s) si = sections.indexOf(s); if (/^\s*\[\d/.test(lines[i])) { out[k].section = si >= 0 ? sections[si].name : null; k++; } }
console.log(JSON.stringify({ name: 'High Orbit', source: 'src/game/11a2-bioarmour.js TL2B', units: 'seconds; x in art px, field 360 wide (bio pan adds 90 each side)', gates: {
  heavyLoad: 'heavies on screen still holding/firing; a spearhead counts 1/3, every other heavy 1 (bioHeavyLoad)',
  H: 'clock waits while heavyLoad > 1.05, up to 2 s; popcorn keeps coming',
  B: 'boss gate: waits while heavyLoad > 0, up to 4 s, then a true 3 s hush before the boss',
  W: 'waits while the wave Warden is alive and not leaving, up to 4 s',
  D: 'as H with the cap raised to 4 s',
  d: 'waits while heavyLoad > 1.4, up to 4 s',
 }, events: out }, null, 1));
