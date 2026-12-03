// Recorded announcer clips: a line that has a clip plays it through Web Audio (decoded up front), a bigger line cuts
// a smaller one, a smaller one is skipped while a clip plays, and a line with no clip still uses the browser voice.
// Mock Web Audio and speechSynthesis, no real sound.
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8'), src = html.match(/<script>([\s\S]*)<\/script>/)[1];
const VS = JSON.parse(src.match(/const VOICE_SRC = (\{.*?\});\n/)[1]);
const sig = u8 => { let h = u8.length; for (let i = 0; i < u8.length; i++) h = (h * 31 + u8[i]) >>> 0; return h; };
const byS = {}; for (const k in VS) byS[sig(Buffer.from(VS[k].split(',')[1], 'base64'))] = k;
// recorded sound effects decode through the same context; they count as known, but aren't voice clips
const SX = (src.match(/const SFX_SRC = (\{.*?\});\n/) || [])[1]; const sxS = new Set(); if (SX) for (const v of Object.values(JSON.parse(SX))) sxS.add(sig(Buffer.from(v.split(',')[1], 'base64')));
const noop = () => {}; let now = 0; const played = [], spoken = [], errors = []; let ttsSpeaking = false, cancels = 0;
const param = v => ({ value: v, setValueAtTime: noop, exponentialRampToValueAtTime: noop, linearRampToValueAtTime: noop, cancelScheduledValues: noop, setTargetAtTime: noop });
const node = extra => Object.assign({ connect(d) { if (!d) errors.push('connect to undefined'); return d; }, start: noop, stop: noop }, extra);
class AC {
  constructor() { this.sampleRate = 48000; this.state = 'running'; this.destination = node({}); }
  get currentTime() { return now; }
  resume() {}
  createGain() { return node({ gain: param(1) }); }
  createOscillator() { return node({ type: '', frequency: param(440), setPeriodicWave: noop }); }
  createPeriodicWave() { return {}; }
  createBiquadFilter() { return node({ type: '', frequency: param(350), Q: param(1), gain: param(0) }); }
  createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
  createBufferSource() { return node({ buffer: null, start() { if (this.buffer && this.buffer.vo) played.push({ k: this.buffer.vo, at: now }); }, stop() { if (this.buffer && this.buffer.vo) played.push({ k: this.buffer.vo, stop: true, at: now }); } }); }
  createWaveShaper() { return node({ curve: null }); }
  createStereoPanner() { return node({ pan: param(0) }); }
  createDelay() { return node({ delayTime: param(0) }); }
  createConvolver() { return node({ buffer: null }); }
  createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }); }
  decodeAudioData(a) { const h = sig(new Uint8Array(a)), k = byS[h]; if (!k && !sxS.has(h)) errors.push('decoded unknown clip'); return Promise.resolve({ vo: k, duration: 1, length: 44100, sampleRate: 44100, getChannelData: () => new Float32Array(44100) }); }
}
const ss = { get speaking() { return ttsSpeaking; }, speak(u) { spoken.push(u.text); ttsSpeaking = true; }, cancel() { cancels++; ttsSpeaking = false; }, getVoices: () => [] };
function Utt(t) { this.text = t; }
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => ({ addColorStop: noop }); return noop; }, set(o, k, v) { o[k] = v; return true; } });
const el = () => ({ style: {}, classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 720, top: 0 }) });
const els = {}, L = {}; let tick = null;
const win = { devicePixelRatio: 1, addEventListener: (t, f) => (L[t] = L[t] || []).push(f), matchMedia: () => ({ matches: false }), AudioContext: AC, speechSynthesis: ss };
const sb = { window: win, speechSynthesis: ss, SpeechSynthesisUtterance: Utt, atob: s => Buffer.from(s, 'base64').toString('latin1'), fetch: () => Promise.resolve({ ok: false }), document: { getElementById: id => (els[id] = els[id] || el()), addEventListener: noop, fonts: { load: () => Promise.resolve() } }, localStorage: { getItem: k => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => now * 1000 }, requestAnimationFrame: noop, matchMedia: win.matchMedia, setInterval: f => { tick = f; }, console, Math, Object, Array, String, JSON, parseInt, Promise, Float32Array, Uint8Array, Error };
win.window = win; vm.createContext(sb);
vm.runInContext(src.replace(/window\.__graft/, 'globalThis.__graft'), sb);
const g = sb.__graft, key = (c, d) => (L[d ? 'keydown' : 'keyup'] || []).forEach(f => f({ code: c, preventDefault: noop, repeat: false }));
const run = async sec => { for (let i = 0; i < sec * 40; i++) { now += 0.025; tick && tick(); if (i % 2 === 0) g.update(1 / 80); if (i % 8 === 0) await new Promise(r => setImmediate(r)); } };
const flush = () => new Promise(r => setImmediate(r));
(async () => {
  const keys = Object.keys(VS); let ok = true; const chk = (name, c) => { console.log(name, c ? 'OK' : 'FAIL'); if (!c) ok = false; };
  console.log('clips', keys.length, keys.join(' '));
  key('KeyA', true); key('KeyA', false); await run(1);
  key('Enter', true); key('Enter', false); await run(0.5);
  key('Enter', true); key('Enter', false); for (let i = 0; i < 40; i++) g.player.inv = 99;
  await run(5);
  if (VS.vo_stage1) chk('stage 1 intro plays the recorded clip, not the browser voice', played.some(p => p.k === 'vo_stage1' && !p.stop) && !spoken.some(s => /Stage one/.test(s)));
  now += 3; played.length = 0; spoken.length = 0;
  g.say('Warning.', 4); await flush();
  chk('a line with a clip plays it', played.some(p => p.k === 'vo_warning' && !p.stop) && !spoken.length);
  g.say('Weavers.', 3); await flush();
  chk('a smaller line is skipped while a clip plays', played.filter(p => !p.stop).length === 1 && !spoken.length);
  g.say('Overgrowth!', 5); await flush();
  chk('a bigger line cuts in', played.some(p => p.k === 'vo_warning' && p.stop) && played.some(p => p.k === 'vo_overgrowth' && !p.stop));
  now += 2; ttsSpeaking = false;
  // every scripted line has a clip now (Dec 3), so use a line that has none
  g.say('Testing one two.', 3); await flush();
  chk('a line with no clip falls back to the browser voice', spoken.includes('Testing one two.'));
  g.say('Solar flare.', 3); await flush();
  chk('a clip line cuts the browser voice', cancels > 0 && played.some(p => p.k === 'vo_flare' && !p.stop));
  console.log('errors', errors.length);
  if (!ok || errors.length) process.exitCode = 1;
})();
