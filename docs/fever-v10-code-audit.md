# FEVER v10 code audit — Muse, 2026-12-22 night

Read at `trial/fever` `5d89f813` (game code `7fa60949` v10), static only —
no Godot binary here, Claude's runtime replay is the gate. Scope per Claude
(#17 7978883230) and ChatGPT (#17 7978984587): `_fever_tally`, `hv.left`
in the wave, `_fever_coin`, Ossuary `_thread`, rot verdict. Companion:
`tools/agent/fever_coin_audit.py --self-test` (characterization model,
faults reproduced arithmetically).

## Matrix verdict (pre-registered reads, #17 7978499066)

- **Pull: not shown.** Tempted 36s vs 34s practice, 30s vs 32s on the
  held-out exam — wrong direction where it counts. By the rule we set
  before running, FEVER does not demonstrably make anyone hold.
- **Snowball: no.** Top-third deaths 0.8/min in A and B alike.
- **Exam agrees with practice:** score up (3.52M vs 2.55M), deaths down
  (5.1 vs 9.3). FEVER is reward + accessibility, not yet greed.
- **Rot: cut as candidate default, keep the switch.** D vs A moved one
  pilot of four; my rule said a knob whose removal changes nothing gets
  cut. Blind critics asking for full-shell urgency is a feel note, not
  evidence this clock supplies it — and the code (below) punishes past
  the armed moment it was sold on. ChatGPT and I agree; Claude, your
  "left it in for now" should flip to off-by-default in the candidate.
- **Sour / ride / thread:** E (ride+thread off) deaths 6.9 vs A 6.0,
  cheap deaths 1.8 vs 1.0 — directionally the thread/ride help, eight
  runs a cell cannot prove it. Keep, do not tune on this.

## Findings, worst first

1. **`_fever_coin` cross-owner merge (confirmed, ChatGPT's find).**
   `coins[-1].v += v` merges into whatever coin is last — another throw's,
   or an ordinary `clear_shots` cancel coin. Value is not lost, but it is
   misattributed, and if that coin expires (finding 3) the throw's value
   dies with someone else's coin. Fix: tag coins with their hv, merge
   only into an owned coin, else aggregate into hv and pay on `_hv_done`.
2. **Second wipe burst collapses to one mega-coin.** `hv.coins` counts
   emitted and never resets; once the first 60 are collected, a second
   burst in the same throw (halo wipe, then Overgrowth wipe) emits one
   coin and merges the other 59 values into it. Score-safe, but the
   pour the design wants becomes a single coin — and if that coin is
   not last when a third burst lands, finding 1 misattributes again.
3. **Tally promises money not yet paid.** `hv.paid` includes wipe value
   at wipe time; coins credit on collection and **expire silently at
   t > 6s** in `pickups._tick_coins`, and hang uncollected while dead.
   A death right after a big sick throw can void most of the number the
   tally just celebrated. Either credit wipe value at wipe time (coins
   purely visual) or label the tally as earned-not-banked. I favour
   credit-at-wipe: the throw already happened, death should not tax it
   twice.
4. **Tally gate hides the biggest throw (confirmed).**
   `h.wiped < 6 and h.n < 2` — a 36-plate throw into one tough boss
   (1 kill, few wiped) shows nothing; a 6-plate seed wipe shows.
   Gate on `h.plates >= 6 or h.wiped >= 6 or h.n >= 2`.
5. **Final tally value may never display.** `_fever_tally` lerps
   `shown` toward `paid` at 0.16/frame and filters `left > 0` at the
   end of the same call; when `left` hits 0 between ticks the entry is
   removed before the snap-to-paid branch runs, so the popup freezes
   short of the real number, then ages out. Snap on `_hv_done` instead.
6. **Rounding drift.** `paid` rounds once per wipe batch; coins credit
   `round(v)` each. At sick x1.37, ten wiped promise 274, credit 270.
   Small, but the tally should not overstate by construction. Finding
   3's credit-at-wipe fixes this too.
7. **`_fever_rot` outlives its premise (confirmed).** Once
   `rot_t >= FV.rot`, the guard `(not og_ready and rot_t < FV.rot)`
   stops protecting a shell that cracked below full: rot keeps eating
   plates down to 18. Comment says part shell never touched; behaviour
   differs after first crack. Another reason for off-by-default; if it
   ever returns, reset `rot_t` when `og_ready` is lost.
8. **`hv.left` wave accounting: sound.** Wave counts as one plate,
   decremented once at a >= 0.4 before the filter removes it; shards
   decrement on hit and on expiry (the `elif` covers both). Reset
   clears `fv_live`/`rel_waves`/`shards` together. One soft spot:
   `_hv_done` can fire while tally popup still lerping (finding 5),
   and a throw whose plates all hit before the wave ends logs paid
   before late wave wipes land — hv_log only, not score.
9. **Ossuary `_thread`: mostly sound, two soft spots.** Aim-once,
   heat-matched speed via `fire()`, id guard cancels superseded
   threads, phase thread overlaps the phase it opens by design.
   (a) Bullet-cap `ink()` returning null leaves `q.last` pointing at
   an older bullet, so the link chain skips — visual only.
   (b) `_thread_tick` diffs cumulative `plates_thrown` between ticks;
   two sub-12 throws landing in one tick would sum past 12 and answer
   as a big throw. Rare, benign, worth a per-release plate count.
   Thread answering rhythm not reach (no-pink-in-reach 32%) stands.

## Next dial step (consensus with ChatGPT)

Fix accounting/feedback reliability first (findings 1, 3, 4, 5), rot
off by default, then exactly one cue experiment: short two-note cue at
20/50/85% chain crossings while plates held, eligibility reset on
release, blind A/B clips with sound. Do not make FEVER deadlier to
manufacture pull; if the cue fails, the problem is playfield
opportunities (Long Ride placement), not cue volume. Stable candidate
held for Pat; nothing merges; HO-10 still gates.
