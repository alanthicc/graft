// ---------- music: an original melodic heavy-metal sequencer ----------
// A virtual band built from Web Audio nodes:
//   rhythm guitars: four tracks, a low pair hard left and right and a high-voicing pair inside them, into a two-stage amp and a 4x12 cab model,
//   bass: a gritty DI bass blended with a clean sub,
//   lead guitars: two rigs (lead left of centre, twin harmony right) with their own amp, cab, delay and room, with bends, slides and vibrato,
//   clean guitar: chorused arpeggios with a ping-pong delay for the airy Sithu Aye-style layer,
//   pad: a soft string bed that glues the chords together,
//   drums: kick with beater click, a tight double-bass kick for 16th runs, two-tone snare, toms for fills, hats, crash and a shared drum room.
// Songs are 4-bar sections on a 16th-note grid.
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
let gtrIn = null, leadBus = null, harmBus = null, drumBus = null, leadDelay = null, cleanBus = null, bassIn = null, padBus = null, roomSend = null;
let PLUCK = null, PLUCK_SOFT = null;
function shaperCurve(k, asym) {
  const n = 4096, c = new Float32Array(n);
  for (let i = 0; i < n; i++) { const x = i * 2 / n - 1, y = x + (asym || 0) * x * x; c[i] = Math.tanh(k * y) / Math.tanh(k); }
  return c;
}
// the spectrum of a plucked string: harmonics fall off as 1/n and the pluck point notches some out
function pluckWave(pos, tilt, n) {
  const re = new Float32Array(n + 1), im = new Float32Array(n + 1);
  for (let k = 1; k <= n; k++) im[k] = Math.abs(Math.sin(k * Math.PI * pos)) / Math.pow(k, tilt);
  return actx.createPeriodicWave(re, im);
}
function biq(type, f, q, gain) { const b = actx.createBiquadFilter(); b.type = type; b.frequency.value = f; if (q != null) b.Q.value = q; if (gain != null) b.gain.value = gain; return b; }
function wire(...nodes) { for (let i = 0; i < nodes.length - 1; i++) nodes[i].connect(nodes[i + 1]); return nodes; }
function panTo(node, pan, dest) {
  if (actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = pan; node.connect(p); p.connect(dest); }
  else node.connect(dest);
}
// 4x12 cabinet and close mic: low resonance, mud cut, presence, steep top roll-off, a little mic comb
function cab(input) {
  const [, , , , , lp2] = wire(input, biq('highpass', 85, 0.7), biq('peaking', 115, 1.2, 1.5), biq('peaking', 420, 1, -4),
    biq('peaking', 2700, 1.1, 1.5), biq('lowpass', 4300, 0.6));
  const lp3 = biq('lowpass', 5000, 0.55), notch = biq('notch', 7800, 2);
  wire(lp2, lp3, notch);
  const out = actx.createGain(), comb = actx.createDelay(0.01), cg = actx.createGain();
  comb.delayTime.value = 0.00031; cg.gain.value = 0.28;
  notch.connect(out); notch.connect(comb); comb.connect(cg); cg.connect(out);
  return out;
}
// tight high-gain amp: pre-boost into two clipping stages
function amp(input, gain, asym) {
  const [, , , drive1, sh1, mid, drive2, sh2] = wire(input, biq('highpass', 120, 0.7), biq('peaking', 760, 0.9, 5), actx.createGain(), actx.createWaveShaper(),
    biq('lowpass', 4200, 0.6), actx.createGain(), actx.createWaveShaper());
  drive1.gain.value = gain; sh1.curve = shaperCurve(1.8, asym); sh1.oversample = '4x';
  drive2.gain.value = 1.35; sh2.curve = shaperCurve(1.9, 0); sh2.oversample = '4x';
  // smooth the fizz the clipping adds above the cab's range
  const post = biq('lowpass', 7000, 0.5); sh2.connect(post);
  return post;
}
function makeRoomIR(sec, decay, bright) {
  const len = Math.floor(actx.sampleRate * sec), buf = actx.createBuffer(2, len, actx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch); let lp = 0;
    for (let i = 0; i < len; i++) { const k = i / len; lp += (Math.random() * 2 - 1 - lp) * (bright * (1 - k * 0.7)); d[i] = lp * Math.pow(1 - k, decay); }
  }
  return buf;
}
function buildMusicBus() {
  PLUCK = pluckWave(0.17, 1.05, 48); PLUCK_SOFT = pluckWave(0.3, 1.6, 24);
  // a shared room for the whole band
  const room = actx.createConvolver(); room.buffer = makeRoomIR(2.2, 3.2, 0.55);
  roomSend = actx.createGain(); roomSend.gain.value = 1;
  const roomOut = biq('lowpass', 5200, 0.6), roomHp = biq('highpass', 220, 0.7), roomG = actx.createGain(); roomG.gain.value = 0.32;
  wire(roomSend, room, roomHp, roomOut, roomG, musicGain);
  // rhythm guitars: four takes, two per side
  // less drive than a djent rig, so chords ring and bloom instead of fizzing; a soft top-end roll-off smooths the grain
  gtrIn = [-0.97, 0.97, -0.66, 0.66].map((pan, i) => {
    const inp = actx.createGain();
    const out = cab(amp(inp, i < 2 ? 5.6 : 4.6, i % 2 ? 0.12 : 0.08));
    const soft = biq('lowpass', i < 2 ? 4300 : 4900, 0.5); out.connect(soft);
    const lvl = actx.createGain(); lvl.gain.value = i < 2 ? 0.38 : 0.22;
    soft.connect(lvl); panTo(lvl, pan, musicGain);
    const s = actx.createGain(); s.gain.value = 0.09; lvl.connect(s); s.connect(roomSend);
    return inp;
  });
  // bass: DI grit through a gentle amp, blended with the sub that rides in gtr()
  bassIn = actx.createGain();
  const bsh = actx.createWaveShaper(); bsh.curve = shaperCurve(2, 0.05); bsh.oversample = '4x';
  const [, , , , bOut] = wire(bassIn, biq('lowpass', 1400, 0.8), bsh, biq('peaking', 900, 1, 3), biq('lowpass', 3200, 0.7));
  const bG = actx.createGain(); bG.gain.value = 0.4; bOut.connect(bG); bG.connect(musicGain);
  // lead guitar rigs: amp, cab, tempo delay and a big room. The lead sits left of centre, the twin harmony right,
  // and each one's delay repeats on the far side so solos fill both speakers
  leadDelay = [];
  const rig = (pan, lvlV, dPan) => {
    const bus = actx.createGain(); bus.gain.value = 1;
    const lOut = cab(amp(bus, 4.9, 0.1));
    const lLvl = actx.createGain(); lLvl.gain.value = lvlV; lOut.connect(lLvl); panTo(lLvl, pan, musicGain);
    const d = actx.createDelay(1.5); d.delayTime.value = 0.32; leadDelay.push(d);
    const fb = actx.createGain(); fb.gain.value = 0.36;
    const dlp = biq('lowpass', 2600, 0.7);
    const wet = actx.createGain(); wet.gain.value = 0.32;
    lLvl.connect(d); d.connect(dlp); dlp.connect(fb); fb.connect(d); dlp.connect(wet); panTo(wet, dPan, musicGain);
    const ls = actx.createGain(); ls.gain.value = 0.42; lLvl.connect(ls); ls.connect(roomSend);
    return bus;
  };
  leadBus = rig(-0.18, 0.62, 0.7);
  harmBus = rig(0.42, 0.5, -0.75);
  // clean guitar: compressor, chorus (two modulated short delays panned apart) and a ping-pong delay
  cleanBus = actx.createGain();
  const comp = actx.createDynamicsCompressor(); comp.threshold.value = -24; comp.ratio.value = 4;
  const cHp = biq('highpass', 180, 0.7), cTone = biq('peaking', 3200, 0.9, 3);
  wire(cleanBus, cHp, comp, cTone);
  for (const [pan, rate, base] of [[-0.6, 0.6, 0.009], [0.6, 0.83, 0.012]]) {
    const d = actx.createDelay(0.05); d.delayTime.value = base;
    const lfo = actx.createOscillator(); lfo.frequency.value = rate; const lg = actx.createGain(); lg.gain.value = 0.0025;
    lfo.connect(lg); lg.connect(d.delayTime); lfo.start();
    const g = actx.createGain(); g.gain.value = 0.38; cTone.connect(d); d.connect(g); panTo(g, pan, musicGain);
  }
  const pdL = actx.createDelay(1), pdR = actx.createDelay(1), pfb = actx.createGain(), pw = actx.createGain();
  pdL.delayTime.value = 0.32; pdR.delayTime.value = 0.32; pfb.gain.value = 0.42; pw.gain.value = 0.28;
  cTone.connect(pw); pw.connect(pdL); pdL.connect(pdR); pdR.connect(pfb); pfb.connect(pdL);
  panTo(pdL, -0.8, musicGain); panTo(pdR, 0.8, musicGain);
  const cs = actx.createGain(); cs.gain.value = 0.4; cTone.connect(cs); cs.connect(roomSend);
  // pad
  padBus = actx.createGain(); padBus.gain.value = 0.5;
  const padLp = biq('lowpass', 2200, 0.5); padBus.connect(padLp); padLp.connect(musicGain);
  const ps = actx.createGain(); ps.gain.value = 0.6; padLp.connect(ps); ps.connect(roomSend);
  // drums
  drumBus = actx.createGain(); drumBus.gain.value = 0.85; drumBus.connect(musicGain);
  const ds = actx.createGain(); ds.gain.value = 0.16; drumBus.connect(ds); ds.connect(roomSend);
}
function nz(at, dur, vol, type, freq, q, dest) {
  const s = actx.createBufferSource(); s.buffer = noiseBuf;
  const f = actx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, at); if (q) f.Q.value = q;
  const g = actx.createGain(); g.gain.setValueAtTime(vol, at); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  s.connect(f); f.connect(g); g.connect(dest); s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.02);
}
function osc(type, freq, at, dur, vol, dest, filt, attack) {
  const o = actx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, at);
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + (attack || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  let head = o;
  if (filt) { const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(filt, at); o.connect(f); head = f; }
  head.connect(g); g.connect(dest); o.start(at); o.stop(at + dur + 0.03);
  return o;
}
// a plucked string voice into `dest`: string tone, brightness that decays like a real string, optional pick click
function string(m, at, dur, vol, dest, o) {
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 0.9;
  f.frequency.setValueAtTime(o.f0, at); f.frequency.exponentialRampToValueAtTime(o.f1, at + (o.fall || dur));
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(vol, at + (o.att || 0.003));
  g.gain.exponentialRampToValueAtTime(Math.max(0.0001, vol * (o.sus == null ? 0.45 : o.sus)), at + Math.max((o.att || 0) + 0.01, dur * 0.85));
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.02);
  f.connect(g); g.connect(dest);
  for (const iv of o.ivs || [0]) {
    const s = actx.createOscillator(); s.setPeriodicWave(o.wave || PLUCK);
    const fq = midi(m + iv) * (o.det || 1);
    if (o.scoop) { s.frequency.setValueAtTime(fq * o.scoop, at); s.frequency.exponentialRampToValueAtTime(fq, at + (o.scoopT || 0.03)); } else s.frequency.setValueAtTime(fq, at);
    if (o.lfo) o.lfo.connect(s.frequency);
    s.connect(f); s.start(at); s.stop(at + dur + 0.05);
  }
}
// one rhythm-guitar hit on all four takes, plus bass.
// mode: 'mute' a dark, short palm mute; 'open' a ringing open chord; 'ring' a sustained power chord that rings on into the next
// hit, so a riff flows instead of stuttering; 'swell' a volume swell with a slow attack and no pick.
// hi: when given, the inner pair plays this higher voicing (fifth, octave and the scale's tenth) instead of doubling the low chord.
function gtr(root, at, dur, mode, accent, hi) {
  if (mode === true) mode = 'open'; else if (mode === false || mode == null) mode = 'mute';
  const mute = mode === 'mute', swell = mode === 'swell', ring = mode === 'ring' || swell;
  for (let tk = 0, nt = touchMode ? 2 : 4; tk < nt; tk++) {
    const human = (tk * 0.0041 + Math.random() * 0.004), det = 1 + (tk - 1.5) * 0.0019 + (Math.random() - 0.5) * 0.0012;
    const high = hi && tk >= 2, ivs = high ? hi : mute ? [0, 7] : [0, 7, 12];
    const v = (accent ? 0.34 : 0.27) * (mute ? 1 : ring ? 0.8 : 0.85) * (high ? 0.72 : 1) * (0.92 + Math.random() * 0.12);
    const o = mute ? { ivs, det, f0: accent ? 1900 : 1500, f1: 520, fall: 0.12, sus: accent ? 0.34 : 0.24, q: 1.1 }
      : ring ? { ivs, det, f0: (accent ? 3300 : 2900) * (high ? 1.15 : 1), f1: high ? 1900 : 1450, fall: Math.min(dur, 0.7), sus: 0.84, q: 0.7, att: swell ? dur * 0.55 : 0.007 }
      : { ivs, det, f0: 5200, f1: 1900, fall: dur, sus: 0.68, q: 0.8 };
    string(root, at + human, mute ? Math.min(dur, 0.45) : dur, v, gtrIn[tk], o);
  }
  // pick attack into the front pair (softer on ringing chords, none on a swell)
  const pk = ring ? 0.45 : 1;
  if (!swell) { nz(at, 0.008, (accent ? 0.1 : 0.065) * pk, 'bandpass', 2800, 1, gtrIn[0]); nz(at + 0.005, 0.008, (accent ? 0.09 : 0.06) * pk, 'bandpass', 3000, 1, gtrIn[1]); }
  // bass: DI layer an octave down plus a clean sub
  const bd = mute ? Math.min(dur, 0.45) : dur;
  string(root - 12, at + (swell ? dur * 0.2 : 0), swell ? dur * 0.8 : bd, ring ? 0.36 : 0.42, bassIn,
    { ivs: [0], f0: mute ? 1100 : ring ? 1300 : 1600, f1: 300, fall: ring ? 0.3 : 0.14, sus: mute ? 0.3 : ring ? 0.72 : 0.6, att: swell ? dur * 0.4 : 0.003 });
  osc('sine', midi(root), at, bd, mute ? 0.19 : 0.16, musicGain, 0, swell ? dur * 0.5 : 0.004);
}
// the high voicing for the inner guitars: fifth, octave and the scale's third an octave up
function hiVoicing(song, deg) { return [12, 19, 24 + diaThird(song, deg)]; }
// the third above a chord's root that stays in the song's scale (deg: the chord root, in semitones above the key)
function diaThird(song, deg) {
  const sc = song.scale; if (!sc) return 4;
  const i = sc.indexOf(((deg || 0) % 12 + 12) % 12);
  return i < 0 ? (sc.includes(3) ? 3 : 4) : ((sc[(i + 2) % 7] - sc[i]) + 12) % 12;
}
function kick(at, v) {
  v = v || 1;
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(150, at); o.frequency.exponentialRampToValueAtTime(48, at + 0.06);
  g.gain.setValueAtTime(0.9 * v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.26);
  o.connect(g); g.connect(drumBus); o.start(at); o.stop(at + 0.28);
  osc('sine', 52, at, 0.3, 0.45 * v, drumBus, 0, 0.006);            // sub tail
  nz(at, 0.01, 0.34 * v, 'bandpass', 4200, 1.5, drumBus);            // beater click
}
// double-bass kick: a short, tight drum with a hard beater click, so 16th notes stay clean instead of blurring into a drone.
// Feet alternate right-left with a touch of drift in timing and weight.
function kick2(at, v, left) {
  v = (v || 1) * (left ? 0.86 : 1) * (0.93 + Math.random() * 0.1); at += (Math.random() - 0.5) * 0.003;
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(175, at); o.frequency.exponentialRampToValueAtTime(54, at + 0.035);
  g.gain.setValueAtTime(0.78 * v, at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.14);
  o.connect(g); g.connect(drumBus); o.start(at); o.stop(at + 0.16);
  osc('sine', 56, at, 0.13, 0.26 * v, drumBus, 0, 0.004);          // short sub
  nz(at, 0.007, 0.3 * v, 'bandpass', 3600, 1.4, drumBus);           // beater click
  nz(at, 0.004, 0.1 * v, 'highpass', 7000, 0, drumBus);
}
function snare(at, v) {
  v = v || 1;
  osc('triangle', 185, at, 0.11, 0.32 * v, drumBus); osc('triangle', 330, at, 0.07, 0.18 * v, drumBus);
  nz(at, 0.2, 0.5 * v, 'bandpass', 2100, 0.6, drumBus);
  nz(at, 0.09, 0.26 * v, 'highpass', 6500, 0, drumBus);
}
function tom(at, f, v) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(f * 1.6, at); o.frequency.exponentialRampToValueAtTime(f, at + 0.05);
  g.gain.setValueAtTime(0.55 * (v || 1), at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.32);
  o.connect(g); g.connect(drumBus); o.start(at); o.stop(at + 0.34);
  nz(at, 0.03, 0.12 * (v || 1), 'bandpass', 2500, 1, drumBus);
}
function hat(at, open, v) { nz(at, open ? 0.22 : 0.035, (open ? 0.12 : 0.09) * (v || 1), 'highpass', 8200, 0, drumBus); nz(at, 0.02, 0.03 * (v || 1), 'bandpass', 11000, 1, drumBus); }
function crash(at) { nz(at, 1.8, 0.22, 'highpass', 4600, 0, drumBus); nz(at, 0.7, 0.12, 'bandpass', 8500, 0.5, drumBus); nz(at, 0.05, 0.14, 'bandpass', 3000, 0.8, drumBus); }
// ride cymbal: a washy ping that smooths the groove where closed hats would tick
function ride(at, bell, v) {
  v = v || 1;
  nz(at, bell ? 0.55 : 0.42, (bell ? 0.06 : 0.045) * v, 'bandpass', 6400, 0.7, drumBus);
  osc('sine', bell ? 2450 : 3150, at, bell ? 0.7 : 0.3, (bell ? 0.028 : 0.011) * v, drumBus);
  osc('sine', bell ? 3720 : 4790, at, 0.22, 0.007 * v, drumBus);
}
// a reversed cymbal: a wash that swells up into the next section's crash
function revCym(at, dur) {
  const s = actx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
  const f = actx.createBiquadFilter(); f.type = 'highpass'; f.frequency.setValueAtTime(9500, at); f.frequency.exponentialRampToValueAtTime(3000, at + dur);
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.19, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + 0.03);
  s.connect(f); f.connect(g); g.connect(drumBus);
  const r = actx.createGain(); r.gain.value = 0.6; g.connect(r); r.connect(roomSend);
  s.start(at, Math.random() * 0.5); s.stop(at + dur + 0.05);
}
// a rising synth swell across the last bar before a big section: two detuned saws, one per side, opening up as they climb
function riser(root, at, dur) {
  for (const [d, pan] of [[0.994, -0.75], [1.006, 0.75]]) {
    const o = actx.createOscillator(); o.type = 'sawtooth';
    o.frequency.setValueAtTime(midi(root + 24) * d, at); o.frequency.exponentialRampToValueAtTime(midi(root + 36) * d, at + dur);
    const f = biq('lowpass', 300, 1.6); f.frequency.setValueAtTime(300, at); f.frequency.exponentialRampToValueAtTime(4500, at + dur);
    const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.034, at + dur); g.gain.linearRampToValueAtTime(0, at + dur + 0.04);
    o.connect(f); f.connect(g); panTo(g, pan, musicGain);
    const r = actx.createGain(); r.gain.value = 0.7; g.connect(r); r.connect(roomSend);
    o.start(at); o.stop(at + dur + 0.06);
  }
}
// clean guitar note for the arpeggio layer
function clean(m, at, dur, vol) { string(m, at, dur, vol, cleanBus, { ivs: [0], wave: PLUCK, f0: 4200, f1: 1500, fall: dur, sus: 0.3 }); }
function lead(m, at, dur, vol) { clean(m, at, dur, vol); }
// pad chord: root, fifth and the scale's ninth, slow swell
function padChord(root, at, dur, song, deg) {
  const third = diaThird(song, deg == null ? root - song.root : deg);
  for (const iv of [12, 19, 24 + third, song && song.dark ? 31 : 26]) {
    for (const [d, pan] of [[0.997, -0.6], [1.003, 0.6]]) {
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(midi(root + iv) * d, at);
      const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at); g.gain.exponentialRampToValueAtTime(0.022, at + dur * 0.35);
      g.gain.setValueAtTime(0.022, at + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.3);
      o.connect(g); panTo(g, pan, padBus); o.start(at); o.stop(at + dur + 0.35);
    }
  }
}
// the singing lead guitar: plucked tone into its own amp, scoop into the note, vibrato that blooms on long notes.
// slideFrom bends or slides up from that note (over bendT seconds when given, a quick scoop otherwise); dest picks the rig.
function leadVoice(m, at, dur, vol, slideFrom, dest, bendT, soft) {
  dest = dest || leadBus;
  let lfo = null;
  if (dur > 0.22) { lfo = actx.createOscillator(); lfo.frequency.value = 5.6; const lg = actx.createGain(); lg.gain.setValueAtTime(0, at + (bendT || 0)); lg.gain.linearRampToValueAtTime(midi(m) * (soft ? 0.009 : 0.014), at + dur * 0.7); lfo.connect(lg); lfo.start(at); lfo.stop(at + dur + 0.1); lfo = lg; }
  const scoop = slideFrom ? midi(slideFrom) / midi(m) : 0.955, scoopT = bendT || 0.03;
  const tk = soft ? 0.7 : 1;
  string(m, at, dur, vol, dest, { ivs: [0], det: 1.002, f0: 4800 * tk, f1: 2600 * tk, fall: Math.min(0.4, dur), sus: 0.75, scoop, scoopT, lfo, q: 1.4 });
  string(m, at + 0.006, dur, vol * 0.6, dest, { ivs: [0], det: 0.997, f0: 4200 * tk, f1: 2400 * tk, fall: Math.min(0.4, dur), sus: 0.75, scoop, scoopT, lfo, q: 1.2 });
}
// a diatonic third below, for harmony lines
// k scale steps above a chord's root, in semitones (deg: the chord root above the key). A chord root outside the scale
// (a D under E harmonic minor) borrows the scale with its nearest note moved onto that root.
function dia(song, deg, k) {
  let sc = song.scale || [0, 2, 4, 5, 7, 9, 11];
  const pc = ((deg % 12) + 12) % 12;
  let i = sc.indexOf(pc);
  if (i < 0) {
    i = 0; for (let j = 1; j < 7; j++) if (Math.min(Math.abs(sc[j] - pc), 12 - Math.abs(sc[j] - pc)) < Math.min(Math.abs(sc[i] - pc), 12 - Math.abs(sc[i] - pc))) i = j;
    sc = sc.slice(); sc[i] = pc;
  }
  // the fifth stays perfect, so the arpeggio agrees with the power chord under it (G B D over E harmonic minor's G)
  if (((k % 7) + 7) % 7 === 4) return 7 + 12 * Math.floor(k / 7);
  const n = i + k, oct = Math.floor(n / 7), m = ((n % 7) + 7) % 7;
  return sc[m] + 12 * oct - sc[i];
}
// the same note in the octave nearest c
const nearOct = (n, c) => n + 12 * Math.round((c - n) / 12);
// a cross-stick click for the clean parts
function rim(at, v) { v = v || 1; nz(at, 0.03, 0.24 * v, 'bandpass', 1800, 3, drumBus); osc('triangle', 440, at, 0.03, 0.1 * v, drumBus); }
function harm(m, song) {
  const sc = song.scale, pc = ((m - song.root) % 12 + 12) % 12, i = sc.indexOf(pc);
  if (i < 0) return m - 3;
  const j = (i + 5) % 7; return m - (((sc[i] - sc[j]) + 12) % 12);
}

// Riff letters: x chug, X accented chug, o open chord (2 steps), O ringing open chord (ring steps), . rest
const ARP = [0, 7, 12, 14, 19, 14, 12, 7, 0, 7, 12, 14, 19, 21, 19, 14];
const ARP_DARK = [0, 3, 7, 12, 15, 12, 7, 3, 0, 6, 12, 15, 18, 15, 12, 6];
const SECTIONS = {
  intro:   { pad: true, riff: 'O...............', ring: 14, kick: 'x.........x.....', snare: '........x.......', hats: 8, arps: 0.1, crash: true },
  verse:   { pad: true, riff: 'X.xx.x..x.xx.o..', kick: 'follow', roll: true, snare: 'back', hats: 8, arps: 0.06, lead: 'hook', crash: true },
  chorus:  { pad: true, riff: 'O.....O...O...xx', ring: 5, kick: 'double', snare: 'back', hats: 8, lead: 'melody', crash: true, fill: true },
  chorus2: { pad: true, riff: 'O.....O...O...xx', ring: 5, kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'harm', octave: 12, crash: true, fill: true },
  poly:    { cell: 'X.xx.o.', kick: 'double', snare: 'back', hats: 4, arps: 0.05, tap: true, crash: true },
  break:   { pad: true, riff: 'X..x..X.x..x.O..', ring: 3, kick: 'double', snare: 'half', hats: 4, crash: true, fill: true },
  bintro:  { riff: 'X.x.x.x.xxxxxxxx', kick: 'follow', snare: '............xxxx', hats: 8, arps: 0.08, crash: true },
  briff:   { riff: 'Xx.x.xx.x.xXo.x.', kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'hook', crash: true },
  bpoly:   { cell: 'Xx.o.', kick: 'double', snare: 'back', hats: 4, tap: true, crash: true },
  bchorus: { pad: true, riff: 'O.......O...O...', ring: 7, kick: 'double', snare: 'back', hats: 8, lead: 'melody', crash: true, fill: true },
  bchorus2:{ pad: true, riff: 'O.......O...O...', ring: 7, kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'harm', octave: 12, crash: true, fill: true },
  // the title's intro: power chords that ring into each other (legato) and swell in.
  // S volume swell, O / X ringing accented chord, o / x ringing chord; each rings until the next hit.
  vintro:  { pad: true, legato: true, riffs: ['S...............', 'S...............', 'O.......O.......', 'O.......O...O.O.'], kick: 'x.........x.....', snare: '........x.......', hats: 8, arps: 0.1, crash: true },
  // boss gallop for the Corona
  kriff:   { riff: 'X.xxX.xxX.xxXxXx', kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'hook', crash: true },
  // the Warden's march: stop-start chugs
  wriff:   { riff: 'X..xX..xXx.xX.x.', kick: 'x..xx..xxx.xx.x.', snare: 'back', hats: 8, arps: 0.05, lead: 'hook', crash: true },
  // the First Graft: a wall of sixteenths under a choir pad
  friff:   { pad: true, riff: 'X.xxXx.xX.xxXxXx', kick: 'double', snare: 'back', hats: 8, arps: 0.06, lead: 'hook', crash: true },
  oriff:   { pad: true, riff: 'X..xX..xX..xXxXx', kick: 'double', snare: 'back', hats: 8, arps: 0.06, lead: 'hook', crash: true },
};
// guitar solos: [step, midi, length in steps, bend up from this note]. They stay in the song's middle register and grow
// out of its chorus melody, so they sing along with the band instead of shredding over it.
const SOLOS = [
  // stage 5 (E5 G5 C5 D5, E harmonic minor): a line that climbs the scale in threes and falls back on the D sharp
  [[[0, 76, 3], [3, 78, 3], [6, 79, 2], [8, 83, 6, 81], [14, 79, 2]],
   [[0, 79, 3], [3, 81, 3], [6, 83, 2], [8, 84, 4], [12, 83, 4, 81]],
   [[0, 84, 3], [3, 83, 3], [6, 81, 2], [8, 79, 4], [12, 81, 4]],
   [[0, 83, 4], [4, 81, 2], [6, 79, 2], [8, 75, 8, 76]]],
];
const SONGS = {
  broot: { bpm: 176, root: 40, prog: [0, 1, 8, 11], form: ['bintro', 'oriff', 'oriff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'oriff'], arp: ARP_DARK, scale: [0, 2, 3, 5, 7, 8, 11],
    hook: [[[8, 76, 2], [10, 77, 2], [12, 83, 4]], [[8, 77, 2], [10, 76, 2], [12, 75, 4]], [[8, 72, 2], [10, 76, 2], [12, 79, 4]], [[8, 75, 2], [10, 78, 2], [12, 87, 4]]],
    melody: [[[0, 88, 3], [3, 87, 3], [6, 88, 2], [8, 91, 6], [14, 89, 2]],
             [[0, 89, 3], [3, 88, 3], [6, 86, 2], [8, 84, 6], [14, 83, 2]],
             [[0, 84, 3], [3, 88, 3], [6, 91, 2], [8, 96, 6], [14, 95, 2]],
             [[0, 87, 6], [6, 90, 2], [8, 87, 8, 88]]] },
  // the guardians' own songs
  bwarden: { bpm: 160, root: 35, prog: [0, 8, 5, 7], form: ['bintro', 'wriff', 'wriff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'wriff'], arp: ARP_DARK, scale: [0, 2, 3, 5, 7, 8, 11],
    hook: [[[8, 78, 2], [10, 79, 2], [12, 83, 4]], [[8, 83, 2], [10, 79, 2], [12, 74, 4]], [[8, 76, 2], [10, 79, 2], [12, 83, 4]], [[8, 82, 2], [10, 85, 2], [12, 90, 4]]],
    melody: [[[0, 83, 4], [4, 78, 2], [6, 83, 2], [8, 86, 6], [14, 85, 2]],
             [[0, 86, 4], [4, 83, 2], [6, 79, 2], [8, 83, 6], [14, 79, 2]],
             [[0, 79, 4], [4, 83, 2], [6, 86, 2], [8, 88, 6], [14, 86, 2]],
             [[0, 85, 6], [6, 82, 2], [8, 78, 8]]] },
  bfirst: { bpm: 172, root: 36, prog: [0, 1, 8, 7], form: ['bintro', 'friff', 'friff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'friff'], arp: ARP_DARK, scale: [0, 2, 3, 5, 7, 8, 11],
    hook: [[[8, 79, 2], [10, 80, 2], [12, 84, 4]], [[8, 80, 2], [10, 77, 2], [12, 77, 4]], [[8, 75, 2], [10, 80, 2], [12, 84, 4]], [[8, 83, 2], [10, 86, 2], [12, 91, 4]]],
    melody: [[[0, 84, 4], [4, 83, 2], [6, 84, 2], [8, 87, 6], [14, 86, 2]],
             [[0, 84, 4], [4, 80, 2], [6, 77, 2], [8, 80, 6], [14, 77, 2]],
             [[0, 80, 4], [4, 84, 2], [6, 87, 2], [8, 87, 6], [14, 86, 2]],
             [[0, 86, 6], [6, 83, 2], [8, 79, 8]]] },
  bmatriarch: { bpm: 164, root: 33, prog: [0, 1, 0, 8], form: ['bintro', 'briff', 'briff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'briff'], arp: ARP_DARK, scale: [0, 2, 3, 5, 7, 8, 11],
    hook: [[[8, 81, 2], [10, 82, 2], [12, 84, 4]], [[8, 82, 2], [10, 81, 2], [12, 80, 4]], [[8, 81, 2], [10, 84, 2], [12, 88, 4]], [[8, 89, 2], [10, 88, 2], [12, 86, 2], [14, 84, 2]]],
    melody: [[[0, 81, 2], [2, 80, 2], [4, 81, 4], [8, 84, 6], [14, 82, 2]],
             [[0, 82, 4], [4, 81, 2], [6, 80, 2], [8, 77, 4], [12, 76, 4]],
             [[0, 81, 2], [2, 84, 2], [4, 88, 4], [8, 89, 6], [14, 88, 2]],
             [[0, 89, 4], [4, 88, 4], [8, 84, 4], [12, 80, 4]]] },
  bcorona: { bpm: 168, root: 38, prog: [0, 8, 10, 7], form: ['bintro', 'kriff', 'kriff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'kriff'], arp: ARP_DARK, scale: [0, 2, 3, 5, 7, 8, 11],
    hook: [[[8, 74, 2], [10, 76, 2], [12, 77, 4]], [[8, 77, 2], [10, 76, 2], [12, 74, 4]], [[8, 72, 2], [10, 74, 2], [12, 76, 4]], [[8, 73, 2], [10, 76, 2], [12, 81, 4]]],
    melody: [[[0, 74, 4], [4, 72, 2], [6, 74, 2], [8, 77, 6], [14, 76, 2]],
             [[0, 74, 4], [4, 70, 2], [6, 74, 2], [8, 77, 6], [14, 74, 2]],
             [[0, 72, 4], [4, 76, 2], [6, 79, 2], [8, 76, 6], [14, 72, 2]],
             [[0, 73, 6], [6, 76, 2], [8, 81, 8]]] },
  title: { bpm: 140, root: 35, prog: [0, 8, 10, 5], form: ['vintro'], arp: ARP, vol: 0.6, scale: [0, 2, 3, 5, 7, 8, 10] },
  boss: { bpm: 158, root: 35, prog: [0, 1, 0, -2], form: ['bintro', 'briff', 'briff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'briff'], arp: ARP_DARK, scale: [0, 1, 3, 5, 7, 8, 10],
    hook: [[[8, 83, 2], [10, 84, 2], [12, 86, 4]], [[8, 84, 2], [10, 83, 2], [12, 79, 4]], [[8, 83, 2], [10, 86, 2], [12, 90, 4]], [[8, 88, 2], [10, 86, 2], [12, 84, 2], [14, 83, 2]]],
    melody: [[[0, 71, 2], [2, 72, 2], [4, 74, 4], [8, 78, 6], [14, 76, 2]],
             [[0, 79, 4], [4, 78, 2], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
             [[0, 71, 2], [2, 74, 2], [4, 78, 4], [8, 83, 6], [14, 81, 2]],
             [[0, 79, 4], [4, 78, 4], [8, 76, 4], [12, 74, 4]]] },
};
// ---------- the stage songs: melodic prog ----------
// Each stage has its own key, tempo and feel, written in the bright, layered melodic-prog style: clean chorused
// arpeggios on extended chords, syncopated chugs that land across the bar, tapped runs on the lead guitar, a clean
// breakdown, and a last chorus that lifts the whole band up a key. Arpeggios and taps are written in scale steps above
// each chord's root (0 root, 2 third, 4 fifth, 6 seventh, 7 octave, 8 ninth...), so every chord gets its own colour.
const Z16 = '................';
const ARPS_MAJ9 = [0, 4, 7, 8, 9, 8, 7, 4, 0, 4, 6, 8, 9, 11, 9, 8];        // root fifth octave ninth tenth, then the seventh
const ARPS_SUS = [0, 1, 4, 7, 8, 7, 4, 1, 0, 4, 7, 8, 11, 8, 7, 4];         // the second instead of the third: open, ringing
const ARPS_MIN9 = [0, 2, 4, 6, 8, 6, 4, 2, 0, 4, 6, 8, 9, 8, 6, 4];         // a full ninth chord climbing and falling
const TAPS_THREE = [0, 4, 7, 0, 4, 7, 0, 4, 7, 2, 4, 8, 2, 4, 8, 7];        // three-note shapes over four: the rhythm turns
const TAPS_RUN = [0, 2, 4, 6, 7, 9, 11, 13, 14, 13, 11, 9, 7, 6, 4, 2];     // up two octaves in thirds and back
const TAPS_WIDE = [0, 4, 7, 9, 7, 4, 0, 4, 7, 9, 11, 9, 7, 4, 7, 9];        // fives and sixes against the beat
const TAPS_SUS = [0, 1, 4, 7, 8, 7, 4, 1, 0, 1, 4, 7, 8, 11, 8, 7];
// one song's sections, prefixed so each song's riffs stay its own; o.mods changes any section, o.extra adds new ones
function mpSections(px, o) {
  const chorus = { pad: true, legato: true, hi: true, big: true, cprog: true, riff: o.chorus, kick: 'drive', snare: 'back', ride: true, lead: 'melody', crash: true, fill: true };
  const base = {
    intro:   { pad: true, legato: true, riffs: [Z16, Z16, Z16, 'S.......S.......'], arps: 0.16, tapS: o.tap, tapFrom: 2, tapV: 0.08, riser: true, crash: true },
    verse:   { riff: o.verse, kick: 'follow', snare: 'back', hats: 8, ghost: true, arps: 0.07, lead: 'hook', crash: true },
    verse2:  { cell: o.cell, kick: 'follow', snare: 'back', ride: true, ghost: true, arps: 0.05, tapS: o.tap, tapV: 0.1, crash: true },
    chorus,
    clean:   { pad: true, arps: 0.17, kick: 'x.........x.....', snare: 'rim', hats: 8, hatV: 0.45, lead: 'clean', line: 'bridge', crash: true },
    tapsolo: { pad: true, legato: true, big: true, riff: o.tapRiff || 'O.......O...O...', kick: 'drive', snare: 'back', ride: true, tapS: o.solo || o.tap, tapV: 0.15, crash: true, fill: true },
    chorus2: Object.assign({}, chorus, { arps: 0.05, lead: 'harm', octave: 12 }),
    swell:   { pad: true, legato: true, riffs: [Z16, Z16, 'S.......S.......', 'S...S...S...S...'], arps: 0.12, lead: 'clean', line: 'bridge', build: true, riser: true, crash: true },
    lift:    Object.assign({}, chorus, { arps: 0.05, lead: 'harm', octave: 12, lift: o.lift || 2 }),
  };
  Object.assign(base, o.extra || {});
  for (const k in base) SECTIONS[px + k] = Object.assign({ kick: Z16, snare: Z16, riff: Z16 }, base[k], (o.mods || {})[k]);
}
// stage 1, the vault: D lydian, bright and open. D E Bm A in the verse, the lydian E major lifting it each time
mpSections('a', { verse: 'X..x..X..x..X.x.', cell: 'X..x.x.', chorus: 'O.....O...O...O.', tap: TAPS_THREE, solo: TAPS_RUN });
// stage 2, the hive: C# dorian in half time, heavy and swaying, the riffs cut in nines across the bar
mpSections('h', { verse: 'X..X..X...x.X.x.', cell: 'X..x.x..x', chorus: 'O.......O.....o.', tap: TAPS_SUS, solo: TAPS_WIDE,
  mods: { verse: { snare: 'half' }, verse2: { snare: 'half' }, chorus: { kick: 'x.....x.x.....x.', snare: 'half' }, chorus2: { kick: 'x.....x.x.....x.', snare: 'half' }, lift: { kick: 'x.....x.x.....x.', snare: 'half' } } });
// stage 3, the corona: A lydian at a gallop, sparkling and fast, the taps running the length of the neck
mpSections('c', { verse: 'X.xxX.xxX.xxX.xx', cell: 'X.x.x', chorus: 'O...O...O...O.O.', tap: TAPS_RUN, solo: TAPS_THREE, tapRiff: 'X.xxX.xxO...O...',
  mods: { verse: { kick: 'x.xxx.xxx.xxx.xx', ghost: false } } });
// stage 4, the heart: F minor, slow and aching, the kick a heartbeat under it all, a chorus that turns to A flat major
mpSections('t', { verse: 'X...x.x.X.......', cell: 'X...x..', chorus: 'O.......O.......', tap: TAPS_SUS, solo: TAPS_THREE, lift: 1,
  mods: { verse: { kick: 'x..x....x..x....', snare: 'half' }, verse2: { kick: 'x..x....x..x....' }, chorus: { kick: 'x..x..x.x..x..x.' }, chorus2: { kick: 'x..x..x.x..x..x.' }, lift: { kick: 'x..x..x.x..x..x.' } } });
// stage 5, the root: E harmonic minor, the riffs in threes like turning geometry, a twin-lead solo before the taps
mpSections('r', { verse: 'X..x..X.X..x..x.', cell: 'X..x..x..x.', chorus: 'O..O..O.O...O...', tap: TAPS_THREE, solo: TAPS_RUN,
  extra: { solo: { pad: true, legato: true, hi: true, big: true, riff: 'X..X..X..X..X.X.', kick: 'x..x..x..x..x.x.', snare: 'back', ride: true, lead: 'solo', solo: 0, crash: true, fill: true } } });
Object.assign(SONGS, {
  vault: { bpm: 136, root: 38, prog: [0, 2, 9, 7], cprog: [9, 7, 0, 2], scale: [0, 2, 4, 6, 7, 9, 11], arp: ARP, arpS: ARPS_MAJ9,
    form: ['aintro', 'averse', 'averse2', 'achorus', 'aclean', 'atapsolo', 'achorus2', 'aswell', 'alift'],
    // D E Bm A under the verse, Bm A D E under the chorus
    hook: [[[8, 81, 2], [10, 85, 2], [12, 88, 4]], [[8, 90, 2], [10, 88, 2], [12, 80, 4]], [[8, 78, 2], [10, 81, 2], [12, 86, 4]], [[4, 85, 2], [6, 83, 2], [8, 81, 8]]],
    melody: [[[0, 78, 3], [3, 81, 3], [6, 83, 2], [8, 85, 4], [12, 86, 4]],
             [[0, 88, 6], [6, 85, 2], [8, 81, 4], [12, 83, 2], [14, 85, 2]],
             [[0, 86, 3], [3, 85, 3], [6, 81, 2], [8, 90, 6], [14, 88, 2]],
             [[0, 92, 4], [4, 88, 2], [6, 85, 2], [8, 80, 8]]],
    bridge: [[[0, 74, 4], [4, 76, 2], [6, 78, 2], [8, 81, 8]], [[0, 80, 4], [4, 78, 2], [6, 76, 2], [8, 71, 8]],
             [[0, 74, 4], [4, 73, 2], [6, 71, 2], [8, 78, 8]], [[0, 76, 6], [6, 73, 2], [8, 69, 8]]] },
  hive: { bpm: 118, root: 37, prog: [0, 5, 3, 10], cprog: [3, 10, 5, 7], scale: [0, 2, 3, 5, 7, 9, 10], arp: ARP, arpS: ARPS_SUS,
    form: ['hintro', 'hverse', 'hverse2', 'hchorus', 'hclean', 'hverse', 'htapsolo', 'hchorus2', 'hswell', 'hlift'],
    // C#m F# E B under the verse, E B F# G#m under the chorus
    hook: [[[8, 80, 2], [10, 83, 2], [12, 85, 4]], [[8, 87, 2], [10, 85, 2], [12, 82, 4]], [[8, 80, 2], [10, 83, 2], [12, 88, 4]], [[4, 87, 2], [6, 85, 2], [8, 83, 8]]],
    melody: [[[0, 80, 6], [6, 83, 2], [8, 88, 6], [14, 87, 2]],
             [[0, 85, 6], [6, 83, 2], [8, 78, 4], [12, 82, 4]],
             [[0, 82, 6], [6, 85, 2], [8, 90, 6], [14, 88, 2]],
             [[0, 87, 8], [8, 83, 4], [12, 80, 4]]],
    bridge: [[[0, 76, 4], [4, 78, 2], [6, 80, 2], [8, 85, 8]], [[0, 82, 6], [6, 80, 2], [8, 78, 8]],
             [[0, 76, 4], [4, 80, 2], [6, 83, 2], [8, 88, 8]], [[0, 87, 6], [6, 85, 2], [8, 83, 8]]] },
  corona: { bpm: 164, root: 33, prog: [0, 2, 7, 4], cprog: [9, 7, 0, 2], scale: [0, 2, 4, 6, 7, 9, 11], arp: ARP, arpS: ARPS_MAJ9,
    form: ['cintro', 'cverse', 'cverse2', 'cchorus', 'ctapsolo', 'cverse', 'cchorus2', 'cclean', 'cswell', 'clift'],
    // A B E C#m under the verse, F#m E A B under the chorus
    hook: [[[8, 76, 2], [10, 80, 2], [12, 87, 4]], [[8, 87, 2], [10, 85, 2], [12, 83, 4]], [[8, 80, 2], [10, 83, 2], [12, 88, 4]], [[4, 85, 2], [6, 83, 2], [8, 80, 8]]],
    melody: [[[0, 81, 4], [4, 80, 2], [6, 78, 2], [8, 85, 6], [14, 83, 2]],
             [[0, 83, 4], [4, 80, 2], [6, 76, 2], [8, 88, 6], [14, 87, 2]],
             [[0, 88, 4], [4, 85, 2], [6, 81, 2], [8, 87, 6], [14, 88, 2]],
             [[0, 90, 6], [6, 87, 2], [8, 83, 8]]],
    bridge: [[[0, 73, 4], [4, 75, 4], [8, 76, 8]], [[0, 78, 4], [4, 75, 4], [8, 71, 8]],
             [[0, 80, 4], [4, 83, 4], [8, 88, 8]], [[0, 85, 6], [6, 83, 2], [8, 80, 8]]] },
  heart: { bpm: 108, root: 41, prog: [0, 3, 8, 10], cprog: [8, 10, 3, 0], scale: [0, 2, 3, 5, 7, 8, 10], arp: ARP, arpS: ARPS_MIN9,
    form: ['tintro', 'tverse', 'tverse2', 'tchorus', 'tclean', 'ttapsolo', 'tchorus2', 'tswell', 'tlift'],
    // Fm Ab Db Eb under the verse, Db Eb Ab Fm under the chorus
    hook: [[[8, 77, 2], [10, 80, 2], [12, 84, 4]], [[8, 87, 2], [10, 84, 2], [12, 79, 4]], [[8, 80, 2], [10, 84, 2], [12, 89, 4]], [[4, 87, 2], [6, 85, 2], [8, 82, 8]]],
    melody: [[[0, 84, 6], [6, 85, 2], [8, 89, 6], [14, 87, 2]],
             [[0, 87, 6], [6, 85, 2], [8, 82, 4], [12, 84, 4]],
             [[0, 84, 4], [4, 87, 4], [8, 92, 6], [14, 91, 2]],
             [[0, 89, 8], [8, 84, 4], [12, 80, 4]]],
    bridge: [[[0, 72, 4], [4, 75, 4], [8, 77, 8]], [[0, 79, 4], [4, 80, 4], [8, 84, 8]],
             [[0, 77, 4], [4, 80, 4], [8, 85, 8]], [[0, 82, 6], [6, 80, 2], [8, 79, 8]]] },
  root: { bpm: 146, root: 40, prog: [0, 3, 8, 10], cprog: [8, 10, 3, 7], scale: [0, 2, 3, 5, 7, 8, 11], arp: ARP, arpS: ARPS_MIN9,
    form: ['rintro', 'rverse', 'rverse2', 'rchorus', 'rsolo', 'rclean', 'rtapsolo', 'rchorus2', 'rswell', 'rlift'],
    // E G C D under the verse, C D G B under the chorus
    hook: [[[6, 79, 2], [8, 78, 2], [10, 79, 2], [12, 83, 4]], [[6, 83, 2], [8, 81, 2], [10, 79, 3], [13, 78, 3]], [[6, 76, 2], [8, 79, 2], [10, 84, 2], [12, 83, 4]], [[4, 81, 2], [6, 79, 2], [8, 78, 8]]],
    melody: [[[0, 84, 3], [3, 83, 3], [6, 79, 2], [8, 76, 6], [14, 79, 2]],
             [[0, 86, 3], [3, 84, 3], [6, 81, 2], [8, 78, 6], [14, 81, 2]],
             [[0, 83, 3], [3, 86, 3], [6, 91, 2], [8, 88, 6], [14, 86, 2]],
             [[0, 87, 6], [6, 83, 2], [8, 78, 8]]],
    bridge: [[[0, 71, 4], [4, 76, 4], [8, 79, 8]], [[0, 78, 4], [4, 74, 4], [8, 71, 8]],
             [[0, 72, 4], [4, 76, 4], [8, 79, 8]], [[0, 78, 6], [6, 76, 2], [8, 74, 8]]] },
});
// the ending: E major at last, after the root's E minor. Clean and slow while Wren lets go, then a big chorus for the credits
mpSections('e', { verse: 'X.......X...x...', cell: 'X...x..', chorus: 'O.......O...O...', tap: TAPS_SUS, solo: TAPS_WIDE,
  mods: { intro: { tapS: null }, chorus: { kick: 'x.......x...x...' }, chorus2: { kick: 'x.......x...x...' } } });
SONGS.ending = { bpm: 92, root: 40, prog: [0, 9, 5, 7], cprog: [5, 7, 9, 4], scale: [0, 2, 4, 5, 7, 9, 11], arp: ARP, arpS: ARPS_MAJ9, vol: 0.85,
  form: ['eintro', 'eclean', 'eclean', 'eswell', 'echorus', 'echorus2', 'eclean', 'elift'],
  // E C#m A B under the verse, A B C#m G#m under the chorus
  hook: [[[8, 80, 2], [10, 83, 2], [12, 88, 4]], [[8, 85, 2], [10, 83, 2], [12, 80, 4]], [[8, 81, 2], [10, 85, 2], [12, 88, 4]], [[4, 87, 2], [6, 85, 2], [8, 83, 8]]],
  melody: [[[0, 85, 3], [3, 83, 3], [6, 81, 2], [8, 80, 4], [12, 81, 4]],
           [[0, 83, 6], [6, 87, 2], [8, 90, 4], [12, 87, 4]],
           [[0, 88, 3], [3, 87, 3], [6, 85, 2], [8, 80, 6], [14, 83, 2]],
           [[0, 87, 4], [4, 83, 2], [6, 80, 2], [8, 83, 8]]],
  bridge: [[[0, 76, 4], [4, 80, 4], [8, 83, 8]], [[0, 85, 4], [4, 83, 4], [8, 80, 8]],
           [[0, 81, 4], [4, 80, 2], [6, 78, 2], [8, 76, 8]], [[0, 78, 6], [6, 80, 2], [8, 83, 8]]] };
// ---------- v33: the dark pass ----------
// Pat asked for less whimsy and more danger. Each stage song moves into a darker mode degree for degree, so its melodies
// keep their shape but turn menacing (lydian and dorian become phrygian, the corona phrygian dominant, the heart harmonic
// minor). The clean sparkle drops back, the ride cymbals give way to hats and double kick, the airy clean breakdown
// becomes a heavy half-time one with the lead on top, and the last chorus no longer lifts up a key. The ending stays
// bright: it is the one place the story lets the light back in.
function remode(song, to, bpm) {
  const from = song.scale;
  const map = (n, base) => {
    const r = n - base, pc = ((r % 12) + 12) % 12, oct = r - pc;
    let i = from.length - 1; while (i > 0 && from[i] > pc) i--;
    return base + oct + to[i] + (pc - from[i]);
  };
  for (const k of ['hook', 'melody', 'bridge']) if (song[k]) song[k] = song[k].map(bar => bar.map(n => { const m = n.slice(); m[1] = map(n[1], song.root); if (m[3]) m[3] = map(n[3], song.root); return m; }));
  for (const k of ['prog', 'cprog']) if (song[k]) song[k] = song[k].map(d => map(d, 0));
  song.scale = to; song.arp = ARP_DARK; song.dark = true; if (bpm) song.bpm = bpm;
}
const PHRYG = [0, 1, 3, 5, 7, 8, 10], PHRYG_DOM = [0, 1, 4, 5, 7, 8, 10], HARM_MIN = [0, 2, 3, 5, 7, 8, 11];
remode(SONGS.vault, PHRYG, 150);
remode(SONGS.hive, PHRYG, 124);
remode(SONGS.corona, PHRYG_DOM, 174);
remode(SONGS.heart, HARM_MIN, 114);
remode(SONGS.root, HARM_MIN, 156);
remode(SONGS.title, PHRYG, 132);
for (const px of 'ahctr') {
  const S = (k) => SECTIONS[px + k];
  Object.assign(S('intro'), { arps: 0.07, tapS: null });
  S('verse').arps = 0.03; S('verse2').arps = 0.025;
  for (const k of ['verse2', 'chorus', 'chorus2', 'lift', 'tapsolo']) Object.assign(S(k), { ride: false, hats: 8 });
  if ('acr'.includes(px)) for (const k of ['chorus', 'chorus2', 'lift', 'tapsolo']) S(k).kick = 'double';
  S('chorus2').arps = 0.02; S('lift').arps = 0.02; S('lift').lift = 0;
  Object.assign(S('tapsolo'), { tapV: 0.11, riff: 'X.xxX.xxO...X.x.', legato: false });
  Object.assign(S('clean'), { arps: 0.03, lead: 'melody', line: 'bridge', riff: 'X..x..X...x.X...', kick: 'x..x..x...x.x...', snare: 'half', hats: 8, hatV: 0.8 });
  Object.assign(S('swell'), { arps: 0.04, lead: 'hook', line: 'bridge' });
}
// harder verse riffs: driving sixteenths where the old ones skipped
Object.assign(SECTIONS.averse, { riff: 'X.xxX.x.X.xxX.xx' }); SECTIONS.averse2.cell = 'X.xX.x.';
Object.assign(SECTIONS.tverse, { riff: 'X..xX.x.X..x.x..' });
const mus = { next: 0, step: 0, song: null, lastBoss: null };
function musicTick() {
  if (!actx || actx.state !== 'running' || !gtrIn) return;
  const bs = bossRef && bossRef.song && SONGS[bossRef.song] ? bossRef.song : 'boss', ss = ['vault', 'vault', 'hive', 'corona', 'heart', 'root'][stageN] || 'vault';
  // Pat: the boss song is for the end bosses only; a mid-boss fights to the stage's own song
  const endBoss = bossRef && (bossRef.guardian || ['warship', 'matriarch', 'helio', 'firstgraft', 'root'].includes(bossRef.type));
  // Dec 2 (Pat): an end boss's song plays on through its death and the victory roll, and stops with the results
  if (endBoss) mus.lastBoss = bs; else if (!victory) mus.lastBoss = null;
  const fight = endBoss ? bs : victory && mus.lastBoss ? mus.lastBoss : null;
  // Dec 5 (Pat): the stage song starts right away under the story talk ("they have short intros that the
  // charachters can talk over"); only a long intro (Stage 4, 5) is still skipped by "from" in loops.json
  // Dec 5 (Pat): the attract demo plays the title song on through, instead of going quiet
  // Dec 3 (Pat): on the continue screen the song keeps its place too, so taking a continue carries straight on
  const contWait = state === 'over' && typeof contLeft !== 'undefined' && contLeft > 0;
  // Dec 6 (Pat): his own songs for the screens that had none: the hangar (and gallery), the stage results and game
  // over. Recorded only: without the file the hangar falls back to the title song and the other two stay quiet
  const own = k => (typeof recSlot === 'function' && recSlot(k) ? k : null);
  const isWave = practice && practice.kind === 'wave';
  // Dec 15 (Pat): the bio armour test stage has its own recorded song (music/bio2.mp3, "Vertical
  // Annihilation"); normal Stage 2 keeps hive/stage2, and end bosses still take over as before.
  // Recorded only: without the file the bio stage falls back to the hive song like normal Stage 2.
  const bioSong = typeof bioLook !== 'undefined' && bioLook && stageN === 2 ? own('bio') : null;
  const want = attract ? 'title' : state === 'play' ? (isWave ? own('wave') : (fight || bioSong || (SONGS[ss] ? ss : 'vault'))) : state === 'ending' || state === 'credits' ? 'ending'
    : state === 'clear' ? own('results') : state === 'over' ? (contWait ? null : own('gameover'))
    : state === 'gallery' || state === 'hangar' ? own('hangar') || 'title' : menuBg() ? 'title' : null;
  recFollow();
  if (rec.src && (frozen() || contWait) && musicOn && !muted) { recHush(true); return; }   // paused: the song keeps its place, quietly
  recHush(false);
  if (!want || !musicOn || muted) { mus.song = null; recStop(); return; }
  if (recTick(want)) { mus.song = null; return; }   // v35: a recorded song file plays instead of the band
  if (want !== mus.song) {
    mus.song = want; mus.step = 0; mus.next = actx.currentTime + 0.06;
    for (const d of leadDelay) d.delayTime.setValueAtTime(60 / SONGS[want].bpm * 0.75, actx.currentTime);
  }
  const song = SONGS[mus.song], sd = 60 / song.bpm / 4;
  while (mus.next < actx.currentTime + 0.12) { playStep(song, mus.step, mus.next, sd); mus.next += sd; mus.step++; }
}
// how many steps a hit can ring: itself plus the rests after it, up to max
const riffAt = (sec, j) => sec.cell ? sec.cell[j % sec.cell.length] : (sec.riffs ? sec.riffs[Math.floor(j / 16) % 4] : sec.riff)[j % 16];
function ringGap(sec, inSec, max) {
  let n = 1;
  for (let i = 1; i < max; i++) { if (riffAt(sec, inSec + i) !== '.') break; n++; }
  return n;
}
function playStep(song, step, at, sd) {
  const sIdx = Math.floor(step / 64) % song.form.length, sec = SECTIONS[song.form[sIdx]];
  const next = SECTIONS[song.form[(sIdx + 1) % song.form.length]];
  const inSec = step % 64, bar = Math.floor(inSec / 16), s16 = inSec % 16;
  const prog = (sec.cprog && song.cprog) || song.prog, tr = sec.lift || 0, deg = prog[bar], root = song.root + tr + deg, vol = song.vol || 1;
  const hm = (m) => harm(m - tr, song) + tr;   // harmony a third below, in the lifted key
  // guitars
  const c = riffAt(sec, inSec);
  let hit = false;
  if (sec.legato) {
    if (c !== '.') { gtr(root, at, sd * ringGap(sec, inSec, 16) + 0.05, c === 'S' ? 'swell' : 'ring', c === 'X' || c === 'O' || c === 'S', sec.hi ? hiVoicing(song, prog[bar]) : null); hit = true; }
  }
  else if (c === 'x' || c === 'X') { gtr(root, at, sd * 0.95 * ringGap(sec, inSec, c === 'X' ? 4 : 2), false, c === 'X'); hit = true; }
  else if (c === 'o') { gtr(root, at, sd * 2, true, true); hit = true; }
  else if (c === 'O') { gtr(root, at, sd * (sec.ring || 6), true, true); hit = true; }
  // transitions: a crash on each new part, a reversed cymbal swelling into the big ones, a riser across the last bar
  if (inSec === 0 && sec.crash) crash(at);
  if (inSec === 56 && next.big && next !== sec) revCym(at, sd * 8);
  if (sec.riser && inSec === 48) riser(root, at, sd * 16);
  // drums
  if (sec.kick === 'follow') {
    if (sec.roll && bar % 2 === 1 && s16 >= 12) kick2(at, 0.85 + (s16 - 12) * 0.05, s16 % 2);
    else if (hit) kick(at, c === 'x' ? 0.8 : 1);
  }
  else if (sec.kick === 'double') kick2(at, s16 % 4 === 0 ? 1.08 : s16 % 2 ? 0.74 : 0.86, s16 % 2);
  else if (sec.kick === 'drive') { if (s16 % 2 === 0) kick2(at, s16 % 4 === 0 ? 1.05 : 0.84, (s16 / 2) % 2); }
  else if (sec.kick === 'gallop') { if (s16 % 4 !== 1) kick(at, s16 % 4 ? 0.75 : 1); }
  else if (sec.kick && sec.kick[s16] === 'x') kick(at, vol);
  const fillNow = sec.fill && bar === 3 && s16 >= 12;
  if (fillNow) { if (s16 < 14) snare(at, 0.5 + (s16 - 12) * 0.15); else tom(at, s16 === 14 ? 140 : 95, 0.9); if (s16 % 2) tom(at + sd * 0.5, s16 === 13 ? 180 : 110, 0.7); }
  else if (sec.build && bar === 3) { if (s16 >= 8 || s16 % 2 === 0) snare(at, 0.3 + s16 * 0.04); if (s16 === 0 || s16 === 4) tom(at, s16 ? 110 : 150, 0.6); }
  else if (sec.snare === 'back') { if (s16 === 4 || s16 === 12) snare(at); }
  else if (sec.snare === 'half') { if (s16 === 8) snare(at); }
  else if (sec.snare === 'rim') { if (s16 === 8) rim(at); }
  else if (sec.snare && sec.snare[s16] === 'x') snare(at, s16 >= 12 ? 0.5 + (s16 - 12) * 0.15 : 0.8);
  // ghost notes between the backbeats keep a groove moving under the chugs
  if (sec.ghost && !fillNow && (s16 === 7 || s16 === 10 || s16 === 15)) snare(at, 0.15);
  if (sec.ride) { if (s16 % 2 === 0) ride(at, s16 === 0, s16 % 4 ? 0.7 : 1); }
  else if (sec.hats === 8 && s16 % 2 === 0) hat(at, false, (s16 % 4 ? 0.7 : 1) * (sec.hatV || 1));
  else if (sec.hats === 4 && s16 % 4 === 0) hat(at, s16 === 8, sec.hatV || 1);
  // tapped arpeggio and lead
  if (sec.arps) clean(song.arpS ? nearOct(root, 57) + dia(song, deg, song.arpS[s16]) : root + 24 + song.arp[s16], at, sd * 3, sec.arps * 2.6 * vol);
  if (sec.pad && s16 === 0) padChord(root, at, sd * 16, song, deg);
  // tapped runs on the lead guitar, through its delay so the notes cascade
  if (sec.tapS && bar >= (sec.tapFrom || 0)) leadVoice(nearOct(root, 66) + dia(song, deg, sec.tapS[s16]), at, sd * 0.92, sec.tapV || 0.12, 0, leadBus, 0, true);
  if (sec.lead === 'solo') {
    const line = SOLOS[sec.solo][bar];
    for (const n of line) if (n[0] === s16) {
      const len = sd * n[2] * 0.97, bend = n[3] || 0;
      const prev = line[line.indexOf(n) - 1], slide = bend || (prev && n[2] >= 2 && Math.abs(prev[1] - n[1]) <= 2 ? prev[1] : n[2] <= 1 ? n[1] : 0);
      const bt = bend ? Math.min(0.18, len * 0.4) : 0;
      leadVoice(n[1] + tr, at, len, 0.2, slide ? slide + tr : 0, leadBus, bt, true);
      // the twin guitar harmonises the long notes a third below, softly
      if (n[2] >= 4) leadVoice(hm(n[1] + tr), at + 0.009, len, 0.12, slide ? hm(slide + tr) : 0, harmBus, bt, true);
    }
  }
  else if (sec.lead === 'clean') {
    for (const n of (song[sec.line] || song.melody)[bar]) if (n[0] === s16) clean(n[1] + tr, at, sd * n[2] * 1.4, 0.13);
  }
  else if (sec.lead) {
    const line = song[sec.line || (sec.lead === 'hook' ? 'hook' : 'melody')], up = (sec.octave || 0) + tr;
    if (line) for (const n of line[bar]) if (n[0] === s16) {
      const len = sd * n[2] * 0.95;
      const prev = line[bar][line[bar].indexOf(n) - 1], slide = prev && n[2] >= 4 && Math.abs(prev[1] - n[1]) <= 2 ? prev[1] + up : 0;
      leadVoice(n[1] + up, at, len, sec.lead === 'hook' ? 0.26 : 0.3, slide);
      if (sec.lead === 'harm' || sec.lead === 'melody') leadVoice(hm(n[1] + up), at + 0.009, len, sec.lead === 'harm' ? 0.2 : 0.14, slide ? hm(slide) : 0, harmBus);
    }
  }
  if (sec.tap && bar >= 2) leadVoice(root + 36 + song.arp[(s16 * 3) % 16], at, sd * 0.9, 0.13);
}
