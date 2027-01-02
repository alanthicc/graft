# PAT-017 — Spiral Abbess

- **Role:** end-boss encounter (full fight, 4 phases)
- **Tier(s): GRAFT T4 · Mk.II T5** (Teaching T3 opening phase only)
- **Stage home:** Stage 3 end boss (GRAFT) · Stage 4 end boss / loop return (Mk.II)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, spiral, rose, counter-rotation, pink-ride, red-price, throw-escape, parts

## Inspiration & honest limit

Mushihimesama / Mushihimesama Futari spiral finales (Aki / Larsa family:
two dense spiralling streams, a followable lane between waves, overlap
of successive waves as the real killer) crossed with ESPGaluda's Jakou
crystal finale (central body flanked by small crystal emitters, a final
form whose pattern is a rotating weave you hop across, not a wall you
read once). What was extracted is only that abstract shape: *rotating
spiral arms whose gaps form a travelling lane, plus flanking emitter
parts that change the lane's width when they die.*

Honest limit: sources consulted establish encounter identity, reputation
and broad mechanics only — no frame data, no measured angles, speeds or
emit intervals were taken from either game, and none are claimed. Every
number below is a GRAFT-native abstraction authored for a 360×640 test.
The rose/abbess dressing, pink/red job split, part behaviour and phase
structure are GRAFT's, not Cave's. Classics are a foundation, not a
template. Pat's flight is the feel verdict; bot clears do not judge
readability or camping.

Sources:
- https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama
  (Futari Ultra Larsa: two spiralling dense streams, falling bullets
  joining late, RNG overlap forcing bombs — the overlap problem this
  entry authors away; see Risks)
- https://www.youtube.com/watch?v=Inq1LYYxyt0
  (Mushihimesama Ultra TLB Aki notes: final pattern static but rotation
  direction random, a wide lane to follow to the sides, wave-on-wave
  overlap as the lethal moment, bomb timing as the intended escape —
  here the throw takes that escape job, and rotation is authored, never
  random)
- https://shmups.wiki/index.php?title=Espgaluda&diff=40109&oldid=25866
  (Jakou final form: large crystal body, small crystals left/right
  shooting, bomb/Kakusei resistance — identity and part layout only;
  no bomb-shield or heal-on-bomb mechanic is imported)
- https://retroachievements.org/achievement/473776
  (ESPGaluda final pattern played as hopping across gaps in bullet
  streams — the movement verb this entry is built around)

Explicitly **not** imported: bomb shields, Kakusei slow-down, RNG
rotation direction, suicide/bomb timing strats, any Cave sprite, name
or exact pattern. No new mechanic without Pat's word.

## Why it earns its place

The library has an orbit ring (PAT-012 Queen's Rosary) and a duel
(PAT-013 Little Executioner) but no true *spiral* boss — the pattern
where the safe place is a lane that rotates and the player must travel
with it or cut across it. The Abbess teaches that verb at T4 (one
spiral, wide lane), complicates it with counter-rotation and
destructible petal parts, and ends on a double spiral whose lane is
narrow enough to price greed without reaching finale T6. She is the
mid-game exam for "follow the lane, ride its pink edge, throw across
the seam when the waves overlap" — fluency the finale patterns assume.

## Abstract geometry

- A central hull emits **spiral arms**: streams whose emission angle
  rotates at constant angular speed, so bullets trace curved arms with
  a clean lane between adjacent arms. The lane's angular position at
  the player row rotates at the same rate; the pocket is a *travelling
  wedge*, not a spot.
- **Counter-rotation:** a second, slower spiral turns the other way.
  Where the two spirals cross they form a rose / lattice; the lane
  periodically pinches at crossings and opens between them — breath
  and squeeze are built into the geometry, on a beat.
- **Flanking petal parts** add short aimed fans that narrow the lane
  on one side. Killing a petal widens the lane permanently on that
  side but speeds the spiral (authored compensation, see Phase 3) —
  part order is a route choice, not a free win.
- **Wave overlap** (the Aki/Larsa killer) is authored, not random:
  each phase ends its cycle with a deliberate overlap beat where the
  next spiral wave starts before the last has cleared the player row.
  That beat is the throw-escape window, telegraphed by the hull
  flaring its petals 0.5s early.
- Failure mode: standing still (the lane rotates away and an arm
  arrives), chasing the lane too far to a wall (cornered by the next
  arm), or riding the pink edge so greedily that the red thorn line
  (below) prices the climb.

## GRAFT translation

Existing rules only — pink graze grafts a plate and feeds Fever
(per plate to ×6; at full shell, grazing climbs toward ×12); red can
never be grafted, cracks a plate off, and under the current test
preset knocks the climb down one whole number past ×6; every bullet,
pink included, is lethal on core contact; the throw/release clears
pink locally and is the escape; boss clock runs throughout so the
fight cannot be stalled for graze. No new mechanic.

- **Pink ride:** the spiral arms themselves are pink. The lane between
  arms is safe; the arm's *edge* is the rich seat — ride just inside
  the lane against the pink arm to graze continuously and climb. The
  lane travels, so the rich seat travels: holding ×12 means flying
  the rotation, not finding a spot. This is the whole fight's score
  line.
- **Red price:** a sparse **thorn line** — single red bullets emitted
  along the centre of the lane at long intervals (Phase 2+), plus red
  aimed pairs from the core at cycle peaks. Red sits exactly where
  the lazy safe seat is, so safety and greed trade places: the lane
  centre is safe from pink but priced by red; the pink edge is rich
  but one twitch from core contact. Tanking a thorn at full shell
  costs a plate *and* (test preset) a whole climb number — red is
  never free.
- **Throw escape:** the authored overlap beat (each cycle) and the
  Phase 4 seam crossing are built to be thrown through: throw clears
  the pink arm locally, red thorns remain and must still be respected,
  so the throw is a lane-change, not an invulnerability button.
  Throwing also resets position when the lane has carried the player
  to a wall.
- **Fever economy:** arms are dense enough that a full-shell player
  who rides the edge climbs steadily; a player who sits lane-centre
  and eats thorns bleeds climb numbers. Fever is paid on the number
  on screen as usual; nothing here changes the one-rule score.
- **Parts:** petal turrets are destructible (part-disable), choir pods
  in Phase 3 are cancel-carriers in the existing sense — killing one
  as it crosses the lane clears its own pink fan locally and opens a
  breath. No bullet-cancel payoff beyond existing rules.
- **Look guardrails:** pink brightest, red punctuation; amber is enemy
  glow only (petal cores), flesh wine never orange, gold pickups only
  (none spawn from the boss), no ribs. Shake only on boss death
  (mid/end-boss rule); no slomo (not the final boss).

## Encounter structure (full fight)

Boss clock runs all phases. Phase changes happen on HP thresholds;
each transition is a 2.0s authored breath (streams stop, petals fold,
hull repositions — see placement) so the new read arrives clean.
Indicative HP split for a first build (Claude to tune against real
DPS; numbers are proportions, not gospel):

| Phase | Name | HP share | Tier (GRAFT / Mk.II) | One-line read |
|---|---|---|---|---|
| 1 | Procession | 25% | T3 / T4 | One pink spiral, wide lane, learn to travel |
| 2 | Rose Window | 30% | T4 / T5 | Counter-rotating second spiral + red thorn line |
| 3 | Petal Shears | 25% | T4 / T5 | Petal parts detach and orbit; choir carriers cross the lane |
| 4 | Abbess Unveiled | 20% | T4 peak / T5 | Double spiral, narrow lane, overlap beats, desperation tail |

### Phase 1 — Procession (teaching the lane)
Single 3-arm pink spiral, clockwise, slow rotation. No red except one
telegraphed core pair per cycle so red's job is shown, not priced.
Lane at player row ≈ 70–90px wide. The player learns: the safe place
moves in a circle; follow it or throw across an arm. Petals closed
(armour), no part damage yet — silhouette first.

### Phase 2 — Rose Window (the rose)
Main spiral gains a 4th arm; a second 2-arm spiral counter-rotates
slower, weaving the rose lattice. Red thorn line starts down the lane
centre. Petals open: two petal turrets (left/right) become
destructible and add short pink fans that narrow the lane's edges.
Killing a petal stops its fan (lane widens that side) — first route
choice. Overlap beat introduced at cycle end, telegraphed.

### Phase 3 — Petal Shears (parts move)
Surviving petals detach and orbit the hull slowly (placement below),
their fans now sweeping. Choir pods (cancel-carriers) cross the lane
horizontally in pairs on a beat; killing one mid-lane clears its fan
and buys a breath, ignoring them lets their pink fans stitch the lane
shut briefly. Spiral rotation speeds up in authored steps each time a
petal dies (+8% per petal, capped) so part-killing trades width for
tempo. If both petals died in Phase 2, Phase 3 runs with faster base
rotation and extra choir pairs instead — no dead phase.

### Phase 4 — Abbess Unveiled (desperation)
Petals gone or folded; hull opens, face-core exposed (heavies-and-up
rule). Double spiral: two 3-arm pink spirals counter-rotating at
matched speed, lane narrow (40–55px GRAFT / 28–40px Mk.II), thorn line
denser, core red pairs at each overlap beat. Final 25% of phase HP:
rotation direction flips once, telegraphed by a 1.0s full stop of
emission (the only still moment in the fight — a held breath), then
resumes reversed at +10% speed. Death: end-boss shake, arms stop with
the hull, no slomo.

## Notation (Claude-buildable, 360×640)

Angles in degrees, 0° = straight down (+y), positive = clockwise.
Speeds are px/s at emission; judge at player row per README.
Emit interval is per arm unless stated. All rotation authored/fixed —
no RNG direction, no reactive tracking except the named aimed pairs,
which lock at fire time from a settled hull.

```
PATTERN spiral_abbess(360x640, origin TL, player row y=540-580)
  RULES existing only: pink graze=graft/Fever, full-shell graze climb to x12,
        red=crack plate + (test preset) climb -1 whole number past x6,
        core contact lethal, throw clears pink locally, boss clock always on

  PHASE1 procession(cycle=12s)            # T3 teach / T4 Mk.II
    SPIRAL_A arms=3 pink, emit 0.11/arm (~27/s), speed 125, rot +18deg/s CW
    CORE red aimed pair every 4.0s, speed 150, spread 10deg, telegraph flare 0.4s
    LANE ~80px at player row; BREATH last 2.0s of cycle: emit pauses, lane parks
  PHASE2 rose_window(cycle=14s)           # T4 / T5
    SPIRAL_A arms=4 pink, emit 0.10/arm (40/s), speed 140, rot +22deg/s
    SPIRAL_B arms=2 pink, emit 0.13/arm (~15/s), speed 120, rot -14deg/s
    THORN red single down lane centre every 1.8s, speed 145 (lane-centre price)
    PETALS x2 pink fan 5-way +-24deg every 2.6s, speed 135 (destructible)
    OVERLAP beat t=12.5-14s: next A wave starts early; flare telegraph at 12.0s
    BREATH 0-1.5s of cycle: B pauses, thorns hold
  PHASE3 petal_shears(cycle=14s)          # T4 / T5
    SPIRAL_A arms=4 pink, emit 0.095/arm (~42/s), speed 145, rot +24deg/s
             (+8% rot per petal killed, cap +16%)
    SPIRAL_B arms=2 pink, emit 0.12/arm (~17/s), speed 125, rot -16deg/s
    THORN red every 1.6s speed 150; CORE red pair every 3.2s speed 160
    PETALS detached, orbiting (see PLACE), fan as Phase2 but aimed +-10deg to lane
    CHOIR pods x2 pink fan 3-way, cross lane on beat every 7s (cancel-carriers)
    OVERLAP beat + BREATH as Phase2
  PHASE4 unveiled(cycle=12s)              # T4 peak / T5
    SPIRAL_A arms=3 pink, emit 0.085/arm (~35/s), speed 155, rot +27deg/s
    SPIRAL_B arms=3 pink, emit 0.085/arm (~35/s), speed 155, rot -27deg/s
    THORN red every 1.3s speed 160; CORE red pair at each overlap, speed 175
    LANE 40-55px (T4) / 28-40px (T5); OVERLAP every cycle, flare 0.5s prior
    FINAL 25% HP: emit STOP 1.0s (held breath) -> rotation REVERSES, +10% speed
  TRANSITIONS 2.0s breath: streams off, petals fold/open, hull repositions
  DEATH shake (end-boss), streams stop with hull, no slomo, no cancel payoff change
```

Density sanity (README tiers): Phase 2–3 emit ≈ 55–65 pink/s + thorns
and fans ≈ 75–95/s total on GRAFT — inside T4's 85–115/s band once
fan bursts land, with on-screen count held ≤260 by arm spacing; Mk.II
numbers in Variants push into T5's 110–150/s. If a build measures
under band, raise emit rate before raising speed — the lane must stay
followable.

## Enemy placement & movement choreography (required)

Coordinates 360×640, origin top-left, x right, y down; player row
≈ y 540–580. The placement *is* the pattern: the hull's slow travel
drags the spiral origin, so the lane at the player row moves from
boss movement as well as rotation, and the petals' orbit periodically
puts a fan origin inside the lane's mouth.

### Roster / roles
| Actor | Placeholder family/part | Role |
|---|---|---|
| Abbess hull | boss body (placeholder heavy, face-core Phase 4) | Spiral origin; red core pairs; thorn line |
| Petal turrets ×2 | boss parts (destructible, Phase 2+) | Pink fans narrowing lane edges; part-disable route choice |
| Choir pods ×2 per crossing | pod family, cancel-carriers (Phase 3) | Cross the lane; kill = local pink clear + breath |
| Adds | — none else | No popcorn; spiral + parts are the whole read |

### Spawn entry & formation geometry
- t=0.0–2.4s: hull descends (180, −140) → (180, 150), ease-out cubic,
  petals closed like a bud. No fire on entry. WARNING beat precedes
  per house style (yellow hazard bars; not this entry's design).
- t=2.4–3.4s: petals unfold to (±62, +18) offsets from hull centre —
  settled petal anchors (118, 168) and (242, 168) — over 1.0s
  ease-in-out, then a 0.6s still beat. Spiral A starts only after the
  still beat: first sighting teaches silhouette, then lane.
- Settled formation: hull centre (180, 150), petals flanking low,
  spiral origin at hull core (180, 158). Lane mouth at player row is
  ~390px below origin — rotation, not bullet speed, sets lane travel.

### Paths, anchors, movement
- **Hull anchor (Phases 1–2):** slow figure travel, x = 180 ± 42,
  period 14s (one cycle), y = 150 ± 10, period 7s; peak lateral speed
  ≈ 19 px/s. The spiral origin wandering ±42px means the lane's
  resting position never repeats exactly cycle to cycle, while staying
  slow enough to read. Banking ≤5° following lateral travel; petals
  bank 8° outward, following their fan sweep.
- **Phase 3:** hull travel widens to x = 180 ± 54, period 14s, y sinks
  to 162 ± 10 — origin closer to player row, lane arrives sooner.
  Detached petals orbit hull centre at r=86, period 11s, opposite
  directions (left petal CW, right CCW), tangential ≈ 49 px/s, nose
  tangent to orbit, bank 12° into orbit. When a petal's orbit carries
  it to the bottom of the circle (y ≈ 248) its fan origin sits inside
  the lane mouth — the authored pinch, twice per orbit, alternating
  sides.
- **Phase 4:** petals fold away (or are dead); hull recentres
  (180, 158), travel narrows to x ± 26, period 12s — a steadier origin
  for a faster spiral, so difficulty comes from rotation, not origin
  wander. Final-25% reversal: hull rises to y=146 during the 1.0s
  emission stop, then sinks back as reversed spiral starts.
- **Choir pods (Phase 3):** enter telegraphed from side edges —
  left pod (−24, 330) → (384, 330) and right pod (384, 386) →
  (−24, 386), staggered 0.8s, constant 95 px/s, slight sine bob ±6px
  period 1.6s, bank 10° toward travel. They cross *through* the lane
  band (y 330/386), never behind the boss; crossing takes ~4.3s.
  Chevron telegraph 0.5s before each entry (side spawn rule).

### Phase repositioning (tied to bullet phases)
| Phase | Hull | Petals | Choir | Intent |
|---|---|---|---|---|
| 1 Procession | (180,150) ±42 travel | closed, then unfolded anchors | — | Wide lane, origin wander only |
| 2 Rose Window | as above | anchored (±62,+18), fans on | — | Lane edges narrowed; part choice |
| 3 Petal Shears | ±54, y=162 | detached, counter-orbit r=86 | pairs cross y=330/386 every 7s | Pinch travels; carriers cross lane |
| 4 Unveiled | ±26, y=158 (146 at reversal) | folded/gone | — | Steady origin, fast double spiral |
| Transition breath | glides to next anchor over 2.0s ease-in-out | fold/unfold visibly | exit | Breath readable in silhouette |

### Carriers / parts — sibling death
- Petal killed Phase 2: fan stops immediately, that side's lane edge
  opens ~18px; surviving petal slides 14px toward centre over 1.5s
  ease-out (partial compensation, still a net win). Spiral rotation
  +8% from next cycle (telegraphed by petal flare at cycle start).
- Petal killed Phase 3 (orbiting): orbit collapses — survivor's orbit
  radius shrinks 86 → 72 and period shortens 11s → 9.5s, so its
  bottom-pinch comes more often; rotation +8% as above. Both petals
  dead: Phase 3 continues on spiral + choir only, choir pairs every
  5.5s instead of 7s.
- Choir pod killed mid-crossing: its fan bullets clear locally
  (existing carrier-cancel), pod breaks up clear of the lane; partner
  continues — half a breath, earned by position. Ignored pods exit
  the far edge and despawn; their fans stitch the lane for ~1.5s,
  punishable but never a wall (throw still crosses).

### Exit / death
- Phase transitions never exit the field; breath glide above.
- Boss death: end-boss shake only; spiral/thorn emission stops with
  hull, petals (if any) lose cohesion and drift outward-down ~70 px/s
  breaking up clear of player row; choir pods, if crossing, stop
  firing and exit their current heading. No slomo (not final boss),
  no bullet-cancel beyond existing throw/carrier rules.

### Pressure intent
Denied: lane centre (red thorns), walls at overlap beats (lane
carries you there, next arm arrives), stillness everywhere (rotation).
Invited: the pink arm's inner edge — the travelling rich seat — and
the throw lane-change at overlaps. Safe seat = lane centre between
thorns (survivable, climb-poor); rich seat = pink edge at full shell
(climb-rich, one twitch from death, thorn-priced if you drift centre).
Anti-camp: rotation + origin wander + thorn line; there is no static
coordinate that stays safe for a full cycle in any phase.

### Placement notation
```
PLACE spiral_abbess(360x640, origin TL)
  ENTRY hull (180,-140)->(180,150) 2.4s ease-out, no fire;
        petals unfold 2.4-3.4s to (118,168)/(242,168); +0.6s still, then spiral
  ANCHOR hull x=180+-42 T=14s, y=150+-10 T=7s (P1-2); P3 x+-54 y=162;
        P4 x+-26 y=158, reversal rise y=146; bank <=5deg to travel
  PETALS P2 anchored (+-62,+18) bank 8deg out; P3 orbit r=86 T=11s counter-
        rotating, nose tangent, bank 12deg in; bottom pinch y~248
  SPAWN choir P3 every 7s: (-24,330)->(384,330) and (384,386)->(-24,386),
        stagger 0.8s, 95px/s, bob +-6 T=1.6s, chevron 0.5s prior
  PHASE transitions: 2.0s breath glide, streams off, petals fold/unfold
  DEATH petal -> fan stops, sibling slides/orbit tightens, rot +8% next cycle;
        boss -> shake, emission stops, parts drift out-down 70px/s, no slomo
```

### ASCII diagram (Phase 2 settled, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │      [PETAL] [ABBESS] [PETAL]│  hull (180,150)
       │        (118,168) (242,168)   │  petals flank low
       │      pink spiral arms ↻      │  A CW, B counter-rotates
       │       ╲  lane  ╱  ·thorn·    │  red thorn down lane centre
       │        ╲      ╱              │  lane travels with rotation
       │     rich seat = pink edge    │
       │           ▲ player           │  y≈540–580
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```
Phase 3 variant: petals leave anchors and counter-orbit the hull
(r=86); choir pods cross horizontally at y=330 and y=386 through the
lane band.

### Tier-variant placement changes
Placement escalates before density (README rule):
- **Teaching T3 (Phase 1 only, first sighting):** hull travel ±30,
  petals stay closed, no choir, lane ~90px, breath 2.5s.
- **GRAFT T4:** as above.
- **Mk.II T5:** hull y +12 lower in every phase (origin closer), travel
  ±54 from Phase 2, petal orbit r=78 / period 9.5s in Phase 3 (pinch
  lower and oftener), choir crossings at y=352/404 (deeper into player
  space) every 6s, transition breath 1.6s — shortened geography,
  never deleted. Rotation direction and authored beats unchanged, so
  the T4 read transfers.

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). Scores
are the tier each column demands on its own.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching (P1) | T3 (~30/s) | T3 (125) | T3 (~85px, travels) | T3 (≥0.9s) | T2 (shown) | T3 (edge pays) | T2 (one verb) | **T3** |
| GRAFT | T4 (75–115/s) | T4 (140–160) | T4 (40–55px P4) | T4 (0.6–0.8s) | T4 (thorn prices centre) | T4 (rich=dangerous) | T4 (fluency assumed) | **T4** |
| Mk.II | T5 (110–150/s) | T5 (160–185) | T5 (28–40px P4) | T5 (0.45–0.6s) | T5 (red inside ride) | T5 (full-shell dare) | T5 (none) | **T5** |

Variants differ by emit interval / speed / red share / placement
geography, never by removing the authored breath or the overlap
telegraph.

## Variants

| Knob | Teaching T3 | GRAFT T4 | Mk.II T5 |
|---|---|---|---|
| Spiral A arms (P2+) | 3 | 4 | 4 |
| Spiral A emit/arm | 0.12s | 0.10s | 0.082s |
| Spiral A speed / rot | 125 / +18°/s | 140 / +22°/s | 160 / +26°/s |
| Spiral B arms / rot | — (P1 only) | 2 / −14°/s | 3 / −18°/s |
| Thorn interval / speed | — | 1.8s / 145 | 1.35s / 170 |
| Core red pair | 4.0s / 150 | 3.2s / 160 | 2.6s / 185 |
| Lane width P4 | — | 40–55px | 28–40px |
| Hull y / travel | 150 / ±30 | 150 / ±42 | 162 / ±54 |
| Petal orbit (P3) | — | r=86, T=11s | r=78, T=9.5s |
| Choir crossing | — | y=330/386, 7s | y=352/404, 6s |
| Overlap telegraph | — | flare 0.5s | flare 0.5s (kept) |
| Transition breath | 2.5s | 2.0s | 1.6s |

## Stage placement

- **GRAFT T4:** Stage 3 end boss. Stage average sits one tier below
  (T3 waves, T3 mid-boss) per README guidance; Phase 1's T3 teaching
  opening is the first-sighting variant rule applied inside the fight
  itself. Do not place before pink-ride and throw-escape are both
  taught and combined (Stage 2 at earliest in a reshuffle).
- **Mk.II T5:** Stage 4 end boss, or loop/second-loop return of the
  Stage 3 boss with the Mk.II column. Not a Stage 5 finale — PAT-012/
  013/018 own that slot; the Abbess is the exam before the finale.
- **Not** High Orbit: that stage's boss slot and red-from-the-start
  teaching are settled; this entry implies no change there, and no
  Pale Admiral work (Admiral hold stands — placeholder hull only).

## What to feel for (Pat flight)

1. Does the lane read as a *place you travel with*, or as noise? Can
   you name where the lane will be in two seconds?
2. Is the pink edge rideable at full shell — does the climb feel
   earned by flying the rotation, or does the arm feel untouchable?
3. Do thorns price the lane centre without making it feel unfair —
   is eating one a decision you regret, not a tax you resent?
4. Is the overlap beat readable (flare → throw) or does it feel like
   the Aki-style random wall? Does the throw feel like the intended
   answer?
5. Petal choice: does killing one feel like a route decision
   (width vs tempo), or an obvious first move?
6. Phase 4 reversal: does the 1.0s stillness read as a held breath
   and fair warning, or as a bug/stall?
7. Stillness check: is there anywhere you can sit for a full cycle?
   (There should not be.)

## Risks / watch items

- **Overlap fairness:** the source patterns' known failure is RNG
  wave overlap forcing bombs. Here overlap is authored and
  telegraphed, but if hull wander ±42px makes the overlap geometry
  vary too much cycle to cycle, it will *feel* random. Watch: cap
  wander during overlap beats, or pin hull x at beat start.
- **Camping:** lane-centre thorn-dodging at low climb could become a
  safe stall if thorn interval is too sparse — boss clock is the
  backstop, but score-wise the rich seat must clearly out-pay.
  Conversely, wall-camping during breaths: breath lane must park
  away from walls.
- **Tankable red:** if a full-shell player can eat thorns and keep
  climbing net-positive, the greed column is lying — re-price (thorn
  density at lane centre) before raising spiral density. Depends on
  the climb-cut test preset surviving Pat's flight; if it does not,
  thorn interval must shorten to compensate.
- **HOLLOW siphon:** dense pink arms are a siphon buffet — verify
  HOLLOW cannot climb without grazing (standing bug watch) against
  arm-edge proximity specifically.
- **SHEAR stack:** point-blank under the hull during breaths/phases
  with closed petals — check SHEAR cannot melt a phase before its
  pattern runs; phase HP shares assume mid-range DPS.
- **Readability:** counter-rotating pink-on-pink lattice is the
  prettiest and most illegible option. Freeze-frame check at game
  size: arms must read as arms, thorns must pop as red punctuation,
  petal fans must not merge visually with spiral B. If B muddies A,
  cut B's emit before cutting A's.
- **Part-order degeneracy:** if killing both petals ASAP is always
  optimal, the +8% rotation compensation is too weak; if never
  killing them is optimal, fans are too weak. Either is a tuning
  flag, not a redesign.
- **Rotation sickness / tracking load:** constant rotation for a
  multi-minute fight — Pat's flight decides whether Phase 2's rose
  is beautiful or exhausting; breaths are the relief valve, do not
  shorten them to fix pacing.

## Simulator / proof

None yet — catalogued on paper. Before any Godot build, add to the
shared `pattern-library-simulator.html` as a selectable entry with
hull travel, petal orbit and choir crossings drawn moving in phase
(placement-pass standard), so lane travel and overlap beats can be
judged statically. Static tool ≠ feel verdict; Pat flying it is.
