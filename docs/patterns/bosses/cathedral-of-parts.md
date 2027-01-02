# PAT-010 — Cathedral of Parts

- **Role:** end-boss phase / parts
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 4 boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, parts, choice, red-price

## Inspiration & honest limit
Radiant Silvergun multi-part boss + colour chain discipline (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://compendium.tallmove.com/mechanics/polarity-switching

## Why it earns its place
Silvergun bosses are architecture: destroy parts in an order, the building changes. Order becomes strategy, not just DPS.

## Abstract geometry
Three tiers of parts: wing fans, shoulder rings, core laser. Destroying a tier changes remaining patterns (faster but sparser). Chain bonus for same-colour part order in source becomes plate economy here.

## GRAFT translation
Wing fans pink (ride), shoulder rings mixed, core red lane. Killing pink parts first = richer, harder; red part first = safer, poorer. Throw choice is order choice.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN cathedral_of_parts(phase)
  WINGS fan 7 pink emit 0.20; SHOULDERS ring 16 (4 red) 3.0s; CORE red lane 1.2s
  RULE each tier death: survivors +12% speed, -20% emit; breath 1.5s on tier death
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does kill order feel like a real decision?
2. Is stillness punished and the breath readable?

## Risks / watch items
HP wall risk: tier HP tuned to throw+fire, boss clock. Readability with three systems—freeze-frame gate.

## Enemy placement & movement choreography

Placement only — no new mechanic. Coordinates are 360×640, origin top-left,
x right, y down; player row ≈ y 540–580. The boss is architecture, so it
barely travels: the *geography* moves when parts die, and that repositioning
is the choreography. Catalogued only; this is a placeholder end-boss, not
Pale Admiral work (Admiral hold stands).

### Roster & roles
| Actor | Placeholder family/part | Role in placement |
|---|---|---|
| Core hull + red-lane turret | boss body (placeholder heavy) | High centre anchor; owns centre lane, last geography standing |
| Shoulder L/R | boss part, ring emitter | Mid-height inner anchors; mixed rings fence the centre |
| Wing fan L/R | boss part, fan emitter | Low outer anchors; pink fans price the corners |
| Adds | — none | No popcorn during this phase; three part systems are already the read |

### Spawn entry & formation geometry
- t=0.0–2.5s: whole assembly descends from (180, −150) to anchor
  (180, 150), ease-out cubic, ~120 px/s average decaying to hover. Wings start
  folded against the hull (tips at x 110/250) and unfold outward during the
  descent; shoulders rotate into place. No fire until settled + 0.5s breath,
  so the silhouette is read before it shoots.
- Settled formation is a shallow arc, wide and low at the edges:
  core (180, 150), shoulders (95, 165) / (265, 165),
  wings (45, 215) / (315, 215). Wing anchors sit 45px from each wall — the
  corners are inside fan range from the first second, not a free camp.

### Paths, anchors, speeds, banking
- **Assembly sway:** the whole arc sways as one rigid building,
  x = 180 ± 24, period 8s sine; y bob ±8, period 5.3s (offset so the two
  never peak together). Peak lateral speed ≈ 19 px/s — slow enough that
  bullet origins stay predictable, fast enough that a fixed seat drifts
  out of the pocket.
- **Part lag:** wings and shoulders follow the sway with a 0.3s phase lag
  and ±4px extra travel, so the building flexes instead of sliding like a
  sticker. Core turret yaws deliberately toward its lane (±20° over the
  1.2s lane cycle), telegraphing the red lane before it fires.
- **Wing fans** pivot ±18° on a 3.2s period, pivot leading the fan sweep
  by ~0.2s — banking follows the fire, per house rule. **Shoulder rings**
  rotate slowly (one revolution / 6s); their emitters orbit r=12 around
  the shoulder anchor, so ring origin breathes without wandering.
- **Banking:** hull banks toward sway travel, max ~6°, easing with the
  sine (no snap, no wiggle); wings counter-flex ~4° against it. Readable
  at game size: bank direction = where the building is heading next.

### Phase repositioning (tied to bullet phases)
Kill order is also *placement* order. On each tier death the existing 1.5s
breath is when survivors move — fire pauses/reduces per notation, and the
building visibly re-forms before the faster-but-sparser pattern resumes:
- **Wings die first (rich, hard):** shoulders slide out and down to
  (70, 195) / (290, 195) over 1.2s ease-in-out (~55 px/s peak), taking over the
  corners the wings priced; core drops to (180, 170). The arc flattens and
  lowers — less pink to ride, red/mixed closer to the player row.
- **Shoulders die first (safer, poorer):** wings rise and tuck in to
  (75, 180) / (285, 180) over 1.2s; core stays high at (180, 145). The
  building narrows, corners open up, pink fans become the main geography.
- **One side only dead:** the surviving side does *not* mirror across.
  Asymmetry is the point — the dead side becomes the greedy seat (closer
  to the surviving fan, inside the core lane's edge), the live side the
  safe seat. Assembly sway recentres toward the live side by ~15px.
- **Core alone:** core descends to (180, 195) and sway widens to ±36
  (period 6.5s); it is now a moving lane turret, not a building. Stillness
  is punished by the lane sweep crossing the whole player row.

### Exit / death effects
- Part death: emitter stops the same frame; plate blow-off only where
  flesh is bared (house rule), debris falls down-and-outward at ~90 px/s
  with the part's last sway velocity, clearing the playfield in ~2s.
  No bullet-cancel on part death beyond existing rules — the breath is
  the relief, not a cancel.
- Boss death: end-boss shake only (house rule), assembly sinks ~40px
  while breaking up, wings detach and tumble outward-down; slomo only if
  this is the final boss death.

### Pressure intent
Width is the pressure: low wings deny corners, shoulders fence mid-field,
core lane prices centre, so every seat is inside somebody's job. Sway
keeps the pocket migrating ~±24px; part deaths redraw the map mid-fight,
so the player re-reads geography after every kill instead of settling
into one memorised seat. Rich seat (near surviving pink fan, inside lane
edge) is the dangerous seat at T4+.

### Placement notation
```
PLACE cathedral_of_parts(360x640, origin TL)
  ENTRY assembly (180,-150)->(180,150) 2.5s ease-out; wings unfold; +0.5s breath, no fire
  ANCHORS core(180,150) shoulder(95,165)/(265,165) wing(45,215)/(315,215)
  SWAY assembly x=180+-24 T=8s sine, y+-8 T=5.3s; parts lag 0.3s; bank <=6deg to travel
  PARTS wing pivot +-18deg T=3.2s lead fan 0.2s; shoulder ring rot 6s/rev, emitter orbit r12
  ON tier_death: breath 1.5s; survivors reposition 1.2s ease-in-out ~55px/s
    wings_dead: shoulders->(70,195)/(290,195), core->(180,170)
    shoulders_dead: wings->(75,180)/(285,180), core->(180,145)
    core_alone: core->(180,195), sway +-36 T=6.5s
  DEATH part: emitter off, debris down-out 90px/s; boss: shake, sink 40px, wings tumble out
```

### Diagram (settled formation, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │          [ CORE ]            │  y≈150  red lane ↓ centre
       │    (SH)            (SH)      │  y≈165  mixed rings
       │  \WING/          \WING/      │  y≈215  pink fans ↙ ↘ corners
       │   ↙  pink      pink  ↘       │
       │        · pocket migrates ·   │  sway x 180±24
       │                              │
       │           ▲ player           │  y≈540–580
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```

### Tier-variant placement changes
- **GRAFT T4:** as above — anchor y=150, sway ±24, wings at y=215,
  reposition 1.2s inside the full 1.5s breath.
- **Mk.II T5:** building sits lower and wider: core (180, 170), shoulders
  (85, 185)/(275, 185), wings (38, 240)/(322, 240) — fans ~25px closer to
  the player row and anchors 38px from the walls, so corners shrink.
  Sway ±32, period 7s; reposition 0.9s at ~75 px/s (breath itself is
  never removed, only the transit inside it quickens). Core-alone descent
  to y=215, sway ±44. Same kill-order geography, less room to read it in.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
