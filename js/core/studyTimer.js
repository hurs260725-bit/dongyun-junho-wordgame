(function (root) {
  'use strict';

  const DEFAULT_IDLE_THRESHOLD_MS = 15 * 1000; // 15s without input or active audio playback -> pause study timer
  const DEFAULT_FOCUS_VALID_MS = 3 * 60 * 1000; // After clicking popped-up English word, active time counts for 3 min (180s) until next random popup

  function getDateKey(nowMs) {
    const d = new Date(nowMs || Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  /**
   * N-03: Determine whether the user is currently inside an actual learning screen
   * (flashcard, quiz, new-word study, boss battle, mini-game, or diagnostic active phase).
   * Home (dashboard), Leaderboard, Stats, Library, Arena menu, finished screens, and Modals do NOT count!
   */
  function isLearningContextActive(viewName, activeSession, diagnosticCtrl, hasBlockingModal) {
    if (hasBlockingModal) return false;
    if (viewName === 'session') {
      if (!activeSession) return false;
      if (activeSession.summaryShown || activeSession.won || activeSession.isFinished) return false;
      return true;
    }
    if (viewName === 'diagnostic') {
      return Boolean(
        diagnosticCtrl &&
          (diagnosticCtrl.phase === 'classify' || diagnosticCtrl.phase === 'sample_check')
      );
    }
    if (viewName === 'comprehension') {
      return true;
    }
    return false;
  }

  /**
   * Pick an English word learned/reviewed today for the random-position Focus Check popup.
   * Priority:
   *  1) Words studied or reviewed today (todayNewTouchedIds, todayWrongIds, or progress.lastReviewedAt today)
   *  2) Current active session words
   *  3) Active pack words
   */
  function pickFocusWordForToday(state, activeWords, sessionWords, nowMs, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const todayKey = getDateKey(nowMs);
    const words = Array.isArray(activeWords) ? activeWords : [];
    const byId = new Map(words.map((w) => [w.id, w]));

    const todayPool = [];
    const seen = new Set();
    const addIf = (w) => {
      if (w && w.word && !seen.has(w.id)) {
        seen.add(w.id);
        todayPool.push(w);
      }
    };

    const routine = state && state.dailyRoutine;
    if (routine && routine.date === todayKey) {
      for (const id of routine.todayNewTouchedIds || []) addIf(byId.get(id));
      for (const id of routine.todayWrongIds || []) addIf(byId.get(id));
    }

    const packId = state && state.activePackId;
    const progMap = (state && state.packs && state.packs[packId] && state.packs[packId].progress) || {};
    for (const w of words) {
      const p = progMap[w.id];
      if (p && p.lastReviewedAt && getDateKey(p.lastReviewedAt) === todayKey) {
        addIf(w);
      }
    }

    const source =
      todayPool.length > 0
        ? todayPool
        : (Array.isArray(sessionWords) && sessionWords.length > 0 ? sessionWords : words);

    if (source.length === 0) return { id: 'default', word: 'focus', meaning: '집중하다' };
    return source[Math.floor(rand() * source.length)];
  }

  /**
   * Compute safe random viewport position (in px) so the floating English focus popup
   * appears at an unpredictable spot without clipping off screen edges or HUD.
   */
  function computeRandomPopupPosition(viewportW, viewportH, rng) {
    const rand = typeof rng === 'function' ? rng : Math.random;
    const w = Math.max(320, Number(viewportW) || 1280);
    const h = Math.max(480, Number(viewportH) || 800);
    const isMobile = w <= 640;
    const minLeft = isMobile ? 12 : Math.min(260, Math.round(w * 0.18));
    const maxLeft = isMobile ? Math.max(12, w - 256) : Math.max(minLeft + 40, w - 310);
    const minTop = isMobile ? 76 : 92;
    const maxTop = isMobile ? Math.max(minTop + 40, h - 156) : Math.max(minTop + 40, h - 120);
    return {
      left: Math.round(minLeft + rand() * (maxLeft - minLeft)),
      top: Math.round(minTop + rand() * (maxTop - minTop))
    };
  }

  /**
   * N-03 + Focus-Click Gate Pure tick evaluator (unit-testable):
   * - screenSeconds always increments by 1 while app tab is open.
   * - activeSeconds increments by 1 ONLY if:
   *   1) window is visible & focused
   *   2) user is on an actual learning screen (`isLearningContext === true`)
   *   3) recent mouse/keyboard/touch input within idleThresholdMs OR active listening/shadowing audio
   *   4) user has clicked the popped-up English word/letter (`focusClickVerified !== false`)
   */
  function evaluateTick({
    nowMs,
    lastInputMs,
    isVisible,
    isFocused,
    isLearningContext,
    isAudioLearningActive,
    focusClickVerified,
    idleThresholdMs
  }) {
    const threshold = typeof idleThresholdMs === 'number' ? idleThresholdMs : DEFAULT_IDLE_THRESHOLD_MS;
    const inLearning = Boolean(isLearningContext);
    const hasRecentInput = typeof lastInputMs === 'number' && lastInputMs > 0 && (nowMs - lastInputMs) <= threshold;
    const hasAudio = Boolean(isAudioLearningActive);
    const focusOk = focusClickVerified === undefined ? true : Boolean(focusClickVerified);
    const isActiveStudying = Boolean(isVisible && isFocused && inLearning && (hasRecentInput || hasAudio) && focusOk);
    return {
      addScreenSeconds: 1,
      addActiveSeconds: isActiveStudying ? 1 : 0,
      isActiveStudying,
      waitingForFocusClick: Boolean(inLearning && !focusOk)
    };
  }

  function formatDuration(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    if (hrs > 0) {
      return `${hrs}:${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
    }
    return `${String(mins).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
  }

  function formatDurationKo(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const hrs = Math.floor(sec / 3600);
    const mins = Math.floor((sec % 3600) / 60);
    const rem = sec % 60;
    if (hrs > 0) return `${hrs}시간 ${mins}분 ${rem}초`;
    if (mins > 0) return `${mins}분 ${rem}초`;
    return `${rem}초`;
  }

  function calcFocusRate(activeSeconds, screenSeconds) {
    const s = Math.max(0, Number(screenSeconds) || 0);
    const a = Math.max(0, Number(activeSeconds) || 0);
    if (s === 0) return 0;
    return Math.min(100, Math.round((a / s) * 100));
  }

  /**
   * Browser StudyTimer controller:
   * - Tracks total screen-on time vs pure active study time (ONLY on learning screens).
   * - Requires clicking a randomly-positioned floating English word learned today
   *   in addition to mouse/keyboard activity so passive cursor movement alone cannot inflate study time!
   */
  class StudyTimerTracker {
    constructor(app, idleThresholdMs, focusValidMs) {
      this.app = app;
      this.idleThresholdMs = idleThresholdMs || DEFAULT_IDLE_THRESHOLD_MS;
      this.focusValidMs = focusValidMs || DEFAULT_FOCUS_VALID_MS;
      this.lastInputMs = 0;
      this.audioActiveUntilMs = 0;
      this.focusVerifiedUntilMs = 0;
      this.activePopupWord = null;
      this.popupElement = null;
      this.windowFocused = true;
      this.isActiveStudying = false;
      this.waitingForFocusClick = false;
      this.intervalId = null;
      this.saveTickCounter = 0;
      this.onActivityBound = this.onActivity.bind(this);
      this.onBlurBound = () => {
        this.windowFocused = false;
        this.isActiveStudying = false;
        this.renderHud();
      };
      this.onFocusBound = () => {
        this.windowFocused = true;
      };
    }

    hasOpenBlockingModal() {
      if (typeof document === 'undefined') return false;
      return Boolean(document.querySelector('.modal-backdrop, #student-lock-overlay'));
    }

    isInLearningScreen() {
      if (!this.app) return false;
      if (this.app.isLocked) return false;
      return isLearningContextActive(
        this.app.currentView,
        this.app.activeSession,
        this.app.diagnosticCtrl,
        this.hasOpenBlockingModal()
      );
    }

    isAudioActive(nowMs) {
      const now = nowMs || Date.now();
      if (this.audioActiveUntilMs > now) return true;
      if (
        typeof window !== 'undefined' &&
        window.speechSynthesis &&
        window.speechSynthesis.speaking
      ) {
        return true;
      }
      if (this.app && this.app.activeSession && this.app.activeSession.sttListening) {
        return true;
      }
      return false;
    }

    isFocusVerified(nowMs) {
      const now = nowMs || Date.now();
      return this.focusVerifiedUntilMs > now;
    }

    notifyAudioActivity(durationMs) {
      if (!this.isInLearningScreen()) return;
      const ms = Math.max(2000, Number(durationMs) || 6000);
      this.audioActiveUntilMs = Math.max(this.audioActiveUntilMs, Date.now() + ms);
      this.lastInputMs = Date.now();
      this.renderHud();
    }

    removeFocusPopup() {
      if (this.popupElement) {
        this.popupElement.remove();
        this.popupElement = null;
      }
      this.activePopupWord = null;
    }

    spawnFocusPopup() {
      if (typeof document === 'undefined' || this.popupElement) return;
      const activeWords = this.app && typeof this.app.getActiveWords === 'function'
        ? this.app.getActiveWords()
        : [];
      const sessionWords = this.app && this.app.activeSession && Array.isArray(this.app.activeSession.words)
        ? this.app.activeSession.words
        : [];
      const picked = pickFocusWordForToday(this.app.state, activeWords, sessionWords);
      this.activePopupWord = picked;

      const pos = computeRandomPopupPosition(window.innerWidth, window.innerHeight);
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'focus-pop-chip';
      btn.className = 'focus-pop-chip';
      btn.style.left = `${pos.left}px`;
      btn.style.top = `${pos.top}px`;
      btn.setAttribute('aria-label', `집중 확인: ${picked.word} 클릭`);

      const esc = root.WordRecall && root.WordRecall.UI ? root.WordRecall.UI.escHtml : (s) => String(s || '');
      btn.innerHTML = `
        <span class="fpc-badge">⚡ 집중 확인 클릭!</span>
        <strong class="fpc-word">${esc(picked.word)}</strong>
        <span class="fpc-hint">클릭 시 순수 공부시간 반영</span>
      `;
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.confirmFocusPopupClick();
      });

      document.body.appendChild(btn);
      this.popupElement = btn;
    }

    confirmFocusPopupClick(nowMs) {
      const now = nowMs || Date.now();
      const clickedWord = this.activePopupWord ? this.activePopupWord.word : '';
      this.focusVerifiedUntilMs = now + this.focusValidMs;
      this.lastInputMs = now;
      this.waitingForFocusClick = false;
      this.removeFocusPopup();

      const log = this.getTodayTimeLog();
      log.focusClicks = (log.focusClicks || 0) + 1;

      if (root.WordRecall && root.WordRecall.Speech && this.app && this.app.state) {
        root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, 1);
      }
      if (root.WordRecall && root.WordRecall.UI && clickedWord) {
        root.WordRecall.UI.showToast(`⚡ 집중 확인 완료! ("${clickedWord}") 활동 학습시간이 기록됩니다.`, 'success');
      }
      this.renderHud();
      if (this.app && typeof this.app.save === 'function') this.app.save();
    }

    /**
     * Reset input, audio, and focus-click verification when switching students or locking session.
     */
    resetActivityState() {
      this.lastInputMs = 0;
      this.audioActiveUntilMs = 0;
      this.focusVerifiedUntilMs = 0;
      this.isActiveStudying = false;
      this.waitingForFocusClick = false;
      this.saveTickCounter = 0;
      this.removeFocusPopup();
      this.renderHud();
    }

    start() {
      if (typeof window === 'undefined' || this.intervalId) return;
      const events = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'input', 'click'];
      events.forEach((evt) => {
        window.addEventListener(evt, this.onActivityBound, { passive: true });
      });
      window.addEventListener('blur', this.onBlurBound);
      window.addEventListener('focus', this.onFocusBound);

      this.intervalId = setInterval(() => this.tick(), 1000);
      this.renderHud();
    }

    stop() {
      this.removeFocusPopup();
      if (this.intervalId) {
        clearInterval(this.intervalId);
        this.intervalId = null;
      }
      if (typeof window !== 'undefined') {
        const events = ['mousemove', 'mousedown', 'keydown', 'wheel', 'touchstart', 'input', 'click'];
        events.forEach((evt) => window.removeEventListener(evt, this.onActivityBound));
        window.removeEventListener('blur', this.onBlurBound);
        window.removeEventListener('focus', this.onFocusBound);
      }
    }

    onActivity() {
      this.windowFocused = true;
      if (!this.isInLearningScreen()) {
        if (this.isActiveStudying) {
          this.isActiveStudying = false;
          this.renderHud();
        }
        return;
      }
      this.lastInputMs = Date.now();
      const verified = this.isFocusVerified();
      if (verified && !this.isActiveStudying && (typeof document === 'undefined' || !document.hidden)) {
        this.isActiveStudying = true;
        this.renderHud();
      }
    }

    getTodayTimeLog() {
      const profile = this.app.state.profile;
      const today = getDateKey();
      if (!profile.dailyLogs) profile.dailyLogs = {};
      if (!profile.dailyLogs[today]) {
        profile.dailyLogs[today] = {
          reviewed: 0,
          newLearned: 0,
          correct: 0,
          answered: 0,
          diagnosticCount: 0,
          newStudyCards: 0,
          practiceActions: 0,
          focusClicks: 0,
          xpEarned: 0,
          screenSeconds: 0,
          activeSeconds: 0
        };
      }
      const log = profile.dailyLogs[today];
      if (typeof log.screenSeconds !== 'number') log.screenSeconds = 0;
      if (typeof log.activeSeconds !== 'number') log.activeSeconds = 0;
      if (typeof log.focusClicks !== 'number') log.focusClicks = 0;
      return log;
    }

    tick() {
      if (this.app && this.app.isLocked) {
        this.isActiveStudying = false;
        this.waitingForFocusClick = false;
        this.removeFocusPopup();
        this.renderHud();
        return;
      }
      const nowMs = Date.now();
      const isVisible = typeof document !== 'undefined' ? document.visibilityState === 'visible' : true;
      const isFocused = this.windowFocused;
      const inLearning = this.isInLearningScreen();
      const audioActive = inLearning && this.isAudioActive(nowMs);
      const focusVerified = this.isFocusVerified(nowMs);

      if (inLearning && isVisible && isFocused && !focusVerified) {
        this.spawnFocusPopup();
      } else if (!inLearning && this.popupElement) {
        this.removeFocusPopup();
      }

      const res = evaluateTick({
        nowMs,
        lastInputMs: this.lastInputMs,
        isVisible,
        isFocused,
        isLearningContext: inLearning,
        isAudioLearningActive: audioActive,
        focusClickVerified: focusVerified,
        idleThresholdMs: this.idleThresholdMs
      });

      this.isActiveStudying = res.isActiveStudying;
      this.waitingForFocusClick = res.waitingForFocusClick;
      const log = this.getTodayTimeLog();
      log.screenSeconds += res.addScreenSeconds;
      log.activeSeconds += res.addActiveSeconds;

      this.saveTickCounter += 1;
      if (this.saveTickCounter >= 5) {
        this.saveTickCounter = 0;
        this.app.save();
      }

      this.renderHud();
    }

    renderHud() {
      if (typeof document === 'undefined') return;
      const log = this.getTodayTimeLog();
      const elScreen = document.getElementById('hud-screen-time');
      const elActive = document.getElementById('hud-active-time');
      const elDot = document.getElementById('hud-focus-dot');
      const elFocusPill = document.getElementById('hud-focus-pill');

      if (elScreen) elScreen.textContent = formatDuration(log.screenSeconds);
      if (elActive) elActive.textContent = formatDuration(log.activeSeconds);
      if (elDot) {
        elDot.className = `focus-dot ${this.isActiveStudying ? 'active' : 'idle'}`;
      }
      if (elFocusPill) {
        const inLearning = this.isInLearningScreen();
        elFocusPill.title = this.isActiveStudying
          ? '학습 화면 + 돌출 영단어 클릭 인증 완료: 활동 학습시간 기록 중'
          : (this.waitingForFocusClick
            ? '⚡ 화면에 뜬 오늘 배운 영단어를 클릭해야 순수 공부 시간이 기록됩니다!'
            : (inLearning
              ? '15초 이상 입력·재생 없음: 화면 시간만 흐르고 학습시간은 일시정지됨'
              : '대기 화면(홈·현황판 등): 학습 화면에서 돌출 영단어를 클릭해야 학습시간이 기록됩니다'));
      }

      const liveScreen = document.getElementById('live-screen-time-ko');
      const liveActive = document.getElementById('live-active-time-ko');
      const liveRate = document.getElementById('live-focus-rate');
      const liveBar = document.getElementById('live-focus-bar');
      if (liveScreen) liveScreen.textContent = formatDurationKo(log.screenSeconds);
      if (liveActive) liveActive.textContent = formatDurationKo(log.activeSeconds);
      const pct = calcFocusRate(log.activeSeconds, log.screenSeconds);
      if (liveRate) liveRate.textContent = `${pct}%`;
      if (liveBar) liveBar.style.width = `${pct}%`;
    }
  }

  const api = {
    DEFAULT_IDLE_THRESHOLD_MS,
    DEFAULT_FOCUS_VALID_MS,
    isLearningContextActive,
    pickFocusWordForToday,
    computeRandomPopupPosition,
    evaluateTick,
    formatDuration,
    formatDurationKo,
    calcFocusRate,
    StudyTimerTracker
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.StudyTimer = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
