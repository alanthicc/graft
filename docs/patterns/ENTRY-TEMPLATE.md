# PAT-### — <Pattern name>

- **Role:** wave / heavy / mid-boss phase / end-boss phase / rival
- **Tier(s):** Teaching T? · GRAFT T? · Mk.II T? (rate each variant)
- **Stage home:** <where each variant belongs>
- **Status:** catalogued / in-game / pat-approved
- **Tags:** sweep, fan, pink-ride, red-fence, throw-escape, …

## Inspiration & honest limit
Source game/encounter, what shape was extracted, sources consulted.
Abstraction or measured timings? Classics are foundation, not template.

## Abstract geometry
Emitters, streams, sweep/period, safe pocket, breath/squeeze, failure mode.

## GRAFT translation
What pink does (ride/graze/graft), what red does (fence/price/climb cut),
where the throw-escape/release beat is, which existing rules it uses.
No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN <slug>(cycle=…s)
  EMITTERS …
  STREAMS  pink/red assignment
  PHASES   timings, speeds, emit intervals
  RULES    existing GRAFT rules only
```

## Enemy placement & movement choreography (required)
A pattern entry is incomplete without where the enemies are and how they
move while it runs. Bullet notation alone does not earn a place.

- **Roster / roles:** every enemy/part, family placeholder (popcorn
  diver/loop/sweep, pod, lancer, gunship/heavy, carrier, boss part),
  what job it does (feeder, fence, carrier-cancel, part-disable, rival).
- **Spawn:** entry point + timing for each enemy (edge, coordinates,
  stagger), telegraph/chevron if it enters fast or from the side.
- **Formation geometry:** spacing, offsets, symmetry, who is the anchor.
- **Movement:** paths/anchors/waypoints in 360×640 coordinates, speeds
  (px/s), easing (linear / ease-out settle / sine sway / orbit), banking
  (deliberate and readable: bank toward travel and follow fire sweeps,
  never random wiggle).
- **Phase repositioning:** where each enemy moves in each bullet phase,
  tied to the phase names in the notation — the pocket must move because
  the enemies move, not only because bullets do.
- **Carriers / parts:** how cancel-carriers cross, how parts orbit,
  detach, or change anchor when a sibling part dies.
- **Exit / death:** despawn path, death effect on pattern (stream stops,
  cancel radius, breath), what happens if the player ignores it.
- **Pressure intent:** what space the placement denies, what space it
  invites, where the rich seat and safe seat are, anti-camp consequence.

Placement notation (Claude-buildable):
```
PLACE <slug>
  SPAWN  t=… <role> at (x,y) [stagger …]
  MOVE   <role> (x,y)->(x,y) @ …px/s ease=… bank=…
  ANCHOR <role> (x,y) sway ±… period …
  PHASE  <name>: <who repositions where>
  EXIT   <role> … / DEATH <role> -> …
```
ASCII placement diagram (top = spawn edge, y down, mark anchors + paths):
```
y=0    . . . . . . . . .
       . . [E] . . [E] . .
y=320  . . . . . . . . .
y=545  . . . . P . . . .   P = player row
```
Tier-variant placement changes: what moves faster / wider / extra enemy
per tier — placement escalates before density does.

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|

## Variants
Teaching / GRAFT / Mk.II numbers table.

## What to feel for (Pat flight)
Numbered questions his flight answers.

## Risks / watch items
Camping, HOLLOW siphon, SHEAR stack, readability, tankable red.

## Simulator / proof
Link to simulator HTML or freeze frames. Static tool ≠ feel verdict.

> File location: `waves/<slug>.md` for enemy waves, `bosses/<slug>.md` for boss/mid-boss/rival. Never mix; hybrids primary + crosslinks.
