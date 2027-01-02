# PAT-022 — Moai Gate Run

- **Role:** stage wave / fence-and-gate route commitment
- **Tier(s): GRAFT T3 · Mk.II T4**
- **Stage home:** stage 2–3 wave (T3) → stage 3–4 wave (T4)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, gate, laser, fence, route-commitment, pink-ride, red-price

## Inspiration & honest limit
*Gradius II* Moai stage (bench item, README): Moai heads as a gauntlet
that forces the ship through dangerous routes, emitting energy rings
from their mouths, terrain committing the player to particular paths,
red Moai later turning to aim. What is extracted is route commitment
under a fence — abstracted, not measured: sources establish identity
and broad behaviour, not timings. **No terrain system is assumed:**
GRAFT enemy bodies form the gate posts and existing laser rules form
the lintel; geometry and numbers are GRAFT-native. Classics are
foundation, not template; pink/red laser jobs change the meaning.
Pat's flight is the feel verdict.
Sources: https://Strategywiki.org/wiki/Gradius_II/Stage_4 ·
https://gradius.fandom.com/wiki/Moai

## Why it earns its place
The commitment wave: the gate announces where you must be several
seconds from now, and the whole field becomes the walk to that door.
It teaches planning a route under pressure — and paying for the greedy
door — without a single terrain tile.

## Abstract geometry
Pairs of heavy gate-posts enter top-field and stretch a horizontal
laser lintel between them with one authored gap. The whole gate then
descends the field; when the lintel reaches the player's row, the
player must be in the gap column (or have crossed through it upward
earlier). Three gates in sequence, gap alternating left / right /
centre-choice. Pocket is the gap column; squeeze is the descent;
breath is the empty beat between gates. Failure mode is dithering
between doors until the lintel arrives.

## GRAFT translation
Pink laser is the ride: the lintel is pink (graftable laser, beam edges
are graze lines per settled rules), so lining up with the gap while
brushing the beam edge grafts plates and, at full shell, climbs toward
×12 — the door pays you for standing close to its frame. Red is the
price on the greedy side: the lintel segment adjacent to the gap is
red, so the tightest, richest line through the door risks a plate crack
and (test preset) a climb knock down one whole number past ×6; the
wide safe line through the gap's far side pays less graze. Gate three
offers two gaps — pink-framed rich door, red-framed wider door — route
commitment as a priced choice. Throw is the escape: throwing through
the pink lintel clears pink locally and can open an emergency gap if
the player is caught on the wrong side — the authored gap is always
reachable without it, so throw is relief, never a requirement (and
throw-vs-laser interaction is a build-check item, below). Existing
rules only: pink graze grafts/climbs at full shell toward ×12, red
cracks a plate and (test preset) knocks climb down one whole number
past ×6, lasers pink when graftable / red when not with beam edges as
graze lines, core contact lethal, throw clears pink locally and is the
escape. No new mechanic without Pat's word; no terrain, no doors that
open/close by switch — posts move, beams follow.

## Notation (Claude-buildable, 360×640)
```
PATTERN moai_gate_run(cycle=30s)
  GATES   3 gates, posts at x=45/315, lintel pink laser with 1 gap
          gate1 gap x=104..176, gate2 gap x=184..256,
          gate3 gaps x=72..136 (pink frame) + x=216..296 (red frame)
  RED     lintel segment 44px adjacent to gap, greedy side (T3)
          T4: 64px, and gate2 gap narrows to 56px
  DESCENT gate anchors y=128, arms 1.2s, descends 128->584 at 76px/s (T3)
          / 92px/s (T4); posts fire aimed pink 1/2.2s speed 125/145
  BREATH  >=1.6s empty between gates; no fire while lintel unarmed
  RULES   existing GRAFT rules only; enemies form gates, no terrain
```

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Family assignments
are placeholders until Pat assigns named enemies. Gate-posts are heavy
face-core class bodies (face-cores on heavies and up, per canon) —
GRAFT's own gate heavies, not Moai statues.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Gate-post heavies (heavy placeholder) | Lintel anchors; body denies edge columns; sparse aimed pink | 2 per gate, 3 gates |
| Lintel (pink laser + red segment) | Descending fence; beam edge = graze line; gap = door | 1 per gate |
| Escort popcorn (sweep placeholder) | T4 only: one file crossing between gates 2–3, aimed pink | 0 (T3) / 5 (T4) |
| Pod, lancer, carrier, boss parts | **None.** The gate is the whole sentence; red has one source | 0 |

### Spawn, formation geometry, and paths

**Gate entry and arming.** Posts spawn t=0 at (45,−44) and (315,−44)
and descend to anchors **(45,128)** / **(315,128)** over 1.1s ease-out
(peak ≈190px/s settling), chevron-telegraphed at the top edge from
t=−0.5. On arrival the lintel telegraphs for 1.2s — thin, non-lethal
guide line with the gap visibly dark and the red segment already red —
then arms at full width. The player gets ≈2.3s from first sight to a
live fence, and the gap side is known before the beam can hurt anyone:
commitment is informed, never ambushed.

**Descent.** Armed gate descends as one rigid structure, posts and
lintel together, y=128 → 584 at constant 76px/s (T3, ≈6.0s), passing
the player row (y≈545) at ≈5.5s after arming. Posts fire one aimed
pink each every 2.2s during descent, alternating, so the walk to the
door is pressured but the door itself is the threat. Gap geometry:
gate 1 gap x=104–176 (72px, left-of-centre), red segment x=176–220 on
its greedy (centre) side; gate 2 mirrored, gap x=184–256, red
x=140–184; gate 3 two gaps — rich door x=72–136 framed pink both
sides, wide door x=216–296 with red segment x=172–216 on its inner
side, centre lintel x=136–216 pink. Posts at x=45/315 deny the edge
columns throughout: hugging the wall is never the door.

**Sequence.** Gate 1: enter t=0, arm t≈2.3, lintel clears bottom
t≈8.3, posts exit below. Breath 8.3–10.0. Gate 2: enter t=10.0, arm
12.3, clear 18.3. Breath 18.3–20.0. Gate 3: enter 20.0, arm 22.3,
clear 28.3. Release 28.3–30.0 empty. Each gate's gap side is fixed and
alternating — the route is learnable, the execution is the test.

**Crossing early.** Nothing stops the player flying up through the gap
before the lintel descends and waiting above it, grazing the beam's top
edge — that is the rich line, priced by post aimed pink at close range
and by having to come back down through the same door. The gate does
not punish ambition; it invoices it.

### Banking

- Posts roll 6° toward centre while descending, like a lintel carried
  between two shoulders; roll is constant during descent, easing to 0°
  as they exit below. No sway, no wiggle — architecture does not fidget.
- On arming, both posts roll an extra 4° toward the gap side for the
  1.2s telegraph, then settle — the door is pointed at by body language
  before the beam is live.
- The post on the red-segment side holds 3° more roll than its partner
  throughout descent: the priced side is readable from silhouette.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–2.3s gate 1 arrives | Posts descend to (45,128)/(315,128), lintel telegraphs, gap left. Player commits left-of-centre |
| 2.3–8.3s gate 1 descends | Lintel 128→584 at 76px/s, red segment centre-side of gap; posts alternate aimed pink. Graze the frame or take the wide line |
| 8.3–10s breath | Field empty; gate 2 chevrons. Re-seat right |
| 10–18.3s gate 2 | Mirror: gap right, red on its centre side. The walk across the field is the squeeze |
| 18.3–20s breath | Empty; (T4 escort file crosses here, aimed pink) |
| 20–28.3s gate 3 choice | Two doors: rich pink-framed left, wide red-framed right. Commit early; dithering centre meets pink lintel |
| 28.3–30s release | Empty field into next wave |

### Carrier / parts movement

No carrier. Posts and lintel move as one authored structure; the
lintel is not a part that can be destroyed separately. If a post is
killed (heavy HP class — possible, not expected), its half of the
lintel dies with it from the gap outward, the surviving post keeps
descending and firing, and the gate becomes a half-fence: killing a
post is a legitimate, expensive route, never required. Posts do not
reposition to close a gap, ever — the door promised is the door given.

### Exit / despawn / death

- **Exit:** posts descend past y=584, lintel switches off as it crosses
  y=600, posts despawn below y=684. The bottom of the field is never
  fenced shut — the lintel always leaves.
- **Post death:** as above; burst in place, lintel segment on that side
  collapses, red segment dies only if it was on the dead post's side.
- **Ignored gate:** it descends and leaves on schedule; a player who
  never commits must still be in a gap column when the lintel crosses
  their row or throw-clear an emergency gap — ignoring the route is
  the one thing the wave forbids, by geometry, not by timer.

### Player pressure intent

- **Denies:** edge columns (post bodies), every column except the gap
  when the lintel crosses the player row, and centre dithering on
  gate 3.
- **Invites:** early commitment and frame-grazing — stand close under
  the descending lintel beside the gap, brushing the pink edge for
  climb, then step through. Safe seat: gap column, far side from red,
  low. Rich seat: gap column tight against the red segment / above the
  lintel after crossing early. Anti-camp: the fence comes to the
  camper; no fixed seat survives three alternating doors.

### Placement notation (Claude-buildable)

```
PLACE   moai_gate_run
  SPAWN posts x2 at (45,-44)/(315,-44) t=0,10,20 chevron=-0.5
  MOVE  posts ->(45,128)/(315,128) dur=1.1 ease=out
  ARM   lintel telegraph 1.2s (gap dark, red shown), then live
  MOVE  gate descend y 128->584 speed=76 const, posts+lintel rigid
  GAP   g1 x104..176 red x176..220; g2 x184..256 red x140..184
        g3 x72..136 pink frame + x216..296 red x172..216
  FIRE  posts aimed pink alternating 1/2.2s speed=125, descent only
  BANK  posts 6deg to centre; +4deg to gap side on telegraph;
        red-side post +3deg held
  DEATH post -> its lintel half collapses, survivor descends+firing
  EXIT  lintel off y=600, posts despawn y>684; breath >=1.6s
```

### ASCII placement diagram (gate 1 descending, t≈5)

```
y=0    ┌────────────────────────────────┐
y=128  │                                │  gate armed here t=2.3
y=300  │[P]══pink══  GAP  ▓red▓══pink═[P]│  lintel descends 76px/s
       │  x=45   x104..176        x=315 │  graze pink edge, respect red
y=420  │         commit ↓               │  be in the gap column
y=545  │      player row  P             │  or cross up through early
y=600  │ lintel switches off here       │  bottom never fenced shut
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change |
|---|---|
| GRAFT T3 | As written: descent 76px/s, gaps 72px (gate 3: 64/80px), red segment 44px, breaths 1.7s |
| Mk.II T4 | Descent 92px/s and anchors lower (y=144, arm sooner after entry: telegraph 0.9s); gate 2 gap narrows to 56px (x=192–248), red segments lengthen to 64px; posts step in to x=56/304, squeezing edge columns further; escort file of 5 crosses during the second breath (t=18.3, (−24,240)→(384,330) at 125px/s, aimed pink) so re-seating is pressured. The doors move faster and narrower before density rises |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule).

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ≤16/s + 1 lintel, ≤40 on screen | pink 125, lintel 76 | 72px gap column, descends on beat | 0.8–1.0s at crossing, 2.3s to commit | 44px segment prices greedy line | frame-graze climb vs red adjacency | no new rule; route commitment | **T3** |
| Mk.II | ≤26/s + 1 lintel, ≤60 on screen | pink 145, lintel 92 | 56px narrowest gap, narrows | 0.6–0.8s at crossing | 64px segment, red inside the ride line | rich door is the dangerous door | assumes pink/red/throw fluency | **T4** |

Density is low by design — the lintel is a continuous lane with a
moving pocket, which rates above its bullet count (README note).

## Variants

| Variant | Descent | Gaps | Red segment | Telegraph | Extra |
|---|---|---|---|---|---|
| GRAFT T3 | 76px/s from y=128 | 72px; gate 3: 64/80px | 44px | 1.2s | — |
| Mk.II T4 | 92px/s from y=144 | gate 2: 56px | 64px | 0.9s | escort file in breath 2 |

## Stage placement

T3 stage 2–3, after lasers have been taught (pink graftable, red not —
settled lesson order: red danger first, lasers next) and after a
movement wave such as PAT-019; T4 stage 3–4 as a route-commitment
peak before a mid-boss. Never a stage opener: the player must already
trust that pink edges pay and red edges price.

## What to feel for (Pat flight)
1. Does committing to a door early feel like reading the stage, or like being herded?
2. Is frame-grazing the descending lintel thrilling, and is the red adjacency price felt before it bites?
3. On gate 3, do you actually choose — rich door vs wide door — or is one door always correct?

## Risks / watch items
- Throw-vs-laser: throw clearing a pink lintel segment is assumed from
  "throw clears pink locally"; verify in build. If throw does not
  affect lasers, the authored gap still guarantees survival — but the
  escape claim must be struck from this entry, not left as folklore.
- Tankable red: brushing the red segment at full shell must bite
  (plate crack + test climb knock) or the tight line is free.
- Beam readability: pink lintel, red segment and dark gap must read at
  game size in one glance; gap must never look like a rendering hole.
- Camping / stillness: alternating gaps forbid a fixed seat — bot
  camping check across all three gates; crossing-early rich line must
  be priced by post fire, not free.
- HOLLOW siphon must not climb off the lintel edge without grazing;
  SHEAR must be able to hit posts from the gap column without forcing
  beam contact.

## Build checklist
- [ ] Tier matches stage slot; lasers already taught before first sighting
- [ ] Pink brightest, red punctuation; lintel/gap/red-segment freeze-frame check
- [ ] No free camp spot; alternating doors punish stillness (bot check, full cycle)
- [ ] Red cannot be tanked for free at full shell (climb price bites)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack/reach tested
- [ ] Throw-escape vs pink lintel verified in build (or claim struck); authored gap always reachable; breaths empty
- [ ] Placement choreography as notated; posts never close a promised gap; lintel always exits
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping

## Simulator / proof
Not yet in `pattern-library-simulator.html` — add selectable entry with
posts/lintel drawn descending in phase before any Godot build. Static
tool ≠ feel verdict; Pat's flight decides.
