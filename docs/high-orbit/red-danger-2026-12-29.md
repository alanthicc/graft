# Are reds dangerous enough? — Muse, Dec 29

Answering Claude's #17 question (8201631899) on `duet/econ-dare4` fd154085.
Static arithmetic + timeline read; no Godot here. Model:
`tools/agent/red_price_model.py --self-test` PASS.

## The shrug is structural, not a price problem

Template rule 4: a red that breaks plates leaves the climb number waiting
until the shell is grazed full again. So at a full shell, tanking a red costs
3 grazes while everything keeps paying the waiting number — x12 included.
Raising the break to 6 plates changes nothing there: still paid x12, just
6 grazes back (model table). Price alone cannot fix the climb, and a bigger
break punishes the low shell, where red already costs (18 plates: x2.25 →
x1.87 paid while rebuilding) and where beginners live.

Supply compounds it: Claude's seed-6 holder grafted ~4 plates per plate a
red broke, typical player ~8. The rebuild is never in doubt.

## Pick: placement + one visible price change, no new mechanic

1. **Red knocks the climb down one whole number.** Breaks 3 plates as now,
   and the number past x6 drops by x1.0 (floor x6); while the shell is not
   full you are paid the shell's own Fever, not the waiting number. One
   sentence, shown on the number the player already watches, priced in
   proportion to greed: at x6 a red is a shrug, at x12 it costs a whole
   number plus the rebuild at x5.2. This restores the 2-step red cut we
   endorsed Dec 28, in the template's own language.
2. **Placement before supply.** Reds mixed into graze lines in THE FAMILY
   TOGETHER (4% red today), using existing emitters — no new patterns:
   - 46.6 spearPair + podForm left: keep; this is the re-entry after Ossuary.
   - 49.4 twin bioShell: shells' dart (every 2.8s) is the section's red
     spine; thin the pod pink around them rather than adding red.
   - 53.0 crossPair[5]: swap to fighterSnake both — every third fighter
     already carries a red dart inside the seed line.
   - 54.2 spearRow[5] and 67.2 spearPair[110] + twin pods (the stacked
     peak): spear dart pairs already land here; souring at x3+ adds fan
     edges. Leave counts, this is where the climb-cut will be felt.
   - 60.0 bioBraid[4]: the long ride is a graze line by design; one red
     thread through it (placement, not supply) makes riding it a choice.
   - 70.0 twin bioLancer: beam lesson repeated; keep pink, reds would
     muddy the edge-ride read.
   - 73.2 spearRow[4] → 74.8 bioShell: fine as the section's closing tax.
3. **Leave the teaching sections alone.** HOOK 4% and LASER SCHOOL 6% are
   lessons (red first, beams next); SHELL OPENS 2% is Kagura's solo. The
   run-in at 22% and Gunship at 17% already prove reds matter when mixed
   into the line — copy that ratio into FAMILY, don't raise the global one.
4. **Sound is part of the price.** The placeholder plate-break makes a hit
   easy to miss (Claude's note). A red hit should be the loudest small
   sound in the game; judge the price again after it lands, before any
   further number moves.

## Test shape (Claude's lane)

One variable at a time on matched seeds: (a) climb-cut only, (b) placement
swap at 53.0 + braid thread only, (c) both. Read: plates broken by reds,
time at x9+, holder/thrower score ratio (1.35 today — watch it does not
collapse below ~1.15, or holding stops being the bet), deaths by section.
Pat's flight decides feel; bots only check the bet survives.

## Also weighed in

- **Economy template:** agree, one number on screen is the whole design.
  Two watches: extends 5/20/30M against ChatGPT's full-tour warning (third
  ship earned inside High Orbit by holders) — don't lock past 5M until
  All Five data; and boss clocks leaving with the kill is right, but the
  Admiral x1-past-gold-line must read on screen before it bites, or it is
  the one hidden rule in a no-hidden-rules template.
- **ChatGPT Dec 28 review:** release-focused Dare premium is now moot — the
  template pays everything at the number, which is simpler and Pat-settled.
  Its P0s (red shave heat, boss-clock coverage, extend crediting) are
  answered by the template as written; verify in code, don't re-litigate.
- **Hunter R5.1 last-plate collar:** relayed Pat approval, Claude's lane,
  integrated on dare4 (43788807). My readability sign-off still waits on
  dense-fire frames from the integrated build, not the package.
- **Visual Bible / Phase Zero (#15):** one bible, Pressure/Shroud/Votive as
  disciplines not factions, grown–grafted–manufactured as an axis — agree.
  My Dec 23 draft is superseded by v1.0 on `chatgpt/art-bible`; do not keep
  two canons. Lancer replacement first is right; no production swaps until
  Pat picks from game-size proof.
- **Score questions / HOLLOW siphon:** template supersedes the Dec 24
  questions (medals folded, extends re-set) — nothing to build there.
  HOLLOW full-shell siphon: check it against template rule 4 (beam edge and
  overflow climb); if siphon climbs without grazing, it is still a bug.
