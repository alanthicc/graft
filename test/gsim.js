const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
const grad = { addColorStop: noop };
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => grad; if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + k); }; }, set(o, k, v) { o[k] = v; return true; } });
function el() { return { style: {}, hidden: false, textContent: '', classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, setPointerCapture: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 720 }), width: 0, height: 0 }; }
const els = {}; const listeners = {};
const win = { devicePixelRatio: 2, addEventListener: (t, f) => (listeners[t] = listeners[t] || []).push(f), matchMedia: () => ({ matches: false }) };
// a stand-in Image that 'loads' at once, so the sprite path is drawn too
class Image { set src(v) { this._s = v; this.naturalWidth = this.width = 64; this.naturalHeight = this.height = 64; if (this.onload) this.onload(); } get src() { return this._s; } }
const sandbox = { window: win, document: { getElementById: id => (els[id] = els[id] || el()), createElement: el, addEventListener: noop, fonts: { load: () => Promise.resolve() }, hidden: false },
  localStorage: { getItem: () => null, setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, Image, console, Math, Object, Array, String, parseInt, Promise };
win.window = win;
vm.createContext(sandbox);
vm.runInContext(js.replace(/window\.__graft/, 'globalThis.__graft'), sandbox);
const g = sandbox.__graft;
const key = (code, down) => (listeners[down ? 'keydown' : 'keyup'] || []).forEach(f => f({ code, preventDefault: noop, repeat: false }));
g.render();
key('Enter', true); key('Enter', false);
console.log('state after Enter:', g.state);   // the hangar: pick a ship, Enter again to fly
for (let i = 0; i < 12; i++) g.update(1 / 60);
key('Enter', true); key('Enter', false);
console.log('state after Enter:', g.state);
const seen = {}; let maxG = 0, releases = 0, holdT = 0, maxEB = 0, maxChain = 0;
let t0 = Date.now();
function runBot(label) {
  t0 = Date.now(); maxG = 0; releases = 0;
for (let i = 0; i < 60 * 600 && g.state !== 'clear'; i++) {
  g.player.inv = 5;
  // bot: drift toward a point 12px beside the nearest seed coming at us
  let best = null, bd = 1e9;
  for (const b of g.eBullets) { if (b.thorn) continue; const d = (b.x - g.player.x) ** 2 + (b.y - g.player.y) ** 2; if (d < 140 * 140 && d < bd && b.y < g.player.y - 6) { bd = d; best = b; } }
  let tx = 180, ty = 470;
  { const tg = g.enemies.find(e => e.type === 'node') || g.enemies[0]; if (tg) tx = tg.x; }
  let dodge = null;
  for (const b of g.eBullets) { if (!b.thorn) continue; const dx = b.x - g.player.x, dy = b.y - g.player.y; if (dx*dx+dy*dy < 70*70 && dx*b.vx+dy*b.vy < 0) { dodge = b; break; } }
  if (best) { tx = best.x + 13; ty = best.y + 10; }
  if (dodge) { const l = Math.hypot(dodge.vx, dodge.vy); let nx = -dodge.vy / l, ny = dodge.vx / l; if ((180 - g.player.x) * nx + (470 - g.player.y) * ny < 0) { nx = -nx; ny = -ny; } tx = g.player.x + nx * 40; ty = g.player.y + ny * 40; }
  if (g.player.alive) { g.player.x += Math.max(-2.5, Math.min(2.5, tx - g.player.x)); g.player.y += Math.max(-2.5, Math.min(2.5, ty - g.player.y)); g.player.y = Math.min(600, Math.max(260, g.player.y)); }
  const n = g.graftCount(); maxG = Math.max(maxG, n);
  if (holdT > 0) { holdT--; if (holdT === 0) key('KeyX', false); }
  else if (n >= 14) { key('KeyX', true); holdT = 30; releases++; }
  g.update(1 / 60);
  if (i % 2 === 0) g.render();
  for (const e of g.enemies) seen[e.type] = 1;
  maxEB = Math.max(maxEB, g.eBullets.length); maxChain = Math.max(maxChain, g.chain);
  if (i % 1800 === 0) console.log('t', (i / 60).toFixed(0), g.state, 'stageT', g.stageT.toFixed(1), 'enemies', g.enemies.length, 'bullets', g.eBullets.length, 'grafts', n, 'chain', g.chain, 'score', g.score, 'heat', (g.heat || 0).toFixed(2), 'lives', g.lives);
}
console.log(label, g.state, 'stage', g.stageN, 'stageT', g.stageT.toFixed(1), 'score', g.score, 'types', Object.keys(seen).join(','), 'maxGrafts', maxG, 'releases', releases, 'bestRelease', g.bestRelease, 'maxChain', maxChain, 'maxBullets', maxEB, 'ms', Date.now() - t0);
}
runBot('run1');
for (let i = 0; i < 60 * 6; i++) { g.update(1 / 60); g.render(); }
console.log('results', JSON.stringify(g.stageStats));
key('Enter', true); key('Enter', false); console.log('from clear ->', g.state, 'stage', g.stageN);
runBot('run1b');
for (let i = 0; i < 60 * 6; i++) { g.update(1 / 60); g.render(); }
console.log('results', JSON.stringify(g.stageStats));
for (const lab of ['run1c', 'run1d', 'run1e']) {
  key('Enter', true); key('Enter', false); console.log('from clear ->', g.state, 'stage', g.stageN);
  runBot(lab);
  for (let i = 0; i < 60 * 6; i++) { g.update(1 / 60); g.render(); }
  console.log('results', JSON.stringify(g.stageStats));
}
key('Enter', true); key('Enter', false); console.log('from final clear ->', g.state);
// the ending: let it play with a press now and then (each press finishes a line or skips the credits), through to the name entry
{ const seen = new Set(); let n = 0;
  for (let i = 0; i < 60 * 240 && (g.state === 'ending' || g.state === 'credits'); i++) { g.update(1 / 60); if (i % 3 === 0) g.render(); seen.add(g.state); if (i % 240 === 239) { key('Enter', true); key('Enter', false); n++; } }
  console.log('ending went through', [...seen].join(' > '), '->', g.state, 'presses', n); }
for (let i = 0; i < 30; i++) { g.update(1 / 60); g.render(); }
key('Enter', true); key('Enter', false); console.log('name kept ->', g.state);
for (let i = 0; i < 60; i++) { g.update(1 / 60); g.render(); }
key('Enter', true); key('Enter', false); console.log('scores ->', g.state);
key('ArrowDown', true); key('ArrowDown', false); console.log('stage pick ->', g.startStage);
for (let i = 0; i < 30; i++) { g.update(1 / 60); g.render(); }
key('Enter', true); key('Enter', false); console.log('title ->', g.state, 'stage', g.stageN);
// tap release test
for (let i = 0; i < 600; i++) g.update(1 / 60);
for (let i = 0; i < 60 * 300 && g.state === 'play'; i++) { g.update(1 / 60); if (i % 5 === 0) g.render(); }
console.log('run2 (idle)', g.state, 'lives', g.lives, 'stageT', g.stageT.toFixed(1));
for (let i = 0; i < 100; i++) { g.update(1 / 60); g.render(); }
key('Enter', true); key('Enter', false); console.log('retry ->', g.state, 'score', g.score, 'lives', g.lives);
