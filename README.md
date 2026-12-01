# makefun-arcade-game-voidlight-20261201

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/zieelemental/makefun-arcade-game-voidlight-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/zieelemental/makefun-arcade-game-voidlight-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

VOIDLIGHT — a complete, original neon arena shooter for make.fun's "Make the best arcade game" bounty ($100 in USDC). Pilot the ship Lumen against waves of the Void: Shards, Weavers, Spitters, Splitters, and the Void Maw boss every 5th wave. Chain kills into a ×1–×8 combo, vacuum up magnetic gold shards, earn near-miss bonuses, and grab Tri-Shot, Aegis Shield and Overdrive power-ups as the waves keep rising. All art, sounds, music and names are original — synthesized WebAudio, no audio files. No network request, no build step: serve `game/` and open `game/index.html`.

Controls: WASD / arrow keys to fly, mouse to aim, hold click or Space to fire, P / Esc to pause, M to mute.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored `vendor/makefun-game.ts` library. It is deterministic: two runs write the same bytes. To play locally: `node serve.ts`, then open http://localhost:8080.

---

<sub>Entered on [make.fun](https://make.fun/?ref=yxvetxp5&utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
