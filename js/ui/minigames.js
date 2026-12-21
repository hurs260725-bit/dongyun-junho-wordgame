(function (root) {
  'use strict';

  /**
   * Pure helper: Count completed Bingo lines (rows, cols, 2 diagonals) on an N x N boolean grid.
   */
  function countBingoLines(markedGrid, size) {
    const n = size || Math.round(Math.sqrt(markedGrid.length));
    const lines = [];

    // Rows
    for (let r = 0; r < n; r++) {
      const idxs = [];
      let ok = true;
      for (let c = 0; c < n; c++) {
        const idx = r * n + c;
        idxs.push(idx);
        if (!markedGrid[idx]) ok = false;
      }
      if (ok) lines.push({ type: 'row', index: r, cells: idxs });
    }

    // Cols
    for (let c = 0; c < n; c++) {
      const idxs = [];
      let ok = true;
      for (let r = 0; r < n; r++) {
        const idx = r * n + c;
        idxs.push(idx);
        if (!markedGrid[idx]) ok = false;
      }
      if (ok) lines.push({ type: 'col', index: c, cells: idxs });
    }

    // Main diagonal
    const diag1 = [];
    let d1Ok = true;
    for (let i = 0; i < n; i++) {
      const idx = i * n + i;
      diag1.push(idx);
      if (!markedGrid[idx]) d1Ok = false;
    }
    if (d1Ok) lines.push({ type: 'diag1', index: 0, cells: diag1 });

    // Anti diagonal
    const diag2 = [];
    let d2Ok = true;
    for (let i = 0; i < n; i++) {
      const idx = i * n + (n - 1 - i);
      diag2.push(idx);
      if (!markedGrid[idx]) d2Ok = false;
    }
    if (d2Ok) lines.push({ type: 'diag2', index: 1, cells: diag2 });

    return lines;
  }

  /**
   * Pure helper: Scramble letters of a word (guarantees order differs from original when length > 1)
   */
  function scrambleWordLetters(word, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const letters = String(word || '')
      .replace(/[^a-zA-Z]/g, '')
      .toLowerCase()
      .split('');
    if (letters.length <= 1) return letters;

    let arr = [...letters];
    for (let attempt = 0; attempt < 8; attempt++) {
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        const t = arr[i];
        arr[i] = arr[j];
        arr[j] = t;
      }
      if (arr.join('') !== letters.join('')) break;
    }
    return arr;
  }

  /**
   * Pure helper: Generate an N x N Word Search grid placing clean single-word English words
   * horizontally (right), vertically (down), or diagonally (down-right).
   */
  function generateWordSearchGrid(candidateWords, gridSize, maxWords, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const size = gridSize || 11;
    const targetCount = maxWords || 6;

    const cleanCandidates = (candidateWords || [])
      .filter((w) => /^[a-zA-Z]{3,10}$/.test(String(w.word || '').trim()))
      .slice();

    // Shuffle candidates
    for (let i = cleanCandidates.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = cleanCandidates[i];
      cleanCandidates[i] = cleanCandidates[j];
      cleanCandidates[j] = t;
    }

    const grid = Array.from({ length: size }, () => new Array(size).fill(''));
    const placed = [];
    const dirs = [
      [0, 1],  // right
      [1, 0],  // down
      [1, 1]   // down-right
    ];

    for (const wObj of cleanCandidates) {
      if (placed.length >= targetCount) break;
      const letters = wObj.word.toUpperCase();
      if (letters.length > size) continue;

      let okPlaced = false;
      for (let tries = 0; tries < 80 && !okPlaced; tries++) {
        const [dr, dc] = dirs[Math.floor(rand() * dirs.length)];
        const maxR = dr === 1 ? size - letters.length : size - 1;
        const maxC = dc === 1 ? size - letters.length : size - 1;
        if (maxR < 0 || maxC < 0) continue;
        const r0 = Math.floor(rand() * (maxR + 1));
        const c0 = Math.floor(rand() * (maxC + 1));

        let fits = true;
        const coords = [];
        for (let k = 0; k < letters.length; k++) {
          const r = r0 + dr * k;
          const c = c0 + dc * k;
          const cell = grid[r][c];
          if (cell !== '' && cell !== letters[k]) {
            fits = false;
            break;
          }
          coords.push({ r, c });
        }

        if (fits) {
          coords.forEach(({ r, c }, idx) => {
            grid[r][c] = letters[idx];
          });
          placed.push({
            wordObj: wObj,
            upper: letters,
            coords,
            found: false
          });
          okPlaced = true;
        }
      }
    }

    const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    for (let r = 0; r < size; r++) {
      for (let c = 0; c < size; c++) {
        if (!grid[r][c]) {
          grid[r][c] = alphabet[Math.floor(rand() * alphabet.length)];
        }
      }
    }

    return { size, grid, placed };
  }

  const CIRCLED_NUMS = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫'];
  function formatClueNumber(num) {
    return CIRCLED_NUMS[num - 1] || String(num);
  }

  /**
   * Pure helper: Generate an interlocking Across/Down English Crossword Puzzle
   * (Image-2 style: intersecting white letter boxes on sky-blue canvas with circled clue numbers
   * and first+last hint letters pre-filled).
   */
  function generateCrosswordPuzzle(candidateWords, maxWords, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const targetCount = maxWords || 8;
    const BOARD = 23;

    const clean = (candidateWords || [])
      .filter((w) => /^[a-zA-Z]{3,11}$/.test(String(w.word || '').trim()))
      .slice();

    if (clean.length === 0) {
      return { rows: 0, cols: 0, grid: [], words: [] };
    }

    // Shuffle with slight preference for medium-length words (4..8) to maximize intersections
    for (let i = clean.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = clean[i];
      clean[i] = clean[j];
      clean[j] = t;
    }
    clean.sort((a, b) => {
      const score = (len) => (len >= 4 && len <= 8 ? 0 : 1);
      return score(a.word.length) - score(b.word.length);
    });

    const board = Array.from({ length: BOARD }, () => new Array(BOARD).fill(null));
    const placedRaw = [];

    const canPlace = (letters, r0, c0, dir) => {
      const dr = dir === 'down' ? 1 : 0;
      const dc = dir === 'across' ? 1 : 0;
      const len = letters.length;

      const endR = r0 + dr * (len - 1);
      const endC = c0 + dc * (len - 1);
      if (r0 < 1 || c0 < 1 || endR >= BOARD - 1 || endC >= BOARD - 1) return null;

      // Cell before start and after end must be empty
      if (board[r0 - dr][c0 - dc] !== null) return null;
      if (board[endR + dr][endC + dc] !== null) return null;

      let crossings = 0;
      for (let k = 0; k < len; k++) {
        const r = r0 + dr * k;
        const c = c0 + dc * k;
        const existing = board[r][c];
        if (existing !== null) {
          if (existing.ch !== letters[k]) return null;
          // Do not overlap with same direction
          if (existing.dirs.has(dir)) return null;
          crossings += 1;
        } else {
          // Perpendicular neighbors must be empty so words don't fuse side-by-side
          if (dir === 'across') {
            if (board[r - 1][c] !== null || board[r + 1][c] !== null) return null;
          } else {
            if (board[r][c - 1] !== null || board[r][c + 1] !== null) return null;
          }
        }
      }
      return { crossings };
    };

    const commitPlace = (wordObj, letters, r0, c0, dir) => {
      const dr = dir === 'down' ? 1 : 0;
      const dc = dir === 'across' ? 1 : 0;
      const coords = [];
      for (let k = 0; k < letters.length; k++) {
        const r = r0 + dr * k;
        const c = c0 + dc * k;
        if (!board[r][c]) {
          board[r][c] = { ch: letters[k], dirs: new Set([dir]) };
        } else {
          board[r][c].dirs.add(dir);
        }
        coords.push({ r, c });
      }
      placedRaw.push({ wordObj, lower: letters, r0, c0, dir, coords });
    };

    // Place first word horizontally near center
    const first = clean[0];
    const firstLetters = first.word.toLowerCase();
    const startC = Math.max(1, Math.floor((BOARD - firstLetters.length) / 2));
    commitPlace(first, firstLetters, Math.floor(BOARD / 2), startC, 'across');

    const usedIds = new Set([first.id]);

    // Multi-pass greedy crossing placement
    for (let pass = 0; pass < 3 && placedRaw.length < targetCount; pass++) {
      for (const wObj of clean) {
        if (placedRaw.length >= targetCount) break;
        if (usedIds.has(wObj.id)) continue;
        const letters = wObj.word.toLowerCase();

        let best = null;
        for (const existing of placedRaw) {
          const tryDir = existing.dir === 'across' ? 'down' : 'across';
          for (let ei = 0; ei < existing.lower.length; ei++) {
            for (let wi = 0; wi < letters.length; wi++) {
              if (existing.lower[ei] !== letters[wi]) continue;
              const crossCoord = existing.coords[ei];
              const r0 = tryDir === 'down' ? crossCoord.r - wi : crossCoord.r;
              const c0 = tryDir === 'across' ? crossCoord.c - wi : crossCoord.c;
              const check = canPlace(letters, r0, c0, tryDir);
              if (check && check.crossings > 0) {
                const centerDist = Math.abs(r0 - BOARD / 2) + Math.abs(c0 - BOARD / 2);
                const score = check.crossings * 20 - centerDist;
                if (!best || score > best.score) {
                  best = { r0, c0, dir: tryDir, score };
                }
              }
            }
          }
        }

        if (best) {
          commitPlace(wObj, letters, best.r0, best.c0, best.dir);
          usedIds.add(wObj.id);
        }
      }
    }

    // Trim bounding box
    let minR = BOARD;
    let maxR = 0;
    let minC = BOARD;
    let maxC = 0;
    for (const item of placedRaw) {
      for (const { r, c } of item.coords) {
        if (r < minR) minR = r;
        if (r > maxR) maxR = r;
        if (c < minC) minC = c;
        if (c > maxC) maxC = c;
      }
    }

    const rows = maxR - minR + 1;
    const cols = maxC - minC + 1;

    // Sort words in reading order (top-to-bottom, left-to-right) and assign clue numbers
    const words = placedRaw
      .map((item) => ({
        wordObj: item.wordObj,
        lower: item.lower,
        dir: item.dir,
        r0: item.r0 - minR,
        c0: item.c0 - minC,
        coords: item.coords.map(({ r, c }) => ({ r: r - minR, c: c - minC })),
        solved: false,
        checkedWrong: false,
        hintedIndices: new Set(),
        clueNum: 0
      }))
      .sort((a, b) => (a.r0 - b.r0) || (a.c0 - b.c0) || (a.dir === 'across' ? -1 : 1));

    const startCellNum = new Map();
    let nextClueNum = 1;
    for (const w of words) {
      const key = `${w.r0},${w.c0}`;
      if (!startCellNum.has(key)) {
        startCellNum.set(key, nextClueNum++);
      }
      w.clueNum = startCellNum.get(key);
    }

    // Build cell matrix with first & last letter pre-filled (matching reference image!)
    const grid = Array.from({ length: rows }, () => new Array(cols).fill(null));
    for (let wi = 0; wi < words.length; wi++) {
      const w = words[wi];
      w.coords.forEach(({ r, c }, idx) => {
        if (!grid[r][c]) {
          grid[r][c] = {
            r,
            c,
            answer: w.lower[idx],
            prefilled: false,
            userChar: '',
            hinted: false,
            clueNum: null,
            wordIndices: []
          };
        }
        grid[r][c].wordIndices.push(wi);
        if (idx === 0 && grid[r][c].clueNum === null) {
          grid[r][c].clueNum = w.clueNum;
        }
        // Pre-fill first and last letter of each word (like Image 2)
        if (idx === 0 || idx === w.lower.length - 1) {
          grid[r][c].prefilled = true;
          grid[r][c].userChar = w.lower[idx];
        }
      });
    }

    return { rows, cols, grid, words };
  }

  function renderGuidedStepperBar(guided) {
    if (!guided || !Array.isArray(guided.steps)) return '';
    const { escHtml } = root.WordRecall.UI;
    const total = guided.steps.length;
    const idx = guided.currentIndex || 0;
    const remain = Math.max(0, total - idx - 1);
    return `
      <div class="guided-stepper-bar">
        <div class="guided-stepper-head">
          <span class="guided-lock-badge">🔒 오늘의 공부 끝까지 완주 코스 (${idx + 1} / ${total}단계)</span>
          <span class="guided-remain-text">남은 단계: ${remain}개 · 끝까지 완료 시 +50 코인</span>
        </div>
        <div class="guided-pills">
          ${guided.steps.map((s, i) => `
            <span class="g-pill ${i < idx ? 'done' : (i === idx ? 'active' : '')}">${i < idx ? '✓ ' : `${i + 1}. `}${escHtml(s.shortLabel)}</span>
          `).join('')}
        </div>
      </div>
    `;
  }

  // =========================================================================
  // 1. Word Bingo Game Controller (3x3 / 4x4 Interactive Vocabulary Bingo)
  // =========================================================================
  class WordBingoSession {
    constructor(app, config) {
      this.app = app;
      this.guided = (config && config.guided) || null;
      this.customTitle = (config && config.title) || null;
      this.size = (config && config.size) || (this.guided ? 3 : 4); // 3 or 4
      this.targetLines = (config && config.targetLines) || (this.guided ? 1 : (this.size === 3 ? 2 : 3));
      this.onFinish = (config && config.onFinish) || (() => {});
      this.autoAdvanceTimer = null;
      this.autoAdvanceCountdown = 0;

      const SRS = root.WordRecall.SRS;
      const Daily = root.WordRecall.Daily;
      const rawWords = (config && config.words) || app.getActiveWords();
      const progMap = (config && config.progressMap) || app.getActiveProgressMap();
      // V5-01: Always enforce shared minigame pool (learned/graduated only; never undiagnosed or unstudied stage 0)
      this.wordsPool = Daily
        ? Daily.buildMinigamePool(rawWords, progMap)
        : rawWords;

      const needed = this.size * this.size;
      const shuffled = SRS.shuffle(this.wordsPool);
      if (shuffled.length < needed) {
        this.size = 3;
        this.targetLines = this.guided ? 1 : 2;
      }
      this.boardWords = shuffled.slice(0, this.size * this.size);
      this.marked = new Array(this.boardWords.length).fill(false);
      this.callQueue = SRS.shuffle(this.boardWords);
      this.callIndex = 0;
      this.completedLines = [];
      this.won = false;
      this.summaryShown = this.boardWords.length < 9;
      this.winBonusResult = null;

      this.correctCount = 0;
      this.wrongCount = 0;
      this.xpTotal = 0;
      this.coinsTotal = 0;
      this.historyLog = [];
      this.wrongFlashIdx = null;
      this.lastFeedback = null;
    }

    clearAutoAdvance() {
      if (this.autoAdvanceTimer) {
        clearInterval(this.autoAdvanceTimer);
        this.autoAdvanceTimer = null;
      }
    }

    scheduleGuidedAdvance() {
      if (!this.guided || this.autoAdvanceTimer) return;
      this.autoAdvanceCountdown = 3;
      this.autoAdvanceTimer = setInterval(() => {
        this.autoAdvanceCountdown -= 1;
        const el = this.container?.querySelector('#mg-auto-adv-sec');
        if (el) el.textContent = String(Math.max(0, this.autoAdvanceCountdown));
        if (this.autoAdvanceCountdown <= 0) {
          this.clearAutoAdvance();
          this.onFinish({ completed: true, activityId: 'bingo' });
        }
      }, 1000);
    }

    destroy() {
      this.clearAutoAdvance();
      root.WordRecall.Speech.stopSpeaking();
    }

    handleKeydown(e) {
      if (e.key === 'r' || e.key === 'R') {
        const cur = this.getCurrentWord();
        if (cur) root.WordRecall.Speech.speak(cur.word, this.app.state.settings.ttsRate);
      }
    }

    getCurrentWord() {
      while (this.callIndex < this.callQueue.length) {
        const w = this.callQueue[this.callIndex];
        const boardIdx = this.boardWords.findIndex((b) => b.id === w.id);
        if (boardIdx >= 0 && !this.marked[boardIdx]) return w;
        this.callIndex += 1;
      }
      return null;
    }

    start(container) {
      this.container = container;
      if (this.boardWords.length < 9) {
        this.summaryShown = true;
        container.innerHTML = `
          <div class="empty-state-card">
            <h3>🔒 영어 단어 빙고 잠금 안내</h3>
            <p>학습한 단어(진단 완료·복습 진행·졸업 단어)가 <strong>최소 9개 이상</strong>일 때 빙고 게임이 열립니다.<br/>현재 학습 완료 단어: <strong>${this.wordsPool.length} / 9개</strong> (미진단·미학습 단어는 출제되지 않습니다.)</p>
            <div class="inline-actions" style="justify-content:center; margin-top:16px;">
              <button type="button" class="btn btn-primary" id="btn-bingo-go-home">오늘 할 일로 이동</button>
              <button type="button" class="btn btn-secondary" id="btn-bingo-back">돌아가기</button>
            </div>
          </div>
        `;
        container.querySelector('#btn-bingo-go-home')?.addEventListener('click', () => this.app.navigate('dashboard'));
        container.querySelector('#btn-bingo-back')?.addEventListener('click', () => this.onFinish());
        return;
      }
      this.summaryShown = false;
      this.render();
    }

    clickCell(cellIdx) {
      if (this.won || this.marked[cellIdx]) return;
      const target = this.getCurrentWord();
      if (!target) return;

      const clickedWord = this.boardWords[cellIdx];
      // Always speak the clicked English word on Bingo board!
      if (clickedWord && clickedWord.word) {
        root.WordRecall.Speech.speak(clickedWord.word, this.app.state.settings.ttsRate);
      }
      const isCorrect = clickedWord.id === target.id;
      // V5-01 / V5-03: Record under dedicated 'bingo' mode (early-practice words stay free practice via SRS)
      const outcome = this.app.recordWordAnswer(target, isCorrect, 'bingo', false);

      if (isCorrect) {
        this.marked[cellIdx] = true;
        this.correctCount += 1;
        this.xpTotal += outcome.reward.xpGained;
        this.coinsTotal += outcome.reward.coinsGained;
        this.wrongFlashIdx = null;

        const prevLines = this.completedLines.length;
        this.completedLines = countBingoLines(this.marked, this.size);
        const newLinesCount = this.completedLines.length - prevLines;

        if (newLinesCount > 0) {
          if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(18);
          root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
          root.WordRecall.UI.showToast(`🎉 BINGO! ${this.completedLines.length}줄 완성!`, 'gold');
        } else {
          root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, outcome.reward.combo);
        }

        const isEarly = Boolean(outcome.reviewResult && outcome.reviewResult.isEarlyPractice);
        this.historyLog.unshift({
          num: this.historyLog.length + 1,
          word: target.word,
          meaning: isEarly ? `${target.meaning} (자유 연습)` : target.meaning,
          isCorrect: true,
          xpGained: outcome.reward.xpGained
        });
        this.lastFeedback = {
          ok: true,
          text: isEarly
            ? `정답! ${target.word} — ${target.meaning} (예약 전 자유 연습 · 단계/XP 유지)`
            : `정답! ${target.word} — ${target.meaning} (+${outcome.reward.xpGained} XP)`
        };
        this.callIndex += 1;

        if (this.completedLines.length >= this.targetLines || !this.getCurrentWord()) {
          this.won = true;
          this.summaryShown = true;
          // V5-02: Centralized per-student, per-day capped bonus via Rewards.applyMinigameBonus
          const bonus = root.WordRecall.Rewards.applyMinigameBonus(this.app.state.profile, 'bingo');
          this.winBonusResult = bonus;
          this.coinsTotal += bonus.coinsGained;
          this.app.save();
          if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(28);
          if (bonus.coinsGained > 0) {
            root.WordRecall.UI.showToast(`🏆 빙고 클리어! ${bonus.reason}`, 'gold');
          } else {
            root.WordRecall.UI.showToast(bonus.reason, 'info');
          }
        }
      } else {
        this.wrongCount += 1;
        this.wrongFlashIdx = cellIdx;
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
        this.historyLog.unshift({
          num: this.historyLog.length + 1,
          word: target.word,
          meaning: `${clickedWord.word} 선택 (오답)`,
          isCorrect: false,
          xpGained: 0
        });
        this.lastFeedback = { ok: false, text: `아쉬워요! "${clickedWord.word}"의 뜻은 "${clickedWord.meaning}"이에요. 다시 찾아보세요!` };
      }

      this.app.updateHud();
      this.render();
    }

    render() {
      const { escHtml } = root.WordRecall.UI;
      const cur = this.getCurrentWord();
      const bingoCellSet = new Set();
      this.completedLines.forEach((l) => l.cells.forEach((idx) => bingoCellSet.add(idx)));
      const totalTried = this.correctCount + this.wrongCount;
      const acc = totalTried > 0 ? Math.round((this.correctCount / totalTried) * 100) : 100;

      this.container.innerHTML = `
        <div class="session-shell session-wide">
          ${renderGuidedStepperBar(this.guided)}
          <div class="session-topbar">
            ${this.guided
              ? '<button type="button" class="btn btn-ghost btn-sm guided-abort-btn" id="btn-guided-abort">중단 요청</button>'
              : '<button type="button" class="btn btn-ghost btn-sm" id="btn-bingo-exit">← 나가기</button>'}
            <div class="session-heading">
              <h2>${escHtml(this.customTitle || `🎯 영어 단어 빙고 (${this.size}×${this.size})`)}</h2>
              <span class="session-meta">배웠던 단어의 뜻을 보고 알맞은 영단어 칸을 눌러 ${this.targetLines}줄 빙고를 완성하세요!</span>
            </div>
            <div class="session-top-right">
              ${!this.guided ? `
                <div class="segmented-mini">
                  <button type="button" class="seg-btn ${this.size === 3 ? 'active' : ''}" data-bingo-size="3">3×3 빠른판</button>
                  <button type="button" class="seg-btn ${this.size === 4 ? 'active' : ''}" data-bingo-size="4" ${this.wordsPool.length < 16 ? 'disabled title="4×4는 학습한 단어 16개 이상 필요"' : ''}>4×4 정식판</button>
                </div>
              ` : ''}
              <span class="stage-pill" style="--stage-color:#7C3AED">${this.completedLines.length} / ${this.targetLines} BINGO</span>
            </div>
          </div>

          <div class="session-wide-grid">
            <div class="session-card bingo-card">
              ${this.won ? `
                <div class="bingo-win-banner">
                  <div>
                    <h3>🏆 ${this.completedLines.length}줄 빙고 클리어!</h3>
                    <p>정답 ${this.correctCount} · 오답 ${this.wrongCount} · 획득 +${this.xpTotal} XP · +${this.coinsTotal} 코인${this.winBonusResult ? ` (${escHtml(this.winBonusResult.reason)})` : ''}</p>
                  </div>
                  <div class="inline-actions">
                    ${this.guided
                      ? `<button type="button" class="btn btn-primary" id="btn-mg-next-step">다음 단계로 이동 (<span id="mg-auto-adv-sec">${this.autoAdvanceCountdown || 3}</span>초) →</button>`
                      : `<button type="button" class="btn btn-primary" id="btn-bingo-replay">새 빙고판 시작</button>
                         <button type="button" class="btn btn-secondary" id="btn-bingo-done">돌아가기</button>`}
                  </div>
                </div>
              ` : (cur ? `
                <div class="bingo-prompt-bar">
                  <div>
                    <span class="pos-tag">${escHtml(cur.pos)}</span>
                    <div class="bingo-prompt-meaning">${escHtml(cur.meaning)}</div>
                  </div>
                  <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(cur.word)}">
                    <span class="bsh-icon">🔊</span>
                    <strong>발음 힌트</strong>
                    <span class="bsh-key">단축키 R</span>
                  </button>
                </div>
              ` : '')}

              ${this.lastFeedback ? `
                <div class="bingo-feedback ${this.lastFeedback.ok ? 'ok' : 'err'}">${escHtml(this.lastFeedback.text)}</div>
              ` : ''}

              <div class="bingo-grid grid-${this.size}">
                ${this.boardWords.map((w, idx) => {
                  const isMarked = this.marked[idx];
                  const isLine = bingoCellSet.has(idx);
                  const isWrongFlash = this.wrongFlashIdx === idx;
                  return `
                    <button type="button" class="bingo-cell ${isMarked ? 'marked' : ''} ${isLine ? 'in-bingo-line' : ''} ${isWrongFlash ? 'wrong-shake' : ''}" data-bingo-cell="${idx}" data-speak-word="${escHtml(w.word)}" title="클릭하면 발음이 재생됩니다">
                      <span class="bc-word">${escHtml(w.word)}</span>
                      ${isMarked ? `<span class="bc-sub">✓ ${escHtml(w.meaning)}</span>` : `<span class="bc-pos">${escHtml(w.pos)}</span>`}
                    </button>
                  `;
                }).join('')}
              </div>
            </div>

            <aside class="session-side-panel">
              ${renderLiveScoreboardCard({
                title: '📊 빙고 실시간 현황판',
                correctCount: this.correctCount,
                wrongCount: this.wrongCount,
                acc,
                xpTotal: this.xpTotal,
                coinsTotal: this.coinsTotal,
                profile: this.app.state.profile,
                historyLog: this.historyLog,
                extraBadge: `${this.completedLines.length}/${this.targetLines} BINGO`
              })}
            </aside>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-bingo-exit')?.addEventListener('click', () => this.onFinish());
      this.container.querySelector('#btn-bingo-done')?.addEventListener('click', () => this.onFinish());
      this.container.querySelector('#btn-guided-abort')?.addEventListener('click', () => {
        if (this.guided && typeof this.guided.onAbortRequest === 'function') this.guided.onAbortRequest();
      });
      this.container.querySelector('#btn-mg-next-step')?.addEventListener('click', () => {
        this.clearAutoAdvance();
        this.onFinish({ completed: true, activityId: 'bingo' });
      });
      if (this.won && this.guided) {
        this.scheduleGuidedAdvance();
      }
      this.container.querySelector('#btn-bingo-replay')?.addEventListener('click', () => {
        const next = new WordBingoSession(this.app, { size: this.size, words: this.wordsPool, onFinish: this.onFinish });
        this.app.activeSession = next;
        next.start(this.container);
      });
      this.container.querySelectorAll('[data-bingo-size]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sz = parseInt(btn.getAttribute('data-bingo-size'), 10);
          const next = new WordBingoSession(this.app, { size: sz, words: this.wordsPool, onFinish: this.onFinish });
          this.app.activeSession = next;
          next.start(this.container);
        });
      });
      this.container.querySelectorAll('.speak-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          root.WordRecall.Speech.speak(btn.getAttribute('data-speak'), this.app.state.settings.ttsRate);
        });
      });
      this.container.querySelectorAll('[data-bingo-cell]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const idx = parseInt(btn.getAttribute('data-bingo-cell'), 10);
          if (this.won || this.marked[idx]) {
            const sp = btn.getAttribute('data-speak-word');
            if (sp) root.WordRecall.Speech.speak(sp, this.app.state.settings.ttsRate);
            return;
          }
          this.clickCell(idx);
        });
      });
    }
  }

  // =========================================================================
  // 2. Word Puzzle Game Controller
  //    Tab 1 (Default): 🧩 가로세로 낱말 퍼즐 (Image-2 style Crossword)
  //    Tab 2: 🔤 알파벳 조립 퍼즐
  //    Tab 3: 🔎 숨은 단어 찾기
  // =========================================================================
  class WordPuzzleSession {
    constructor(app, config) {
      this.app = app;
      this.guided = (config && config.guided) || null;
      this.customTitle = (config && config.title) || null;
      this.subGame = (config && config.subGame) || 'crossword'; // 'crossword' | 'scramble' | 'search'
      this.maxWords = (config && config.maxWords) || (this.guided ? 5 : 8);
      this.searchGridSize = (config && config.gridSize) || (this.guided ? 9 : 11);
      this.autoAdvanceTimer = null;
      this.autoAdvanceCountdown = 0;

      const rawWords = (config && config.words) || app.getActiveWords();
      const progMap = (config && config.progressMap) || app.getActiveProgressMap();
      const Daily = root.WordRecall.Daily;
      // V5-01: Strictly use shared minigame pool (learned/graduated only; never undiagnosed or unstudied stage 0)
      this.wordsPool = Daily
        ? Daily.buildMinigamePool(rawWords, progMap)
        : rawWords;
      this.onFinish = (config && config.onFinish) || (() => {});

      const SRS = root.WordRecall.SRS;

      // Crossword state (Default Image-2 style!)
      this.initCrosswordBoard();

      // Scramble state (single-word entries only)
      this.scrambleWords = SRS.shuffle(
        this.wordsPool.filter((w) => /^[a-zA-Z]{3,14}$/.test(String(w.word || '').trim()))
      ).slice(0, this.guided ? Math.min(4, this.maxWords) : 8);
      this.scIndex = 0;
      this.scTiles = [];
      this.scPicked = [];
      this.scAnswered = false;
      this.scLastOk = false;
      this.scHintCount = 0;
      this.scLastHintUsed = false;
      this.scLastAllHinted = false;
      this.scLastReason = '';
      this.scIndependentSolves = 0;
      this.scBonusResult = null;

      // Word Search state
      this.searchPuzzle = generateWordSearchGrid(this.wordsPool, this.searchGridSize, this.guided ? Math.min(4, this.maxWords) : 6);
      this.searchStart = null; // { r, c }
      this.searchCompleted = this.searchPuzzle.placed.length === 0;
      this.searchBonusResult = null;
      this.searchMsg = '격자판에서 숨은 단어의 첫 글자 칸을 누른 뒤, 마지막 글자 칸을 눌러 찾으세요!';

      // Shared live scoreboard
      this.correctCount = 0;
      this.wrongCount = 0;
      this.xpTotal = 0;
      this.coinsTotal = 0;
      this.historyLog = [];
      this.summaryShown = false;
      this.syncFinishedState();
    }

    initCrosswordBoard() {
      this.cwPuzzle = generateCrosswordPuzzle(this.wordsPool, this.maxWords || 8);
      this.cwActiveWordIdx = 0;
      this.cwSelectedCell = null;
      this.cwCompleted = this.cwPuzzle.words.length === 0;
      this.cwBonusResult = null;
      this.cwIndependentSolves = 0;
      this.cwFeedback = '';
      if (this.cwPuzzle.words.length > 0) {
        this.selectCrosswordWord(0);
      }
    }

    selectCrosswordWord(wordIdx) {
      const w = this.cwPuzzle.words[wordIdx];
      if (!w) return;
      this.cwActiveWordIdx = wordIdx;
      // Pick first editable empty cell in this word, else first editable cell, else start cell
      const firstEmpty = w.coords.find(({ r, c }) => {
        const cell = this.cwPuzzle.grid[r][c];
        return cell && !cell.prefilled && !cell.userChar;
      });
      const firstEditable = w.coords.find(({ r, c }) => {
        const cell = this.cwPuzzle.grid[r][c];
        return cell && !cell.prefilled;
      });
      const pick = firstEmpty || firstEditable || w.coords[0];
      this.cwSelectedCell = pick ? { r: pick.r, c: pick.c } : null;
    }

    clickCrosswordCell(r, c) {
      const cell = this.cwPuzzle.grid[r] && this.cwPuzzle.grid[r][c];
      if (!cell) return;
      // If clicking same cell that belongs to 2 words, toggle direction!
      if (
        this.cwSelectedCell &&
        this.cwSelectedCell.r === r &&
        this.cwSelectedCell.c === c &&
        cell.wordIndices.length > 1
      ) {
        const curPos = cell.wordIndices.indexOf(this.cwActiveWordIdx);
        this.cwActiveWordIdx = cell.wordIndices[(curPos + 1) % cell.wordIndices.length];
      } else if (!cell.wordIndices.includes(this.cwActiveWordIdx)) {
        this.cwActiveWordIdx = cell.wordIndices[0];
      }
      this.cwSelectedCell = { r, c };
      this.render();
    }

    moveCrosswordCursor(step) {
      const w = this.cwPuzzle.words[this.cwActiveWordIdx];
      if (!w || !this.cwSelectedCell) return;
      const curIdx = w.coords.findIndex(
        ({ r, c }) => r === this.cwSelectedCell.r && c === this.cwSelectedCell.c
      );
      if (curIdx < 0) return;
      let nextIdx = curIdx + step;
      while (nextIdx >= 0 && nextIdx < w.coords.length) {
        const coord = w.coords[nextIdx];
        const cell = this.cwPuzzle.grid[coord.r][coord.c];
        if (cell && !cell.prefilled) {
          this.cwSelectedCell = { r: coord.r, c: coord.c };
          return;
        }
        nextIdx += step;
      }
    }

    typeCrosswordLetter(ch) {
      if (this.cwCompleted || !this.cwSelectedCell) return;
      const { r, c } = this.cwSelectedCell;
      const cell = this.cwPuzzle.grid[r] && this.cwPuzzle.grid[r][c];
      if (!cell) return;
      if (cell.prefilled) {
        this.moveCrosswordCursor(1);
        const nextCell = this.cwSelectedCell
          ? this.cwPuzzle.grid[this.cwSelectedCell.r][this.cwSelectedCell.c]
          : null;
        if (!nextCell || nextCell.prefilled) return;
        nextCell.userChar = ch.toLowerCase();
        nextCell.hinted = false;
      } else {
        cell.userChar = ch.toLowerCase();
        cell.hinted = false;
      }
      this.moveCrosswordCursor(1);
      // Auto-check active word if every cell in it is now filled
      const activeW = this.cwPuzzle.words[this.cwActiveWordIdx];
      if (activeW && !activeW.solved) {
        const allFilled = activeW.coords.every((pt) => Boolean(this.cwPuzzle.grid[pt.r][pt.c].userChar));
        if (allFilled) {
          this.checkCrosswordWord(this.cwActiveWordIdx, true);
          return;
        }
      }
      this.render();
    }

    backspaceCrossword() {
      if (this.cwCompleted || !this.cwSelectedCell) return;
      const { r, c } = this.cwSelectedCell;
      const cell = this.cwPuzzle.grid[r] && this.cwPuzzle.grid[r][c];
      if (!cell) return;
      if (!cell.prefilled && cell.userChar) {
        cell.userChar = '';
        cell.hinted = false;
      } else {
        this.moveCrosswordCursor(-1);
        const prev = this.cwSelectedCell
          ? this.cwPuzzle.grid[this.cwSelectedCell.r][this.cwSelectedCell.c]
          : null;
        if (prev && !prev.prefilled) {
          prev.userChar = '';
          prev.hinted = false;
        }
      }
      this.render();
    }

    hintCrosswordCell() {
      if (this.cwCompleted) return;
      const w = this.cwPuzzle.words[this.cwActiveWordIdx];
      if (!w || w.solved) return;
      // Find currently selected editable cell if empty/wrong, else first editable empty/wrong cell
      let targetIdx = -1;
      if (this.cwSelectedCell) {
        const idx = w.coords.findIndex(
          (pt) => pt.r === this.cwSelectedCell.r && pt.c === this.cwSelectedCell.c
        );
        if (idx >= 0) {
          const cell = this.cwPuzzle.grid[w.coords[idx].r][w.coords[idx].c];
          if (!cell.prefilled && cell.userChar.toLowerCase() !== cell.answer) {
            targetIdx = idx;
          }
        }
      }
      if (targetIdx < 0) {
        targetIdx = w.coords.findIndex((pt) => {
          const cell = this.cwPuzzle.grid[pt.r][pt.c];
          return !cell.prefilled && cell.userChar.toLowerCase() !== cell.answer;
        });
      }
      if (targetIdx < 0) return;

      const pt = w.coords[targetIdx];
      const cell = this.cwPuzzle.grid[pt.r][pt.c];
      cell.userChar = cell.answer;
      cell.hinted = true;
      w.hintedIndices.add(targetIdx);
      this.cwSelectedCell = { r: pt.r, c: pt.c };
      this.moveCrosswordCursor(1);

      const allFilled = w.coords.every((p) => Boolean(this.cwPuzzle.grid[p.r][p.c].userChar));
      if (allFilled) {
        this.checkCrosswordWord(this.cwActiveWordIdx, true);
      } else {
        this.render();
      }
    }

    checkCrosswordWord(wordIdx, silentIfIncomplete) {
      const w = this.cwPuzzle.words[wordIdx];
      if (!w || w.solved) return false;

      const built = w.coords.map((pt) => (this.cwPuzzle.grid[pt.r][pt.c].userChar || '')).join('').toLowerCase();
      if (built.length < w.lower.length) {
        if (!silentIfIncomplete) {
          this.cwFeedback = `${formatClueNumber(w.clueNum)}번 단어의 빈칸을 모두 채운 뒤 채점해 주세요!`;
          this.render();
        }
        return false;
      }

      const ok = built === w.lower;
      const editableIndices = w.coords
        .map((pt, idx) => ({ idx, cell: this.cwPuzzle.grid[pt.r][pt.c] }))
        .filter((x) => !x.cell.prefilled);
      const hintUsed = w.hintedIndices.size > 0;
      const allHinted = ok && editableIndices.length > 0 && editableIndices.every((x) => w.hintedIndices.has(x.idx));

      const outcome = this.app.recordWordAnswer(w.wordObj, ok, 'crossword', hintUsed, { allHinted });

      if (ok) {
        w.solved = true;
        w.checkedWrong = false;
        // Lock solved cells so other crossing words benefit cleanly
        w.coords.forEach((pt) => {
          const cell = this.cwPuzzle.grid[pt.r][pt.c];
          cell.prefilled = true;
          cell.userChar = cell.answer;
        });
        this.correctCount += 1;
        if (!allHinted) this.cwIndependentSolves += 1;
        this.xpTotal += outcome.reward.xpGained;
        this.coinsTotal += outcome.reward.coinsGained;
        root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, outcome.reward.combo);

        const tag = allHinted ? ' (전체 힌트 연습)' : (hintUsed ? ' (힌트 연습)' : '');
        this.historyLog.unshift({
          num: this.historyLog.length + 1,
          word: w.wordObj.word,
          meaning: `${w.wordObj.meaning}${tag}`,
          isCorrect: true,
          xpGained: outcome.reward.xpGained
        });
        this.cwFeedback = allHinted
          ? `${formatClueNumber(w.clueNum)} "${w.wordObj.word}" 전체 힌트 연습 완료 (독립 인출·단계 상승 미적용)`
          : `✅ ${formatClueNumber(w.clueNum)} "${w.wordObj.word}" (${w.wordObj.meaning}) 정답! +${outcome.reward.xpGained} XP`;

        // Check if entire crossword is solved!
        const allSolved = this.cwPuzzle.words.every((item) => item.solved);
        if (allSolved) {
          this.cwCompleted = true;
          this.syncFinishedState();
          if (this.cwIndependentSolves > 0) {
            const bonus = root.WordRecall.Rewards.applyMinigameBonus(this.app.state.profile, 'puzzle');
            this.cwBonusResult = bonus;
            this.coinsTotal += bonus.coinsGained;
            this.app.save();
            if (bonus.coinsGained > 0) {
              root.WordRecall.UI.showToast(`🎉 가로세로 낱말 퍼즐 완성! ${bonus.reason}`, 'gold');
            } else {
              root.WordRecall.UI.showToast(bonus.reason, 'info');
            }
          } else {
            this.cwBonusResult = { coinsGained: 0, capped: true, reason: '모든 단어를 전체 힌트로 완성해 보너스 코인이 지급되지 않았습니다.' };
          }
          if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(28);
          root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        } else {
          // Auto-jump to next unsolved word
          const nextIdx = this.cwPuzzle.words.findIndex((item) => !item.solved);
          if (nextIdx >= 0) this.selectCrosswordWord(nextIdx);
        }
      } else {
        w.checkedWrong = true;
        this.wrongCount += 1;
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
        this.historyLog.unshift({
          num: this.historyLog.length + 1,
          word: w.wordObj.word,
          meaning: `입력: ${built} (오답)`,
          isCorrect: false,
          xpGained: 0
        });
        this.cwFeedback = `❌ ${formatClueNumber(w.clueNum)}번 단어 철자를 다시 확인해 보세요! (입력: ${built})`;
      }

      this.app.updateHud();
      this.render();
      return ok;
    }

    checkAllCrosswordWords() {
      let checkedAny = false;
      for (let i = 0; i < this.cwPuzzle.words.length; i++) {
        const w = this.cwPuzzle.words[i];
        if (w.solved) continue;
        const allFilled = w.coords.every((pt) => Boolean(this.cwPuzzle.grid[pt.r][pt.c].userChar));
        if (allFilled) {
          checkedAny = true;
          this.checkCrosswordWord(i, true);
        }
      }
      if (!checkedAny) {
        this.cwFeedback = '채점할 완성된 단어가 아직 없습니다. 빈칸에 영어 철자를 입력해 보세요!';
        this.render();
      }
    }

    syncFinishedState() {
      if (this.wordsPool.length === 0) {
        this.summaryShown = true;
        return;
      }
      if (this.subGame === 'crossword') {
        this.summaryShown = this.cwPuzzle.words.length === 0 || this.cwCompleted;
      } else if (this.subGame === 'scramble') {
        this.summaryShown = this.scrambleWords.length === 0 || this.scIndex >= this.scrambleWords.length;
      } else {
        this.summaryShown = this.searchPuzzle.placed.length === 0 || this.searchCompleted;
      }
    }

    clearAutoAdvance() {
      if (this.autoAdvanceTimer) {
        clearInterval(this.autoAdvanceTimer);
        this.autoAdvanceTimer = null;
      }
    }

    scheduleGuidedAdvance() {
      if (!this.guided || this.autoAdvanceTimer) return;
      this.autoAdvanceCountdown = 3;
      this.autoAdvanceTimer = setInterval(() => {
        this.autoAdvanceCountdown -= 1;
        const el = this.container?.querySelector('#mg-auto-adv-sec');
        if (el) el.textContent = String(Math.max(0, this.autoAdvanceCountdown));
        if (this.autoAdvanceCountdown <= 0) {
          this.clearAutoAdvance();
          this.onFinish({ completed: true, activityId: this.subGame });
        }
      }, 1000);
    }

    destroy() {
      this.clearAutoAdvance();
      root.WordRecall.Speech.stopSpeaking();
    }

    start(container) {
      this.container = container;
      if (this.wordsPool.length === 0) {
        this.summaryShown = true;
        container.innerHTML = `
          <div class="empty-state-card">
            <h3>🔒 영어 단어 퍼즐 잠금 안내</h3>
            <p>이미 학습하거나 진단을 마친 단어가 <strong>최소 1개 이상</strong> 있어야 퍼즐을 시작할 수 있습니다.<br/>(미진단·미학습 단어는 퍼즐에 출제되지 않습니다.)</p>
            <div class="inline-actions" style="justify-content:center; margin-top:16px;">
              <button type="button" class="btn btn-primary" id="btn-puz-go-home">오늘 할 일로 이동</button>
              <button type="button" class="btn btn-secondary" id="btn-puz-back">돌아가기</button>
            </div>
          </div>
        `;
        container.querySelector('#btn-puz-go-home')?.addEventListener('click', () => this.app.navigate('dashboard'));
        container.querySelector('#btn-puz-back')?.addEventListener('click', () => this.onFinish());
        return;
      }
      this.prepareScrambleCard();
      this.syncFinishedState();
      this.render();
    }

    prepareScrambleCard() {
      const w = this.scrambleWords[this.scIndex];
      this.scAnswered = false;
      this.scLastOk = false;
      this.scHintCount = 0;
      this.scLastHintUsed = false;
      this.scLastAllHinted = false;
      this.scLastReason = '';
      this.scPicked = [];
      this.scTiles = w
        ? scrambleWordLetters(w.word).map((ch, idx) => ({ id: idx, ch, used: false, fromHint: false }))
        : [];
    }

    pickTile(tileId, fromHint) {
      if (this.scAnswered) return;
      const tile = this.scTiles.find((t) => t.id === tileId && !t.used);
      if (!tile) return;
      tile.used = true;
      tile.fromHint = Boolean(fromHint);
      if (fromHint) this.scHintCount += 1;
      this.scPicked.push(tile);

      const word = this.scrambleWords[this.scIndex];
      if (this.scPicked.length === word.word.length) {
        this.checkScramble();
      } else {
        this.render();
      }
    }

    unpickLast() {
      if (this.scAnswered || this.scPicked.length === 0) return;
      const last = this.scPicked.pop();
      last.used = false;
      last.fromHint = false;
      this.render();
    }

    checkScramble() {
      const word = this.scrambleWords[this.scIndex];
      const built = this.scPicked.map((t) => t.ch).join('').toLowerCase();
      const ok = built === word.word.toLowerCase();
      // V5-03: Track hint usage & full-hint completion accurately
      const hintUsed = this.scHintCount > 0;
      const allHinted = ok && (this.scHintCount >= word.word.length || this.scPicked.every((t) => t.fromHint));

      this.scAnswered = true;
      this.scLastOk = ok;
      this.scLastHintUsed = hintUsed;
      this.scLastAllHinted = allHinted;

      const outcome = this.app.recordWordAnswer(word, ok, 'puzzle_scramble', hintUsed, { allHinted });
      this.scLastReason = outcome.reward.reason || '';

      if (ok) {
        this.correctCount += 1;
        if (!allHinted) this.scIndependentSolves += 1;
        this.xpTotal += outcome.reward.xpGained;
        this.coinsTotal += outcome.reward.coinsGained;
        root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, outcome.reward.combo);
      } else {
        this.wrongCount += 1;
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
      }

      const logTag = allHinted ? ' (전체 힌트 연습)' : (hintUsed ? ' (힌트 연습)' : '');
      this.historyLog.unshift({
        num: this.historyLog.length + 1,
        word: word.word,
        meaning: ok ? `${word.meaning}${logTag}` : `조합: ${built} (오답)`,
        isCorrect: ok,
        hintUsed,
        allHinted,
        xpGained: outcome.reward.xpGained
      });
      this.app.updateHud();
      this.render();
    }

    nextScramble() {
      if (this.scIndex + 1 >= this.scrambleWords.length) {
        this.scIndex = this.scrambleWords.length;
        this.syncFinishedState();
        // V5-02: Award daily-capped puzzle bonus via Rewards.applyMinigameBonus (only if >=1 non-full-hint solve)
        if (this.scIndependentSolves > 0) {
          const bonus = root.WordRecall.Rewards.applyMinigameBonus(this.app.state.profile, 'puzzle');
          this.scBonusResult = bonus;
          this.coinsTotal += bonus.coinsGained;
          this.app.save();
          this.app.updateHud();
          if (bonus.coinsGained > 0) {
            root.WordRecall.UI.showToast(`🎉 퍼즐 완주! ${bonus.reason}`, 'gold');
          } else {
            root.WordRecall.UI.showToast(bonus.reason, 'info');
          }
        } else {
          this.scBonusResult = { coinsGained: 0, capped: true, reason: '모든 단어를 전체 힌트로 완성해 보너스 코인이 지급되지 않았습니다.' };
        }
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(24);
        this.render();
        return;
      }
      this.scIndex += 1;
      this.prepareScrambleCard();
      this.render();
    }

    clickSearchCell(r, c) {
      if (this.searchCompleted) return;
      if (!this.searchStart) {
        this.searchStart = { r, c };
        this.searchMsg = `시작 칸 선택됨 (${r + 1}행 ${c + 1}열) — 이제 단어의 마지막 글자 칸을 클릭하세요!`;
        this.render();
        return;
      }

      const s = this.searchStart;
      this.searchStart = null;
      const dr = r - s.r;
      const dc = c - s.c;

      // Validate straight horizontal, vertical, or 45-deg diagonal line
      const steps = Math.max(Math.abs(dr), Math.abs(dc));
      if (steps === 0 || (dr !== 0 && dc !== 0 && Math.abs(dr) !== Math.abs(dc))) {
        this.searchMsg = '가로(→), 세로(↓), 대각선(↘) 일직선으로 시작 칸과 끝 칸을 선택해 주세요!';
        this.render();
        return;
      }

      const stepR = dr === 0 ? 0 : dr / Math.abs(dr);
      const stepC = dc === 0 ? 0 : dc / Math.abs(dc);
      let letters = '';
      for (let k = 0; k <= steps; k++) {
        letters += this.searchPuzzle.grid[s.r + stepR * k][s.c + stepC * k];
      }
      const rev = letters.split('').reverse().join('');

      const foundItem = this.searchPuzzle.placed.find(
        (p) => !p.found && (p.upper === letters || p.upper === rev)
      );

      if (foundItem) {
        foundItem.found = true;
        // V5-03: Record Word Search under dedicated 'word_search' mode (NOT 'spelling'!)
        const outcome = this.app.recordWordAnswer(foundItem.wordObj, true, 'word_search', false);
        this.correctCount += 1;
        this.xpTotal += outcome.reward.xpGained;
        this.coinsTotal += outcome.reward.coinsGained;
        this.historyLog.unshift({
          num: this.historyLog.length + 1,
          word: foundItem.wordObj.word,
          meaning: foundItem.wordObj.meaning,
          isCorrect: true,
          xpGained: outcome.reward.xpGained
        });

        const allFound = this.searchPuzzle.placed.every((p) => p.found);
        if (allFound) {
          this.searchCompleted = true;
          this.syncFinishedState();
          // V5-02: Daily-capped puzzle bonus managed exclusively by Rewards.applyMinigameBonus
          const bonus = root.WordRecall.Rewards.applyMinigameBonus(this.app.state.profile, 'puzzle');
          this.searchBonusResult = bonus;
          this.coinsTotal += bonus.coinsGained;
          this.app.save();
          if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(28);
          root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
          this.searchMsg = bonus.coinsGained > 0
            ? `🎉 숨은 단어 ${this.searchPuzzle.placed.length}개를 모두 찾았습니다! (${bonus.reason})`
            : `🎉 숨은 단어 ${this.searchPuzzle.placed.length}개를 모두 찾았습니다! (${bonus.reason})`;
        } else {
          root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, outcome.reward.combo);
          this.searchMsg = `찾았다! "${foundItem.wordObj.word}" (${foundItem.wordObj.meaning}) +${outcome.reward.xpGained} XP`;
        }
        this.app.updateHud();
      } else {
        this.wrongCount += 1;
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
        this.searchMsg = `"${letters}"는 숨겨진 목록에 없는 단어예요. 다시 찾아보세요!`;
      }
      this.render();
    }

    handleKeydown(e) {
      if (this.subGame === 'crossword') {
        if (this.cwCompleted) return;
        const tag = (e.target && e.target.tagName) || '';
        if (tag === 'INPUT' || tag === 'TEXTAREA') return;
        if (e.key === 'Backspace') {
          e.preventDefault();
          this.backspaceCrossword();
        } else if (e.key === 'Enter') {
          e.preventDefault();
          this.checkCrosswordWord(this.cwActiveWordIdx, false);
        } else if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.moveCrosswordCursor(1);
          this.render();
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
          e.preventDefault();
          this.moveCrosswordCursor(-1);
          this.render();
        } else if (/^[a-zA-Z]$/.test(e.key)) {
          e.preventDefault();
          this.typeCrosswordLetter(e.key);
        }
        return;
      }
      if (this.subGame !== 'scramble') return;
      if (this.scAnswered) {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.nextScramble();
        }
        return;
      }
      if (e.key === 'Backspace') {
        e.preventDefault();
        this.unpickLast();
      } else if (/^[a-zA-Z]$/.test(e.key)) {
        const ch = e.key.toLowerCase();
        const tile = this.scTiles.find((t) => !t.used && t.ch === ch);
        if (tile) {
          e.preventDefault();
          this.pickTile(tile.id);
        }
      }
    }

    render() {
      const { escHtml, renderWordDetails } = root.WordRecall.UI;
      const totalTried = this.correctCount + this.wrongCount;
      const acc = totalTried > 0 ? Math.round((this.correctCount / totalTried) * 100) : 100;
      const curWord = this.scrambleWords[this.scIndex];

      // Build found-cell highlight map for Word Search
      const foundCellMap = new Set();
      this.searchPuzzle.placed.forEach((p) => {
        if (p.found) p.coords.forEach(({ r, c }) => foundCellMap.add(`${r},${c}`));
      });
      const foundCount = this.searchPuzzle.placed.filter((p) => p.found).length;

      const cwSolvedCount = this.cwPuzzle.words.filter((w) => w.solved).length;
      const cwActiveWord = this.cwPuzzle.words[this.cwActiveWordIdx] || null;
      const cwActiveCoordSet = new Set(
        cwActiveWord ? cwActiveWord.coords.map((pt) => `${pt.r},${pt.c}`) : []
      );
      const cwSolvedCoordSet = new Set();
      this.cwPuzzle.words.forEach((w) => {
        if (w.solved) w.coords.forEach((pt) => cwSolvedCoordSet.add(`${pt.r},${pt.c}`));
      });
      const cwAcross = this.cwPuzzle.words
        .map((w, idx) => ({ w, idx }))
        .filter((x) => x.w.dir === 'across');
      const cwDown = this.cwPuzzle.words
        .map((w, idx) => ({ w, idx }))
        .filter((x) => x.w.dir === 'down');

      this.container.innerHTML = `
        <div class="session-shell session-wide">
          ${renderGuidedStepperBar(this.guided)}
          <div class="session-topbar">
            ${this.guided
              ? '<button type="button" class="btn btn-ghost btn-sm guided-abort-btn" id="btn-guided-abort">중단 요청</button>'
              : '<button type="button" class="btn btn-ghost btn-sm" id="btn-puz-exit">← 나가기</button>'}
            <div class="session-heading">
              <h2>${escHtml(this.customTitle || '🧩 영어 낱말 퍼즐 게임')}</h2>
              <span class="session-meta">배웠던 단어가 포함된 퍼즐로 스펠링과 뜻을 재미있게 확인해요!</span>
            </div>
            <div class="session-top-right">
              ${!this.guided ? `
                <div class="segmented-mini">
                  <button type="button" class="seg-btn ${this.subGame === 'crossword' ? 'active' : ''}" data-puz-tab="crossword">🧩 가로세로 낱말 퍼즐</button>
                  <button type="button" class="seg-btn ${this.subGame === 'scramble' ? 'active' : ''}" data-puz-tab="scramble">🔤 알파벳 조립</button>
                  <button type="button" class="seg-btn ${this.subGame === 'search' ? 'active' : ''}" data-puz-tab="search">🔎 숨은 단어 찾기</button>
                </div>
              ` : ''}
            </div>
          </div>

          <div class="session-wide-grid">
            <div class="session-card">
              ${this.subGame === 'crossword' ? `
                ${this.cwCompleted ? `
                  <div class="bingo-win-banner">
                    <div>
                      <h3>🏆 가로세로 낱말 퍼즐 클리어! (${cwSolvedCount}/${this.cwPuzzle.words.length})</h3>
                      <p>정답 ${this.correctCount} · 오답 ${this.wrongCount} · 획득 +${this.xpTotal} XP · +${this.coinsTotal} 코인${this.cwBonusResult ? ` (${escHtml(this.cwBonusResult.reason)})` : ''}</p>
                    </div>
                    <div class="inline-actions">
                      ${this.guided
                        ? `<button type="button" class="btn btn-primary" id="btn-mg-next-step">다음 단계로 이동 (<span id="mg-auto-adv-sec">${this.autoAdvanceCountdown || 3}</span>초) →</button>`
                        : `<button type="button" class="btn btn-primary" id="btn-cw-new">🔄 새 낱말 퍼즐</button>
                           <button type="button" class="btn btn-secondary" id="btn-puz-done">돌아가기</button>`}
                    </div>
                  </div>
                ` : (cwActiveWord ? `
                  <div class="cw-active-bar">
                    <div class="cw-active-info">
                      <span class="cw-dir-badge">${formatClueNumber(cwActiveWord.clueNum)} ${cwActiveWord.dir === 'across' ? '가로' : '세로'} · ${cwActiveWord.lower.length}글자</span>
                      <strong>${escHtml(cwActiveWord.wordObj.meaning)}</strong>
                      <span class="pos-tag">${escHtml(cwActiveWord.wordObj.pos)}</span>
                    </div>
                    <button type="button" class="btn-speak-hero speak-btn cw-speak-btn" data-speak="${escHtml(cwActiveWord.wordObj.word)}">
                      <span class="bsh-icon">🔊</span>
                      <strong>발음 듣기</strong>
                      <span class="bsh-key">클릭</span>
                    </button>
                  </div>
                ` : '')}

                ${this.cwFeedback ? `<div class="bingo-feedback ${this.cwFeedback.startsWith('❌') ? 'err' : 'ok'}">${escHtml(this.cwFeedback)}</div>` : ''}

                <!-- Image-2 Style Sky-Blue Crossword Grid -->
                <div class="cw-board-wrap">
                  <div class="cw-grid" style="grid-template-columns: repeat(${this.cwPuzzle.cols}, 38px);">
                    ${this.cwPuzzle.grid.map((row, r) => row.map((cell, c) => {
                      if (!cell) return '<div class="cw-empty"></div>';
                      const key = `${r},${c}`;
                      const isActiveWord = cwActiveCoordSet.has(key);
                      const isSelected = this.cwSelectedCell && this.cwSelectedCell.r === r && this.cwSelectedCell.c === c;
                      const isSolved = cwSolvedCoordSet.has(key);
                      return `
                        <button type="button"
                          class="cw-cell ${cell.prefilled ? 'prefilled' : 'editable'} ${isActiveWord ? 'in-active' : ''} ${isSelected ? 'selected' : ''} ${isSolved ? 'solved' : ''} ${cell.hinted ? 'hinted' : ''}"
                          data-cw-r="${r}" data-cw-c="${c}"
                          aria-label="${r + 1}행 ${c + 1}열">
                          ${cell.clueNum !== null ? `<span class="cw-num">${formatClueNumber(cell.clueNum)}</span>` : ''}
                          <span class="cw-letter">${escHtml(cell.userChar || '')}</span>
                        </button>
                      `;
                    }).join('')).join('')}
                  </div>
                </div>

                <div class="cw-toolbar">
                  <button type="button" class="btn btn-primary btn-sm" id="btn-cw-check-word">✅ 현재 단어 채점 (Enter)</button>
                  <button type="button" class="btn btn-secondary btn-sm" id="btn-cw-check-all">전체 채점</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-cw-hint">💡 한 글자 힌트</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-cw-new">🔄 새 퍼즐판</button>
                </div>

                <!-- Across & Down Clue Lists -->
                <div class="cw-clues-grid">
                  <div class="cw-clue-col">
                    <h4>➡️ 가로 열쇠</h4>
                    ${cwAcross.map(({ w, idx }) => `
                      <button type="button" class="cw-clue-btn ${idx === this.cwActiveWordIdx ? 'active' : ''} ${w.solved ? 'solved' : ''}" data-cw-word="${idx}">
                        <span class="cwc-num">${formatClueNumber(w.clueNum)}</span>
                        <span class="cwc-text">${escHtml(w.wordObj.meaning)} <small>(${w.lower.length}글자)</small></span>
                        ${w.solved ? `<span class="cwc-ans">✓ ${escHtml(w.lower)}</span>` : ''}
                      </button>
                    `).join('')}
                  </div>
                  <div class="cw-clue-col">
                    <h4>⬇️ 세로 열쇠</h4>
                    ${cwDown.map(({ w, idx }) => `
                      <button type="button" class="cw-clue-btn ${idx === this.cwActiveWordIdx ? 'active' : ''} ${w.solved ? 'solved' : ''}" data-cw-word="${idx}">
                        <span class="cwc-num">${formatClueNumber(w.clueNum)}</span>
                        <span class="cwc-text">${escHtml(w.wordObj.meaning)} <small>(${w.lower.length}글자)</small></span>
                        ${w.solved ? `<span class="cwc-ans">✓ ${escHtml(w.lower)}</span>` : ''}
                      </button>
                    `).join('')}
                  </div>
                </div>
              ` : (this.subGame === 'scramble' ? (curWord ? `
                <div class="fc-hero-header">
                  <div class="fc-hero-spacer" aria-hidden="true"></div>
                  <div class="fc-hero-center">
                    <span class="pos-tag">${escHtml(curWord.pos)} · ${this.scIndex + 1} / ${this.scrambleWords.length}</span>
                    <div class="spelling-meaning">${escHtml(curWord.meaning)}</div>
                  </div>
                  <div class="fc-hero-right">
                    <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(curWord.word)}">
                      <span class="bsh-icon">🔊</span>
                      <strong>발음 듣기</strong>
                      <span class="bsh-key">클릭</span>
                    </button>
                  </div>
                </div>

                <!-- Answer Slots -->
                <div class="puzzle-slots">
                  ${curWord.word.split('').map((_, idx) => {
                    const picked = this.scPicked[idx];
                    return `<span class="puz-slot ${picked ? 'filled' : ''} ${this.scAnswered ? (this.scLastOk ? 'ok' : 'err') : ''}">${picked ? escHtml(picked.ch) : ''}</span>`;
                  }).join('')}
                </div>

                <!-- Letter Tiles -->
                <div class="puzzle-tiles">
                  ${this.scTiles.map((t) => `
                    <button type="button" class="puz-tile ${t.used ? 'used' : ''}" data-puz-tile="${t.id}" ${t.used || this.scAnswered ? 'disabled' : ''}>${escHtml(t.ch)}</button>
                  `).join('')}
                </div>

                ${!this.scAnswered ? `
                  <div class="puzzle-controls">
                    <button type="button" class="btn btn-secondary btn-sm" id="btn-puz-undo">⌫ 한 글자 지우기</button>
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-puz-hint">💡 다음 한 글자 힌트${this.scHintCount > 0 ? ` (${this.scHintCount}회)` : ''}</button>
                  </div>
                ` : `
                  <div class="feedback-banner ${this.scLastOk ? (this.scLastAllHinted ? 'fb-early' : 'fb-correct') : 'fb-wrong'}">
                    <div class="fb-main">
                      <strong>${this.scLastOk
                        ? (this.scLastAllHinted
                          ? '전체 힌트 연습 완료 (독립 인출·단계 상승 미적용)'
                          : (this.scLastHintUsed ? '힌트 사용 연습 성공! (독립 인출과 구분 기록)' : '퍼즐 완성! 독립 인출 정답입니다!'))
                        : `아쉬워요! 정답은 "${escHtml(curWord.word)}" 입니다.`}</strong>
                      ${this.scLastReason ? `<span>${escHtml(this.scLastReason)}</span>` : ''}
                    </div>
                  </div>
                  ${renderWordDetails(curWord, this.app.getWordProgress(curWord.id))}
                  <div class="session-footer-actions">
                    <button type="button" class="btn btn-primary btn-lg" id="btn-puz-next">다음 퍼즐 (Enter)</button>
                  </div>
                `}
              ` : `
                <div class="bingo-win-banner">
                  <div>
                    <h3>🎉 알파벳 조립 퍼즐 완주!</h3>
                    <p>정답 ${this.correctCount} · 오답 ${this.wrongCount} · 획득 +${this.xpTotal} XP · +${this.coinsTotal} 코인${this.scBonusResult ? ` (${escHtml(this.scBonusResult.reason)})` : ''}</p>
                  </div>
                  <div class="inline-actions">
                    ${this.guided
                      ? `<button type="button" class="btn btn-primary" id="btn-mg-next-step">다음 단계로 이동 (<span id="mg-auto-adv-sec">${this.autoAdvanceCountdown || 3}</span>초) →</button>`
                      : `<button type="button" class="btn btn-primary" id="btn-puz-restart">새 퍼즐 시작</button>
                         <button type="button" class="btn btn-secondary" id="btn-puz-done">돌아가기</button>`}
                  </div>
                </div>
              `) : `
                <!-- Word Search Grid -->
                ${this.searchCompleted ? `
                  <div class="bingo-win-banner">
                    <div>
                      <h3>🏆 숨은 단어 찾기 클리어! (${foundCount}/${this.searchPuzzle.placed.length})</h3>
                      <p>획득 +${this.xpTotal} XP · +${this.coinsTotal} 코인${this.searchBonusResult ? ` (${escHtml(this.searchBonusResult.reason)})` : ''}</p>
                    </div>
                    <div class="inline-actions">
                      ${this.guided
                        ? `<button type="button" class="btn btn-primary" id="btn-mg-next-step">다음 단계로 이동 (<span id="mg-auto-adv-sec">${this.autoAdvanceCountdown || 3}</span>초) →</button>`
                        : `<button type="button" class="btn btn-primary" id="btn-ws-new">🔄 새 퍼즐판</button>
                           <button type="button" class="btn btn-secondary" id="btn-puz-done">돌아가기</button>`}
                    </div>
                  </div>
                ` : ''}
                <div class="ws-status-bar">
                  <span>${escHtml(this.searchMsg)}</span>
                  <strong>찾은 단어 ${foundCount} / ${this.searchPuzzle.placed.length}</strong>
                </div>

                <div class="ws-layout">
                  <div class="ws-grid" style="grid-template-columns: repeat(${this.searchPuzzle.size}, minmax(0, 1fr))">
                    ${this.searchPuzzle.grid.map((row, r) => row.map((ch, c) => {
                      const isStart = this.searchStart && this.searchStart.r === r && this.searchStart.c === c;
                      const isFound = foundCellMap.has(`${r},${c}`);
                      return `<button type="button" class="ws-cell ${isStart ? 'start' : ''} ${isFound ? 'found' : ''}" data-ws-r="${r}" data-ws-c="${c}">${ch}</button>`;
                    }).join('')).join('')}
                  </div>

                  <div class="ws-clues">
                    <h4>찾아야 할 영단어 (${foundCount}/${this.searchPuzzle.placed.length})</h4>
                    ${this.searchPuzzle.placed.map((p) => `
                      <div class="ws-clue-item ${p.found ? 'found' : ''}">
                        <div>
                          <strong>${p.found ? `✓ ${escHtml(p.wordObj.word)}` : `${escHtml(p.wordObj.word[0])} ${'_ '.repeat(p.wordObj.word.length - 1)}(${p.wordObj.word.length}글자)`}</strong>
                          <span>${escHtml(p.wordObj.meaning)}</span>
                        </div>
                        <button type="button" class="icon-btn speak-btn" data-speak="${escHtml(p.wordObj.word)}" title="발음 힌트">🔊</button>
                      </div>
                    `).join('')}
                    <button type="button" class="btn btn-secondary btn-sm full-width" id="btn-ws-new">🔄 새 퍼즐판 만들기</button>
                  </div>
                </div>
              `)}
            </div>

            <aside class="session-side-panel">
              ${renderLiveScoreboardCard({
                title: '📊 퍼즐 실시간 현황판',
                correctCount: this.correctCount,
                wrongCount: this.wrongCount,
                acc,
                xpTotal: this.xpTotal,
                coinsTotal: this.coinsTotal,
                profile: this.app.state.profile,
                historyLog: this.historyLog,
                extraBadge: this.subGame === 'crossword'
                  ? `낱말 퍼즐 ${cwSolvedCount}/${this.cwPuzzle.words.length}`
                  : (this.subGame === 'scramble' ? '알파벳 조립' : `찾기 ${foundCount}/${this.searchPuzzle.placed.length}`)
              })}
            </aside>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-puz-exit')?.addEventListener('click', () => this.onFinish());
      this.container.querySelector('#btn-puz-done')?.addEventListener('click', () => this.onFinish());
      this.container.querySelector('#btn-guided-abort')?.addEventListener('click', () => {
        if (this.guided && typeof this.guided.onAbortRequest === 'function') this.guided.onAbortRequest();
      });
      this.container.querySelector('#btn-mg-next-step')?.addEventListener('click', () => {
        this.clearAutoAdvance();
        this.onFinish({ completed: true, activityId: this.subGame });
      });
      const isPuzzleDone =
        (this.subGame === 'crossword' && this.cwCompleted) ||
        (this.subGame === 'scramble' && !curWord) ||
        (this.subGame === 'search' && this.searchCompleted);
      if (isPuzzleDone && this.guided) {
        this.scheduleGuidedAdvance();
      }
      this.container.querySelectorAll('[data-puz-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          this.subGame = b.getAttribute('data-puz-tab');
          this.syncFinishedState();
          this.render();
        });
      });
      this.container.querySelectorAll('.speak-btn').forEach((b) => {
        b.addEventListener('click', () => {
          root.WordRecall.Speech.speak(b.getAttribute('data-speak'), this.app.state.settings.ttsRate);
        });
      });
      this.container.querySelectorAll('[data-puz-tile]').forEach((b) => {
        b.addEventListener('click', () => this.pickTile(parseInt(b.getAttribute('data-puz-tile'), 10), false));
      });
      this.container.querySelector('#btn-puz-undo')?.addEventListener('click', () => this.unpickLast());
      this.container.querySelector('#btn-puz-hint')?.addEventListener('click', () => {
        if (!curWord || this.scAnswered) return;
        const nextChar = curWord.word[this.scPicked.length].toLowerCase();
        const tile = this.scTiles.find((t) => !t.used && t.ch === nextChar);
        if (tile) this.pickTile(tile.id, true);
      });
      this.container.querySelector('#btn-puz-next')?.addEventListener('click', () => this.nextScramble());
      this.container.querySelector('#btn-puz-restart')?.addEventListener('click', () => {
        const next = new WordPuzzleSession(this.app, { subGame: 'scramble', words: this.wordsPool, onFinish: this.onFinish });
        this.app.activeSession = next;
        next.start(this.container);
      });
      this.container.querySelectorAll('[data-ws-r]').forEach((b) => {
        b.addEventListener('click', () => {
          this.clickSearchCell(parseInt(b.getAttribute('data-ws-r'), 10), parseInt(b.getAttribute('data-ws-c'), 10));
        });
      });
      this.container.querySelector('#btn-ws-new')?.addEventListener('click', () => {
        this.searchPuzzle = generateWordSearchGrid(this.wordsPool, 11, 6);
        this.searchStart = null;
        this.searchCompleted = this.searchPuzzle.placed.length === 0;
        this.searchBonusResult = null;
        this.searchMsg = '새로운 11×11 퍼즐판이 생성되었습니다! 숨은 단어들을 찾아보세요.';
        this.syncFinishedState();
        this.render();
      });

      // Crossword event bindings
      this.container.querySelectorAll('[data-cw-r]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.clickCrosswordCell(parseInt(btn.getAttribute('data-cw-r'), 10), parseInt(btn.getAttribute('data-cw-c'), 10));
        });
      });
      this.container.querySelectorAll('[data-cw-word]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.selectCrosswordWord(parseInt(btn.getAttribute('data-cw-word'), 10));
          this.render();
        });
      });
      this.container.querySelector('#btn-cw-check-word')?.addEventListener('click', () => {
        this.checkCrosswordWord(this.cwActiveWordIdx, false);
      });
      this.container.querySelector('#btn-cw-check-all')?.addEventListener('click', () => {
        this.checkAllCrosswordWords();
      });
      this.container.querySelector('#btn-cw-hint')?.addEventListener('click', () => {
        this.hintCrosswordCell();
      });
      this.container.querySelector('#btn-cw-new')?.addEventListener('click', () => {
        this.initCrosswordBoard();
        this.syncFinishedState();
        this.render();
      });
    }
  }

  /**
   * Reusable Live O/X Quiz Scoreboard & Cumulative Progress Card (used in Quiz, Bingo, and Puzzle!)
   */
  function renderLiveScoreboardCard({
    title,
    correctCount,
    wrongCount,
    acc,
    xpTotal,
    coinsTotal,
    profile,
    historyLog,
    totalPlanned,
    extraBadge
  }) {
    const { escHtml } = root.WordRecall.UI;
    const todayKey = root.WordRecall.SRS.getDateKey();
    const todayLog = (profile && profile.dailyLogs && profile.dailyLogs[todayKey]) || {
      correct: 0,
      answered: 0,
      xpEarned: 0
    };
    const totalAcc = profile && profile.totalAnswered > 0
      ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
      : 0;

    // Visual O/X progress dots for the current session
    const orderedLogs = [...(historyLog || [])].reverse();
    const dotCount = Math.max(orderedLogs.length, totalPlanned || 0);
    const dotsHtml = dotCount > 0 && dotCount <= 25
      ? `<div class="ox-dots-bar" aria-label="정오답 진행 도트">
          ${Array.from({ length: dotCount }, (_, i) => {
            const item = orderedLogs[i];
            if (!item) return '<span class="ox-dot pending"></span>';
            return `<span class="ox-dot ${item.isCorrect ? 'ok' : 'err'}" title="${escHtml(item.word)}: ${item.isCorrect ? '정답' : '오답'}"></span>`;
          }).join('')}
        </div>`
      : '';

    return `
      <div class="side-intel-card live-scoreboard-card">
        <div class="si-head">
          <strong>${escHtml(title || '📊 실시간 퀴즈 현황판')}</strong>
          ${extraBadge ? `<span class="sb-pill">${escHtml(extraBadge)}</span>` : `<span class="sb-pill">정답률 ${acc}%</span>`}
        </div>

        <div class="sb-four-grid">
          <div class="sb-box ok"><span>정답 (O)</span><strong class="tabular">${correctCount}</strong></div>
          <div class="sb-box err"><span>오답 (X)</span><strong class="tabular">${wrongCount}</strong></div>
          <div class="sb-box xp"><span>세션 XP</span><strong class="tabular">+${xpTotal}</strong></div>
          <div class="sb-box coin"><span>세션 코인</span><strong class="tabular">+${coinsTotal}</strong></div>
        </div>

        ${dotsHtml}

        <div class="sb-cumulative-box">
          <div class="sbc-row"><span>오늘 누적 풀이</span><strong>${todayLog.correct}/${todayLog.answered}문제 (+${todayLog.xpEarned} XP)</strong></div>
          <div class="sbc-row"><span>전체 누적 점수</span><strong>${(profile.xp || 0).toLocaleString()} XP · 정답률 ${totalAcc}%</strong></div>
          <div class="sbc-row"><span>현재 콤보 · 코인</span><strong>🔥 ${profile.combo || 0}콤보 · 🪙 ${profile.coins || 0}</strong></div>
        </div>

        <div class="sb-history-wrap">
          <div class="sbh-title">방금 푼 문제 정오답 기록 (${(historyLog || []).length})</div>
          ${(historyLog || []).length === 0 ? `
            <div class="sbh-empty">문제를 풀면 정답(O)·오답(X)과 획득 XP가 실시간으로 쌓입니다.</div>
          ` : `
            <div class="sbh-list">
              ${historyLog.slice(0, 8).map((h) => `
                <div class="sbh-item ${h.isCorrect ? 'ok' : 'err'}">
                  <span class="sbh-mark">${h.isCorrect ? '⭕' : '❌'}</span>
                  <div class="sbh-body">
                    <strong class="speak-word-clickable" data-speak-word="${escHtml(h.word)}" title="클릭해서 발음 듣기">${escHtml(h.word)} 🔊</strong>
                    <span>${escHtml(h.meaning)}</span>
                  </div>
                  <span class="sbh-xp">${h.isCorrect ? `+${h.xpGained}` : '0'} XP</span>
                </div>
              `).join('')}
            </div>
          `}
        </div>
      </div>
    `;
  }

  const api = {
    countBingoLines,
    scrambleWordLetters,
    generateWordSearchGrid,
    generateCrosswordPuzzle,
    formatClueNumber,
    WordBingoSession,
    WordPuzzleSession,
    renderLiveScoreboardCard
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.MiniGames = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
