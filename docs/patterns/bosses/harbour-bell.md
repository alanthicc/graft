# PAT-014 — Harbour Bell

- **Role:** stage 1 end-boss / first big-core boss / teach core, pink ride, red shown
- **Tier(s): Teaching T1 · GRAFT T2**
- **Stage home:** Teaching = stage 1 boss, first clear · GRAFT = stage 1 boss on return / stage 2 intro mid-boss shape
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, big-core, teach, pink-ride, red-fence, throw-escape, breath, fever-build

## Inspiration & honest limit

Classic first-boss big core, abstracted from two foundation shapes, not
copied from either: *Gradius*'s Big Core — a large warship boss built
around one guarded energy core, barriers in front of the weak point, a
small set of cycling attacks with a tell before each switch — and the
*Raiden*-family first boss grammar of a big slow hull, turrets that add
aimed pressure, and generous lanes a new player can hold while learning
to shoot the obvious target. What was extracted is only that silhouette
of ideas: **one huge readable core, shutters that open and close over
it, attacks that arrive one at a time and announce themselves.**

Honest limit: sources establish encounter identity and broad mechanics,
not frame data. No timings, angles, HP, or layouts below are measured
from any source game; every number is a GRAFT-native design value for a
test. The bell, the harbour, the shutter rhythm, and all pink/red jobs
are GRAFT inventions. Classics are foundation, not template; Pat's
flight is the feel verdict.

Sources consulted:
- Big Core overview (guarded core, barriers, four-laser unison in most
  appearances): https://gradius.fandom.com/wiki/Big_Core
- Hardcore Gaming 101 on *Gradius* (Big Core as recurring boss, core
  guarded by barriers, shoot through to damage it):
  http://hg101.kontek.net/ninjagaiden/../gradius/gradius.htm
- Boss-pattern reading overview (Gradius/Raiden bosses cycle a small
  attack set, phase shifts carry a tell — flash, lull, rotating port):
  https://www.romsget.com/619.html

## Why it earns its place

Stage 1 needs a boss that is a **place**, not an exam: something huge
arrives, tolls, and the player learns the three sentences the whole game
is written in — *shoot the core when it opens, ride the pink, do not
touch the red* — in that order, one per phase, with air between them.
PAT-004 Staggered Confession teaches parts; Harbour Bell teaches the
core itself, and it is deliberately the easiest boss in the library:
its Teaching variant is the only T1 boss entry, because a first boss
that can kill a first player for not yet knowing the rules has failed
before it starts.

## Abstract geometry

- **Emitters:** one central core (the bell mouth), two shutter plates
  that cover/uncover it, two flank turrets. Nothing else ever shoots.
- **Streams:** slow aimed pink singles from the core; a wide, sparse
  pink fan when the bell swings; two straight red fence columns from
  the flank turrets, shown late and never aimed.
- **Safe pocket:** the whole lower field. The pocket is ≥120px wide in
  Teaching, 80–120px in GRAFT, and it moves only because the hull
  sways — slowly enough to walk with.
- **Breath/squeeze:** the bell tolls on a fixed period — shutters open
  (breath: core exposed, pink food), shutters close (squeeze is only
  ever "wait and reposition", never a wall of fire). The squeeze is
  temporal, not spatial: that is what makes it T1/T2.
- **Failure mode:** standing still in the aimed line, or chasing the
  core point-blank into the fan's origin. Both are taught by one slow
  bullet at a time, not punished by density.

## GRAFT translation

- **Pink = the toll.** Every core shot is pink. Brushing the slow aimed
  singles grafts plates; riding the swing fan at full shell is the
  first safe place in the game to feel the graze climb past ×6 toward
  ×12. The boss *feeds* the player who stays near the centre lane —
  the rich seat and the safe seat are the same seat, on purpose, once.
- **Red = shown, then fenced, never priced.** Teaching: red appears in
  the last phase only, as two straight columns at the field edges —
  red is *shown* (0–10% share) so its colour and crack-a-plate rule
  register, but it guards nothing the player needs. GRAFT: the columns
  step inward and become a fence (10–25%) pricing the far corners,
  still never crossing the ride.
- **Throw-escape:** authored but never required. Each shutter-close is
  a RELEASE beat: fire stops for 2.0s, the hull rises, and a player who
  has built ≥6 plates can throw into the exposed core for the big
  payoff — or simply hold and keep climbing. The throw is taught as
  *offence with an escape inside it*, not as a panic button the boss
  forces.
- **Fever job:** build. Harbour Bell is where a first player reaches a
  full shell and ×6 Fever for the first time against a boss, then
  discovers the full-shell graze climb in the fan. It must never strip
  that shell unfairly: no red inside the ride, no aimed red, ever.
- **Existing rules only:** pink graze grafts a plate; at full shell,
  grazing climbs the multiplier toward ×12 and everything pays the
  number on screen; red cracks a plate off and (test preset) knocks
  the climb down one whole number past ×6; any core contact is lethal,
  pink included; throw clears pink locally and is the escape; boss
  clock runs as anti-stall. No new mechanic without Pat's word. Gold
  is pickups only — the bell is bronze/naval grey, amber is enemy glow
  at the core, flesh is wine, never orange. No ribs.

## Encounter structure (full fight)

HP is expressed as core-open damage windows, not raw numbers, so Claude
can tune against current gun DPS: the fight is **four tolls**. Each
phase ends on a damage threshold or its timer, whichever first; a
skilled player shortens phases, a new player is never trapped in one.

| Phase | Name | Duration | What happens | Lesson |
|---|---|---|---|---|
| 0 | Arrival | 2.6s | Hull descends, shutters closed, no fire. Bell tolls once (visual/audio tell), shutters crack open | "That is the target" |
| 1 | First Toll | ≤14s | Shutters open. Core fires single aimed pink every 1.4s (Teaching) / 1.1s (GRAFT) at 95/115px/s. Core vulnerable | Shoot the core; sidestep the slow pink; graze it if brave |
| — | Breath | 2.0s | Shutters close, all fire stops, hull rises 16px. Throw window | Release beat; reposition free |
| 2 | The Swing | ≤16s | Hull sways side to side; each sway extreme, core emits a 5-way pink fan (Teaching) / 7-way (GRAFT), spacing 16°, 90/110px/s. Aimed singles continue at half rate between fans | Ride the fan; full-shell graze climb lives here |
| — | Breath | 2.0s | As above; flank turrets unfold visibly during this breath (telegraph) | New part announced before it acts |
| 3 | Harbour Lights | ≤16s | Flank turrets fire straight red columns down their x positions, one dart every 0.55s at 105/125px/s. Core returns to aimed pink singles. Fan stops | Red exists; red is at the edges; stay in the harbour |
| — | Breath | 2.0s | Fire stops; one shutter plate cracks and hangs crooked (visual state, not a new attack) | The bell is breaking |
| 4 | Cracked Bell | ≤18s or death | All three known attacks in sequence, never overlapping: aimed pink ×4 → one fan → red columns 3s → breath 1.6s, loop. Hull sway widens slightly; core stays open | The whole song, one verse at a time |
| End | The Last Toll | — | On core death: shutters blow outward, flank turrets detach, hull holds for the boss-death shake beat, then drops. No slomo (mid/end-boss shake only; slomo is final-boss only) | — |

Phase rules: attacks never overlap except the halved aimed single inside
Phase 2; every phase change is preceded by the shutter tell (close →
toll → open) so the player reads the switch from the body, not from
bullets. If the player deals no core damage for a full phase timer, the
phase advances anyway and the boss clock prices the stall — the fight
cannot soft-lock behind closed shutters, because shutters only close
during breaths.

## Notation (Claude-buildable, 360×640)

```
PATTERN harbour_bell(phases=4, toll_period=phase)
  EMITTERS core(180,128) turret_L(84,140) turret_R(276,140)   # home anchor
  PARTS    shutter_L shutter_R (cover core; not separately HP'd in Teaching,
           optional destructible in GRAFT — see Variants)
           turret_L turret_R (destructible; death removes its red column)
  STREAMS  core_aimed  PINK single, aimed at player pos at emit, no lead
           core_fan    PINK 5-way (T) / 7-way (G), spacing 16deg, base down
           turret_red  RED straight down column, no aim, no spread
  PHASES
    P1 FIRST_TOLL   aimed every 1.4s(T)/1.1s(G), 95/115px/s, core open
    BREATH          2.0s, all fire off, shutters closed, throw window
    P2 SWING        fan at each sway extreme (period 4.8s T / 4.0s G),
                    90/110px/s; aimed at half rate between fans
    BREATH          2.0s; turrets unfold (telegraph, no fire)
    P3 HARBOUR      red columns every 0.55s, 105/125px/s; aimed singles;
                    fan off
    BREATH          2.0s; shutter cracks (visual only)
    P4 CRACKED      loop [aimed x4 -> fan x1 -> red 3.0s -> breath 1.6s]
                    attacks sequential, never overlapping
  RULES (existing GRAFT, no new mechanic)
    pink graze -> plate graft; full-shell graze climbs toward x12
    red graze  -> plate crack; climb down one whole number past x6 (test)
    any core contact -> death (pink included)
    throw (>=6 plates) -> clears pink locally, escape + core payoff
    boss clock anti-stall; phase timer advances even at zero DPS
```

Numbers at a glance (GRAFT): peak emission is Phase 2 — 7-way fan every
2.0s (half sway period) plus aimed single every 2.2s ≈ **4 bullets/s**,
≤40 on screen. That is far under the T2 density ceiling, deliberately:
tier here is set by pocket/reaction/teaching load, not density, and a
first boss earns its tier by what it teaches. Teaching peak ≈3/s.

## Enemy placement & movement choreography (required)

Coordinates are 360×640, origin top-left, y down. Family assignment is
placeholder — one **gunship/heavy-class boss hull** (the bell) with boss
parts, until Pat assigns a named enemy. It is a new heavy, not the Bone
Warden; no damaged-Warden confusion, and battle damage is limited to
the cracked shutter in Phase 4 (mid/end-boss damage rule).

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| Bell hull + core (gunship/heavy placeholder) | The boss; core is the only HP target that ends the fight; face-core on the bell mouth | 1 |
| Shutter plates L/R | Cover/uncover the core; the phase tell. Not HP targets in Teaching | 2 parts |
| Flank turrets L/R | Red fence columns from Phase 3; destructible, death removes that column | 2 parts |
| Popcorn diver/loop/sweep, pod, lancer, carrier | **None.** No escorts in either variant — a first boss owns the whole attention budget. Fever food comes from the core's pink, not feeders | 0 |

### Spawn, formation geometry, and anchors

- **Entry:** hull spawns at (180,−120), shutters closed, turrets folded
  flush, and descends to home anchor **core (180,128)** over 2.2s
  ease-out (peak ≈140px/s settling to rest). No fire during entry. On
  arrival: 0.4s stillness, one toll (shutters crack 12px and close),
  then Phase 1 opens them fully over 0.6s ease-in-out. The player sees
  the whole inventory — core, shutters, folded turrets — before
  anything shoots.
- **Home formation** (offsets from core at (180,128)):

  | Part | Home position | Offset |
  |---|---|---|
  | Core (bell mouth) | (180,128) | — |
  | Shutter L / R | (138,128) / (222,128) closed; slide to (104,128) / (256,128) open | ∓42 → ∓76 |
  | Turret L / R | (84,140) / (276,140) | (∓96,+12) |
  | Hull span | x=60..300, y=64..168 | 240px wide, deliberately huge |

  The silhouette is a wide bell: core centre and lowest, turrets at the
  rim. Every stream's origin names its owner — pink from the mouth,
  red from the rim.

### Movement

- **Hull sway (the pocket moves because the body moves):** Phase 1
  still at (180,128). Phase 2 onward, x = 180 + A·sin(2πt/P) with
  A=36px, P=4.8s (Teaching) / A=48px, P=4.0s (GRAFT); peak lateral
  speed ≈47px/s (T) / 75px/s (G). Fans emit at sway extremes, where
  lateral speed is zero — the fan origin is momentarily still, so the
  fan reads as a clean shape, then the hull carries the next fan to the
  other side. Phase 3 sway continues at half amplitude (the red columns
  sway with the hull, ±18/24px — a fence that breathes, never jumps).
  Phase 4 full amplitude returns.
- **Shutters:** slide horizontally 34px per side over 0.6s ease-in-out
  (peak ≈85px/s) on every open/close. Closed = core covered and
  invulnerable; the close is always paired with fire stopping, so
  "closed" never reads as punishment, only as the breath.
- **Turrets:** folded flush (invisible as emitters) until the Phase 2→3
  breath, when they unfold downward 18px over 0.8s ease-out and cant
  8° outward. Recoil 3px up-screen per red dart, recover 0.15s. If
  destroyed, the mount stays as an empty socket — missing silhouette
  is the progress read.
- **Breaths:** hull rises 16px (y 128→112) over 0.8s ease-in-out and
  sway amplitude eases to zero; returns as the next phase opens. The
  body visibly exhales; the throw window is readable from silhouette.

### Banking

- Hull roll follows sway travel: roll = 5°·cos(2πt/P), i.e. banked into
  the direction of travel, level at each extreme where the fan fires.
  One deliberate lean per swing, no wiggle, no secondary oscillation.
- Shutters stay level (their slide is the read). Turrets cant outward
  when unfolded, level when folded. During breaths everything levels
  to 0°: a still, open bell is the word for "throw or climb now."

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Arrival 0–2.6s | Descend to (180,128), toll tell, shutters open. No fire |
| P1 First Toll | Hull still, shutters open. One lesson, one slow pink at a time |
| Breath | Shutters close, hull rises to y=112, sway zero. Throw window |
| P2 Swing | Sway A=36/48px begins; fans at extremes. Pocket walks with the hull |
| Breath | Close, rise, turrets unfold as telegraph |
| P3 Harbour | Sway at half amplitude; red columns sway ±18/24px with hull |
| Breath | Close, rise; left shutter cracks and hangs 6° crooked |
| P4 Cracked | Full sway; attacks sequential; cracked shutter never fully closes — core always partly visible |

### Carriers / parts movement

The hull is the carrier: all part positions are hull anchor + offset,
so sway carries shutters and turrets rigidly except their own
slide/unfold. No separate carrier unit, no escort waves, no
bullet-cancel carrier — the breath is authored by the shutters, not
earned by a kill, because a first player has not learned to earn it yet.

### Exit / despawn / death

- **Turret death:** detaches and falls outward-down — L toward (30,360),
  R toward (330,360) — initial 120px/s, gravity curve, tumble ≤80°/s,
  despawn below y=680. Its red column stops the frame it dies; darts
  already emitted persist. Debris paths stay out of the centre pocket.
- **Core death:** shutters blow outward to (40,240)/(320,240), turrets
  detach as above, hull holds anchor through the boss-death shake beat
  (shake yes, slomo no — not the final boss), then drops at 90px/s
  accelerating, despawning below y=680. Surviving pink on screen
  persists or cancels per the standard boss-death rule; do not invent
  a special case here.
- **Exit (phase end, not killed — e.g. a scripted retreat variant):**
  shutters close, turrets fold, hull rises (180,128)→(180,−120) over
  2.0s ease-in. It never crosses the player band.

### Player pressure intent

- **Denies:** the top band (hull spans x=60..300, y<170 — point-blank
  is possible under the core but the fan origin is there in P2/P4);
  in P3+, the two red columns at x≈84/276 (swaying) deny the far
  corners. Nothing else is denied. That restraint is the design.
- **Invites:** the centre harbour, y≈460–580, x≈120–240 — directly
  under the core, where aimed pink arrives slow and grazeable and the
  fan spreads widest. Rich seat = safe seat in P1/P2; in P3 the red
  fence makes the corners priced so the harbour stays home; in P4 the
  sequence asks the player to leave and return on the toll.
- **Anti-camp:** stillness is punished gently but surely — aimed
  singles re-aim at the parked player every 1.1–1.4s, and the sway
  moves the fan origin so a parked spot alternates between lane and
  gap. No density is added to punish camping; the aim does it.

### Placement notation (Claude-buildable)

```
PLACE   harbour_bell
  SPAWN hull at (180,-120)              # placeholder gunship/heavy boss
  PART  core offset (0,0)  shutters (-42,0)/(+42,0) closed
  PART  turret_L (-96,+12) turret_R (+96,+12)   # folded until P3 breath
  MOVE  hull -> (180,128) dur=2.2 ease=out; toll tell; shutters open dur=0.6
  ANCHOR hull (180,128); sway x=180+A*sin(2pi*t/P) from P2
         A=36 P=4.8 (Teaching) / A=48 P=4.0 (GRAFT); P3 half amplitude
  MOVE  shutters slide 34px/side dur=0.6 ease=in_out on open/close
  MOVE  breath: fire off, shutters close, hull -> y=112 dur=0.8, sway->0
  MOVE  turrets unfold +18y dur=0.8 ease=out in P2->P3 breath (telegraph)
  PHASE P1 still/open; P2 sway+fan at extremes; P3 half-sway+red columns;
        P4 full sway, cracked shutter, sequential attacks
  BANK  hull roll=5deg*cos(2pi*t/P) into travel; 0deg in breath
  DEATH turret detaches fall outward 120px/s, column stops same frame
  DEATH core: shutters blow out, shake beat, hull drops +y 90px/s
  EXIT  close/fold, hull rise -> (180,-120) dur=2.0 ease=in
```

### ASCII placement diagram (Phase 3, home anchor)

```
y=0    ┌────────────────────────────────┐
y=64   │        ╭─── BELL HULL ───╮     │  span x=60..300
y=128  │  shut  [== CORE (180,128) ==]  │  shutters slide ∓34px
y=140  │ T(84,140)            T(276,140)│  turrets: red columns
       │    │red     pink aimed    red│  │  sway ±18/24px in P3
       │    │          ↓           │    │
y=400  │    │     ┌─ harbour ─┐    │    │  invite: centre, graze pink
y=545  │    │     │  player   │    │    │  player row
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

Placement escalates before density does; here both stay gentle and the
escalation is mostly *reach*:

| Variant | Placement change (attacks/rules per notation) |
|---|---|
| Teaching T1 | Hull anchors higher at (180,112); sway A=36px P=4.8s; turrets wider at x=72/288 so red columns hug the edges; shutters not destructible; breaths 2.4s. Same silhouettes, more air, slower reads |
| GRAFT T2 | As written: anchor (180,128), sway A=48px P=4.0s, turrets x=84/276; shutters optionally destructible (killing one keeps that side open through breaths — a reward for aggression, never required); breaths 2.0s |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). Variants
differ by emit interval/speed/red share/reach, never by removing the
authored breath.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ~3/s, ≤30 on screen (T1) | 90–105px/s (T1) | ≥120px, obvious (T1) | ≥1.5s, one bullet to read (T1) | shown only, P3+, ~8% (T1) | none; holding never punished (T1) | one rule per phase (T1) | **T1** |
| GRAFT | ~4/s, ≤40 on screen (T1 density, T2 job) | 110–125px/s (T2) | 80–120px, walks with sway (T2) | 1.1–1.4s aimed cadence (T2) | fence 10–25%, corners priced (T2) | optional climb, safe to ignore (T2) | combines taught rules in P4 (T2) | **T2** |

Why GRAFT is T2 despite T1 density: tier is the skill demanded, not the
bullet count — P4 asks a new player to sequence three known reads while
the pocket moves, which is exactly the T2 "combines a taught rule with
movement" line. Why Teaching is not T2: no phase ever combines two
demands, red never prices anything, and the breath is 2.4s.

## Variants

| Variant | Aimed interval / speed | Fan | Red columns | Sway | Breath | Use |
|---|---|---|---|---|---|---|
| Teaching T1 | 1.4s / 95px/s | 5-way, 90px/s | x=72/288, 105px/s, P3+ only | A=36, P=4.8s | 2.4s | Stage 1 boss, first clear |
| GRAFT T2 | 1.1s / 115px/s | 7-way, 110px/s | x=84/276, 125px/s, P3+ | A=48, P=4.0s | 2.0s | Stage 1 return / stage 2 intro shape |

No Mk.II: a first boss does not need a severe form; its shapes return
harder inside PAT-004 (parts) and PAT-015 (gate). If Pat wants a loop
version later, that is a new entry, not a density knob here.

## Stage placement

- **Stage 1 boss** (Teaching on first sighting per README rule; GRAFT
  numbers if stage 1 is replayed or if Pat's flight says Teaching is
  too soft). The stage before it should teach pink graze (PAT-002
  Ribbon Lesson shape) and show red once as danger; Harbour Bell then
  combines them at boss scale. Stage average T1, boss peak T1–T2 —
  matches "average one below boss peak" once GRAFT numbers are live.
- **Not** a mid-boss in Teaching form anywhere later; a T1 boss in
  stage 3 reads as a bug, not a breather. Breathers later are T2
  phases inside bigger fights (PAT-015's open gate).
- Music/banner: WARNING v5 treatment (yellow hazard bars, boss name in
  knockout letters); music ducks in the banner per standing rule. The
  toll is an audio tell candidate — one bell strike per phase change —
  for Pat's ear, not assumed.

## What to feel for (Pat flight)

1. Can a first player name the target, the food, and the danger after
   one fight — core, pink, red — without being told?
2. Does the swing fan feel like *being fed* at full shell, and does the
   graze climb past ×6 register as discovery rather than noise?
3. Is the breath long enough to feel like a gift, and does throwing
   into the open core feel like the intended verb?
4. Does red at the edges read as "shown, not yet priced" — or does it
   read as decoration and teach the wrong lesson?
5. Is stillness punished enough that nobody parks under the core for
   the whole fight?

## Risks / watch items

- **Tankable / ignorable red:** by design in Teaching; in GRAFT the
  columns must actually price the corners (climb cut past ×6) or the
  greed column is lying. Do not fix by moving red into the ride — that
  breaks the lesson order (red danger first, price later, elsewhere).
- **Camping centre:** aimed re-aim + sway are the counters; if Pat's
  flight still parks, shorten the aimed interval before adding streams.
- **HOLLOW siphon:** must not climb without grazing in the fan river
  (known bug class); the fan is the earliest place it would show.
- **SHEAR stack:** short-range blade under the core + throw clear may
  melt phases; acceptable in a first boss if it feels earned, flag if
  P4 never happens.
- **Readability:** pink seeds brightest, red darts smaller punctuation;
  shutters must never visually imply the core is hittable when closed.
  Freeze-frame check at game size before tuning numbers.
- **HP walls:** phase timers advance at zero DPS, but core HP must
  still let a basic gun finish in ~60–75s; a first boss that outstays
  its lessons teaches boredom.

## Simulator / proof

None yet — catalogued from abstraction, no simulator built for this
entry. Static tool ≠ feel verdict in any case; if built, add to
`pattern-library-simulator.html` as a selectable with the hull swaying
on its placement path in phase. Pat's flight gates any production use.
