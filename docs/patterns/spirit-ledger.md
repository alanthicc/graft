# PAT-011 — Spirit Ledger

- **Role:** boss phase / throw-escape
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 4-5 boss phase
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, throw-escape, squeeze, web, release

## Inspiration & honest limit
Akai Katana Shin phantom katana tunnel (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Akai_Katana · https://www.nintendolife.com/reviews/nintendo-switch/akai-katana-shin/

## Why it earns its place
The best moment is not finding the gap but cutting one. That is GRAFT’s throw identity at boss scale.

## Abstract geometry
Concentric pink webs with red spokes shrink the pocket; no permanent gap. Player builds plates inside, then throws to carve a lane between spokes.

## GRAFT translation
Web pink: graze inside shrinking pocket to charge. Red spokes price waiting and survive the throw, so lane aim matters. Throw-escape is the centrepiece, not a panic button.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN spirit_ledger(cycle=15s)
  RINGS every 1.8s 28 pink speed 120, gap rotates 40deg/ring; SPOKES 4 red speed 150
  SQUEEZE pocket r 120->45 over 10s; RELEASE ring gap widens 12-15s
  RULE throw clears pink in lane width 60, red spokes persist
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does cutting the lane feel like mastery?
2. Is stillness punished and the breath readable?

## Risks / watch items
Throw lane must be readable; if red spokes too dense, escape feels rigged. SHEAR blade vs web test.

## Enemy placement & movement choreography

Placement only — no new mechanic. Coordinates are 360×640, origin top-left,
x right, y down; player row ≈ y 540–580. One boss body plus two emitter
pods physically close the room while the web squeezes: the player should
*see* the pocket shrink in the enemy placement before the rings prove it.
Catalogued only; placeholder boss phase, not Pale Admiral work (Admiral
hold stands).

### Roster & roles
| Actor | Placeholder family/part | Role in placement |
|---|---|---|
| Boss hull | boss body (placeholder heavy) | Centre-top anchor; ring/spoke origin, owns the middle |
| Ledger pod L/R | pod-family emitter part (placeholder) | Flank anchors that walk the walls inward during the squeeze |
| Adds | — none | No popcorn; a third actor inside a shrinking pocket is noise, not pressure |

Pods are phase emitters, not separate HP targets in this pattern — no
part-disable is implied; they move, they do not die early.

### Spawn entry & formation geometry
- t=0.0–2.0s: boss descends (180, −120) → (180, 140), ease-out cubic,
  ~130 px/s average. Pods enter separately from the upper corners,
  (−40, 60) / (400, 60), arcing in over 2.2s ease-in-out (~110 px/s peak)
  to flank anchors (70, 185) / (290, 185), banking into the arc.
- Formation is a wide triangle: boss high centre, pods lower and wide.
  First ring fires only after all three settle + 0.6s breath, so the
  player reads "wide room, closing later" before the web starts.

### Paths, anchors, waypoints (15s cycle, tied to bullet phases)
Movement is authored to the notation's squeeze/release, never reactive:
| Cycle time | Bullet phase | Boss | Pods L/R | Intent |
|---|---|---|---|---|
| 0–2s | settle, first rings | (180, 140), sway x ±14, T=6s | (70, 185)/(290, 185) | Wide room; pocket r≈120 is honest |
| 2–10s | squeeze r 120→45 | drifts 180→152→208→180 (slow sine, ~15 px/s peak), sinks to y=158 | walk inward/down to (105, 232)/(255, 232), ~7 px/s average, ease-in-out | Walls close; corners die first, then mid-field |
| 10–12s | peak hold, throw window | holds (180, 158), sway damps to ±6 | hold (105, 232)/(255, 232), slow radial pulse ±5px, T=2s | Stillness priced by spokes; throw lane is the exit |
| 12–15s | release, gap widens | rises to (180, 128) | retreat out/up to (64, 178)/(296, 178), ~28 px/s ease-out | Room reopens visibly; breath you can see |

- Pod inward walk is continuous and slow — no steps, no lunges. Their
  descent to y=232 puts pod bodies inside the upper third of the player's
  escape space, so at peak the throw lane must be aimed *between* pods
  and spokes, not just through pink.
- Boss lateral drift during squeeze is offset against the ring gap's
  40°/ring rotation, so the gap and the boss never line up into a free
  vertical camp under the hull.

### Speeds, easing, banking
- Entry ~110–130 px/s ease-out; squeeze transit deliberately glacial
  (~7 px/s pods, ~15 px/s boss drift) — pressure comes from geometry
  closing, not from anything darting. Release retreat is the fastest
  in-cycle move (~28 px/s) so relief reads instantly.
- Banking: pods bank ~10° toward travel on entry and release, flatten to
  ~3° during the inward walk (noses angled slightly toward centre, like
  bookends closing). Boss banks ≤5° with its drift. No wiggle, no hover
  jitter; the ±5px peak pulse is a slow breath, not a shake.

### Parts / pods movement
Pods are the moving walls: mirrored paths, always symmetric, so the
pocket's centre stays readable even as it shrinks. If a pod path ever
asymmetrises in a variant, the pocket centre must still be authored —
never let it wander by accident.

### Exit / death effects
- Phase end (boss survives to next phase): during a release window pods
  retract up-and-out along their entry arcs and exit top corners over
  1.5s; boss rises to its next-phase anchor. No fire from pods while
  exiting.
- Boss death: mid/end-boss shake only (house rule); pods lose station,
  drift outward-down ~60 px/s and break up, web emitters stop with the
  hull. Slomo only if this is the final boss death. No bullet-cancel
  beyond existing throw rules.

### Pressure intent
The triangle denies the room in order: pods take the corners, the web
takes the middle distance, red spokes price the centre seat that remains.
Because placement closes at the same rate as the pocket (r 120→45), the
player feels one squeeze, not two systems. Release placement (pods out,
boss up) makes the breath geographic — you can *go* somewhere again.

### Placement notation
```
PLACE spirit_ledger(360x640, origin TL, cycle=15s)
  ENTRY boss (180,-120)->(180,140) 2.0s ease-out; pods (-40,60)/(400,60)
        ->(70,185)/(290,185) 2.2s ease-in-out arc; +0.6s breath, no fire
  SQUEEZE 2-10s: boss x 180->152->208->180, y->158; pods ->(105,232)/(255,232) ~7px/s
  PEAK 10-12s: boss hold (180,158) sway+-6; pods hold, pulse +-5px T=2s
  RELEASE 12-15s: boss ->(180,128); pods ->(64,178)/(296,178) ~28px/s ease-out
  BANK pods ~10deg entry/release, ~3deg squeeze; boss <=5deg; mirrored pods always
  EXIT pods out top corners 1.5s on phase end; boss death: shake, pods drift out-down
```

### Diagram (peak squeeze, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │           [ BOSS ]           │  y≈158  rings + red spokes
       │      ○ web   │   web ○       │
       │   (POD)      │      (POD)    │  y≈232  pods = closing walls
       │      ╲   pocket r≈45  ╱      │
       │       ╲   ┆ throw ┆  ╱       │  lane between spokes
       │        ╲  ┆  lane ┆ ╱        │
       │           ▲ player           │  y≈540–580
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```

### Tier-variant placement changes
- **GRAFT T4:** as above — pods stop at (105, 232)/(255, 232), boss peak
  y=158, release a full 3s with pods retreating to x 64/296.
- **Mk.II T5:** walls close further and lower: pods to (118, 252)/(242, 252)
  at peak (~9 px/s walk), boss sinks to y=175 and drift widens to
  180→140→220→180, so the pocket centre itself travels. Release retreat
  only to (78, 195)/(282, 195) — the room never fully reopens between
  cycles. Breath timing is kept; it is the *geography* of the breath
  that shrinks, per the tier table's pocket column.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
