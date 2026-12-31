# Pattern pilot — Suture Metronome

**Pilot question:** can Muse watch a great shmup encounter, extract its geometry, and translate it into GRAFT's pink/red system as a map + playable tool?

**Chosen source shape:** *Battle Garegga*'s Black Heart / vulcan trap — a rival-like boss whose signature is a duo of five-way bullet streams fanning back and forth, demanding a strict position and a right-left-right-left timed maneuver.

Sources consulted (design commentary, not frame-accurate reverse engineering):
- Dan Boland, "Black Heart" — duel quality, mixed attack box, vulcan trap as strict position + timed maneuver: https://danboland.net/2021/07/20/black-heart.html
- TV Tropes summary of the dual five-way sweeping streams and no-parts/full-force fight: https://TVTropes.org/pmwiki/pmwiki.php/ThatOneBoss/ShootEmUps

**Honest limit:** this is an abstraction from footage knowledge + written analysis, not measured PCB timings. Angles/speeds below are GRAFT-native design values for a test, not claims about Garegga's code. Pat's flight is the feel verdict.

## Why this one for GRAFT

1. **Duel, not wall.** A rival craft that goes offensive fits a future GRAFT rival/heavy better than a static turret.
2. **Metronome readability.** Two fans sweeping in phase create a moving safe pocket the player can *hear* — right, left, right, left.
3. **Pink/red transform it.** In the source every stream is hostile. In GRAFT the middle streams become food you ride and the edge streams become the fence that prices greed — same silhouette, opposite incentives. That is Pat's point: the system changes the pattern's job.

## Abstract geometry extracted

| Element | Shape |
|---|---|
| Emitters | 2 cannons, symmetric about centre |
| Streams | 5 per cannon, fixed fan spacing |
| Sweep | Both fans swivel together, periodic, fast |
| Safe pocket | Between/inside the fans; moves side to side on the sweep period |
| Pressure | Density is modest; precision demand is high because lanes are continuous |
| Breath/squeeze | Pocket widens at sweep extremes, narrows crossing centre |
| Failure mode | Wrong starting position fouls the whole timed maneuver |

## GRAFT translation — "Suture Metronome"

Playfield 360×640. Boss core at (180,104), cannons at (125,118) and (235,118) — 110px apart, ±55px from centre.

### Notation (Claude-buildable)

```
PATTERN suture_metronome(cycle=12s, loop)
  EMITTERS  L(125,118) R(235,118)
  FAN       5 streams/cannon, spacing 14°, base aim straight down
            + outward cant 4° (L −4°, R +4°)
  SWEEP     angle = A · sin(2π t / P), both cannons in phase
  STREAMS   i=-2..+2 per cannon
            |i|=2  → RED dart   (fence, 1.18× speed)
            |i|≤1  → PINK seed  (ride/graze/graft)
  PHASES
    0–4s   BREATH   A=18° P=2.4s speed 145px/s, emit every 0.115s
    4–8s   SQUEEZE  speed ×1.25, same sweep — pocket narrows faster
    8–10s  PRICE    i=0 stream turns RED (centre thread), speed ×1.10
    10–12s RELEASE  speed ×0.75, fans open — authored throw window
  RULES (existing GRAFT, no new mechanic)
    pink graze → plate graft; full shell graze climbs toward ×12
    red graze  → climb down one whole number past ×6 (test preset), plate crack
    any core contact → death (pink included)
    throw (≥6 plates) → clears pocket, escape; tap-throw never surges
```

### Numbers at a glance (GRAFT difficulty)

- Emission: 10 bullets / 0.115s ≈ **87 bullets/s**; typical on-screen ≈ 180–260 in the fan region.
- Pink speed 145px/s (181 squeeze, 109 release); red edge 171px/s (214 squeeze).
- Sweep ±18°, period 2.4s → pocket crosses centre every 1.2s: the right-left beat.
- Lane spacing at player row (y≈545, ~427px below cannons): 14° ≈ **104px** between stream centrelines before sweep; graze annulus is generous, core lane is not.
- Red share: 4 of 10 streams = 40% of bullets but only at fan edges — placement prices the outside, centre stays rideable until PRICE.

### Difficulty variants

| Variant | Emit | Speed | Sweep | Period | Use |
|---|---:|---:|---:|---:|---|
| Teaching | 0.160s | 118px/s | ±14° | 3.2s | First sighting, learn the beat |
| GRAFT | 0.115s | 145px/s | ±18° | 2.4s | Standard test |
| Mk.II pressure | 0.085s | 175px/s | ±22° | 1.9s | Return/rival escalation |

### What to feel for (Pat flight, when built)

1. Does riding the pink middle feel like *food*, or just dodging with extra steps?
2. Does the red fence make the outside feel priced rather than forbidden?
3. In PRICE, do you throw to escape the centre thread — or tank/graze through it?
4. Is the 1.2s beat readable without counting?

### Risks / watch items

- **Camping centre:** if PRICE is too weak, centre-bottom becomes home. PRICE centre-red + boss-clock anti-stall are the counters; do not add density first.
- **HOLLOW siphon:** must not climb without grazing in the pink river (known bug class).
- **SHEAR stack:** short-range blade + throw clear may trivialise SQUEEZE; test SHEAR specifically.
- **Readability:** pink seeds are the brightest objects; red darts smaller/faster punctuation. Freeze-frame check before tuning numbers.

## Simulator

`suture-metronome-simulator.html` — left canvas abstract all-hostile shape, right canvas playable GRAFT translation (move WASD/arrows/drag, Space throw, three difficulties). Static design tool only; not Godot code, not a balance verdict.
