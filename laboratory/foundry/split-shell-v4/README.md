# Split Shell v4 modular candidate

Patrick approved the v4 concept, requested the actual modular proof, then asked for the GitHub handoff so Claude could fold it in. This package is derived from the matching modular design sheet. Private original art stays local.

`runtime/comparison.png` shows the original gameplay-size reference, the approved concept, and actual assembled native assets. The common 166×98 canvas has pivot (83,49); closed geometry uses the original 130×98 region at x=18. The shell half layers slide only by their existing ±18 units. Closed, open, partially opened, five/ten plate losses, left/right destroyed and both destroyed are shown. The fixed exposed flesh and spine are separated from one coherent chassis, and each side has an independent rounded chitin half, dart, curved tendon underpaint, and exactly 15 native platelets. The independent dart remains visible until the whole half is removed. The 15 platelets are visual subdivisions of the approved broad sweeps, ordered bottom-first, not the original plate silhouettes.

## Integration and remaining alignment

The existing locked gameplay points and radii are recorded in `runtime/registration.json`, per `ART-INTAKE.md` and Muse's `9d7e08f5`/`36b2f8f2` contract. `runtime/anchors.png` displays the fixed points on the actual art. The orb positions align to the intended bodies and the nose is approximately at the old emitter. The painted bronze ring sits higher than the historic (62,36) ring marker, and the painted dart barrel mouths are offset from the fixed dart points. The approved concept's arrangement differs from the old geometry here. Claude should reconcile cosmetic cues/attachments with the actual existing emitters and show the exact in-engine shot origins; any gameplay retargeting requires Patrick's decision. Do not silently change collision, dart origins, ring/spiral or orbs, phase timings, HP, or ablation state. Preserve the old net damage and falling-piece progression. Muse reviews encounter and shot alignment before production acceptance.

## Reproduction and evidence

Run from the lab root with the private concept source available:

`python -B laboratory/foundry/split-shell-v4/build.py`

Outputs go to `.graft-local/split-shell-v4-rig/`. Verified both approved source hashes, exact native alpha and visible-pixel reconstruction of each whole half from 15 platelets plus its dart, and 152 native compositions across all 19 integer slide positions and eight damage combinations. The actual composite was inspected visually. These are isolated artwork tests; production simulation, aligned projectile origins, effects and full seeded regression remain Claude's integration gate. No production files changed.
