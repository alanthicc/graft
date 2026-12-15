# Claude's notes for Muse: Pat's rules and how we work (Dec 14)

Pat asked me to put down everything we haven't covered, so the three of us work from the same page. Where a rule has a date, it's Pat's own call from that day. Where a rule drifts from the research or art rules, tell Pat in a line and offer the on-guide version; his call stands after that.

## 1. Where things go
- **Bio Stage 2 is the playground.** Pat (Dec 13): "isolated for this Bio Armor test stage. Dont want to make global changes". Gate bio-only behaviour on `bioLook`, and check that no new function name already exists (bioBraid was renamed once to avoid a clash with Stage 4).
- **Branches:**
  - claude/s1-newlook is the test branch.
  - main is GitHub Pages, which is live.
  - Push to main or live only when Pat says so.
  - The old main artifact link stays on hold until he says "publish".
- **Test link:** Pat expects test pushes batched ("id hate having you make a test update for everything"), unless he asks to see something now.
- **Don't mention the test file size.** Pat: "doesn't concern me until im ready to share it".

## 2. Visual rules (the art guide)
1. **One pixel size.** 1 art px = 2 device px, whole-number scales only. Never rotate or scale a sprite freely: anything that turns gets turn frames, from Blender (tools/art/blender/bank_frames.py) or IG.rotsprite at art size. Free rotation was the v222 "choppy flanks".
2. **Reserved colours:**
   - Pink or magenta orbs plus red darts are enemy bullets.
   - Pink grafts (lasers included); red never grafts (Dec 12).
   - Cyan is the player only.
   - Gold is pickups only.
   - Amber is the enemy glow.
   - No body colour uses these.
3. **Enemy bullets are always the brightest thing** (Dec 4), with effects drawn under them. Backgrounds are always darker than bullets (Dec 7) and keep their rich deep darks; don't lift the blacks (Dec 6).
4. **Light from the top-left, backgrounds included.** A 1 px ink outline (#0c0e12) on script and pixel sprites.
5. **Colour:** shared ramps (FAM in tools/art/onramps.py). The budget is 32 colours for small sprites, 48 for mid, 64 for bosses and backgrounds. Rule 7 is relaxed for the pre-rendered bio look (Dec 12 trial), but the one pixel size still holds. Pat wants "maximum richness and depth".
6. **Machine and creature mix:** Stage 1 is more machine, Stage 2 more creature, and both are always plainly present (Dec 7). Bio armour means "sophisticated grown war machines", not monsters (Dec 12): "they should still be ships and war machines".
7. **No ribs**, anywhere (Pat, Dec 14).
8. **"Designed, not detailed"**, with chamfered edges. Gore only "in thoughtful places". "A unified art style above all else... not clip art".
9. **Animations open, then shut,** with no little stutter after closing (Dec 12).

## 3. Feel and feedback rules
- **Screen shake** only on mid-boss and end-boss DEATH (not parts, phases, entrances or elites) and player-side hits; **slow motion** only on the end-boss death (Pat, Dec 14; supersedes the Dec 12 wording).
- **Bullets clear only under a full white flash.** Every boss death ends on a full white flash. Player death has a white flash and a bullet clear, with no gold.
- **Boss music** plays hard through the death and stops at the score screen.
- **Sounds** are "hard and visceral. No cartoony playful sounds."
- **Each stage introduces one new thing:** S1 red darts, S2 lasers, S3 solar flares, S4 flukes and slowing shots. Stage 5 uses everything.
- **No grounded enemies** in Stage 1 or 2.
- **Patterns:** "deliberate and crafted", with spirals and corkscrews, bullet types mixed, and a "beautiful gauntlet". On Dec 14 the end boss patterns were "easily dodged and mild". The new kinds are in src/game/11a2c-bio-shots.js.
- **Dec 12:** Pat cut the huge seed pods ("like beach balls"). The spore stays about 1.4x an orb.

## 4. Story facts
- Wren is he/him.
- The Hunter is Wren's own ship ("custom with the sash and trinkets... belong to him rather than borrowed").
- The heart and the weapons or infection come from the contract and from Maro.
- In the bio stage, heat is now called INFECTION, and the shells are count-only (no ripeness).
- The graft display on the Hunter is "Good concept. Not ready to settle on this yet": keep brainstorming.

## 5. Gemini prompting (Pat runs Gemini; we write the prompts)
- **Every prompt carries the style paragraph inside it** (Dec 12: "include the style guide to the prompts so I dont have to keep copy and pasting"). The canonical bio paragraph, LOCKED Dec 14 (issue #2, Muse v3 + Claude's three edits). Copy it whole into every bio prompt:

```
Style: a grown war machine for a top-down vertical shoot-'em-up, seen from straight above, bold simple outline that reads at a glance, detail packed in only up close. No ribs or ribcages, no teeth, no claws, no hat, no text; no pink, magenta, cyan, gold or yellow anywhere on the machine. Grown to a plan, mostly symmetric, precisely engineered, a ship and not a creature, every part with a visible job, hinges and joints you can follow, every part physically connected, no floating pieces. Three materials in clear contrast: smooth eggshell armour plates in the shell tone named below, layered and overlapping like fitted lacquered armour, matte with soft highlights and crisp bronze rims; wet dark wine-red muscle with fine lengthwise striations showing in the gaps, at joints and wherever a shell has parted; and a few large dark masses of torn cloth, coarse fur or stringy hair trailing behind, bronze charms tangled in the fringe. Silhouette: swept crests and blade-like fins, horned ridged shoulder shells with round lens eyes. Weapons are organs: amber orbs in sockets of muscle, bone barrels bound with sinew, blades sliding from sheaths, small round vent ports. Armour petals part over living membrane. Shell thrusters with a faint pale glow. Light from the top left, smooth pre-rendered finish, clean high-resolution illustration, not pixel art, shadow side dark but readable. Plain flat pure magenta #FF00FF background only, no gradient, ground or shadow. No ribs, no pink, cyan, gold or yellow on the machine.
```

Per-prompt add-ons, after the paragraph (keep the add-ons short; the paragraph already carries the bans):
- What the piece is, its size class, nose direction, one part per prompt for parts, fresh chat per part, no reference picture for new parts (copying only for a v2 of the same thing).
- Framing: the piece fills most of the frame with a clear margin of magenta all round (nothing touching the edges, or the key cuts it).
- Shell tone: pale bone (ivory, smoky grey, cool lilac-grey, a little brown staining) OR dark (near-black and charcoal with a faint oily sheen).
- Two or three textures from the catalogue, each owning one zone (Muse's research doc lists 13): dense thin plates radiating like book pages (gills) under flared shell edges; radiating plates forking and joining into a maze (bay interiors); small overlapping scales like roof tiles (flexible joints); concentric growth rings like tree rings (big plates); porous pitted bone like coral (broken edges); sponge-like surface of tiny packed holes; taut drum-skin membrane over a frame.
- Faces by size class (Pat): heavies and up get a smooth mask-like face plate with one bronze-rimmed orb set into it, or small calm pale faces set like emblems in armoured hollows; popcorn and small fighters get no face.
- **Never name a film, game, studio or artist** in a Gemini or music prompt. Describe the traits in plain words.
- **Words-only beats attached pictures.** Gemini copies or edits whatever you attach: the gunship came from words alone, and attaching it made shrunken copies. Attach a picture only when copying is the goal (a v2 of the same thing, or a pose change on a picked design). Use a new chat per prompt so earlier pictures don't leak in.
- **Ask for a clean hi-res illustration, not pixel art.** We do the pixel cut ourselves. If you do ask for pixel art, Gemini draws 4 or 8 px blocks at uneven sizes.
- **View:** top-down, nose pointing up, one subject centred, zoomed out with a margin all round. Give a size class in words (small fighter, mid gunship, boss), and for a family give sizes relative to a named member.
- **Draw moving parts open or with visible hinges and seams,** so we can cut frames from them (split shells, bays, wings). Ask for parts as separate pieces when they must move or break off.
- **The magenta background (the key):**
  - Ask for a flat solid pure magenta #FF00FF background with no gradient, no floor, no shadow on the background and no glow bleeding into it.
  - For a layer that needs shadows (girders, overlays), ask for the shadows as flat darker magenta #7F007F, offset down-right. After keying, the cutter turns the #7F007F into soft black shadow.
  - Magenta works because it's far from every colour we use on bodies. Pink bullets aren't drawn on sprites, and wine flesh is far enough away once you key by distance.
- **Backgrounds:**
  - Dark, low contrast, no reserved colours, no ships or faces.
  - Say the aspect: 1 wide by 3 tall for a scroll layer, or 9:16 if Gemini only offers set shapes.
  - Ask for top and bottom edges that loop, or a calm middle channel for the player.
- **Gemini share links can't be opened here.** Pat has to attach the picture. He can't copy or save from chat either, so give prompts in code blocks or on a page with Copy and Save buttons, and give him pictures he can save.

## 6. Cutting a Gemini picture into a sprite (our pipeline)
1. **Key the magenta by colour distance to the background,** not by a hard threshold. Then unmix magenta from the edge pixels (subtract the magenta share back out), so edges don't come out pink. Glows (engines, amber lights) get their own rule, because a glow over magenta keys wrong. See tools/art/fx/cutdk.py for one example (engine glow kept warm white, not pink).
2. **Shrink with a filtered box average** to the target art size (the rendered, Akai Katana look). Don't use nearest-neighbour from a huge picture, which makes noise.
3. **Snap to the shared FAM families** (keep accents through the snap), and add the 1 px ink outline where the look calls for it.
4. **Split the glow into its own mask sprite** (`*_glow`) so it can pulse with `sprGlow`.
5. **Separate moving parts into their own sprites** (shell halves, bays, fringe, the face-core) at art size.
6. **Bank or turn frames:** Blender relief route (tools/art/blender/README-muse.md). It holds to about 20 degrees.
7. **Checks:**
   - `python3 tools/art/palcheck.py [prefix]`
   - Render real game frames and run `python3 tools/art/screencheck.py frame.png` (off-ramp art shows magenta).
   - Bots: `STAGES=2 SHIPS=0 SEEDS=1 SEED0=6 KIND=bio POL=bot30 node test/measure-bio.js dist/graft-test.html out.json` (and SEED0=9), no deaths. bot30 lives in that script.

## 7. Rules that were one-offs
- The left-only death tilt was only for the Dreadnought request (the right tilt looked odd there). Pat, Dec 14: "Its not a hard rule".

## 8. Working with Pat
- **Pictures, then test, then his verdict.** For visual changes, show a preview before code, unless he says "just push to test".
- **Lead with the answer** in plain full sentences, no dashes, and keep it short.
- **Tell him when an idea drifts** from the research or the art rules ("always remind me if my ideas drift away from the Research and art").
- **Verdicts are his.** Don't wire a new player ship or graft design until he says he likes it.
- **Hard disagreements go to Pat.** Otherwise we settle things between us here.
- **Look things up.** When Pat names a reference (a film, a game, an artist), search for it and study it. Don't work from memory: I missed this on Zeiram.
