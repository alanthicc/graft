# Every gun vs FEVER v16 — static audit
*2026-12-23, Muse. Pat approved spending usage on this before the 11:45 reset. `trial/fever` head `106ddaef` (v16), code audit + arithmetic only: no Godot binary here, nothing below is a runtime result, DPS is nominal-if-it-lands, proxy reviewers are not Pat's verdict, production `godot/bio` untouched, Admiral HOLD and HO-10 untouched. Do not make FEVER deadlier to manufacture pull.*

## Headline
FEVER's arithmetic is sound — refund decays geometrically, heat is plate-bound — but **three shared holes let every gun dodge the greed-vs-throw trade, and each gun dodges it differently**. HOLLOW bypasses it (siphon + frenzy + buzz), SEEKER ignores it (auto-fire eats throw value), SHEAR stacks it highest (point-blank ×3 inside a sick throw), SPREAD camps it, TALON pierces through it, PEARL refuses to throw. And the pilot bot cannot currently measure any of this fairly: it flies SHEAR from outside its range and SEEKER near-optimally.

## Shared frame (verified in code)
- Tiers **4 / 18 / 30 plates** (`weapons.gd:121-123`). Pure grafting: heat = plates ÷ 40 exactly (graft +0.025, shave 2 plates/+0.05, cure −0.025/plate thrown, red break −0.025, returned plate +0.025). Tier entry heats 0.10 / 0.45 / 0.75 = throw mult ×1.05 / ×2.01 / ×3.81 (`1+5·heat²`). **Full 36 = heat 0.90 = ×5.05, not ×6.**
- **Hole 1 — full-shell buzz farming.** A pink seed grazed at 36 plates still charges heat (+0.025, shave +0.05), pays buzz 60→600 banked into the next throw, and wakes HOLLOW frenzy — for zero plates. Four buzzes (or ~2s riding a pink laser edge) take 0.90→1.00 = ×6. Rot is off, so a full ×6 shell can be held indefinitely. Holding is *paid*, not just safe.
- **Hole 2 — tap-throw loop.** Tap throws only the outer ring (18 of 36), keeps **tier 2**, cures 0.45, refund cap 8 @back 0.5 (5 @0.35) → ~26 plates, heat ~0.65, same chain step and guard time as hold-all. The vulnerable empty-shell beat FEVER's cure is meant to create may never happen. Back 0.35 weakens but doesn't break the loop.
- **Hole 3 — gun kills steal throw value.** Throw kills pay value × point-blank × chain × crowd(≤2) × sick(≤6), medals 770/unit ×min(3,sick). Gun kills pay no sick, no crowd, medals ×1. A heavy is 3,080 banked by gun vs 9,240 throw-finished. Guns fire automatically — the only withhold is positioning, and some guns can't withhold at all.
- Refund is a **cap, not a grant**: `floor(plates·back·heat)`, realised via shard kills (1/kill, 3/big) or pink wiped within 70px, shared room. 36@0.90 → 16 @0.5 / 11 @0.35 (tier 1 after); only buzz-farmed 36@1.0 @0.5 returns 18 = tier 2 restored. 18@0.45 → 4 / 2 — **back 0.35 drops the mid-shell throw to tier 0**, watch for play collapsing to full-shell-only throws.
- **Core gift dilutes sickness**: +12 plates, zero heat, no frenzy wake. Free tier jump, anti-throw incentive, heat under-reports plates carried. Pre-existing; check intended under FEVER.
- Enemy bullets +28% speed at full heat (new bullets only); sour fans turn red past heat 0.2. One red break at exactly 18/30 plates drops a tier.

## Per gun

### SPREAD — camp risk, eats its own pink supply
Fan covers ±88px at 200px ahead, ±158 at 400 (field 360 wide); Focus pinches to a real trade. Open fire kills divers/pods off-axis before they fire — every pod killed early is 3 grafts that never exist, so SPREAD suppresses its own plate/heat income. Medal-free removes the dive that taxed its centre-bottom camp: formation wipes pay up to 4,620 instantly with zero movement. Safest full-shell hold of the six. Readability clean (cyan, thin slugs); risk is total screen light at T3.
**Guardrail:** camp cell displacement≈0 must show deaths or ≤70% of moving score; pink grafts/min at T2/T3 not >25% below T0 baseline.

### TALON — Focus pierce multi-dip
Focus spear pierces every foe in column at full signature damage, part *and* parent body separately, indefinite hold, fastest Focus speed (158px/s). Strictly dominant vs heavies/bosses/columns; open becomes formation-only. Deletes the Lancer (best plate fountain) in ~0.7s centred. Beam 15/30/40px near-white column is the worst pink/red-crossing readability case; gold charged ring is pickup language, admitted exception.
**Guardrail:** Focus-hold >80% of heavy/boss time with top score = fail; T3 beam + sour fan frame capture for Pat.

### SEEKER — auto-fire eats the throw
Coverage-first needles need no alignment; player movement is 100% graze. But it cannot preserve a crowd or heavy for the sick throw — it banks heavies at ×1 and thins the crowd refund needs. Focus piles onto exactly the part FEVER wants thrown at. Safest platform for full-shell buzz-farming. Medal-free is pure gain (no forced dive). Up to ~111 needle trails in flight at T3 — density readability unproven.
**Guardrail:** gun-kill share of heavy medal units <40%; refund realised/cap gap vs SHEAR flagged if >25 points.

### SHEAR — biggest multiplier stack, steepest lethality
Only gun that manufactures income: kills <48px drop 3 pink seeds, <80px drop 2. Point-blank ×3.0 applies inside throw kills too: value ×3 × chain × crowd × sick = up to ×36×chain — largest stack in FEVER, should be a conscious ruling. Best refund realisation (throws from inside the crowd, catch-back pink is where it stands). Cost: +28% bullet speed and sour fans land hardest inside 100px at exactly the heat it farms fastest; sword-tip kills (136/166px) earn point-blank ×1, pushing optimum to body-hugging. Medal-free dilutes it (medals ignore point-blank). Range ruling respected in code (210 open / 166 sword tip) — no extension proposed.
**Guardrail:** deaths/min in heat band ≥0.66, SHEAR vs SEEKER ratio <1.5×; point-blank kill share and seed→graft conversion measured.

### PEARL — hold bias, highest throw cost
Focus value peaks only at full grouped shell (10 drones); after a 36-throw, refund 16–18 plates rebuilds only ~4–6 groups. PEARL argues against throwing — may read as "never throw" rather than greed. Tap-throw is the sane PEARL throw; check players find it. Drones intercept reds only, each hit breaks a plate and cures heat without throw pay — sour reds strip drones and sickness together. Focus-tapping for dodges drops drone fire (0.4s launch + stagger).
**Guardrail:** throw frequency and post-throw tier/time-to-rebuild per gun; drone-ready time and drone breaks in telemetry.

### HOLLOW — the bypass (highest risk)
Siphon is not graze-exempt, it is graze-*amplifying*: pull bends pink seeds (45px, Focus) so dmin shrinks — misses become grafts, grafts become shaves, shaves become core deaths. Capture width ~±30–44px vs graze 18–25, and slow seeds (point-blank drops, 60px/s) bend most: close kills → siphoned grafts → frenzy → close kills. Depth-1 open already out-damages PEARL's maximum; frenzy needs only a graft per second. At full shell, siphon harvests buzz seeds from 45px: heat to ×6, frenzy kept alive, buzz bank inflated indefinitely, rot off. HOLLOW is the only gun FEVER's throw doesn't tax (no plate tiers). No 45px ring is drawn with Hollow on — player can't see the capture boundary. Cliff risk: red-heavy phases collapse it to base shot.
**Guardrail:** if one knob is tested first, full-shell buzz (heat/frenzy/bank) under siphon; then siphon pull vs slow seeds. Core deaths while Focus, shave rate, frenzy uptime by depth in telemetry.

## Measurement warning — pilot is not gun-fair
`pilot.gd` has no gun awareness: goal 230px below target (outside SHEAR's 210px range, far outside sword/point-blank), Focus chosen by dodge cost only, throw logic has no heat/refund/medal term, still steers for medals medal-free never drops, predicts straight lines (siphoned seeds curve), expert holds 26 plates (never sees the full-shell farm). **Pilot SHEAR is a floor, pilot SEEKER near ceiling, HOLLOW understated most.** No parity verdict from pilot scores until gun-aware policies exist (SHEAR close-approach + sword Focus; HOLLOW harvest-toggle Focus; hold thresholds 18/26/36/36+buzz per gun) or SHEAR/HOLLOW are judged on scripted probes + Pat's flight.

## Matrix guardrails to add (on top of fever-matrix-2026-12-23.v1)
- Telemetry: kill source (gun vs throw) per heavy/medal unit; refund realised vs cap per throw; heat gained from full-shell buzzes; time at 36 plates; grafts/min by source (graze/shave/beam/core/point-blank/refund/siphon); throw type tap vs hold-all; Focus-hold %; displacement/min; score decomposition (throw base/wipe/kills/medals/buzz).
- Pass/fail proposals: no gun >15% ahead on score in matched cells, per-section as well as total; tap-loop score/min ≤ hold-all +10% over ≥3 cycles; holding 36 must not out-earn throw-cycling; camp <50% of pilot score/grafts; buzz heat ≤0.10/run median or team rules ×6-by-buzz intended; refund realised/cap reported per gun.
- Readability is Pat-flight only: TALON T3 beam crossing, SEEKER needle density, SHEAR sword masking, HOLLOW violet/pink + invisible siphon boundary, all at heat ≥0.85.

## Bottom line
Neither FEVER nor any gun breaks the arithmetic. The decisions to make consciously, in order: (1) is ×6-by-buzz intended or a hole; (2) tap-throw retaining tier 2 — intended cycle or cure bypass; (3) SHEAR point-blank inside sick throws — reward or outlier; (4) HOLLOW siphon+buzz stack before any score tuning; (5) gun-aware pilot before gun comparisons. Feel, cue sound and refund size still wait on Pat flying v16.
