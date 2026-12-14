// ---------- bio Stage 2 sounds (Dec 13, the bio sound pass; used only by the bio code) ----------
// Hard and visceral, never cartoony (Nov 30 rule): metal that rings, bone that snaps, flesh that tears.
// Built from the same voices as the rest (sv oscillator, sn noise, crackle) so they sit on the same bus and room.
const bioSfx = {
  // one coin arriving at the ship: a small struck metal (two inharmonic partials) and a tick of grit.
  // n counts the coins of this cancel, so a long stream climbs a little in pitch as it pours in
  coin(n) {
    if (!gate('bcoin', 34)) return;
    const f = midi(88 + Math.min(10, (n | 0) >> 3)) * (0.985 + Math.random() * 0.03);
    sv('sine', f, 0, 0.08, 0.075, { verb: 0.2 });          // Dec 13: ~3x louder (Pat could hardly hear them)
    sv('sine', f * 2.76, 0, 0.04, 0.035);
    sv('triangle', f * 0.5, 0, 0.05, 0.03);                // a lower body so it carries on phone speakers
    sn(0.01, 0.07, 'highpass', 6000, 0);
  },
  // the flash turning the board to gold: a bright metal shimmer that rises over the white flash, scaled by how much turned
  cancel(n) {
    if (!gate('bcancel', 300)) return;
    const k = Math.min(1, (n || 0) / 120), m = 6 + Math.round(k * 8);
    sn(0.35 + 0.2 * k, 0.12 + 0.1 * k, 'highpass', 2500, 9000, { attack: 0.05, verb: 0.6 });
    for (let i = 0; i < m; i++) {
      const f = midi(84 + [0, 3, 7, 10, 12, 15, 19, 22][i % 8] + 12 * Math.floor(i / 8));
      sv('sine', f, 0, 0.22, 0.05 + 0.03 * k, { delay: 0.05 + i * 0.03, verb: 0.5 });
      sv('sine', f * 2.76, 0, 0.08, 0.02, { delay: 0.05 + i * 0.03 });
    }
  },
  // a star medal caught: the chain note (sfx.bud) over a struck medal, duller bronze, brighter longer gold
  medal(tier, lv) {
    sfx.bud(lv);   // the chain note always climbs
    if (!gate('bmedal', 40)) return;   // Dec 13 overnight: the struck ring is gated — a medal stream or the end-of-stage home pull catches many in a few frames and the rings stacked, worse since the volume pass
    const f = [1320, 1760, 2350][tier | 0] * (0.98 + Math.random() * 0.04), ring = [0.14, 0.22, 0.36][tier | 0];
    sv('sine', f, 0, ring, 0.1, { verb: 0.35 });          // Dec 13: ~3x louder and longer (Pat could hardly hear them)
    sv('sine', f * 2.4, 0, ring * 0.6, 0.04);
    sv('triangle', f * 0.5, 0, ring * 0.7, 0.05, { verb: 0.3 });
    sn(0.015, 0.14, 'bandpass', 5200, 0, { q: 2 });
  },
  // a bone plate snapping off (Ossuary parts): a dry crack, a hollow knock, a short creak of the socket
  snap(big) {
    if (!gate('bsnap', 60)) return;
    const k = big ? 1 : 0.6;
    sn(0.012, 0.32 * k, 'highpass', 3500, 0);
    sn(0.06, 0.2 * k, 'bandpass', 2800, 1200, { q: 4 });
    crackle(big ? 7 : 4, 0.06, 0.12 * k);
    sv('sine', 210, 70, 0.14, 0.3 * k, { dirt: true });
    sv('sawtooth', 150, 96, 0.28, 0.05 * k, { lp: 700, q: 9, delay: 0.04, verb: 0.3 });
  },
  // the Warden's arm tearing off: a wet rip that drags down, gristle crackling through it, and a low groan under
  tear() {
    if (!gate('btear', 400)) return;
    sn(0.42, 0.34, 'bandpass', 1400, 160, { q: 2.2, attack: 0.01, brown: true, dirt: true });
    sn(0.3, 0.12, 'bandpass', 3200, 700, { q: 3, delay: 0.03 });
    crackle(9, 0.38, 0.16);
    sv('sawtooth', 96, 38, 0.7, 0.12, { lp: 420, lp1: 120, q: 6, verb: 0.5 });
    sv('sine', 70, 32, 0.5, 0.35, { dirt: true, delay: 0.05 });
  },
  // a huge bone part shearing off the dying Ossuary: a long groan of stressed bone ending in a crack
  // Dec 13: pitched up into the range phone speakers play (the old 31-62 Hz groan was inaudible there) and louder
  shear() {
    if (!gate('bshear', 250)) return;
    sv('sawtooth', 124, 62, 0.9, 0.22, { lp: 900, lp1: 300, q: 8, verb: 0.7 });
    sv('sawtooth', 125.4, 62.8, 0.9, 0.16, { lp: 900, lp1: 300, q: 8 });
    sn(0.5, 0.2, 'bandpass', 500, 1800, { q: 5, attack: 0.3 });
    this.snap(true);
  },
  // the Ossuary's death groan, at the start of its death: a long bending creak of the whole bone hull, low but
  // with its body in the 100-700 Hz range so it carries over the blasts and on small speakers
  groan() {
    if (!gate('bgroan', 2500)) return;
    sv('sawtooth', 150, 58, 2.6, 0.26, { lp: 1100, lp1: 260, q: 10, attack: 0.25, verb: 0.8 });
    sv('sawtooth', 151.8, 57, 2.6, 0.18, { lp: 1100, lp1: 260, q: 10, attack: 0.25 });
    sv('square', 75, 30, 2.4, 0.12, { lp: 400, q: 4, attack: 0.3, dirt: true });
    sn(2.2, 0.16, 'bandpass', 700, 260, { q: 7, attack: 0.4, verb: 0.6 });
    crackle(12, 1.6, 0.14);
  },
};
