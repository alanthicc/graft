# PAT-007 — Two-Colour Gate

- **Role:** stage wave / fence
- **Tier(s): Teaching T3 · GRAFT T5**
- **Stage home:** stage 3 wave → stage 4
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, fence, pink-ride, red-price, choice

## Inspiration & honest limit
Ikaruga polarity waves (abstracted, no switch imported). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://compendium.tallmove.com/mechanics/polarity-switching · https://www.nintendolife.com/reviews/switch-eshop/ikaruga

## Why it earns its place
Ikaruga proves two colours can carry a whole stage. GRAFT already has two colours with different jobs—this wave makes position, not a button, the switch.

## Abstract geometry
Alternating pink and red curtains with offset gaps; gap side flips each curtain. Mixed curtain at peak forces choosing ride lane vs safe lane.

## GRAFT translation
Pink curtain gap is the rich lane (graze both edges, climb); red curtain gap is safe but poor. No polarity switch—your feet choose. Throw opens pink curtain, never red.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN two_colour_gate(cycle=16s)
  CURTAINS every 2.6s speed 135, gap 70px alternating x=110/250
  SEQUENCE pink, red, pink, mixed(pink left/red right), release
  RULE red curtain unthrowable; pink curtain throw-clears locally
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you choose the rich lane on purpose? Is the choice legible at speed?
2. Is stillness punished and the breath readable?

## Risks / watch items
Colour readability freeze-frame gate. Mixed curtain at T5 only.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
