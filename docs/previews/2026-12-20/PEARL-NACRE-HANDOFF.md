# PEARL — Nacre Clasp art handoff

Pat selected concept A (Nacre Clasp): the open module's rounded pearl silhouette is the design authority. Iris Reliquary is an archived alternative. Keep the silver engraved nacre cheeks, dark cradle, small crimson underlayer, luminous round core and restrained cyan connection. The Hunter's own armor language, not a separate spacecraft.

## Files
All six textures are straight-alpha RGBA PNG, nose/forward up, nominal 4x runtime resolution. Use filtered downsampling and preserve aspect. These are first-pass production candidates, not approved live gameplay art.

| File (godot/art/) | Texture | Proposed nominal draw size | Anchor |
|---|---:|---:|---|
| fx_pearl_nacre_closed.png | 48×44 | 12×11 | center |
| fx_pearl_nacre_half.png | 48×44 | 12×11 | center |
| fx_pearl_nacre_open.png | 48×44 | 12×11 | center |
| fx_pearl_seed.png | 28×52 | 7×13 | center (14,26 texture px) |
| fx_pearl_seed_full.png | 36×64 | 9×16 | luminous body center (18,29 texture px) |
| fx_pearl_flash.png | 64×64 | 16×16 | center, visual only |

The full-padded deployed drone size includes transparent margins; opaque width is approximately 10px at nominal draw size. SP_SLOT's center pair is only 7.66px apart at SHIP_S 1.15, unlike the ~14–15px other neighbors. Start center pair (q=0,1) at 0.72× visual size (about 8.6×7.9 padded), outer 8 at nominal scale; never alter SP_R/collisions or slot positions. If central pair reads too weakly, test slightly shifting visual size only, not hit geometry. Native proof has all ten and neutral/pale backgrounds; not a real frame or playtest. On pale surfaces the shots are delicate; if needed add a narrow dark iridescent edge or contrast pass rather than simply more glow.

## Integration
- Preserve existing plate/graft display while docked. Closed clasp should appear during lift and reseat, not as ten persistent bulky engine-like overlays. Existing armor never actually detaches.
- Use the existing sp_u / lift/split progress for closed → half → open and reverse. The frames have common dimensions/pivot, so crossfade or short transition (avoid double-image smear). The three art states are not a fully tweenable rig; don't change timing to fit art.
- Keep the existing 0.4s launch, 0.34s return, 0.05s stagger, SP_SLOT and SP_PC positions, ten groups, SP_R, red knock-off, tier cadence, damage and shared twins. Use open texture for tumbling knock-off with existing rotation.
- PEARL small seed for ordinary and drone shots; full seed only where `big` is true. Replace PEARL-specific generic straight/circle presentation, not TALON, SPREAD or shared twins. Keep actual velocity, hit locations and cadence. Align sprite forward to velocity.
- The flash is optional at the existing drone muzzle (at.y - 8), short-lived, low-opacity when dense, preferably additive. Intensify brief white-core currents and ethereal edges without drawing permanent solid blue streams. Core is pearl-white first, cyan second; distinguish from SPREAD, gold medals and hostile pink/red. Short tails are energy, not liquid.
- Before promotion, compare T1/T2/T3, 0/1/10 drones, launch/return, red break, central pair, dense pink/red bullet crossings and pale terrain at native resolution. No change to gameplay or other guns in this handoff.

Preview: pearl-nacre-master-sheet.jpg (large render); pearl-nacre-size-proof.png (4x textures and static nominal-size V).
