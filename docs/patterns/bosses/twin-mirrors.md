# PAT-016 — Twin Mirrors

- **Role:** twin-boss / mirror duel / stage boss (rival-adjacent, not the rival)
- **Tier(s): Teaching T3 · GRAFT T4**
- **Stage home:** Teaching = stage 3 boss first sighting · GRAFT = stage 3–4 boss / stage 4 mid-boss peak
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** boss, twins, mirror, pink-ride, red-price, throw-escape, swap, fever-dare, duel

## Inspiration & honest limit

*Radiant Silvergun*'s Penta, abstracted. The extracted shape: a mirror
boss — a derelict twin of a known carrier whose launched Silvergun
drones fight with modified versions of the player's own attacks, so the
player is duelled by their own grammar; the encounter is a sequence of
distinct weapon-pattern readings rather than a damage race, in line
with that game's boss design generally. What GRAFT takes is only the
abstract grammar — **two mirrored bodies, your own shapes handed back
to you, one of them food and one of them price** — rebuilt entirely
from GRAFT's pink/red system.

Honest limit: sources establish encounter identity (mirror boss, twin
carrier, player-weapon drones) and broad boss-design character, not
frame data or a move list. No timings, patterns, HP, or layouts below
are measured from *Radiant Silvergun*; every number is a GRAFT-native
design value for a test. There is no Penta, no Tetra, no Silvergun
drone, and no copied attack: the mirrors fire GRAFT fan/ring/lane
shapes, and — critically — **they do not read the player's chosen gun.**
The README bench floated "player's own gun shapes pink vs red" as a T6
rival-exam candidate; that is a new mechanic and stays parked for Pat's
word. This entry is the T3/T4 form that needs no new mechanic: the
mirroring is positional and chromatic, not loadout-based. Classics are
foundation, not template; Pat's flight is the feel verdict.

Sources consulted:
- Penta identity (Stage 4D boss, twin-class carrier revived to oppose
  the player): https://treasure.fandom.com/wiki/Penta
- Mirror-boss summary (Penta and its Silverguns use modified versions
  of the player's own attacks): https://tropedia.fandom.com/wiki/Radiant_Silvergun
- *Radiant Silvergun* boss design character (sequence of pattern
  readings, shape-changing arenas, no bomb safety valve):
  https://www.romsget.com/581.html

## Why it earns its place

GRAFT's whole system is two colours with opposite jobs. Twin Mirrors is
the first boss that makes the player *choose which colour to stand
under* — and then swaps the colours' addresses. One mirror feeds
(pink), one mirror prices (red); they trade sides on a beat, and the
player's skill is tracking identity through motion while defending a
Fever climb. It is a duel without being the rival: two bodies, one
shared HP story, and a read — *which one is food right now?* — that no
single-body boss can ask.

## Abstract geometry

- **Emitters:** two identical hulls, mirror images, left and right.
  Each carries one cannon. Silhouettes are the same; the infection
  patch is the tell — left-only red veins are deliberate in GRAFT art,
  so the true mirror carries its patch on the opposite side, and the
  player learns to read bodies, not just bullet colour.
- **Streams:** the FEEDER mirror fires a pink fan/ring the player rides;
  the PRICER mirror fires a red lane pair + aimed red singles that
  fence its half. Roles swap on a beat; bodies cross to swap, so role
  and address change together.
- **Safe pocket:** under the feeder, 55–80px (T3) narrowing to 40–55px
  (T4) during the cross. The pocket relocates because the bodies move.
- **Breath/squeeze:** mirrors parked apart = breath (ride, climb,
  shoot either hull). Mirrors crossing at centre = squeeze (the two
  streams overlap, pocket threads between them, throw window). The
  cross is the authored escape beat.
- **Failure mode:** tracking address instead of identity — following
  the left hull after it has become the pricer — or standing centre
  through the cross and eating both streams.

## GRAFT translation

- **Pink = the feeder mirror.** Its fan is the ride: graze to graft,
  full-shell graze to climb past ×6 toward ×12. Standing under the
  feeder is the rich seat and, while parked, the safe seat — the dare
  is staying through the swap.
- **Red = the pricer mirror.** Red lane pair fences its half's edges,
  aimed red singles punish camping under it. Red prices greed
  directly: the player who chases the feeder's old address after a
  swap pays a plate and knocks the climb down one whole number past
  ×6 (test preset). At GRAFT T4, one red stream threads the edge of
  the feeder's fan during the cross — red inside the ride's rim,
  never its heart.
- **Throw-escape:** the cross. As the mirrors pass at centre their
  streams overlap for ~1.6s; throwing clears the pink half of the
  overlap and opens the thread between them — escape and reposition
  in one verb. A player who instead retreats to a bottom corner
  survives the cross but surrenders the climb's momentum and the
  boss-clock race. Throw buys greed, corner buys safety; both are
  authored, neither is free.
- **Fever job:** dare and defend. Build under the feeder, then decide
  every swap: follow the food across (risk red, keep climbing toward
  ×12), or throw through the cross and rebuild. The boss clock prices
  hiding; the pricer prices chasing. ×12 here should feel *stolen*.
- **Shared HP / kill order:** one shared core story — damage to either
  hull counts, both hulls show the same damage state, and at phase
  thresholds both crack together. No kill-order puzzle, no
  last-mirror enrage: those are new design for Pat, not assumed. The
  fight ends when the shared HP ends; both mirrors die together (see
  death choreography). This keeps the read purely positional.
- **Existing rules only:** pink graze grafts; full-shell graze climbs
  toward ×12, everything pays the number on screen; red cracks a plate
  and cuts the climb (test preset); core contact lethal, pink
  included; throw clears pink locally and is the escape; boss clock
  anti-stall. No gun-reading, no polarity switch, no new mechanic
  without Pat's word. Gold pickups only; hulls naval grey/gunmetal,
  wine flesh, amber glow at cores, face-cores on both hulls (heavies),
  no ribs. The mirrored infection patch is a deliberate tell — it must
  be briefed as such so nobody "fixes" the asymmetry (standing rule:
  left-only red veins are deliberate, never mirror or fix them; here
  the *pair* is the exception Pat must approve in art, or the tell
  moves to cannon shape).

## Encounter structure (full fight)

Phases change on shared-HP thresholds or timers, whichever first.
Roles are named FEEDER (pink) and PRICER (red); hulls are named by
their patch side (PATCH-L / PATCH-R) so identity survives swaps.

| Phase | Name | Duration | What happens | Lesson |
|---|---|---|---|---|
| 0 | Two Reflections | 3.0s | Mirrors descend to left/right anchors, level, no fire; feeder's cannon glows pink-amber, pricer's red — roles announced by body before bullets | "Two of them. One feeds, one prices" |
| 1 | Choose Your Mirror | ≤18s | Parked apart. Feeder: pink 5-way fan every 1.6s (T) / 1.35s (G). Pricer: red lane pair + aimed red single every 1.8/1.5s. No swaps | Stand under food; build shell; shoot either |
| — | Breath | 2.0s | Fire stops; mirrors rise 20px and face each other (bank inward) — swap telegraph | Something is about to trade places |
| 2 | The Swap | ≤26s | Every 7.0s (T) / 6.0s (G): mirrors cross at centre (1.6s cross, streams overlap, throw window), roles swap as they pass. Parked fire as P1 between crosses | Track identity, not address; throw or corner the cross |
| — | Breath | 2.0s | Fire stops; both cannons glow — next phase announced | Release; re-read the pair |
| 3 | Mirror, Mirror | ≤26s or death | Swap beat shortens (5.6s T / 4.8s G); feeder fan gains a pink ring every second fan; pricer aimed singles double (GRAFT: one red threads feeder fan's rim during cross); crosses alternate high/low paths | Defend the climb; the rich seat moves and bites |
| End | Both Reflections Break | — | Shared HP ends: both hulls crack in the same frame, drift apart to their anchors, hold for boss-death shake beat (shake yes, slomo no), then fall together | — |

Swap fairness rules: role glow changes *during* the cross, never
before the telegraph breath in P2's first swap; the player must always
be able to answer "which one is food?" from cannon glow + patch side
at game size. If Pat cannot, the glow gets bigger before any number
gets harder. Identity readability is the boss; density is not.

## Notation (Claude-buildable, 360×640)

```
PATTERN twin_mirrors(phases=3, swap_beat=phase, shared_hp=true)
  HULLS    PATCH_L home (104,124)  PATCH_R home (256,124)  # mirror pair
  ROLES    FEEDER (pink) / PRICER (red); swap on cross; glow announces role
  STREAMS  feeder_fan   PINK 5-way spacing 15deg, 125 (T) / 145 (G) px/s,
                        every 1.6 (T) / 1.35 (G) s, base aim down
           feeder_ring  PINK 16-ring gap down, 120/140px/s (P3, every 2nd fan)
           pricer_lanes RED pair straight down at hull_x +-34, every 0.5s,
                        135 (T) / 155 (G) px/s
           pricer_aimed RED single aimed, every 1.8/1.5s (P3: x2, GRAFT rim
                        thread through feeder fan edge during cross)
  PHASES
    P1 CHOOSE   parked apart, no swap; feeder fan + pricer lanes/aimed
    BREATH      2.0s fire off, rise 20px, bank inward (swap telegraph)
    P2 SWAP     cross every 7.0/6.0s, cross dur 1.6s, roles swap mid-cross;
                streams overlap at centre = throw window
    BREATH      2.0s fire off, both cannons glow
    P3 MIRROR   beat 5.6/4.8s; feeder ring joins; pricer aimed x2;
                cross path alternates high (y=104) / low (y=148)
  RULES (existing GRAFT, no new mechanic)
    shared HP: damage either hull; both show same damage; die together
    pink graze -> graft / full-shell climb toward x12 (feeder side)
    red graze  -> plate crack; climb down one whole number past x6 (test)
    throw clears pink in overlap: thread the cross, keep the climb
    boss clock anti-stall; corner-hiding survives but pays the clock
    NO gun-reading: mirrors never inspect player loadout (parked, Pat's word)
```

Numbers at a glance (GRAFT, Phase 3 peak): feeder fan 5/1.35s + ring
16/2.7s ≈ 10 pink/s; pricer lanes 2/0.5s + aimed 2/1.5s ≈ 5 red/s;
**~15 bullets/s emitted**, ≤140 on screen — well under T4 density
ceilings, deliberately. Tier here is set by pocket, reaction, and
identity-tracking load during the cross, per README's hardest-sustained-
demand rule. If flight says it plays T3, the fix is a shorter beat or
lower cross, not more bullets.

## Enemy placement & movement choreography (required)

Coordinates are 360×640, origin top-left, y down. Family assignment is
placeholder — two **gunship/heavy-class boss hulls**, mirror pair —
until Pat assigns named enemies. Both carry face-cores; no popcorn
escorts (a duel owns the attention budget).

### Roster / roles

| Unit | Role in this pattern | Count |
|---|---|---:|
| PATCH-L hull (heavy placeholder) | Mirror body; infection patch left side; role alternates FEEDER/PRICER | 1 |
| PATCH-R hull (heavy placeholder) | Mirror body; patch right side (the identity tell, Pat to approve in art); role alternates | 1 |
| Cannon parts (1 per hull) | Stream origin; glow colour announces current role before bullets do | 2 parts |
| Popcorn diver/loop/sweep, pod, lancer, carrier | **None.** No carrier: the breath is authored by the swap telegraph, and a cancel pod would blur identity tracking | 0 |

### Spawn, formation geometry, and anchors

- **Entry:** PATCH-L spawns (−70,124) and PATCH-R (430,124), side-edge
  entries telegraphed by chevrons 0.6s prior (standing rule: every
  side spawn is telegraphed). They fly inward to anchors **(104,124)**
  and **(256,124)** over 1.8s ease-out (peak ≈150px/s), banking into
  travel, levelling on arrival. No fire during entry. On arrival both
  cannons glow their P1 roles for 1.0s before first shots — the player
  reads the pair before the pair shoots.
- **Home formation:** hulls 152px apart, symmetric about x=180, cores
  at y=124, cannons at hull offset (0,+26) → (104,150)/(256,150) when
  parked. Hull span each ≈110px wide; together they deny x=49..311 at
  y<170, leaving the bottom corners and the centre-bottom as the
  player's country.

### Movement

- **Parked sway:** each hull sways vertically y=124±8px, period 4.4s,
  in antiphase (one rises as the other falls; peak ≈11px/s) — a
  seesaw that keeps stream origins gently alive without moving the
  pocket's address. No lateral drift while parked: addresses must be
  trustworthy between swaps, or identity tracking becomes noise.
- **The cross (swap):** on the beat, both hulls travel to each other's
  anchor over 1.6s ease-in-out (152px, peak ≈143px/s). Paths are
  vertically offset so bodies never overlap: PATCH-L crosses high
  (apex y=104), PATCH-R low (apex y=148) in P2; P3 alternates which
  hull takes the low road. They pass at centre x=180 at t≈0.8s, where
  fan and lanes overlap — the squeeze and throw window. Roles swap at
  the pass; cannon glows cross-fade during the pass, completing as
  they separate, so the new feeder is announced before its first fan.
- **Breaths:** both hulls rise 20px (y→104) over 0.8s ease-in-out,
  sway stops, bank inward toward each other 8°. A still, facing pair
  is the word for "trade coming — decide."
- **Phase 3 low cross:** the low hull's apex drops to y=160, its
  streams originating 36px closer to the player; the pocket under the
  feeder narrows because the body is nearer, not because bullets
  multiplied. Placement escalates before density.

### Banking

- Parked: roll follows the seesaw, ±4°, antiphase with the sibling.
- Crossing: bank 14° into travel direction, easing to 0° on arrival at
  the new anchor; the low-road hull banks slightly deeper (16°) as it
  dips — banking toward travel and following the fire sweep, readable,
  no wiggle, no secondary oscillation.
- Breath: both bank inward 8° and hold. Death: bank eases to 0° as
  they drift apart — symmetry restored at the end.

### Phase-by-phase repositioning (tied to bullet phases)

| Phase | Placement |
|---|---|
| Arrival 0–3.0s | Side entries (chevrons) to (104,124)/(256,124); role glows 1.0s; no fire |
| P1 Choose | Parked, seesaw sway antiphase; feeder left, pricer right (first sighting always this way) |
| Breath | Rise to y=104, bank inward, fire off — swap telegraph |
| P2 Swap | Cross every 7.0/6.0s (L high y=104, R low y=148), roles swap at centre pass; parked fire between crosses |
| Breath | Rise, face, both cannons glow |
| P3 Mirror | Beat 5.6/4.8s; cross roads alternate; low apex y=160; feeder ring + doubled aimed; GRAFT red rim-thread during cross |

Sibling interaction: there is no sibling death (shared HP), so no
repositioning-on-death rule is needed — instead, at each HP threshold
both hulls crack simultaneously and the next cross is forced
immediately after a 1.2s mini-breath, so phase changes are always
read through the swap grammar the player already knows.

### Carriers / parts movement

No carrier. Cannons are rigid parts at hull offset (0,+26), recoiling
3px up-screen per emission tick, recovering 0.12s; glow colour is the
role tell and must survive freeze-frame readability checks. The hulls
are each other's only moving reference: every repositioning is relative
to the pair's symmetry about x=180, which never breaks — if a build
bug lets both hulls occupy one side, the pattern's read is destroyed,
so anchor symmetry is an invariant to assert in code.

### Exit / despawn / death

- **Death (shared HP):** both hulls crack in the same frame, fire
  stops, they drift apart to (84,116)/(276,116) over 1.0s ease-out,
  hold through the boss-death shake beat (shake yes, slomo no — not
  the final boss), then fall together at 90px/s accelerating,
  despawning below y=680. Cannons detach outward during the fall.
  Neither hull ever dies alone on screen.
- **Exit (phase end, not killed):** fire stops, hulls rise to y=88,
  then exit through their current side edges over 1.6s ease-in,
  chevrons not required for exits. They never cross the player band.

### Player pressure intent

- **Denies:** the top band under both hulls; the pricer's half (red
  lanes at hull_x±34 fence its edges, aimed singles punish its centre);
  centre-bottom during the cross, where streams overlap.
- **Invites:** under the feeder at y≈460–580 — ride the fan, climb;
  the rich seat steps up to y≈380 under the feeder where fan lanes are
  tightest to graze and the ring (P3) is densest. Safe seat is the
  bottom corner on the feeder's side: same food, thinner, no climb
  pressure, boss clock ticking.
- **Anti-camp:** the swap. A parked player under yesterday's feeder is
  under today's pricer within one beat, eating aimed red; a corner
  camper survives but pays the boss clock and never climbs. Stillness
  is punished by identity change, not density — the signature here.

### Placement notation (Claude-buildable)

```
PLACE   twin_mirrors
  SPAWN patch_L at (-70,124) patch_R at (430,124) chevron 0.6s prior
  MOVE  patch_L -> (104,124) patch_R -> (256,124) dur=1.8 ease=out, no fire
  ANCHOR L(104,124) R(256,124) sway y=124+-8 period=4.4 antiphase
  PART  cannon offset (0,+26) each; glow = role (feeder/pricer)
  MOVE  breath: both -> y=104 dur=0.8 ease=in_out, bank inward 8deg
  MOVE  cross: hulls swap anchors dur=1.6 ease=in_out
        roads: high apex y=104 / low apex y=148 (P3 low y=160, alternate)
        roles swap at centre pass x=180; glows cross-fade during pass
  PHASE P1 parked no swap; P2 cross beat 7.0/6.0s; P3 beat 5.6/4.8s
  BANK  parked +-4deg seesaw; cross 14deg into travel (low road 16deg)
  RULE  symmetry about x=180 invariant; shared HP; die together
  DEATH crack together, drift apart (84,116)/(276,116), shake, fall +y
  EXIT  rise y=88, exit current side edges dur=1.6 ease=in
```

### ASCII placement diagram (Phase 2, mid-cross)

```
y=0    ┌────────────────────────────────┐
y=104  │        ╭─ PATCH-L ─╮           │  high road apex y=104
y=124  │  home(104,124)  ✕  home(256,124)│  anchors 152px apart
y=148  │           ╰─ PATCH-R ─╯        │  low road apex y=148
       │      pink fan ╲ ╱ red lanes    │  streams overlap at centre
y=300  │          ╲  overlap  ╱         │  squeeze = throw window
y=400  │     pocket threads between     │
y=545  │  corner   player   corner      │  corner safe, clock prices it
y=640  └────────────────────────────────┘
         x=0          x=180          x=360
```

### Tier-variant placement changes

Placement escalates before density: GRAFT's pressure comes from a
shorter beat, a lower cross road, and red threading the fan's rim —
the bodies move more threateningly before bullets multiply.

| Variant | Placement change (attacks/rules per notation) |
|---|---|
| Teaching T3 | Anchors wider/higher: (92,112)/(268,112); cross 1.9s, roads y=96/140; swap beat 7.0→5.6s; breaths 2.4s; role glow larger and held 0.4s longer after each pass. Same pair, more air, slower identity reads |
| GRAFT T4 | As written: anchors (104,124)/(256,124), cross 1.6s, low road to y=160 in P3, beat 6.0→4.8s, breaths 2.0s, red rim-thread during P3 crosses |

## Tier rating (sub-scores)

Rated by hardest sustained demand, not average (README rule). The cross
is not an authored release — it is the squeeze, with throw as the
authored escape inside it — so its demand sets the tier.

| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| Teaching | ~11/s, ≤110 on screen (T2 density) | 125–135px/s (T3) | 55–80px under feeder (T3) | 0.8–1.0s swap read (T3) | 20–35%, prices old address (T3) | holding pays, throw relieves (T3) | identity tracking, first combination (T3) | **T3** |
| GRAFT | ~15/s, ≤140 on screen (T3 density) | 145–155px/s (T4) | 40–55px, narrows in cross (T4) | 0.6–0.8s cross corrections (T4) | 30–45% of streams, rim-thread in ride (T4) | rich seat is dangerous seat (T4) | assumes pink/red/throw fluency (T4) | **T4** |

Why not T5 for GRAFT: the beat stays readable, roles are announced by
glow before bullets, and the corner always survives the cross — T5
needs red inside the ride's heart and a tracked 28–40px pocket, which
this entry deliberately refuses. That refusal is what keeps the parked
T6 gun-reading rival exam a separate, future conversation.

## Variants

| Variant | Feeder fan / ring | Pricer | Swap beat / cross | Breath | Use |
|---|---|---|---|---|---|
| Teaching T3 | 5-way 125px/s, 1.6s; ring P3 | lanes 135px/s, aimed 1.8s | 7.0→5.6s / 1.9s | 2.4s | Stage 3 first sighting |
| GRAFT T4 | 5-way 145px/s, 1.35s; ring P3 | lanes 155px/s, aimed 1.5s ×2 P3, rim-thread | 6.0→4.8s / 1.6s | 2.0s | Stage 3–4 boss |

No Mk.II here: the escalation path is the parked T6 rival form
(gun-reading mirrors), which needs Pat's word on a new mechanic. Do
not fake it with density.

## Stage placement

- **Stage 3 boss (Teaching) / stage 3–4 boss (GRAFT).** Prior stages
  must have taught pink ride (PAT-014), route commitment (PAT-015),
  and throw-escape under pressure, because T3–T4 teaches no new rule —
  identity tracking is a combination, not a mechanic. Stage average
  T2–T3, boss peak T3–T4: matches README pacing.
- Campaign order note: bell (core) → gate (route) → mirrors (identity)
  is a clean three-boss teaching arc if Pat wants it; each boss's
  signature punishment is different (aim, geography, identity), so
  none makes another redundant.
- WARNING v5 banner; music ducks in banner. Twin hulls in the banner
  art must show the patch asymmetry or the tell is wasted.

## What to feel for (Pat flight)

1. Can you always answer "which one is food?" — from glow and patch,
   at game size, mid-cross, without thinking about it?
2. Does following the feeder across feel like greed with a price tag,
   and does paying red after a swap feel like *your* misread?
3. In the cross, do you throw to thread it, corner it, or tank it —
   and is the throw the one that feels intended?
4. Does ×12 under the feeder feel stolen, or merely collected?
5. Is the pair readable as *mirrors* — same body, opposite jobs — or
   as two unrelated heavies who happen to share a screen?

## Risks / watch items

- **Identity readability:** the whole boss. Glow + patch + stream
  colour are three redundant tells; if any one is doing all the work
  in flight, strengthen the others before tuning numbers. Freeze-frame
  check in dense pink.
- **Tankable red:** chasing through pricer red at full shell must cost
  plate + climb number; if players tank the swap and keep ×12, the
  greed column is lying — re-price before shortening the beat.
- **Camping centre / corner:** centre dies in the cross overlap;
  corner pays boss clock. If corner still wins the clock race, the
  clock is wrong, not the pattern — do not add density first.
- **HOLLOW siphon:** feeder fan + ring is a climb-without-graze risk
  (known bug class); test HOLLOW under the feeder specifically.
- **SHEAR stack:** point-blank under one hull + throw clear may burn
  shared HP before P3; check both mirrors still get their swaps.
- **Art tell vs standing rule:** mirrored patch asymmetry contradicts
  the left-only-veins rule unless Pat approves it as this boss's tell;
  fallback tell is cannon shape (feeder cannon wider). Flag at art
  brief, do not silently mirror sprites.
- **Scope creep toward T6:** gun-reading, kill-order enrage, and
  last-mirror forms are parked/new design. This entry ships without
  them or not at all.

## Simulator / proof

None yet — catalogued from abstraction, no simulator built for this
entry. If built, add to `pattern-library-simulator.html` as a selectable
with both hulls crossing on their roads in phase and glows swapping at
the pass. Static tool ≠ feel verdict; Pat's flight gates any
production use.
