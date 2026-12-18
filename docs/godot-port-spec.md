# High Orbit: gameplay numbers for the Godot port

Pat, Dec 17 9:22 PM CT: the stage is called High Orbit, with no stage number, until the refreshed story and
stage order are settled. (The HTML code still calls it the bio stage or Stage 2.)

Read from `claude/s1-newlook` at 0d2384d2 (Dec 18). This is what the HTML build does today, so the Godot
build can match it before anyone improves it. Each line names the file it came from. Where a value differs
off the bio stage, only the bio value is given.

## Screen and units
- Screen 360 x 640 game units (`00-core.js` W, H). 1 game unit = 1 art px = 2 screen px (`PXS = 2`).
- Bio field is 540 wide: 90 extra each side (`11a5-pan.js` PAN). The view slides up to 90 toward the side the
  ship flies to, eased; the far background slides half as far; HUD, banners and flashes stay put.
- `spreadX(x, m)` stretches wave x positions from the 360 layout onto the 540 field, keeping big enemies m in.

## The Hunter
- Start (180, 560). Movement clamp: x within field edges +/- 10, y 90 to 626 (`15-update.js` updatePlayer).
- Speed 215 units/s; diagonal x 0.7071. Focus multiplies by SHIP_FOCUS (0.45 for the default gun set).
- Weight: speed x (1 - 0.08 per plate ring started), so 0.76 with all three rings in use.
- Bank: target = horizontal speed / 150, clamped to +/-1, eased at rate 11/s.
- Focus pose (hvK) goes 0 to 1 in 0.2 s and holds, no bounce. Shell scale eases to 0.74 in Focus at rate 10/s.
- Main shot: every 0.07 s, two bolts 6 apart (3 in Focus), from 14 above the ship, speed 1000 up, damage 1.
- Gun tiers by plate count: 6+ tier 1, 18+ tier 2, 30+ tier 3 (`fireTier`). Six guns in the hangar
  (`12h-hangar.js` WPN): SPREAD, TALON, SEEKER, SHEAR, PEARL, LEECH. Tier guns and Focus moves differ per gun.
- Respawn: 1.6 s after a death, enters from below (y 670) to y 560, 2.6 s invulnerable, 0.7 s entry.
- Lives 3 (Arcade). Extra ships at 1M, 3M, 6M only.

## Hit and graze
- Heart-only hit: a bullet kills when distance < r x 0.55 + 1.6 (standard seed r 4 gives 3.8, `CORE_HIT_R`).
- Body contact with an enemy's hit circles (+2) also kills.
- A death clears the whole shell, the chain and the streak, and wipes the screen under a white flash on the bio
  stage (`bioDeathClear`). Heat never falls on a death.
- Settled by Pat (Dec 17): heart contact is always lethal. Every enemy bullet kills on heart contact, pink
  seeds included, whatever plates you carry. There is no rule that spends a plate instead.
- Graze ring radius 18 (`GRAZE_R`). A pink bullet grafts at its closest pass inside the ring: the first frame it
  moves 0.5 or more farther out. Red darts never graft; a red graze pays 15 x chain x streak when it leaves.
- A pink graze with the shell full pays 10 x chain x streak once (or banks a buzz at 36 plates).

## Plates (the shell)
- Three rings: 6, 12 and 18 slots (36 total) at radii 18, 27, 36, spinning 0.5, 0.36, 0.24 rad/s
  (`06-graft-shell.js`). Bio: plates land whole (no ripening).
- Catch: a tendril reaches for 40% of 0.26 s, then reels the seed in; it seats at 0.26 s.
- Each graft: 40 points x chain x streak, bumps the streak, refreshes the chain.
- Red darts and scorch shots break a plate they touch.
- Overgrowth: release all 36 after holding a full shell for 4 s.

## Release
- Keys: a tap throws only the outermost ring that has plates; holding 0.4 s throws every plate. Autofire is
  always on. Default keys: arrows or WASD, Focus Shift, release X or K, pause P; pad focus buttons 4-7,
  release 0 and 2, pause 9.
- Slot pick: inner ring first; inside a ring the side you graze from fills first (odd or even slots).
- Each plate becomes a gold shard: launched outward at 200 (+80 up), slows x 0.9 per frame for 0.12 s, then
  speeds up by 900/s to 480 and turns up to 10 rad/s toward the nearest target. Life 2.6 s.
- Shard damage 4 x relMult, where relMult = 1 + N/6 for a release of N plates.
- Score per plate 50 x (1 + 2 x min(1, N/36)) on the bio stage, doubled for a burning plate.
- Each enemy bullet inside the graze ring at the moment of release pays 100 (close-call bonus).

## Score helpers
- Chain multiplier 1 + 0.5 x chain. On the bio stage the chain is capped at 10, rises by 1 for each full ring
  in a release, and leaks one step after 10 s without a graft or release.
- Streak multiplier 1 + min(streak, 30)/10; the streak lapses after 1.1 s. Ending a streak of 8+ pays
  100 x streak x chain.
- Point blank: a kill under 48 away pays x2 and drops 3 slow pink seeds; under 80 pays x1.5 and drops 2.

## INFECTION (heat)
- 0 to 1 (Casual caps at 0.45). Creeps up 0.002/s outside bosses, rises with kills, big releases and full
  shells; only a broken plate cools it (`08b-heat.js`).
- Bullet speed x (1 + 0.28 x heat); enemy pace x (1 + 0.2 x heat); bosses x (1 + 0.15 x heat);
  waves gain round(n x 0.5 x heat) enemies; score x (1 + 0.5 x heat).

## Enemy bullets
- Standard seed r 4, red dart r 3.2, spore r 7 (`07-helpers.js` eshot, `11a2c-bio-shots.js`).
- Seed look by speed: 150 and up is rice (look 1), 76 and under is orb (look 2), otherwise seed (look 0).
- Speed x mode (Casual 0.82, Arcade 1, Hard 1.15) x heat.
- Life 12 s; a shot still moving inside the field gets 2 s more, up to 20 times. Cap 900 on screen.
- Bio shot kinds: spore (bursts into a rice ring plus a half-step seed ring), spear (a line of red darts
  6 apart), lance (one long red quill, segment hit box), ribbon (weaving rice stream), cluster (seeds round an
  orb that open into a flower).
- Every pattern aims by rule, never at random (`07e-patterns.js` gapOn, turnBy).

## Stage timeline
- `TL2B` in `11a2-bioarmour.js` (run `node tools/agent/map.mjs tl TL2B`). Seven sections: hook (1.4 s),
  the shell opens (12.8 s, first Kagura shell), laser school (22.8 s), the gunship (33.4 s), Ossuary
  mid-boss (44.0 s), the family together (46.6 s), run-in (75.8 s), Pale Admiral (92.8 s).
- Gate markers: H waits for heavies, B is a boss gate after a 3 s hush.
- Port it as a data file with the same times and markers. Done: `docs/high-orbit/timeline.json` (54 events, each
  with its time, gate, section and every spawn call with its arguments and delay), written by
  `node tools/agent/export-timeline.mjs src/game/11a2-bioarmour.js`. The gate rules are spelled out in the file.
  Popcorn divers come in threes between the timed waves while the screen is thin (not in the timeline; see the
  popcorn section of `11a2-bioarmour.js`).

## Rules that are not numbers
Every rule in AGENTS.md "Rules Pat set" holds. In particular: bullets are the brightest thing, bullets clear
only under a full white flash, no text toasts or cards in fights, shake only on mid and end boss deaths and
player hits, slow motion only on the final boss death.
