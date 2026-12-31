# PAT-003 — Growing Armour

- **Role:** stage wave / power fantasy
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 1 late → stage 2
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, pink-ride, crescendo, full-shell

## Inspiration & honest limit
Batsugun transformation/level-up waves (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://retrocean.com/arcade/batsugun/

## Why it earns its place
Batsugun lets the ship visibly grow; GRAFT’s shell already is that growth. A wave that feeds plates in a crescendo sells the fantasy.

## Abstract geometry
Three popcorn arcs left-centre-right, each denser, feeding a heavy that drops a pink fan. Pressure rises by generosity, not speed.

## GRAFT translation
Pink arcs are plate food; killing the heavy opens a pink fan to ride at full shell and start the climb. Red pair from heavy wings fences the greedy centre. Throw-escape after fan peak.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN growing_armour(cycle=18s)
  WAVES arcs at 0/5/10s, 8/12/16 popcorn, pink aimed speed 115
  HEAVY at 13s (180,110), fan 9 pink +-32deg emit 0.22s, red pair +-18deg
  RELEASE 17-18s no emit
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T2/T3** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does full shell feel earned, then tempting to hold?
2. Is stillness punished and the breath readable?

## Risks / watch items
Too generous = extends trivial; cap plates per arc. SHEAR short range may farm heavy safely—test.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
