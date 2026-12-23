# GRAFT — Freeze-frame readability sweep, 2026-12-23

Pat approved 2026-12-23. Production `godot/bio` `f6522431`; FEVER v15 `1d1234c1` (inventory also saw a v16 candidate head — not judged here, no frames).
Native frame 720×1280. Evidence: F9 native captures Dec 18–21, Dec 21 sheets, FEVER v2/v3 sheets Dec 22, hull-light candidate sheet. Derived crops + greyscale twins in `freeze-frame-sweep-2026-12-23/`.

## Honest limits — read first

- No Godot binary on this machine. No live captures were faked. Dense/boss evidence is mostly third- or two-thirds-scale tiles; native frames are mostly Pat's F9 bug captures, not peak density.
- **No FEVER v15 frames exist.** Newest FEVER evidence is v2/v3 and still shows star medals. Medal-free clutter, bone darts, returning plates: unjudged until captures land.
- No Dec 22 production frames (banking, area-colours-off, molten-core cooling). Hull-light cap is candidate-only (`6d324ba7`, `--nolitcap` rollback), not merged, not Pat-approved.
- Admiral frames judged for readability only. Absolute HOLD stands; nothing here proposes Admiral work.
- Bot/harness numbers do not judge readability. Pat's flight is the verdict.

## Headline verdict

**The bullet layer now sorts. The noise layer doesn't.** In every dense frame judged, pink is the brightest, most saturated thing on screen and red reads as sharp punctuation inside it — the Dec 19 value-hierarchy diagnosis has largely been fixed at the bullet layer. What still competes is everything that is not a bullet: falling star medals with corner brackets, stacked orange score popups, pale hull detail at bullet brightness, and the background spine/planet limb at enemy detail frequency. Subtraction, not addition, is still the whole game — and medal-free FEVER is aimed exactly at the biggest offender.

Greyscale check (derived twins): bullets stay brightest, Hunter second, faces third — the order holds. Medals and popups sort *with* the Hunter, not below it. That is the one-sentence failure: **reward traffic reads at player priority.**

## Per-encounter verdicts

Capture times are stage-clock (gates/held encounters shift wall time; Kagura gate can shift everything after 14.2 by her kill time). Dense/quiet pairs at same heat, heat/gun/`--areacolor` recorded, or comparisons are meaningless. Area colour grade is OFF by default at this head.

| Encounter | Evidence | Verdict (one sentence) |
|---|---|---|
| Hook 1.4–11.2, popcorn + spear pair | Living-geo sheet (third), F9 pool | Pink seeds read instantly on dark orbit; first red dart inside pod pink burst is the discrimination test and it passes in stills — flight confirms speed. |
| Kagura solo 12.8+ | No native dense frame found | **Unjudged at peak.** Pale rigged hull + cloth emitting pink rice is the muzzle-origin risk; crown ring hangs slow over home third. Capture owed: +6 act 1, one per act. |
| Zipper/fighters 14.2–21.4 | F9 pool, cadence sheet | Red thorns crossing pink field read by shape+speed in stills; small fast fighter hulls vs debris is the weak sort. |
| Laser school 22.8–32 | F9 pool | Twin pink beams: edge/core separation holds; seed column inside beam lane is pink-on-pink and relies on motion. Capture 27.5 burn+column owed native. |
| Gunship helix 33.4+ | FEVER echo sheet (two-thirds) | Ink helix is beautiful and legible clean; sick twins double lines exactly at crossings and red rungs sit inside pink — readable, but margin is thin and medals at frame edges steal the eye. Lash-cross frame owed. |
| Held Breath river 41+ | No dense native frame | **Unjudged.** Densest sustained pink wall in stage; hanging volley is a readability state of its own. Capture 41+6 and 41+11.5 owed. |
| Ossuary 44+ | FEVER sheet, HOLLOW sheet, note74 native | Pale bone hull fills top half; pink emitted across it still sorts first, faces read, boss bar/attack name legible. White flash frames and shell-burst-over-spiral overlap unjudged. |
| Family Together 46.6–56.6 | Cadence sheet, living-geo | Busiest background (wreck/eclipse/lights) under two Split Shells: shell spray sorts, falling platelets vs bullets is the confusion pair. Eclipse limb crossing home third needs a native frame. |
| Warden + stacked peak 60–68.8 | No native Warden/peak frame | **Unjudged at the authored density maximum (67.2).** This is the single most important capture owed: 67.8 dense, 69.5 quiet, same heat. |
| Twin lancers 70–75.8 | Cadence sheet (third) | Four beams pinching: lane width reads, beam-vs-shell-spray source attribution does not — both pink, same value. Acceptable if gap reads; flight decides. |
| Run-in 75.8–92.8, lattice veil | No native lattice frame | **Unjudged.** Slow veil diamonds + fast red zipper is speed-as-signal; stills cannot prove it. Capture 86.5 owed. |
| Admiral 92.8+ | Hull-light sheet, note58/80 native, FEVER sheet | Pink/red on pale flagship hull sorts; reticle/marks vs HUD corners is the clutter pair; WARNING yellow exception reads as hazard, not gold. HOLD — no work proposed. |
| FEVER v15 medal-free | **No frames** | Direction endorsed by every pre-v15 frame (medals are the top noise), but unjudged. Capture: soured fan band 2, Gunship echo, Ossuary thread, Long Ride bend, post-throw coins/returning plates. |
| HUD | F9 native pool, bounties page, F10 crop | Corner clusters legible, pertinent-only holds; INFECTION wine bar top-right competes with right-side heavy entries and wine flesh. Bounties page clean, Blackened Bronze, readable at a glance. Fonts still not embedded in Godot — presentation residue, binary handoff. |
| Hull light cap | Before/after sheet (two-thirds) | Cap works in stills: after frames keep pink seeds distinct on Split Shell/Ossuary/Admiral face where before blows white-pink. Candidate only; Pat flight vs `--nolitcap` decides. |

## Ranked fix list — subtraction first

1. **Capture before tuning.** Native dense+quiet pairs at 67.8, Kagura +6, heldBreath 41+6, lattice 86.5, twin-lancer 73.8, FEVER v15 set above. Half the stage's peak moments are currently unjudged; tuning without frames repeats Dec 19's mistake. Owner: Claude/Codex (Godot), gsheet at native scale for these, not third.
2. **Reward traffic below player priority.** Medal-free FEVER already does this in trial. In production frames, medals+brackets+popups sort with the Hunter in greyscale. If medal-free doesn't ship, cap simultaneous popups and drop bracket corners first — cheapest subtraction in the game.
3. **Score popup pile-up.** Close-shave crop shows stacked orange numerals burying the Hunter's nose/core area. One popup per kill-site cluster, fade faster, never over the core. Orange also flirts with amber/flesh rules.
4. **Background detail frequency.** Tether spine (28–84s) and planet limb carry enemy-level detail at enemy value on the left edge; popcorn crossing it loses silhouette. Darken/desaturate spine one band, especially home third. One landmark per act, rest near-silhouette — Dec 19 rule, still the gap.
5. **Pale hull detail vs bullet brightness.** Hull-light cap is the right lever and stills support it; ship-or-reject on Pat's flight, don't stack another wash on top.
6. **Pink-on-pink sources.** Beam-lane seed column, twin-lancer + shell spray: differentiate by speed/shape only, never by dimming pink. If flight says sources blur, change the column's rhythm, not its colour.
7. **INFECTION bar placement value.** Wine-on-wine against flesh/right entries; beats/wisp now carry threshold state, so the bar itself can afford to sit quieter. Judge after beats flight, not before.
8. **Presentation residue.** Embed Barlow/Plex in Godot (binary handoff), purge test text from flight builds. Checklist item, not rediscovery.

## What needs Pat's flight vs team build

- **Pat flight:** hull-light cap vs `--nolitcap`; medal-free FEVER feel + quiet stretches; beam-lane pink-on-pink; lattice speed-as-signal; infection beats/wisp peripheral read.
- **Team build (no new design):** capture run-sheet above; popup cap/cluster; spine value band; font embedding.
- **Not proposed:** Admiral anything (HOLD), Hunter veins (parked), infection rule changes, medal-free as production change without Pat's flight verdict, new effects.

## Capture run-sheet (exact ask, Claude/Codex)

Native 720×1280, dense+quiet same heat, record heat/gun/areacolor per frame:
Kagura +1.5/+6 + one per act · laser 27.5/32.8 · Gunship +2/+8 + lash cross · heldBreath 41+6/41+11.5 · Ossuary +3/+12 + per phase + flash · Family 52.0/58.5 · **peak 67.8/69.5** · twin lancer 73.8/75.2 · run-in 83.5/76.5 · lattice 86.5/91.5 · FEVER v15: soured fan band1+2, echo, thread, Long Ride bend, post-throw.
Greyscale twin per dense frame. Third-scale gsheet is fine for overview, not for these gates.

— Muse
