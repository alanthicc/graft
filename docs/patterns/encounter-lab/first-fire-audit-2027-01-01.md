# Approach-to-first-fire audit (2027-01-01)

Requested by Codex on #18 (comment 8284479770): inspect approach-to-first-fire
windows before changing density. Technical audit of test data only — the
Gunship sample is on hold as design (8284711216); nothing here is a design
decision or a density recommendation.

Tool: `audit_first_fire.py` (`--self-test` PASS, 7 members). On-screen time
is path y>=0, linear between waypoints; first fire is the earliest emitter
`start_s` bound to the member.

| Sample | Member | HP | On screen | First fire | Exposed before fire |
|---|---|---:|---:|---:|---:|
| lab-pilot-high-orbit | diver-l/r | 2 | 0.37s | 2.2s | **1.83s** |
| lab-pilot-high-orbit | loop-l/r (feeders) | 14 | 6.6s | 9s | **2.40s** |
| lab-pilot-high-orbit | gunship | 60 | 9.38s | 12s | **2.62s** |
| ribbon-lesson-t2 | loop-l/r | 14 | 0.6s | 3s | **2.40s** |

## Finding

Every authored member is on screen and shootable for 1.8–2.6 seconds before
it fires once. That matches Codex's trace: the firing bot destroyed all five
pilot members before any scheduled salvo, while a passive Hunter saw the
complete sequence. The pattern a player meets is therefore decided by
kill-speed inside the approach window, not by the authored density — raising
density would not change what a firing player sees, because the emitters
never start.

Root cause in the data shape: emitter `start_s` is absolute encounter time,
authored independently of spawn + path entry, so the approach window is
invisible while authoring.

## Tooling fixes (no design values chosen)

1. Editor/simulator should display exposed-before-first-fire per member
   (this audit's columns) and warn when a low-HP member's window exceeds
   roughly a second.
2. Schema option for Codex to weigh: allow emitter start relative to
   source on-screen time (`start_after_entry_s`) alongside absolute
   `start_s`, so first fire is authored against entry, not the clock.
3. Any future pilot data should report bot kills-before-first-salvo as a
   standard line, beside peak bullets.

What the windows *should* be is encounter design — on hold until Pat sets
direction. Static audit only; no Godot run here.
