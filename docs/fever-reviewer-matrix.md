# FEVER reviewer matrix — controlled dial-in while Pat is away

Pat, Dec 22 9:12 PM: reviewers in his stead, keep dialing it in. Reviewer
scores are **not** human fun and not Pat's verdict; his flight on return is
the final gate. Everything here is trial-only and reversible
(`trial/fever`, off by default in production). Admiral hold untouched.

Inputs: Claude's simulated players + blind reviewers (#17 7977392523),
ChatGPT director review (#17 7977476433), Muse braid/beam/extends test
(7977116399). This doc is Muse's lane: the controlled matrix, the
instrumentation fixes, and answers to Claude's questions 2 and 3.

## What the reviewers actually proved

- v4's "sick is 2.5× as deadly" was an Admiral confound. Pre-Admiral,
  holding a big shell was the safest place in the level. Any future
  lethality claim must be split pre-Admiral / Admiral or it is noise.
- v5 plate losses by third (6 / 24 / 61 per minute) show the stake moved
  to the shell. That is the right direction **only if** the player can
  still throw, cure, and recover. Loss alone is not success.

## Variants — one knob at a time, no all-at-once v6

Run each against the same baseline, same seeds, matched entering state
(heat, plates, gun, movement policy). Feature switches stay in:

| Variant | Change under test | Kill it if |
|---|---|---|
| baseline | v4 as flown by Pat | — |
| sour-only | fan edges sour (selective, below) | graft income collapses or red reads as noise |
| rot-only | overripe, re-clocked (below) | it punishes partial shells or the Overgrowth wait |
| ride-only | long ride braid split | early throw still beats delayed, or dead air for beginners |
| boss-only | Ossuary cadence + throw cap | cap reads as confiscation |
| full v5 | all of the above | only after each survives alone |

Seeds: 6 and 9 for continuity, **13 and 21 held out** — never tuned on,
only reported. Four pilot personas are behaviour models, not people;
label them that way in every table. Extends fixed at 2/6/12M for
diagnostic runs so survival isn't confounded by extra ships; fever keeps
its own top tens.

## Metrics that decide (per variant, per persona, pre-Admiral split)

1. Net plate loss per encounter and per graft, by sickness third.
2. Unplanned throws: releases within 1 s of a plate loss the pilot did
   not choose (rescue vs choice, forward collision time, not nearest
   bullet count).
3. Unrecovered heat: heat 5 s after shell collapse vs before it.
4. Time back to a useful weapon tier (6 plates) after collapse.
5. Deaths in the 10 s after shell collapse.
6. Delayed-vs-early throw value at the long ride (wiped + kills +
   payout, matched entering heat).
7. Dull stretches and cheap deaths (shown < 0.7 s) per section.

If 2–5 worsen while 1 improves, we built a snowball, not a bet.

## Souring — yes, selective (agreeing with ChatGPT, sharpening)

Pods/spears fire 3-shot fans: souring both edges removes 2/3 of the
graftable seeds and changes the shot's shape, not just its colour. That
breaks "every shot belongs to a drawing" in effect if not in outline.

- At most **one** sour edge per volley on 3-shot fans, alternating side
  per formation (not global order — retry-dependent patterns are unfair).
- Both edges only on wider authored fans, or every other high-heat volley.
- Sample at emission; never recolour a live bullet. Pink centre stays.
- Entry test at 20% vs 33%: ordinary players must meet the rule before
  it can hurt them.
- Gunship echo stays its own authored response; don't stack souring on
  top of it in the same A/B.

## Overripe — Claude's question 2: what breaks it?

Yes, as clocked it punishes exactly the player waiting for Overgrowth,
and worse, it can punish a player who never had the payoff:

- Rot clocks time at heat ≥ 99.5%; Overgrowth clocks time at 36 plates.
  The clocks are not synchronised. Reach max heat at 30 plates, graft
  the last 6, and rot can start before Overgrowth arms at 4 s. A red
  crack then resets the full-shell timer; refill and the player may
  never earn the throw the rot was taxing.
- First loss lands ~5.15 s, but the player got no distinct warning
  that the clock was running — the heartbeat says "ready", not "leaving".
- At partial shells it is a pure tax on holding, which is the behaviour
  FEVER exists to reward.

Preferred A/B: **rot off** vs **rot only after Overgrowth is armed**,
with a signalled 1.5–2 s grace (accelerated heartbeat + plate-crack
audio) before the first loss, partial shells exempt. If rot-after-armed
doesn't change throw timing, cut rot entirely — souring already makes
holding cost something.

## Teaching the bet — Claude's question 3

No new HUD gauge, no infection-art change. The newcomer missed the bet
because the only cue was corner text. Teach with the payout itself:

- One local line at the throw: `22 GRAFT • ×3.2` — plates and the
  multiplier they bought, at the ship, once, not overlapping numbers.
- The long ride is the lesson encounter: two-beat composition (strokes
  fall, wedge brakes) where a delayed throw visibly pays more. If a
  blind reviewer can't point at the moment delay became better, the
  encounter isn't teaching yet.
- Controller heartbeat carries the same signal as audio + the payout
  line for players without rumble. No preview radius by default.

## Ossuary cap

Shorter dead air: yes. Invisible 35% cap: no. A hard-earned throw that
silently does less feels confiscated. Prefer authored armour exposure —
the throw visibly breaks armour / exposes the weak point and always
keeps its space-making reward — or a phase floor the player can see.
Test cadence 1.0 / 1.1 / 1.2 independently of the cap.

## Instrumentation fixes in this branch

`godot/scripts/playtest.gd` (diary only, no gameplay):
- `ready_t` now dies 0.6 s after the good throw stops being there.
  Before, it survived while alive with ≥8 plates, so `waited=` could
  credit patience for an opportunity that had already left.
- Throw windows cut at the next throw (`window=` on the T line) so
  wiped/kills never double-count across overlapping 1.2 s windows.
  Ordinary shot kills inside a window still count — release-owned
  accounting needs `game.gd` (Claude's lane), flagged not faked.
- Death cause is the game's own `death_by`; nearest shot only sets
  `shown=`. Before, a near pink/red overrode the true cause.
- `born` pruned so long runs don't grow it without bound.

`tools/agent/playtest.py`:
- Parses new and legacy T lines; `--self-test` covers both.
- Reader prints pre-Admiral thirds: seconds, deaths/min, plate-drops/min
  (proxy — second-to-second shell falls, throw seconds excluded;
  labelled a proxy in the output).

Still owed by runtime lane: release-owned wipe/kill accounting, true
forward-collision rescue classification, matched entering-state spawns
for the long ride. Reviewers next round: clips **before** diaries,
randomised labels/order, each writes what they saw before seeing other
verdicts, strongest/weakest 10-second clip, at most two changes per
round, known-good checkpoint saved before each change.

## Next dial step

1. Claude: selective sour + ride-only + rot re-clock behind switches;
   round two reviewers on clips-first protocol.
2. Muse: run this matrix on the switches when they land; report
   held-out seeds untouched.
3. Pat, on return: one flight, one question — do you hold one stroke
   longer on purpose? Everything above is reversible until he says so.
