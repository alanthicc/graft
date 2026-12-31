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

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
