// ---------- v35: recorded songs ----------
// Put song files in music/ named by slot (stage1.mp3, boss1.mp3, title.mp3 ... see SONG_SLOTS). tools/build.mjs
// lists the ones it finds in SONG_FILES and copies them next to the game. A slot with a file plays it, looping with
// no gap; a slot without one keeps the coded music, and so does any file that fails to load. music/loops.json can
// give a song its loop points in seconds, e.g. { "stage1": { "loopStart": 8.0, "loopEnd": 184.5 } }: the intro plays
// once and the stretch between the two points repeats. Without them the whole song repeats, trimmed of silence.
const SONG_SLOTS = { title: 'title', vault: 'stage1', hive: 'stage2', bio: 'bio2', corona: 'stage3', heart: 'stage4', root: 'stage5',
  bwarden: 'boss1', bmatriarch: 'boss2', bcorona: 'boss3', bfirst: 'boss4', broot: 'boss5', boss: 'boss', ending: 'ending',
  hangar: 'hangar', results: 'results', gameover: 'gameover', wave: 'wave' };   // Dec 6: Pat's songs for screens that had none; Dec 9: the wave room's own slot, silent until a wave.mp3 is dropped in music/
const SONG_RMS = 1.4;   // how loud a song plays into musicGain (the band sits about here)
// songs in music/ are mastered to one loudness (stage2's loop: -8.8 LUFS integrated), so they all get the same lift,
// the one stage2 got from SONG_RMS; only songs dropped onto the game are levelled by their own RMS
const SONG_LIFT = 5.77;
const STAGE_BOSS_SONG = [null, 'bwarden', 'bmatriarch', 'bcorona', 'bfirst', 'broot'];
const rec = { bufs: {}, loading: {}, failed: {}, src: null, gain: null, slot: null, used: [], pinned: {}, note: '', noteT: 0, pos: {}, t0: 0 };
function recSlot(song) {
  const s = SONG_SLOTS[song];
  const ok = s && (rec.pinned[s] || typeof SONG_FILES !== 'undefined' && SONG_FILES[s] && !rec.failed[s]);
  // a boss without its own song plays boss.mp3, if there is one
  return ok ? s : s && /^boss\d$/.test(s) ? recSlot('boss') : null;
}
// where a song really starts and ends: the loop points from music/loops.json, or the first and last sound above a hush
function recBounds(b, info, own) {
  const d = b.getChannelData(0), th = 0.004, sr = b.sampleRate;
  let i0 = 0, i1 = d.length - 1;
  while (i0 < i1 && Math.abs(d[i0]) < th) i0++;
  while (i1 > i0 && Math.abs(d[i1]) < th) i1--;
  const start = i0 / sr, end = (i1 + 1) / sr;
  const ls = info.loopStart != null ? +info.loopStart : start, le = info.loopEnd != null ? +info.loopEnd : end;
  // songs come mastered far quieter than the band at musicGain, so lift each one to the band's level by its loudness
  let sq = 0, n = 0; for (let i = i0; i < i1; i += 64) { sq += d[i] * d[i]; n++; }
  const rms = Math.sqrt(sq / Math.max(1, n)), lvl = own ? SONG_LIFT : Math.max(0.5, Math.min(10, SONG_RMS / Math.max(1e-4, rms)));
  // "from" in loops.json skips into a long intro: the song starts there and fades in over "fadeIn" seconds
  const from = info.from != null && +info.from < ls ? +info.from : Math.min(start, ls);
  return { start: from, loopStart: ls, loopEnd: le > ls + 0.5 ? le : end, lvl, fadeIn: info.from != null ? +(info.fadeIn ?? 1.5) : 0 };
}
function recLoad(slot) {
  if (!slot || rec.bufs[slot] || rec.loading[slot] || rec.failed[slot] || typeof fetch !== 'function' || !actx) return;
  if (rec.pinned[slot]) return;
  rec.loading[slot] = true;
  const info = SONG_FILES[slot];
  fetch(info.src).then(r => { if (!r.ok) throw new Error('missing'); return r.arrayBuffer(); })
    .then(a => new Promise((ok, no) => { const p = actx.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); }))
    .then(b => { rec.bufs[slot] = Object.assign({ buf: b }, recBounds(b, info, true)); rec.loading[slot] = false; recKeep(slot); })
    .catch(() => { rec.loading[slot] = false; rec.failed[slot] = true; });
}
// decoded songs are big (about 40 MB for three minutes), so keep only the three used last
function recKeep(slot) {
  rec.used = [slot].concat(rec.used.filter(s => s !== slot));
  for (const s of rec.used.slice(3)) if (s !== rec.slot && !rec.pinned[s]) delete rec.bufs[s];
  rec.used = rec.used.slice(0, 3);
}
// where the playing song has got to, folded back into its loop
function recPos() {
  const r = rec.bufs[rec.slot]; if (!r) return 0;
  let p = r.start + (actx.currentTime - rec.t0); const L = r.loopEnd - r.loopStart;
  if (p >= r.loopEnd && L > 0) p = r.loopStart + ((p - r.loopStart) % L);
  return p;
}
function recStop(fade) {
  if (!rec.src) { rec.slot = null; return; }
  if (state === 'play') rec.pos[rec.slot] = recPos();   // a mid-boss interrupts the stage song: pick it up again after
  const s = rec.src, g = rec.gain, at = actx.currentTime, f = fade == null ? 0.6 : fade;
  try { g.gain.cancelScheduledValues(at); g.gain.setValueAtTime(g.gain.value, at); g.gain.linearRampToValueAtTime(0, at + f); s.stop(at + f + 0.05); } catch (e) {}
  rec.src = rec.gain = rec.slot = null;
}
function recPlay(slot) {
  const r = rec.bufs[slot]; if (!r) return;
  recStop(0.5);
  const s = actx.createBufferSource(), g = actx.createGain(), at = actx.currentTime + 0.05;
  const from = rec.pos[slot] != null ? rec.pos[slot] : r.start; delete rec.pos[slot];
  s.buffer = r.buf; s.loop = true; s.loopStart = r.loopStart; s.loopEnd = r.loopEnd;
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(r.lvl, at + (from > r.start + 0.5 ? 0.8 : Math.max(0.08, r.fadeIn || 0)));
  s.connect(g); g.connect(recBus()); s.start(at, from);
  rec.t0 = at - (from - r.start);
  rec.src = s; rec.gain = g; rec.slot = slot; rec.lvl = r.lvl; rec.hush = false; recKeep(slot);
}
function recHush(on) {
  if (!rec.gain || rec.hush === on) return;
  rec.hush = on; const at = actx.currentTime, g = rec.gain.gain;
  try { g.cancelScheduledValues(at); g.setValueAtTime(g.value, at); g.linearRampToValueAtTime((on ? 0.18 : 1) * rec.lvl, at + 0.3); } catch (e) {}
  if (typeof smearSet === 'function') smearSet(on ? 1500 : 0, on ? 0.1 : 0.25);   // Q9 addendum: pause smear, volume unchanged
}
// songs arrive mastered, so they skip the band's glue compressor (which held them down) and go straight to master,
// through a gain that follows musicGain: the music volume, mute and the voice ducking still apply
function recBus() {
  if (!rec.bus) { rec.bus = actx.createGain(); rec.bus.gain.value = musicGain.gain.value; rec.lp = actx.createBiquadFilter(); rec.lp.type = 'lowpass'; rec.lp.Q.value = 0.8; rec.lp.frequency.value = actx.sampleRate / 2 - 100; rec.bus.connect(rec.lp); rec.lp.connect(master); }   // Q9
  return rec.bus;
}
function recFollow() {
  if (!rec.bus) return;
  try { rec.bus.gain.setTargetAtTime(musicGain.gain.value, actx.currentTime, 0.02); } catch (e) { rec.bus.gain.value = musicGain.gain.value; }
}
// called by musicTick: true while a recorded song plays (or is still loading) for this song, so the band stays quiet
function recTick(want) {
  recFollow();
  if (typeof bioBreathTick === "function") bioBreathTick(0.025);   // Dec 14 overnight: bio S2 song breathes with the hushes (11a2d); open everywhere else
  if (rec.noteT > 0) rec.noteT -= 0.025;
  const slot = recSlot(want);
  // fetch ahead: the boss song of the stage being played, and the title song on the menus
  if (state === 'play') recLoad(recSlot(STAGE_BOSS_SONG[stageN]));
  if (state === 'play' && victory) recLoad(recSlot('results'));   // the results song is ready when the count-up starts
  if (state === 'over') recLoad(recSlot('gameover'));
  if (state !== 'play') rec.pos = {};
  if (!slot) { recStop(); return false; }
  recLoad(slot);
  if (rec.slot !== slot) { if (rec.bufs[slot]) recPlay(slot); else recStop(); }
  return true;
}
// try songs without rebuilding: drag files named like the slots (stage1.wav, boss3.mp3, title.mp3 ...) onto the game.
// They play at once and last until the page is reloaded; they work even when graft.html is opened from disk.
const DROP_NAME = /^(title|stage[1-5]|bio2|boss[1-5]?|ending)\.(mp3|wav|m4a|ogg|flac|aac)$/i;
if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('dragover', e => { e.preventDefault(); });
  window.addEventListener('drop', e => {
    e.preventDefault();
    const fs = e.dataTransfer && e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    ensureAudio(); if (!actx) return;
    const bad = [];
    for (const f of fs) {
      const m = f.name.match(DROP_NAME); if (!m) { bad.push(f.name); continue; }
      const slot = m[1].toLowerCase();
      f.arrayBuffer().then(a => new Promise((ok, no) => { const p = actx.decodeAudioData(a, ok, no); if (p && p.then) p.then(ok, no); }))
        .then(b => {
          rec.pinned[slot] = true; rec.failed[slot] = false;
          rec.bufs[slot] = Object.assign({ buf: b }, recBounds(b, (typeof SONG_FILES !== 'undefined' && SONG_FILES[slot]) || {}));
          if (rec.slot === slot) recStop(0.3);
          rec.note = 'Loaded ' + slot + ' (' + Math.round(b.duration) + 's)'; rec.noteT = 3;
        })
        .catch(() => { rec.note = "Couldn't play " + f.name; rec.noteT = 3; });
    }
    if (bad.length) { rec.note = 'Name songs like stage1.wav or boss2.mp3'; rec.noteT = 3; }
  });
}
