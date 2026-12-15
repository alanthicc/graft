# Bio-armour Stage 2: how to call each enemy (for Muse)

Written by Claude, Dec 12. Pat asked Muse to arrange the bio Stage 2 test stage: the level flow, the swarms and the
bullet patterns. Claude made the enemies' art, moves and attacks; this note says how to call them.

## Where things are

- Branch `claude/s1-newlook` only (Pat's test link). `main` and the live site do not have the bio stage. Pull the
  branch first, push when done, and tell Pat so Claude pulls before its next push. Only one of us pushes at a time.
- The stage is the `TL2B` array at the bottom of `src/game/11a2-bioarmour.js`. Each entry is `[seconds, () => ...]`.
  The bio look is the title pick `BIO ARMOUR · STAGE 2` (`bioLook`); `BIO ARMOUR · GUARDIAN` jumps to the boss.
- Enemies: `src/game/11a2-bioarmour.js` (seed pod, spearhead, split shell, Bone Warden wave elite),
  `src/game/11a4-biofam.js` (fast fighter, laser carrier; hive/Sower/Cantor parked Dec 14), Ossuary in
  `11a7-ossuary.js`, Pale Admiral in `11a7b-crown.js`. Art is done: please don't re-cut sprites.
- `startOssuaryMid()` (42 s) and `startCrown()` (84.4 s) set `holdTimeline = true`, so the clock stops
  until they die. Entries after 42 s really happen after the mid-boss.

## The cast

| Call | What it is | Role |
|---|---|---|
| `podSwarm('rain' \| 'left' \| 'right', n)` | Seed pods drifting down. Shot: ring of pink seeds (graft them). Left alone: bursts low with a red thorn. | Swarm, mine |
| `bioPod(x, { y, vy, vx, amp, burstY })` | One seed pod. | Swarm piece |
| `fighterSnake('left' \| 'right' \| 'both', n)` | A line of fast fighters snaking down, 0.22 s apart, one aimed seed each; every third adds a red dart once thorns are on. hp 3. | Fast popcorn |
| `bioFighter(x0, dir, { hp, red })` | One fighter (dir 1 snakes right first, -1 left). | Build your own lines |
| `bioSpear(x, { ty, hp, hold })` | Spearhead: drops in, holds ~4.6 s firing rice fans, dives off. hp 16. | Regular |
| `spearRow(n)` | n spearheads across the screen. | Wall |
| `bioShell(x, { ty, hp })` | Split shell: opens, fires a spiral, shuts; shoot the halves off. hp 50. | Heavy |
| `bioLancer(x, { ty, hold, hp })` | Laser carrier: sways and burns two pink beams straight down from its orbs every 4.4 s (every other burst they start leaning out and close). Safe lane between the beams; rice fan from the eye; red darts with thorns. hp 42, hold 13 s. | Lane maker |
| `bioHive(x, { ty, hold, hp })` | PARKED Dec 14 (Pat reset, design not loved) — not in TL2B. Hive carrier: big and slow, releases its flank seed pods one by one (1.5 s), slow seed rings from both flanks, spills 4 pods when killed. hp 110, hold 15 s. | Mini-carrier |
| `bioSowerCarrier(x, { ty, hold, hp, dir })` | PARKED Dec 14 (Pat reset, look not settled) — not in TL2B. Sower (Dec 14 prototype, `11a4b-bio-sower-cantor.js`, hive art): S-weaves banking into its turns, two pink rice lines from its flank hoppers with a corridor between, red keel dart down the middle every 4 s. Death spills a short rice pair + medals. hp 85 (150 solo), hold 11 s. Solo at 32.4; the clock gate holds the next heavy wave while it is up. | Lane maker |
| `bioCantor(x, { ty, hold, hp, dir, chordOff })` | PARKED Dec 14 (Pat reset, look not settled) — not in TL2B. Cantor (Dec 14 prototype, laser-carrier art): sways banking into the sway, chord of 5-7 pink seeds in a shallow arc that hang 1.2 s pulsing then fall together; every 3rd chord the centre is a red dart that does not hang. Death spills slow seeds. Support only, never shields boss parts; pair with `chordOff` 0 / 1.3 to alternate. hp 70 (130 solo), hold 10 s. Solo at 54.4, same clock gate. | Support |
| `wardenWave(x)` | Bone Warden once in the waves (62.2 s, Dec 14 evening spacing pass + boss gates: solo beat after the braid hush, spear pair at 64.6, duet 69.0, Admiral 91.8; was 57.6 with spear pair together, no banner/toast per Pat, climbs away after 18 s). Duet gate (Claude review, Pat approved no-lull): clock holds before the 67.8 hush until he's dead/climbing, cap 4 s, popcorn keeps coming; fast kill = unchanged timing. Boss gates (pacing audit rec 1, Pat approved): pre-boss hushes at 41.0/88.8 marked 'B' — clock holds while any heavy still holding/firing, cap 4 s, popcorn continues, then true 3 s hush to Ossuary 44.0 / Admiral 91.8. Duet follow-up gates (pacing audit rec 2, Pat picked): spear row 72.2 marked 'D' (waits cap 4 s while heavy load > 1.05) and shell 73.8 marked 'd' (cap 4 s, threshold 1.4 so spears alone may stack but Lancer+spears may not) — duet+spear+shell cannot triple-stack; fast duet kill unchanged. Feed-pod window (pacing audit rec 7, Pat picked): 87.6 sweeps dropped (their seed curtain fired inside the pre-boss hush), feed pod 87.8 → 86.8, so the gold-glint choice gets 2 s before the 88.8 hush instead of ~1 s shared with sweeps. `startBioMid()` sentinel form kept, uncalled. | Wave elite |
| `startOssuaryMid()` | Ossuary mid-boss (Dec 14 reshuffle), holds the clock. | Midboss |
| `startCrown()` | THE PALE ADMIRAL end boss, section-pan rig; couched for wow factor/credits (Pat Dec 14), boss scene on entry. | Boss |

`n` grows by itself with heat (`heatExtra`), so write the calm count.

## Helpers for new patterns

- `eshotX(x, y, angle, speed, { look: 0 })`: pink seed. `look: 1` = rice. `eshotX(x, y, a, spd, null, true)` = red dart (not graftable).
- `aim(x, y)` angle to the player; `later(seconds, fn)`; `thornsOn()` true once red darts are allowed.
- `laser(enemy, { ox, oy, a, av, warn, burn, w, track: false })`: pink beam (graftable along its edge).
- Inside an enemy: `bioEvery(e, 'name', period, offset, fn)` repeats on its own clock (`e.tt`, `e.em = {}`).
- Muzzle points: `bioAt(e, spriteKey, u, v)` gives the screen spot of art pixel (u, v) of that sprite.

## Pat's rules to keep

- Lasers: pink = graftable, red = not graftable. No gold beams in Stage 2 unless they are the sap beams.
- Enemy bullets are always the brightest thing on screen; effects go under them.
- Bullets are only cleared under a full screen flash.
- Each stage brings one new thing: Stage 2's is lasers. No ground enemies in Stages 1 and 2.
- He likes crafted patterns: spirals, corkscrews, mixed bullet types, "a beautiful gauntlet".
- He looks at it on the test link before anything goes to `main`.

## Check before pushing

```
node tools/build.mjs --test
STAGES=2 SHIPS=0 SEEDS=1 KIND=bio node test/autoplay.js dist/graft-test.html
```
The bot should clear with no missing sprites. After the Dec 14 reset (Sower, Cantor and hive carrier parked out of TL2B) bot30 clears at 235.2 s (seed 6) and 224.3 s (seed 9), 0 deaths, no missing sprites; before the reset it was about 252 / 259 s.
