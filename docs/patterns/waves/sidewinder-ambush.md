# PAT-025 — Sidewinder Ambush

- **Role:** stage wave / side-entry heavies with escort cross pressure
- **Tier(s): GRAFT T3 · Mk.II T4**
- **Stage home:** GRAFT stage 3 heavy wave; Mk.II stage 4 intro /
  stage 3 pre-mid-boss peak
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, side-entry, heavy, crossfire, pink-ride, red-fence, throw-escape

## Inspiration & honest limit
DoDonPachi / Ketsui stage-wave identity — military heavies entering
from the flanks with escort waves, cross pressure built from enemy
placement rather than bullet count — abstracted. Sources establish
Ketsui's identity (Cave vertical, helicopter/tank/battleship waves,
placement-driven stage design) and the DoDonPachi lineage, not frame
data for any specific wave: geometry, timings and numbers below are
GRAFT-native abstractions for a test, not measured timings or a copy.
Classics are foundation, not template; pink/red jobs change the
pattern's meaning. Pat's flight is the feel verdict.
Sources: https://cave-stg.com/reviews/ketsui.html ·
https://en.wikipedia.org/wiki/Ketsui:_Kizuna_Jigoku_Tachi

## Why it earns its place
The library's placement-first wave: the threat is *where bodies are*,
not how many bullets exist. Two heavies slide in from opposite flanks
on staggered timing so their broadsides cross, while escort files
keep aimed pink moving through the crossing. It teaches watching
edges and chevrons — a skill no top-entry wave teaches.

## Abstract geometry
Heavy 1 enters left at mid-height, anchors, and fires a diagonal
broadside fan across the field; escort sweeps cross above it with
aimed pink. Heavy 2 enters right, lower, ~6s later; for ~4s both
broadsides overlap and the safe pocket is the diagonal lane between
the two fans, sliding as the heavies reposition. Then heavy 1 peels
off, pressure collapses to one side, and the player re-centres
through the escort stream. Failure mode is camping a bottom corner
and being fenced in when the second heavy's broadside lands.

## GRAFT translation
Escort aimed fire is pink: the lane between broadsides is a graze
ride, richest close under the crossing point. Each broadside fan is
pink with a red leading edge — the fence that prices hugging the
entry side or cutting across a fan instead of riding the lane.
Throw clears a local pink lane through the overlap if the lane is
misread; the red edges survive, so throw buys position, not immunity.
Existing rules only: pink graze grafts a plate and at full shell
climbs toward ×12, red cracks a plate and (test preset) knocks the
climb down one whole number past ×6, core contact lethal, throw
clears pink locally and is the escape. No new mechanic without Pat's
word.

## Notation (Claude-buildable, 360×640)
```
PATTERN sidewinder_ambush(cycle=22s)
  H1 0-10s   left heavy broadside fan 7-way pink + red lead edge,
             every 2.2s speed 125, fan axis diagonal down-right
  ESCORT     sweep files aimed pink emit 0.34s speed 135 throughout
  H2 6-16s   right heavy, lower, broadside mirrored down-left
  OVERLAP 6-10s: H2 body denies right from ~7s, its fan joins 8.1s;
             pocket = diagonal lane ~60px sliding with patrols
  COLLAPSE 10-16s: H1 peels, H2 alone; 16-22s escorts only, breath
  RULES    pink ride = lane between fans + escort edge;
           red = fan leading edges fence the entry sides
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~80/s, ≤200 | 120–145 | 65px lane, slides slowly | 0.9s | ~28%, fences entry sides | lane ride pays, outside safe-ish | side-entry reading | **T3** |
| Mk.II | ~105/s, ≤255 | 135–160 | 45px lane, narrows in overlap | 0.7s | ~42%, red inside lane wall | rich seat under crossing | assumes edge awareness | **T4** |

Rated by hardest sustained demand, not average (README rule): the
4s overlap sets the tier; the collapse is the authored breath.

## Variants
| Variant | Broadside | Escort emit/speed | Overlap | Pocket | Red |
|---|---|---|---|---|---|
| GRAFT T3 | 7-way, 2.5s, 115 | 0.40s / 125 | 3s, H2 at t=7 | 65px | lead edge only |
| Mk.II T4 | 7-way, 2.2s, 125 | 0.34s / 135 | 4s, H2 at t=6, +2nd escort wave in overlap | 45px | lead + trail edge |

Variants differ by emit interval/speed/red share and placement
(below), never by removing the collapse breath.

## Stage placement
GRAFT T3 as stage 3's heavy wave — the first time side entry is the
main idea, after top-entry streaming is fluent. Mk.II T4 opening
stage 4 or as stage 3's pre-mid-boss peak, where watching both edges
while riding a lane is the exam. Never before red-as-fence is taught:
the red lead edge is the whole read.

## What to feel for (Pat flight)
1. Do the chevrons + entry slide give fair warning, or does a heavy
   ever feel like it appeared on you?
2. In the overlap, is the diagonal lane obvious and does riding it
   feel like threading, or like guessing?
3. Does the collapse after H1 peels feel like a breath you earned?
4. Is the red lead edge read as a fence, distinct from the pink fan?

## Risks / watch items
- Side-entry fairness: no heavy fires before its anchor settle +
  0.5s; chevron lead time is part of the pattern, not decoration.
- Corner camp: bottom corners must be fenced by the second fan —
  bot camping check both corners through the overlap.
- Red tankable check: cutting across a fan through its red edge at
  full shell past ×6 must cost more than riding the lane.
- HOLLOW siphon: lane centre pays nothing; climb only grazing the
  fan/escort edges. SHEAR stack vs anchored heavy at lane range.
- Escort bodies must never collide with the lane's ride line.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives
the heavies their flank entries, anchors, repositioning and peel,
and the escorts their crossing routes; fan shape, emit rates and
phase timings above are unchanged, and no new attacks are added.
Family assignments are placeholders until Pat assigns named enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Side heavy / gunship (placeholder) | Flank anchor; diagonal broadside fan with red lead edge; its body denies its entry side | 2 (staggered) |
| Sweep popcorn escorts (placeholder) | Crossing files above the heavies; aimed pink keeps the lane moving | files of 6 |
| Lancer, carrier, pod, boss parts | **None.** No carrier — the collapse when H1 peels is the breath; no lancer, red lives only in fan edges so the fence has one readable source | 0 |

### Spawn, formation geometry, and paths

**Heavy 1 (left).** Chevron telegraph at (8,210) from t=−0.7.
Spawns at (−72,210) at t=0, slides to anchor **(64,210)** over 1.6s
ease-out (peak ≈130px/s settling), broadside live from t=2.1
(settle + 0.5s). At anchor it holds x=64 and patrols vertically
y = 210 + 44·sin(2π(t−2)/8) (peak ≈35px/s) — the fan axis sweeps
with the patrol, so the lane below it slides on an 8s period.
Broadside fan axis points down-right at 35° from vertical, 7-way
spread ±30°, red on the leading (lowest) edge ray.

**Heavy 2 (right, lower).** Chevron at (352,300) from t=5.3. Spawns
at (432,300) at t=6, slides to anchor **(296,300)** over 1.6s
ease-out, broadside live from t=8.1. H2's *body* denies the right
side from t≈7, its fan joins at t=8.1, and H1 peels at t=10, so
full fan overlap is ≈2s within 4s of body+fan cross pressure.
(Mk.II tightens this; see variants.)
Patrol y = 300 + 38·sin(2π(t−8)/8 + π) — anti-phase to H1, so when
H1's fan sweeps down, H2's sweeps up and the lane between them
breathes. Fan axis down-left at 35°, red lead edge lowest ray.

**Escort files.** Files of 6, stagger 0.34s matching aimed emit,
entering top alternating sides: left files t=1, 7, 13 from (−24,72)
arc (−24,72) → (130,120) → (260,104) → exit (384,160); right files
t=4, 10, 16 mirrored. Speed ≈125px/s, spacing ≈36px. Aimed pink
while y<220. Arcs stay above both heavies' anchors (y≤160 vs H1
y≥166 at patrol top) — escorts cross *over* the heavies, never
through the lane.

### Banking

- Heavies bank into their entry slide (14° toward travel), settle
  to a steady 8° roll toward field centre at anchor — broadside
  presented, deliberate. Patrol adds ±4° following vertical travel;
  no wiggle.
- On peel, H1 banks hard outward (20°) as it reverses — the
  collapse is visible before the fan stops.
- Escorts bank 20° toward their arc, opposite signs per side, so
  escort direction reads from silhouette; easing to 10° on exit.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Entry 0–6s | H1 slides in left, anchors (64,210), patrol + broadside begin; escort files cross above; player learns the fan/lane read on one side |
| Ambush 6–10s | H2 chevron, slide-in right-lower (296,300), body denies right, fan joins t=8.1; anti-phase patrols make the diagonal lane slide and breathe; escorts keep aimed pink through it |
| Collapse 10–16s | H1 peels left and out (below), fan stops; H2 alone, patrol continues; player re-centres through escort stream |
| Breath 16–22s | H2 peels right at t=16; last escort file t=16 exits by ≈19; field empty to cycle end |

### Carrier / parts movement

No carrier, no detachable parts. Each heavy is one rigid body; the
broadside emitter is fixed to the hull, so patrol movement moves the
fan origin ±44/38px — that movement *is* the lane sliding. Escorts
do not interact with heavies; arcs pass above anchors with no path
collision.

### Exit / despawn / death

- **H1 peel:** at t=10 fan stops, heavy reverses (64,210)→(−72,190)
  over 1.4s ease-in, gone by ≈11.4. **H2 peel:** t=16,
  (296,300)→(432,280), same profile.
- **Heavy death:** heavy HP class; killing H1 during the overlap
  ends the cross pressure early — a real reward, priced by firing
  up-left through its fan's pink. Hull breaks and sinks along its
  entry axis; fan stops instantly, emitted bullets unchanged, red
  edge already in flight stays lethal.
- **Escorts:** survivors exit opposite side y≈160, despawn 40px
  off-screen; killed escorts burst in place (≤36px), pink unchanged.
- **Ignored heavies** peel on schedule regardless; no penalty beyond
  the lost kill — the pattern is positional, not a DPS check.

### Player pressure intent

- **Denies:** both entry flanks (heavy bodies + red fan edges), the
  bottom corners during overlap (fans land there), and the top band
  under escort arcs.
- **Invites:** riding the diagonal lane between fans at y≈430–580,
  sliding with the patrols, grazing fan pink and escort aimed edge;
  stepping up under the crossing point is the rich seat. Safe seat =
  lane centre low; rich seat = lane wall under the crossing.
  Stillness is punished by patrol-swept fans re-landing and escorts
  re-aiming — the lane only exists for a moving player.

### Placement notation (Claude-buildable)

```
PLACE   sidewinder_ambush
  SPAWN heavy_1 at (-72,210) t=0 telegraph chevron (8,210) t=-0.7
  MOVE  H1 -> (64,210) dur=1.6 ease=out; fan live t=2.1
  MOVE  H1 patrol y=210+44*sin(2pi*(t-2)/8), x=64
        # broadside 7-way pink+red lead, axis 35deg down-right, 2.2s
  SPAWN heavy_2 at (432,300) t=6 telegraph chevron (352,300) t=5.3
  MOVE  H2 -> (296,300) dur=1.6 ease=out; fan live t=8.1
  MOVE  H2 patrol y=300+38*sin(2pi*(t-8)/8+pi), x=296  # anti-phase
  SPAWN escort x6 files L t=1,7,13 at (-24,72) stagger=0.34
  SPAWN escort x6 files R t=4,10,16 at (384,72) stagger=0.34
  MOVE  escort L (-24,72)->(130,120)->(260,104)->(384,160) speed=125
        # mirror x for R; aimed pink emit=0.34 while y<220
  BANK  heavies 14deg entry, 8deg to centre, 20deg peel;
        escorts 20deg toward arc
  EXIT  H1 peel t=10 ->(-72,190) dur=1.4; H2 peel t=16 ->(432,280)
  DEATH heavy -> fan stops, hull sinks on entry axis, bullets stay
```

### ASCII placement diagram (overlap, t≈9)

```
y=0    ┌────────────────────────────────┐
y=72   │↘ escort file        escort ↙   │  aimed pink over the top
y=210  │[H1(64,210)]╲                   │  fan axis 35° down-right
       │  red edge ╲  pink fan          │
y=300  │            ╲    ╱[H2(296,300)] │  fan axis 35° down-left
       │      lane ╲  ╱  red edge       │  diagonal lane slides/breathes
y=470  │        [ lane ~60px ]          │  ride walls, centre safe
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (fan/escort per Variants) |
|---|---|
| GRAFT T3 | Heavies anchor shallower (H1 (52,196), H2 (308,284)), patrol ±34/30px, H2 enters t=7 (fan overlap ≈1s, body+fan ≈3s), escort arcs 12px higher — lane 65px and forgiving |
| Mk.II T4 | Heavies step in/down (H1 (76,228), H2 (284,318)) — fans land deeper, lane 45px; patrol ±52/46px faster (7s period); H2 fan live t=7.6 (settle +0.3s) for ≈2.5s full overlap; extra escort file pair inside the overlap at t=8.5 both sides |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT
translation, move/graze/throw. Static tool ≠ feel verdict.

## Build checklist
- [ ] Tier matches slot: T3 stage 3 heavy wave, Mk.II T4 stage 4 intro
- [ ] Pink brightest, red fan edges punctuation; freeze-frame check
- [ ] Chevrons precede every side entry; no fire before settle + 0.5s
- [ ] Bottom corners fenced in overlap; bot camping check both
- [ ] Red edge cannot be tanked free at full shell past ×6
- [ ] Throw-escape lane works in overlap; red edges survive it
- [ ] Placement choreography present; lane slides because heavies
      patrol; collapse breath actually empties
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping
