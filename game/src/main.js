// main.js — Letterfall's bootstrap, state machine, and game loop.
// Screens: start → play → game over. Tiles rain into the well on a timer;
// the player clicks tiles to spell words, Enter (or SPELL) scores them.

import { COLUMNS, ROWS, makeBoard, dropTile, isFull, findTile, clearTiles, selectionWord, selectionIsWord, scoreWord, bestWordOf } from "./board.js";
import { makeRng, makeTile, drawColumn } from "./letters.js";
import { buildBoardGrid, renderBoard, renderWordBar, renderHud, renderFeedback, renderEndScreen, showScreen, shakeBoard, popTiles } from "./render.js";
import { playSelect, playInvalid, playScore, playCombo, playGameOver, playDrop, toggleMute, isMuted } from "./sound.js";
import { applyShot } from "./shots.js";

const DROP_START_MS = 2600;
const DROP_MIN_MS = 1200;
const DROP_STEP_MS = 60;

/** Everything about one run of the game. */
function freshState(seed) {
  return {
    screen: "start",
    board: makeBoard(),
    rng: makeRng(seed ?? (Date.now() % 2147483647)),
    selected: [],
    score: 0,
    streak: 0,
    combo: 1,
    wordsFound: [],
    bestWord: null,
    nextTile: null,
    dropTimer: null,
    over: false,
  };
}

const state = freshState(20261203);
const boardEl = document.getElementById("board");
const wordBarEl = document.getElementById("word-bar");

buildBoardGrid(boardEl);

/** How fast tiles fall right now: quicker as the score climbs. */
function dropIntervalMs() {
  return Math.max(DROP_MIN_MS, DROP_START_MS - Math.floor(state.score / 50) * DROP_STEP_MS);
}

function restartDropTimer() {
  clearInterval(state.dropTimer);
  state.dropTimer = setInterval(dropOneTile, dropIntervalMs());
}

/** Rain one tile into a random open column; a full well ends the game. */
function dropOneTile() {
  if (state.screen !== "playing" || state.over) return;
  const open = [];
  for (let col = 0; col < COLUMNS; col++) {
    if (state.board[col].length < ROWS) open.push(col);
  }
  if (open.length === 0) return endGame();
  const col = open[Math.floor(state.rng() * open.length)];
  const tile = state.nextTile ?? makeTile(state.rng);
  state.nextTile = makeTile(state.rng);
  dropTile(state.board, col, tile);
  playDrop();
  paint();
  if (isFull(state.board)) return endGame();
  // The drop speeds up as the player scores, so re-arm the timer each drop.
  restartDropTimer();
}

/** The word the player is building right now, as a string. */
function currentWord() {
  return selectionWord(state.board, state.selected) ?? "";
}

/** Repaint everything: board, word bar, HUD. */
function paint() {
  renderBoard(boardEl, state.board, state.selected, onTileClick);
  renderWordBar(wordBarEl, currentWord(), state.selected.length >= 3 && selectionIsWord(state.board, state.selected));
  renderHud(state);
}

/** Click a tile: add it to the word, or remove it if it is already picked. */
function onTileClick(tileId) {
  if (state.screen !== "playing" || state.over) return;
  const at = state.selected.indexOf(tileId);
  if (at !== -1) {
    state.selected.splice(at, 1);
  } else {
    state.selected.push(tileId);
    playSelect(state.selected.length);
  }
  paint();
}

/** Clear the current selection without scoring. */
function clearSelection() {
  state.selected = [];
  paint();
}

/** Submit the current selection as a word. */
function submitWord() {
  if (state.screen !== "playing" || state.over) return;
  const word = currentWord();
  if (state.selected.length === 0) {
    renderFeedback("Pick some tiles first!", "hint");
    return;
  }
  if (state.selected.length < 3) {
    renderFeedback(`"${word.toUpperCase()}" is too short — words need 3+ letters.`, "bad");
    playInvalid();
    miss();
    return;
  }
  if (!selectionIsWord(state.board, state.selected)) {
    renderFeedback(`"${word.toUpperCase()}" is not in the dictionary.`, "bad");
    playInvalid();
    shakeBoard(boardEl);
    miss();
    return;
  }
  const result = scoreWord(state.board, state.selected, state.combo);
  const hadCombo = state.combo;
  state.score += result.total;
  state.streak += 1;
  state.combo = state.streak >= 6 ? 3 : state.streak >= 3 ? 2 : 1;
  state.wordsFound.push({ word: result.word, points: result.total });
  state.bestWord = bestWordOf(state.wordsFound);
  popTiles(boardEl, state.selected);
  clearTiles(state.board, state.selected);
  state.selected = [];
  const goldenNote = result.golden ? " Golden tile — doubled!" : "";
  const comboNote = state.combo > hadCombo ? ` Combo up to ×${state.combo}!` : "";
  renderFeedback(`"${result.word.toUpperCase()}" +${result.total} points!${goldenNote}${comboNote}`, "good");
  playScore(result.golden);
  if (state.combo > hadCombo) playCombo();
  paint();
  if (isFull(state.board)) endGame();
}

/** A miss: invalid word or too-short word. Combo and streak reset. */
function miss() {
  state.streak = 0;
  state.combo = 1;
  state.selected = [];
  paint();
}

/** Start a fresh run from the title screen. */
function startGame() {
  clearInterval(state.dropTimer);
  const keep = state.rng;
  Object.assign(state, freshState());
  state.rng = keep;
  state.screen = "playing";
  state.nextTile = makeTile(state.rng);
  // Seed the well with a few tiles so the first word is possible right away.
  for (let i = 0; i < 10; i++) {
    const col = drawColumn(state.rng);
    dropTile(state.board, col, makeTile(state.rng));
  }
  showScreen("play");
  renderFeedback("Spell a word from the falling tiles!", "hint");
  paint();
  restartDropTimer();
}

/** The well filled up: show the final score and the words found. */
function endGame() {
  state.over = true;
  state.screen = "over";
  clearInterval(state.dropTimer);
  playGameOver();
  renderEndScreen(state);
  showScreen("end");
  paint();
}

// ---- wiring: buttons and keyboard ----

document.getElementById("btn-start").addEventListener("click", startGame);
document.getElementById("btn-again").addEventListener("click", startGame);
document.getElementById("btn-spell").addEventListener("click", submitWord);
document.getElementById("btn-clear").addEventListener("click", () => {
  clearSelection();
  renderFeedback("Selection cleared.", "hint");
});
document.getElementById("btn-sound").addEventListener("click", (event) => {
  const mutedNow = toggleMute();
  event.currentTarget.textContent = mutedNow ? "🔇 Sound: off" : "🔊 Sound: on";
  event.currentTarget.setAttribute("aria-pressed", String(!mutedNow));
});

document.addEventListener("keydown", (event) => {
  if (state.screen !== "playing" || state.over) {
    if (event.key === "Enter" && state.screen !== "playing") startGame();
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    submitWord();
  } else if (event.key === "Backspace") {
    event.preventDefault();
    state.selected.pop();
    paint();
  } else if (event.key === "Escape") {
    clearSelection();
  } else if (/^[a-zA-Z]$/.test(event.key)) {
    // Type a letter: pick the topmost unselected tile showing it.
    const letter = event.key.toUpperCase();
    let best = null;
    for (let col = 0; col < COLUMNS; col++) {
      const column = state.board[col];
      for (let row = column.length - 1; row >= 0; row--) {
        const tile = column[row];
        if (tile.letter === letter && !state.selected.includes(tile.id)) {
          best = tile.id;
          break;
        }
      }
      if (best) break;
    }
    if (best) {
      state.selected.push(best);
      playSelect(state.selected.length);
      paint();
    }
  }
});

// ---- boot ----

const params = new URLSearchParams(window.location.search);
if (params.has("shot")) {
  // Screenshot mode: render a fixed demo state instead of the live game.
  // The state's screen names ("playing", "over") differ from the section
  // ids ("play", "end"), so translate before showing one.
  applyShot(params.get("shot"), Number(params.get("seed") ?? 1), state, { paint, showScreen, boardEl, wordBarEl });
  const screenName = { start: "start", playing: "play", over: "end" }[state.screen] ?? "start";
  showScreen(screenName);
  paint();
} else {
  showScreen("start");
  renderHud(state);
}
