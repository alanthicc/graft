# PAT-008 — Slow Bloom Ledger

- **Role:** heavy / squeeze+release
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 3-4 heavy
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** heavy, squeeze, release, cancel, greed

## Inspiration & honest limit
ESPGaluda Kakusei bullet-cancel scoring (abstracted, no slow-mo imported). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Espgaluda

## Why it earns its place
Galuda’s genius: dense fire becomes score when cancelled at the right moment. GRAFT’s throw is already that verb—this pattern prices its timing.

## Abstract geometry
Heavy seeds slow dense pink bloom spirals; bloom density peaks, then a red aimed volley. Killing/throwing at peak converts field; early = safe, late = rich and dangerous.

## GRAFT translation
Pink bloom is a bank: graze to climb, throw at peak to cash one-rule clear. Red volley is the deadline. No slow-mo mechanic added; existing throw guard is the window.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN slow_bloom_ledger(cycle=14s)
  SPIRAL 2 arms pink speed 105 emit 0.09, arm gap 46px
  PEAK 9s red aimed x5 speed 165; RELEASE 11-14 spiral stops
  RULE throw clear pays one-rule; red survives throw
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you wait for peak or cash early? Does waiting feel priced?
2. Is stillness punished and the breath readable?

## Risks / watch items
Bank farming: bloom must expire/convert, boss clock. HOLLOW siphon in bloom is the known bug class—gate it.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
