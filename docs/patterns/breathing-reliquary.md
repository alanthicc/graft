# PAT-006 — Breathing Reliquary

- **Role:** mid-boss / release
- **Tier(s): Teaching T3 · GRAFT T4**
- **Stage home:** stage 2-3 mid-boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** mid-boss, breath, release, parts

## Inspiration & honest limit
Battle Garegga Mad Ball active/dormant rhythm (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Battle_Garegga/Bosses

## Why it earns its place
A boss with a heartbeat: active ring attacks, dormant drift is the breath. Teaches patience and punishes greed during the wrong phase.

## Abstract geometry
Outer ring expands (active 6s: turret fans + aimed), retracts (dormant 4s: drift, core vulnerable). Random turret weapon choice within authored set.

## GRAFT translation
Active fans pink at edges, red aimed centre pricing full-shell holding. Dormant phase: ride leftover pink, throw at core, rebuild. Boss clock prevents dormant stalling.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN breathing_reliquary(cycle=10s)
  ACTIVE 0-6 ring r=95, fans 5 pink x2 emit 0.18 speed 140, red aimed 0.9s
  DORMANT 6-10 ring r=55, no emit, core x1.5 damage window
  RULE weapon choice seeded, never two red systems together
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T4** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you hold through active to throw in dormant, or bail early?
2. Is stillness punished and the breath readable?

## Risks / watch items
Random overlap unfairness: cap simultaneous systems. Dormant must not be a free camp—drift crosses player row lanes.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
