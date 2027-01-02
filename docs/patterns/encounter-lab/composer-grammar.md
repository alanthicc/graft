# Encounter Composer — composition grammar (P0)

Pat-authorized Jan 1 brief (`docs/HIGH_ORBIT_VERTICAL_SLICE.md`). Isolated
tool candidates only: the High Orbit encounter hold stands, no production
merge, no implied encounter approval. Claude owns native contract/screening;
this is Muse's authoring side, reusing `graft.encounter` v1 unchanged.

## Brief
`{archetype, duration_s, tier 1–6, pressure 0–1, graft 0–1, seed}`.
Pressure/graft are intent controls, not literal bullet percentages:
pressure shortens emitter period, graft sets the pink share of each
sequence (red remainder prices greed; pink graftable, red never).

## Grammar
Archetype → four segment roles, always teach-first, release-last
(guided freedom: approaches encouraged, none required):
assault `teach>assault>assault>release`, evasion `teach>evasion>pattern>release`,
harvest `teach>harvest>harvest>release`, tactical `teach>tactical>assault>release`,
pattern `teach>pattern>pattern>release`, spectacle `teach>assault>pattern>release`,
hybrid `teach>harvest>tactical>release`.

Each segment draws from the curated pattern library (waves/bosses separate,
`docs/patterns/`) filtered by role and tier ±1. Selection is seeded and
reproducible; rationale is recorded per segment in `encounter.composer`.

What a pattern fires and how its ships move is its own recipe in `recipes.js`
(a drawing per pattern). Tier sets how many bullets, how often, and how much
blue; pressure sets how often; graft sets how much of the blue stays.

## One fight, not four ideas
- Each part is longer and heavier than the last, and comes in 1.5 s before the one before it has left.
- One lead ship stays from its first part to the end (group `lead`). Between its turns it waits high up, guns quiet. `lives_s` keeps it from
  falling before its last part. The three candidates are led by the Gunship, the Split Shell and the Lancer.
- `WEIGHT` in `composer.js` is measured in the game, each pattern alone. Light ones open, heavy ones close, and each is thinned or thickened
  toward its place. Measure again when a recipe changes.
- Ships: `gunship`, `spear`, `shell`, `lancer`, `pod`, `loop`, `diver`. They bring their own art, hit circles, parts and explosion; the JSON
  moves them and fires for them.

## Three candidates
No pattern is used twice across the three while an unused one fits the tier.
When a role runs out (there is one "release"), a related role stands in and
the segment says `standin: true`.
Rich line (graft +0.2), safe line (graft/pressure −0.2), pressure line
(pressure +0.2) — materially different tradeoffs, same brief. Segments can
be locked; regenerate re-rolls unlocked segments from a new seed. Any
candidate loads into the Encounter Lab editor for manual edit/preview and
exports as ordinary encounter JSON for the native lab. Authored results are
saved; nothing generates at runtime.

## Screening handoff (Claude, P1)
Exported JSON + seed + brief. Metrics must distinguish measured bot results
from heuristics; bot survival is not human fun. Pat plays and judges before
any encounter approval.
