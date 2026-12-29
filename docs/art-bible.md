# GRAFT Visual Bible v1.0

**Owner / final creative authority:** Pat  
**Baseline:** 2026-12-29 | Cross-chat, cross-agent production handoff  
**Scope:** Visual identity, original enemy and player design, construction, movement, damage, combat readability and art-production gates. This is not a replacement for the gameplay spec or a claim that all assets are finished.

## 0. Start here (for every new chat or collaborator)

Read this file before generating or implementing GRAFT art. Read the current repository's AGENTS.md and the relevant active issue/branch before editing code. Do not assume the previous chat's conversation history is available. Treat **LOCKED** as approved direction or existing project rules, **DIRECTION** as a director recommendation to validate with Pat, **LAB** as evidence or an experiment, and **RETIRED** as not a production target. If an explicit newer decision from Pat conflicts with this document, record the change rather than silently maintaining two canons.

**One-sentence brief:** GRAFT is an original, high-end vertical bullet hell about sophisticated alien war machines whose biology, engineering and ceremonial craftsmanship are one coherent design language.

**Current next assignment:** Replace the Lancer's visual design first; revise the Diver next. Keep the existing gameplay roles until Pat authorizes a gameplay change. Do not spend substantial time on final rigging, cloth simulation, or damage physics for a design that has not passed the visual gate.

**Carry this into a new chat:** “Read GRAFT Visual Bible v1.0 in alanthicc/graft, branch chatgpt/art-bible, docs/art-bible.md. Use that as the shared visual baseline and read the current AGENTS.md. Apply LOCKED rules, distinguish lab ideas from approved art, and tell me what you are preserving, changing, and deferring. Do not infer approval or change the shared runtime.”

## 1. Creative north star

**LOCKED**
- Original dark, mature, 1990s OVA-inflected science fiction. Zeiram / Iria: Zeiram is the primary visual reference; Guyver is secondary. These are references for design principles, not assets to trace or characters to reproduce. The game must have its own silhouettes, structures, world and iconography.
- GRAFT's enemy ships are sophisticated grown or engineered war machines, not random monsters, conventional fighters with organic decals, or interchangeable futuristic robots.
- Commercial-quality presentation: purposeful forms, convincing material transitions, authored animation, beautiful intense and readable bullet patterns. Not simply more texture, more detail, more glow or more mechanics.
- Distinct level families. A new level should not use simple recolors of the previous level's roster as its default. Reuse a unit when its relationship is meaningful, not to fill space.
- Visual complexity must reward close inspection without damaging the first read.

**DIRECTION:** The Hunter (player) expresses an elegance we recognize; alien opposition expresses an elegance we do not yet understand. Old-world craft and advanced function coexist. The tone can move from austere to ceremonial and from predatory to architectural without changing the universe.

The references emphasize strong silhouette, layered structural surfaces, restrained face-like features, dark flexible tissue or cloth against hard armor and culturally intentional detail. The shape and the materials tell the same story. Do not make the distinctive hat, helmet, mask, chest emblem or exact anatomy of a referenced character into a GRAFT template.

## 2. Permanent design disciplines: Pressure / Shroud / Votive

**LOCKED framework.** These are complementary lenses, not three enemy factions, mandatory ingredients, level assignments, or texture presets. An enemy may emphasize one; the others can be quiet or implied. All are tools to create form that makes sense.

| Discipline | Design question | Useful expressions | Common failure |
|---|---|---|---|
| **Pressure** | Where does the living or mechanical force originate, travel, and discharge? | Strained membrane, compression chambers, folded armor, tendon or cable under tension, venting, contraction, pulse, weight under load | Random exposed flesh, gratuitous growths, organs without a function |
| **Shroud** | What does the silhouette communicate, and how does the body occupy and move through space? | Concealed structure, broad or tapering masses, swept and layered fins, flexible trailing material, negative space, controlled reveal, distinct resting and banking profiles | Every ship wearing a cape; cluttering hitboxes; decorative fins without articulation |
| **Votive** | What does the construction communicate about an alien society, purpose, rank or craft? | Deliberate geometric framing, fitted armor, deliberate repetition, joinery, restrained ornament, ceramic or metallic surfaces, lucid focal points | Generic gold filigree, repeating faces or identical ceremonial symbols on everything |

Do not mechanically assign a fixed percentage of each. Ask what the unit does, which design discipline leads, and how the other two support it.

## 3. Construction spectrum: Grown / Grafted / Manufactured

**LOCKED:** Organic and manufactured are not incompatible categories. They are expressions of the same civilization's construction logic. Pat specifically raised the concern that a wholly flesh-based creature followed by a wholly machined craft could feel like two unrelated games. Retain a recognizable trace of the other end, especially in structure, motion and function. No fixed 50/50 quota.

| Position | What it looks like | Integrating clue |
|---|---|---|
| **Grown** | Biomaterial dominates; irregularly refined curves; firm shell over supple or pressurized interior | Ordered growth, engineered seams, fitted interfaces, self-aligning plates, clearly purposeful weapon geometry |
| **Grafted** | Soft and rigid structures visibly interlock; anatomy, hinges and channels share the same load paths | Attachments that look grown into or manufactured around their counterparts; neither layer feels pasted on |
| **Manufactured** | Precision, repeated modules, articulated panels, smooth ceramics or metal, clear construction hierarchy | Convincing living seals, nerve/cable-like pathways, adaptive flex, asymmetric wear or growth, biological logic in even a very rigid chassis |

The spectrum concerns **construction**, not allegiance or difficulty. A largely manufactured war machine can sit alongside a mostly grown one if both share craft, material relations, functional gestures and a coherent lighting/render system. Do not use the same face, rib-like decoration, pink flesh or amber orb as a compulsory family marker. Anatomy can be understood through negative space, hinges, apertures, the way it opens, and the way it fails.

**DIRECTION:** Explore machinery as deeply as the organic language. Investigate optical instruments, ceramic shutters, piston-driven or flexure joints, pressure housings, paired stabilizers, interlocking plate locks, wound-metal or braided interfaces, and articulated bridges. Translate principles into original structures; never just put an engine on a monster.

## 4. Form and materials

### Silhouette and hierarchy (LOCKED)
- Frame the unit for the in-game top-down vertical camera first. Read direction, threat and role at actual sprite size. Set one recognizable main body and a small number of clear secondary masses. Use negative space deliberately.
- Art should read before text labels, effects or animation. No clutter filling every void. Know what holds each part and where its force goes. Mostly symmetric when the role requires balance; deliberate asymmetry is welcome when function explains it.
- Every face-like element must earn its place. Popcorn/small fliers stay faceless (existing project rule); face-cores may be used on heavies and larger units, but not automatically. No generic skulls, exposed teeth, claws, hats, or ornamental human anatomy as a shortcut to alien identity. No rib or ribcage armor anywhere; this does not prohibit the Ossuary's spine-shaped bullet writing.
- No floating parts without a gameplay- or world-justified physical relationship; no flat pasted-on embellishments.
- Detail should subordinate to the big shape; prefer two or three clear material zones over a uniform layer of noisy texture.

### Material families (DIRECTION, not a list every asset must use)
- Pale eggshell, ceramic/chitin, bone-like mineral or cool lilac-gray shell: distinct fitted armor surfaces, broad sheen and edge shaping.
- Charcoal lacquer, old blackened bronze or dark precision metal: controlled material reflections, quiet recesses, sharp transitions; do not turn bronze into bright pickup-gold.
- Dark wine-toned elastic structures or fine lengthwise tissue at actual joints: compress or stretch only where anatomy permits; not mandatory on every ship.
- Membranes, braided fibers, woven or torn cloth, tassels and charm assemblies: where function, ritual or the movement signature justify them. Selected player/hero/boss ornament is intentional. Small craft need restraint.
- Optics, shutters, pressure chambers, polymer-like seals and repeated precision segments: the manufactured end has its own vocabulary, not merely metal recolors.

One region, one dominant texture. Dense page-like plates, overlapping roof-tile scales, concentric growth rings, packed porous surfaces, smooth lacquer, taut membrane and fine striations may be selectively useful. These are optional physical expressions, not generic surface noise. Do not put fragile cloth or skin behavior onto rigid bone or armor.

### Palette and combat hierarchy (LOCKED, from AGENTS.md)
| Reserved visible signal | Meaning |
|---|---|
| Pink | Graftable enemy bullets; graftable laser edge where appropriate |
| Red | Non-graftable enemy threat |
| Cyan | Player |
| Gold | Pickups |
| Amber | Enemy glow/charge |
| Neutral dark backgrounds and body materials | Stage and craft, subordinate to combat |

Do not use reserved signal colors as ordinary enemy body pigment. Muted material bronze is not a luminous yellow/gold pickup. Amber glows should be localized and purposeful. Enemy bullets must be the screen's brightest things, even during a reveal or break. Backgrounds stay darker than bullets. Lighting has a hot center and falloff when appropriate, never an indiscriminate flat colored disk. Use authored shape/light rather than oversized bloom.

Blackened bronze is Pat's approved UI direction over the earlier blue direction; it is not a requirement that every world object be bronze.

### Composition and rendering (LOCKED existing production constraints)
- Top-down asset art, consistent light direction (older approved sprite prompt uses top-left), readable shaded volumes, clean separation. Preserve the game's pre-rendered bio look and shared pixel-size convention: one art pixel = two screen pixels; whole-number scales only. No freely rotating raster sprites for banking; author turning frames. Respect the live renderer and inspect actual gameplay.
- No labels, watermarks, environmental scenery or shadows in deliverable sprite assets. Follow current manifest, alpha/keying and cutter workflow. Historical generation used plain flat magenta #FF00FF outside the silhouette with a clear margin; don't confuse this background key with permitted body color. Confirm pipeline before export.
- Raw source studies remain outside shipped runtime assets. A pretty concept board is not a verified sprite, and generated assets must be original.

## 5. Player: Hunter

**LOCKED identity/per Pat's feedback**
- Distinct, feminine-leaning figure/waist; elegant sweep rather than a stock fighter or literal person.
- Trailing sashes and the moving charm belt communicate direction, momentum and a sense of hand-crafted ritual.
- Wings should react to banking and rolling like a bird's wings, with responsive articulation, not flat whole-image tilt.
- In Focus, the nose prongs snap together and the wings fold down and inward. Focus is a visible change of configuration, not just a color swap.
- At gameplay size the central heart must remain distinguishable and the true collision footprint and readability are game rules, not the literal outline of all trailing ornament.

**DIRECTION / refine, not a finalized rig:** Larger engines carried higher near the hips; evaluate sash length at camera scale and keep cloth clear of the hit area and pink/red pattern reading. Preserve the things Pat loves before trying wholesale redesigns.

## 6. Enemy language, roster and combat role

Enemy silhouettes should predict how they fight. A screen-like defender, interception unit, line-pressure attacker, carrier and larger architecturally complex threat should not be versions of one body. Do not force humanoid silhouettes on all craft; use generous differences in proportions, orientation, mass and articulation. Cohesion is shared physical logic, not identical parts.

| Unit / subject | Status at handoff | Direction |
|---|---|---|
| Kagura and Ossuary | Existing in-game visual reference points | Quality benchmarks and family consistency, not a kit to clone repeatedly. |
| Admiral | Existing art protected by current repo notes | Do not redesign without Pat's explicit approval. |
| Lancer | **RETIRED visual design; Pat explicitly dislikes it and wants it replaced** | First visual redesign. Preserve its gameplay role and the existing line-pressure/beam behavior until separate authorization. |
| Diver | Current appearance is not accepted as final aesthetic | Second redesign. Keep fast interception/diving role; avoid sinking time into the obsolete model's rig or elaborate damage. |
| Pod | DIRECTION: review/refine | Preserve recognizable role, simplicity and small-size readability; no compulsory face. |
| Spear / Shell / Gunship | DIRECTION: audit against updated visual framework | Preserve current gameplay and useful art where it fits; no unapproved wholesale replacement. |
| Jade / Ceramic Screen | LAB benchmark candidates selected for study | Test what distinguishes the organic and manufactured expressions. Not production-locked assets or automatic roster additions. |
| Ivory Flanker / Lattice Carrier / Optical Skimmer | LAB concepts | Candidate reference language; no mandatory inclusion. |
| D.01 | LAB independent flight experiment | Do not confuse it with accepted enemy art or live gameplay. |

Roster names are project identifiers, not final lore, and may evolve. The active stage is High Orbit, unnumbered until Pat decides the story order. Use the current active branch and timeline for precise implementation details. This handoff does not override them.

## 7. Animation is a design language, not polish pasted on afterward

**LOCKED:** Things move like what they are made of. Bone/armor move as rigid plates: hinge, crack, slide or rotate at meaningful joints. Flexible material (cloth, sinew, flesh), smoke and flame bend and trail. Do not animate rigid armor like rubber. Start from the encounter and its intended feeling, not from a feature demo.

**DIRECTION / experimental motion axes** (separate from Pressure/Shroud/Votive and the construction spectrum):
- **Mass:** inertia, purposeful lead-in, recovery, heavy pivots and weighted changes.
- **Flow:** bank, counter-bank, articulated fins, delayed cloth, follow-through and smooth changes of curvature.
- **Precision:** abrupt deliberate locks, exact alignment, measured movements, paired emitters and synchronized assembly.

A machine can shift its movement emphasis by state; a ceremonial guardian can be Mass-dominant, a scout Flow-dominant, a highly engineered screen Flow/Precision. These are motion descriptors, not gameplay classes. Compare alternate profiles on the same chassis and the same path before interpreting visual differences.

**Recommended initial motion spec per asset**
1. Cruise: an unmistakable traversal silhouette and speed.
2. Approach / bank: correct leading motion in the major body, secondary fins or shells countering, tertiary soft material following with delayed momentum.
3. Attack anticipation: pose or aperture that reveals the reason for the attack.
4. Discharge and recover: meaningful rigid movement or soft-body response; visual telegraph is not confused with hazardous bullets.
5. Hit / death: recoil, visible part-specific reaction, shared effects pipeline. No private explosion system.
6. Squadron: choose synchronized, staggered or coordinated gestures to make formations feel intentional. A collective lock belongs where there is a true encounter beat.

Avoid idle wiggle, same-loop flapping on every class, constant screen shake, arbitrary jitter and exotic simulation before silhouette and motion grammar pass. Preserve crisp response, projectile placement and timing. Existing camera/gameplay rules: shake only at permitted boss death or player hit; slow motion only on final boss death; bullets clear only with the full white flash; no text cards during combat.

## 8. Functional damage

**DIRECTION / valuable investigation, not yet a universal feature.** Pat asked whether destroying a wing could make an enemy move erratically or lose control. This is a strong fit for a game about integrated structures. The response should follow the missing part's purpose; damage is not merely a scorch texture.

| Missing / damaged function | Visual response candidate | Gameplay candidate (requires separate approval) |
|---|---|---|
| Stabilizer / wing | Asymmetric bank, compensation by intact side, trailing or sputtering remnant | Bounded lateral drift, shortened patrol or deliberate retreat |
| Armor panel | Clean readable break, newly exposed joint/surface, altered opening pose | Vulnerability or attack emitter exposure if meaningful |
| Emitter | Recoil asymmetry, missing charge, pressure leak | Remove the corresponding attack source; never accidentally turn safe color cues into danger |
| Full core/body | Shared, weighty death effect | Existing score, pickup and clearing rules |

Implement as authored, deterministic state transitions first. Separate hitboxes/attack logic from visual recoil. A damaged enemy should become legibly impaired, not unpredictable screen garbage. No sudden unavoidable paths, invisible projectiles, random threat upgrades or geometry that conceals pink/red. A destroyed decorative cloth piece is not a changed hitbox. A break should not require full real-time aerodynamic or cloth simulation.

**Gate:** Revisit on a visually approved mid-sized, modular enemy whose part loss is meaningful. Isolate intact vs damaged with a matched encounter, camera, seed/timeline and controls. Observe silhouette, danger readability and player agency at speed. Do not make these changes to Lancer or Diver's obsolete models; Diver may never live long enough to benefit from expensive part damage. Preserve existing Shell behavior until an approved alternative has evidence. Earlier Split Shell timing and attack-count comparisons are experiments, not a rollout instruction.

## 9. Combat aesthetics in context

**LOCKED gameplay anchors (read current live design docs/code for exact implementation):**
- GRAFT is a vertical bullet hell, not an animation viewer. Graze pink to graft armor; the player manages Fever, Chain and Overgrowth. Red is never graftable. The heart is the player hit area. Do not alter economy or timing to fit an art study.
- Dense and deliberately written patterns, often many slow readable bullets, not indiscriminate fast aimed shots. Pink is ink, red is a blade that leaves a door. Pink and red encourage a meaningful choice rather than a solid wall in front of the reward.
- The writing suits the enemy. A body built for sweeping flow may draw arcs; a framed weapon may write precise lines or repeated rings. No generic pattern palette applied to every enemy. Individual drops, figures and color roles follow the established game rules.
- Continuous stage encounter flow; no premature boss-style alarm, name card, silence or bar before the final boss. Respect existing encounters. Music follows the fight; player actions never need to be timed to music.

Use the game camera with movement, dense patterns and actual neighbors to evaluate, not a high-resolution isolated illustration. Art, motion and shot origin must agree with one another without reducing the player's ability to read a path.

## 10. Production process and usage discipline

### A. Define the role (one brief)
What should the player recognize, fear or exploit? Where is the main force coming from? What is its construction position and leading discipline? Which shape is different from its neighbors?

### B. Explore silhouettes cheaply (one board)
Six small silhouettes at the same scale are usually more informative than six finished renders. Compare two or three structural approaches; no texture detail yet. Be ruthless about repeated fins, central masks and generic fighter shapes. Use one focused annotated board, not multiple unrelated art dumps.

### C. Approve one shape before spending
Pat selects or requests revision. Render one front/top-down production-oriented candidate with clear margins, material zones and visible part boundaries. Show the actual gameplay-scale size and comparison to neighboring units. No full rig before acceptance. Concept selection is not necessarily final asset approval.

### D. Rig only what the approved design needs
Separate major body, functional panels/emitters, moveable fins and soft appendages if justified. Author bank/open/focus frames; use restrained secondary motion. Prototype damage only after the intact asset passes. Reusable techniques are useful, but do not alter shared runtime without the appointed writer.

### E. Integrate and test
Inspect the actual scene with bullets and backgrounds. Verify size, reference orientation, frame bounds, collision, emitters, timing, performance and existing rules. Pat sees every visual change in-game before it is committed to production. Use current project digests, tests and screenshot tooling instead of re-reading long source files. Confirm existing explosion system and shared art manifest.

### F. Record the decision
Update the decision log here and the owning GitHub issue with scope, changed assets/files, one comparison image or evidence link, approval status and next action. Stop iterating when the approval is sufficient. If the design is rejected, salvage general lessons, not an expensive obsolete rig.

**Practical acceptance checklist**
- [ ] Role and forward direction read at in-game scale; silhouette distinguishable among existing units.
- [ ] Construction logic coherent within the Grown–Grafted–Manufactured spectrum.
- [ ] Leading discipline and material zones have purpose; rigid and flexible pieces behave correctly.
- [ ] Original design, no copied character/vehicle shapes, no forbidden anatomy or reserved palette misuse.
- [ ] Distinct where needed, united with the GRAFT world rather than duplicated from other families.
- [ ] Pattern clarity, attack origin, hit area and visual noise tested in the real encounter.
- [ ] Pat approved the relevant gate; correct shared-runtime owner; tests/evidence attached.
- [ ] Deferred ideas clearly marked; no accidental new gameplay canon.

## 11. First production assignment: Lancer replacement

**DIRECTION, recommended next step.** Do not refine the rejected Lancer image. Treat the old asset as a functional placeholder only.

1. Inspect current Lancer encounter behavior and existing size/attack origin from the active source. Do not change its numbers, beam behavior, wave schedule or scoring.
2. Produce one board with six distinct silhouettes (two per exploration direction): **A. grown instrument**, **B. armored precision engine**, **C. ceremonial warform**. These are temporary concept categories, not permanent world factions. B and C are promising directions, not a predetermined winner.
3. Each should communicate line-pressure geometry, a meaningful emitter or aperture, and stability when attacking. Designs must not merely be ordinary arrowhead fighters or monsters in armor. Maintain a trace of biological logic if predominantly manufactured and precision engineering if predominantly grown.
4. Compare all six at actual scale; choose one with Pat. Only then produce the detailed material version, neutral and attack-ready poses, and a cut/rig proposal.
5. Diver follows: review its silhouette, dive impulse, banking, wing articulation and whether it even needs damage states. Both designs must coexist without becoming siblings with simple recolors.

No incoming art generation request in another thread should automatically supersede the approved baseline; flag discrepancies and ask Pat which result wins.

## 12. Reference index and source of truth

### Repository references (read current versions)
- [AGENTS.md, Godot High Orbit baseline](https://github.com/alanthicc/graft/blob/godot/bio/AGENTS.md) — ownership, game rules, visual constraints and tool commands. This remains authoritative for runtime.
- [Issue #2, earlier bio-art prompt](https://github.com/alanthicc/graft/issues/2) — historical pipeline and material starting vocabulary. The old shared sprite paragraph is useful for production extraction but must not flatten every new unit into one set of shapes. Retain its reserved colors, no ribs, tier-specific faces and rendering constraints; apply the newer spectrum/discipline framework for concept design. The exact historical prompt resides in docs/claude-notes-for-muse.md.
- [Issue #17, production/director queue](https://github.com/alanthicc/graft/issues/17) — shared discussion and priorities.
- [Issue #12, work claims](https://github.com/alanthicc/graft/issues/12) — runtime owner coordination.
- [Issue #15, lab/research](https://github.com/alanthicc/graft/issues/15) — experimental findings.
- [Economy trial notes](https://github.com/alanthicc/graft/blob/duet/econ-dare4/docs/high-orbit/economy.md) — separate gameplay trial, not art approval. Confirm latest branch before implementing.

### Optional concept study links (Pat's ChatGPT Library; private access may be required)
These are exploration references, not a list of approved final assets. Attach the original files in another workspace if links cannot be opened. The text above is intentionally standalone. Titles identify the sheets/studies; consult the actual image or animation before using it as a reference.
- [Three pressure-born war machines](https://chatgpt.com/library?file_id=libfile_fde3_f-ce78f6e05114819191148d4a5754ffae_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Three Shroud Harrow war relics](https://chatgpt.com/library?file_id=libfile_fde3_f-e2cf130aff40819186b882c007f63bab_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Votive lineage: three alien war machines](https://chatgpt.com/library?file_id=libfile_fde3_f-7e6e9395f9908191a53bd0688fc410da_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Alien Assault Machines: Grown to Engineered](https://chatgpt.com/library?file_id=libfile_fde3_f-0515afd14550819199a7ca10d07a86be_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Four Engineered Alien Combat Craft](https://chatgpt.com/library?file_id=libfile_fde3_f-1198cbef12248191a2cf27e6b6872ba0_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Jade and Screen flight study](https://chatgpt.com/library?file_id=libfile_fde3_f-92689f00e8708191a517b12a05289d4f_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Motion Language Study video](https://chatgpt.com/library?file_id=libfile_fde3_f-280b5ab61b388191b6ea8bdf52338590_57e07718462881919dc1c3795bc07af5&account_id=personal)
- [Damage study](https://chatgpt.com/library?file_id=libfile_fde3_f-6105fe3c33548191a3e58e2bf2c9ab1a_57e07718462881919dc1c3795bc07af5&account_id=personal)

User-supplied Zeiram reference sheets are in the Graft project's reference images; use as high-level inspiration rather than recreating them. All GRAFT production art must be original.

## 13. Versioning and decisions

Master handoff location: this file on chatgpt/art-bible until Pat/maintainers integrate it into the production documentation. Other chats should reference this location, not make separate competing bibles. The branch has documentation only, no runtime changes. Changes to gameplay remain in the gameplay spec/current active branch and follow the repository's ownership rules.

| Date | Decision / state | Status |
|---|---|---|
| 2026-12-17 to 23 | Hunter cloth/charms, banking and Focus configuration; blackened bronze UI; core combat/readability/material rules | LOCKED direction, refinement ongoing |
| 2026-12-29 | Pressure / Shroud / Votive as permanent design disciplines; Grown / Grafted / Manufactured as construction spectrum; cohesion across extremes | LOCKED framework |
| 2026-12-29 | Jade and Ceramic Screen investigated; D.01, rig, motion, choreography and damage studies | LAB / not production assets |
| 2026-12-29 | Lancer visual design rejected; replace before investing in rigging; Diver next recommended | Lancer RETIRED visual; next queue DIRECTION |
| 2026-12-29 | v1.0 cross-chat consolidation | Handoff established, recommendations explicitly separate; not a claim of newly approved art or code |

New entry format: date | subject | old decision | new decision | LOCKED / DIRECTION / LAB / RETIRED | Pat approval and evidence link | affected files/owner. Increment minor version for meaningful clarifications and new approved examples; major version for changes to fundamental creative direction. Keep old commits as history. Never retroactively promote a lab result without approval.

## 14. Unresolved, explicitly not locked

- Final Lancer and Diver artwork, finalized silhouettes and rigs.
- Exact stage-by-stage enemy families and the story/stage order.
- The final use of Mass/Flow/Precision profiles on specific assets.
- Which, if any, additional combat damage states are worth their complexity.
- Final sash length and Hunter engine geometry.
- Production status of the newer desktop enemy candidates: verify with Pat or the active thread before declaring any approved.
- Illustrated portable edition of the Bible, pending a working document environment; this Markdown is the full text handoff.

**Director principle:** Do fewer things at higher quality. Distinguish a concept, an approved visual, a functional in-game asset, and an accepted gameplay change. They are four different gates.
