// ---------- music: an original prog-metal sequencer ----------
// Synth "guitars" (detuned saws into a shared distortion and cab EQ, double tracked hard left and right),
// a sub bass, a synthesized drum kit and a delayed lead. Songs are 4-bar sections on a 16th-note grid.
const midi = (n) => 440 * Math.pow(2, (n - 69) / 12);
let gtrIn = null, leadBus = null, drumBus = null, leadDelay = null;
function shaperCurve(k) { const n = 2048, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = Math.tanh(k * x) / Math.tanh(k); } return c; }
function buildMusicBus() {
  const curve = shaperCurve(4);
  gtrIn = [-0.75, 0.75].map((pan) => {
    const inp = actx.createGain();
    const pre = actx.createBiquadFilter(); pre.type = 'highpass'; pre.frequency.value = 85;
    const drive = actx.createGain(); drive.gain.value = 10;
    const sh = actx.createWaveShaper(); sh.curve = curve; sh.oversample = '2x';
    const scoop = actx.createBiquadFilter(); scoop.type = 'peaking'; scoop.frequency.value = 650; scoop.Q.value = 0.9; scoop.gain.value = -7;
    const bite = actx.createBiquadFilter(); bite.type = 'peaking'; bite.frequency.value = 2500; bite.Q.value = 1.1; bite.gain.value = 5;
    const cab = actx.createBiquadFilter(); cab.type = 'lowpass'; cab.frequency.value = 5000; cab.Q.value = 0.8;
    const out = actx.createGain(); out.gain.value = 0.42;
    inp.connect(pre); pre.connect(drive); drive.connect(sh); sh.connect(scoop); scoop.connect(bite); bite.connect(cab); cab.connect(out);
    if (actx.createStereoPanner) { const p = actx.createStereoPanner(); p.pan.value = pan; out.connect(p); p.connect(musicGain); }
    else out.connect(musicGain);
    return inp;
  });
  leadBus = actx.createGain(); leadBus.gain.value = 0.8; leadBus.connect(musicGain);
  leadDelay = actx.createDelay(1.5); leadDelay.delayTime.value = 0.32;
  const fb = actx.createGain(); fb.gain.value = 0.33;
  const dlp = actx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 2600;
  const wet = actx.createGain(); wet.gain.value = 0.4;
  leadBus.connect(leadDelay); leadDelay.connect(dlp); dlp.connect(fb); fb.connect(leadDelay); dlp.connect(wet); wet.connect(musicGain);
  drumBus = actx.createGain(); drumBus.gain.value = 0.85; drumBus.connect(musicGain);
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
// one guitar hit: palm-muted chug or open power chord, double tracked
function gtr(root, at, dur, open, accent) {
  const ivs = open ? [0, 7, 12] : [0, 7];
  for (let side = 0; side < 2; side++) {
    const t0 = at + side * 0.007, det = side ? 1.004 : 0.996;
    const f = actx.createBiquadFilter(); f.type = 'lowpass';
    f.frequency.setValueAtTime(open ? 3200 : 1500, t0);
    f.frequency.exponentialRampToValueAtTime(open ? 1800 : 380, t0 + (open ? dur : 0.07));
    const g = actx.createGain(); const v = (accent ? 0.3 : 0.22) * (open ? 0.8 : 1);
    g.gain.setValueAtTime(v, t0); g.gain.exponentialRampToValueAtTime(open ? v * 0.5 : 0.0001, t0 + (open ? dur * 0.8 : Math.min(dur, 0.11)));
    if (open) g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    f.connect(g); g.connect(gtrIn[side]);
    for (const iv of ivs) {
      const o = actx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(midi(root + iv) * det, t0);
      o.connect(f); o.start(t0); o.stop(t0 + dur + 0.03);
    }
  }
  osc('sine', midi(root), at, open ? dur : Math.min(dur, 0.14), open ? 0.3 : 0.38, musicGain); // sub bass
}
function kick(at, v) {
  const o = actx.createOscillator(), g = actx.createGain();
  o.frequency.setValueAtTime(170, at); o.frequency.exponentialRampToValueAtTime(44, at + 0.08);
  g.gain.setValueAtTime(0.95 * (v || 1), at); g.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  o.connect(g); g.connect(drumBus); o.start(at); o.stop(at + 0.25);
  nz(at, 0.012, 0.22 * (v || 1), 'highpass', 3500, 0, drumBus);
}
function snare(at, v) {
  v = v || 1;
  nz(at, 0.17, 0.55 * v, 'bandpass', 1900, 0.7, drumBus);
  nz(at, 0.08, 0.25 * v, 'highpass', 6000, 0, drumBus);
  osc('triangle', 210, at, 0.09, 0.35 * v, drumBus);
}
function hat(at, open, v) { nz(at, open ? 0.2 : 0.035, (open ? 0.13 : 0.1) * (v || 1), 'highpass', 8500, 0, drumBus); }
function crash(at) { nz(at, 1.5, 0.24, 'highpass', 4800, 0, drumBus); nz(at, 0.6, 0.12, 'bandpass', 9000, 0.5, drumBus); }
function lead(m, at, dur, vol, type) { osc(type || 'sawtooth', midi(m), at, dur, vol, leadBus, type === 'square' ? 2400 : 3200, 0.006); }
// the singing lead: two detuned saws and a square an octave down, a bright filter snap, a scoop into the note and vibrato on long notes
function leadVoice(m, at, dur, vol) {
  const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = 2.5;
  f.frequency.setValueAtTime(5200, at); f.frequency.exponentialRampToValueAtTime(2200, at + Math.min(0.25, dur));
  const drive = actx.createWaveShaper(); drive.curve = LEAD_CURVE;
  const g = actx.createGain(); g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012); g.gain.setValueAtTime(vol, at + Math.max(0.02, dur * 0.7)); g.gain.exponentialRampToValueAtTime(0.0001, at + dur + 0.06);
  f.connect(drive); drive.connect(g); g.connect(leadBus);
  let lfo = null;
  if (dur > 0.22) { lfo = actx.createOscillator(); lfo.frequency.value = 5.8; const lg = actx.createGain(); lg.gain.setValueAtTime(0, at); lg.gain.linearRampToValueAtTime(midi(m) * 0.012, at + dur * 0.6); lfo.connect(lg); lfo.start(at); lfo.stop(at + dur + 0.1); lfo.gain = lg; }
  const voices = [[1, 'sawtooth', 0.5], [1.006, 'sawtooth', 0.5], [0.5, 'square', 0.32]];
  for (const [mul, type, lv] of voices) {
    const o = actx.createOscillator(); o.type = type;
    const fq = midi(m) * mul;
    o.frequency.setValueAtTime(fq * 0.944, at); o.frequency.exponentialRampToValueAtTime(fq, at + 0.035);
    if (lfo) lfo.gain.connect(o.frequency);
    const vg = actx.createGain(); vg.gain.value = lv; o.connect(vg); vg.connect(f);
    o.start(at); o.stop(at + dur + 0.1);
  }
}
const LEAD_CURVE = (() => { const n = 1024, c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = i * 2 / n - 1; c[i] = Math.tanh(1.8 * x) / Math.tanh(1.8); } return c; })();
// a diatonic third below, for harmony lines
function harm(m, song) {
  const sc = song.scale, pc = ((m - song.root) % 12 + 12) % 12, i = sc.indexOf(pc);
  if (i < 0) return m - 3;
  const j = (i + 5) % 7; return m - (((sc[i] - sc[j]) + 12) % 12);
}

// Riff letters: x chug, X accented chug, o open chord (2 steps), O ringing open chord (ring steps), . rest
const ARP = [0, 7, 12, 14, 19, 14, 12, 7, 0, 7, 12, 14, 19, 21, 19, 14];
const ARP_DARK = [0, 3, 7, 12, 15, 12, 7, 3, 0, 6, 12, 15, 18, 15, 12, 6];
const SECTIONS = {
  intro:   { riff: 'O...............', ring: 14, kick: 'x.........x.....', snare: '........x.......', hats: 8, arps: 0.1, crash: true },
  verse:   { riff: 'X.xx.x..x.xx.o..', kick: 'follow', snare: 'back', hats: 8, arps: 0.06, lead: 'hook', crash: true },
  chorus:  { riff: 'O.....O...O...xx', ring: 5, kick: 'gallop', snare: 'back', hats: 8, lead: 'melody', crash: true, fill: true },
  chorus2: { riff: 'O.....O...O...xx', ring: 5, kick: 'gallop', snare: 'back', hats: 8, arps: 0.05, lead: 'harm', octave: 12, crash: true, fill: true },
  poly:    { cell: 'X.xx.o.', kick: 'follow', snare: 'back', hats: 4, arps: 0.05, tap: true, crash: true },
  break:   { riff: 'X..x..X.x..x.O..', ring: 3, kick: 'follow', snare: 'half', hats: 4, crash: true, fill: true },
  bintro:  { riff: 'X.x.x.x.xxxxxxxx', kick: 'follow', snare: '............xxxx', hats: 8, arps: 0.08, crash: true },
  briff:   { riff: 'Xx.x.xx.x.xXo.x.', kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'hook', crash: true },
  bpoly:   { cell: 'Xx.o.', kick: 'double', snare: 'back', hats: 4, tap: true, crash: true },
  bchorus: { riff: 'O.......O...O...', ring: 7, kick: 'double', snare: 'back', hats: 8, lead: 'melody', crash: true, fill: true },
  bchorus2:{ riff: 'O.......O...O...', ring: 7, kick: 'double', snare: 'back', hats: 8, arps: 0.05, lead: 'harm', octave: 12, crash: true, fill: true },
};
const SONGS = {
  title: { bpm: 140, root: 35, prog: [0, 8, 10, 5], form: ['intro'], arp: ARP, vol: 0.6 },
  vault: { bpm: 140, root: 35, prog: [0, 8, 10, 5], form: ['intro', 'verse', 'verse', 'chorus', 'poly', 'chorus2', 'break', 'chorus2'], arp: ARP, scale: [0, 2, 3, 5, 7, 8, 10],
    hook: [[[8, 78, 2], [10, 81, 2], [12, 83, 4]], [[8, 83, 2], [10, 81, 2], [12, 79, 2], [14, 78, 2]], [[8, 76, 2], [10, 78, 2], [12, 81, 4]], [[4, 79, 2], [6, 78, 2], [8, 76, 8]]],
    // B minor over B5 G5 A5 E5 power chords: [step, midi, length in steps]
    melody: [[[0, 78, 4], [4, 76, 2], [6, 78, 2], [8, 83, 6], [14, 81, 2]],
             [[0, 79, 4], [4, 78, 2], [6, 74, 2], [8, 76, 6], [14, 74, 2]],
             [[0, 73, 4], [4, 74, 2], [6, 76, 2], [8, 81, 4], [12, 79, 2], [14, 78, 2]],
             [[0, 79, 4], [4, 78, 4], [8, 76, 6]]] },
  boss: { bpm: 158, root: 35, prog: [0, 1, 0, -2], form: ['bintro', 'briff', 'briff', 'bchorus', 'bpoly', 'bchorus2', 'break', 'briff'], arp: ARP_DARK, scale: [0, 1, 3, 5, 7, 8, 10],
    hook: [[[8, 83, 2], [10, 84, 2], [12, 86, 4]], [[8, 84, 2], [10, 83, 2], [12, 79, 4]], [[8, 83, 2], [10, 86, 2], [12, 90, 4]], [[8, 88, 2], [10, 86, 2], [12, 84, 2], [14, 83, 2]]],
    melody: [[[0, 71, 2], [2, 72, 2], [4, 74, 4], [8, 78, 6], [14, 76, 2]],
             [[0, 79, 4], [4, 78, 2], [6, 76, 2], [8, 74, 4], [12, 72, 4]],
             [[0, 71, 2], [2, 74, 2], [4, 78, 4], [8, 83, 6], [14, 81, 2]],
             [[0, 79, 4], [4, 78, 4], [8, 76, 4], [12, 74, 4]]] },
};
const mus = { next: 0, step: 0, song: null };
function musicTick() {
  if (!actx || actx.state !== 'running' || !gtrIn) return;
  const want = state === 'play' ? (bossRef ? 'boss' : 'vault') : state === 'title' ? 'title' : null;
  if (!want || !musicOn || muted) { mus.song = null; return; }
  if (want !== mus.song) {
    mus.song = want; mus.step = 0; mus.next = actx.currentTime + 0.06;
    leadDelay.delayTime.setValueAtTime(60 / SONGS[want].bpm * 0.75, actx.currentTime);
  }
  const song = SONGS[mus.song], sd = 60 / song.bpm / 4;
  while (mus.next < actx.currentTime + 0.12) { playStep(song, mus.step, mus.next, sd); mus.next += sd; mus.step++; }
}
function playStep(song, step, at, sd) {
  const sIdx = Math.floor(step / 64) % song.form.length, sec = SECTIONS[song.form[sIdx]];
  const inSec = step % 64, bar = Math.floor(inSec / 16), s16 = inSec % 16;
  const root = song.root + song.prog[bar], vol = song.vol || 1;
  // guitars
  const c = sec.cell ? sec.cell[inSec % sec.cell.length] : sec.riff[s16];
  let hit = false;
  if (c === 'x' || c === 'X') { gtr(root, at, sd * 0.95, false, c === 'X'); hit = true; }
  else if (c === 'o') { gtr(root, at, sd * 2, true, true); hit = true; }
  else if (c === 'O') { gtr(root, at, sd * (sec.ring || 6), true, true); hit = true; }
  // drums
  if (inSec === 0 && sec.crash) crash(at);
  if (sec.kick === 'follow') { if (hit) kick(at, c === 'x' ? 0.8 : 1); }
  else if (sec.kick === 'double') kick(at, s16 % 2 ? 0.7 : 1);
  else if (sec.kick === 'gallop') { if (s16 % 4 !== 1) kick(at, s16 % 4 ? 0.75 : 1); }
  else if (sec.kick[s16] === 'x') kick(at, vol);
  const fillNow = sec.fill && bar === 3 && s16 >= 12;
  if (fillNow) snare(at, 0.5 + (s16 - 12) * 0.15);
  else if (sec.snare === 'back') { if (s16 === 4 || s16 === 12) snare(at); }
  else if (sec.snare === 'half') { if (s16 === 8) snare(at); }
  else if (sec.snare[s16] === 'x') snare(at, s16 >= 12 ? 0.5 + (s16 - 12) * 0.15 : 0.8);
  if (sec.hats === 8 && s16 % 2 === 0) hat(at, false, s16 % 4 ? 0.7 : 1);
  else if (sec.hats === 4 && s16 % 4 === 0) hat(at, s16 === 8, 1);
  // tapped arpeggio and lead
  if (sec.arps) lead(song.root + 24 + song.prog[bar] + song.arp[s16], at, sd * 0.9, sec.arps * vol, 'square');
  if (sec.lead) {
    const line = sec.lead === 'hook' ? song.hook : song.melody, up = sec.octave || 0;
    if (line) for (const n of line[bar]) if (n[0] === s16) {
      const len = sd * n[2] * 0.95;
      leadVoice(n[1] + up - (sec.lead === 'hook' ? 0 : 0), at, len, sec.lead === 'hook' ? 0.2 : 0.24);
      if (sec.lead === 'harm') leadVoice(harm(n[1] + up, song), at + 0.004, len, 0.15);
    }
  }
  if (sec.tap && bar >= 2) lead(song.root + 36 + song.prog[bar] + song.arp[(s16 * 3) % 16], at, sd * 0.85, 0.11, 'sawtooth');
}

