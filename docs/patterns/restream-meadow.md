# PAT-005 — Restream Meadow

- **Role:** stage wave / ride+release
- **Tier(s): GRAFT T3 · Mk.II T4**
- **Stage home:** stage 2-3 wave
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, streaming, pink-ride, release, cancel

## Inspiration & honest limit
Mushihimesama Futari stage 4 streaming + bullet-cancel carriers (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama

## Why it earns its place
Density that feels generous: herd aimed fire one way, pivot, and a carrier death clears the field. Large rhythmic movement, stillness punished.

## Abstract geometry
Alternating side turrets + aimed popcorn streams; two large carriers cross. Player streams left, pivots right; carrier death cancels bullets (breath), second carrier smaller breath.

## GRAFT translation
Aimed streams pink: crossing near the stream wall is the graze ride. Turret rings carry one red segment pricing a mistimed pivot. Throw into carrier to force the cancel breath early at score cost.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN restream_meadow(cycle=20s)
  TURRETS x=40/320 rings 12, 1 red segment, every 3.2s speed 130
  POPCORN aimed pink emit 0.30s; CARRIERS at 6s/14s cancel-on-death radius 150
  PIVOT cue: turret ring gap flips side each cycle
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T4** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does the pivot feel like dancing or fleeing? Is the breath readable?
2. Is stillness punished and the breath readable?

## Risks / watch items
Cancel must not erase red—red survives, else pivot price vanishes. Bot camping check.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
