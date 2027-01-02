# PAT-023 — Stream-Sit-Stream

- **Role:** stage wave / aimed-streaming pivot lesson
- **Tier(s): GRAFT T2 · Mk.II T3**
- **Stage home:** GRAFT stage 2 early (first return of streaming after
  stage 1); Mk.II stage 2 late / stage 3 intro
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, streaming, pivot, pink-ride, red-fence, throw-escape

## Inspiration & honest limit
Touhou *Perfect Cherry Blossom* Phantasm bench identity (stream / sit /
stream faster), abstracted. Sources establish the Phantasm stage's
identity as PCB's post-Extra stage and the classic streaming technique
(inching across the bottom under aimed fire, then dashing back), not
frame data for its opening: geometry, timings and numbers below are
GRAFT-native abstractions for a test, not measured timings or a copy.
Classics are foundation, not template; pink/red jobs change the
pattern's meaning. Pat's flight is the feel verdict.
Sources: https://en.namu.wiki/w/%EB%8F%99%EB%B0%A9%EC%9A%94%EC%9A%94%EB%AA%BD%20~%20Perfect%20Cherry%20Blossom. ·
https://gaminghell.co.uk/PerfectCherryBlossom5.html

## Why it earns its place
The library's purest aimed-reading wave: one idea (herd aimed fire by
moving slowly, rest in the pocket it leaves, herd it back faster) with
no density tricks. It teaches the pivot Restream Meadow later assumes,
and gives stage 2 a calm-looking wave that still punishes panic.

## Abstract geometry
Phase A: aimed pink streams from top-left files; the player inches
right along the bottom, laying the stream behind them. Phase B (sit):
aimed fire stops; two side pods lay a slow pink lattice whose gap is a
wide bottom-centre pocket — stillness is briefly correct, and riding
the lattice edge is the greed. Phase C: aimed streams return from
top-right, faster; the player streams back left, and a single red
aimed shot on a slow beat prices cutting the turn early through the
old stream. Failure mode is reversing into your own herded fire.

## GRAFT translation
Aimed streams are pink: the stream wall's edge is a continuous graze
ride, so correct slow streaming pays. The sit lattice is pink too —
its edge is the rich seat, its centre the safe seat. Red appears once,
as the pivot price in phase C: crossing back through the stream's
tail costs a plate instead of being free.
Existing rules only: pink graze grafts a plate and at full shell
climbs toward ×12, red cracks a plate and (test preset) knocks the
climb down one whole number past ×6, core contact lethal, throw
clears pink locally and is the escape (red survives it). No new
mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN stream_sit_stream(cycle=18s)
  A 0-6s   STREAM-R: sweep files top-left, aimed pink emit 0.38s
           speed 115, aim locked at emit; player inches x 60->300
  B 6-10s  SIT: aimed off; pods x=44/316 pink lattice rings 10,
           gap centred x=180, every 1.4s speed 95; pocket ~90px
  C 10-16s STREAM-L: sweep files top-right, aimed pink emit 0.30s
           speed 135; pivot gunship red aimed 1 per 1.6s speed 140
  D 16-18s BREATH: all emit off, survivors peel/exit
  RULES    pink ride = stream edge + lattice edge; red = pivot price
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~35/s, ≤110 | 95–125 | 110px sit, wide stream lane | 1.2s | ~12%, fence at turn | optional edge ride | streaming + pivot | **T2** |
| Mk.II | ~70/s, ≤170 | 95–140 | 70px sit, lane narrows in C | 0.9s | ~28%, prices early reversal | edge ride pays, centre safe | none new; first combination | **T3** |

Rated by hardest sustained demand, not average (README rule). The sit
is an authored breath, not a tier discount: phase C sets the tier.

## Variants
| Variant | A emit/speed | B lattice | C emit/speed | Red | Pocket |
|---|---|---|---|---|---|
| GRAFT T2 | 0.45s / 105 | ring 8, 1.7s, 85 | 0.36s / 125 | 1 per 2.2s, fence only | 110px |
| Mk.II T3 | 0.38s / 115 | ring 10, 1.4s, 95 | 0.30s / 135 | 1 per 1.6s, pivot price | 70px |

Variants differ by emit interval/speed/red share and placement
(below), never by removing the sit.

## Stage placement
First sighting at GRAFT T2 early in stage 2, after red-as-danger is
taught and before Restream Meadow (PAT-005) asks for the same pivot
under carriers. Mk.II returns stage 2 late / stage 3 intro as a
breather-shaped wave between denser sections. Never stage 1: the
pivot price assumes red is already understood.

## What to feel for (Pat flight)
1. Does the slow stream feel like control or like waiting? Is the
   inching pace readable without a cue?
2. Does the sit read as earned rest, and is the lattice edge tempting?
3. In phase C, is the red shot clearly the price of turning early —
   or does it feel like a stray?
4. Is stillness punished in A/C but genuinely safe in B?

## Risks / watch items
- Camping: if a bottom corner survives A or C untouched, files are
  not herding — aimed emit must re-aim from each new file.
- The sit must not become a HOLLOW siphon seat: no climb without
  grazing the lattice edge; centre-sit pays nothing.
- Red tankable check: at full shell past ×6, eating the red to save
  the turn must cost more (plate + climb knock) than streaming wide.
- SHEAR stack: point-blanking files in A must not trivialise C.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives the
stream files, sit pods, and pivot gunship bodies and routes; emit
rates, speeds, and phase timings above are unchanged, and no new
attacks are added. Family assignments are placeholders until Pat
assigns named enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Sweep popcorn (placeholder) | Aimed pink stream files; their entry side sets stream direction | files of 5, A from left, C from right |
| Pod (placeholder) | Anchored lattice emitters for the sit; gap between them is the pocket | 2 |
| Pivot gunship (placeholder) | Top-centre anchor; sole red source, prices the early reversal | 1 |
| Lancer, carrier, diver/loop popcorn, boss parts | **None.** No carrier — the sit is the breath, and it must be earned by position, not a kill | 0 |

### Spawn, formation geometry, and paths

**Phase A files.** Files of 5 at t=0, 2, 4 from (−24,64), staggered
0.38s to match the aimed emit cadence. Each file flies a shallow arc
across the top: (−24,64) → (110,110) → (240,96) → exit (384,140),
speed ≈115px/s, spacing along path ≈34px. Aimed pink while x<300.
The files cross *above* the player band and their aim point trails
the player's slow rightward inch — the stream is laid behind the
player because the emitters keep moving right with them.

**Sit pods.** Spawn at (−30,150) and (390,150) at t=5.2, slide to
anchors **(44,150)** / **(316,150)** over 0.8s ease-out, arriving as
aimed fire stops at t=6. At anchor they hold x and bob ±6px on the
1.4s lattice period (y = 150 + 6·sin(2πt/1.4)), recoiling 2px outward
per ring. The lattice gap is centred x=180 by construction: rings
from both pods leave the bottom-centre pocket open. Pods are the
sit's landmarks — symmetric, still, obviously a rest beat.

**Pivot gunship.** Spawns at (180,−44) at t=8.5, descends to anchor
**(180,92)** over 1.2s ease-out during the sit's second half, so its
arrival telegraphs phase C before any red exists. At anchor it sways
x = 180 + 36·sin(2π(t−10)/6) through phase C (peak ≈38px/s),
following the player's leftward stream a half-beat behind — its red
aimed shot (1 per 1.6s) therefore threatens the *tail* of the old
stream, exactly where an early reversal would cut.

**Phase C files.** Mirrored: files of 5 at t=10, 12, 14 from
(384,64), arc (384,64) → (250,110) → (120,96) → exit (−24,140),
speed ≈130px/s, stagger 0.30s matching the faster emit. Aimed pink
while x>60.

### Banking

- Sweep files bank 18° toward travel, steady through the arc,
  easing to 8° on exit; A and C files bank in opposite signs so
  stream direction is readable from silhouette before the first
  aimed shot lands.
- Pods roll 5° toward centre (inviting, gap-facing) for the whole
  sit; roll flips outward only as they leave in the breath.
- Gunship banks toward its sway direction, up to 12° at sway peaks,
  following its own fire sweep; no wiggle — roll is a pure function
  of sway phase.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| A 0–6s stream-R | Left files arc across the top; player inches right under them, stream laid behind. Pods not yet present — the field is one idea |
| B 6–10s sit | Aimed off; pods anchor at (44/316,150) and lay the lattice; gunship descends to (180,92) at t≈9.7 as the visible warning that rest ends |
| C 10–16s stream-L | Right files arc back, faster; gunship sways after the player, red pricing the cut through the old stream's tail; pods hold anchors, lattice off |
| D 16–18s breath | Emit off; pods slide out their entry sides, gunship climbs off top, last file exits; field genuinely empty |

### Carrier / parts movement

No carrier and no detachable parts. The gunship is a single rigid
body; its sway is the only moving anchor. Pods do not interact with
files — file arcs pass above pod anchors (y≤140 vs pod y=150) with
no path collision, so the sit's symmetry is never broken by traffic.

### Exit / despawn / death

- **Popcorn:** survivors exit the opposite side at y≈140, despawn
  40px off-screen. None re-enters; each file is one crossing.
- **Pods:** at t=16 slide back out (−30,150)/(390,150) over 0.9s
  ease-in. If killed during the sit, that side's lattice stops and
  the pocket widens — killing a pod is a valid, slower-scoring way
  to buy safety, never required.
- **Gunship:** not expected to die (heavy HP class); if killed, red
  stops and phase C becomes a pure pink stream — a reward for
  aggression, priced by the attention it took. Otherwise climbs
  (180,92)→(180,−44) over 1.0s ease-in during the breath.
- **Popcorn death:** small burst in place (≤34px); emitted pink
  unchanged. No cancel anywhere in this pattern.

### Player pressure intent

- **Denies:** the side the stream was laid on (A: left/bottom-left;
  C: right/bottom-right), the top band under the file arcs, and —
  via red — the shortcut back through the stream's tail.
- **Invites:** slow continuous travel along y≈480–580 grazing the
  stream wall's edge, a genuine sit at bottom-centre (x≈145–215)
  during B with the lattice edge as the rich seat, then the faster
  return. Safe seat = sit centre; rich seat = stream/lattice edge.
  Stillness is punished in A/C by re-aiming files, rewarded in B —
  that contrast is the lesson.

### Placement notation (Claude-buildable)

```
PLACE   stream_sit_stream
  SPAWN sweep x5 files A t=0,2,4 at (-24,64) stagger=0.38
  MOVE  sweep A (-24,64)->(110,110)->(240,96)->(384,140) speed=115
        # aimed pink emit=0.38 while x<300; mirror x for C files
  SPAWN pod_L at (-30,150) t=5.2  pod_R at (390,150)
  MOVE  pods -> (44,150)/(316,150) dur=0.8 ease=out
  ANCHOR pods bob y=150+6*sin(2pi*t/1.4); lattice ring10 gap x=180
  SPAWN gunship at (180,-44) t=8.5
  MOVE  gunship -> (180,92) dur=1.2 ease=out
  MOVE  gunship sway x=180+36*sin(2pi*(t-10)/6) during C
        # red aimed 1/1.6s; aimed pink off in B/D
  SPAWN sweep x5 files C t=10,12,14 at (384,64) stagger=0.30 speed=130
  BANK  sweeps 18deg toward arc; pods 5deg to centre; gunship <=12deg
  EXIT  t=16 pods slide out dur=0.9; gunship climbs out dur=1.0
  DEATH pod -> its lattice stops; gunship -> red stops; no cancel
```

### ASCII placement diagram (sit, t≈8)

```
y=0    ┌────────────────────────────────┐
y=64   │  A files done      C files →   │  stream direction flips
y=92   │           [GUNSHIP]            │  arrives during sit = warning
y=150  │[POD(44,150)]      [(316,150)POD]│  lattice rings, gap centre
       │    ○  ○  ○  ○  ○  ○  ○  ○     │  pink lattice, edge = rich
y=320  │                                │
y=500  │        [ pocket ~90px ]        │  sit centre safe, edge pays
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (emit/speeds per Variants) |
|---|---|
| GRAFT T2 | As written but pods wider apart at (36,142)/(324,142) (110px pocket), gunship sway ±28px, files speed 105/120px/s, gunship arrives later (t=9.0) so the sit reads longer |
| Mk.II T3 | Pods step in/down to (52,162)/(308,162) — lattice reaches closer to the player row, pocket 70px; gunship sway ±44px and anchor lower (180,104), red tail sits closer to the return lane; C files speed 145px/s, arc 16px lower (exit y=156) |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT
translation, move/graze/throw. Static tool ≠ feel verdict.

## Build checklist
- [ ] Tier matches slot: T2 first sighting stage 2 early, Mk.II T3 return
- [ ] Pink brightest, red punctuation; freeze-frame readability check
- [ ] No camp spot in A/C; sit centre pays nothing (no HOLLOW climb)
- [ ] Red pivot price cannot be tanked free at full shell past ×6
- [ ] Throw-escape works in C without erasing the red price
- [ ] Placement choreography present; gunship arrival telegraphs C;
      breath leaves the field empty
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping
