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

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
