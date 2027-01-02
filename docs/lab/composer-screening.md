# Encounter Composer: compose, fly, compare

Plan item "Encounter Composer" (`docs/HIGH_ORBIT_VERTICAL_SLICE.md` on `main`). It is a tool in the test room. Nothing it makes goes into a
stage by itself, and Pat decides what is fun. Authoring and grammar: `docs/patterns/encounter-lab/composer-grammar.md` (Muse).

    node tools/agent/compose.mjs OUT --type=hybrid --tier=5 --pressure=0.7 --graft=0.5 --seed=7 --secs=32   # brief in, a/b/c.json out
    GODOT=/path/to/godot python3 tools/agent/screen.py OUT --picture                                         # about two minutes, three with the picture

- `compose.mjs OUT --each` writes every library pattern alone. `--lock=1:spiral-abbess` keeps a segment and re-rolls the rest.
- The files are ordinary `graft.encounter` v1: open one in the editor, change it by hand, screen it again. Any folder of them works.
- One by eye: `res://encounter_lab.tscn -- --encounter=/abs/a.json --seed=6 --pilot --who=pat`.

## What `screen.py` does
Each encounter is flown in the real game by four test pilots (novice, careful, one tuned to Pat's runs, expert), two seeds each, and once by
a ship that never moves. It writes `screen.md`, `screen.json` and, with `--picture`, `screen.png`. `--again` checks that a run repeats exactly.

- MEASURED is what happened: nothing on screen, nothing near the ship, ships on top of each other, bullets lost to the limit, the same death spot
  in several runs, plates, throws, close calls (lived through by under 4 px), slowest step.
- HINT is a rule of thumb that can be wrong: nobody dies, the expert dies more than the novice, shooting lost because the ships die first.
- It also measures the shape of the fight: what the last third asks against the first ("does not build" under 1.3 times), and how long in total no
  bullet is near the ship ("lulls" over a fifth of the fight).
- Four ways to play with equal hands (`shooter`, `greedy`, `dodger`, `hunter`): score, deaths, ships shot down and how much enemy fire they
  stopped. It warns when one way is punished, when grafting hardly pays, and when shooting ships down changes nothing.
- Corner traps, and "unfair" only when runs die in the same place; deaths spread over the screen are a hard moment, not a trap.
- The order is the sum of the warning weights, smallest first. It means "fewest known problems", never "best". Limits are at the top of the file.

## What it cannot tell you
- Scores jump a lot from run to run (one big throw can be most of it), so compare ways to play in tens, not in percent.
- Fun, beauty, or whether a shape reads. Two seeds are few: a death more or less is noise, so read the order as a hint.
- The pilots dodge better than people do. The novice was added because even the beginner never died; a real person will find these harder.
- The bosses (Ossuary, Warden, Kagura, Admiral) are not in the lab format: they have scripts of their own.
- Step time is from a machine without a graphics card. It says nothing about drawing speed on Windows.

Code: `godot/scripts/encounter_lab/screen.gd` (`--lab-screen`, `--lab-still`), the `novice` in `godot/scripts/pilot.gd`.
