# HO-07 — Ossuary encounter contract (current behaviour, from live code)

Muse, 2026-12-21. Source: `godot/scripts/family/startOssuaryMid.gd` on `godot/bio`
(head `87e3b77` at writing; file blob `fc69df1`). This documents what the boss
**does today** as the technical foundation for the visual redesign. It is not a
redesign approval and changes no production behaviour. Every number below is
read from that file unless marked otherwise. Playfield 360x640; hull art
242x331, drawn at anchor positions below.

## Shape of the fight

- Mid-boss. Stage clock holds while it fights. Entrance 5.4 s (`ENTER`):
  background dims, shadow sweeps ahead, hull slides in on engine plumes, lands
  with a shudder. Parts invulnerable during entrance.
- Three phases, each one named attack under the boss bar with a 20,000 no-hit
  bonus (`atk_full`): 1 BONE CURTAIN, 2 MARROW SHELLS, 3 REQUIEM SPIRAL.
- A phase ends only when **all its parts are broken** (phases 1-2) or the face
  HP empties (phase 3). Phase end: full white flash, field cleared
  (`clear_shots`), hull shudders about a fixed hold point, next phase dwells
  from there — no position jump.
- Movement (Pat note 17): no sine swing. Dwells at an authored anchor per
  pattern cycle, leans late in the cycle, transits across the cycle boundary.
  Anchors — P1: (180,150) centre loom, (142,158), (218,158), (180,138);
  P2: (142,150), (218,150), (180,166), (150,138);
  P3: (180,172), (146,164), (214,164), (180,180) — presses low and keeps
  pressing. Background dim 0.14, rising to 0.2 in phase 3.

## HP, parts, hit regions

`HPK = 0.5` (consensus B2, Dec 19; target ~40-45 s no-death).

| Phase | Target | Count | HP each | Hit circle r | Score |
|---|---|---|---|---|---|
| 1 | gun clusters TL/BL/TR/BR | 4 | 48 (95x0.5) | 17 | 3,000 |
| 2 | cannon arms AL/AR | 2 | 100 (200x0.5) | 24 | 5,000 |
| 3 | centre face (hull) | 1 | 300 (600x0.5) | 26 at (-2,+2) | — |

- Parts are separate foes parented to the hull, `touch=false` (no contact
  damage), core-only circles, target marks fly in when hurt-able
  (mark radius = hit radius; delay 0.2 s P1, 0.6 s P2, 0.4 s face).
- Part anchors in hull space: clusters TL(14,143) BL(10,194) TR(228,143)
  BR(232,194), muzzles offset outward; arms AL(42,292) AR(200,292), muzzles
  (38,324)/(204,324); faces (106,168)/(119,166)/(132,168), mouth (120,182).
- Broken part: explosion (1.1 cluster / 1.6 arm), snap sound, piece tumbles
  off-screen over 2.6 s, amber wound sparks at socket, hull shudder 0.35.
- Phase 3 flesh plates: two plates blow off at 50% and 20% face HP
  (plates only where flesh is bared — settled rule, preserve).
- Damage feedback: hit flash 0.06 s; smoke below 50% part HP, sparks below
  25%. Boss bar = remaining parts HP (P1/P2), face HP fraction (P3).

## Patterns (fixed cycles; pink = graftable, red = dart, never graftable)

Cycle periods: P1 5.0 s, shortening 0.45 s per lost cluster; P2 4.8 s,
3.9 s once both arms' worth of parts are gone (`ln>4`); P3 5.4 s, x0.85
under 25% HP. Escalation is by part loss / HP fraction, not by timer.

### Phase 1 — BONE CURTAIN (decision: which gun to break first, ride the lane)
- 0.0/1.3 s: upper gun curtains — 5+lost bands, 0.14 s apart, 7 pink rice
  each at 88 px/s sweeping across the field; a lower gun inherits a dead
  upper gun's curtain, so breaking one gun never silences its side.
- 2.6 s: lower guns answer — 3 aimed red darts each, 0.09 s apart, 165 px/s.
- 3.1 s: pink lane from centre face — twin lines 12 px either side of the
  player's position at start, 7 pairs, 115 px/s. Holding still between them
  grazes and grafts every shot (the food/danger lesson, preserve).
- 3.9 s: alternating — 18-orb pink ring at 55 px/s, or echo fan (5 at
  96 px/s, same lanes repeated 0.8 s behind).
- 4.6 s: two eggs from side faces, 62 px/s, pop at 1.4 s into a fixed
  5-rice fan at 112 px/s.
- Safe route: centre-bottom between curtains; risk/reward is staying high
  under a cluster to break it before its next curtain, eating dart aim.

### Phase 2 — MARROW SHELLS (decision: read the shared burst beat, pick a ring gap)
- 0.0/1.3 s: each arm lobs 3 braking shells (130 px/s, decel 90, floor
  22 px/s) at -0.6/0/+0.6 rad; shells burst on staggered timers
  (1.0-1.28 s) into 10-rice rings (12 late), the two arms' rings half a
  step apart. One arm inherits a dead arm's volley.
- 2.4 s: mouth dart triplet, aimed, 165 px/s.
- 2.8-4.0 s: centre-face rice wheel, 5 arms (6 late), every 0.16 s at
  72 px/s, direction alternates per cycle.
- 4.1 s: pink lane from mouth, 6 pairs, 120 px/s.
- Safe route: low corners during volleys, centre for the wheel's hub gaps;
  graft income is the lane plus ring edges.

### Phase 3 — REQUIEM SPIRAL (decision: commit to a side, ride the corkscrew gap)
- 0-2.2 s: mirrored spirals from side faces, every 0.13 s at 74 px/s,
  2 arms (3 under 50% HP), direction alternates per cycle.
- 2.3 s (under 25% only): 12-orb ring at 48 px/s from centre face.
- 2.5-3.7 s: double-helix corkscrew from centre face, aimed once at start,
  strands at 100 px/s; three helices at -0.55/0/+0.55 rad under 50% HP.
- 3.95 s: 5 aimed red darts, 0.07 s apart. 4.5 s: pink lane, 7 pairs,
  120 px/s. Ambient sparks scale with damage taken.
- Safe route: under the centre face between helix strands; the lane is the
  last graft refill before the dart quintet.

## Death and transition

- Death sequence 2.9 s (`DEATH_LEN`): plates go, blasts walk the hull
  (14 authored points), shoulders shear at 0.75/1.35 s, keel at 1.95 s,
  hull sinks, then full white flash, shake 1.2 (mid-boss death is one of
  the two allowed shake moments), 22 medals burst from the wreck, stage
  resumes; a pod formation follows at +2.2 s. Slomo is final-boss only —
  none here (preserve).
- Player death/reset during the fight: parts and phase state rebuild from
  `_phase` on re-entry; entrance invulnerability reapplies. (Verify against
  game.gd reset path in HO-03 harness — not asserted from this file alone.)

## Preserve vs candidate improvement

Preserve (settled/Pat-ruled): phase names and order; parts-then-face
structure; lane graze-graft lesson; pink/red roles; two flesh plates at
50/20; anchor dwell movement; white-flash phase ends; shake only on death;
core-only hit circles; ~40-45 s no-death length.
Candidate (for redesign discussion, none approved): emitter readability of
curtain origin when a lower gun inherits; wheel/spiral density at high
plate tiers; whether P2's single-arm inheritance reads as escalation or
stall; telegraphs before dart beats (currently none beyond cycle rhythm).

## Regression fixtures to pin (HO-03 harness inputs)

1. Phase order and triggers: P1 ends only at 4/4 clusters, P2 at 2/2 arms,
   P3 at face HP 0; white flash + field clear on each transition.
2. HP table above at HPK 0.5; score 3,000/5,000; no-hit bonus 20,000/phase.
3. Cycle periods and shortening rules; event times within each cycle
   (tables above) at seeds 6/9.
4. Inheritance: dead upper cluster's curtain fires from lower gun; dead
   arm's volley fires from surviving arm.
5. Lane geometry: twin lines pass ~12 px either side of player start pos;
   stationary centre probe grazes, takes no core hit, from lane alone.
6. Anti-camp probes (centre/left/right stationary) per phase: survival time
   and damage taken recorded; flag any probe surviving a full cycle
   untouched outside the lane window.
7. Plates off at exactly 50%/20% face HP; death sequence length, medal
   count 22, shake 1.2, no slomo.
8. Entrance invulnerability for 5.4 s; parts hurt-able only after.

Bot evidence is not proof of human readability — Pat's flight gates feel.
