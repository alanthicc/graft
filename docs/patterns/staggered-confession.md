# PAT-004 — Staggered Confession

- **Role:** stage 1 boss / teach parts
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 1 boss → stage 2 boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, teach, parts, red-fence

## Inspiration & honest limit
Battle Garegga Nose Laughin staggered destructible parts (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Battle_Garegga/Bosses

## Why it earns its place
A boss you pick apart one confession at a time: each part teaches an attack, destroying it disables that attack. Perfect first boss grammar.

## Abstract geometry
Four parts activate in sequence: aimed stream, side fan, ring, laser lane. Only two active at once; core exposed in breaths between activations.

## GRAFT translation
Pink from fans/rings to graft while learning; red only from the laser-lane part, teaching price last. Throw can delete a part’s pattern locally—escape and offence in one verb.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN staggered_confession(cycle=phase)
  PARTS A aimed pink 0.35s; B fan 7 pink; C ring 18 pink gap down; D red lane pair
  RULE max 2 parts active; part death disables its stream; core breath 2s between
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T2/T3** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Can a first player name what each part does after one fight?
2. Is stillness punished and the breath readable?

## Risks / watch items
Part HP walls; parts must die to a throw + short fire. No damaged-Warden confusion—this is a new heavy, not Warden.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
