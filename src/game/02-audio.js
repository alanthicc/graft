// ---------- audio ----------
let actx = null, master = null, musicGain = null, musLP = null, noiseBuf = null, brownBuf = null;   // Q9: musLP = dip smear
// the music sits a little under the effects, and dips for a moment under big hits (duck() below)
let MUSIC_VOL = 0.22 * musVol / 10;   // Dec 3 (Pat): the songs are mastered loud (about -10 LUFS), so 10 sits ~5 dB lower than it did
const lastSfx = {};
function gate(name, ms) { const n = performance.now(); if (n - (lastSfx[name] || 0) < ms) return false; lastSfx[name] = n; return true; }
function ensureAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const limiter = actx.createDynamicsCompressor();
    limiter.threshold.value = -6; limiter.knee.value = 2; limiter.ratio.value = 12; limiter.attack.value = 0.003; limiter.release.value = 0.15;
    limiter.connect(actx.destination);
    master = actx.createGain(); master.gain.value = muted ? 0 : 0.45; master.connect(limiter);
    const glue = actx.createDynamicsCompressor();
    glue.threshold.value = -16; glue.knee.value = 10; glue.ratio.value = 2.5; glue.attack.value = 0.02; glue.release.value = 0.25;
    // trim the rumble below the low strings so the band doesn't push the speaker into flapping
    const musHp = actx.createBiquadFilter(); musHp.type = 'highpass'; musHp.frequency.value = 38; musHp.Q.value = 0.7;
    // Dec 3 (Pat: effects quiet against the music): a gentle scoop in the music's upper mids, where the hits' punch lives
    const musScoop = actx.createBiquadFilter(); musScoop.type = 'peaking'; musScoop.frequency.value = 2400; musScoop.Q.value = 0.8; musScoop.gain.value = -3.5;
    musLP = actx.createBiquadFilter(); musLP.type = 'lowpass'; musLP.Q.value = 0.8; musLP.frequency.value = actx.sampleRate / 2 - 100;
    musicGain = actx.createGain(); musicGain.gain.value = musicOn ? MUSIC_VOL : 0; musicGain.connect(musLP); musLP.connect(musHp); musHp.connect(musScoop); musScoop.connect(glue); glue.connect(master);
    noiseBuf = actx.createBuffer(1, actx.sampleRate, actx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    // brown noise (integrated white noise): the deep rumble under explosions
    brownBuf = actx.createBuffer(1, actx.sampleRate * 2, actx.sampleRate);
    const bd = brownBuf.getChannelData(0); let lb = 0; for (let i = 0; i < bd.length; i++) { lb = (lb + 0.02 * (Math.random() * 2 - 1)) / 1.02; bd[i] = lb * 3.5; }
    buildSfxBus();
    buildBank(); bvStart();
    buildMusicBus();
    voLoad();
    setInterval(musicTick, 25);
  } catch (e) { actx = null; }
}
function tone(freq, dur, type, vol, slide, delay, dest, at) {
  if (!actx || muted) return;
  const t0 = at !== undefined ? at : actx.currentTime + (delay || 0);
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type || 'square'; o.frequency.setValueAtTime(freq, t0);
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
  g.gain.setValueAtTime(vol || 0.1, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g); g.connect(dest || sfxBus || master); o.start(t0); o.stop(t0 + dur + 0.03);
}
function noise(dur, vol, cutoff, delay, dest, at, high) {
  if (!actx || muted || !noiseBuf) return;
  const t0 = at !== undefined ? at : actx.currentTime + (delay || 0);
  const s = actx.createBufferSource(); s.buffer = noiseBuf;
  const f = actx.createBiquadFilter();
  if (high) { f.type = 'highpass'; f.frequency.setValueAtTime(high, t0); }
  else { f.type = 'lowpass'; f.frequency.setValueAtTime(cutoff || 1200, t0); f.frequency.exponentialRampToValueAtTime(80, t0 + dur); }
  const g = actx.createGain(); g.gain.setValueAtTime(vol || 0.3, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  s.connect(f); f.connect(g); g.connect(dest || master); s.start(t0); s.stop(t0 + dur + 0.05);
}
