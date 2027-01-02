# PAT-013 — Little Executioner

- **Role:** rival / true-final phase
- **Tier(s): GRAFT T5 · Mk.II T6**
- **Stage home:** finale / rival return
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** rival, finale, duel, throw-escape, metronome

## Inspiration & honest limit
DoDonPachi Hibachi + Ketsui Evaccaneer DOOM small rival TLBs (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Hibachi · https://en.namu.wiki/w/%EC%97%90%EB%B0%94%EC%B9%B4%EB%8B%88%EC%96%B4%20%EB%91%A0

## Why it earns its place
The smallest boss is the scariest: a rival-sized craft, wing curtains own edges, core owns centre, rhythm not maze. GRAFT’s rival exam.

## Abstract geometry
Small mobile boss, two wing curtains crossing sides, core aimed clusters, spiral seam phase. Pocket migrates left-centre-right; desperation phase is a rhythm seam.

## GRAFT translation
Wing curtains pink: ride inner edge close to boss. Core cluster red prices centre holding. Throw sideways through curtain—pink cancels, red remains. Desperation: pink spiral seam is ride, red needle per beat prices staying.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN little_executioner(cycle=phase)
  WINGS curtains pink emit 0.10 speed 170; CORE red cluster x5 every 2.2s speed 190
  DESPERATION spiral 3 arms pink speed 185, red needle on beat 1.1s
  RULE boss clock; no part-disable; release breath 2s between phases
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T5/T6** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does it feel like a rival duel or a bullet hose?
2. Is stillness punished and the breath readable?

## Risks / watch items
Randomness must be seeded/authored—unfair random is not T6, it is noise. Admiral hold: catalogued only, no Admiral build implied.

## Enemy placement & movement choreography

Placement only — no new mechanic. Coordinates are 360×640, origin top-left,
x right, y down; player row ≈ y 540–580. One small rival craft, no parts,
no adds: all placement pressure comes from *where the rival perches* and
how deliberately it travels between perches. Catalogued only — this is a
placeholder rival, not Pale Admiral work and no Admiral build is implied
(Admiral hold stands).

### Roster & roles
| Actor | Placeholder family/part | Role in placement |
|---|---|---|
| Rival craft | rival/heavy single hull (placeholder) | Sole actor; wing curtains own the edges, core owns centre |
| Wing curtains | hull emitters, not parts | No part-disable (per notation); wings flex, they do not detach |
| Adds | — none | A duel. Any popcorn would break the rival read and the metronome |

### Spawn entry & formation geometry
- t=0.0–1.4s: rival drops from (180, −60) to first perch (180, 150) at
  ~210 px/s, then brakes hard — ease-out over the last 60px to a dead
  hover, nose dipping ~8° on the brake, wings flaring. It arrives like
  it means it, then is perfectly still for a 0.8s beat before curtains
  start. The stillness is the threat display; the player reads size,
  silhouette and perch before any bullet.
- "Formation" is one craft and the negative space around it: perch
  positions are chosen so curtain edges and core lane divide the field
  into left / centre / right pockets (below).

### Paths, anchors, waypoints (metronome, tied to bullet phases)
Authored perch cycle, seeded/fixed — never reactive tracking, never
teleporting. Movement happens *between* core clusters; the craft settles
before it fires, so every aimed cluster has a readable origin:
| Beat | Perch (anchor) | Transit | Fire while there |
|---|---|---|---|
| 1 | Centre (180, 145) | entry drop, brake | curtains open, first cluster |
| 2 | Left (95, 172) | 0.9s ease-in-out, ~160 px/s peak | cluster prices centre-right |
| 3 | Centre-high (180, 128) | 0.9s ease-in-out | curtains cross, pocket splits |
| 4 | Right (265, 172) | 0.9s ease-in-out, ~160 px/s peak | cluster prices centre-left |
| 5 | Centre (180, 145) | 0.9s ease-in-out | cycle repeats, mirrored next loop |

- Core cluster every 2.2s (per notation) fires from a settled hover:
  transit 0.9s + settle 0.4s + fire/hover ~0.9s. Curtains emit
  continuously, including during transit — the moving curtain origin is
  what sweeps the pocket left→centre→right, opposite the perch.
- Hover is not frozen: ±5px slow drift on a 2.8s sine, nose tracking
  down-field. Small enough that cluster origin stays honest, alive
  enough that it never reads as a turret sprite.
- Perches sit lower at the sides (y=172) than centre (y=145/128): when
  the rival takes a side, that side's curtain origin drops ~30px closer
  to the player and the far side opens — the pocket migrates away from
  the rival, and following it is the dance.

### Speeds, easing, banking
- Transit peak ~150 px/s ease-in-out (fast middle, soft arrival — it
  *lands* on each perch). Entry drop ~210 px/s with hard brake.
  Desperation repositioning (below) ~110 px/s, slower and heavier.
- Banking is the rival's body language and must stay deliberate and
  readable: bank 18–25° into lateral transit, nose yawed ~15° toward
  travel, then both unwind to level during the 0.4s settle *before* the
  cluster fires — bank says "moving", level says "about to shoot".
  Wings flex back ~10° under transit acceleration, flare on braking.
  No wiggle, no random juke: T6 is a memorised beat, not noise
  (see Risks).

### Phase repositioning
- **Curtain phase:** perch cycle above; each loop mirrors (left-first /
  right-first) so the pocket migration alternates direction.
- **Between phases:** existing 2s release breath — rival climbs to
  (180, 110), wings fold to half-span, curtains stop. High, small,
  quiet: the breath is visible in placement, not just bullet count.
- **Desperation (spiral seam):** rival returns to centre (180, 155) and
  stops perching; instead it flies a slow, tight figure-eight,
  x = 180 ± 30, y = 155 ± 14, period 4.4s (four red-needle beats per
  loop at 1.1s — seam rotation and craft motion share the metronome).
  Peak speed ~55 px/s — the spiral origin breathes around centre so
  the seam pocket migrates without the craft ever leaving the middle.
  Banking rolls gently ±12° with the eight, reversing at centre cross.
- **Final HP:** figure-eight tightens (±20 x, ±10 y) and drops to
  y=170; rival comes *closer* as it dies, curtains/seam origin nearer
  the player row. No new pattern — same seam, worse geography.

### Exit / death effects
- Phase transitions use the climb-and-fold breath above; the rival
  never exits the field mid-fight (a duel does not leave).
- Death: small craft, big punctuation — end-boss shake, and slomo only
  if this is the final boss death (house rules). Hull breaks along the
  wing roots, debris falls down-and-outward ~80 px/s clearing the
  player row; curtains/seam stop with the hull. No bullet-cancel
  beyond existing throw rules. If a non-final variant ever retreats
  instead, exit is a vertical climb at ~260 px/s during a release
  breath — catalogued as placement only, not a mechanic.

### Pressure intent
Perch geography is the pressure: side perch drops a curtain origin
toward the player and prices that half; centre-high perch splits the
pocket in two; the settle-before-fire rule makes the red cluster fair
while the ever-moving curtain origin punishes stillness. Riding the
pink inner curtain edge means staying near the rival's current half —
the rich seat follows the boss, so greed means chasing a duellist.

### Placement notation
```
PLACE little_executioner(360x640, origin TL)
  ENTRY drop (180,-60)->(180,150) 1.4s ~210px/s, hard brake, 0.8s still, then fire
  PERCHES centre(180,145) left(95,172) centre-high(180,128) right(265,172)
  TRANSIT 0.9s ease-in-out peak ~160px/s between clusters; settle 0.4s level before fire
  HOVER drift +-5px T=2.8s; curtains emit in transit, cluster only from settled hover
  BANK 18-25deg into transit, nose yaw 15deg to travel, unwind in settle; wings flex/flare
  BREATH 2s between phases: climb (180,110), wings half-fold, curtains stop
  DESPERATION figure-eight centre (180,155) x+-30 y+-14 T=4.4s; final HP tighten, y=170
  DEATH shake (+slomo if final), debris down-out 80px/s; no adds, no part-disable
```

### Diagram (perch cycle, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │        (centre-high)         │  y≈128
       │   (LEFT)  [RIVAL]  (RIGHT)   │  perches y≈172 / centre y≈145
       │      ╲  curtains  ╱          │  pink edges sweep pocket
       │       ╲   │red│  ╱           │  core cluster prices centre
       │    pocket migrates L-C-R     │
       │           ▲ player           │  y≈540–580
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```

### Tier-variant placement changes
- **GRAFT T5:** as above — side perches (95, 172)/(265, 172), transit
  peak ~160 px/s, settle 0.4s, desperation eight ±30/±14 at y=155.
- **Mk.II T6:** perches wider and lower — left (82, 188), right
  (278, 188), centre (180, 158), centre-high (180, 138) — curtain
  origins ~16px closer to the player and nearer the walls, shrinking
  the far-side pocket. Transit peak ~215 px/s over 0.75s, settle cut to
  0.35s (still authored, still level-before-fire; the read tightens,
  it does not vanish). Desperation eight widens to ±38/±16 at y=168,
  period 3.9s, so the seam origin travels further per needle beat.
  Breath climb and 2s duration are kept — T6 removes room, not relief.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
