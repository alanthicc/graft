# Songs

Drop recorded songs here, named by slot. Any slot without a file keeps the coded music.

| File | Plays during |
|---|---|
| title.mp3 | title screen and menus |
| stage1.mp3 … stage5.mp3 | each stage |
| bio2.mp3 | bio armour test Stage 2 only (normal Stage 2 keeps stage2.mp3) |
| boss1.mp3 … boss5.mp3 | each stage's boss |
| boss.mp3 | any boss without its own song |
| ending.mp3 | ending and credits |

MP3 at 44.1 kHz stereo, 160–192 kbps, works everywhere (.m4a, .ogg and .wav also load).
Keep each file under 15 MB to publish it; a 3-minute WAV is about 30 MB, so convert it:

    ffmpeg -i stage1.wav -b:a 192k stage1.mp3
Songs loop with no gap, so end on the beat with no fade-out. The game trims silence at both ends.

To play an intro once and loop the rest, add music/loops.json with times in seconds:

    { "stage1": { "loopStart": 8.0, "loopEnd": 184.5 } }

To skip into a long intro, add "from" (where it starts, before loopStart) and "fadeIn" (seconds, default 1.5).

`node tools/build.mjs` copies the songs to dist/music/, which must sit next to dist/graft.html.
Opening graft.html straight from disk can't load them, so it plays the coded music.

To try songs without rebuilding, drag files named like the slots (stage1.wav, boss2.mp3) onto the game.
They play at once, even from a graft.html opened from disk, and last until the page is reloaded.

All songs here are mastered to the same loudness, about -8.8 LUFS integrated over the looping part (stage2's level),
and the game gives them all the same lift. To level a new song, raise it with a limiter until its loop measures the same:

    ffmpeg -ss <loopStart> -to <loopEnd> -i stageN.mp3 -af ebur128 -f null -
