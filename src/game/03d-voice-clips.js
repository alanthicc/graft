// ---------- v55: Pat's recorded announcer ----------
// Each spoken line maps to a clip name from the voice script (GRAFT Voice Script). The clips are inlined by the build
// (VOICE_SRC) and decoded together the moment the sound starts. A line with a clip plays the clip, ducking the music
// just as the browser voice does; a line without one still falls back to the browser's voice until it's recorded.
const VO_MAP = {
  'Stage one. First light.': 'vo_stage1', 'Stage two. High orbit.': 'vo_stage2', 'Stage three. The corona.': 'vo_stage3',
  'Stage four. The first graft.': 'vo_stage4', 'Final stage. The root.': 'vo_final_stage',
  'Hollow Dreadnought.': 'vo_boss_dreadnought', 'Hive Matriarch.': 'vo_boss_matriarch', 'The Heliostat.': 'vo_boss_heliostat',
  'The Choir.': 'vo_boss_choir', 'The First Graft.': 'vo_boss_first_graft', 'The Tesseract.': 'vo_boss_tesseract', 'The Root.': 'vo_the_root', 'The root.': 'vo_the_root',
  'Warning.': 'vo_warning', 'Phase two.': 'vo_phase2', 'Phase three.': 'vo_phase3', 'Break the crown.': 'vo_break_the_crown',
  'The mind is open.': 'vo_mind_open', 'The maw is open.': 'vo_maw_open', 'She is enraged.': 'vo_rage',
  'Tesseract down.': 'vo_tesseract_down',
  'Solar flare.': 'vo_flare', 'Weavers.': 'vo_weavers', 'Antibodies.': 'vo_antibodies', 'Lasers.': 'vo_lasers', 'Leeches.': 'vo_leeches', 'Thorns.': 'vo_thorns',
  'Overgrowth!': 'vo_overgrowth', 'Overgrowth ready.': 'vo_overgrowth_ready', 'Full graft.': 'vo_full_graft', 'Extra ship.': 'vo_extra_ship',
  'Last ship.': 'vo_last_ship', 'Heat high.': 'vo_heat_high', 'Heat critical.': 'vo_heat_critical',
  'Chain one.': 'vo_chain1', 'Chain two.': 'vo_chain2', 'Chain three.': 'vo_chain3', 'Chain four.': 'vo_chain4', 'Chain five.': 'vo_chain5',
  'Chain six.': 'vo_chain6', 'Chain seven.': 'vo_chain7', 'Chain eight.': 'vo_chain8', 'Chain nine.': 'vo_chain9', 'Max chain!': 'vo_chain_max', 'Chain lost.': 'vo_chain_lost',
  'Stage clear.': 'vo_stage_clear', 'The hive is broken.': 'vo_hive_broken',
  'Grade S.': 'vo_grade_s', 'Grade A.': 'vo_grade_a', 'Grade B.': 'vo_grade_b', 'Grade C.': 'vo_grade_c', 'Grade D.': 'vo_grade_d',
  'Voice on.': 'vo_voice_on',
  'Flukes.': 'vo_flukes', 'Fleet down.': 'vo_fleet_down', 'Broodline down.': 'vo_broodline_down', 'Loom down.': 'vo_loom_down', 'Choir down.': 'vo_choir_down',
  'Supernova.': 'vo_supernova', 'The hull splits.': 'vo_hull_splits',
};
const vo = { bufs: {}, loading: false, src: null, pri: 0, end: 0, pend: null, gain: null };
function voHas(k) { return !!(k && typeof VOICE_SRC !== 'undefined' && VOICE_SRC[k]); }
function voLoad() {
  if (vo.loading || !actx || !master || typeof VOICE_SRC === 'undefined') return;
  vo.loading = true;
  try {
    const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 80; hp.Q.value = 0.7;
    vo.gain = actx.createGain(); vo.gain.gain.value = 1.6; vo.gain.connect(hp); hp.connect(master);
  } catch (e) { vo.gain = null; return; }
  for (const k in VOICE_SRC) {
    try {
      const url = VOICE_SRC[k], bin = atob(url.slice(url.indexOf(',') + 1)), a = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i);
      const done = b => {
        if (vo.bufs[k] || !b) return; vo.bufs[k] = b;
        // a line asked for while its clip was still decoding plays now, if it is still fresh
        if (vo.pend && vo.pend.k === k) { const p = vo.pend; vo.pend = null; if (performance.now() - p.t < 900) voStart(k, p.pri); }
      };
      const pr = actx.decodeAudioData(a.buffer, done, () => {}); if (pr && pr.then) pr.then(done, () => {});
    } catch (e) {}
  }
}
function voBusy() { return !!(vo.src && actx && actx.currentTime < vo.end); }
function voDuck(on) { if (!musicGain || !musicOn || !actx) return; const g = musicGain.gain, at = actx.currentTime; g.cancelScheduledValues(at); g.setTargetAtTime(on ? MUSIC_VOL * 0.55 : MUSIC_VOL, at, on ? 0.05 : 0.25); if (typeof smearSet === 'function') smearSet(on ? 1200 : 0, on ? 0.05 : 0.25); }   // Q9 voice smear
function voStop() { vo.pend = null; if (vo.src) { try { vo.src.onended = null; vo.src.stop(); } catch (e) {} vo.src = null; vo.end = 0; voDuck(false); } }
function voStart(k, pri) {
  const b = vo.bufs[k]; if (!b || !vo.gain || !voiceOn || muted) return;
  try { if (window.speechSynthesis && speechSynthesis.speaking) speechSynthesis.cancel(); } catch (e) {}
  voStop();
  const s = actx.createBufferSource(); s.buffer = b; s.connect(vo.gain);
  s.onended = () => { if (vo.src === s) { vo.src = null; vo.end = 0; voDuck(false); } };
  s.start(); vo.src = s; vo.pri = pri; vo.end = actx.currentTime + b.duration; voDuck(true);
}
// true when the line is Pat's (played, queued for a moment while it decodes, or skipped for a bigger line)
function voTry(text, pri) {
  const k = VO_MAP[text]; if (!voHas(k) || !actx) return false;
  if (!vo.loading) voLoad();
  if (!vo.gain) return false;
  if (voBusy() && pri <= vo.pri) return true;
  if (!vo.bufs[k]) { vo.pend = { k, pri, t: performance.now() }; return true; }
  voStart(k, pri); return true;
}
