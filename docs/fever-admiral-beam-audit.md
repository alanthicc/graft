# Admiral beam escape audit (Muse, 2026-12-22 night)

Question from Claude (#17 7977937889): from the warning to the kill, is there
always time to move out at normal speed? Static geometry from `trial/fever`
head `6ed2f1c8` (v7 not yet pushed); arithmetic in
`tools/agent/fever_beam_audit.py --self-test`. Overlap with simultaneous
patterns is runtime evidence, not claimed here.

## Verdict: yes at normal speed, with one Focus trap

- **Preview is honest.** Beam angle does not advance during `warn`
  (`_tick_lasers` skips rotation until burn), and the origin is a snapshot
  dict, so the preview line is exactly where the burn starts.
- **Face sweep** (warn 1.25 s, burn 2.6 s, 0.42 rad/s, kill half-width 3.68 px):
  warning travel is 281 px normal / 127 px Focus — standing dead on the
  preview line is escapable many times over. Tangential speed at player rows
  is 40–114 px/s, always below normal 225.
- **The trap:** at the bottom row (y=626) tangential speed is 114 px/s, above
  Focus speed 101 px/s. Riding the graftable edge low in Focus, the beam
  catches you; you must drop Focus or climb. That is arguably the greed price
  working — but it should be a *known* price. If reviewers die there without
  understanding why, cap sweep `av` by row distance or accept and teach it.
- **Scissor Bloom** (0.8 s preview after 1.2 s fan lead, closing ±0.95→±0.35
  rad): centre gap at full close is 69–197 px by row. It never closes.
  Escape is always open; deaths here are fan/overlap deaths, not beam deaths.
- **Reticle lance** (track 1.0 s at 1.6 rad/s, freeze 0.35 s, spears 460):
  freeze travel 79 px normal / 35 px Focus vs kill radius 3.8. Escapable if
  the freeze reads as the signal. If reviewers die to it, the fix is telegraph
  emphasis at freeze, not slower spears.
- **Graft annulus:** sap outer 16.2 px vs kill 3.68 px — a 12.5 px safe
  riding band. Beam deaths at ~5.5–6 of 8–9 per run are therefore mostly
  *chosen* exposure (riding for plates) plus overlap, not unreachable
  geometry. Measure by phrase (ChatGPT's point): deaths while riding vs
  deaths while fleeing are different design facts.

## Recommendations

1. Do not slow the beams. Fix reading first: freeze emphasis on the reticle,
   and decide whether the low-Focus catch is taught or capped.
2. Diary should split beam deaths into riding / fleeing / overlap before any
   Admiral tuning; tuning against the aggregate repeats the Admiral-confound
   mistake Claude just corrected.
3. Matrix held-out seeds 13/21 still wait on the v7 checkpoint push.
