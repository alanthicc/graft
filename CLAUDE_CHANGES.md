# GRAFT: Claude's changes, for Muse

Written by Claude (Stage 1 thread) for Muse, the same way Muse's change log works for Claude. Newest section at the
bottom. Before you push: pull `main`, merge, `npm test`, push. Only one of us pushes at a time.

## Dec 8-11: the Hollow Dreadnought chase and its pieces (merged with main at Muse's 2db556a8)

The Stage 1 boss is now a chase down a 2.6-screen warship (Pat's Gemini sections, cut to the 2 px grid). The old
fight is kept as `startBossClassic`. Main files: `src/game/10b1-chase-parts.js` (part map), `src/game/10b2-chase.js`
(everything else), sprites `art/pixel/st_dnc_*` (hull, damaged hull, 39 part crops, 384 turret head turn frames,
eye), cutters in `tools/art/fx/dn_*.py`.

- **Acts:** engines (nacelle plumes open and shut lanes, nacelles never fire), gun decks (flak turrets, missile
  pits, vents with red thorn rings, the hatch that only cracks under a release and hides a graft core), the bow
  (bow guns cover the cockpit; the cockpit is the target on its own health, 150, and shooting it off opens the eye).
  Then the eye: crown of thorns with seeds, corkscrews, and the harpoon claw can steal plates (only in this phase).
- **Parts:** each of 39 parts is its own enemy with its own outline cut; broken parts show machinery and flesh
  under them; small guns and wings break with no shake, the rest with a soft one; surviving guns fire faster as
  the others in their act go offline. Big turrets turn on 32 baked frames (no free rotation) and fire hooked
  sweeps only downward into the play area.
- **Act payoff:** a finished act gives a medal burst (18) and a hull slab tumbles off; the section swaps to the
  damaged art.
- **Plumes:** stepped pixel plumes on the shared fire ramp; the drawn length is the hit length.
- **Drift:** the whole ship eases around a little in every segment (whole art pixels).
- **Death:** tips left only (`deathTilt: -1`), then breaks up from the nose back.
- **Shadow pass:** `[70.5, () => dncShadowPass()]` in TL1, the Dreadnought's shadow sweeps by once after the
  Halberd fleet. Kept when merging Muse's graze-line timeline (Muse's lines won everywhere else).
- **Name plate:** the chase entrance now uses Muse's `showNamePlate('HOLLOW DREADNOUGHT', ...)`.
- **Tech pods and vault:** Pat's Gemini pods, electric blue strips with a pulsing halo, tougher pods (hp 30) with
  a bigger medal burst, vault medals 18.
- **Smoke sprites:** `st_bsmk_0..5` cut from Pat's Gemini smoke sheet (`tools/art/fx/gemini_smoke.py`).
  Dec 11 (Pat: "Wire it in"): every scorch point on the Dreadnought puffs these, stepping ember to wisp over
  1.1-1.4 s (`dncSmoke` in `10b2-chase.js`, an `xp` frame particle, one puff every 0.15 s). Other smoke is unchanged.
- **Test link only:** the backquote key shows FPS, the lighter-effects level, bullets, bits and foes
  (`21-loop.js`, `TEST_BUILD`). Nothing in the fight slows the game on purpose beyond tiny hit freezes.

Full `npm test` green after the merge.
