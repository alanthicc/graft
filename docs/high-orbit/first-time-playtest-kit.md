# HO-10 first-time playtest kit (M3)

For independent blind players on the existing High Orbit build. No release,
no publishing, no recruiting claim: this kit is ready to run, not evidence
that anyone has played. Admiral hold stands — sessions stop being scored at
the Admiral WARNING; anything after is unscripted bonus, never a gate.

Base audited: `godot/bio` `e8fd0a89`. Look standard n/a (no visuals change).

## What already teaches (cross-check, 2026-12-21)

- Story scene `bio_s2`: Maro — "The heart I put in your ship keeps every
  shot it touches. Don't let it keep too much." Hint, not a rule.
- Hangar: BASIC/FOCUS live previews, weapon name + two description lines,
  `LEFT / RIGHT: WEAPON · RELEASE / START: FLY`.
- Controls listing names FOCUS (shoulders/triggers, Shift) and RELEASE
  (pad A or X, keys X or K, hold: throw all) — buttons, not purposes.
- HUD: `INFECTION x%.1f`, plates/chain readouts; results tally GRAFTS,
  RED GRAZES, PLATES THROWN, BIGGEST RELEASE. BOUNTIES page in pause.
- **No player-facing text found that states the pink/red rule** (pink
  near-miss grafts a plate, core contact still lethal, red never grafts
  and cracks plates), what Focus is *for*, or what INFECTION does. That
  silence may be fine — the kit tests it instead of assuming.

## Session script (observer reads verbatim, ~25 min)

Setup: SHA-stamped build, clean temp profile, player's choice keyboard/pad.
Say: "This is a work-in-progress shooter. Play however you like; I'll mostly
watch and take notes. Nothing you do is wrong — confusion tells us what to
fix. Think aloud if you're comfortable."

Neutral tasks, in order, no coached answers. If asked a rules question,
answer only: "What do you think it does?" and note the guess.

1. "Get from the title into a run." (menu/hangar discoverability)
2. "Pick a weapon and start." (do previews/descriptions mean anything?)
3. Free play to first death or ~3 min. No prompts.
4. "Try every button you can find, one at a time." (Focus/release found?)
5. Free play to game over or Ossuary, whichever first.
6. "Open pause and look around." (bounties found? understood?)
7. "One more run, any weapon." (replay pull, changed behaviour)

## Observer sheet (one per player; observation ≠ interpretation)

Record: build SHA, input device, shmup experience (none/some/veteran),
timestamps. Two columns per event: **saw/heard** (verbatim quote, action,
death location) and **my guess why** — never merge them.

Probe after play, not during (record their words, don't correct):
- "What do the pink things do? The red ones?"
- "What is Focus for? When would you use it?"
- "What are the plates around your ship? What does throwing them do?"
- "What does INFECTION mean? Did it change how you played?"
- "What are bounties? Did you chase any?"
- "When did you feel powerful? When did a death feel unfair?"
- "Would you play again? What would you try differently?"

Score comprehension per concept 0/1/2 (wrong / partial / correct) from
their answers only: pink, red, core lethality, Focus, plates, release
tap-vs-hold, infection, bounties. Note joy/confusion/death moments with
timestamps; controller friction (wrong button, stuck input, remap wish).

## Triage

Feed sheets into `tools/agent/playtest_triage.py` (schema in
`playtest_spec.json`): it ranks issues by frequency × severity, discounted
by fix cost, and flags any concept scoring 0 for ≥half the players.
Severity: 3 = blocks progress or teaches a wrong rule that kills,
2 = repeated confusion/death, 1 = friction, 0 = taste. An issue needs
≥2 players or one severity-3 before it becomes a fix candidate; single
taste notes stay parked. Report keeps observation quotes attached to
every ranked item — no quote, no rank.

## Candidate fixes (max 3, evidence-gated, none pre-approved)

Only if the sheets show the failure; each is C4 material for Claude with
Pat approving any visible text before it ships:

1. **Pink/red rule never lands** (≥half score pink or red 0): one Maro
   line or first-graze cue stating the rule in-world. Accept: next blind
   pair scores pink+red ≥1 each without coaching; no HUD clutter added.
2. **Release tap-vs-hold undiscovered** (nobody throws all by task 5):
   hangar/controls line already says "hold: throw all" — move that fact
   where eyes are (results tally or pause), not a tutorial. Accept:
   ≥half throw-all unprompted in run 2.
3. **INFECTION read as decoration or punishment-only** (≥half score 0):
   results screen already tallies grafts/releases — label the multiplier
   cause there once. Accept: ≥half can say what raises it post-run.

If players learn these by play, the correct fix is none — record that;
silence that teaches is a feature, not a gap.

## Evidence to record per session

Build SHA, profile type, device, sheet file, concept scores, ranked
triage output. Synthetic/bot evidence never substitutes: HO-10 clearance
still needs Pat plus first-time players after the Admiral overhaul.
