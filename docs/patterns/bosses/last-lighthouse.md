# PAT-018 — Last Lighthouse

- **Role:** final boss encounter (full fight, 4 phases, survival finale)
- **Tier(s): GRAFT T5 · Mk.II T6** (no Teaching variant — finale only)
- **Stage home:** Stage 5 / finale boss (GRAFT) · true-final / loop return (Mk.II)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** finale, boss, survival, rotating-beacon, laser, pink-ride, red-price, throw-escape, parts

## Inspiration & honest limit

Touhou final-boss survival spell cards (the last card as a timed
endurance exam: high HP or a shuttered boss, a timer you respect,
timeout a valid clear, the screen punishing panic movement) crossed
with Progear no Arashi's final boss Volvox (a grandiose multi-form
Cave finale whose later forms layer dense, complex formations and
strengthen further on the second loop). What was extracted is only
that abstract shape: *a rotating beacon whose sweep you must survive
in authored rotations, with the fight's last phase won by lasting —
and scored by how greedily you ride while lasting.*

Honest limit: sources consulted establish encounter identity,
reputation and broad mechanics only — no frame data, no measured
angles, speeds, timers or emit intervals were taken from either game,
and none are claimed. Progear is a horizontal shooter; everything here
is re-authored for GRAFT's vertical 360×640 field, so even the
geometry is translation, not transcription. Every number below is a
GRAFT-native abstraction for a test. Classics are a foundation, not a
template. Pat's flight is the feel verdict; bot clears do not judge
readability or camping.

Sources:
- http://www.shrinemaiden.org/forum/index.php?topic=7358.390
  (Touhou final-boss last spells as survival cards: bombs near-useless
  except to save a life, timer-bounded, randomly-oriented static waves
  whose relative gaps are learnable — the survival-exam shape; the
  randomness is authored away here, see Risks)
- https://wiki.maribelhearn.com/wiki/Touhou_11:_Subterranean_Animism/Koishi_Komeiji
  (survival spell cards with spinning lasers that start slow and speed
  up, gap-creation by moving with/against the spin, multi-phase final
  spells — the rotating-beacon verb, abstracted)
- https://shmups.wiki/index.php?title=Progear_no_Arashi&oldid=8938
  (Progear structure: five stages, second loop, true last boss after
  the loop, final-form boss behaviour — finale placement only)
- https://en.namu.wiki/w/%ED%94%84%EB%A1%9C%EA%B8%B0%EC%96%B4%EC%9D%98%20%ED%94%AD%ED%92%8D
  (Volvox as a multi-form final boss, strengthened with new forms/
  patterns on the second loop — the Mk.II justification; its noted
  pattern-order randomness is explicitly not imported)

Explicitly **not** imported: spell-card naming/ceremony, bomb
immunity, bullet-to-jewel conversion (parked system), random pattern
order or random wave orientation, any sprite, name or exact pattern.
No new mechanic without Pat's word — including the survival timer,
which is built from the existing boss clock (see GRAFT translation;
if Pat rules a shuttered survival phase is new design, Phase 4 falls
back to a normal HP phase with the same geometry).

## Why it earns its place

The library's finale entries are a pod ring (PAT-012) and a rival
duel (PAT-013). Neither is a *place* — a fixed, monumental final boss
whose pattern is geography: a lighthouse whose rotating beam divides
the field into lit and dark, and whose last phase asks not "can you
kill it" but "can you stay alive in the light while it turns." That
survival exam is the one finale verb GRAFT lacks, and the beacon
gives the pink/red system its clearest possible stage: the beam's
edge is the ride, the beam's heart is the price, and the dark between
sweeps is the breath. Mk.II is the loop/true-final strengthening,
Volvox-style: same lighthouse, faster lamp, narrower dark.

## Abstract geometry

- A tall central hull (the tower) with a **lamp core** near the top
  emits a **rotating beacon**: two opposed beams sweeping the field
  like a lighthouse, period authored per phase. The beams are the
  walls; the dark wedges between them are the pockets, and the
  pockets rotate — the player must travel with the dark or cross a
  beam deliberately.
- Beam structure is two-layer: a wide **pink beam** (graftable laser
  per house rule: pink when graftable, beam edges are graze lines)
  with a narrow **red core line** down its centre (not graftable).
  Riding the beam edge grazes; sitting in the beam heart is priced;
  crossing the beam means crossing pink (throwable) and red (not).
- Between sweeps, **keeper turrets** and **buoy pods** fill the dark
  with aimed fans and rings, so the dark is a pocket, not a holiday.
  As phases progress the beam period shortens and a second, offset
  beam pair joins, shrinking the dark wedge.
- **Survival finale:** Phase 4 shutters the lamp (no damage window
  except brief authored openings) and runs a fixed number of beacon
  rotations on the boss clock. Survive the rotations and the lamp
  breaks; shoot the openings to shorten it and bank score. The exam
  is endurance with greed judgement, not DPS.
- Failure mode: camping a corner (the beam comes to you), panicking
  across the red core line, riding the pink edge so long the next
  sweep's keeper fan stitches you against the beam, or — in Phase 4 —
  playing so safe that Fever and climb bleed away to nothing.

## GRAFT translation

Existing rules only — pink graze grafts a plate and feeds Fever
(per plate to ×6; at full shell, grazing climbs toward ×12); red can
never be grafted, cracks a plate off, and under the current test
preset knocks the climb down one whole number past ×6; every bullet
and beam contact is lethal on the core; lasers are pink when
graftable and red when not, beam edges are graze lines; the
throw/release clears pink locally and is the escape; boss clock runs
throughout. No new mechanic.

- **Pink ride:** the beacon's pink beam edges. The richest seat in
  the fight is just inside the dark, grazing the passing beam edge
  at full shell, travelling with the rotation — a continuous graze
  that only exists if you keep moving with the light. Keeper fans
  and buoy rings are also pink: the dark pocket's edge is a secondary
  ride when the beam is far.
- **Red price:** the beam's red core line, plus red aimed needles
  from the lamp at sweep peaks (Phase 2+). The core line prices
  beam-crossing and beam-sitting alike; tanking it costs a plate and
  (test preset) a whole climb number, so the shortcut through the
  light is never free. Red owns the centre of the beam the way T5/T6
  red owns the centre of the pocket.
- **Throw escape:** crossing a beam. Throw clears the pink beam
  locally so the player can change dark wedges when cornered, but
  the red core line remains and must be threaded — the throw buys a
  lane-change, not immunity. In Phase 4 the throw is also the panic
  button the survival exam is priced around: authored crossings per
  rotation assume it exists; wasting it early leaves the next sweep
  honest.
- **Fever / survival scoring:** Phase 4's shuttered lamp means score
  comes from riding, not killing. Full-shell edge-riding through the
  rotations is the score line; hiding in the darkest corner survives
  at ×1–×6 and pays like it. Everything pays the number on screen,
  as settled. Shooting the authored lamp openings ends Phase 4 early
  (fewer rotations) at the cost of standing in the light to do it —
  greed vs endurance, priced in position.
- **Survival timer = boss clock:** Phase 4 runs on the existing boss
  clock; when the clock's authored rotation count completes, the
  phase ends (lamp breaks) whether or not the openings were shot.
  This is the anti-stall clock doing double duty, not a new system —
  but it *is* a new use of it, so it goes to Pat as a decision with
  this entry, and the HP-phase fallback (same geometry, normal HP)
  is noted above.
- **Look guardrails:** pink brightest (beam edges), red punctuation
  (core line, needles); amber is enemy glow only (lamp/buoy cores —
  the lamp must not read as gold), flesh wine never orange, gold
  pickups only (none from the boss), yellow only if WARNING bars
  appear. The beam is pink/red, never a white searchlight — hostile
  colour language holds even for a lighthouse. Shake on boss death;
  slomo only if this is the final boss death (house rule — as Stage 5
  finale, it is; as a loop return with a rival after it, it is not).

## Encounter structure (full fight)

Boss clock runs all phases. Transitions are 2.0s authored breaths
(beams dim to a slow idle sweep, streams stop, parts reposition).
Indicative HP/clock split for a first build (Claude to tune; Phase 4
is clock-first, HP second):

| Phase | Name | Share | Tier (GRAFT / Mk.II) | One-line read |
|---|---|---|---|---|
| 1 | First Light | 25% HP | T5 low / T6 low | One beam pair, slow sweep, learn the dark |
| 2 | Keepers | 30% HP | T5 / T6 | Keeper turrets + red needles price the dark |
| 3 | Double Lamp | 25% HP | T5 / T6 | Second offset beam pair, buoy pods orbit low |
| 4 | Last Rotation | clock: 6 rotations (~48s) | T5 peak / T6 | Shuttered survival; openings shorten it |

### Phase 1 — First Light (teach the beam, at finale speed)
Single opposed beam pair, period 16s (22.5°/s), pink beam wide, red
core line thin. No keeper fire except slow pink fans from the tower
base. Dark wedge ≈ 150° of the circle — generous, but it *moves*:
the lesson is travelling with the dark and grazing the edge, taught
at T5 bullet speeds because this is the finale, not Stage 1. One
authored beam-crossing is forced per rotation by a pink fan stitching
the dark — throw or thread, player's choice, telegraphed.

### Phase 2 — Keepers (the dark is priced)
Beam period 13s. Two keeper turrets (destructible parts) on the
tower's shoulders fire aimed pink fans into whichever dark wedge the
player is using (aim locks at fire time; no tracking). Lamp fires red
needle pairs at each sweep peak (beam horizontal). Killing a keeper
opens its side's dark permanently but the beam speeds +6% per keeper
(authored compensation). Route choice: kill both for a quiet dark
and a fast lamp, or leave them and ride their fans.

### Phase 3 — Double Lamp (narrow dark)
Second beam pair ignites, offset 90° from the first, counter-rotating
slower — four beams, dark wedges quartered. Buoy pods (cancel-
carriers) orbit low across the player row band; killing one in the
dark clears its pink ring locally and buys a breath, ignoring them
lets rings stitch the wedge. Keepers, if alive, keep firing; if dead,
buoy pairs come oftener. Beam period 11s / counter-pair 17s.

### Phase 4 — Last Rotation (survival)
Lamp shutters: hull invulnerable except 3.0s openings at each
rotation's end (shutter flare telegraphs 0.5s early), during which
damage counts double toward ending the phase early. Single beam pair
returns (double lamp was Phase 3's peak; survival is about duration,
not peak density) at period 8s — 6 rotations ≈ 48s on the clock.
Each rotation adds one authored complication in fixed order:
1. plain sweep; 2. + keeper/buoy fans; 3. + red needles;
4. beam period 7s; 5. + forced crossing stitch; 6. final rotation,
beam widest, then lamp breaks. Survive all six or shoot the openings
to end it sooner. Death of the boss: shake + slomo if final.

## Notation (Claude-buildable, 360×640)

Angles in degrees, 0° = straight down (+y) from lamp, positive =
clockwise. Beam is a laser: pink width = full beam, red core = centre
line; edges are graze lines per house rule. Speeds px/s, judged at
player row. All rotation authored/fixed — no RNG orientation, no
random pattern order, aimed fire locks at fire time.

```
PATTERN last_lighthouse(360x640, origin TL, player row y=540-580)
  RULES existing only: pink graze=graft/Fever, full-shell graze climb to x12,
        red=crack plate + (test preset) climb -1 whole number past x6,
        pink laser graftable / red not, beam edges graze, core contact lethal,
        throw clears pink locally (red core line remains), boss clock always on
  LAMP at (180,132) all phases (tower fixed; see PLACE for sway)

  PHASE1 first_light(rotations, cycle=16s)        # T5 low / T6 low
    BEAM pair opposed, pink width 34px at player row, red core 6px,
         period 16s (22.5deg/s) CW, edges graze
    BASE pink fan 5-way +-30deg every 3.0s, speed 150
    STITCH pink fan across dark once per rotation (forced crossing, telegraphed)
    DARK wedge ~150deg; BREATH: beam pauses 1.5s at vertical each rotation
  PHASE2 keepers(cycle=13s)                       # T5 / T6
    BEAM period 13s (~27.7deg/s), pink 36px, red core 7px
         (+6% speed per keeper killed, cap +12%)
    KEEPERS x2 pink aimed fan 5-way +-20deg every 2.8s, speed 160 (destructible)
    NEEDLE red pair from lamp at sweep peak (beam horizontal), speed 185
    BREATH 1.2s beam pause at vertical
  PHASE3 double_lamp(cycle=11s)                   # T5 / T6
    BEAM_A period 11s CW pink 34px core 7px; BEAM_B offset 90deg,
         period 17s CCW pink 28px core 6px (four beams, dark quartered)
    KEEPERS as Phase2 if alive; BUOYS x3 pink ring 12-way speed 130
         on carrier kill/crossing beat (cancel-carriers, see PLACE)
    NEEDLE red pair every sweep peak, speed 190
    BREATH 1.0s: BEAM_B pauses, A continues (partial breath, authored)
  PHASE4 last_rotation(clock=6 rotations)         # T5 peak / T6, SURVIVAL
    LAMP shuttered; opening 3.0s at each rotation end, flare 0.5s prior,
         damage x2 in opening, shooting openings ends phase early
    BEAM single pair period 8s (45deg/s), pink 38px, red core 8px
    ROTATIONS fixed order: 1 plain / 2 +fans / 3 +needles 195 /
         4 period 7s / 5 +stitch crossing / 6 widest beam 44px, then break
    SCORE line = full-shell beam-edge ride; hiding pays x1-x6
  TRANSITIONS 2.0s breath: beams idle-sweep slow, streams off, parts move
  DEATH shake; slomo only if final boss death; emission stops with lamp
```

Density sanity (README tiers): beam is a lane, not bullet count, so
tier is precision-equivalent (T6 column allows this): T5 by pocket
(dark wedge 28–40px of safe travel at player row in Phase 3), speed
(160–190 fans/needles) and red-inside-the-ride; Mk.II T6 by pocket
<28px, needle speed 205+, and strict-position beam crossings. Bullet
emit ≈ 60–110/s in fan phases, on-screen ≤340 — inside band; do not
raise density to chase tier, the beam is the tier.

## Enemy placement & movement choreography (required)

Coordinates 360×640, origin top-left, x right, y down; player row
≈ y 540–580. The placement *is* the pattern: the tower barely moves —
it is a place, not a duellist — so all pocket movement comes from
beam rotation and from parts (keepers, buoys) repositioning around
the fixed tower. Stillness of the boss is the point; stillness of
the player is punished by the sweep.

### Roster / roles
| Actor | Placeholder family/part | Role |
|---|---|---|
| Lighthouse tower + lamp | boss body (placeholder heavy, face-core in lamp) | Beam origin (180,132); red needles; Phase 4 shutter |
| Keeper turrets ×2 | boss parts (destructible, Phase 2+) | Aimed pink fans into the dark; part-disable route choice |
| Buoy pods ×3 | pod family, cancel-carriers (Phase 3, Phase 4 rot.2) | Orbit low through player band; kill = local pink clear |
| Adds | — none else | No popcorn; beam + parts are the whole read |

### Spawn entry & formation geometry
- Pre-entry: WARNING beat (yellow hazard bars, house style), then
  tower rises from below the top edge — it is *revealed*, not flown
  in: hull descends (180, −220) → (180, 150) over 3.0s ease-out,
  lamp dark. Tower body spans roughly x 132–228, y 60–240 settled;
  lamp core at (180, 132).
- t=3.0–4.2s: lamp ignites — beam pair fades in at vertical (one beam
  straight down the centre, one up off-field), holds 1.2s still so
  the player reads beam width, pink edge and red core line before
  rotation starts. First rotation direction is always clockwise;
  authored, never random.
- Keeper anchors (Phase 2 reveal): shoulders at (104, 196) and
  (256, 196), unfolding from tower sides over 1.0s during the
  transition breath. Buoys enter Phase 3 from side edges (below).

### Paths, anchors, movement
- **Tower anchor:** (180, 150), near-fixed. Sway x ±8, period 16s
  (one Phase 1 rotation), y bob ±5, period 8s — a monument breathing,
  not travelling. Lamp (beam origin) rides the sway: (180±8, 132±5).
  Banking ≤2° with sway; the tower never banks into travel because
  it never travels. Beam rotation is the movement.
- **Beam sweep:** constant angular speed per phase (notation), no
  easing inside a rotation except the authored vertical pause
  (breath). Beam angle is a clock the player can learn; direction
  fixed CW for beam A all fight (Phase 3 beam B counter-rotates).
  Direction reversal is PAT-017's trick, not repeated here.
- **Keepers:** anchored at shoulders, each tracking its fan aim by
  rotating in place (nose follows fan sweep, bank 10° into aim
  change, deliberate). Phase 3: keepers detach and orbit tower centre
  (180, 170) at r=104, period 13s, same direction as beam A, so a
  keeper periodically rides just ahead of the beam into the dark —
  its fan origin arrives before the light does. Tangential ≈ 50 px/s,
  nose tangent, bank 12° into orbit.
- **Buoy pods (Phase 3):** enter telegraphed from side edges in
  sequence — (−24, 452), (384, 496), (−24, 540) — stagger 1.2s,
  chevron 0.5s prior, then settle into a low horizontal patrol:
  each buoy sine-travels x across its lane (period 9s, phase-offset
  per buoy), y fixed per lane (452/496/540), peak speed ≈ 110 px/s,
  bank 14° toward travel, reversing at x=44/316 with ease-in-out
  turnarounds. The y=540 buoy patrols *on* the player row band —
  its body denies the bottom-centre camp. Buoys are carriers: kill
  clears its pink ring locally.
- **Phase 4:** keepers/buoys withdraw during transition breath
  (keepers fold to shoulders, buoys exit side edges) except rotation
  2's fan beat, when two buoys re-enter on their lanes for one
  crossing and exit. Tower rises slightly, anchor y=140, lamp
  (180, 122) — beam origin higher, sweep geometry longer and
  cleaner for the survival read.

### Phase repositioning (tied to bullet phases)
| Phase | Tower / lamp | Keepers | Buoys | Intent |
|---|---|---|---|---|
| 1 First Light | (180,150), lamp (180,132) | folded/hidden | — | Beam + dark lesson |
| 2 Keepers | as above | unfold to (104,196)/(256,196) | — | Dark priced from shoulders |
| 3 Double Lamp | as above | detach, orbit r=104 T=13s | 3 lanes y=452/496/540 | Dark quartered, low band denied |
| 4 Last Rotation | rises y=140, lamp (180,122) | folded (rot.2 fans only) | exit (rot.2 crossing) | Clean survival geometry |
| Transition breath | glides 2.0s ease-in-out | fold/unfold/orbit entry | enter/exit telegraphed | Breath readable in silhouette |

### Carriers / parts — sibling death
- Keeper killed Phase 2: fan stops, that side's dark opens; beam
  +6% speed from next rotation (lamp flare telegraph at rotation
  start). Survivor slides 16px toward centre over 1.5s ease-out.
- Keeper killed Phase 3 (orbiting): survivor's orbit radius shrinks
  104 → 88, period 13s → 11s — rides ahead of the beam oftener;
  beam +6% as above. Both keepers dead: buoy patrol period shortens
  9s → 7.5s (low band busier) instead of a dead phase.
- Buoy killed: pink ring clears locally (existing carrier-cancel),
  wreck sinks down-out clear of player row; remaining buoys keep
  lanes — no respawn within the phase. Ignored buoys patrol on;
  their rings stitch the dark wedge on a beat but never wall it
  (throw still crosses).

### Exit / death
- Phase transitions never exit the field; breath choreography above.
  Buoy/keeper withdrawals leave the breath actually empty (README
  placement rule) — Phase 4 rotation 1 is beam only, by design.
- Boss death (lamp breaks after Phase 4): end-boss shake, slomo only
  if final boss death; beam dies with the lamp (pink edge collapses
  inward to the core line, then out — 0.8s, no damage during
  collapse), tower settles/sinks slowly, parts drift outward-down
  ~60 px/s clear of player row. No bullet-cancel beyond existing
  throw/carrier rules.

### Pressure intent
Denied: corners (beam sweep reaches them on a clock), beam heart
(red core), bottom-centre camp (y=540 buoy, Phase 3), stillness
everywhere (rotation). Invited: the dark wedge's leading edge —
grazing the pink beam while travelling with it — and the throw
crossing when the dark runs out. Safe seat = deep dark, far from
beam edge (survivable, climb-poor, keeper-fan-priced); rich seat =
beam edge at full shell (continuous graze, one twitch from red core
or core contact). Anti-camp: rotation period is the camp timer;
there is no coordinate safe for a full rotation in any phase.

### Placement notation
```
PLACE last_lighthouse(360x640, origin TL)
  ENTRY tower (180,-220)->(180,150) 3.0s ease-out, lamp dark;
        ignite t=3.0-4.2s beam vertical still, then CW rotation (authored)
  ANCHOR tower (180,150) sway x+-8 T=16s, y+-5 T=8s; lamp (180,132);
        P4 tower y=140 lamp (180,122); bank <=2deg
  BEAM A CW constant, pause 1.5/1.2/1.0s at vertical P1/P2/P3 (breath);
        P3 BEAM_B offset 90deg CCW; direction never reverses, never RNG
  KEEPERS P2 anchors (104,196)/(256,196), aim-bank 10deg;
        P3 orbit centre (180,170) r=104 T=13s with beam A, bank 12deg in
  SPAWN buoys P3: (-24,452) (384,496) (-24,540) stagger 1.2s, chevron 0.5s;
        patrol lanes y=452/496/540, x sine T=9s peak ~110px/s, bank 14deg
  PHASE transitions 2.0s breath: beams idle, parts fold/orbit/withdraw
  DEATH keeper -> fan stops, beam +6% next rotation, sibling compensates;
        boss -> shake (+slomo if final), beam collapses 0.8s harmless
```

### ASCII diagram (Phase 2, beam mid-sweep, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │           [LAMP]             │  lamp (180,132)
       │      [KEEPER][TOWER][KEEPER] │  keepers (104,196)/(256,196)
       │        ╲  beam  ╱            │  pink beam, red core line
       │      dark  ╲│╱  dark        │  wedges rotate CW ↻
       │     rich seat = beam edge    │
       │           ▲ player           │  y≈540–580, travels with dark
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```
Phase 3 variant: second beam pair offset 90° counter-rotates (dark
quartered); keepers orbit the tower; buoy lanes cross at y=452, 496
and 540, the lowest on the player row band.

### Tier-variant placement changes
Placement escalates before density (README rule):
- **GRAFT T5:** as above.
- **Mk.II T6:** lamp lower (tower anchor y=162, lamp (180,144);
  Phase 4 lamp (180,134)) so the sweep reaches the player row
  sooner; keeper orbit r=92 / period 11s; buoy lanes deeper
  (y=468/512/552) and patrol period 7.5s; beam pauses at vertical
  shortened (1.0/0.8/0.7s) — breath shortened in geography, never
  deleted; Phase 4 is 7 rotations, period 7s from rotation 1.
  Rotation directions and authored order unchanged, so the T5 read
  transfers; T6 is the same lighthouse with less dark.

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). Beam
phases rate by precision-equivalent pocket/reaction, per T6 column.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT P1–2 | T5 (lane+fan) | T5 (150–185) | T5 (dark 28–40px travel) | T5 (0.45–0.6s) | T5 (core in ride) | T5 (edge dare) | T5 (none) | **T5** |
| GRAFT P3–4 | T5 | T5 (160–195) | T5 (quartered dark) | T5 | T5 | T5 (survival score line) | T5 | **T5** |
| Mk.II | T6 (precision) | T6 (185–205+) | T6 (<28px, strict crossing) | T6 (<0.45s, memorised) | T6 (red owns beam centre) | T6 (full-shell dare) | T6 (none) | **T6** |

Variants differ by beam period/width, fan speed, red share and
placement geography, never by removing the vertical-pause breath or
the shutter telegraph.

## Variants

| Knob | GRAFT T5 | Mk.II T6 |
|---|---|---|
| Beam A period P1/P2/P3/P4 | 16 / 13 / 11 / 8s | 13 / 11 / 9.5 / 7s |
| Beam pink width at player row | 34–38px (44 final rot.) | 40–44px (50 final rot.) |
| Red core line width | 6–8px | 8–10px |
| Vertical pause (breath) | 1.5 / 1.2 / 1.0s | 1.0 / 0.8 / 0.7s |
| Keeper fan speed / interval | 160 / 2.8s | 185 / 2.4s |
| Red needle speed | 185–195 | 205–215 |
| Buoy lanes / patrol period | y=452/496/540, 9s | y=468/512/552, 7.5s |
| Keeper orbit (P3) | r=104, T=13s | r=92, T=11s |
| Lamp y (P1–3 / P4) | 132 / 122 | 144 / 134 |
| Phase 4 rotations | 6 (~48s) | 7 (~49s) |
| Shutter opening | 3.0s, dmg ×2 | 2.4s, dmg ×2 |

## Stage placement

- **GRAFT T5:** Stage 5 finale boss. Stage average one tier below
  (T4 baseline, T5 peaks) per README guidance. It assumes every verb:
  pink ride (PAT-017's lane), red price, throw crossing, part route
  choice, carrier breath — the full exam, then the survival coda.
  If a rival/true-final follows it (PAT-013), this fight is the
  finale and the rival is the postscript; slomo then belongs to the
  rival's death, not this one.
- **Mk.II T6:** loop/second-loop return or true-final slot, Volvox-
  style strengthening: same silhouette, faster lamp, narrower dark,
  one more rotation. Not a first-loop placement under any reshuffle.
- **Not** High Orbit, and no Pale Admiral work implied (Admiral hold
  stands — placeholder tower only; if Pat ever casts the Admiral
  here, that is his call, not this entry's).

## What to feel for (Pat flight)

1. Does the dark read as a *place that moves*, and can you feel the
   beam period as a clock — or does the sweep feel like weather?
2. Beam edge ride: is grazing the pink edge at full shell the obvious
   rich seat, and does travelling with the light feel like the score
   line or like a chore?
3. Red core line: does crossing the beam feel priced-but-fair
   (throw + thread), or does the core line make the beam a hard wall
   the throw can't answer?
4. Keeper choice: kill for quiet dark + faster lamp, or leave and
   ride — is it a real decision both ways?
5. Phase 3 double lamp: beautiful lattice or illegible crossing?
   Freeze-frame honesty at game size.
6. Phase 4 survival: does lasting six rotations feel like an exam
   with a score line, or like waiting? Do the shutter openings tempt
   you into the light?
7. Stillness check: anywhere you can sit for a full rotation?
   (There should not be — corners included.)

## Risks / watch items

- **Survival-phase ruling:** Phase 4's shuttered clock is a new use
  of the boss clock. It needs Pat's word as design, not just tuning;
  fallback HP phase is specified above so the geometry survives a no.
- **Waiting-game risk:** if openings are too weak to tempt and the
  edge ride too risky to hold, Phase 4 becomes 48s of hiding at low
  multiplier. The score line must out-pay hiding visibly; watch
  Fever/climb bleed during survival specifically.
- **Beam readability:** a 34–44px pink beam is the biggest pink
  object in the game. Edge graze line, red core and keeper fans must
  stay separable at game size in motion; if the beam reads as a
  solid wall, narrow pink before touching period. Pink brightest,
  red punctuation — the beam must not become a white searchlight.
- **Corner camping:** beam geometry must actually reach corners at
  player row with no safe wedge residue; verify at 45° sweep angles,
  both corners, both variants. Buoy lane y=540/552 is the backstop,
  not the primary answer.
- **Tankable red:** crossing through the core line at full shell
  must never be net-positive vs throwing/threading — depends on the
  climb-cut test preset; if it does not survive Pat's flight, widen
  core line or add needle cover at crossings before raising density.
- **HOLLOW siphon:** continuous beam-edge proximity is the strongest
  siphon test in the library — verify HOLLOW cannot climb without
  grazing against a laser edge specifically (standing bug watch).
- **SHEAR stack:** tower base / shutter openings invite point-blank;
  check SHEAR cannot melt Phases 1–3 or delete Phase 4 in one
  opening. Opening damage ×2 is the knob, not phase HP.
- **Randomness creep:** source finales use random orientation/order;
  here everything is authored. Resist "just a little RNG" in build —
  unfair random is not T6, it is noise (PAT-013 rule).
- **Duration fatigue:** ~48s survival after three phases is a long
  finale. If Pat's flight says the exam is right but long, cut a
  rotation before cutting beam speed — endurance is the verb, but
  it is not the only verb.

## Simulator / proof

None yet — catalogued on paper. Before any Godot build, add to the
shared `pattern-library-simulator.html` as a selectable entry with
beam sweep, keeper orbit and buoy lanes drawn moving in phase
(placement-pass standard), so dark-wedge travel and corner coverage
can be judged statically. Static tool ≠ feel verdict; Pat flying it
is.
