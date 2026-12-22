# Ossuary rebaseline — restart v01 rig vs legacy (HO-07 update)

Muse, 2026-12-21. Assignment #17 `7933469919`. Source: integrated
`godot/scripts/family/startOssuaryMid.gd` on `godot/bio` at `c1353cc8`
(Ossuary v01 landed `cf43902a`; HUD/bounty fold on top). The OLD and NEW
point tables both live in that file; `--oldoss` flies OLD art on OLD points.
This replaces the legacy-only geometry in
`docs/ho07-ossuary-encounter-contract.md`; timings/HP/angles there still hold
unless corrected below. No art or behaviour change in this doc.

Coordinates are hull art space (242x331) unless marked world. World at the
centre-loom anchor (180,150): `at(u,v) = (59+u, -15.5+v)`. CORE is an offset
from hull centre, not art space.

## What did not change

- HP at HPK 0.5: clusters 48 each (r17, 3,000), arms 100 each (r24, 5,000),
  face 300 (r26). Hit radii, scores, 20,000 no-hit bonus per phase.
- Cycle periods/beats/speeds: P1 5.0 s (-0.45/lost cluster), P2 4.8 s,
  P3 5.4 s (x0.85 under 25%); every event time, angle formula and bullet
  speed from the HO-07 contract.
- Phase rules: P1 ends 4/4 clusters, P2 2/2 arms, P3 face HP 0; white flash
  + `clear_shots` + 1.6 s hold between phases; plates at 50%/20% face HP;
  death 2.9 s, shake 1.2, 22 medals, no slomo.
- Inheritance: dead upper cluster's curtain fires from the lower gun on its
  side; dead arm's volley fires from the surviving arm.
- Anchor dwell movement and anchor sets per phase.

## What moved — hit centres and muzzles (the safe-lane changes)

| Part | Hit old -> new (delta) | Muzzle old -> new (delta) | New world hit / muzzle @180,150 |
|---|---|---|---|
| TL | (14,143) -> (43.9,98.4) (+29.9,-44.6) | (3,140) -> (44.2,91.3) (+41.2,-48.7) | (102.9,82.9) / (103.2,75.8) |
| BL | (10,194) -> (43.9,165.9) (+33.9,-28.1) | (2,197) -> (44.2,162.0) (+42.2,-35.0) | (102.9,150.4) / (103.2,146.5) |
| TR | (228,143) -> (206.0,98.4) (-22.0,-44.6) | (239,140) -> (206.4,91.3) (-32.6,-48.7) | (265.0,82.9) / (265.4,75.8) |
| BR | (232,194) -> (206.0,165.9) (-26.0,-28.1) | (240,197) -> (206.4,162.0) (-33.6,-35.0) | (265.0,150.4) / (265.4,146.5) |
| AL | (42,292) -> (37.2,261.5) (-4.8,-30.5) | (38,324) -> (19.6,308.0) (-18.4,-16.0) | (96.2,246.0) / (78.6,292.5) |
| AR | (200,292) -> (212.2,261.5) (+12.2,-30.5) | (204,324) -> (230.6,308.0) (+26.6,-16.0) | (271.2,246.0) / (289.6,292.5) |

Read: cluster hit circles moved 22-34 px inward and 28-45 px up; curtain
and dart origins moved 33-42 px inward and 35-49 px up. The old fight's
wide, low gun geometry is gone — curtains now start near x=103/265 at y=76
instead of x=62/298 at y=125, so band crossings reach the lower field later
and from a narrower base; the wall lanes under the old muzzles are no longer
the authored risk. Arm muzzles moved outward (AL -18, AR +27) and up 16:
shells spawn wider apart (x=79/290) than before (97/263), so ring centres
spread toward the walls. This is planned retargeting from the new art, not
parity — bot outcomes changing (seed 6: 270.7 s/8 deaths) is expected.

## Faces, mouth, core, plates, sockets

| Point | Old -> new (delta) | New world @180,150 | Drives |
|---|---|---|---|
| Face L | (106,168) -> (95.5,129.6) (-10.5,-38.4) | (154.5,114.1) | P3 spiral, egg |
| Face C | (119,166) -> (126.1,128.4) (+7.1,-37.6) | (185.1,112.9) | lane, ring/fan, wheel, helix |
| Face R | (132,168) -> (157.4,129.6) (+25.4,-38.4) | (216.4,114.1) | P3 spiral, egg |
| Mouth | (120,182) -> (126.1,155.4) (+6.1,-26.6) | (185.1,139.9) | P2/P3 darts, lane |
| CORE (offset) | (-2,+2) -> (+5.1,-37.1) (+7.1,-39.1) | (185.1,112.9) | P3 hit circle r26 + mark |
| Plate p0 | (120,246) -> (126.1,224.1) (+6.1,-21.9) | (185.1,208.6) | blow-off at 50% |
| Plate p1 | (125,207) -> (126.1,183.5) (+1.1,-23.5) | (185.1,168.0) | blow-off at 20% |

- Side faces spread from 26 px apart to 62 px apart and rose ~38 px: P3
  spirals and eggs now originate from a wide, high triangle; the centre
  face/mouth column sits ~5 px right of hull centre, not on it.
- **P3 target moved up 39 px.** The r26 hit circle and its mark now sit on
  the centre face (185,113 at centre loom) instead of hull centre. Focus
  lock, SEEKER/HOLLOW targeting and the safe seat under the face all shift
  with it; verify in play that shots visually land on the face, not below it.
- Sockets (wound glow + yaw pivot): clusters now pivot exactly on their hit
  centres (TL/BL (43.9,98.4)/(43.9,165.9), TR/BR mirrored); arm sockets rose
  46 px (AL (56.8,215.9), AR (191.9,215.9)). Cluster muzzles sit ~7 px
  **above** the yaw pivot and ~0.4 px outboard — the drawn barrel tip is
  above the pivot, so yaw sign vs shot angle must be verified in capture
  (director flag), not assumed from the angle number.
- Engines moved in/up: (55,74)/(187,74) -> (83.8,48.8)/(173.5,48.4).
  Shear polygons, blast-walk points and fall origins were re-authored for
  the new art (death only, no gameplay read).
- Living-tissue loop draws nothing on the new layers (no bared flesh found);
  seam cracks rebuilt on bone, phase-3 glow from cracks. Looks only.

## Turning guns and arm kick (new in v01, drawing only)

- Clusters draw 7 yaw poses (-45..+45 deg, 15 deg steps, y3 = down) at their
  socket. Lower pair tracks the ship 0.6 s before its dart beat (P1 cycle
  2.0-2.6 s) and through the burst — this is a new, real telegraph for the
  red darts. Upper pair shows its curtain sweep: band centre angles run
  +41/+27/+13/-2/-16 deg from down (TL; TR mirrored), inside the ±45 clamp.
  Yaw turns at 3.2 rad/s, holds 0.25-0.3 s per aim, then returns to down.
  Shots do not wait for the drawing: first band fires as the turn starts.
- Arms kick back 3 px along socket->muzzle axis on each volley, decaying
  over 0.25 s. Muzzle flash/explosion stays at the true muzzle.
- `--oldoss`: no yaw, no kick, OLD points, `oo_` art.

## Corrections to the legacy contract

- P2 escalation `ln>4` counts **all** lost parts (4 clusters + arms), so the
  3.9 s cycle, 6-arm wheel and 12-rice rings start after the **first** arm
  breaks (ln=5), not after both. The legacy doc's "both arms' worth" was
  wrong.
- `fight_t` (OSSUARY RUN bounty clock) excludes the 5.4 s entrance, includes
  the 1.6 s phase-flash holds, stops at death. Bounty reset is at hangar fly
  only; a continue is the same run (Claude, #12 `7933520814`).
- Destroyed-module behaviour: curtain bands and lower darts re-check `live()`
  at each shot, so a gun broken mid-beat stops firing; shells already lobbed
  still burst on their beat even if the arm dies (phase end clears them);
  lane/echo/egg volleys already scheduled continue unless the phase ends or
  the boss dies.
- Plate fall pieces spawn at hull centre (`e.x,e.y`), not at the plate
  anchor — pre-existing in both rigs; chips spawn at the anchor. Flagged
  for Claude's batch, not changed here.

## Verification

Static read of the integrated file plus computed deltas (reproducible via
`tools/agent/ossuary_regression.py --audit-source`). No Godot binary here:
runtime traces, captures and camp matrix are Claude/Codex runs against
`tools/agent/ossuary_spec.json`. Pat's flight gates whether the narrower,
higher geometry still reads fair.
