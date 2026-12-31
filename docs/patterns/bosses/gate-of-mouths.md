# PAT-015 — Gate of Mouths

- **Role:** wall/gate boss / route-commitment boss / mid-boss or stage boss
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** Teaching = stage 2 mid-boss / stage 2 boss first sighting · GRAFT = stage 2–3 boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, wall, gate, route-commit, pink-ride, red-fence, red-price, throw-escape, carrier-cancel, fever-climb

## Inspiration & honest limit

*Gradius* Moai gates, abstracted. The extracted shape: a wall of giant
heads set into terrain, each mouth emitting slow energy rings toward
the player; the heads are only vulnerable through the open mouth; the
terrain forces the player to commit to a path and deal with the heads
on that path; later heads turn, lean, and fire more; the boss form is
several large heads fixed to the walls of a stopped-scroll arena,
spitting smaller heads that become moving hazards. What GRAFT takes is
only the abstract grammar — **a wall of mouths, one gate through it,
commit to a lane, shoot the mouth that is open** — rotated into a
vertical field.

Honest limit: sources establish encounter identity and broad mechanics,
not frame data. No ring speeds, counts, HP, or layouts below are
measured from any *Gradius* game; every number is a GRAFT-native design
value for a test. There are no Moai, no statues, no terrain collision,
and no copied arena: the wall is a floating infected gate-structure
built from GRAFT's own families, and the pink/red jobs change the
pattern's meaning entirely. Classics are foundation, not template;
Pat's flight is the feel verdict.

Sources consulted:
- *Gradius II* Stage 4 (Moai as terrain gauntlet, rings from open
  mouths, vulnerable only through the mouth, path commitment, red
  aggressive zone, multi-head boss): https://Strategywiki.org/wiki/Gradius_II/Stage_4
- Moai boss family summary (heads on arena walls, spitting small
  heads, mouth as weak point):
  https://en.namu.wiki/w/%EA%B7%B8%EB%9D%94%EC%9D%B4%EB%94%94%EC%9A%B0%EC%8A%A4%20%EC%8B%9C%EB%A6%88/%EB%B3%B3%EC%8A%A4
- *Gradius III* strategy (small heads spat by big heads, corridor
  route choice): https://shmups.wiki/index.php?title=Gradius_III:_Densetsu_kara_Shinwa_e/Strategy&oldid=19977

Note the standing bench item this answers: the README parked "Gradius
terrain gates (needs terrain system decision)". This entry deliberately
needs **no terrain system** — the gate is enemy bodies and bullet
fences only, so it can be built without that decision. If Pat later
wants true terrain, that is a separate design call.

## Why it earns its place

Every other boss in the library is a body you duel; Gate of Mouths is a
**place you pass through**. It is the first encounter where position is
a commitment: the gate opens in one lane, the player chooses to be in
that lane or not, and the wall prices changing your mind. That teaches
the stage-2/3 skill the rest of the game assumes — reading where the
pocket *will be*, not only where it is — and it gives Fever a geography:
the climb lives inside the gate, the price lives on its teeth.

## Abstract geometry

- **Emitters:** five mouths in a horizontal wall across the top third;
  the centre mouth is the core. Two gate-teeth (shutter segments) slide
  along the wall, leaving one open lane — the gate.
- **Streams:** open mouths emit slow pink rings (discrete, gappy,
  rideable); mouths behind the teeth are shut. When the gate moves,
  the teeth sweep a red fence across the lanes they cross.
- **Safe pocket:** the open gate lane, 80–110px wide (T2) narrowing to
  55–80px (T3), and it relocates on a fixed beat. The pocket moves
  because the wall moves.
- **Breath/squeeze:** gate open and still = breath (ride, climb, shoot
  the core mouth). Gate travelling = squeeze (cross now, throw, or pay
  red). The squeeze is a *decision window*, not a density spike.
- **Failure mode:** committing late — caught mid-crossing by the red
  teeth-fence — or camping the old gate lane after it has moved.

## GRAFT translation

- **Pink = the open mouths' rings.** Discrete slow rings with a gap
  facing down: graze the ring edges to graft, ride inside the gate
  lane at full shell to climb past ×6 toward ×12. The richest pink is
  directly under the core mouth, inside the gate — greed and route
  commitment are the same choice.
- **Red = the teeth.** The gate-teeth emit straight red darts downward
  while travelling, fencing the lanes being closed. Red never enters
  the open gate lane; it prices *crossing late* and *staying behind*.
  Crossing through red at full shell costs a plate and knocks the
  climb down one whole number past ×6 (test preset) — the price is
  legible before it is paid.
- **Throw-escape:** two authored windows. (1) Gate-travel: throwing
  clears the pink rings in your lane so you can cross behind the
  teeth without threading rings and red at once. (2) The carrier
  breath (below): a cancel-carrier crosses through the gate, and
  killing it — or throwing through it — empties the lane. A player
  who never throws can still walk every gate on time; throw buys
  greed, not survival. At T3 that balance tightens but never inverts.
- **Fever job:** climb and defend the climb. Phase 1 builds the shell
  in a still gate; Phase 2 asks the player to carry a full shell
  through moving gates without paying red; Phase 3 offers the richest
  seat in the fight (inside the gate, under the core) with the teeth
  closing on a shorter beat — hold for ×12 or throw and leave.
- **Existing rules only:** pink graze grafts; full-shell graze climbs
  toward ×12, everything pays the number on screen; red cracks a plate
  and cuts the climb (test preset); core contact lethal, pink
  included; throw clears pink locally and is the escape; boss clock
  anti-stall. Lasers: none in this entry — if a later variant adds
  gate lasers they follow the standing rule (pink when graftable, red
  when not; beam edges are graze lines) and that is Pat's call, not
  assumed here. No new mechanic without Pat's word. Gold pickups only;
  wall is naval grey/gunmetal with wine flesh in the mouths, amber
  glow at the core mouth, no ribs, face-cores on the mouths (heavies
  and up), popcorn faceless.

## Encounter structure (full fight)

The wall is one boss: five mouths, centre mouth is the core. Flank
mouths are destructible parts; killing one permanently silences its
rings and widens that side's air, but the gate teeth keep travelling —
kill order is a route decision, not a requirement. Fight ends on core
mouth death. Phase changes on damage threshold or timer, whichever
first.

| Phase | Name | Duration | What happens | Lesson |
|---|---|---|---|---|
| 0 | The Wall Arrives | 3.0s | Wall segments descend and lock into a row; mouths open one by one left→right, no fire; teeth parked centre, gate open under core | "The wall is the boss; the gap is the door" |
| 1 | Open Gate | ≤16s | Gate still, centred. Core + inner mouths emit pink rings every 2.2s (T) / 1.9s (G); outer mouths shut. No red | Ride the rings, build shell, shoot the open core |
| — | Breath | 2.0s | Rings stop, all mouths close except core; carrier pod crosses through gate (see placement) | Cancel breath, earned by position |
| 2 | The Gate Walks | ≤24s | Gate relocates left→centre→right→centre on a 6.0s (T) / 5.0s (G) beat; teeth emit red while travelling (1.2s travel). Mouths behind teeth shut; newly exposed mouths open after 0.6s tell | Commit early; red prices late crossing |
| — | Breath | 2.0s | Gate parks centre, fire stops, carrier crosses again, opposite direction | Release; re-centre |
| 3 | Teeth | ≤24s or death | Gate beat shortens (4.6s T / 3.8s G), gate lane narrows one step, outer mouths join when exposed; every second relocation is a feint — teeth start, pause 0.5s with a tell, then commit the other way (GRAFT only; Teaching has no feint) | Read the teeth, not the habit; defend the climb |
| End | The Gate Falls | — | Core mouth death: teeth stop mid-travel, mouths close in sequence right→left, wall segments detach and fall in a staggered line, boss-death shake beat (shake yes, slomo no), then drop | — |

Feint fairness rule: the feint tell (teeth shudder + mouths on the true
side crack open first) must be readable at game size before the teeth
commit; if Pat cannot read it in flight, the feint is cut, not sped up.
A memorised-beat boss is T6 grammar and does not belong at T3.

## Notation (Claude-buildable, 360×640)

```
PATTERN gate_of_mouths(phases=3, gate_beat=phase)
  WALL     mouths M1..M5 at x=48,114,180,246,312  y=120 (home)
           core = M3 (180,120); M1,M2,M4,M5 destructible parts
  GATE     teeth segments slide on wall rail y=120; open lane width
           104px (T) / 76px (G) centred on gate_x in {96,180,264}
  STREAMS  mouth_ring  PINK ring 14 (T) / 16 (G), gap facing down +-24deg,
                       speed 100 (T) / 120 (G) px/s, from open mouths only
           teeth_red   RED straight down from travelling teeth,
                       every 0.28s, 120 (T) / 140 (G) px/s, travel only
           carrier     none (pod is a cancel carrier, not an emitter)
  PHASES
    P1 OPEN_GATE   gate_x=180 still; rings from M2,M3,M4 every 2.2/1.9s
    BREATH         2.0s fire off; carrier crosses through gate
    P2 GATE_WALKS  gate beat 6.0/5.0s: 96->180->264->180; travel 1.2s
                   teeth_red during travel; mouths open 0.6s after expose
    BREATH         2.0s; carrier crosses opposite direction
    P3 TEETH       beat 4.6/3.8s; lane -16px; outer mouths join;
                   feint every 2nd move (GRAFT only, with tell)
  RULES (existing GRAFT, no new mechanic)
    mouth shut (behind teeth) = invulnerable + silent; open = vulnerable
    flank mouth death = its rings stop permanently; teeth unaffected
    pink graze -> graft / full-shell climb toward x12
    red graze  -> plate crack; climb down one whole number past x6 (test)
    throw clears pink in lane: cross behind teeth, or take carrier breath
    boss clock anti-stall; phase timer advances even at zero DPS
```

Numbers at a glance (GRAFT, Phase 3 peak): up to 4 mouths open × 16-ring
every 1.9s ≈ **34 pink/s** in discrete rings plus teeth red ≈ 4/s during
1.2s travels; ≤150 on screen. Density sits at the low end of T3 because
the demand is positional (route commitment on a beat), and README rates
by hardest sustained demand, not bullet count.

## Enemy placement & movement choreography (required)

Coordinates are 360×640, origin top-left, y down. Family assignment is
placeholder — the wall is **five gunship/heavy-class mouth parts on one
boss rail**, teeth are boss parts, carrier is a **pod** — until Pat
assigns named enemies. Mouths carry face-cores (heavies and up); the
pod is faceless popcorn-family.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Core mouth M3 (heavy placeholder) | Boss core; richest pink; fight ends on its death | 1 |
| Flank mouths M1,M2,M4,M5 (heavy parts) | Ring emitters when exposed; destructible; kill order = route choice | 4 parts |
| Gate teeth L/R (boss parts) | Slide on the rail, define the open lane, emit red while travelling; not destructible | 2 parts |
| Carrier pod (pod family) | Bullet-cancel carrier; crosses *through* the gate in breaths; killing it empties the lane | 1 per breath |
| Popcorn diver/loop/sweep, lancer | **None.** Escorts would blur route reading; pressure is the wall itself | 0 |

### Spawn, formation geometry, and anchors

- **Entry:** five wall segments spawn at (48,−90), (114,−90), (180,−90),
  (246,−90), (312,−90) and descend to **y=120** over 2.4s ease-out,
  staggered 0.15s centre-out (M3, M2/M4, M1/M5; peak ≈120px/s). Teeth
  slide in from the side edges at y=120 during the last 0.8s and park
  framing the centre lane. Mouths then open left→right, 0.2s apart,
  no fire. Total arrival 3.0s; the player watches the wall assemble
  and learns the inventory before a single ring.
- **Home formation:**

  | Unit | Home position | Notes |
  |---|---|---|
  | M1 / M2 / M3 / M4 / M5 | (48,120) (114,120) (180,120) (246,120) (312,120) | 66px spacing; mouth radius ≈26px |
  | Teeth L / R | rail y=120, park at gate_x ∓ lane/2 | segment ≈64×44px each |
  | Gate lane | centred gate_x ∈ {96,180,264} | width 104px (T) / 76px (G) |
  | Wall span | x=16..344, y=92..148 | near-full width; top band denied by bodies |

  The gate lane is always centred under a mouth pair or the core
  (96 = between M1/M2…M2, 180 = core, 264 = M4/M5 side), so "where the
  door is" and "which mouths are open" are one read.

### Movement

- **Wall body:** anchored at y=120 for the whole fight; a slow vertical
  breathing sway y=120±6px, period 7.0s (peak ≈5px/s), purely so the
  wall feels alive. It never descends into the player band and never
  sidesteps as a whole — only the teeth move laterally. A wall that
  chases is a different boss.
- **Teeth / gate travel:** on each beat, teeth slide from current
  gate_x to next over 1.2s ease-in-out (84px hop, peak ≈105px/s;
  168px full traverse in P3 feint-commit, peak ≈210px/s, red emitting
  throughout). Teeth bank 10° toward travel; the leading tooth's mouth
  plate glows amber 0.4s before travel starts — the departure tell.
- **Mouths:** open/close is a 0.5s jaw motion; a mouth exposed by the
  gate opens after a 0.6s delay (the tell), a mouth covered by teeth
  closes as the tooth arrives. Open mouths lean 6° toward the gate
  lane centre, following their own ring aim; shut mouths are level and
  dark. Ring origin is the mouth centre, so every ring names its mouth.
- **Carrier pod:** spawns at the side edge level with the gate lane —
  e.g. gate_x=180: enters (−24,300) telegraphed by chevron 0.5s prior,
  crosses horizontally through the lane at y=300, 150px/s, exits
  (384,300); next breath reverses. It crosses *through the pocket*,
  never behind the wall (README carrier rule): the cancel breath is
  earned by being in the gate lane when it passes. If ignored, it
  exits and nothing happens — the breath was offered, not owed.

### Banking

- Teeth bank 10° into travel, level when parked. Mouths lean 6° toward
  the gate centre when open (banking follows fire, per standing rule),
  level when shut. Wall segments do not bank — architecture does not
  wiggle. Carrier pod banks 12° into its crossing direction and levels
  as it exits. During breaths everything levels: a still wall with one
  open core mouth is the word for "breathe, re-centre, take the pod."

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Arrival 0–3.0s | Segments descend centre-out, teeth slide in, mouths open L→R. No fire |
| P1 Open Gate | Gate parked centre (180); M2/M3/M4 open, M1/M5 shut. Pocket = centre lane |
| Breath | Fire off, mouths close except core; carrier crosses (−24,300)→(384,300) |
| P2 Gate Walks | Gate 96→180→264→180 on 6.0/5.0s beat; teeth red while travelling; exposed mouths open after 0.6s tell. Pocket relocates because teeth move |
| Breath | Gate parks centre; carrier crosses right→left |
| P3 Teeth | Beat 4.6/3.8s, lane narrows 16px, outer mouths join when exposed; GRAFT feint: teeth start toward one side, shudder 0.5s (tell: true-side mouths crack open), commit other way |

Sibling-death repositioning: when a flank mouth dies, its segment
cracks and drops 10px, and the neighbouring mouth leans 4° further
toward the gap — the wall visibly sags where it is broken, and that
side's gate lane becomes the safer address. Teeth routing is unchanged
(they must never learn to avoid the player's kill order; that would
punish the route decision the fight is teaching).

### Carriers / parts movement

Teeth and mouths are parts on one rail: mouths fixed at their x, teeth
sliding over them. A covered mouth is shut and invulnerable — the teeth
are its armour, which is why shooting the wall anywhere but an open
mouth does nothing and must read that way (impact sparks, no damage
flash). The carrier pod is the only free unit; its path is authored
through the gate lane at y=300, mid-field, so taking the cancel means
stepping up-screen into the rings' home — greed has an address.

### Exit / despawn / death

- **Flank mouth death:** jaw shatters outward, segment drops 10px and
  stays as a broken socket (silhouette progress read); its rings stop
  the frame it dies, rings already emitted persist. No debris crosses
  the gate lane.
- **Carrier death:** standard pod cancel — pink in its radius clears,
  the lane empties; this is the breath, earned by position.
- **Core death:** teeth halt wherever they are, mouths close right→left
  0.2s apart, segments detach and fall staggered centre-out at 80px/s
  accelerating, despawn below y=680, after the boss-death shake beat
  (shake yes, slomo no). Teeth fall last, straight down their x.
- **Exit (phase end, not killed):** mouths close, teeth park centre,
  segments rise to y=−90 over 2.0s ease-in, centre segment last. The
  wall never crosses the player band.

### Player pressure intent

- **Denies:** the top band (wall bodies x=16..344, y<150); whichever
  lanes the teeth currently fence with red; the old gate lane after
  the gate has walked — yesterday's home is today's fence.
- **Invites:** the open gate lane, y≈380–580 under the exposed mouths,
  grazing ring edges; the richest seat is inside the lane at y≈340,
  close under the core mouth, where rings are densest to graze and the
  carrier crosses. Safe seat is the lane's lower mouth at y≈560,
  same x, thinner pink, no climb pressure.
- **Anti-camp:** the gate walks. A parked player is fenced by red on
  the next beat or left under shut mouths with nothing to shoot and
  the boss clock running. Stillness is punished by geography, not
  density — the signature of this entry.

### Placement notation (Claude-buildable)

```
PLACE   gate_of_mouths
  SPAWN mouths M1..M5 at x=48,114,180,246,312 y=-90 stagger=0.15 centre-out
  MOVE  mouths -> y=120 dur=2.4 ease=out; teeth slide in from edges
  ANCHOR wall y=120 sway +-6 period=7.0   # breathing only, never chases
  PART  teeth_L/R on rail y=120; gate_x in {96,180,264}
        lane width 104 (Teaching) / 76 (GRAFT), P3 lane-16
  MOVE  teeth gate_x->gate_x dur=1.2 ease=in_out, amber tell 0.4s prior,
        red emit during travel only; bank 10deg into travel
  MOVE  mouth open 0.6s after exposed (tell); close as tooth covers it;
        open lean 6deg toward gate centre
  SPAWN carrier pod (-24,300) chevron 0.5s prior, breaths only
  MOVE  carrier -> (384,300) @150px/s through gate lane; reverse next breath
  PHASE P1 gate=180 still; P2 beat 6.0/5.0 walk; P3 beat 4.6/3.8 + feint(G)
  DEATH flank mouth: segment sags 10px, rings stop same frame, socket stays
  DEATH core: teeth halt, mouths close R->L, segments fall staggered
  EXIT  close mouths, teeth park centre, segments rise -> y=-90 dur=2.0
```

### ASCII placement diagram (Phase 2, gate walking left)

```
y=0    ┌────────────────────────────────┐
y=92   │  [M1] [M2] [M3*] [M4] [M5]     │  wall y=120, * = core mouth
y=120  │   shut open open shut shut     │  teeth cover shut mouths
       │  ◀═TEETH═▶  gate lane          │  gate_x=96, lane 76–104px
       │    │red  ○ pink rings ○        │  red only while teeth travel
y=300  │    │      · carrier → ·        │  pod crosses through lane (breath)
y=400  │    ┌─ pocket ─┐                │  invite: inside the gate
y=545  │    │  player  │   old lane ✕   │  yesterday's home is fenced
y=640  └────────────────────────────────┘
         x=0    x=96   x=180        x=360
```

### Tier-variant placement changes

Placement escalates before density does: the GRAFT variant's teeth
travel the same speed, but the lane is narrower, the beat shorter, and
the feint adds a read — position demand rises, bullet count barely does.

| Variant | Placement change (attacks/rules per notation) |
|---|---|
| Teaching T2 | Wall anchors higher at y=104; lane 104px; gate beat 6.0s, travel 1.4s (peak ≈90px/s); carrier crosses lower at y=340, slower 130px/s; no feint; outer mouths never join. Same wall, more air, longer decisions |
| GRAFT T3 | As written: wall y=120, lane 76px (60px in P3), beat 5.0→3.8s, travel 1.2s, carrier y=300 @150px/s, feint with tell in P3, outer mouths join when exposed |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). The
feint second is not an authored release, so it counts — it is why
GRAFT P3 is T3 and not T2; its tell keeps it out of T4.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ~20/s rings, ≤100 on screen (T2) | 100–120px/s (T2) | 104px lane, moves on 6s beat (T2) | 1.4s travel + 0.4s tell (T2) | fence only, travel-only, ~15% (T2) | optional climb in gate (T2) | route commitment, one idea (T2) | **T2** |
| GRAFT | ~34/s peak, ≤150 on screen (T3 low) | 120–140px/s (T3) | 76→60px lane on 3.8s beat (T3) | 0.8–1.0s commit window, feint read (T3) | 20–30%, prices late crossing (T3) | holding in gate pays, throw relieves (T3) | first combination: route + climb defence (T3) | **T3** |

## Variants

| Variant | Ring | Gate lane / beat | Teeth red | Feint | Carrier | Use |
|---|---|---|---|---|---|---|
| Teaching T2 | 14-ring, 100px/s, 2.2s | 104px / 6.0→4.6s | 120px/s, travel 1.4s | none | y=340, 130px/s | Stage 2 first sighting |
| GRAFT T3 | 16-ring, 120px/s, 1.9s | 76→60px / 5.0→3.8s | 140px/s, travel 1.2s | P3, with tell | y=300, 150px/s | Stage 2–3 boss |

No Mk.II in this entry: a T4+ gate (two gates, crossing teeth, laser
teeth) is a new design conversation with Pat, not a knob turn — the
route-commit read must survive escalation, and that needs its own entry.

## Stage placement

- **Stage 2 mid-boss (Teaching) or stage 2–3 boss (GRAFT).** The stage
  before it should teach lane commitment in waves (a fence wave, a
  carrier crossing) so the gate is a combination, not a new rule —
  T3 teaches nothing new per the tier table. Stage average T2, boss
  peak T3: matches the README pacing rule.
- Pairs naturally after PAT-014 Harbour Bell in campaign order: bell
  teaches core/pink/red, gate teaches route/climb-defence. Do not place
  both in the same stage; the wall needs its own stage identity.
- WARNING v5 banner treatment; music ducks in banner. The teeth amber
  tell and mouth-open tells are visual-first; any audio cue is Pat's
  ear to approve.

## What to feel for (Pat flight)

1. Do you commit to the gate lane early and feel clever, or chase it
   late and feel cheated? Where exactly does that line sit?
2. Is red on the travelling teeth read as a price tag ("crossing now
   costs a plate and a number") rather than a wall?
3. Does killing a flank mouth feel like choosing your neighbourhood —
   and does the sagging segment sell it?
4. In P3, can you read the feint tell at game size, in motion, first
   time? If not, it goes.
5. Does the carrier crossing through the gate pull you up-screen into
   the rich seat, or do you ignore it and lose nothing?

## Risks / watch items

- **Tankable red:** crossing through teeth-red at full shell must cost
  the plate + climb number every time; if players tank it for free to
  keep position, re-price before narrowing the lane further.
- **Camping the centre:** P2/P3 gate walks are the counter; if centre
  still works because 180 is visited often, change the walk order
  (96→264→96→180) before touching density.
- **HOLLOW siphon:** ring rivers inside the gate are a climb-without-
  graze risk (known bug class); test HOLLOW specifically in P1.
- **SHEAR stack:** point-blank under the core mouth + throw clear may
  skip P3; check phase timers still show the teeth at least once.
- **Readability:** shut vs open mouths, teeth amber tell, feint tell —
  three tells, all must survive dense pink. Freeze-frame check; pink
  brightest, red punctuation, amber only as enemy glow/tell.
- **Soft-lock / stall:** covered core is invulnerable in P2/P3 when
  gate is off-centre; phase timers + boss clock guarantee progress,
  but core-open time per beat must let a basic gun finish in ~75–90s.
- **Terrain creep:** do not let build convenience turn teeth/wall into
  terrain collision without Pat's word — that decision is still parked.

## Simulator / proof

None yet — catalogued from abstraction, no simulator built for this
entry. If built, add to `pattern-library-simulator.html` as a selectable
with teeth travelling on the rail and the carrier crossing in phase.
Static tool ≠ feel verdict; Pat's flight gates any production use.
