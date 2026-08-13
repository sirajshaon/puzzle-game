/**
 * levels.js
 * -----------------------------------------------------------------------
 * Pure helper functions for turning a category's image list into levels.
 * A category with 5 images has exactly 5 levels — nothing here ever
 * invents "phantom" levels beyond the images that actually exist.
 * -----------------------------------------------------------------------
 */
const Levels = (() => {
  /** Returns the ordered list of level numbers that exist for a category. */
  function getLevelNumbers(category) {
    const count = Math.min(category.images.length, CONFIG.MAX_LEVELS);
    return Array.from({ length: count }, (_, i) => i + 1);
  }

  /** Returns the image path used by a given level number in a category. */
  function getImageForLevel(category, levelNumber) {
    return category.images[levelNumber - 1] || null;
  }

  function getTotalLevels(category) {
    return Math.min(category.images.length, CONFIG.MAX_LEVELS);
  }

  return { getLevelNumbers, getImageForLevel, getTotalLevels };
})();
