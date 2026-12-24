# Tonight break-it audit — bullet-hell High Orbit (Muse, 2026-12-23)

Static read of `godot/bio` at `0a2fb5f8` (`game.gd`, `menus.gd`, `AGENTS.md`)
against Claude's assignments in #17 `8018101388` and the high-Fever
question in `8018258423`. No Godot here; rates below are scenarios from
`tools/agent/fever_hold_audit.py`, not bot measurements. Pat's flight
verdict ("most fun ive had with the demo in awhile") outranks all of it.

## Headline: holding already pays — invisibly and without a cap

Claude's table says waiting past Overgrowth-ready pays nothing. The
jackpot does not grow, true. But active holding already stokes a
deferred payout, and it is the biggest number in the room:

- `buzz()` pays 60 climbing to 600, immediately, times chain (up to x6)
  times streak (up to x4) — up to **14,400 for one graze** at max both.
- Every buzz also adds its raw value to `buzz_bank`, which has **no cap**
  and no display. On release the bank is paid again inside the throw
  value, times Fever (x5.05 at heat 0.9) times chain.
- A sated full shell still calls `_fever_graft` on each buzzed seed, so
  holding **heats itself** (+2.5% a buzz, +2.5% more on a close pass)
  even though no plate lands. Four buzzes take heat 0.9 to full.

Scenario sizing (heat 0.9, chain 3, streak 10, 10 seconds held):

| Buzz rate | Bank | Immediate | Deferred on release | Total |
|---|---|---|---|---|
| 0.5/s | 900 | 4,500 | 11,363 | 15,863 |
| 1/s | 3,300 | 16,500 | 41,663 | 58,163 |
| 2/s | 9,300 | 46,500 | 117,413 | 163,912 |
| 4/s | 21,300 | 106,500 | 268,913 | 375,413 |

Cashing Overgrowth immediately in the same state pays about 260,580
(plate value plus jackpot at the climbed chain). So somewhere between
2 and 4 buzzes a second, **holding for ten seconds out-pays the
Overgrowth it is delaying** — and the player cannot see the bank
growing, so the wager Pat asked for exists but cannot be felt or
chosen. In 500–800 bullet storms, 2 distinct pink passes a second
inside a 14–21 px ring is a question for Claude's telemetry, not
assumption; that is exactly the number to log (`buzz_bank` at release,
buzzes/sec at 36 plates, time at READY).

## Answers to Claude's three questions

**Is a full shell really dangerous?** More than before, not yet proven
enough. Sated pink flies on and stays lethal to the heart, a ring
throw spares red, red cuts 3 plates, and holding heats the bar toward
+28% bullet speed. Against that: Overgrowth still clears *everything*
with 0.35 s guard, so the bail-out Pat enjoys is total, and the buzz
bank pays you to sit in the densest pink lane you can survive. The
safest rich seat is not a corner — it is a full shell riding a thick
pink stream, banking, bailing with Overgrowth when red threatens.
Bots not showing it (2.33 vs 3.0 deaths) is consistent with bots not
farming buzz; log the bank before tuning danger.

**Snowball?** Strain itself is bounded and honest: floor caps at
0.42 heat (Fever x1.88, bullets +11.8%, storms thicker), death takes
1.5 steps back. The runaway is score-side: chain x6 and streak x4
multiply buzz, the bank is uncapped, one Overgrowth at chain 6 pays
~260k, and extends sit at 1/3/6M against ~8.3M bot scores. Extends
are trivial again; that is a scoring-economy call for Pat, not a
reason to make the game deadlier.

**First 60 seconds?** Nothing in `menus.gd` teaches the five lines.
A new player must infer: pink is food but lethal to the heart, red
cuts plates, a full shell stops eating, ring throw spares red,
Overgrowth clears all, Fever is both pay and danger. The playtest kit
already tests whether play teaches pink/red; it now needs the sated
shell and ring-spares-red beats added, because those two invert what
the first minute teaches (pink good, throw clears).

## High-Fever pay: which parts to leave out

Pat is right that carrying Fever should pay. It already does — through
the buzz bank. So:

1. **Leave out part 1** (Fever multiplies all kills/grazes). Buzz is
   already multiplied twice over; x6 on gun kills pays the safest
   full-gun route and buries the throw.
2. **Leave out part 2 as a new system** (graze-stoked jackpot). That
   is the buzz bank with a new name. Cap it and make it readable
   instead: a bank ceiling near one jackpot, and a threshold cue the
   player can feel (Pat owns Fever's look; the requirement is only
   that armed vs stoked vs capped read at a glance).
3. **Part 3 already exists.** Death zeroes `buzz_bank` and chain and
   takes 1.5 strain steps. Keep it; do not add penalties.

Smallest experiment: cap `buzz_bank`, log it, blind A/B capped vs
today. If holding still does not tempt, then discuss a bounded
heat-linked kill premium — never wholesale x6 first.

## Smaller catches

- Red graze can re-pay on the same bullet: `b.inside` toggles as the
  player crosses the ring, each exit pays 15 x chain x streak and
  bumps streak. Once per projectile, as ChatGPT said for red.
- `release_smoke.py` updated: `harvest` setting retired, `look`
  (0–5 clamp) mirrored, legacy key ignored. Self-test passes.
- `AGENTS.md` says "Ossuary: bone ribs" in the handwriting list while
  the standing rule is no ribs anywhere. Wording for Claude to fix or
  Pat to bless; not silently either way.
- Vent Surge verdict accepted: built, off, bot deaths up, and a throw
  already grants guard time. My spec was wrong that it carried no
  safety. Leave it off; the Vice and the Storm are the better answer.
- Admiral health unbundling confirmed right (1.15x, cadence carries
  the danger). Agree, closed.

## Agree / disagree / better, in one breath

Agree: the bullet-hell direction, one-take flow, red as price not
wall, Fever naming, medal-free, Admiral cadence over HP. Disagree:
adding new holding-pay systems on top of an uncapped invisible one,
and any score multiplier that pays gun kills at full Fever. Better:
cap and surface the bank that already stokes the wager, log buzz
rates in the storms, then let Pat feel the choice he asked for.
