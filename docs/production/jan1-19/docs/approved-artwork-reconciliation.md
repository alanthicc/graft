# Approved artwork reconciliation — Issue #19 (Muse lane)

Audit date basis: branch heads read 2027-01-01. Static audit only; no Godot run,
no art altered, no approval inferred from silence. Pat approves concept and
playable gates; every other transition needs evidence (Production Manual, `main`).

## 1. Authorities read

| Source | Ref | Evidence |
|---|---|---|
| Collaborator entry point | `main` `AGENTS.md` | blob `4c736816c855d7195d56ce3925b6492f4e425d5c`, head `a25aefa66fc29148a8ace8b4cdf773e0474de575` |
| Production Manual | `main` `docs/PRODUCTION.md` | blob `1d7debeb48fd29c63e4f84d6959f92d475a11c69`; gates brief→concept→concept-approved→decomposition→implementation→validation→playable-review→accepted/blocked |
| Art Bible (2026-12-31 workshop) | `main` `docs/GRAFT_Art_Bible.md` | blob `13e872cbe0b17da666a4d78f6583311b24a67df2`; "supersedes conflicting earlier art guidance, not approved assets"; "retain requested Gunship silhouette" |
| Visual exemplars | `main` `docs/visual-references/README.md` | blob `be680c3b53da35b4cb256e590de5b5078c57c0d7`; 8 sheets, SHA-256 manifest in file |
| Production runtime map | `godot/bio` `AGENTS.md` | blob `849bbbf4a832963b69466692e45f9d1708f1c913`, head `0ecdb9b727c145beadd96d1c84d6d43c552a85c6` |
| Art manifest (runtime) | `godot/bio` `godot/art/manifest.json` | blob `78190649870201f6026b01847b7c99d09b3a0174`; 1,878 keys, `{w,h,px,py}` only |
| Gunship anchors | `godot/bio` `godot/data/gunship.json` | blob `6f47b65f0946eb0298351cf686521a4d3b2ec4a0` |
| Gunship runtime | `godot/bio` `godot/scripts/stage.gd` `gunship()` | blob `987e0b45d54697f7d42ea11a35dd3dfb6ab1409f` |
| Gunship fight | `godot/bio` `godot/scripts/family/gunshipStorm.gd` | blob `f57d3e872b914674f502431d34918e88159ab18e` |
| Approved Gunship master | `chatgpt/high-orbit-art-lock` `docs/high-orbit-art-lock/gunship-approved.png` | head `03798f13f522d54e9a519e3ef435a375959aaaf8` "Lock Pat-approved High Orbit Gunship master and production handoff"; blob `3cc2b7ddf1c9b46c8b8881cb134ccf3bb2c1c9b7`, 2,284,923 bytes |
| Gunship handoff | same branch `docs/high-orbit-art-lock/gunship-handoff.md` | blob `36113a9c7962a23308933a351b5a092af2849a32`; "concept design LOCKED; production art isolation, modularization, integration and playtest pending" |
| Provenance register | `godot/bio` `docs/provenance-register.md` | blob `df33c2ca9c2a183865eba8302303ffa03c7b775e`; unknowns stay unknown |
| Pattern library | `muse/pattern-library` | head `9aca6f1e417d88b394c04ecfeb45f4221a240b80`; 28 catalogued entries, no production approval |

Other branches checked at head: `chatgpt/art-bible` (`d040737edc0c`, Art Bible rev 5,
2026-12-30), `chatgpt/hunter-design-lock`, `chatgpt/hunter-r5`,
`lab/reproducible-toolkit` (`2cec7a44ae08`, Foundry candidates — lab only),
`archive/2026-12-29` (never delete), `claude/s1-newlook` (frozen HTML reference).
No machine-readable asset **registry** exists in the repo (code search `registry`
on `main`: 0 hits); `manifest/approved-artwork.registry.json` in this package is
the proposed seed, not a copy of an existing registry.

## 2. Reconciled status — the Gunship has three distinct records

These must not be conflated. Conflating them is the main status conflict in the repo.

1. **Visual exemplar 05 — Gunship** (`main:docs/visual-references/05-1000012343.webp`,
   148,850 bytes, SHA-256 `5648cc6c31cbfba1d507507408f797dfe4d1b43c105f26ff01e8f6fb10d93ce3`,
   git blob `0322adb6e1a475466b3330eaed0ca7047fc21a01`).
   Status: **craftsmanship exemplar only.** README: "not automatic approval of every
   illustrated concept for production." It is not, by itself, the production master.
2. **Approved Gunship master** (`chatgpt/high-orbit-art-lock:docs/high-orbit-art-lock/gunship-approved.png`).
   Status: **concept-approved / design LOCKED (Pat, 2026-12-31)** per handoff.
   Right-hand craft is the assimilated in-game target; left-hand clean hull is
   reference only, not an authorised extra encounter; previous two bone-hull
   adaptations are **rejected**. Isolation/modularisation/integration/playtest pending.
   Therefore gate = `concept-approved`, entering `decomposition` with this package.
   It is **not** playable-approved and **not** in the runtime.
3. **Runtime Gunship v02** (`godot/bio:godot/art/bio_mg2_*`, foe key `bio_mg`,
   turrets `bio_mg_t`). Status: **in production, Pat-confirmed earlier**
   (provenance register: native 216×300 cells from registered master,
   `736881f23` 2026-12-21, fidelity repair not redesign; master tool/terms record missing).
   This is what currently flies in High Orbit (timeline t=33.4, section THE GUNSHIP,
   `fn: helixGunship` → aliased to `gunshipStorm` in `stage.gd`).
   Its gameplay anchors are the registration target for the new master:
   handoff says "match art to existing gameplay, not the reverse."

Chosen heavy for decomposition: **Gunship**, because it is the only heavy with all
three of (a) an explicitly Pat-locked master with handoff, (b) a live modular
runtime (separate turret foes, armor bands, layered sheets), and (c) a named
silhouette-retention rule in the Art Bible. Ossuary/Warden/Admiral lack an
equivalent locked-master + detachable-weapon pair (Warden has no approved master
art on record; Admiral work is parked beyond approved merged changes).

## 3. Manifest / registry audit findings

- Runtime art manifest is a size table only: 1,878 keys `{w,h,px,py}`; Gunship
  subset is 74 keys (`bio_mg`, `bio_mg_p0..p48`, 24 `bio_mg2_*` sheets/banners).
  It carries **no** approval, provenance, pivot semantics beyond `px,py=0`,
  component, emitter, hitbox or damage information. Adapters must preserve it;
  the new asset manifest references it, never rewrites it.
- Sheet geometry is implicit in code, not the manifest: cell 216×300
  (`MG2_SIZE`), armor/rim/falls sheets 1728×300 = 8 columns, turrets 1512×1200
  = 7×4 cells of 216×300, banners 350×410 = 7×5 cells of 50×82.
  A validator can check these divisibilities (done in `tools/validate_manifest.py`
  via the decomposition instance).
- Death picture registry exists separately: `tools/art/fx/blasts/enemies.json`
  (blob `e5c8cc5cb2a18c50ce7975ca7052356219bb7d9f`) maps `bio_mg` →
  rear+armor cells; baked bodies in `godot/data/blast_bodies.json`
  (blob `549973594bff47d396b7bd4c62109e72c0c511d5`, `bio_mg` z=168.9, core [-1,-9]).
  Turret key `bio_mg_t` is intentionally absent: broken parts with a `parent`
  need no entry (`docs/explosions.md`).
- Anchor data is split three ways: `godot/data/gunship.json` (plates, sockets,
  muzzles, core, ports, engines, glow), `godot/data/hull_bank.json`
  (blob `beb71e7a4378ac50fec95fca4586ff503b881f8d`, lean offsets), and literals
  in `stage.gd`/`gunshipStorm.gd` (hit circles, storm gun points, cycle timings).
  The decomposition instance unifies them by reference with exact values.

## 4. Conflicts reconciled (newer explicit rule wins; approved assets preserved)

| # | Conflict | Resolution used here |
|---|---|---|
| C1 | `main:AGENTS.md` is the Jan 1 entry point, but `godot/bio:AGENTS.md` says "`godot/bio`: the one main branch of the game… `main`: live GitHub Pages build, push only when Pat says so", and `main` does not contain the Godot production tree/art manifest | Treat `main` as art/production authority docs, `godot/bio` as runtime/production branch. Do not merge `main` into a Godot branch (would resurrect deleted HTML tree per godot/bio AGENTS). **Needs Pat/team confirmation where Production Manual + Art Bible should live long-term.** |
| C2 | Art Bible 2026-12-31 (`main`) vs `docs/art-bible-unity-without-uniformity.md` on godot/bio (Pat-endorsed 2026-12-29, Pressure/Shroud/Votive, "no ribs", gold=pickups/amber=enemy emissive) vs `chatgpt/art-bible` rev 5 | Bible on `main` supersedes conflicting earlier art guidance, not approved assets. Older semantic-colour and readability constraints remain gameplay constraints unless Pat changes them; "no ribs" older rule vs Bible §02/§03 ribbed chassis exemplar + anatomical rib/spine forms in art-lock README — flagged, not silently resolved. Gunship decomposition introduces no ribs either way. |
| C3 | Bible: no mandatory palette, diverse materials vs older naval-grey/no-glow/gold-only rules | Approved master palette (pale armor/blue-gray alloy) is preserved exactly; no recolour to older palette. Pink/red bullet semantics unchanged (gameplay, not palette). |
| C4 | Maro: Bible says "Maro (she)"; older memory/docs say Maro engineer with different pronouns; Hunter "her" in Bible | Recorded as story-canon flag for Pat's script; decomposition does not depend on it. Radio line exists (`godot/data/radio.json` blob `8b6a32740d3bb102941cb1ef79a4ff7355071346`: gunship exchange Wren/Maro). |
| C5 | Exemplar 05 vs approved master vs runtime v02 (see §2) | Three records, three statuses in registry; only master is concept-locked target, only v02 is playable today. |
| C6 | Storm emitter points `gun(±1)=(±63,+34)`, `gun(0)=(0,+58)` in gunshipStorm.gd vs turret sockets rel. centre ≈(-52.7,-24.5)/(+51.6,-24.9) and ports y≈+18.9/+36.6/+54.6 in stage.gd/gunship.json | **Functional gap for destruction pilot:** storm fire is not emitted from the detachable turret components, and turrets are muted in the storm (`mute:true`), so destroying a turret today does not change future storm emissions. Decomposition binds pilot emitters to components explicitly; runtime change is Claude/Codex implementation, not claimed done. |
| C7 | Base Gunship motion (`gunship_pos` flank anchors, 4.2 s cycle) vs storm motion override (sinusoidal reach, bk clamp -2..2) | Both documented; storm overrides position/bank after base update. New art must satisfy both; lean sheets exist for bk -2..2 only (a third lean drew nothing — Pat, Dec 23, per code comment). |
| C8 | Provenance: v02 master tool/terms missing; new master generation record not in register | Status stays `unknown`/`unverified` per register rules; do not describe as rights-verified. HO-11 blocker carried. |
| C9 | Pattern library / Issue #18 pilot wants a "red fencing Gunship" using existing assets | Catalogue patterns are not production approval; pilot should use runtime v02 until new master passes playable review. |

## 5. Blockers / decisions needed

1. Pat/team: canonical home for Production Manual + Art Bible vs godot/bio branch rule (C1).
2. Pat: confirm exemplar 05 and approved master relationship (same design lineage or
   separate?) — hashes differ, formats differ; package treats them as separate records.
3. Codex: agree manifest schema field names (this instance is the proposal) before CLI/CI.
4. Claude (writer lane): bind storm side-ribbons to turret components for detachable-weapon
   pilot, or approve a reduced pilot on base (non-storm) Gunship where turrets already fire.
5. Foundry/Codex: isolate right-hand craft, separate turrets at true pivot, underpaint
   for armor-band damage; small turret/hand junction correction only if required (handoff).
6. Provenance rows for both masters (tool/terms) — HO-11.

## 6. What was not done

No branch created/pushed by this subagent package, no issue comment posted, no
runtime/art files edited, no Godot test run, no visual comparison rendered.
Parent agent owns push/issue recording per Production Manual.
