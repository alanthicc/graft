# PAT-012 — Queen’s Rosary

- **Role:** finale boss phase
- **Tier(s): GRAFT T5 · Mk.II T6**
- **Stage home:** stage 5 boss / finale
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** finale, boss, orbit, squeeze, pink-ride

## Inspiration & honest limit
Mushihimesama Futari Queen/Spiritual Larsa pod circle (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama · https://www.hardcoregaming101.net/mushihime-sama-futari/amp/

## Why it earns its place
A circle of pods around the queen: beauty and menace in one silhouette, safespot between pods that must be tracked as they move.

## Abstract geometry
Ring of 8 pods orbits boss, each emitting short streams; pocket between two pods migrates. Final phase pods tighten and streams lengthen.

## GRAFT translation
Pod streams pink on outer arc (ride between pods), red from boss core through pocket centre at peak. Throw through pod gap to reset position. T6: pocket <28px, beat memorised.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN queens_rosary(cycle=18s)
  PODS 8 orbit r=105 period 9s, stream 3 pink emit 0.24 speed 160
  CORE red aimed pair every 1.6s speed 185 (T5) / 200 (T6)
  RELEASE pods open r=140 for 3s each cycle
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T5/T6** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Is the pocket trackable, or noise? Does T6 feel fair-hard?
2. Is stillness punished and the breath readable?

## Risks / watch items
Safespot camping between pods: orbit + core red must keep pocket moving. Density readability.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
