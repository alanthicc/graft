const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
const grad = { addColorStop: noop };
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => grad; if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return (...a) => { for (const v of a) if (typeof v === 'number' && !isFinite(v)) throw new Error('non-finite arg to ' + k); }; }, set(o, k, v) { o[k] = v; return true; } });
function el() { return { style: {}, hidden: false, textContent: '', classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, setPointerCapture: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 720 }), width: 0, height: 0 }; }
const els = {}, listeners = {};
const fx = []; // rumble effects the game asked for
const pad = { id: 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', connected: true, index: 1, vibrationActuator: { type: 'dual-rumble', playEffect: (t, p) => { fx.push([t, p.strongMagnitude, p.weakMagnitude, p.duration]); return Promise.resolve('complete'); } }, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
let plugged = true;
const win = { devicePixelRatio: 2, addEventListener: (t, f) => (listeners[t] = listeners[t] || []).push(f), matchMedia: () => ({ matches: false }) };
const sandbox = { window: win, navigator: { getGamepads: () => [null, plugged ? pad : null] }, document: { getElementById: id => (els[id] = els[id] || el()), addEventListener: noop, fonts: { load: () => Promise.resolve() }, hidden: false },
  localStorage: { getItem: (k) => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, console, Math, Object, Array, String, parseInt, Promise };
win.window = win; vm.createContext(sandbox);
vm.runInContext(js.replace(/window\.__graft = {/, 'globalThis.__graft = { pollPad,'), sandbox);
const g = sandbox.__graft;
const frame = (n = 1) => { for (let i = 0; i < n; i++) { g.pollPad(); g.update(1 / 60); g.render(); } };
const btn = (i, on) => { pad.buttons[i] = { pressed: on, value: on ? 1 : 0 }; };
frame(5); console.log('title', g.state, 'mode', g.mode);
pad.axes[0] = 1; frame(2); pad.axes[0] = 0; frame(2); console.log('stick right -> mode', g.mode);
btn(15, true); frame(2); btn(15, false); frame(2); console.log('dpad right -> mode', g.mode);
btn(0, true); frame(1); btn(0, false); frame(1); console.log('cross ->', g.state);
frame(200); const x0 = g.player.x; pad.axes[0] = -0.5; frame(30); console.log('half stick left moved', (x0 - g.player.x).toFixed(1));
pad.axes[0] = -1; const x1 = g.player.x; frame(30); console.log('full stick left moved', (x1 - g.player.x).toFixed(1)); pad.axes[0] = 0;
btn(5, true); const x2 = g.player.x; btn(15, true); frame(30); btn(15, false); btn(5, false); console.log('R1 + dpad right moved', (g.player.x - x2).toFixed(1));
btn(9, true); frame(1); btn(9, false); frame(1); console.log('options ->', g.state);
btn(9, true); frame(1); btn(9, false); frame(1); console.log('options ->', g.state);
let rel = 0; const orig = sandbox.release; 
btn(0, true); frame(2); btn(0, false); frame(2); console.log('cross tap in play: state', g.state, 'stats', JSON.stringify(g.stats));
console.log('rumble effects so far', fx.length, fx.length ? 'first ' + JSON.stringify(fx[0]) : '');
const nf = fx.length; btn(11, true); frame(1); btn(11, false); frame(1); console.log('R3 -> rumble off; toggle buzz', fx.length - nf);
plugged = false; frame(3); console.log('unplugged ok', g.state);
if (g.fill) { plugged = true; g.fill(5); frame(1); btn(0, true); frame(2); btn(0, false); frame(2); console.log('pad tap with full shell -> rings', g.ring(0), g.ring(1), g.ring(2), 'releases', g.stats.releases);
  g.fill(5); btn(2, true); frame(90); btn(2, false); frame(2); console.log('pad hold square -> overgrowths', g.stats.overgrowths, 'rings', g.ring(0), g.ring(1), g.ring(2)); }
// options: open from pause with Triangle, turn the music down, rebind release to Triangle, back out
const tap = (i) => { btn(i, true); frame(1); btn(i, false); frame(1); };
if (g.state !== 'paused') { tap(9); }
tap(3); console.log('triangle on pause ->', g.state, 'row', g.opt.row);
tap(13); tap(14); tap(14); tap(14); console.log('music row', g.opt.row, 'music vol', g.musVol);
for (let i = 0; i < 5; i++) tap(13); console.log('row', g.opt.row); tap(0); console.log('page', g.opt.page, 'col', g.opt.col);
for (let i = 0; i < 5; i++) tap(13); tap(0); console.log('listening', JSON.stringify(g.opt.listen)); tap(3); console.log('release pad ->', JSON.stringify(g.padBind.release), 'listen', g.opt.listen);
tap(1); tap(1); console.log('back ->', g.state);
