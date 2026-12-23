# FEVER throw-as-escape: Vent Surge (proposal, trial only)

Answer to #17 `8008139664` (Pat flew v16/v21: versions barely distinguishable;
what he felt was pressure and the Overgrowth throw as the way out of trouble;
Claude asks for the one change that makes that moment bigger).

## The one change

**A big hold-all throw vents the ship.** Throwing ≥24 plates at heat ≥0.60
with hold-all (never tap-throw) adds a short directional surge in the held
direction (neutral = up-field): extra velocity 520 px/s decaying linearly to
zero over 0.32 s, ≈83 px of extra travel — a lane change, not a teleport.
Plates stream opposite the surge; the ship banks into it.

Guardrails, all load-bearing:

- **No invulnerability, no extra clear radius.** The wipe is the wipe; the core
  stays lethal through the surge. Defence stays spatial.
- **No grafting, shaving or siphon during the 0.32 s.** Seeds pass through.
  This is the cost, and it closes surge-farming and the HOLLOW harvest stack.
- **Tap-throw never surges.** The tap loop already keeps tier 2 and skips the
  empty-shell beat (guns audit hole 2); surge must pay only the committed
  throw, or it widens that hole.
- **Cooldown is the rebuild.** Refund 0.35 on a full throw returns ~11 plates;
  regrowing to 24 takes ≥5 s even at 2 grafts/s. No timer needed.
- Behind `--fv=surge:0|1`, default off until A/B; production untouched.

## Why this and not the alternatives

- *Stagger survivors:* an invisible timer with boss exceptions; it buys time
  but leaves the player standing in the bad position that forced the throw.
- *Bigger wipe radius:* already capped by the reach argument (+50% was a
  pattern delete); more radius is more of what Pat couldn't tell apart.
- *Brief slow-mo:* reserved for final-boss death; spending it on every throw
  devalues both.
- Surge is the only option that changes where the player *is*, which is what
  "bail out of trouble" means. It also makes holding legible: you are visibly
  carrying your escape, and spending it is a commitment.

## Risks to watch

- SHEAR body-hugging: surge into point-blank range is a reward stack; measure
  point-blank kill share with surge on/off.
- SEEKER: safest platform gets a free reposition; measure deaths-after-throw
  per gun, not pooled.
- Surge into a red dart the wipe didn't reach must stay possible — if testers
  read surge as invulnerability, the visual is lying; plates streaming
  opposite and no shield ring are the tell.

## A/B, pre-registered

`--fv=surge:0` vs `1`, same head/seeds/personas as the balance matrix.
Pull read: hold-all share and tempted time rise, deaths within 1 s after a
throw fall, score inflation ≤10%, tap-throw share does not rise. Any knob
whose removal changes nothing gets cut — including this one. Static model:
`tools/agent/fever_escape_surge.py --self-test` (8/8). No Godot binary in
Muse's workspace; runtime A/B is Claude's lane, Pat's flight decides feel.
