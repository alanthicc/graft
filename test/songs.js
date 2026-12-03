// Recorded songs: with song files listed, the title and stage play them looping through musicGain and the band stays
// quiet; a file that fails to load falls back to the coded music. Mock Web Audio and fetch, no real sound.
const fs = require('fs'), vm = require('vm');
const src = fs.readFileSync(process.argv[2], 'utf8').match(/<script>([\s\S]*)<\/script>/)[1];
function trial(files, bad, drop) {
  const noop = () => {}; let now = 0, oscs = 0, errors = [], loops = [];
  const param = v => ({ value: v, setValueAtTime: noop, exponentialRampToValueAtTime: noop, linearRampToValueAtTime: noop, cancelScheduledValues: noop, setTargetAtTime: noop });
  const node = extra => Object.assign({ connect(d) { if (!d) errors.push('connect to undefined'); return d; }, start: noop, stop: noop }, extra);
  class AC {
    constructor() { this.sampleRate = 48000; this.state = 'running'; this.destination = node({}); }
    get currentTime() { return now; }
    resume() {}
    createGain() { return node({ gain: param(1) }); }
    createOscillator() { oscs++; return node({ type: '', frequency: param(440), setPeriodicWave: noop }); }
    createPeriodicWave() { return {}; }
    createBiquadFilter() { return node({ type: '', frequency: param(350), Q: param(1), gain: param(0) }); }
    createBuffer(c, n) { const d = new Float32Array(n); return { getChannelData: () => d }; }
    createBufferSource() { const s = node({ buffer: null, start(t, off) { if (this.buffer && this.buffer.song) loops.push({ song: this.buffer.song, loop: this.loop, ls: this.loopStart, le: this.loopEnd, off }); } }); return s; }
    createWaveShaper() { return node({ curve: null }); }
    createStereoPanner() { return node({ pan: param(0) }); }
    createDelay() { return node({ delayTime: param(0) }); }
    createConvolver() { return node({ buffer: null }); }
    createDynamicsCompressor() { return node({ threshold: param(0), knee: param(0), ratio: param(1), attack: param(0), release: param(0) }); }
    decodeAudioData(a) { // 10 s of "song" with 1 s of silence at each end
      const sr = 44100, d = new Float32Array(sr * 10); for (let i = sr; i < sr * 9; i++) d[i] = Math.sin(i / 20) * 0.5;
      return Promise.resolve({ song: a.name, sampleRate: sr, duration: 10, length: d.length, getChannelData: () => d });
    }
  }
  const fetch = url => Promise.resolve(bad.some(b => url.includes(b)) ? { ok: false } : { ok: true, arrayBuffer: () => Promise.resolve({ name: url }) });
  const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (/^create/.test(k)) return () => ({ addColorStop: noop }); return noop; }, set(o, k, v) { o[k] = v; return true; } });
  const el = () => ({ style: {}, classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 400, height: 720, top: 0 }) });
  const els = {}, L = {}; let tick = null;
  const win = { devicePixelRatio: 1, addEventListener: (t, f) => (L[t] = L[t] || []).push(f), matchMedia: () => ({ matches: false }), AudioContext: AC };
  const sb = { window: win, fetch, document: { getElementById: id => (els[id] = els[id] || el()), addEventListener: noop, fonts: { load: () => Promise.resolve() } }, localStorage: { getItem: k => (k === 'graft.story' ? '0' : k === 'graft.lesson' ? '1' : null), setItem: noop }, performance: { now: () => now * 1000 }, requestAnimationFrame: noop, matchMedia: win.matchMedia, setInterval: f => { tick = f; }, console, Math, Object, Array, String, JSON, parseInt, Promise, Float32Array, Error };
  win.window = win; vm.createContext(sb);
  vm.runInContext(src.replace(/const SONG_FILES = \{.*?\};/, 'const SONG_FILES = ' + JSON.stringify(files) + ';').replace(/window\.__graft/, 'globalThis.__graft'), sb);
  const g = sb.__graft, key = (c, d) => (L[d ? 'keydown' : 'keyup'] || []).forEach(f => f({ code: c, preventDefault: noop, repeat: false }));
  const run = async sec => { const o = oscs; for (let i = 0; i < sec * 40; i++) { now += 0.025; tick && tick(); if (i % 2 === 0) g.update(1 / 80); if (i % 8 === 0) await new Promise(r => setImmediate(r)); } return Math.round((oscs - o) / sec); };
  return (async () => {
    key('KeyA', true); key('KeyA', false);
    if (drop) (L.drop || []).forEach(f => f({ preventDefault: noop, dataTransfer: { files: drop.map(n => ({ name: n, arrayBuffer: () => Promise.resolve({ name: 'drop/' + n }) })) } }));
    const title = await run(6);
    key('Enter', true); key('Enter', false); await run(0.5);
    key('Enter', true); key('Enter', false); for (let i = 0; i < 40; i++) g.player.inv = 99;
    const stage = await run(20);
    return { title, stage, loops, errors, state: g.state };
  })();
}
(async () => {
  const files = { title: { src: 'music/title.mp3' }, stage1: { src: 'music/stage1.mp3', loopStart: 2, loopEnd: 8 }, boss1: { src: 'music/boss1.mp3' } };
  const a = await trial(files, []);
  const t = a.loops.find(l => l.song.includes('title')), s = a.loops.find(l => l.song.includes('stage1'));
  const okA = t && t.loop && Math.abs(t.ls - 1) < 0.01 && Math.abs(t.le - 9) < 0.01 && s && s.loop && s.ls === 2 && s.le === 8 && s.off < 1.01 && a.stage < 5;
  console.log('songs: title', t ? `loop ${t.ls.toFixed(2)}-${t.le.toFixed(2)}` : 'MISSING', 'stage1', s ? `loop ${s.ls}-${s.le} from ${s.off.toFixed(2)}` : 'MISSING', 'band osc/sec on stage', a.stage, 'errors', a.errors.length, okA ? 'OK' : 'FAIL');
  const b = await trial(files, ['stage1']);
  const okB = b.stage > 20 && !b.loops.some(l => l.song.includes('stage1'));
  console.log('fallback: stage1 file fails, band osc/sec on stage', b.stage, 'errors', b.errors.length, okB ? 'OK' : 'FAIL');
  const c = await trial({}, []);
  console.log('no files: band osc/sec title', c.title, 'stage', c.stage, c.stage > 20 ? 'OK' : 'FAIL');
  const d = await trial({}, [], ['title.wav', 'stage1.wav', 'notes.txt']);
  const okD = d.loops.some(l => l.song === 'drop/title.wav') && d.loops.some(l => l.song === 'drop/stage1.wav') && d.stage < 5;
  console.log('dropped files: title and stage1 play, band osc/sec on stage', d.stage, okD ? 'OK' : 'FAIL');
  if (!okD || !okA || !okB || !(c.stage > 20) || a.errors.length + b.errors.length) process.exitCode = 1;
})();
