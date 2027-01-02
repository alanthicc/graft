# The light of a place on the Hunter

Each place is one entry in `godot/data/place_light.json`. No new code is needed to add or try one.

| Setting | What it is |
|---|---|
| `sun` | where the light comes from, as a direction on screen: `[-1, 0]` is left, `[0, 1]` is below |
| `sunny` | the colour the light adds on the edges and planes that face it |
| `sunny_hull`, `sunny_lee` | what the white hull is multiplied by on the lit side and on the side turned away |
| `dark_from`, `dark`, `dark_hull` | the same for the place's dark side, if it has one |
| `line` | where light turns to dark: `[x where it is dark, x where it is light, at this y, how much it leans]`, in art pixels |
| `day` | instead of `line`: 1 is all light, 0 is all dark (1 if left out) |
| `blast` | the colour explosions throw on the hull |
| `across` | only if the shade should fall another way than straight away from the sun |
| `fly`, `fight` | only for `storm`: how high the ship flies over the clouds (lower means the near ones pass faster) and the height of the fight |

Try one:
- `tools/agent/light_sheet.sh OUT.png` draws the white and the black ship in every place, about ten seconds.
- `--light=NAME` after `--` flies the whole game in that light. `--oldlight` turns it off.

Rules it checks (`--test` and the sheet): nothing missing, and the white hull never turns pink, because pink is for bullets.
Keep the dark side light enough to find the ship at once (`dark_hull` about 0.65 or more), and keep the light weaker than any bullet.

In the game now: `storm` only. `sample_lamps` is a sample, not a stage. To give a stage its own light, `_process` in
`scripts/orbit_light.gd` picks the place (`now`) and how strongly it shows (`k`). Pat sees any new look as a clip first.
