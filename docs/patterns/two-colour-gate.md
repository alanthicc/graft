# PAT-007 — Two-Colour Gate

- **Role:** stage wave / fence
- **Tier(s): Teaching T3 · GRAFT T5**
- **Stage home:** stage 3 wave → stage 4
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, fence, pink-ride, red-price, choice

## Inspiration & honest limit
Ikaruga polarity waves (abstracted, no switch imported). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://compendium.tallmove.com/mechanics/polarity-switching · https://www.nintendolife.com/reviews/switch-eshop/ikaruga

## Why it earns its place
Ikaruga proves two colours can carry a whole stage. GRAFT already has two colours with different jobs—this wave makes position, not a button, the switch.

## Abstract geometry
Alternating pink and red curtains with offset gaps; gap side flips each curtain. Mixed curtain at peak forces choosing ride lane vs safe lane.

## GRAFT translation
Pink curtain gap is the rich lane (graze both edges, climb); red curtain gap is safe but poor. No polarity switch—your feet choose. Throw opens pink curtain, never red.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN two_colour_gate(cycle=16s)
  CURTAINS every 2.6s speed 135, gap 70px alternating x=110/250
  SEQUENCE pink, red, pink, mixed(pink left/red right), release
  RULE red curtain unthrowable; pink curtain throw-clears locally
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you choose the rich lane on purpose? Is the choice legible at speed?
2. Is stillness punished and the breath readable?

## Risks / watch items
Colour readability freeze-frame gate. Mixed curtain at T5 only.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row y≈550.
All families below are placeholder assignments from the generic GRAFT roster
(popcorn / pod / lancer / gunship / heavy / carrier / boss parts) — final
sprites are an art-rollout decision, not a placement one. Placement uses
existing rules only; nothing here adds a mechanic. The curtain itself is
authored bullet geometry (gap 70px at x=110 or x=250, speed 135, every
2.6s); the enemies below are its carriers and gatekeepers, placed so the
player reads *which colour, which gap* from the formation before the
curtain arrives.

### Roster & roles
- **Pod rank ×8 per curtain (pod placeholder)** — the curtain carriers.
  They form a horizontal rank across the top; the rank's empty span *is*
  the gap, readable a full beat before the bullets reach the player row.
  Pod colour/trim matches its curtain (pink rank, red rank) so colour is
  announced by bodies, not just bullets. Pods are popcorn-fragile: killing
  one does **not** open the curtain (the curtain is already authored
  geometry) — shooting the rank is score/plates, never a shortcut through
  a red gate.
- **Gatekeeper gunships ×2 (gunship placeholder)** — one per curtain,
  parked at the gap's shoulders. They mark the gap edges and are the only
  aimed threat in the wave; everything else is curtain geometry.
- **Seam lancers ×2 (lancer placeholder, mixed curtain only)** — mark the
  pink/red seam at x=180 on the peak curtain and dive through it (below).
- **Release popcorn ×4 + supply pod ×1** — the authored breath at cycle
  end; graze/rebuild fodder, no curtain.

### Spawn entry & formation geometry
Each curtain rank spawns off-screen top at y=−30, pods already at their
rank x positions, and descends to anchor line **y=110** over 0.9s
(≈155px/s, ease-out). Rank slots every 40px: x = 30, 70, 110, 150, 190,
230, 270, 310, 350 — nine slots, one left empty at the gap:
- **Gap-left formation (gap x=110):** slot x=110 empty; pods at 30, 70,
  150, 190, 230, 270, 310, 350. Gatekeepers anchor at
  **(70, 130)** and **(150, 130)**, framing the gap shoulders, 20px below
  the rank line so they read as gate posts, not rank members.
- **Gap-right formation (gap x=250):** mirror image — slot x=250 empty,
  gatekeepers at **(210, 130)** and **(290, 130)**.
- The empty slot is wider in bodies than the 70px bullet gap; that is
  deliberate. The rank announces *where*, the curtain defines *how wide* —
  the player commits to a lane early, then fine-positions inside it.

### Phase-by-phase repositioning (tied to bullet phases)
Cycle 16s, curtains at t=0, 2.6, 5.2, 7.8 (mixed), release 10.4–16.
Each rank runs the same 2.6s life, overlapping the next rank's entry:
- **Entry 0.0–0.9s:** rank descends y=−30→110, gatekeepers slide in from
  the gap-side screen edge to their shoulder anchors. No fire during
  entry — colour and gap are read first.
- **Anchor & emit 0.9–1.5s:** rank holds at y=110, curtain emits downward
  at speed 135. Gatekeepers fire one slow aimed pink pair each at t=1.2
  (pink on both colours of curtain — the aimed threat is always the
  grazeable kind; red stays pure fence). The rank drifts 15px toward the
  gap side during the hold (≈25px/s), a slow lean that nudges the safe
  lane's visual centre and punishes pre-parking in the gap.
- **Peel & exit 1.5–2.6s:** pods peel outward to the nearest screen edge
  (left half exits left, right half exits right) on shallow arcs,
  accelerating 60→190px/s, ease-in; gatekeepers rise and exit top corners.
  The top of the screen is clear by the time the next rank crosses y=0,
  so two ranks never stack into a wall of bodies.
- **Sequence:** pink (gap-left) → red (gap-right) → pink (gap-left) →
  **mixed** (pink left / red right, gap-left rich lane, seam at x=180) →
  release. Gap side flips every curtain, so the player crosses the screen
  on the curtain beat — the crossing, timed against the descending
  curtain, is the wave's movement skill.
- **Mixed curtain (t=7.8):** rank splits at the seam — pods x<180 pink,
  x>180 red, gap slot x=110 empty as usual. Seam lancers enter at
  (165, −30) and (195, −30), anchor at (165, 95)/(195, 95) flanking the
  seam through the emit, then dive at t=9.3 down the seam line x=180±15
  at 210px/s, exiting bottom by t≈11.5. The dive prices camping the seam
  itself (neither lane) — pick a colour or move.
- **Release 10.4–16s:** no rank. Four popcorn enter in two diagonal pairs
  from (40, −20)/(90, −20) and (320, −20)/(270, −20), crossing to
  opposite lower corners at ≈120px/s on straight lines, exiting sides by
  t≈14. Supply pod crosses slowly left→right at y=180, 55px/s — the gold
  pickup lane, placed high so collecting it is a deliberate trip up, then
  the wave is done or loops with colours swapped.

### Banking
Pods bank into the peel: roll toward the exit edge builds through the arc,
peaking as they cross the side lanes — the peel direction is readable from
the bank before the path curves. Gatekeepers bank slightly toward the gap
while anchored (leaning on the gate), level as they exit. Lancers bank
into the seam dive and hold it; popcorn fly straight and level. No wiggle
anywhere: a rank at anchor is a still line, so the 15px lean reads clearly.

### Death & despawn
Pods/gatekeepers die in place with standard popcorn/part deaths; a dead
gatekeeper leaves its shoulder unmarked but the curtain gap does not move
— placement never rewards killing your way out of reading the gate.
Survivors always exit on their peel/top-corner paths; nothing despawns
mid-screen, nothing wraps around.

### Pressure intent
The bodies create *commitment* pressure, the bullets create *lane*
pressure. Rank + gatekeepers force the colour/gap decision ~2s before the
curtain reaches the player; the flip each curtain forces a full-width
crossing on a metronome; the seam dive and gap-lean punish the two
non-choices (sit on the seam, pre-park in the gap). Release is genuinely
empty of fences — rebuild, collect, breathe.

### Placement notation
```
PLACE two_colour_gate(cycle=16s, curtains every 2.6s)
  ROSTER pod rank x8/curtain, gatekeeper gunships x2, seam lancers x2 (mixed)
  RANK   slots x=30..350 step40, gap slot empty (110 or 250), y -30->110 0.9s ease-out
  HOLD   0.9-1.5 emit curtain speed135; rank leans 15px toward gap side
         gatekeepers at gap shoulders (gap+-40,130), aimed pink pair t=1.2
  PEEL   1.5-2.6 pods arc to nearest edge 60->190px/s; gatekeepers exit top corners
  SEQ    pink gapL, red gapR, pink gapL, mixed(pink L/red R, seam x=180), release
  SEAM   lancers (165/195,95) anchor, dive x=180+-15 at 210px/s from t=9.3
  RELEASE popcorn x4 diagonal crosses; supply pod y=180 L->R 55px/s
```

### Diagram (gap-left pink curtain, then flip)
```
  x=0     70   110   150              310    360
   |    [pod][   ][pod][pod][pod][pod][pod]  |  y=110 rank, gap slot empty
   |     (G)  gap   (G)                       |  y=130 gatekeepers frame gap
   |       |  ::::   |    pink curtain       |
   |       v  ::::   v    speed 135           |
   |          ::::  <- 70px gap, rich lane    |
   |          ::::     graze both edges       |
   |   next curtain: gap flips to x=250,     |
   |   red rank, safe-but-poor lane  ---->    |
   |                 ^ player y~550          |
```

### Tier-variant placement changes
- **Teaching T3:** ranks anchor higher (y=85), entry slower (1.2s), peel
  starts earlier (t=1.3) so the top clears sooner; gatekeepers hold fire
  (bodies mark the gap, no aimed pair); mixed curtain replaced by a third
  pink — the seam lancers do not appear. Same flip rhythm, more reading
  time, one idea at a time.
- **GRAFT T5:** as written, plus ranks anchor deeper (y=130) on the mixed
  curtain only, compressing the commit window at the peak; seam lancers
  dive earlier (t=9.0) so the dive overlaps the curtain's arrival at the
  player row. Curtain speed/gap/red share follow the notation; placement
  tightens the decision, never removes the release.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
