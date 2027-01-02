# PAT-019 — Crosscurrent School

- **Role:** stage wave / teach movement
- **Tier(s): Teaching T1 · GRAFT T2**
- **Stage home:** stage 1 early (T1) → stage 1 late / stage 2 intro (T2)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, formation, crossing-arcs, popcorn, teach-movement, pink-ride

## Inspiration & honest limit
Classic formation waves: *Gradius* Fans (packs of five to nine following
each other in a trail) and Beans (two squadrons that criss-cross each
other, almost a figure eight), with *TwinBee*'s swooping patterned
formations as the vertical-shmup cousin. What is extracted is the shape —
a school whose path, not its bullets, is the lesson — abstracted, not
measured: sources establish encounter identity and broad behaviour, not
frame data, and every coordinate/speed below is GRAFT-native for a test.
Classics are foundation, not template; pink/red jobs change the meaning.
Pat's flight is the feel verdict.
Sources: https://strategywiki.org/wiki/Gradius/Enemies ·
https://legacyofgames.com/2020/03/22/twinbee/ ·
https://www.sega-16.com/2005/04/sega-scan-unofficial-shmups-glossary/

## Why it earns its place
The first movement lesson with almost no bullet threat: follow the arc,
then cross against it. The player learns large, early, committed travel
and that a formation's tail tells you where its head went — before aimed
fire ever punishes standing still.

## Abstract geometry
Schools of five popcorn fly one shared crossing arc in single file,
alternating sides, then two schools cross simultaneously forming an X
over the upper field. Sparse aimed pink from each fish as it crosses
mid-screen. Safe pocket is the whole lower field at T1, narrowing to the
side opposite the X's crossing point at T2. Breath: empty beat after
each school exits; failure mode is chasing the school into its own aimed
shots, not being trapped.

## GRAFT translation
Pink is the ride: each fish's single aimed pink shot is slow and sparse,
so brushing the stream as the school crosses grafts a plate and, at full
shell, climbs toward ×12 — the arc literally pays you for travelling
with it. Red is shown, not priced, at T1: only the final school's leader
fires one red aimed shot, wide pocket, nothing else on screen. At T2
each X-crossing leader fires red, pricing the greedy seat under the
crossing point: red cracks a plate and (test preset) knocks the climb
down one whole number past ×6. Throw is the escape if a player herds
both schools' aimed pink into one corner — it clears pink locally; the
wave never requires it. Existing rules only: pink graze grafts/climbs at
full shell toward ×12, red cracks a plate and (test preset) knocks climb
down one whole number past ×6, core contact lethal, throw clears pink
locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN crosscurrent_school(cycle=16s)
  SCHOOLS 5 popcorn, single file, shared arc, stagger 0.35s (T1)
  ARCS    L->R and R->L alternate; t=9 paired X crossing (T2: t=7,11)
  FIRE    1 aimed pink per fish at arc midpoint, speed 90 (T1) / 115 (T2)
  RED     T1: final leader only, 1 aimed red speed 95
          T2: each X leader, 1 aimed red speed 120, telegraph flash 0.4s
  BREATH  >=1.2s empty after each school exits; no fire below y=340
  RULES   existing GRAFT rules only
```

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Family assignments
are placeholders until Pat assigns named enemies. Side entries are
telegraphed with edge chevrons 0.5s before the leader appears.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Sweep/loop popcorn (placeholder) | The school: single-file arc, one aimed pink each | 5 per school, 4 schools |
| School leader (same popcorn, marked) | Path-reader for the file; carries the red shot at T1-final/T2 | 1 per school |
| Pod, lancer, gunship/heavy, carrier, boss parts | **None.** One idea only: movement. Red has one readable source | 0 |

### Spawn, formation geometry, and paths

**Single schools (teach).** School A spawns t=0 at (−24,84), fish
staggered 0.35s, and flies one smooth arc: (−24,84) → (96,150) →
(216,214) → exit (384,316), path speed ≈100px/s (ease-in 70→100px/s
over the first 0.5s, constant after; the arc itself does the turning).
Spacing along path ≈35px. School B mirrors it from (384,84) at t=3.2,
exiting (−24,316). Each fish fires its one aimed pink as it passes arc
midpoint (x≈150–210, y≈170–200) — fire comes from the crossing zone,
never from the entry edge, so the player reads path first, shot second.

**Paired X (combine).** At t=6.4 schools C and D enter simultaneously
from (−24,72) and (384,72) on steeper arcs crossing at (180,196):
C: (−24,72) → (110,150) → (250,248) → exit (384,352); D mirrored.
Leaders cross at ≈t=8.6; tails clear by ≈t=10.6. Aimed pink as above;
at T2 both leaders fire their red shot just before the crossing point,
so the two red lines cross where the bodies cross — the greedy seat
under the X is priced exactly where it looks richest. At T1 the X is
pink-only and slower (90px/s).

**Final school + breath.** School E enters t=11.2 from the side the
player has used least is *not* assumed — fixed left (−24,96), shallow
arc (−24,96) → (120,168) → (240,224) → exit (384,300) at 105px/s.
Its leader fires the T1 red shot (or T2's third red). Last fish exits
≈t=14.6; field empty until cycle end t=16 — the authored breath, and
the moment the next wave's telegraph may appear.

### Banking

- Every fish banks toward travel: roll peaks ≈24° at the arc's steepest
  descent, easing through 0° as the arc flattens toward exit. Roll is a
  function of path curvature, identical for the whole file, so the
  school reads as one ribbon turning, not five ships wiggling.
- Left-entry and right-entry schools bank in opposite signs; direction
  is readable from silhouette before the first shot.
- The leader rolls an extra 6° toward the player for 0.4s before its
  red shot — the telegraph is body language first, flash second.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–3.2s first arc | School A crosses L→R high; player invited to travel right under it, grazing midpoint pink |
| 3.2–6.4s answer arc | School B mirrors R→L; player crosses back. Stillness now collects both schools' aimed pink in one place |
| 6.4–10.6s the X | C and D cross at (180,196); pocket is either lower corner, rich seat is centre under the crossing (T2: red-priced) |
| 11.2–16s final + breath | School E shallow arc, leader red; then empty field. Throw-escape window if cornered pink needs clearing |

### Carrier / parts movement

None — no carrier, no parts. The school is the only moving structure,
and it never splits, orbits, or re-forms; predictability is the lesson.

### Exit / despawn / death

- **Exit:** survivors leave through the opposite side at y≈300–352 and
  despawn 40px off-screen. No school re-enters or turns back.
- **Death:** small burst in place; the file does not close ranks — a
  gap in the ribbon shows exactly what the player killed, and the
  remaining fish keep the authored arc and their one shot each.
- **Ignored:** a school crosses and leaves on schedule; ignoring costs
  the graze climb and the kills, nothing else. No anti-stall needed —
  the wave is a fixed 16s lesson, not a gate.

### Player pressure intent

- **Denies:** almost nothing at T1 (by design); at T2, the centre seat
  under the X during 8–10s, and whichever corner the player herded
  aimed pink into.
- **Invites:** big early travel — follow school A right, answer school
  B left, pick a corner for the X, then step centre for school E's
  graze. Safe seat: lower corners (y≈480–560). Rich seat: centre
  (x≈150–210, y≈420–500) under the crossing, grazing both streams.
  Anti-camp: aimed pink from alternating sides converges on a camper;
  the lesson lands without a fence.

### Placement notation (Claude-buildable)

```
PLACE   crosscurrent_school
  SPAWN school_A x5 at (-24,84)  t=0    stagger=0.35 chevron=0.5
  MOVE  A (-24,84)->(96,150)->(216,214)->(384,316) speed=100 ease=in0.5
  SPAWN school_B x5 at (384,84)  t=3.2  stagger=0.35  # mirror A
  SPAWN school_C x5 at (-24,72)  t=6.4  school_D x5 at (384,72)
  MOVE  C (-24,72)->(110,150)->(250,248)->(384,352) speed=100
        D mirrored; paths cross (180,196) t~=8.6
  SPAWN school_E x5 at (-24,96)  t=11.2 stagger=0.35
  MOVE  E (-24,96)->(120,168)->(240,224)->(384,300) speed=105
  FIRE  1 aimed pink/fish at arc midpoint; leader red per tier
  BANK  roll = f(path curvature), peak 24deg; leader +6deg pre-red
  EXIT  opposite side y 300..352, despawn +40 off-screen
  BREATH field empty t=14.6..16
```

### ASCII placement diagram (the X, t≈8.6)

```
y=0    ┌────────────────────────────────┐
y=72   │C↘                        ↙D    │  paired entry, chevrons first
y=150  │   ↘                    ↙       │
y=196  │        ╲   X   ╱               │  bodies + red lines cross here
y=248  │       ↙        ↘               │  aimed pink from midpoint zone
y=352  │exit ↙            ↘ exit        │
y=480  │ safe    rich seat    safe     │  centre grazes both streams
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change |
|---|---|
| Teaching T1 | As written: one X at 90px/s, stagger 0.35s, arcs exit y≤352, red only from school E's leader |
| GRAFT T2 | Schools at 118px/s, stagger 0.28s; X repeats (t=6.4 and t=10.4, school E dropped, breath moves to 14.8–16); X arcs 24px lower (crossing (180,220), exits y=376); both X leaders red. Placement tightens before density does — same fish, less time and less room |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). Density
sits deliberately under the tier ceiling — movement demand, not bullet
count, sets this tier.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ≤8/s, ≤20 on screen | pink 90, red 95 | ≥160px, whole lower field | ≥1.8s | 1 red shot, shown not priced | none; holding never punished | one rule: travel with the arc | **T1** |
| GRAFT | ≤14/s, ≤32 on screen | pink 115, red 120 | 90–120px corners, moves on X beat | 1.0–1.4s | 4 red shots, fence at the X | centre seat pays climb, red-priced | combines movement + first red price | **T2** |

## Variants

| Variant | Schools | Arc speed | Pink speed | Red | Breath |
|---|---|---|---|---|---|
| Teaching T1 | A, B, X, E | 90–105px/s | 90 | E leader only | 14.6–16s empty |
| GRAFT T2 | A, B, X, X | 118px/s | 115 | both X leaders, both X's | 14.8–16s empty |

## Stage placement

Stage 1 early as the movement lesson (T1), before or beside Ribbon
Lesson's graze teaching; T2 return late stage 1 / stage 2 intro as the
first red-priced seat. Never above the stage's tier on first sighting:
T1 first, T2 on return (README rule).

## What to feel for (Pat flight)
1. Does following the arc feel like dancing with the school, or chasing it?
2. At T2, is the centre seat under the X tempting, and is the red price readable before you commit?
3. Is the breath after school E long enough to feel like a full stop?

## Risks / watch items
- Camping: a corner camper must collect converging aimed pink — bot
  camping check; if corners are free at T2, lower the X arcs before
  adding bullets.
- Tankable red: one red shot per leader must still bite via plate crack
  + test climb knock; if full-shell players ignore it, the greed column
  is lying — re-price, don't densify.
- HOLLOW siphon must not climb from the sparse pink without grazing;
  SHEAR must be able to reach midpoint fish from the rich seat.
- Readability: leader marking must survive at game size; red telegraph
  (roll + flash) must read before the shot, not with it.

## Build checklist
- [ ] Tier matches stage slot; T1 on first sighting, T2 on return
- [ ] Pink brightest, red punctuation; leader mark + red telegraph freeze-frame check
- [ ] No free camp spot; stillness punished by converging aimed pink (bot check)
- [ ] Red cannot be tanked for free at full shell (climb price bites)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack/reach tested
- [ ] Throw-escape available; authored breath empty at cycle end
- [ ] Placement choreography as notated; side spawns chevron-telegraphed; exits leave breath empty
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping

## Simulator / proof
Not yet in `pattern-library-simulator.html` — add selectable entry with
schools drawn on their arcs before any Godot build. Static tool ≠ feel
verdict; Pat's flight decides.
