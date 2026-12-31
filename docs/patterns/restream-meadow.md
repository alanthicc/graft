# PAT-005 — Restream Meadow

- **Role:** stage wave / ride+release
- **Tier(s): GRAFT T3 · Mk.II T4**
- **Stage home:** stage 2-3 wave
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, streaming, pink-ride, release, cancel

## Inspiration & honest limit
Mushihimesama Futari stage 4 streaming + bullet-cancel carriers (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama

## Why it earns its place
Density that feels generous: herd aimed fire one way, pivot, and a carrier death clears the field. Large rhythmic movement, stillness punished.

## Abstract geometry
Alternating side turrets + aimed popcorn streams; two large carriers cross. Player streams left, pivots right; carrier death cancels bullets (breath), second carrier smaller breath.

## GRAFT translation
Aimed streams pink: crossing near the stream wall is the graze ride. Turret rings carry one red segment pricing a mistimed pivot. Throw into carrier to force the cancel breath early at score cost.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN restream_meadow(cycle=20s)
  TURRETS x=40/320 rings 12, 1 red segment, every 3.2s speed 130
  POPCORN aimed pink emit 0.30s; CARRIERS at 6s/14s cancel-on-death radius 150
  PIVOT cue: turret ring gap flips side each cycle
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T4** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does the pivot feel like dancing or fleeing? Is the breath readable?
2. Is stillness punished and the breath readable?

## Risks / watch items
Cancel must not erase red—red survives, else pivot price vanishes. Bot camping check.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives the
notated turrets, popcorn streams, and carriers bodies and routes;
ring size/red segment, emit rates, carrier timings (6s/14s), cancel
radius 150, and the pivot cue above are unchanged, and no new attacks
are added. Family assignments are placeholders until Pat assigns named
enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Side turrets (gunship/heavy parts, placeholder) | Anchored ring emitters at x=40/320; their gap side is the pivot cue | 2 |
| Sweep popcorn (placeholder) | Aimed pink stream files; the wall the player herds and rides | files of 6, alternating sides |
| Carrier (placeholder) | Large crossing body; death cancels bullets radius 150 (existing rule in this entry) | 2 (t=6, t=14) |
| Diver/loop popcorn, pod, lancer, boss parts | **None.** No lancer — red lives only in the turret rings, so the pivot price has one readable source | 0 |

### Spawn, formation geometry, and paths

**Turrets.** Left turret spawns at (−36,128) at t=−0.8s, right
mirrored at (396,128); each slides to its anchor **(40,128)** /
**(320,128)** over 0.8s ease-out (peak ≈140px/s settling), arriving
as the first popcorn file enters. At anchor they hold x and bob
vertically ±8px on a 3.2s period matched to the ring cadence
(y = 128 + 8·sin(2πt/3.2), peak ≈16px/s), recoiling 3px outward
(∓x) on each ring shot. They never leave their corners during the
wave — fixed landmarks the pivot is measured against. The ring gap
flips side each 3.2s cycle per notation; placement reinforces the cue:
the turret whose gap faces centre dips 10px lower (y→138) for that
cycle, the other rises to y=118, swapping over 0.6s ease-in-out
starting 0.5s before the ring fires. The safe side is literally the
lower turret — readable before the ring exists.

**Popcorn sweep files.** Files of 6, staggered 0.30s (matching the
aimed-pink emit cadence so body and bullet rhythm agree), entering
alternately: left files at t=0, 5, 10, 15 from (−24,72); right files
at t=2.5, 7.5, 12.5, 17.5 from (384,72). Each sweep flies a long
diagonal across the upper field: left file waypoints (−24,72) →
(120,150) → (260,210) → exit (384,300); right file mirrored. Path
speed ≈120px/s constant (ease only on entry, 80→120px/s over the
first 0.4s). Spacing along the path ≈36px. Aimed pink (emit 0.30s)
while between y=90 and y=260. One file is always crossing; the
alternation is what herds the aimed streams first one way, then the
other — the streaming the player rides. Files cross at y≈150–210,
above the player band, so bodies never collide with the ride line.

**Carriers.** Carrier 1 spawns at (−70,168) at t=6 and crosses
left→right at constant 55px/s on y=168, reaching centre (180,168) at
≈t=10.5 and exiting right (430,168) at ≈t=15 if unkilled. Carrier 2
spawns at (430,196) at t=14 and crosses right→left at 70px/s on
y=196, reaching centre at ≈t=17.6 and exiting left at ≈t=21 (after
the wave's 20s cycle ends; it leaves during the release). Carrier 2
is lower and faster, so its cancel breath is effectively smaller —
less time under it, closer to the ride line — with the cancel radius
itself unchanged at 150. Carriers do not fire; their threat is
positional (below) and their value is the cancel.

### Banking

- Sweeps bank toward travel: 20° into the diagonal, held steady
  through the crossing (the path bends only gently), easing to 10°
  on exit. Left and right files bank in opposite signs, so file
  direction is readable from silhouette before a bullet is aimed.
- Turrets roll 6° toward centre when dipped (gap side, inviting) and
  6° outward when raised — the pivot cue in body language, flipping
  with the same 0.6s ease as the dip. No wiggle; roll changes only
  on the cycle flip and the ring recoil.
- Carriers roll a slow, constant 4° toward travel for the whole
  crossing — heavy, deliberate, unbothered. Roll reverses sign for
  carrier 2's opposite crossing.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–6s stream left | Turrets anchor and start the dip/flip cycle; left then right sweep files herd aimed pink across. Player streams one way, rides the wall's edge |
| 6–10s carrier 1 | Carrier 1 crosses at y=168 through the stream field; files keep alternating above/behind it. Killing it (≈centre, t≈10) cancels radius 150 — the big breath. Throwing into it forces the breath early at score cost, per translation |
| 10–14s pivot | Ring gap flips side each cycle, turret dip cue leading by 0.5s; player pivots to the newly-safe side while files keep herding. Mistimed pivot meets the ring's one red segment |
| 14–20s carrier 2 + release | Carrier 2 crosses lower/faster at y=196 for the smaller breath; last right file at t=17.5; turrets stop rings at t=19 and retreat (below); carrier 2 exits left into the release |

### Carrier / parts movement

Carriers are single rigid bodies — no parts, no escorts, no fire.
Their crossing lanes (y=168, then y=196) pass through the popcorn
diagonals' band; popcorn pass behind/above them visually but paths
do not interact. Turret ring emitters are fixed to the turret bodies;
the dip/roll cue moves the whole turret, ring origin included, by at
most 10px — inside the ring's readability margin.

### Exit / despawn / death

- **Popcorn:** survivors exit through the opposite side at y≈300 and
  despawn 40px off-screen. None re-enters; each file is one crossing.
- **Turrets:** at t=19 rings stop; turrets slide back out the way
  they came — (40,128)→(−36,128) and mirrored — over 0.9s ease-in,
  gone by t=20. They are not expected to be killed (heavy HP class);
  if one is, it bursts in place and its rings simply stop — the
  other turret's cue continues alone.
- **Carrier death:** the cancel fires (radius 150, red survives per
  the watch item), and the hull breaks into two halves that drift
  apart along its travel axis at 40px/s while sinking 60px/s,
  despawning below y=680 or off-side. The wreck never blocks the
  breath it just bought.
- **Carrier unkilled:** exits the far side on schedule; no cancel,
  no penalty beyond the lost breath. Popcorn death: small burst in
  place (≤36px), emitted pink unchanged.

### Player pressure intent

- **Denies:** the top corners (turret anchors + rings), whichever
  side the current sweep file is herding aimed fire toward, and the
  carrier's lane band while it crosses (y≈140–200, then 168–224) —
  flying up to meet the carrier early is possible but priced by the
  streams crossing there.
- **Invites:** large rhythmic travel — stream along one side at
  y≈420–560 grazing the aimed wall's edge, pivot across the bottom
  on the turret-dip cue, and step up under the carrier to collect
  the cancel breath at close range. Stillness is punished by aimed
  streams re-aiming from each new file; the meadow rewards dancing,
  not camping (bot camping check per watch items).

### Placement notation (Claude-buildable)

```
PLACE   restream_meadow
  SPAWN turret_L at (-36,128) t=-0.8  turret_R at (396,128)  # heavy parts
  MOVE  turrets -> (40,128)/(320,128) dur=0.8 ease=out
  MOVE  turret bob y=128+8*sin(2pi*t/3.2); dip gap-side to y=138,
        other y=118, swap dur=0.6 starting 0.5s before each ring
  SPAWN sweep x6 files L t=0,5,10,15 at (-24,72) stagger=0.30
  SPAWN sweep x6 files R t=2.5,7.5,12.5,17.5 at (384,72) stagger=0.30
  MOVE  sweep L (-24,72)->(120,150)->(260,210)->(384,300) speed=120
        # mirror x for R files; aimed pink emit=0.30, y 90..260
  SPAWN carrier_1 at (-70,168) t=6;  MOVE ->(430,168) speed=55 const
  SPAWN carrier_2 at (430,196) t=14; MOVE ->(-70,196) speed=70 const
  BANK  sweeps 20deg toward diagonal; turrets 6deg to gap side;
        carriers 4deg toward travel
  EXIT  turrets rings off t=19, slide out dur=0.9 ease=in
  DEATH carrier cancel radius=150 (red survives), halves drift+sink
```

### ASCII placement diagram (carrier 1 crossing, t≈10)

```
y=0    ┌────────────────────────────────┐
y=72   │↘ sweep file          sweep ↙   │  files alternate every 2.5s
y=128  │[T(40,128)]          [(320,128)T]│  turrets: dip = gap/pivot side
       │   ring ○    ═══CARRIER═══>  ○   │  carrier 1 y=168, 55px/s
y=168  │        aimed pink wall ↘       │  death cancels r=150, red stays
y=300  │  exit ↘                ↙ exit  │
y=450  │  stream →→→  PIVOT  ←←← ride  │  large travel, graze the edge
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (rings/cancel per notation) |
|---|---|
| GRAFT T3 | As written above: turrets (40/320,128), files every 2.5s at 120px/s, carriers y=168@55px/s and y=196@70px/s |
| Mk.II T4 | Turrets step in and down to (52,148)/(308,148) — rings reach further into the pivot path; sweep files tighten (stagger 0.24s, speed 135px/s, diagonals 20px lower, exit y=330) so the herded wall sits closer to the ride line; carrier 2 lower and faster (y=214, 82px/s) and carrier 1 at 62px/s, compressing both breaths. Dip cue lead shrinks to 0.35s. The authored breaths remain — they are just collected under more pressure |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
