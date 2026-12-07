// ---------- preview enemies (v36) ----------
// v53: Pat cut them from the stages for now (they died too fast to mean anything); kept here so their bullet types
// can come back later, inside the crafted patterns.
// Before each new boss, one escort carries a small piece of its weapon, in its colours, so the fight's language is met
// first in a gentler form: a flak pod off the Halberd, a crawler bred by the Broodline, a mirror satellite with a short
// sunbeam, a singing head of the Choir, and a thorn bulb from the Root.
const PV_K = ENEMY_S * 1.3;
function pvSpr(k, x, y, rot, sc, ga) {
  if (!artOk(k)) return false;
  const s = PV_K * (sc || 1);
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); spr(k, 0, 0, 1, rot || 0.0001);
  if (ga) sprGlow(k + '_glow', 0, 0, 1, rot || 0.0001, ga);
  ctx.restore(); return true;
}
// fire in a boss's colours, though its boss is not on the screen
function pvShoot(tint, fn) { const was = tintNow; tintNow = tint; try { fn(); } finally { tintNow = was; } }
const PV = {
  // the Halberd's flak pod: shells that brake and burst into rings of diamonds with a gap toward you
  flak: { hp: 30, r: 18, gap: 2.2, tint: 'py', col: '#ffd27a',
    move(e) { e.x = e.x0 + Math.sin(e.t * 0.8) * 34; },
    fire(e) { const c = aim(e.x, e.y); hbFlak(e.x, e.y + 18, c, 7, 150); e.kick = 1; if (e.alt % 2 === 0) for (const k of [-0.28, 0.28]) eshotX(e.x, e.y + 18, c + k, 140, { look: 1 }); },
    draw(e) {
      if (!pvSpr('st_hb_flak', e.x, e.y - (e.kick || 0) * 2, 0, 1.3, 0.4 + 0.6 * (e.kick || 0))) fallbackBlob(e.x, e.y, 14, '#b08a40');
    } },
  // a crawler of the Broodline's brood: a head and two carriages winding down the screen, lobbing acid globs
  acid: { hp: 34, r: 15, gap: 2.4, tint: 'cy', col: '#7ae8cc', crawl: true,
    fire(e) { blGlob(e.x, e.y + 10); },
    draw(e) {
      if (!artOk('st_bl_head')) { fallbackBlob(e.x, e.y, 14, '#5a8a80'); return; }
      for (let i = 3; i >= 1; i--) {
        const p = e.seg[i]; if (!p) continue;
        if (i < 3) for (const sd of [-1, 1]) {
          const sw = Math.sin(e.t * 9 - i * 0.9 + (sd > 0 ? 0 : Math.PI)) * 0.35, c = Math.cos(p.r), sn = Math.sin(p.r);
          ctx.save(); ctx.translate(p.x + c * sd * 13, p.y + sn * sd * 13); ctx.rotate(p.r + sd * sw); ctx.scale(sd * PV_K, PV_K); spr('st_bl_leg', 0, 0, 1, 0.0001); ctx.restore();
        }
        pvSpr(i === 3 ? 'st_bl_tail' : 'st_bl_seg', p.x, p.y, p.r);
      }
      pvSpr('st_bl_head', e.x, e.y, e.seg[0] ? e.seg[0].r : 0, 1, 0.4 + 0.3 * Math.sin(t * 5));
    } },
  // a mirror satellite with a short sunbeam of its own
  mirror: { hp: 26, r: 14, gap: 3, tint: 'sn', col: '#ffc04a',
    move(e) { e.x = e.x0 + Math.sin(e.t * 0.7 + e.x0) * 40; e.rot = (e.rot || 0) + 0.012; },
    fire(e) {
      if (e.alt % 2) laser(e, { warn: 0.8, lock: 0.6, burn: 1.1, w: 2.5, len: 150, col: '#ffc04a' });
      else { const c = aim(e.x, e.y); for (const k of [-0.18, 0, 0.18]) eshotX(e.x, e.y, c + k, 120, { look: 3 }); }
    },
    draw(e) {
      const z = hazards.find(q => q.src === e && q.laser);
      if (z) glowDot(e.x, e.y, z.t < z.warn ? 5 + 9 * z.t / z.warn : 11 + Math.sin(t * 20) * 2, 'rgba(255,220,140,0.75)');
      const sk = 'st_hs_sat_r' + hsSatFrame(e.rot || 0);   // Dec 7: turn frames, not a canvas turn
      if (!(artOk(sk) ? pvSpr(sk, e.x, e.y, 0, 1, z ? 1 : 0.4) : pvSpr('st_hs_sat', e.x, e.y, e.rot || 0, 1, z ? 1 : 0.4))) fallbackBlob(e.x, e.y, 12, '#8aa6cc');
    } },
  // the Choir's cantor, out alone: echo rings with a gap toward you, and a line of sung notes
  choir: { hp: 30, r: 16, gap: 2.4, tint: 'aq', col: '#ff9cc8',
    move(e) { e.x = e.x0 + Math.sin(e.t * 0.6) * 30; e.sing = Math.max(0, (e.sing || 0) - 0.03); },
    fire(e) {
      e.sing = 1;
      if (e.alt % 3 === 0) { for (let i = 0; i < 5; i++) eshotX(e.x - 40 + i * 20, e.y + 10, Math.PI / 2, 74, { look: 7, wv: 1.4, wf: 3, age: i * 0.4 }); sfx.hymn(e.alt); }
      else { const off = gapOn(e.x, e.y, 10); for (let j = 0; j < 2; j++) later(j * 0.3, () => { if (!e.dead) pvShoot('aq', () => { for (let i = 1; i < 10; i++) eshotX(e.x, e.y, off + i * TAU / 10, 66 + j * 22); }); }); }
    },
    draw(e) {
      const s = e.sing || 0;
      if (!pvSpr(s > 0.3 ? 'st_ch_cantor_o' : 'st_ch_cantor', e.x, e.y - 2 * s, Math.sin(e.t * 1.3) * 0.08, 1.35 + 0.08 * s, 0.3 + 0.7 * s)) fallbackBlob(e.x, e.y, 13, '#9a3a5a');
      if (s > 0.1) glowDot(e.x, e.y + 8, 7 * s + 3, 'rgba(255,156,200,' + (0.5 * s).toFixed(2) + ')');
    } },
  // a thorn bulb of the Root: it peels open on an eye and sprays curling vines
  thorn: { hp: 30, r: 15, gap: 2.5, tint: 'cr', col: '#ff4048',
    move(e) { e.x = e.x0 + Math.sin(e.t * 0.9 + e.x0) * 26; e.open = Math.max(0, (e.open || 0) - 0.02); },
    fire(e) {
      e.open = 1; const c = aim(e.x, e.y);
      for (const k of [-1, 0, 1]) rtVine(e.x, e.y + 12, Math.PI / 2 + k * 0.4, 104, (k < 0 ? -1 : 1) * (k ? 1.1 : 0.4));
      if (e.alt % 2 === 0) for (const k of [-0.1, 0.1]) eshotX(e.x, e.y + 12, c + k, 140, { look: 1 });
    },
    draw(e) {
      const o = (e.open || 0) > 0.3;
      if (!pvSpr(o ? 'st_rt_bulb_open' : 'st_rt_bulb', e.x, e.y, Math.sin(e.t * 1.7) * 0.12, 1.3 + 0.08 * (e.open || 0), o ? 0 : 0.3)) fallbackBlob(e.x, e.y, 13, '#5a32b0');
      if (o) glowDot(e.x, e.y + 4, 9 + Math.sin(t * 10) * 2, 'rgba(255,70,90,0.45)');
    } },
};
// a crawler's path: down the screen in slow loops, so its carriages can follow where its head has been
function pvCrawlAt(e, T) { return [e.x0 + Math.sin(T * 1.1) * 56, -40 + T * 36]; }
function preview(kind, x, o) {
  o = o || {};
  const K = PV[kind];
  return spawn({ type: 'pv_' + kind, x, x0: x, y: -40, ty: o.ty || 130, hp: K.hp, score: 1500, shotT: 1.4, alt: 0, life: o.life || 9, kick: 0, seg: [], boxes: [[0, 0, K.r]],
    update(e, dt) {
      e.t += dt; e.kick = Math.max(0, e.kick - dt * 4);
      if (K.crawl) {
        // head and carriages along the same path, each a beat behind the one before
        for (let i = 0; i <= 3; i++) {
          const T = e.t - i * 0.62, [x, y] = pvCrawlAt(e, T), [x2, y2] = pvCrawlAt(e, T + 0.05);
          e.seg[i] = { x, y, r: Math.atan2(y2 - y, x2 - x) - Math.PI / 2 };
        }
        e.x = e.seg[0].x; e.y = e.seg[0].y;
        e.boxes = [[0, 0, K.r * ENEMY_S]].concat([1, 2].map(i => [e.seg[i].x - e.x, e.seg[i].y - e.y, 12 * ENEMY_S]));
        e.shotT -= dt;
        if (e.shotT <= 0 && e.y > 40 && e.y < 360) { e.alt++; e.shotT = K.gap; pvShoot(K.tint, () => K.fire(e)); }
        if (e.y > H + 90) e.gone = true;
        return;
      }
      if (e.t < e.life) e.y += (e.ty - e.y) * Math.min(1, dt * 1.6); else e.y -= 80 * dt;
      if (K.move) K.move(e, dt);
      e.shotT -= dt;
      if (e.shotT <= 0 && e.t > 1 && e.t < e.life) { e.alt++; e.shotT = K.gap; pvShoot(K.tint, () => K.fire(e)); }
      if (e.y < -70) e.gone = true;
    },
    onDeath(e) { explode(e.x, e.y, 1.1, K.col); if (K.crawl) for (const i of [1, 2]) explode(e.seg[i].x, e.seg[i].y, 0.8, K.col); },
    draw(e) { K.draw(e); return true; } });
}
