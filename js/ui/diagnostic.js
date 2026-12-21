(function (root) {
  'use strict';

  /**
   * Existing Word Diagnostic Mode (기존 단어 진단 모드)
   * I-02 upgrades:
   * - 'fuzzy' words are strictly scheduled for tomorrow (next-day verification guaranteed)
   * - A sample of 'known' words is verified via 4-choice objective mini-check; missed ones are reassigned to 'fuzzy'
   * - Undiagnosed imported words are clearly tracked and excluded from new-word sets until diagnosed
   */
  class DiagnosticController {
    constructor(app) {
      this.app = app;
      this.phase = 'setup'; // 'setup' | 'classify' | 'sample_check' | 'summary'
      this.queue = [];
      this.index = 0;
      this.revealed = false;
      this.knownWords = [];
      this.fuzzyCount = 0;
      this.unknownCount = 0;

      // Sample verification state for 'known' words
      this.sampleQueue = [];
      this.sampleIndex = 0;
      this.sampleOptions = [];
      this.samplePassed = 0;
      this.sampleDemoted = [];
      this.sampleAnswered = false;
      this.sampleLastChoice = null;

      this.batchSize = 30;
      this.scope = 'undiagnosed';
    }

    render(container) {
      this.container = container;
      if (this.phase === 'classify') this.renderActiveCard();
      else if (this.phase === 'sample_check') this.renderSampleCheck();
      else if (this.phase === 'summary') this.renderSummary();
      else this.renderSetup();
    }

    getCandidates(scope) {
      const words = this.app.getActiveWords();
      const prog = this.app.getActiveProgressMap();
      if (scope === 'imported') {
        return words.filter((w) => w.source === 'imported' && (!prog[w.id] || !prog[w.id].diagnosedAt));
      }
      if (scope === 'undiagnosed') {
        return words.filter((w) => !prog[w.id] || (prog[w.id].stage === 0 && !prog[w.id].diagnosedAt));
      }
      return words;
    }

    renderSetup() {
      const allWords = this.app.getActiveWords();
      const prog = this.app.getActiveProgressMap();
      const undiag = this.getCandidates('undiagnosed');
      const importedUndiag = this.getCandidates('imported');
      const recovery = root.WordRecall.SRS.getRecoveryProgress(allWords, prog);

      this.container.innerHTML = `
        <div class="page-header">
          <div>
            <h1>기존 단어 진단 모드</h1>
            <p class="page-sub">이미 2주간 외웠지만 복습을 놓친 약 420개 단어를 초고속으로 분류하고 표본 확인 후 SRS에 재배치합니다.</p>
          </div>
        </div>

        <div class="panel-card recovery-board-card">
          <div class="panel-head-row">
            <div>
              <h3>${recovery.isImportedScope ? '기존 가져온 단어 회복 진행판' : '현재 단어팩 회복 진행판'} (${recovery.total}단어)</h3>
              <p class="panel-desc">가져온 기존 단어 중 미진단 단어(${importedUndiag.length}개)는 진단 완료 전까지 신규 학습 세트에서 자동 제외됩니다.</p>
            </div>
            <strong class="recovery-pct">진단 완료 ${recovery.diagnosedPercent}% (${recovery.diagnosed}/${recovery.total})</strong>
          </div>
          <div class="progress-bar-slim"><div class="progress-fill" style="width:${recovery.diagnosedPercent}%"></div></div>
          <div class="recovery-mini-grid">
            <div class="rm-box"><span>미진단 대기</span><strong>${recovery.undiagnosed}개</strong></div>
            <div class="rm-box"><span>재학습 (10분~1일)</span><strong>${recovery.relearning}개</strong></div>
            <div class="rm-box"><span>안정화 (3~14일)</span><strong>${recovery.stabilizing}개</strong></div>
            <div class="rm-box"><span>장기·졸업 (30일+)</span><strong>${recovery.longTerm}개</strong></div>
          </div>
        </div>

        <div class="diag-grid">
          <div class="panel-card">
            <h3>진단 배치 규칙 (안전 재배치)</h3>
            <div class="diag-rule-list">
              <div class="diag-rule rule-unknown">
                <span class="rule-badge">1 · 모르겠어요</span>
                <p><strong>10분 단계(1단계)</strong>로 즉시 오늘 복습 큐에 투입하고, 재성공 시 1일 단계로 안정 진입합니다.</p>
              </div>
              <div class="diag-rule rule-fuzzy">
                <span class="rule-badge">2 · 애매해요</span>
                <p><strong>1일 단계(2단계)</strong>로 배치하며, 10분 뒤 건너뛰기 없이 <strong>반드시 다음 날 재확인</strong>하도록 예약합니다.</p>
              </div>
              <div class="diag-rule rule-known">
                <span class="rule-badge">3 · 확실히 알아요</span>
                <p><strong>7일 단계(5~8일 분산)</strong>로 배치하되, 진단 직후 일부를 <strong>객관식 표본 재확인</strong>해 틀린 단어는 애매함(다음 날)으로 안전 재배치합니다.</p>
              </div>
            </div>
          </div>

          <div class="panel-card">
            <h3>진단 세션 설정</h3>
            <div class="form-group">
              <label class="form-label">대상 단어 범위</label>
              <div class="radio-stack">
                <label class="radio-card ${this.scope === 'undiagnosed' ? 'selected' : ''}">
                  <input type="radio" name="diag-scope" value="undiagnosed" ${this.scope === 'undiagnosed' ? 'checked' : ''} />
                  <div>
                    <strong>미학습·미진단 단어</strong>
                    <span>현재 ${undiag.length}개 대기 중</span>
                  </div>
                </label>
                <label class="radio-card ${this.scope === 'imported' ? 'selected' : ''}">
                  <input type="radio" name="diag-scope" value="imported" ${this.scope === 'imported' ? 'checked' : ''} />
                  <div>
                    <strong>CSV/JSON으로 가져온 미진단 단어만</strong>
                    <span>미진단 ${importedUndiag.length}개</span>
                  </div>
                </label>
                <label class="radio-card ${this.scope === 'all' ? 'selected' : ''}">
                  <input type="radio" name="diag-scope" value="all" ${this.scope === 'all' ? 'checked' : ''} />
                  <div>
                    <strong>현재 팩 전체 재진단</strong>
                    <span>총 ${allWords.length}개</span>
                  </div>
                </label>
              </div>
            </div>

            <div class="form-group">
              <label class="form-label">한 번에 진단할 개수 (중간 종료 시에도 저장됨)</label>
              <div class="pill-selector">
                ${[20, 30, 50, 100, 9999].map((n) => `
                  <button type="button" class="pill-btn ${this.batchSize === n ? 'active' : ''}" data-batch="${n}">
                    ${n === 9999 ? '전체 한 번에' : `${n}개`}
                  </button>
                `).join('')}
              </div>
            </div>

            <div class="diag-start-bar">
              <button type="button" class="btn btn-primary btn-lg" id="btn-start-diag">진단 시작하기</button>
              <button type="button" class="btn btn-ghost" id="btn-go-import">기존 420단어 CSV/JSON 먼저 가져오기</button>
            </div>
            <p class="tiny-hint">단축키: <kbd>Space</kbd> 뜻 확인 · <kbd>1</kbd> 모름 · <kbd>2</kbd> 애매함 · <kbd>3</kbd> 확실히 앎 · <kbd>R</kbd> 발음</p>
          </div>
        </div>
      `;

      this.container.querySelectorAll('input[name="diag-scope"]').forEach((el) => {
        el.addEventListener('change', () => {
          this.scope = el.value;
          this.renderSetup();
        });
      });

      this.container.querySelectorAll('[data-batch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.batchSize = parseInt(btn.getAttribute('data-batch'), 10);
          this.renderSetup();
        });
      });

      this.container.querySelector('#btn-go-import')?.addEventListener('click', () => {
        this.app.navigate('library', { openImport: true });
      });

      this.container.querySelector('#btn-start-diag')?.addEventListener('click', () => {
        const candidates = this.getCandidates(this.scope);
        if (candidates.length === 0) {
          root.WordRecall.UI.showToast('선택한 범위에 진단할 단어가 없습니다. 전체 재진단을 선택하거나 단어를 가져오세요.', 'warn');
          return;
        }
        this.startQueue(candidates.slice(0, this.batchSize));
      });
    }

    startQueue(words) {
      this.queue = root.WordRecall.SRS.shuffle(words);
      this.index = 0;
      this.revealed = false;
      this.knownWords = [];
      this.fuzzyCount = 0;
      this.unknownCount = 0;
      this.sampleQueue = [];
      this.sampleIndex = 0;
      this.samplePassed = 0;
      this.sampleDemoted = [];
      this.phase = 'classify';
      this.renderActiveCard();
    }

    rateCurrent(rating) {
      const word = this.queue[this.index];
      if (!word) return;

      const progMap = this.app.getActiveProgressMap();
      const prev = root.WordRecall.SRS.ensureProgress(progMap, word.id);
      const spreadIdx = this.knownWords.length;
      progMap[word.id] = root.WordRecall.SRS.applyDiagnostic(prev, rating, Date.now(), spreadIdx);

      if (rating === 'known') this.knownWords.push(word);
      else if (rating === 'fuzzy') this.fuzzyCount += 1;
      else this.unknownCount += 1;

      this.app.state.profile.diagnosticCompletedCount =
        (this.app.state.profile.diagnosticCompletedCount || 0) + 1;
      root.WordRecall.Rewards.recordLearningAttendanceAction(this.app.state.profile, 'diagnostic');

      const newBadges = root.WordRecall.Rewards.evaluateBadges(
        this.app.state.profile,
        this.app.getActiveWords().length,
        {}
      );
      for (const b of newBadges) {
        root.WordRecall.UI.showToast(`배지 획득: ${b.icon} ${b.name}`, 'gold');
      }

      this.app.save();

      if (this.index + 1 >= this.queue.length) {
        this.finishClassification();
      } else {
        this.index += 1;
        this.revealed = false;
        this.renderActiveCard();
      }
    }

    /**
     * I-02: After classification, pick a sample of 'known' words (25%, min 1, max 6)
     * for objective 4-choice spot-checking to prevent overconfidence.
     */
    finishClassification() {
      if (this.knownWords.length > 0 && this.app.getActiveWords().length >= 4) {
        const sampleSize = Math.min(6, Math.max(1, Math.ceil(this.knownWords.length * 0.25)));
        this.sampleQueue = root.WordRecall.SRS.shuffle(this.knownWords).slice(0, sampleSize);
        this.sampleIndex = 0;
        this.samplePassed = 0;
        this.sampleDemoted = [];
        this.prepareSampleCard();
        this.phase = 'sample_check';
        this.renderSampleCheck();
      } else {
        this.phase = 'summary';
        this.renderSummary();
      }
    }

    prepareSampleCard() {
      const w = this.sampleQueue[this.sampleIndex];
      this.sampleAnswered = false;
      this.sampleLastChoice = null;
      this.sampleOptions = w ? root.WordRecall.UI.buildChoiceOptions(w, this.app.getActiveWords(), 4) : [];
    }

    answerSample(chosenWord) {
      if (this.sampleAnswered) return;
      const target = this.sampleQueue[this.sampleIndex];
      const ok = chosenWord.id === target.id;
      this.sampleAnswered = true;
      this.sampleLastChoice = chosenWord.meaning;

      if (ok) {
        this.samplePassed += 1;
        root.WordRecall.Speech.SFX.correct(this.app.state.settings.soundEnabled, 1);
      } else {
        // I-02: Reassign missed 'known' sample word to 'fuzzy' (1-day stage, tomorrow check)
        const progMap = this.app.getActiveProgressMap();
        const prev = root.WordRecall.SRS.ensureProgress(progMap, target.id);
        progMap[target.id] = root.WordRecall.SRS.applyDiagnostic(prev, 'fuzzy', Date.now());
        this.sampleDemoted.push(target);
        this.fuzzyCount += 1;
        this.app.save();
        root.WordRecall.Speech.SFX.wrong(this.app.state.settings.soundEnabled);
      }

      this.renderSampleCheck();
    }

    nextSample() {
      if (this.sampleIndex + 1 >= this.sampleQueue.length) {
        this.phase = 'summary';
        this.renderSummary();
        return;
      }
      this.sampleIndex += 1;
      this.prepareSampleCard();
      this.renderSampleCheck();
    }

    renderActiveCard() {
      const word = this.queue[this.index];
      const { escHtml } = root.WordRecall.UI;
      const total = this.queue.length;
      const pct = Math.round((this.index / total) * 100);

      this.container.innerHTML = `
        <div class="session-shell">
          <div class="session-topbar">
            <button type="button" class="btn btn-ghost btn-sm" id="btn-diag-stop">← 분류 마치고 확인하기</button>
            <div class="session-heading">
              <h2>기존 단어 고속 진단</h2>
              <span class="session-meta">${this.index + 1} / ${total} · 모름 ${this.unknownCount} · 애매 ${this.fuzzyCount} · 앎 ${this.knownWords.length}</span>
            </div>
          </div>
          <div class="progress-bar-slim"><div class="progress-fill" style="width:${pct}%"></div></div>

          <div class="session-card diag-card">
            <div class="fc-hero-header">
              <div class="fc-hero-spacer" aria-hidden="true"></div>
              <div class="fc-hero-center">
                <div class="word-hero">${escHtml(word.word)}</div>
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

            ${this.revealed ? `
              <div class="diag-reveal-box">
                <div class="fc-meaning">${escHtml(word.meaning)}</div>
                ${root.WordRecall.WordVisuals ? root.WordRecall.WordVisuals.renderWordVisualCard(word, { compact: true }) : ''}
                ${word.exampleEn ? `<p class="example-en dict-sentence">${root.WordRecall.UI.annotateSentence(word.exampleEn)}</p>` : ''}
                ${word.exampleKo ? `<p class="example-ko">${escHtml(word.exampleKo)}</p>` : ''}
              </div>
            ` : `
              <div class="diag-hidden-box">
                <button type="button" class="btn btn-secondary" id="btn-diag-reveal">뜻 확인하기 (Space)</button>
              </div>
            `}

            <div class="diag-buttons-grid">
              <button type="button" class="btn btn-danger-soft btn-lg" id="btn-rate-unknown">
                <strong>1. 모르겠어요</strong>
                <span>→ 10분 단계 · 오늘 즉시 복습</span>
              </button>
              <button type="button" class="btn btn-warn-soft btn-lg" id="btn-rate-fuzzy">
                <strong>2. 애매해요</strong>
                <span>→ 1일 단계 · 다음 날 확인 보장</span>
              </button>
              <button type="button" class="btn btn-success btn-lg" id="btn-rate-known">
                <strong>3. 확실히 알아요</strong>
                <span>→ 7일 분산 (표본 객관식 재확인)</span>
              </button>
            </div>
          </div>
        </div>
      `;

      this.container.querySelector('#btn-diag-stop')?.addEventListener('click', () => {
        this.finishClassification();
      });
      this.container.querySelector('.speak-btn')?.addEventListener('click', (e) => {
        root.WordRecall.Speech.speak(e.currentTarget.getAttribute('data-speak'), this.app.state.settings.ttsRate);
      });
      this.container.querySelector('#btn-diag-reveal')?.addEventListener('click', () => {
        this.revealed = true;
        this.renderActiveCard();
      });
      this.container.querySelector('#btn-rate-unknown')?.addEventListener('click', () => this.rateCurrent('unknown'));
      this.container.querySelector('#btn-rate-fuzzy')?.addEventListener('click', () => this.rateCurrent('fuzzy'));
      this.container.querySelector('#btn-rate-known')?.addEventListener('click', () => this.rateCurrent('known'));
    }

    renderSampleCheck() {
      const word = this.sampleQueue[this.sampleIndex];
      const { escHtml } = root.WordRecall.UI;
      const total = this.sampleQueue.length;
      const pct = Math.round(((this.sampleIndex + (this.sampleAnswered ? 1 : 0)) / total) * 100);

      this.container.innerHTML = `
        <div class="session-shell">
          <div class="session-topbar">
            <button type="button" class="btn btn-ghost btn-sm" id="btn-sample-skip">건너뛰고 결과 보기</button>
            <div class="session-heading">
              <h2>확실히 앎 표본 재확인</h2>
              <span class="session-meta">${this.sampleIndex + 1} / ${total} · 틀린 단어는 자동으로 애매함(다음 날 확인)으로 재배치됩니다</span>
            </div>
          </div>
          <div class="progress-bar-slim"><div class="progress-fill" style="width:${pct}%"></div></div>

          <div class="session-card">
            <div class="word-hero-row">
              <div>
                <div class="word-hero">${escHtml(word.word)}</div>
                <div class="word-phonetic">${escHtml(word.phonetic || '')} <span class="pos-tag">${escHtml(word.pos)}</span></div>
              </div>
              <button type="button" class="btn btn-secondary btn-sm speak-btn" data-speak="${escHtml(word.word)}">🔊 발음</button>
            </div>
            <p class="prompt-caption">정말 확실히 알고 있는지 뜻 하나만 확인해 볼게요 (키보드 1~4)</p>

            <div class="options-grid">
              ${this.sampleOptions.map((opt, i) => {
                let cls = 'option-btn';
                if (this.sampleAnswered) {
                  if (opt.id === word.id) cls += ' opt-correct';
                  else if (this.sampleLastChoice === opt.meaning) cls += ' opt-wrong';
                }
                return `
                  <button type="button" class="${cls}" data-sample-opt="${i}" ${this.sampleAnswered ? 'disabled' : ''}>
                    <span class="opt-num">${i + 1}</span>
                    <span class="opt-text">${escHtml(opt.meaning)}</span>
                  </button>
                `;
              }).join('')}
            </div>

            ${this.sampleAnswered ? `
              <div class="feedback-banner ${this.sampleLastChoice === word.meaning ? 'fb-correct' : 'fb-wrong'}">
                <div class="fb-main">
                  <strong>${this.sampleLastChoice === word.meaning ? '표본 확인 통과! 7일 분산 단계 확정' : '오답 — 애매함(1일 단계 · 다음 날 확인)으로 안전 재배치했습니다'}</strong>
                  <span>정답: ${escHtml(word.meaning)}</span>
                </div>
              </div>
              <div class="session-footer-actions">
                <button type="button" class="btn btn-primary btn-lg" id="btn-sample-next">
                  ${this.sampleIndex + 1 >= total ? '진단 결과 보기 (Enter)' : '다음 표본 확인 (Enter)'}
                </button>
              </div>
            ` : ''}
          </div>
        </div>
      `;

      this.container.querySelector('#btn-sample-skip')?.addEventListener('click', () => {
        this.phase = 'summary';
        this.renderSummary();
      });
      this.container.querySelector('.speak-btn')?.addEventListener('click', (e) => {
        root.WordRecall.Speech.speak(e.currentTarget.getAttribute('data-speak'), this.app.state.settings.ttsRate);
      });
      this.container.querySelectorAll('[data-sample-opt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const i = parseInt(btn.getAttribute('data-sample-opt'), 10);
          this.answerSample(this.sampleOptions[i]);
        });
      });
      this.container.querySelector('#btn-sample-next')?.addEventListener('click', () => this.nextSample());
    }

    renderSummary() {
      const { escHtml } = root.WordRecall.UI;
      const finalKnown = Math.max(0, this.knownWords.length - this.sampleDemoted.length);
      const doneTotal = finalKnown + this.fuzzyCount + this.unknownCount;

      this.container.innerHTML = `
        <div class="summary-card">
          <div class="summary-header">
            <h2>진단 및 간격 재배치 완료!</h2>
            <p>총 ${doneTotal}개 단어가 현재 기억 상태에 맞춰 복습 일정에 안전하게 배치되었습니다.</p>
          </div>
          <div class="summary-metrics">
            <div class="metric-tile danger-tile"><span>모름 (오늘 즉시 복습)</span><strong>${this.unknownCount}개</strong></div>
            <div class="metric-tile warn-tile"><span>애매함 (다음 날 확인)</span><strong>${this.fuzzyCount}개</strong></div>
            <div class="metric-tile safe-tile"><span>확실히 앎 (5~8일 분산)</span><strong>${finalKnown}개</strong></div>
          </div>

          ${this.sampleQueue.length > 0 ? `
            <div class="boss-reward-callout">
              확실히 앎 표본 재확인 결과: <strong>${this.samplePassed}개 통과</strong> · <strong>${this.sampleDemoted.length}개 애매함(다음 날)으로 재배치</strong>
              ${this.sampleDemoted.length > 0 ? `<div style="margin-top:6px;">재배치 단어: ${this.sampleDemoted.map((w) => escHtml(w.word)).join(', ')}</div>` : ''}
            </div>
          ` : ''}

          <div class="summary-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-diag-to-review">오늘 복습 큐로 이동</button>
            <button type="button" class="btn btn-secondary" id="btn-diag-more">남은 단어 계속 진단하기</button>
          </div>
        </div>
      `;
      this.container.querySelector('#btn-diag-to-review')?.addEventListener('click', () => {
        this.phase = 'setup';
        this.app.navigate('dashboard');
      });
      this.container.querySelector('#btn-diag-more')?.addEventListener('click', () => {
        this.phase = 'setup';
        this.renderSetup();
      });
    }

    handleKeydown(e) {
      if (this.phase === 'classify') {
        if (e.key === ' ') {
          e.preventDefault();
          if (!this.revealed) {
            this.revealed = true;
            this.renderActiveCard();
          }
        } else if (e.key === '1' || e.key === 'ArrowLeft') {
          e.preventDefault();
          this.rateCurrent('unknown');
        } else if (e.key === '2' || e.key === 'ArrowDown') {
          e.preventDefault();
          this.rateCurrent('fuzzy');
        } else if (e.key === '3' || e.key === 'ArrowRight') {
          e.preventDefault();
          this.rateCurrent('known');
        } else if (e.key === 'r' || e.key === 'R') {
          const w = this.queue[this.index];
          if (w) root.WordRecall.Speech.speak(w.word, this.app.state.settings.ttsRate);
        }
      } else if (this.phase === 'sample_check') {
        if (this.sampleAnswered && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          this.nextSample();
        } else if (!this.sampleAnswered) {
          const idx = ['1', '2', '3', '4'].indexOf(e.key);
          if (idx >= 0 && this.sampleOptions[idx]) {
            e.preventDefault();
            this.answerSample(this.sampleOptions[idx]);
          }
        }
      }
    }
  }

  const api = { DiagnosticController };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Diagnostic = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
