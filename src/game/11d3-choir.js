// ---------- the Choir, v37: Stage 4's mid-boss ----------
// An organ gallery of three tiers, twenty-one small hooded singers on it, and a cantor at the front who leads them.
// They sing in time with the heart, and what they sing is notes: pink rings that pulse as they fly, with a chord
// that wavers like a voice. The back row ripples lines down the screen, the middle row sings chords at you, the
// front row throws rings of seeds, and every few bars the cantor raises the whole choir into a hymn that closes on
// where you stand. Silence enough of them and the choir falters; the cantor screams alone until it dies.
const CH_K = ENEMY_S * BOSS_S, CH_D = 0.85, CH_REST = 176;
const CH_ROWS = (() => {
  const out = [];
  [[8, -30, 118], [7, -6, 100], [6, 18, 80]].forEach(([n, y0, half], r) => {
    for (let i = 0; i < n; i++) { const u = i / (n - 1) * 2 - 1; out.push({ x: u * half * CH_D, y: (y0 + 7 * (1 - u * u)) * CH_D, r, kind: 'abc'[(i + r) % 3] }); }
  });
  return out;
})();
const CH_CANTOR = 52 * CH_D, CH_MOUTH = 3.6 * CH_D;
function chSingerPos(h) { const m = h.parent, d = CH_ROWS[h.i]; return { x: m.x + d.x, y: m.y + d.y + Math.sin(m.t * 2.2 + h.i * 0.7) * 1.2 - 2 * h.sing }; }
function chVoices(m) { const v = [[], [], []]; for (const o of enemies) if (o.parent === m && !o.dead && o.type === 'chsinger') v[CH_ROWS[o.i].r].push(o); for (const r of v) r.sort((a, b) => a.i - b.i); return v; }
// one sung note: a weaving pink ring
function chNote(x, y, a, spd, o) { return eshotX(x, y, a, spd, Object.assign({ look: 7 }, o || {})); }
// the cantor's mouth, where its own notes come from
function chCantorMouth(m) { return [m.x, m.y + CH_CANTOR + 16]; }
function startChoir() {
  holdTimeline = true;
  showNamePlate('THE CHOIR', 'SENTINEL', 'SOMETHING IS SINGING', '#ff9cc8', 2.4); sfx.alarm();
  later(2.2, () => {
    const m = bossRef = spawn({ type: 'choir', name: 'THE CHOIR', x: 180, y: -120, hp: 0, maxhp: 0, armor: true, boss: true, big: true, invuln: true, score: 15000, phase: 'enter', life: 0, shotT: 1, t2: 2, childMax: CH_ROWS.length * 6, scream: false, conduct: 0, hymnT: 0,
      boxes: [[0, CH_CANTOR / CH_K, 16 / CH_K]],
      update(e, dt) {
        e.t += dt; e.conduct = Math.max(0, e.conduct - dt * 1.6);
        if (e.phase === 'enter') {
          e.y += (CH_REST - e.y) * Math.min(1, dt * 1.2);
          if (e.y > CH_REST - 8) {
            e.phase = 'fight';
            CH_ROWS.forEach((d, i) => spawn({ type: 'chsinger', part: true, bigPart: true, parent: e, i, x: e.x + d.x, y: e.y + d.y, hp: 6, score: 600, boxes: [[0, 0, 8 / CH_K]], sing: 0,
              update(h, dt) { h.t += dt; h.sing = Math.max(0, h.sing - dt * 2.2); const P = chSingerPos(h); h.x = P.x; h.y = P.y; },
              onDeath(h) {
                explode(h.x, h.y, 0.9);
                const mm = h.parent, left = enemies.filter(o => o.parent === mm && !o.dead && o !== h && o.type === 'chsinger');
                if (left.length <= 5 && !mm.scream) chFalter(mm);
                else if (left.length % 5 === 0) showToast(left.length + ' VOICES LEFT', '#ff9cc8');
              },
              draw() {} }));
          }
          return;
        }
        if (e.phase === 'leave') { e.y -= 70 * dt; if (e.y < -160) { e.gone = true; for (const o of enemies) if (o.parent === e) o.gone = true; bossRef = null; holdTimeline = false; showToast('THE CHOIR WITHDREW', '#7f9c94'); } return; }
        e.life += dt;
        e.x = 180 + Math.sin(e.life * 0.33) * 22; e.y = CH_REST + Math.sin(e.life * 0.8) * 6;
        if (e.scream) { chScream(e, dt); return; }
        // the hymn: the cantor lifts its arms for a bar, then the whole choir sings at where you are
        if (e.hymnT > 0) { e.hymnT -= dt; e.conduct = 1; if (e.hymnT <= 0) chHymn(e); }
        if (onBeat(e)) {
          const n = e.beatN, v = chVoices(e);
          if (n % 16 === 12) { e.hymnT = BEAT * 2; showToast('THE CANTOR RAISES THE CHOIR', '#ff9cc8'); }
          else if (n % 4 === 0) {
            // the back row: a line of notes rippling down, one singer after the next
            v[0].forEach((h, j) => later(j * 0.06, () => { if (h.dead) return; h.sing = 1; chNote(h.x, h.y + CH_MOUTH, Math.PI / 2, 72, { wv: 1.3, wf: 2.6, age: j * 0.4 }); }));
            if (v[0].length) sfx.hymn(n / 4);
          } else if (n % 4 === 2) {
            // the middle row: every other singer sings a chord of three at you
            const on = v[1].filter((h, j) => (j + n / 2) % 2 === 0);
            for (const h of on) { h.sing = 1; const c = aim(h.x, h.y); for (const k of [-0.14, 0, 0.14]) chNote(h.x, h.y + CH_MOUTH, c + k, 86); }
            if (on.length) sfx.hymn(n / 2 + 1);
          } else if (n % 4 === 1 && v[2].length) {
            // the front row: one singer at a time throws a ring of seeds with a gap toward you
            const h = v[2][(n >> 2) % v[2].length]; h.sing = 0.7; choirEcho(h.x, h.y + CH_MOUTH, 8);
          }
        }
        if (e.life > 60 && !e.scream) e.phase = 'leave';
      },
      onDeath(e) {
        for (const o of enemies) if (o.parent === e && !o.dead) { o.dead = true; explode(o.x, o.y, 0.8); }
        bigBlast(e.x, e.y + CH_CANTOR, 30, 8); cancelBullets(); bossRef = null;
        later(1.5, () => { holdTimeline = false; showBanner('CHOIR DOWN', '', '#ff9cc8', 2); });
      },
      draw: drawChoirV37 });
    bossIntro(m, 'STAGE 4 SENTINEL', 'Twenty-one voices, one throat', '#ff9cc8');
  });
}
// the hymn itself: every singer left sings one note toward you, so they close on where you were; the cantor sings
// a ring of its own
function chHymn(e) {
  const tx = player.x, ty = player.y;
  for (const o of enemies) if (o.parent === e && !o.dead && o.type === 'chsinger') {
    o.sing = 1; const a = Math.atan2(ty - o.y, tx - o.x);
    chNote(o.x, o.y + CH_MOUTH, a, 78 + CH_ROWS[o.i].r * 8, { wv: 0.5, wf: 4 });
  }
  const [mx, my] = chCantorMouth(e), off = gapOn(mx, my, 12);
  for (let i = 1; i < 12; i++) chNote(mx, my, off + i * TAU / 12, 64);
  sfx.hymn(5); later(0.12, () => sfx.hymn(2)); flash = Math.max(flash, 0.12);
}
// down to three voices: the rest lose their nerve and the cantor sings alone, now open to your fire
function chFalter(e) {
  e.scream = true; e.invuln = false; e.armor = false; e.childMax = 0; e.hp = e.maxhp = 120; e.shotT = 0.6; e.t2 = 1.4; e.spin = 0;
  for (const o of enemies) if (o.parent === e && !o.dead && o.type === 'chsinger') later(0.15 + o.i * 0.03, () => { if (!o.dead) { o.dead = true; explode(o.x, o.y, 0.9); } });
  cancelBullets(); flash = Math.max(flash, 0.3); shake = Math.max(shake, 0.4);
  showBanner('THE CHOIR FALTERS', 'THE CANTOR SINGS ALONE', '#ff9cc8', 2.2);
  e.rageFire = c => { const [mx, my] = chCantorMouth(c); for (let i = 0; i < 16; i++) chNote(mx, my, c.rageRot + i * TAU / 16, 70, { av: 0.4, avT: 1.4 }); sfx.hymn(4); };
}
// the cantor alone: a turning spiral of notes, wave rings on the beat, and a rippling wall now and then
function chScream(e, dt) {
  e.conduct = 0.6 + 0.4 * Math.sin(e.t * 8);
  const [mx, my] = chCantorMouth(e);
  e.shotT -= dt;
  if (e.shotT <= 0) { e.shotT = 0.16; e.spin += 0.47; for (const s of [0, Math.PI]) chNote(mx, my, e.spin + s, 82, { wv: 0.8, wf: 3 }); }
  if (onBeat(e)) {
    const n = e.beatN;
    if (n % 4 === 0) { choirWave(mx, my, 14, n * 0.37); sfx.hymn(n); }
    else if (n % 8 === 6) choirWall(mx, my + 10, 120, 10);
  }
}
function drawChoirV37(e) {
  if (!artOk('st_ch_riser')) { fallbackBlob(e.x, e.y, 40, '#6a2a3a'); return; }
  const K = CH_K, pulse = beatPulse, hot = e.scream ? 0.8 + 0.2 * Math.sin(t * 20) : 0.35 + 0.35 * pulse + 0.4 * e.conduct;
  ctx.globalCompositeOperation = 'lighter';
  if (PIX) pxGlow(e.x, e.y + 10, 130 + 20 * hot, 'rgba(255,90,170,' + (0.1 + 0.12 * hot).toFixed(2) + ')');
  ctx.globalCompositeOperation = 'source-over';
  scaledAt(e.x, e.y, K * (1 + 0.012 * pulse), () => sg('st_ch_riser', e.x, e.y, 1, 0, hot));
  // the singers, back row first so the front row stands over it
  const singers = enemies.filter(o => o.parent === e && !o.dead && o.type === 'chsinger').sort((a, b) => a.i - b.i);
  for (const h of singers) {
    const d = CH_ROWS[h.i], open = h.sing > 0.3 || e.conduct > 0.6;
    scaledAt(h.x, h.y, K * (1 + 0.06 * h.sing), () => spr('st_ch_head_' + d.kind + (open ? '_o' : ''), h.x, h.y, 1, Math.sin(h.t * 1.4 + h.i) * 0.06 + 0.0001));
    if (open) glowDot(h.x, h.y + CH_MOUTH, 5 + 4 * Math.max(h.sing, e.conduct * 0.6), 'rgba(255,120,200,0.55)');
  }
  // the cantor at the front, its mouth gaping while it leads or screams
  const cx = e.x, cy = e.y + CH_CANTOR, open = e.conduct > 0.4 || e.scream;
  scaledAt(cx, cy, K * (1 + 0.04 * e.conduct), () => sg(open ? 'st_ch_cantor_o' : 'st_ch_cantor', cx, cy - 2 * e.conduct, 1, Math.sin(e.t * 1.1) * 0.03 + 0.0001, 0.3 + 0.7 * hot));
  if (open) glowDot(cx, cy + 5, 10 + 5 * e.conduct + (e.scream ? 3 * Math.sin(t * 18) : 0), 'rgba(255,110,190,0.6)');
}
