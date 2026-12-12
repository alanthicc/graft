// ---------- the rival grafter (v35) ----------
// Run hot and something answers. At HEAT HIGH (half heat; 40% in casual, which tops out under half) a black mirror
// of your own ship drops in nose down. It grafts the way you do: it swoops at enemy bullets and every one it grazes
// becomes a plate on its shell, and the bigger its shell the more it fires. Each plate soaks two hits; a plate you
// shoot off flies down to you and grafts on, so you strip its shell onto yours. Bare, it dies quickly. It leaves
// after 25 seconds with whatever it still wears. At most two visits a stage, 40 seconds apart, never in a boss fight.
// v35b (Pat: "I kill him before I barely notice him"): 80 hit points (was 24), no hit worth more than 2 (a release
// shard does 4 or more), and shots ping off while it flies in.
const RIVAL_STAY = 25, RIVAL_CD = 40, RIVAL_MAX = 2, RIVAL_PLATE_HP = 2, RIVAL_GRAZE = 20, RIVAL_HP = 80, RIVAL_HIT_MAX = 2;
let rivalN = 0, rivalCd = 0, rivalOn = true, rivalLoot = 0;
function rivalReset() { rivalN = 0; rivalCd = 0; rivalLoot = 0; }
// the rematch: a rival that gets away with plates hands them to this stage's boss, which wears them as armour
// (one stolen-plate mount per 4 plates, up to three). Shoot them off and they come back to you: RECLAIMED.
const RIVAL_LOOT_PER = 4;
function rivalRematch() {
  const B = bossRef;
  if (!rivalLoot || !B || !B.song || B.dead || B.phase === 'enter' || state !== 'play' || typeof stealHome !== 'function') return;
  const n = Math.min(STEAL_MAX - stealPlates(B), Math.ceil(rivalLoot / RIVAL_LOOT_PER)); rivalLoot = 0;
  if (n <= 0) return;
  for (let i = 0; i < n; i++) stealHome(B, { p: lpIndex(1, i * 4), lv: lpLevel(), ripe: false, rot: 0, rival: true }, true);
  B.stolenN = stealPlates(B);
  showToast('IT WEARS THE RIVAL\'S PLATES', '#ff8fc8'); sfx.alarm();
}
const rivalAt = () => Math.min(0.5, heatCap() - 0.05);
// plates fill in the order you'd fill yours: the hull ring first, then outward
const RIVAL_ORDER = (() => { const o = []; for (let ri = 0; ri < 3; ri++) for (let si = 0; si < RING_N[ri]; si++) o.push([ri, si]); return o; })();
function rivalHere() { for (const e of enemies) if (e.type === 'rival' && !e.dead && !e.gone) return e; return null; }
function updateRival(dt) {
  if (rivalCd > 0) rivalCd -= dt;
  rivalRematch();
  // Dec 12 8:35 AM (Pat): no rival in the bio-armour Stage 2
  if (!rivalOn || bioLook || state !== 'play' || bossRef || holdTimeline || victory || cine || lesson || !player.alive || player.enter > 0) return;
  if (practice && practice.kind !== 'stage') return;
  if (rivalN >= RIVAL_MAX || rivalCd > 0 || heat < rivalAt() - 1e-6 || rivalHere() || !artOk(shipKey())) return;
  rivalN++; rivalCd = RIVAL_CD;
  showToast('A RIVAL GRAFTER', '#ff5ab4'); sfx.alarm();   // Dec 9 (Pat): the warning sounds now, the rival drops in 1.4s later
  later(1.4, spawnRival);
}
function spawnRival() {
  if (state !== 'play' || bossRef || holdTimeline) return;
  const x = player.x < W / 2 ? W * 0.72 : W * 0.28;
  return spawn({ type: 'rival', x, y: -50, hp: RIVAL_HP, score: 5000, invuln: true, big: true, onTop: true, boxes: [[0, -2, 14]],
    plates: [], pd: 0, fireT: 1.6, ph: Math.random() * 6, life: 0, leave: false, hx: x, hy: H * 0.22,
    update: rivalUpdate, absorb: rivalAbsorb, onDeath: rivalDie, draw: drawRival });
}
// world position of plate (ring, slot) on a rival at (x, y): the ship flies nose down, so its layout is flipped
function rivalPlatePos(e, pl) { const r = LP[0][lpIndex(pl[0], pl[1])]; return [e.x + r[0] * SHIP_S, e.y - r[1] * SHIP_S]; }
function rivalUpdate(e, dt) {
  e.life += dt; e.t += dt;
  for (const pl of e.plates) pl[2] = Math.min(1, pl[2] + dt * 4);
  if (!e.leave && (e.life > RIVAL_STAY || bossRef || state !== 'play')) {
    e.leave = true;
    if (state === 'play' && !bossRef) showToast(e.plates.length ? 'IT GOT AWAY WITH ' + e.plates.length + ' PLATES' : 'THE RIVAL FLED', '#ff8fc8');
  }
  if (e.leave) { e.bank = (e.bank || 0) * Math.max(0, 1 - dt * 6); e.y -= 170 * dt; if (e.y < -70) { e.gone = true; if (state === 'play') rivalLoot = e.plates.length; } return; }
  // drift across the upper screen, swooping at the nearest enemy bullet it can reach
  let tx = W / 2 + Math.sin(e.life * 0.55 + e.ph) * W * 0.3, ty = H * (0.2 + 0.07 * Math.sin(e.life * 0.9 + e.ph));
  let best = null, bd = 150 * 150;
  for (const b of eBullets) { if (b.life <= 0 || b.y > H * 0.62) continue; const d = (b.x - e.x) ** 2 + (b.y - e.y) ** 2; if (d < bd) { bd = d; best = b; } }
  if (best && e.plates.length < 36) { tx = best.x + best.vx * 0.15; ty = Math.min(H * 0.58, best.y + best.vy * 0.15 - 14); }
  if (e.life < 1.4) { tx = e.hx; ty = e.hy; } else e.invuln = false;
  const k = Math.min(1, dt * (best ? 3.2 : 1.6));
  e.x += (tx - e.x) * k; e.y += (ty - e.y) * k;
  e.x = clamp(e.x, 24, W - 24);
  // v45 (Pat): it banks into its slides the way the player's ship does
  const bx0 = e.bx === undefined ? e.x : e.bx; e.bx = e.x;
  e.bank = (e.bank || 0) + (clamp((e.x - bx0) / Math.max(dt, 1e-3) / 150, -1, 1) - (e.bank || 0)) * Math.min(1, dt * 11);
  // graze: enemy bullets that pass close become plates
  if (e.plates.length < 36) for (const b of eBullets) {
    if (b.life <= 0 || b.rival) continue;
    if ((b.x - e.x) ** 2 + (b.y - e.y) ** 2 < RIVAL_GRAZE * RIVAL_GRAZE) {
      b.life = 0; const pl = RIVAL_ORDER[e.plates.length]; e.plates.push([pl[0], pl[1], 0]);
      const [px, py] = rivalPlatePos(e, pl); spark(px, py, 4, '#ff5ab4', 90);
      if (gate('rivalGraft', 70)) bank('kachunk', 0.28, { pan: panX(e.x), vary: 0.04, rate: 0.82, verb: 0.08 });
      if (e.plates.length >= 36) break;
    }
  }
  // it fires more the bigger its shell: one aimed shot, two flankers past a third of a shell, two more past two thirds
  e.fireT -= dt;
  if (e.fireT <= 0 && player.alive && e.life > 1) {
    const n = e.plates.length, a = aim(e.x, e.y + 14);
    e.fireT = 1.5 - 0.5 * n / 36;
    const n0 = eBullets.length;
    eshot(e.x, e.y + 14, a, 150);
    if (n >= 12) for (const s of [-1, 1]) eshot(e.x, e.y + 14, a + s * 0.22, 135);
    if (n >= 24) for (const s of [-1, 1]) eshot(e.x, e.y + 14, a + s * 0.44, 120);
    for (let i = n0; i < eBullets.length; i++) eBullets[i].rival = true;   // never grazes its own shots
  }
}
// shots on a plated rival chip plates off instead; each plate soaks two hits and flies down to you when it breaks
function rivalAbsorb(e, d) {
  d = Math.min(d, RIVAL_HIT_MAX);
  if (!e.plates.length) {
    e.hp -= d; e.flashT = 0.07;
    if (e.hp <= 0) kill(e, 1); else sfx.hit(e.x);
    return true;
  }
  e.flashT = 0.05; e.pd += d;
  while (e.pd >= RIVAL_PLATE_HP && e.plates.length) { e.pd -= RIVAL_PLATE_HP; rivalShed(e); }
  if (!e.plates.length) e.pd = 0;
  if (gate('rivalChip', 60)) sfx.hit(e.x);
  return true;
}
function rivalShed(e) {
  const pl = e.plates.pop(), [x, y] = rivalPlatePos(e, pl);
  spark(x, y, 5, '#ff5ab4', 120); spark(x, y, 3, '#d8e0ff', 90);
  if (gate('rivalShed', 80)) sfx.armor(x);
  stealFree(x, y, { p: lpIndex(pl[0], pl[1]), lv: lpLevel(), ripe: false, rot: 0, k: 1.15 });   // a loose plate at its real size, in your colours
  if (!e.plates.length) popup(e.x, e.y - 26, 'STRIPPED', '#ff9ad0');
}
function rivalDie(e) {
  while (e.plates.length) rivalShed(e);
  showToast('RIVAL DOWN', '#ff9ad0'); impact('big');
}
// Dec 6 (Pat: "Rival ship needs to match player ship type. Using old art"): the rival is a black mirror of whichever
// ship you fly: your own jet and armour sprites, recoloured once at load into the old rival's dark teal steel with
// magenta lights (bright saturated pixels, your trim and core, turn magenta; the rest maps onto a teal ramp by
// brightness). The old Lancer rival art (st_rival, st_lpr_) stays as the fallback when a sprite can't be read.
const RV_K = {};
function rivalTint(k) {
  if (RV_K[k] !== undefined) return RV_K[k];
  const s = SPR[k]; if (!s || !s.ok || !s.im) return null;   // not loaded yet: try again next frame
  RV_K[k] = null;
  try {
    const im = s.im, w = im.naturalWidth || im.width, h = im.naturalHeight || im.height;
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d'); if (!g || !g.getImageData) return null;
    g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, w, h), px = d.data;
    for (let i = 0; i < px.length; i += 4) {
      if (!px[i + 3]) continue;
      const r = px[i], gg = px[i + 1], b = px[i + 2], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), L = (0.3 * r + 0.59 * gg + 0.11 * b) / 255;
      if (mx > 110 && (mx - mn) / mx > 0.45) { const k2 = Math.min(1, 0.45 + L * 0.9); px[i] = 255 * k2; px[i + 1] = 70 * k2; px[i + 2] = 180 * k2; continue; }
      // teal ramp: near-black teal in the shadows, cold cyan steel in the light
      const u = Math.min(1, L * 1.25);
      px[i] = 8 + 120 * u * u; px[i + 1] = 30 + 200 * u; px[i + 2] = 40 + 205 * u;
    }
    g.putImageData(d, 0, 0);
    const key = 'rv_' + k; SPR[key] = { im: cv, w: s.w, h: s.h, ok: true, white: whiteOf(cv) }; ART_DIM[key] = ART_DIM[k];
    return (RV_K[k] = key);
  } catch (err) { return null; }
}
// your ship's sprite key for plate p at the current graft level, recoloured, or null
function rivalPlateKey(p) { const k = shipPlateKey('st_lp' + lpLevel() + '_' + p); return artOk(k) ? rivalTint(k) : null; }
// where your jet's two flames leave its nozzles (ship units), as drawShip places them
function rivalJetXY() {
  if (SHIP === SPIRE && artOk('sp_ship')) return [3.6, 19.6];
  if (SHIP === PIKE && artOk('pk_ship')) return [3.9, 18.6];
  if (SHIP === MANTIS && artOk('sm_ship')) return [4.07, 18.3];
  if (SHIP === 2 && artOk('sh_ship')) return [5.35, 21.7];
  if (SHIP === 0 && artOk('sv_ship')) return [4.45, 24.0];
  return [2.4, 18];
}
function drawRival(e) {
  const jet = rivalTint(shipKey());
  if (!jet) return drawRivalOld(e);
  const ra = clamp(e.bank || 0, -1, 1) * BANK_MAX, bx = Math.max(0.6, Math.cos(ra * 0.8)), [EX, EY] = rivalJetXY();
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(SHIP_S * bx, -SHIP_S);
  // its engines face up, a cold cyan flame
  ctx.globalCompositeOperation = 'lighter';
  for (const ex of [-EX, EX]) {
    const fl = 10 + Math.sin(t * 40 + ex) * 1.5 + Math.random() * 2;
    ctx.fillStyle = 'rgba(200,250,255,0.9)'; ctx.fillRect(ex - 0.6, EY, 1.2, fl * 0.35);
    ctx.fillStyle = 'rgba(40,170,200,0.7)'; ctx.fillRect(ex - 1, EY + fl * 0.3, 2, fl * 0.7);
  }
  ctx.globalCompositeOperation = 'source-over';
  // armour the way your ship wears it: under the hull only where yours sits under it
  const lay = (under) => {
    for (const pl of e.plates) {
      if (lpUnder(pl[0]) !== under) continue;
      const k = rivalPlateKey(lpIndex(pl[0], pl[1])); if (!k) continue;
      ctx.globalAlpha = pl[2]; spr(k, 0, 0, 1);
    }
    ctx.globalAlpha = 1;
  };
  lay(true); spr(jet, 0, 0, 1); lay(false);
  ctx.restore();
}
function drawRivalOld(e) {
  // v45: roll frames st_rival_r1..4 (tools/art/steel/roll.py --rival), 15 degree steps to 60 at full slide, mirrored the other way
  const ra = clamp(e.bank || 0, -1, 1) * BANK_MAX, ri = Math.min(4, Math.round(Math.abs(ra) / ROLL_STEP));
  const rk = ri && artOk('st_rival_r' + ri) ? 'st_rival_r' + ri : 'st_rival', bx = Math.max(0.6, Math.cos(ra * 0.8));
  ctx.save(); ctx.translate(e.x, e.y); ctx.scale(SHIP_S, -SHIP_S);
  // its engines face up, a cold cyan flame
  ctx.globalCompositeOperation = 'lighter';
  for (const ex0 of [-2.4, 2.4]) {
    const ex = ex0 * bx, fl = 10 + Math.sin(t * 40 + ex0) * 1.5 + Math.random() * 2;
    ctx.fillStyle = 'rgba(200,250,255,0.9)'; ctx.fillRect(ex - 0.6, 18, 1.2, fl * 0.35);
    ctx.fillStyle = 'rgba(40,170,200,0.7)'; ctx.fillRect(ex - 1, 18 + fl * 0.3, 2, fl * 0.7);
  }
  ctx.globalCompositeOperation = 'source-over';
  const lay = (ring0) => {
    for (const pl of e.plates) {
      if ((pl[0] === 0) !== ring0) continue;
      ctx.globalAlpha = pl[2]; spr('st_lpr_' + lpIndex(pl[0], pl[1]), 0, 0, 1);
    }
    ctx.globalAlpha = 1;
  };
  ctx.save(); ctx.scale(bx, 1); lay(false); ctx.restore();
  ctx.save(); if (rk !== 'st_rival' && ra < 0) ctx.scale(-1, 1); spr(rk, 0, 0, 1); ctx.restore();
  ctx.save(); ctx.scale(bx, 1); lay(true); ctx.restore();
  ctx.restore();
}
