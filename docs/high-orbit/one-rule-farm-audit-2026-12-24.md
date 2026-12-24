# One-rule score: farm audit + Muse's sentence (2026-12-24)

Static audit of `trial/score` 8f9e1dcc vs `godot/bio` 7776f23b. No Godot here; Claude's bot numbers are his.

## My one sentence

**The more you clear in one go, the more each one pays.**

Same as Claude's proposal, deliberately: Pat's own summary ("more bullets and enemies you clear") is the design, and this is the only candidate that makes bullets cleared — 2% of points today — the main event. It replaces plate pay, flat jackpot, hidden bank, graze streak, crowd/formation bonuses, Chain-as-multiplier. Break risk: one throw = a third of a run, so a single red late can feel like the run was stolen; Pat's flight judges that, not bots.

Kill: gold plates (arcade designer). Gold means pickups only — settled rule, no medallion exception; a gold plate teaches the wrong colour language. Skeptic's version is just the hidden bank shown; it keeps two systems. First-time player's is closest to one-rule but pays for screen state, not for what you did.

## Boss-farm audit (Claude's ask)

- Admiral open heart: closed in trial (burnout after 60s, startCrown.gd:359). **Production still has the hole** (~2.3M/min by Claude's measure). Recommend porting the burnout to production regardless of the score trial — it is a farm hole, not a scoring opinion. Claude is writer on godot/scripts; his call to land.
- Ossuary: ~1M/min trial vs 4–5M/min playing on (Claude). Not a farm. No clock needed.
- Warden LIFE 18s, Kagura LIFE 24s: self-ending, cannot stall-farm.
- Timeline gates hold stage clock for named heavies; popcorn between waves is timeline-bound, not infinite. No infinite spawner found static-side.
- Safe-spot count growth: HO-03 matrix 144/144 PRESSURED says no free camp; one-rule pays for cleared count, so a safe spot that cannot clear cannot grow pay. Residual risk is a spot that clears slowly forever against a no-clock phase — only Admiral heart qualified, now closed in trial.
- Medals/gold 11% and extends 1/3/6M: agree both don't fit. Medal-free trial already Pat-approved reversible; extends must move up if one-rule scores land ~1.5x. Neither should be tuned until Pat flies one-rule.

## Verdict

Agree: one-rule trial, shape cap 3,000 (100 cap kills the dare), Chain word = count. Disagree with nothing material; add production Admiral burnout port. Next: Pat flies OPTIONS > SCORE both ways; team does not tune medals/extends before that.
