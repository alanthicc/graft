# PAT-021 — Carrier Convoy

- **Role:** stage wave / carrier-cancel + supply breath
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 2 early (T2) → stage 2–3 wave (T3)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, carrier, convoy, escorts, cancel, supply, breath, parts

## Inspiration & honest limit
*Batsugun* stage 4 boss Jupiter — one huge orbital ship occupying many
screens, fought part by part (spires, laser turrets, part-order routes)
and famously milkable when destroyed turrets are replaced — adapted
here as a **wave, not a boss**: a travelling carrier place that crosses
the field once, with the milking explicitly capped (turrets never
respawn). Abstracted, not measured: sources establish identity, scale
and part-order play, not timings; route, escorts and numbers are
GRAFT-native. Classics are foundation, not template; the cancel/supply
breath is GRAFT's job for the shape. Pat's flight is the feel verdict.
Sources: https://shmups.com/reviews/batsugunv2/index.html ·
https://tvtropes.org/pmwiki/pmwiki.php/VideoGame/Batsugun ·
https://retroplayergame.com/en/guides/batsugun-arcade-walkthrough

## Why it earns its place
A place, not a pattern: the convoy gives the stage a travelling
landmark the player routes around, strips part by part, and finally
cashes in for a field-clearing breath. It teaches kill order and
delayed gratification — kill the carrier early for safety, or strip it
for score and take the breath late.

## Abstract geometry
A long carrier crosses the upper field left→right with two turret parts
and a red fence turret along its hull, flanked by escort popcorn fore
and aft. Turrets lay sparse pink fans; the stern turret fences the
trailing lane red. Mid-crossing a supply pod escort crosses lower.
Carrier death cancels pink in radius and releases the supply breath;
unkilled, it exits and the breath is simply lost. Pocket is below/ahead
of the hull; squeeze is the escort pincer at centre; breath is authored
twice (supply pod, then cancel).

## GRAFT translation
Pink is the harvest: turret fans are slow, wide and grazeable, and
riding alongside the hull brushing fan edges grafts plates and, at full
shell, climbs toward ×12 — the convoy pays you for escorting it. Red is
the stern fence: one red stream guards the trailing lane where a player
would sit and farm the hull safely, cracking a plate and (test preset)
knocking the climb down one whole number past ×6. Cancel is the cash-in:
carrier death cancels pink within radius 160 — **red survives the
cancel**, so the fence price cannot be erased — and drops the existing
supply pod (gold pickup) as the breath. Throw is the early cash-in /
escape: throw into the carrier to force the cancel before the pincer
closes, at score cost, or clear pink locally to slip the escort lane.
Existing rules only: pink graze grafts/climbs at full shell toward ×12,
red cracks a plate and (test preset) knocks climb down one whole number
past ×6, core contact lethal, throw clears pink locally and is the
escape, carrier cancel and supply pod as already in the library/game
vocabulary. No new mechanic without Pat's word; no turret respawn, no
milking system.

## Notation (Claude-buildable, 360×640)
```
PATTERN carrier_convoy(cycle=26s)
  CARRIER crosses L->R y=150 speed 34 (T2)/42 (T3), hull ~220x64
  TURRETS bow+mid: pink fan 5-way +-36deg every 2.8s speed 105/125
          stern: red stream 1 shot/1.1s speed 115/135 down-trailing lane
  ESCORTS 4 popcorn fore/aft station-keep; aimed pink 1/1.6s speed 110/130
  PINCER  t=13 escorts swing to (70,300)/(290,300) for 4s, then rejoin
  SUPPLY  pod escort crosses y=330 t=10..16; carrier death drops supply pod
  CANCEL  carrier death cancels pink radius 160; red survives
  BREATH  supply crossing + cancel; exit leaves field empty >=1.5s
  RULES   existing GRAFT rules only; turrets never respawn
```

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Family assignments
are placeholders until Pat assigns named enemies. The carrier is a wave
heavy, not a boss: no health-bar ceremony, no phase change, one pass.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Carrier (carrier/heavy placeholder) | Travelling place; hull body denies upper field; death = cancel + supply | 1 |
| Bow + mid turrets (heavy parts) | Pink fan emitters; strip for score/safety, kill-order choice | 2 |
| Stern turret (heavy part) | Red fence on the trailing farm lane | 1 |
| Escort popcorn (sweep placeholder) | Fore/aft guards; pincer at centre; aimed pink | 4 |
| Supply pod (existing supplyPod) | Mid-wave breath crossing; second pod from carrier death | 1 + 1 |
| Lancer, gunship, boss parts | **None.** Red has one source (stern); aimed pressure is escorts only | 0 |

### Spawn, formation geometry, and paths

**Carrier route.** Spawns t=0 at (−150,150), bow first, entering on a
chevron telegraph at the left edge from t=−0.6. It crosses at constant
34px/s on y=150 (T2): bow reaches x=180 at ≈t=9.7, hull centre (180,150)
at ≈t=13, stern clears the right edge (x=510) at ≈t=22.7 if unkilled.
No vertical movement except a slow ±6px heave (period 8s) so the hull
feels massive, not parked. Turret parts ride fixed hull offsets: bow
(+78,−6), mid (0,−14), stern (−84,−6) relative to hull centre. The
hull band y≈118–182 denies the top field for the whole crossing — the
pocket moves because the place moves.

**Escorts.** Two fore escorts station-keep at hull offsets (+132,+52)
and (+104,+84); two aft at (−132,+52) and (−104,+84), each with ±8px
sine sway (period 3.2s, phase-offset). They enter with the carrier
(off-screen left, arriving in view staggered by offset) and hold
formation through the crossing. Aimed pink only while on-screen and
y<300.

**Pincer (squeeze).** At t=13, as hull centre crosses x=180, the fore
pair swings down-right to (290,300) and the aft pair down-left to
(70,300) over 1.6s ease-in-out (peak ≈170px/s), hold 4s firing aimed
pink, then climb back to formation offsets over 1.6s. The pincer
closes the lower corners briefly and pushes the player centre, under
the hull — exactly where the cancel breath will be richest, and where
the stern red stream's trailing lane must be respected.

**Supply crossing (first breath).** A supply pod escort enters t=10 at
(−24,330), crosses to (384,330) at 68px/s, exiting ≈t=16. It does not
fire. Its lane sits just below the pincer anchors, so collecting it is
a deliberate dip through the squeeze — or a reason to throw-clear pink
and take it.

### Banking

- Carrier rolls a constant 3° toward travel, heave-synced ±1° — heavy,
  deliberate, unbothered; it never banks to aim.
- Turrets yaw to their fan centre; the stern turret yaws slowly across
  its trailing lane (±14°, period 4.4s) so the red fence sweeps and its
  bank follows the sweep — readable, never wiggle.
- Escorts bank 16° into the pincer swing, 8° in station-keep sway,
  easing between; fore/aft pairs bank in opposite signs during the
  pincer so the closing shape reads at a glance.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–6s arrival | Bow + fore escorts enter; bow turret fans begin. Player chooses: strip bow early or ride alongside grazing |
| 6–13s alongside | Full hull on screen, all turrets live, stern red fences the trailing lane. Rich seat alongside/below hull; supply pod enters t=10 |
| 13–17.6s pincer | Escorts swing to (70,300)/(290,300), corners denied, player pushed centre under hull; supply pod crosses through the squeeze |
| 17.6–22.7s cash-in or farewell | Escorts rejoin; stern exits right last. Kill carrier now for cancel+supply under remaining pink, or let it leave and keep the climb |
| 22.7–26s release | Field empties; authored breath ≥1.5s before next wave telegraph |

### Carrier / parts movement

Turret parts are fixed to hull offsets and die independently; a dead
turret leaves a scorched socket that never respawns (anti-milking cap)
and does not change carrier speed or route. If both pink turrets die,
the carrier is a red-fenced hull with escorts — still worth the cancel,
no longer worth farming. Escorts do not re-form if killed; the pincer
runs with whoever survives, and with zero escorts the squeeze simply
does not happen (kill order rewarded). Carrier death at any point:
cancel fires radius 160 (red survives), supply pod drops from hull
centre and drifts down at 55px/s, hull breaks into bow/stern halves
drifting apart along travel axis at 36px/s while sinking 52px/s,
despawning off-side or below y=680; surviving turrets die with the
hull, escorts break off and exit nearest side without firing.

### Exit / despawn / death

- **Carrier unkilled:** exits right by t≈22.7, escorts with it; no
  cancel, no pod, no penalty beyond the lost breath and score.
- **Escort death:** burst in place, formation gap persists, pincer
  weakens. **Supply pod ignored:** exits right t≈16, gone.
- **Ignored entirely:** convoy crosses and leaves; stern red and escort
  aimed pink still price a bottom-centre camp for 20s — ignoring is a
  route, not a nap. No anti-stall timer; the pass is the clock.

### Player pressure intent

- **Denies:** upper field (hull band y≈118–182) for the crossing, the
  trailing farm lane (stern red), lower corners during the pincer.
- **Invites:** riding alongside below the hull (y≈240–380) grazing fan
  edges, dipping for the supply pod, and stepping centre under the
  hull for the cancel. Safe seat: lower centre ahead of the bow,
  moving with it. Rich seat: trailing-below the mid turret, inside the
  fans, one step from the red lane. Anti-camp: the place moves — a
  fixed seat is first rich, then fenced, then empty.

### Placement notation (Claude-buildable)

```
PLACE   carrier_convoy
  SPAWN carrier at (-150,150) t=0 chevron=-0.6; MOVE ->(510,150)
        speed=34 const, heave y=150+6*sin(2pi*t/8)
  PARTS bow(+78,-6) mid(0,-14) stern(-84,-6) rel hull centre, no respawn
  SPAWN escorts x4 offsets (+132,52)(+104,84)(-132,52)(-104,84)
        sway +-8px period=3.2 phase-offset
  PHASE pincer t=13: fore pair ->(290,300), aft pair ->(70,300)
        dur=1.6 ease=in-out, hold 4s, return dur=1.6
  SPAWN supply_pod at (-24,330) t=10; MOVE ->(384,330) speed=68
  BANK  carrier 3deg toward travel; stern yaw +-14deg period=4.4;
        escorts 16deg pincer / 8deg station-keep
  DEATH carrier -> cancel pink r=160 (red survives), supply pod drop
        drift 55 down, hull halves drift+sink, escorts exit sides
  EXIT  unkilled stern clears x=510 t~=22.7; breath to t=26
```

### ASCII placement diagram (pincer, t≈15)

```
y=0    ┌────────────────────────────────┐
y=118  │   ═══════ CARRIER HULL ═══>    │  bow/mid pink fans, stern red
y=182  │  red lane ↙   fans ◡ ◡         │  trailing lane fenced
y=300  │ [escort]          [escort]     │  pincer holds corners 13-17.6s
y=330  │ - - - supply pod - - ->        │  breath crossing through squeeze
y=420  │        rich seat / cancel      │  centre under hull
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change |
|---|---|
| Teaching T2 | As written: 34px/s crossing, hull y=150, pincer anchors y=300, supply lane y=330 |
| GRAFT T3 | Carrier faster and lower: 42px/s on y=168 (hull band y≈136–200, fans reach the ride line sooner); pincer anchors step in/down to (84,326)/(276,326) and hold 5s; supply lane y=356, crossing during pincer peak; escorts gain a fifth member at (0,+96) under mid turret. The place crowds the player before density rises |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule).

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ≤24/s, ≤80 on screen | pink 105–110, red 115 | 90–120px below/ahead of hull | 1.0–1.5s | stern stream, fence only | ride-along climb optional | kill order + cancel breath | **T2** |
| GRAFT | ≤40/s, ≤120 on screen | pink 125–130, red 135 | 60–80px, moves with hull/pincer | 0.8–1.0s | stern stream prices farm lane | rich seat beside red lane | no new rule; first combination | **T3** |

## Variants

| Variant | Carrier | Turret fans | Stern red | Pincer | Cancel |
|---|---|---|---|---|---|
| Teaching T2 | 34px/s, y=150 | 5-way/2.8s @105 | 1/1.1s @115 | y=300, hold 4s | r=160, red survives |
| GRAFT T3 | 42px/s, y=168 | 5-way/2.4s @125 | 1/0.9s @135 | y=326, hold 5s, +1 escort | r=160, red survives |

## Stage placement

T2 stage 2 early as the first carrier-cancel lesson (after aimed
reading, e.g. PAT-020); T3 stage 2–3 as a mid-stage breath wave before
a boss or heavy, never as a boss substitute. First sighting T2; the
convoy's long pass needs stage room — do not stack another wave over
the pincer.

## What to feel for (Pat flight)
1. Does the convoy feel like a place you travel with, or a big target you wait out?
2. Is the strip-vs-cash-in choice real — do you ever kill it early on purpose?
3. Does the cancel + supply breath land as a reward, and is red surviving it readable rather than unfair?

## Risks / watch items
- Milking: turrets must never respawn and escorts must not be farmable
  for climb without grazing; if riding alongside climbs for free,
  HOLLOW siphon check first, then narrow the fans.
- Tankable red: stern stream must bite at full shell (plate crack +
  test climb knock) or the farm lane is free and greed column lies.
- Cancel erasing price: red survives cancel — verify in build; if red
  cancels too, the fence and the cash-in timing both collapse.
- Camping: bottom-centre camp priced by escort aimed pink + moving
  hull; bot camping check across the full 26s, not a snapshot.
- SHEAR reach to turret parts from the rich seat; body-collision with
  hull band must be readable (hull edge = danger edge).

## Build checklist
- [ ] Tier matches stage slot; T2 on first sighting, T3 on return; no wave stacked over pincer
- [ ] Pink brightest, red punctuation; stern fence + hull edge freeze-frame check
- [ ] No free camp spot; moving place punishes fixed seats (bot check, full cycle)
- [ ] Red cannot be tanked for free at full shell; red survives cancel (verified)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack/reach tested; turrets never respawn
- [ ] Throw-escape / early cash-in works; supply + cancel breaths authored and empty after exit
- [ ] Placement choreography as notated; entry chevron-telegraphed; exits leave breath empty
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping

## Simulator / proof
Not yet in `pattern-library-simulator.html` — add selectable entry with
carrier/parts/escorts drawn on route and pincer paths before any Godot
build. Static tool ≠ feel verdict; Pat's flight decides.
