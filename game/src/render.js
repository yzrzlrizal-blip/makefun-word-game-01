// render.js — paints Letterfall's screens and board into the DOM.
// The board is a plain grid of divs: 7 columns, 8 rows, bottom row first.
// Selection, popping and shaking are CSS classes; this file only decides
// which tiles exist and which classes they carry.

import { COLUMNS, ROWS } from "./board.js";

/** Build the empty board grid once: 56 cell divs, row 0 at the bottom. */
export function buildBoardGrid(boardEl) {
  boardEl.innerHTML = "";
  for (let row = ROWS - 1; row >= 0; row--) {
    for (let col = 0; col < COLUMNS; col++) {
      const cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.col = String(col);
      cell.dataset.row = String(row);
      boardEl.appendChild(cell);
    }
  }
}

/**
 * Paint the tiles onto the grid. `board` is columns bottom-first; `selected`
 * is a Set of tile ids in selection order. `onTileClick` fires with the tile id.
 */
export function renderBoard(boardEl, board, selected, onTileClick) {
  const cells = boardEl.children;
  for (let row = ROWS - 1; row >= 0; row--) {
    for (let col = 0; col < COLUMNS; col++) {
      const index = (ROWS - 1 - row) * COLUMNS + col;
      const cell = cells[index];
      const tile = board[col][row] ?? null;
      cell.textContent = "";
      cell.classList.remove("has-tile", "golden", "selected", "pop");
      cell.onclick = null;
      if (!tile) continue;
      const tileEl = document.createElement("button");
      tileEl.type = "button";
      tileEl.className = "tile";
      if (tile.golden) tileEl.classList.add("golden");
      const order = [...selected].indexOf(tile.id);
      if (order !== -1) {
        tileEl.classList.add("selected");
        tileEl.dataset.order = String(order + 1);
      }
      const letter = document.createElement("span");
      letter.className = "tile-letter";
      letter.textContent = tile.letter;
      const points = document.createElement("span");
      points.className = "tile-points";
      points.textContent = String(tile.points);
      tileEl.append(letter, points);
      tileEl.setAttribute("aria-label", `Tile ${tile.letter}, ${tile.points} points${tile.golden ? ", golden" : ""}`);
      tileEl.addEventListener("click", () => onTileClick(tile.id));
      cell.appendChild(tileEl);
      cell.classList.add("has-tile");
      if (tile.golden) cell.classList.add("golden");
    }
  }
}

/** Show one screen (start / play / end) and hide the others. */
export function showScreen(name) {
  for (const screen of ["start", "play", "end"]) {
    const el = document.getElementById(`screen-${screen}`);
    if (el) el.classList.toggle("active", screen === name);
  }
}

/** The current word being built, shown big above the board. */
export function renderWordBar(wordBarEl, word, valid) {
  wordBarEl.textContent = word || "Click tiles to spell a word…";
  wordBarEl.classList.toggle("empty", word.length === 0);
  wordBarEl.classList.toggle("valid", valid && word.length > 0);
}

/** Score, combo meter, words found, and the next-tile preview. */
export function renderHud(state) {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("hud-score", String(state.score));
  set("hud-combo", state.combo > 1 ? `×${state.combo} COMBO` : "—");
  set("hud-words", String(state.wordsFound.length));
  set("hud-best", state.bestWord ? state.bestWord.word.toUpperCase() : "—");
  const streakEl = document.getElementById("hud-streak");
  if (streakEl) {
    streakEl.textContent = `${state.streak} in a row`;
    streakEl.classList.toggle("hot", state.streak >= 3);
  }
  const nextEl = document.getElementById("next-tile");
  if (nextEl) {
    nextEl.textContent = state.nextTile ? state.nextTile.letter : "…";
    nextEl.classList.toggle("golden", Boolean(state.nextTile && state.nextTile.golden));
  }
  const listEl = document.getElementById("words-list");
  if (listEl) {
    listEl.innerHTML = "";
    for (const entry of [...state.wordsFound].reverse().slice(0, 12)) {
      const li = document.createElement("li");
      const word = document.createElement("b");
      word.textContent = entry.word.toUpperCase();
      const pts = document.createElement("span");
      pts.textContent = `+${entry.points}`;
      li.append(word, pts);
      listEl.appendChild(li);
    }
    if (state.wordsFound.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-note";
      li.textContent = "No words yet — spell your first!";
      listEl.appendChild(li);
    }
  }
}

/** A one-line feedback message under the word bar (good / bad / hint). */
export function renderFeedback(message, kind = "") {
  const el = document.getElementById("feedback");
  if (!el) return;
  el.textContent = message;
  el.className = `feedback ${kind}`;
}

/** Shake the board briefly: the invalid-word wobble. */
export function shakeBoard(boardEl) {
  boardEl.classList.remove("shake");
  void boardEl.offsetWidth; // restart the animation
  boardEl.classList.add("shake");
}

/** Pop the scored tiles: scale them away, then the caller re-renders. */
export function popTiles(boardEl, ids) {
  const wanted = new Set(ids);
  for (const cell of boardEl.children) {
    const tile = cell.querySelector(".tile");
    if (!tile) continue;
    // Match by the tile's letter order is unreliable; the caller re-renders
    // right after, so mark every selected tile as popping.
    if (tile.classList.contains("selected")) tile.classList.add("pop");
  }
  void wanted;
}

/** Fill the game-over screen with the final numbers. */
export function renderEndScreen(state) {
  const set = (id, text) => {
    const el = document.getElementById(id);
    if (el) el.textContent = text;
  };
  set("end-score", String(state.score));
  set("end-words", String(state.wordsFound.length));
  set("end-best", state.bestWord ? `${state.bestWord.word.toUpperCase()} (+${state.bestWord.points})` : "—");
  set("end-longest", state.bestWord ? `${state.bestWord.word.length} letters` : "—");
  const listEl = document.getElementById("end-words-list");
  if (listEl) {
    listEl.innerHTML = "";
    for (const entry of [...state.wordsFound].reverse()) {
      const li = document.createElement("li");
      const word = document.createElement("b");
      word.textContent = entry.word.toUpperCase();
      const pts = document.createElement("span");
      pts.textContent = `+${entry.points}`;
      li.append(word, pts);
      listEl.appendChild(li);
    }
    if (state.wordsFound.length === 0) {
      const li = document.createElement("li");
      li.className = "empty-note";
      li.textContent = "No words found this round.";
      listEl.appendChild(li);
    }
  }
}
