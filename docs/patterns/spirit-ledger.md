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

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
