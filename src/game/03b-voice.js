// ---------- the announcer: a female voice calls out the big moments ----------
// Uses the browser's own speech voices (no files to download). Picks a female English voice where the system
// has one, speaks as low and slow as the browser allows (v33: pitch 0.02, rate 0.6; browsers allow 0 to 2, and some voices treat an exact 0 as normal), with a longer breath between phrases, and ducks the music under each line. V turns it off and on.
let voiceOn = (() => { try { return localStorage.getItem('graft.voice') !== '0'; } catch (e) { return true; } })();
let voicePick = null, voiceBusyT = 0;
const VOICE_PREF = /samantha|google us english|zira|aria|jenny|ava|allison|susan|victoria|karen|moira|tessa|serena|fiona|female|libby|sonia|natasha/i;
function findVoice() {
  try {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
    const en = vs.filter(v => /^en/i.test(v.lang || ''));
    voicePick = en.find(v => VOICE_PREF.test(v.name)) || en[0] || null;
  } catch (e) { voicePick = null; }
}
try { if (window.speechSynthesis) { findVoice(); speechSynthesis.onvoiceschanged = findVoice; } } catch (e) {}
// say a line; a higher pri cuts off a lower one that's still talking, an equal or lower one waits its turn or is skipped
function say(text, pri) {
  if (attract) return;
  pri = pri || 1;
  if (!voiceOn || muted) return;
  if (voTry(text, pri)) return;   // v55: Pat's recorded clip, where there is one
  if (voBusy()) { if (pri <= vo.pri) return; voStop(); }
  if (typeof window === 'undefined' || !window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return;
  try {
    const now = performance.now();
    if (speechSynthesis.speaking) { if (pri <= voiceBusyT) return; speechSynthesis.cancel(); }
    if (!voicePick) findVoice();
    const u = new SpeechSynthesisUtterance(String(text).replace(/\. (?=\S)/g, '... '));
    if (voicePick) { u.voice = voicePick; u.lang = voicePick.lang; }
    u.rate = 0.6; u.pitch = 0.02; u.volume = 1;
    u.onstart = () => { if (musicGain && musicOn && actx) { const g = musicGain.gain, at = actx.currentTime; g.cancelScheduledValues(at); g.setTargetAtTime(MUSIC_VOL * 0.55, at, 0.05); if (typeof smearSet === 'function') smearSet(1200, 0.05); } };
    u.onend = u.onerror = () => { voiceBusyT = 0; if (musicGain && musicOn && actx) { const g = musicGain.gain, at = actx.currentTime; g.cancelScheduledValues(at); g.setTargetAtTime(MUSIC_VOL, at, 0.25); if (typeof smearSet === 'function') smearSet(0, 0.25); } };
    voiceBusyT = pri; speechSynthesis.speak(u);
  } catch (e) {}
}
function setVoice(on) { voiceOn = on; try { localStorage.setItem('graft.voice', on ? '1' : '0'); } catch (e) {} if (!on) { voStop(); try { speechSynthesis.cancel(); } catch (e) {} } }
// the on-screen callouts the announcer reads out, with how much each one matters
const VOICE_LINES = {
  'OVERGROWTH': ['Overgrowth!', 5], 'FULL GRAFT': ['Full graft.', 4], 'EXTRA SHIP': ['Extra ship.', 3],
  'WARNING': ['Warning.', 4], 'PHASE 2': ['Phase two.', 4], 'PHASE 3': ['Phase three.', 4],
  'STAGE 1': ['Stage one. First light.', 3], 'STAGE 2': ['Stage two. High orbit.', 3], 'STAGE 3': ['Stage three. The corona.', 3], 'STAGE 4': ['Stage four. The first graft.', 3], 'FINAL STAGE': ['Final stage. The root.', 3], 'THE CROWN': ['Break the crown.', 4], 'THE MIND': ['The mind is open.', 4], 'THE ROOT': ['The root.', 4], 'TESSERACT DOWN': ['Tesseract down.', 4], 'OVERGROWTH READY': ['Overgrowth ready.', 4], 'FLARE': ['Solar flare.', 3], 'WEAVERS': ['Weavers.', 3], 'ANTIBODIES': ['Antibodies.', 3], 'LASERS': ['Lasers.', 3], 'LEECHES': ['Leeches.', 3],
  'MAW OPEN': ['The maw is open.', 4], 'RAGE': ['She is enraged.', 4], 'THORNS': ['Thorns.', 3], 'HEAT CRITICAL': ['Heat critical.', 2], 'LAST SHIP': ['Last ship.', 2], 'HEAT HIGH': ['Heat high.', 1],
  'FLUKES': ['Flukes.', 3], 'FLEET DOWN': ['Fleet down.', 4], 'BROODLINE DOWN': ['Broodline down.', 4], 'LOOM DOWN': ['Loom down.', 4], 'CHOIR DOWN': ['Choir down.', 4],
  'SUPERNOVA': ['Supernova.', 4], 'THE HULL SPLITS': ['The hull splits.', 4],
};
const CHAIN_WORDS = ['', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'max'];
function voiceFor(text) { const v = VOICE_LINES[text]; if (v) say(v[0], v[1]); }
