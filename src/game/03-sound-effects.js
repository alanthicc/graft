// ---------- sound effects: layered, saturated and sent into a small room ----------
// Every effect goes through sfxBus -> a soft saturator (adds harmonics so hits cut through the guitars on any
// speaker) -> a punch compressor -> master. Explosions also feed the "dirt" bus, a hard overdrive, so their
// low end growls instead of thudding politely. Big hits duck the music for a moment.
let sfxBus = null, verbSend = null, dirtBus = null;
function curve(k) { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); } return c; }
function buildSfxBus() {
  const comp = actx.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 6; comp.ratio.value = 5; comp.attack.value = 0.002; comp.release.value = 0.12;
  const sat = actx.createWaveShaper(); sat.curve = curve(1.6); sat.oversample = '2x';
  const out = actx.createGain(); out.gain.value = 1.35;
  sfxBus = actx.createGain(); sfxBus.gain.value = sfxVol / 10;
  sfxBus.connect(sat); sat.connect(comp); comp.connect(out); out.connect(master);
  // the dirt bus: driven hard into a steep curve, then darkened so the fizz stays out of the way
  const drive = actx.createWaveShaper(); drive.curve = curve(5); drive.oversample = '4x';
  const dl = actx.createBiquadFilter(); dl.type = 'lowpass'; dl.frequency.value = 6500;
  dirtBus = actx.createGain(); dirtBus.gain.value = 1.6;
  const dOut = actx.createGain(); dOut.gain.value = 0.5;
  dirtBus.connect(drive); drive.connect(dl); dl.connect(dOut); dOut.connect(sfxBus);
  // a short, dark generated room so hits have space around them
  const len = Math.floor(actx.sampleRate * 1.6), ir = actx.createBuffer(2, len, actx.sampleRate);
  for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3.2); }
  const conv = actx.createConvolver(); conv.buffer = ir;
  const tone2 = actx.createBiquadFilter(); tone2.type = 'lowpass'; tone2.frequency.value = 4200;
  verbSend = actx.createGain(); verbSend.gain.value = 0.26;
  verbSend.connect(conv); conv.connect(tone2); tone2.connect(master);
}
// dip the music to `depth` of its level at once, hold, then let it swell back over `rel` seconds
let duckEnd = 0, duckDepth = 1;   // Q7: a deep scheduled dip (death) can't be wiped by shallow kill ducks
function duck(depth, hold, rel, delay, fall) {
  if (!actx || !musicGain || !musicOn) return;
  const now = actx.currentTime, at = now + (delay || 0), f = fall || 0.015;
  if (now < duckEnd && depth > duckDepth) return;
  duckEnd = at + f + hold + rel; duckDepth = depth;
  if (typeof smear === 'function') smear(smearHz(depth), at, Math.max(f, 0.06), hold, rel);   // Q9
  const g = musicGain.gain;
  try {
    if (g.cancelScheduledValues) g.cancelScheduledValues(now);
    const cur = Math.min(g.value, MUSIC_VOL);
    g.setValueAtTime(cur, now);
    if (delay) g.setValueAtTime(cur, at);
    g.linearRampToValueAtTime(MUSIC_VOL * depth, at + f);
    g.setValueAtTime(MUSIC_VOL * depth, at + f + hold);
    g.linearRampToValueAtTime(MUSIC_VOL, at + f + hold + rel);
  } catch (e) {}
}
// Q9: low-pass smear on every music dip, scaled by depth
function smearHz(depth) {
  if (depth <= 0.15) return 500;
  if (depth <= 0.45) return 500 + (depth - 0.15) / 0.3 * 300;
  if (depth >= 0.75) return 4000;
  return 800 * Math.pow(5, (depth - 0.45) / 0.3);
}
function smearFilters() { const a = []; if (musLP) a.push(musLP); if (typeof rec !== 'undefined' && rec && rec.lp) a.push(rec.lp); return a; }
function smear(f, at, fall, hold, rel) {
  if (!actx) return; const top = actx.sampleRate / 2 - 100;
  for (const lp of smearFilters()) try {
    const fr = lp.frequency; fr.cancelScheduledValues(at);
    fr.setValueAtTime(Math.max(200, Math.min(top, fr.value)), at);
    fr.exponentialRampToValueAtTime(Math.max(200, f), at + fall);
    fr.setValueAtTime(Math.max(200, f), at + fall + hold);
    fr.exponentialRampToValueAtTime(top, at + fall + hold + rel);
  } catch (e) {}
}
function smearSet(f, tc) {
  if (!actx) return; const at = actx.currentTime, top = actx.sampleRate / 2 - 100;
  for (const lp of smearFilters()) try { lp.frequency.cancelScheduledValues(at); lp.frequency.setTargetAtTime(f || top, at, tc); } catch (e) {}
}
function now0(delay) { return actx.currentTime + (delay || 0); }
const busOf = (o) => (o.dirt ? dirtBus : sfxBus);
// oscillator voice: pitch sweep f0 -> f1, optional filter, optional room send, o.dirt for the overdrive bus
function sv(type, f0, f1, dur, vol, o) {
  if (!actx || muted || !sfxBus) return;
  o = o || {};
  const at = now0(o.delay), osc = actx.createOscillator(), g = actx.createGain();
  osc.type = type; osc.frequency.setValueAtTime(f0, at);
  if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), at + (o.sweep || dur));
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (o.attack || 0.003)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let head = osc;
  if (o.lp) { const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, at); if (o.lp1) f.frequency.exponentialRampToValueAtTime(o.lp1, at + dur); if (o.q) f.Q.value = o.q; head.connect(f); head = f; }
  head.connect(g); g.connect(busOf(o)); if (o.verb) { const s = actx.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(verbSend); }
  osc.start(at); osc.stop(at + dur + 0.05);
}
// noise voice: filter type, frequency sweep f0 -> f1; o.brown uses the deep rumble noise
function sn(dur, vol, type, f0, f1, o) {
  if (!actx || muted || !sfxBus || !noiseBuf) return;
  o = o || {};
  const at = now0(o.delay), src = actx.createBufferSource(), buf = o.brown && brownBuf ? brownBuf : noiseBuf; src.buffer = buf;
  const f = actx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(f0, at); if (f1 && f1 !== f0) f.frequency.exponentialRampToValueAtTime(f1, at + dur); if (o.q) f.Q.value = o.q;
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (o.attack || 0.002)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  src.connect(f); f.connect(g); g.connect(busOf(o)); if (o.verb) { const s = actx.createGain(); s.gain.value = o.verb; g.connect(s); s.connect(verbSend); }
  src.start(at, Math.random() * Math.max(0.01, buf.duration - dur - 0.1)); src.stop(at + dur + 0.05);
}
// LEECH siphon voice (#11, Pat Dec 15): one managed low hum while Focus is held, never a stack of tones.
// The inhale is a short rising filtered-noise whoosh; leechVortexTick gates repeats against Focus tapping.
let leechHumVoice = null;
function leechInhaleSfx() {
  sn(0.25, 0.045, 'bandpass', 520, 2400, { q: 2.2, attack: 0.04 });
  sv('sine', 180, 420, 0.22, 0.022, { lp: 900, attack: 0.03 });
}
function leechHum(on) {
  if (!on) {
    if (!leechHumVoice) return;
    const v = leechHumVoice; leechHumVoice = null;
    try {
      const at = actx.currentTime;
      v.g.gain.cancelScheduledValues(at); v.g.gain.setValueAtTime(Math.max(0.0001, v.g.gain.value), at);
      v.g.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
      v.osc.stop(at + 0.22); v.lfo.stop(at + 0.22);
    } catch (e) {}
    return;
  }
  if (leechHumVoice || !actx || muted || !sfxBus) return;
  const at = actx.currentTime, osc = actx.createOscillator(), g = actx.createGain(), f = actx.createBiquadFilter();
  const lfo = actx.createOscillator(), lg = actx.createGain();
  osc.type = 'triangle'; osc.frequency.setValueAtTime(82, at); osc.frequency.linearRampToValueAtTime(76, at + 0.4);
  f.type = 'lowpass'; f.frequency.value = 420; f.Q.value = 0.7;
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.032, at + 0.16);
  lfo.type = 'sine'; lfo.frequency.value = 0.7; lg.gain.value = 0.007;
  osc.connect(f); f.connect(g); g.connect(sfxBus); lfo.connect(lg); lg.connect(g.gain);
  osc.start(at); lfo.start(at);
  leechHumVoice = { osc, g, lfo };
}
// v37: one voice of the Choir: a buzzing reed through two vowel formants that slide from "ah" to a thin "ee",
// a slow wide vibrato, a scoop up into the note and a sag off the end, sent long into the room
function choirVoice(f, dur, vol, delay, sag) {
  if (!actx || muted || !sfxBus) return;
  const at = now0(delay), osc = actx.createOscillator(), g = actx.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(f * 0.92, at); osc.frequency.exponentialRampToValueAtTime(f, at + 0.14);
  osc.frequency.setValueAtTime(f, at + dur * 0.6); osc.frequency.exponentialRampToValueAtTime(f * (sag || 0.86), at + dur);
  const lfo = actx.createOscillator(), lg = actx.createGain(); lfo.frequency.value = 4.6 + Math.random() * 1.4; lg.gain.value = f * 0.03; lfo.connect(lg); lg.connect(osc.frequency);
  const f1 = actx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 7; f1.frequency.setValueAtTime(780, at); f1.frequency.exponentialRampToValueAtTime(330, at + dur);
  const f2 = actx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 9; f2.frequency.setValueAtTime(1150, at); f2.frequency.exponentialRampToValueAtTime(2500, at + dur);
  // the narrow formants pass only a sliver of the reed, so they get a big make-up gain; a low-passed share of the
  // dry reed gives the voice a body under them
  const g2 = actx.createGain(); g2.gain.value = 0.7 * 6; const g1 = actx.createGain(); g1.gain.value = 6;
  const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900; const gd = actx.createGain(); gd.gain.value = 0.35;
  osc.connect(f1); f1.connect(g1); g1.connect(g); osc.connect(f2); f2.connect(g2); g2.connect(g); osc.connect(lp); lp.connect(gd); gd.connect(g);
  g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + 0.09); g.gain.setValueAtTime(vol, at + dur * 0.55); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  g.connect(sfxBus); const s = actx.createGain(); s.gain.value = 0.9; g.connect(s); s.connect(verbSend);
  osc.start(at); osc.stop(at + dur + 0.05); lfo.start(at); lfo.stop(at + dur + 0.05);
}
function crackle(n, spread, vol, delay) { for (let i = 0; i < n; i++) sn(0.012 + Math.random() * 0.02, vol * (0.5 + Math.random() * 0.5), 'bandpass', 1500 + Math.random() * 4000, 0, { q: 2, delay: (delay || 0) + Math.random() * spread }); }
let chackAt = 0, chackN = 0, latchRun = 0;
// v36b: which voice a graft plays (Options, GRAFT SOUND): Pat's three bio-tech voices, or the v33 chack
const GRAFT_SNDS = ['CHITIN', 'SYNAPSE', 'FERRO', 'CHACK', 'KA-CHUNK', 'BITE', 'MAW', 'RIVET', 'SINEW', 'GRISTLE', 'ANVIL', 'GRAFT A'];   // Dec 1: BITE to ANVIL play on the clamp (03e-graft-voice.js)
let ringLockPending = false;   // v35: set when a graft fills a whole ring, so the next KA-CHUNK lands the heavy ring lock
let graftSnd = (() => { const v = parseInt(store('graft.graftsnd2'), 10); return v >= 0 && v < GRAFT_SNDS.length ? v : GRAFT_SNDS.indexOf('GRAFT A'); })();   // Dec 3: Pat's recorded graft is the default (new key, so it reaches everyone once)
const sfx = {
  // your gun: a soft hiss and a tiny pluck, quiet because it never stops
  // your gun: a tight, punchy pulse with a little kick under it, short so it never smears
  shot() {
    if (!gate('shot', 100)) return;
    if (bank('sx_gun', 0.2, { vary: 0.06 })) return;   // Dec 3: Pat's recorded gun
    if (bank('shot', 0.13, { lp: 5200, vary: 0.08 })) return;
    sn(0.04, 0.09, 'bandpass', 2600, 1300, { q: 1.8 });
    sv('square', 1500, 320, 0.045, 0.035, { lp: 3600 });
    sv('sine', 210, 90, 0.04, 0.09);
  },
  // a seed taking root: a wet squelch, a pitch chirp and a pentatonic pluck that climbs as the shell fills
  // a graft taking hold: a servo clamp and metal tick (tech) fused with a wet bio squelch and thump (organic),
  // tuned to a pentatonic note so a fast graze streak plays a rising phrase
  graft(n, x) {
    // v33: each graft is a "chack". Grafts that land close together are spaced into an even trill (never closer than
    // 52 ms apart, never queued more than a third of a second ahead), and the pitch climbs a little with every link
    // of the streak, so a run of grafts goes "chack chack chack chack" and tightens upward. Alternate hits lean left
    // and right so the trill has some width.
    if (!actx || muted) return;
    if (gvOn()) { ringLockPending = false; gvCatch(x); return; }   // the new voices hit on the clamp, not here
    const kind = GRAFT_SNDS[graftSnd], lockNow = ringLockPending; ringLockPending = false;
    const now = actx.currentTime, gap = kind === 'CHACK' ? 0.052 : kind === 'KA-CHUNK' ? 0.056 : 0.062;
    let at = Math.max(now, chackAt + gap);
    if (at - now > 0.34) return;
    if (kind !== 'CHACK' && kind !== 'KA-CHUNK') {
      // a bio-tech latch: each link of a run climbs Pat's dark scale, and the twelfth lands the carapace lock
      latchRun = at - chackAt > 0.2 ? 0 : latchRun + 1; chackAt = at; chackN++;
      const name = 'bio_' + GRAFT_SNDS[graftSnd].toLowerCase() + '_' + Math.min(latchRun, 9), pan = panX(x) + (chackN % 2 ? 0.1 : -0.1);
      if (bank(name, 0.55, { pan, vary: 0, verb: 0.06, delay: at - now })) {
        if (latchRun === 11) bank('bioLock', 0.6, { pan: panX(x), vary: 0, verb: 0.1, delay: at - now });
        return;
      }
    }
    chackAt = at; chackN++;
    const run = Math.min(typeof streak === 'number' ? streak : 0, 24), rate = 1 + run * 0.018, side = chackN % 2 ? 0.12 : -0.12;
    if (kind === 'KA-CHUNK') {
      // a light "ka-chunk" per graft, climbing a touch along a run; a full ring racks the heavy lock just after
      bank('kachunk', 0.6, { pan: panX(x) + side, vary: 0.02, rate, verb: 0.05, delay: at - now });
      if (lockNow) bank('ringLock', 0.62, { pan: panX(x), vary: 0, verb: 0.1, delay: at - now + 0.05 });
      return;
    }
    if (!bank('chack', 0.62, { pan: panX(x) + side, vary: 0.03, rate, verb: 0.05, delay: at - now })) {
      const d = at - now;
      sn(0.006, 0.14, 'highpass', 4200, 0, { delay: d });
      sn(0.03, 0.2, 'bandpass', 2300 * rate, 1400 * rate, { q: 3.5, delay: d + 0.004 });
      sv('square', 1180 * rate, 1150 * rate, 0.03, 0.035, { lp: 4000, delay: d + 0.004 });
      sv('sine', 160, 100, 0.03, 0.12, { delay: d });
    }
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
  // v35 Bloom: the lock thunk an octave up, a low swell rising a fifth under a soft breath, and a bright
  // three-note chord that rings into the room
  shellBloom(x) {
    if (!gate('bloom', 250)) return;
    const p = panX(x);
    bank('bioLock', 0.5, { pan: p, rate: 1.25, vary: 0, verb: 0.35 });
    sv('sine', 110, 165, 0.55, 0.12, { attack: 0.04, sweep: 0.3, verb: 0.3 });
    sn(0.45, 0.05, 'bandpass', 900, 3200, { attack: 0.08, q: 1.2, verb: 0.4 });
    [440, 554.4, 659.3].forEach((f, i) => sv('triangle', f, f, 0.9, 0.035, { delay: 0.03 + i * 0.035, attack: 0.02, lp: 3000, verb: 0.6 }));
  },
  graze(x, semis) { if (gvOn() || (BANK.sx_graze || []).length) return gvGraze(x, semis); if (gate('graze', 50)) sn(0.025, 0.04, 'highpass', 6500 * Math.pow(2, (semis || 0) / 12), 9000); },
  // Dec 15: a red dart entering the graze ring gets one flat, low tick — same pitch every time, no ladder,
  // so the ear learns pink climbs and red does not
  redGraze(x) { if (gate('redGraze', 80)) { sv('square', 176, 132, 0.035, 0.03, { lp: 900 }); sn(0.02, 0.025, 'bandpass', 700, 500, { q: 2 }); } },
  // a graft breaking: brittle crunch grains, a glassy ring and a dull knock
  crack() {
    if (!gate('crack', 45)) return;
    crackle(5, 0.025, 0.3);
    sv('square', 260, 90, 0.07, 0.07, { dirt: true });
    sn(0.09, 0.16, 'bandpass', 4200, 2200, { q: 3 });
    sv('sine', 2350, 2200, 0.09, 0.05, { verb: 0.6 });
    sv('triangle', 190, 90, 0.08, 0.12);
  },
  // a thorn breaking a graft on your armour: a hard, dry hit on steel
  armor(x) {
    if (!gate('armor', 60)) return;
    if (bank('sx_plate_break', 0.85, { pan: panX(x), vary: 0.06, verb: 0.08 })) return;   // Dec 3: Pat's recorded plate break
    if (!bank('armor', 0.85, { pan: panX(x), vary: 0.05, verb: 0.08 })) { sfx.crack(); sn(0.06, 0.3, 'bandpass', 2400, 900, { q: 1.5 }); }
    sv('sine', 110, 40, 0.1, 0.22, { dirt: true });
  },
  // firing the shell: a rising whoosh, a sub drop and a shimmer that grows with the size of the release
  release(n) {
    const k = clamp(n / 36, 0, 1), d = 0.3 + k * 0.45;
    // Dec 3: Pat's recorded release, louder, roomier and a touch deeper the more of the shell goes
    if (bank('sx_release', 0.6 + 0.45 * k, { verb: 0.25 + 0.35 * k, rate: 1.05 - 0.1 * k, vary: 0.02 })) { if (k > 0.4) duck(0.6 - k * 0.3, 0.05, 0.4); return; }
    sn(d, 0.18 + k * 0.22, 'bandpass', 380, 4200, { q: 1.4, attack: 0.03, verb: 0.5 });
    sn(0.06, 0.25, 'highpass', 1500, 0);
    sv('sine', 95, 34, 0.5 + k * 0.6, 0.55 + k * 0.3, { attack: 0.01, dirt: true });
    if (k > 0.4) duck(0.6 - k * 0.3, 0.05, 0.4);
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
  // gun hitting an enemy: a hard chitin crack with a little meat behind it
  hit(x) {
    if (!gate('hit', 55)) return;
    if (bank('sx_enemy_hit', 0.55, { pan: panX(x), vary: 0.1 })) return;   // Dec 3: Pat's recorded hit
    if (bank('impact', 0.42, { pan: panX(x), vary: 0.12 })) return;
    sn(0.04, 0.16, 'bandpass', 3000, 1500, { q: 3 });
    sv('square', 340, 110, 0.05, 0.05, { dirt: true });
    sn(0.012, 0.12, 'highpass', 5000, 0);
  },
  // a salvo seed striking a ship: a heavy armour-crunch every hit, and the first strike of a burst lands like a shell
  seedHit(x, n, ripe) {
    if (!gate('seedHit', 38)) return;
    const k = clamp((n || 1) / 24, 0, 1), first = gate('seedHitBig', 260);
    if (bank('strike', 0.6 + k * 0.35, { pan: panX(x), vary: 0.1, rate: 1.05 - k * 0.15 + (ripe > 0.99 ? -0.05 : 0), verb: 0.25 })) {
      if (first) {
        bank('blastS', 0.45 + k * 0.4, { pan: panX(x), rate: 1.35 - k * 0.25, verb: 0.3 });
        sv('sine', 110, 32, 0.35 + k * 0.25, 0.4 + k * 0.25, { dirt: true });
        duck(0.7 - k * 0.2, 0.03, 0.25);
      }
      return;
    }
    sv('sine', 120, 40, 0.18, 0.3, { dirt: true });
    sn(0.08, 0.25, 'bandpass', 2400, 900, { q: 2 });
    sv('square', 420, 140, 0.06, 0.06, { dirt: true });
  },
  // shots bouncing off something you can't hurt yet: a hard metallic ring
  // v37: the Choir sings a note bullet: three voices a tritone and a near-octave apart, slightly out of tune with
  // each other, so the chord never settles. k picks the root, so a row of singers climbs as it sings.
  hymn(k) {
    if (!gate('hymn', 200)) return;
    const f = [174.6, 196, 207.7, 233.1, 261.6, 293.7][((k || 0) % 6 + 6) % 6], d = 0.85;
    choirVoice(f, d, 0.16); choirVoice(f * 1.414 * 1.007, d, 0.12, 0.025); choirVoice(f * 1.89, d * 0.92, 0.09, 0.05, 0.74);
    sv('sine', f * 4, f * 3.9, d * 0.8, 0.045, { attack: 0.2, verb: 0.8 });
    duck(0.75, 0.03, 0.45);
  },
  // v36: a surface tank's cannon, a dull low thump and a puff of grit
  tankGun(x) { if (!gate('tankGun', 90)) return; sv('sine', 110, 42, 0.2, 0.32, { dirt: true, pan: panX(x) }); sn(0.16, 0.22, 'lowpass', 1100, 140, { brown: true, pan: panX(x) }); sv('square', 420, 90, 0.05, 0.05, { dirt: true }); },
  // v38: a Stage 4 wall tearing plates off: a wet low rip and a squelch
  wallTear(x) { sn(0.22, 0.3, 'bandpass', 900, 260, { brown: true, pan: panX(x) }); sv('sawtooth', 160, 55, 0.18, 0.12, { dirt: true, pan: panX(x) }); sv('sine', 70, 38, 0.25, 0.28, { pan: panX(x) }); },
  ping() { if (!gate('ping', 70)) return; if (bank('sx_armor_deflect', 0.45, { vary: 0.08 })) return; sv('sine', 2400, 2300, 0.12, 0.035, { verb: 0.5 }); sv('sine', 3620, 3500, 0.08, 0.02); sn(0.015, 0.06, 'highpass', 5000, 0); },
  // explosions. Small (a drone, a sower): a cracking transient, an overdriven body that closes down, a hard
  // sub kick and debris. Big (a husk, a boss part): the same with a long brown-noise rumble, a second blast,
  // metal debris ringing out, and the music pulled down for a second so it lands.
  boom(big, x) {
    if (!big && !gate('boom', 40)) return;
    if (big) return this.boomBig(0, x);
    if (bank('sx_small_kill', 0.85, { pan: panX(x), verb: 0.2, vary: 0.08 })) { if (bossRef) duck(0.7, 0.04, 0.3); return; }   // Q10   // Dec 3: Pat's recorded kill
    if (bank('blastS', 0.95, { pan: panX(x), verb: 0.35, vary: 0.1 })) { sv('sine', 120, 40, 0.22, 0.45, { dirt: true }); if (bossRef) duck(0.6, 0.05, 0.35); return; }
    sn(0.03, 0.55, 'highpass', 2200, 0);
    sv('square', 1900, 80, 0.07, 0.16, { dirt: true });
    sn(0.5, 0.6, 'lowpass', 5200, 170, { dirt: true, verb: 0.4 });
    sv('sine', 160, 38, 0.32, 0.8, { dirt: true });
    sn(0.35, 0.3, 'lowpass', 600, 90, { brown: true });
    crackle(6, 0.25, 0.14, 0.03);
    if (bossRef) duck(0.65, 0.04, 0.3);   // Q10: regular enemies never dip
  },
  boomBig(d0, x) {
    d0 = d0 || 0;
    if (!d0 && !gate('boomBig', 70)) return;
    if (bank('sx_big_enemy', 1.0, { pan: panX(x), verb: 0.45, delay: d0, vary: 0.06 })) { if (!d0 && bossRef) duck(0.3, 0.25, 1.1); return; }   // Dec 3: Pat's recorded blast
    if (bank('blastM', 1.0, { pan: panX(x), verb: 0.6, delay: d0, vary: 0.08 })) {
      sv('sine', 90, 28, 0.9, 0.7, { dirt: true, delay: d0 });
      if (!d0 && bossRef) duck(0.3, 0.25, 1.1);
      return;
    }
    const D = (o) => Object.assign(o || {}, { delay: ((o && o.delay) || 0) + d0 });
    sn(0.035, 0.7, 'highpass', 1800, 0, D());
    sv('square', 2200, 60, 0.1, 0.2, D({ dirt: true }));
    sn(1.4, 0.75, 'lowpass', 6000, 140, D({ dirt: true, verb: 0.9 }));
    sn(0.9, 0.5, 'lowpass', 2400, 120, D({ dirt: true, delay: 0.09 }));            // the second blast
    sv('sine', 120, 28, 1.1, 1.0, D({ dirt: true }));
    sv('sine', 70, 26, 1.6, 0.5, D({ delay: 0.05 }));
    sn(2.0, 0.65, 'lowpass', 420, 60, D({ brown: true, attack: 0.02 }));           // rumble
    crackle(18, 0.9, 0.16, 0.04 + d0);
    for (let i = 0; i < 4; i++) sv('triangle', 900 + Math.random() * 1600, 0, 0.3 + Math.random() * 0.4, 0.03, D({ delay: 0.1 + Math.random() * 0.6, verb: 0.7 })); // debris
    if (!d0 && bossRef) duck(0.3, 0.25, 1.1);
  },
  // a boss's last blast: two huge detonations, a long collapse and a low metal groan
  bossDeath(x) {
    if (!actx || muted) return;
    // Dec 3: Pat's recorded guardian death. It plays once, on the bloom (10h) or the last blast, and holds back the
    // big-enemy blast fired in the same moment so the two don't smear together
    if ((BANK.sx_guardian_death || []).length) { if (gate('guardianDeath', 4000) && bank('sx_guardian_death', 1.05, { pan: panX(x) * 0.4, verb: 0.6, vary: 0 })) { lastSfx.boomBig = performance.now(); duck(0.15, 0.9, 2.8); } return; }
    if (bank('blastL', 1.1, { pan: panX(x) * 0.5, verb: 1, vary: 0.04 })) { bank('blastM', 0.8, { delay: 0.22, pan: -panX(x) * 0.5, verb: 0.8, rate: 0.8 }); bank('blastL', 0.7, { delay: 0.6, rate: 0.7, verb: 1 }); }
    else { this.boomBig(); this.boomBig(0.18); }
    sn(3.2, 0.7, 'lowpass', 700, 50, { brown: true, attack: 0.05, delay: 0.1 });
    sv('sawtooth', 110, 36, 2.6, 0.18, { lp: 900, lp1: 120, q: 4, verb: 1, delay: 0.2 });
    sv('sawtooth', 111.5, 36.4, 2.6, 0.14, { lp: 900, lp1: 120, q: 4, verb: 1, delay: 0.2 });
    sn(2.4, 0.18, 'bandpass', 2600, 500, { q: 1, verb: 1, delay: 0.3, attack: 0.2 });
    duck(0.15, 0.9, 2.2);
  },
  // the carrier catapult: a turbine spooling up, then the shuttle's kick, a sub hit and a long air tear
  spool() { sv('sawtooth', 160, 1200, 1.2, 0.025, { lp: 700, lp1: 4200, sweep: 1.15, attack: 0.6 }); sv('sine', 80, 330, 1.2, 0.05, { sweep: 1.15, attack: 0.5 }); sn(1.15, 0.035, 'bandpass', 300, 2400, { q: 2, attack: 0.6 }); },
  launch() {
    sn(0.06, 0.45, 'lowpass', 2600, 300, { dirt: true }); sv('sine', 130, 34, 0.55, 0.6, { verb: 0.5, dirt: true }); duck(0.5, 0.15, 0.8); sv('square', 240, 60, 0.28, 0.06, { lp: 900 });
    sn(1.5, 0.14, 'bandpass', 3200, 420, { q: 0.8, verb: 0.6 }); sv('sawtooth', 1200, 300, 1.2, 0.02, { lp: 2400, verb: 0.5 }); crackle(8, 0.35, 0.06);
  },
  // v40 the victory afterburner: a hard kick as it lights, then a roar that climbs away with the ship
  afterburn() {
    sn(0.06, 0.5, 'lowpass', 3000, 400, { dirt: true }); sv('sine', 110, 38, 0.5, 0.55, { dirt: true, verb: 0.4 }); duck(0.5, 0.1, 0.7);
    sn(2.2, 0.3, 'bandpass', 420, 2600, { q: 0.9, attack: 0.04, verb: 0.5, brown: true }); sn(2.0, 0.1, 'highpass', 2000, 6000, { attack: 0.3 });
    sv('sawtooth', 70, 180, 1.8, 0.05, { lp: 500, lp1: 1600, attack: 0.05 }); crackle(10, 1.4, 0.07);
  },
  // v42 the Dreadnought flying in over you: a low roar that swells as it passes overhead, then rolls away ahead
  flyover() {
    sn(3.0, 0.32, 'bandpass', 160, 900, { q: 0.7, attack: 1.1, verb: 0.6, brown: true }); sn(2.6, 0.12, 'highpass', 1400, 4200, { attack: 1.2, verb: 0.4 });
    sv('sawtooth', 48, 34, 3.0, 0.07, { lp: 260, lp1: 520, attack: 1.0, dirt: true }); sv('sine', 36, 28, 3.2, 0.3, { attack: 1.0 }); crackle(14, 2.4, 0.05);
  },
  // losing your ship: a big blast, a shrieking wilt down through the range, and a hollow sub hit
  die(x) {
    if (bank('sx_ship_destroyed', 1.05, { pan: panX(x), verb: 0.5, vary: 0 })) { lastSfx.boomBig = performance.now(); duck(0.15, 0.6, 1.8, 0.7, 0.25); return; }   // Q7: dip after the blast, not under it
    lastSfx.boomBig = 0;
    if (!bank('blastL', 1.1, { pan: panX(x), verb: 0.9, rate: 1.15, vary: 0.03 })) this.boomBig();
    sv('sawtooth', 620, 40, 1.5, 0.16, { lp: 3000, lp1: 140, q: 7, verb: 0.9 });
    sv('sawtooth', 628, 41, 1.5, 0.11, { lp: 3000, lp1: 140, q: 7 });
    sv('sine', 55, 30, 1.4, 0.6, { delay: 0.12 });
    duck(0.15, 0.6, 1.8, 0.7, 0.25);   // Q7
  },
  // warning: an organic two-tone siren through a resonant filter
  // a boss is coming: three klaxon blasts over a low, swelling danger drone
  alarm() {
    if ((BANK.klaxon || []).length) {
      for (let i = 0; i < 3; i++) bank('klaxon', 0.55, { delay: i * 0.95, verb: 0.9, vary: 0 });
      sv('sawtooth', 55, 52, 3, 0.09, { lp: 220, lp1: 600, q: 6, attack: 1.2, verb: 0.6 });
      sv('sawtooth', 55.6, 52.4, 3, 0.07, { lp: 220, lp1: 600, q: 6, attack: 1.2 });
      sn(2.8, 0.06, 'bandpass', 200, 1400, { q: 3, attack: 2 });
      duck(0.45, 2.4, 0.8);
      return;
    }
    for (let i = 0; i < 3; i++) { sv('sawtooth', 600, 620, 0.24, 0.07, { delay: i * 0.5, lp: 2600, q: 8, verb: 0.6 }); sv('sawtooth', 405, 415, 0.24, 0.07, { delay: i * 0.5 + 0.25, lp: 1800, q: 8, verb: 0.6 }); }
  },
  // something's wrong with your ship (heat critical, last ship): one short klaxon blast
  danger() { if (!gate('danger', 1500)) return; if (!bank('klaxon', 0.35, { rate: 1.12, vary: 0, verb: 0.5 })) sv('sawtooth', 520, 540, 0.3, 0.06, { lp: 2000, q: 6 }); },
  // catching a bud: a bright bell that climbs a pentatonic step with each catch in the run
  bud(lv) { const m = 84 + [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24][(lv | 0) % 11]; sv('triangle', midi(m), 0, 0.16, 0.05, { verb: 0.5 }); sv('sine', midi(m + 12), 0, 0.09, 0.02, { delay: 0.012 }); },
  budLost() { sv('sine', midi(76), midi(64), 0.22, 0.035, { sweep: 0.2 }); },
  oneup() { [71, 78, 83, 90].forEach((m, i) => { sv('triangle', midi(m), 0, 0.3, 0.07, { delay: i * 0.07, verb: 0.8 }); sv('sine', midi(m + 12), 0, 0.2, 0.025, { delay: i * 0.07 }); }); },
  // a bloom mine bursting: a pop and a spray of seeds
  // a laser charging: a big rising "vrrrooOOOO". Detuned saws climb two octaves while a resonant filter opens,
  // a tremolo speeds up from a rattle to a scream, and the music dips under it so it reads on phone speakers.
  laserCharge(dur) {
    if (!gate('lzc', 260)) return;
    if (!actx || muted || !sfxBus) return;
    dur = Math.max(0.35, dur || 0.9);
    const at = now0(), end = at + dur;
    const trem = actx.createGain(); trem.gain.setValueAtTime(0.0001, at); trem.gain.exponentialRampToValueAtTime(0.5, at + dur * 0.25); trem.gain.exponentialRampToValueAtTime(1, end); trem.gain.linearRampToValueAtTime(0.0001, end + 0.06);
    const am = actx.createGain(); am.gain.value = 0.65;
    const lfo = actx.createOscillator(), lfoG = actx.createGain(); lfo.type = 'triangle';
    lfo.frequency.setValueAtTime(9, at); lfo.frequency.exponentialRampToValueAtTime(34, end); lfoG.gain.value = 0.35;
    lfo.connect(lfoG); lfoG.connect(am.gain);
    const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 7;
    f.frequency.setValueAtTime(260, at); f.frequency.exponentialRampToValueAtTime(2800, end);
    f.connect(am); am.connect(trem); trem.connect(sfxBus);
    const d = actx.createGain(); d.gain.value = 0.45; trem.connect(d); d.connect(dirtBus);
    const vs = actx.createGain(); vs.gain.value = 0.3; trem.connect(vs); vs.connect(verbSend);
    const voice = (type, f0, f1, v) => { const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f0, at); o.frequency.exponentialRampToValueAtTime(f1, end); g.gain.value = v; o.connect(g); g.connect(f); o.start(at); o.stop(end + 0.1); };
    voice('sawtooth', 65, 210, 0.16); voice('sawtooth', 66.2, 213, 0.14); voice('sawtooth', 64.1, 207, 0.12);
    voice('square', 130, 420, 0.05);
    lfo.start(at); lfo.stop(end + 0.1);
    sv('sine', 55, 105, dur, 0.22, { attack: dur * 0.7, sweep: dur });
    sn(dur, 0.14, 'lowpass', 120, 900, { brown: true, attack: dur * 0.8 });
    if (bossRef) duck(0.45, dur, 0.35);   // Q10
  },
  // a line of dialogue typing out: a blip, higher for Maro (Dec 5: louder, to carry over the song intros)
  blip(who) { if (!gate('blip', 45)) return; sv('square', who === 'maro' ? 740 : 494, 0, 0.035, 0.05, { lp: 3200 }); },
  // a laser firing: a heavy low thoom, then the beam's own buzz held for as long as it burns
  laserFire(burn, w) {
    if (!gate('lzf', 160)) return;
    const k = Math.min(1.4, 0.7 + (w || 3) * 0.12), b = Math.max(0.3, burn || 0.7);
    sv('sine', 120, 30, 0.7, 0.55 * k, { dirt: true, sweep: 0.4 });
    sn(0.7, 0.45 * k, 'lowpass', 700, 60, { brown: true, verb: 0.5 });
    sn(0.12, 0.12 * k, 'lowpass', 2200, 300, { dirt: true });
    sv('sawtooth', 52, 47, b + 0.2, 0.06 * k, { lp: 380, lp1: 140, q: 3, attack: 0.03, dirt: true });
    sv('sawtooth', 52.7, 47.5, b + 0.2, 0.05 * k, { lp: 380, lp1: 140, q: 3, attack: 0.03 });
    sn(b + 0.15, 0.08 * k, 'bandpass', 240, 160, { brown: true, q: 1.5, attack: 0.03 });
    if (bossRef) duck(0.75, 0.05, 0.3);   // Q10
  },
  // v44: the Stage 1 regulars' own sounds (03d-enemy-voice.js); each falls back to nothing until the bank is ready
  needlerAim(x) { if (gate('nAim', 120)) bank('en_needlerAim', 0.32, { pan: panX(x), vary: 0.05 }); },
  needlerFire(x) { if (gate('nFire', 70)) bank('en_needlerFire', 0.42, { pan: panX(x), vary: 0.08 }); },
  needlerDive(x) { if (gate('nDive', 150)) bank('en_needlerDive', 0.22, { pan: panX(x), vary: 0.1 }); },
  needlerDie(x) { if (gate('nDie', 50)) bank('en_needlerDie', 0.6, { pan: panX(x), vary: 0.08 }); },
  bloomDie(x) { return !gate('bDie', 40) || bank('en_bloomDie', 0.55, { pan: panX(x), vary: 0.1 }); },   // false until the bank is ready, so the old pop plays
  sowerOpen(x) { if (gate('sOpen', 200)) bank('en_sowerOpen', 0.5, { pan: panX(x), vary: 0.04 }); },
  // Dec 6 (Pat: "trim out the lock sound"): the thorn rings freeze in midair silently now (the v46 lock, a steel
  // click when they caught, read as a stray clunk in the Dreadnought fight)
  thornLock() {},
  sowerDie(x) { if (gate('sDie', 120)) bank('en_sowerDie', 0.8, { pan: panX(x), vary: 0.05, verb: 0.15 }); },
  // v49: shots glancing off plating they can't hurt: a dull heavy clank (Pat's pick "Plate"), six takes in turn
  clang(x, vol) { if (!gate('clang', 45)) return; this.clangN = ((this.clangN || 0) + 1) % CLANG_N; if (!bank('en_clang' + this.clangN, vol === undefined ? 0.38 : vol, { pan: panX(x), vary: 0.06 })) sfx.ping(); },
  // Dec 16 material grammar: bared flesh answers wet and quiet under the recorded hit (tagged targets only).
  // Reuses the graft wet bank slowed down; fallback is a low thud, never louder than the hit itself.
  fleshHit(x) {
    if (!gate('fleshHit', 75)) return;
    if (bank('gv_wet', 0.16, { pan: panX(x), vary: 0.08, rate: 0.75 })) return;
    sn(0.05, 0.05, 'lowpass', 500, 200);
    sv('sine', 130, 70, 0.07, 0.05, { dirt: true });
  },
  // Dec 16 sustained-fire tick: climbs with semis (0..7), deliberately under the graze/graft ladders
  hitTick(x, semis) {
    if (!gate('hitTick', 60)) return;
    sv('triangle', 660 * Math.pow(2, (semis || 0) / 12), 0, 0.035, 0.022);
  },
  // v49: the Stage 2 regulars' own sounds (Pat's yes Nov 30)
  miteDie(x) { if (gate('mDie', 45)) bank('en_miteDie', 0.42, { pan: panX(x), vary: 0.12 }); },
  leechLatch(x) { if (gate('lLatch', 120)) bank('en_leechLatch', 0.55, { pan: panX(x), vary: 0.06 }); },
  leechRing(x) { if (gate('lRing', 150)) bank('en_leechRing', 0.5, { pan: panX(x), vary: 0.06 }); },
  leechDie(x) { if (gate('lDie', 60)) bank('en_leechDie', 0.6, { pan: panX(x), vary: 0.08 }); },
  lampreyRib(x) { if (gate('lpRib', 300)) bank('en_lampreyRib', 0.24, { pan: panX(x), vary: 0.06 }); },
  lampreyDie(x) { if (gate('lpDie', 120)) bank('en_lampreyDie', 0.75, { pan: panX(x), vary: 0.05, verb: 0.12 }); },
  nautSpin(x) { if (gate('nSpin', 200)) bank('en_nautSpin', 0.5, { pan: panX(x), vary: 0.04 }); },
  nautWell(x) { if (gate('nWell', 400)) bank('en_nautWell', 0.6, { pan: panX(x), vary: 0.03, verb: 0.15 }); },
  nautGulp(x) { if (gate('nGulp', 90)) bank('en_nautGulp', 0.3, { pan: panX(x), vary: 0.12 }); },
  nautDie(x) { if (gate('nauDie', 120)) bank('en_nautDie', 0.8, { pan: panX(x), vary: 0.05, verb: 0.15 }); },
  bloom() { sn(0.04, 0.4, 'highpass', 900, 0); sv('sine', 140, 50, 0.2, 0.4, { dirt: true }); sv('sine', 220, 520, 0.18, 0.12, { verb: 0.5 }); crackle(6, 0.12, 0.08); },
  // an enemy firing thorns: a sharp rising zip
  thorn() { if (!gate('thorn', 90)) return; sn(0.09, 0.08, 'bandpass', 1800, 6500, { q: 1.2 }); sn(0.03, 0.05, 'highpass', 5000, 0); },
  // Dec 16 scoring theatre: one soft pre-expiry tick as the chain countdown crosses 1s (warning, not loss)
  chainWarn() { sv('triangle', 880, 660, 0.07, 0.03); },
  chainDown() { sv('sawtooth', 220, 70, 0.45, 0.07, { lp: 1200, lp1: 200, q: 4 }); sv('sawtooth', 223, 71, 0.45, 0.05, { lp: 1200, lp1: 200, q: 4 }); sn(0.4, 0.06, 'lowpass', 1500, 200); },
};
function setMuted(m) {
  muted = m; store('graft.mute', m ? '1' : '0');
  if (master) master.gain.value = m ? 0 : 0.45;
  btnMute.setAttribute('aria-pressed', m ? 'false' : 'true');
}
function setMusic(on) {
  musicOn = on; store('graft.music', on ? '1' : '0');
  if (musicGain) { try { if (musicGain.gain.cancelScheduledValues) musicGain.gain.cancelScheduledValues(0); } catch (e) {} musicGain.gain.value = on ? MUSIC_VOL : 0; }
  btnMusic.setAttribute('aria-pressed', on ? 'true' : 'false');
}
setMuted(muted); setMusic(musicOn);

