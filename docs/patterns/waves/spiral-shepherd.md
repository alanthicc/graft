# PAT-026 — Spiral Shepherd

- **Role:** stage wave / popcorn spirals herded by a heavy
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** GRAFT stage 4 wave; Mk.II stage 5 pre-boss /
  stage 4 peak
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, spiral, herding, pink-ride, red-price, throw-escape

## Inspiration & honest limit
Mushihimesama / Futari spiral identity — dense rotating spiral
streams (Maniac's many slower bullets, Ultra/God spiraling streams)
with popcorn traffic threaded through them — abstracted. Sources
establish Futari's modes and spiral reputation, not frame data for
any specific wave: geometry, timings and numbers below are
GRAFT-native abstractions for a test, not measured timings or a copy.
Classics are foundation, not template; pink/red jobs change the
pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Mushihimesama_Futari ·
https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama

## Why it earns its place
The library's rotating-pocket wave: safety is a channel between
spiral arms that moves because the shepherd heavy moves, and popcorn
files are herded through the same channel the player rides. It tests
tracking a moving pocket under density — the stage 4/5 skill — while
staying one readable idea.

## Abstract geometry
A heavy anchors top-centre, swaying slowly, emitting a two-arm pink
spiral rotating at a steady rate; the channel between arms at the
player row is the pocket, sweeping side to side as the spiral turns
and the heavy sways. Loop popcorn enter from both sides and curve
around the heavy — herded by its position — emitting aimed pink only
as they cross two "gate" arcs, so their fire pulses in rhythm with
the spiral. Every ~6s the heavy repositions and the spiral reverses
through a brief widened channel: the authored breath. Failure mode
is tracking the arm instead of the channel, or crossing an arm to
chase popcorn.

## GRAFT translation
Spiral arms are pink: riding inside the channel grazing both arm
walls is the richest sustained ride in the library. A red spoke
segment rides one arm — crossing that arm to shortcut the channel
sweep, or to chase herded popcorn, is priced. Popcorn aimed fire is
pink and pulses on the gates, so the channel's danger rhythm is
learnable. Throw clears a local pink lane across an arm if the
channel is lost; the red spoke survives, so the shortcut stays
priced even on escape.
Existing rules only: pink graze grafts a plate and at full shell
climbs toward ×12, red cracks a plate and (test preset) knocks the
climb down one whole number past ×6, core contact lethal, throw
clears pink locally and is the escape. No new mechanic without Pat's
word.

## Notation (Claude-buildable, 360×640)
```
PATTERN spiral_shepherd(cycle=24s, 4x sweep 6s)
  SHEPHERD heavy top-centre sway, 2-arm pink spiral emit 0.09s/arm
           speed 145, rotation 28deg/s; red spoke segment on arm A
           every 3rd emit cycle, speed 145
  POPCORN  loop files curve around shepherd, aimed pink emit 0.40s
           only inside gate arcs (see placement), speed 140
  CHANNEL  pocket between arms at player row ~50px, sweeping;
           reversal breath last 1.2s of each 6s sweep, channel ~85px
  RULES    pink ride = channel walls; red = price of crossing arm A
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~105/s, ≤250 | 135–155 | 50px channel, must track | 0.7s | ~38%, inside the ride | channel walls rich, centre safe | none; execution | **T4** |
| Mk.II | ~135/s, ≤330 | 155–180 | 32px channel, must track | 0.55s | ~48%, red inside the ride | holding channel is the dare | none; greed judgement | **T5** |

Rated by hardest sustained demand, not average (README rule): the
mid-sweep channel at full rotation sets the tier; reversal breaths
are authored release windows, not discounts.

## Variants
| Variant | Spiral emit/speed/rotation | Popcorn | Channel | Reversal breath |
|---|---|---|---|---|
| GRAFT T4 | 0.11s/arm, 135, 24°/s | files of 5, gate emit 0.48s | 50px | 1.4s, channel 90px |
| Mk.II T5 | 0.09s/arm, 145, 28°/s | files of 6, gate emit 0.40s, +1 file/sweep | 32px | 1.2s, channel 70px |

Variants differ by emit interval/speed/red share and placement
(below), never by removing the reversal breath.

## Stage placement
GRAFT T4 as a stage 4 baseline wave, once layered patterns and
throw fluency are assumed. Mk.II T5 as stage 5's pre-boss wave or a
stage 4 peak — severe, but its reversal breath keeps it a wave, not
a boss phase. Never stage 3 or earlier: a tracked 50px channel is
not a teaching tool.

## What to feel for (Pat flight)
1. Is the channel readable as a *place* you ride, or do you read
   individual bullets? Does it sweep at a pace your hands trust?
2. Do the herded popcorn feel like part of the spiral's rhythm, or
   like noise added on top?
3. Is the red spoke clearly the price of crossing, seen before you
   commit?
4. Does the reversal breath land as relief, and is re-entering the
   channel after it fair?

## Risks / watch items
- Readability at density: spiral arms must stay distinct ribbons —
  freeze-frame check; if arms merge into soup, cut emit before speed.
- Red tankable check: crossing arm A through the spoke at full
  shell past ×6 must cost more than riding the sweep out.
- HOLLOW siphon: channel centre pays nothing; climb only on arm-wall
  graze. SHEAR stack: point-blanking the shepherd under its own
  spiral must not be the safe line.
- Popcorn bodies must never enter the channel at the player row —
  herded paths stay in the upper field (placement below).
- Reversal fairness: rotation direction flip must be telegraphed by
  the shepherd's reposition, never instant.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives
the shepherd its sway/repositioning and the popcorn their herded
curves and gates; spiral emit, rotation and cycle timings above are
unchanged, and no new attacks are added. Family assignments are
placeholders until Pat assigns named enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Shepherd heavy / gunship (placeholder) | Spiral emitter and herding anchor; its sway + repositioning moves the channel and bends popcorn paths | 1 |
| Loop popcorn (placeholder) | Herded files curving around the shepherd; aimed pink only inside gate arcs | files of 5–6, alternating sides |
| Lancer, carrier, pod, boss parts | **None.** No carrier — reversal breath is authored by repositioning; no lancer, red lives only in the spiral spoke so the crossing price has one source | 0 |

### Spawn, formation geometry, and paths

**Shepherd.** Spawns at (180,−56) at t=0, descends to anchor
**(180,118)** over 1.6s ease-out; spiral live from t=1.6 (settle,
no extra delay — the first sweep is the gentlest, rotation ramping
0→24°/s over t=1.6–3.0). At anchor it sways x = 180 + 52·sin(2πt/12)
(peak ≈27px/s) with a shallow bob y = 118 + 10·sin(2πt/6). The sway
period (12s) is deliberately *not* the sweep period (6s): channel
sweep and anchor sway drift in and out of phase, so the pocket's
path never exactly repeats within the 24s cycle.

**Repositioning / reversal.** At t=6, 12, 18 the shepherd makes a
committed move to the opposite sway extreme — e.g. t=6:
(232,118)→(128,132) over 1.2s ease-in-out — while spiral rotation
decelerates through zero and reverses (the breath: channel widens
to ~85px as arms straighten). The move *is* the telegraph: body
travels, then rotation flips. Sway resumes from the new extreme.

**Herded popcorn.** Files alternate sides each sweep: left files
t=2, 14 from (−24,180); right files t=8, 20 from (384,180); stagger
0.36s, spacing along path ≈38px, speed ≈118px/s. Path is a curve
around the shepherd's *current* anchor: left file waypoints
(−24,180) → (70,150) → shepherd-relative (anchor + (−86,−6)) →
(anchor + (0,−74)) over the top → (anchor + (86,−6)) → exit
(384,150). Because waypoints 3–5 are anchor-relative, the file
visibly bends around wherever the shepherd has swayed — herded, not
railed. Paths stay y≤210, well above the channel ride line.

**Gate arcs.** Popcorn emit aimed pink only while inside two gate
arcs: within 100px of the shepherd anchor *and* on its lower-left
or lower-right quadrant. In practice each file fires a 3–4 shot
pulse as it rounds the shepherd's shoulder, timed to the spiral's
rotation phase — danger pulses, then quiet, on a learnable beat.

### Banking

- Shepherd banks toward sway travel, up to 10° at sway peaks,
  reversing sign with sway; during repositioning it banks 16° into
  the committed move, flattening as rotation reverses — the breath
  reads in the hull before the arms straighten.
- Popcorn bank tangentially to their curve, steepest (26°) rounding
  the shepherd's shoulder, flattening on entry/exit straights.
  Left and right files bank in opposite signs around the top.
  No wiggle; path tangent sets roll.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Sweep 1, 0–6s | Shepherd settles (180,118), rotation ramps up, sway begins; left popcorn file herds around it t=2; channel establishes and sweeps |
| Reversal 6s | Shepherd commits to opposite extreme over 1.2s, rotation flips through zero, channel widens — breath; right file enters t=8 into the new rotation |
| Sweeps 2–3, 6–18s | Sway/rotation phase drift makes each channel path differ; files alternate sides t=8, 14; red spoke rides arm A throughout |
| Sweep 4 + exit, 18–24s | Last reversal t=18, right file t=20; spiral emit stops t=22.5, shepherd climbs out, arms drift off; field empties |

### Carrier / parts movement

No carrier, no detachable parts. The spiral emitter is fixed to the
shepherd hull: sway moves the spiral origin ±52px, which is half of
what makes the channel track-worthy. Popcorn anchor-relative
waypoints update from the shepherd's live position; if the shepherd
dies (below), waypoints freeze at its last anchor and files finish
their curves around empty space.

### Exit / despawn / death

- **Popcorn:** survivors exit the opposite side at y≈150, despawn
  40px off-screen; killed popcorn burst in place (≤36px), emitted
  pink unchanged, file slot stays empty.
- **Shepherd death:** heavy HP class, not expected inside 24s.
  If killed, spiral emit stops instantly (arms in flight stay
  lethal, red spoke included), popcorn finish their curves without
  gate fire, and the wave deflates to a graze harvest of the
  drifting arms — a strong reward priced by firing up through the
  channel. Hull breaks and sinks slowly (40px/s) clear of the ride
  line.
- **Shepherd exit:** emit off t=22.5, climbs (anchor)→(180,−56)
  over 1.4s ease-in; last popcorn exits by ≈23.5; breath is real.

### Player pressure intent

- **Denies:** the spiral arms themselves (pink walls, red spoke on
  arm A), the top band around the shepherd and herded curves, and
  any fixed bottom position — the channel sweeps the full width
  over a sweep.
- **Invites:** riding the channel at y≈440–580 tracking its sweep,
  grazing both arm walls; stepping up-channel toward the shepherd
  is the rich seat (denser graze, gate pulses closer). Safe seat =
  channel centre low; rich seat = channel walls / up-channel.
  Stillness is punished absolutely: the arm arrives at any fixed
  point within one sweep.

### Placement notation (Claude-buildable)

```
PLACE   spiral_shepherd
  SPAWN shepherd at (180,-56) t=0
  MOVE  shepherd -> (180,118) dur=1.6 ease=out; spiral live t=1.6
        rotation ramp 0->24deg/s t=1.6..3.0 (Mk.II 28deg/s)
  MOVE  sway x=180+52*sin(2pi*t/12), bob y=118+10*sin(2pi*t/6)
  PHASE reversal t=6,12,18: MOVE to opposite sway extreme dur=1.2
        ease=inout, rotation decel->reverse, channel widens ~85px
  SPAWN loop x5 files L t=2,14 at (-24,180) stagger=0.36
  SPAWN loop x5 files R t=8,20 at (384,180) stagger=0.36
  MOVE  loop L (-24,180)->(70,150)->anchor+(-86,-6)->anchor+(0,-74)
        ->anchor+(86,-6)->(384,150) speed=118  # mirror x for R
        # aimed pink emit=0.40 only in gate arcs: <100px of anchor,
        # lower quadrants; paths stay y<=210
  BANK  shepherd <=10deg sway, 16deg reposition; loops tangential
        <=26deg at shoulder
  EXIT  emit off t=22.5; shepherd climbs out dur=1.4 ease=in
  DEATH shepherd -> spiral stops, arms stay lethal, gate fire off
```

### ASCII placement diagram (mid-sweep, t≈4)

```
y=0    ┌────────────────────────────────┐
y=118  │        ○ [SHEPHERD] ○          │  sways ±52px, spiral origin
y=180  │ loop file ↷  around  ↶         │  herded curve, gate pulses
       │    ╲ arm A (red spoke) ╱       │
y=320  │     ╲   channel    ╱ arm B     │  arms rotate 24–28°/s
y=470  │       [ channel ~50px ]        │  pocket sweeps full width
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
  reversal every 6s: shepherd commits across, channel widens = breath
```

### Tier-variant placement changes

| Variant | Placement change (spiral/popcorn per Variants) |
|---|---|
| GRAFT T4 | As written: anchor (180,118), sway ±52px/12s, files of 5 at 118px/s, reversal move 1.2s with 1.4s breath |
| Mk.II T5 | Shepherd lower and wider: anchor (180,134), sway ±68px on 10s period (channel sweep faster, arms reach deeper); files of 6 at 132px/s, curve tighter to hull (anchor offsets ±74px, top −62px) so gate pulses land closer to the channel; reversal move 1.0s, breath 1.2s; extra popcorn file at t=11 from the side opposite the sweep |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT
translation, move/graze/throw. Static tool ≠ feel verdict.

## Build checklist
- [ ] Tier matches slot: T4 stage 4 wave, Mk.II T5 stage 5 pre-boss
- [ ] Pink arms brightest ribbons, red spoke punctuation; freeze-frame
      check that arms never merge into soup
- [ ] No camp spot: arm reaches any fixed point within one sweep
- [ ] Channel centre pays nothing; no HOLLOW climb without wall graze
- [ ] Red spoke cannot be tanked free at full shell past ×6
- [ ] Throw-escape across an arm works; red spoke survives it
- [ ] Placement choreography present; channel moves by sway +
      repositioning; reversal telegraphed by body travel; popcorn
      paths stay above the ride line; exit empties the field
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping
