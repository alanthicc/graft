# Split Shell encounter acceptance checklist

Muse, 2026-12-21. Assignment #17 `7933469919`, from the encounter contract
`docs/ho07-split-shell-encounter-contract.md` (head `a632733a`). This is the
acceptance gate for Codex's Foundry proof and any later registered art
integration. No redesign or tuning here: a candidate passes by preserving
the contract, or fails with the exact item named. Pat approves visual
direction before any production replacement.

## Identity and spawns

- [ ] Five spawns unchanged: 49.4 pair (90/270, ty 125/150, phase 1.3),
  74.8 single (180, ty 150), 80.4 pair (80/280, ty 120/145, phase 1.3).
- [ ] Two-part silhouette and exposed inner orb identity preserved at true
  game size (130x98, 1x); not a Gunship recolor, no rib motifs.
- [ ] Pair turn-taking reads: partners half a cycle apart, sprays alternate.

## Cycle, movement, damage order

- [ ] 2.6 s cycle: closed to 0.3, opens 0.3-0.6, open 0.6-1.9, closes
  1.9-2.3, closed to 2.9; halves slide +/-18 px, gap 44 closed to 62 open.
- [ ] Anchor sequence (0,0) (-40,+30) (+34,-18) (+40,+26) (-34,-14),
  x clamped +/-70; dwell while open, 6% lean q 1.7-2.0, transit q 2.0-2.9
  while closed; no pattern smearing, no sine sway.
- [ ] HP pool 50 hull + 20/20 halves; killing a half does not kill the hull;
  halves vanish if hull dies/leaves; hold 7.0 s then exits up, gone y<-90.
- [ ] Damage order readable: plates ablate lowest-first, one per 1/15 half
  HP, max 14 by damage, 15th only on half death; broken side's remaining
  plates go at once with three staggered explosions.

## Hit regions and emitters (fixed unless Pat approves a move)

- [ ] Hull hit circle r34 centre; half circles r22 at (+/-(44+gap), -2);
  `halves:false` variant r34 + r22 at (+/-(40+gap), 0). Contact rules as
  contract (`touch=false` halves).
- [ ] Spiral spray muzzle (62,94): open window only, every 0.2 s, twin pink
  rice 125 px/s at PI/2 +/- sin(spin)*1.1, spin += 0.5/burst.
- [ ] Ring emitter (62,36): once per cycle rq>=1.65, 8 pink orbs 95 px/s,
  alternate cycles half-step rotated.
- [ ] Red darts every 2.8 s from 2.2: aimed 225 px/s from each intact half
  top L(30-gap,12) R(101+gap,12); broken half's dart stops.
- [ ] Bared orbs after a half breaks: aimed pink pairs 110 px/s +/-0.09 rad
  every 1.5 s (L offset 0.3, R 1.05, first volley +0.6 s); orb anchors
  L(46,28)(47,46) R(84,28)(83,46) registered to art.
- [ ] Amber vein channels orb->muzzle stay registered (waypoints in
  contract, or a replacement set shipped with the package); fill sweep
  q 0.04-0.36, broken side stays lit >=0.7. Amber is enemy glow, never
  competing with pink graftable / red danger priority.

## Fairness, graft economy, evidence

- [ ] Warning/corridor: open telegraph (0.3-0.6) precedes spray; ring fires
  from dwell before transit; dart cadence readable against spray; a
  reachable corridor exists at Focus speed through spray+ring overlap at
  both pair spawns.
- [ ] Graft opportunities: spray/ring/bared-orb pink is grazeable without
  core contact on the authored route; red darts never graftable.
- [ ] gcheck seeds 6/9 vs baseline recorded (clear time/deaths; geometry
  parity means bot numbers should not move beyond jitter — any move is
  named, not waved through).
- [ ] HO-03 windows covering the 49.4 and 80.4 pairs stay PRESSURED.
- [ ] Game-size frames closed / open / one-side-broken in dense pink:
  silhouette, split seam, plate loss and amber channels readable; pink/red
  foreground priority intact; FLASHES SOFT checked.
- [ ] Layer/anchor inventory in the package: closed/open, damage, split/
  rejoin states; native layer layout and cost; every anchor either kept or
  proposed with a concrete visual problem named.

Pass = every box, or Pat's explicit waiver per box. Failures go back to the
art lane with the item number; no silent anchor moves into production.
