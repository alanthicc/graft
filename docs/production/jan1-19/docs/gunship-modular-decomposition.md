# Gunship modular decomposition — HO-GUNSHIP-01 (no redesign)

Gate: **decomposition**. Concept-approved master preserved exactly; runtime
gameplay/anchors preserved exactly. Machine-readable instance:
`manifest/gunship.asset.json` (validated by `tools/validate_manifest.py`).

## Identity and silhouette lock

- Approved master: `chatgpt/high-orbit-art-lock:docs/high-orbit-art-lock/gunship-approved.png`
  blob `3cc2b7ddf1c9b46c8b8881cb134ccf3bb2c1c9b7`, 2,284,923 bytes, head
  `03798f13f522d54e9a519e3ef435a375959aaaf8`. Right-hand assimilated craft only.
- Preserve: industrial hull silhouette, broad-shouldered tapered stance, pale
  armor/blue-gray alloy, both prominent independently tracking cannons, three
  central firing ports, twisted anatomy, asymmetric organic tension, exposed
  connective tissue, gripping/fused tissue at turret traverse.
- Rejected: previous two bone-hull adaptations. Left clean hull = reference only.
- Permitted correction: small transition fix at turret/hand junction only if
  required for animation, without changing approved design (handoff wording).
- Runtime registration target: Gunship v02 geometry below. Match art to gameplay.

## Coordinate spaces (exact, from runtime)

- Legacy design space: 114×160 (`gunship.json` w/h), centre `MG_C=(57,80)`.
- Scale `MG_S=1.5`; screen offset from foe centre:
  `mg_pt(u,v) = ((u-57)*1.5, (v-80)*1.5)`, foe position rounded before draw.
- Runtime cell: 216×300 px (=144×200 design cells at MG_S), origin = centre-(108,150).
- Playfield 360×640 logical (older bible constraint, unchanged).
- Bank poses `bk ∈ {-2,-1,0,1,2}`; sheet prefix `bio_mg2_` + (`""|bl1_|bl2_|br1_|br2_`).
  Lean mount slides from `godot/data/hull_bank.json` `gun.l1/l2/r1/r2`
  (tur/ports/engines/nose x-offsets; looks only — shots/hit circles/paths unchanged).

## Components, pivots, attachments

| Component | Pivot (rel. centre, px) | Attachment | Notes |
|---|---|---|---|
| hull (rear+armor+core+rim layers) | (0,0) | root foe `bio_mg`, big, heavy=1.0, score 3000 | HP 70 base / 1900 storm (hold 90 s, ty=118 storm; ty=160 base default) |
| turret_left | socket design (21.9,63.7) → (-52.65,-24.45); foe centre y+15 → (-52.65,-9.45) | child foe `bio_mg_t`, parent=hull, touch=false, draw_kind=none, score 600 | HP 16 base / 60 storm; tracks aim clamp ±0.52 rad about down, 7 traverse steps k=0..6, open/closed rows |
| turret_right | socket (91.4,63.4) → (51.6,-24.9); foe (51.6,-9.9) | same | mirrored timing offset +0.35 s in base cycle |
| port_0/1/2 (iris) | design (56.4,92.6)/(56.5,104.4)/(56.8,116.4) → (-0.9,18.9)/(-0.75,36.6)/(-0.3,54.6) | hull spine, sequential open top→bottom | functional ports in approved master; glow tell on open |
| core | design (57.2,76.3) → (0.3,-5.55) | hull | amber pulse layer; charge glow with port cycle |
| engine_left/right | design (32.4,13.0)/(80.8,12.0) → (-36.9,-100.5)/(35.7,-102) | hull rear | procedural glow plume, thrust e.d.thr |
| banner_left/right | draw rect org+(0,118)/(166,118), cell 50×82 | behind shoulder plates, under frame | 7 cloth poses × 5 bank rows; thrust/age phase |
| nose_dart_fittings | design u=51/63,v=150 → (-9,105)/(9,105) | hull nose | amber cue q∈[3.02,3.25), then red dart pair |

Turret muzzle offsets per traverse step are in `gunship.json` `muz.s` (closed)
and `muz.o` (open), 7 entries each, scaled by MG_S from socket point.
New-master turret separation must keep gripping tissue registered through all
7 steps × open/closed; underpaint required beneath turret and armor bands.

## Layers (draw order, back→front; bullets always on top)

1. engine glow plumes (procedural)
2. banners (cloth, under frame)
3. `*_rear` sheet cell
4. `*_armor` sheet, column = damage band 0..7
5. `*_core` amber overlay (alpha pulse + charge)
6. port open tells, nose dart tells (procedural amber)
7. turrets sheet `bio_mg2_turrets` (col=k 0..6, row=side*2+open), per-turret hit flash
8. `*_rim` sheet over turrets (housing ring + inner shadow; barrel under rim)
9. falling armor band pieces (only threshold falls draw, alpha fade)
10. enemy bullets / effects foreground (shared systems; effects must not obscure bullets)

Manifest sheet sizes: armor/rim/falls 1728×300 (8×1 cells), rear/core 216×300,
turrets 1512×1200 (7×4), banners 350×410 (7×5 of 50×82). Legacy `bio_mg` +
`bio_mg_p0..p48` (114×160) remain for plate fall keys; do not delete without
replacing fall logic.

## Emitters (pink graftable / red ungraftable — explicit per emitter)

Base cycle 4.2 s (`MG_CYC`), phase q from tt-0.4:
- turret rice: each turret, 3 aimed shots 0.17 s apart, speed 120, pink, look 1,
  from open muzzle; charge tell before. Component-bound today. ✔ detachable-ready
- spine fan: 9 pink seeds look 0, speed 84, angles down ±0.64 rad step 0.16,
  lean ±0.08 alternating cycles, origin grouped by port. Hull-bound.
- red dart pair: 2 red look 3, speed 225, aimed ±0.05 rad, from nose (0,105). Hull-bound.

Storm fight (`gunshipStorm.gd`, mute=true, 5 movements, HP floors
0.84/0.62/0.38/0.30/0, lengths 8/15/16/7/24 s): ink ribbons (pink looks 20/21,
r 3.6–4.2, red veins look 30 six-in-27 after movement 0), halo eyes (look 40,
r11) and giants (look 41, r19) pink, red spokes/pickets (look 3), walls of ink.
Storm gun points (±63,+34)/(0,+58) are **not** component-bound today — see pilot gap.

Ammunition families (Production Manual): physical identity / behaviour /
compatibility independent. Instance records family as `conventional` for rice/darts,
`hybrid` for ink/halos as a proposal for Codex/Claude agreement; pink/red
compatibility is the gameplay-critical field and is exact from code.

## Hitboxes

- Hull circles (dx,dy,r): (0,-27,60), (0,33,45), (0,81,22.5) [= design ×1.5].
- Turret circle: (0,0,16.5) at turret foe centre. Turrets are separate foes:
  destroying one removes its fire (base) and its draw; hull continues.
- Player collision semantics unchanged: every enemy bullet lethal on core
  contact; pink graze grafts, red cracks, red never grafts.

## Motion

- Entry: from y=-165, ease to ty; arrived flag; blend 0.8 s into pattern motion.
- Base: flank-anchor dwell/cross sequence (0,0),(-58,18),(58,-16),(0,22),(-58,-12)
  clamped x∈[105,255], one anchor per 4.2 s cycle, slow weighty crossing;
  banking from x-velocity via `_leans(f,0.022,2)`.
- Storm override: x=180+46·u·sin(0.46·tt), y=118+10·u·sin(0.92·tt),
  bk=clamp(round(cos(0.46·tt)·2.3),-2,2), u=min(1,tt/4).
- Exit: after hold, thrust decays, climbs at up to 340 px/s, gone at y<-210.
  Storm: after movement 4 length, hold expires; on death clear_shots → gold.
- Turrets track parent every frame; if parent dead/gone, turret gone.
- Deterministic reset: foe state in `e.d` (thr, pl, falls, fan, dart, tur,
  arrived, y0, blend); storm state mv/mt/T/lv/rel/breath/tm/pens reset on spawn.
  Fever thickness lv read once at storm start. No new RNG in decomposition;
  plate-fall velocity uses g.rng (existing), death pattern uses g.fxr (looks only).

## Damage states

- Armor: 49 legacy plates peel by hull HP share, never the last; v02 shows
  8 bands at thresholds [7,13,19,25,31,37,43,49] plates gone, band=min(gone,7).
  Falling pieces: life 1.1 s, gravity-ish vy+=110·dt, drag 0.97^(60dt), harmless
  (no collision) — already satisfies harmless-debris default.
- Turret loss: functional in base (future rice stops). In storm: **not yet**
  (mute + abstract gun points) — pilot work item, below.
- Hull death: shared blast system, `bio_mg` rear+armor body, huge class;
  shake only per boss rules (Gunship is heavy/mid encounter, not final boss:
  no slomo; shake per existing big-foe freeze rules, unchanged).
- Hunter damage: cosmetic by default (Production Manual); not part of this asset.
- Damage art needed from new master: armor bands 0..7 + underpaint, turret
  wreck/absence state (hull under turret), falls band pieces. No pasted-on
  damage, no cutout holes (older constraint retained).

## Audio

- Radio cue `gunship` at storm spawn +0.7 s, 3.4 s (Wren/Maro exchange).
- Music: hush at movement 3, drop at movement 4 (`g.sfx.hush()/drop()`).
- Death/blast: shared blast sounds, one per kind; music duck under big blasts.
- No dedicated Gunship engine/turret loop found in sfx audit: marked
  `not_applicable` in instance with reason, not invented. New audio = separate brief.

## Export requirements

- Lossless palette PNG sprites (team rule), native cell resolution (no Lanczos
  upscale of smaller cells — v02 fidelity lesson), clean alpha, no fringe,
  integer placement, pre-baked bank frames (no free rotation), consistent
  coordinate space across components, provenance row per file.
- Preserve exact approved master bytes in archive; exports are derivations with
  recorded source hash. Game-size comparison vs exemplars + Pat playable review
  before acceptance. Concept approval ≠ implementation approval.

## Detachable-weapon pilot readiness

Ready today (base Gunship): two component foes with own HP/hitbox/draw/fire;
loss stops future emissions; debris harmless; bullets foreground.
Not ready (storm): turrets muted, storm emitters abstract. Pilot options for
Claude/Codex + Pat: (A) pilot on base Gunship encounter; (B) bind storm
left/right ribbons to turret_left/right so loss removes that side's future
ribbons (behaviour change — needs design agreement, escape-route retest,
deterministic tests). This package specifies the binding in the manifest
(`pilot_binding`) without claiming it implemented.

## Irrelevant fields (explicitly marked, per Manual gate 3)

In instance `irrelevant_fields`: transformation phases (not a boss phase
changer), laser emitters (none), carrier/spawn-bay (swarm is stage-called,
not hull-launched), Hunter graft sockets, stage-environment assimilation,
voice acting beyond existing radio cue, multiplayer/rollback. Each with reason.
