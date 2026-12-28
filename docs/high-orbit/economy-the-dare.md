# THE DARE: the complete package (finisher, Dec 28)

Branch `duet/econ-dare2`, commit 062a8d35, on top of the refiner's 4b229a4f. Off by default; `--fv=preset:dare` turns all of it on. The game with no flags is unchanged (gcheck seed 6 1214021/19, seed 9 1763179/20), and all fixtures pass, including a new one for these rules.

## How to Play
> **Graze pink to grow your shell: a full shell is x6, and everything you score is multiplied by it. Hold it full with bullets close around you and the Dare climbs a step a second, up to x12, while the enemy fires faster. Your next throw cashes it; a red cut knocks off two steps, the Dare bleeds while you're short of full, and when a boss's gold clock runs out, nothing pays more than x1.**

## The rules
| # | Rule | Numbers |
|---|---|---|
| 1 | Fever is your shell | ±1/36 of the bar for each plate gained or lost. A core's 12 plates count |
| 2 | Everything pays at your Fever | x = 1 + 5·(plates/36)². Throws, kills, medals, boss bonuses, cores |
| 3 | The Dare | while full: +1/s × min(1, bullets within 80 px ÷ 12), up to +6 (x12). Each step makes enemy bullets 2% faster. A red shaved close adds +0.5 |
| 4 | Cash it | any throw (Overgrowth too) pays at Fever + Dare and spends the Dare. The Chain: bullet N of a throw pays 10·N up to N = 200, then 2,000 each |
| 5 | The price | a red cut takes 2 steps and 3 plates. Short of full, the Dare loses 1 a second. A death takes the Dare, the shell and a ship |
| 6 | The boss's clock | once the gold line under a boss's bar runs out, nothing pays more than x1, and the Dare is gone, until it dies |
| 7 | Strain | each Overgrowth still thickens the storms; no Fever floor |
| 8 | Extra ships | **2M, 10M, 25M**, one at a time (the next at least 3 s later) |
| 9 | Tally | SHIPS LEFT 100,000 each; DARES CASHED (how many, best x) |

## Bot runs (one process at a time; logs in the dare3 logs (kept off the repo))
Holder and expert thrower ran all six guns on seeds 1, 6 and 9 (18 runs each). The others ran SPREAD and SHEAR on the same seeds.

| player | score median (mean) | deaths | x at throw | ships (2/10/25M) | 1st / 2nd / 3rd ship |
|---|---|---|---|---|---|
| plain bot | 2.1M (2.0) | 19.5 | 1.36 | 0.7 | 4 of 6 at ~342 s / – / – |
| cautious | 8.5M (8.9) | 3.5 | 2.80 | 1.2 | 92 s / 1 of 6 / – |
| Pat-like thrower | 17.3M (17.1) | 4.8 | 4.90 | 2.0 | 51 s / 156 s / – |
| expert thrower | 18.2M (18.5) | 3.9 | 5.70 | 2.1 | 52 s / 150 s / 1 of 18 |
| **holder** | **27.9M (30.7)** | 4.5 | 8.31 | 2.8 | 42 s / 127 s / 15 of 18 at 238 s |

- **At the same skill, holding pays 1.66× by mean, 1.53× by median** (it was 2.1×). The holder dies 1.0 times a minute while full and 0.31 otherwise, so the danger is real. Its best throw is worth 4–14M (was 15–17M).
- The Dare is 34% of a holder's score: 9.4 Dares cashed a run at +3.8 (was +5.0), with 36 red cuts while carrying one.
- **Guns:** holder means are SPREAD 35.0M, SHEAR 31.7, SEEKER 30.6, TALON 29.3, HOLLOW 27.4, PEARL 24.1 (36 runs pooled): a 1.45× spread (the review found 1.6× on two guns). Throwers: 15.7 (HOLLOW) to 19.9M (TALON), 1.27×.

## What changed since 4b229a4f, and why (each a switch)
1. **HUD read ×12.0 as ×2.0.** `_reading()` now fades a second digit in past ×9.9. Today's Fever stops at ×6.0, so the default HUD draws exactly as before. With the Dare on, it has one picture: **gold on the outer ring, 3 of its 18 plates a step**, on both HUDs (the plate cells along the bottom, the ring diagram on the wide panel). A cut takes 3 plates and 2 steps, so you watch the gold go. The heartbeat keeps quickening, twice as fast at ×12. Step cue pitch capped under 2×. *Proposed, not built:* the same gold on the ship's own ring, a shimmer and a third note at the cap, digit groups in the score.
2. **Boss milking** (`boss_clock`). With bosses 3× tougher (test switch `stall:3`, holder, seeds 6 and 9), the score went from 36M/33M to **80M/80M** without the clock, and to 36M/39M with it (deaths 6.0 to 9.5). Stalling no longer pays. In normal play holders spend 18 s a run past the clock and earn 1.1% of their score there. The readout falling to ×1.0 is the signal.
3. **Holding fire** (`dare_near:80`, `dare_storm:12`). The whole screen averaged 250 bullets against 60 needed, so the old condition was always met, even camping at the bottom. Within 80 px a holder averages 13.7, so where you fly now sets the climb, not whether you shoot (gun spread 1.45×). **One throw** (`one_cap:200`): in a paired run (same play, chain top only), holders lose 10% and throwers 2%, and the top throw's share falls from 30% to 25%. Linear past 200 keeps the Chain's promise for every throw a thrower makes.
4. **The price** (`dare_cut:2`, `dare_drain:1`). Alone (6 holder runs each), average cash went from +5.0 to +4.75 with cut 2 and +4.8 with the bleed: pink refills a shell in under a second. The bleed still closes a hole: with "waits" you could bank ×12 at 34 plates, where pink is eaten and safe. With near counting at 16 the ratio fell to 1.55×, so the count is 12. Cut 1 gave +4.3 and the same ratio; 2 steps feels more dangerous. **PEARL:** a drone that takes a red now costs the steps too. **HOLLOW:** the siphon rests on a full shell, because it was bending pink into the heart, where it is lethal (the same bug exists in today's game; fixed only under the preset).
5. **Harder past ×6** (`dare_speed:0.02`). +2% bullet speed per step, +12% at ×12. Deaths while full stayed at 1.0–1.3 a minute (the bot can't show it), but every step now makes the fight harder, as rule 2 says.
6. **Extra ships** (`ext_gap:3`, 2M/10M/25M). One ship at a time, never two cues at once. **2M** is the mercy ship: the plain bot gets it in 4 runs of 6, late (~342 s), and the cautious player at 92 s (128 s at 3M). **10M** goes to every thrower around 150 s, and to the cautious player in 1 run of 6. **25M** is the Dare's prize: holders get it in 15 of 18 runs, throwers in 1 of 18. 8M/20M gave throwers a third ship in 5 of 18 and blurs the prize. Arcade game overs: bot 6/6, cautious 1/6, Pat-like 1/6, expert 4/18, holder 3/18.

## Exploits re-checked
Camping full without throwing makes 8.6M (was 9.6M), under half a thrower's score. For boss stalling, see item 2. Suicide, ring taps and red shaves are unchanged.

## Every switch (all off unless `preset:dare`)
| change | switch | preset |
|---|---|---|
| Fever by the plate; cores count | `per_plate`, `plate_heat`, `core_heat` | 1, 1/36, 1 |
| the Dare | `dare`, `dare_rate`, `dare_max`, `dare_red` | 1, 1.0, 6, 0.5 |
| near count | `dare_near`, `dare_storm` | 80 px, 12 |
| the price | `dare_cut`, `dare_drain` | 2, 1/s |
| faster per step | `dare_speed` | 0.02 |
| boss clock | `boss_clock` | 1 |
| chain top | `one_cap` | 200 (today 300) |
| every point at the Fever of the moment | `dare_all` | 1 |
| no strain floor | `no_floor` | 1 |
| ships | `ext1`/`ext2`/`ext3`, `ext_gap` | 2M/10M/25M, 3 s |
| tally ship value | `ships_pay` | 100,000 |
| PEARL drone cut, HOLLOW siphon rest, gold ring, cut sound, DARES CASHED | on with `dare` | – |

## Only Pat can answer
1. Is **×1 once the boss's clock runs out** the right stick? The softer version (only the Dare stops) still paid holders their run's average rate past the clock.
2. Should the HOLLOW siphon also rest on a full shell in today's game? It is a real bug there too.
3. Is ×12 the right top, and should a red cut cost 2 steps or 1? The data can't tell them apart; it's a matter of feel.
4. Should the ship itself carry the gold (built in the HUD only)?
5. Should a core caught on a full shell add a Dare step?

Notes: the expert set ran at a near count of 16 (it matters only while a thrower carries a Dare, +0.56 average). 
