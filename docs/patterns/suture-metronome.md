# PAT-001 — Suture Metronome

- **Role:** rival / heavy boss phase
- **Tier(s): Teaching T2 · GRAFT T4 · Mk.II T5**
- **Stage home:** Teaching = stage 1 boss / stage 2 intro · GRAFT = stage 3–4 boss phase · Mk.II = stage 4–5 rival return / end-boss phase
- **Status:** catalogued (Pat approved the pilot 2026-12-31; not yet in game, not flight-approved)
- **Tags:** sweep, fan, pink-ride, red-fence, throw-escape, metronome, duel

## Tier rating (sub-scores, per README tier table)

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ~62/s (T2) | 118px/s (T2) | wide, slow beat (T2) | 1.6s half-period (T1–2) | edge fence 40% of streams, low speed (T2) | optional (T2) | learn the beat (T2) | **T2** |
| GRAFT | ~87/s, 180–260 on screen (T4) | 145–181px/s (T4) | 40–55px narrowing (T4) | 1.2s beat, 0.6–0.8s corrections (T4) | 40% edge + PRICE centre-red (T4) | rich seat dangerous (T4) | assumes fluency (T4) | **T4** |
| Mk.II | ~118/s (T5) | 175px/s+ (T5) | 28–40px tracked (T5) | 0.95s beat (T5) | red inside ride in PRICE (T5) | full-shell dare (T5) | none (T5) | **T5** |

Why not T3 for GRAFT: lanes are continuous with a moving pocket — no gap
to rest in — and PRICE puts red inside the ride. Why not T6 for Mk.II:
the beat stays readable and RELEASE is an authored escape; T6 is reserved
for position-locked/memorised finale precision.

---

**Pilot question:** can Muse watch a great shmup encounter, extract its geometry, and translate it into GRAFT's pink/red system as a map + playable tool?

**Chosen source shape:** *Battle Garegga*'s Black Heart / vulcan trap — a rival-like boss whose signature is a duo of five-way bullet streams fanning back and forth, demanding a strict position and a right-left-right-left timed maneuver.

Sources consulted (design commentary, not frame-accurate reverse engineering):
- Dan Boland, "Black Heart" — duel quality, mixed attack box, vulcan trap as strict position + timed maneuver: https://danboland.net/2021/07/20/black-heart.html
- TV Tropes summary of the dual five-way sweeping streams and no-parts/full-force fight: https://TVTropes.org/pmwiki/pmwiki.php/ThatOneBoss/ShootEmUps

**Honest limit:** this is an abstraction from footage knowledge + written analysis, not measured PCB timings. Angles/speeds below are GRAFT-native design values for a test, not claims about Garegga's code. Pat's flight is the feel verdict.

## Why this one for GRAFT

1. **Duel, not wall.** A rival craft that goes offensive fits a future GRAFT rival/heavy better than a static turret.
2. **Metronome readability.** Two fans sweeping in phase create a moving safe pocket the player can *hear* — right, left, right, left.
3. **Pink/red transform it.** In the source every stream is hostile. In GRAFT the middle streams become food you ride and the edge streams become the fence that prices greed — same silhouette, opposite incentives. That is Pat's point: the system changes the pattern's job.

## Abstract geometry extracted

| Element | Shape |
|---|---|
| Emitters | 2 cannons, symmetric about centre |
| Streams | 5 per cannon, fixed fan spacing |
| Sweep | Both fans swivel together, periodic, fast |
| Safe pocket | Between/inside the fans; moves side to side on the sweep period |
| Pressure | Density is modest; precision demand is high because lanes are continuous |
| Breath/squeeze | Pocket widens at sweep extremes, narrows crossing centre |
| Failure mode | Wrong starting position fouls the whole timed maneuver |

## GRAFT translation — "Suture Metronome"

Playfield 360×640. Boss core at (180,104), cannons at (125,118) and (235,118) — 110px apart, ±55px from centre.

### Notation (Claude-buildable)

```
PATTERN suture_metronome(cycle=12s, loop)
  EMITTERS  L(125,118) R(235,118)
  FAN       5 streams/cannon, spacing 14°, base aim straight down
            + outward cant 4° (L −4°, R +4°)
  SWEEP     angle = A · sin(2π t / P), both cannons in phase
  STREAMS   i=-2..+2 per cannon
            |i|=2  → RED dart   (fence, 1.18× speed)
            |i|≤1  → PINK seed  (ride/graze/graft)
  PHASES
    0–4s   BREATH   A=18° P=2.4s speed 145px/s, emit every 0.115s
    4–8s   SQUEEZE  speed ×1.25, same sweep — pocket narrows faster
    8–10s  PRICE    i=0 stream turns RED (centre thread), speed ×1.10
    10–12s RELEASE  speed ×0.75, fans open — authored throw window
  RULES (existing GRAFT, no new mechanic)
    pink graze → plate graft; full shell graze climbs toward ×12
    red graze  → climb down one whole number past ×6 (test preset), plate crack
    any core contact → death (pink included)
    throw (≥6 plates) → clears pocket, escape; tap-throw never surges
```

### Numbers at a glance (GRAFT difficulty)

- Emission: 10 bullets / 0.115s ≈ **87 bullets/s**; typical on-screen ≈ 180–260 in the fan region.
- Pink speed 145px/s (181 squeeze, 109 release); red edge 171px/s (214 squeeze).
- Sweep ±18°, period 2.4s → pocket crosses centre every 1.2s: the right-left beat.
- Lane spacing at player row (y≈545, ~427px below cannons): 14° ≈ **104px** between stream centrelines before sweep; graze annulus is generous, core lane is not.
- Red share: 4 of 10 streams = 40% of bullets but only at fan edges — placement prices the outside, centre stays rideable until PRICE.

### Difficulty variants

| Variant | Emit | Speed | Sweep | Period | Use |
|---|---:|---:|---:|---:|---|
| Teaching | 0.160s | 118px/s | ±14° | 3.2s | First sighting, learn the beat |
| GRAFT | 0.115s | 145px/s | ±18° | 2.4s | Standard test |
| Mk.II pressure | 0.085s | 175px/s | ±22° | 1.9s | Return/rival escalation |

### What to feel for (Pat flight, when built)

1. Does riding the pink middle feel like *food*, or just dodging with extra steps?
2. Does the red fence make the outside feel priced rather than forbidden?
3. In PRICE, do you throw to escape the centre thread — or tank/graze through it?
4. Is the 1.2s beat readable without counting?

### Risks / watch items

- **Camping centre:** if PRICE is too weak, centre-bottom becomes home. PRICE centre-red + boss-clock anti-stall are the counters; do not add density first.
- **HOLLOW siphon:** must not climb without grazing in the pink river (known bug class).
- **SHEAR stack:** short-range blade + throw clear may trivialise SQUEEZE; test SHEAR specifically.
- **Readability:** pink seeds are the brightest objects; red darts smaller/faster punctuation. Freeze-frame check before tuning numbers.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. This is placement for
the existing pattern only: no escorts, no new attacks, and the fan
geometry, speeds, and phase timings above are unchanged. Family
assignment is placeholder — the rival body is a **gunship/heavy-class
boss hull** until Pat assigns a named enemy; its two cannons are boss
parts, not independent enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Rival hull (gunship/heavy placeholder) | Boss core, carries both fans, owns the metronome | 1 |
| Left / right cannon parts | Attached emitters at hull offset (−55,+14) / (+55,+14); not separately targetable in this entry | 2 |
| Popcorn diver/loop/sweep, pod, lancer, carrier | **None.** Adding escorts would change the density and the duel; the body alone is the placement pressure | 0 |

### Spawn, formation geometry, and anchors

- **Entry (before t=0):** hull spawns at (180,−76), nose down, cannons
  folded to offsets (±34,+10). It descends on the centre line to the
  home anchor **(180,104)** over 1.4s — peak ≈150px/s, ease-out cubic,
  arriving at rest; cannons unfold to (±55,+14) during the last 0.5s,
  so the first fan leaves from exactly (125,118) / (235,118) as
  notated. No fire during entry; the 12s cycle starts on arrival.
- **Formation:** a rigid triangle — core (180,104), cannons 110px apart
  at y=118. The hull never rotates its aim; only the fans swivel (the
  ±18° sweep above). Cannon offsets never change after entry, so lane
  spacing at the player row stays as calculated.
- **Home anchor:** (180,104). All phase movement below is a slow
  vertical advance/retreat on x=180; the hull deliberately never
  sidesteps, because a lateral shift would move the pocket off the
  beat the player is learning to hear.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Hull movement | Speed / easing | Why |
|---|---|---|---|
| BREATH 0–4s | Holds (180,104). Banking only (below) | 0px/s | Stable reference while the beat is learned |
| SQUEEZE 4–8s | Advances (180,104) → (180,122) during 4.0–5.0s, then holds | 18px over 1.0s, ease-in-out, peak ≈27px/s | Shortens bullet travel ≈4% and looms; the squeeze is felt in the body, not only bullet speed |
| PRICE 8–10s | Retreats (180,122) → (180,112) during 8.0–8.8s, then holds | 10px over 0.8s, ease-in-out, peak ≈19px/s | Gives back a little range exactly when the centre thread turns red — the price is the thread, not stolen reaction time |
| RELEASE 10–12s | Rises (180,112) → (180,92) during 10.0–11.0s; returns (180,92) → (180,104) during 11.2–12.0s | 20px then 12px, ease-in-out, peak ≈30px/s | The body visibly opens the throw window, then re-seats for the next loop without a jump cut |

Movement is confined to the first second of each phase so the hull is
always at rest while the pocket crosses centre — repositioning never
fouls a timed maneuver mid-beat.

### Banking

- Hull roll follows the fan sweep, not travel (travel is near-zero):
  roll = 6° · sin(2πt/P), in phase with the sweep angle, so the hull
  leans into whichever way the fans are currently throwing the pocket.
  The lean is a readable metronome cue, deliberate and smooth — no
  wiggle, no secondary oscillation.
- Cannon parts counter-roll by half the hull roll (−3° max) so their
  muzzles stay visually level while the hull leans; the fan origin
  points do not move.
- During entry the hull is unbanked (0°) and settles into the roll as
  the first sweep begins; during RELEASE the roll amplitude eases to
  3° (calmer body = readable breath), restoring to 6° on loop reset.

### Carrier / parts movement

No carrier. The cannon parts are rigidly attached: they translate with
the hull anchor, counter-roll as above, and recoil 3px up-screen
(−y) over 0.06s on each emission tick, recovering over 0.09s — a
mechanical pulse on the 0.115s emit beat, never enough to shift a
lane. If a future variant makes cannons destructible, that is a new
design decision for Pat, not assumed here.

### Exit / despawn / death

- **Phase end (not killed):** fans stop, cannons fold to (±34,+10),
  hull rises from its current anchor to (180,−76) over 1.6s ease-in
  (peak ≈160px/s), roll easing to 0°. It exits through the top edge;
  it never crosses the player band.
- **Death:** cannons detach first and fall outward-down — left part
  toward (60,300), right toward (300,300), 140px/s initial, gravity
  curve, tumbling slowly (≤90°/s) — while the core holds anchor for
  the boss-death shake/slomo beat, then drops straight down at
  90px/s accelerating, despawning below y=680. Debris stays out of
  the pocket lanes so the kill reads clean.

### Player pressure intent

- **Denies:** the top-centre band (y<170) — the hull body plus red
  edge fences make point-blank centre a priced seat, and SQUEEZE's
  advance shrinks even that. The far left/right at player row are
  fenced by the red edge streams.
- **Invites:** the moving pocket at y≈500–580, riding the pink middle
  streams side to side on the 1.2s beat. RELEASE's retreat invites
  stepping up-screen to throw. Stillness is punished by the sweep
  itself: the pocket leaves a parked player inside a lane.

### Placement notation (Claude-buildable)

```
PLACE   suture_metronome
  SPAWN rival_hull at (180,-76) t=-1.4s   # placeholder gunship/heavy
  PART  cannon_L offset (-55,+14)  cannon_R offset (+55,+14)  # rigid
  MOVE  rival_hull -> (180,104) dur=1.4 ease=out_cubic        # entry, no fire
  MOVE  rival_hull hold (180,104)        t=0..4    # BREATH
  MOVE  rival_hull -> (180,122) dur=1.0 ease=in_out t=4.0   # SQUEEZE advance
  MOVE  rival_hull -> (180,112) dur=0.8 ease=in_out t=8.0   # PRICE retreat
  MOVE  rival_hull -> (180,92)  dur=1.0 ease=in_out t=10.0  # RELEASE rise
  MOVE  rival_hull -> (180,104) dur=0.8 ease=in_out t=11.2  # loop reset
  BANK  hull roll = 6deg*sin(2pi*t/P) in phase with SWEEP; 3deg in RELEASE
  BANK  cannons counter-roll -0.5*hull_roll; recoil 3px/-y per emit tick
  EXIT  fold cannons, rise -> (180,-76) dur=1.6 ease=in     # phase end
  DEATH cannons detach fall to (60,300)/(300,300); core drops +y 90px/s
```

### ASCII placement diagram (home anchor, BREATH)

```
y=0    ┌────────────────────────────────┐
       │            ╲  RIVAL  ╱         │
y=104  │           [== CORE ==]         │  core (180,104)
y=118  │        (125,118)  (235,118)    │  cannons ±55px
       │          \  pink  /            │  fans sweep ±18° in phase
       │        red \ ||| / red         │  red = edge fence only
       │             \|||/              │
y=400  │          pocket ⇄ pocket       │  pocket crosses centre /1.2s
       │                                │
y=545  │     ←—— ride the pink ——→      │  player row, lane ≈104px
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change (bullet numbers per variants table above) |
|---|---|
| Teaching T2 | Entry slower (2.0s, peak ≈105px/s); home anchor higher at (180,92); SQUEEZE advance halved to 8px (→y=100); RELEASE rise 24px; roll 4°. More air between hull and player while the beat is learned |
| GRAFT T4 | As written above |
| Mk.II T5 | Home anchor lower at (180,116); SQUEEZE advance 28px (→y=144); RELEASE rise only 12px and reset is faster (0.5s), so the throw window is bodily tighter; roll 8°. Still no lateral movement and no escorts — pressure comes from proximity, never from breaking the beat |

## Simulator

`suture-metronome-simulator.html` — left canvas abstract all-hostile shape, right canvas playable GRAFT translation (move WASD/arrows/drag, Space throw, three difficulties). Static design tool only; not Godot code, not a balance verdict.
