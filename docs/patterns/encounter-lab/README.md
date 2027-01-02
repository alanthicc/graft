# Encounter Lab — authoring interface + shared schema (issue #18, Muse lane)

Status: minimal end-to-end authoring slice, isolated files only. No shared
Godot runtime, no production/campaign change, no merge without Pat. Pat is
final authority; this is a proposal for Codex agreement, not a redesign.

## Audit of what already exists (reuse, don't replace)

- **Pattern catalog** (`docs/patterns/catalog.json`, branch
  `muse/pattern-library`): 28 entries (16 waves, 12 bosses), tiers 1–6,
  placement prose + variant numbers (period/emit/speed). It is *not* machine
  choreography — no groups, waypoints, or emitters a runner could consume.
- **Pattern simulator** (`pattern-library-simulator.html`): 360×640 canvas,
  all 28 patterns hardcoded as JS kinds with per-kind enemy placement
  functions. Good preview shape; wrong data shape — editing means editing
  code, and Godot cannot consume it.
- **Godot stage** (`godot/bio`, `godot/scripts/stage.gd`): already a
  data-driven clock — `data/timeline.json` events `{t, gate, spawns:[{fn,
  args, dt}]}`, gates B/D/d/H/K/W against `heavy_load()`, `later(dt, fn)`
  queue, `run(fn,args)` dispatch incl. `scripts/family/<fn>.gd` fallback,
  helpers `every()`, `flier(path…)`, `seed_down/seed_aim`. Spawn behaviour
  itself is handwritten per family.
- **Godot fire API** (`game.gd`): `g.fire(x, y, a, spd, red, look)` — angle
  radians, `vx=cos(a)`, `vy=sin(a)` (down = π/2), bullet cap returns null,
  look 0 seed / 1 rice / 2 orb / 3 thorn / 11 lance; `g.aim(x,y)` aims at
  the Hunter. This is the API the runner should emit into; nothing here
  replaces combat, pool, collision, graft, or rendering.

Gap: catalog/simulator/Godot each encode patterns separately. This lab is
the one shared data format between authoring preview and the future runner.

## Shared schema proposal (`graft.encounter` v1) — for Codex agreement

`encounter.schema.json` (JSON Schema) + `encounter-core.js` `validate()`
(same rules, runnable in browser and node). Decisions:

1. **Groups → members → path.** Named group spawns at `spawn.at_s`
   (optional `gate` letter passthrough for stage.gd), members are existing
   enemy `kind`s with waypoint paths (`t` = s since group spawn, ease
   linear/smooth/hold, optional loop). Runner maps kind→current spawn APIs.
2. **Emitters are top-level, sourced.** Each emitter names
   `source:{group,member}` + offset, so destruction semantics are data:
   `stop_on_source_death` (default true) = no emissions at/after source
   death; in-flight bullets persist. Killing a feeder visibly changes
   future fire (Claude's pilot requirement) with no special-case code.
3. **Shared phase clock.** `phase_clock:{period_s, phases:[{id,start_s,
   end_s}]}`; emitters may list `phases` they fire in (empty = all) and a
   `phase_offset_s` so cooperating groups interleave on one clock.
   Release windows are just a phase no emitter claims.
4. **Pink/red is explicit compatibility, independent of identity.**
   Sequence entries `{ammo, compatibility:"pink"|"red", look}` cycle per
   emission. Validator hard-rejects any `graftable` flag contradicting
   pink=true / red=false. Runner maps compatibility→`fire(..., red, look)`.
5. **Godot conventions, not simulator conventions.** Field 360×640, y down,
   `angle_deg` 90 = down (0 = right, clockwise), speed px/s. The old
   simulator's from-down angle is deliberately not carried over.
6. **Deterministic & scrub-stateless.** Emission times are arithmetic
   (`start + phase_offset + k·period`); `bulletsAt(enc,t)` is a pure
   function, so preview scrub, pause, restart, and (in the runner)
   frame-rate independence all fall out. Aimed shots use live Hunter pos
   in Godot, draggable preview player here — same data, live input.
7. **Versioned envelope** (`schema`/`version`/`seed`/`tier`) so the runner
   can reject unknown data instead of guessing.

Open for Codex: member `kind` vocabulary vs family `spawn(stage,args)`
signatures; whether waypoint paths replace or wrap `flier()`; bullet-cap
behaviour when an emission would exceed `BULLET_CAP` (drop whole emission
vs partial — preview currently shows all); heat speed scaling stays in
`g.fire`, data speeds are base speeds.

## Authoring interface (`encounter-lab.html`)

Open the file in a browser (loads `encounter-core.js` beside it). Editable:
emitter offset/position, source path waypoints, start/end/period, phase
offset + phase gating, pattern type, angle/spread/step, count, speed/step,
pink/red sequence. Preview with play/pause/restart/scrub, phase readout,
bullet count, drag-to-move preview player, kill-source-at-scrub-time test,
live validation, JSON import (paste or file) / export / download. Loads
`samples/lab-pilot-high-orbit.json` inline: conventional opening divers,
two cooperating pink feeder groups (0.14 s phase offset), red fencing
gunship in pattern phase, release phase with no fire — the shape of
Claude's pilot brief as data, tier 3, **not** a production stage change.
`samples/ribbon-lesson-t2.json` shows a catalog entry (PAT-002) translated.

## Static verification (no Godot binary here; runtime/flight gates remain)

```
node --check docs/patterns/encounter-lab/encounter-core.js
node docs/patterns/encounter-lab/tests/encounter-core.test.js
```
Tests: both samples valid; pink-non-graftable and red-graftable rejected;
unknown source/phase and duplicate ids rejected; `bulletsAt` deterministic
and scrub-stateless; phase gating silences feeders in release; source
death stops future emissions; feeder phase offset; 90° = straight down.
Inline UI script syntax-checked with `node --check`; schema + samples
parsed as JSON. Not verified: browser rendering by eye, Godot consumption
(Codex runner), feel/readability (Pat's flight only).

## Round-trip update (2027-01-01 evening)

Optional `projectile_profiles` (keyed by `sequence[].ammo`, reaction
`{kind: bloom|molt|incubator, after_s, result: pink|red}`) is preserved on
import/export, validated in core + schema, and reacting carriers must be red
until resolution. Editor shows exposed-before-first-fire per member (warns
low-HP >1s) and a start-after-entry helper that writes absolute `start_s`
(no runner fork). Tests cover profile round-trip, pink-carrier rejection,
audit-matching exposed windows (1.83s/2.62s) and the helper.
