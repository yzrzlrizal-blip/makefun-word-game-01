// letters.js — letter point values, tile spawning, and the seeded RNG.
// Letterfall tiles carry one letter each. Common letters are worth 1 point,
// rare letters are worth more, so spelling with a Q or a Z pays off.

/** Point value of each letter, Scrabble-style but tuned for a falling-tile game. */
export const LETTER_POINTS = {
  A: 1, E: 1, I: 1, O: 1, U: 1, L: 1, N: 1, S: 1, T: 1, R: 1,
  D: 2, G: 2,
  B: 3, C: 3, M: 3, P: 3,
  F: 4, H: 4, V: 4, W: 4, Y: 4,
  K: 5,
  J: 8, X: 8,
  Q: 10, Z: 10,
};

/** How often each letter shows up when a tile falls, as weights (higher = more common). */
const LETTER_WEIGHTS = {
  A: 9, B: 2, C: 2, D: 4, E: 12, F: 2, G: 3, H: 2, I: 9, J: 1,
  K: 1, L: 4, M: 2, N: 6, O: 8, P: 2, Q: 1, R: 6, S: 4, T: 6,
  U: 4, V: 2, W: 2, X: 1, Y: 2, Z: 1,
};

const LETTER_POOL = Object.keys(LETTER_WEIGHTS);
const TOTAL_WEIGHT = LETTER_POOL.reduce((sum, letter) => sum + LETTER_WEIGHTS[letter], 0);

/** A tiny deterministic RNG (mulberry32) so demo shots and replays are reproducible. */
export function makeRng(seed) {
  let state = (seed >>> 0) || 1;
  return function next() {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Pick one letter from the weighted pool using the given RNG. */
export function drawLetter(rng) {
  let roll = rng() * TOTAL_WEIGHT;
  for (const letter of LETTER_POOL) {
    roll -= LETTER_WEIGHTS[letter];
    if (roll <= 0) return letter;
  }
  return "E";
}

/** A falling tile: a letter, its point value, and whether it is golden. */
export function makeTile(rng, goldenChance = 0.08) {
  const letter = drawLetter(rng);
  const golden = rng() < goldenChance;
  return {
    id: `${Date.now().toString(36)}-${Math.floor(rng() * 1e9).toString(36)}`,
    letter,
    points: LETTER_POINTS[letter] ?? 1,
    golden,
  };
}

/** A random column index 0..6 using the given RNG. */
export function drawColumn(rng, columns = 7) {
  return Math.floor(rng() * columns);
}
