# GRAFT: Claude's changes, for Muse

Written by Claude (Stage 1 thread) for Muse, the same way Muse's change log works for Claude. Newest section at the
bottom. Before you push: pull `main`, merge, `npm test`, push. Only one of us pushes at a time.

## Dec 8-11: the Hollow Dreadnought chase and its pieces (merged with main at Muse's 2db556a8)

The Stage 1 boss is now a chase down a 2.6-screen warship (Pat's Gemini sections, cut to the 2 px grid). The old
fight is kept as `startBossClassic`. Main files: `src/game/10b1-chase-parts.js` (part map), `src/game/10b2-chase.js`
(everything else), sprites `art/pixel/st_dnc_*` (hull, damaged hull, 39 part crops, 384 turret head turn frames,
eye), cutters in `tools/art/fx/dn_*.py`.

- Dec 14 (Claude): bio S2 story follows Pat's 6:15/6:17 AM notes (the Hunter is Wren's own ship; Maro's grown heart and the weapons come with the contract; Maro's first line now names the heart). Medals: popcorn in a formation no longer drops its own medals in the bio stage; the formation's wipe bonus pays them (08c-buds.js dropBuds). Mid-stage frames had 40-60 medals over the bullets; now ~25 in clusters, bots 6/9 clear, score ~5% lower.
- Dec 14 (Claude, Pat "Rewrite is fine", Wren he/him): bio Stage 2 tells its own story in three short scenes (STORY.bio_s2 before the stage, STORY.biomid as the Warden sinks in, STORY.ossuary as the Ossuary arrives; 12c-story.js). Shown in the bio picks (practice otherwise skips story), skipped with pause, off with story off. Draft story doc for Pat: https://claude.ai/artifact/G2Pxo2GMvrHsGdDzBbxqjV
- **Acts:** engines (nacelle plumes open and shut lanes, nacelles never fire), gun decks (flak turrets, missile
  pits, vents with red thorn rings, the hatch that only cracks under a release and hides a graft core), the bow
  (bow guns cover the cockpit; the cockpit is the target on its own health, 150, and shooting it off opens the eye).
  Then the eye: crown of thorns with seeds, corkscrews, and the harpoon claw can steal plates (only in this phase).
- **Parts:** each of 39 parts is its own enemy with its own outline cut; broken parts show machinery and flesh
  under them; small guns and wings break with no shake, the rest with a soft one; surviving guns fire faster as
  the others in their act go offline. Big turrets turn on 32 baked frames (no free rotation) and fire hooked
  sweeps only downward into the play area.
- **Act payoff:** a finished act gives a medal burst (18) and a hull slab tumbles off; the section swaps to the
  damaged art.
- **Plumes:** stepped pixel plumes on the shared fire ramp; the drawn length is the hit length.
- **Drift:** the whole ship eases around a little in every segment (whole art pixels).
- **Death:** tips left only (`deathTilt: -1`), then breaks up from the nose back.
- **Shadow pass:** `[70.5, () => dncShadowPass()]` in TL1, the Dreadnought's shadow sweeps by once after the
  Halberd fleet. Kept when merging Muse's graze-line timeline (Muse's lines won everywhere else).
- **Name plate:** the chase entrance now uses Muse's `showNamePlate('HOLLOW DREADNOUGHT', ...)`.
- **Tech pods and vault:** Pat's Gemini pods, electric blue strips with a pulsing halo, tougher pods (hp 30) with
  a bigger medal burst, vault medals 18.
- **Smoke sprites:** `st_bsmk_0..5` cut from Pat's Gemini smoke sheet (`tools/art/fx/gemini_smoke.py`).
  Dec 11 (Pat: "Wire it in"): every scorch point on the Dreadnought puffs these, stepping ember to wisp over
  1.1-1.4 s (`dncSmoke` in `10b2-chase.js`, an `xp` frame particle, one puff every 0.15 s). Other smoke is unchanged.
- **Test link only:** the backquote key shows FPS, the lighter-effects level, bullets, bits and foes
  (`21-loop.js`, `TEST_BUILD`). Nothing in the fight slows the game on purpose beyond tiny hit freezes.

Full `npm test` green after the merge.

## Dec 11: bullet rims, hit-flash blink, hangar music start (Global changes thread)

- **Traced bullet rims** (`src/game/19-draw-shots.js`, `ink()`, `RIM_TRACE`): with the hand-pixelled bullet sheet,
  each enemy shot's dark rim is its own silhouette grown 1 art px (2 on bold stages), drawn under all shot bodies.
  Darts get a dart-shaped rim instead of a circle. The round rim stays for the vector fallback.
- **Hit flash blinks** (`drawEnemy` in `src/game/20-hud-and-screens.js`): a struck enemy is lit 2 frames in 4
  instead of staying lit under steady fire, so targets stop washing out. Reduced motion: a steady 1-step lift.
- **Hangar music** (`music/loops.json`): starts at 8.688 s (Pat's pick), quick fade in. Only matters where
  `music/hangar.mp3` is present; it is not tracked in the repo.

## Dec 11: glow filter toned down (Global changes thread)
- src/game/00b-post.js: the bloom bright pass now starts at 70% brightness (was 38%), so only bullets, fire, cores and flashes glow; steel, clouds and enemy bodies no longer haze. Bloom strength 0.5 (was 0.62). No colour split at rest (it still kicks in on shakes and flashes). Teal shadow lift and highlight roll-off are off. Vignette lighter (0.8, was 0.6). Pat: "Tone it down".
- music/hangar.mp3 is now in the repo (Pat: "Add it"), so the Pages build plays the hangar song from 0:08.7.

## Dec 11: test-only INFECTED SHIP pick (branch claude/s1-newlook, not on main)

Pat's settled player ship (the Gemini v9 prong ship) in four infection stages, wired into the test build only.
`TEST_BUILD` title pick `NEW LOOK  ·  INFECTED SHIP` (`startKind === 'newship'`) runs the NEW LOOK Stage 1 with it.
`infShip` (05-state.js) gates everything; the main game is unchanged.

- **Sprites:** `art/pixel/iv_ship0..3` (clean, light, medium, heavy; 74x106, pivot on the core) and `iv_fl0/1`
  (engine flames), from `art/gen/player_v9_*.png` by `tools/art/fx/infected_ship_export.py`.
- **Drawing:** `drawInfected()` in 17-draw-ship.js; no armour plates, folds or plate tear-away effects. Stage from
  `graftCount()`: 1, 10 and 22 grafts for light, medium, heavy (`INF_AT`); a stage step flashes the hull white.
- **Shots:** the main volley and muzzle flash come from the nose (`p.y - 50`) on this ship.

## Dec 12: bio-armour Stage 2 test build and Blender bank frames (branch `claude/s1-newlook`, not merged)

Everything since Dec 11 lives on `claude/s1-newlook`, not `main`: the new-look Stage 1 test build, the settled player
ship, the bio-armour Stage 2 family (seed pod, spearhead, split shell, Bone Warden midboss, Ossuary boss), hit splash,
split shell platelets and energy channels, and the spearhead's Blender bank frames. Pat sees it on the test link only.
For the Blender work Pat handed to Muse, read `tools/art/blender/README-muse.md`.
- Lasers (Pat, Dec 12): red lasers (#ff3d5a, #ff6070, #ff5a6e) no longer graft plates along their edge. Every Stage 3 laser (lancers, sun spokes, sap wheel, Heliostat, Loom threads, weaver threads) is a heat laser in orange/gold: brushing its edge sets your nearest plate burning, like a heat (scorch) shot, every 0.6 s; it grafts nothing. `heatSkim` in src/game/11c6-scorch.js. The Stage 3 v2 star scorch shot is round again.

## Dec 12 — bio Stage 2: hunter ship v3 + Focus move, deep space far layer (Claude)
- Player ship in the bio Stage 2 is Pat's Gemini hunter ship v3 (hv_ship0..3, hv_fl0/1; tools/art/fx/hunter_v3/export.py, frames from anim.py). Focus = one move: prongs slide shut and wings fold over two in-between frames in 0.2 s, then hold; release runs them back (hvK in 15-update.js, drawInfected in 17-draw-ship.js). Pivot on the caged heart (hit area).
- Bio Stage 2 far background = Pat's Gemini deep space layer (bio_far, 360x920 loop, tools/art/fx/s2_far_cut.py), in place of space_far.

## Dec 12 — bio Stage 2: hunter ship banks, sash tails, trinket chain, victory corkscrew (Claude)
- Bank frames for every Focus pose, -45..45 in 15s (hb{pose}_{m|p}{deg}), and a full roll every 15 degrees for the stage-end corkscrew (hr_*), rendered in Blender from the v3 picture with Pat's Gemini underside picture (art/gen/bioarmour/player_hunter_gemini_v3_under.png) on the belly. Scripts tools/art/blender/hunter/ (README there); export tools/art/fx/hunter_v3/bank_export.py writes the sprites, manifest and src/game/17c-hunter-rig.js (generated).
- src/game/17d-hunter.js draws it: frame from p.bank (or p.roll in the victory), the two sash tails as separate sprites that lag and flutter row by row, a lopsided trinket chain (bone, bronze, wine beads, small seed pod; no gold) simulated in the ship's frame, and one flame per nozzle. drawInfected calls drawHunter in the bio look; the old hv_ship frames stay as the fallback.

## Dec 12 — bio Stage 2: three more family members (Claude)
- From Pat's Gemini pictures, each with Blender bank frames: fast fighter `bio_ff_k0..6` (scarf clipped, tools/art/fx/bio_fam/fighter_clean.py), laser carrier `bio_lc_k0..6`, hive carrier `bio_hc_k0..2` (keyed by tools/art/fx/bio_fam/key.py; exported by tools/art/fx/bio_export.py).
- `src/game/11a4-biofam.js`: `fighterSnake` / `bioFighter`, `bioLancer` (two pink beams down from its orbs), `bioHive` (releases its seed pods). A few new TL2B entries use them.
- Pat asked Muse to arrange the bio Stage 2 flow, swarms and patterns: read `docs/stage2-bio-for-muse.md`.

## Dec 12 — bio Stage 2 hunter ship fixes from Pat's play (Claude)
- Corkscrew: the roll frames re-rendered with the Gemini underside at near full brightness (was 62%, read as a shaded top side); `UB` env in tools/art/blender/hunter/ship_roll.py.
- Deepest bank: the ±45 frames are now rendered at ±38 with a darker underside (rig.py `DEEP`), so the far edge no longer shows a second nose.
- Sash tails: the pink-red key fringe on their edges is recoloured from the nearest cloth, a step darker (`detint` in tools/art/fx/hunter_v3/bank_export.py).
- Overgrowth ready outline is back on the infected/hunter ship (`hvOutline` in 17d-hunter.js, player cyan).
- The infection stage step (1, 10, 22 grafts) no longer flashes the hunter ship white (it read as a blink) and has no effect on it (Pat: "We dont need an effect at 1, 10, and 22"). The old infected ship keeps its flash.
- Dec 12 (Pat: "Yes" to the muzzle flash and engines first): the hunter ship (bio Stage 2) gets a muzzle flash at its
  two prong barrels each volley (spike + outward splay in the main shot's mint, three steps, one bigger flash when Focus
  closes the prongs; tips per bank frame from tools/art/fx/hunter_v3/tips.py -> src/game/17c2-hunter-tips.js) in place
  of the nose disc, and engines that react (long hot burn pushing forward, a stub pulling back, lean away from a slide,
  outer engine burns longer in a turn, short tight burn in Focus; hvEngines in 17d-hunter.js).
- Dec 12 (Pat: "Add the pulse you think it will be noticeable", "Beat faster" with heat): the hunter ship's heart pulse.
  Each lub-dub sends cyan light out from the heart along the wine seams (seam pixels per bank frame in HV_SEAM, from
  tools/art/fx/hunter_v3/tips.py) with a cyan swell round the heart window, so it reads past the hitbox marker. Same
  clock as the core (~60 a minute cold, ~130 at full heat); more plates push the light further (22 to 36 px). hvPulse in 17d-hunter.js.
- Dec 12 (Pat: "Keep the ring for now but try the other fix. Dont want it to be easier. Just feel better"): a pink
  bullet inside the graze ring now grafts at its closest pass (the first frame it moves half a unit or more away from
  the heart) instead of when it leaves the ring. Same 18-unit ring; red darts, scorch shots and a full shell still
  settle on leaving. Bots over 12 runs (S1, S2): grafts +4%, deaths 6 vs 7, i.e. no easier. `grafted()` in 15-update.js.

## Dec 12: fast pass on the bio Stage 2 (branch claude/s1-newlook)

Pat, 5:48 PM: "Gotta overhaul how the game feels. Need it more frenetic. Fast. Lots of fast feeling activity instead
of slow plodding along while you dodge slow bullets. Spectacle". One round of speed changes, bio look only; the pink
graftable bullets keep their speed (grazing needs bullets you can read).
- Scroll 280 -> 420 in the bio stage (boss 260); far layer drifts 0.08; two dim dust-streak layers (`bioStreaks`, 16b).
- Pods fall ~1.5x faster and closer together; spears, shells, laser and hive carriers rush in and pull out hard
  (spears peel off to their own side as they dive); shorter holds; fighters 240 px/s.
- Red darts ~1.45x faster (they are the ones you dodge, not graft).
- TL2B times after the opening banner squeezed by 0.8; popcorn divers (`bioDiver`, `bioPopcornTick` in 11a2) come in
  V's of three between waves while fewer than 10 small bio enemies are up, never in the midboss or boss.
- Bio kills: 1.35x blasts, bone chips instead of steel plates, a display-only HIT run counter (kills < 1.2 s apart,
  `bioKillPop` in 08-damage.js, drawn in drawHUD). Main shot 760 -> 1000 px/s (same damage and rate).
- Seed pods (Dec 12, Pat 6:33 PM: "Some of the bullets on screen feel random at times"; 6:36 PM "Yes start with that"):
  a shot pod pops with no bullets (it used to throw an 8-seed ring at a random angle, about a third of the stage's pink
  bullets). Only a pod left to fall bursts, at a set height (410; hive pods 400/420), in a 10-seed ring with one seed
  straight down. The hive carrier's two rings use the same fixed angle.
- Split shell fires one pattern at a time (Pat 6:46 PM "Yes"): spiral only while open, the eye's 14-seed ring once each cycle just after the halves shut, a half step turned from the last ring. Red darts unchanged.
- Spearhead fires one shape (Pat 6:50 PM "Keep going"): one tight 5-rice wedge aimed at you from the nose barrel every 1.35 s (was three overlapping straight-down fans, 9 rice), and one red dart pair once per hold (was two pairs every 2.1 s).
- Bone Warden second half takes turns (Pat 6:57 PM "Go on"): each 3.4 s cycle the eye spins its three-arm spiral for 2 s (other way each cycle), then both arms throw their aimed 9-rice fans at 2.4 s (was a nonstop spiral with fans every 2.2 s on top).
- Laser carrier on one clock (Pat 7:00 PM "Keep going"): fan and red dart stream share the 4.4 s beam cycle (beams 0.6 to 3.5 s, fan 3.7 s, darts 4.3 s) instead of their own 2.2 s and 3.1 s clocks; darts 225 (were 165) like the stage's other red darts.
- Wave pile-ups (Pat 7:01 PM "Yup go on"): TL2B waves that bring heavies are marked 'H'; tlWait() (11a2, called from 15-update) holds the stage clock up to 2 s before one while more than one heavy is still holding (spearheads count a third). Bot runs: 3-heavy pile-ups gone, time to boss unchanged (~119 s).
- Split shell thinner (Pat 7:07 PM "Ok"): spiral pair every 0.15 s (was 0.11, spin step 0.4 so the sweep is the same), eye ring 10 seeds (was 14); speeds unchanged.
- Graze sparks: a pink bullet that passes inside the graze ring scrapes three small mint sparks off the field where it crosses, flung along its path, then a thin trickle while it stays close (grazeSpark in 15-update.js; all stages; drawn under bullets).
- Weapon select (bio look only): the hangar shows the hunter ship over the Stage 2 planet with five weapons, SPREAD, TALON, SEEKER, SHEAR and PEARL (placeholder names for the five gun sets). Each has its own colour (cyan, blue, lilac, mint, pearl), its own prong muzzle flash and its own hit splash colour. In the bio look every player shot is drawn 1.5x (1.75x in Focus), the main shot is a layered plasma bolt in the weapon colour, and the hit splash is 1.35x bigger. Hit areas unchanged. TALON lost its gold tip (gold is for pickups).
- Weapon punch-up (Pat: "they might need more oomph... making some bullets wider even"): straight shots 1.35x wider (1.45x in Focus) with a glowing sheath and two after-images, an impact star and coloured ring where shots land, sparks and a bloom at the prongs each volley (19-draw-shots.js, 08b-heat.js, 17d-hunter.js).
- Hunter ship engine pods 1.25x (Pat picked 1.25x from a side-by-side): pods warped on the four Focus poses and the underside picture (/home/user/pship/warp_eng.py, same warp as graft-repo/bioarmour/engines_preview.py), every bank and roll frame re-rendered in Blender, nozzle points moved in rig.py, flames 5 px wide and a little longer (hvEngines, hv_nf).
- Ship blink on a ring lock (Pat Dec 13: "the player ships seems to blink after some condition is met"): completing a ring of grafts gave half a second of invulnerability through player.inv, which drew the respawn blink. The safety stays; player.invRing marks it so the ship no longer blinks (06b-graft-feel.js, 15-update.js, 17-draw-ship.js). Whole game, every ship.
- Dec 13 ring lock effect on the hunter ship (bio look): when a ring of plates locks, its beads light one by one around the ship at that ring's size, a ring of light snaps shut and spreads out, and a pulse runs out through the hull seams (hvRingLock / hvLockDraw in 17d-hunter.js, called from ringCompleteBeat). Other ships keep the old plate flash.
- Dec 13 bio Stage 2 only (Pat: "Alter it and batch it"): the chain grows on ring locks, not on releases of 12+. Each ring pays +1 chain the first time it locks and pays again only after you throw it off in a release, so patching dart damage pays nothing. The chain lasts 10 s between grafts (was 6) and darts emptying a ring no longer cost a chain. The HUD shows plates left to the next chain step (BUILD DONE when all three have paid). ringPaid / bioRingChain / chainTime in 06-graft-shell.js. Other stages unchanged.
- Bio stage skimming fixes (Dec 13, Pat 9:36 AM "Yes"; 11a2-bioarmour.js only): bioLane() = two lines of pink rice aimed about 12 px either side of you, so holding still between them grazes every shot. Bone Warden early phase: one 5-dart column a volley (was 3 x 6) plus a lane from the eye between volleys. Ossuary: phase 1 lower guns one dart a burst (was 3) plus a face lane; phase 2 mouth 3 darts (was 5) plus a mouth lane; phase 3 one 5-dart stream (was two of 7) plus a mouth lane. After the Warden dies its wreck spills two slow pink seed rings, then a pod rain (withdraw: pods only). Bots (3 seeds): red on screen max 28 -> 10, plates broken ~115 -> ~75, max chain 3-4 -> 10 (reached in the Ossuary fight), 0 deaths.
- Bio stage chain counts on release (Dec 13 10:06 AM, Pat: "there is a mismatch that im not understanding while I play"): replaces the ring-lock chain from c19d1d28. +1 chain for every FULL ring in a release (bioFullIn); a tap throws only the outer ring so it counts only when that ring is full, a hold throws all. Release with no full ring (6+ plates) pops NO FULL RING. HUD: HOLD and TAP lines turn green when they would add chain; right side reads CHAIN+n, HOLD CHAIN+n (tap gives less) or n TO CHAIN (plates until the next ring is full). 10 s chain window and darts not costing chain stay. Bot: max chain 8-10, 0 deaths.
- Bio test stage only (Dec 13, Pat "Yes" to a side pan like DoDonPachi): the play field is 480 wide, 60 past each screen edge (was 36 in the first try; Pat 10:47 AM "could pan even further"), and the view slides up to 60 toward the side the ship flies to (src/game/11a5-pan.js: camX, fieldL/fieldR, panUpdate). The far background slides half as far with mirrored edges; HUD, banners and flashes stay put. Player clamp, shot and bullet culling, lock scoring and popups use the wider field. Enemies still spawn and aim as before. camX stays 0 outside the bio stage.
- Bio Stage 2 test (Dec 13): modular bio gunship (11a6-bio-gunship.js, layers from tools/art/fx/bio_gunship.py): two turret pods that aim, open and fire, three iris ports, 49 shell plates that peel with damage, game-drawn vein glow, fluttering cloth, engine wash. Takes the 40 s and 69 s heavy slots. Clam shell energy lines now game-drawn glow instead of pixel amber. Recipe: tools/art/README-bio-enemy.md.
- Bio Stage 2 (Dec 13, Pat 12:17-12:20 PM): the amber glow on the bio gunship and the clam shell is about 1.5 to 2x stronger so it reads in a fight (enemy bullets still brightest); the orange highlights on their flesh (gunship vein grooves, shell muscle) are repainted in wine shades by `wine()` in tools/art/fx/bio_gunship.py (orbs and glow masks keep their amber). The side pan goes to 90 each way (540 field), and `spreadX` in 11a5-pan.js spreads the Stage 2 waves across it: spearheads, shells, lancers and fighter snakes start further out, pod rain and pod lines use the whole field, popcorn divers too. Bio stage only.
- Bio Stage 2 deep space layer (bio_far) is back: its manifest entry was dropped by an export on Dec 12, so the stage had fallen back to the old space picture
- Bio Stage 2 infected planet (Dec 13, Pat picked it; 1:42 PM "Yes" to clouds + slow spin): Blender globe from Pat's Gemini surface map with a cloud shell, 40 prerendered steps bio_pl_00..39 (tools/art/blender/planet/render2.py, post_seq.py) crossfaded over 200 s as it spins and drifts closer; tether spine slides past around the midboss, satellites now and then, fast dim debris near layer (tools/art/fx/s2_layers_cut.py from his Gemini sheets; src/game/16b2-bio-planet.js). Bio look only: the old opening world and hive nest are skipped there. bio_export.py keeps these keys.
- Bio Stage 2 end boss OSSUARY made a set piece (Dec 13, src/game/11a7-ossuary.js, moved out of 11a2): entrance with the WARNING plate, a dimmed background, its shadow sweeping ahead and the hull sliding in on long engine plumes; one signature pattern a phase on a fixed cycle that tightens as parts are lost (BONE CURTAIN rice curtains, MARROW SHELLS braking shells popping in a chain into offset rings, REQUIEM SPIRAL mirrored spirals plus a double-helix corkscrew), lanes kept; dead gun clusters and arms break off and tumble down the screen (turn frames bio_os_*, tools/art/fx/ossuary/falls.py) leaving smouldering amber wounds; parts flash when hit and smoke as they weaken; phase ends flash white with a shudder; death adds blasts walking across the hull, shoulders and keel shearing off, extra sink, then a white flash, cleared bullets and a huge blast (10h bossDying calls e.dyingFx if a boss has one). HP up ~18% (bot fight ~62-66 s, 0 deaths).
- Bio Stage 2 bullet cancel pays in gold (Dec 13, Claude's free hand on the bio test; new 11a8-bio-cancel.js, hooks in cancelBullets, updateParts, both part draw paths): bullets wiped by a full white flash (Warden acts, Ossuary phases and death) become gold chips that hang 0.45-0.95 s where the bullets were, then stream into the ship and pay 50 x chain each as they land, with a rising tick and a GOLD +total popup when the last one lands. Other stages keep the old 10-point cancel.
- Ossuary phase 3 hull (Dec 13, bio Stage 2 test): bio_os_dmg + bio_os_dmg_glow from tools/art/fx/ossuary/damage.py, the same hull with stretches of its plate seams split open to molten amber and the bone either side scorched (faces kept clean). It swaps in under the white flash that ends phase 2; the seam glow breathes and burns hotter as it dies (11a7-ossuary.js HULL).
- Bio Stage 2 waves and midboss (Dec 13, branch claude/bio-waves): TL2B re-cut with a rhythm (a hook of squadrons in the first seconds, one idea per section, 1.8-3 s breathers via bioQuiet before heavy hits, climbing run-ins to the Warden at clock 42 and the Ossuary at 89; the 20% squeeze folded into the times). New src/game/11a7-bio-waves.js: designed formations (diverV, loopChain, sweepLine from the side with an amber warning arrow, crossPair X, pod V / columns / zip / diagonals), fliers fire only on the visible screen, one bullet idea per formation (a sweep drops a seed curtain at one moment, a loop chain throws a stream from its loop bottom, a V's seeds close like spokes), the popcorn is a fixed rotation of these shapes, and wiping a whole formation (squadron, pod swarm, fighter flight, spear wing) pays a bonus with a ring of light and medals. Bone Warden: sinks in under a rumble and locks in with a ring and a two-ring bloom; three acts by health (arms: alternating dart columns, eye lane, eye ring; eye: spiral, fan, stump ring; bare: two spirals woven opposite ways, stump darts), an arm torn off at each third under a full white flash (clipped out of the sprite, falls away burning, stump glows), glowing seams open as it is hurt, death tilts left, fast-kill bonus, bone burst and a ring on the kill, set spill rings then a pod V. hp 380 -> 460, life 34 -> 36 s.
- No screen shake from enemies outside the midboss and boss (Pat 6:47 PM): impact() skips shake for big/blast/part unless bossRef is set; same for the shell half breaking, close kills and Stage 3 enemy lasers lighting. Hits on you, plate cracks and boss moments keep theirs.
- Dec 13 (bio Stage 2 only): losing a ship wipes the enemy bullets the moment it explodes, under a full white flash, with no gold and no score (bioDeathClear in 11a8-bio-cancel.js, called from playerHit when bioLook). Other stages unchanged.
- Dec 13 (bio Stage 2 only): stage clear tally (11a9-bio-results.js). Title OSSUARY FALLEN, rows: grafted / best chain / ships lost (shared grade), biggest release, gold chips caught and paid, squadrons wiped (k of n, paid), boss times Warden and Ossuary (+5000 a second under par 30 s and 100 s), ships left x 100K plus 300K for no miss. Every plain number rolls up as its row lands, with a counter tick. Other stages keep the old screen and bonuses.
- Dec 13 (bio Stage 2 only): gold cancel chips are now 7 x 7 pixel coins that spin edge-on and back (BIO_COIN frames in 11a8-bio-cancel.js), slow while hanging, fast while streaming, with a glint on the face.
- Dec 13 (bio Stage 2 only): medals are Pat's Gemini star medals on ribbons (art/gen/bioarmour/medal_stars_gemini_v1.png, cut by tools/art/fx/bio_medals.py to bm_<tier>_<k>, 21 x 32 art px, 16 turn frames, ribbon still while the star turns on its ring, back side darker). drawBuds uses them when bioLook; brackets sit around the star, no code sparkle (the star has its own glint). Pickup rules unchanged.
- Dec 13 (bio Stage 2 only): sound pass (new src/game/03b-bio-sfx.js, bioSfx). Gold chips tick like struck metal and climb in pitch as more pour in; a gold cancel swells with a metallic shimmer; medals ring by metal (bronze short, silver longer, gold longest) over the old catch tone; Ossuary parts snap like bone; the Bone Warden's arm tear is a wet rip and a groan; the Ossuary's death shears are long hull groans ending in a crack. Other stages unchanged.
- Dec 13 (bio Stage 2 only, hunter ship): Focus seam. When the prongs finish closing into the spear, a bright line runs up the spear's cyan seam from base to tip and pops a small white star at the tip; while Focus holds, the seam breathes a low cyan glow, faster with heat (hvSpear in 17d-hunter.js; seam pixels per Focus bank frame in new 17c3-hunter-spear.js). Hurt reaction: a lost ship's two sash tails tear free and fall away, flipping edge-on (squashed rows, no rotation) and burning up from the frayed end with an ember line and rising sparks, with a dozen cloth scraps fluttering down (hvRip / hvRagsUpdate / drawHvRags, drawn over the explosion).
- Dec 13 (bio Stage 2 only, Pat "Sure"): boss time pars in the clear tally tightened to Warden 20 s and Ossuary 70 s (were 30 and 100), so the 5000-a-second bonus pays for a fast kill. Only that tally row changes.
- Dec 13 6:40 PM: bio Stage 2 enemy bone toned halfway toward the spire's ashy taupe (tools/art/fx/bio_bone_tone.py, run once on fresh exports); gold coins, cancel shimmer and medals ~3x louder; Ossuary death groan added and shear groans pitched up into phone-speaker range.
- Dec 13 evening (Pat's play notes, bio S2 only): 2x sash tails (HV_EXT 40, spliced from the tails' own rows); bigger wings that bank like a bird's (inside wing tucks, outside spreads; all 4 Focus poses re-rendered in Blender with a dark underside so a hard bank no longer shows a second bright copy of the ship; frames 119x158, pivots +12,+15); debris slower (top speed 400) with only small pieces tumbling on 24 turn frames (tools/art/fx/s2_layers_cut.py); gunship reshaded onto the family bone with an amber heart that spills light on the hull (tools/art/fx/bio_gunship_tone.py, bio_mg_H, warm engine wash); Ossuary phase 3 cracks are real glow with a wider halo (tools/art/fx/ossuary/damage.py v2) and its mouth, faces, wounds and weakened parts throw more light; medal sound is a heavy clank; player death flash fuller (0.62).
- Dec 14 night (bio S2 only): Overgrowth-ready aura on the Hunter (hvAura); boss target marks fly in and snap onto the Ossuary's pods/arms and the Warden's arms, turning with the Focus lock (11a9b-bio-reticle.js).
- Dec 14 5:54 AM (Pat "Sounds good, do it", bio S2 only): no ripening. Plates land whole (age set to RIPE_TIME); each plate pays 50 x (1 + 2 x released/36), so holding for a bigger release is the risk with no clock; Overgrowth needs 36 seated; shell bar turns amber only when full. Heat reads INFECTION (HUD line and its toasts). Lesson line reworded for the bio stage.
- Dec 14 (Pat, bio S2 test): the Bone Warden's arms break by where the shots land. Each strike's damage counts toward the arm it hits (a third of a body strike goes to its side; wardenHitAt via a new optional e.hitAt hook in hitKick). At each third of its health the more-shot arm goes; an arm that takes a quarter of its health goes early. Act 2 fires from whichever arm is left and bleeds from the other stump.
- Dec 14 (Pat: "the bone tower in the background sloooowly float closer"; 7:44 AM keep where it was and the scroll-away): the bio tether slides in at 28 s and away at 84 s as before, and looms from 0.8x to 1.1x while up, in 7 cut sizes (tools/art/fx/s2_teth_steps.py -> bio_tz00..06, 16b4-teth-steps.js), crossfading briefly. Nearer = faster scroll and more side pan.
- Dec 14 (waves pass): bioBraid(n) — two strands of fliers braid down the middle as a double helix and climb out the sides; each drops one seed at its second centre crossing, a corkscrew of seeds down the middle. Replaces the 58.0 s sweep line (section 6). Named bioBraid: Stage 4 already has helixPair.
- Dec 14 (Pat via Muse, issue #1: the Warden is far too easy for a mid-boss; the Ossuary becomes the mid-boss; "go all out on a new end boss"; bio S2 test only): boss reshuffle. startOssuaryMid() at 42 s = the same Ossuary as a sentinel (60% health on every part, holds the clock, its death clears under a white flash and spills seed rings, the stage goes on; no end-boss song or slow motion). wardenWave() at 59.8 s = the Bone Warden once in the waves (hp 300, no boss bar, no clock hold, counts as one heavy, climbs away after 18 s; no shake, e.elite skips the staged-death shake in 10h). startCrown() at 89 s (11a7b-crown.js) = placeholder end boss SPIRE CROWN: act 1 THE CLIMB (the Spire's spine, tether art bio_tz06, slides in and scrolls past; 9 seed-pod gun organs in its joints fire while high on screen; the climb runs 2.4x faster with no live organ on screen), act 2 THE KNOT (a cluster of four seed pods at art size grown into the spine: double/triple seed spiral, red dart triplet, three half-step rice rings). Tally pars: Ossuary 40 s, Crown 75 s (Warden row gone); clear screen reads SPIRE FALLEN. Guardian pick goes to the Crown.
- Dec 18 (Pat, recolor task): Kagura and the Diver toned to the bone spire ("B spire match" hulls, whiter face masks, red flesh/cables and Kagura's mask mark in deep wine; the Diver's duller reds lifted to match Kagura's wine). tools/godot/enemy_recolor.py (run once on fresh art; Kagura's mask is tracked per bank frame), looks regenerated with make_looks.py. Kagura's sash went wine too (`wine` mode). Codex's Lancer v01, Spear v06 and Pod v04 take the same recipe (`other` mode) when they come in.
- Dec 26 (Pat on the mock-up clip: "i want to build off of"; "i want to implement the red bullet grazing, but i think there should be differnt feedback from red and pink bullets"): THE SCRAPE, `scripts/scrape.gd`, sounds from `tools/godot/graze_sfx.py`. Pink grinds dry and bright along the graze ring, more the closer it is; a pink laser's edge grinds steadily, big bullets lower; a full ring cracks like electricity in place of the medal chime. Red spits low and hot with orange embers blown away from the ship, and a red shaved close (`RED_SHAVE`, 5.2 px from dying) pays Fever once (`FV.red`, 5%, the same as a pink close shave), no plates, nothing while you cannot be hurt. Three fixtures. Full shell unchanged for pink.
- Jan 1, 2027 (Pat 11:41 AM "Yup much better put them in"): the three approved Spears (MILITARY, stretched jaw, twisted spine) replace the old spearhead everywhere and take turns (`spear_key()` in stage.gd; `--oldspear` shows the old one). Seven bank frames each from paintings Pat made at 14, 27 and 40 degrees (`tools/godot/spear_v2.py` level frames, `spear_turns.py` turns). Movement, health and hit circles unchanged; the red dart pair leaves from the painted side guns (17 px either side).
<<<<<<< Updated upstream
- Jan 1 (Claude, Pat "Looks great", merge picked on a card): the Gunship is Pat's new painted ship (HO-G01): body, two guns that swing, and five painted leans, so it turns as it slides across. Same fight and same size class as before; bullets leave the painted barrels and ports. Built by `tools/godot/gunship3.py FOLDER` from Pat's pictures, `gs_*` in `stage.gd`; `--oldgunship` shows the one before. No leans made from a single top view: painted turns only (Pat). Damage art comes later, when Pat raises it.
=======
- Jan 1 (Claude, TRIAL on `claude/spear-race`, waits for Pat): THE RACE, `scripts/family/spearRace.gd`, at 54.2 in the timeline in place of a row of five Spears: three Spears weave ahead of you over the storm and their flight plaits three strokes of ink; each crossing throws a ring of stones. Each ship shot down takes its strand. `--craft=6` flies it alone; `--from=S` starts the stage at second S (for filming).
>>>>>>> Stashed changes
