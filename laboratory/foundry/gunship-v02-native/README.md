# Gunship v02 native-resolution fidelity repair

Patrick approved the existing look and requested a sharper enlarged Gunship, as recorded on #17. The original private 912×1280 registered master and ZIP were found and validated. The exporter is `../gunship_native.py`, taken unchanged from ChatGPT commit `2bbf751c`. It samples the original 1152×1600 working compositions directly at 216×300, eliminating the 144×200 intermediate resize. The source archive SHA-256 is `2e2e12d202975110b1dd533db9800c456cacbf9ab711c3466d86264e9d9e1e0e`.

The six Modern atlases and separate core mask are the handoff inputs for Claude. Use the existing production recolor once on fresh Modern art, then regenerate Classic/Neo/Modern and normal maps at the existing 216×300 contract. Preserve the production hard-alpha art and soft-core convention. Do not apply the previous 1.5× atlas upscale again. No shared runtime changes are required.

| Asset | Dimensions |
| --- | --- |
| rear, core | 216×300 each |
| armor, falls | 1728×300 each |
| cloth left/right | 1512×300 each |
| turrets | 1512×1200 |

## Validation

The exporter self-test passed. Real-source export verified 28 ZIP and folder hashes, exact registered neutral reconstruction, fixed sockets/core, 28 turret pose muzzle/root checks, 14 cloth root checks, all eight damage states and emitter coverage. All 18 generated atlases and core passed dimension/alpha checks. The shipped Modern set retains the previous full registration, original source hashes, gameplay geometry, damage thresholds, row/column layout and logical anchor coordinates exactly.

`comparison.png` is a pre-recolor, game-size composite showing the old 144×200 art upscaled to production size (top) versus the direct native cells (bottom), across damage, cloth and turret combinations. The direct render retains more of the fine metalwork and silhouette detail. It is a static asset comparison. Claude will perform production look/normal rebuild and in-engine motion/frame comparisons before Patrick's acceptance.
