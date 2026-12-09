const fs = require('fs'), vm = require('vm');
const touch = process.argv[3] === 'touch';
const js = fs.readFileSync(process.argv[2], 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {}; const grad = { addColorStop: noop };
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => grad; if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + k); }; }, set(o, k, v) { o[k] = v; return true; } });
function el() { return { style: {}, hidden: false, classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, setPointerCapture: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 390, height: 780 }) }; }
const els = {}, L = {};
const win = { devicePixelRatio: 3, addEventListener: (t, f) => (L[t] = L[t] || []).push(f), matchMedia: () => ({ matches: touch }) };
const sb = { window: win, document: { getElementById: id => (els[id] = els[id] || el()), addEventListener: noop, fonts: { load: () => Promise.resolve() } }, localStorage: { getItem: (k) => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, console, Math, Object, Array, String, parseInt, Promise };
win.window = win; vm.createContext(sb); vm.runInContext(js.replace(/window\.__graft/, 'globalThis.__graft'), sb);
const g = sb.__graft, key = (c, d) => (L[d ? 'keydown' : 'keyup'] || []).forEach(f => f({ code: c, preventDefault: noop, repeat: false }));
g.toggleMode(); console.log('mode', g.mode); g.toggleMode(); console.log('mode', g.mode); g.toggleMode(); g.render(); console.log('frame', els.frame.style.width, els.frame.style.height, 'touch', touch);
key('Enter', true); key('Enter', false); for (let i = 0; i < 12; i++) g.update(1 / 60);
key('Enter', true); for (let i = 0; i < 180; i++) g.update(1 / 60);
g.fill(1); console.log('filled', g.graftCount());
key('KeyX', true); for (let i = 0; i < 5; i++) g.update(1 / 60); key('KeyX', false);
console.log('after tap', g.graftCount(), 'rings', g.ring(0), g.ring(1), g.ring(2), 'chain', g.chain, 'score', g.score);
key('KeyX', true); g.update(1/60); key('KeyX', false);
console.log('after tap2', g.graftCount(), 'chain', g.chain);
g.fill(9); const s0 = g.score; key('KeyX', true); for (let i = 0; i < 30; i++) { g.update(1 / 60); g.render(); } key('KeyX', false);
console.log('overgrowth hold ->', g.graftCount(), 'gain', g.score - s0, 'chain', g.chain);
for (let i = 0; i < 200; i++) { g.update(1 / 60); g.render(); }
key('KeyP', true); console.log('paused', g.state); g.render(); key('KeyP', true); console.log('resumed', g.state);

console.log('stats', JSON.stringify(g.stats), 'lives', g.lives, 'mode', g.mode);
for (let i = 0; i < 60 * 400 && g.state === 'play'; i++) { g.update(1 / 60); if (i % 7 === 0) g.render(); }
for (let i = 0; i < 120; i++) { g.update(1/60); g.render(); }
console.log('casual idle end', g.state, 'stageT');
