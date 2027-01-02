# PAT-003 — Growing Armour

- **Role:** stage wave / power fantasy
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 1 late → stage 2
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, pink-ride, crescendo, full-shell

## Inspiration & honest limit
Batsugun transformation/level-up waves (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://retrocean.com/arcade/batsugun/

## Why it earns its place
Batsugun lets the ship visibly grow; GRAFT’s shell already is that growth. A wave that feeds plates in a crescendo sells the fantasy.

## Abstract geometry
Three popcorn arcs left-centre-right, each denser, feeding a heavy that drops a pink fan. Pressure rises by generosity, not speed.

## GRAFT translation
Pink arcs are plate food; killing the heavy opens a pink fan to ride at full shell and start the climb. Red pair from heavy wings fences the greedy centre. Throw-escape after fan peak.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN growing_armour(cycle=18s)
  WAVES arcs at 0/5/10s, 8/12/16 popcorn, pink aimed speed 115
  HEAVY at 13s (180,110), fan 9 pink +-32deg emit 0.22s, red pair +-18deg
  RELEASE 17-18s no emit
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T2/T3** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Does full shell feel earned, then tempting to hold?
2. Is stillness punished and the breath readable?

## Risks / watch items
Too generous = extends trivial; cap plates per arc. SHEAR short range may farm heavy safely—test.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives the
three notated arcs and the heavy bodies and flight paths; counts
(8/12/16), timings (0/5/10s arcs, heavy 13s), fan shape, and speeds
above are unchanged, and no new attacks are added. Family assignments
are placeholders until Pat assigns named enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Diver popcorn (placeholder) | Arc 1: simple entry arcs that teach the food route | 8 |
| Loop popcorn (placeholder) | Arc 2: crossing sine file, denser food | 12 |
| Sweep popcorn (placeholder) | Arc 3: side-entry converging file, fullest food before the heavy | 16 |
| Gunship/heavy (placeholder) | Crescendo: anchors top-centre, owns the pink fan + red wing pair | 1 |
| Pod, lancer, carrier, boss parts | **None.** The heavy's wing emitters are fixed parts of its hull, not separate units; no supply pod, so plates come from grazing, not pickups | 0 |

### Spawn, formation geometry, and paths

**Arc 1 — divers, t=0, 8 units.** Two files of 4. Left file spawns at
(−24,−24) staggered 0.22s apart, right file mirrored at (384,−24).
Each diver flies a quarter-arc: entry waypoint (70,120) [mirror
(290,120)], apex waypoint (150,210) [mirror (210,210)], exit waypoint
(70,330) [mirror (290,330)], leaving through the side it came from —
a C-curve that dips toward centre and retreats. Path speed ≈105px/s
constant along the curve (ease only in the first/last 0.3s: in from
60px/s, out to 130px/s). File spacing along the path ≈46px, so the
arc reads as a dotted curve the player can follow. Each diver fires
its aimed pink (speed 115) on the existing cadence while between
y=80 and y=280.

**Arc 2 — loops, t=5, 12 units.** One file of 12 entering from the
top-left at (−24,64), staggered 0.18s, flying a horizontal sine
across the field: waypoints (60,96) → (140,150) → (220,96) →
(300,150) → exit (384,110). Path speed ≈95px/s; sine wavelength
≈160px, amplitude ≈27px about y=123. Spacing ≈34px along the path —
visibly denser than arc 1, same speed class: generosity, not speed,
is the crescendo. Aimed pink (speed 115) while on screen. The file
tail clears the right edge at ≈t=11.5, just before arc 3 peaks.

**Arc 3 — sweeps, t=10, 16 units.** Two files of 8 entering
simultaneously from both sides: left file from (−24,180) staggered
0.16s, right file mirrored from (384,180). Each sweep flies a shallow
converging diagonal to a centre waypoint — left file to (150,268),
right file to (210,268) — then bends down-out to exit through the
lower side it came from, (−24,430) [mirror (384,430)]. Path speed
≈115px/s, easing to 80px/s through the centre bend (the moment the
two files nearly meet at x=150/210, leaving a 60px notch at centre)
and accelerating to 140px/s on exit. Spacing ≈30px. Aimed pink
(speed 115) throughout; this is the arc that should complete the
shell.

**Heavy, t=13.** Spawns at (180,−84), descends the centre line to
anchor **(180,110)** over 1.3s ease-out (peak ≈210px/s settling to
rest — a heavy arriving with weight, then stopping dead). Wing
emitters sit at hull offsets (±52,+18), i.e. (128,128) and (232,128)
at anchor; the pink fan (9 streams, ±32°, emit 0.22s) originates at
the core (180,124), the red pair (±18°) at the wings, per notation.
From t=14.3 (arrival) the heavy holds anchor with a slow lateral
sway: x = 180 + 24·sin(2π(t−14.3)/4.4), y fixed 110 — peak sway
speed ≈34px/s, so the fan's origin drifts gently and the ride under
it must be re-centred once per 4.4s period, never chased.

### Banking

- Divers and sweeps bank toward travel, up to 24° on the tightest
  part of their curves (arc-1 apex, arc-3 centre bend), easing back
  to ≈8° on straighter legs. Bank sign always matches turn direction;
  no wiggle, no bank without a turn.
- Loops bank ±16° following their sine, proportional to horizontal
  velocity, flipping sign at each crest/trough — the file reads as
  one ribbon of banking bodies.
- Heavy rolls into its sway: roll = 5° · cos(2π(t−14.3)/4.4), leading
  the lateral motion slightly so the hull leans before it drifts —
  deliberate and readable. During entry it is unbanked; the roll
  fades in over the first sway second.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–5s arc 1 | Divers dip to y=210 at centre and retreat; field empties by ≈t=4.2. Small breath before arc 2 |
| 5–10s arc 2 | Loop file crosses left→right at y≈96–150, tail clearing ≈t=11.5 (brief overlap with arc 3's entry is intended layering, at different heights) |
| 10–13s arc 3 | Sweep files converge to the 60px centre notch at y=268, then peel out low. Shell should be full as they leave |
| 13–17s heavy | Heavy anchors (180,110) and sways ±24px; fan ride at full shell starts the climb, red wing pair fences the greedy centre |
| 17–18s release | Emit stops (per notation); heavy rises (below) and the field clears — authored breath |

### Carrier / parts movement

No carrier. The heavy's wing emitters are rigid hull parts: they
translate with the sway, recoil 2px up-screen on each red-pair shot,
and never detach or aim independently. Popcorn carry nothing.

### Exit / despawn / death

- **Popcorn:** survivors exit on their paths (arc 1/3 through the
  sides, arc 2 through the right edge) and despawn 40px off-screen.
  None loops back; each arc is one pass.
- **Heavy, not killed:** at t=17 emit stops, sway eases to centre,
  and it rises from (180,110) to (180,−84) over 1.6s ease-in
  (peak ≈180px/s), exiting through the top during the release beat.
- **Heavy, killed:** wing parts detach and fall outward-down toward
  (70,320) / (290,320) at 130px/s with a slow tumble (≤90°/s); the
  core drops straight down at 100px/s accelerating, despawning below
  y=680. Per the translation above, the kill is what opens the fan
  ride — placement keeps the wreck out of the fan lanes so the ride
  stays readable.
- **Popcorn death:** small burst in place (≤36px debris), bullets
  already emitted unchanged — the food already on screen stays food.

### Player pressure intent

- **Denies:** arc 1 denies the top corners in turn; arc 3's converge
  denies standing at centre y≈268 (the notch is for passing through,
  not parking); the heavy's body denies top-centre and its red wing
  pair prices sitting dead-centre under the fan.
- **Invites:** following each arc's curve at mid-height (y≈300–460)
  grazing the aimed pink as it comes — the placement literally draws
  the route the player should fly — then settling under the heavy's
  fan slightly off-centre, re-centring with its sway. Stillness earns
  no plates and eats aimed fire: punished by poverty first, bullets
  second, which fits a power-fantasy wave.

### Placement notation (Claude-buildable)

```
PLACE   growing_armour
  SPAWN diver x8  files L/R at (-24,-24)/(384,-24) t=0 stagger=0.22
  MOVE  diver arc (-24,-24)->(70,120)->(150,210)->(70,330)->exit side
        speed=105 ease=ends   # mirror x for right file; pink aimed 115
  SPAWN loop x12  file at (-24,64) t=5 stagger=0.18
  MOVE  loop sine (60,96)->(140,150)->(220,96)->(300,150)->(384,110)
        speed=95              # pink aimed 115
  SPAWN sweep x16 files L/R at (-24,180)/(384,180) t=10 stagger=0.16
  MOVE  sweep (-24,180)->(150,268)->(-24,430) speed=115, 80 at bend
        # mirror x for right file; 60px centre notch; pink aimed 115
  SPAWN heavy at (180,-84) t=13        # placeholder gunship/heavy
  MOVE  heavy -> (180,110) dur=1.3 ease=out
  MOVE  heavy sway x=180+24*sin(2pi*(t-14.3)/4.4) y=110 t=14.3..17
  PART  wing_L offset (-52,+18) wing_R offset (+52,+18)  # rigid, red pair
  BANK  popcorn toward travel <=24deg; heavy roll 5deg leading sway
  EXIT  heavy emit off t=17, rise -> (180,-84) dur=1.6 ease=in
  DEATH heavy wings detach to (70,320)/(290,320), core drops +y 100px/s
```

### ASCII placement diagram (heavy phase, t≈15)

```
y=0    ┌────────────────────────────────┐
       │           ╱ HEAVY ╲            │
y=110  │        [== CORE (180,110) ==]  │  sway ±24px, period 4.4s
y=128  │      wing(128,128) (232,128)   │  red pair ±18° from wings
       │       red \  pink fan  / red   │  9 pink, ±32°, from core
       │            \  |||||  /         │
y=350  │          ride off-centre       │  greedy centre = red-fenced
       │                                │
y=545  │           player row           │
y=640  └────────────────────────────────┘
  arcs: divers C-curves ↩↪ · loops sine → · sweeps converge to notch
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (counts/timings per notation) |
|---|---|
| Teaching T2 | Arc paths raised and widened: diver apex y=180, sweep notch at y=232 with an 84px gap, file staggers +0.04s (looser files); heavy anchors higher at (180,96) with sway halved to ±12px. Same route, more air around it |
| GRAFT T3 | As written above: notch 60px at y=268, heavy at (180,110) swaying ±24px — the fan ride must be actively re-centred, and arc 3 crosses low enough that finishing the shell means flying up to meet it |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
