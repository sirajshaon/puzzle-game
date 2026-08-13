/**
 * storage.js
 * -----------------------------------------------------------------------
 * Handles all persistence. Progress is stored per-category and never
 * affects other categories. Shape:
 *
 * {
 *   "nature": { "completed": [1,2,3], "highestUnlocked": 4 },
 *   "travel": { "completed": [1],     "highestUnlocked": 2 }
 * }
 * -----------------------------------------------------------------------
 */
const ProgressStore = (() => {
  function loadAll() {
    try {
      const raw = localStorage.getItem(CONFIG.STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (err) {
      console.error('Progress data was corrupted, resetting.', err);
      return {};
    }
  }

  function saveAll(data) {
    try {
      localStorage.setItem(CONFIG.STORAGE_KEY, JSON.stringify(data));
    } catch (err) {
      console.error('Unable to save progress (storage may be full/disabled).', err);
    }
  }

  function getCategoryProgress(categoryId) {
    const all = loadAll();
    return all[categoryId] || { completed: [], highestUnlocked: 1 };
  }

  function isLevelUnlocked(categoryId, levelNumber) {
    if (levelNumber === 1) return true;
    const progress = getCategoryProgress(categoryId);
    return levelNumber <= progress.highestUnlocked;
  }

  function isLevelCompleted(categoryId, levelNumber) {
    const progress = getCategoryProgress(categoryId);
    return progress.completed.includes(levelNumber);
  }

  function markLevelComplete(categoryId, levelNumber, totalLevelsInCategory) {
    const all = loadAll();
    const progress = all[categoryId] || { completed: [], highestUnlocked: 1 };

    if (!progress.completed.includes(levelNumber)) {
      progress.completed.push(levelNumber);
      progress.completed.sort((a, b) => a - b);
    }

    const nextLevel = levelNumber + 1;
    if (nextLevel <= totalLevelsInCategory) {
      progress.highestUnlocked = Math.max(progress.highestUnlocked, nextLevel);
    } else {
      // Category fully completed — keep highestUnlocked at the last level.
      progress.highestUnlocked = Math.max(progress.highestUnlocked, totalLevelsInCategory);
    }

    all[categoryId] = progress;
    saveAll(all);
    return progress;
  }

  function isCategoryComplete(categoryId, totalLevelsInCategory) {
    const progress = getCategoryProgress(categoryId);
    return progress.completed.length >= totalLevelsInCategory;
  }

  function resetCategory(categoryId) {
    const all = loadAll();
    delete all[categoryId];
    saveAll(all);
  }

  function resetAll() {
    localStorage.removeItem(CONFIG.STORAGE_KEY);
    localStorage.removeItem(`${CONFIG.STORAGE_KEY}_last`);
  }

  // Tracks the most recent category/level opened, purely so the home
  // screen can offer a "continue playing" shortcut.
  function setLastPlayed(categoryId, levelNumber) {
    try {
      localStorage.setItem(`${CONFIG.STORAGE_KEY}_last`, JSON.stringify({ categoryId, levelNumber }));
    } catch (err) {
      console.error('Unable to save last-played state.', err);
    }
  }

  function getLastPlayed() {
    try {
      const raw = localStorage.getItem(`${CONFIG.STORAGE_KEY}_last`);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  return {
    getCategoryProgress,
    isLevelUnlocked,
    isLevelCompleted,
    markLevelComplete,
    isCategoryComplete,
    resetCategory,
    resetAll,
    setLastPlayed,
    getLastPlayed
  };
})();
