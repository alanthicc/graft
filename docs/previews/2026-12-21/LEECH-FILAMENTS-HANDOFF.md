# LEECH / THE HOLLOW: Hungry Filaments + Eventide Braid

Pat approved combining concepts B and C: the Hollow reaches through Hunter rather than firing inert drops. This test branch is based on Claude's 11e1ca4 (first Hollow). It is a **visual candidate**, not a push to godot/bio or a Windows release. Claude remains the shared-runtime owner.

## Visual contract
- Main/D0: two narrow dark threads, preserving both base bolts; D1: curling silk/one side strand; D2: fork; D3: three strands; center: opposed, tapered animated braids at each depth. Apex: independent four-strand weave. Depth is captured by the original shot; new base rendering only while LEECH is equipped. No literal target seeking/tethers or hitbox expansion.
- Pitch-black normal-alpha pigment, cold silver-lilac striations, isolated starpoint inside wider apertures. No full additive copy or pink glow. The atlas is 8 rows x 16 frames, 80x144 px/cell, anchor 40,12, displayed 40x72 world units. Actual art is narrower than cell. Edge shimmer is built in. Two cycles/second; age and side phase drive animation. Back/front crossing order is baked from helix phase. At D3 braid alpha is 0.84 to leave the apex readable.
- For 55ms during Focus only, the two inner side shots have a short visual filament from near the mantle flank to the moving tail; it contracts/snaps free. No persistent beam, no absorption change. All tails extend over 62ms. On impact, a brief 105ms shrinking ribbon supplements (does not replace) current impact effects. No gameplay RNG added. Existing incoming pink wake untouched.
- Approved new mantle from 00b7c75 is also enabled on this test branch, via the original wrapper path. No game.gd edits. Same underlay API, independent stars, thin edges, no new draw pass. The shader is identical to the art branch delivery. Neither feature is merged into Claude's branch yet.

## Files
- godot/art/fx_leech_filament_atlas.png (original procedural asset; normal-alpha RGBA)
- godot/scripts/fx/leech_filaments.gd: one atlas draw per shot, optional short tether, capped 32 impact records, resets on run reset. No node per projectile or screen reads.
- godot/scripts/weapons.gd: only the visual routing, reset, hit callback and suppression of old circular drop glow. No altered _leech fire, tick_bolts, _shot_target, damage, count, siphon, cadence, movement, decay or scoring. Existing splashes kept so the parity check includes their original RNG calls. Existing muzzle flashes left as-is for first test.
- godot/scripts/fx/leech_hollow_fx.gd, leech_hollow_mantle.gdshader, art/fx_leech_hollow_mantle.png: thin mantle variant, with old shader retained.
- godot/tools/filament_smoke.gd: validates atlas dimensions, row/frame map, calls draw routines in a dummy-render harness, verifies shot state unchanged, impact expiry. Local Godot 4.8 import, weapons parse and harness passed. **No live GPU output, full-game import, gcheck, Windows export or bot parity has been run here.** Native proof is the actual atlas composited over two flat colors, not gameplay footage.
- godot/tools/build_filament_atlas.py: reproducible original art generator, Pillow/numpy; runtime requires neither.

## Rollbacks
- --noleechfilaments: use first Hollow shots (including the original base bolt).
- --nohollowmantle: use first Hollow aura.
- --nohollow: use Devouring Wake as before (also disables new filament renderer).
- --noleech2: original fang/helix and no Hollow as before.

## Integration and review gates
Claude: inspect this branch's diff and cherry-pick/reapply the visual patch (do not replace current weapons.gd blindly if godot/bio advanced). The candidate includes both new mantle and projectile art so the combination can be flown. Run gcheck and compare seed 6 and 9 bots with both rollbacks; counts/score/damage must agree. Check native 720x1280 D0/D1/D2/D3 open and Focus, pinned --leechdepth=N, light/dark terrain, banking, hit/miss, release, pause, death/restart, hangar, FLASHES SOFT, and dense hostile traffic. No screen-long beams; readable enemy seeds take priority. Watch the first 55ms tether against the real mantle contours, movement, GPU pixel snapping, and D3 braid/apex overlap. Base shot is intentionally visually thin (mechanically unchanged); boost its silver edge if it vanishes at play size. If contraction overlaps the old splash, attenuate the contraction or switch to an empirically parity-safe splash replacement later. Candidate defaults to both changes, with independent rollbacks to isolate the source of any issue. Send Pat a Windows test build after checks. Muse: readability and saturation review.
