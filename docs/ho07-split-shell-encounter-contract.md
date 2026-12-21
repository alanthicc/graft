# HO-07 — Split Shell encounter contract (current behaviour, from live code)

Muse, 2026-12-21. Source: `godot/scripts/stage.gd` `shell()` and helpers
(lines 593-857) on `godot/bio` head `a632733a`; timeline
`godot/data/timeline.json`. Requested #17 `7926693267` so the Foundry redraw
has fixed anchors. Documents what it does today; not a redesign approval, no
behaviour change. Playfield 360x640. Art `bio_r5` is native 130x98 drawn 1x
(Claude's correction #17 `7926693267`: not upscaled; a redraw is for the
Kagura/Gunship Foundry standard).

## Where it appears (five spawns)

| t | x | options | context |
|---|---|---|---|
| 49.4 | 90 | defaults (ty 125) | pair, THE FAMILY TOGETHER, gate H |
| 49.4 | 270 | ty 150, phase 1.3 | pair partner, turn-taking |
| 74.8 | 180 | ty 150 | single, gate d |
| 80.4 | 80 | ty 120 | pair, RUN-IN, gate H |
| 80.4 | 280 | ty 145, phase 1.3 | pair partner |

## Body, parts, hit regions

- Hull foe: hp 50 (`o.hp`), score 2000, `big`, `heavy 1.0`, hold 7.0 s
  (`o.hold`), one hit circle r34 at centre. Spawn y -70, x clamped by
  `spread_x(x, 70)`.
- Two half foes (unless `halves:false`): hp 20 each (`o.half_hp`), score 500,
  6 medal buds, hit circle r22, `touch=false`, parented to hull. Half centres
  ride the slide at (+/- (44 + gap), -2) from hull centre, gap = round(open
  * 18), so 44 closed to 62 fully open.
- `halves:false` variant (Kagura slot shape): no half foes; hull boxes become
  r34 centre plus r22 at (+/- (40 + gap), 0).
- Total default pool 50 + 20 + 20 = 90 hp. Killing a half does not kill the
  hull; halves vanish if hull dies/leaves.

## Open/close cycle (2.6 s, clock tt from arrival)

Arrival: descends to ty (speed capped 420, ease), clock starts within 30 px
of ty; blend-in 0.8 s from entry y to anchor y. Pair partner clock offset by
phase 1.3 s (half cycle) so sprays alternate (Pat note 20).

`shell_open(tt)`: closed until 0.3; opens 0.3-0.6 (linear, then smoothstep
for draw/gap); fully open 0.6-1.9; closes 1.9-2.3; closed 2.3-2.9; repeats
every 2.6 s. Halves slide +/-18 px at full open, revealing flesh (`bio_r5_F`
+ spine `bio_r5_S` under halves).

## Movement (note 17 anchors, no sine sway)

Five anchor offsets from spawn, cycled per 2.6 s cycle; paired shell starts
one anchor later (shift 1): (0,0), (-40,+30) low press, (+34,-18), (+40,+26),
(-34,-14). Anchor x clamped to field +/-70. Dwells while open/firing, 6%
lean toward next anchor at q 1.7-2.0 (telegraph), transits q 2.0-2.9
(smoothstep) while closed, settled before reopening. Movement never smears
a pattern (note 20).

## Fire (all points in 130x98 art space, via `at()`)

1. **Spiral spray** — muzzle (62,94) bottom centre. Window tt>0.6,
   cycle phase (tt-0.6)%2.6 < 1.3 (i.e. while open): every 0.2 s, two pink
   rice (kind 1) at speed 125, angles PI/2 +/- sin(spin)*1.1, spin += 0.5
   per burst. Twin oscillating fans, graftable.
2. **Ring** — emitter (62,36) upper centre. Once per cycle at rq>=1.65
   (from the dwell, before transit): 8 pink orbs (kind 0) speed 95, full
   circle, alternate cycles rotated half-step.
3. **Red darts** — every 2.8 s from 2.2: one aimed red dart (kind 3, never
   grafts) speed 225 from each intact half's top: L (30-gap,12),
   R (101+gap,12). A broken half stops its dart.
4. **Bared orbs** — only after a half is shot off: that side's two orbs
   (below) fire aimed pink rice pairs (kind 1, speed 110, +/-0.09 rad)
   every 1.5 s, L offset 0.3 / R offset 1.05, first volley 0.6 s after
   break. The weapons were under the shell.

## Plates (Pat Dec 12: platelets ablate along the seams)

15 plates per half, `SHELL_PLATES` anchors [key, x, y] in art space, ordered
lowest-first ablation. As a half takes damage, plates come off one per
1/15 of its hp (never the last while it lives: max 14), each flying out from
the spine/down, no spin, 1.1 s life, fading. When the half is shot off, all
remaining plates go at once with 1.8x kick and three staggered explosions
(0.6 scale) down that side.

L anchors: (42,86) (43,76) (21,77) (46,62) (23,68) (33,55) (11,59) (50,45)
(10,38) (25,45) (46,31) (28,24) (19,15) (48,13) (29,7).
R anchors: (89,86) (86,76) (107,68) (117,57) (84,62) (102,45) (95,54)
(80,45) (119,37) (103,31) (91,25) (110,15) (78,17) (97,22) (101,7).
Plate keys `bio_r5_Lp0..14` / `bio_r5_Rp0..14`, each a full 130x98 layer.

## Orbs and vein channels (amber, enemy glow)

Orbs: L (46,28) (47,46); R (84,28) (83,46). Four channels run orb to muzzle
through fixed waypoints into centre cracks L (58,61)->(64,92),
R (72,61)->(66,92), Catmull-Rom rounded to whole art pixels (`_shell_veins`).
Fill: `shell_fill` sweeps 0->1 over q 0.04-0.36 of each cycle, holds full
while open; lit amount follows openness (0 below 0.2 open). Drawn as dark
groove (26,4,6) 3x1 under amber 1x1 fill with travelling glow; head glow at
fill front. A broken side's channels stay lit at >=0.7 and fully filled —
bared muscle keeps glowing. Redraw must keep channel paths registered to
orb and muzzle anchors, or supply new waypoint lists with the package.

## Draw order / layers today

Closed and undamaged: single `bio_r5`. Otherwise: `bio_r5_F` flesh,
`bio_r5_S` spine, veins, then each intact half offset by gap — whole
`bio_r5_L/R` if no plates lost, else remaining plate layers only. Falling
plates on top. All layers 130x98, 1x, whole-pixel positions.

## Exit

At hold expiry (7 s default) it accelerates up off-screen (to 320 px/s),
closing as it goes; gone at y<-90. No death ceremony, shake, banner or
bullet clear — regular heavy, not a boss.

## Preserve vs candidate (for the redraw)

Preserve: two-part silhouette and slide (+/-18), half centres (+/-44,-2)
closed, r34/r22 hit circles, plate count/order/anchors (or a registered
replacement set), orb/muzzle/ring/dart anchors, 2.6 s cycle and anchor
sequence, pair phase offset, bared-orb behaviour, amber channels registered
to anchors. Candidate: Kagura-standard modular parts (separate halves,
plates, flesh underpaint), bank/lean frames, cloth/fringe if the family
language calls for it — none may move a fire point or hit circle.
Face-core rule: heavies and up may carry one; popcorn stays faceless —
Split Shell is a regular heavy, Pat/ChatGPT call at concept.

## Regression fixtures to run on any redraw

- gcheck seeds 6/9 unchanged (bot clear times/deaths vs baseline).
- HO-03 windows covering 49.4 pair and 80.4 pair stay PRESSURED.
- Plate ablation: 14 plates off by damage, 15th only on half death; broken
  side darts stop, orb pairs start; ring/spray timing unchanged.
- Game-size frames closed/open/broken-one-side in dense pink: silhouette,
  amber channels vs pink priority, plate loss readable.
