// Autoplay tester (Dec 7, Pat: "build whatever you think will push this game to new heights").
// A bot plays each stage headless and logs what happens, so difficulty can be tuned from numbers:
// deaths (when, what killed it, what kind of bullet), grazes, near misses, plates grafted and broken,
// releases, bullet density over time, boss fight length, and every sprite the game asked for that doesn't exist.
//
// usage: node test/autoplay.js dist/graft-test.html [out.json]
//   env STAGES=1,2,3,4,5  SHIPS=0  SEEDS=3  CAP=420 (seconds per stage)  KIND=stage (new = the test-only NEW LOOK Stage 1)
// The bot is not invincible. It reads enemy bullets, enemy bodies, lasers, flares, shells and Stage 4's valves; deaths to anything else
// vessel walls) show up under their own kinds, so they can be told apart from deaths the bullets earned.
const fs = require('fs'), vm = require('vm');
const html = fs.readFileSync(process.argv[2], 'utf8');
const js = html.match(/<script>([\s\S]*)<\/script>/)[1];
const noop = () => {};
const grad = { addColorStop: noop };
const ctx = new Proxy({}, { get(o, k) { if (k in o) return o[k]; if (k === 'createImageData') return (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h) * 4) }); if (/^create/.test(k)) return () => grad; if (k === 'getImageData') return (x, y, w, h) => ({ width: w || 1, height: h || 1, data: new Uint8ClampedArray((w || 1) * (h || 1) * 4) }); if (k === 'measureText') return () => ({ width: 5 }); if (k === 'getTransform') return () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }); return noop; }, set(o, k, v) { o[k] = v; return true; } });
function el() { return { style: {}, hidden: false, textContent: '', classList: { toggle: noop, add: noop, remove: noop }, addEventListener: noop, setAttribute: noop, setPointerCapture: noop, blur: noop, getContext: () => ctx, getBoundingClientRect: () => ({ width: 360, height: 640 }), width: 0, height: 0 }; }
class Image { set src(v) { this._s = v; this.naturalWidth = this.width = 64; this.naturalHeight = this.height = 64; if (this.onload) this.onload(); } get src() { return this._s; } }
// a seeded Math.random, so a run can be repeated exactly
let seed = 1;
const M = Object.create(Math); M.random = () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const els = {}, win = { devicePixelRatio: 1, addEventListener: noop, matchMedia: () => ({ matches: false }) };
const sb = { window: win, document: { getElementById: id => (els[id] = els[id] || el()), createElement: el, addEventListener: noop, fonts: { load: () => Promise.resolve() }, hidden: false },
  localStorage: { getItem: () => null, setItem: noop }, performance: { now: () => Date.now() }, requestAnimationFrame: noop, matchMedia: win.matchMedia, Image, console, Math: M, Object, Array, String, parseInt, Promise };
win.window = win; vm.createContext(sb);

// the bot and the logger, spliced into the game's own scope so they see its internals
const BOT = String.raw`
globalThis.__autoplay = function (STAGE, SHIP_I, CAP, setSeed, KIND) {
  setSeed();
  const miss = {}, missGlow = {};
  if (!globalThis.__wrapped) {
    globalThis.__wrapped = true;
    const _spr = spr; spr = function (k, ...a) { const r = _spr(k, ...a); if (r === false && globalThis.__miss) globalThis.__miss(k, false); return r; };
    const _glow = sprGlow; sprGlow = function (k, x, y, sc, rot, a, oy) { const r = _glow(k, x, y, sc, rot, a, oy); if (r === false && a > 0 && globalThis.__miss) globalThis.__miss(k, true); return r; };
    const _ph = playerHit; playerHit = function () { const p = player, can = p.alive && p.inv <= 0 && p.enter <= 0 && state === 'play' && !victory && !shipShielded(); if (can && globalThis.__hit) globalThis.__hit(new Error().stack); return _ph(); };
    const _bg = breakGraft; breakGraft = function (ri, si) { if (rings[ri][si] && globalThis.__broke) globalThis.__broke(); return _bg(ri, si); };
    const _rcb = ringCompleteBeat; ringCompleteBeat = function (ri) { if (globalThis.__lock) globalThis.__lock(ri); return _rcb(ri); };
    const _rel = release; release = function (all) { if (globalThis.__rel) globalThis.__rel(graftCount()); return _rel(all); };
  }
  setShip(SHIP_I); startStage = STAGE; startKind = KIND || 'stage'; startGame(); practice = null; talk = null; lesson = null; globalThis.__g0 = stats.grafts;
  const R = { stage: STAGE, ship: SHIPS[SHIP_I], deaths: [], grazes: 0, near: 0, broke: 0, releases: [], maxGrafts: 0, buckets: [], secs: [], locks: [], boss: null, end: '', t: 0, score: 0, miss, missGlow };
  globalThis.__miss = (k, g) => { (g ? missGlow : miss)[k] = (g ? missGlow : miss)[k] || stageT.toFixed(0); };
  globalThis.__broke = () => R.broke++;
  globalThis.__rel = (n) => R.releases.push({ t: +(globalThis.__fr / 60).toFixed(1), n, outer: (() => { for (let ri = 2; ri >= 0; ri--) if (ringCount(ri)) return ringCount(ri); return 0; })(), chain });
  globalThis.__lock = (ri) => R.locks.push({ t: +(globalThis.__fr / 60).toFixed(1), ri });
  globalThis.__hit = (stack) => {
    const p = player, lines = stack.split('\n').slice(2, 5).map(l => (l.trim().split(' ')[1] || '?'));
    const by = lines.filter(l => l !== 'playerHit' && !/__hit/.test(l)); let what = by[0] || '?', b = null, bd = 1e9;
    for (const e of eBullets) { const d = Math.hypot(e.x - p.x, e.y - p.y) - e.r; if (d < bd) { bd = d; b = e; } }
    let kind = 'body';
    if (what === 'updateEnemyBullets' && b) kind = b.thorn ? 'red dart' : b.scorch ? 'scorch' : b.slow ? 'slowing shot' : b.vine ? 'vine' : b.laser ? 'laser' : 'orb';
    else if (what === 'hitEnemies') kind = 'body';
    else if (/updateHazards/.test(by.join(' '))) { const h = hazards.find(h => !h.dead && (h.laser || h.hw !== undefined)); kind = h ? (h.laser ? 'laser' : 'flare') : 'hazard'; }
    else if (/vessel|valve|Wall/i.test(by.join(' '))) kind = 'wall';
    else kind = 'other';
    const sp = b ? Math.hypot(b.vx, b.vy) : 0;
    R.deaths.push({ t: +stageT.toFixed(1), by: by.slice(0, 2).join('<'), kind, bullet: b && bd < 12 ? { r: b.r, speed: Math.round(sp), color: b.color || b.c || '' } : null, x: Math.round(p.x), y: Math.round(p.y), bullets: eBullets.length, grafts: graftCount() });
  };
  const B = (i) => (R.buckets[i] = R.buckets[i] || { t: i * 5, maxB: 0, sumB: 0, n: 0, deaths: 0, grazes: 0, near: 0, enemies: 0 });
  const grazed = new WeakSet();
  let frames = 0, holdT = 0, fdir = [0, 0], bossOn = -1, bossLast = 0, bossName = '';
  const DIRS = [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [0.7071, 0.7071], [-0.7071, 0.7071], [0.7071, -0.7071], [-0.7071, -0.7071]];
  while (frames < 60 * CAP) {
    if (!(state === 'play' || state === 'paused' || frames < 30)) break;
    frames++; globalThis.__fr = frames;
    talk = null; lesson = null; lives = 99; if (state === 'paused') state = 'play';
    const p = player; keys.left = keys.right = keys.up = keys.down = false; keys.focus = false;
    if (p.alive && p.enter <= 0) {
      // where to be: under the nearest live enemy to shoot it, low on the screen
      let tx = 180, ty = 470, tg = null, td = 1e9;
      for (const e of enemies) { if (e.dead || e.dying || e.noTouch && !e.cache && !(e.part && !e.invuln && !e.needRelease) || e.ground || e.y < 10 || e.y > p.y - 30) continue; const d = Math.abs(e.x - p.x) + (p.y - e.y) * 0.25; if (d < td) { td = d; tg = e; } }
      if (tg) tx = tg.x;
      // bullets that matter this half second
      const near = [];
      for (const b of eBullets) { if (b.life <= 0 || b.ghost) continue; const dx = b.x - p.x, dy = b.y - p.y; if (dx * dx + dy * dy < 150 * 150) near.push(b); }
      const hz = typeof hazards !== 'undefined' ? hazards : [];
      const bodies = enemies.filter(e => !e.dead && !e.noTouch && !e.ground && Math.abs(e.x - p.x) < 160 && Math.abs(e.y - p.y) < 160);
      const weight = (1 - 0.08 * ringsStarted()) * vineSlow(), fsp = SHIP_FOCUS[SHIP] || 0.45;
      // Stage 4's valve leaflets kill on touch: sampled along each leaflet as [x, top, bottom]
      const leaf = [];
      if (stageN === 4 && typeof VSL !== 'undefined' && VSL.on) for (const v of vValves()) for (const sd of [-1, 1]) {
        const [root, tip] = sd < 0 ? v.L : v.R;
        for (let u = 0; u <= 1.001; u += 0.08) { const xu = root + (tip - root) * u; leaf.push([180 + (xu - 180) * v.s, vYc(v, u) - vTh(u) * 0.55 - VES_CORE, vYc(v, u) + vTh(u) * 0.45 + VSL.cam.face + VES_CORE]); }
      }
      let best = null, bs = -1e18;
      for (const foc of [false, true]) for (const d of DIRS) {
        const sp = 215 * (foc ? fsp : 1) * weight;
        let risk = 0, minc = 99, graze = 0;
        for (let k = 1; k <= 8; k++) {
          const tt = k * 3 / 60, mv = Math.min(tt, 0.25);
          const px = clamp(p.x + d[0] * sp * mv, (typeof fieldL === "function" ? fieldL() : 0) + 10, (typeof fieldR === "function" ? fieldR() : W) - 10), py = clamp(p.y + d[1] * sp * mv, 90, H - 14);
          for (const b of near) {
            const bx = b.x + b.vx * tt, by = b.y + b.vy * tt, c = Math.hypot(bx - px, by - py) - (b.r * 0.55 + 1.6);
            if (c < minc) minc = c;
            if (c < 8) risk += Math.exp(-c / 2.2) / k;
            if (k <= 2 && c > 2 && c < GRAZE_R - b.r && !b.thorn) graze++;
          }
          for (const e of bodies) if (hitsBox(e, px, py, 4 + tt * 30)) { risk += 6 / k; minc = Math.min(minc, 0); }
          for (const l of leaf) { const c = Math.max(Math.abs(px - l[0]) - 3, l[1] - py, py - l[2]); if (c < minc) minc = c; if (c < 12) risk += 4 * Math.exp(-c / 3) / k; }
          for (const h of hz) {
            const ht = h.t + tt;
            if (h.laser) {
              if (ht < h.warn - 0.35 || ht > h.warn + h.burn) continue;
              const [x0, y0] = h.pos(), a = h.a + (ht > h.warn ? h.av * (ht - Math.max(h.t, h.warn)) : 0), ex = Math.cos(a), ey = Math.sin(a);
              const u = clamp((px - x0) * ex + (py - y0) * ey, 0, h.len), c = Math.hypot(x0 + ex * u - px, y0 + ey * u - py) - h.w * 1.6 - 3;
              if (c < minc) minc = c; if (c < 10) risk += 3 * Math.exp(-c / 4) / k;
            } else if (h.hw !== undefined && h.y !== undefined && h.burn !== undefined) {   // a flare band
              if (ht < h.warn - 0.6 || ht > h.warn + h.burn) continue;
              const c = Math.abs(py - h.y) - h.hw - 2; if (c < minc) minc = c; if (c < 12) risk += 3 * Math.exp(-c / 5) / k;
            } else if (typeof h.x === 'number' && typeof h.vx === 'number') {   // shells and the like
              const c = Math.hypot(h.x + h.vx * tt - px, h.y + h.vy * tt - py) - (h.r || 4) - 2; if (c < minc) minc = c; if (c < 8) risk += Math.exp(-c / 2.2) / k;
            }
          }
        }
        let s = -risk * 40 - (minc < 1 ? 300 : 0);
        const px = clamp(p.x + d[0] * sp * 0.12, (typeof fieldL === "function" ? fieldL() : 0) + 10, (typeof fieldR === "function" ? fieldR() : W) - 10), py = clamp(p.y + d[1] * sp * 0.12, 90, H - 14);
        s -= Math.abs(px - tx) * 0.05 + Math.abs(py - ty) * 0.03;
        s += Math.min(graze, 4) * 0.3;
        if (foc && risk < 0.05) s -= 0.4;                 // only slow down when it helps
        if (d[0] === fdir[0] && d[1] === fdir[1]) s += 0.15;   // a little steadiness
        if (s > bs) { bs = s; best = [d, foc]; }
      }
      const [d, foc] = best; fdir = d;
      if (d[0] < 0) keys.left = true; else if (d[0] > 0) keys.right = true;
      if (d[1] < 0) keys.up = true; else if (d[1] > 0) keys.down = true;
      keys.focus = foc;
    }
    const n = graftCount(); R.maxGrafts = Math.max(R.maxGrafts, n);
    const vault = enemies.find(e => e.type === 'vault' && !e.dead && e.y > 60);
    if (holdT > 0) { if (--holdT === 0) { keys.release = false; relUp(); } } else if (p.alive && p.enter <= 0) {
      const POL = globalThis.__POL || 'bot30';
      if (POL === 'bot30' && (n >= 30 || vault && n >= 12)) { keys.release = true; relPress(); holdT = 30; }
      else if (POL === 'chain12' && (() => { for (let ri = 2; ri >= 0; ri--) if (ringCount(ri)) return ringCount(ri) >= 12; return false; })()) { keys.release = true; relPress(); holdT = 2; }
      else if (POL === 'full36' && n >= 36) { keys.release = true; relPress(); holdT = 30; }
    }
    update(1 / 60);
    if (frames % 6 === 0) render();
    // logging
    const bk = B(Math.floor(stageT / 5));
    bk.maxB = Math.max(bk.maxB, eBullets.length); bk.sumB += eBullets.length; bk.n++; bk.enemies = Math.max(bk.enemies, enemies.filter(e => !e.dead).length);
    if (p.alive) for (const b of eBullets) {
      if (b.grazed && !grazed.has(b)) { grazed.add(b); R.grazes++; bk.grazes++; }
      const c = Math.hypot(b.x - p.x, b.y - p.y) - (b.r * 0.55 + 1.6);
      if (c > 0 && c < 2.5 && !b._near) { b._near = 1; R.near++; bk.near++; }
    }
    { const sec = Math.floor(frames / 60); const L = (R.secs[sec] = R.secs[sec] || { t: sec, pinkMax: 0, pinkNear: 0, nearFrames: 0, red: 0, n: 0, grafts: 0, chain: 0, frames: 0, alive: 0 });
      let pk = 0, pn = 0, rd = 0; for (const b of eBullets) { if (b.life <= 0 || b.ghost) continue; if (b.thorn) { rd++; continue; } if (b.scorch || b.vine) continue; pk++; if (p.alive && (b.x - p.x) ** 2 + (b.y - p.y) ** 2 < 70 * 70) pn++; }
      L.pinkMax = Math.max(L.pinkMax, pk); L.pinkNear = Math.max(L.pinkNear, pn); if (pn) L.nearFrames++; L.red = Math.max(L.red, rd);
      L.n = graftCount(); L.chain = chain; L.st = +stageT.toFixed(1); L.boss = enemies.some(e => e.boss && !e.dead && !e.dying); L.heat = heat; L.frames++; if (p.alive) L.alive++; L.grafts = stats.grafts - (globalThis.__g0 || 0); }
    const bo = enemies.find(e => e.boss && !e.dead && !e.dying);
    if (bo && bossOn < 0) { bossOn = frames; bossName = bo.name || bo.type; R.bossAtStageT = +stageT.toFixed(1); }
    if (bo) bossLast = frames;
    if (bossOn >= 0 && !R.boss && !bo && frames - bossLast > 120) R.boss = { name: bossName, from: R.bossAtStageT, secs: +((bossLast - bossOn) / 60).toFixed(1) };
  }
  for (const dd of R.deaths) B(Math.floor(dd.t / 5)).deaths++;
  for (const bk of R.buckets) if (bk) { bk.meanB = Math.round(bk.sumB / Math.max(1, bk.n)); delete bk.sumB; delete bk.n; }
  R.buckets = R.buckets.filter(Boolean);
  if (bossOn >= 0 && !R.boss) R.boss = { name: bossName, from: R.bossAtStageT, secs: null, alive: +((frames - bossOn) / 60).toFixed(1) };
  R.end = state; R.t = +stageT.toFixed(1); R.wall = +(frames / 60).toFixed(1); R.score = score; R.grafts = stats.grafts - (stageStats ? stageStats.grafts : 0); R.sst = stageStats ? { chain: stageStats.chain, lost: stageStats.lost, bossT: stageStats.bossT, rel: stageStats.rel, grade: stageStats.grade, total: stageStats.total, gold: stageStats.gold, goldPts: stageStats.goldPts, formK: stageStats.formK, formN: stageStats.formN, formPts: stageStats.formPts, bonus, bb: stageStats.bossBonus, w: stageStats.wardenT, lives, ossDown: stageStats.ossDown, ossT: stageStats.ossT, wardBoth: stageStats.wardBoth, wardBothT: stageStats.wardBothT, podK: stageStats.podK, fresh: (typeof gs !== "undefined" && gs.fresh) ? gs.fresh.slice() : null } : null;
  globalThis.__miss = globalThis.__hit = globalThis.__broke = globalThis.__rel = null;
  return R;
};`;
const k = js.lastIndexOf('})();');
vm.runInContext(js.slice(0, k) + '\n' + BOT + '\n' + js.slice(k), sb);

const STAGES = (process.env.STAGES || '1,2,3,4,5').split(',').map(Number);
const SHIPS_I = (process.env.SHIPS || '0').split(',').map(Number);
const SEEDS = +(process.env.SEEDS || 3), CAP = +(process.env.CAP || 420);
const KIND = process.env.KIND || 'stage'; sb.__POL = process.env.POL || 'bot30';   // practice kind: 'stage' (default) or 'v2' (Stage 3 v2 copy)
const all = [];
for (const st of STAGES) for (const sh of SHIPS_I) for (let s = +(process.env.SEED0 || 1); s < +(process.env.SEED0 || 1) + SEEDS; s++) {
  const t0 = Date.now();
  let R;
  try { R = sb.__autoplay(st, sh, CAP, () => { seed = s * 7919 + st * 104729 + sh; }, KIND); }
  catch (e) { R = { stage: st, ship: sh, seed: s, error: String(e.stack || e).split('\n').slice(0, 4).join(' | ') }; }
  R.seed = s; R.ms = Date.now() - t0; all.push(R);
  if (R.error) { console.log(`S${st} ship ${sh} seed ${s}  ERROR ${R.error}`); continue; }
  const kinds = {}; for (const d of R.deaths) kinds[d.kind] = (kinds[d.kind] || 0) + 1;
  console.log(`S${st} ${R.ship.padEnd(6)} seed ${s}  ${R.end} at ${R.wall}s  deaths ${String(R.deaths.length).padStart(2)} ${JSON.stringify(kinds)}  grazes ${R.grazes}  near ${R.near}  broke ${R.broke}  releases ${R.releases.length}  maxGrafts ${R.maxGrafts}  boss ${R.boss ? R.boss.name + ' ' + (R.boss.secs ?? 'not beaten in ' + R.boss.alive) + 's' : '-'}  missing ${Object.keys(R.miss).length}  (${(R.ms / 1000).toFixed(0)}s)`);
}
if (process.argv[3]) fs.writeFileSync(process.argv[3], JSON.stringify(all, null, 1));
