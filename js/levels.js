/**
 * levels.js
 * -----------------------------------------------------------------------
 * Turns a category's image list into levels. Level identity is derived
 * from the NUMBER IN EACH FILENAME (e.g. "06.jpg" -> 6), not from its
 * position in the categories.json array. Images are sorted ascending by
 * that number, and levels unlock sequentially through that sorted order
 * — so a category can freely skip numbers (01, 04, 06 ...) without
 * needing every level 1-10 to exist, and a single image named e.g.
 * "06.jpg" is still the first/only unlocked level, but keeps the harder
 * difficulty implied by "6".
 * -----------------------------------------------------------------------
 */
const Levels = (() => {
  /** Pulls the first run of digits out of a filename, e.g. "06.jpg" -> 6. */
  function parseLevelNumber(path, fallback) {
    const filename = path.split('/').pop() || '';
    const match = filename.match(/(\d+)/);
    return match ? parseInt(match[1], 10) : fallback;
  }

  /**
   * Returns level entries sorted by their filename number, each tagged
   * with a 1-based sequential "slot" (used everywhere for unlocking /
   * progress, since unlock order must always be gap-free and sequential
   * even if the filename numbers themselves have gaps).
   */
  function getLevelEntries(category) {
    const count = Math.min(category.images.length, CONFIG.MAX_LEVELS);
    const entries = category.images.slice(0, count).map((path, i) => ({
      image: path,
      num: parseLevelNumber(path, i + 1)
    }));
    entries.sort((a, b) => a.num - b.num);
    entries.forEach((entry, i) => { entry.slot = i + 1; });
    return entries;
  }

  function getEntryForSlot(category, slot) {
    return getLevelEntries(category).find((e) => e.slot === slot) || null;
  }

  /** The sequential unlock slots that exist for a category, e.g. [1,2,3]. */
  function getLevelNumbers(category) {
    return getLevelEntries(category).map((e) => e.slot);
  }

  /** Image path for a given unlock slot. */
  function getImageForLevel(category, slot) {
    const entry = getEntryForSlot(category, slot);
    return entry ? entry.image : null;
  }

  /** The number to actually show on the level button (from the filename). */
  function getDisplayNumberForSlot(category, slot) {
    const entry = getEntryForSlot(category, slot);
    return entry ? entry.num : slot;
  }

  /** Grid difficulty for a slot, based on its filename number. */
  function getGridSizeForSlot(category, slot) {
    const entry = getEntryForSlot(category, slot);
    const num = entry ? entry.num : slot;
    return getGridSizeForLevel(num);
  }

  function getTotalLevels(category) {
    return Math.min(category.images.length, CONFIG.MAX_LEVELS);
  }

  return {
    getLevelEntries,
    getLevelNumbers,
    getImageForLevel,
    getDisplayNumberForSlot,
    getGridSizeForSlot,
    getTotalLevels
  };
})();
