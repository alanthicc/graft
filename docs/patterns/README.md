# GRAFT Pattern Library

Reference library for crafting stages, waves, bullet patterns and boss
encounters. Pat approved this packaging 2026-12-31 after the Suture
Metronome pilot: *"package this in a way that Claude or you can later
reference it when we go looking for patterns and encounters when crafting
the stages"* with a difficulty tier 1–6, tier 1 good for stage 1.

**How to use:** when crafting a stage, search this index by tier, stage
and role first (table below / `catalog.json`), pick a pattern whose tier
matches the slot, then open its entry for notation, pink/red jobs, **enemy placement &
movement choreography** and the build checklist. Classics are a foundation, not a template: every entry
records its inspiration and how GRAFT's pink/red system changes the
pattern's job. Pat's flight is the feel verdict; a catalogued pattern is
not approved for production until he flies it in game.

## Difficulty tiers 1–6

Tier = the skill a pattern *demands*, not how much it hurts. Rate by the
hardest sustained demand, not the average. A pattern with one tier-5
second inside a tier-3 cycle is tier 5 unless that second is an authored
release/escape window.

| Tier | Stage home | Density (bullets/s emitted, on-screen) | Speed (px/s, 360×640) | Lanes / streams | Safe pocket | Reaction window | Red share & price | Greed pressure | Teaching load |
|---|---|---|---|---|---|---|---|---|---|
| **1 — First lesson** | Stage 1 early | ≤25/s, ≤60 on screen | 80–110 | 1–3, one idea | ≥120px wide, obvious | ≥1.5s to read & move | 0–10%, red shown not priced | None; holding never punished | Teaches one rule (pink ride *or* red price) |
| **2 — Stage 1 boss / stage 2 intro** | Stage 1 late, stage 2 early | 25–65/s, ≤140 | 105–130 | 3–6, one family | 80–120px, moves slowly | 1.0–1.5s | 10–25%, fence only | Optional graze climb, safe to ignore | Combines a taught rule with movement |
| **3 — Standard** | Stage 2–3 | 65–90/s, ≤200 | 125–150 | 6–10, two families | 55–80px, moves on a beat | 0.8–1.0s | 20–35%, red prices the outside | Holding pays, throwing relieves | No new rule; first combinations |
| **4 — Demanding** | Stage 3–4, mid-boss | 85–115/s, ≤260 | 140–165 | 8–12, overlapping | 40–55px, narrows | 0.6–0.8s | 30–45%, red prices greed (climb cut) | Rich seat is dangerous seat | Assumes pink/red/throw fluency |
| **5 — Severe** | Stage 4–5, end boss phase | 110–150/s, ≤340 | 160–190 | 10–16, layered | 28–40px, must be tracked | 0.45–0.6s | 35–50%, red inside the ride | Holding is a dare; release windows authored | No teaching; execution + greed judgement |
| **6 — Finale / rival / loop** | Final boss, rival return, loop | 140+/s or precision-equivalent | 180+ or strict-position | Layered + aimed | <28px or position-locked | <0.45s, memorised beat | Red can own the centre | Full-shell dare is the score line | None; mastery exam |

Notes:
- Density alone does not set tier. Continuous lanes with a moving pocket
  (Suture Metronome) rate higher than the same bullet count in discrete
  rings, because there is no gap to rest in.
- Speed is judged at the player row, not the muzzle.
- If red can be tanked for free at full shell, the greed column is lying:
  re-price (climb cut) before raising density.
- Every tier ≥3 pattern needs an authored breath/release beat or a
  throw-escape window. Tier 1–2 patterns need a visible safe home.

## Stage placement guidance

- **Stage 1:** tier 1 waves, tier 2 mini-boss/boss. One new rule per
  section; red taught as danger before it prices anything.
- **Stage 2 (High Orbit's neighbourhood):** tier 2–3 waves, tier 3
  mid-boss, tier 4 end-boss phases with tier 2 breaths between.
- **Stage 3:** tier 3 baseline, tier 4 peaks. First layered patterns.
- **Stage 4:** tier 4 baseline, tier 5 boss phases.
- **Stage 5 / finale:** tier 5 baseline, tier 6 rival/final phases only,
  always with a readable beat — tier 6 is precision, not noise.
- A stage's *average* tier should sit one below its boss's peak tier.
- Never introduce a pattern above the stage's tier to teach it; use its
  Teaching variant (one tier down) first sighting, full tier on return.

## Enemy placement & movement (required in every entry)

Pat, 2026-12-31: *"I want enemy placement included in these. Where they
move as the pattern progresses."* A bullet pattern without enemy
choreography is half a design: the pocket moves because enemies move.

Every entry must carry an **Enemy placement & movement choreography**
section with: roster/roles, spawn entry points + timing, formation
geometry, movement paths/anchors/waypoints in 360×640 coordinates with
speeds and easing, banking (deliberate/readable — toward travel, following
fire sweeps, no wiggle), phase-by-phase repositioning tied to the bullet
phases, carrier/part movement, exit/despawn/death effects, player
pressure intent (space denied vs invited), a `PLACE/SPAWN/MOVE/ANCHOR/
PHASE/EXIT` notation block, an ASCII placement diagram, and how placement
changes per tier variant. The shared simulator draws the enemies moving
on their paths, synchronised to the pattern phases, so placement can be
judged before anything is built in Godot.

Placement rules of thumb:
- Escalate placement before density: a faster anchor or a second carrier
  crossing raises tier more honestly than +20% emit.
- Enemies that fence (red) sit where their body also denies space;
  feeders (pink) cross the player's row lanes so ignoring them costs.
- Carriers cross *through* the pocket, never behind the boss: the cancel
  breath must be earned by position.
- Boss parts reposition when siblings die; a static boss with changing
  bullets is a turret, not an encounter.
- Every spawn from a side edge is telegraphed; every exit leaves the
  authored breath actually empty.

## Find patterns — waves and bosses are separate

- **Enemy waves:** [waves/README.md](waves/README.md) — stage waves/heavy wave encounters (16)
- **Boss encounters:** [bosses/README.md](bosses/README.md) — boss/mid-boss/rival (12)

Pat, 2026-12-31: keep waves and bosses in separate files, not mixed. Hybrids: primary folder + crosslinks in `catalog.json`, never duplicated.

## Catalog

| ID | Pattern | Role | Tier(s) | Stage home | Inspiration | Entry |
|---|---|---|---|---|---|---|
| PAT-001 | Suture Metronome | rival/heavy boss phase | **Teaching T2 · GRAFT T4 · Mk.II T5** | stage 1 boss / stage 2 intro | Battle Garegga Black Heart vulcan trap (abstracted, not measured timings) | [suture-metronome.md](bosses/suture-metronome.md) |
| PAT-002 | Ribbon Lesson | stage wave / teach | **Teaching T1 · GRAFT T2** | stage 1 early → stage 1 late | Psyvariar buzz/graze-first stage design (abstracted) | [ribbon-lesson.md](waves/ribbon-lesson.md) |
| PAT-003 | Growing Armour | stage wave / power fantasy | **Teaching T2 · GRAFT T3** | stage 1 late → stage 2 | Batsugun transformation/level-up waves (abstracted) | [growing-armour.md](waves/growing-armour.md) |
| PAT-004 | Staggered Confession | stage 1 boss / teach parts | **Teaching T2 · GRAFT T3** | stage 1 boss → stage 2 boss | Battle Garegga Nose Laughin staggered destructible parts (abstracted) | [staggered-confession.md](bosses/staggered-confession.md) |
| PAT-005 | Restream Meadow | stage wave / ride+release | **GRAFT T3 · Mk.II T4** | stage 2-3 wave | Mushihimesama Futari stage 4 streaming + bullet-cancel carriers (abstracted) | [restream-meadow.md](waves/restream-meadow.md) |
| PAT-006 | Breathing Reliquary | mid-boss / release | **Teaching T3 · GRAFT T4** | stage 2-3 mid-boss | Battle Garegga Mad Ball active/dormant rhythm (abstracted) | [breathing-reliquary.md](bosses/breathing-reliquary.md) |
| PAT-007 | Two-Colour Gate | stage wave / fence | **Teaching T3 · GRAFT T5** | stage 3 wave → stage 4 | Ikaruga polarity waves (abstracted, no switch imported) | [two-colour-gate.md](waves/two-colour-gate.md) |
| PAT-008 | Slow Bloom Ledger | heavy / squeeze+release | **GRAFT T4 · Mk.II T5** | stage 3-4 heavy | ESPGaluda Kakusei bullet-cancel scoring (abstracted, no slow-mo imported) | [slow-bloom-ledger.md](waves/slow-bloom-ledger.md) |
| PAT-009 | Point-Blank Tithe | heavy / greed | **GRAFT T4 · Mk.II T5** | stage 4 heavy | Ketsui proximity chip scoring (abstracted) | [point-blank-tithe.md](waves/point-blank-tithe.md) |
| PAT-019 | Crosscurrent School | stage wave / teach movement | **Teaching T1 · GRAFT T2** | stage 1 early → stage 1 late/stage 2 intro | Gradius/TwinBee crossing formation waves (abstracted) | [crosscurrent-school.md](waves/crosscurrent-school.md) |
| PAT-020 | Sniper's Confessional | stage wave / aimed reading | **Teaching T2 · GRAFT T3** | stage 1 late/stage 2 early → stage 2-3 | Raiden sniper tanks behind escorts (abstracted) | [snipers-confessional.md](waves/snipers-confessional.md) |
| PAT-021 | Carrier Convoy | stage wave / carrier+escorts | **Teaching T2 · GRAFT T3** | stage 2 early → stage 2-3 | Batsugun Jupiter carrier-spine as wave (abstracted) | [carrier-convoy.md](waves/carrier-convoy.md) |
| PAT-022 | Moai Gate Run | stage wave / fence+gate | **GRAFT T3 · Mk.II T4** | stage 2-3 → stage 3-4 | Gradius II Moai gates (abstracted, enemies form gates) | [moai-gate-run.md](waves/moai-gate-run.md) |
| PAT-023 | Stream Sit Stream | stage wave / streaming | **GRAFT T2 · Mk.II T3** | stage 2 early → stage 2 late/stage 3 intro | Touhou PCB Phantasm streaming (abstracted) | [stream-sit-stream.md](waves/stream-sit-stream.md) |
| PAT-024 | Squeeze and Release | stage wave / squeeze+release | **GRAFT T3 · Mk.II T4** | stage 3 wave → stage 3 peak/stage 4 intro | Progear stage 2 clump rhythm (abstracted, no jewel conversion) | [squeeze-and-release.md](waves/squeeze-and-release.md) |
| PAT-025 | Sidewinder Ambush | heavy wave / flank | **GRAFT T3 · Mk.II T4** | stage 3 heavy wave → stage 4 intro | Ketsui/DoDonPachi side-entry heavies (abstracted) | [sidewinder-ambush.md](waves/sidewinder-ambush.md) |
| PAT-026 | Spiral Shepherd | stage wave / spiral herd | **GRAFT T4 · Mk.II T5** | stage 4 wave → stage 5 pre-boss | Mushihimesama Futari spirals (abstracted) | [spiral-shepherd.md](waves/spiral-shepherd.md) |
| PAT-027 | Crossfire Procession | heavy wave / kill order | **GRAFT T4 · Mk.II T5** | stage 3 late → stage 4-5 | Ketsui/Akai Katana late-stage crossfire (abstracted) | [crossfire-procession.md](waves/crossfire-procession.md) |
| PAT-028 | Finale Procession | final wave / gauntlet | **GRAFT T5 · Mk.II T6** | final stage → finale/loop only | Futari/Ketsui final-stage waves (abstracted) | [finale-procession.md](waves/finale-procession.md) |
| PAT-010 | Cathedral of Parts | end-boss phase / parts | **GRAFT T4 · Mk.II T5** | stage 4 boss | Radiant Silvergun multi-part boss + colour chain discipline (abstracted) | [cathedral-of-parts.md](bosses/cathedral-of-parts.md) |
| PAT-011 | Spirit Ledger | boss phase / throw-escape | **GRAFT T4 · Mk.II T5** | stage 4-5 boss phase | Akai Katana Shin phantom katana tunnel (abstracted) | [spirit-ledger.md](bosses/spirit-ledger.md) |
| PAT-012 | Queen’s Rosary | finale boss phase | **GRAFT T5 · Mk.II T6** | stage 5 boss / finale | Mushihimesama Futari Queen/Spiritual Larsa pod circle (abstracted) | [queens-rosary.md](bosses/queens-rosary.md) |
| PAT-013 | Little Executioner | rival / true-final phase | **GRAFT T5 · Mk.II T6** | finale / rival return | DoDonPachi Hibachi + Ketsui Evaccaneer DOOM small rival TLBs (abstracted) | [little-executioner.md](bosses/little-executioner.md) |
| PAT-014 | Harbour Bell | stage 1 boss / first lesson | **Teaching T1 · GRAFT T2** | stage 1 boss | Classic first-boss big core, Raiden/Gradius (abstracted) | [harbour-bell.md](bosses/harbour-bell.md) |
| PAT-015 | Gate of Mouths | gate boss / route commitment | **Teaching T2 · GRAFT T3** | stage 2 boss | Gradius Moai gates (abstracted) | [gate-of-mouths.md](bosses/gate-of-mouths.md) |
| PAT-016 | Twin Mirrors | twin boss / mirror duel | **Teaching T3 · GRAFT T4** | stage 3 boss | Radiant Silvergun Penta twin mirrors (abstracted) | [twin-mirrors.md](bosses/twin-mirrors.md) |
| PAT-017 | Spiral Abbess | end boss / spiral rose | **Teaching T3 · GRAFT T4 · Mk.II T5** | stage 3 boss opening | Mushihimesama/ESPGaluda spiral bosses (abstracted) | [spiral-abbess.md](bosses/spiral-abbess.md) |
| PAT-018 | Last Lighthouse | finale boss / survival beacon | **GRAFT T5 · Mk.II T6** | stage 5 finale | Touhou survival + Progear final (abstracted) | [last-lighthouse.md](bosses/last-lighthouse.md) |

Shared simulator: [pattern-library-simulator.html](pattern-library-simulator.html) (all 28 selectable, Waves/Bosses filter, enemies drawn moving on their placement paths in phase; PAT-001 also has its own abstract-vs-translation simulator). Machine-readable index: [catalog.json](catalog.json). Search by `tier`,
`stage_home`, `role`, `tags` (e.g. `sweep`, `fan`, `pink-ride`,
`red-fence`, `throw-escape`, `metronome`).

## Adding a pattern

1. Copy [ENTRY-TEMPLATE.md](ENTRY-TEMPLATE.md) to `waves/<slug>.md` or `bosses/<slug>.md` — waves and bosses never mixed; hybrids primary folder + crosslink.
2. Rate every variant separately against the tier table; record the
   sub-scores (density/speed/pocket/reaction/red/greed/teaching), not
   just the headline tier.
3. Write the enemy placement & movement choreography section (roster,
   spawns, paths/anchors/waypoints, phase repositioning, exit/death,
   pressure intent, placement notation + ASCII diagram, tier changes).
4. Record inspiration + sources and the honest limit (abstraction vs
   measured timings). Translate, don't copy: state what pink does, what
   red does, where the throw-escape is.
5. Include Claude-buildable notation in 360×640 terms and a simulator
   or freeze-frame proof where possible.
6. Add the catalog row + `catalog.json` entry in the same commit.
7. Status starts `catalogued`; `in-game` only after Claude builds it,
   `pat-approved` only after Pat flies it.

## Build checklist (any pattern)

- [ ] Tier matches the stage slot; Teaching variant used on first sighting
- [ ] Pink brightest, red punctuation; freeze-frame readability check
- [ ] No free camp spot; stillness punished; boss clock anti-stall where relevant
- [ ] Red cannot be tanked for free at full shell (climb price bites)
- [ ] HOLLOW cannot climb without grazing; SHEAR stack tested
- [ ] Throw-escape / release beat exists at tier ≥3
- [ ] Enemy placement choreography present; pocket moves because enemies move; side spawns telegraphed; exits leave the breath empty
- [ ] Bot seeds clear; Pat flight gates feel, readability and camping

## Expansion 2026-12-31 (Pat: dig deep)

Twelve entries added (PAT-002–013) covering tiers 1–6, stage waves and
boss phases, jobs teach/ride/fence/squeeze/release/rival/finale. Curation
rule: every entry has a named pocket, a timed squeeze and a priced breath;
density alone never earns a place. Bench (not catalogued): Raiden aimed
streams (covered by Restream), Gradius terrain gates (needs terrain system
decision), Touhou spell-card naming (ceremony, not geometry), Deathsmiles
horizontal lanes (GRAFT is vertical). All catalogued, none in production;
Pat's flight gates any build.

### Bench for next expansion (researched 2026-12-31, not yet catalogued)
- Ikaruga Uzura — inside-the-wheel orbital boss, kill order speeds the wheel.
- Radiant Silvergun Penta — twin mirror ships, player's own gun shapes pink vs red (T6 rival exam candidate).

Placement pass 2026-12-31 (Pat's request): all 13 entries gained enemy placement & movement choreography; catalog schema v3 requires a `placement` block per pattern; shared simulator now shows enemies moving synchronised to phases.

Boss expansion + separation 2026-12-31 (Pat: do bosses too, keep waves/bosses separate): library restructured into `waves/` (6) and `bosses/` (12); five new bosses PAT-014–018 (Harbour Bell T1/2, Gate of Mouths T2/3, Twin Mirrors T3/4, Spiral Abbess T3/4/5, Last Lighthouse T5/6). Catalog schema v4 carries `type` + path per pattern.

Waves expansion 2026-12-31 (Pat: find more for the waves): ten new waves PAT-019–028 (Crosscurrent School T1/2, Sniper's Confessional T2/3, Carrier Convoy T2/3, Moai Gate Run T3/4, Stream Sit Stream T2/3, Squeeze and Release T3/4, Sidewinder Ambush T3/4, Spiral Shepherd T4/5, Crossfire Procession T4/5, Finale Procession T5/6) — waves now 16, bosses untouched at 12. Bench Touhou/Moai/Progear/Batsugun-Jupiter items catalogued as waves; Uzura/Penta remain bench bosses.
