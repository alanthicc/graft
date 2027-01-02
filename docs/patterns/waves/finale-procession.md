# PAT-028 — Finale Procession

- **Role:** stage wave / elite mixed gauntlet / finale gate
- **Tier(s): GRAFT T5 · Mk.II T6 (finale variant only)**
- **Stage home:** final stage, last wave before the final boss (T5); T6 only as the finale/loop variant of that same slot
- **Status:** catalogued (2026-12-31 expansion; not in game, not flight-approved)
- **Tags:** finale, gauntlet, elite-mixed, readable-beat, authored-breath, pink-ride, red-centre, throw-escape

## Inspiration & honest limit
Mushihimesama Futari final-stage identity — stage 5 lanterns placed
throughout the final stage, escalating value for destroying them, and
(in some versions/modes) close-range bullet cancelling — and Ketsui's
long, difficult final stage (stage 5, EVAC Industry) as the last
examination before the final boss (both abstracted). Sources establish
encounter identity, reputation and broad mechanics, not spawn tables,
frame data or measured timings. No lantern, gem, chip or cancel system
is imported, and no source wave is reproduced: the four-beat
procession, its breaths and all geometry/numbers below are GRAFT-native
abstractions for a test. Classics are foundation, not template;
pink/red jobs change the pattern's meaning. Pat's flight is the feel
verdict.
Sources:
https://shmups.wiki/index.php?title=Mushihimesama_Futari&oldid=25712
https://www.hardcoregaming101.net/mushihime-sama-futari/amp/
https://shmups.wiki/index.php?title=Ketsui:_Kizuna_Jigoku_Tachi&oldid=19809
https://cave-stg.com/reviews/ketsui.html

## Why it earns its place
A final stage needs one wave that is recognisably *the* examination:
every family the game taught, in one readable procession, at full
pressure — and then silence before the boss. GRAFT has finale boss
phases (PAT-012/013/018) but no finale *wave*; without one, the last
stage either peaks at its boss with no run-up or spends its hardest
wave mid-stage where it reads as a spike. This entry is that run-up:
four beats, each adding a family the player already knows, on one
repeated phrase rhythm, with authored breaths between beats so the
difficulty is execution and greed judgement, never noise. It also
gives the score line a final dare: full-shell graze climb toward ×12
through the last beat, priced by red owning the centre in the T6
variant.

## Abstract geometry
A 54s gauntlet in four beats on a repeated 4s phrase — call (pink
fan), answer (red fence), cross (escorts traverse), breath (no new
emission, 1.2s) — so the player can always hear where they are in the
pattern even as families layer. Beat 1: lancer sweeps + popcorn
ribbons (pink). Beat 2: gunship crossfire + a pod feeder crossing
through the pocket. Beat 3: twin heavies anchor and trade fan
dominance. Beat 4: elite mixed — centre heavy, lancer sweeps and
gunship fences together, side pockets alternating on the phrase.
Failure mode is greed debt: entering a beat at full shell with the
climb high, then paying red to keep it. Authored breaths between
every beat (2.0s) and a fully empty 4s exit procession before the
boss gate are part of the pattern, not downtime to fill.

## GRAFT translation
Pink is the through-line: every beat offers a grazeable pink edge, and
the score line is holding full shell and climbing toward ×12 across
all four beats without cashing safety. Red escalates by position, not
just share: fence at the sides (beat 2), price on the outside of the
heavy fans (beat 3), and — T6 only — red owning the centre stream in
beat 4 so the rich seat is a side pocket that alternates. Throw is
the beat-4 escape: throw through the pink fan to change side pockets
when the alternation comes, or hold the throw and walk the gap for
score. Existing rules only: pink graze grafts a plate and, at full
shell, climbs toward ×12; red can never be grafted, cracks a plate
off and (test preset) knocks the climb down one whole number past ×6;
every bullet is lethal on core contact, pink included; throw clears
pink locally and is the escape. No lantern/cancel/chip system, no new
mechanic without Pat's word.

## Notation (Claude-buildable, 360×640)
```
PATTERN finale_procession(cycle=54s, wave_clock=54s)
  PHRASE 4s throughout: call pink / answer red / cross escorts / breath 1.2s
  BEAT1  4-14   lancers x4 sweep arcs, pink aimed 3-way emit 0.7 speed 160
                popcorn ribbons x12 pink singles emit 1.1 speed 155
  BREATH 14-16  no new emission; survivors exit
  BEAT2  16-26  gunships x4 crossfire, pink fan 5-way emit 0.5 speed 165
                red side fences x=55/305 emit 0.55 speed 170
                pod feeder crosses pocket y=300, pink ring 8-way emit 1.6
  BREATH 26-28  no new emission; pod exits or dies, fences stop
  BEAT3  28-38  heavies x2 anchor (105,190)/(255,190)
                alternating dominance per phrase: pink fan 9-way emit 0.2
                speed 165 one side, red fan 5-way emit 0.45 speed 172 other
  BREATH 38-40  no new emission; heavies rise and exit
  BEAT4  40-50  centre heavy (180,205) pink fan 11-way emit 0.13 speed 175
                lancer sweeps x2 + gunship fences x2 (pink fan 5-way emit 0.4
                + red fence) layered on phrase
                side pockets alternate left/right each phrase
  EXIT   50-54  emission stops t=50; all exit; screen empty by t=54
  RULE    beats advance on clock, not kills; early clears earn breath,
          never skip a beat. No respawn inside a beat.
```

## Tier rating (sub-scores)
| Variant | Density | Speed | Pocket | Reaction | Red | Greed | Teaching | **Tier** |
|---|---|---|---|---|---|---|---|---|
| GRAFT | ~120/s peak (beat 4), ≤330 on screen | 155–175 px/s | 32px side pocket, alternates on phrase | 0.5s at beat-4 alternation | ~42%, fences + outside price | full-shell climb across four beats is the dare | none; every family pre-taught | **T5** |
| Mk.II (finale only) | ~150/s peak (beat 4), ≤380 on screen | 180–195 px/s | 24px side pocket, position-locked to phrase | 0.4s, memorised beat | ~50%, red owns centre stream | full-shell dare is the score line | none; mastery exam | **T6** |

Rated by hardest sustained demand, not average (README rule): beat 4
sets the tier, and the breaths do not lower it because they are
authored releases *between* demands, not inside one. T6 is precision,
not noise — same choreography, stricter pocket/speed/red position.
The T6 variant exists only for this finale slot (final-stage last
wave, loop or rival-return framing); it is never a stage baseline and
never placed earlier to teach.

## Variants
| Knob | GRAFT T5 | Mk.II T6 (finale only) |
|---|---|---|
| Phrase breath | 1.2s no-emission tail per 4s phrase | 1.0s, never removed |
| Beat breaths | 2.0s between beats, 4.0s empty exit | 1.6s between beats, 3.0s empty exit, never removed |
| Bullet speed | 155–175 px/s | 180–195 px/s |
| Beat 4 pocket | 32px side pockets alternating | 24px, alternation on strict phrase count |
| Beat 4 centre | pink fan 11-way emit 0.13 owns centre | pink fan 13-way emit 0.11 at pocket edges, red stream owns centre |
| Escorts | lancer pair + gunship pair in beat 4 | extra lancer pair crossing low (y=340) in beat 4 |
| Stage home | final stage, last wave before final boss | same slot only: finale/loop variant |

## Stage placement
Final stage only, as the last wave before the final boss gate, after
the stage's mid-boss and after every family in the roster has had its
own earlier showcase — this wave examines, it introduces nothing. The
empty exit (t=50–54) is the boss WARNING's runway: nothing spawns into
it. Do not place it mid-stage, do not repeat it in the same stage, and
do not use the T6 variant anywhere except this slot's finale/loop
form; a T6 wave earlier would break the README rule that a stage's
average sits one below its boss peak and would spend the finale's
identity. If the final stage needs a second peak, use PAT-027 T5
earlier in the stage and keep this as the single closing procession.

## What to feel for (Pat flight)
1. Can you hear the 4s phrase — call, answer, cross, breath — in
   beat 4, or does layering turn it to noise?
2. Do the breaths feel authored (a held note) or empty (dead time)?
3. Is holding full shell for the climb across all four beats a dare
   you *choose*, with red pricing it honestly?
4. Does the empty exit make the boss gate feel earned — procession,
   then silence, then WARNING?
5. T6 only: is the 24px alternating pocket strict-but-readable, or
   memorisation without a visible beat?

## Risks / watch items
- **Noise, not precision (T6 especially):** if beat 4 cannot be
  freeze-framed into pink edge / red centre / named pocket, cut emit
  before cutting breaths. Tier 6 is a readable beat at strict
  position, per README.
- **Length fatigue:** 54s is the longest wave in the library; if
  deaths cluster in beat 4 from fatigue rather than the alternation,
  shorten beats 1–2, never the breaths.
- **Tankable red:** red owning the centre (T6) must not be brushable
  for free at full shell; plate + test climb knock past ×6 is the
  price — verify it bites before raising density.
- **HOLLOW/SHEAR:** HOLLOW must not climb through beats without
  grazing pink edges; SHEAR stack under the beat-4 centre heavy may
  delete the exam — test both specifically.
- **Beat-skip farming:** beats advance on clock; ensure early clears
  cannot stall a beat for extra graze (no respawns, wave clock 54s).
- **Boss-gate bleed:** standing bullets must be gone or grazeable-only
  by t=54; the WARNING must not arrive inside leftover red.

## Enemy placement & movement choreography

Coordinates are 360×640, origin top-left, y down; player home row
y≈550. All families below are placeholder assignments from the generic
GRAFT roster (popcorn / pod / lancer / gunship / heavy / carrier /
boss parts) — final sprites are an art-rollout decision, not a
placement one. Placement uses existing rules only; nothing here adds a
mechanic. The pocket moves because each beat's bodies move on the same
4s phrase; the breaths are empty because the bodies actually leave.

### Roster & roles
- **Lancers ×4, then ×2 (lancer placeholder)** — sweepers. Beat 1
  teaches the phrase shape with arcs; beat 4 pair re-runs the same
  arcs under layering. Pink aimed 3-way; the grazeable edge.
- **Popcorn ribbons ×12 (popcorn placeholder)** — beat 1 feeders in
  two ribbons of six; pink singles. They fill the call, then leave.
- **Gunships ×4, then ×2 (gunship placeholder)** — beat 2 crossfire
  pair + red fence pair at x=55/305; beat 4 fence pair returns.
  Bodies on the fence lines, per placement rules.
- **Pod feeder ×1 (pod placeholder)** — beat 2 carrier-role: crosses
  *through* the pocket at y=300 emitting a slow pink ring, so the
  richest graze of the beat requires being where the pod passes.
  Gold pickup on death only (gold = pickups); no cancel system.
- **Twin heavies ×2 (heavy placeholder)** — beat 3 anchors trading
  fan dominance per phrase; face-cores (heavies-and-up rule).
- **Centre heavy ×1 (heavy placeholder)** — beat 4 anchor and pink
  fan owner (T5) / red centre-stream owner (T6); face-core. The
  procession's final bearer, not a boss: no parts, no phases beyond
  the phrase, exits on clock if not killed.

### Spawn entry & formation geometry
- **Arrival 0–4s:** no enemies for the first phrase except two lancer
  scouts entering (−40,120)/(400,120) → (70,150)/(290,150) ease-out,
  firing nothing. The empty first phrase is the readable beat being
  established before it is loaded; side entries chevron-telegraphed.
- **Beat 1 (4–14s):** lancers enter in pairs at t=4 and t=9 from top
  corners (60,−50)/(300,−50), arcing to opposite mid anchors
  (290,210)/(70,210) over 3.0s (≈85px/s along arc), then exiting top
  corners. Popcorn ribbons enter t=5 and t=10 at x=90/270, six each,
  36px vertical spacing, descending @70px/s with sine sway ±24px
  (2.0s period), exiting bottom corners by beat end — ribbons pass
  beside the player row, never through its centre.
- **Beat 2 (16–26s):** crossfire gunships enter (−50,180)/(410,180)
  → anchors (95,205)/(265,205) ease-out 1.6s; fence gunships enter
  top (55,−60)/(305,−60) → (55,140)/(305,140) ease-out 1.4s, red
  fences start only once anchored. Pod enters (−45,300) at t=18,
  crosses to (405,300) linear @45px/s (10s traverse, exits during
  breath), straight through the pocket lane.
- **Beat 3 (28–38s):** heavies enter (105,−90)/(255,−90) →
  anchors **HL (105,190)** / **HR (255,190)** ease-out 2.0s, fans
  start t=30 once anchored. Formation is a wide pair with a centre
  gap at x=180 — the pocket starts centre and is pushed side to side
  by alternating dominance.
- **Beat 4 (40–50s):** centre heavy enters (180,−100) →
  **HC (180,205)** ease-out 1.8s; lancer pair re-enters on beat 1's
  exact arcs (t=41, t=45.5); fence gunships re-anchor (55,150)/
  (305,150). Familiar paths, layered timing — recognition is the
  readability.

### Phase-by-phase repositioning (tied to bullet phases)
- **Phrase shape (all beats):** call 0–1.4s (pink fan/aimed from
  anchors), answer 1.4–2.4s (red fence/price stream), cross 2.4–2.8s
  (escorts traverse or swap trail side), breath 2.8–4.0s (no new
  emission; bodies hold or drift to next phrase start). Enemies move
  on the cross; the pocket relocates then, while no new bullets are
  being born — that is what keeps T5/T6 readable.
- **Beat 1:** lancer arcs carry the pink edge from corner to opposite
  anchor; pocket follows the arc's inside. Ribbons sway through the
  call, exit on breaths.
- **Beat 2:** gunship anchors sway ±30px (4s period, phrase-locked,
  peak ≈47px/s at cross) in anti-phase, so crossfire geometry opens
  left, then right, on the beat. Pod traverse is the moving rich
  seat: grazing its ring means travelling with it across the pocket.
  Fence gunships hold x=55/305, bobbing y=125–155 anti-phase.
- **Beat 3:** heavies sway toward centre in alternation: phrase A,
  HL advances (105→140,190) with pink dominance while HR retreats
  (255→275,175) firing red price; phrase B mirrors. Pocket is pushed
  from centre to the retreating side each phrase. Advance/retreat is
  ease-in-out over the cross (2.4–2.8s is the move, hold through
  call/answer) — dominance is shown by a body coming closer, not only
  by bullet colour.
- **Beat 4:** centre heavy sways ±40px (4s phrase period) around
  (180,205); side pockets alternate opposite the sway: heavy left →
  right pocket open, and vice versa. Lancer arcs cross low through
  the closing pocket on the cross, forcing the side change; fence
  gunships bob to shorten the fence on the closing side. Throw
  through the pink fan is the paid side-change; walking the gap
  during breath is the free, slower one.
- **Breaths (14–16, 26–28, 38–40s):** emission stops at beat end;
  survivors exit on scripted paths (lancers/gunships peel to nearest
  top corner @90px/s ease-in; heavies rise straight up and out).
  Nothing new spawns. Standing pink remains grazeable — the breath
  can still pay a player who positioned for it.
- **Exit 50–54s:** emission stops t=50; centre heavy rises
  (180,205)→(180,−110) ease-in over 3.0s if alive, escorts peel
  first. Screen empty of enemies by t=53, of standing red by t=54.
  Boss WARNING owns what follows.

### Banking
Lancers bank hard into their arcs (~20° at arc apex, unwinding to
level at anchors) — bank shows arc direction before the aimed pink
does. Gunships lean toward centre while anchored, level on peel.
Heavies bank toward their advance in beat 3 (roll into the push) and
follow sway in beat 4, roll peaking at centre-crossing where pocket
alternation is imminent: the heavy's body telegraphs which pocket is
about to close. Pod does not bank — its straight, unbanked traverse is
the metronome the other motion is read against. Deliberate, readable,
no wiggle.

### Parts, death & exit
- No destructible parts; every enemy is a whole body. Killing a fence
  gunship drops its red fence for the rest of that beat (bought room,
  paid in shooting time); killing the pod ends its ring and drops its
  gold pickup where it died — in the pocket, if the player did the
  work there. No replacements inside a beat.
- Heavy death (beat 3 or 4): fan stops, hull breaks up in place;
  beat continues on clock with remaining families — killing fast
  earns a longer effective breath, never a skipped beat. Shake per
  settled rules (mid/end-boss death only — as a wave, no shake, even
  in the finale slot).
- Ignored enemies exit on script at beat end; the gauntlet cannot be
  stalled and the boss gate arrives on time regardless of kills.
- Player death: procession continues; breaths are the authored
  re-entry points, which is another reason they are never removed.

### Pressure intent
Space denied grows by beat: corners (1), sides (2), centre-outside
(3), centre itself (4, red-owned at T6). Space invited is always one
named pocket — arc inside, pod lane, retreating side, alternating
side pocket — and it relocates on the phrase cross, never randomly.
Rich seat = pocket edge nearest the pink source; safe seat = bottom
centre during breaths, poor and temporary. Stillness is punished by
the alternation arriving over a camped column in beats 3–4. The
procession denies a permanent home for 54s, then gives the whole
screen back — that return is the finale's punctuation.

### Placement notation
```
PLACE finale_procession(cycle=54s)
  ROSTER lancers 4+2, popcorn x12, gunships 4+2, pod x1,
         twin heavies x2, centre heavy x1
  SPAWN  arrival 0-4 scouts only; each beat spawns on its clock (see text)
  MOVE   phrase 4s: call/answer/cross(move)/breath(no emit 1.2s)
  ANCHOR beat2 gunships (95,205)/(265,205) sway +-30 anti-phase;
         fences x=55/305; pod (-45,300)->(405,300) @45px/s through pocket
  PHASE  beat3 heavies HL(105,190)/HR(255,190) advance-retreat alternate
  PHASE  beat4 HC(180,205) sway +-40/4s; side pockets alternate opposite
  EXIT   breaths 14-16/26-28/38-40 survivors peel, no spawns;
         50-54 emission stops, all exit, empty by 54
  DEATH  fence gunship -> fence down rest of beat; pod -> ring ends,
         gold pickup in place; heavy -> fan stops, beat clock continues
```

### Diagram (beat 4, heavy swayed left, right pocket open)
```
  x=0     55        140   180        305     360
   |    [F_L]      (HC)             [F_R]    |  fences y~150, heavy y=205
   |      | red   pink fan 11-way    |      |
   |      |        \    |    /   [pocket]   |  right pocket ~32px (T5)
   |   lancer arc ->  closing    graze edge |  alternates each phrase
   |      |                         |      |
   |                 ^ player y~550        |
```

### Tier-variant placement changes
- **GRAFT T5:** as written above.
- **Mk.II T6 (finale variant only):** same paths and phrase, stricter
  placement: beat-4 heavy sway widens to ±52px and anchor deepens to
  (180,220), so the closing pocket closes further; an extra lancer
  pair crosses low at y=340 on the cross, through the pocket's exit
  line; beat-3 advance deepens (105→150 / 255→210) narrowing the
  centre gap; pod traverse speeds to @55px/s; breaths shorten
  (phrase 1.0s, beats 1.6s, exit 3.0s) but are never removed, and red
  takes the beat-4 centre stream. Placement and red position escalate
  before raw density; this variant is never placed outside the finale
  slot.

## Build checklist
- [ ] Tier/slot: T5 final-stage last wave only; T6 finale/loop variant of that slot only, never earlier, never baseline
- [ ] Every family pre-taught earlier in the game; this wave introduces nothing
- [ ] Pink brightest, red punctuation; freeze-frame beat 4 (both variants) readability check
- [ ] 4s phrase audible in beat 4; pocket relocates on the cross, not randomly
- [ ] Breaths present at both tiers (phrase/beats/exit), genuinely empty of spawns; boss WARNING runway clear of red by t=54
- [ ] No free camp spot; beat 3–4 alternation punishes stillness
- [ ] Red cannot be tanked for free at full shell, centre stream (T6) included (plate + test climb knock past ×6)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack under centre heavy tested
- [ ] Throw-escape side-change in beat 4 + breath re-entry after death both work
- [ ] Beats advance on clock (54s anti-stall); early kills earn breath, never skip beats
- [ ] Placement choreography present; side spawns chevron-telegraphed; pod crosses through pocket
- [ ] Bot seeds clear both variants; Pat flight gates feel, readability and camping

## Simulator / proof
Shared `pattern-library-simulator.html` is the intended proof surface
(enemies drawn moving on placement paths, synchronised to phases);
this entry is not yet in the simulator or catalog — adding it is a
separate catalog commit. Static tool ≠ feel verdict.
