(function (root) {
  'use strict';

  /**
   * Reading Comprehension (📖 영어 지문 독해) & Listening Assessment (🎧 영어 듣기 평가)
   * - Monthly auto-rotating 24-passage Reading + 24-item Listening bank (updates every month!)
   * - Multi-stage progression (1단계 → 2단계 → 3단계 → 전체 보기) with clear Stage Completion & Next-Step guidance
   * - Uses offline Hover Dictionary (`UI.annotateSentence`) on every passage & script sentence
   * - Multi-speaker Web Speech TTS for Listening Evaluation (zero paid APIs)
   * - Integrated with Live O/X Scoreboard, XP/Coin rewards, Attendance, and StudyTimer!
   */
  class ComprehensionController {
    constructor(app) {
      this.app = app;
      this.container = null;
      this.tab = 'reading'; // 'reading' | 'listening'
      this.packScope = 'active'; // 'active' | 'all'
      this.readingStage = 1; // 1 | 2 | 3 | ... | 'all'
      this.listeningStage = 1; // 1 | 2 | 3 | ... | 'all'
      this.readingCompletedView = false;
      this.listeningCompletedView = false;

      // Reading state
      this.readingIdx = 0;
      this.readingAnswers = {}; // { [questionId]: selectedIdx }
      this.readingRewarded = {}; // { [questionId]: true }
      this.showReadingKo = false;
      this.readingRate = 0.95;
      this.readingPlaying = false;
      this.readingActivePara = -1;

      // Listening state
      this.listeningIdx = 0;
      this.listeningAnswers = {}; // { [itemId]: selectedIdx }
      this.listeningRewarded = {}; // { [itemId]: true }
      this.listeningScriptOpen = {}; // { [itemId]: boolean }
      this.listeningPlays = {}; // { [itemId]: count }
      this.listeningRate = 0.95;
      this.listeningPlaying = false;
      this.listeningActiveLine = -1;
      this.stopAudioFn = null;

      // Live session scoreboard stats
      this.correctCount = 0;
      this.wrongCount = 0;
      this.xpTotal = 0;
      this.coinsTotal = 0;
      this.historyLog = [];
    }

    stopAudio() {
      if (typeof this.stopAudioFn === 'function') {
        this.stopAudioFn();
        this.stopAudioFn = null;
      }
      root.WordRecall.Speech.stopSpeaking();
      this.readingPlaying = false;
      this.readingActivePara = -1;
      this.listeningPlaying = false;
      this.listeningActiveLine = -1;
    }

    destroy() {
      this.stopAudio();
    }

    getReadingBatch() {
      const Data = root.WordRecall.ComprehensionData;
      const pid = this.packScope === 'all' ? 'all' : this.app.state.activePackId;
      if (!Data) return { items: [], stage: 1, totalStages: 1, totalInPool: 0, edition: { label: '', daysUntilNextUpdate: 30, totalReadingPool: 0, totalListeningPool: 0 } };
      return Data.getMonthlyReadingBatch(pid, this.readingStage);
    }

    getListeningBatch() {
      const Data = root.WordRecall.ComprehensionData;
      const pid = this.packScope === 'all' ? 'all' : this.app.state.activePackId;
      if (!Data) return { items: [], stage: 1, totalStages: 1, totalInPool: 0, edition: { label: '', daysUntilNextUpdate: 30, totalReadingPool: 0, totalListeningPool: 0 } };
      return Data.getMonthlyListeningBatch(pid, this.listeningStage);
    }

    getPassages() {
      return this.getReadingBatch().items;
    }

    getListeningList() {
      return this.getListeningBatch().items;
    }

    awardComprehensionResult(isCorrect, labelTitle, detailSub, kindTag) {
      const profile = this.app.state.profile;
      const Rewards = root.WordRecall.Rewards;
      const SRS = root.WordRecall.SRS;
      const todayKey = SRS.getDateKey();

      if (!profile.dailyLogs) profile.dailyLogs = {};
      if (!profile.dailyLogs[todayKey]) {
        profile.dailyLogs[todayKey] = { reviewed: 0, newLearned: 0, correct: 0, answered: 0, xpEarned: 0 };
      }

      profile.totalAnswered = (profile.totalAnswered || 0) + 1;
      profile.dailyLogs[todayKey].answered = (profile.dailyLogs[todayKey].answered || 0) + 1;

      let xpGain = 0;
      let coinGain = 0;
      if (isCorrect) {
        xpGain = kindTag === 'listening' ? 22 : 20;
        coinGain = 3;
        profile.totalCorrect = (profile.totalCorrect || 0) + 1;
        profile.dailyLogs[todayKey].correct = (profile.dailyLogs[todayKey].correct || 0) + 1;
        profile.dailyLogs[todayKey].xpEarned = (profile.dailyLogs[todayKey].xpEarned || 0) + xpGain;
        profile.xp = (profile.xp || 0) + xpGain;
        profile.coins = (profile.coins || 0) + coinGain;
        profile.combo = (profile.combo || 0) + 1;
        profile.bestCombo = Math.max(profile.bestCombo || 0, profile.combo);
        this.correctCount += 1;
        this.xpTotal += xpGain;
        this.coinsTotal += coinGain;
        root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, profile.combo);
      } else {
        profile.combo = 0;
        this.wrongCount += 1;
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
      }

      if (Rewards && typeof Rewards.recordLearningAttendanceAction === 'function') {
        Rewards.recordLearningAttendanceAction(profile, Date.now());
      }

      this.historyLog.unshift({
        num: this.historyLog.length + 1,
        word: labelTitle,
        meaning: detailSub,
        isCorrect,
        xpGained: xpGain
      });

      this.app.save();
      this.app.syncDailyAdminReport(false);
      this.app.updateHud();
    }

    renderStageCompleteCard(kind, batch) {
      const { escHtml } = root.WordRecall.UI;
      const isReading = kind === 'reading';
      const items = batch.items;
      const stageLabel = batch.stage === 'all' ? '전체 회차' : `${batch.stage}단계`;
      const hasNextStage = batch.stage !== 'all' && batch.stage < batch.totalStages;
      const nextStageNum = hasNextStage ? batch.stage + 1 : null;

      let totalQ = 0;
      let correctQ = 0;
      const wrongList = [];

      if (isReading) {
        items.forEach((p, pi) => {
          p.questions.forEach((q, qi) => {
            totalQ += 1;
            const ans = this.readingAnswers[q.id];
            if (ans === q.answerIndex) correctQ += 1;
            else wrongList.push({ label: `지문 ${pi + 1} · Q${qi + 1}`, title: `${p.title} (${q.typeLabel})`, jumpIdx: pi });
          });
        });
      } else {
        items.forEach((it, idx) => {
          totalQ += 1;
          const ans = this.listeningAnswers[it.id];
          if (ans === it.answerIndex) correctQ += 1;
          else wrongList.push({ label: `${idx + 1}번`, title: it.title, jumpIdx: idx });
        });
      }

      const stageAcc = totalQ > 0 ? Math.round((correctQ / totalQ) * 100) : 0;
      const mood = stageAcc >= 80 ? 'excited' : 'happy';

      return `
        <div class="session-card comp-complete-card">
          <div class="summary-header">
            <div class="trophy-hero">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderCoachMascot(mood, 100) : '🏆'}</div>
            <div class="comp-badges" style="justify-content:center; margin-bottom:8px;">
              <span class="stage-pill" style="--stage-color:#2563EB">${escHtml(batch.edition.label)}</span>
              <span class="pos-tag">${isReading ? '📖 영어 지문 독해' : '🎧 영어 듣기 평가'} · ${escHtml(stageLabel)} 완료</span>
            </div>
            <h2>${isReading ? '영어 지문 독해' : '영어 듣기 평가'} ${escHtml(stageLabel)} 완주! 🎉</h2>
            <p>${hasNextStage
              ? `멋지게 끝까지 풀었어요! 바로 <strong>${nextStageNum}단계</strong>로 이어서 도전하거나, ${isReading ? '듣기 평가' : '지문 독해'}·오늘 할 일로 이동할 수 있습니다.`
              : `이번 팩의 모든 단계를 완주했습니다! 매월 1일(${escHtml(batch.edition.nextUpdateDateKey)})에 새 월간 세트로 자동 교체됩니다.`}</p>
          </div>

          <div class="summary-metrics">
            <div class="metric-tile"><span>이번 단계 정답</span><strong>${correctQ} / ${totalQ}</strong></div>
            <div class="metric-tile"><span>이번 단계 정답률</span><strong>${stageAcc}%</strong></div>
            <div class="metric-tile accent-xp"><span>세션 누적 XP</span><strong>+${this.xpTotal} XP</strong></div>
            <div class="metric-tile accent-coin"><span>세션 누적 코인</span><strong>+${this.coinsTotal}</strong></div>
          </div>

          ${wrongList.length > 0 ? `
            <div class="summary-wrong-list">
              <h4>다시 확인하면 좋은 오답 문항 (${wrongList.length}개)</h4>
              <div class="wrong-chips">
                ${wrongList.map((w) => `
                  <button type="button" class="wrong-chip wrong-chip-btn" data-comp-jump="${w.jumpIdx}">
                    <b>${escHtml(w.label)}</b> ${escHtml(w.title)} →
                  </button>
                `).join('')}
              </div>
            </div>
          ` : `
            <div class="boss-reward-callout">💯 이번 단계 모든 문항을 완벽하게 맞혔어요! 정말 대단해요!</div>
          `}

          <div class="comp-next-guide-box">
            <strong>📌 다음 단계 선택 안내</strong>
            <div class="comp-next-actions">
              ${hasNextStage ? `
                <button type="button" class="btn btn-primary btn-lg" id="btn-comp-next-stage">
                  ▶ ${nextStageNum}단계 계속 도전하기
                </button>
              ` : ''}
              <button type="button" class="btn ${hasNextStage ? 'btn-secondary' : 'btn-primary'} btn-lg" id="btn-comp-switch-other">
                ${isReading ? '🎧 영어 듣기 평가 도전하기' : '📖 영어 지문 독해 도전하기'}
              </button>
              <button type="button" class="btn btn-secondary" id="btn-comp-replay-stage">
                🔁 ${escHtml(stageLabel)} 다시 풀기
              </button>
              <button type="button" class="btn btn-ghost" id="btn-comp-exit-home">
                🏠 오늘 할 일(홈)으로 종료
              </button>
            </div>
          </div>
        </div>
      `;
    }

    render(container, opts) {
      if (container) this.container = container;
      if (!this.container) return;
      if (opts && (opts.tab === 'reading' || opts.tab === 'listening')) {
        if (this.tab !== opts.tab) {
          this.stopAudio();
          this.tab = opts.tab;
          this.readingCompletedView = false;
          this.listeningCompletedView = false;
        }
      }

      const { escHtml, annotateSentence } = root.WordRecall.UI;
      const packMeta = root.WordRecall.WordPacks.WORD_PACKS[this.app.state.activePackId];
      const readBatch = this.getReadingBatch();
      const lcBatch = this.getListeningBatch();
      const passages = readBatch.items;
      const listenings = lcBatch.items;
      const edition = readBatch.edition;

      if (this.readingIdx >= passages.length) this.readingIdx = 0;
      if (this.listeningIdx >= listenings.length) this.listeningIdx = 0;

      const curPassage = passages[this.readingIdx] || null;
      const curListening = listenings[this.listeningIdx] || null;
      const totalTried = this.correctCount + this.wrongCount;
      const acc = totalTried > 0 ? Math.round((this.correctCount / totalTried) * 100) : 100;

      const activeBatch = this.tab === 'reading' ? readBatch : lcBatch;
      const stagePillsHtml = () => {
        const btns = [];
        for (let s = 1; s <= activeBatch.totalStages; s++) {
          const isAct = activeBatch.stage === s;
          const label = s === 1 ? '1단계 (이번 달 기본)' : (s === 2 ? '2단계 (심화)' : `${s}단계`);
          btns.push(`<button type="button" class="seg-btn ${isAct ? 'active' : ''}" data-comp-stage="${s}">${label}</button>`);
        }
        btns.push(`<button type="button" class="seg-btn ${activeBatch.stage === 'all' ? 'active' : ''}" data-comp-stage="all">전체 보기 (${activeBatch.totalInPool})</button>`);
        return btns.join('');
      };

      const renderReadingBody = () => {
        if (this.readingCompletedView) {
          return this.renderStageCompleteCard('reading', readBatch);
        }
        if (!curPassage) {
          return '<div class="empty-state-card"><h3>지문이 없습니다.</h3></div>';
        }
        const qDoneCount = curPassage.questions.filter((q) => this.readingAnswers[q.id] !== undefined).length;
        const curPassageAllDone = qDoneCount >= curPassage.questions.length;
        const isLastPassage = this.readingIdx >= passages.length - 1;
        const stageLabel = readBatch.stage === 'all' ? '전체 회차' : `${readBatch.stage}단계`;
        const hasNextStage = readBatch.stage !== 'all' && readBatch.stage < readBatch.totalStages;

        return `
          <div class="comp-selector-row">
            <div class="pill-selector">
              ${passages.map((p, i) => {
                const done = p.questions.every((q) => this.readingAnswers[q.id] !== undefined);
                return `<button type="button" class="pill-btn ${i === this.readingIdx ? 'active' : ''}" data-pick-passage="${i}">${done ? '✓ ' : ''}지문 ${i + 1}: ${escHtml(p.category)}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="session-card comp-card">
            <div class="comp-card-head">
              <div>
                <div class="comp-badges">
                  <span class="stage-pill" style="--stage-color:#2563EB">${escHtml(curPassage.level)}</span>
                  <span class="pos-tag">${escHtml(curPassage.category)}</span>
                  <span class="pos-tag">문제 ${qDoneCount} / ${curPassage.questions.length}</span>
                </div>
                <h2 class="comp-title">${escHtml(curPassage.title)}</h2>
              </div>
              <div class="comp-audio-bar">
                <button type="button" class="btn ${this.readingPlaying ? 'btn-danger' : 'btn-primary'} btn-sm" id="btn-read-tts">
                  ${this.readingPlaying ? '⏹️ 읽기 정지' : '🔊 지문 듣기'}
                </button>
                <div class="speed-group" aria-label="읽기 속도">
                  ${[0.85, 0.95, 1.1].map((r) => `<button type="button" class="speed-btn ${this.readingRate === r ? 'active' : ''}" data-read-rate="${r}">${r === 0.85 ? '느림' : (r === 0.95 ? '보통' : '빠름')}</button>`).join('')}
                </div>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-toggle-read-ko">
                  ${this.showReadingKo ? '🙈 해석 숨기기' : '📖 한국어 해석'}
                </button>
              </div>
            </div>

            <div class="comp-key-vocab">
              <span>핵심 어휘:</span>
              ${(curPassage.keyVocab || []).map((kv) => `<span class="mini-chip speak-word-clickable" data-speak-word="${escHtml(kv)}" title="클릭해서 발음 듣기">${escHtml(kv)} 🔊</span>`).join('')}
            </div>

            <div class="reading-passage-box">
              <div class="dict-hover-hint" style="margin:0 0 10px;">💡 지문 속 단어나 숙어에 마우스를 올리면 뜻·품사·어원을 바로 확인할 수 있어요! (클릭 시 발음 재생)</div>
              ${curPassage.passageEn.map((para, pIdx) => `
                <p class="reading-para dict-sentence ${this.readingActivePara === pIdx ? 'is-speaking' : ''}">${annotateSentence(para)}</p>
                ${this.showReadingKo && curPassage.passageKo[pIdx] ? `<p class="reading-para-ko">${escHtml(curPassage.passageKo[pIdx])}</p>` : ''}
              `).join('')}
            </div>

            <div class="comp-questions-stack">
              ${curPassage.questions.map((q, qi) => {
                const picked = this.readingAnswers[q.id];
                const answered = picked !== undefined;
                const isRight = answered && picked === q.answerIndex;
                return `
                  <div class="comp-q-card ${answered ? (isRight ? 'is-ok' : 'is-err') : ''}">
                    <div class="cq-head">
                      <span class="cq-num">Q${qi + 1}</span>
                      <span class="cq-type">${escHtml(q.typeLabel)}</span>
                      <strong>${escHtml(q.prompt)}</strong>
                    </div>
                    <div class="cq-options">
                      ${q.options.map((opt, oi) => {
                        let cls = 'option-btn cq-opt';
                        if (answered) {
                          if (oi === q.answerIndex) cls += ' opt-correct';
                          else if (oi === picked) cls += ' opt-wrong';
                        }
                        return `
                          <button type="button" class="${cls}" data-read-qid="${escHtml(q.id)}" data-opt-idx="${oi}" ${answered ? 'disabled' : ''}>
                            <span class="opt-num">${oi + 1}</span>
                            <span class="opt-text">${escHtml(opt)}</span>
                          </button>
                        `;
                      }).join('')}
                    </div>
                    ${answered ? `
                      <div class="cq-explain ${isRight ? 'ok' : 'err'}">
                        <strong>${isRight ? '✅ 정답입니다! (+20 XP · +3 코인)' : `❌ 아쉬워요! 정답은 ${q.answerIndex + 1}번입니다.`}</strong>
                        <p>${escHtml(q.explanation)}</p>
                      </div>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>

            ${isLastPassage && curPassageAllDone ? `
              <div class="comp-finish-callout">
                <div>
                  <strong>🎉 ${escHtml(stageLabel)} 마지막 지문까지 완료했습니다!</strong>
                  <span>${hasNextStage ? `결과를 확인하고 바로 ${readBatch.stage + 1}단계로 넘어가거나 종료할 수 있어요.` : '결과를 확인하고 듣기 평가나 홈으로 이동할 수 있어요.'}</span>
                </div>
                <button type="button" class="btn btn-primary" id="btn-read-finish-stage-banner">🏁 결과 확인 · 다음 단계 ▶</button>
              </div>
            ` : ''}

            <div class="comp-nav-footer">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-read-prev" ${this.readingIdx === 0 ? 'disabled' : ''}>◀ 이전 지문</button>
              <span class="muted-note">${escHtml(stageLabel)} · ${this.readingIdx + 1} / ${passages.length} 지문</span>
              ${isLastPassage
                ? `<button type="button" class="btn btn-primary btn-sm" id="btn-read-finish-stage" ${curPassageAllDone ? '' : 'disabled title="마지막 지문의 문제를 먼저 풀어주세요"'}>🏁 ${escHtml(stageLabel)} 결과·종료 ▶</button>`
                : '<button type="button" class="btn btn-primary btn-sm" id="btn-read-next">다음 지문 ▶</button>'}
            </div>
          </div>
        `;
      };

      const renderListeningBody = () => {
        if (this.listeningCompletedView) {
          return this.renderStageCompleteCard('listening', lcBatch);
        }
        if (!curListening) {
          return '<div class="empty-state-card"><h3>듣기 문항이 없습니다.</h3></div>';
        }
        const picked = this.listeningAnswers[curListening.id];
        const answered = picked !== undefined;
        const isRight = answered && picked === curListening.answerIndex;
        const scriptVisible = answered || Boolean(this.listeningScriptOpen[curListening.id]);
        const playCount = this.listeningPlays[curListening.id] || 0;
        const ttsOk = root.WordRecall.Speech.isTTSSupported();
        const isLastItem = this.listeningIdx >= listenings.length - 1;
        const stageLabel = lcBatch.stage === 'all' ? '전체 회차' : `${lcBatch.stage}단계`;
        const hasNextStage = lcBatch.stage !== 'all' && lcBatch.stage < lcBatch.totalStages;

        return `
          <div class="comp-selector-row">
            <div class="pill-selector">
              ${listenings.map((it, i) => {
                const ans = this.listeningAnswers[it.id];
                const mark = ans === undefined ? '' : (ans === it.answerIndex ? '⭕ ' : '❌ ');
                return `<button type="button" class="pill-btn ${i === this.listeningIdx ? 'active' : ''}" data-pick-listening="${i}">${mark}${i + 1}번 · ${escHtml(it.category)}</button>`;
              }).join('')}
            </div>
          </div>

          <div class="session-card comp-card">
            <div class="comp-card-head">
              <div>
                <div class="comp-badges">
                  <span class="stage-pill" style="--stage-color:#7C3AED">${escHtml(curListening.level)}</span>
                  <span class="pos-tag">${escHtml(curListening.category)}</span>
                  <span class="pos-tag">재생 ${playCount}회</span>
                </div>
                <h2 class="comp-title">🎧 ${this.listeningIdx + 1}번. ${escHtml(curListening.title)}</h2>
              </div>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-lc-toggle-script">
                ${scriptVisible ? '🙈 대본 숨기기' : '📄 영어 대본 보기'}
              </button>
            </div>

            <!-- Real Exam-Style Listening Audio Player -->
            <div class="lc-player-box ${this.listeningPlaying ? 'is-playing' : ''}">
              <div class="lc-player-left">
                <button type="button" class="btn ${this.listeningPlaying ? 'btn-danger' : 'btn-primary'} btn-lg" id="btn-lc-play">
                  ${this.listeningPlaying ? '⏹️ 재생 중지' : (playCount > 0 ? '🔁 음원 다시 듣기' : '▶ 음원 재생 시작')}
                </button>
                <div class="lc-wave" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
                <div class="lc-status-text">
                  <strong>${this.listeningPlaying ? `음원 재생 중 (${this.listeningActiveLine + 1} / ${curListening.script.length} 대사)` : '음원을 듣고 아래 보기에서 정답을 고르세요'}</strong>
                  <span>${ttsOk ? '남·여 화자 음색 구분 자동 재생 (무료 브라우저 음성 엔진)' : '현재 브라우저는 TTS를 지원하지 않아 대본으로 학습합니다.'}</span>
                </div>
              </div>
              <div class="speed-group" aria-label="듣기 속도">
                ${[0.85, 0.95, 1.12].map((r) => `<button type="button" class="speed-btn ${this.listeningRate === r ? 'active' : ''}" data-lc-rate="${r}">${r === 0.85 ? '0.85x 천천히' : (r === 0.95 ? '1.0x 실전' : '1.15x 빠름')}</button>`).join('')}
              </div>
            </div>

            ${scriptVisible || !ttsOk ? `
              <div class="lc-script-box">
                <div class="lc-script-head">
                  <strong>📄 영어 듣기 대본 & 한국어 해석</strong>
                  <span>단어·숙어에 마우스를 올리면 뜻을 바로 볼 수 있어요</span>
                </div>
                ${curListening.script.map((line, li) => `
                  <div class="lc-line ${this.listeningActiveLine === li ? 'is-speaking' : ''}">
                    <span class="lc-speaker spk-${escHtml(line.speaker)}">${escHtml(line.speakerLabel)}</span>
                    <div class="lc-line-body">
                      <div class="lc-en dict-sentence">${annotateSentence(line.en)}</div>
                      <div class="lc-ko">${escHtml(line.ko)}</div>
                    </div>
                    <button type="button" class="icon-btn speak-btn" data-speak="${escHtml(line.en)}" title="이 문장만 다시 듣기">🔊</button>
                  </div>
                `).join('')}
              </div>
            ` : `
              <div class="lc-hidden-script-note">🎧 실전 듣기 모드입니다. 음원을 끝까지 듣고 정답을 고르면 영어 대본과 해석이 자동으로 열립니다!</div>
            `}

            <div class="comp-q-card ${answered ? (isRight ? 'is-ok' : 'is-err') : ''}" style="margin-top:14px;">
              <div class="cq-head">
                <span class="cq-num">Q${this.listeningIdx + 1}</span>
                <strong>${escHtml(curListening.prompt)}</strong>
              </div>
              <div class="cq-options">
                ${curListening.options.map((opt, oi) => {
                  let cls = 'option-btn cq-opt';
                  if (answered) {
                    if (oi === curListening.answerIndex) cls += ' opt-correct';
                    else if (oi === picked) cls += ' opt-wrong';
                  }
                  return `
                    <button type="button" class="${cls}" data-lc-opt="${oi}" ${answered ? 'disabled' : ''}>
                      <span class="opt-num">${oi + 1}</span>
                      <span class="opt-text">${escHtml(opt)}</span>
                    </button>
                  `;
                }).join('')}
              </div>
              ${answered ? `
                <div class="cq-explain ${isRight ? 'ok' : 'err'}">
                  <strong>${isRight ? '✅ 정답입니다! (+22 XP · +3 코인)' : `❌ 아쉬워요! 정답은 ${curListening.answerIndex + 1}번입니다.`}</strong>
                  <p>${escHtml(curListening.explanation)}</p>
                </div>
              ` : ''}
            </div>

            ${isLastItem && answered ? `
              <div class="comp-finish-callout">
                <div>
                  <strong>🎉 ${escHtml(stageLabel)} 마지막 문항까지 완료했습니다!</strong>
                  <span>${hasNextStage ? `결과를 확인하고 바로 ${lcBatch.stage + 1}단계로 도전하거나 학습을 종료할 수 있어요.` : '결과를 확인하고 영어 지문 독해나 오늘 할 일로 이동할 수 있어요.'}</span>
                </div>
                <button type="button" class="btn btn-primary" id="btn-lc-finish-stage-banner">🏁 결과 확인 · 다음 단계 ▶</button>
              </div>
            ` : ''}

            <div class="comp-nav-footer">
              <button type="button" class="btn btn-secondary btn-sm" id="btn-lc-prev" ${this.listeningIdx === 0 ? 'disabled' : ''}>◀ 이전 문항</button>
              <span class="muted-note">${escHtml(stageLabel)} · ${this.listeningIdx + 1} / ${listenings.length} 문항</span>
              ${isLastItem
                ? `<button type="button" class="btn btn-primary btn-sm" id="btn-lc-finish-stage" ${answered ? '' : 'disabled title="마지막 문항을 먼저 풀어주세요"'}>🏁 ${escHtml(stageLabel)} 결과·종료 ▶</button>`
                : '<button type="button" class="btn btn-primary btn-sm" id="btn-lc-next">다음 문항 ▶</button>'}
            </div>
          </div>
        `;
      };

      this.container.innerHTML = `
        <div class="session-shell session-wide">
          <div class="page-header" style="margin-bottom:10px;">
            <div>
              <h1>📖 영어 지문 독해 · 🎧 듣기 평가</h1>
              <p class="page-sub">내장된 <strong>독해 ${edition.totalReadingPool}편 · 듣기 ${edition.totalListeningPool}문항</strong>이 매월 1일 자동으로 교체되어 출제됩니다. 문장 속 단어·숙어에 마우스를 올리면 뜻이 바로 뜹니다.</p>
            </div>
            <div class="inline-actions">
              <div class="tab-bar">
                <button type="button" class="tab-btn ${this.tab === 'reading' ? 'active' : ''}" data-comp-tab="reading">📖 영어 지문 독해 (${readBatch.totalInPool})</button>
                <button type="button" class="tab-btn ${this.tab === 'listening' ? 'active' : ''}" data-comp-tab="listening">🎧 영어 듣기 평가 (${lcBatch.totalInPool})</button>
              </div>
              <div class="segmented-mini">
                <button type="button" class="seg-btn ${this.packScope === 'active' ? 'active' : ''}" data-comp-scope="active">${escHtml(packMeta.name)} 전용</button>
                <button type="button" class="seg-btn ${this.packScope === 'all' ? 'active' : ''}" data-comp-scope="all">전체 팩</button>
              </div>
            </div>
          </div>

          <!-- Monthly Auto-Rotation & Stage Selector Strip -->
          <div class="comp-monthly-bar">
            <div class="cmb-left">
              <span class="cmb-edition-badge">📅 ${escHtml(edition.label)} 자동 업데이트</span>
              <span class="cmb-countdown">다음 월간 교체까지 <strong>D-${edition.daysUntilNextUpdate}</strong> (매월 1일 순환)</span>
            </div>
            <div class="segmented-mini" role="group" aria-label="회차 단계 선택">
              ${stagePillsHtml()}
            </div>
          </div>

          <div class="session-wide-grid">
            <div class="comp-main-col">
              ${this.tab === 'reading' ? renderReadingBody() : renderListeningBody()}
            </div>

            <aside class="session-side-panel">
              ${root.WordRecall.MiniGames ? root.WordRecall.MiniGames.renderLiveScoreboardCard({
                title: this.tab === 'reading' ? '📊 독해 실시간 현황판' : '📊 듣기 평가 현황판',
                correctCount: this.correctCount,
                wrongCount: this.wrongCount,
                acc,
                xpTotal: this.xpTotal,
                coinsTotal: this.coinsTotal,
                profile: this.app.state.profile,
                historyLog: this.historyLog
              }) : ''}
            </aside>
          </div>
        </div>
      `;

      // Bind top tabs, scope & stage pills
      this.container.querySelectorAll('[data-comp-tab]').forEach((b) => {
        b.addEventListener('click', () => {
          this.stopAudio();
          this.tab = b.getAttribute('data-comp-tab');
          this.readingCompletedView = false;
          this.listeningCompletedView = false;
          this.render();
        });
      });

      this.container.querySelectorAll('[data-comp-scope]').forEach((b) => {
        b.addEventListener('click', () => {
          this.stopAudio();
          this.packScope = b.getAttribute('data-comp-scope');
          this.readingStage = 1;
          this.listeningStage = 1;
          this.readingIdx = 0;
          this.listeningIdx = 0;
          this.readingCompletedView = false;
          this.listeningCompletedView = false;
          this.render();
        });
      });

      this.container.querySelectorAll('[data-comp-stage]').forEach((b) => {
        b.addEventListener('click', () => {
          this.stopAudio();
          const raw = b.getAttribute('data-comp-stage');
          const val = raw === 'all' ? 'all' : parseInt(raw, 10);
          if (this.tab === 'reading') {
            this.readingStage = val;
            this.readingIdx = 0;
            this.readingCompletedView = false;
          } else {
            this.listeningStage = val;
            this.listeningIdx = 0;
            this.listeningCompletedView = false;
          }
          this.render();
        });
      });

      // Stage Completion Card buttons
      this.container.querySelector('#btn-comp-next-stage')?.addEventListener('click', () => {
        this.stopAudio();
        if (this.tab === 'reading') {
          this.readingStage = Math.min(readBatch.totalStages, (Number(this.readingStage) || 1) + 1);
          this.readingIdx = 0;
          this.readingCompletedView = false;
        } else {
          this.listeningStage = Math.min(lcBatch.totalStages, (Number(this.listeningStage) || 1) + 1);
          this.listeningIdx = 0;
          this.listeningCompletedView = false;
        }
        this.render();
      });

      this.container.querySelector('#btn-comp-switch-other')?.addEventListener('click', () => {
        this.stopAudio();
        this.tab = this.tab === 'reading' ? 'listening' : 'reading';
        this.readingCompletedView = false;
        this.listeningCompletedView = false;
        this.render();
      });

      this.container.querySelector('#btn-comp-replay-stage')?.addEventListener('click', () => {
        this.stopAudio();
        if (this.tab === 'reading') {
          passages.forEach((p) => p.questions.forEach((q) => delete this.readingAnswers[q.id]));
          this.readingIdx = 0;
          this.readingCompletedView = false;
        } else {
          listenings.forEach((it) => {
            delete this.listeningAnswers[it.id];
            delete this.listeningScriptOpen[it.id];
          });
          this.listeningIdx = 0;
          this.listeningCompletedView = false;
        }
        this.render();
      });

      this.container.querySelector('#btn-comp-exit-home')?.addEventListener('click', () => {
        this.stopAudio();
        this.readingCompletedView = false;
        this.listeningCompletedView = false;
        this.app.navigate('dashboard');
      });

      this.container.querySelectorAll('[data-comp-jump]').forEach((b) => {
        b.addEventListener('click', () => {
          const idx = parseInt(b.getAttribute('data-comp-jump'), 10);
          if (this.tab === 'reading') {
            this.readingIdx = idx;
            this.readingCompletedView = false;
          } else {
            this.listeningIdx = idx;
            this.listeningCompletedView = false;
          }
          this.render();
        });
      });

      this.container.querySelectorAll('.speak-btn').forEach((b) => {
        b.addEventListener('click', () => {
          root.WordRecall.Speech.speak(b.getAttribute('data-speak'), this.tab === 'reading' ? this.readingRate : this.listeningRate);
        });
      });

      // Reading events
      this.container.querySelectorAll('[data-pick-passage]').forEach((b) => {
        b.addEventListener('click', () => {
          this.stopAudio();
          this.readingIdx = parseInt(b.getAttribute('data-pick-passage'), 10);
          this.showReadingKo = false;
          this.render();
        });
      });

      this.container.querySelector('#btn-toggle-read-ko')?.addEventListener('click', () => {
        this.showReadingKo = !this.showReadingKo;
        this.render();
      });

      this.container.querySelectorAll('[data-read-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          this.readingRate = parseFloat(b.getAttribute('data-read-rate'));
          this.render();
        });
      });

      this.container.querySelector('#btn-read-tts')?.addEventListener('click', () => {
        if (!curPassage) return;
        if (this.readingPlaying) {
          this.stopAudio();
          this.render();
          return;
        }
        this.readingPlaying = true;
        this.readingActivePara = 0;
        this.render();
        this.stopAudioFn = root.WordRecall.Speech.speakDialogue(
          curPassage.passageEn.map((p) => ({ speaker: 'A', en: p })),
          this.readingRate,
          {
            onLineStart: (idx) => {
              this.readingActivePara = idx;
              this.render();
            },
            onEnd: () => {
              this.readingPlaying = false;
              this.readingActivePara = -1;
              this.stopAudioFn = null;
              this.render();
            }
          }
        );
      });

      this.container.querySelectorAll('[data-read-qid]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!curPassage) return;
          const qid = b.getAttribute('data-read-qid');
          if (this.readingAnswers[qid] !== undefined) return;
          const optIdx = parseInt(b.getAttribute('data-opt-idx'), 10);
          const q = curPassage.questions.find((x) => x.id === qid);
          if (!q) return;
          this.readingAnswers[qid] = optIdx;
          const isCorrect = optIdx === q.answerIndex;
          if (!this.readingRewarded[qid]) {
            this.readingRewarded[qid] = true;
            this.awardComprehensionResult(isCorrect, `독해 · ${q.typeLabel}`, curPassage.title, 'reading');
          }
          this.render();
        });
      });

      const openReadFinish = () => {
        this.stopAudio();
        this.readingCompletedView = true;
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(18);
        root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        this.render();
      };
      this.container.querySelector('#btn-read-prev')?.addEventListener('click', () => {
        if (this.readingIdx > 0) { this.stopAudio(); this.readingIdx -= 1; this.showReadingKo = false; this.render(); }
      });
      this.container.querySelector('#btn-read-next')?.addEventListener('click', () => {
        if (this.readingIdx < passages.length - 1) { this.stopAudio(); this.readingIdx += 1; this.showReadingKo = false; this.render(); }
      });
      this.container.querySelector('#btn-read-finish-stage')?.addEventListener('click', openReadFinish);
      this.container.querySelector('#btn-read-finish-stage-banner')?.addEventListener('click', openReadFinish);

      // Listening events
      this.container.querySelectorAll('[data-pick-listening]').forEach((b) => {
        b.addEventListener('click', () => {
          this.stopAudio();
          this.listeningIdx = parseInt(b.getAttribute('data-pick-listening'), 10);
          this.render();
        });
      });

      this.container.querySelector('#btn-lc-toggle-script')?.addEventListener('click', () => {
        if (!curListening) return;
        this.listeningScriptOpen[curListening.id] = !this.listeningScriptOpen[curListening.id];
        this.render();
      });

      this.container.querySelectorAll('[data-lc-rate]').forEach((b) => {
        b.addEventListener('click', () => {
          this.listeningRate = parseFloat(b.getAttribute('data-lc-rate'));
          this.render();
        });
      });

      this.container.querySelector('#btn-lc-play')?.addEventListener('click', () => {
        if (!curListening) return;
        if (this.listeningPlaying) {
          this.stopAudio();
          this.render();
          return;
        }
        this.listeningPlays[curListening.id] = (this.listeningPlays[curListening.id] || 0) + 1;
        this.listeningPlaying = true;
        this.listeningActiveLine = 0;
        this.render();
        this.stopAudioFn = root.WordRecall.Speech.speakDialogue(
          curListening.script,
          this.listeningRate,
          {
            onLineStart: (idx) => {
              this.listeningActiveLine = idx;
              this.render();
            },
            onEnd: () => {
              this.listeningPlaying = false;
              this.listeningActiveLine = -1;
              this.stopAudioFn = null;
              this.render();
            }
          }
        );
      });

      this.container.querySelectorAll('[data-lc-opt]').forEach((b) => {
        b.addEventListener('click', () => {
          if (!curListening) return;
          if (this.listeningAnswers[curListening.id] !== undefined) return;
          const optIdx = parseInt(b.getAttribute('data-lc-opt'), 10);
          this.listeningAnswers[curListening.id] = optIdx;
          const isCorrect = optIdx === curListening.answerIndex;
          if (!this.listeningRewarded[curListening.id]) {
            this.listeningRewarded[curListening.id] = true;
            this.awardComprehensionResult(isCorrect, `듣기 · ${curListening.category}`, curListening.title, 'listening');
          }
          this.render();
        });
      });

      const openLcFinish = () => {
        this.stopAudio();
        this.listeningCompletedView = true;
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(18);
        root.WordRecall.Speech.SFX.levelUp(this.app.state.settings.soundEnabled);
        this.render();
      };
      this.container.querySelector('#btn-lc-prev')?.addEventListener('click', () => {
        if (this.listeningIdx > 0) { this.stopAudio(); this.listeningIdx -= 1; this.render(); }
      });
      this.container.querySelector('#btn-lc-next')?.addEventListener('click', () => {
        if (this.listeningIdx < listenings.length - 1) { this.stopAudio(); this.listeningIdx += 1; this.render(); }
      });
      this.container.querySelector('#btn-lc-finish-stage')?.addEventListener('click', openLcFinish);
      this.container.querySelector('#btn-lc-finish-stage-banner')?.addEventListener('click', openLcFinish);
    }
  }

  const api = { ComprehensionController };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Comprehension = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
