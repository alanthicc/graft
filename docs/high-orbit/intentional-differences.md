# High Orbit — intentional differences from the HTML reference

Muse owns this log (Pat's fidelity ruling, 2026-12-17): the HTML build is a
reference, not a ceiling. A deliberate difference is recorded here with its
ruling; anything not listed that diverges is a bug until Pat says otherwise.

| Difference | HTML reference | High Orbit (Godot) | Ruling / evidence |
|---|---|---|---|
| Stage identity | Bio Armour Stage 2 | **High Orbit**, no stage number; place in order waits on story/layout refresh | Pat, 2026-12-17. Timeline data still carries a `STAGE 2` banner arg, but `stage.gd` drops the text card and only fires the music dip — candidate cleanup, not player-facing |
| Music duck | LASERS-banner dip only | Music ducks on banners, player death, and pause (held until resume), with low-pass smear scaled by depth | Pat, 2026-12-18 |
| Stage-start voice | "Stage two. High orbit." | Edited clip says only "High Orbit" | Pat approved the edit, 2026-12-18 |
| Enemy art | Legacy bio sprites | Fresh Kagura-standard packages in locked rollout order; placeholders meanwhile; Kagura is a one-off heavy, Split Shell the regular heavy | Pat, 2026-12-17/18; HO-05 inventory |
| Enemy recolor | HTML palette | Spire-grey hulls, whiter masks, deep wine reds applied once — do not reapply on rebuilds | Pat's picks, 2026-12-18 |
| Hunter motion | HTML bank/sash | Hinged-wing bank frames folded in; motion v2 (spring/flare/whip) behind `--motion=new` until Pat picks from proof | Pat "Fold it in", confirmed 2026-12-19 |
| Boss body glow | Pink core/face glow in places | Pink stays bullets-only on boss bodies; core light wine/amber; silhouette step per phase | HO-07 brief, 2026-12-19; shape work held until new boss art (relayed, awaiting Pat confirmation in main chat) |
| Presentation | HTML UI, pixel font override | Blackened Bronze menus, Barlow Condensed + IBM Plex Mono, hero painting direction | Pat, 2026-12-16/17; broad rollout gated on Pat seeing proof |
| Background | HTML planet/eclipse | Authored planet background; 3D background tried and reverted ("looks cheap") | Pat, 2026-12-18 |

## Not differences — settled rules that must match

Core contact lethal for every bullet, pink included; pink graze grafts, red
never grafts and cracks plates it touches; count-only plates with the
Overgrowth Ready timer; pink/red lasers in High Orbit, heat laser belongs to
its own stage; gold means pickups only (boss bronze, yellow WARNING hazard
exception); amber is enemy glow, flesh is wine; no ribs; Wren he/him, Maro
engineer; left-only red veins deliberate; shake only mid/end boss death plus
player-side shake, slomo only final boss death; Hunter graft display parked at
v12; Admiral bite nixed; Sower/Cantor/hive parked; wound sockets parked with
amber glow fallback.
