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

## Shipped-family rows (Muse, 2026-12-21, head `6dd816d`)

Status is `unverified` unless a licence file is in the repo. "Team-generated"
records who made it, not a rights grant. SFX are placeholders until the
ElevenLabs refresh; announcer clips are placeholders pending voice/terms
confirmation.

| Family / files | Source / tool / creator | Where used | Credit | Licence status |
|---|---|---|---|---|
| Hunter + weapon effects (procedural/code-drawn, shaders) | Team code (Claude/ChatGPT/Muse), Pat direction | Player, six guns | — | team work; confirm contributor terms |
| Enemy/boss sprites `godot/art/bio_*.png` (Admiral, Ossuary, Warden, gunship, lancer, shell, spear, pod, diver, debris, planet) | Pat Gemini masters + ChatGPT/Gemini Foundry packages, Claude/Codex processing | High Orbit enemies/background | — | **unverified per family** |
| Reticle `godot/art/bio_reticle.png` | Pat Gemini sheet, Muse extraction/frames | Boss target marks | — | **unverified** |
| Music `godot/audio/music/{bio2,boss,title,results,gameover}.mp3` | Pat-supplied / generated (Stable Audio direction) | Stage/boss/menus | — | **unverified per track** |
| SFX `godot/audio/sfx/bio_*.wav`, `lh_*.wav`, `sh_*.wav`, `tl_*.wav`, `tier_*.wav` | Team-rendered/synthesised placeholders | Gameplay/UI | — | placeholder; ElevenLabs refresh pending |
| SFX `godot/audio/sfx/sx_*.mp3` | Legacy rendered clips, source not recorded here | Gameplay | — | **unverified** |
| Announcer `godot/audio/sfx/vo_*.mp3` | Recorded/generated voice lines, tool not recorded here | WARNING/banners/grades | — | **unverified: voice identity + terms** |
| Barlow Condensed | Google Fonts / Jeremy Tribby | UI/HUD/story | OFL text `docs/licenses/BarlowCondensed-OFL.txt` | SIL OFL 1.1 (licence in repo) |
| IBM Plex Mono | IBM | UI/HUD mono | OFL text `docs/licenses/IBMPlexMono-OFL.txt` | SIL OFL 1.1 (licence in repo) |
| Godot engine 4.8-stable | Godot contributors | Runtime/export | engine licence notices in export | MIT (engine; verify export notices) |

Next fill: per-family master path + Pat approval commit for shipped art,
per-track music generation record, voice tool/terms, ElevenLabs SFX record
when it lands. Unknown stays unknown until evidence exists.
