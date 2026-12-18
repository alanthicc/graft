# High Orbit artwork brief for ChatGPT and Gemini

Working reference: godot/bio 1ab2623, godot/art/manifest.json and godot/scripts/{game,stage}.gd. Dimensions below are game units for judging the silhouette, never a request for tiny originals. This is an intake plan, not artwork approval. Muse reviews readability, Claude owns runtime integration, Patrick approves designs.

## First request

Patrick locked Diver v1 with the small mask and swept wings. This supersedes the faceless guidance for this hull only. Use the registered package for Diver, Loop and Sweep. See [Diver handoff](diver-v1/README.md). Pod is handled separately in Graft Main.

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
| 2 | Diver / Loop / Sweep, 82 x 86 | Approved masked Diver v1. Center gun at (41,77) from top left. Relative to center, main target (0,12) radius 15, two wings at (+/-22,-8) radius 8. Snake and cross formations can reuse this family. |
| 2 | Pod, 57 x 78 | One compact hull. Main target (0,-4) radius 22. Blast originates at center. Only split shutters if they animate. |
| 3 | Split Shell, 130 x 98 reference | Regular heavy distinct from the one-off Kagura. Separate sliding left/right armor and exposed underbody, broken edges and open orb ports. Body radius 34. Build against the frozen HTML half centers (+/-44,-2), radius 22, traveling 18 outward, per Claude's Dec 18 review. See the registration below. |
| 3 | Spear, 98 x 168 | Approved v06 faceless master and registered assembly. Center emitter (48,166), side ports (10,122) and (89,122). Use the seven-bank [Spear package](spear-v06/README.md). |
| 4 | Lancer, 94 x 209 | Approved v01 registered face-core, twin prongs/apertures and separate charge mask. Beam origins (28,189)/(65,189), auxiliary (47,66). Use the [Lancer package](lancer-v01/README.md). No baked lasers. |
| 4 | Gunship, legacy 114 x 160 | Approved v02; uniform 1.25× source-size presentation in padded 144 x 200 frames, independently aimed turrets, sockets, exposed mounts, moving cloth, hardware and damage. See [Gunship package](gunship-v02/README.md). |
| 5 | Bone Warden, 178 x 232 legacy | Core, both arms, stump underpaint and break edges. Eye offset (-3,30), arms (+/-65,119), stump ports (+/-64,39) relative to center. Confirm with Muse before replacing the placeholder. |
| 5 | Ossuary, 242 x 331 legacy | Phase reference, core, detachable armor, exposed surfaces, break fragments and staged death layers. Match Claude's phase implementation before painting. |
| 5 | Pale Admiral | Audit existing hero, damaged, fringe, keel, open lens bay, chest figure, mask head and tendril face before requesting missing variations. Confirm final framing with Claude. |
| Supporting | Supply carrier about 57 x 25 and Vault about 60 x 63 legacy | Reuse existing reference if possible. Separate shell, opening and interior. Bronze carrier, gold reward only. Vault uses a temporary drawing in this Godot revision. |

The zipper and lattice are bullet patterns. No new hulls needed. Planet/background, FX and UI stay with their assigned owners.

## Spear and split-shell registration

Reference commits: `godot/bio` 3d699349 and frozen HTML `claude/s1-newlook` ec05ba33. Claude accepted the shell geometry in [issue #15](https://github.com/alanthicc/graft/issues/15#issuecomment-7847557469). The master designs remain subject to Patrick's approval. Register against the unpadded reference frame with coordinates measured from its top left (x right, y down). Add equal padding on both sides when the moving geometry extends beyond it. All production sheets use one art pixel per game unit, displayed at two screen pixels. Keep the Classic treatment on that same grid for production review.

### Spear

- 98 x 168, pivot (49,84). Target circles centered at (49,72) r30, (49,28) r16, (49,114) r18. Nose emitter (48,166), flank emitters (10,122) and (89,122). These ports are fixed in the simulation through all seven bank states. Position aircraft geometry to cover their sockets in every pose.
- The existing model banks through indices -3..3. Preserve the long-axis silhouette, recognizable front and three emitter locations. Keep any engine or charge glow separate from the body paint. Supply a neutral assembled reference and independently registered moving layers if the approved design contains articulation.
- Acceptance: all seven poses share pivot and frame dimensions, have no unexpected clipping or transparent holes, and retain readable ports. Verify the aimed five-seed fans (100 speed) and one two-dart volley (230 speed) as the interceptor holds, then the same timed peel and exit. Test paired and row formations, including overlap and entrance/exit. Compare to the unmodified reference on the same seed.

### Split Shell

- 130 x 98, pivot (65,49), body circle at (65,49) r34. Independent armor part centers at (21,47) and (109,47), r22 each, traveling 18 game units outward from closed to open. The bounding rectangle for the open art is at least 166 x 98, with pivot (83,49). Retain a common registered canvas for the entire assembly and for individual armor pieces.
- Closed armor overlays the underbody and spine. Provide an assembled closed reference, open reference, core/underbody, central spine, left and right armor, and exposed orb/energy-channel overlays. Paint under occlusion so any combination of missing halves remains valid. Furnish individual registered armor plates with ordered removal and intact assembly references. The frozen HTML has 15 plates per side, removed progressively by damage. Preserve intact opposite-side art and root coverage. If the approved design changes plate count, agree the damage ordering with Claude first.
- Nose spiral at (62,94), core ring at (62,36). Left/right dart ports start at (30,12)/(101,12) and move outward by the same integer gap as their armor. Underbody orbs at L (46,28)/(47,46), R (84,28)/(83,46) stay fixed. Energy channels from the exposed orbs to the nose use amber accents.
- Gameplay contract from the frozen HTML: body 50 HP unless provided by the spawn, score 2000. Each half is a separate part with 20 HP unless overridden, score 500, radius 22. Round the gap after smoothstep interpolation of the 2.6 s cycle; the opening starts 0.3 s after attack time begins, reaches full spread at 0.6 s, holds until 1.9 s, and closes by 2.3 s. A retreat closes independently. Only a surviving half fires its own red dart. When it breaks, the two exposed orbs fire aimed rice pairs on a 1.5 s period. Claude handles the part and shot logic in the shared runtime.
- Acceptance: check closed, fully open, both intermediate opening/closing poses, one half damaged or removed on each side, both halves removed, and retreat with a broken half. Compare original art registration at integer positions. Show collision circles and weapon origins at each state and verify that a destroyed side does not draw or fire an armor dart. Test the affected repeated shell encounters after Kagura; retain Kagura at the first heavy slot.

## Hunter v1 data contract

From the lab root run `node laboratory/foundry/hunter.mjs`. Open `.graft-local/hunter/index.html` or consume the adjacent Hunter.sockets.json. No generated files need committing.

The source is art/gen/bioarmour/hunter_v3/bank/rig.json. Each existing hb PNG has its own key, SHA256, frame size, Focus pose 0 through 3 and bank -45 through +45 in steps of 15 degrees. The two intermediate Focus states are technical transitions. Pivot is the heart in top-left frame pixels. Socket vectors are heart-relative, x right and y down. Draw origin is player position minus pivot. Do not round the simulation. Move the nozzle, sash and trinket offsets with the pose. Existing bank tables share attachment offsets across Focus states. Recheck those points if new moving wings are approved. Victory rolls are a separate rig.

The heart alone is vulnerable. For ordinary bullet contact use the current Godot threshold 1.6 + 0.55 times bullet radius, subject to invulnerability. Bolt positions relative to the heart are (+/-3,-14), switching to (+/-1.5,-14) on Focus input. These are distinct from the rear nozzles.

Every frame references the same 36 gameplay slots. Each phase entry is 2 pi times slot index divided by ring count. Add the live ring rotation and multiply the unit direction by radius times shell_k. Ring counts 6/12/18, radii 18/27/36 and angular speeds 0.5/0.36/0.24 radians per second. Focus smoothly moves shell_k from 1 toward 0.74 with factor min(1,10 dt). Never bank or scale the physics with the sprite. Plate centers in the inspection view are diagnostic only. Keep the existing v12 display decision.

Acceptance includes anchor bounds, correct counts, heart lock, visual root coverage at both extremes, Focus clearance, live dense-fire readability and Patrick's flight. Geometry checks alone cannot certify visibility or an engine integration.

## Gunship registration and animation contract

Current Godot reference `3d699349`, `godot/data/gunship.json`, and `stage.gd gunship()`. Keep the 114×160 hull frame with center (57,80), and register the existing game-space weapon and damage positions before preparing any approved master.

- Main-body collision circles are (0,-18,r40), (0,22,r30), (0,54,r15). The two turret draw pivots in hull top-left coordinates are (21.9,63.7) and (91.4,63.4). Each is a separate part foe whose target center is 10 units below the draw pivot with radius 11, default 12 HP and score 600. Exposed sockets must remain visually complete after either turret is destroyed.
- The existing turret aim clamps to ±30 degrees from downward. It selects seven poses per closed/open state (`st` and `k` in its live data). Each pose's muzzle position is defined by `gunship.json` `muz.s/o`; the firing origins use the open-state table and current aim index. Preserve those offsets and generate registered art around each rather than rotating runtime sprites. The neutral open muzzle is (-0.3,27.0) relative to the draw pivot. Precompute both left and right appearances if the approved layers differ. Keep swivel bearings and hardware behind the turret.
- The three central iris ports are (56.4,92.6), (56.5,104.4), (56.8,116.4). The pink fan fires three units beneath these points. The red pair is at (51,150) and (63,150). Engine origins are (32.4,13.0) and (80.8,12.0); the core is (57.2,76.3). Use the true `mg_port`, `mg_charge`, `thr` and turret `ch` values for cues. Current turret firing, 4.2 s cycle, fan/aim, red pair and ship retreat behavior stay unchanged.
- The legacy damage model removes up to 48 of 49 small platelets, allocating gameplay RNG for falling pieces. Approved coarse armor segments can be mapped to visual damage bands and to existing fall events. Retain legacy progression and RNG consumption so visual damage never changes the stage seed, shot pattern or collision. Keep exposed underpaint underneath every armor region and retain turret sockets independently of hull damage.
- Cloth must move around its registered root with bounded airflow/thrust response, an inert attachment point and no extra game RNG. Preview closed/open turret sweep, either turret lost, progressive hull damage, cloth reversals and thrust changes. Check all three real muzzle origins at their shot times and the classic/neo/modern one-pixel grid. Compare full-stage bots and rendered state hashes against the same Godot baseline.
