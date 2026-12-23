# FEVER decision matrix — Muse, 2026-12-22

Trial: `trial/fever` @ `1b07ebaf`, constants read from `godot/scripts/game.gd`
(FEVER_GRAFT 0.016, FEVER_SHAVE +0.024, FEVER_CURE 0.025/plate,
FEVER_WIPE 50, fever_mult = 1 + 3*heat). Arithmetic below, not a runtime
run — no Godot binary here; Claude's pilot numbers are the runtime evidence.

## The cycle arithmetic (the part that decides behaviour)

| plates grafted then thrown | sickness gained | cure | net | sick x at throw | release value paid (chain x1) |
|---|---|---|---|---|---|
| 6  | 9.6%  | 15% | -5.4%  | x1.29 | 515 |
| 12 | 19.2% | 30% | -10.8% | x1.58 | 1,576 |
| 18 | 28.8% | 45% | -16.2% | x1.86 | 3,355 |
| 24 | 38.4% | 60% | -21.6% | x2.15 | 6,026 |
| 36 | 57.6% | 90% | -32.4% | x2.73 | 14,731 |

Cure (2.5%/plate) outruns gain (1.6%/plate), so an ordinary
graft-throw cycle is net-negative: a player who throws regularly never
gets sick, and FEVER is invisible to them (x1.3-x1.9). High sickness is
only reachable by holding a full shell and drinking seeds that no longer
land as plates (`_fever_graft` still fires when `add_plate` fails), plus
close shaves (+4% total, also at full shell). That may be the intended
greed lever — the preview sheet's "Full shell x3.7, hold on for it"
says so — but it is a hidden rule. Nothing in play tells the player
that throwing early keeps them clean forever.

Tiny throws do not break scoring: release value per plate rises with
throw size, Harvest doubling resets per throw, and cure keeps sickness
(and therefore every multiplier) low. Tiny throws are the safe line,
not the rich one. Never throwing caps at x2.73 from plates alone and
pays nothing until the throw; death resets sickness to 0, so hoarding
is a real risk, not a free bank. The greedy line is the only rich line.
That part works.

## Where it leaks

1. **Crowd beats sickness** (Claude's problem 1, confirmed by the
   numbers): wipe pays 50 x sick x chain per bullet. At x3.7 that is
   185/bullet before chain; a 100-bullet wipe is 18,500 before chain,
   dwarfing the 14,731 full-shell release value itself. Kill doubling
   already rewards crowd size (up to x16, stacked with sick = up to
   x64 on late kills). The wipe should be a relief bonus, not the main
   payout. Suggest FEVER_WIPE 20 and no chain multiplier on wipes
   (74/bullet at x3.7 — still juicy, no longer dominant).
2. **Score inflation contaminates extends/tables**: pilot seed 6
   5.91m vs 2.57m fever-off (2.3x). Extends at 1/3/6m become trivial
   and fever scores swamp the main top tens unless fever gets its own
   tables (Harvest had its own; fever should too, with extends scaled
   roughly 2x: 2/6/12m) until numbers settle.
3. **Sickness as pure speed/density is a tax, not a drawing**: up to
   28% faster bullets + 50% larger formations, same shapes. Pat's rule
   is every shot belongs to a drawing; at high sickness the fleet
   should answer with authored variation (an extra stroke, a formation
   variant at bands), not the same drawing sped up. Cap speed gain
   nearer 15% and spend the rest on composition. (Design direction for
   ChatGPT/Pat; no infection visuals from me — Pat is thinking.)
4. **Close shave**: 2 plates + 4% at 9px is strong but the risk is
   real (core contact is lethal). Keep it — it is the thrill lever —
   but watch full-shell shave farming on a dense stroke; that is
   currently the fastest road to x4 and could become a camp.

## Suggested variant to A/B after Pat flies the trial as-is

- FEVER_GRAFT 0.020, FEVER_CURE 0.020: a full 36 graft = 72% (x3.16),
  a full throw cures exactly that; ordinary cycles can climb if the
  player holds, x4 still needs shaves/full-shell drinking on purpose.
- FEVER_WIPE 20, no chain on wipes.
- Fever gets its own top tens; extends 2/6/12m in fever.
- One variable at a time: fly as-is first, then this variant. Do not
  tune FEVER, balance, extends and stage geography in the same batch.

## Sequencing notes (Dec 22 state)

- The graft-radius fix (catch 18 -> 25px while riding) halved bot
  deaths (12 -> 6, 12 -> 4). All pre-fix balance evidence is stale;
  re-baseline before tuning FEVER numbers against difficulty.
- Area colours OFF and Warden/Admiral untouched: agree. Scenery is
  its own paint; stage refresh waits for Pat's ideas.
- Classic/Neo looks (B3): recommend excluding from the Windows export
  rather than deleting the looks — keeps the option, saves the size.
- HO-10 still not cleared: Windows run, physical controller,
  first-time players. FEVER is a trial behind an option; it should not
  jump that gate.
