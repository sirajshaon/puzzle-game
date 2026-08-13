/**
 * ui.js
 * -----------------------------------------------------------------------
 * DOM rendering helpers. Contains no game rules — app.js decides what to
 * show, this module just builds the markup.
 * -----------------------------------------------------------------------
 */
const UI = (() => {
  function showScreen(id) {
    document.querySelectorAll('.screen').forEach((el) => el.classList.remove('active'));
    const target = document.getElementById(id);
    if (target) target.classList.add('active');
  }

  function toast(message, duration = 2600) {
    const el = document.getElementById('toast');
    el.textContent = message;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(() => el.classList.remove('show'), duration);
  }

  function formatTime(totalSeconds) {
    const m = Math.floor(totalSeconds / 60).toString().padStart(2, '0');
    const s = Math.floor(totalSeconds % 60).toString().padStart(2, '0');
    return `${m}:${s}`;
  }

  /**
   * Populates the hero's stat strip and "continue playing" card from real
   * progress data, then renders the category grid below it.
   */
  function renderHome(categories) {
    let solved = 0;
    let total = 0;
    categories.forEach((category) => {
      const catTotal = Levels.getTotalLevels(category);
      total += catTotal;
      solved += ProgressStore.getCategoryProgress(category.id).completed.length;
    });

    document.getElementById('stat-solved').textContent = solved;
    document.getElementById('stat-total').textContent = total;
    document.getElementById('stat-categories').textContent = categories.length;

    renderContinueCard(categories);
    renderCategories(document.getElementById('category-grid'), categories);
  }

  function renderContinueCard(categories) {
    const card = document.getElementById('continue-card');
    const last = ProgressStore.getLastPlayed();
    if (!last) { card.hidden = true; return; }

    const category = categories.find((c) => c.id === last.categoryId);
    if (!category) { card.hidden = true; return; }

    const total = Levels.getTotalLevels(category);
    const progress = ProgressStore.getCategoryProgress(category.id);
    if (progress.completed.length >= total) { card.hidden = true; return; } // fully done

    const resumeLevel = Math.min(progress.highestUnlocked, total);
    const displayNum = Levels.getDisplayNumberForSlot(category, resumeLevel);
    document.getElementById('continue-name').textContent = `${category.name} · Level ${displayNum}`;
    card.hidden = false;
    card.dataset.categoryId = category.id;
    card.dataset.level = String(resumeLevel);
  }

  function renderCategories(container, categories) {
    container.innerHTML = '';
    categories.forEach((category) => {
      const total = Levels.getTotalLevels(category);
      const progress = ProgressStore.getCategoryProgress(category.id);
      const completedCount = progress.completed.length;
      const pct = total > 0 ? Math.round((completedCount / total) * 100) : 0;

      const card = document.createElement('button');
      card.className = 'category-card';
      card.setAttribute('data-category-id', category.id);
      card.innerHTML = `
        <div class="category-thumb" style="background-image:url('${category.thumbnail}')"></div>
        <div class="category-info">
          <h3>${escapeHtml(category.name)}</h3>
          <p class="category-sub">${completedCount} / ${total} completed</p>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
        </div>
      `;
      container.appendChild(card);
    });
  }

  function renderLevels(container, category) {
    container.innerHTML = '';
    const entries = Levels.getLevelEntries(category);

    entries.forEach((entry) => {
      const levelNumber = entry.slot; // used for unlock/progress logic
      const unlocked = ProgressStore.isLevelUnlocked(category.id, levelNumber);
      const completed = ProgressStore.isLevelCompleted(category.id, levelNumber);
      const progress = ProgressStore.getCategoryProgress(category.id);
      const isCurrent = unlocked && !completed && levelNumber === progress.highestUnlocked;

      const btn = document.createElement('button');
      btn.className = 'level-btn';
      if (completed) btn.classList.add('completed');
      if (!unlocked) btn.classList.add('locked');
      if (isCurrent) btn.classList.add('current');
      btn.disabled = !unlocked;
      btn.setAttribute('data-level', String(levelNumber));

      const icon = completed ? '✓' : unlocked ? '' : '🔒';
      btn.innerHTML = `<span class="level-icon">${icon}</span><span class="level-num">${entry.num}</span>`;
      btn.setAttribute('aria-label', `Level ${entry.num}${completed ? ', completed' : unlocked ? ', unlocked' : ', locked'}`);
      container.appendChild(btn);
    });
  }

  function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
  }

  return { showScreen, toast, formatTime, renderCategories, renderLevels, renderHome };
})();
