# Turkey Run — The Great Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/dzatm/makefun-turkey-run-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/dzatm/makefun-turkey-run-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming — and you are the main course. **Turkey Run** is a
side-scrolling escape game: one determined turkey, one hungry farmer, and
3,000 metres of farmyard between you and the FREEDOM gate.

## How to play

- **Jump** — `↑`, `W`, `Space`, or click the upper half of the screen
- **Duck** — `↓`, `S`, or hold a click on the lower half of the screen
- **Pause** — `P` or `Esc` · **Mute** — `M` · **Restart** — `R`

Leap over the glowing **ovens**, duck under the flying **carving knives**,
and snack on **corn** (+50) and **pumpkins** (+120) to keep your speed up.
Every hit costs a heart — and brings the farmer closer. Lose all three
hearts and dinner is served. Reach the gate and you escape, with a bonus
for every heart you kept.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

The game is plain static files under `game/` — it runs offline in any
desktop browser, no network requests, no build step. All art is drawn on a
canvas and all sound is synthesized with WebAudio.

For the make.fun entry build:

```sh
node main.ts         # writes game/, screenshots/ and dossier.json to /output
```

## Layout

```
game/index.html        the page (1280×720 canvas)
game/src/config.js     tuning numbers
game/src/random.js     seeded RNG (deterministic runs via ?seed=N)
game/src/world.js      farm simulation: hazards, treats, collisions
game/src/render.js     all canvas art: turkey, farmer, oven, knife, HUD
game/src/input.js      keyboard + mouse
game/src/audio.js      synthesized sound effects
game/src/shots.js      screenshot scenes (?shot=start|play|chase|end)
game/src/main.js       game loop and screen flow
main.ts                make.fun entry program (dossier builder)
serve.ts               local preview server
vendor/makefun-game.ts make.fun game library (unmodified)
screenshots/           1-play, 2-start, 3-chase, 4-end (real renders)
```

Made for the make.fun bounty "Make the best turkey escape game".
Join make.fun with my referral: https://make.fun/r/82nq3gxf

MIT licensed — see `LICENSE`. Gobble responsibly.
