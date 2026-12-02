// shots.js — seeded demo states for screenshots.
// ?shot=start|play|end&seed=1 renders a fixed moment of the real game:
// the title screen, a mid-game board, or the game-over screen. Every tile
// here is built with the same board and letter code the live game uses,
// and the seed makes the layout identical on every run.

import { makeBoard, dropTile, clearTiles, bestWordOf } from "./board.js";
import { makeRng, makeTile, LETTER_POINTS } from "./letters.js";
import { renderFeedback, renderEndScreen } from "./render.js";

/** A hand-placed tile with a fixed id, for demo boards. */
function placedTile(letter, golden = false) {
  return {
    id: `shot-${letter}-${Math.random().toString(36).slice(2, 8)}`,
    letter,
    points: LETTER_POINTS[letter] ?? 1,
    golden,
  };
}

/** Fill a board with `count` seeded random tiles across the columns. */
function scatterTiles(state, rng, count) {
  for (let i = 0; i < count; i++) {
    const col = Math.floor(rng() * 7);
    if (state.board[col].length >= 8) continue;
    dropTile(state.board, col, makeTile(rng));
  }
}

/** The title screen: an empty well, zero score, the how-to panel showing. */
function shotStart(state) {
  state.screen = "start";
  state.board = makeBoard();
  state.score = 0;
  state.streak = 0;
  state.combo = 1;
  state.wordsFound = [];
  state.bestWord = null;
  state.selected = [];
  state.nextTile = { letter: "E", points: 1, golden: false };
}

/**
 * A game in progress: a half-full well, STAR selected mid-word, score 120,
 * a ×2 combo after 3 words in a row, and a golden tile waiting on the board.
 */
function shotPlay(state, seed) {
  const rng = makeRng(seed * 7919 + 13);
  state.screen = "playing";
  state.board = makeBoard();
  state.score = 120;
  state.streak = 3;
  state.combo = 2;
  state.wordsFound = [
    { word: "sun", points: 12 },
    { word: "rain", points: 28 },
    { word: "gold", points: 80 },
  ];
  state.bestWord = bestWordOf(state.wordsFound);
  // Spell STAR along the bottom row FIRST, so the selected word sits on the
  // floor of the well where it is fully visible, then scatter the rest above.
  const star = ["S", "T", "A", "R"].map((letter) => placedTile(letter));
  for (let col = 0; col < 4; col++) {
    dropTile(state.board, col, star[col]);
  }
  scatterTiles(state, rng, 14);
  // One golden tile near the top, glowing, for the twist to show.
  dropTile(state.board, 5, placedTile("G", true));
  state.selected = star.map((t) => t.id);
  state.nextTile = { letter: "O", points: 1, golden: false };
  renderFeedback('"STAR" — press Enter or SPELL to score it!', "good");
}

/** Game over: a full well, final score 480, six words found, best word GOLD. */
function shotEnd(state, seed) {
  const rng = makeRng(seed * 104729 + 7);
  state.screen = "over";
  state.board = makeBoard();
  state.score = 480;
  state.streak = 0;
  state.combo = 1;
  state.wordsFound = [
    { word: "sun", points: 12 },
    { word: "rain", points: 28 },
    { word: "gold", points: 80 },
    { word: "star", points: 42 },
    { word: "river", points: 96 },
    { word: "garden", points: 222 },
  ];
  state.bestWord = bestWordOf(state.wordsFound);
  state.selected = [];
  state.nextTile = { letter: "A", points: 1, golden: false };
  // Fill every column to the top so the well visibly overflowed.
  for (let col = 0; col < 7; col++) {
    while (state.board[col].length < 8) {
      dropTile(state.board, col, makeTile(rng));
    }
  }
  renderEndScreen(state);
}

/**
 * Apply a shot by name. Unknown names fall back to the start screen.
 * `helpers` carries the paint/showScreen functions main.js already owns.
 */
export function applyShot(name, seed, state, helpers) {
  if (name === "play") shotPlay(state, seed);
  else if (name === "end") shotEnd(state, seed);
  else shotStart(state);
  void helpers;
  void clearTiles;
}
