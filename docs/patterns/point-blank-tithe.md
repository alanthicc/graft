# PAT-009 — Point-Blank Tithe

- **Role:** heavy / greed
- **Tier(s): GRAFT T4 · Mk.II T5**
- **Stage home:** stage 4 heavy
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** heavy, greed, pink-ride, red-fence, point-blank

## Inspiration & honest limit
Ketsui proximity chip scoring (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://shmups.wiki/index.php?title=Ketsui:_Kizuna_Jigoku_Tachi&oldid=19809

## Why it earns its place
Ketsui pays you for fighting point-blank. GRAFT pays for grazing close—this heavy makes the rich seat literally under its guns.

## Abstract geometry
Heavy descends to mid-screen, downward pink fan with safe pocket directly beneath core; side red streams fence retreat. Pocket moves with heavy sway.

## GRAFT translation
Pink fan edges grazed from beneath core = fastest climb. Red side streams price leaving late. Throw upward is escape + damage; staying is the tithe.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN point_blank_tithe(cycle=12s)
  HEAVY y 150->230 sway +-60 period 4s; fan 11 pink +-40deg emit 0.16 speed 150
  RED side streams x=60/300 downward speed 170 emit 0.5
  RELEASE heavy rises 10-12s, fan stops
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T4/T5** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Is beneath-the-guns thrilling or just optimal?
2. Is stillness punished and the breath readable?

## Risks / watch items
SHEAR stack under core may trivialise; test SHEAR/HOLLOW specifically. Collision fairness at pocket.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row y≈550.
All families below are placeholder assignments from the generic GRAFT roster
(popcorn / pod / lancer / gunship / heavy / carrier / boss parts) — final
sprites are an art-rollout decision, not a placement one. Placement uses
existing rules only; nothing here adds a mechanic. This pattern is *mostly*
placement: the tithe only exists because the heavy comes down to y=230 and
the rich seat is the pocket travelling with it.

### Roster & roles
- **Tithe heavy ×1 (heavy placeholder)** — the encounter. Owns the pink
  fan (11-way, ±40°, emit 0.16, speed 150) and the pocket beneath its
  core. Face-core on the hull (heavies-and-up rule); the pocket is
  directly under that core, so the richest seat stares at the target.
- **Fence gunships ×2 (gunship placeholder)** — anchor the red side
  streams at x=60 and x=300 (downward, speed 170, emit 0.5). They are
  bodies on the fence lines so the player reads the retreat price as two
  posted guards, not two anonymous bullet columns.
- **Escort popcorn ×4 (popcorn placeholder, entry only)** — flank the
  heavy's descent, then leave. They sell the heavy's arrival and give an
  opening graze; they do not stay to clutter the pocket.

### Spawn entry & formation geometry
- t=−2.0s: heavy enters at (180, −90) flanked by escort popcorn at
  (±55, −60) and (±105, −110) offsets, descending in a shallow wedge.
- Heavy settles at **H0 (180, 150)** by t=0 (ease-out); escorts peel
  outward to the top corners and exit by t=1.5, firing nothing — the
  stage clears for the tithe itself.
- Fence gunships enter from the side edges at t=0: left gunship
  (−40, 120) → **F_L (60, 120)**, right gunship (400, 120) →
  **F_R (300, 120)**, 1.0s ease-out. Red streams start only once both are
  anchored (t=1.0) — the fence posts arrive before the fence does.
- Formation at full commit: heavy centre-low, gunships high-flank. The
  triangle's interior — under the heavy, inside the red streams — is the
  tithe chamber; everything outside it is the poor seats.

### Phase-by-phase repositioning (tied to bullet phases)
- **DESCENT / COMMIT 0–2.5s (heavy y 150→230):** the heavy descends the
  centre line to **H1 (180, 230)** over 2.5s, ease-in-out (≈32px/s
  average, slowest at both ends). Fan emission starts at t=1.2, once the
  heavy passes y≈190, so the player watches the pocket form and descend
  before it starts paying. This descent is the offer: the heavy comes
  down to where you live, and the pocket comes with it. Fence gunships
  hold anchors; red streams run from t=1.0.
- **TITHE 2.5–10s (sway ±60, period 4s):** heavy sways on the y=230 line
  between **(120, 230)** and **(240, 230)**, sine ease, ≈94px/s peak at
  centre-crossing, momentarily still at each extreme. The pocket under
  the core travels the full 120px sweep; riding it means matching the
  sway, and the fan edges grazed from beneath are the fastest climb in
  the pattern. Two full sway periods per cycle — the extremes (x=120 /
  x=240, nearest the red fences) are where the pocket is closest to the
  retreat price, so the sway itself periodically raises the stakes.
- **Fence gunship motion:** gunships bob vertically in anti-phase with
  the sway — when the heavy is at an extreme, the near gunship has sunk
  to y=150 and the far one risen to y=95 (4s period, sine, ≈43px/s
  peak). The sinking near guard shortens the red stream's travel to the
  player row exactly when the pocket is nearest that fence: leaving late
  on that side costs more, on a readable rhythm. Gunships never leave
  their x=60 / x=300 lines — the fence geometry is fixed, only its
  tempo breathes.
- **RELEASE 10–12s (heavy rises, fan stops):** red streams stop first at
  t=10.0, fan stops at t=10.3, heavy rises H1 → **(180, 140)** over
  1.7s ease-in-out, sway amplitude decaying ±60→0 as it climbs so it
  re-centres. Gunships peel outward and up, exiting side edges by
  t=12. The chamber opens in order — fence down, fan off, heavy gone —
  so the exit the player was priced for becomes free exactly once per
  cycle. If the heavy survives it re-descends and the cycle repeats
  (sway starting toward the opposite side); boss clock caps total cycles.

### Banking
The heavy's bank *is* the pocket's telegraph: roll builds as it leaves an
extreme, peaks (~14°) at centre-crossing where sway speed is highest, and
unwinds into the next extreme — bank direction always shows where the
pocket is travelling and how fast. Descent carries a nose-down pitch that
levels at H1; the release rise pitches nose-up. Gunships bank inward
toward the chamber while anchored (leaning on the fence), level on exit.
Escorts bank into their peel. Deliberate, readable, no wiggle — at sway
extremes the heavy is briefly, genuinely still, and that stillness is the
player's cue to cross or cash.

### Parts, death & exit
- Fence gunships are destructible. Killing one drops its red stream for
  the rest of the cycle — a bought exit on that side, paid for in time
  spent shooting sideways instead of riding the pocket. No replacement
  mid-cycle; both return only on a fresh cycle.
- Heavy death: fan stops, hull breaks up in place at its sway position;
  surviving gunships cease fire and peel out immediately (the fence has
  nothing left to guard). Standing pink stays grazeable through the
  death. Shake per settled rules (mid/end-boss death only — if this
  heavy is placed as a stage heavy rather than a mid-boss, no shake).
- Clock-out: same release choreography, but the heavy continues rising
  (180, 140) → (180, −90) and does not return; gunships exit as scripted.

### Pressure intent
Proximity pressure with a priced door. The heavy's descent and sway make
the rich seat a moving address directly under the guns; the fence
gunships make leaving that seat late a red-priced decision, worst at the
sway extremes; the ordered release (fence, fan, heavy) is the one free
exit per cycle. Stillness is punished by the pocket simply leaving —
camp one column and the tithe walks away from you, then the fan edge
arrives.

### Placement notation
```
PLACE point_blank_tithe(cycle=12s)
  ROSTER heavy x1, fence gunships x2 (red streams x=60/300), escort popcorn x4 entry
  ENTRY  heavy (180,-90)->H0(180,150) by t=0; escorts peel exit by 1.5
         gunships (-40,120)->F_L(60,120), (400,120)->F_R(300,120), red from t=1.0
  COMMIT 0-2.5 heavy y150->230 ease-in-out; fan starts t=1.2 (y~190)
  TITHE  2.5-10 sway (120..240,230) +-60 period4s sine, peak ~94px/s
         gunships bob y95..150 anti-phase, x fixed 60/300
  RELEASE 10.0 red stops, 10.3 fan stops, heavy rises ->(180,140) sway decays
         gunships peel exit sides by 12
  RULE   gunship death = its red stream down rest of cycle; no mid-cycle replace
```

### Diagram (tithe chamber at sway centre)
```
  x=0     60        180        300     360
   |    [F_L]      ( core )     [F_R]     |  gunships y~120, heavy y=230
   |      | red   \  fan 11 pink /  |     |  fan +-40deg speed 150
   |      |        \   |   /        |     |
   |      |         [pocket]        |     |  rich seat under core,
   |      v        graze edges      v     |  travels x=120..240
   |      |                         |     |  red fences price retreat
   |                 ^ player y~550       |
```

### Tier-variant placement changes
- **GRAFT T4:** as written above.
- **Mk.II T5:** commit deepens to H1 (180, 250) and sway widens to ±75
  (x=105..255) on a 3.4s period — pocket travels further, faster, and
  nearer both fences at the extremes; gunship bob deepens to y=85..165
  so the near fence sinks lower at the worst moment; release rise starts
  from the deeper line, lengthening the free-exit climb. Fan/red numbers
  follow the notation's tier step; the ordered release stays.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
