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

## Evidence links (Muse, 2026-12-21, base `87e3b77b`)

Integration/approval evidence found in repo history and the design table.
An integration commit proves when an asset entered production and who
processed it; it does **not** verify the underlying generation tool's terms
or grant commercial rights. Rows without a licence file stay `unverified`.

| Family / asset | Evidence | What it proves | Still missing |
|---|---|---|---|
| Gunship v02 native cells `godot/art/bio_mg2_*` | `736881f23` (2026-12-21, native 216x300 from registered master, lab `87b31b0f`); #17 `7921279798` archive SHA + checks, `7921354246` director accept-to-test | Registered master exists, native derivation, Pat ruled fidelity repair not redesign | Master generation tool/terms record |
| Pod v04 / Spear v06 / Lancer v01 `bio_pod_*`, `bio_pv_*` | `027dd175f` (2026-12-18, Codex Foundry packages, Pat enemy colours); Pat-confirmed per #17 rollout record | Foundry package provenance, Pat colour direction | Master tool/terms per family |
| Diver banks `bio_dv_*` | `78be7739a` + recolor `d21553de9` (2026-12-18) | Kagura bank frames + spire recolor in production | Master tool/terms |
| Ossuary `bio_os_*` | `faf1aa9d8` (2026-12-18 mid-boss integration) | Production integration date | Master path/tool; HO-07 contract `8fd7a1b` is encounter spec, not art provenance |
| Pale Admiral `bio_adm2_*` | `9c18802ce` (2026-12-18 end-boss integration) | Production integration date | Master path/tool/terms |
| Planet background `bio_pl_*` | `dab7d2a56` (2026-12-18) | Production integration date | Master path/tool/terms |
| Reticle `godot/art/bio_reticle.png` | `e8f59f282` (2026-12-18, Pat Gemini chevron sheet, 24 frames) | Creator/tool named in commit: Pat + Gemini | Gemini terms record for commercial use |
| Music `bio2.mp3`, `boss.mp3` | `932ac5e5d` (2026-12-18 sound/music integration) | Wired into Godot at that commit | Per-track generation tool/prompt/terms |
| Music `title.mp3` | `2b33740fd` (2026-12-18) | Wired with title screen | Generation record |
| Announcer `vo_*.mp3` | `65f7ba2b6` (2026-12-19, all recorded voice clips + hooks) | Clip set complete at that commit | Voice identity, generation/recording tool, terms |
| Fonts Barlow Condensed + IBM Plex Mono | `c9d03005e` (2026-12-17, Pat picked) + OFL texts in `docs/licenses/` | Licence files in repo, Pat selection | Keep OFL texts in any distribution; embed subset record when Godot embedding lands |
| HOLLOW gun name (display) | Pat ruling relayed #17 `7921606419`; rename branch `muse/hollow-rename-v2` `70120ea` | Name is Pat-approved, internal id unchanged | Fold-in commit when Claude merges |

Release gate unchanged: nothing above upgrades an `unverified` row. The
missing column is the HO-11 work list; Pat/source-owner confirmation or a
licence file is the only way a row closes.
