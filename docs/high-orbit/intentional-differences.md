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
| Weapons | Five ships (LANCER/PIKE/HALO/MANTIS/SPIRE) + bio weapon plumbing | One Hunter, six guns (SPREAD/TALON/SEEKER/SHEAR/PEARL/HOLLOW) chosen in hangar; shared twin base, signatures at 6/18/30 plates, Focus is an alternate fire mode, own colour per gun, per-weapon top ten | Pat, 2026-12-15 weapon rules; gun families closed one by one 2026-12-19/20/21, Pat picks per family |
| Player shot language | HTML shot sprites | Crafted-light energy shots, no arrow-like player shots; sole exception SEEKER grown needle/thorn | Pat no-arrows ruling; SEEKER waiver scoped to that gun only, 2026-12-20 |
| Overgrowth Ready tell | HTML ready state | Weapon-coloured hull-shaped heartbeat, no flat circles; release hot/glowy | Pat note 73 + mockup approved "this is great", 2026-12-20 |
| LEECH → HOLLOW | LEECH ultraviolet helix/siphon | Display name HOLLOW: black star pocket + thin mantle + hungry filaments in Focus, pink seeds drawn in; internal id stays `leech` | Pat flew it, notes 81–85, ruled "Rename it" 2026-12-21 (#17 `7921606419`); rename branch `70120ea` awaiting fold-in. Hollow Dreadnought collision noted for a future port |
| Living Battlefield geography | Ambient-time background | Planet/tether keyed to stage clock (`stage_t`, geo clamped stage + 4 s), `--oldgeo` rollback; fast/slow clears see the same journey | Team consensus #17, built `bbc664c`, in Windows package `87e3b77b` 2026-12-21; Pat flight verdict pending |
| Family cadence | HTML timeline spacing | Authored lull ~57–60 s and stacked peak at 67.2 s, same 52 events, reversible by reverting `91fa4d8` | HO-06, Muse edit `b46e691`, Claude A/B seeds 6/9, 2026-12-21; Pat flight verdict pending |
| Gunship art fidelity | Upscaled cells | Native 216x300 cells from registered master, same design/rig/muzzles — fidelity repair, explicitly not a redesign | Pat, 2026-12-21; `736881f23`, lab package `87b31b0f` |
| Dev instruments | HTML tuning panel / autoplay | F9 play-note capture with build SHA, F10 perf readout, `--camp` rendered parking, HO-03 anti-camp/telegraph harness | Team tooling, 2026-12-19/21; not player-facing design |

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
