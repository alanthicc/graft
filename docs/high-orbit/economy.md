# High Orbit economy: the template

This is the score economy as Pat settled it for High Orbit on December 28 and 29. It’s the template for the other stages. It’s built on the branch `godot/bio`, and the old economy has been taken out of the code.

Pat’s tests for every rule: no hidden mechanics or triggers, easy to understand, fun and satisfying enough to want to do it again. New rules reuse what the player already does and what the screen already shows.

## The loop in one line

Graze pink to graft plates, and every plate raises Fever. Throw the plates, and everything you clear pays the Fever number on screen. Red breaks plates. A full shell can climb past x6 by grazing.

## The rules

1. **Grazing:** a pink bullet grazed grafts one plate, and a close shave grafts two. Red can’t be grafted. A red that comes within 10 px of the heart, just inside the drawn ring, breaks 3 plates (Dec 31: it used to be the plates’ own unseen rings, up to 42 px out); passing up to 3 px outside that is a red close shave. Over the wings it costs nothing. PEARL’s drones can’t be hit: reds pass through them (Dec 31).
2. **Fever, one plate one step:** Fever is plates out of 36, on the curve x = 1 + 5(plates/36)^2. That’s about x2.25 at 18 plates and x6 at a full shell. Every plate counts the same, whatever brought it, a graft core’s plates included. A plate thrown or broken takes its step away, and a death takes it all.
3. **The steps are the whole numbers on screen:** a two-note ring each time Fever reaches the next whole number from x2 to x6, rising in pitch, and a low thud only when it drops one. Nothing happens between the numbers. The number on screen is cut to a tenth, not rounded, so x2.0 shows only once the x2 step has come.
4. **Past x6, the climb:** on a full shell, each graze climbs a plate’s worth (x0.17), and a close shave of either colour climbs double. A pink beam’s edge and a core’s plates that don’t fit climb the same way. It tops out at x12, and MAX shows above the word Fever. A red that breaks plates leaves the number where it was until the shell is grazed full again (“the number waits”). A throw spends the climb, and a death loses it.
5. **Release:** a throw pays for what it clears, 10 for the first bullet, 20 for the next, up to 2,000 each from the 200th on. Chain is the clear count of the current throw. All of it is times the number on screen. Overgrowth: hold a full shell for 4 seconds and a gold ring rolls off it with a chime; release then clears the whole screen, red and beams too, and pays for every bullet.
6. **Everything pays the number on screen:** throws, gun kills, cores and boss bonuses all pay the Fever number at the moment they land. No other bonuses: no medal points, no point-blank pay except SHEAR’s, no Warden fast-kill bonus, no flash-coin points, no hidden strain, no no-hit bonus on the Ossuary, and thrown plates don’t come back to the ship.
7. **Only the number makes it harder:** bullets are up to 28% faster at x6 and 3% more for each step past it. Red fan edges start at x2, and both edges at x3. Boss storms are thicker by the Fever number they start at, one bullet more per ring for every 2 on it. Squadrons and pods grow by up to half, and the Vice closes faster, also step by step with the whole number. No aimed red comes from a ship you can’t see. The red package (test, Dec 30): each whole number brings more red into the pink in every wave pattern (from x2) and every boss storm (from x3, a step behind the waves); spearheads drop parallel pink files with red files between them; in the waves, reds are also laid in the lanes of fans and rings from x3. Past x6 the climb adds a red step at x9 and at x12. Each place has one red ladder, never two.
8. **Boss clocks:** nobody can farm a boss by keeping it alive. The Ossuary, the Gunship and the Warden leave on their own when their time is up, and the kill goes with them, since none of the three has a time bonus: the Ossuary rises off the way it came in at 90 seconds, the Gunship flies off after its last movement (about 70 seconds at most) and the Warden after 18 seconds. The Admiral can’t leave, since the stage ends on it, so past its gold line (165 seconds) everything pays x1 until it dies and the climb is lost. The other stages’ bosses keep that clock too for now.
9. **Respawn:** one 3-second window. The ship blinks the whole time, can’t be hurt, and no red is fired. Pat’s pick, to be tuned after he flies it.
10. **The payoff:** a throw ends with gold rings, sparks and a chime in four sizes by what it paid (under 250k, 250k to 1M, 1M to 4M, over 4M), with no text, no full-screen flash and no shake.
11. **Extra ships:** at 5M, 20M and 30M. Each is yours the moment you cross the line, and the next line shows beside the word Ships, as “next at 5M”. A continue starts the score again from 0, and the extra ships start again with it.

## How it tests

27 autopilot runs of High Orbit (a holder, a skilled thrower and a typical player; SPREAD, PEARL and HOLLOW; seeds 1, 6 and 9; 480 seconds), December 29. Every run cleared.

- **Holding pays most:** the holder scored about 1.35 times the thrower and 1.75 times the typical player.
- **Ships:** the typical player earned 1, the thrower 1 or 2, and the holder up to 3.
- **One big throw:** a holder’s best throw is 18% to 45% of the run’s score.
- **Respawn:** at 3 seconds the holder died 45 times in 9 runs, against 31 at 6 seconds.

## Still open

- Pat hasn’t flown these rules yet, so the safe time and the feel of the climb wait on him.
- Every new sound is a placeholder until ElevenLabs prompts are written.
- Only the Ossuary’s storm gets noticeably thicker, since players usually reach the other bosses at low Fever.
- How to Play waits for a proper Stage 1.

## What we’d like from you

Read it as a player would. Is anything here still hidden, unclear or doubled up? Does anything collapse when it’s applied to the other stages?
