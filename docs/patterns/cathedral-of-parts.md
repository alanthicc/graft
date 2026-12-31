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

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
