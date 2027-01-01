# PAT-027 — Crossfire Procession

- **Role:** stage wave / heavy escorts / kill-order
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 3 late (T4, first full sighting) → stage 4–5 (T5)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** heavy, escorts, crossing-lanes, kill-order, pink-ride, red-fence, throw-escape

## Inspiration & honest limit
Ketsui late-stage heavy traffic under proximity-chip pressure, and Akai
Katana late-stage large enemies with escort traffic around a close-range
resource game (both abstracted). Sources establish encounter identity,
reputation and broad mechanics — Ketsui's complex patterns and
proximity-based chip scoring, Akai Katana's six stages, close-range
resource gain and phantom bullet interaction — not frame data, spawn
tables or measured timings. No source wave is reproduced: the two-lane
crossing, kill-order survivor anchor and all geometry/numbers below are
GRAFT-native abstractions for a test. Akai Katana is horizontal and no
phantom/deflect mechanic is imported; Ketsui chips/lock-shot are not
imported either. Classics are foundation, not template; pink/red jobs
change the pattern's meaning. Pat's flight is the feel verdict.
Sources:
https://shmups.wiki/index.php?title=Ketsui:_Kizuna_Jigoku_Tachi&oldid=19809
https://shmups.wiki/library/Akai_Katana
https://en.wikipedia.org/wiki/Ketsui:_Kizuna_Jigoku_Tachi

## Why it earns its place
Late-stage Cave traffic is not only denser, it asks *which large enemy
dies first while the escorts are still crossing your lane*. GRAFT has
heavies that hold a seat (PAT-009) and gates that price a lane
(PAT-007); it does not yet have a wave whose main decision is kill
order expressed as placement. Here the survivor of the two bearers
takes the centre anchor, so the player's target choice literally
decides whether the middle of the screen becomes the rich pink ride or
the red-priced seat for the rest of the wave. That is a stage-crafting
tool: put it before a mid-boss to let a strong player buy a rich
centre, or after a breather to tax a player who tunnel-visioned.

## Abstract geometry
Two heavies cross on parallel lanes in opposite directions — pink
bearer left→right on the upper lane (y=165), red bearer right→left on
the lower lane (y=255) — each trailed by two gunship escorts. Their
fans overlap into an X of fire at centre-crossing (t≈5.5s). The safe
pocket is the diagonal corridor between the pink fan's lower edge and
the red fan's upper edge; it travels with the crossing, then re-forms
mirrored on the return crossing, where the bearers also swap lane
heights. Failure mode is not raw density: it is committing to the
wrong bearer, then having to cross the survivor's stream at the worst
moment. Authored breath: both fans pause for 1.0s at the swapped
anchors (t=10–11s), and the exit procession emits nothing.

## GRAFT translation
Pink bearer is the feeder: grazing its fan edge from the corridor is
the climb. Red bearer is the price: its fan fences the lower lane and
punishes riding the pink edge too long or crossing late. Escorts make
the lanes bodies, not just bullet columns — pink-side escorts add
aimed pink to graze, red-side escorts add slow aimed red that must be
routed around, never brushed. Throw upward through the pink fan at
centre-crossing is the escape: it clears pink locally so the player
can change sides under the red bearer, at the cost of the throw.
Existing rules only: pink graze grafts a plate and, at full shell,
climbs toward ×12; red can never be grafted, cracks a plate off and
(test preset) knocks the climb down one whole number past ×6; every
bullet is lethal on core contact, pink included; throw clears pink
locally and is the escape. Kill order changes only scripted placement
(survivor re-anchors), never enemy stats — no enrage, no new mechanic
without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN crossfire_procession(cycle=20s, wave_clock=20s)
  H_PINK heavy upper lane y=165, fan 9 pink +-36deg emit 0.12 speed 150
  H_RED  heavy lower lane y=255, fan 5 red  +-28deg emit 0.35 speed 155
  ESCORT_P x2 gunship trail H_PINK, aimed pink 1-way emit 0.9 speed 145
  ESCORT_R x2 gunship trail H_RED,  aimed red  1-way emit 1.3 speed 150
  ARRIVAL 0-3    bearers to (75,165)/(285,255); fans start t=2.2
  CROSS1  3-8    H_PINK x75->285 @42px/s; H_RED x285->75 @42px/s
                 centre pass t=5.5, vertical separation 90px
  SETTLE  8-11   swapped anchors; fans widen +-6deg; BREATH pause 10-11
  CROSS2  11-16  return crossing, lanes swap height:
                 H_PINK (285,165)->(75,225); H_RED (75,255)->(285,185)
  EXIT    16-20  emission stops t=16; procession exits top corners
  RULE    first bearer death -> survivor aborts to centre (180,210),
          escorts re-form; no stat change. Both alive at t=16 -> both exit.
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~95/s peak, ≤240 on screen | 145–155 px/s | 45px diagonal corridor, travels with crossing | 0.7s at centre pass | ~35%, lower lane + aimed escorts | rich corridor is the crossing itself | none; assumes fluency | **T4** |
| Mk.II | ~138/s peak, ≤320 on screen | 165–180 px/s | 32px corridor, must be tracked | 0.5s at centre pass | ~45%, red inside the ride | holding corridor through both crossings is the dare | none | **T5** |

Rated by hardest sustained demand, not average (README rule). The
centre pass is not an authored release, so it sets the tier. Variants
differ by emit interval/speed/red share and crossing speed, never by
removing the settle breath.

## Variants
| Knob | GRAFT T4 | Mk.II T5 |
|---|---|---|
| Pink fan | 9-way ±36°, emit 0.12, speed 150 | 11-way ±40°, emit 0.10, speed 172 |
| Red fan | 5-way ±28°, emit 0.35, speed 155 | 7-way ±32°, emit 0.28, speed 178 |
| Escorts | 2+2 gunships, aimed emit 0.9/1.3 | 2+2 gunships, aimed emit 0.75/1.05, trail tighter (below) |
| Crossing | 5.0s per crossing @42px/s, lanes y=165/255 | 4.2s per crossing @50px/s, lanes y=175/265 |
| Breath | fan pause 10–11s (1.0s) | fan pause 9.6–10.4s (0.8s), never removed |
| Survivor anchor | centre (180,210) | centre (180,225), 15px lower |
| Stage home | stage 3 late peak / stage 4 baseline | stage 4 peak / stage 5 baseline |

## Stage placement
Stage 3 late as the first full kill-order exam (T4), after the player
has met a single heavy and a red fence separately; never as a teaching
wave. T5 belongs stage 4 peak or stage 5 baseline, ideally in the run
before a mid-boss so the survivor-anchor choice carries into the next
fight's opening position. Do not place two processions back-to-back:
the decision needs a contrasting wave (ribbon/stream) after it, or
kill order becomes routine. Average stage tier stays one below its
boss peak (README) — this is a peak wave, not filler.

## What to feel for (Pat flight)
1. Is the kill-order choice readable in the moment — do you know, while
   crossing, which bearer you are choosing to leave in the centre?
2. Does the corridor feel like a procession route you are walking, or
   like two unrelated heavies passing?
3. Is killing the red bearer first (safe centre, pink feeder gone) a
   real temptation, or is pink-first always correct?
4. Is stillness punished — does camping one column get priced by the
   return crossing swapping lane heights?

## Risks / watch items
- **One correct order:** if pink-first (or red-first) wins on both
  score and survival, the pattern collapses to a solved route. Price
  via anchor height/escort trail, not HP.
- **SHEAR stack:** sitting under the lower red bearer to delete it
  before centre pass may skip the decision; test SHEAR/HOLLOW
  specifically. HOLLOW must not climb without grazing the corridor.
- **Tankable red:** at full shell, brushing red escorts to keep the
  corridor must cost more (plate + test climb knock past ×6) than it
  pays; if not, re-price before raising density.
- **Readability at centre pass:** two fans + four aimed escorts
  overlap at t≈5.5s; freeze-frame check that pink stays brightest and
  red reads as punctuation, not a second pink.
- **Collision fairness:** bearers pass 90px apart vertically; hulls
  must not visually imply a wider block than their hitboxes.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row
y≈550. All families below are placeholder assignments from the generic
GRAFT roster (popcorn / pod / lancer / gunship / heavy / carrier /
boss parts) — final sprites are an art-rollout decision, not a
placement one. Placement uses existing rules only; nothing here adds a
mechanic. This pattern is mostly placement: the pocket exists because
two bodies cross, and the kill-order payoff exists because the survivor
re-anchors.

### Roster & roles
- **Pink bearer ×1 (heavy placeholder)** — feeder. Owns the 9-way pink
  fan; grazing its lower fan edge from the corridor is the climb.
  Face-core on the hull (heavies-and-up rule).
- **Red bearer ×1 (heavy placeholder)** — fence/price. Owns the 5-way
  red fan on the lower lane, nearer the player row; crossing under it
  late is the taxed move. Face-core likewise.
- **Pink escorts ×2 (gunship placeholder)** — trail the pink bearer,
  aimed pink singles. They extend the grazeable edge behind the bearer
  so following the procession keeps paying.
- **Red escorts ×2 (gunship placeholder)** — trail the red bearer,
  slow aimed red singles. Bodies on the retreat line: leaving the
  corridor backward means routing around a posted guard.
- **Entry popcorn ×6 (popcorn placeholder, entry only)** — sweep the
  top corners during arrival, then exit. They announce the procession
  direction and give an opening graze; they never join the crossing.

### Spawn entry & formation geometry
- t=−1.5s: entry popcorn enter at (40,−40), (90,−70), (140,−40) and
  mirrored (320,−40), (270,−70), (220,−40), arcing outward to the top
  corners, exit side edges by t=2.0, firing nothing.
- t=0: pink bearer enters (−70,165) → anchor **P0 (75,165)**; red
  bearer enters (430,255) → anchor **R0 (285,255)**; 3.0s ease-out
  (≈48px/s average, decelerating into anchor). Side entries are
  telegraphed by the popcorn sweep direction and edge chevrons.
- Escorts enter 0.6s behind their bearer on the same lane, settling at
  trail offsets (−55,−38) and (−55,+38) relative to bearer travel
  direction (pink escorts west of pink bearer, red escorts east of red
  bearer). Formation is two mirrored wedges pointing at each other
  across the centre — the crossing is legible before it starts.
- Fans start at t=2.2, once both bearers are within 20px of anchor, so
  the player reads lanes first, bullets second.

### Phase-by-phase repositioning (tied to bullet phases)
- **ARRIVAL 0–3s:** as above. Corridor does not exist yet; player
  chooses a starting side. That choice is the first kill-order tell.
- **CROSS1 3–8s:** pink bearer (75,165)→(285,165) linear @42px/s;
  red bearer (285,255)→(75,255) linear @42px/s. Escorts hold trail
  offsets with a slow sine bob (±10px, 2.5s period) so aimed singles
  do not stack into a wall. Centre pass at t=5.5: bearers at
  (180,165)/(180,255), fans overlap, corridor is the diagonal band
  between fan edges, ≈45px wide, sloping down-left to up-right as the
  crossing proceeds. Riding it means travelling with the procession —
  stillness is priced by the red fan arriving over a camped column.
- **SETTLE 8–11s:** bearers ease-out into swapped anchors (285,165) /
  (75,255), escorts swing to the new trail side over 1.2s (arc
  waypoint 45px behind bearer). Fans widen ±6° for 8–10s — the
  swapped formation shows its teeth — then **BREATH 10–11s**: all
  emission pauses, bearers hold anchor, escorts level. The breath is
  where a player who chose wrong repositions for free, once.
- **CROSS2 11–16s:** return crossing with lane-height swap: pink
  bearer (285,165)→(75,225), red bearer (75,255)→(285,185), both
  ease-in-out, ≈44px/s horizontal with a gentle vertical drift. The
  two paths form a shallow X; corridor re-forms sloping the opposite
  way. A player who camped the CROSS1 corridor line now has the red
  bearer rising through it — the anti-camp consequence is placement,
  not extra bullets.
- **EXIT 16–20s:** emission stops at t=16. Bearers arc up and out the
  top corners — pink (75,225)→(−60,−60) via (40,90), red
  (285,185)→(420,−60) via (320,80), ease-in, accelerating away.
  Escorts peel outward first (t=16–17.5) so the lanes empty before the
  bearers leave. The authored breath after the wave is genuinely
  empty: no late spawns.
- **Kill-order repositioning (any phase):** on first bearer death, the
  survivor abandons its crossing over 1.5s ease-in-out to centre
  anchor **C (180,210)** and holds there (sway ±35px, 3.6s period)
  until t=16, then exits top-centre. Its escorts re-form at trail
  offsets rotated to flank C at (110,175)/(250,175); the dead bearer's
  escorts cease fire and peel out immediately — they guarded a bearer,
  not a lane. So: kill red first and the centre becomes a pink ride
  with grazeable flanks (rich, but you spent the crossing shooting
  low); kill pink first and the centre is red-priced with red guards
  (safer to leave, expensive to stay). No stat changes either way.

### Banking
Bearers bank toward travel: roll builds to ~12° during crossings in
the direction of motion, levels at anchors, and reverses sign for
CROSS2 — bank direction always shows which way the corridor is about
to travel. Lane-height drift in CROSS2 adds a pitch cue (pink bearer
nose-down as it descends to y=225, red bearer nose-up as it rises).
Escorts bank into their settle swing and peel; anchored escorts lean
slightly toward centre. Deliberate, readable, no wiggle.

### Parts, death & exit
- Escorts are destructible; killing one removes its aimed stream for
  the rest of the wave, no replacement. Killing red escorts is the
  slow, safe way to widen the corridor; killing pink escorts trades
  climb for room. That trade is part of kill order, not a separate
  system.
- Bearer death: its fan stops, hull breaks up in place at its
  crossing position; standing pink stays grazeable through the death.
  Shake per settled rules (mid/end-boss death only — as a stage wave,
  no shake).
- Ignored wave: both bearers exit at t=16–20 on script; the player
  keeps survival and loses the climb and both kill payouts. Wave clock
  (20s) prevents stall-farming the corridor.
- Player death mid-crossing: procession continues on script; respawn
  during SETTLE breath or EXIT is the authored re-entry.

### Pressure intent
Space denied: the lower lane and both retreat lines (red bearer + red
escorts). Space invited: the travelling diagonal corridor, richest at
centre pass. Rich seat = corridor under the pink fan edge; safe seat =
bottom corner on the side the red bearer has just vacated, poor and
temporary because CROSS2 swaps lane heights through it. The placement
denies a permanent home and invites a decision: which bearer dies, and
therefore what the centre becomes.

### Placement notation
```
PLACE crossfire_procession(cycle=20s)
  ROSTER H_PINK x1, H_RED x1, escort gunships 2+2, entry popcorn x6
  SPAWN  t=0 H_PINK (-70,165)->P0(75,165), H_RED (430,255)->R0(285,255)
         ease-out 3.0s, chevrons; escorts +0.6s trail (-55,+-38)
  MOVE   CROSS1 3-8  H_PINK x75->285 y165, H_RED x285->75 y255 @42px/s linear
  ANCHOR SETTLE 8-11 swapped (285,165)/(75,255); BREATH emit pause 10-11
  MOVE   CROSS2 11-16 H_PINK ->(75,225), H_RED ->(285,185) ease-in-out
  PHASE  first bearer death: survivor ->C(180,210) 1.5s, sway +-35/3.6s
         survivor escorts flank (110,175)/(250,175); dead side escorts exit
  EXIT   16-20 emit stops; escorts peel, bearers arc out top corners
  DEATH  escort -> its aimed stream down, no replace; bearer -> fan stops
```

### Diagram (centre pass, t≈5.5)
```
  x=0        90        180        270       360
   |     [E_P]      (H_PINK)      [E_P]     |  upper lane y=165, moving ->
   |         \    pink fan 9-way  /         |
   |          \   [corridor ~45px]          |  rich seat travels with X
   |         /    red fan 5-way   \         |
   |     [E_R]      (H_RED)       [E_R]     |  lower lane y=255, moving <-
   |                                        |
   |                 ^ player y~550        |
```

### Tier-variant placement changes
- **GRAFT T4:** as written above.
- **Mk.II T5:** crossings shorten to 4.2s @50px/s; lanes deepen to
  y=175/265 (red bearer 10px nearer the player row, centre pass
  separation 90px kept); escort trail tightens to (−45,±32) so aimed
  singles arrive from closer to the corridor; survivor anchor drops to
  C (180,225) with sway ±45px/3.2s; breath shortens to 0.8s but is
  never removed. Placement escalates before density does: the corridor
  travels faster and the red seat sits lower, then emit steps follow.

## Build checklist
- [ ] Tier matches slot: T4 stage 3 late peak / stage 4; T5 stage 4–5; never a teaching wave
- [ ] Pink brightest, red punctuation; freeze-frame at centre pass (t≈5.5) readability check
- [ ] Kill-order choice legible: survivor-to-centre reads as consequence, not a new phase
- [ ] No free camp spot; CROSS2 lane-height swap punishes the CROSS1 corridor line
- [ ] Red cannot be tanked for free at full shell (plate + test climb knock past ×6 bites)
- [ ] HOLLOW cannot climb without grazing corridor; SHEAR stack under red bearer tested
- [ ] Throw-escape at centre pass + settle breath (1.0s/0.8s) both present
- [ ] Placement choreography present; pocket moves because bearers cross; side spawns chevron-telegraphed; exit leaves breath empty
- [ ] Wave clock 20s anti-stall; ignored wave exits on script
- [ ] Bot seeds clear both kill orders; Pat flight gates feel, readability and camping

## Simulator / proof
Shared `pattern-library-simulator.html` is the intended proof surface
(enemies drawn moving on placement paths, synchronised to phases);
this entry is not yet in the simulator or catalog — adding it is a
separate catalog commit. Static tool ≠ feel verdict.
