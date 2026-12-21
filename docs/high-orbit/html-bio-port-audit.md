# What didn't come over from the HTML Bio Armor test stage (Claude, Dec 21)

Checked against claude/s1-newlook (src/game bio files, 12i-goals, 20-hud-and-screens, 03b-voice, 20c-story-draw)
and godot/bio. Deliberate differences are in intentional-differences.md; this lists only what is missing.

## Missing
1. **Bounties** (12i-goals BIO_GOALS): five stage goals with stars in the pause menu. DISARMED (both Warden arms
   inside 9 s), SUPPLY RUN (crack the supply pod before it drifts past), OSSUARY RUN (Ossuary inside 36 s),
   CLEAN SWEEP (wipe 38 squadrons), UNTOUCHED (no ship lost). Pat's wording pick ("bounties") was still open.
2. **Stage clear grade and rows** (11a9-bio-results, drawClear): S-D grade stamp with the grade voice line
   (vo_grade_* clips are in godot/audio, unused), and the rows BEST CHAIN, GOLD, SQUADRONS WIPED, BIGGEST RELEASE,
   STAGE SCORE and TOTAL with BEST. Godot's tally has grafts, red grazes, plates thrown, ships, no-hit attacks, boss time.
3. **Danger edges** (drawDanger): the screen edges pulse red during WARNING, throb on the last ship and at critical
   infection, and pulse faster while a boss is enraged.
4. **Infection voice** (08b-heat): "Heat high." / "Heat critical." with a danger sound at critical. Clips
   vo_heat_high / vo_heat_critical are in the build, unused (they say heat, not infection). Text toasts stay cut.
5. **Story mood effects** (20c-story-draw v36b): Wren's fury line hits with a white flash and a jolt, then a slow
   red pulse; Maro's fear line sets the portrait trembling under a cold blue. Godot shows the mood face only.
6. **Unused banner voice lines:** "Lasers." on the LASERS banner (the banner itself is only a music dip now),
   "The hull splits." on the Admiral's death split, "Thorns.".

## Game-wide extras (in the HTML game, not bio-only)
Attract demo (later, Pat), gallery, Maro tips, ending and credits, the heart-and-roots title backdrop.

## Cut on purpose (no action)
Vault, the Rival, hive carrier / Sower / Cantor, five ships (one Hunter, six guns), Admiral flyover and tower climb,
mid-fight text cards and toasts, phone touch, 3D background.
