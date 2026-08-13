/**
 * puzzle.js
 * -----------------------------------------------------------------------
 * Dynamically slices a source image into an NxN grid of proportional
 * tiles (no cropping/stretching — the board always matches the image's
 * natural aspect ratio) and lets the player rearrange them by:
 *   - tap/click a piece, then tap/click another piece to swap (works on
 *     touch AND mouse — this is the primary, always-available control)
 *   - native HTML5 drag-and-drop as a bonus for desktop mouse users
 *
 * No permanent per-piece image files are ever created: pieces are plain
 * divs with a shared background-image and a computed background-position.
 * -----------------------------------------------------------------------
 */
class PuzzleGame {
  /**
   * @param {Object} opts
   * @param {string} opts.imageUrl
   * @param {number} opts.gridSize
   * @param {HTMLElement} opts.boardEl   - container the puzzle renders into
   * @param {HTMLElement} opts.wrapperEl - sizing reference (available space)
   * @param {Function} opts.onMove       - called with (moveCount) on each swap
   * @param {Function} opts.onComplete   - called with () when solved
   * @param {Function} opts.onError      - called with (message) on failure
   */
  constructor({ imageUrl, gridSize, boardEl, wrapperEl, onMove, onComplete, onError }) {
    this.imageUrl = imageUrl;
    this.gridSize = gridSize;
    this.boardEl = boardEl;
    this.wrapperEl = wrapperEl;
    this.onMove = onMove || (() => {});
    this.onComplete = onComplete || (() => {});
    this.onError = onError || (() => {});

    this.moveCount = 0;
    this.solved = false;
    this.selectedCell = null; // index of currently selected cell, for tap-to-swap
    this.pieceEls = [];       // DOM element per grid cell index (current order)
    this.positions = [];      // positions[cellIndex] = pieceId (home index) currently there

    this._boundResize = this._layout.bind(this);
  }

  async init() {
    try {
      this.img = await this._loadImage(this.imageUrl);
    } catch (err) {
      this.onError('Unable to load this puzzle image. Please check the image filename and try again.');
      return false;
    }

    const total = this.gridSize * this.gridSize;
    this.positions = Array.from({ length: total }, (_, i) => i);
    this._shuffle();

    this._buildDom();
    this._layout();
    window.addEventListener('resize', this._boundResize);
    return true;
  }

  destroy() {
    window.removeEventListener('resize', this._boundResize);
    this.boardEl.innerHTML = '';
  }

  restart() {
    const total = this.gridSize * this.gridSize;
    this.positions = Array.from({ length: total }, (_, i) => i);
    this._shuffle();
    this.moveCount = 0;
    this.solved = false;
    this.selectedCell = null;
    this._render();
  }

  showHint() {
    // Caller (app.js) owns the overlay element/timer; this just exposes
    // the full image URL so the overlay can display it.
    return this.imageUrl;
  }

  _loadImage(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error('image failed to load'));
      img.src = url;
    });
  }

  /** Fisher-Yates shuffle; re-rolls if it happens to land on the solved state. */
  _shuffle() {
    const total = this.positions.length;
    do {
      for (let i = total - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.positions[i], this.positions[j]] = [this.positions[j], this.positions[i]];
      }
    } while (total > 1 && this._isSolved());
  }

  _isSolved() {
    return this.positions.every((pieceId, cellIndex) => pieceId === cellIndex);
  }

  _buildDom() {
    this.boardEl.innerHTML = '';
    this.boardEl.style.gridTemplateColumns = `repeat(${this.gridSize}, 1fr)`;
    this.boardEl.style.gridTemplateRows = `repeat(${this.gridSize}, 1fr)`;

    this.pieceEls = [];
    for (let cell = 0; cell < this.positions.length; cell++) {
      const el = document.createElement('div');
      el.className = 'piece';
      el.setAttribute('draggable', 'true');
      el.setAttribute('role', 'button');
      el.setAttribute('tabindex', '0');

      el.addEventListener('click', () => this._handleSelect(cell));
      el.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this._handleSelect(cell);
        }
      });
      el.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', String(cell));
        el.classList.add('dragging');
      });
      el.addEventListener('dragend', () => el.classList.remove('dragging'));
      el.addEventListener('dragover', (e) => e.preventDefault());
      el.addEventListener('drop', (e) => {
        e.preventDefault();
        const fromCell = Number(e.dataTransfer.getData('text/plain'));
        this._swap(fromCell, cell);
      });

      this.boardEl.appendChild(el);
      this.pieceEls.push(el);
    }
  }

  /** Recomputes board pixel size to preserve the image's aspect ratio
   *  within the available space, then repositions every piece background. */
  _layout() {
    const availW = this.wrapperEl.clientWidth;
    const availH = this.wrapperEl.clientHeight;
    const ratio = this.img.naturalWidth / this.img.naturalHeight;

    let boardW = availW;
    let boardH = boardW / ratio;
    if (boardH > availH) {
      boardH = availH;
      boardW = boardH * ratio;
    }

    this.boardEl.style.width = `${Math.floor(boardW)}px`;
    this.boardEl.style.height = `${Math.floor(boardH)}px`;

    this.boardW = boardW;
    this.boardH = boardH;
    this._render();
  }

  _render() {
    const pieceW = this.boardW / this.gridSize;
    const pieceH = this.boardH / this.gridSize;

    this.positions.forEach((pieceId, cellIndex) => {
      const el = this.pieceEls[cellIndex];
      const homeRow = Math.floor(pieceId / this.gridSize);
      const homeCol = pieceId % this.gridSize;

      el.style.backgroundImage = `url("${this.imageUrl}")`;
      el.style.backgroundSize = `${this.boardW}px ${this.boardH}px`;
      el.style.backgroundPosition = `-${homeCol * pieceW}px -${homeRow * pieceH}px`;
      el.classList.toggle('selected', this.selectedCell === cellIndex);
      el.classList.toggle('correct', pieceId === cellIndex);
      el.dataset.cell = cellIndex;
    });
  }

  _handleSelect(cell) {
    if (this.solved) return;

    if (this.selectedCell === null) {
      this.selectedCell = cell;
      this._render();
      return;
    }
    if (this.selectedCell === cell) {
      this.selectedCell = null;
      this._render();
      return;
    }
    this._swap(this.selectedCell, cell);
    this.selectedCell = null;
  }

  _swap(cellA, cellB) {
    if (this.solved || cellA === cellB || cellA == null || cellB == null) return;
    if (Number.isNaN(cellA) || Number.isNaN(cellB)) return;

    [this.positions[cellA], this.positions[cellB]] = [this.positions[cellB], this.positions[cellA]];
    this.moveCount++;
    this.onMove(this.moveCount);
    this._render();

    if (this._isSolved()) {
      this.solved = true;
      this.onComplete();
    }
  }
}
