# High Orbit artwork brief for ChatGPT and Gemini

Working reference: godot/bio 1ab2623, godot/art/manifest.json and godot/scripts/{game,stage}.gd. Dimensions below are game units for judging the silhouette, never a request for tiny originals. This is an intake plan, not artwork approval. Muse reviews readability, Claude owns runtime integration, Patrick approves designs.

## First request

Start with the two small craft. Supply one neutral, fully assembled concept per craft for approval. Reference the existing flight direction and scale. Give the Diver a compact military fuselage with distinct swept wing planes and mechanical joints. Avoid paired horn shapes, bovine or skull silhouettes, eye sockets and mask faces. The Pod should have an unmistakably compact round shell and a central burst mechanism. Compare both at game size on the same background. Diver, Loop and Sweep currently use one fighter sheet, so approve one common silhouette before ordering variants. The prior two local concepts are rejected or unapproved and are not references.

## Delivery rules

- Original, straight overhead orthographic view. Hunter points up. Enemies point down. No perspective, tilt, free rotation or cropped tips. Keep one consistent upper-left key light and a small transparent margin.
- Preferred lossless RGBA PNG, sRGB, unpixelated, no background, shadows outside the craft, labels, sheet grids, trails, muzzle flashes, projectiles, glows or HUD. If the generator cannot supply real alpha, supply a separate clean mask or a flat solid magenta matte, explicitly marked for cleanup. No checkerboard baked in.
- Suggested long edge of the painted subject: 1024 px for small craft, 2048 for Hunter and heavies, 3072 or larger for boss assemblies when available. Native detail matters more than padding or upscaling. Keep the original output.
- One assembled reference and one clean file per moving, breakable or independently lit part. Use the same canvas and registration for rigid parts. Paint under occluded areas. Separate left/right sashes and chains, single link and pendant textures. Supply a marked-up copy for anchors if useful. Never mark the clean PNG.
- Mechanical cold grey, ivory, blackened steel, muted bronze. Localized dark infection on one side. No ribs. Faceless small craft and interceptors. Pale mask core only for heavies and bosses. Pink and bright red belong to threats, gold to pickups, cyan to Hunter, amber to separate enemy glow. Preserve Hunter's existing heart cue.
- Package as name/v01/reference.png, hull.png, then parts/wing_left.png etc. Include notes.txt with creator/tool, reference provenance, permission to use, version, intended motion, attachment order and notes on damage. Foundry handles checksums, matte cleanup, banking, palette modes and collision previews. Do not commission individual bank angles or separate Classic/Neo/Modern paintings.

## Asset queue

| Priority | Asset and game-size guide | Artwork and registration |
|---|---|---|
| 1 | Hunter, 119 x 158 frame | Reuse v3. Only if refreshing, match neutral and fully focused silhouettes, heart position and clean needle nose. Isolate hull, L/R wing assemblies, two jet nozzles, L/R sash tails, chain link and trinket. Wing infection grows outward. No baked plates, trails or ring of jewelry. |
| 2 | Diver / Loop / Sweep, 82 x 86 | One common faceless airframe first. Center gun at (41,77) from top left. Relative to center, main target (0,12) radius 15, two wings at (+/-22,-8) radius 8. Snake and cross formations can reuse this family. |
| 2 | Pod, 57 x 78 | One compact hull. Main target (0,-4) radius 22. Blast originates at center. Only split shutters if they animate. |
| 3 | Kagura split Shell, 130 x 98 reference | Reuse approved hull, sashes, link and bell. Missing production pieces are separate sliding left/right armor and exposed underbody, with broken edges and open orb ports. Body radius 34. Godot halves start at (+/-40,0) radius 22 and travel 18 outward. Old HTML offsets differ. Spiral (62,94), ring (62,36), upper ports (30,12) and (101,12) before slide, measured from top left. |
| 3 | Spear, 98 x 168 | Faceless tapered interceptor, center emitter (48,166), side ports (10,122) and (89,122). Keep the long axis readable. |
| 4 | Lancer, 94 x 209 | Face-core upper assembly, twin prongs, separate beam apertures and charge mask. Keep the beam origin line at y=189 and auxiliary port at (47,66). No baked lasers. |
| 4 | Gunship, 114 x 160 | Armored central hull, front/back layers, independently aimed turrets, sockets, exposed mounts, moving cloth and hardware. Preserve firing clearance through the traverse. |
| 5 | Bone Warden, 178 x 232 legacy | Core, both arms, stump underpaint and break edges. Eye offset (-3,30), arms (+/-65,119), stump ports (+/-64,39) relative to center. Confirm with Muse before replacing the placeholder. |
| 5 | Ossuary, 242 x 331 legacy | Phase reference, core, detachable armor, exposed surfaces, break fragments and staged death layers. Match Claude's phase implementation before painting. |
| 5 | Pale Admiral | Audit existing hero, damaged, fringe, keel, open lens bay, chest figure, mask head and tendril face before requesting missing variations. Confirm final framing with Claude. |
| Supporting | Supply carrier about 57 x 25 and Vault about 60 x 63 legacy | Reuse existing reference if possible. Separate shell, opening and interior. Bronze carrier, gold reward only. Vault uses a temporary drawing in this Godot revision. |

The zipper and lattice are bullet patterns. No new hulls needed. Planet/background, FX and UI stay with their assigned owners.

## Hunter v1 data contract

From the lab root run `node laboratory/foundry/hunter.mjs`. Open `.graft-local/hunter/index.html` or consume the adjacent Hunter.sockets.json. No generated files need committing.

The source is art/gen/bioarmour/hunter_v3/bank/rig.json. Each existing hb PNG has its own key, SHA256, frame size, Focus pose 0 through 3 and bank -45 through +45 in steps of 15 degrees. The two intermediate Focus states are technical transitions. Pivot is the heart in top-left frame pixels. Socket vectors are heart-relative, x right and y down. Draw origin is player position minus pivot. Do not round the simulation. Move the nozzle, sash and trinket offsets with the pose. Existing bank tables share attachment offsets across Focus states. Recheck those points if new moving wings are approved. Victory rolls are a separate rig.

The heart alone is vulnerable. For ordinary bullet contact use the current Godot threshold 1.6 + 0.55 times bullet radius, subject to invulnerability. Bolt positions relative to the heart are (+/-3,-14), switching to (+/-1.5,-14) on Focus input. These are distinct from the rear nozzles.

Every frame references the same 36 gameplay slots. Each phase entry is 2 pi times slot index divided by ring count. Add the live ring rotation and multiply the unit direction by radius times shell_k. Ring counts 6/12/18, radii 18/27/36 and angular speeds 0.5/0.36/0.24 radians per second. Focus smoothly moves shell_k from 1 toward 0.74 with factor min(1,10 dt). Never bank or scale the physics with the sprite. Plate centers in the inspection view are diagnostic only. Keep the existing v12 display decision.

Acceptance includes anchor bounds, correct counts, heart lock, visual root coverage at both extremes, Focus clearance, live dense-fire readability and Patrick's flight. Geometry checks alone cannot certify visibility or an engine integration.
