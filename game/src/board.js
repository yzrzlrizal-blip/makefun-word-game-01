// board.js — the well: a 7-column, 8-row grid, gravity, and word scoring.
// The board only knows tiles and columns. It never touches the DOM; render.js
// reads the board and paints it. Tiles stack from the bottom of each column.

import { isWord } from "./words.js";
import { LETTER_POINTS } from "./letters.js";

export const COLUMNS = 7;
export const ROWS = 8;

/** A fresh empty board: an array of 7 columns, each an array of tiles (bottom first). */
export function makeBoard() {
  return Array.from({ length: COLUMNS }, () => []);
}

/** How many tiles a column holds. */
export function columnHeight(board, col) {
  return board[col].length;
}

/** The tallest column: when it reaches ROWS the well is full and the game ends. */
export function tallestColumn(board) {
  return Math.max(...board.map((col) => col.length));
}

/** True when any column is full to the top row. */
export function isFull(board) {
  return tallestColumn(board) >= ROWS;
}

/**
 * Drop a tile into a column. It lands on top of the stack (the highest row
 * free in that column). Returns false when the column is already full.
 */
export function dropTile(board, col, tile) {
  if (col < 0 || col >= COLUMNS) return false;
  if (board[col].length >= ROWS) return false;
  board[col].push(tile);
  return true;
}

/** Find a tile by id: returns { col, row } or null. Rows count from the bottom (0). */
export function findTile(board, id) {
  for (let col = 0; col < COLUMNS; col++) {
    const row = board[col].findIndex((t) => t.id === id);
    if (row !== -1) return { col, row };
  }
  return null;
}

/**
 * Remove a set of tiles by id, then let everything above drop down.
 * Tiles in a column are stored bottom-first, so removing entries is gravity.
 */
export function clearTiles(board, ids) {
  const wanted = new Set(ids);
  for (let col = 0; col < COLUMNS; col++) {
    board[col] = board[col].filter((t) => !wanted.has(t.id));
  }
}

/** The letters of a selection, in the order the player picked them. */
export function selectionWord(board, selectedIds) {
  const letters = [];
  for (const id of selectedIds) {
    const spot = findTile(board, id);
    if (!spot) return null;
    letters.push(board[spot.col][spot.row].letter);
  }
  return letters.join("");
}

/** True when the selection spells a real dictionary word. */
export function selectionIsWord(board, selectedIds) {
  const word = selectionWord(board, selectedIds);
  return word !== null && isWord(word);
}

/** Length bonus: longer words pay more per letter. */
export function lengthBonus(length) {
  if (length >= 7) return 3;
  if (length >= 5) return 2;
  if (length === 4) return 1.5;
  return 1;
}

/**
 * Score a valid word. Base points are the tiles' letter values summed, times
 * the length bonus, times the combo multiplier; any golden tile in the word
 * doubles the whole word. Returns { word, base, bonus, golden, combo, total }.
 */
export function scoreWord(board, selectedIds, combo) {
  const word = selectionWord(board, selectedIds);
  let base = 0;
  let golden = false;
  for (const id of selectedIds) {
    const spot = findTile(board, id);
    const tile = board[spot.col][spot.row];
    base += LETTER_POINTS[tile.letter] ?? 1;
    if (tile.golden) golden = true;
  }
  const bonus = lengthBonus(word.length);
  let total = Math.round(base * bonus * combo);
  if (golden) total *= 2;
  return { word, base, bonus, golden, combo, total };
}

/** The best word found so far: the longest, ties broken by score. */
export function bestWordOf(found) {
  if (found.length === 0) return null;
  return found.reduce((best, entry) =>
    entry.word.length > best.word.length ||
    (entry.word.length === best.word.length && entry.points > best.points)
      ? entry
      : best);
}
