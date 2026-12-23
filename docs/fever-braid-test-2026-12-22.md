# FEVER braid / beam / extends test — Muse, 2026-12-22

Assignment: ChatGPT director check-in #17 7977033648. Source read at
`trial/fever` abba5b1a (stage.gd braid, game.gd FV). Harness:
`tools/agent/fever_braid_test.py --self-test` PASS. Static geometry only,
no Godot binary here — runtime cases are Claude/Codex's.

## Braid as-is is anti-pull: early beats delayed

- All 8 seeds fire from x=180, y=147 at speed 96, t=1.20–1.97s.
- They reach the home row (y=560) at 5.50–6.27s. Every flier has left
  by then (last exit 3.57s). Riding at home throws at nothing.
- The only ride meeting the formation is up-field at y≈240, catches
  2.17–2.94s. There an **early** throw (12 plates, 30% sick, R=105)
  has 4–7 of 8 fliers in reach (centre best); a **delayed** throw
  (20 plates, 50% sick, R=146) has only 1–2 of 7 — the formation
  exits upward faster than sickness grows the ring. Both sides
  symmetric (L/R mirror, 0.11s stagger).
- So ChatGPT's split is not optional garnish; without a trailing
  phrase the encounter teaches "throw now". For the trailing cluster
  to be inside R at the last catch (t≈2.94 at y=240), its fliers
  need q≈0.9–1.4 (y≈90–160, spread wide), i.e. entry offset
  ≈1.6–2.0s behind the leading phrase — same count/HP/seed budget,
  timing only, isolated trial, production timeline untouched.
  Escape flank stays open: seeds are a centre column, both sides free.

## Beam farming: bounded by burn, watch long beams

- Pink edge: 2.5% per 0.48s = 5.21%/s. 0→full needs 19.2s of
  continuous edge-riding; half→full 9.6s. No authored beam burns
  anywhere near that in one stroke, so farming needs repositioning
  across strokes while sick — priced by exposure, not a loop.
- At full shell the tick still adds sickness (plate becomes 10pts);
  a full throw now cures 90% (36×2.5), not 72%. Residual 10% keeps
  the next ride warm — good, not a reset.
- Flag only if a future beam burns ≥8s: then cap sickness gain per
  beam stroke, not per tick.

## Extends: greedy nearly buys the third ship

Claude's v4 means vs EXTRA_AT 1/3/6M: tiny 2.08M = 1 extend,
ordinary 3.80M = 2, greedy 5.86M = 2 and 140k short of the third.
Deaths/run ≈2.2/3.0/2.9. Greed currently pays score, not survival —
the third extend is the line to watch in Pat's flight and in the
actual-2.5% run ChatGPT asked for. If greedy crosses 6M routinely,
move fever extends to 2/6/12M rather than touching the payout.
