# PAT-020 — Sniper's Confessional

- **Role:** stage wave / aimed reading, priority target
- **Tier(s): Teaching T2 · GRAFT T3**
- **Stage home:** stage 1 late / stage 2 early (T2) → stage 2–3 wave (T3)
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** wave, sniper, aimed, escorts, shield, priority, red-fence

## Inspiration & honest limit
The *Raiden* / *Raiden Fighters* "sniper tank" family — an enemy that
appears at the player's vulnerable side and immediately fires an aimed
shot, faster and more prescient as rank rises — read through the shmup
glossary's definitions of aimed shot, sniper, popcorn and herding. What
is extracted is the job (one honest aimed line you must read and step
off, again and again), abstracted, not measured: sources establish
identity and reputation, not timings, and the escort shield, anchors and
numbers below are GRAFT-native. The confessional booth — sniper relocating
between three fixed anchors behind a screen of escorts — is GRAFT's own
staging. Classics are foundation, not template. Pat's flight is the
feel verdict.
Sources: https://tvtropes.org/pmwiki/pmwiki.php/DemonicSpiders/ShootEmUps ·
https://www.sega-16.com/2005/04/sega-scan-unofficial-shmups-glossary/

## Why it earns its place
Aimed-fire literacy with a face on it. One sniper, clearly telegraphed,
fires one line at where you are; escorts make killing it a route, not a
reflex. The player learns herding (stand, let it aim, step off) and
target priority in the same wave.

## Abstract geometry
A sniper anchors top-field behind an arc of escort popcorn that occupies
the firing lane. Every cycle the sniper telegraphs, fires an aimed pink
pair, then a single red aimed shot at the player's position at lock
time. Between cycles it relocates to another of three anchors and the
escorts re-form. Pocket is wherever the last aimed line is not; squeeze
is the relocation crossing, breath is the re-form beat. Failure mode is
standing in the lock, or tunnelling on escorts while the sniper keeps
firing.

## GRAFT translation
Pink is the lesson: the sniper's aimed pink pair is slow enough to step
off and brush for a graft, and at full shell grazing the pair as it
passes climbs toward ×12 — herding pays. Escort pink fans are sparse
filler that makes the rich seat (close, under the sniper, grazing every
pair) busy. Red is the price of greed and of stillness: the third shot
each cycle is red, aimed at lock position, so holding the rich seat
through the whole cycle means eating a plate crack and (test preset) a
climb knock down one whole number past ×6. Throw is the escape when a
relocation crossing herds pink and the red line into the same corner —
it clears pink locally; the red line still has to be stepped off, by
design. Existing rules only: pink graze grafts/climbs at full shell
toward ×12, red cracks a plate and (test preset) knocks climb down one
whole number past ×6, core contact lethal, throw clears pink locally
and is the escape. No new mechanic without Pat's word — the escort
"shield" is enemy bodies occupying the lane, not a shield system.

## Notation (Claude-buildable, 360×640)
```
PATTERN snipers_confessional(cycle=20s)
  SNIPER  anchors (90,120)/(180,104)/(270,120); cycle 4.0s per anchor
  FIRE    telegraph 0.6s -> aimed pink pair speed 125 (T2)/145 (T3),
          0.35s apart, lock at telegraph start
          -> 0.8s later 1 aimed red speed 130/150, lock at fire time-0.3s
  ESCORTS 5 popcorn arc 56px in front of sniper; pink fan 3-way +-18deg
          every 2.4s speed 105/125, only while anchored
  RELOCATE sniper+escorts slide to next anchor 1.2s, no fire while moving
  BREATH  re-form beat 0.8s after each relocation, escorts silent
  RULES   existing GRAFT rules only
```

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down. Family assignments
are placeholders until Pat assigns named enemies.

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Sniper (lancer/heavy placeholder) | Priority target; telegraphed aimed pink pair + red lock shot | 1 |
| Escort popcorn (sweep/diver placeholder) | Shield arc in the firing lane; sparse pink fans; route cost | 5, re-formed per anchor |
| Pod, carrier, gunship, boss parts | **None.** One aimed voice; nothing competes with reading it | 0 |

### Spawn, formation geometry, and paths

**Entry.** Sniper spawns t=0 at (180,−40) and descends to centre anchor
**(180,104)** over 1.0s ease-out (peak ≈170px/s settling), escorts
entering with it in arc offsets (−64,+44), (−32,+56), (0,+60), (+32,+56),
(+64,+44) relative to the sniper — a shallow bowl opening toward the
player, 56–60px in front of the sniper's core. First telegraph at t=1.4,
once the bowl is set: the player sees the whole confessional before it
speaks.

**Anchors and relocation.** Anchor cycle: centre (180,104) → left
(90,120) → right (270,120) → centre, 4.0s firing per anchor, 1.2s
relocation between. Relocation path bows upward (midpoint y=72) so the
formation never dips into the player's band: e.g. (180,104) → (135,72) →
(90,120), ease-in-out, peak ≈150px/s. Escorts hold their bowl offsets
through the move, tightening to 44px radius while travelling, opening
back to 56–60px on arrival. No fire from anyone while moving — the
crossing is a repositioning race for the player, not a bullet phase.

**Escort behaviour at anchor.** Escorts station-keep with a slow
±6px sine sway (period 2.4s, matched to their fan cadence, phase-offset
per fish so the bowl breathes rather than pulses). They do not chase,
dive, or leave the bowl. If an escort dies, the gap stays open for that
anchor — a visible hole in the shield the player can shoot through —
and a replacement slides in from the nearest top corner only during the
next relocation, arriving with the formation. The shield is therefore
per-anchor, never infinite mid-cycle.

**Sniper aim.** The sniper body yaws toward the player's position during
the 0.6s telegraph and locks at telegraph start for the pink pair (the
herd read: where you stood is where it fires); for the red shot it
re-yaws and locks 0.3s before firing (the stillness price: where you
still stand is where red goes). Yaw rate capped ≈90°/s so the turn
itself is readable.

### Banking

- Sniper rolls 8° into each relocation slide, settling to 0° at anchor;
  at anchor it does not roll — stillness is its menace, yaw is its tell.
- Escorts bank 12° toward the bowl's centre while travelling, easing to
  4° at anchor, and dip 5° outward on each fan shot (recoil). Sway is
  positional only; no roll wiggle.
- On the red lock, the sniper rolls a deliberate 10° toward the player
  and holds it through the shot — red has a posture, readable before
  the bullet exists.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| 0–1.4s reveal | Sniper + bowl descend to centre anchor; no fire. Player picks a seat and sees the shield shape |
| 1.4–5.4s centre booth | Two firing cycles (pink pair, red) from (180,104); escorts fan. Herd, step off, graze; or chew the bowl |
| 5.4–6.6s relocate left | Formation slides bowed-up to (90,120), silent; replacement escorts join. Player re-seats right or follows for the rich seat |
| 6.6–10.6s left booth | Cycles from (90,120); aimed lines now cross the field diagonally, pocket is lower-right |
| 10.6–11.8s relocate right | Long crossing (90,120)→(270,120) via (180,64); the squeeze — player must not be caught centre when it anchors |
| 11.8–15.8s right booth | Cycles from (270,120), mirror of left |
| 15.8–20s return + release | Relocate to centre, one final cycle, then sniper retreats up (below); escorts scatter-exit. Breath into next wave |

### Carrier / parts movement

No carrier. The sniper is a single body with no detachable parts;
escorts are independent popcorn holding authored offsets, not attached
parts — killing escorts never moves the sniper, killing the sniper
ends the pattern (below).

### Exit / despawn / death

- **Sniper death:** aimed fire stops immediately, in-flight pink/red
  unchanged; escorts break formation and exit through the nearest side
  at 140px/s, firing no more. The wave ends early — priority rewarded.
- **Sniper survives to t=20:** after the final centre cycle it retreats
  straight up (180,104)→(180,−48) over 1.0s ease-in, escorts peeling
  off left/right. No parting shot; the breath is real.
- **Escort death:** burst in place; gap persists until next relocation
  (above). **Ignored sniper:** it keeps cycling anchors on schedule —
  ignoring is survivable but the red lock keeps pricing the camper's
  seat every 4s; no escalation, no anti-stall timer needed.

### Player pressure intent

- **Denies:** the sniper's current lock line, the lane directly under
  the bowl (escort fans + body collision), and centre field during the
  long rightward relocation.
- **Invites:** herding at mid-field (y≈420–520), stepping off the pink
  pair and grazing it; rich seat is close under the sniper (y≈300–380,
  offset from the bowl) where every pair can be grazed but the red lock
  and escort fans overlap; safe seat is the lower corner opposite the
  current anchor. Anti-camp: the red lock re-aims every cycle — a
  camper is priced on a metronome.

### Placement notation (Claude-buildable)

```
PLACE   snipers_confessional
  SPAWN sniper at (180,-40) t=0; MOVE ->(180,104) dur=1.0 ease=out
  SPAWN escorts x5 offsets (-64,44)(-32,56)(0,60)(32,56)(64,44) rel sniper
  ANCHOR cycle (180,104)->(90,120)->(270,120)->(180,104), 4.0s each
  MOVE  relocate dur=1.2 ease=in-out via bow midpoint y=64..72, no fire
  MOVE  escorts hold bowl offsets, radius 44 travelling / 56-60 anchored,
        sway +-6px period=2.4 phase-offset per fish
  AIM   sniper yaw to player, lock pink at telegraph start,
        lock red at fire-0.3s; yaw rate cap 90deg/s
  BANK  sniper 8deg into slide, 10deg toward player on red lock;
        escorts 12deg travel / 4deg anchored, 5deg fan recoil
  DEATH sniper -> fire stops, escorts exit sides speed=140
  EXIT  t=20 sniper ->(180,-48) dur=1.0 ease=in, escorts peel L/R
```

### ASCII placement diagram (left booth, t≈8)

```
y=0    ┌────────────────────────────────┐
y=104  │        (180,104) centre        │  anchors: L / C / R booths
y=120  │ [S(90,120)]                    │  sniper yaws, locks, fires
y=176  │  ◡ escort bowl ◡               │  5 popcorn, gaps stay open
       │    ╲ pink pair   ╲ red lock    │  herd -> step off -> graze
y=320  │      rich seat                 │  close graze, red-priced
y=480  │              safe pocket       │  opposite corner from anchor
y=545  │           player row           │
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

| Variant | Placement change |
|---|---|
| Teaching T2 | As written: anchors y=104–120, bowl radius 56–60, relocation 1.2s silent, escort fans every 2.4s |
| GRAFT T3 | Anchors step down and out: (76,136)/(180,120)/(284,136) — aimed lines shorten, reaction shrinks; bowl tightens to 48px and gains a sixth escort at (0,+72) closing the centre gap; relocation 0.95s and escorts fan once mid-crossing; sniper cycle 3.4s. Placement closes in before density rises |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule).

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ≤20/s, ≤60 on screen | pink 125, red 130 | 90–120px, opposite corner | 1.0–1.5s (0.6s telegraph + travel) | 1 red/4s, fence on stillness | graze pair optional, safe to ignore | aimed reading + priority | **T2** |
| GRAFT | ≤34/s, ≤90 on screen | pink 145, red 150 | 60–80px, moves each relocation | 0.8–1.0s | 1 red/3.4s, prices rich seat | rich seat is the red seat | no new rule; first combination | **T3** |

## Variants

| Variant | Anchors | Cycle | Pink / red speed | Escorts | Relocation |
|---|---|---|---|---|---|
| Teaching T2 | (90,120)/(180,104)/(270,120) | 4.0s | 125 / 130 | 5, radius 56–60 | 1.2s, silent |
| GRAFT T3 | (76,136)/(180,120)/(284,136) | 3.4s | 145 / 150 | 6, radius 48 | 0.95s, one fan |

## Stage placement

T2 late stage 1 / stage 2 intro, after red has been taught as danger
and before it prices greed elsewhere; T3 as a stage 2–3 standard wave,
ideally before a carrier/breath wave so the priority lesson is fresh.
First sighting always T2 (README rule).

## What to feel for (Pat flight)
1. Is the telegraph → lock → step-off rhythm satisfying, like out-reading someone?
2. Does chewing through the escort bowl feel like a route you chose, or a tax before the real fight?
3. At T3, is the rich seat under the sniper worth the red lock — and can you feel the price before it lands?

## Risks / watch items
- Shield assumption: escort bodies must actually occupy/block the firing
  lane for non-piercing guns; verify per-gun (SEEKER/HOLLOW may bypass
  by identity — acceptable if priced, a bug if free). No new shield
  mechanic is assumed.
- Tankable red: the red lock must bite at full shell via plate crack +
  test climb knock, or the rich seat is free and the greed column lies.
- Camping: opposite-corner camp must still step off pink pairs each
  cycle; bot camping check per anchor.
- HOLLOW siphon must not climb off escort fans without grazing; SHEAR
  must reach the bowl from the rich seat without body-collision deaths.
- Readability: pink pair vs red lock must differ by posture/telegraph,
  not colour alone, at game size in dense frames.

## Build checklist
- [ ] Tier matches stage slot; T2 on first sighting, T3 on return
- [ ] Pink brightest, red punctuation; telegraph/yaw/red-posture freeze-frame check
- [ ] No free camp spot; red lock prices stillness every cycle (bot check)
- [ ] Red cannot be tanked for free at full shell (climb price bites)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack/reach tested; escort-lane blocking verified per gun
- [ ] Throw-escape clears pink, red still stepped off; re-form breaths real
- [ ] Placement choreography as notated; relocation silent at T2; exits leave breath empty
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping

## Simulator / proof
Not yet in `pattern-library-simulator.html` — add selectable entry with
sniper/escorts drawn on anchors and relocation paths before any Godot
build. Static tool ≠ feel verdict; Pat's flight decides.
