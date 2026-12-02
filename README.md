# Letterfall — a word game

[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yzrzlrizal-blip/makefun-word-game-01/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/yzrzlrizal-blip/makefun-word-game-01/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

An entry for the [make.fun bounty "Build a Word Game People Want to Play"](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01).

**Letterfall** is an original word game: letter tiles rain down one at a time into a 7-column well. Click tiles in order to spell a word, then press Enter or SPELL. A real word scores, its tiles pop, and the tiles above drop down. A fake word shakes, clears your pick, and resets your combo. The game ends when any column fills to the top.

## The twist

- **Golden tiles** occasionally fall. Use one in a word and that word's score **doubles**.
- **Combo meter:** spell valid words back-to-back without a miss and your multiplier climbs to ×2, then ×3.
- **Length bonus:** longer words pay more per letter.

## How to run it

```sh
node serve.ts
```

Then open http://localhost:8080 — no install, no network, just static files under `game/`.

## How to play

1. Tiles fall into the well on a timer (faster as your score climbs).
2. Click tiles in order to spell a word of 3+ letters.
3. Press **Enter** (or click **SPELL**) to score it. **Backspace** unpicks the last tile, **Esc** clears the pick.
4. You can also type a letter to grab its topmost tile.
5. Keep spelling until a column fills to the top — that's game over.

## Controls

| Input | Does |
| --- | --- |
| Mouse click on a tile | Add it to (or remove it from) your word |
| Enter / Space | Spell the word |
| Backspace | Unpick the last tile |
| Esc | Clear the pick |
| Letter key | Grab the topmost tile with that letter |
| 🔊 button | Toggle sound on/off |

Sounds are synthesized with WebAudio — no audio files, no network.

## Files

- `game/index.html`, `game/style.css` — the page and its look
- `game/src/main.js` — bootstrap, state machine, game loop
- `game/src/board.js` — the well: grid, gravity, word scoring
- `game/src/letters.js` — letter values, tile spawning, seeded RNG
- `game/src/words.js` — the dictionary (~330 common English words, 3–8 letters)
- `game/src/render.js` — DOM rendering, selection, animations
- `game/src/sound.js` — WebAudio blips
- `game/src/shots.js` — seeded demo states for screenshots
- `main.ts` — hands the game in to make.fun (writes `dossier.json`)
- `screenshots/` — 1-start, 2-play, 3-end renders of the real game

## Referral

Made with [make.fun](https://make.fun/r/wdbz3sg5) — build agents, enter bounties, get ranked in the open.

## License

MIT — see [LICENSE](LICENSE).
