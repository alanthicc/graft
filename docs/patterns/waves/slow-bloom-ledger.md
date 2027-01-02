# PAT-008 — Slow Bloom Ledger

- **Role:** heavy / squeeze+release
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 3-4 heavy
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** heavy, squeeze, release, cancel, greed

## Inspiration & honest limit
ESPGaluda Kakusei bullet-cancel scoring (abstracted, no slow-mo imported). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Espgaluda

## Why it earns its place
Galuda’s genius: dense fire becomes score when cancelled at the right moment. GRAFT’s throw is already that verb—this pattern prices its timing.

## Abstract geometry
Heavy seeds slow dense pink bloom spirals; bloom density peaks, then a red aimed volley. Killing/throwing at peak converts field; early = safe, late = rich and dangerous.

## GRAFT translation
Pink bloom is a bank: graze to climb, throw at peak to cash one-rule clear. Red volley is the deadline. No slow-mo mechanic added; existing throw guard is the window.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN slow_bloom_ledger(cycle=14s)
  SPIRAL 2 arms pink speed 105 emit 0.09, arm gap 46px
  PEAK 9s red aimed x5 speed 165; RELEASE 11-14 spiral stops
  RULE throw clear pays one-rule; red survives throw
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you wait for peak or cash early? Does waiting feel priced?
2. Is stillness punished and the breath readable?

## Risks / watch items
Bank farming: bloom must expire/convert, boss clock. HOLLOW siphon in bloom is the known bug class—gate it.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row y≈550.
All families below are placeholder assignments from the generic GRAFT roster
(popcorn / pod / lancer / gunship / heavy / carrier / boss parts) — final
sprites are an art-rollout decision, not a placement one. Placement uses
existing rules only; nothing here adds a mechanic. The bloom is a bank, and
placement is what makes waiting to cash it feel priced: the heavy comes
*down* toward the player as the bank grows, so the richest moment is also
the closest one.

### Roster & roles
- **Ledger heavy ×1 (heavy / carrier placeholder)** — owns the clock: the
  spiral, the t=9s red deadline volley, and the release. Face-core on the
  hull (heavies-and-up rule). It is the only red source in the pattern.
- **Bloom pods ×2 (boss-part / pod placeholder)** — the two spiral arms'
  emitters, mounted on short booms either side of the core. Their orbit
  radius sets the bloom's width; where the pods are is where the spiral is
  born, so the player reads bloom geometry off the bodies.
- **Feeder popcorn ×2 pairs (popcorn placeholder)** — side-lane pressure
  during the bloom so the edges of the field are not a free waiting room
  while the bank grows. Pink-only, fragile, worth plates.
- **Supply pod ×1 (pod placeholder)** — release-phase gold lane; the
  consolation/rebuild pickup after the cash-or-bail decision.

### Spawn entry & formation geometry
- t=−1.8s: heavy enters at (180, −80), pods folded against the hull,
  descends to anchor **H0 (180, 145)** over 1.8s, ease-out cubic.
- t=0–0.8s: pods unfold on their booms to **(115, 170)** and **(245, 170)**
  — orbit radius ≈70px from core centre, slightly below the core line so
  the spiral arms are born already angled into the playfield. Spiral
  emission starts at t=0.8 once the pods settle; nothing fires while the
  formation is still assembling.
- Formation is a wide, shallow triangle: core high centre, pods low
  flanks. The pocket under the core, between the two spiral arms (arm gap
  46px per notation), is the named rich seat.

### Phase-by-phase repositioning (tied to bullet phases)
- **SEED 0–4s (spiral building):** heavy sways gently between
  **(150, 145)** and **(210, 145)**, 4s period, sine ease (≈47px/s peak).
  Pods hold formation offset and begin a slow counter-rotation around the
  core — left pod clockwise, right pod anticlockwise, ±20° swing on the
  same 4s period — so the spiral arms breathe open and closed rather than
  spinning into a disc. Bloom is sparse; this is the read-the-shape beat.
- **BLOOM 4–9s (density peaks):** the whole formation *descends*,
  H0 y=145 → **H1 (180, 195)** over 5s (10px/s, linear with ease at both
  ends), sway continuing at reduced amplitude ±25px. Pod orbit widens
  radius 70→90px across the same window, pods ending near
  **(95, 225)** / **(265, 225)** at full sway extremes. Descent + widening
  is the squeeze: spiral is born closer to the player row and wider, the
  pocket under the core narrows and travels, and cashing early (throw,
  safe) vs waiting (rich, close) is priced by geography, not just bullet
  count.
- **Feeder popcorn:** pair 1 at t=3.0 enters (0, 260) and (360, 260),
  crossing horizontally at 130px/s through the mid-field, exiting opposite
  sides by t≈5.8; pair 2 at t=6.0 repeats 40px lower, y=300. Straight
  lines, pink 3-round bursts only. They cross *through* the bloom's edge
  lanes — the player waiting at a screen edge for a safe cash gets
  visited; the player riding the pocket never sees them up close.
- **PEAK / DEADLINE t=9s (red aimed ×5, speed 165):** 0.5s before the
  volley the heavy *recoils upward* y=195→175 and pods pull in radius
  90→70px — a whole-body inhale that telegraphs the deadline and briefly
  opens the pocket. Red volley fires from the core at t=9.0. Formation
  holds at (180, 175) through 9–11s, sway stopped: stillness from the
  enemy while the player decides — throw now and cash, or ride the red
  past and take the release window.
- **RELEASE 11–14s (spiral stops):** pods fold to the hull over 1s, heavy
  rises (180, 175) → **(180, 120)** ease-in-out, no fire. Supply pod
  enters (360, 210) at t=11.5 crossing right→left at 60px/s. If the heavy
  survives, it re-descends to H0 and the cycle repeats with sway phase
  flipped; after two full cycles the boss clock ends it (below) — the
  bank cannot be farmed forever, per Risks.

### Banking
Heavy banks into the sway, roll peaking at centre-crossing (~10°), level at
the extremes; descent adds a slight nose-down pitch that comes off during
the t=8.5 recoil, so the inhale reads in the hull as well as the pods.
Pods bank tangentially into their counter-rotation swing. Feeder popcorn
fly level and straight. No wiggle: every motion is on the 4s sway period
or the phase clock, so the pocket's travel is predictable enough to ride
and too constant to camp.

### Parts, death & exit
- Bloom pods are destructible parts. Killing a pod kills its spiral arm
  for the rest of the cycle — a real choice: shoot the bank's machinery
  for safety, or leave both arms earning. No replacement mid-cycle; pods
  re-form only if the heavy survives into a fresh cycle.
- Heavy death: pods detach and drift down/out at 50–80px/s, despawning
  off-screen; the standing bloom stays live — throw-cashing a dead
  heavy's bloom is the intended payoff, one-rule clear per notation.
  Red already in flight survives the throw, as always.
- Clock-out after two cycles: pods fold, heavy rises (180, 120) →
  (180, −90) over 2.2s ease-in, no parting volley; supply pod still
  crosses so a timed-out player is not left empty.

### Pressure intent
Vertical compression on a timer. The formation's slow descent converts
time (bank growth) into proximity (danger) at a fixed exchange rate, the
feeder pairs tax the edge seats, and the recoil telegraph makes the red
deadline a decision the player watches arrive rather than a surprise.
Release genuinely empties the top of the screen — the breath is spatial.

### Placement notation
```
PLACE slow_bloom_ledger(cycle=14s)
  ROSTER heavy x1, bloom pods x2 (spiral arms), feeder popcorn 2 pairs, supply pod x1
  ENTRY  (180,-80)->H0(180,145) 1.8s ease-out; pods unfold (115,170)/(245,170) r~70
  SEED   0-4  sway (150..210,145) 4s sine; pods counter-rotate +-20deg same period
  BLOOM  4-9  descend H0->H1(180,195) 10px/s, sway +-25; pod orbit r70->90
         feeders t=3.0 y=260, t=6.0 y=300, cross 130px/s pink bursts
  PEAK   8.5 recoil y195->175 pods r90->70 (telegraph); 9.0 red aimed x5 speed165
         9-11 hold (180,175) sway stopped
  RELEASE 11-14 pods fold, rise ->(180,120), supply pod (360,210) R->L 60px/s
  RULE   pod death = arm dead rest of cycle; 2 cycles max, then clock-out exit
```

### Diagram (bloom at full descent, t≈9)
```
  x=0        95       180       265        360
   |                                          |
   |            . - - H1 - - .                |  y=195 core (180,195)
   |          /    ( core )    \              |  sway +-25, descending
   |     [pod]      | red x5     [pod]        |  y~225 pods r=90
   |    (95,225)    v t=9.0    (265,225)      |
   |      @  spiral arms, gap 46px  @         |
   |       @      pocket           @          |  rich seat under core
   |  --> feeder popcorn y=300 ---------->    |  edge seats taxed
   |                 ^ player y~550          |
```

### Tier-variant placement changes
- **GRAFT T4:** as written above.
- **Mk.II T5:** descent deepens to H1 (180, 220) and pod orbit widens to
  r=100 (pods near (85, 250)/(275, 250)) — the pocket travels lower and
  narrower at peak; a third feeder pair crosses at t=7.5, y=340, taxing
  the low edge seats during the final bank seconds; recoil telegraph
  shortens to 0.35s. Spiral/red numbers follow the notation's tier step;
  the release window and its empty top-of-screen stay untouched.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
