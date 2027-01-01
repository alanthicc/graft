# Projectile Foundry · playable lab

**Open [the workshop](workshop.html)** by saving the HTML file and double-clicking it. No server, package manager or login. Import or start with the included study. Pick a profile, change a volley, preview both palettes together, then export JSON. The trajectory preview embeds Muse's encounter core from f8685ccb. It uses schematic bodies, fixed aim and a shared authored clock. The native game is authoritative for control, grafts, collision, rejection, reaction and density.

## Fly it

Use Godot 4.8 stable from the branch root. On a fresh checkout run the first line once.

    godot --headless --path godot --import
    godot --path godot res://encounter_lab.tscn -- --foundry --seed=6

Move with WASD or arrows. Shift focuses, X or K releases. F4 loads a saved JSON file. F5 replays the same seed. F6 changes seed. F7 freezes. F3 shows clock, paths and emitter anchors. F8 switches native red / electric blue live. F9 cycles normal, gray, deutan and protan studies. F10 toggles contact circles. F11 adds shape cues. F12 changes contrast backdrop. F1 switches the violet carrier shell to lavender. The sky and vision studies approximate contrast, not finished environments or accessibility certification.

## Profile contract

See [the editable 32-second study](../../../godot/data/lab/foundry.json). The optional projectile_profiles dictionary uses the sequence entry's ammo ID. Assign per-emitter timing / pattern and per-entry compatibility, native look and plate eligibility independently. Profiles have origin, physical family, mode and native collision. Current scope uses existing sprites and geometry, fixed masks, geometric warnings and engine motion. Native shot admission, active bullet cap and plate rules apply. A resolution removes the hostile carrier and creates new projectiles. Cancelling its source stops future volleys. Clearing a live carrier also cancels any unresolved reaction.

The three lab-only studies use a bright center with a clock rim. Bloom splits three ways, Molt resolves once, and the moving Incubator emits twice and resolves. Only hostile precursors are legal. Results state compatibility explicitly. Ammo names carry identity and provenance. Reuse the same ammo name across emitters for a shared profile. F8 affects the preview atlas only. The campaign keeps all source artwork and colors.

## Verify

    godot --headless --path godot res://encounter_lab.tscn -- --lab-fixtures
    godot --headless --path godot res://encounter_lab.tscn -- --foundry --lab-check --lab-parity --seed=6
    godot --headless --path godot res://encounter_lab.tscn -- --foundry --lab-check --lab-parity --seed=6 --lab-blue

Check for zero failures, matching flight signatures, and no cap drops. Compare without mercy or death masking by using the observer; the parity flag fixes target position and suppresses player shots. Human readability, difficulty and art review are still open. This is a testing branch only. The Fence remains on hold. See [lab notes](../../../docs/lab/encounter-lab.md) for full command-line controls and parity limits.
