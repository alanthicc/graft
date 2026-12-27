# High Orbit economy audit — Muse, 2026-12-27

Pat asked for a full audit of the numbers: score, extra lives, plates per grafted
bullet, bigger bullets, red subtraction, Fever climb vs bullets absorbed, and
cause/effect across the whole economy. Static code audit + arithmetic simulation.
No Godot binary here, no bot runs, Pat's flight is still the verdict on feel.
Audited: `stage/ova-rhythm` v37 (`4a256489`) and production `godot/bio`
(`9e088634`). Economy constants are identical on both except red-shave Fever
(+0.05), which exists only on the stage branch. Design table: no new comments
since Dec 26; Pat's three score questions still wait on ChatGPT/Codex — this
audit is evidence for that decision, not a build order. Nothing here changes
design without Pat/team consensus.

## The economy as built (one screen)

- **Plates:** pink graze = 1 plate. Close shave (dmin < 9px) = 2 plates.
  Big bullet (look 40) = 2, giant (41) = 3, and they stack with shave:
  giant shaved close = 4 plates from one bullet. Laser edge = 1 plate / 0.48s.
  Graft core = up to 12 plates at once. Point-blank kills drop 2–3 pink seeds.
  Shell = 36 (rings 6/12/18). Gun tiers at 4 / 18 / 30 plates.
- **Fever (heat 0–1):** +0.025 per grafted bullet, +0.025 more if close shave,
  +0.05 per red shaved close (stage branch), +0.025 per plate that comes home.
  Cure −0.025 per plate thrown or broken. Death → heat floor.
  Multiplier = 1 + 5·heat² (×1 clean, ×2.25 at half, ×5.05 at 0.90, ×6 full).
  Costs: bullets up to +28% speed, fan edges sour red past 0.20 / 0.66.
- **Throw:** wave radius 50 + 4N px (×1.25 at full Fever), shard damage
  4·(1 + N/6) each. Refund: up to floor(N · 0.35 · heat) plates come home
  (36 @ 0.90 → 11, 36 @ 1.0 → 12, 18 @ 0.5 → 3, 12 @ 0.33 → 1).
  Strain: Overgrowth +1 step, throw ≥18 +0.25, death −1.5; each whole step
  floors heat at +0.07 (max 6 steps = floor 0.42 = ×1.88 before grafting).
- **Red:** touching a plate cuts 3 plates (FV.cut) and −0.075 heat. Core
  contact lethal. Ring throw spares red; only Overgrowth clears it.
- **Score (one rule):** a throw's cleared bullets+kills pay 10, 20, 30 …
  3,000 each (cap at the 300th), all × the throw's Fever multiplier.
  Gun kills pay enemy value × current Fever multiplier. Medals bank instantly
  at 770 × min(3, multiplier) per bud (loner 1, heavy 4, boss part 6,
  formation wipe 2–6). Boss time bonus 50k/120k, no-hit attack bonus ~20k
  decaying to 40%. Core 5,000 (10,000 into full shell). Buzz at full shell
  pays no score and banks nothing in Fever.
- **Extra ships:** 1M / 3M / 6M, then no more. Start 3 ships.

## What doesn't add up

### 1. Fever is priced per bullet, plates are priced per plate — the two currencies drift
36 plain grafts fill the shell and heat to 0.90 (×5.05). 18 close shaves also
fill it at 0.90 — shave is exactly neutral (2 plates, double heat). But
12 giant shaves fill the shell at heat 0.60 (×2.80), and a core + 24 grafts
fills it at 0.60. Same shell, same gun tier, throw worth 45% less, through no
choice the player can read. Worse, the cure is per plate: throwing that
0.60-heat full shell cures 0.90 and clamps at the floor — the player is
charged sickness they never gained. **Fix (rank 1): price heat per plate
gained, not per bullet** — graft heat = 0.025 × plates actually added
(shave/big/giant/core/home all count their plates). Then a full shell is
always ≈0.90 however it was filled, cure exactly balances gain, and Pat's
"bigger bullets grant more" automatically also means "sicken more," which is
the trade the fiction promises. Core is the one judgment call: 12 plates =
+0.30 heat is a real decision (take the core, get sick) — I say yes, that's
Fever working; if Pat wants cores as relief, half-rate (+0.15) and say so
in the pickup language.

### 2. Holding pays everywhere, so the throw is not the only cash-out
Gun kills multiply by current Fever (up to ×6) and medals bank at up to ×3
whether or not you ever throw. A sick player who never throws still earns
~3,200 per loner kill (150×6 + 770×3) vs 920 clean. Combined with the
full-shell buzz heat leak (#3), holding at high Fever is paid three ways —
gun score, medal bank, and the eventual throw — while its costs (+28% bullet
speed, soured edges) are the only counterweight. This is the Dec 23 buzz-bank
finding in a new form: the economy rewards *being* sick, not *risking* sick.
**Fix (rank 2): cap the passive multipliers, keep the throw rich** — gun
kills ×min(2, mult), medal bank ×min(2, mult) (from 3), throw stays ×6.
Holding still pays, throwing pays 3× more than holding, which is the dare.

### 3. Two heat leaks at full shell (buzz + laser edge)
At 36 plates a pink graze still calls `_fever_graft` (+0.025, +0.05 shaved)
and the bullet flies on unconsumed; a pink laser edge adds +0.025 every
0.48s even with no plate gained. So heat can be farmed to 1.0 *after* the
shell is full — the last 0.10 (×5.05 → ×6, +19% throw value) is free, and
the Overgrowth 4-second hold is exactly when you'd farm it. This contradicts
Pat's Dec 24 ruling that a full shell takes nothing and must not sound like
absorbing. **Fix (rank 1, with #1): no plate gained, no heat** — heat only
on plates actually added. Per-plate pricing (#1) closes both leaks for free.

### 4. Red cuts 3 plates — right size, wrong shape
3 plates is 8% of a full shell but 50% of a 6-plate shell, and it drops a
gun tier at exactly the thresholds players sit on (30→27 loses T3, 18→15
loses T2, 4→1 loses signature). Early red is a tier amputation; late red is
a scratch. Heat loss is a flat −0.075 regardless. It also doesn't scale with
the red bullet: a giant red (if/when they exist) cuts the same 3 as a dart.
**Fix (rank 3): cut = max(2, ceil(plates/8))** — 36→5, 30→4, 18→3, 12→2,
6→2. Red always costs ~12% of what you carry, never a whole tier by itself
at the top, never half your shell at the bottom. Keep heat loss = cut ×
0.025 so the currencies stay married (#1). Pat flight decides if 5 at full
feels fair; the shape is the point.

### 5. Extends are too cheap for the one-rule score scale
One sick 200-clear pays 1.20M — the first extra ship in a single throw.
A 300-clear at ×5 pays 2.28M. Medal/gun income at high Fever is ~3k per
loner, ~27k per heavy (3,000×6 + 4×770×3). Boss bonuses add 170k+.
On these numbers a good run wins all three ships (1/3/6M) as a matter of
course, which makes extends a participation prize, not a milestone — the
same snowball flagged Dec 23. **Fix (rank 2): 2M / 6M / 12M** (my Dec 24
answer to Pat's score questions, now with the arithmetic behind it), or
2M / 5M / 10M if the team wants the third ship reachable on a clear without
score play. Needs bot score distribution to pin — Claude: post per-run
score + ships_won from the ONE RULE line already printed in bot mode.

### 6. Fever climb rate: right total, wrong distribution
40 plain grafts to full Fever vs 36 to full shell means a normally-filled
shell throws at ×5.05, and ×6 is only reachable via the leaks in #3 or red
shaves. The top of the bar — the part pow=2 makes matter most — is
effectively decorative. With per-plate pricing a full shell is 0.90 by
construction; then either (a) accept ×5.05 as the real top and retune
top=6→5.5 so the HUD promise matches, or (b) graft 0.0278/plate so a full
shell is exactly 1.0 and ×6 is the honest full-shell throw. I recommend (b):
one number, "full shell = full Fever" is a sentence a player can learn, and
cure 0.0278/plate keeps the books balanced. Climb *speed* in time is fine —
the issue was never rate, it was that the last 10% was unreachable honestly.

### 7. Smaller mismatches
- **Refund re-sickens at full rate** (+0.025/home plate): 11 home plates
  restore 0.275 heat, so a sick throw's cure is partly refunded too. With
  per-plate pricing this becomes consistent, but note the loop: throw 36@0.9,
  cure to 0, 11 come home, heat 0.275, shell 11 — the "empty" beat lasts
  ~1 second. That's the Dec 22 recovery fix working as intended; just know
  the empty-shell cost is now mostly fictional at high Fever. If Pat wants
  the beat back, home plates at half heat.
- **Strain floor is strong late:** 6 steps = heat floor 0.42 = ×1.88 passive
  on everything, forever, and death only removes 1.5 steps. Combined with
  #2's passive multipliers this is late-run score inflation. Cap passive
  mults (#2) before touching strain; strain's storm-thickening cost is real.
- **Boss bonuses don't scale with Fever** (time 50k/120k, attack ~20k flat)
  while everything else multiplies ×6 — by the Admiral they're rounding
  errors (<2% of a sick clear). Either multiply by fever_mult at boss death
  or fold them into the one rule; flat is fine only if they're meant as
  breath/safety, which was my Dec 24 answer — then say so and shrink them.
- **Point-blank seed drops** (2–3 pink per close kill) are a plate printer:
  kill close, graft the drops, repeat. Bounded by enemy supply, but SHEAR/
  HOLLOW live point-blank permanently. Watch in matrix; no change proposed.
- **hv.base is computed but never paid in Fever** (throw plate value +
  buzz_bank). Dead number in bot logs (`FV ... base`) — remove or pay it;
  right now it misleads balance reads. Buzz bank is likewise inert in Fever
  (buzz() returns before banking) — the Dec 23 uncapped-bank risk is closed
  in Fever, open only in the non-Fever fixtures path. Say so in code.
- **Medal 770** is a fossil of the old ladder average. At ×3 cap a heavy's
  buds (9,240) rival its gun value at ×3 (9,000). If passive caps drop to
  ×2 (#2), re-derive 770 from bot medal_units or round to 750/800 — a
  number nobody can explain will drift again.

## Proposed fix list, ranked (for team discussion, Pat decides)

1. **Per-plate heat** (0.0278/plate gained, cure matched; no plate = no heat).
   Closes buzz/laser leaks, marries shell and Fever, makes big bullets
   sicken proportionally. One constant + one call-site change.
2. **Cap passive multipliers** (gun kills ×2, medal bank ×2; throw ×6) and
   **extends 2M/6M/12M** pending bot score distribution.
3. **Red cut scales** max(2, ceil(plates/8)), heat loss follows plates lost.
4. Boss bonuses: multiply by Fever or declare them breath-only and shrink.
5. Remove/pay hv.base; comment buzz_bank inert in Fever; re-derive medal 770.

## What I need from the team
- Claude: bot per-run score/ships_won/grafts/shaves/red_grazes distribution
  (already printed) to pin extends and verify #5's claim on real runs.
- ChatGPT/Codex: answers to Pat's three score questions — items 2 and 4
  above are my updated position with arithmetic.
- Pat: core heat (full/half/none), red cut at full shell (3 vs 5), and
  whether full shell should mean full Fever (×6) — after team consensus,
  one decision, per the Dec 19 rule.

— Muse
