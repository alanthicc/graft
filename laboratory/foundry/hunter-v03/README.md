# Hunter v03 Foundry handoff

Patrick approved the registered modular neutral and Focus reconstructions on Dec 19 and authorized the rig and shipping coordination. The approved private archive has SHA-256 `a4e76f00bb0b164b3d27ea41e14f09b7bb2525e3f118b5edbb21774308175f79`. All 45 listed source hashes and both complete 11-layer stacks were verified. The source masters and alignment studies remain local.

## Integration

The derived `runtime/` folder contains 227 one-game-pixel textures, a manifest **fragment** and the new `hunter_rig.json`. The assets use the existing `hb{0..3}_{m|p}{angle}` and `hr_*` keys. The bank poses use the four existing Focus stages and thirteen 7.5-degree angles. Left/right articulated wings move about the registered hinge, and the core pivot stays at `(59.5,79)` in a 119×170 transparent canvas, with the original 119×158 game frame plus 12 units of presentation padding. No gameplay scale changes.

From the repository root in a disposable Godot snapshot pinned to production `87193cfb`, install the assets and drawing hook with Python 3:

```powershell
python laboratory/foundry/hunter-v03/install.py laboratory/foundry/hunter-v03/runtime PATH_TO_DISPOSABLE_GODOT
```

Claude owns the production adoption. The installer merges the manifest, replaces the previous same-named derived textures, removes stale matching normal maps, and applies four narrowly scoped Hunter presentation adaptations (`rg`, `_bake`, `_sash_step`, `_sash_draw`) plus a heart pulse restricted to the registered cyan light mask. It preserves the existing trinket chain, engine flame, muzzle flash, pearl/ring, death and victory runtime logic. Keep the existing enemy normal-map pipeline on integration. Hunter is unlit in the pinned production baseline, so the isolated proof preserves that look.

The left/right sash at each pose is a separate texture. The existing rope motion drives six contiguous strips. The Focus sash incorporates concealed underlap from the full neutral cloth while preserving the visible approved Focus cutout. The full neutral cutouts also replace the torn-cloth assets. The nozzles follow the art, and cloth/chain roots are mapped to the new armor. The actual bolt coordinates, heart collision, graze, Focus gameplay and all 36 graft slots remain in the original game code.

The 23 victory roll files are a 2D projected silhouette approximation of the approved front artwork. No registered side or rear view was supplied. The existing victory timing, trajectory and roll key selection remain intact. Review the edge-on and rear-half projection at game size when evaluating the integrated build.

## Reproduction and validation

```powershell
python laboratory/foundry/hunter-v03/build.py .graft-local/concepts/Hunter/v03 OUTPUT_DIR
```

Requires Pillow and NumPy. The generator checks the private source hashes, original-resolution composites and every frame's anchor range before writing the asset set. Two generation passes yielded identical 227 art files and manifest. The final registration maps visual cloth/chain attachments to the nearest opaque armor, within five art units. The heart pivot and both nozzle anchors were checked at game size; minimum nozzle alpha over all 52 bank/Focus poses was 253/255.

Ran Godot 4.8 on Windows (RTX 3080 Ti, Compatibility, native 720×1280). `proof.gd` captured all four Focus poses at left/centre/right bank, sash reversal, four victory angles and torn-cloth state. The native proof and expanded fixtures passed with no script errors. The sandbox emits startup log/certificate warnings. The proof exercises presentation states directly, alongside ordinary full-stage bots.

| Check | Result |
| --- | --- |
| Rule and combat fixtures | 64/64 PASS |
| Seed 6, SPREAD, 330 seconds | CLEAR 318.4s, 705558, 16 deaths, 54/54 events, zero skips |
| Seed 9, SPREAD, 330 seconds | CLEAR 288.7s, 627603, 13 deaths, 54/54 events, zero skips |
| Peak enemy shots | 248 / 249, zero cap drops |

These gameplay summaries match the preceding verified production baseline. Peak cosmetic particles varied with the separate effects RNG. The full bots used the final artwork and hook before the final visual-only attachment snap; the final registration then passed the 64 fixtures and native proof again. The local proof folder includes raw frame captures. The native visual proof does not measure physical controller input latency or constitute a human playthrough.
