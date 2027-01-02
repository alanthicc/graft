# PAT-012 — Queen’s Rosary

- **Role:** finale boss phase
- **Tier(s): GRAFT T5 · Mk.II T6**
- **Stage home:** stage 5 boss / finale
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** finale, boss, orbit, squeeze, pink-ride

## Inspiration & honest limit
Mushihimesama Futari Queen/Spiritual Larsa pod circle (abstracted). Sources establish encounter identity/reputation/broad mechanics, not frame data: geometry and numbers below are GRAFT-native abstractions for a test, not measured timings or a copy. Classics are foundation, not template; pink/red jobs change the pattern's meaning. Pat's flight is the feel verdict.
Sources: https://tvtropes.org/pmwiki/pmwiki.php/YMMV/Mushihimesama · https://www.hardcoregaming101.net/mushihime-sama-futari/amp/

## Why it earns its place
A circle of pods around the queen: beauty and menace in one silhouette, safespot between pods that must be tracked as they move.

## Abstract geometry
Ring of 8 pods orbits boss, each emitting short streams; pocket between two pods migrates. Final phase pods tighten and streams lengthen.

## GRAFT translation
Pod streams pink on outer arc (ride between pods), red from boss core through pocket centre at peak. Throw through pod gap to reset position. T6: pocket <28px, beat memorised.
Existing rules only: pink graze grafts/climbs at full shell toward ×12, red cracks a plate and (test preset) knocks climb down one whole number past ×6, core contact lethal, throw clears pink locally and is the escape. No new mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN queens_rosary(cycle=18s)
  PODS 8 orbit r=105 period 9s, stream 3 pink emit 0.24 speed 160
  CORE red aimed pair every 1.6s speed 185 (T5) / 200 (T6)
  RELEASE pods open r=140 for 3s each cycle
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching/GRAFT | per tier table | per notation | named pocket, moves on beat | authored breath | fence→price by tier | rich seat = dangerous seat at T4+ | one rule at T1–2, none at T5–6 | **T5/T6** |

Rated by hardest sustained demand, not average (README rule). Variants differ by emit interval/speed/red share, never by removing the authored breath.

## What to feel for (Pat flight)
1. Is the pocket trackable, or noise? Does T6 feel fair-hard?
2. Is stillness punished and the breath readable?

## Risks / watch items
Safespot camping between pods: orbit + core red must keep pocket moving. Density readability.

## Enemy placement & movement choreography

Placement only — no new mechanic. Coordinates are 360×640, origin top-left,
x right, y down; player row ≈ y 540–580. The placement *is* the pattern:
a queen holding centre while eight pods orbit her, and the pocket is
wherever two pods are not. Catalogued only; placeholder finale boss, not
Pale Admiral work (Admiral hold stands).

### Roster & roles
| Actor | Placeholder family/part | Role in placement |
|---|---|---|
| Queen hull | boss body (placeholder heavy) | Centre anchor; red aimed pair prices the pocket centre |
| Rosary pods ×8 | pod-family emitter parts (placeholder) | Orbit ring; pink streams, moving walls, migrating pocket |
| Adds | — none | No popcorn; eight orbiting emitters are the whole read |

Pods are phase emitters, not separate HP targets in this pattern — no
part-disable is implied. Killing a pod to make a permanent gap would
delete the pattern; the gap is earned by tracking, or cut by the throw.

### Spawn entry & formation geometry
- t=0.0–2.2s: queen descends (180, −130) → (180, 170), ease-out cubic,
  ~135 px/s average, and settles with a slow sway (below). No fire on entry.
- t=0.8–3.0s: pods unfold from the hull in mirrored pairs (top pair first,
  then sides, then bottom pair), each pair spiralling out over ~1.1s
  ease-in-out to its orbit slot at r=140 (the open/release radius), so
  the ring assembles visibly bead by bead. Streams start only when the
  ring is complete + 0.6s breath — first sighting teaches "circle of
  pods" before it teaches "circle of bullets".
- Settled geometry: 8 pods evenly spaced (45° apart) on a circle around
  the queen. At r=105 the ring spans x 75–285, y 65–275; the bottom two
  pods sweep through y≈245–275, well into the player's upper escape
  space. The pocket is the arc between adjacent pods, migrating with
  the orbit.

### Paths, anchors, orbit maths
- **Orbit:** r=105, period 9s (40°/s), tangential speed ≈ 73 px/s,
  constant — linear angular motion, no easing inside the orbit, so pod
  position is a clock the player can learn. Direction fixed for the
  whole phase (say clockwise); reversing orbit mid-phase would be a new
  read, not a variation, and is not catalogued here.
- **Queen anchor:** (180, 170) with sway x ±16, period 9s, phased
  *against* the orbit so queen and bottom-pod gap never align into a
  static vertical camp; y bob ±7, period 6s. The ring orbits the
  queen's moving centre — the whole rosary travels as one object.
- **Pod orientation:** nose tangent to the orbit (direction of travel),
  banking ~12° into the circle (roll toward centre), constant. Streams
  emit on the outer arc per notation; the pod's body language says
  "moving wall", not "turret".

### Phase repositioning (18s cycle, tied to bullet phases)
| Cycle time | Bullet phase | Ring radius | Queen | Intent |
|---|---|---|---|---|
| 0–3s | release, streams short | opens to r=140 over 1s ease-in-out, holds | rises to y=158 | Breath: wide pocket, reposition freely |
| 3–12s | main orbit, streams full | tightens 140→105 over 2s, holds r=105 | sinks to y=170 | Pocket migrates at orbit speed; track or throw |
| 12–15s | peak, core red through pocket | tightens 105→92 over 1.5s | sinks to y=182, sway ±10 | Smallest pocket, queen closest; greed priced |
| 15–18s | release | opens 92→140 over 1.2s ease-out | rises to y=158 | Authored breath; ring visibly exhales |

- Radius changes are whole-ring (all 8 pods together, same ease), never
  per-pod — the circle stays a circle, so the pocket shrinks evenly and
  stays trackable. Radial speed peaks ~60 px/s during opening, ~26 px/s
  during tightening: closing is slower than opening, always.
- Final phase (low HP): the cycle's peak becomes the home state — ring
  holds r=92, release only opens to r=118, queen holds y=182. Streams
  lengthen per notation; placement stops giving the room back.

### Speeds, easing, banking
Orbit tangential ~73 px/s at r=105 (~64 px/s at r=92, same 40°/s);
entry spiral peaks ~90 px/s ease-in-out; queen sway peaks ~11 px/s.
Banking is constant and deliberate: pods roll 12° into the orbit, queen
banks ≤4° with sway. No per-pod bob, no wiggle — eight moving bodies
must read as one clockwork ring, and any individual jitter would blur
the pocket's edge.

### Exit / death effects
- Phase end (queen survives): on a release opening, pods spiral back
  into the hull in reverse pairs over 1.5s (bottom pair first, so the
  player's space clears first); queen rises to next-phase anchor.
- Boss death: end-boss shake only (house rule); ring loses cohesion —
  pods keep their tangential velocity, drift outward-down ~70 px/s,
  streams stop with the hull, pods break up clear of the player row.
  Slomo only if this is the final boss death. No bullet-cancel beyond
  existing throw rules.

### Pressure intent
The bottom arc of the ring is a moving ceiling that periodically dips
toward the player; the pocket between pods is safe but *travelling*, so
holding still is punished by geometry before bullets arrive. Queen's red
pair prices the pocket centre at peak, pushing the player to ride the
pink near a pod (greed) or throw through the gap to reset (escape).
Radius choreography makes squeeze and breath visible in the silhouette.

### Placement notation
```
PLACE queens_rosary(360x640, origin TL, cycle=18s)
  ENTRY queen (180,-130)->(180,170) 2.2s ease-out; pods unfold in pairs
        0.8-3.0s spiral to r=140 slots; +0.6s breath, streams off
  ORBIT pods x8, 45deg apart, r=105, T=9s (40deg/s, ~73px/s), clockwise, fixed
  QUEEN anchor (180,170) sway x+-16 T=9s anti-phase to gap, y+-7 T=6s
  CYCLE 0-3s r->140 release; 3-12s r->105 main; 12-15s r->92 peak, queen y=182;
        15-18s r->140 release; radius ease whole-ring, close slower than open
  FINAL r home 92, release r=118 only, queen y=182
  BANK pods 12deg into orbit, nose tangent; queen <=4deg; no per-pod bob
  EXIT pods spiral in reverse pairs 1.5s; death: shake, pods drift out-down 70px/s
```

### Diagram (main orbit, r=105, not to scale)
```
  y=0  ┌──────────────────────────────┐
       │          ○  ○  ○             │  top arc y≈65
       │       ○  [QUEEN]  ○          │  queen (180,170)
       │          ○  ○  ○             │  bottom arc y≈275, sweeps ↻
       │       pink streams ↙ ↘       │
       │     · pocket between pods ·  │  migrates with orbit
       │           ▲ player           │  y≈540–580
  y=640└──────────────────────────────┘
        x=0          x=180          x=360
```

### Tier-variant placement changes
- **GRAFT T5:** as above — r=105 home, queen y=170, orbit 9s, release
  r=140 for 3s, peak r=92. Pocket 28–40px, tracked, per tier table.
- **Mk.II T6:** ring home r=92 and peak r=80, queen lower at y=185
  (peak y=195), orbit period 7.5s (48°/s, tangential ~77 px/s at r=92),
  release opens only to r=120 and holds 2s. Bottom pods sweep to y≈280
  at peak, pocket <28px — memorised beat, per tier table. The breath is
  shortened in geography, never deleted; orbit direction and whole-ring
  easing are unchanged so the T5 read still transfers.

## Simulator / proof
`pattern-library-simulator.html` (shared, selectable) — abstract GRAFT translation, move/graze/throw. Static tool ≠ feel verdict.
