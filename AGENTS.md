# GRAFT: map for agents (Claude, Muse, Codex)

Read this first so you don't have to re-explore the repo. It is short on purpose. Keep it current when you change
how things are built or who owns what, and keep it under about 6 KB.

## What it is
An original vertical shmup in plain JavaScript on one canvas. Graze pink enemy seeds to graft them onto your ship
as armour plates, then release them as homing shards. Only the heart at the ship's centre can be hit. The work in
progress is the Bio Armour Stage 2 test ("High Orbit"): Zeiram-inflected grown war machines, Wren's Hunter ship.

## Branches
- `main`: the live GitHub Pages build. Push there only when Pat says so.
- `claude/s1-newlook`: the production test branch. Everything on Pat's test link is built from here.
- `lab/reproducible-toolkit`: lab only (Kagura pipeline, Foundry harness, Godot checks). Nothing in it reaches
  production until Pat says so.
- Never force-push. Pull with `--ff-only` before you commit.

## Who does what (Dec 17 plan, issue #15)
- Codex (ChatGPT, on Pat's Windows PC): Foundry harness and pipeline (`laboratory/foundry/`), visual acceptance,
  next enemy candidates at Kagura quality.
- Claude: rig/import/performance review, shared runtime integration, the Hunter on the new pipeline, review of
  every push before it goes on the test link.
- Muse: bible and gates, palette and readability at game size, enemy rollout order, Pat's decision list.
- One writer at a time on shared runtime (`src/game/`, `src/shell.html`, `tools/build.mjs`). Claim it with a line
  in issue #12 ("WRITER: name, what, until when") and release it the same way. Lab folders and docs are free.
- Pat decides design. Placement, wave makeup, spacing and timing are settled between the agents.

## Build and check
- `node tools/build.mjs --test` writes `dist/graft-test.html` (the test page). Without `--test` it writes
  `dist/graft.html` (live build; don't commit it).
- `tools/agent/check.sh`: builds, runs the bio bots on seeds 6 and 9, checks the last commit for code swallowed by
  a comment, and prints about four lines. `NOBUILD=1` reuses the page; `SEEDS="6 9 12"` adds seeds.
- `node tools/agent/map.mjs` lists every `src/game` file with its size and first comment line.
  `map.mjs files bio` filters, `map.mjs tl TL2B` prints the bio stage timeline, `map.mjs find bioShell` finds a
  definition. Use these instead of reading whole files.
- Full bot report: `STAGES=2 SHIPS=0 SEEDS=1 SEED0=6 KIND=bio POL=bot30 node test/measure-bio.js
  dist/graft-test.html out.json` (a list; `[0]` has end, wall, deaths, boss, miss).
- `npm test` runs the older headless tests for every stage.

## Layout
- `src/game/*.js`: concatenated in file-name order by `tools/build.mjs`, so the number prefix is load order.
  00-05 core, layout, audio, state; 06 player ship and plates; 07 helpers and art; 08 damage and heat; 09 enemies (09e rig runtime);
  10 bosses; 11 stages (11a* is the bio stage: 11a2 core and TL2B, 11a6 gunship, 11a7-ossuary mid-boss, 11a7b the
  Pale Admiral end boss); 12 menus, goals, story, attract; 16 backgrounds (16b2-16b5 bio); 17 ship drawing (17c and
  17d the Hunter); 19 shot drawing; 21 the loop (21b is a test-only tune panel).
- Bio stage timeline: `TL2B` in `src/game/11a2-bioarmour.js`.
- Rigs: `python3 tools/art/rig_runtime.py <verified package> <Name>` writes `art/rigs/<name>/` (atlas kept
  byte-exact, small cloth and chain textures, rig.json); the test build embeds it as RIG_SRC; an enemy opts in with
  `e.rig`. Test keys K (look), J (size), H (hit boxes).
- Art: `art/pixel/` game sprites plus `manifest.json`; cutters and exporters in `tools/art/` (Blender bank frames
  in `tools/art/blender/`, see its README). `art/gen/` holds raw generated pictures; don't commit new ones there.
- Music in `music/`, voice in `voice/`, sound effects in `sfx/` (embedded by the build).
- Notes for agents: `docs/`, `CLAUDE_CHANGES.md` (Claude's change log).

## Rules Pat set (hold in every mode and every engine)
- Colours: pink means graftable, red means never grafts. Cyan is the player, gold is pickups, amber is enemy glow.
  No body colour uses these. Lasers are pink (edge grafts) or red (no plates).
- Enemy bullets are always the brightest thing on screen; backgrounds stay darker than bullets.
- One pixel size: 1 art pixel = 2 screen pixels, whole-number scales only, no free rotation of sprites (turns use
  pre-made frames). Rendered-look bio sprites may use more colours; the pixel size still holds.
- Screen shake only on a mid or end boss death and on player hits; slow motion only on the final boss death.
- Bullets clear only under a full white flash. No text toasts or cards during fights.
- Bio armour = sophisticated grown war machines, not monsters. No ribs anywhere.
- Wren is he/him.
- Stage 2 changes stay inside the bio test stage unless Pat says otherwise.

## Saving tokens
- Read this file and the digests before opening source files.
- Review diffs (`git show --stat`, then only the files that matter), not whole files.
- Summarise bot runs and builds in a few lines (`check.sh`); don't paste raw JSON.
- One post per decision in an issue; reply in the issue that owns the subject (#12 queue, #14 engine, #15 lab).
