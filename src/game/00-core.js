const W = 360, H = 640;
// The visible canvas. With WebGL2 the game draws into an offscreen 2D canvas and the GPU post pass
// (00b-post.js) composites it with bloom and shockwaves; without WebGL2 the game draws straight to it.
const cvs = document.getElementById('game');
// pixel mode: the game draws on a fixed 720x1280 canvas (2 pixels per game unit) that is scaled up crisply.
// It is on when the build carries the pixel-art set; ?pix=0 turns it off.
const PXS = 2, PIX = (typeof ART_PIX !== 'undefined' && ART_PIX) && (() => { try { return !/[?&]pix=0\b/.test(location.search || ''); } catch (e) { return true; } })();
const GL = createPost(cvs);
let ctx = cvs.getContext('2d');   // let, not const: the Stage 5 constellation bake (16b) briefly points it at an offscreen canvas
const viewEl = () => (GL && GL.live ? GL.canvas : cvs);
const frame = document.getElementById('frame');
const wrap = document.getElementById('wrap');
const touchUI = document.getElementById('touch');
const btnMute = document.getElementById('btnMute');
const btnMusic = document.getElementById('btnMusic');
const btnPause = document.getElementById('btnPause');
const btnRelease = document.getElementById('btnRelease');
const btnFocus = document.getElementById('btnFocus');
const FD = '"Barlow Condensed", "Arial Narrow", system-ui, sans-serif';   // Dec 17 (Pat): display face, embedded subset (shell.html)
const FM = '"IBM Plex Mono", ui-monospace, Menlo, monospace';
let fontReady = false;   // set in 21-loop when the embedded faces land; render waits, the loop does not
const RM = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
// Dec 3 (Pat): FLASHES in the options. SOFT dims every white flash to about a third; the device's reduced-motion
// setting halves them as before
let softFlash = store('graft.flash') === '1';
let hitboxOn = store('graft.hitbox') !== '0';   // Dec 10 (Pat): show the hitbox ring round the core; on by default
const flashK = () => softFlash ? 0.35 : RM ? 0.5 : 1;
const TAU = Math.PI * 2;
// ships are drawn bigger than their design size (bullets keep theirs); art/steel sprites are rendered at this scale
const SHIP_S = 1.15, ENEMY_S = 1.3, BOSS_S = 1.7, GROUND_K = 0.85;    // bosses get BOSS_S on top of ENEMY_S; ground enemies are drawn at GROUND_K, like the tanks (v43)
const BOSS_GROW = BOSS_S / 1.4;                       // how much bigger bosses are than when their orbits were laid out
const rand = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

function store(k, v) {
  try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {}
  return null;
}
const MODES = {
  arcade: { key: 'arcade', name: 'ARCADE', lives: 3, conts: 3, bspd: 1, scoreK: 1, cracks: true, desc: '3 ships. The game as designed.' },
  casual: { key: 'casual', name: 'CASUAL', lives: 5, conts: 5, bspd: 0.82, scoreK: 0.5, cracks: false, desc: '5 ships, slower bullets, softer cracks, half score.' },
  hard:   { key: 'hard', name: 'HARD', lives: 3, conts: 2, bspd: 1.15, scoreK: 1.5, cracks: true, desc: '3 ships, faster bullets, 1.5x score.' },
};
const MODE_ORDER = ['casual', 'arcade', 'hard'];
let MODE = MODES[store('graft.mode')] || MODES.arcade;
// Dec 3 (Pat): each ship keeps its own best and top ten; the Lancer keeps the old keys, the Pike adds '.pike' (the Gull, retired Dec 4, had '.gull'), the Halo '.halo'
let hiShip = 0;
const shipTag = sh => sh === 1 ? '.pike' : sh === 2 ? '.halo' : sh === 3 ? '.mantis' : sh === 4 ? '.spire' : '';
const hiKey = () => (MODE.key === 'arcade' ? 'graft.hi' : 'graft.hi.' + MODE.key) + shipTag(hiShip);
const loadHi = () => { hiscore = parseInt(store(hiKey()) || '0', 10) || 0; };
// settings from the options screen: volumes 0-10 and screen shake 0 off, 1 half, 2 full
const numSetting = (k, d) => { const v = parseInt(store(k), 10); return isNaN(v) ? d : v; };
let musVol = numSetting('graft.musvol', 10), sfxVol = numSetting('graft.sfxvol', 10), shakeLvl = numSetting('graft.shake', 2);
let hiscore = parseInt(store(hiKey()) || '0', 10) || 0;
let muted = store('graft.mute') === '1';
// Q3 tuning values: defaults live here so every build reads the same numbers; only the test build can change them.
const TUNE = { siphonR: 45, siphonPull: 160, frenzyWindow: 1.0, faceHp: 340, heartHp: 500,
  sweepPeriod: 5.0, spiralPeriod: 0.24, wallCamp: 1.5, gameSpeed: 1.0, invincible: false, invincibleUsed: false };
const tuneStep = (step) => step * TUNE.gameSpeed;
let musicOn = store('graft.music') !== '0';

