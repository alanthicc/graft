# PAT-006 — Breathing Reliquary

- **Role:** mid-boss / release
- **Tier(s): Teaching T3 · GRAFT T4**
- **Stage home:** stage 2-3 mid-boss
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** mid-boss, breath, release, parts

## Inspiration & honest limit
Battle Garegga Mad Ball active/dormant rhythm (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/library/Battle_Garegga/Bosses

## Why it earns its place
A boss with a heartbeat: active ring attacks, dormant drift is the breath. Teaches patience and punishes greed during the wrong phase.

## Abstract geometry
Outer ring expands (active 6s: turret fans + aimed), retracts (dormant 4s: drift, core vulnerable). Random turret weapon choice within authored set.

## GRAFT translation
Active fans pink at edges, red aimed centre pricing full-shell holding. Dormant phase: ride leftover pink, throw at core, rebuild. Boss clock prevents dormant stalling.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN breathing_reliquary(cycle=10s)
  ACTIVE 0-6 ring r=95, fans 5 pink x2 emit 0.18 speed 140, red aimed 0.9s
  DORMANT 6-10 ring r=55, no emit, core x1.5 damage window
  RULE weapon choice seeded, never two red systems together
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T3/T4** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Do you hold through active to throw in dormant, or bail early?
2. Is stillness punished and the breath readable?

## Risks / watch items
Random overlap unfairness: cap simultaneous systems. Dormant must not be a free camp—drift crosses player row lanes.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row y≈550.
All families below are placeholder assignments from the generic GRAFT roster
(popcorn / pod / lancer / gunship / heavy / carrier / boss parts) — final
sprites are an art-rollout decision, not a placement one. Placement uses
existing rules only; nothing here adds a mechanic.

### Roster & roles
- **Reliquary core ×1 (mid-boss / heavy placeholder)** — the encounter. Owns
  the active/dormant clock, the red aimed centre shot, and the dormant
  damage window. Face-core on the core (heavies-and-up rule); the ring is
  armour, the core is the target.
- **Turret pods ×6 (boss parts, ring-mounted)** — sit on the ring at 60°
  spacing. Two opposite pods are the authored pink fan turrets in any given
  active phase (seeded choice, per notation); the other four are inert
  armour that reads as ring mass. Never two red systems together: red comes
  from the core only.
- **No adds during the cycle.** Popcorn/lancer escorts would fill the
  dormant breath and break the pattern's one idea. Pressure comes from
  where the core itself goes, not from reinforcements.

### Spawn entry & formation geometry
- t=−1.6s: core enters at (180, −70), ring contracted (r=55), turret pods
  folded against the hull. Descends to anchor **A0 (180, 150)** over 1.6s,
  ease-out cubic, arriving still — the player reads "big thing, centre,
  ring closed" before anything fires.
- t=0: ring expands r=55→95 over 0.8s, ease-in-out; pods ride the ring
  outward to their slots. Expansion *is* the active-phase telegraph; first
  fan fires at t=0.8, not before. Pod slots at ring angles
  30°/90°/150°/210°/270°/330° (0° = right, clockwise), so no pod sits
  directly on the vertical under the core — the red aimed lane down the
  centre stays visually clean.

### Phase-by-phase repositioning (tied to bullet phases)
- **ACTIVE 0–6s (ring r=95, fans + red aimed):** the core makes two slow
  lateral shuttles between anchors **A1 (125, 150)** and **A2 (235, 150)**,
  one crossing per 3s (≈37px/s, sine ease in/out, full stop for ~0.4s at
  each end). Ring edge reaches x=30 / x=330 at the extremes — fans sweep
  the side lanes, centre red prices holding under the core. The shuttle
  direction flips are the beat the player times a crossing against; the
  fan turret pair re-seeds only at a flip, never mid-crossing, so a fan
  source never teleports under fire.
- **Contraction 6.0–6.8s:** ring r=95→55, fans stop at t=6.0 sharp (the
  silence is the signal), pods fold in. Core holds position through the
  contraction — a still, shrinking target says "now" without a banner.
- **DORMANT 6–10s (ring r=55, no emit, core ×1.5 window):** the core
  *descends and drifts* — this is the anti-camp move the Risks section
  asks for. From wherever the shuttle left it, it eases to **D1 (110, 235)**
  by t=7.5, crosses to **D2 (250, 235)** by t=9.0 (≈93px/s, ease in/out),
  then begins rising toward A0. At y=235 the core is close enough that
  point-blank throw/graze play on leftover pink is rich, and its crossing
  physically sweeps the upper player lanes: sitting in one column and
  farming the window means the boss arrives on top of you. Core contact is
  lethal, so the drift is a moving wall, not a decoration.
- **Re-expansion 10.0–10.8s** at A0 (180, 150) starts the next cycle;
  shuttle phase alternates start side each cycle so the pattern doesn't
  memorise into one safe column.

### Banking
Core banks into lateral travel: roll builds over the first 0.5s of a
crossing, peaks mid-crossing (~12°), unwinds into the end-stop. Dormant
descent adds a slight nose-down pitch that levels as it crosses. Ring pods
counter-roll just enough to stay readable as separate parts. Deliberate and
readable, following the fire sweep — no wiggle, no idle bob; when the core
is parked (contraction, end-stops) it is genuinely still, so stillness
itself becomes information.

### Parts, death & exit
- Turret pods are destructible parts. A destroyed pod leaves an empty ring
  slot for the rest of the cycle — no mid-cycle replacement, and the fan
  pair re-seed skips empty slots. Placement assumes slots persist; part HP
  is a build number, not a placement change.
- Core death: ring breaks, surviving pods detach and drift outward/down
  at 60–90px/s with slow tumble, despawning off-screen; shake on mid-boss
  death per settled rules. Leftover pink stays live and grazeable through
  the death — the breath pays out.
- Boss clock expiry (anti-stall): core contracts, rises from current
  position to (180, −80) over 2s ease-in, pods folded; no parting volley.

### Pressure intent
Active phase compresses horizontally (ring + fans own the sides, red owns
the centre); dormant phase compresses vertically (the boss comes to you).
The player is never squeezed on both axes at once — that alternation is the
breath, and placement, not bullet count, is what enforces it.

### Placement notation
```
PLACE breathing_reliquary(cycle=10s)
  ROSTER core x1 (mid-boss), turret pods x6 ring slots 30/90/150/210/270/330deg
  ENTRY  (180,-70)->A0(180,150) 1.6s ease-out, ring r55; expand r55->95 0.8s
  ACTIVE 0-6   shuttle A1(125,150)<->A2(235,150), 3s/crossing sine, 0.4s end-stop
               fan pair re-seeds at shuttle flip only
  CONTRACT 6.0-6.8 ring r95->55, fans stop 6.0, core holds
  DORMANT 6-10 ->D1(110,235) by 7.5, ->D2(250,235) by 9.0, rise to A0 by 10
  BANK   roll into travel, peak ~12deg mid-crossing, still when parked
  DEATH  pods detach drift 60-90px/s despawn; clock-out: rise (180,-80) 2s
```

### Diagram (active shuttle / dormant drift)
```
  x=0        125       180       235        360
   |      . - - - - - A0 - - - - - .          |  y=150  ACTIVE shuttle
   |     /   A1 <=======> A2        \         |         ring r=95
   |    |     ( o ) core ( o )       |        |
   |     \        | red aimed       /         |
   |      ' - - - + - - - - - - - '           |
   |                                          |
   |     D1(110,235) ------> D2(250,235)      |  y=235  DORMANT drift
   |        [core r=55, vulnerable]           |         sweeps lanes
   |                                          |
   |                 ^ player y~550           |
```

### Tier-variant placement changes
- **Teaching T3:** shuttle narrows to A1 (145, 140) ↔ A2 (215, 140), ring
  r=85 active; dormant drift stays higher and shorter — D1 (130, 200) →
  D2 (230, 200) — so the window is reachable without the boss looming.
  Same beats, smaller geography.
- **GRAFT T4:** as written above. The deeper dormant line (y=235) and full
  shuttle are the tier step, alongside the notation's emit/red changes —
  placement gets braver, the breath stays 4s.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
