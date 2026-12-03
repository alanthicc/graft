// Mock Web Audio: checks every scheduled value is finite and ramps target positive values, counts nodes per second of music.
const fs = require('fs'), vm = require('vm');
const js = fs.readFileSync(process.argv[2], 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {}; let nodes = 0, now = 0, errors = [];
function chk(name, v, t) { if (typeof v !== 'number' || !isFinite(v)) errors.push(name + ' non-finite ' + v); if (t !== undefined && (!isFinite(t) || t < now - 0.001)) errors.push(name + ' bad time ' + t + ' now ' + now); }
function param(v) { return { value: v, setValueAtTime(x, t) { chk('set', x, t); }, exponentialRampToValueAtTime(x, t) { chk('exp', x, t); if (x <= 0) errors.push('exp ramp to ' + x); }, linearRampToValueAtTime(x, t) { chk('lin', x, t); }, cancelScheduledValues() {}, setTargetAtTime(x, t) { chk('tgt', x, t); } }; }
function node(extra) { nodes++; return Object.assign({ connect(d) { if (!d) errors.push('connect to undefined'); return d; }, start(t) { if (t !== undefined) chk('start', t, t); }, stop(t) { chk('stop', t); } }, extra); }
class AC {
  constructor() { this.sampleRate = 48000; this.state = 'running'; this.destination = node({}); }
  get currentTime() { return now; }
  resume() {}
  createGain() { return node({ gain: param(1) }); }
  createOscillator() { return node({ type: '', frequency: param(440), setPeriodicWave(w) { if (!w || !w.periodic) errors.push('bad periodic wave'); } }); }
  createPeriodicWave(re, im) { if (re.length !== im.length) errors.push('periodic length'); for (const v of im) chk('wave', v); return { periodic: true }; }
  createBiquadFilter() { return node({ type: '', frequency: param(350), Q: param(1), gain: param(0) }); }
  createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
  createBufferSource() { return node({ buffer: null }); }
  createWaveShaper() { return node({ curve: null, oversample: '' }); }
  createStereoPanner() { return node({ pan: param(0) }); }
  createDelay() { return node({ delayTime: param(0) }); }
  createConvolver() { return node({ buffer: null }); }
  createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }); }
}
const grad = { addColorStop: noop };
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => grad; return noop; }, set(o, k, v) { o[k] = v; return true; } });
function el() { return { style: {}, classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 720, top: 0 }) }; }
const els = {}, L = {}; let intervalFn = null;
const win = { devicePixelRatio: 1, addEventListener: (t, f) => (L[t] = L[t] || []).push(f), matchMedia: () => ({ matches: false }), AudioContext: AC };
const sb = { window: win, document: { getElementById: id => (els[id] = els[id] || el()), addEventListener: noop, fonts: { load: () => Promise.resolve() } }, localStorage: { getItem: (k) => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => now * 1000 }, requestAnimationFrame: noop, matchMedia: win.matchMedia, setInterval: (f) => { intervalFn = f; }, console, Math, Object, Array, String, parseInt, Promise, Float32Array };
win.window = win; vm.createContext(sb); vm.runInContext(js.replace(/window\.__graft/, 'globalThis.__graft'), sb);
const g = sb.__graft, key = (c, d) => (L[d ? 'keydown' : 'keyup'] || []).forEach(f => f({ code: c, preventDefault: noop, repeat: false }));
key('KeyA', true); key('KeyA', false); // starts audio on title
function run(sec, tag) { const n0 = nodes; for (let i = 0; i < sec * 40; i++) { now += 0.025; intervalFn && intervalFn(); if (i % 2 === 0) g.update(1 / 80); } console.log(tag, 'nodes/sec', Math.round((nodes - n0) / sec), 'errors', errors.length, errors.slice(0, 3)); }
run(10, 'title');
key('Enter', true); key('Enter', false); run(1, 'hangar');
key('Enter', true); key('Enter', false);
for (let i = 0; i < 40; i++) g.player.inv = 99;
run(60, 'stage');
console.log('state', g.state, 'stageT', g.stageT.toFixed(1));
for (const name of ['vault', 'hive', 'corona', 'heart', 'root', 'boss', 'bwarden', 'bmatriarch', 'bcorona', 'bfirst', 'broot', 'title']) {
  const s = g.songs[name], sd = 60 / s.bpm / 4, steps = s.form.length * 64; const n0 = nodes;
  for (let i = 0; i < steps; i++) { now += sd; g.playStep(s, i, now + 0.05, sd); }
  console.log(name, 'loop', (steps * sd).toFixed(1) + 's', 'nodes/sec', Math.round((nodes - n0) / (steps * sd)), 'errors', errors.length, errors.slice(0, 3));
}

let n0 = nodes;
for (const k of Object.keys(g.sfx)) { now += 0.5; if (k === 'graft') for (let i = 1; i <= 36; i++) { now += 0.05; g.sfx.graft(i); } else if (k === 'release') { g.sfx.release(3); now += 0.5; g.sfx.release(36); } else g.sfx[k](true); }
console.log('sfx all', Object.keys(g.sfx).length, 'nodes', nodes - n0, 'errors', errors.length, errors.slice(0, 3));
