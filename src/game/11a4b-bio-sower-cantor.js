// ---------- Stage 2 bio-armour: the Sower and the Cantor (Dec 14 prototype) ----------
// Two new heavies from the overnight design, Zeiram language made our own (face-cores on heavies and up, no ribs):
//   the Sower: a wide low carrier that S-weaves across the upper screen, banking into each turn so the bank
//     telegraphs where its two pink rice lines will bend. The lines pour from its flank hoppers with a clear
//     corridor between them; ride a lane to graze, and every ~4 s its centre keel spits one red dart straight
//     down the corridor middle, forcing you off the centre line. Killed, the hoppers spill a short rice pair
//     and medals (no ring). Art: Pat's Gemini Sower (bio_sower), wine wing membranes, amber orb glow, fringe flutter layer.
//   the Cantor: a tall narrow choir machine that holds upper-mid, swaying and banking into the sway. It releases
//     a chord of 5-7 pink seeds in a shallow arc; they hang ~1.2 s pulsing (the pulse quickens for the last
//     0.3 s) and then accelerate down together. Every third chord the centre seed is a red dart that does not
//     hang. Support only: it never shields boss parts; a pair alternates chords with chordOff 0 / 1.3. Killed,
//     its chambers spill slow seeds. Art: Pat's Gemini Cantor (bio_cantor), amber orb glow, fringe flutter layer.
// Colour rules hold: pink rice/seeds graft on a graze and kill on core contact, red darts never graft and crack
// a plate. Both are regular heavies, not bosses: quiet bigBlast, no boss shake.
// Calling them (for the stage timeline):
//   bioSowerCarrier(x, { ty, hold, hp, dir })   (not bioSower: that is the Stage 1 sower's bio draw in 18b)   bioCantor(x, { ty, hold, hp, dir, chordOff })

// placeholder face-core emblem (heavies and up) until their own Gemini art exists: a pale bone mask with dark
// eye slits round a wine core that beats. Drawn in whole pixels over the borrowed sprite.
function bioFaceCore(x, y, s, ph) {
  const beat = 0.75 + 0.25 * Math.sin(ph * 5);
  glowDot(x, y, 13 * s * beat, 'rgba(255,60,80,' + (0.30 * beat).toFixed(3) + ')');
  ctx.save();
  ctx.fillStyle = '#e9e0cf';   // the mask: a stepped oval, wider at the brow, narrowing to the chin
  ctx.fillRect(x - 7 * s, y - 9 * s, 14 * s, 4 * s);
  ctx.fillRect(x - 8 * s, y - 5 * s, 16 * s, 7 * s);
  ctx.fillRect(x - 6 * s, y + 2 * s, 12 * s, 5 * s);
  ctx.fillRect(x - 3 * s, y + 7 * s, 6 * s, 3 * s);
  ctx.fillStyle = '#1a0406';   // eye slits, angled down toward the core
  ctx.fillRect(x - 6 * s, y - 4 * s, 4 * s, 2 * s);
  ctx.fillRect(x + 2 * s, y - 4 * s, 4 * s, 2 * s);
  ctx.fillRect(x - 3 * s, y - 2 * s, 2 * s, 2 * s);
  ctx.fillRect(x + 1 * s, y - 2 * s, 2 * s, 2 * s);
  ctx.fillStyle = '#8f1d2c';   // the core in its socket
  ctx.fillRect(x - 2 * s, y + 1 * s, 4 * s, 5 * s);
  ctx.fillStyle = '#ff5d6c';
  ctx.fillRect(x - 1 * s, y + 2 * s, 2 * s, Math.max(1, Math.round(3 * s * beat)));
  ctx.restore();
}

// ---------- the Sower ----------
const SOWER_HOPPERS = [[40, 102], [128, 102]];   // flank hoppers in bio_sower, 88 apart: the corridor between the lines
const SOWER_ORBS = [[49, 68], [119, 68], [84, 156]];   // amber orbs: shoulder lenses + bow face-core
function bioSowerCarrier(x, o) {
  o = o || {}; x = spreadX(x, 120);   // its weave reaches ~72 either side of x0
  const dir = o.dir || 1;
  const e = spawn({ type: 'biosower', bio: true, big: true, x, x0: x, y: -90, ty: o.ty || 108, hp: o.hp || 85, score: 4000, buds: 6, hold: o.hold || 11,
    em: {}, tt: 0, dir, vx: 0,
    update(e, dt) {
      e.t += dt;
      // slow S-weave: x0 + dir*72*sin(0.45 t), so sideways speed peaks at ~32 through the middle and the bank
      // (level at each turn, full through the crossing) reads ahead of where the rice lines bend
      e.bk = bioBankIdx(e, e.t > e.hold ? 0 : e.dir * 32.4 * Math.cos(0.45 * e.t), 0.04, 3, dt);
      if (e.t > e.hold) { e.y -= Math.min(300, (e.t - e.hold) * 260) * dt; if (e.y < -120) e.gone = true; return; }
      e.y += Math.min(320 * dt, (e.ty - e.y) * Math.min(1, dt * 3));
      e.x = e.x0 + e.dir * 72 * Math.sin(0.45 * e.t);
      if (e.y < e.ty - 20) return;
      e.tt += dt;
      bioEvery(e, 'rice', 0.18, 0.3, () => {   // two parallel pink rice lines straight down from the hoppers
        for (const [u, v] of SOWER_HOPPERS) { const [bx, by] = bioAt(e, 'bio_sower', u, v); eshotX(bx, by, Math.PI / 2, 112, { look: 1 }); }
      });
      if (thornsOn()) bioEvery(e, 'dart', 4.0, 1.6, () => {   // the keel dart down the corridor middle
        const [bx, by] = bioAt(e, 'bio_sower', 84, 182); eshotX(bx, by, Math.PI / 2, 225, null, true);
      });
    },
    draw(e) {
      const rot = (e.bk || 0) * 0.045, sway = Math.sin(e.t * 6.3) * 2.2 - (e.bk || 0) * 1.6;
      spr('bio_sower', e.x, e.y, 1, rot);
      spr('bio_sower_fringe', e.x + sway, e.y - 1 + Math.sin(e.t * 8.1) * 1.2, 1, rot + Math.sin(e.t * 5.2) * 0.02);
      for (const [u, v] of SOWER_ORBS) { const [ox, oy] = bioAt(e, 'bio_sower', u, v), pu = 0.65 + 0.35 * Math.sin(e.t * 4.4 + u);
        glowDot(ox, oy, 10 * pu, 'rgba(255,170,40,' + (0.35 * pu).toFixed(3) + ')'); }
      // the keel glows red for half a second before the dart, so the lane switch is a read, not a surprise
      if (thornsOn() && e.tt > 0.6 && e.t <= e.hold) {
        const d = (e.tt - 1.6) % 4.0;
        if (d > 3.5) { const [bx, by] = bioAt(e, 'bio_sower', 84, 182), k2 = (d - 3.5) / 0.5; glowDot(bx, by, 6 + 10 * k2, 'rgba(255,45,70,' + (0.35 + 0.5 * k2).toFixed(3) + ')'); }
      } },
    onDeath(e) {   // the hoppers spill a short rice pair and its medals; no ring
      bigBlast(e.x, e.y, 55, 6, true);   // a heavy, not a boss: no boss shake
      for (const [u, v] of SOWER_HOPPERS) { const [bx, by] = bioAt(e, 'bio_sower', u, v);
        for (let i = 0; i < 5; i++) later(i * 0.07, () => eshotX(bx, by, Math.PI / 2, 92, { look: 1 })); }
    } });
  e.boxes = [[0, -24, 46], [-54, 6, 20], [54, 6, 20], [0, 56, 24]];
  return e;
}

// ---------- the Cantor ----------
const CANTOR_CHAMBERS = [[59, 69], [59, 112], [59, 156]];   // seed chambers down the spine
const CANTOR_ORBS = [[42, 57], [76, 57]];   // amber orbs flanking the top chamber
function bioCantor(x, o) {
  o = o || {}; x = spreadX(x, 125);   // its sway plus the chord arc reach ~122 either side
  const dir = o.dir || 1;
  const e = spawn({ type: 'biocantor', bio: true, big: true, x, x0: x, y: -120, ty: o.ty || 150, hp: o.hp || 70, score: 3000, buds: 5, hold: o.hold || 10,
    em: {}, tt: 0, dir, vx: 0, chords: 0, chordOff: o.chordOff || 0,
    update(e, dt) {
      e.t += dt;
      e.bk = bioBankIdx(e, e.t > e.hold ? 0 : e.dir * 22 * Math.cos(0.5 * e.t), 0.10, 3, dt);   // banks into the sway, analytic like the laser carrier
      if (e.t > e.hold) { e.y -= Math.min(460, (e.t - e.hold) * 520) * dt; if (e.y < -160) e.gone = true; return; }
      e.y += Math.min(480 * dt, (e.ty - e.y) * Math.min(1, dt * 4.5));
      e.x = e.x0 + e.dir * 44 * Math.sin(0.5 * e.t);
      if (e.y < e.ty - 20) return;
      e.tt += dt;
      bioEvery(e, 'chord', 2.6, 0.8 + e.chordOff, () => {
        const idx = e.chords++, n = idx % 2 ? 7 : 5, mid = (n - 1) / 2, redCentre = (idx + 1) % 3 === 0 && thornsOn();
        for (let j = 0; j < n; j++) {
          const dx = (j - mid) * 26, dy = 58 + 14 * (1 - Math.pow(dx / (mid * 26 || 1), 2));   // shallow arc, centre lowest
          if (j === mid && redCentre) eshotX(e.x + dx, e.y + dy, Math.PI / 2, 225, null, true);   // the red centre does not hang
          else { const b = eshotX(e.x + dx, e.y + dy, Math.PI / 2, 18, { look: 0, acc: -15, minS: 5, maxS: 420, goT: 1.2, goA: Math.PI / 2, goAcc: 170, goMax: 150 });
            if (b) b.chord = e; }   // tagged so draw() can pulse the hanging seeds (effects stay under the bullets)
        }
        tone(392 + (idx % 3) * 98, 0.35, 'sine', 0.03, 0);   // a soft chord tone, rising through the three-chord cycle
      });
    },
    draw(e) {
      const rot = (e.bk || 0) * 0.04, sway = Math.sin(e.t * 5.6 + 1.7) * 2.4 - (e.bk || 0) * 1.8;
      spr('bio_cantor', e.x, e.y, 1, rot);
      spr('bio_cantor_fringe', e.x + sway, e.y - 1 + Math.sin(e.t * 7.4) * 1.3, 1, rot + Math.sin(e.t * 4.6) * 0.02);
      for (const [u, v] of CANTOR_ORBS) { const [ox, oy] = bioAt(e, 'bio_cantor', u, v), pu = 0.65 + 0.35 * Math.sin(e.t * 5 + u);
        glowDot(ox, oy, 11 * pu, 'rgba(255,170,40,' + (0.4 * pu).toFixed(3) + ')'); }
      // the chambers light the arc slots for a beat before the chord lands (red where the dart will be)
      if (e.t <= e.hold && e.y >= e.ty - 20) {
        const ph = (e.tt - (0.8 + e.chordOff)) % 2.6;
        if (ph > 2.15 || e.tt < 0.8 + e.chordOff) {
          const k2 = e.tt < 0.8 + e.chordOff ? Math.max(0, 1 - (0.8 + e.chordOff - e.tt) / 0.45) : (ph - 2.15) / 0.45;
          if (k2 > 0) {
            const idx = e.chords, n = idx % 2 ? 7 : 5, mid = (n - 1) / 2, redCentre = (idx + 1) % 3 === 0 && thornsOn();
            for (let j = 0; j < n; j++) {
              const dx = (j - mid) * 26, dy = 58 + 14 * (1 - Math.pow(dx / (mid * 26 || 1), 2));
              glowDot(e.x + dx, e.y + dy, 5 + 7 * k2, (j === mid && redCentre ? 'rgba(255,45,70,' : 'rgba(255,120,200,') + (0.18 + 0.4 * k2).toFixed(3) + ')');
            }
          }
        }
      }
      // hanging seeds pulse, quickening for the last 0.3 s before they fall together
      for (const b of eBullets) {
        if (b.chord !== e || b.age >= 1.25) continue;
        const ph = b.age < 0.9 ? b.age * 7 : 6.3 + (b.age - 0.9) * 18, pu = 0.5 + 0.5 * Math.sin(ph);
        glowDot(b.x, b.y, 9 + 4 * pu, 'rgba(255,120,200,' + (0.16 + 0.30 * pu).toFixed(3) + ')');
      } },
    onDeath(e) {   // the chambers spill slow seeds in two short fans; no ring
      bigBlast(e.x, e.y, 45, 6, true);   // a heavy, not a boss: no boss shake
      for (const [u, v] of CANTOR_CHAMBERS) { const [bx, by] = bioAt(e, 'bio_cantor', u, v);
        for (const w of [-0.3, 0.3]) eshotX(bx, by, Math.PI / 2 + w, 58, { look: 0 }); }
      for (const w of [-0.18, 0, 0.18]) eshotX(e.x, e.y + 58, Math.PI / 2 + w, 52, { look: 0 });
    } });
  e.boxes = [[0, -74, 25], [0, -12, 27], [0, 44, 23], [0, 90, 15]];
  return e;
}
