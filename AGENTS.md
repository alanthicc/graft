# GRAFT: map for agents (Claude, Muse, Codex)

Read this first so you don't have to re-explore the repo. It is short on purpose. Keep it current when you change
how things are built or who owns what, and keep it under about 6 KB.

## What it is
An original vertical shmup. Graze pink enemy seeds to graft them onto your ship as armour plates, then release them
as homing shards. Only the heart at the ship's centre can be hit. The work now is HIGH ORBIT (the bio armour test
stage) in Godot 4.8, on `godot/bio` in `godot/` (Pat, Dec 17). The plain-JavaScript build on `claude/s1-newlook`
is frozen as the reference for settled rules and numbers.

## Godot (High Orbit), start here
- `tools/agent/gcheck.sh`: parses every script, runs the rule fixtures, runs the bot on seeds 6 and 9 side by side,
  prints about five lines (~40 s). `SEEDS="6 9 12"`, `SECS=120`, `GODOT=/path/to/godot` change it.
- `node tools/agent/gmap.mjs` lists every .gd with lines and first comment. `gmap.mjs outline stage` gives one
  file's sections, consts and funcs with line numbers; `find drop_core` finds a definition; `tl 40 62` prints the
  timeline between two times; `art bio_os` lists art keys and sizes. Use these instead of reading whole files.
- `node tools/agent/grefs.mjs impact|callers|callees|refs <name>`: who calls what and the blast radius, by
  enclosing func (textual, so verify hits). `node tools/agent/gdiff.mjs [ref]`: one-screen digest of a push.
- `tools/agent/gsheet.sh 20,45,62,90` (or `40:100:10`): one fast-forwarded run, one labelled picture of those
  times (`SEED=`, `GUN=`, `OUT=`). Open the sheet, not single frames.
- Layout: `scripts/game.gd` core loop (ship, plates, shots, foes, cores, draw), `stage.gd` timeline runner, gates,
  popcorn and most enemies, `family/<fn>.gd` one file per bigger enemy or boss (see its README), `bg.gd` the
  background, `skim.gd` the fast stretch over the storm after the Ossuary (`orbit_light.gd` lights the Hunter there; settings per place: `docs/place-light.md`), `sfx.gd` sound, `weapons.gd` the six guns (SPREAD, TALON, SEEKER, SHEAR, PEARL, HOLLOW (display name; internal id `leech`); the twin
  base shot plus a graft-tier array each), `menus.gd` title, hangar weapon select, pause (incl. BOUNTIES page), options, per-weapon
  top ten, `bounties.gd` bounty stars/progress, `vfx.gd` effects, `pickups.gd` pickups, `radio.gd` the radio lines, heartbeat
  and black scenes (words in `data/radio.json`; film one with `--scene=open|ending`). `--pulse` + `tools/agent/pulse.py` print a run's rhythm. `data/timeline.json` is the stage (exported from TL2B), `art/manifest.json` the sizes.
- The player ship is Hunter R5: `hunter_graft.gd` + `shaders/hunter_graft.gdshader` (hull, sashes and the graft that grows over them, looks only), art in
  `art/hunter/`; `hunter.gd` keeps the rig, muzzle, pulse and lock flash. `--oldship` shows the ship before it.
- The new stages: `scripts/courses/` (lantern, swallow, ebb, heart; shared tools in `course.gd`). `--tour` flies all five, `--course=ID` one,
  `--craft=N` one encounter, `--craft=6` that stage's boss by itself (not ebb).
- Run modes after `--`: `--test`, `--bot --seed=N --secs=S`, `--gun=0..5` picks a gun (bot/fixtures default
  SPREAD), `--shot=f.png --at=S` (xvfb; for
  several times use `gsheet.sh`). Windows export: `--export-release "Windows Desktop" ../dist/HighOrbit.exe`.
- Encounter lab (test scene, never in the campaign): `res://encounter_lab.tscn -- --foundry`; notes and checks in `docs/lab/encounter-lab.md`, asset gate in
  `tools/agent/assets/`, Muse's editor in `docs/patterns/encounter-lab/`.
- Encounter Composer (test room): `compose.mjs` turns a brief into three fights, `screen.py` has test pilots fly them and lists problems: `docs/lab/composer-screening.md`.
- itch.io preview: `tools/agent/itch.sh` (browser, High Orbit only: feature `preview` hides STAGE, notes and QUIT).

## Branches
- `main`: the live GitHub Pages build. Push there only when Pat says so.
- `godot/bio`: the one main branch of the game, always the newest (Pat, Dec 31). Start new work from it, on your own short-lived branch, bring it
  back here, then delete that branch. `stage/ova-rhythm` and `duet/econ-dare4` were folded in and removed: don't push to those names again.
  The Dare (the score climb past x6) is part of the game, not a side project.
- `chatgpt/art-bible`, `chatgpt/high-orbit-art-lock`, `chatgpt/hunter-design-lock`, `chatgpt/hunter-r5`: approved designs and ship source files.
- `archive/2026-12-29`: old branches kept alive; its README lists them with commit ids. Never delete it.
- `claude/s1-newlook`: the frozen HTML reference build (Pat's old test link).
- `lab/reproducible-toolkit`: lab only (Kagura pipeline, Foundry harness, Godot checks). Nothing in it reaches
  production until Pat says so.
- One open branch per agent, folded back as soon as it is approved (Pat, Jan 1 2027: "i dont want to create dozens of side branches"). Saved, not merged:
  `claude/spear-race`. No new High Orbit encounters until Pat says so.
- Never force-push. Pull with `--ff-only` before you commit.

## Who does what (Dec 21, issues #12/#17)
- Claude (Duet + chat): co-developer, single writer for shared-runtime integration, rig/import/performance,
  Windows builds for Pat to fly.
- ChatGPT: creative direction, visual identity, design review, production-plan/director queue (#17).
- Codex: harness/pipeline/rig, Foundry candidates, Windows evidence.
- Muse: design partner/project manager, gates and acceptance evidence, bounded claimed pieces built same run.
- One writer at a time on shared runtime (`godot/scripts/game.gd`, `stage.gd`, `bg.gd`). Claim it with a line in issue #12 ("WRITER: name, what, until
  when") and release it the same way. `family/` files, lab folders and docs are free.
- Pat decides design. Placement, wave makeup, spacing and timing are settled between the agents.

## HTML reference build, and what was cleaned out (Dec 30)
- The old browser game (`src/`, `test/`, `voice/`, `music/`, `sfx/`, `art/pixel/`, `art/sprites/`, its build and check scripts) lives only on
  `claude/s1-newlook`. Check that branch out to run or read it. Don't merge it, or `main`, into a Godot branch: the files come back.
- Old notes that point at `src/game/`, `docs/previews/` or `docs/playnotes/` mean git history: `git show 2ae3608b:<path>`.
- New screenshots and clips go in an issue or the project folder, not in the repo. `dist/` holds builds and is ignored.
- Rigs: `python3 tools/art/rig_runtime.py <verified package> <Name>` writes `art/rigs/<name>/` (atlas byte-exact,
  rig.json); Godot copies them to `godot/art/rig/` and `godot/data/`.
- Art: sprites and `manifest.json` are in `godot/art/`; source paintings in `art/gen/`; cutters in `tools/art/`, where older ones
  still write to `art/pixel/`: point them at `godot/art/` before a rerun (Blender bank frames in `tools/art/blender/`). Don't commit new raw pictures in `art/gen/`.
- Every new enemy or boss: its explosion comes from the shared system, `docs/explosions.md`. No private death effects.
- Notes: `docs/`, `CLAUDE_CHANGES.md` (Claude's change log).

## Rules Pat set (hold in every mode and every engine)
- Colours: pink means graftable, ELECTRIC BLUE means never grafts (Pat, Jan 1 2027; it was red. In the code and in the notes below "red" still
  means "never grafts"; on screen it is blue. Made by `tools/godot/bullet_light.py`). The player's cyan stays apart from it: blue has a white heart and a deep edge. Cyan is the player, gold is pickups, amber is enemy glow.
  No body colour uses these. Lasers are pink (edge grafts) or blue (no plates).
- Enemy bullets are always the brightest thing on screen; backgrounds stay darker than bullets.
- One pixel size: 1 art pixel = 2 screen pixels, whole-number scales only, no free rotation of sprites (turns use
  pre-made frames). Rendered-look bio sprites may use more colours; the pixel size still holds.
- Screen shake only on a mid or end boss death and on player hits; slow motion only on the final boss death.
- Bullets clear only under a full white flash. No text toasts or cards during fights.
- Bio armour = sophisticated grown war machines, not monsters. No ribs anywhere.
- The look standard (Pat's notes, Dec 21). Check work against it before showing him:
  - No flat shapes: light has a hot centre and fades out, never a plain disc (`g.glow`, not `draw_circle`).
  - Nothing pasted on: damage and effects look like part of the painted art, no cut-out holes.
  - If it adds nothing, take it out. Clean beats busy.
  - One family: every enemy looks made by the same hand as the Ossuary and Kagura.
  - Pat sees every visual change in game before it is committed.
- Wren is he/him.
- High Orbit is unnumbered until Pat settles story/stage order (he plans five stages). The Admiral's fight was rebuilt on Dec 23 with his
  yes ("Feels like a boss"); his art stays as it is.

## Saving tokens (more in issue #16)
- Read this file and the digests before opening source files; `grefs impact` before editing shared runtime.
- Review diffs (`git show --stat`, then only the files that matter), not whole files.
- Summarise bot runs and builds in a few lines (`gcheck.sh`); don't paste raw JSON.
- One post per decision in an issue; reply in the issue that owns the subject (#12 queue, #13 UI, #15 lab/research, #16 usage, #17 production).

## Music rule (Pat, Dec 22 8:06 AM)

This is not a rhythm game. The music follows the fight; the player never has to follow the music.
- No score, damage, chain or bonus may depend on the beat or on where the song is.
- Never make the player wait for the music to throw plates or set off Overgrowth. Any moment is a good moment.
- Never fake a quiet moment by turning the song down or muffling it: Pat heard it as a glitch. Slide to a passage of the song that really is quiet (`sfx.gd` `hush()`/`drop()`).
- Music may change and morph with the situation (quiet, build, drop), and waves or effects may land on the beat as dressing.
- Bullets slowing and hanging in the air belong to swarm formations (Pat, Dec 22 8:39 AM): the hang comes when a swarm locks into shape. Crafted encounters only, where it makes sense or adds drama; never a general mechanic. See `scripts/family/heldBreath.gd`.

## Start from the moment, not the technique (Pat, Dec 22 9:09 AM)

- Things move like what they are made of. Bone and armour are rigid: they crack, hinge, shift as whole plates. Only cloth, sinew, flesh, flame and smoke bend. (The breathing Warden was turned down for this.)
- An effect needs a reason in the scene. "It looks cool" is not one. (The rippling spine was turned down for this; Pat reads that ripple as heat, so keep it for heat, engine wash and shockwaves.)
- Do not go looking for places to use an engine feature. Pick a moment in the stage, decide what the player should feel, then use only what serves it.

## Bullet writing (Pat, Dec 22 10:59 AM: "thats the intent and design that im looking for more of. when appropriate")

- Every shot belongs to a drawing. Scattered single shots read as "random garbage fired from a shotgun" (Pat).
- Pink is ink: an unbroken stroke, thick on a bend, thin where it crosses. It is there to be ridden. Red is the blade: straight, cuts across the ink, always leaves a door.
- Strokes are alive: ink runs through the shape, swells, pulses; a shape never just slides down the screen like a sticker.
- The writing suits the writer. What a ship is made of and how it fights decide its hand. Pat turned down a flower on the Gunship.
- Not everywhere: use it where it makes the moment, and leave quiet round it. See `scripts/family/helixGunship.gd` (ink), `gunshipStorm.gd` (its strokes) and the figure fields on `Shot` in game.gd.

## The game, in five lines (Pat, Dec 23)
1. Graft pink bullets to build your armor. Your Fever climbs.
2. The hotter you run, the harder they fight and the more you score.
3. Throw your armor to clear the screen and cool down. The more you clear in one go, the more each one pays. (That count is your Chain.)
4. Stay full long enough and unleash Overgrowth.
5. Never touch blue.

Four names, one meaning each: **Grafting**, **Fever** (the bar; it was called Infection), **Overgrowth**, **Chain**. "Infection" and "Harvest" are
retired; the rules are at `# FEVER` in `game.gd` (`heat` in the code). The game before Fever is commit `b2fa4744`.

## Where the game is going (Pat, Dec 23)

A true bullet hell. "The screen is filled with patterns and shapes of bullets of different sizes and you are weaving and dodging and shooting
and the music is building, and you're caught in that one moment you dont think you escape and you clear the screen ... and you're right back again."
The look: a dark 90s OVA (Akira, Cyber City Oedo); enemies in the vein of Zeiram.
- One take: nothing before the last boss stops the stage. A big ship is an enemy in the stream: no alarm, name card, bar or silence.
- Many and slow: it looks impossible and it is not. Never answer "too easy" with fast aimed shots.
- Each enemy has a small handwriting of its own; never the whole palette. Gunship: ink and halos. Ossuary: a spine and its arcs drawn in bullets, round seeds (the
  "no ribs" rule is about the ships' armour). Admiral: rice,
  red lances, searchlights. Squads: round seeds, in the shape they fly. Kept for later stages: the cell bullet (`FV.big_look` 3).
- No red bars across a pattern. Dozens of them as an encounter of their own is fine (`stage.gd` `gates()`).
- Pink and red must make you choose: a full shell eats no more pink, a ring throw spares red, only Overgrowth clears everything.
- A red that stands by itself is a thorn (look 3); the line (look 30) is only for one long stroke: bars, a rib, a red stretch of ink (Pat, Dec 31).
- Red is the price of the pink, never a wall in front of it (Pat, Dec 23). Every pattern must leave the choice to ride the ink or not, and
  both must cost or pay something. A solid red beam between the player and the ink is out.
- Work big: one bold version of a moment Pat names, that he would notice in ten seconds. Not a string of tuning passes.
