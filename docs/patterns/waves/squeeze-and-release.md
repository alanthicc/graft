# PAT-024 — Squeeze and Release

- **Role:** stage wave / clump squeeze→release rhythm
- **Tier(s): GRAFT T3 · Mk.II T4**
- **Stage home:** GRAFT stage 3 wave; Mk.II stage 3 peak / stage 4 intro
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, squeeze, release, pink-ride, red-price, throw-escape

## Inspiration & honest limit
Progear (Progear no Arashi) stage 2 clump bench identity — dense
enemy clumps whose bullet field tightens around the player, then
opens — abstracted. Sources establish Progear's identity and its
jeweling system (bullets caught in explosions become rings/jewels);
**that conversion is explicitly not imported** — it is a parked
system, and this entry takes only the squeeze→release rhythm.
Geometry, timings and numbers below are GRAFT-native abstractions
for a test, not measured timings or a copy. Classics are foundation,
not template; pink/red jobs change the pattern's meaning. Pat's
flight is the feel verdict.
Sources: https://shmups.wiki/index.php?title=Progear_no_Arashi&oldid=23063

## Why it earns its place
The library's breathing wave: three authored squeezes, each ending in
a release the player can feel in their shoulders. It teaches holding
nerve inside a shrinking pocket and spending the release crossing
open pink for graze — rhythm first, density second.

## Abstract geometry
Three 8s cycles. Each cycle a clump (one gunship anchor + orbiting
popcorn) settles on one side and its aimed pink + slow fan fill the
field while a second, smaller clump mirrors it; the safe pocket
between them shrinks over ~4s as both clumps drift inward. Then the
release: emitters stop, clumps peel outward and up, and the existing
pink field drifts open — the player crosses through it grazing while
it thins. Pocket side alternates left/centre/right across cycles.
Failure mode is leaving the pocket early into the fan, or staying
greedy through the squeeze's last second.

## GRAFT translation
The squeeze field is pink: inside the pocket, its walls are a graze
ride that pays more the longer you hold nerve. Each clump's fan
carries a red spine segment pricing the early exit through the fan
instead of waiting for the release. The release is not a cancel and
converts nothing: bullets stay live and lethal, they simply stop
being replaced — crossing them is the harvest, and throw clears a
local pink lane if the squeeze is misread (red spine survives).
Existing rules only: pink graze grafts a plate and at full shell
climbs toward ×12, red cracks a plate and (test preset) knocks the
climb down one whole number past ×6, core contact lethal, throw
clears pink locally and is the escape. No new mechanic without Pat's
word — in particular no bullet-to-jewel/ring conversion.

## Notation (Claude-buildable, 360×640)
```
PATTERN squeeze_and_release(cycle=24s, 3x squeeze 8s)
  SQUEEZE 0-4s per cycle: clump A aimed pink emit 0.32s speed 135,
           fan 5-way pink + 1 red spine every 1.8s speed 120;
           clump B mirrored, emit 0.45s; pocket 80px -> 55px
  HOLD    4-5s: pocket at minimum, emit continues, no new source
  RELEASE 5-8s: emit off, clumps peel out/up, pink drifts open;
           crossing graze window, red spine last to clear
  CYCLES  pocket x-centre 110 -> 180 -> 250 (left/centre/right)
  RULES   pink ride = pocket walls + release crossing;
          red = price of leaving through the fan early
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~75/s, ≤190 | 115–140 | 80→65px, moves on cycle beat | 0.9s | ~25%, prices outside | holding pays, release harvests | none new | **T3** |
| Mk.II | ~100/s, ≤245 | 130–160 | 65→45px, narrows | 0.7s | ~40%, spine inside pocket wall | rich seat = pocket wall | assumes throw fluency | **T4** |

Rated by hardest sustained demand, not average (README rule): the
hold second at minimum pocket sets the tier; the release is the
authored breath that makes it fair.

## Variants
| Variant | A emit/speed | Fan | Pocket min | Release | Red share |
|---|---|---|---|---|---|
| GRAFT T3 | 0.38s / 125 | 5-way, 2.1s, 110 | 65px | 3.0s, full peel | ~25% |
| Mk.II T4 | 0.32s / 135 | 5-way + spine, 1.8s, 120 | 45px | 2.6s, partial peel | ~40% |

Variants differ by emit interval/speed/red share and placement
(below), never by removing the release.

## Stage placement
GRAFT T3 as a stage 3 baseline wave — first layered pattern slot,
after streaming (PAT-023) and Restream (PAT-005) are known. Mk.II T4
as a stage 3 peak before the mid-boss or stage 4 intro, where its
release rhythm also serves as the stage's breathing punctuation.
Not stage 2: the hold second assumes throw fluency.

## What to feel for (Pat flight)
1. Does the squeeze feel like pressure building, or like the pocket
   simply shrinking? Is the hold second tense or dead?
2. Does the release read instantly — do you *want* to cross the
   opening pink, and does the graze harvest feel earned?
3. Is the red spine clearly the price of leaving early?
4. Three cycles: rhythm, or repetition? Does the pocket moving
   left/centre/right keep it fresh?

## Risks / watch items
- No conversion creep: release must never turn bullets into pickups
  or score items; if it starts to feel like jeweling, it has drifted.
- Camping: pocket centre must not pay — graze only at the walls;
  HOLLOW cannot climb sitting in the middle of the squeeze.
- Red tankable check: exiting through the spine at full shell past
  ×6 must cost more than waiting one second for the release.
- SHEAR stack: point-blanking a clump anchor must not delete a whole
  squeeze for free; anchor HP class is heavy.
- Release readability: emit-off + peel must read in one glance, or
  players will hold through the harvest window.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives the
two clumps bodies, orbits, inward drift and peel; emit rates, fan
shape and cycle timings above are unchanged, and no new attacks are
added. Family assignments are placeholders until Pat assigns named
enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Clump gunship A (placeholder) | Main anchor: aimed pink + fan with red spine; its inward drift is the squeeze | 1 per cycle |
| Clump gunship B (placeholder) | Mirror anchor: slower aimed pink, no fan; closes the pocket's other wall | 1 per cycle |
| Loop popcorn (placeholder) | Orbit each gunship; aimed pink on the orbit's lower arc; bodies make the clump read as a clump | 4 per clump |
| Lancer, carrier, pod, boss parts | **None.** No carrier — the release is authored by peel + emit-off, not a kill, so it cannot be forced early or missed | 0 |

### Spawn, formation geometry, and paths

Cycle 1 described (pocket centre x=110); cycles 2–3 shift the whole
formation +70px, then +140px (pocket centres 180, 250), mirroring
which clump is A in cycle 3 so the fan side alternates.

**Clump A.** Gunship spawns at (250,−48) at t=0, descends to anchor
**(250,120)** over 1.4s ease-out. Loop popcorn (4) spawn with it in a
diamond around the anchor — offsets (±52,0), (0,±40) — and orbit
counter-clockwise, period 3.6s, radius easing 52→44px as the squeeze
tightens. Aimed pink only on the orbit's lower arc (y>anchor y), so
fire comes from the clump's belly, not its crown.

**Clump B.** Gunship spawns at (−48,180) at t=0.6 — side entry
telegraphed by chevron at (−8,180) from t=0.1 — slides to anchor
**(52,180)** over 1.2s ease-out. Its 4 loop popcorn orbit clockwise,
period 4.2s, same diamond offsets. B sits lower and further left:
the pocket between the clumps is diagonal, centred ≈(110,470) at the
player row, not a vertical slot.

**The squeeze drift.** From t=1.4 to t=5.0 both anchors drift inward
and down on ease-in-out: A (250,120)→(222,152), B (52,180)→(76,204).
That 28/24px of body movement is what shrinks the pocket 80→55px —
the pocket moves because the enemies move, not only because bullets
accumulate. Orbit radius tightens with it (above), so the clumps
visibly *clench*.

**The release peel.** At t=5.0 emit stops; anchors reverse outward
and up faster than they came: A →(268,84), B →(28,140) over 1.6s
ease-out, orbits opening radius 44→64px. Popcorn stop firing and
peel off the orbit tangentially upward. By t=6.6 the clumps are
clear of the pocket's airspace and the drifting pink is the only
thing left to cross.

### Banking

- Gunships bank toward their drift: A rolls up to 10° left during
  the inward squeeze, reversing to 12° right on the peel; B mirrored.
  Roll is a pure function of drift velocity — the clench and the
  release are readable in body language before bullets confirm them.
- Loop popcorn bank tangentially to their orbit, nose following
  travel, steepest (24°) at the orbit's sides, flattening at top and
  bottom. No wiggle; orbit phase sets roll.
- On peel, popcorn bank hard into the tangential exit (30°) for
  0.4s, then settle — the visual exhale.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Squeeze 0–4s | Clumps enter (A top, B telegraphed side), anchors set, inward drift + orbit clench shrink the pocket; fan spine prices the outside |
| Hold 4–5s | Anchors at innermost points, drift stops, emit continues; pocket at minimum — the nerve second |
| Release 5–8s | Emit off, anchors peel out/up, orbits open, popcorn exit tangentially; player crosses drifting pink grazing; field empties |
| Cycle 2/3 | Formation re-enters shifted +70/+140px (cycle 3 mirrors A/B sides); pocket centre moves 110→180→250 |

### Carrier / parts movement

No carrier, no detachable parts. Orbit popcorn are independent
bodies parented to their anchor's position each frame; if the anchor
dies (below), survivors keep their last orbit centre and finish the
cycle's peel on schedule, so the rhythm survives the kill.

### Exit / despawn / death

- **Popcorn:** survivors peel tangentially and exit top/side by
  t≈7.5 per cycle, despawn 40px off-screen. Killed popcorn burst in
  place (≤36px); its emitted pink unchanged; orbit slot stays empty
  (no refill mid-squeeze).
- **Gunships:** heavy HP class, not expected to die in one cycle.
  If A dies, fan + spine stop and that squeeze deflates early — a
  reward for aggression, but the release harvest is smaller because
  less pink was laid. If B dies, pocket's left wall opens. Either
  way the peel timing is unchanged; survivors exit on schedule.
- **Cycle exit:** both gunships leave top (A) / side (B) during the
  release's last second; next cycle's entry chevrons appear only
  after the field is clear, so cycles never overlap.

### Player pressure intent

- **Denies:** everything outside the pocket during the squeeze —
  fan + red spine price the outside, clump bodies deny the upper
  corners they drift through.
- **Invites:** holding the pocket (x≈75–145 in cycle 1) grazing its
  walls, then a committed crossing through the opening pink during
  the release, repositioning toward the next cycle's pocket centre.
  Safe seat = pocket centre (pays nothing); rich seat = pocket wall
  during hold, release crossing line after. Stillness inside the
  pocket is safe but scoreless; stillness outside it is punished by
  aimed re-aim from the orbit's lower arc.

### Placement notation (Claude-buildable)

```
PLACE   squeeze_and_release   # cycle 1; cycles 2/3 shift +70/+140 x
  SPAWN gunship_A at (250,-48) t=0; loop x4 diamond offsets
        (+-52,0),(0,+-40) around anchor
  MOVE  A -> (250,120) dur=1.4 ease=out
  SPAWN gunship_B at (-48,180) t=0.6 telegraph chevron (-8,180) t=0.1
  MOVE  B -> (52,180) dur=1.2 ease=out; loop x4 diamond as A
  MOVE  orbit A ccw period=3.6 radius 52->44; B cw period=4.2
        # aimed pink on lower arc only; A fan 5-way+red spine 1.8s
  MOVE  squeeze drift t=1.4..5.0 ease=inout
        A (250,120)->(222,152)  B (52,180)->(76,204)
  PHASE hold t=4..5: anchors innermost, pocket 55px min
  MOVE  release peel t=5.0 dur=1.6 ease=out, emit off
        A ->(268,84)  B ->(28,140); orbit radius 44->64, pop exit up
  BANK  gunships <=10deg into drift, 12deg peel; loops tangential
  EXIT  gunships top/side by t=8; next cycle chevrons after clear
  DEATH A -> fan/spine stop, squeeze deflates; peel timing unchanged
```

### ASCII placement diagram (hold, t≈4.5, cycle 1)

```
y=0    ┌────────────────────────────────┐
y=120  │              ○ [A] ○           │  clump A + orbit, fan+spine
y=180  │ [B] ○        ╲ │ ╱             │  clump B lower-left
       │   ○   pink walls ╲│╱  red spine│  pocket shrinks 80->55px
y=320  │      ╲    pocket    ╱          │
y=470  │        [ x≈75–145 ]            │  hold: walls pay, centre safe
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
  release t=5: emit off, A/B peel out+up, cross the drifting pink
```

### Tier-variant placement changes

| Variant | Placement change (emit/fan per Variants) |
|---|---|
| GRAFT T3 | Anchors start wider (A (262,112), B (40,172)), squeeze drift halved (pocket min 65px), orbit radius 56→50, peel full and fast (1.4s) — release crossing is generous |
| Mk.II T4 | Anchors lower (A (244,136), B (58,196)), drift full +8px further each (pocket min 45px), orbit clench 48→38, peel partial (anchors stop 20px short, one popcorn per clump keeps aimed pink through the release's first second) — harvest under pressure |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT
translation, move/graze/throw. Static tool ≠ feel verdict.

## Build checklist
- [ ] Tier matches slot: T3 stage 3 baseline, Mk.II T4 peak/intro
- [ ] Pink brightest, red spine punctuation; freeze-frame check
- [ ] No conversion: release converts nothing, bullets stay lethal
- [ ] Pocket centre pays nothing; no HOLLOW climb without wall graze
- [ ] Red spine cannot be tanked free at full shell past ×6
- [ ] Throw-escape lane works in squeeze; red spine survives it
- [ ] Placement choreography present; pocket shrinks by body drift;
      side entry telegraphed; cycles never overlap
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping
