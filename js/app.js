/**
 * app.js
 * -----------------------------------------------------------------------
 * Application state machine: Categories -> Levels -> Puzzle -> Completion.
 * Loads data/categories.json once at startup; everything else reacts to
 * that data plus ProgressStore.
 * -----------------------------------------------------------------------
 */
(function () {
  const state = {
    categories: [],
    currentCategory: null,
    currentLevel: null,
    game: null,
    timerInterval: null,
    elapsedSeconds: 0,
    hintUsed: false
  };

  const els = {
    categoryGrid: document.getElementById('category-grid'),
    levelGrid: document.getElementById('level-grid'),
    levelScreenTitle: document.getElementById('level-screen-title'),
    boardWrapper: document.getElementById('puzzle-board-wrapper'),
    board: document.getElementById('puzzle-board'),
    hintOverlay: document.getElementById('hint-overlay'),
    hudTimer: document.getElementById('hud-timer'),
    hudMoves: document.getElementById('hud-moves'),
    completionTitle: document.getElementById('completion-title'),
    completionStats: document.getElementById('completion-stats'),
    revealImage: document.getElementById('reveal-image')
  };

  async function init() {
    // Register the service worker immediately, independent of whether the
    // puzzle data below loads successfully — a broken/missing
    // categories.json should never prevent PWA install/offline support.
    registerServiceWorker();

    try {
      const res = await fetch(CONFIG.DATA_URL);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      if (!data || !Array.isArray(data.categories)) throw new Error('Malformed categories.json');
      state.categories = data.categories;
    } catch (err) {
      console.error(err);
      UI.toast('Could not load puzzle categories. Check data/categories.json.');
      return;
    }

    UI.renderHome(state.categories);
    bindNav();
  }

  // ---------------------------------------------------------------------
  // Navigation
  // ---------------------------------------------------------------------
  function bindNav() {
    els.categoryGrid.addEventListener('click', (e) => {
      const card = e.target.closest('.category-card');
      if (!card) return;
      openCategory(card.getAttribute('data-category-id'));
    });

    document.getElementById('btn-back-to-categories').addEventListener('click', () => {
      UI.renderHome(state.categories); // refresh stats/progress
      UI.showScreen('screen-categories');
    });

    document.getElementById('continue-card').addEventListener('click', (e) => {
      const card = e.currentTarget;
      const categoryId = card.dataset.categoryId;
      const level = Number(card.dataset.level);
      const category = state.categories.find((c) => c.id === categoryId);
      if (!category) return;
      state.currentCategory = category;
      openLevel(level);
    });

    els.levelGrid.addEventListener('click', (e) => {
      const btn = e.target.closest('.level-btn');
      if (!btn || btn.disabled) return;
      openLevel(Number(btn.getAttribute('data-level')));
    });

    document.getElementById('btn-back-to-levels').addEventListener('click', () => {
      teardownGame();
      UI.showScreen('screen-levels');
    });

    document.getElementById('btn-restart').addEventListener('click', () => {
      if (!state.game) return;
      state.game.restart();
      resetTimer();
      startTimer();
      state.hintUsed = false;
      updateHud();
    });

    document.getElementById('btn-hint').addEventListener('click', showHint);

    document.getElementById('btn-image-next').addEventListener('click', showCompletionScreen);

    document.getElementById('btn-replay').addEventListener('click', () => {
      openLevel(state.currentLevel);
    });

    document.getElementById('btn-next-level').addEventListener('click', () => {
      openLevel(state.currentLevel + 1);
    });

    document.getElementById('btn-to-levels').addEventListener('click', () => {
      teardownGame();
      renderLevelScreen();
      UI.showScreen('screen-levels');
    });

    document.getElementById('btn-cc-categories').addEventListener('click', () => {
      UI.renderHome(state.categories);
      UI.showScreen('screen-categories');
    });
  }

  function openCategory(categoryId) {
    const category = state.categories.find((c) => c.id === categoryId);
    if (!category) return;
    state.currentCategory = category;
    renderLevelScreen();
    UI.showScreen('screen-levels');
  }

  function renderLevelScreen() {
    els.levelScreenTitle.textContent = state.currentCategory.name;
    UI.renderLevels(els.levelGrid, state.currentCategory);
  }

  async function openLevel(levelNumber) {
    const category = state.currentCategory;
    const totalLevels = Levels.getTotalLevels(category);
    if (levelNumber < 1 || levelNumber > totalLevels) return;
    if (!ProgressStore.isLevelUnlocked(category.id, levelNumber)) {
      UI.toast('Complete the previous level to unlock this one.');
      return;
    }

    state.currentLevel = levelNumber;
    state.hintUsed = false;
    ProgressStore.setLastPlayed(category.id, levelNumber);
    UI.showScreen('screen-puzzle');

    teardownGame();
    const imageUrl = Levels.getImageForLevel(category, levelNumber);
    const gridSize = Levels.getGridSizeForSlot(category, levelNumber);

    state.game = new PuzzleGame({
      imageUrl,
      gridSize,
      boardEl: els.board,
      wrapperEl: els.boardWrapper,
      onMove: updateHud,
      onComplete: handleComplete,
      onError: (msg) => {
        UI.toast(msg);
        UI.showScreen('screen-levels');
      }
    });

    const ok = await state.game.init();
    if (!ok) return;

    resetTimer();
    startTimer();
    updateHud();
  }

  function teardownGame() {
    stopTimer();
    if (state.game) {
      state.game.destroy();
      state.game = null;
    }
    els.hintOverlay.hidden = true;
  }

  // ---------------------------------------------------------------------
  // Timer / HUD
  // ---------------------------------------------------------------------
  function startTimer() {
    stopTimer();
    state.timerInterval = setInterval(() => {
      state.elapsedSeconds++;
      els.hudTimer.textContent = UI.formatTime(state.elapsedSeconds);
    }, 1000);
  }

  function stopTimer() {
    clearInterval(state.timerInterval);
    state.timerInterval = null;
  }

  function resetTimer() {
    state.elapsedSeconds = 0;
    els.hudTimer.textContent = UI.formatTime(0);
  }

  function updateHud() {
    const moves = state.game ? state.game.moveCount : 0;
    els.hudMoves.textContent = `Moves: ${moves}`;
  }

  // ---------------------------------------------------------------------
  // Hint
  // ---------------------------------------------------------------------
  function showHint() {
    if (!state.game || state.game.solved) return;
    const url = state.game.showHint();
    els.hintOverlay.style.backgroundImage = `url("${url}")`;
    els.hintOverlay.hidden = false;
    state.hintUsed = true;
    UI.toast(`Hint used (-${CONFIG.SCORING.HINT_PENALTY} points)`);
    setTimeout(() => { els.hintOverlay.hidden = true; }, CONFIG.HINT_DURATION_MS);
  }

  // ---------------------------------------------------------------------
  // Completion
  // ---------------------------------------------------------------------
  function computeScore(timeSeconds, moves, hintUsed) {
    const s = CONFIG.SCORING;
    let score = s.BASE_SCORE
      - timeSeconds * s.TIME_PENALTY_PER_SECOND
      - moves * s.MOVE_PENALTY_PER_MOVE
      - (hintUsed ? s.HINT_PENALTY : 0);
    return Math.max(s.MIN_SCORE, Math.round(score));
  }

  function handleComplete() {
    stopTimer();
    const category = state.currentCategory;
    const levelNumber = state.currentLevel;
    const totalLevels = Levels.getTotalLevels(category);
    const moves = state.game.moveCount;
    const time = state.elapsedSeconds;
    const score = computeScore(time, moves, state.hintUsed);

    ProgressStore.markLevelComplete(category.id, levelNumber, totalLevels);

    // Stash the results so the stats screen can use them once the player
    // taps "Next" on the image reveal.
    state.pendingResult = { time, moves, score, totalLevels, levelNumber };

    const imageUrl = Levels.getImageForLevel(category, levelNumber);
    els.revealImage.style.backgroundImage = `url("${imageUrl}")`;
    UI.showScreen('screen-image-reveal');
  }

  function showCompletionScreen() {
    const { time, moves, score, totalLevels, levelNumber } = state.pendingResult;

    els.completionTitle.textContent = '🎉 Solved!';
    els.completionStats.innerHTML =
      `Time: <strong>${UI.formatTime(time)}</strong> &nbsp;·&nbsp; ` +
      `Moves: <strong>${moves}</strong> &nbsp;·&nbsp; ` +
      `Score: <strong>${score}</strong>`;

    const nextBtn = document.getElementById('btn-next-level');
    const hasNext = levelNumber < totalLevels;
    nextBtn.style.display = hasNext ? 'inline-block' : 'none';

    if (!hasNext) {
      UI.showScreen('screen-category-complete');
    } else {
      UI.showScreen('screen-completion');
    }
  }

  // ---------------------------------------------------------------------
  // PWA
  // ---------------------------------------------------------------------
  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    // Relative path + relative scope so this works under a GitHub Pages
    // subpath like https://username.github.io/repo-name/
    navigator.serviceWorker.register('service-worker.js').catch((err) => {
      console.warn('Service worker registration failed:', err);
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
