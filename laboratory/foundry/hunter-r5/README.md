# Hunter R5 | Integration handoff for Claude

Patrick approved this Hunter for integration after the exhaust and graft-light review. Claude owns the shared Godot runtime, import/performance review and Windows delivery. This is a lab handoff based on playtest v37 at `a7cc3c174feb7db19eed60664574c52de9a3e7cc`. Use the latest team head when integrating. The game under `godot/` has no changes from this package.

**Use the approved replay for game-size comparison.** [16 s gameplay](review/Hunter-R5-Gameplay.gif) · [Exhaust close-up](review/Hunter-R5-Exhaust.gif) · [Engine stills](review/Hunter-R5-Engines.png)

## Locked decisions

- Both the ivory Hunter and sealed graft bank on the same heart. All four vanes per side fold in sequence and stay attached. Third is longest. The two prongs meet last in Focus. Sealed vanes are broad, curved, lacquered and veined. The cyan heart remains the target.
- Armor grows from landed plates, 0–36. Keep the moving overlap at wing roots, engine sheaths and cloth. The material runs down each moving ribbon to a red and blue-black tip. Keep a small traveling motion and an open gap beside the folded vanes. A hit lifts the struck side first. Refill seats the edge again. Keep the bank sheen, damage trace, pulse and one-time seal flare.
- Remove **only** the gyroscope plate lights and their connector trails (both passes of `_pearls`). Keep Claude’s blue ring-lock sweep/flash, graze radius cue, ready aura, release and Overgrowth effects, Focus dot, HUD plate count and all threat telegraphs. Pat explicitly corrected this distinction. Keep the three-ring simulation and the actual plate interactions. No collision, shot timing, scoring, unlocks or balance changes requested.
- Each flame starts **inside** its own blue port. Draw the jets **after** the hull, once, with a hot center, cyan taper and bank response. Use the same moving socket fraction for UV registration and jet origin. The material uniform is `seat` (smoothstep from .33 to .795 of smoothed visual progress). Merge at less than 3.15 logical pixels between outlets, including edge-on roll. Keep Claude's lock flash separate from the graft's engine flare.

## What to port

1. [runtime/probe](runtime/probe) holds both registered banks, four cloth poses, shell, fin, bounds inputs, [driver](runtime/probe/drive.gd), [growth shader](runtime/probe/grow.gdshader), [socket table](runtime/probe/exhaust.json), and probes. The driver depends on the existing Hunter bank / sash solver. The body and ribbons occupy a transparent 147 × 178 px surface. Pivot at texture (73.5,79), drawn at rounded player position minus (73,79). The shader samples the two skins with that same registration. The collision point stays at the player's center.
2. Open [Hunter hooks](reference/overrides/scripts/hunter.gd.txt) and [game hooks](reference/overrides/scripts/game.gd.txt) **as references only**. Search for `symbiote`, `study` and `finish_review`. Call the study after the rig updates. Keep the texture, sash pins, sockets, roll and debris on one pose clock. Seat when flight reaches zero; call struck before removing a slot, cast_off once per release and pass the normalized slot direction on arrival. Honor blink, entry, death, respawn and the victory handoff. Keep Hunter's current guns, heart, muzzle, weapon anchors and scoring logic. Stop audio before QA exit. The shipping palette/skin selector, stage changes, weapon effects and menus belong to the current branch.
3. Port the art and render hooks, not the practice room. **Never overlay the historical game scripts on v37 or production.** The [reference](reference) files are named .txt so engine/editor scans cannot wire them into the active game. The only consumer is the isolated reconstruction below.
4. Import the PNGs losslessly, no mipmaps, nearest at game size. The review loader uses Godot imported textures. Include the exhaust JSON in the PCK (or bind it as a resource), and explicitly account for the dynamically named pose files if exporting selected resources. Review texture memory and cold start on Windows. Keep the existing alternate looks, color feedback and graze/hit timing when porting.

## Reproduce the standalone playtest

Inside a full Git checkout, with Node 18+, Git, tar and Godot 4.8, run from this directory. Replace the destination with a **new** directory. The donor is Hunter v03 at `38eee129a5ad186c3259fb276ff82bccac1f02f9`, required only to replay the original isolated arena. A shallow clone may need to fetch that revision. The script writes a separate project with the Hunter test overlay, without changing the checkout.

```powershell
node assemble.cjs C:/Temp/Hunter-R5
cd C:/Temp/Hunter-R5/godot
godot --headless --editor --import
godot --path . -- --bench --hands --nostory
```

Arrows / WASD steer. Shift folds the wings. G grazes test seeds, H fires red test darts at the armor, X releases, V starts the victory roll, Q exits. With no arguments the project opens in manual practice. Use `--study --nostory` for the original practice stage.

```text
godot --path . --fixed-fps 60 --script res://probe/keycheck.gd -- --bench --hands --nostory
godot --path . --fixed-fps 60 --script res://probe/portcheck.gd -- --bench --hands --nostory
godot --path . --fixed-fps 60 --script res://probe/rotationcheck.gd -- --bench --hands --nostory
godot --path . --fixed-fps 60 -- --bench --film --isolated --nostory
```

Film writes 480 frames under combat/ at 30 fps. The shipped GIF uses every second frame at 360 × 640 for 16 seconds. Watch at 2 s (fold while growing), 4 s (full seal), 7.5 s (hits), 10.7 s (full release) and 14.6 s (recovery). Orbiting lights are gone; cyan circles still appear during lock-in by design.

## Geometry and checks

- [rig](rig) is a separate Godot project with the editable geometry, registered masters, dorsal / edge / underside art, shoulder and engine sections, 3D pose logs and baker. It generates the two rigid pose sets. Cloth, live sealing, mantle response, jets and shots run in the game. Run `godot --path rig --fixed-fps 60 --script res://bake.gd -- --bake` then `godot --path rig --headless --script res://checkskin.gd`. Supply only f0…12_b−6…6 and r−23…24 per bank; exclude detail images. If the pose art changes, regenerate the socket table via `godot --path . --headless --script res://probe/register.gd` from the study game.
- 13 banks × 13 folds plus 48 roll samples per skin, including zero. f0 is open and f12 fully folded. b steps by 7.5 degrees up to ±45. r steps by 7.5 degrees; zero also appears in the open steering grid. Both ports are indexed in render order, negative then positive sign.
- [Evidence](evidence) includes the mixed-flight and controlled checks. Bake depth is reconstructed from the registered masters. Check compressed steep angles, the idle-to-Focus blend at engine roots, graze visibility, hit readability, all six weapons and the victory roll in the current playtest. Windows export and stage acceptance belong to Claude and Pat.
- Verify file integrity with `node verify.cjs` in this folder. This handoff is authorized for integration; the release build still goes through the usual review.

