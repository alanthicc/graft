# PAT-002 — Ribbon Lesson

- **Role:** stage wave / teach
- **Tier(s): Teaching T1 · GRAFT T2**
- **Stage home:** stage 1 early → stage 1 late
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** teach, pink-ride, graze, wave

## Inspiration & honest limit
Psyvariar buzz/graze-first stage design (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://encyclopedia.thefreedictionary.com/Psyvariar · https://steamcommunity.com/sharedfiles/filedetails/?id=1668613306

## Why it earns its place
The genre’s purest graze teacher: bullets are a resource you brush, not only a wall you avoid. GRAFT needs exactly this first lesson.

## Abstract geometry
One slow sine ribbon of bullets crosses the field; a second ribbon mirrors it after 6s. Safe home is huge; the only demand is stepping close on purpose.

## GRAFT translation
Pink ribbon is the ride: graze along its edge to graft. A single red dart every 4s crosses the ribbon as shown-danger, not yet priced. Throw is unnecessary; release beat is the ribbon gap.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN ribbon_lesson(cycle=12s)
  EMITTERS top edge x=90..270 drifting sine, period 6s
  STREAMS pink speed 95 emit 0.28s; red dart aimed every 4s speed 110
  PHASES 0-6 single ribbon; 6-12 mirrored pair, gap centre 140px
  RULES graze=graft; red shown only (T1) / climb price (T2)
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T1/T2** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you step toward pink on purpose within 10 seconds? Does red read as danger before it prices?
2. Is stillness punished and the breath readable?

## Risks / watch items
Camping bottom-centre; ribbon must drift low enough to invite, red dart punishes stillness. HOLLOW must not climb without grazing.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement embodies
the existing emitters — the drifting top-edge emitter becomes a loop
popcorn flying the sine, the red dart gets a lancer that shows itself
before firing — with no new attacks and the notation's speeds/timings
unchanged. Family assignments are placeholders until Pat assigns named
enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Loop popcorn (placeholder) | Ribbon head: flies the sine at the top and emits the pink ribbon downward | 1 (0–6s), then 2 (6–12s) |
| Lancer (placeholder) | Shown-danger: peeks in from a side, fires the single red dart every 4s, leaves | 1 at a time |
| Diver/sweep popcorn, pod, gunship/heavy, carrier, boss parts | **None.** A teaching wave stays two silhouettes: food and danger | 0 |

### Spawn, formation geometry, and paths

- **Loop A (ribbon head):** spawns off-screen at (−30,92) at t=−0.5s
  and eases onto its sine track by t=0. Track for 0–12s:
  **x = 180 + 90·sin(2πt/6), y = 92 + 16·cos(2πt/6)** — i.e. the
  notated x=90..270 drift, period 6s, with a shallow 16px vertical
  breathing so the path reads as a flown loop, not a rail. Horizontal
  speed peaks at ≈94px/s at centre crossing and falls to 0 at each
  extreme; vertical speed peaks at ≈17px/s. It emits the pink ribbon
  (speed 95, every 0.28s) straight down from its current position, so
  the ribbon on screen is the trail of where the loop has been.
- **Loop B (mirror):** spawns at (390,132) at t=5.5s, eases onto the
  mirrored track by t=6: **x = 180 − 90·sin(2π(t−6)/6),
  y = 132 + 16·cos(2π(t−6)/6)**. Same speeds as A. Flying 40px lower
  than A keeps the two ribbons visually separate; their bullet trails
  leave the notated ≈140px gap at centre on the player row.
- **Formation geometry:** at t=6 both loops are at centre (A at
  (180,108) heading right, B at (180,148) heading left) — they cross
  in x but never in y, a clean scissor the player can read, repeated
  at t=9 and t=12. At t=7.5 and t=10.5 they are at opposite extremes
  (t=7.5: A x=270, B x=90; t=10.5 swapped) and the centre gap is
  widest: those are the authored breaths inside the pair phase.
- **Lancer (red dart):** at t=2, 6, 10 (every 4s, per notation) it
  enters from alternating sides — left at t=2, right at t=6, left at
  t=10. From (−28,168) [mirrored: (388,168)] it slides to a peek
  anchor at (52,168) [mirrored: (308,168)] over 0.7s ease-out
  (peak ≈170px/s, settling), holds 0.6s nose-aimed at the player,
  fires the one red dart (speed 110, aimed), then exits back the way
  it came over 0.7s ease-in. Total on-screen ≈2.0s per visit; it is
  never present during the other lancer visit and never overlaps the
  loops' band (y≤148), so red always arrives from a visibly separate
  place.

### Banking

- Loops bank toward travel: roll peaks at 18° during the fast centre
  crossing, easing through 0° at each extreme where horizontal speed
  is zero, and reversing sign for the return leg. Roll is proportional
  to horizontal velocity (roll ≈ 18° · cos(2πt/6) for A, mirrored for
  B) — deliberate, readable, no wiggle; the bank flip itself cues the
  ribbon's direction change before the bullets show it.
- Lancer banks 10° into its entry slide, levels to 0° while aiming
  (a still, readable threat), and banks 10° the other way on exit.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–6s single ribbon | Loop A alone on the sine; lancer visits at t=2 only. One moving food source, one shown danger — the whole lesson |
| 6–12s mirrored pair | Loop B joins 40px lower on the mirrored sine; lancer visits at t=6 and t=10 from alternating sides, so the player must glance away from the ribbons twice. Centre gap breathes widest at t=7.5 and t=10.5 |
| 12s end | Both loops climb out (below); lancer does not return. Ribbon gap = release beat, as notated |

If a loop is killed early its ribbon simply stops — that is the
reward, not a failure state; the surviving loop (or the pair phase)
re-teaches the lesson. Loop HP should let a first player see at least
one full sine period before a kill is likely; exact HP is a build
tuning call, not set here.

### Carrier / parts movement

No carrier and no boss parts. The loops carry no attachments; the
lancer's aim is its whole body orientation during the 0.6s hold.

### Exit / despawn / death

- **Loops at t=12:** stop emitting, climb and exit through the top —
  A from its t=12 position (180,108) to (150,−40), B from (180,148)
  to (210,−40), each over 1.2s ease-in (peak ≈150px/s), banking
  outward 15° as they leave. They never descend into the player band.
- **Lancer:** exits sideways after each shot as above; if killed
  during the peek, the red dart for that visit simply never fires.
- **Death:** a loop bursts in place with a small outward debris puff
  (≤40px radius) that does not obscure the ribbon; the lancer drops
  straight down 120px/s with a slow tumble (≤120°/s), despawning
  below y=680. No death cancels or converts bullets — pink already
  emitted stays rideable.

### Player pressure intent

- **Denies:** almost nothing, deliberately (T1–T2). The lancer's peek
  anchors deny the far side pockets at y≈168 for 2s at a time, and
  the red dart denies standing still wherever it was aimed.
- **Invites:** stepping up-screen toward the ribbon's edge at
  y≈300–450 and travelling with it left-right on the 6s period —
  grazing on purpose. The loops' low, slow sine keeps the food
  visibly reachable; bottom-centre camping is punished only by the
  red dart and by earning nothing, which is the correct first lesson.

### Placement notation (Claude-buildable)

```
PLACE   ribbon_lesson
  SPAWN loop_A at (-30,92) t=-0.5   # placeholder loop popcorn, ribbon head
  MOVE  loop_A sine x=180+90*sin(2pi*t/6) y=92+16*cos(2pi*t/6) t=0..12
  SPAWN loop_B at (390,132) t=5.5   # mirrored ribbon head
  MOVE  loop_B sine x=180-90*sin(2pi*(t-6)/6) y=132+16*cos(2pi*(t-6)/6) t=6..12
  SPAWN lancer side=alternate t=2,6,10        # placeholder lancer, red dart
  MOVE  lancer (-28,168)->(52,168) dur=0.7 ease=out   # mirror x for right side
  MOVE  lancer hold+aim dur=0.6; FIRE red dart speed=110 aimed
  MOVE  lancer (52,168)->(-28,168) dur=0.7 ease=in
  BANK  loops roll=18deg*cos(phase) toward travel, 0 at extremes
  BANK  lancer 10deg in / 0 aiming / 10deg out
  EXIT  loops climb -> (150,-40)/(210,-40) dur=1.2 ease=in t=12, emit off
  DEATH loop burst in place; lancer drops +y 120px/s; bullets unchanged
```

### ASCII placement diagram (pair phase, t≈7.5, widest centre gap)

```
y=0    ┌────────────────────────────────┐
       │  loop B                loop A  │
y=92   │ (90,132)~~           ~~(270,92)│  sine tracks, period 6s
       │    \ pink            pink /    │  ribbons = trails of the loops
y=168  │[lancer]                  [peek]│  red dart every 4s, alt. sides
       │      \      gap 140px   /      │
y=400  │        \   ← breath →  /       │
       │         graze the edge         │
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (bullet numbers per notation/tier table) |
|---|---|
| Teaching T1 | Loop A amplitude narrowed to x=110..250 (±70) and raised to y=84; loop B joins later and higher (t=7, y=116) so the pair overlaps less; lancer peek anchors pulled to the very edge (x=36/324) and its aim hold lengthened to 0.9s — red is shown, clearly, before it prices |
| GRAFT T2 | As written above; lancer aim hold 0.6s and peek anchors at x=52/308 put the red source visibly inside the field, pricing the side pockets |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
