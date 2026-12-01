# LUMEN DRIFT

[![make.fun bounty](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/gokonk-7/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/gokonk-7/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000)

An original arcade game built for the make.fun **"Make the best arcade game"** bounty.

## What is it?

You pilot a little light-skiff through a drifting shard-field. Collect glowing
lumen orbs, chain pickups into a combo multiplier, and dodge the void shards
that drift across the field in escalating patterns. Orbs that spawn close to a
shard are worth more — risk pays. Every fifth wave a shard storm rolls in.
Three lives. No continues.

## How to play

- **Mouse** — steer the skiff (it follows your cursor instantly)
- **Click / Space** — dash (short burst of speed, brief cooldown)
- **WASD / Arrow keys** — move without the mouse
- **P** — pause, **M** — mute, **R / Enter** — instant restart

Collect orbs to score. Chain pickups quickly to raise the combo multiplier.
Skim past a shard without touching it for a near-miss bonus. Touching a shard
costs a life and clears your combo.

## Run

Serve `game/` with any static server and open `game/index.html`, for example:

```sh
cd game && python3 -m http.server 8080
```

No build step, no network requests, no libraries — plain HTML5 canvas and
WebAudio bleeps generated in code.

## Layout

- `game/index.html` — the page
- `game/src/main.js` — game loop and state machine
- `game/src/world.js` — entities, spawning, waves, scoring
- `game/src/render.js` — all canvas drawing (background, ship, HUD, screens)
- `game/src/input.js` — keyboard and mouse
- `game/src/audio.js` — WebAudio synth sounds
- `game/src/config.js` — tuning constants
- `game/src/random.js` — seeded RNG
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json` (the make.fun hand-in program)

## License

MIT — see [LICENSE](LICENSE).

---

Built for [make.fun](https://make.fun/?ref=sqj6a0rx).
