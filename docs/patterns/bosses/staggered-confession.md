# PAT-004 — Staggered Confession

- **Role:** stage 1 boss / teach parts
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 1 boss → stage 2 boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, teach, parts, red-fence

## Inspiration & honest limit
Battle Garegga Nose Laughin staggered destructible parts (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Battle_Garegga/Bosses

## Why it earns its place
A boss you pick apart one confession at a time: each part teaches an attack, destroying it disables that attack. Perfect first boss grammar.

## Abstract geometry
Four parts activate in sequence: aimed stream, side fan, ring, laser lane. Only two active at once; core exposed in breaths between activations.

## GRAFT translation
Pink from fans/rings to graft while learning; red only from the laser-lane part, teaching price last. Throw can delete a part’s pattern locally—escape and offence in one verb.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN staggered_confession(cycle=phase)
  PARTS A aimed pink 0.35s; B fan 7 pink; C ring 18 pink gap down; D red lane pair
  RULE max 2 parts active; part death disables its stream; core breath 2s between
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T2/T3** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Can a first player name what each part does after one fight?
2. Is stillness punished and the breath readable?

## Risks / watch items
Part HP walls; parts must die to a throw + short fire. No damaged-Warden confusion—this is a new heavy, not Warden.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Placement gives the
boss hull and its four parts bodies, anchors, and activation movement;
part attacks, the max-2-active rule, part-death-disables-stream, and
the 2s core breaths above are unchanged, and no new attacks are added.
Family assignment is placeholder — one **gunship/heavy-class boss
hull** with four boss parts, until Pat assigns a named enemy. (Per the
watch item: a new heavy, not the Bone Warden.)

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Boss hull + core (gunship/heavy placeholder) | Carrier body for all four parts; core exposed in breaths | 1 |
| Part A — nose turret | Aimed pink stream (0.35s); first confession | 1 part |
| Part B — left wing fan | 7-stream pink fan | 1 part |
| Part C — right ring | 18-bullet pink ring, gap down | 1 part |
| Part D — twin lane pods | Red lane pair; teaches price last. One part, two pods | 1 part (2 pods) |
| Popcorn diver/loop/sweep, pod, lancer, carrier (separate) | **None.** No escorts — attention belongs on the parts. The hull is the carrier | 0 |

### Spawn, formation geometry, and anchors

- **Entry:** the whole assembly spawns as one body at (180,−110),
  parts folded tight to the hull, and descends to home anchor
  **core (180,104)** over 1.8s ease-out (peak ≈170px/s settling to
  rest). No fire during entry. On arrival the parts unfold to their
  home offsets over 0.8s ease-in-out, one after another left to right
  (B, D-left, A, D-right, C; 0.12s apart) — the player sees the full
  inventory before anything shoots.
- **Home formation** (offsets from core at (180,104)):

  | Part | Home position | Offset |
  |---|---|---|
  | A nose turret | (180,152) | (0,+48), on a horizontal rail |
  | B left wing | (92,116) | (−88,+12) |
  | C right ring | (268,116) | (+88,+12) |
  | D lane pods | (128,66) / (232,66) | (∓52,−38), above the core |
  | Core | (180,104) | — |

  The silhouette is a wide cross: wings at mid-height, pods high,
  turret low and closest to the player. Each part's attack origin is
  its home position, so where a stream comes from always names the
  part that owns it.

### Part movement (active vs inactive)

A part's position tells its state before it fires: **active parts
extend out and down toward the player; inactive parts retract toward
the hull.** Transitions take 0.7s ease-in-out (peak ≈45px/s) and
complete before the part's first shot.

- **A (nose turret):** active — slides down its rail to y=164 and
  tracks laterally, x = 180 + 36·sin(2πt/5.0) (peak ≈45px/s), so the
  aimed stream's origin wanders and camping one spot stops working.
  Inactive — returns to (180,152) and stops.
- **B (left wing):** active — extends to (76,138), canted 12° toward
  centre, fan origin low and wide. Inactive — retracts to (104,108),
  tucked against the hull.
- **C (right ring):** active — extends to (284,138) and orbits a
  small ellipse about that anchor (±10px x, ±6px y, period 3.6s,
  peak ≈18px/s) so successive rings are centred slightly differently
  and the down-gap must be re-found each time. Inactive — retracts
  to (256,108), orbit stops.
- **D (lane pods):** active — pods separate and descend to
  (104,84) / (256,84), aligning over their red lanes; each pod
  recoils 4px up-screen per lane shot and recovers over 0.15s.
  Inactive — pods close to (140,62) / (220,62), lanes off.
- **Hull:** the core anchor drifts slowly toward the inactive side —
  x = 180 ∓ 14px (away from whichever wing is active), y fixed 104 —
  repositioning over 1.2s ease-in-out at each activation change
  (peak ≈18px/s). The boss leans away from its own confession,
  opening the active side's space. During core breaths the hull
  centres at (180,104) and descends 10px to (180,114): the core
  presents itself.

### Banking

- Hull roll follows the drift: 4° toward the direction of travel
  during each activation shift, easing back to 0° at rest — one
  deliberate lean per confession, no wiggle.
- Wing parts B/C bank toward their extension travel (10° out, 10°
  back on retract); A stays level (its rail slide is the read); D
  pods bank 8° outward as they separate, level while firing lanes.
- During breaths everything levels to 0°: a still, open body is the
  visual word for "shoot the core now."

### Phase-by-phase repositioning (tied to bullet phases)

Activation scaffold (placement timings; bullet rates per notation).
If a part dies early, its stream stops immediately and the next
activation begins after a 1.0s mini-breath — the schedule compresses,
never stalls.

| Phase | Active | Placement |
|---|---|---|
| Entry 0–2.6s | — | Descend to (180,104), parts unfold B→D→A→C, no fire |
| A alone ≈2.6–8s | A | Turret extends and rail-tracks; hull centred. One lesson: aimed pink |
| A+B ≈8–13s | A, B | B extends left, hull drifts right to x=194. Fan added on the side the hull vacated |
| Breath 13–15s | — | All retract, hull centres and descends to (180,114), core exposed 2s |
| C alone 15–20s | C | Ring extends right and orbits; hull drifts left to x=166 |
| C+D 20–25s | C, D | Pods separate over their lanes; red price arrives last, beside a known ring |
| Breath 25–27s | — | Retract, centre, descend, core exposed 2s |
| D + survivor 27s→ | D + A or B | Whichever of A/B still lives re-extends with D; if both dead, D alone, then core-only until death |

### Carrier / parts movement

The hull is the carrier: every part position above is hull anchor +
offset, so hull drift carries all parts rigidly except their own
extension/orbit/rail motion. Destroyed parts leave an empty socket at
their home offset — the missing silhouette is the progress read. No
separate carrier unit and no escort waves.

### Exit / despawn / death

- **Part death:** the part detaches and falls outward-down away from
  the hull — B toward (30,340), C toward (330,340), A straight down
  the centre to (180,420), D pods to (60,300)/(300,300) — initial
  130px/s, gravity curve, tumble ≤90°/s, despawning off the sides or
  below y=680. Its stream stops the frame it dies (per notation);
  bullets already emitted persist. Debris paths avoid the centre
  pocket so a kill never hides the next confession.
- **Core death:** surviving parts detach outward as above, the hull
  holds anchor through the boss-death shake beat, then drops at
  90px/s accelerating, despawning below y=680.
- **Exit (phase end, not killed):** parts fold to entry offsets, hull
  rises from (180,104) to (180,−110) over 1.8s ease-in. It never
  crosses the player band.

### Player pressure intent

- **Denies:** the side whose wing is active (B's fan owns the left,
  C's ring the right), the two red lane columns under D's pods at
  x≈104/256, and the top band generally — the hull is wide (parts
  span x=76..284 when extended).
- **Invites:** the inactive side and the centre under A, grazing pink
  while learning; during breaths, stepping up to point-blank the
  exposed core. Because active parts physically extend toward the
  player, "which confession is speaking" is readable from silhouette
  alone — the placement is the tutorial. Stillness is punished by A's
  rail-tracked aimed stream re-aiming from a moving origin.

### Placement notation (Claude-buildable)

```
PLACE   staggered_confession
  SPAWN hull at (180,-110)          # placeholder gunship/heavy boss
  PART  A_nose offset (0,+48)  B_wing (-88,+12)  C_ring (+88,+12)
  PART  D_pods offsets (-52,-38)/(+52,-38)       # one part, two pods
  MOVE  hull -> (180,104) dur=1.8 ease=out; unfold parts dur=0.8 stagger=0.12
  MOVE  A active: rail y=164, x=180+36*sin(2pi*t/5.0); inactive (180,152)
  MOVE  B active -> (76,138) cant 12deg;  inactive -> (104,108)
  MOVE  C active -> (284,138) orbit +-10x/+-6y period=3.6; inactive (256,108)
  MOVE  D active pods -> (104,84)/(256,84); inactive (140,62)/(220,62)
  MOVE  hull drift x=180-/+14 away from active wing dur=1.2 ease=in_out
  MOVE  breath: parts retract, hull -> (180,114), core exposed 2.0s
  RULE  max 2 parts active; extend dur=0.7 ease=in_out before first shot
  BANK  hull 4deg toward drift; wings 10deg on extend/retract; 0 in breath
  DEATH part detaches fall outward 130px/s, stream stops same frame
  EXIT  fold parts, hull rise -> (180,-110) dur=1.8 ease=in
```

### ASCII placement diagram (C+D active)

```
y=0    ┌────────────────────────────────┐
y=66   │      D-pod        D-pod        │  pods separate when active
y=84   │     (104,84)     (256,84)      │  red lanes fall from pods
y=104  │           [== CORE ==]         │  core (180,104), drifts ∓14
y=116  │  B(92,116)          C(268,116) │  wing homes (retracted: tucked)
y=138  │ (B ext 76,138)   (C ext 284,138)│  active wing extends out+down
y=152  │            A(180,152)          │  nose turret on rail ±36px
       │      red lane    red lane      │
y=400  │        │    pocket    │        │  invite: inactive side/centre
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (attacks/rules per notation) |
|---|---|
| Teaching T2 | Hull anchors higher at (180,92); wing homes wider (x=84/276) so parts are easier to tell apart; extension travel shorter (active wings to y=126), A rail narrowed to ±24px, hull drift ±8px; single-part phases run their full length before any pairing. Same silhouettes, more air, slower reads |
| GRAFT T3 | As written above: anchor (180,104), wings extend to y=138, A rail ±36px, pairings begin as soon as the first part is understood or destroyed — placement pressure comes from parts reaching further into the field, never from a third active part |

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
