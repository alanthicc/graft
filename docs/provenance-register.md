# HO-11 — provenance & permission register (starter)

Muse, 2026-12-19, at `godot/bio` `2b8a2824`. Lightweight register only: this
does **not** verify rights. Anything marked `unknown` needs Pat / source-owner
confirmation before commercial release or external publication. No external
publication is authorised by this document.

## Inventory snapshot

Counts are tracked files at the audit SHA, including `.import` sidecars where
present; they are an inventory prompt, not a rights statement.

| Area | Tracked files | Known source / creator | Intended use | Credit / licence status |
|---|---:|---|---|---|
| `godot/art/` | 4,665 | Mixed: Pat Gemini masters, ChatGPT/Gemini Foundry packages, Claude/Codex/Muse processing, legacy HTML sprites | High Orbit production art | **unknown per asset** — needs family-by-family source rows |
| `godot/audio/` | 186 | Mixed: Pat-supplied music, recorded announcer clips, rendered SFX | High Orbit music/voice/SFX | **unknown per track/clip** |
| `godot/data/` | 4 | Team-authored timeline/rig/build data | Runtime data | team work; confirm contributor terms |
| `art/gen/` | 295 | Mostly Pat-generated reference/master art | Source/reference, not all shipped | **unknown per file; do not ship raw by default** |
| `art/pixel/` | 7,906 | Processed sprites/manifests from mixed masters | Legacy + production source | **unknown per family** |
| `music/` | 12 | Pat-supplied / generated stage tracks + loops | HTML reference + possible reuse | **unknown per track** |
| `voice/` + `voice/src/` | 124 | Recorded/generated announcer lines | Voice cues | **unknown: voice identity, generation tool, terms** |
| Fonts | 2 licence files | Barlow Condensed, IBM Plex Mono | UI typography | OFL texts in `docs/licenses/`; keep with distribution |

## Rows to fill before HO-10/HO-11 can close

For each shipped family/track/clip/font, record:

- asset path or family glob;
- source master path and creator/tool (Pat, Gemini, ChatGPT, Claude, Codex,
  Muse, third party);
- date/issue/commit where Pat approved it;
- intended usage (vertical slice, commercial release, trailer, merch);
- credit line required, if any;
- licence/permission evidence link or `unknown`;
- replacement/removal plan if permission cannot be verified.

## Priority order

1. Shipped High Orbit art families in locked rollout order (Hunter, popcorn,
   shell/spear, lancer, gunship, Ossuary/Warden/Admiral).
2. Music actually wired in Godot (`bio2`, boss, title/results/game-over) and
   announcer clips actually cued.
3. Fonts and any third-party tool output embedded in shipped files.
4. Legacy HTML-only assets only if they are candidates for reuse.

## Release blockers

- No asset with `unknown` status should be described as rights-verified.
- Freesound or other third-party audio: CC0 only unless Pat explicitly accepts
  credit/licence obligations; record the exact source page per file.
- Generated masters: record tool and Pat approval; do not assume a tool's
  terms grant every commercial use.
- Clean Windows export, controller remapping/accessibility, settings/save
  validation, size/memory budgets and distribution QA remain HO-11 work after
  this register.
