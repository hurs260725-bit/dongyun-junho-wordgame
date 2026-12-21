(function (root) {
  'use strict';

  /**
   * Training Session Engine
   * Handles:
   * - 6 Training Modes: flashcard, choice, cloze, spelling, dictation, shadowing
   * - New Set Preview (10 words) -> Mini Test
   * - Daily Boss Raid & Weekly Boss Raid
   * - Bedtime 5-Minute Review Queue & Busy-Day 5-Minute Minimum Mission
   */
  class TrainingSession {
    constructor(app, config) {
      this.app = app;
      this.mode = config.mode;
      this.title = config.title || '훈련 세션';
      this.subtitle = config.subtitle || '';
      this.words = [...(config.words || [])];
      this.allWords = config.allWords || this.words;
      this.onFinish = config.onFinish || (() => {});
      this.setIndex = typeof config.setIndex === 'number' ? config.setIndex : null;
      this.guided = config.guided || null; // { steps, currentIndex, onAbortRequest }
      this.offerStageBonus = Boolean(config.offerStageBonus);
      this.autoAdvanceTimer = null;
      this.autoAdvanceCountdown = 3;
      this.isBoss = this.mode === 'boss' || this.mode === 'weekly_boss';
      this.isBedtime = this.mode === 'bedtime';
      this.isMinMission = this.mode === 'min_mission';
      this.isTimed5Min = this.isBedtime || this.isMinMission;
      this.isNewStudy = this.mode === 'new_set_study';
      this.isMiniTest = this.mode === 'mini_test';

      this.index = 0;
      this.answered = false;
      this.revealed = false;
      this.hintUsed = false;
      this.clozeInputType = 'choice';
      this.lastResult = null;
      this.currentOptions = [];
      this.currentSubMode = null;

      this.correctCount = 0;
      this.wrongCount = 0;
      this.xpTotal = 0;
      this.coinsTotal = 0;
      this.sessionWrongWords = [];
      this.sessionEarlyWrongWords = [];
      this.historyLog = [];
      this.summaryShown = false;

      this.bossMaxHp = Math.max(1, this.words.length);
      this.bossHp = this.bossMaxHp;
      this.playerMaxShield = this.mode === 'weekly_boss' ? 5 : 4;
      this.playerShield = this.playerMaxShield;

      this.flashcardTimer = null;
      this.flashcardCountdown = 3;
      this.bedtimeTimer = null;
      this.bedtimeRemainingSec = 300;

      // Restore exact paused position & session counters if resuming!
      const rs = config.resumeState;
      if (rs && typeof rs === 'object') {
        const byId = new Map(this.allWords.map((w) => [w.id, w]));
        this.index = Math.max(0, Math.min(this.words.length - 1, Number(rs.index) || 0));
        this.correctCount = Number(rs.correctCount) || 0;
        this.wrongCount = Number(rs.wrongCount) || 0;
        this.xpTotal = Number(rs.xpTotal) || 0;
        this.coinsTotal = Number(rs.coinsTotal) || 0;
        this.sessionWrongWords = (rs.sessionWrongWordIds || []).map((id) => byId.get(id)).filter(Boolean);
        this.sessionEarlyWrongWords = (rs.sessionEarlyWrongWordIds || []).map((id) => byId.get(id)).filter(Boolean);
        this.historyLog = Array.isArray(rs.historyLog) ? rs.historyLog.slice() : [];
        if (typeof rs.bossMaxHp === 'number' && rs.bossMaxHp > 0) this.bossMaxHp = rs.bossMaxHp;
        if (typeof rs.bossHp === 'number') this.bossHp = Math.max(1, Math.min(this.bossMaxHp, rs.bossHp));
        if (typeof rs.playerShield === 'number') this.playerShield = Math.max(1, Math.min(this.playerMaxShield, rs.playerShield));
        if (typeof rs.bedtimeRemainingSec === 'number' && rs.bedtimeRemainingSec > 10) {
          this.bedtimeRemainingSec = rs.bedtimeRemainingSec;
        }
      }

      this.recognition = null;
      this.sttListening = false;
      this.sttResult = null;
      this.sttFallbackMode = !root.WordRecall.Speech.isSTTSupported();
      this.sttErrorMsg = '';
    }

    exportPauseSnapshot() {
      const nextResumeIndex = this.answered ? this.index + 1 : this.index;
      if (this.summaryShown || nextResumeIndex >= this.words.length) return null;
      return {
        mode: this.mode,
        title: this.title,
        setIndex: this.setIndex,
        wordIds: this.words.map((w) => w.id),
        index: nextResumeIndex,
        correctCount: this.correctCount,
        wrongCount: this.wrongCount,
        xpTotal: this.xpTotal,
        coinsTotal: this.coinsTotal,
        sessionWrongWordIds: this.sessionWrongWords.map((w) => w.id),
        sessionEarlyWrongWordIds: this.sessionEarlyWrongWords.map((w) => w.id),
        historyLog: this.historyLog.slice(0, 20),
        bossHp: this.bossHp,
        bossMaxHp: this.bossMaxHp,
        playerShield: this.playerShield,
        bedtimeRemainingSec: this.bedtimeRemainingSec
      };
    }

    destroy() {
      this.clearTimers();
      this.stopRecognition();
      root.WordRecall.Speech.stopSpeaking();
    }

    clearTimers() {
      if (this.flashcardTimer) {
        clearInterval(this.flashcardTimer);
        this.flashcardTimer = null;
      }
      if (this.bedtimeTimer) {
        clearInterval(this.bedtimeTimer);
        this.bedtimeTimer = null;
      }
      if (this.autoAdvanceTimer) {
        clearInterval(this.autoAdvanceTimer);
        this.autoAdvanceTimer = null;
      }
    }

    stopRecognition() {
      if (this.recognition) {
        try {
          this.recognition.abort();
        } catch (e) {}
        this.recognition = null;
      }
      this.sttListening = false;
    }

    start(container) {
      this.container = container;
      if (this.words.length === 0) {
        this.renderEmpty();
        return;
      }
      if (this.isTimed5Min) {
        this.startBedtimeTimer();
      }
      this.prepareCurrentCard();
      if (this.app && typeof this.app.savePausedSession === 'function') {
        this.app.savePausedSession(this);
      }
      this.render();
    }

    startBedtimeTimer() {
      if (!this.bedtimeRemainingSec || this.bedtimeRemainingSec <= 0) {
        this.bedtimeRemainingSec = 300;
      }
      this.bedtimeTimer = setInterval(() => {
        this.bedtimeRemainingSec -= 1;
        const badge = this.container?.querySelector('#bedtime-clock');
        if (badge) {
          badge.textContent = this.formatClock(this.bedtimeRemainingSec);
        }
        if (this.bedtimeRemainingSec <= 0) {
          this.clearTimers();
          this.finishSession(false);
        }
      }, 1000);
    }

    formatClock(sec) {
      const s = Math.max(0, sec);
      const m = Math.floor(s / 60);
      const r = s % 60;
      return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
    }

    getEffectiveMode() {
      if (this.isBoss || this.isMiniTest) {
        return this.currentSubMode || 'choice';
      }
      if (this.isBedtime || this.isMinMission) {
        return this.index % 2 === 0 ? 'flashcard' : 'choice';
      }
      if (this.mode === 'cloze') {
        const w = this.words[this.index];
        // I-06 safety fallback if a word without a valid example reaches cloze
        if (w && !root.WordRecall.SRS.hasValidClozeExample(w)) {
          return 'choice';
        }
      }
      return this.mode;
    }

    prepareCurrentCard() {
      this.clearFlashcardTimer();
      this.stopRecognition();
      this.answered = false;
      this.revealed = false;
      this.hintUsed = false;
      this.lastResult = null;
      this.sttResult = null;
      this.sttErrorMsg = '';

      const word = this.words[this.index];
      if (!word) return;

      const SRS = root.WordRecall.SRS;
      const canCloze = SRS.hasValidClozeExample(word);

      if (this.isBoss || this.isMiniTest) {
        const pool = canCloze ? ['choice', 'cloze', 'spelling'] : ['choice', 'spelling'];
        this.currentSubMode = pool[this.index % pool.length];
      } else {
        this.currentSubMode = null;
      }

      const effMode = this.getEffectiveMode();
      if (effMode === 'choice' || effMode === 'cloze') {
        this.currentOptions = root.WordRecall.UI.buildChoiceOptions(word, this.allWords, 4);
      }

      if (effMode === 'flashcard') {
        this.startFlashcardCountdown();
      }

      if (effMode === 'dictation' || effMode === 'shadowing' || this.isNewStudy) {
        setTimeout(() => {
          if (!this.summaryShown && this.words[this.index]?.id === word.id) {
            root.WordRecall.Speech.speak(word.word, this.app.state.settings.ttsRate);
          }
        }, 180);
      }
    }

    clearFlashcardTimer() {
      if (this.flashcardTimer) {
        clearInterval(this.flashcardTimer);
        this.flashcardTimer = null;
      }
    }

    startFlashcardCountdown() {
      this.clearFlashcardTimer();
      this.flashcardCountdown = 3;
      this.flashcardTimer = setInterval(() => {
        this.flashcardCountdown -= 1;
        const ringNum = this.container?.querySelector('#fc-countdown-num');
        if (ringNum) {
          ringNum.textContent = this.flashcardCountdown > 0 ? String(this.flashcardCountdown) : '확인';
        }
        if (this.flashcardCountdown <= 0) {
          this.clearFlashcardTimer();
          if (!this.revealed) {
            this.revealed = true;
            this.render();
          }
        }
      }, 1000);
    }

    renderEmpty() {
      const { escHtml } = root.WordRecall.UI;
      const standaloneBonus = (!this.guided && this.offerStageBonus && !this.isNewStudy && root.WordRecall.Daily && typeof root.WordRecall.Daily.pickStageInterleaveActivity === 'function')
        ? root.WordRecall.Daily.pickStageInterleaveActivity(
            this.app.getActiveWords(),
            this.app.getActiveProgressMap(),
            {
              recentWordIds: this.words.map((w) => w.id),
              lastActivityId: this.app.lastStandaloneBonusId || null,
              stagePrefix: '단계 마무리 랜덤 미션'
            }
          )
        : null;

      this.container.innerHTML = `
        <div class="empty-state-card">
          <h3>출제할 단어가 아직 없습니다</h3>
          <p>${escHtml(this.subtitle || '지금 복습 가능한 단어가 없거나 선택한 범위에 해당하는 단어가 없습니다.')}</p>
          <button type="button" class="btn btn-primary" id="btn-empty-back">대시보드로 돌아가기</button>
        </div>
      `;
      this.container.querySelector('#btn-empty-back')?.addEventListener('click', () => {
        this.onFinish({ cancelled: true });
      });
    }

    submitAnswer(isCorrect, userTypedText) {
      if (this.answered) return;
      this.answered = true;
      this.revealed = true;
      this.clearFlashcardTimer();
      this.stopRecognition();

      const word = this.words[this.index];
      const rewardModeKey = this.isBoss
        ? this.mode
        : (this.isBedtime ? 'bedtime' : (this.isMinMission ? 'min_mission' : (this.isMiniTest ? this.getEffectiveMode() : this.mode)));

      const outcome = this.app.recordWordAnswer(word, isCorrect, rewardModeKey, this.hintUsed);
      this.lastResult = {
        isCorrect,
        userTypedText: userTypedText || '',
        ...outcome
      };

      if (isCorrect) {
        this.correctCount += 1;
        this.xpTotal += outcome.reward.xpGained;
        this.coinsTotal += outcome.reward.coinsGained;
        if (this.isBoss) {
          this.bossHp = Math.max(0, this.bossHp - 1);
          root.WordRecall.Speech.SFX.bossHit(this.app.state.settings.soundEnabled);
        } else {
          root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, outcome.reward.combo);
        }
      } else {
        this.wrongCount += 1;
        if (outcome.reviewResult && outcome.reviewResult.isEarlyPractice) {
          this.sessionEarlyWrongWords.push(word);
        } else {
          this.sessionWrongWords.push(word);
        }
        if (this.isBoss) {
          this.playerShield = Math.max(0, this.playerShield - 1);
        }
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
      }

      this.historyLog.unshift({
        num: this.historyLog.length + 1,
        word: word.word,
        meaning: word.meaning,
        isCorrect,
        xpGained: outcome.reward.xpGained
      });

      // I-03: Celebrate graduating from Intensive Attack List!
      if (outcome.reviewResult.graduatedIntensive) {
        root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(18);
        root.WordRecall.UI.showToast(`🎉 "${word.word}" 집중 공략 졸업! (3연속 정답 · +8 보너스 코인)`, 'gold');
      }

      if (outcome.reward.leveledUp) {
        root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(24);
        root.WordRecall.UI.showToast(`레벨 업! Lv.${outcome.reward.newLevel} 달성!`, 'success');
      } else if (isCorrect && outcome.reward.combo > 0 && outcome.reward.combo % 5 === 0) {
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(14);
      }
      for (const badge of outcome.reward.newBadges || []) {
        root.WordRecall.UI.showToast(`배지 획득: ${badge.icon} ${badge.name}`, 'gold');
      }

      this.app.updateHud();
      if (this.app && typeof this.app.savePausedSession === 'function') {
        this.app.savePausedSession(this);
      }
      this.render();
    }

    nextCard() {
      if (this.isNewStudy) {
        // N-03: Advancing through new-word cards counts as genuine study progress for attendance
        root.WordRecall.Rewards.recordLearningAttendanceAction(this.app.state.profile, 'new_study');
        this.app.save();
        this.app.updateHud();
      }
      if (this.isBoss && (this.bossHp <= 0 || this.playerShield <= 0)) {
        this.finishSession(this.bossHp <= 0);
        return;
      }
      if (this.index + 1 >= this.words.length) {
        this.finishSession(true);
        return;
      }
      this.index += 1;
      this.prepareCurrentCard();
      if (this.app && typeof this.app.savePausedSession === 'function') {
        this.app.savePausedSession(this);
      }
      this.render();
    }

    finishSession(completedCleanly) {
      this.clearTimers();
      this.stopRecognition();
      this.summaryShown = true;
      if (this.app && typeof this.app.clearPausedSession === 'function') {
        this.app.clearPausedSession();
      }

      let bossReward = null;
      if (this.isBoss && this.bossHp <= 0) {
        bossReward = this.app.claimBossVictory(this.mode === 'weekly_boss');
        this.xpTotal += bossReward.xpGained;
        this.coinsTotal += bossReward.coinsGained;
        if (bossReward.leveledUp) {
          root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        }
        for (const b of bossReward.newBadges || []) {
          root.WordRecall.UI.showToast(`배지 획득: ${b.icon} ${b.name}`, 'gold');
        }
      }

      if (this.isBedtime && this.app.state.dailyRoutine) {
        this.app.state.dailyRoutine.bedtimeCompleted = true;
        this.app.save();
      }

      if (this.isMinMission && this.app.state.dailyRoutine) {
        this.app.state.dailyRoutine.minMissionCompleted = true;
        this.app.save();
      }

      if (this.isNewStudy && this.setIndex !== null && this.app.state.dailyRoutine) {
        const setObj = this.app.state.dailyRoutine.sets[this.setIndex];
        if (setObj) setObj.studied = true;
        this.app.save();
      }

      if (this.isMiniTest && this.setIndex !== null && this.app.state.dailyRoutine) {
        const setObj = this.app.state.dailyRoutine.sets[this.setIndex];
        const total = Math.max(1, this.correctCount + this.wrongCount);
        const pct = Math.round((this.correctCount / total) * 100);
        if (setObj) {
          setObj.studied = true;
          setObj.bestScore = Math.max(setObj.bestScore || 0, pct);
          if (pct >= 70) setObj.miniTestPassed = true;
        }
        this.app.save();
      }

      this.app.updateHud();
      this.renderSummary(completedCleanly, bossReward);
    }

    handleKeydown(e) {
      const emptyModal = document.getElementById('empty-input-alert-modal');
      if (emptyModal) {
        if (e.key === 'Enter' || e.key === 'Escape' || e.key === ' ') {
          e.preventDefault();
          emptyModal.querySelector('#btn-empty-alert-ok')?.click();
        }
        return;
      }

      if (this.summaryShown) {
        if (e.key === 'Enter') {
          this.container?.querySelector('#btn-summary-done')?.click();
        }
        return;
      }

      const tag = (e.target && e.target.tagName) || '';
      const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';
      const effMode = this.getEffectiveMode();

      if (this.isNewStudy) {
        if (e.key === 'ArrowRight' || e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          this.container?.querySelector('#btn-study-next')?.click();
        }
        return;
      }

      if (this.answered && !isTyping && (e.key === 'Enter' || e.key === ' ')) {
        e.preventDefault();
        this.nextCard();
        return;
      }

      if (!isTyping && effMode === 'flashcard') {
        if (e.key === ' ' && !this.revealed) {
          e.preventDefault();
          this.clearFlashcardTimer();
          this.revealed = true;
          this.render();
        } else if (this.revealed && !this.answered) {
          if (e.key === '1' || e.key === 'ArrowLeft') {
            e.preventDefault();
            this.submitAnswer(false);
          } else if (e.key === '2' || e.key === 'ArrowRight') {
            e.preventDefault();
            this.submitAnswer(true);
          }
        }
      }

      if (!isTyping && (effMode === 'choice' || (effMode === 'cloze' && this.clozeInputType === 'choice')) && !this.answered) {
        const idx = ['1', '2', '3', '4'].indexOf(e.key);
        if (idx >= 0 && this.currentOptions[idx]) {
          e.preventDefault();
          const chosen = this.currentOptions[idx];
          const chosenLabel = effMode === 'cloze'
            ? (chosen.id === this.words[this.index].id ? root.WordRecall.SRS.getClozeAnswer(chosen) : chosen.word)
            : chosen.meaning;
          this.submitAnswer(chosen.id === this.words[this.index].id, chosenLabel);
        }
      }

      if (!isTyping && (e.key === 'r' || e.key === 'R')) {
        const word = this.words[this.index];
        if (word) root.WordRecall.Speech.speak(word.word, this.app.state.settings.ttsRate);
      }
    }

    render() {
      if (this.summaryShown) return;
      const word = this.words[this.index];
      const { escHtml, renderWordDetails } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const progress = this.app.getWordProgress(word.id);
      const stageDef = SRS.STAGES[progress.stage || 0];
      const effMode = this.getEffectiveMode();
      const total = this.words.length;
      const pct = Math.round(((this.index + (this.answered ? 1 : 0)) / total) * 100);

      // C-01: Check whether this card is currently early practice (before scheduled nextReviewAt)
      const isCurrentlyEarly = !this.answered && !this.isNewStudy && progress.stage >= 1 && progress.stage <= 6 && !SRS.isWordDueNow(progress);

      // Compact inline Boss HUD positioned cleanly in the top-right header area (eliminates wasted vertical space!)
      const compactBossHud = this.isBoss
        ? `
          <div class="boss-hud-compact" role="status" aria-label="보스 체력 현황">
            <span class="bhc-emblem">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderBossSvg(this.mode === 'weekly_boss', Boolean(this.answered && this.lastResult && this.lastResult.isCorrect)) : (this.mode === 'weekly_boss' ? '👑' : '⚔️')}</span>
            <div class="bhc-body">
              <div class="bhc-top">
                <strong>${this.mode === 'weekly_boss' ? '주간 대보스' : '일일 보스'}</strong>
                <span class="bhc-shields" title="내 방패">${Array.from({ length: this.playerMaxShield }, (_, i) => `<span class="shield-pip ${i < this.playerShield ? 'active' : 'broken'}">🛡️</span>`).join('')}</span>
              </div>
              <div class="bhc-hp-track">
                <div class="bhc-hp-fill" style="width:${Math.round((this.bossHp / this.bossMaxHp) * 100)}%"></div>
                <span class="bhc-hp-label">HP ${this.bossHp} / ${this.bossMaxHp}</span>
              </div>
            </div>
          </div>
        `
        : '';

      const timedBadge = this.isTimed5Min
        ? `<div class="bedtime-timer-pill">${this.isMinMission ? '⚡' : '🌙'} 남은 시간 <strong id="bedtime-clock">${this.formatClock(this.bedtimeRemainingSec)}</strong></div>`
        : '';

      const modeNameMap = root.WordRecall.Rewards.MODE_LABELS;
      const modeMult = root.WordRecall.Rewards.MODE_MULTIPLIER[effMode] || 1.0;

      const guidedStepper = this.guided
        ? `
          <div class="guided-stepper-bar" role="status" aria-label="오늘의 공부 완주 진행">
            <div class="guided-stepper-head">
              <span class="guided-lock-badge">🔒 오늘의 공부 끝까지 완주 코스 (${this.guided.currentIndex + 1} / ${this.guided.steps.length}단계)</span>
              <span class="guided-remain-text">남은 단계: ${Math.max(0, this.guided.steps.length - this.guided.currentIndex - 1)}개 · 끝까지 완료 시 +50 코인</span>
            </div>
            <div class="guided-pills">
              ${this.guided.steps.map((st, idx) => `
                <span class="g-pill ${idx < this.guided.currentIndex ? 'done' : (idx === this.guided.currentIndex ? 'active' : '')}">
                  ${idx < this.guided.currentIndex ? '✓ ' : `${idx + 1}. `}${escHtml(st.shortLabel)}
                </span>
              `).join('')}
            </div>
          </div>
        `
        : '';

      const totalTried = this.correctCount + this.wrongCount;
      const sessionAcc = totalTried > 0 ? Math.round((this.correctCount / totalTried) * 100) : 100;
      const scoreboardHtml = root.WordRecall.MiniGames
        ? root.WordRecall.MiniGames.renderLiveScoreboardCard({
            title: '📊 실시간 퀴즈 현황판',
            correctCount: this.correctCount,
            wrongCount: this.wrongCount,
            acc: sessionAcc,
            xpTotal: this.xpTotal,
            coinsTotal: this.coinsTotal,
            profile: this.app.state.profile,
            historyLog: this.historyLog,
            totalPlanned: total
          })
        : '';

      const detailOrTipsHtml = (this.answered || this.isNewStudy)
        ? `
          <div class="side-intel-card">
            <div class="si-head">
              <strong>📖 단어 핵심 해설</strong>
              <span class="stage-pill" style="--stage-color:${stageDef.color}">${stageDef.label}</span>
            </div>
            ${renderWordDetails(word, this.app.getWordProgress(word.id), { hideVisual: this.isNewStudy, compactVisual: true })}
          </div>
        `
        : `
          <div class="side-intel-card">
            <div class="si-shortcut-box">
              <strong>⌨️ 빠른 키보드 단축키</strong>
              <ul>
                <li><kbd>1</kbd>~<kbd>4</kbd> 객관식 보기 선택</li>
                <li><kbd>Space</kbd> 플래시카드 뜻 확인</li>
                <li><kbd>Enter</kbd> 다음 문제 바로 넘기기</li>
                <li><kbd>R</kbd> 원어민 발음 다시 듣기</li>
              </ul>
            </div>
          </div>
        `;

      const sidePanelContent = `
        <div class="side-panel-stack">
          ${this.isNewStudy ? '' : scoreboardHtml}
          ${detailOrTipsHtml}
        </div>
      `;

      const standaloneBonus = (!this.guided && this.offerStageBonus && !this.isNewStudy && root.WordRecall.Daily && typeof root.WordRecall.Daily.pickStageInterleaveActivity === 'function')
        ? root.WordRecall.Daily.pickStageInterleaveActivity(
            this.app.getActiveWords(),
            this.app.getActiveProgressMap(),
            {
              recentWordIds: this.words.map((w) => w.id),
              lastActivityId: this.app.lastStandaloneBonusId || null,
              stagePrefix: '단계 마무리 랜덤 미션'
            }
          )
        : null;

      this.container.innerHTML = `
        <div class="session-shell session-wide ${this.isBoss ? 'session-boss-theme' : ''}">
          ${guidedStepper}
          <div class="session-topbar">
            ${this.guided
              ? '<button type="button" class="btn btn-ghost btn-xs guided-abort-btn" id="btn-guided-abort">중단 요청</button>'
              : '<button type="button" class="btn btn-ghost btn-sm" id="btn-session-exit">← 나가기</button>'}
            <div class="session-heading">
              <h2>${escHtml(this.title)}</h2>
              <span class="session-meta">
                ${this.index + 1} / ${total}
                ${!this.isNewStudy ? ` · ${escHtml(modeNameMap[effMode] || effMode)} (XP ×${modeMult})` : ' · 신규 단어 미리 익히기'}
              </span>
            </div>
            <div class="session-top-right">
              ${compactBossHud}
              ${timedBadge}
              <span class="stage-pill" style="--stage-color:${stageDef.color}">${stageDef.label}</span>
              ${isCurrentlyEarly ? '<span class="early-pill">자유 연습 (예약 전)</span>' : ''}
              ${!isCurrentlyEarly && progress.needsRecoveryBonus ? '<span class="revenge-pill">리벤지 +15 XP</span>' : ''}
            </div>
          </div>

          <div class="progress-bar-slim"><div class="progress-fill" style="width:${pct}%"></div></div>

          ${isCurrentlyEarly ? `
            <div class="early-practice-notice">
              ⏱️ 이 단어는 <strong>${escHtml(SRS.formatRelativeDue(progress.nextReviewAt, progress.stage))}</strong> 정식 복습 예정입니다. 지금은 <strong>자유 연습</strong>으로 진행되며 SRS 단계와 XP에는 영향을 주지 않습니다.
            </div>
          ` : ''}

          <div class="session-wide-grid">
            <div class="session-card">
              ${this.isNewStudy ? this.renderNewStudyCard(word, progress) : this.renderQuestionBody(word, progress, effMode)}
              ${this.answered && this.lastResult ? this.renderFeedbackBanner(word, progress) : ''}
              ${this.answered ? `
                <div class="session-footer-actions">
                  <button type="button" class="btn btn-primary btn-lg" id="btn-next-card">
                    ${(this.isBoss && (this.bossHp <= 0 || this.playerShield <= 0)) || this.index + 1 >= total ? '결과 확인하기 (Enter)' : '다음 문제 (Enter)'}
                  </button>
                </div>
              ` : ''}
            </div>

            <aside class="session-side-panel">
              ${sidePanelContent}
            </aside>
          </div>
        </div>
      `;

      this.bindEvents(word, effMode);
    }

    renderNewStudyCard(word) {
      const { escHtml } = root.WordRecall.UI;
      const visualHtml = root.WordRecall.WordVisuals
        ? root.WordRecall.WordVisuals.renderWordVisualCard(word, { compact: false })
        : '';
      return `
        <div class="study-preview-head">
          <div class="word-hero-row">
            <div>
              <div class="word-hero speak-word-clickable" data-speak-word="${escHtml(word.word)}" title="클릭해서 발음 듣기">${escHtml(word.word)}</div>
              <div class="word-phonetic">${escHtml(word.phonetic || '')} <span class="pos-tag">${escHtml(word.pos)}</span></div>
            </div>
            <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(word.word)}" aria-label="발음 듣기">
              <span class="bsh-icon">🔊</span>
              <strong>발음 듣기</strong>
              <span class="bsh-key">단축키 R</span>
            </button>
          </div>
          <div class="study-meaning-box">${escHtml(word.meaning)}</div>
          ${visualHtml}
          <p class="prompt-caption">그림과 뜻을 함께 연상한 뒤, 오른쪽 패널에서 예문·연어·어원을 확인하고 넘어가세요!</p>
        </div>
        <div class="session-footer-actions">
          <button type="button" class="btn btn-primary btn-lg" id="btn-study-next">
            ${this.index + 1 >= this.words.length ? '학습 완료 · 바로 미니 테스트 도전!' : '다음 단어 보기 (Enter)'}
          </button>
        </div>
      `;
    }

    renderQuestionBody(word, progress, effMode) {
      if (effMode === 'flashcard') return this.renderFlashcard(word);
      if (effMode === 'choice') return this.renderChoice(word);
      if (effMode === 'cloze') return this.renderCloze(word);
      if (effMode === 'spelling') return this.renderSpelling(word, progress);
      if (effMode === 'dictation') return this.renderDictation(word);
      if (effMode === 'shadowing') return this.renderShadowing(word);
      return this.renderChoice(word);
    }

    renderFlashcard(word) {
      const { escHtml } = root.WordRecall.UI;
      const visualHtml = this.revealed && root.WordRecall.WordVisuals
        ? root.WordRecall.WordVisuals.renderWordVisualCard(word, { compact: true })
        : '';
      return `
        <div class="mode-flashcard">
          <div class="fc-hero-header">
            <div class="fc-hero-spacer" aria-hidden="true"></div>
            <div class="fc-hero-center">
              <div class="word-hero speak-word-clickable" data-speak-word="${escHtml(word.word)}" title="클릭해서 발음 듣기">${escHtml(word.word)}</div>
              <div class="word-phonetic">${escHtml(word.phonetic || '')} <span class="pos-tag">${escHtml(word.pos)}</span></div>
            </div>
            <div class="fc-hero-right">
              <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(word.word)}" aria-label="발음 듣기">
                <span class="bsh-icon">🔊</span>
                <strong>발음 듣기</strong>
                <span class="bsh-key">단축키 R</span>
              </button>
            </div>
          </div>

          ${!this.revealed ? `
            <div class="fc-recall-box">
              <div class="countdown-ring">
                <span id="fc-countdown-num">${this.flashcardCountdown}</span>
              </div>
              <p>3초 안에 머릿속으로 뜻을 떠올려 보세요!</p>
              <button type="button" class="btn btn-secondary" id="btn-fc-reveal">바로 뜻 확인 (Space)</button>
            </div>
          ` : `
            <div class="fc-answer-box">
              <div class="fc-meaning">${escHtml(word.meaning)}</div>
              ${visualHtml}
              ${!this.answered ? `
                <div class="self-grade-row">
                  <button type="button" class="btn btn-danger-soft btn-lg" id="btn-fc-wrong">기억 안 남 (1 · 10분 뒤 재출제)</button>
                  <button type="button" class="btn btn-success btn-lg" id="btn-fc-correct">정확히 떠올림 (2 · 정답)</button>
                </div>
              ` : ''}
            </div>
          `}
        </div>
      `;
    }

    renderChoice(word) {
      const { escHtml } = root.WordRecall.UI;
      return `
        <div class="mode-choice">
          <div class="word-hero-row">
            <div>
              <div class="word-hero speak-word-clickable" data-speak-word="${escHtml(word.word)}" title="클릭해서 발음 듣기">${escHtml(word.word)}</div>
              <div class="word-phonetic">${escHtml(word.phonetic || '')} <span class="pos-tag">${escHtml(word.pos)}</span></div>
            </div>
            <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(word.word)}" aria-label="발음 듣기">
              <span class="bsh-icon">🔊</span>
              <strong>발음 듣기</strong>
              <span class="bsh-key">단축키 R</span>
            </button>
          </div>
          <p class="prompt-caption">알맞은 한국어 뜻을 고르세요 (키보드 1~4)</p>
          <div class="options-grid">
            ${this.currentOptions
              .map((opt, i) => {
                let cls = 'option-btn';
                if (this.answered) {
                  if (opt.id === word.id) cls += ' opt-correct';
                  else if (this.lastResult?.userTypedText === opt.meaning) cls += ' opt-wrong';
                }
                return `
                  <button type="button" class="${cls}" data-choice-id="${escHtml(opt.id)}" data-choice-meaning="${escHtml(opt.meaning)}" ${this.answered ? 'disabled' : ''}>
                    <span class="opt-num">${i + 1}</span>
                    <span class="opt-text">${escHtml(opt.meaning)}</span>
                  </button>
                `;
              })
              .join('')}
          </div>
        </div>
      `;
    }

    renderCloze(word) {
      const { escHtml, maskWordInSentence } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const expectedAnswer = SRS.getClozeAnswer(word);
      const masked = maskWordInSentence(word.exampleEn, word.word, expectedAnswer);
      const inflectedNote = expectedAnswer.toLowerCase() !== word.word.toLowerCase()
        ? `<span class="inflect-hint">문맥에 맞는 활용형으로 입력하세요 (원형: ${escHtml(word.word)})</span>`
        : '';

      return `
        <div class="mode-cloze">
          <div class="cloze-header-row">
            <span class="prompt-caption">빈칸에 들어갈 알맞은 형태를 완성하세요</span>
            ${!this.answered ? `
              <div class="segmented-mini">
                <button type="button" class="seg-btn ${this.clozeInputType === 'choice' ? 'active' : ''}" data-cloze-type="choice">4지선다</button>
                <button type="button" class="seg-btn ${this.clozeInputType === 'type' ? 'active' : ''}" data-cloze-type="type">직접 입력</button>
              </div>
            ` : ''}
          </div>
          <div class="cloze-sentence-box">
            <p class="cloze-en">${masked}</p>
            <p class="cloze-ko">${escHtml(word.exampleKo || '')}</p>
            <div class="cloze-sub-hint"><span class="pos-tag">${escHtml(word.pos)}</span> 뜻: <strong>${escHtml(word.meaning)}</strong> ${this.clozeInputType === 'type' ? inflectedNote : ''}</div>
          </div>
          ${this.clozeInputType === 'choice' ? `
            <div class="options-grid">
              ${this.currentOptions
                .map((opt, i) => {
                  const displayWord = opt.id === word.id ? expectedAnswer : opt.word;
                  let cls = 'option-btn cloze-word-opt';
                  if (this.answered) {
                    cls += ' opt-answered';
                    if (opt.id === word.id) cls += ' opt-correct';
                    else if (this.lastResult?.userTypedText === displayWord) cls += ' opt-wrong';
                  }
                  return `
                    <button type="button" class="${cls}" data-choice-id="${escHtml(opt.id)}" data-choice-meaning="${escHtml(displayWord)}" data-speak-word="${escHtml(displayWord)}" title="클릭하면 발음이 재생됩니다">
                      <span class="opt-num">${i + 1}</span>
                      <span class="opt-text mono-word">${escHtml(displayWord)}</span>
                      <span class="opt-speak-hint" aria-hidden="true">🔊</span>
                    </button>
                  `;
                })
                .join('')}
            </div>
          ` : this.renderTypingForm(word, '문장에 알맞은 영단어 형태 입력', expectedAnswer)}
        </div>
      `;
    }

    renderSpelling(word, progress) {
      const { escHtml, renderLetterSlots, getSpellingHintPolicy } = root.WordRecall.UI;
      const stage = progress ? (progress.stage || 0) : 0;
      const policy = getSpellingHintPolicy(stage);
      const slotOpts = {
        revealFirst: policy.revealFirst,
        revealLast: policy.revealLast
      };
      return `
        <div class="mode-spelling">
          <div class="spelling-prompt-box spelling-with-speak">
            <div class="fc-hero-spacer" aria-hidden="true"></div>
            <div class="spelling-prompt-center">
              <span class="pos-tag">${escHtml(word.pos)}</span>
              <div class="spelling-meaning">${escHtml(word.meaning)}</div>
              <div class="letter-slots">${renderLetterSlots(word.word, slotOpts)}</div>
              <div class="spelling-tier-strip" title="${escHtml(policy.label)}">
                <span class="sts-step ${policy.tier === 'first_last' ? 'active' : ''}">신규·10분: 첫+끝 글자</span>
                <span class="sts-arrow">→</span>
                <span class="sts-step ${policy.tier === 'first_only' ? 'active' : ''}">1~3일: 첫 글자</span>
                <span class="sts-arrow">→</span>
                <span class="sts-step ${policy.tier === 'none' ? 'active' : ''}">7일+: 미제공</span>
              </div>
              <div class="spelling-hint-tools">
                ${!this.answered && !this.hintUsed ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-use-hint">💡 암기 연상 힌트 보기</button>' : ''}
              </div>
              ${this.hintUsed ? `<div class="hint-callout">💡 ${escHtml(word.mnemonic || word.etymology || '뜻과 발음을 떠올려 철자를 완성해 보세요.')}</div>` : ''}
            </div>
            <div class="fc-hero-right">
              <button type="button" class="btn-speak-hero speak-btn" data-speak="${escHtml(word.word)}" aria-label="발음 듣기">
                <span class="bsh-icon">🔊</span>
                <strong>발음 듣기</strong>
                <span class="bsh-key">단축키 R</span>
              </button>
            </div>
          </div>
          ${this.renderTypingForm(word, '영단어 철자를 입력하세요', word.word)}
        </div>
      `;
    }

    renderDictation(word) {
      const { escHtml, renderLetterSlots } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const ttsOk = root.WordRecall.Speech.isTTSSupported();
      const rate = this.app.state.settings.ttsRate || 0.95;
      const hasEx = SRS.hasValidClozeExample(word);
      return `
        <div class="mode-dictation">
          <div class="dictation-console">
            <div class="dictation-controls">
              <button type="button" class="btn btn-primary speak-btn" data-speak="${escHtml(word.word)}">🔊 단어 다시 듣기 (R)</button>
              ${hasEx ? `<button type="button" class="btn btn-secondary speak-btn" data-speak="${escHtml(word.exampleEn)}">🎧 예문 듣기</button>` : ''}
              <div class="speed-group" aria-label="재생 속도">
                <button type="button" class="speed-btn ${rate <= 0.8 ? 'active' : ''}" data-rate="0.75">0.75x</button>
                <button type="button" class="speed-btn ${rate > 0.8 && rate <= 1.05 ? 'active' : ''}" data-rate="0.95">1.0x</button>
                <button type="button" class="speed-btn ${rate > 1.05 ? 'active' : ''}" data-rate="1.15">1.15x</button>
              </div>
            </div>
            ${!ttsOk ? `<div class="fallback-notice">현재 브라우저에서 음성 합성(TTS)을 사용할 수 없어 발음기호와 뜻 힌트로 대체합니다: <strong>${escHtml(word.phonetic || word.meaning)}</strong></div>` : ''}
            <div class="letter-slots">${renderLetterSlots(word.word, this.hintUsed)}</div>
            <div class="spelling-hint-tools">
              <span class="pos-tag">${escHtml(word.pos)}</span>
              ${this.hintUsed
                ? `<span class="hint-inline">뜻 힌트: <strong>${escHtml(word.meaning)}</strong></span>`
                : (!this.answered ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-use-hint">💡 뜻 & 첫 글자 힌트 보기</button>' : '')}
            </div>
          </div>
          ${this.renderTypingForm(word, '들은 영단어 철자를 입력하세요', word.word)}
        </div>
      `;
    }

    renderTypingForm(word, placeholder, expectedText) {
      const { escHtml, renderSpellingDiff } = root.WordRecall.UI;
      const target = expectedText || word.word;
      if (this.answered) {
        return this.lastResult?.isCorrect
          ? `<div class="typed-exact-ok">정확한 정답: <strong>${escHtml(target)}</strong></div>`
          : renderSpellingDiff(target, this.lastResult?.userTypedText || '');
      }
      return `
        <form class="typing-form" id="typing-answer-form" autocomplete="off">
          <input type="text" id="typing-input" class="typing-input" placeholder="${escHtml(placeholder)}" autocapitalize="off" autocorrect="off" spellcheck="false" autofocus />
          <div class="typing-actions">
            <button type="button" class="btn btn-ghost" id="btn-give-up">모르겠어요</button>
            <button type="submit" class="btn btn-primary">정답 확인</button>
          </div>
        </form>
      `;
    }

    renderShadowing(word) {
      const { escHtml } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const sttSupported = root.WordRecall.Speech.isSTTSupported();
      const hasEx = SRS.hasValidClozeExample(word);

      return `
        <div class="mode-shadowing">
          <div class="word-hero-row">
            <div>
              <div class="word-hero speak-word-clickable" data-speak-word="${escHtml(word.word)}" title="클릭해서 발음 듣기">${escHtml(word.word)}</div>
              <div class="word-phonetic">${escHtml(word.phonetic || '')} <span class="pos-tag">${escHtml(word.pos)}</span> · ${escHtml(word.meaning)}</div>
            </div>
            <div class="shadow-audio-btns">
              <button type="button" class="btn btn-secondary speak-btn" data-speak="${escHtml(word.word)}">🔊 단어 듣기</button>
              ${hasEx ? `<button type="button" class="btn btn-ghost speak-btn" data-speak="${escHtml(word.exampleEn)}">🔊 예문 듣기</button>` : ''}
            </div>
          </div>

          ${hasEx ? `
            <div class="shadow-script-box">
              <div class="shadow-en dict-sentence">${root.WordRecall.UI.annotateSentence(word.exampleEn)}</div>
              <div class="shadow-ko">${escHtml(word.exampleKo || '')}</div>
              <div class="dict-hover-hint">💡 문장 속 단어나 숙어에 마우스를 올리면 뜻·품사·발음 정보를 바로 볼 수 있어요 (클릭 시 발음 재생)</div>
            </div>
          ` : `
            <div class="fallback-notice">이 단어는 예문이 등록되지 않아 <strong>단어 발음 쉐도잉</strong>으로 진행합니다.</div>
          `}

          ${!this.answered ? `
            <div class="shadow-action-area">
              ${sttSupported && !this.sttFallbackMode ? `
                <div class="stt-box">
                  <button type="button" class="btn ${this.sttListening ? 'btn-danger' : 'btn-primary'} btn-lg" id="btn-stt-toggle">
                    ${this.sttListening ? '⏹️ 듣는 중... 크게 따라 말하세요' : '🎙️ 마이크 켜고 따라 말하기 (자동 채점)'}
                  </button>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-switch-self-eval">마이크 없이 자기 평가로 전환</button>
                </div>
              ` : `
                <div class="fallback-notice">
                  ${this.sttErrorMsg
                    ? `음성 인식 전환 안내 (${escHtml(this.sttErrorMsg)}): 큰 소리로 2번 따라 읽은 뒤 자기 평가로 기록하세요.`
                    : '음성 인식(STT) 미지원 또는 자기 평가 모드입니다. TTS를 듣고 큰 소리로 따라 말한 뒤 스스로 평가하세요.'}
                </div>
              `}

              ${this.sttResult ? `
                <div class="stt-result-card">
                  <div>인식된 발음: <strong>"${escHtml(this.sttResult.transcript)}"</strong></div>
                  <div>발음 일치도: <strong>${this.sttResult.score}%</strong></div>
                </div>
              ` : ''}

              <div class="self-grade-row">
                <button type="button" class="btn btn-danger-soft" id="btn-shadow-retry">다시 연습 필요 (오답 기록)</button>
                <button type="button" class="btn btn-secondary" id="btn-shadow-ok">조금 어색하지만 읽음 (통과)</button>
                <button type="button" class="btn btn-success" id="btn-shadow-great">자연스럽게 따라 말함 (정답)</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;
    }

    renderFeedbackBanner(word) {
      const { escHtml } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const r = this.lastResult;
      const rew = r.reward;
      const stageDef = SRS.STAGES[r.reviewResult.newStage];

      // C-01: Early practice feedback banner (explicitly explains preserved schedule on wrong answer too)
      if (r.reviewResult.isEarlyPractice) {
        return `
          <div class="feedback-banner fb-early">
            <div class="fb-main">
              <strong>${r.isCorrect ? '자유 연습 정답!' : '자유 연습 오답 (기존 복습 예약 유지)'}</strong>
              <span>${escHtml(rew.reason)} · 기존 예정 복습: <strong>${escHtml(SRS.formatRelativeDue(r.reviewResult.nextReviewAt, r.reviewResult.newStage))}</strong></span>
            </div>
            <div class="fb-rewards">
              <span class="xp-badge capped">+0 XP (자유 연습)</span>
              <span class="next-due-badge">예약·단계 유지 (${stageDef.label})</span>
            </div>
          </div>
        `;
      }

      if (r.isCorrect) {
        return `
          <div class="feedback-banner fb-correct">
            <div class="fb-main">
              <strong>정답입니다! ${r.reviewResult.graduatedIntensive ? '🎉 집중 공략 졸업!' : ''}</strong>
              <span>${escHtml(rew.reason)}</span>
            </div>
            <div class="fb-rewards">
              <span class="xp-badge ${rew.xpGained === 0 ? 'capped' : ''}">+${rew.xpGained} XP</span>
              ${rew.coinsGained > 0 ? `<span class="coin-badge">+${rew.coinsGained} 코인</span>` : ''}
              ${rew.combo >= 2 ? `<span class="combo-badge">🔥 ${rew.combo} 콤보</span>` : ''}
              <span class="next-due-badge">→ ${stageDef.label} 단계</span>
            </div>
          </div>
        `;
      }

      const relearnTarget = r.reviewResult.progress.relearningTargetStage;
      const targetLabel = typeof relearnTarget === 'number' ? SRS.STAGES[relearnTarget].label : '1일';
      return `
        <div class="feedback-banner fb-wrong">
          <div class="fb-main">
            <strong>아쉽지만 오답! (XP 차감 없음)</strong>
            <span>정답: <b>${escHtml(word.word)}</b> — ${escHtml(word.meaning)} · 10분 뒤 재성공 시 <strong>${targetLabel}</strong> 간격으로 재정착합니다.</span>
          </div>
          <div class="fb-rewards">
            <span class="stage-drop-badge">10분 재학습 대기</span>
            ${r.reviewResult.becameIntensive ? '<span class="intensive-tag">집중 공략 등록됨</span>' : ''}
          </div>
        </div>
      `;
    }

    renderSummary(completedCleanly, bossReward) {
      const { escHtml } = root.WordRecall.UI;
      const total = this.correctCount + this.wrongCount;
      const acc = total > 0 ? Math.round((this.correctCount / total) * 100) : 100;

      const miniTestPassed = !this.isMiniTest || acc >= 70;
      const bossDefeated = !this.isBoss || this.bossHp <= 0;

      let headline = '세션 완료!';
      if (this.isNewStudy) headline = '신규 단어 익히기 완료!';
      else if (this.isMiniTest) {
        headline = miniTestPassed
          ? `미니 테스트 통과! (${acc}%) 🎉`
          : `미니 테스트 미통과 (${acc}% · 70% 이상 재도전 필요)`;
      } else if (this.isBoss) {
        headline = bossDefeated ? '보스 격파 성공! 🎉' : '보스전 패배 — 방패가 소진되었습니다';
      } else if (this.isMinMission) {
        headline = '바쁜 날 5분 최소 미션 완료! ⚡ 연속 출석 방어 성공!';
      } else if (this.isBedtime) {
        headline = completedCleanly ? '저녁 자기 전 5분 복습 완료! 🌙' : '5분 타이머 종료! 오늘 저녁 복습 수고했어요 🌙';
      }

      const hasNextGuidedStep = Boolean(
        this.guided && this.guided.currentIndex + 1 < this.guided.steps.length
      );
      const nextGuidedStep = hasNextGuidedStep
        ? this.guided.steps[this.guided.currentIndex + 1]
        : null;
      const isFinalGuidedStep = Boolean(
        this.guided && this.guided.currentIndex + 1 >= this.guided.steps.length
      );
      const allWrongForRetry = [...this.sessionWrongWords, ...this.sessionEarlyWrongWords];

      const standaloneBonus = (!this.guided && this.offerStageBonus && !this.isNewStudy && root.WordRecall.Daily && typeof root.WordRecall.Daily.pickStageInterleaveActivity === 'function')
        ? root.WordRecall.Daily.pickStageInterleaveActivity(
            this.app.getActiveWords(),
            this.app.getActiveProgressMap(),
            {
              recentWordIds: this.words.map((w) => w.id),
              lastActivityId: this.app.lastStandaloneBonusId || null,
              stagePrefix: '단계 마무리 랜덤 미션'
            }
          )
        : null;

      this.container.innerHTML = `
        <div class="summary-card">
          <div class="summary-header">
            <h2>${headline}</h2>
            <p>${escHtml(this.title)}</p>
          </div>

          ${!this.isNewStudy ? `
            <div class="summary-metrics">
              <div class="metric-tile"><span>정답 / 전체</span><strong>${this.correctCount} / ${total}</strong></div>
              <div class="metric-tile"><span>정답률</span><strong>${acc}%</strong></div>
              <div class="metric-tile accent-xp"><span>획득 XP</span><strong>+${this.xpTotal} XP</strong></div>
              <div class="metric-tile accent-coin"><span>획득 코인</span><strong>+${this.coinsTotal}</strong></div>
            </div>
          ` : `
            <div class="summary-note">방금 본 ${this.words.length}개 단어를 바로 미니 테스트로 인출해 기억에 고정합니다!</div>
          `}

          ${this.isMiniTest && !miniTestPassed ? `
            <div class="early-practice-notice">
              ⚠️ 미니 테스트는 <strong>70% 이상</strong> 맞혀야 완료로 인정됩니다. 틀린 단어를 한 번 더 확인하고 재도전해 주세요!
            </div>
          ` : ''}

          ${this.isBoss && !bossDefeated ? `
            <div class="early-practice-notice">
              🛡️ 보스 HP가 <strong>${this.bossHp}</strong> 남았습니다. 격파 완료로 인정되지 않았으니 약점 단어를 복습한 뒤 다시 도전해 보세요!
            </div>
          ` : ''}

          ${bossReward ? `
            <div class="boss-reward-callout">
              ${bossReward.alreadyClaimed
                ? '이미 이번 주기 보스 격파 보상을 수령했습니다. (실전 연습 완료!)'
                : `보스 격파 특별 보상: <strong>+${bossReward.xpGained} XP</strong>, <strong>+${bossReward.coinsGained} 코인</strong> 지급!`}
            </div>
          ` : ''}

          ${this.sessionWrongWords.length > 0 ? `
            <div class="summary-wrong-list">
              <h4>10분 뒤 재출제 예약된 단어 (${this.sessionWrongWords.length}개)</h4>
              <div class="wrong-chips">
                ${this.sessionWrongWords.map((w) => `<span class="wrong-chip"><b>${escHtml(w.word)}</b> ${escHtml(w.meaning)}</span>`).join('')}
              </div>
            </div>
          ` : ''}

          ${this.sessionEarlyWrongWords.length > 0 ? `
            <div class="summary-wrong-list summary-early-wrong">
              <h4>자유 연습 오답 — 기존 복습 예약 유지 (${this.sessionEarlyWrongWords.length}개)</h4>
              <p class="tiny-hint">예약 시각 전 자유 연습에서 틀린 단어는 10분 재출제로 바뀌지 않고 기존 복습 예약 시각과 단계가 그대로 유지됩니다.</p>
              <div class="wrong-chips">
                ${this.sessionEarlyWrongWords.map((w) => `<span class="wrong-chip"><b>${escHtml(w.word)}</b> ${escHtml(w.meaning)}</span>`).join('')}
              </div>
            </div>
          ` : ''}

          ${hasNextGuidedStep ? `
            <div class="auto-advance-banner">
              <div>
                <strong>다음 단계로 자동 이동 중: ${escHtml(nextGuidedStep.title)}</strong>
                <p><strong id="auto-adv-sec">3</strong>초 후 자동으로 시작됩니다. 흐름을 끊지 말고 끝까지 가요!</p>
              </div>
              <button type="button" class="btn btn-primary btn-lg" id="btn-summary-done">지금 바로 다음 단계 →</button>
            </div>
          ` : (isFinalGuidedStep ? `
            <div class="auto-advance-banner">
              <div>
                <strong>${miniTestPassed && bossDefeated ? '마지막 단계 완료! 결과 리포트로 이동합니다...' : '코스 마지막 단계 종료 — 결과를 확인하세요'}</strong>
                <p><strong id="auto-adv-sec">3</strong>초 후 코스 결과 리포트 화면이 열립니다.</p>
              </div>
              <button type="button" class="btn btn-success btn-lg" id="btn-summary-done">코스 결과 확인하기</button>
            </div>
          ` : `
            ${standaloneBonus ? `
              <div class="auto-advance-banner stage-bonus-callout">
                <div>
                  <strong>🎲 단계 마무리 랜덤 게임·훈련: ${escHtml(standaloneBonus.icon)} ${escHtml(standaloneBonus.label)}</strong>
                  <p>방금 학습한 단어와 이전에 배운 단어 ${standaloneBonus.words.length}개가 섞여서 바로 이어집니다!</p>
                </div>
                <button type="button" class="btn btn-primary btn-lg" id="btn-launch-stage-bonus">▶ 바로 시작하기</button>
              </div>
            ` : ''}
            <div class="summary-actions">
              ${this.isNewStudy ? '<button type="button" class="btn btn-primary btn-lg" id="btn-start-minitest">바로 미니 테스트 시작</button>' : ''}
              ${allWrongForRetry.length > 0 && !this.isNewStudy ? '<button type="button" class="btn btn-secondary" id="btn-retry-wrongs">틀린 단어 자유 연습으로 한 번 더 보기</button>' : ''}
              <button type="button" class="btn ${this.isNewStudy || standaloneBonus ? 'btn-ghost' : 'btn-primary'} btn-lg" id="btn-summary-done">돌아가기</button>
            </div>
          `)}
        </div>
      `;

      const proceed = () => {
        this.clearTimers();
        this.onFinish({
          completed: true,
          mode: this.mode,
          title: this.title,
          setIndex: this.setIndex,
          wordIds: this.words.map((w) => w.id),
          passed: miniTestPassed,
          bossDefeated,
          accuracy: acc,
          correctCount: this.correctCount,
          wrongCount: this.wrongCount
        });
      };

      this.container.querySelector('#btn-summary-done')?.addEventListener('click', proceed);
      this.container.querySelector('#btn-launch-stage-bonus')?.addEventListener('click', () => {
        this.clearTimers();
        this.onFinish({
          completed: true,
          mode: this.mode,
          title: this.title,
          setIndex: this.setIndex,
          wordIds: this.words.map((w) => w.id),
          passed: miniTestPassed,
          bossDefeated,
          accuracy: acc,
          correctCount: this.correctCount,
          wrongCount: this.wrongCount,
          launchStageBonus: standaloneBonus
        });
      });

      if (hasNextGuidedStep || isFinalGuidedStep) {
        this.autoAdvanceCountdown = 3;
        this.autoAdvanceTimer = setInterval(() => {
          this.autoAdvanceCountdown -= 1;
          const el = this.container?.querySelector('#auto-adv-sec');
          if (el) el.textContent = String(Math.max(0, this.autoAdvanceCountdown));
          if (this.autoAdvanceCountdown <= 0) {
            proceed();
          }
        }, 1000);
      }

      this.container.querySelector('#btn-start-minitest')?.addEventListener('click', () => {
        this.onFinish({ startMiniTest: true, setIndex: this.setIndex });
      });

      this.container.querySelector('#btn-retry-wrongs')?.addEventListener('click', () => {
        const retryWords = root.WordRecall.SRS.shuffle(allWrongForRetry);
        this.words = retryWords;
        this.index = 0;
        this.correctCount = 0;
        this.wrongCount = 0;
        this.xpTotal = 0;
        this.coinsTotal = 0;
        this.sessionWrongWords = [];
        this.sessionEarlyWrongWords = [];
        this.summaryShown = false;
        if (this.isBoss) {
          this.bossMaxHp = retryWords.length;
          this.bossHp = this.bossMaxHp;
          this.playerShield = this.playerMaxShield;
        }
        this.prepareCurrentCard();
        this.render();
      });
    }

    showEmptyInputAlert(inputEl) {
      const existing = document.getElementById('empty-input-alert-modal');
      if (existing) existing.remove();

      if (inputEl) {
        inputEl.classList.remove('input-shake');
        void inputEl.offsetWidth;
        inputEl.classList.add('input-shake');
      }

      const overlay = document.createElement('div');
      overlay.id = 'empty-input-alert-modal';
      overlay.className = 'modal-backdrop';
      overlay.innerHTML = `
        <div class="abort-modal alert-modal-compact" role="alertdialog" aria-modal="true" aria-labelledby="empty-alert-title">
          <div class="alert-emoji">✏️</div>
          <h3 id="empty-alert-title">정답을 먼저 입력해 주세요!</h3>
          <p>아직 영단어를 입력하지 않았어요.<br/>철자를 적은 뒤 <strong>[정답 확인]</strong>을 누르거나, 정말 모를 때는 <strong>[모르겠어요]</strong> 버튼을 눌러주세요.</p>
          <div class="abort-modal-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-empty-alert-ok">확인 (입력하러 가기)</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      const close = () => {
        overlay.remove();
        setTimeout(() => inputEl?.focus(), 20);
      };

      const okBtn = overlay.querySelector('#btn-empty-alert-ok');
      okBtn?.addEventListener('click', close);
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) close();
      });
      setTimeout(() => okBtn?.focus(), 20);
    }

    bindEvents(word, effMode) {
      const c = this.container;
      c.querySelector('#btn-session-exit')?.addEventListener('click', () => {
        if (this.app && typeof this.app.savePausedSession === 'function') {
          this.app.savePausedSession(this);
          root.WordRecall.UI.showToast('멈춘 위치를 저장했습니다. 홈에서 바로 이어서 시작할 수 있어요!', 'info');
        }
        this.destroy();
        this.onFinish({ cancelled: true });
      });

      c.querySelector('#btn-guided-abort')?.addEventListener('click', () => {
        if (this.guided && typeof this.guided.onAbortRequest === 'function') {
          this.guided.onAbortRequest();
        }
      });

      c.querySelectorAll('.speak-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const text = btn.getAttribute('data-speak');
          root.WordRecall.Speech.speak(text, this.app.state.settings.ttsRate);
        });
      });

      c.querySelector('#btn-next-card')?.addEventListener('click', () => this.nextCard());

      if (this.isNewStudy) {
        c.querySelector('#btn-study-next')?.addEventListener('click', () => this.nextCard());
        return;
      }

      c.querySelector('#btn-fc-reveal')?.addEventListener('click', () => {
        this.clearFlashcardTimer();
        this.revealed = true;
        this.render();
      });
      c.querySelector('#btn-fc-correct')?.addEventListener('click', () => this.submitAnswer(true));
      c.querySelector('#btn-fc-wrong')?.addEventListener('click', () => this.submitAnswer(false));

      c.querySelectorAll('[data-choice-id]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const speakWord = btn.getAttribute('data-speak-word');
          if (speakWord) {
            root.WordRecall.Speech.speak(speakWord, this.app.state.settings.ttsRate);
          }
          if (this.answered) return;
          const chosenId = btn.getAttribute('data-choice-id');
          const chosenText = btn.getAttribute('data-choice-meaning');
          this.submitAnswer(chosenId === word.id, chosenText);
        });
      });

      c.querySelectorAll('[data-cloze-type]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.clozeInputType = btn.getAttribute('data-cloze-type');
          this.render();
        });
      });

      c.querySelector('#btn-use-hint')?.addEventListener('click', () => {
        this.hintUsed = true;
        this.render();
      });

      c.querySelectorAll('[data-rate]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const rate = parseFloat(btn.getAttribute('data-rate'));
          this.app.state.settings.ttsRate = rate;
          this.app.save();
          root.WordRecall.Speech.speak(word.word, rate);
          this.render();
        });
      });

      const form = c.querySelector('#typing-answer-form');
      if (form) {
        const input = c.querySelector('#typing-input');
        setTimeout(() => input?.focus(), 30);
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const typed = (input?.value || '').trim();
          if (!typed) {
            root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
            this.showEmptyInputAlert(input);
            return;
          }
          let ok = false;
          if (effMode === 'cloze') {
            // I-05: Grade against sentence-appropriate inflected clozeAnswer (e.g., "attributed")
            ok = root.WordRecall.SRS.checkClozeAnswer(word, typed);
          } else {
            const normTyped = typed.toLowerCase().replace(/\s+/g, ' ');
            const normTarget = word.word.toLowerCase().replace(/\s+/g, ' ').trim();
            ok = normTyped === normTarget;
          }
          this.submitAnswer(ok, typed);
        });
        c.querySelector('#btn-give-up')?.addEventListener('click', () => {
          this.submitAnswer(false, (input?.value || '').trim());
        });
      }

      c.querySelector('#btn-switch-self-eval')?.addEventListener('click', () => {
        this.stopRecognition();
        this.sttFallbackMode = true;
        this.render();
      });

      c.querySelector('#btn-stt-toggle')?.addEventListener('click', () => {
        if (this.sttListening) {
          this.stopRecognition();
          this.render();
          return;
        }
        this.sttListening = true;
        this.render();
        const hasEx = root.WordRecall.SRS.hasValidClozeExample(word);
        this.recognition = root.WordRecall.Speech.startListening({
          onResult: (alts) => {
            this.sttListening = false;
            let bestScore = 0;
            let bestText = alts[0] || '';
            for (const alt of alts) {
              const sWord = root.WordRecall.Speech.scoreSpeechSimilarity(word.word, alt);
              const sEx = hasEx ? root.WordRecall.Speech.scoreSpeechSimilarity(word.exampleEn, alt) : 0;
              const score = Math.max(sWord, sEx);
              if (score > bestScore) {
                bestScore = score;
                bestText = alt;
              }
            }
            this.sttResult = { transcript: bestText, score: bestScore };
            if (bestScore >= 75) {
              this.submitAnswer(true, bestText);
            } else {
              this.render();
            }
          },
          onError: (err) => {
            this.sttListening = false;
            this.sttFallbackMode = true;
            this.sttErrorMsg = err === 'not-allowed' ? '마이크 권한 미허용' : err;
            this.render();
          },
          onEnd: () => {
            if (this.sttListening) {
              this.sttListening = false;
              this.render();
            }
          }
        });
      });

      c.querySelector('#btn-shadow-retry')?.addEventListener('click', () => this.submitAnswer(false));
      c.querySelector('#btn-shadow-ok')?.addEventListener('click', () => this.submitAnswer(true));
      c.querySelector('#btn-shadow-great')?.addEventListener('click', () => this.submitAnswer(true));
    }
  }

  const api = { TrainingSession };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Modes = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
