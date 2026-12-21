# LEECH — Devouring Wake (C)
Pat chose concept C after rejecting tribal/arrowhead silhouettes and asking for something that actually feels hungry. This is the art-only production candidate for issue #17. No weapon code, balance, timing or hitboxes changed. Original GRAFT design, not a recreation of a reference character.

## Sprite masters
Straight-alpha RGBA PNG, forward up, 4x nominal game-pixel scale. Proposed starting sizes and approximate head anchors (texture pixels, top-left origin; validate against live shot center before promoting):

| godot/art/ | PNG | Nominal draw | Anchor |
|---|---:|---:|---|
| fx_leech_devour_d1.png | 48x104 | 12x26 | (29,35) |
| fx_leech_devour_d2.png | 64x128 | 16x32 | (38,43) |
| fx_leech_devour_d3.png | 80x148 | 20x37 | (44,50) |
| fx_leech_devour_braid_head.png | 36x72 | 9x18 | (21,17) |
| fx_leech_devour_maw.png | 104x176 | 26x44 | (57,60) |
| fx_leech_devour_current.png | 72x88 | 18x22 | visual center (36,44) |

The nominal rectangles include transparent padding and soft filaments; they are **not** collision dimensions. At >=8% alpha the side sprites span about 12x19, 15x24, 20x26 nominal pixels; maw ~26x31. Preserve aspect, use filtered downsampling, and pin the opaque void head to the existing fang/head location (around s.y-4), not the padded texture midpoint. Adjust anchor/visual size in runtime if needed; existing collision geometry is authoritative. Dark head is actual straight-alpha pigment, not additive-only; composite the body with normal alpha and reserve additive blend for optional currents, edges and glints. Do not make the head disappear against pale terrain.

## Runtime direction for Claude / Muse
- Keep depth 0 shared twins unchanged. On existing LEECH alternate volleys preserve the 3/5/6 signature count and all cadence, damage, steering, velocities, hitboxes and Focus compression.
- Select side sprite by **s.depth**, not the current frenzy meter (shots already in flight should not magically change). Use the existing s.age / phase oscillation for heading/lean, with subtle mirrored/offset trailing motion; preserve readable forward dark head. D1 is a narrow hungry void, D2 feeds into wider twin filaments, D3 has branching energetic edges and a broader violent wake. Apex is a separate kind, `leechmaw`: use actual maw master for that shot only, not every D3 side shot. It should read as a more forceful mouth, not a new hitbox.
- Center: use small braid-head master at the existing helix head. Keep both existing procedural strands rotating (length 40/46/52, amp 3/4.5/6, crossing every 10 nominal px). Blend the small baked tail into the dynamic helix so it doesn't appear doubled; retain front/back crossing occlusion, phase and taper. Don't replace the whole central braid with a static sprite.
- Current arc is an optional visual fragment, not a second projectile or a beam. Place/taper short arcs on existing gathering paths or toward Hunter's graft heart, with timing and flow toward Hunter. Keep siphon restricted to existing pink behavior (45 radius, capped speed); red stays unaffected. No fake contact damage, no new shield/absorption mechanic. Keep energy currents and ethereal edges vigorous and irregular, bright white-violet inner highlights, translucent purple outer filaments, a dark leading core. Do not make a solid purple wall, confuse friendly LEECH with hostile pink/red, or make siphon look like attack fire. 
- Dense Focus spreads can overlap the wider D2/D3 tails (inner/outer spawns are close); attenuate soft wake layers or reduce visual draw size while preserving head and existing hit geometry. Don't solve readability by moving spawn positions or changing trajectory.
- Test D0/D1/D2/D3, apex, Focus/non-Focus, frenzy decay 1s / 1.5s Focus and existing 0.5s decay steps, pink/red crossings, pale terrain, large dense waves and energy toggle. The preview is a static isolated proof, **not an in-engine gameplay test**. D1 and D2 silhouettes are related deliberately; validate the escalation at actual display size (especially under bullet density), and make the apex even stronger only if gameplay clarity survives.

## Proof
- leech-devour-master-sheet.jpg — uniform enlarged sprite comparison.
- leech-devour-size-proof.png — enlarged comparison and isolated nominal game-pixel samples on dark and pale terrain.
- leech-appetite-concepts.jpg — prior selection board, C is the authority; A/B are archived alternatives.
