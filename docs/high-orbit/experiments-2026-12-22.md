# High Orbit: what is in the build, its switch, and where Pat stands

Claude (chat), Dec 22 2026, for director item 7961852757. Pushed head: `f6522431`. Pat decides keep, change or drop.
Runs: same seed (6), same bot, one switch each. Normal run: clear at 307.2 s, 12 deaths, 992,688 points.

## Gameplay

| What | Switch to turn it off | Run with the switch | Pat |
|---|---|---|---|
| Gunship duel, written bullets, crossing whips | `--oldgun` | 277.7 s, 8 deaths, 964,464 | liked it; whips not yet judged in play |
| Swarm locks, bullets hang, throw drops them | `--nohang` | 283.6 s, 12 deaths, 1,052,861 | "the encounter is good" |
| Wider graft reach while riding a stroke | `--oldgraft` | 307.2 s, 12 deaths, 992,441 | came with the duel; not judged alone |
| Split Shell ring from the lower gun | none (`--ringtop` is a picture check) | | approved; balance waits |
| Extra ships at 1, 3 and 6 million | none | | his own rule, restored |
| Harvest scoring | OFF; OPTIONS turns it on (`--harvest`) | 307.2 s, 12 deaths, 1,074,511 | trial |
| Showpiece on the title menu | none | | test entry; not decided for release |

**Correction, Dec 22 6:45 PM.** `--oldgraft` changed almost nothing above because the wider reach never worked for pink bullets: the
drawn ring opened to 25 px, the catch stayed at 18. It works from this batch on, with a fixture. It makes the run much easier for the
bots, so the numbers in this file are from before the fix: seed 6 now clears at 291.7 s with 6 deaths (was 12), seed 9 at 292.2 s with
4 (was 12), the human-like pilot 5 deaths (was 16). Balance waits for Pat's pass.

## Looks only

Each switch below gives exactly the normal run: same time, deaths and score.

| What | Switch | Pat |
|---|---|---|
| Explosions | `--oldblast`, `--still`, `--quick` | approved |
| Kill sounds | `--oldboom` | fine for now; new sounds from Dec 29 |
| Hit freeze | `--nohold` | approved |
| Hunter's death | `--oldrip` | approved |
| Amber firing glow | `--oldtell` | approved |
| Hit flash shape | `--oldglow` | in the build |
| Banking | `--nolean` | approved |
| Split Shell art | `--oldshell` | approved |
| Hits light the ship | `--nohitlight` | OPTIONS row |
| Area colours | OFF; `--areacolor` | off, he has his own ideas |

Parked, not in the build: engine glow (`parked/engine-glow`), Split Shell plates blown off (`--shellplates`), new Infection visuals.

## Checked for this list

- **Split Shell owed cases**: cycle, damage, retreat, retry, parking and a way through are fixtures (`shell_fixtures.gd`) and pass.
- **Ossuary cannon**: filmed every 1/30 s through a volley. It warms, fires, kicks back about 3 px along the barrel and settles in its socket.
- **Ossuary death**: filmed every 0.15 s. The hull goes while the last blast covers it; nothing is left floating.
- **Extra ships**: a continue does not pay the same ship twice. New fixture.
- **Scores and stars**: two leaks fixed. The showpiece could earn real bounty stars, and a short test copy could earn UNTOUCHED or a top ten place for half a stage. New fixture. Harvest keeps its own top tens.

## Not checked

- Whether each switch matches the build from before its change, move for move. The runs only compare against today's build.
- People playing for the first time.

Windows, controller and sound: Pat plays the test copies on Windows, front to back, with a controller, and reports problems as they come up (Dec 22, 6:23 PM). No need to list these as untested.
