// ---------- sound effects: layered, filtered and sent into a small room ----------
let sfxBus = null, verbSend = null;
function buildSfxBus() {
  sfxBus = actx.createGain(); sfxBus.gain.value = 1; sfxBus.connect(master);
  // a short, dark generated room so hits have space around them
  const len = Math.floor(actx.sampleRate * 1.3), ir = actx.createBuffer(2, len, actx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const conv = actx.createConvolver(); conv.buffer = ir;
  const tone2 = actx.createBiquadFilter(); tone2.type = 'lowpass'; tone2.frequency.value = 4200;
  verbSend = actx.createGain(); verbSend.gain.value = 0.22;
  verbSend.connect(conv); conv.connect(tone2); tone2.connect(master);
}
function now0(delay) { return actx.currentTime + (delay || 0); }
// oscillator voice: pitch sweep f0 -> f1, optional filter, optional room send
function sv(type, f0, f1, dur, vol, o) {
  if (!actx || muted || !sfxBus) return;
  o = o || {};
  const at = now0(o.delay), osc = actx.createOscillator(), g = actx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f0, at);
  if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + (o.sweep || dur));
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (o.attack || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let head = osc;
  if (o.lp) { const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, at); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, at + dur); if (o.q) f.Q.value = o.q; head.connect(f); head = f; }
  head.connect(g); g.connect(sfxBus); if (o.verb) { const s = actx.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(verbSend); }
  osc.start(at); osc.stop(at + dur + 0.05);
}
// noise voice: filter type, frequency sweep f0 -> f1
function sn(dur, vol, type, f0, f1, o) {
  if (!actx || muted || !sfxBus || !noiseBuf) return;
  o = o || {};
  const at = now0(o.delay), src = actx.createBufferSource(); src.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, at); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, at + dur); if (o.q) f.Q.value = o.q;
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (o.attack || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f); f.connect(g); g.connect(sfxBus); if (o.verb) { const s = actx.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(verbSend); }
  src.start(at, Math.random() * 0.6); src.stop(at + dur + 0.05);
}
const PENT = [0, 3, 5, 7, 10];
function crackle(n, spread, vol, delay) { for (let i = 0; i < n; i++) sn(0.012 + Math.random() * 0.02, vol * (0.5 + Math.random() * 0.5), 'bandpass', 1500 + Math.random() * 4000, 0, { q: 2, delay: (delay || 0) + Math.random() * spread }); }
const sfx = {
  // your gun: a soft hiss and a tiny pluck, quiet because it never stops
  shot() { if (!gate('shot', 110)) return; sn(0.035, 0.035, 'bandpass', 3200, 1800, { q: 1.5 }); sv('sine', 900, 480, 0.035, 0.018); },
  // a seed taking root: a wet squelch, a pitch chirp and a pentatonic pluck that climbs as the shell fills
  // a graft taking hold: a servo clamp and metal tick (tech) fused with a wet bio squelch and thump (organic),
  // tuned to a pentatonic note so a fast graze streak plays a rising phrase
  graft(n) {
    if (!gate('graft', 30)) return;
    const idx = Math.max(0, n - 1), m = 66 + PENT[idx % 5] + 12 * (Math.floor(idx / 5) % 3), f = midi(m);
    sv('square', f * 4, f * 1.5, 0.035, 0.022, { lp: 5000 });                 // servo clamp
    sn(0.012, 0.05, 'bandpass', 5200, 0, { q: 9 });                           // metal tick
    sn(0.07, 0.07, 'bandpass', 420, 1900, { q: 6, delay: 0.008 });            // squelch
    sv('sawtooth', 140, 520, 0.06, 0.035, { lp: 700, lp1: 1600, q: 7, delay: 0.01 }); // wet "glup"
    sv('sine', 130, 70, 0.07, 0.07, { delay: 0.012 });                        // bio thump
    sv('triangle', f, f, 0.24, 0.06, { verb: 0.5, delay: 0.02 });             // the note
    sv('sine', f * 2.01, f * 2, 0.14, 0.018, { verb: 0.4, delay: 0.02 });
  },
  // the whole shell is grafted: a ~1.7 s signature. A rising bio-mechanical swell, a two-stage metal lock,
  // a heartbeat, then a shimmering chord over a sub drop.
  fullGraft() {
    if (!gate('fullGraft', 600)) return;
    sn(0.6, 0.09, 'bandpass', 300, 5200, { q: 2.5, attack: 0.45 });                 // swell
    sv('sawtooth', 55, 220, 0.6, 0.05, { lp: 400, lp1: 3000, q: 6, attack: 0.5 });  // rising organ growl
    for (const d of [0.6, 0.72]) {                                                   // lock, lock
      sn(0.05, 0.16, 'bandpass', 2300, 1800, { q: 10, delay: d });
      sv('square', 880, 220, 0.05, 0.05, { lp: 3000, delay: d });
      crackle(3, 0.02, 0.08, d);
    }
    for (const d of [0.78, 0.98]) sv('sine', 95, 45, 0.18, 0.22, { delay: d });      // lub-dub
    sv('sine', 80, 38, 1.1, 0.2, { delay: 0.6 });                                    // sub drop
    const notes = [66, 69, 71, 73, 78, 81];                                           // F# pentatonic climb into the chord
    notes.forEach((m, i) => sv('triangle', midi(m), midi(m), 1.1 - i * 0.08, 0.05, { verb: 0.8, delay: 0.62 + i * 0.045 }));
    for (const m of [78, 85, 90]) sv('sine', midi(m) * 1.003, midi(m), 1.3, 0.025, { verb: 0.9, delay: 0.9, attack: 0.08 });
  },
  graze() { if (gate('graze', 50)) sn(0.025, 0.04, 'highpass', 6500, 9000); },
  // a graft breaking: brittle crunch grains, a glassy ring and a dull knock
  crack() {
    if (!gate('crack', 45)) return;
    crackle(4, 0.025, 0.22);
    sn(0.09, 0.16, 'bandpass', 4200, 2200, { q: 3 });
    sv('sine', 2350, 2200, 0.09, 0.05, { verb: 0.6 });
    sv('triangle', 190, 90, 0.08, 0.12);
  },
  // firing the shell: a rising whoosh, a sub drop and a shimmer that grows with the size of the release
  release(n) {
    const k = clamp(n / 36, 0, 1), d = 0.3 + k * 0.45;
    sn(d, 0.18 + k * 0.22, 'bandpass', 380, 4200, { q: 1.4, attack: 0.03, verb: 0.5 });
    sn(0.06, 0.25, 'highpass', 1500, 0);
    sv('sine', 95, 34, 0.5 + k * 0.6, 0.45 + k * 0.25, { attack: 0.01 });
    sv('sawtooth', 190, 60, 0.3 + k * 0.3, 0.08 + k * 0.08, { lp: 900, lp1: 200 });
    const layers = 1 + Math.floor(k * 5);
    for (let i = 0; i < layers; i++) sv('triangle', midi(71 + [0, 7, 12, 15, 19, 24][i]), 0, 0.35 + k * 0.4, 0.05, { delay: i * 0.045, verb: 0.8 });
  },
  overgrowth() {
    this.release(36);
    [59, 66, 71, 74, 78].forEach((m, i) => { sv('sawtooth', midi(m), 0, 1.8, 0.05, { delay: 0.05 + i * 0.03, attack: 0.25, lp: 600, lp1: 3500, verb: 1 }); sv('sawtooth', midi(m) * 1.006, 0, 1.8, 0.04, { delay: 0.06 + i * 0.03, attack: 0.25, lp: 600, lp1: 3500, verb: 1 }); });
    sn(1.6, 0.25, 'highpass', 3000, 8000, { attack: 0.4, verb: 1 });
  },
  // gun hitting an enemy: a chitin tick
  hit() { if (!gate('hit', 55)) return; sn(0.025, 0.07, 'bandpass', 3600, 2400, { q: 5 }); sv('square', 520, 300, 0.025, 0.012, { lp: 2000 }); },
  // shots bouncing off something you can't hurt yet: a hard metallic ring
  ping() { if (!gate('ping', 70)) return; sv('sine', 2400, 2300, 0.12, 0.035, { verb: 0.5 }); sv('sine', 3620, 3500, 0.08, 0.02); sn(0.015, 0.06, 'highpass', 5000, 0); },
  // explosions: a crack, a body that closes down, a sub thump, crackle and a wet splat
  boom(big) {
    if (!big && !gate('boom', 45)) return;
    const d = big ? 1.3 : 0.5;
    sn(0.05, big ? 0.5 : 0.32, 'highpass', 1200, 0);
    sn(d, big ? 0.55 : 0.32, 'lowpass', big ? 2600 : 3200, 160, { verb: big ? 0.9 : 0.4 });
    sv('sine', big ? 120 : 160, 32, big ? 0.9 : 0.35, big ? 0.6 : 0.35);
    sn(0.18, big ? 0.22 : 0.14, 'bandpass', 650, 280, { q: 2 });
    crackle(big ? 14 : 5, big ? 0.7 : 0.25, big ? 0.14 : 0.1, 0.03);
  },
  // the carrier catapult: a turbine spooling up, then the shuttle's kick, a sub hit and a long air tear
  spool() { sv('sawtooth', 160, 1200, 1.2, 0.025, { lp: 700, lp1: 4200, sweep: 1.15, attack: 0.6 }); sv('sine', 80, 330, 1.2, 0.05, { sweep: 1.15, attack: 0.5 }); sn(1.15, 0.035, 'bandpass', 300, 2400, { q: 2, attack: 0.6 }); },
  launch() {
    sn(0.06, 0.32, 'lowpass', 2600, 300); sv('sine', 130, 34, 0.55, 0.38, { verb: 0.5 }); sv('square', 240, 60, 0.28, 0.06, { lp: 900 });
    sn(1.5, 0.14, 'bandpass', 3200, 420, { q: 0.8, verb: 0.6 }); sv('sawtooth', 1200, 300, 1.2, 0.02, { lp: 2400, verb: 0.5 }); crackle(8, 0.35, 0.06);
  },
  // losing your ship: the explosion plus a long wilting glide down
  die() {
    this.boom(true);
    sv('sawtooth', 520, 45, 1.4, 0.12, { lp: 2400, lp1: 160, q: 6, verb: 0.8 });
    sv('sawtooth', 524, 46, 1.4, 0.08, { lp: 2400, lp1: 160, q: 6 });
  },
  // warning: an organic two-tone siren through a resonant filter
  alarm() { for (let i = 0; i < 3; i++) { sv('sawtooth', 600, 620, 0.24, 0.07, { delay: i * 0.5, lp: 2600, q: 8, verb: 0.6 }); sv('sawtooth', 405, 415, 0.24, 0.07, { delay: i * 0.5 + 0.25, lp: 1800, q: 8, verb: 0.6 }); } },
  oneup() { [71, 78, 83, 90].forEach((m, i) => { sv('triangle', midi(m), 0, 0.3, 0.07, { delay: i * 0.07, verb: 0.8 }); sv('sine', midi(m + 12), 0, 0.2, 0.025, { delay: i * 0.07 }); }); },
  // a bloom mine bursting: a pop and a spray of seeds
  bloom() { sn(0.04, 0.3, 'highpass', 900, 0); sv('sine', 220, 520, 0.18, 0.12, { verb: 0.5 }); crackle(6, 0.12, 0.08); },
  // an enemy firing thorns: a sharp rising zip
  thorn() { if (!gate('thorn', 90)) return; sn(0.07, 0.07, 'highpass', 3000, 7000); sv('square', 900, 2100, 0.06, 0.02, { lp: 3000 }); },
  chainDown() { sv('square', 420, 180, 0.3, 0.05, { lp: 1600, lp1: 300 }); sv('square', 424, 182, 0.3, 0.04, { lp: 1600, lp1: 300 }); },
};
function setMuted(m) {
  muted = m; store('graft.mute', m ? '1' : '0');
  if (master) master.gain.value = m ? 0 : 0.45;
  btnMute.setAttribute('aria-pressed', m ? 'false' : 'true');
}
function setMusic(on) {
  musicOn = on; store('graft.music', on ? '1' : '0');
  if (musicGain) musicGain.gain.value = on ? MUSIC_VOL : 0;
  btnMusic.setAttribute('aria-pressed', on ? 'true' : 'false');
}
setMuted(muted); setMusic(musicOn);

