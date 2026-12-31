# PAT-009 — Point-Blank Tithe

- **Role:** heavy / greed
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 4 heavy
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** heavy, greed, pink-ride, red-fence, point-blank

## Inspiration & honest limit
Ketsui proximity chip scoring (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/index.php?title=Ketsui:_Kizuna_Jigoku_Tachi&oldid=19809

## Why it earns its place
Ketsui pays you for fighting point-blank. GRAFT pays for grazing close—this heavy makes the rich seat literally under its guns.

## Abstract geometry
Heavy descends to mid-screen, downward pink fan with safe pocket directly beneath core; side red streams fence retreat. Pocket moves with heavy sway.

## GRAFT translation
Pink fan edges grazed from beneath core = fastest climb. Red side streams price leaving late. Throw upward is escape + damage; staying is the tithe.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN point_blank_tithe(cycle=12s)
  HEAVY y 150->230 sway +-60 period 4s; fan 11 pink +-40deg emit 0.16 speed 150
  RED side streams x=60/300 downward speed 170 emit 0.5
  RELEASE heavy rises 10-12s, fan stops
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Is beneath-the-guns thrilling or just optimal?
2. Is stillness punished and the breath readable?

## Risks / watch items
SHEAR stack under core may trivialise; test SHEAR/HOLLOW specifically. Collision fairness at pocket.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
