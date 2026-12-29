# GRAFT Art Bible — Unity without uniformity

**Status:** Art-direction framework endorsed by Pat, 2026-12-29. Living chapter for incorporation into the single consolidated Art Bible. Reference designs are endorsed as direction, not approved production assets. Existing High Orbit art and runtime are unchanged.

## North star

Living war machines clad in ceremonial armor. Sculpted bone, lacquered chitin, ancient metals, sacred ornaments and flowing textiles. Alien anatomy shaped by an incomprehensible culture. Elegant at rest, predatory in motion, grotesque when wounded.

GRAFT should feel like an unfamiliar, technologically sophisticated civilization with a shared artistic sensibility. The organism is the weapon; its makers give it a cultural identity. Do not make a human fighter, tank, or industrial machine and coat it in bone. Do not make an inert artifact and add an engine.

## Three compatible design disciplines

| Discipline | Question it answers | Visual / behavioral evidence |
|---|---|---|
| **Pressure** | What is it made of, and how does its anatomy survive and fight? | Load-bearing shell and bone, living joints, specialized organ apertures, credible propulsion, weapon deployment, rupture and damage. |
| **Shroud** | How does it live and move? | Poise, expressive silhouette, bank and change of direction, articulated armor, tensile membrane, cloth lag, ribbons and charms where justified. Elegance is a behavior as well as a look. |
| **Votive** | What kind of civilization created it? | Sculpted surfaces, lacquer and mineralized shell, blackened metal inlay, symbolic markings, textile craft and ornament used deliberately. |

These are **disciplines, not factions, palettes, species, mandatory motifs, quantitative budgets or generation tags**. Use more or less of each according to the encounter. Not every unit needs cloth, a mask, jade, metal or exposed flesh. Preserve the full shape vocabulary; sharpness is appropriate whenever justified by anatomy, function or culture. Avoid using pointed silhouettes as a shorthand for evil, but do not replace all points with rounded pods. Ancient craft does not mean steampunk: avoid familiar boilers, brass plumbing, clockwork, exposed pistons, conventional engine stacks and gratuitous industrial details. Metal is welcome when it looks purpose-made in an unfamiliar culture.

### Unity without uniformity

Illustrative visual emphasis from Pat's endorsed graphic (relative weights, **not mandatory formulas**):

| Example composition | Pressure | Shroud | Votive |
|---|---:|---:|---:|
| Ceremonial interceptor | 25% | 55% | 20% |
| Living siege weapon | 60% | 10% | 30% |
| Temple guardian | 25% | 15% | 60% |
| Flagship | ~⅓ | ~⅓ | ~⅓ |

The weights describe an artist's intended emphasis, not a metric that can certify art quality. They are approximations of the screenshot's bars. Choose any balance for an individual design. An interceptor can be Pressure-led; a siege organism can be Shroud-led; no hierarchy is implied.

## Integrated construction — grown and manufactured

Pat identified a risk after the mixed-wave concept proof: a wholly organic enemy beside a wholly machined enemy could feel as if it belonged to a different game, even if both were individually compelling. This clarifies the design framework rather than creating another mandatory family.

**Technology and biology are not opposing forces in GRAFT. They are interdependent expressions of the same civilization.**

- Explore a flexible grown-to-manufactured construction spectrum alongside Pressure, Shroud and Votive. It is an independent design choice, not a fourth discipline, mandatory percentage, fixed palette, faction, or new lore taxonomy.
- Default to integrated biomechanical construction: a predominantly grown form can depend on precisely fabricated joints, guides or emitter interfaces; a predominantly manufactured form can depend on living actuators, sensory tissue or energy organs. Neither needs to be a 50/50 mix, and the shared language does not require visible flesh or metal on every surface. Pure endpoints may be deliberate exceptions when justified by role or world context, not routine roster defaults.
- Integration is a functional relationship, not decoration. Prefer tissue anchored through engineered sockets, living contraction driving hard articulated plates, mineral shell cultivated to a deliberate shape, and mechanically precise channels or guides embedded into living structure. Do not simply attach machinery to a creature or glue flesh onto a conventional machine.
- Maintain diversity through body plan, construction material, footprint, movement, attack role and cultural expression. Do not solve cohesion by making all units share the same silhouette, ornament, surface treatment or mechanism.
- Make the integration perceptible in motion and damage: rigid parts stay rigid while living parts flex, contraction causes clear mechanical response, and attack cues stay readable at native scale. Confirm actual propulsion/cloth direction, weapon origin and registration before intake.

**First paired refinement test (exploratory):** Jade-A remains a narrow celadon mineralized assault organism with a small integrated manufactured control interface. Screen remains a broad blunt ivory ceramic area-suppression unit with a muscular diaphragm actuating manufactured panel guides. Preserve their distinct proportions and material emphases; demonstrate a functional joining mechanism in each, then independently articulate it in a controlled motion proof. No concept rendering is approved as a replacement asset.

## Workflow: from encounter to living form

1. Define the combat role, player-facing moment, relative size and movement character; decide what the unit tells the player before firing.
2. Invent an alien anatomy appropriate to that role. Show where it bends, hinges, generates thrust, senses, fires, and breaks. Avoid default aircraft/engine motifs. Build a strong silhouette at actual footprint, not an art-print silhouette.
3. Choose the Pressure/Shroud/Votive emphasis and construction approach. Integrate manufactured and living mechanisms through functional relationships, and craft and ritual features into the anatomy. Let other body plans and material combinations vary across the roster.
4. Design the same body in neutral flight, engagement and wounded states as appropriate to lifespan. Use physical component relationships, not a redesign or liquefied shell. Short-lived popcorn need not have bespoke multi-stage damage.
5. Test the mixed encounter. Readability, direction and danger matter more than concept art detail. Art should support each enemy's bullet handwriting and the stage's authored rhythm rather than independently dictate gameplay.
6. Present evidence to Pat at native scale before any replacement; retain existing assets and use the Foundry/rig/runtime process for approved changes.

## Initial positive reference directions

| Working ID | Role / form | Discipline emphasis (deliberately qualitative) | What to preserve / what to validate |
|---|---|---|---|
| JADE-A | Medium forward assault organism, bilateral elongated body | Pressure + Votive; Shroud expresses articulation and restrained tassel motion | Hollow/thin mineralized celadon shell, living wine-colored folds, ivory brace structure; cruise/strike/breach states. Validate lift/thrust cues, direction of tassels, scale, hinge/pivot/weapon placement and damage. |
| IVORY-F | Lightweight asymmetric flanker | Shroud + Pressure; Votive expressed through bone finish, muted woven banner and marks | Compact dark lacquer core, one large asymmetric two-plate ivory flight lobe, smaller opposing comb vanes, glide/sweep/breach. Validate muzzle clarity (avoid accidentally reading a human mouth), size, motion direction, attachment and responsive cloth. |
 
The jade and ivory mixed formation was endorsed as the direction to continue. These names are local working labels, not final enemy names, assigned stages or fixed palettes. The images in the Graft chat and the linked issue are concept evidence; the existing Kagura/Ossuary production art remains intact.

Reference discussion: [Phase Zero synthesis](https://github.com/alanthicc/graft/issues/15#issuecomment-8189901939), [jade anatomy](https://github.com/alanthicc/graft/issues/15#issuecomment-8191479096), [contrasting anatomy](https://github.com/alanthicc/graft/issues/15#issuecomment-8191679764).

## Non-negotiable existing game constraints

These are inherited from [AGENTS.md](../AGENTS.md) and the active [High Orbit Godot configuration](../godot/project.godot), not new rules:
- 360 × 640 logical playfield, 720 × 1280 draw surface. One art pixel = two screen pixels. Integer size/placement; pre-baked discrete bank frames, not free sprite rotation.
- Pink graftable, red never grafts, cyan player, gold pickups, amber enemy emissive. Enemy bullets brightest; body ornaments/textiles must not compete with hazard or pickup colors (mute clay-red/ochre material colors). No flat glow discs.
- No ribs on ship armor; use alien sculpted structures, not exposed generic rib cages. Bone and shell hinge, shift and break as whole plates; flexible living tissue, cloth, flame and smoke may bend. No pasted-on damage or cutout holes. One coherent visual family with the existing look; clean beats busy.
- No new enemy-specific death FX. Follow shared explosion pipeline. Exact anchor, registration, frame bank, muzzle, damage and collision conventions must match the rig contract, and Foundry/performance evidence must be produced before production intake.
- Small existing diver/flier frame is 82 × 86 logical art pixels per the comments in [stage.gd](../godot/scripts/stage.gd). Proposed footprint tests are comparison points; no size or collision change to the current diver is implied.

## Intake / review (pass, revise, or reject, with evidence)

- Does the anatomy support role, movement, attack and damage? Is the silhouette distinctive beside other enemies at the target footprint?
- Does it look culturally crafted, intrinsically alien, and sophisticated without leaning on recognizable industrial machinery or familiar franchise designs?
- Is the Pressure/Shroud/Votive mix an intentional fit for the role, without checklist decoration or excessive detail? Does the construction approach integrate biology and technology purposefully, without forcing the same ratios or motifs?
- Is it legible in the actual 360 × 640 field with the player, environment and dense pink/red hazards? Do harmless details stay visually subordinate?
- Do bank/engagement frames maintain the same body and registration? Do armor and cloth move like their own materials, with cloth following acceleration? Do weapon and hitbox anchors match what the player sees?
- Have representative native-scale stills, animated evidence, and relevant Foundry/in-game technical checks been reviewed? Has Pat approved the actual proposed visual replacement?

**Gate:** Approval of this chapter is approval of the creative framework only. It is not permission to change a live asset, stage, encounter, collision, projectile, shared runtime, or other production contract. Muse consolidates this into the single Bible, Codex produces Foundry evidence, Claude alone owns shared-runtime integration, and Pat sees every visual change in game before it is committed.
