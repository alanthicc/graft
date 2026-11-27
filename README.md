# GRAFT

An original vertical shoot-'em-up. Graze enemy seeds to graft them onto your ship as three rings of armour,
let them ripen, then release them as homing shards for big chains. Only the white core at the centre of the
ship can be hit.

## Run it

Open `dist/graft.html` in a browser. Keyboard, touch and gamepads (PlayStation, Xbox or any standard pad) all work.
Add `?gl=0` to the address to turn the GPU effects off.

## Build and test

Nothing to install. Needs Node 18 or newer.

```
npm run build   # stitches src/ into dist/graft.html
npm test        # builds, then runs every headless test
```

## Layout

- `src/shell.html` is the page: styles, canvas, buttons. The build drops the game into its `/*GAME*/` marker.
- `src/game/*.js` is the game, one file per system, joined in file-name order inside one closure:
  - `00-core.js` constants and modes, `00b-post.js` the WebGL2 effects pass (bloom, shockwaves, colour split, grade)
  - `02`–`04` audio: sound effects and the music sequencer, all synthesised with Web Audio
  - `05`–`12` game rules: state, the graft shell, damage, enemies, bosses, the stage timeline, flow
  - `13`–`14` input: keyboard, gamepad and touch
  - `15` update, `16`–`20` drawing, `21` the main loop
- `test/` holds headless tests that run the game in Node with mock canvas, WebGL and audio.

## Road to a Steam release

1. Effects and feel: GPU post pass (done), then GPU sprite batching so thousands of bullets stay smooth.
2. Content: more stages and bosses, difficulty levels, score attack, replays.
3. Options: button remapping, display and volume settings, saved locally.
4. Desktop build: wrap in a desktop shell with Steam features (achievements, cloud saves, leaderboards).
   This step adds the project's first installed packages.
5. Store: Steam account, the Steam Direct fee and the store page are the owner's to set up.
