// ---------- damage ----------
// Dec 16 material grammar (Pat): feedback-only classification. Armour/flesh/part already had chips, splash,
// flash and cracks; what was missing was routing. Nothing here changes damage numbers or existing sounds:
// the recorded hit always plays, material layers sit quietly under it. Flesh is explicit tags only —
// knot-art fin roots and the Admiral heart (crown in Act 3) — never "all bio enemies".
const FLESH_TYPES = new Set(['adm_root']);
function hitMaterial(e) {
  if (e.armor) return 'armor';
  if (e.flesh || FLESH_TYPES.has(e.type) || (e.type === 'crown' && e.stage === 3)) return 'flesh';
  if (e.part || e.bigPart) return 'part';
  return 'normal';
}
// sustained-fire pitch ladder (Pat Dec 16): a quiet tick climbs a semitone per hit on the same sturdy
// target, capped +7, resetting on target switch or a >0.6 s gap. Volume stays under the graze/graft ladders.
let hitLadderE = null, hitLadderN = 0, hitLadderT = -9;
function hitLadder(e) {
  if (!(e.part || e.bigPart || e.boss || e.armor || (e.maxhp || 0) >= 30)) return;
  if (e !== hitLadderE || t - hitLadderT > 0.6) { hitLadderE = e; hitLadderN = 0; }
  hitLadderT = t;
  sfx.hitTick(e.x, Math.min(hitLadderN, 7));
  hitLadderN++;
}
// threshold beat: one chip burst + crack at 75/50/25% for generic parts/armour only. Targets with bespoke
// damage beats (Admiral/Ossuary parts, plate blow-off, damaged overlays) are excluded so nothing doubles.
function hitThreshold(e, prevFrac) {
  if (!(e.part || e.bigPart || e.armor) || !(e.maxhp >= 30) || e.bio || e.boss) return;
  const frac = e.hp / e.maxhp;
  for (let i = 0; i < 3; i++) {
    const th = 0.75 - i * 0.25, bit = 1 << i;
    if (prevFrac > th && frac <= th && !(e.matThresh & bit)) {
      e.matThresh = (e.matThresh || 0) | bit;
      sfx.crack();
      if (parts.length < 1000) for (let j = 0; j < 6; j++) {
        const a = rand(0, TAU), v = rand(60, 170), life = rand(0.25, 0.5);
        parts.push({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 30, life, max: life, size: Math.random() < 0.35 ? 2 : 1, kind: 'chip', color: HIT_CHIP[j % 3] });
      }
    }
  }
}
function damage(e, d, mult) {
  if (e.invuln || e.dead || cineLocked(e)) return false;
  if (e.absorb && e.absorb(e, d)) return true;
  const prevFrac = e.maxhp > 0 ? e.hp / e.maxhp : 1;
  d *= stealArmour(e) * (e.dmgK || 1); e.hp -= d; e.flashT = 0.07;
  if (e.hp <= 0) { if (e.onZero && e.onZero(e)) { impact('phase'); return true; } kill(e, mult || 1); }
  else {
    sfx.hit(e.x);   // Pat's recorded hit, unchanged, always first
    const mat = hitMaterial(e);
    if (mat === 'armor') sfx.clang(e.x, 0.16);        // dormant clang bank, quiet layer under the recorded hit
    else if (mat === 'flesh') sfx.fleshHit(e.x);      // quiet wet layer, tagged flesh only
    hitLadder(e);
    hitThreshold(e, prevFrac);
    checkRage(e);
  }
  return true;
}
// rage: a boss in its last phase, down to 15% health, makes a last push. A warning, a red glow and pulsing screen
// edges, then it moves and fires 30% faster and throws a slow turning star every few seconds until it dies.
// Only the final phase rages (a boss with phases rages in its last stage: e.stages, 3 unless it says), and the Choir, which has no health bar, never does.
function checkRage(e) {
  // Dec 1 (Pat): rage at 15% came too late to matter, the boss was dead before it showed. A boss with phases now
  // rages from the first hit of its last phase; one without phases rages from half health
  if (!e.boss || e.rage || !(e.maxhp > 0)) return;
  if (e.onZero ? e.stage !== (e.stages || 3) : e.hp > e.maxhp * 0.5) return;
  e.rage = true; e.rageT = e.rageFirst ?? 1.6; e.rageRot = e.spin || 0;   // e.rageFirst: a boss that dies fast can throw its first ring sooner
  showToast('IT IS FIGHTING FOR ITS LIFE', '#ff6b7e'); if (!bossSnd(e, 'Cue', 0.85)) sfx.alarm();
  flash = Math.max(flash, 0.3);   // Dec 14 (Pat): no shake except mid/end boss death
}
// rage builds as it bleeds: a little faster and a ring every 3.6 s at first, up to 1.3x and every 2.4 s near death,
// so the crafted patterns still read at the start of the phase
function rageHurt(e) { return e.maxhp > 0 ? clamp(1 - e.hp / e.maxhp, 0, 1) : 1; }
function ragePace(e) { return 1.1 + 0.2 * rageHurt(e); }
function rageTick(e, dt) {
  if (!e.rage || e.dead) return;
  e.rageT -= dt;
  if (e.rageT <= 0) { e.rageT = 3.6 - 1.2 * rageHurt(e); e.rageRot += 0.42; if (e.rageFire) { e.rageFire(e); return; } starRing(e.x, e.y, 5, 4, 66, e.rageRot, 0.45, { av: 0.45, avT: 1.4 }); }
}
// steel hulls come apart: armour plates spin away from the blast, glowing hot at first, then cool and fade
function shatter(e) {
  if (!artOk('st_plate0') || parts.length > 1100) return;
  const n = e.boss ? 22 : e.big ? 12 : e.small ? 4 : 7, sc = e.boss ? 1.4 : e.big ? 1.15 : e.small ? 0.7 : 0.9;
  for (let i = 0; i < n; i++) {
    const a = rand(0, TAU), sp = rand(60, 200) * (e.boss ? 1.3 : 1), life = rand(0.7, 1.2);
    parts.push({ kind: 'plate', key: 'st_plate' + (i % 5), x: e.x + Math.cos(a) * rand(2, 10), y: e.y + Math.sin(a) * rand(2, 10), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 20,
      rot: rand(0, TAU), vr: rand(-9, 9), size: sc * rand(0.75, 1.15), life, max: life, burn: Math.random() < 0.4 });
  }
}
// Dec 12 fast pass (Pat 5:48 PM: "Lots of fast feeling activity... Spectacle"): every bio kill blows up 1.35x bigger
// and throws bone chips (not steel plates) that skid away fast, and kills less than 1.2 s apart count up a HIT run
// at the left under the score. The HIT run is display only for now (no score effect).
let hitRun = 0, hitRunT = 0, hitRunLast = 0, hitRunShowT = 0;
const BONE_CHIP = ['#f8f4ec', '#e9e0cf', '#d2c4ab', '#b6a48a', '#8f7c64', '#6a2630'];
function bioKillPop(e) {
  // Dec 15 tiered death pops: popcorn (small) pops once, smaller — no 1.35x, so it drops a drawn-blast size
  // step below standard; standard kills are as before; a heavy (big, not a boss) gets its main blast plus
  // 2-3 quiet secondaries around the hull a beat later. Chips and the HIT run below are unchanged.
  if (e.small) explode(e.x, e.y, 0.6);
  else if (e.big && !e.boss) {
    const x = e.x, y = e.y;
    explode(x, y, 1.7 * 1.35);
    for (let i = 0, m = 2 + (Math.random() < 0.5 ? 1 : 0); i < m; i++)
      later(Math.min(0.14, 0.07 * (i + 1)), () => explode(x + rand(-22, 22), y + rand(-14, 14), rand(0.6, 0.9), null, true));
  } else explode(e.x, e.y, 1.35);
  if (parts.length < 1100) {
    const n = e.big ? 16 : e.small ? 6 : 10;
    for (let i = 0; i < n; i++) {
      const a = rand(0, TAU), sp = rand(140, 340) * (e.big ? 1.2 : 1), life = rand(0.35, 0.7);
      parts.push({ x: e.x + Math.cos(a) * 4, y: e.y + Math.sin(a) * 4, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp + 40, life, max: life, size: Math.random() < 0.3 ? 2 : 1, kind: 'chip', color: BONE_CHIP[(Math.random() * BONE_CHIP.length) | 0] });
    }
  }
  hitRun = t - hitRunT <= 1.2 ? hitRun + 1 : 1; hitRunT = t; hitRunShowT = t;
}
function kill(e, mult) {
  if (bossDeathStart(e)) return;   // v39: bosses come apart in stages first
  e.dead = true;
  const pb = pointBlank(e); mult = (mult || 1) * pb; goalKill(e, pb);
  heatAdd(e.boss ? 0.05 : e.big ? 0.012 : 0.004);
  if (e.score) {
    const pts = Math.round(e.score * mult * chainMult()), paid = paidPts(pts);
    addScore(pts);
    if (paid >= 5000) hudScoreFlashT = t;   // Dec 15: a big kill flashes the HUD score line as it lands
    if (mult > 1 || e.score >= 500) popup(e.x, e.y - 10, String(paid), mult > 1 ? '#ffd79a' : '#e6f2ea', 14);   // Dec 9 (Pat): big kills pop bigger than medal pops; Dec 15: the number is what was paid
    else popup(e.x, e.y - 10, String(paid), '#9ea8b5', 8);   // Dec 10 (Pat): every kill pops — small kills pop small and quiet
  }
  if (e.bio && !e.boss) bioKillPop(e);   // Dec 12 fast pass: bigger blasts, bone chips and the HIT counter in the bio stage
  else { if (!e.boss) explode(e.x, e.y, e.big ? 1.7 : (e.small ? 0.6 : 1)); shatter(e); }
  dropBuds(e);
  if (e.big && !e.boss && !e.noShake) impact('big');
  if (e.boss) impact('blast', 1.2);
  // v37: a boss part worth breaking (not the Choir's little singers) stops the game for a beat too
  if (!e.boss && !e.big && e.part && e.maxhp >= 30 && !e.noShake) impact('part');
  if (e.onDeath) e.onDeath(e);
}

