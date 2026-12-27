# Egg vs Fridge

A 3D rage platformer. You are an egg. Climb the spiral of kitchenware around a giant fridge and reach the nest. There are no checkpoints, some signs lie, and a narrator comments on every fall. Near the top is a freezer, which is worse.

![The egg in a crown, on a jelly, high up by the freezer](screenshot.jpg)

## Play

**Windows:** download `Egg-vs-Fridge.exe` from this repository's Releases page and double-click it. There is nothing to install, and it works offline. The file is not code-signed, so Windows may say "Windows protected your PC". Choose **More info**, then **Run anyway**.

**On your own computer, in a browser:** the game needs a small web server, because it loads its models and sound with `fetch`.

```
python3 -m http.server 8123
```

Then open http://localhost:8123.

| | Keyboard and mouse | Touch |
|---|---|---|
| Move | WASD, or hold the mouse button and drag | press on the left and drag |
| Jump | Space, or a quick click | tap on the right, or with a second finger |
| Look | scroll | drag the jump finger |
| Pause and settings | Esc | pause button |
| Give up | R | |
| Full screen (Windows app) | F11 | |

A game controller works too: left stick to move, A to jump, right stick to look, Start to pause.

**Watch a bot win** on the menu plays the whole climb for you.

## Files

- `index.html`: the whole game. The physics in `step()` never touches the screen, so the climb can be tested without one.
- `models.json`, `tex/`, `voice.json`: kitchen models, surface textures and the 111 narrator lines.
- `vendor/`: three.js and the fonts, with their licences.
- `vercel.json`, `.vercelignore`, `manifest.webmanifest`: the web version. Vercel serves the files as they are, with no build step.
- `app.js`, `package.json`, `icon.png`: the desktop app (Electron).
- `tools/`: scripts that made the models file, the textures and the voice.
- `test/`: browser tests.

## Build the Windows app

```
npm install
npm start       # try the app
npm run exe     # makes dist/Egg-vs-Fridge.exe
```

Pushing a change to `main` builds and tests the .exe on Windows. If the version in `package.json` is new, it also makes a release.

## Test

```
npm install
npx playwright install chromium
npm run serve               # leave running in another terminal
node test/sim.js            # the same climb without a browser
node test/play.js           # the bot climbs 40 times; some runs must win
node test/play.js shots     # traps, saving and the win card
node test/stick.js          # joystick and jump button, with mouse and touch
node test/replay.js         # slow-motion replay, pause and awards
node test/pad.js            # game controller
node test/demo.js           # "Watch a bot win"
node test/sound.js          # every recorded line plays
npm run test:app            # the desktop app
```

Rule for the course: every trap works the same way each time and can be beaten. After changing the course or the physics, run `node test/take.js` to pick a new `TAKE` for "Watch a bot win".

## Remake the assets

- `tools/pack.py <folder with the KayKit .gltf files>` writes `models.json`.
- `tools/textures.py` writes the 18 surfaces as one tall strip. The game reads them as a grid, six across and three down.
- `tools/voice_render.py 0 1`, run inside `tools/`, records every line in `voice_lines.json` to `tools/out/`. It needs Kokoro, UTMOS22 and Parakeet models in the folder named by `VOICE_MODELS`. The recordings go into `voice.json` as base64, and the text goes into `LINES` in `index.html`.

## Credits

- Kitchen models: [KayKit Restaurant Bits](https://github.com/KayKit-Game-Assets/KayKit-Restaurant-Bits-1.0) by Kay Lousberg, CC0.
- Narrator: AI voice made with the Kokoro-82M speech model, Apache 2.0.
- [three.js](https://threejs.org), MIT. Fonts Titan One and Fredoka, SIL Open Font License.
