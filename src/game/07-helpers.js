// ---------- helpers ----------
// Dec 15 popup honesty: what addScore actually pays for n (mode and heat multipliers included), so a
// popup never promises less (or more) than the score line received
const paidPts = (n) => Math.round(n * MODE.scoreK * heatScore());
function addScore(n, flat) {
  score += Math.round(n * MODE.scoreK * (flat ? 1 : heatScore()));
  // Dec 4 (Pat): extra ships only at 1, 3 and 6 million; every 400,000 handed a good run 20 or more spares
  while (score >= nextExtra) { nextExtra = EXTRA_AT.find(v => v > nextExtra) || Infinity; lives++; sfx.oneup(); showToast('EXTRA SHIP', '#b8ffcf'); }
}
function showBanner(text, sub, color, dur, o) {
  // Dec 16 (Pat): stage banners are the intro card now. If the card already
  // played over the story scene, the timeline banner at 1.0s is a duplicate.
  if (/^(STAGE \d|FINAL STAGE)/.test(text)) { if (!stageIntro || stageIntro.done) stageIntroStart(text, sub, dur); return; }
  voiceFor(text); banner = { text, sub: sub || '', t: 0, dur: dur || 2.6, color: color || '#e6f2ea', dip: !!(o && o.dip) };
}   // Q8: dip banners sink the song with them
// Dec 9: a boss name plate — the boss's name big, with WARNING and its rank as a kicker and its warning line
// below, so the name is the headline instead of the word WARNING. Same banner slot, same alarm.
function showNamePlate(name, kind, sub, color, dur) { voiceFor('WARNING'); banner = { text: name, kind: kind || '', sub: sub || '', t: 0, dur: dur || 2.6, color: color || '#e6f2ea', plate: true }; }
function showToast(text, color) { voiceFor(text); toast = { text, t: 0, color: color || '#ffd79a' }; }
function later(s, fn) { delayed.push({ t: s, fn }); }
function spawn(e) { if (e.boxes) { const k = ENEMY_S * (e.boss || e.bigPart ? BOSS_S : 1); e.boxes = e.boxes.map(b => [b[0] * k, b[1] * k, b[2] * k]); } e.t = e.t || 0; e.flashT = 0; e.dead = false; e.gone = false; e.maxhp = e.maxhp || e.hp; enemies.push(e); if (e.type) galMeet(e.type); return e; }
// a seed's look follows its pattern: fast shots are drawn-out grains, slow ones big pods, the rest round cells
function seedLook(spd) { return spd >= 150 ? 1 : spd <= 76 ? 2 : 0; }
// v35: the colour of seed each boss fires (tools/art/fx/bullets.py TINTS); the Warden and the Root keep the pink
// tintNow: a boss's colour lent to shots fired outside its fight (its preview enemy, a shell bursting)
let tintNow = '';
const BOSS_TINT = { gate: 'py', spindle: 'cy', matriarch: 'ac', loom: 'ic', corona: 'sn', choir: 'aq', firstgraft: 'bn', tesseract: 'lv', warship: 'fr', brood: 'cy', helio: 'sn', root: 'cr' };
const TINT_HALO = { py: '255,190,60', cy: '80,220,255', ac: '170,240,60', ic: '160,190,255', sn: '255,140,50', aq: '70,230,190', bn: '255,225,225', lv: '180,150,255', cr: '255,60,80', fr: '255,110,30' };
function eshot(x, y, a, spd, thorn, r) {
  const look = thorn ? 0 : seedLook(spd);
  spd *= MODE.bspd * heatSpd();
  if (Math.random() < 0.25) parts.push({ x, y, vx: 0, vy: 0, life: 0.12, max: 0.12, size: thorn ? 7 : 5, kind: 'muzzle', color: thorn ? '#ff5d6c' : '#ff9cc8' });
  eBullets.push({ x, y, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd, r: r || (thorn ? 3.2 : 4), thorn: !!thorn, look, life: 12, grazed: false, scored: false, tint: (!thorn && (tintNow || (bossRef && !bossRef.dead && BOSS_TINT[bossRef.type]))) || '' });
  if (thorn) sfx.thorn();
}
// draw fn() scaled about (x, y)
function scaledAt(x, y, k, fn) { ctx.save(); ctx.translate(x, y); ctx.scale(k, k); ctx.translate(-x, -y); const r = fn(); ctx.restore(); return r; }
const aim = (x, y) => Math.atan2(player.y - y, player.x - x);
function spark(x, y, n, color, v) {
  for (let i = 0; i < n; i++) { const a = rand(0, TAU), s = rand(0.3, 1) * (v || 120); parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: rand(0.15, 0.4), max: 0.4, size: rand(1.5, 2.8), kind: 'spark', color }); }
}
// v34: hand-drawn blasts (tools/art/fx/explosions.py): size letter, frames, seconds per frame, by strength
const BLAST_SIZES = [['s', 14, 0.042], ['m', 16, 0.048], ['l', 18, 0.055]], BLAST_VARS = 3;
// Dec 11 (Pat: "Explosion effects should probably be bigger... quite big and generous"): in the NEW LOOK test stage the
// blasts go up two sizes, about twice the size of what blew up (x = 144 art px, h = 200), as the 90s arcade games do
const BLAST_BIG = [['l', 18, 0.055], ['x', 20, 0.052], ['h', 22, 0.056]];
function blastSprite(x, y, s, wait) {
  const [k, n, dt] = newLook ? BLAST_BIG[s < 0.8 ? 0 : s < 1.5 ? 1 : 2] : BLAST_SIZES[s < 1.1 ? 0 : s < 2 ? 1 : 2], key = 'xp_' + k + Math.floor(Math.random() * BLAST_VARS) + '_';
  if (!artOk(key + '0')) return false;
  const L = n * dt; parts.push({ x, y, vx: rand(-4, 4), vy: 12, life: L, max: L, kind: 'xp', key, n, wait: wait || 0 });
  return true;
}
function explode(x, y, s, hue, quiet) {   // quiet: secondary blasts keep the boom but skip impact — no extra hit-stop/flash/rumble (Dec 15 tiered death pops)
  s = s || 1;
  if (s >= 1.2) wave(x, y, Math.min(1.5, s * 0.4), 0.35 + s * 0.08);
  const rs = Math.sqrt(s);
  // the drawn blast carries its own flash, fireball and smoke; bigger kills pop a few smaller blasts around it
  const drawn = blastSprite(x, y, s);
  if (drawn && s >= 1.2) for (let i = 0, m = s < 2 ? 2 : 4; i < m; i++) { const a = rand(0, TAU), d = rand(8, 16) * rs * (newLook ? 2.2 : 1); blastSprite(x + Math.cos(a) * d, y + Math.sin(a) * d, 0.7, 0.07 + i * rand(0.05, 0.1)); }
  // otherwise: a white-hot flash, then a fireball of puffs that burn white -> yellow -> orange -> red -> soot
  if (!drawn) parts.push({ x, y, vx: 0, vy: 0, life: 0.1 + 0.03 * s, max: 0.1 + 0.03 * s, size: 9 * s, kind: 'flash' });
  const nf = drawn ? 0 : Math.min(30, Math.round(6 + 7 * s));
  for (let i = 0; i < nf; i++) {
    const a = rand(0, TAU), d = rand(0, 7) * s, v = rand(15, 85) * rs, L = rand(0.4, 0.75) * (0.8 + 0.25 * s);
    parts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 5, life: L, max: L, size: rand(3.5, 7) * rs, kind: 'fire', wait: i > nf * 0.6 ? rand(0, 0.12 * s) : 0 });
  }
  // torn chunks of hull flung out, some still burning and trailing smoke
  for (let i = 0; i < Math.round(3 + 4 * s); i++) {
    const a = rand(0, TAU), v = rand(70, 230) * rs, L = rand(0.5, 1.1);
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: L, max: L, size: rand(1.2, 2.6) * rs, kind: 'debris', burn: Math.random() < 0.65, color: ['#342a32', '#4a3e46', '#221a20', '#626d7b'][Math.floor(Math.random() * 4)] });
  }
  // embers and sparks
  const n = Math.min(30, Math.round(10 * s));
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), v = rand(60, 260) * s;
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.25, 0.7), max: 0.7, size: rand(1.2, 2.6) * rs, kind: 'spark', color: hue || ['#fffef8', '#ffe2a8', '#ffcc6e', '#ffaa38', '#ff8c26', '#fa6a1e'][Math.floor(Math.random() * 6)] });
  }
  // smoke that hangs for a moment as the wreck burns out, drifting back down the screen
  for (let i = 0, m = drawn ? 0 : Math.round(4 + 4 * s); i < m; i++) {
    const a = rand(0, TAU), d = rand(0, 9) * s, v = rand(5, 35) * rs, L = rand(1.1, 2.0) * (0.85 + 0.2 * s);
    parts.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 18, life: L, max: L, size: rand(4, 8) * Math.pow(s, 0.7), kind: 'smoke', wait: rand(0.08, 0.3) });
  }
  if (!drawn) parts.push({ x, y, vx: 0, vy: 0, life: 0.3, max: 0.3, size: 22 * s, kind: 'ring' });
  for (let i = 0; i < Math.round(2.5 * s); i++) { const a = rand(0, TAU), v = rand(30, 110) * s; parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.5, 0.9), max: 0.9, size: rand(2, 3.5) * rs, kind: 'goo' }); }
  if (parts.length > 1200) parts.splice(0, parts.length - 1200);
  sfx.boom(s > 1.6, x);
  if (!quiet) impact(s > 1.6 ? 'blast' : 'kill', s > 1.6 ? Math.min(1.3, s / 2) : Math.min(1.2, s));
}
// Dec 10 (Pat): popups deconflict — a new popup nudges up clear of any live popup it would sit on, so a release
// that fires BUZZ BANK and CHAIN together (or a streak paying out as you release) never garbles. Popups rise in
// lockstep, so the gap set at spawn lasts their whole life; size-14 text is 10.5 tall, so 12 clears everything.
// No cap on the nudges: y only ever moves up, so it always lands clear of the topmost popup and stops
function popup(x, y, txt, color, size) {
  x = clamp(x, camX + 40, camX + W - 40); size = size || 10;   // Dec 13: inside the panned view (camX 0 elsewhere)
  const w = pixTextWidth(txt, size);
  for (;;) {
    let hit = false;
    for (const q of parts) if (q.kind === 'text' && q.life > 0.2 && Math.abs(q.x - x) < (w + pixTextWidth(q.txt, q.size || 10)) / 2 + 2 && Math.abs(q.y - y) < 12) { hit = true; break; }
    if (!hit) break;
    y -= 12;
  }
  parts.push({ x, y, vx: 0, vy: -32, life: 1, max: 1, kind: 'text', txt, color: color || '#e6f2ea', size });   // Dec 9 (Pat): big kills pop bigger than medal pops, so size is per popup
}
function bigBlast(x, y, spread, count, quiet) {   // quiet: a heavy's death, not a boss's — blasts without the boss impact (Dec 13 Pat: shake only for mid/end bosses)
  for (let i = 0; i < count; i++) later(i * 0.1, () => explode(x + rand(-spread, spread), y + rand(-spread, spread), rand(1.2, 2)));
  later(count * 0.1, () => { if (bossRef && (BANK.sx_big_enemy || []).length) { explode(x, y, 3); } else { sfx.bossDeath(x); explode(x, y, 3); } if (!quiet) impact('boss'); });   // Dec 3: a phase change (the boss lives on) keeps the big blast
}
// v52: a boss part breaking (a Dreadnought cannon, a Halberd gunship). Pat: the boss blast's white flash wiped the
// bullets every time one died, which erased the challenge. This one is all fire, plating and shake, with no white,
// so the bullets on screen stay and you keep dodging the rest of the guns.
function partBlast(x, y, spread, count, shk) {   // shk: share of the wreck shake (Dec 8 Pat: less shake on the Dreadnought's parts)
  const dry = (fn) => { const f = flash; fn(); flash = f; };   // the blasts' own flicker of white is held back
  for (let i = 0; i < count; i++) later(i * 0.08, () => dry(() => explode(x + rand(-spread, spread), y + rand(-spread, spread), rand(1.1, 1.7))));
  later(count * 0.08, () => {
    dry(() => explode(x, y, 2.6)); wave(x, y, 1.3, 0.6);
    for (let i = 0; i < 9; i++) { const a = rand(0, TAU), v = rand(70, 190), life = rand(1.1, 1.8);
      parts.push({ kind: 'plate', key: 'st_plate' + ((Math.random() * 5) | 0), x: x + Math.cos(a) * 6, y: y + Math.sin(a) * 6, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 30, rot: rand(0, TAU), vr: rand(-8, 8), size: rand(0.8, 1.3), life, max: life, burn: Math.random() < 0.75, fall: true }); }
    for (let i = 0; i < 16; i++) { const a = rand(0, TAU), v = rand(120, 280); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: rand(0.3, 0.6), max: 0.6, size: rand(1.5, 2.6), kind: 'spark', color: i % 3 ? '#ffaa38' : '#ffe2a8' }); }
    tone(48, 0.4, 'sine', 0.24, 0.55);   // explode() already booms; this is the floor shaking
    if (shk === undefined || shk > 0) impact('wreck', shk === undefined ? 1 : shk);
  });
}
function cancelBullets() {
  if (bioLook) { bioCancelToShards(); eBullets.length = 0; return; }   // bio Stage 2: bullets become gold shards (11a8-bio-cancel.js)
  let n = 0;
  for (const b of eBullets) { n++; parts.push({ x: b.x, y: b.y, vx: rand(-20, 20), vy: -50, life: 0.6, max: 0.6, size: 3, kind: 'spark', color: '#ffe48a' }); }
  if (n) { addScore(n * 10); popup(180, 300, 'BULLETS CANCELLED +' + n * 10, '#ffe48a'); }
  eBullets.length = 0;
}

