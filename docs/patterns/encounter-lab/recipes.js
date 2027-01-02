// What each library pattern really fires (Claude, for Muse's composer.js). One recipe per pattern in docs/patterns, built from its own
// geometry: who flies where, which stroke is ink (pink) and which is the price (blue on screen, "red" in the data). Output is plain
// graft.encounter v1. Times are seconds into the segment, x and y are art pixels on the 360x640 field, 90 degrees is straight down.
(function (root) {
  "use strict";
  const r3 = v => Math.round(v * 1000) / 1000;
  const INK = { seed: { ammo: "seed", compatibility: "pink", look: 0 }, rice: { ammo: "rice", compatibility: "pink", look: 1 },
    orb: { ammo: "orb", compatibility: "pink", look: 2 }, thorn: { ammo: "thorn", compatibility: "red", look: 3 } };

  // The ship that leads a fight (composer.js gives each of the three another one). Recipes place guns for the widest, the Gunship;
  // k pulls them in to the lead's own width, y is where its mouth is.
  const LEADS = { gunship: { k: 1, y: 0, out: 75 }, shell: { k: 0.72, y: 34, out: 80 }, lancer: { k: 0.35, y: 66, out: 50 } };
  const OUT = { loop: 30, diver: 30, pod: 30, spear: 50, lancer: 50, shell: 80, gunship: 75 };      // how far past the sliding view each is gone

  // the pen a recipe draws with
  function pen(b, gid, s, D) {
    const members = [], emitters = [], last = D - 0.7, lead = b.lead || "gunship", leads = new Set();
    const T = Math.max(1, Math.min(6, b.tier)), haste = (1.28 - 0.56 * b.pressure) * [1.15, 1.05, 0.95, 0.86, 0.76, 0.68][T - 1] / (b.dense || 1);              // pressure 0..1: how close together the volleys come
    const more = [0.8, 0.95, 1.1, 1.3, 1.5, 1.7][T - 1] * (b.dense || 1);   // dense: composer.js evens out light and heavy patterns                   // tier 1..6: how many bullets a shape has
    const price = [0.7, 0.85, 1.1, 1.5, 1.9, 2.3][T - 1];   // and how much blue there is to pay with
    const quick = 0.84 + 0.045 * T;                      // and how fast they fly; many and slow, so it climbs gently
    const p = { D, tier: b.tier,
      n: v => Math.max(1, Math.round(v * more)), v: v => Math.round(v * quick),
      ship(id, kind, hp, pts) {
        let was = -1;
        pts = pts.filter(q => q[0] > was + 0.05 && ((was = q[0]), true));      // in a short segment two stops can fall together: keep the first
        // the view slides up to 90 px to either side with the player, so "off screen" at the sides is further out than it looks
        const out = 90 + (OUT[kind] || 30);
        pts = pts.map((q, i) => i && i < pts.length - 1 ? q : q[1] < 0 ? [q[0], Math.min(q[1], -out)].concat(q.slice(2)) : q[1] > 360 ? [q[0], Math.max(q[1], 360 + out)].concat(q.slice(2)) : q);
        members.push({ id, kind, hp: Math.round(hp), path: { waypoints: pts.map(q => Object.assign({ t: r3(q[0]), x: Math.round(q[1]), y: Math.round(q[2]) }, q[3] ? { ease: q[3] } : {})) } });
        return id; },
      // the fight's lead ship on a path of its own; composer.js joins its pieces, so it stays from its first segment to the end
      lead(id, hp, pts) { leads.add(id); p.ship(id, lead, hp, pts); members[members.length - 1].lead = true; return id; },
      // it can be worn down but not killed before this share of the segment, when the picture needs it there
      keep(id, k) { members.find(m => m.id === id).lives_s = r3(D * k); },
      // one big ship: comes in over 1.3 s, goes where it is told, leaves at the end
      heavy(id, pts) {
        const a = pts[0], z = pts[pts.length - 1];
        const from = a[1] < 100 ? [-90, a[2]] : a[1] > 260 ? [450, a[2]] : [a[1], -90];
        const to = z[1] < 100 ? [-90, z[2]] : z[1] > 260 ? [450, z[2]] : [z[1], -90];
        return p.lead(id, 30 * D, [[0, from[0], from[1]], [1.3, a[1], a[2], "smooth"]].concat(pts.slice(1).map(q => [q[0], q[1], q[2], "smooth"]))
          .concat([[D - 0.9, z[1], z[2]], [D, to[0], to[1], "smooth"]])); },
      // small ships in single file along one path; returns their ids and when each is at a point of it
      file(id, n, at, gap, secs, pts, hp) {
        const ids = [];
        for (let i = 0; i < n; i++) ids.push(p.ship(id + i, "loop", hp || 7, pts.map((q, j) => [at + i * gap + secs * j / (pts.length - 1), q[0], q[1]])));
        return ids.map((m, i) => ({ id: m, t: u => at + i * gap + secs * u })); },
      gun(who, o) {
        const end = Math.min(o.to == null ? last : o.to, last), from = o.at || 0;
        if (end - from < 0.02) return;      // a short segment leaves no time for this one
        const ink = o.ink || "seed", blue = ink === "thorn";
        // graft 0..1: how much of the price stays. Ink never thins out with it.
        const every = Math.max(0.07, (o.every || 1) * haste * (blue ? (0.75 + 0.7 * b.graft) / price : 1));
        const q = { type: o.type || "fan", count: o.n || 1, angle_deg: r3(o.deg == null ? 90 : o.deg), speed: o.v, sequence: [INK[ink]] };
        if (o.wide) q.spread_deg = r3(o.wide);
        if (o.turn) q.angle_step_deg = r3(o.turn * (o.keep ? 1 : every / (o.every || 1)));
        if (o.trail) q.speed_step = r3(o.trail);
        const e = { id: gid + "-g" + emitters.length, source: { group: gid, member: who }, start_s: r3(s + from), end_s: r3(s + end), period_s: r3(every), stop_on_source_death: true, pattern: q };
        const L = leads.has(who) ? LEADS[lead] : { k: 1, y: 0 }, ox = Math.round((o.x || 0) * L.k), oy = (o.y || 0) + L.y;
        if (ox || oy) e.offset = { x: ox, y: oy };
        emitters.push(e); },
      // a gun that swings side to side: `a` degrees each way, `t` seconds there and back; door: the share of each sweep it holds its fire,
      // so a blue stream that reaches the corners always leaves a way out
      swing(who, o) {
        const half = o.t / 2, every = o.every * haste, steps = Math.max(1, Math.round(half / every));
        for (let k = 0, at = o.at || 0; at < Math.min(o.to == null ? last : o.to, last) - 0.05; k++, at += half) {
          const d = k % 2 ? -1 : 1;
          p.gun(who, Object.assign({}, o, { at, to: Math.min(at + half * (1 - (o.door || 0)) - every * 0.5, o.to == null ? last : o.to), deg: (o.deg == null ? 90 : o.deg) - d * o.a, turn: d * 2 * o.a / steps, keep: 1 }));
        } },
      done: () => ({ members, emitters }) };
    return p;
  }

  const every = (from, to, step, f) => { for (let t = from, k = 0; t < to; t += step, k++) f(t, k); };

  const RECIPES = {
    // --- teach: one idea, lots of room
    "ribbon-lesson"(p) {                                   // two slow ribbons trail behind two small ships
      const path = d => [[180 - d * 200, 92], [180 + d * 88, 84], [180 - d * 88, 112], [180 + d * 88, 84], [180 - d * 200, 96]];
      [[1, 0], [-1, p.D * 0.34]].forEach(([d, at], i) => p.file("ribbon" + i, 2, at, 0.5, p.D * 0.62, path(d), 16).forEach((m, k) =>
        p.gun(m.id, { at: at + 0.8 + k * 0.5, every: 0.17, v: p.v(92) })));
      const l = p.ship("lancer", "lancer", 40, [[0, 50, -120], [1.6, 50, 104, "smooth"], [p.D - 1, 50, 104], [p.D, 50, -120, "smooth"]]);
      p.gun(l, { y: 80, at: 2.4, every: 3.2, type: "aimed", ink: "thorn", v: p.v(105) });
    },
    "crosscurrent-school"(p) {                             // schools cross in an X, each fish leaves a short stroke at the crossing
      const arc = d => [[180 - d * 205, 76], [180 - d * 78, 150], [180 + d * 40, 214], [180 + d * 205, 320]];
      every(0.1, p.D - 3.4, p.D * 0.27, (t, k) => [1, -1].forEach((d, j) => { if (k === 0 && j) return;
        p.file("school" + k + (j ? "b" : "a"), 5, t, 0.3, 3.4, arc(d)).forEach((m, i) => { const at = m.t(0.34);
          p.gun(m.id, { at, to: at + 1.0, every: 0.24, type: "stream", n: p.n(3), trail: 7, v: p.v(84), deg: 90 + d * 8 }); 
          if (!i) p.gun(m.id, { at: at + 0.3, to: at + 0.35, every: 1, type: "aimed", ink: "thorn", v: p.v(105) }); }); }));
    },
    "harbour-bell"(p) {                                    // a bell: slow rings with a door, then quiet, then the next
      const h = p.heavy("bell", [[0, 180, 112], [p.D * 0.5, 180, 128]]);
      every(1.7, p.D - 1, 2.3, (t, k) => { p.gun(h, { at: t, to: t + 0.5, every: 0.22, n: p.n(20), wide: 318, deg: 270 + (k % 2 ? 24 : -24), v: p.v(78), ink: k % 2 ? "orb" : "seed" });
        p.gun(h, { at: t + 1.1, to: t + 1.15, every: 1, n: 2, wide: 60, ink: "thorn", v: p.v(96) }); });
    },
    // --- harvest: a great deal of ink
    "growing-armour"(p) {                                  // three files, each thicker, feed a heavy that opens a fan
      const t3 = p.D * 0.56;
      [[6, 0, 1], [8, p.D * 0.2, -1]].forEach(([n, at, d], k) => p.file("arc" + k, n, at, 0.2, 3.2, [[180 - d * 205, -20], [180 - d * 100, 130], [180 - d * 24, 214], [180 - d * 110, 320], [180 - d * 210, 390]]).forEach(m =>
        p.gun(m.id, { at: m.t(0.22), to: m.t(0.62), every: 0.34, v: p.v(88), deg: 90 - d * 10 })));
      const h = p.lead("heavy", 16 * p.D, [[t3 - 1.3, 180, -90], [t3, 180, 112, "smooth"], [p.D - 2, 204, 112, "smooth"], [p.D - 0.8, 180, 112], [p.D, 180, -90]]);
      p.gun(h, { at: t3, every: 0.34, n: p.n(8), wide: 74, v: p.v(104), turn: 0 });
      [-1, 1].forEach(d => p.gun(h, { at: t3 + 0.5, every: 0.62, x: d * 46, y: 16, deg: 90 - d * 17, ink: "thorn", v: p.v(120) }));
    },
    "slow-bloom-ledger"(p) {                               // two arms bloom slowly, then the bill: five straight darts
      const h = p.heavy("core", [[0, 180, 140], [p.D * 0.3, 205, 155], [p.D * 0.6, 155, 178]]), peak = p.D * 0.66;
      [0, 180].forEach(a => p.gun(h, { at: 1.5, to: peak + 0.6, every: 0.11, type: "spiral", n: 2, wide: 90, deg: a, turn: 13, v: p.v(74) }));
      p.gun(h, { at: peak, to: peak + 1.3, every: 0.5, type: "aimed", n: 5, wide: 15, ink: "thorn", v: p.v(128) });
      p.gun(h, { at: 3.2, to: peak, every: 1.7, type: "ring", n: p.n(12), ink: "orb", v: p.v(58), turn: 15 });
    },
    "point-blank-tithe"(p) {                               // the rich seat is right under the big one; blue rails fence the way back
      const h = p.heavy("tithe", [[0, 180, 130], [p.D * 0.22, 180, 190], [p.D * 0.42, 130, 196], [p.D * 0.62, 230, 196], [p.D * 0.8, 180, 180]]);
      p.gun(h, { at: 1.6, every: 0.27, n: p.n(9), wide: 92, v: p.v(104) });
      p.gun(h, { at: 2.2, every: 1.5, type: "ring", n: p.n(18), ink: "orb", v: p.v(62), turn: 10 });
      [[40, -1], [320, 1]].forEach(([x, d], i) => { const f = p.ship("fence" + i, "lancer", 50, [[0, x, -120], [1.1, x, 92, "smooth"], [p.D * 0.5, x, 112, "smooth"], [p.D - 1, x, 88, "smooth"], [p.D, x, -120, "smooth"]]);
        p.gun(f, { y: 84, at: 1.6, every: 0.42, type: "stream", n: 2, trail: 10, ink: "thorn", v: p.v(126) }); });
    },
    // --- evasion: keep moving, always a way through
    "restream-meadow"(p) {                                 // a wall streams after you one way, then the other; rings from the corners
      [[1, 0.1], [-1, p.D * 0.27], [1, p.D * 0.52], [-1, p.D * 0.75]].forEach(([d, at], k) => p.file("sweep" + k, 6, at, 0.28, 2.9, [[180 - d * 205, 66], [180 - d * 60, 138], [180 + d * 70, 190], [180 + d * 205, 290]]).forEach(m =>
        p.gun(m.id, { at: m.t(0.14), to: m.t(0.72), every: 0.3, type: "aimed", v: p.v(112), ink: "rice" })));
      [[38, -1], [322, 1]].forEach(([x, d], i) => { const t = p.ship("corner" + i, "spear", 46, [[0, x, -100], [0.9, x, 108, "smooth"], [p.D - 1, x, 116], [p.D, 180 + d * 220, 150, "smooth"]]);
        p.gun(t, { y: 50, at: 1.5 + i * 1.5, every: 3.0, n: p.n(16), wide: 300, deg: 270 + d * 40, ink: "orb", v: p.v(80) });
        p.gun(t, { y: 50, at: 2.3 + i * 1.5, every: 3.0, n: 3, wide: 16, deg: 90 + d * 26, ink: "thorn", v: p.v(112) }); });
    },
    "spirit-ledger"(p) {                                   // columns that lean and lean back, darts count the beats between
      const h = p.heavy("ledger", [[0, 180, 104], [p.D * 0.5, 180, 124]]);
      [-2, -1, 0, 1, 2].forEach(i => p.swing(h, { at: 1.5, t: 3.4, a: 17, every: 0.16, deg: 90 - i * 21, x: i * 20, y: 8, v: p.v(98), ink: i % 2 ? "rice" : "seed" }));
      p.gun(h, { at: 2.6, every: 1.7, n: 4, wide: 100, ink: "thorn", v: p.v(122) });
    },
    // --- tactical: break something and the picture opens up
    "staggered-confession"(p) {                            // parts speak in turn, never more than two at once
      const h = p.heavy("hull", [[0, 180, 104], [p.D * 0.35, 166, 116], [p.D * 0.7, 194, 116]]), w = (p.D - 2.2) / 4;
      p.swing(h, { at: 1.5, to: 1.5 + w * 1.5, t: 2.2, a: 26, every: 0.11, y: 42, v: p.v(112) });
      p.gun(h, { at: 1.5 + w, to: 1.5 + w * 2.4, every: 0.5, n: p.n(8), wide: 84, x: -60, y: 20, deg: 72, v: p.v(96), ink: "rice" });
      p.gun(h, { at: 1.5 + w * 2, to: 1.5 + w * 3.4, every: 0.8, n: p.n(20), wide: 316, x: 60, y: 20, deg: 270, v: p.v(80), ink: "orb", turn: 9 });
      [-1, 1].forEach(d => p.gun(h, { at: 1.5 + w * 2.8, every: 0.16, x: d * 46, y: 10, ink: "thorn", v: p.v(140), deg: 90 - d * 4 }));
    },
    "two-colour-gate"(p) {                                 // curtains with a door that changes sides; one is all blue, one is half and half
      const beat = (p.D - 1.4) / 4, kinds = ["seed", "thorn", "seed", "mixed"];
      kinds.forEach((kind, k) => { const at = k * beat, left = k % 2 === 0, door = left ? 110 : 250;
        for (let i = 0; i < 9; i++) { const x = 28 + i * 38; if (Math.abs(x - door) < 34) continue;
          const m = p.ship("rank" + k + "x" + i, "loop", 12, [[at, x, -30], [at + 0.7, x, 96 + (i % 2) * 8, "smooth"], [at + beat * 0.72, x + (left ? -8 : 8), 104], [at + beat * 0.72 + 0.8, x < 180 ? -40 : 400, 60]]);
          const blue = kind === "thorn" || (kind === "mixed" && x > 180);
          p.gun(m, { at: at + 0.8, to: at + beat * 0.72, every: blue ? 0.36 : 0.2, type: "stream", n: blue ? 1 : 2, trail: 9, ink: blue ? "thorn" : "seed", v: p.v(blue ? 112 : 96) }); } });
    },
    "cathedral-of-parts"(p) {                              // a rose window of two rings turning against each other, buttresses either side
      const h = p.heavy("nave", [[0, 180, 118], [p.D * 0.5, 180, 138]]);
      [1, -1].forEach(d => p.gun(h, { at: 1.5, every: 0.66, type: "ring", n: p.n(16), turn: d * 7.5, v: p.v(d > 0 ? 82 : 66), ink: d > 0 ? "seed" : "orb" }));
      [[58, -1], [302, 1]].forEach(([x, d], i) => { const t = p.ship("buttress" + i, "spear", 60, [[0, x, -100], [1.2, x, 140, "smooth"], [p.D - 1, x, 158], [p.D, 180 + d * 220, 190, "smooth"]]);
        p.gun(t, { y: 50, at: 2.4 + i * 0.9, every: 1.8, type: "stream", n: 5, trail: 7, deg: 90 + d * 15, ink: "thorn", v: p.v(104) });
        p.swing(t, { y: 50, at: 1.8, t: 3, a: 24, every: 0.2, deg: 90 + d * 10, v: p.v(92), ink: "rice" }); });
    },
    "carrier-convoy"(p) {                                  // a long ship crosses and lays fans behind it; its escort closes like a pincer
      const h = p.lead("carrier", 26 * p.D, [[0, -100, 128], [1.4, 84, 130, "smooth"], [p.D * 0.5, 180, 136], [p.D - 1, 270, 130], [p.D, 460, 128]]);
      [-58, 46].forEach((x, i) => p.gun(h, { at: 1.6 + i * 0.5, every: 0.95, n: p.n(8), wide: 104, x, y: 14, v: p.v(88), ink: i ? "rice" : "seed" }));
      p.gun(h, { at: 2.0, every: 0.5, x: -84, y: 8, ink: "thorn", v: p.v(112), deg: 96 });
      [[1, 1.0], [-1, 1.4], [1, 3.0], [-1, 3.4]].forEach(([d, at], i) => { const x = 180 - d * 128;
        const m = p.ship("escort" + i, "loop", 24, [[at, 180 - d * 215, 90 + i * 14], [at + 1, x, 110 + i * 16, "smooth"], [p.D * 0.5, x, 130 + i * 14], [p.D * 0.64, 180 - d * 96, 236 + i * 8, "smooth"], [p.D - 1.6, 180 - d * 100, 236 + i * 8], [p.D - 0.4, 180 - d * 215, 200]]);
        p.gun(m, { at: at + 1.1, every: 0.8, type: "aimed", n: 4, wide: 30, v: p.v(92) }); });
    },
    // --- assault: pressure from more than one side
    "sidewinder-ambush"(p) {                               // two broadsides cross; the lane between them slides
      const half = p.D * 0.46;
      [[1, 54, 170, 0, p.D * 0.72], [-1, 306, 236, half * 0.8, p.D]].forEach(([d, x, y, at, out], i) => {
        const m = p.ship("heavy" + i, "gunship", 16 * p.D, [[at, 180 - d * 270, y], [at + 1.4, x, y, "smooth"], [at + (out - at) * 0.55, x, y - 40, "smooth"], [out - 1.2, x, y + 20, "smooth"], [out, 180 - d * 270, y]]);
        p.gun(m, { at: at + 1.7, to: out - 1.3, every: 0.62, n: p.n(8), wide: 66, deg: 90 - d * 38, x: d * 20, v: p.v(96), turn: d * 3 });
        p.gun(m, { at: at + 2, to: out - 1.3, every: 0.62, n: 1, deg: 90 - d * 1, x: d * 20, ink: "thorn", v: p.v(112) }); });
      [[1, 0.6], [-1, p.D * 0.5]].forEach(([d, at], k) => p.file("escort" + k, 6, at, 0.3, 3.0, [[180 - d * 205, 60], [180 - d * 50, 108], [180 + d * 80, 96], [180 + d * 205, 150]]).forEach(m =>
        p.gun(m.id, { at: m.t(0.2), to: m.t(0.75), every: 0.5, type: "aimed", ink: "rice", v: p.v(104) })));
    },
    "gate-of-mouths"(p) {                                  // four mouths open one after another, each breathes a thick wedge
      const h = p.heavy("gate", [[0, 180, 100], [p.D * 0.5, 180, 118]]), w = (p.D - 2.2) / 5;
      [-66, 66, -24, 24, 0].forEach((x, i) => { const at = 1.5 + i * w;
        p.gun(h, { at, to: at + w * 0.9, every: 0.13, n: p.n(4), wide: 34, x, y: 26, deg: 90 - x * 0.16, turn: x ? -Math.sign(x) * 2.4 : 0, v: p.v(104), ink: i % 2 ? "rice" : "seed" });
        p.gun(h, { at: at + w * 0.3, to: at + w * 0.9, every: 0.55, n: 2, wide: 62, x, y: 26, ink: "thorn", v: p.v(118) }); });
    },
    // --- pattern: one big drawing
    "suture-metronome"(p) {                                // two cannons stitch side to side together; the pocket swings between them
      const h = p.heavy("rival", [[0, 180, 100], [p.D * 0.4, 180, 120], [p.D * 0.75, 180, 96]]);
      [-1, 1].forEach(d => { [-1, 0, 1].forEach(i => p.swing(h, { at: 1.5, t: 2.6, a: 18, every: 0.15, x: d * 55, y: 14, deg: 90 - d * 4 + i * 14, v: p.v(112), ink: i ? "seed" : "rice" }));
        p.swing(h, { at: 1.5, t: 2.6, a: 18, every: 0.3, x: d * 55, y: 14, deg: 90 - d * 32, v: p.v(128), ink: "thorn", door: 0.4 }); });
    },
    "breathing-reliquary"(p) {                             // rings breathe in and out: slow ones caught up by quick ones
      const h = p.heavy("reliquary", [[0, 180, 124], [p.D * 0.5, 180, 150]]);
      every(1.5, p.D - 1.4, 1.5, (t, k) => [60, 78, 96].forEach((v, i) => p.gun(h, { at: t + i * 0.26, to: t + i * 0.26 + 0.05, every: 1, type: "ring", n: p.n(20), deg: k * 9 + (i % 2) * 9, v: p.v(v), ink: i === 1 ? "orb" : "seed" })));
      p.gun(h, { at: 2.6, every: 1.5, n: 4, wide: 84, ink: "thorn", v: p.v(116) });
    },
    "spiral-shepherd"(p) {                                 // two arms turn and turn back; small ships are herded round the big one
      const h = p.heavy("shepherd", [[0, 180, 118], [p.D * 0.3, 224, 122], [p.D * 0.65, 136, 122]]), mid = p.D * 0.5;
      [0, 180].forEach((a, i) => { p.gun(h, { at: 1.5, to: mid - 0.3, every: 0.09, type: "spiral", n: 1, deg: a, turn: 11, v: p.v(92) });
        p.gun(h, { at: mid + 0.5, every: 0.09, type: "spiral", n: 1, deg: a + 40, turn: -11, v: p.v(92), ink: i ? "rice" : "seed" }); });
      p.gun(h, { at: 1.8, to: mid - 0.3, every: 0.45, type: "spiral", n: 1, deg: 50, turn: 55, v: p.v(92), ink: "thorn" });
      [[1, 1], [-1, mid]].forEach(([d, at], k) => p.file("flock" + k, 5, at, 0.34, 3.6, [[180 - d * 205, 200], [180 - d * 100, 150], [180, 50], [180 + d * 100, 150], [180 + d * 205, 180]]).forEach(m =>
        p.gun(m.id, { at: m.t(0.25), to: m.t(0.85), every: 0.5, type: "aimed", n: 2, wide: 14, v: p.v(96) })));
    },
    "twin-mirrors"(p) {                                    // two hands draw the same curve, mirrored; the strokes cross in the middle
      [[1, 84], [-1, 276]].forEach(([d, x], i) => { const m = p.ship("mirror" + i, "shell", 130, [[0, 180 - d * 220, 90], [1.2, x, 110, "smooth"], [p.D * 0.35, x - d * 30, 150, "smooth"], [p.D * 0.65, x + d * 40, 120, "smooth"], [p.D - 1, x, 110, "smooth"], [p.D, 180 - d * 220, 90]]); p.keep(m, 0.7);
        p.swing(m, { y: 34, at: 1.5, t: 3.6, a: 44 * d, every: 0.1, deg: 90 - d * 18, v: p.v(94), type: "stream", n: 2, wide: 9 });
        p.gun(m, { y: 34, at: 2.4 + i * 0.8, every: 1.6, type: "ring", n: p.n(12), ink: "orb", v: p.v(64), turn: d * 11 });
        p.gun(m, { y: 34, at: 3, every: 1.6, type: "stream", n: 4, trail: 8, ink: "thorn", deg: 90 - d * 6, v: p.v(108) }); });
    },
    "spiral-abbess"(p) {                                   // a five-armed rose that changes its mind half way
      const h = p.heavy("abbess", [[0, 180, 130], [p.D * 0.5, 180, 158]]), mid = p.D * 0.5;
      p.gun(h, { at: 1.5, to: mid, every: 0.2, type: "ring", n: 5, turn: 9, v: p.v(84) });
      p.gun(h, { at: 1.6, to: mid, every: 0.2, type: "ring", n: 5, turn: -6, v: p.v(66), ink: "rice" });
      p.gun(h, { at: mid + 0.6, every: 0.2, type: "ring", n: 5, turn: -10, v: p.v(88) });
      p.gun(h, { at: mid + 0.7, every: 0.2, type: "ring", n: 5, turn: 5, v: p.v(64), ink: "orb" });
      p.gun(h, { at: 2.5, every: 1.3, type: "ring", n: 6, turn: 17, v: p.v(112), ink: "thorn" });
    },
    // --- release: it closes in, then lets go
    "squeeze-and-release"(p) {                             // two walls lean in until only a slit is left, then they stop and the field drifts open
      const shut = p.D * 0.76;
      [[1, 58, 130], [-1, 302, 150]].forEach(([d, x, y], i) => { const m = [0, 1, 2].map(k => p.ship("clump" + i + "n" + k, "loop", 40, [[i * 0.4, 180 - d * 230, y - 20 + k * 34], [1.2 + i * 0.4, x + d * (k === 1 ? 22 : 0), y - 30 + k * 30, "smooth"], [shut, x + d * 24 + d * (k === 1 ? 22 : 0), y + k * 30, "smooth"], [shut + 1.6, 180 - d * 230, 60 + k * 20, "smooth"]]));
        m.forEach((who, k) => p.gun(who, { at: 1.5 + i * 0.4 + k * 0.1, to: shut, every: 0.3, n: p.n(3), wide: 28, deg: 90 - d * (4 + k * 5), turn: -d * 0.5, v: p.v(92), ink: k === 1 ? "rice" : "seed" }));
        p.gun(m[1], { at: 2.4 + i * 0.9, to: shut, every: 1.5, type: "stream", n: 4, trail: 8, deg: 90 - d * 12, ink: "thorn", v: p.v(104) }); });
    }
  };

  function draw(id, b, gid, s, D) { const p = pen(b, gid, s, D); RECIPES[id](p); return p.done(); }
  const api = { RECIPES, draw };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  root.GraftRecipes = api;
})(typeof window !== "undefined" ? window : globalThis);
