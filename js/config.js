/**
 * config.js
 * -----------------------------------------------------------------------
 * Central place to tune game behavior. Nothing category- or image-specific
 * lives here — that all comes from data/categories.json.
 * -----------------------------------------------------------------------
 */
const CONFIG = {
  // Maximum number of levels a category can ever have.
  MAX_LEVELS: 10,

  // Grid size (NxN) per level number. Index 0 = Level 1.
  // Change these numbers to make the game easier/harder.
  DIFFICULTY_GRID: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],

  // Scoring formula inputs. Keep this simple and easy to retune.
  SCORING: {
    BASE_SCORE: 1000,
    TIME_PENALTY_PER_SECOND: 2,
    MOVE_PENALTY_PER_MOVE: 3,
    HINT_PENALTY: 75,
    MIN_SCORE: 50
  },

  // How long (ms) the hint overlay stays visible.
  HINT_DURATION_MS: 2500,

  // localStorage key used to persist progress.
  STORAGE_KEY: 'puzzleQuest_progress_v1',

  // Where category/level data is loaded from.
  DATA_URL: 'data/categories.json',

  // Supported image extensions (first match wins if you list several).
  SUPPORTED_EXTENSIONS: ['.webp', '.jpg', '.jpeg', '.png']
};

/** Returns the NxN grid size for a given 1-based level number. */
function getGridSizeForLevel(levelNumber) {
  const idx = Math.min(levelNumber, CONFIG.DIFFICULTY_GRID.length) - 1;
  return CONFIG.DIFFICULTY_GRID[Math.max(0, idx)];
}
