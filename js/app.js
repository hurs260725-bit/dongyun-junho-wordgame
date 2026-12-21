(function (root) {
  'use strict';

  class WordRecallApp {
    constructor() {
      this.registry = root.WordRecall.Accounts.loadRegistry();
      this.state = root.WordRecall.Accounts.loadStudentState(this.registry.activeStudentId);
      this.currentView = 'dashboard';
      this.activeSession = null;
      this.diagnosticCtrl = new root.WordRecall.Diagnostic.DiagnosticController(this);
      this.comprehensionCtrl = root.WordRecall.Comprehension
        ? new root.WordRecall.Comprehension.ComprehensionController(this)
        : null;
      this.libraryCtrl = new root.WordRecall.Library.LibraryController(this);
      this.statsCtrl = new root.WordRecall.Stats.StatsController(this);
      this.leaderboardCtrl = new root.WordRecall.Leaderboard.LeaderboardController(this);

      this.arenaScope = 'due';
      this.arenaCount = 10;
      this.guidedCourse = null; // { steps, currentIndex, unmetSteps, usedActivityIds, lastActivityId, lastStageWordIds }
      this.lastStandaloneBonusId = null;
      this.isLocked = Boolean(this.registry.sessionLocked);
      this.isAdminSession = false; // Disabled while logged in as a student account (enabled only after Admin PIN login)
      this.deferredInstallPrompt = null;
      this.lastSaveErrorAt = 0;
      this.studyTimer = new root.WordRecall.StudyTimer.StudyTimerTracker(this);
      this.cloudSync = root.WordRecall.CloudSync
        ? new root.WordRecall.CloudSync.CloudSyncManager(this)
        : null;
      this._suppressCloudHook = false;
    }

    getLivePublicUrl() {
      return /^https?:\/\/(?!127\.0\.0\.1|localhost)/i.test(window.location.href)
        ? window.location.href.split('#')[0]
        : 'https://hurs260725-bit.github.io/dongyun-junho-wordgame/';
    }

    launchExternalBrowserFromInApp() {
      const UI = root.WordRecall.UI;
      const liveUrl = this.getLivePublicUrl();
      const extUrl = UI.buildExternalBrowserUrl(liveUrl);
      if (extUrl) {
        window.location.href = extUrl;
        return true;
      }
      return false;
    }

    initPwaMobileSupport() {
      const UI = root.WordRecall.UI;
      const env = UI.detectInAppBrowser();

      // 1. Register Offline Service Worker & trigger instant update checks on startup
      if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator && /^https?:$/i.test(window.location.protocol)) {
        let swReloaded = false;
        navigator.serviceWorker.addEventListener('controllerchange', () => {
          if (swReloaded) return;
          swReloaded = true;
          window.location.reload();
        });
        navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
          .then((reg) => {
            if (reg && typeof reg.update === 'function') {
              reg.update().catch(() => {});
            }
          })
          .catch(() => {});
      }

      // Let tapping the mobile version badge force a clean latest-version refresh
      document.querySelector('.mah-ver')?.addEventListener('click', async () => {
        try {
          if ('serviceWorker' in navigator) {
            const reg = await navigator.serviceWorker.getRegistration();
            if (reg) await reg.update();
          }
        } catch (_) {}
        window.location.reload();
      });

      // 2. Capture Android/Chrome native install prompt
      const isStandalone = Boolean(
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
      if (isStandalone) {
        document.getElementById('btn-mobile-install')?.classList.add('hidden');
        document.getElementById('btn-sidebar-install')?.classList.add('hidden');
      }

      // 3. In-app browser (KakaoTalk / Naver / Instagram) smart external-browser strip
      if (env.isInApp && !isStandalone) {
        const mobileHeader = document.querySelector('.mobile-app-header');
        if (mobileHeader && !document.getElementById('inapp-escape-banner')) {
          const banner = document.createElement('div');
          banner.id = 'inapp-escape-banner';
          banner.className = 'inapp-escape-banner';
          const extUrl = UI.buildExternalBrowserUrl(this.getLivePublicUrl());
          banner.innerHTML = `
            <div class="ieb-text">
              <strong>💬 ${UI.escHtml(env.appName || '인앱')} 브라우저에서는 앱 설치가 제한됩니다</strong>
              <span>크롬·삼성 인터넷(또는 Safari)으로 열면 바로 설치할 수 있어요.</span>
            </div>
            <div class="ieb-actions">
              ${extUrl
                ? `<button type="button" class="btn btn-primary btn-xs" id="btn-inapp-open-ext">🌐 외부 브라우저로 열기</button>`
                : `<button type="button" class="btn btn-primary btn-xs" id="btn-inapp-open-guide">📲 설치 방법 보기</button>`}
              <button type="button" class="ieb-close" id="btn-inapp-close" aria-label="배너 닫기">✕</button>
            </div>
          `;
          mobileHeader.insertAdjacentElement('afterend', banner);
          banner.querySelector('#btn-inapp-open-ext')?.addEventListener('click', () => {
            this.launchExternalBrowserFromInApp();
          });
          banner.querySelector('#btn-inapp-open-guide')?.addEventListener('click', () => {
            this.openMobileInstallGuideModal();
          });
          banner.querySelector('#btn-inapp-close')?.addEventListener('click', () => {
            banner.remove();
          });
        }
      }

      window.addEventListener('beforeinstallprompt', (e) => {
        e.preventDefault();
        this.deferredInstallPrompt = e;
        const mBtn = document.getElementById('btn-mobile-install');
        if (mBtn) {
          mBtn.classList.remove('hidden');
          mBtn.textContent = '📲 앱 설치';
        }
      });

      window.addEventListener('appinstalled', () => {
        this.deferredInstallPrompt = null;
        document.getElementById('btn-mobile-install')?.classList.add('hidden');
        document.getElementById('btn-sidebar-install')?.classList.add('hidden');
        root.WordRecall.UI.showToast('🎉 스마트폰 홈 화면에 [동윤준호 단어게임] 앱이 설치되었습니다!', 'success');
      });

      const handleInstallClick = async () => {
        await this.triggerInstallOrGuide();
      };

      document.getElementById('btn-mobile-install')?.addEventListener('click', handleInstallClick);
      document.getElementById('btn-sidebar-install')?.addEventListener('click', handleInstallClick);
    }

    isStandaloneApp() {
      return Boolean(
        (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) ||
        window.navigator.standalone === true
      );
    }

    async triggerInstallOrGuide() {
      if (this.deferredInstallPrompt) {
        try {
          await this.deferredInstallPrompt.prompt();
          const choice = await this.deferredInstallPrompt.userChoice;
          if (choice && choice.outcome === 'accepted') {
            this.deferredInstallPrompt = null;
          }
          return true;
        } catch (_) {
          // Fallback cleanly to visual install guide modal
        }
      }
      this.openMobileInstallGuideModal();
      return false;
    }

    openMobileInstallGuideModal() {
      const existing = document.getElementById('pwa-install-modal');
      if (existing) existing.remove();
      const { escHtml, showToast, detectInAppBrowser, buildExternalBrowserUrl } = root.WordRecall.UI;
      const liveUrl = this.getLivePublicUrl();
      const env = detectInAppBrowser();
      const externalUrl = buildExternalBrowserUrl(liveUrl);

      const inAppNoticeHtml = env.isInApp
        ? `
          <div class="pwa-inapp-alert">
            <div class="pia-head">⚠️ 현재 <strong>${escHtml(env.appName || '인앱')} 내부 화면</strong>이라 앱 설치가 차단되어 있어요!</div>
            <p class="pia-desc">
              ${escHtml(env.appName || '메신저')} 안에서 링크를 열면 임시 브라우저로 실행되어 설치 창이 뜨지 않습니다.<br/>
              아래 파란 버튼을 눌러 <strong>크롬·삼성 인터넷(또는 Safari)</strong>으로 이동한 뒤 <strong>[📲 앱 설치]</strong>를 누르면 바로 설치됩니다!
            </p>
            ${externalUrl
              ? `<button type="button" class="btn btn-primary full-width pia-launch-btn" id="btn-pwa-open-external">🌐 외부 브라우저(크롬·삼성·Safari)로 바로 열기 →</button>`
              : ''}
            <div class="pia-manual-tip">
              💡 버튼이 열리지 않으면 화면 <strong>오른쪽 맨 아래 점 3개(⋮)</strong> → <strong>"다른 브라우저로 열기"</strong>를 눌러주세요!
            </div>
          </div>
        `
        : '';

      const backdrop = document.createElement('div');
      backdrop.id = 'pwa-install-modal';
      backdrop.className = 'modal-backdrop';
      backdrop.innerHTML = `
        <div class="account-modal pwa-guide-modal" role="dialog" aria-modal="true" aria-label="스마트폰 앱 설치 안내">
          <div class="am-header">
            <h3>📱 스마트폰 앱으로 설치하기 (무료 · 오프라인 지원)</h3>
            <button type="button" class="icon-btn" id="btn-pwa-close" aria-label="닫기">✕</button>
          </div>
          ${inAppNoticeHtml}
          <div class="pwa-url-card">
            <span class="pwa-url-label">스마트폰 접속 주소 (크롬·삼성 인터넷·Safari에서 열기)</span>
            <div class="pwa-url-row">
              <code id="pwa-live-url">${escHtml(liveUrl)}</code>
              <button type="button" class="btn btn-primary btn-xs" id="btn-pwa-copy-url">📋 주소 복사</button>
            </div>
          </div>
          <div class="pwa-steps-grid">
            <div class="pwa-os-card">
              <strong>🤖 안드로이드 (갤럭시 · 크롬 / 삼성 인터넷)</strong>
              <ol>
                <li><strong>카카오톡에서 열었다면</strong> 먼저 우측 하단 <strong>⋮ → "다른 브라우저로 열기"</strong>로 크롬/삼성 인터넷을 엽니다.</li>
                <li>열린 화면에서 상단 <strong>[📲 앱 설치]</strong> 버튼 또는 브라우저 메뉴(⋮ / ≡)를 누릅니다.</li>
                <li><strong>"앱 설치"</strong> 또는 <strong>"홈 화면에 추가"</strong>를 누르면 바탕화면에 앱 아이콘이 생성됩니다!</li>
              </ol>
            </div>
            <div class="pwa-os-card">
              <strong>🍎 아이폰 / 아이패드 (Safari)</strong>
              <ol>
                <li>카카오톡에서 열었다면 우측 하단 <strong>공유/Safari 아이콘</strong>으로 Safari에서 엽니다.</li>
                <li>Safari 화면 아래쪽 <strong>공유 버튼(⬆️)</strong>을 누릅니다.</li>
                <li><strong>"홈 화면에 추가" → "추가"</strong>를 누르면 일반 앱처럼 전체 화면으로 실행됩니다!</li>
              </ol>
            </div>
          </div>
          <div class="am-info-note" style="margin-top:10px;">
            ✈️ 한 번 설치하면 오프라인 캐시(Service Worker)가 자동 작동해 <strong>와이파이 없는 지하철·비행기에서도 단어 복습·독해·듣기 공부</strong>가 가능합니다!
          </div>
        </div>
      `;
      document.body.appendChild(backdrop);

      const close = () => backdrop.remove();
      backdrop.querySelector('#btn-pwa-close')?.addEventListener('click', close);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
      backdrop.querySelector('#btn-pwa-open-external')?.addEventListener('click', () => {
        this.launchExternalBrowserFromInApp();
      });
      backdrop.querySelector('#btn-pwa-copy-url')?.addEventListener('click', async () => {
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(liveUrl);
          }
          showToast('📋 주소를 복사했습니다! 크롬·삼성 인터넷 주소창에 붙여넣으세요.', 'success');
        } catch (_) {
          showToast('위 주소를 직접 복사해 주세요.', 'info');
        }
      });
    }

    isAdminMode() {
      return Boolean(this.isAdminSession);
    }

    setAdminMode(enabled) {
      this.isAdminSession = Boolean(enabled);
      this.updateHud();
      const main = document.getElementById('main-content');
      if (main && this.currentView === 'dashboard') {
        this.renderDashboard(main);
      } else if (main && this.currentView === 'leaderboard') {
        this.leaderboardCtrl.render(main);
      } else if (main && this.currentView === 'stats') {
        this.statsCtrl.render(main);
      }
    }

    initCloudSyncHooks() {
      if (!this.cloudSync) return;
      root.WordRecall._onLocalRegistrySaved = () => {
        if (this._suppressCloudHook || !this.cloudSync || !this.cloudSync.isEnabled()) return;
        this.cloudSync.schedulePushRegistry();
      };
      root.WordRecall._onLocalStudentStateSaved = (studentId) => {
        if (this._suppressCloudHook || !this.cloudSync || !this.cloudSync.isEnabled() || !studentId) return;
        this.cloudSync.schedulePushStudentState(studentId);
      };
      this.cloudSync.onStatusChange((info) => {
        this.updateCloudSyncBadge(info);
      });
      this.updateCloudSyncBadge(this.cloudSync.getStatusInfo());
    }

    updateCloudSyncBadge(info) {
      const el = document.getElementById('sidebar-cloud-status');
      if (!el || !info) return;
      if (!info.enabled) {
        el.textContent = '☁️ 클라우드 동기화 미연결 (관리자에서 설정)';
        el.className = 'sidebar-cloud-pill is-off';
      } else if (info.status === 'synced') {
        el.textContent = '🟢 Firebase 자동 동기화 연결됨';
        el.className = 'sidebar-cloud-pill is-ok';
      } else if (info.status === 'syncing' || info.status === 'connecting') {
        el.textContent = '🔄 클라우드 자동 동기화 중...';
        el.className = 'sidebar-cloud-pill is-syncing';
      } else if (info.status === 'offline') {
        el.textContent = '✈️ 오프라인 모드 (연결 시 자동 동기화)';
        el.className = 'sidebar-cloud-pill is-off';
      } else {
        el.textContent = '⚠️ 클라우드 동기화 오류 (관리자 확인)';
        el.className = 'sidebar-cloud-pill is-err';
      }
    }

    onCloudDataUpdated() {
      this.updateHud();
      if (this.currentView === 'session') return; // Never disrupt active quiz/game
      const lockOverlay = document.getElementById('student-lock-overlay');
      if (lockOverlay && this.isLocked) {
        // Refresh lock screen cleanly ONLY when user isn't currently typing inside an input
        const activeTag = document.activeElement && document.activeElement.tagName;
        if (activeTag !== 'INPUT' && activeTag !== 'TEXTAREA' && activeTag !== 'SELECT') {
          root.WordRecall.Leaderboard.openLockScreenOverlay(this);
        }
        return;
      }
      const main = document.getElementById('main-content');
      if (!main) return;
      if (this.currentView === 'leaderboard') this.leaderboardCtrl.render(main);
      else if (this.currentView === 'dashboard') this.renderDashboard(main);
    }

    async init() {
      this.initCloudSyncHooks();
      this.bindShellEvents();
      this.initPwaMobileSupport();
      if (root.WordRecall.UI && typeof root.WordRecall.UI.initHoverDictionary === 'function') {
        root.WordRecall.UI.initHoverDictionary(
          () => this.getActiveWords(),
          (text) => root.WordRecall.Speech.speak(text, this.state.settings.ttsRate)
        );
      }

      // If Firebase Cloud Auto-Sync is configured, pull latest accounts & admin PIN before showing lock screen!
      if (this.cloudSync && this.cloudSync.isEnabled()) {
        this._suppressCloudHook = true;
        try {
          await this.cloudSync.pullAll({ timeoutMs: 2800 });
        } catch (_) {} finally {
          this._suppressCloudHook = false;
        }
        this.isLocked = Boolean(this.registry.sessionLocked) || !this.registry.students || this.registry.students.length === 0;
        if (this.registry.activeStudentId) {
          this.state = root.WordRecall.Accounts.loadStudentState(this.registry.activeStudentId);
        }
        this.cloudSync.startAutoSync();
      }

      this.ensureDaily();
      this.studyTimer.start();
      this.updateHud();
      this.navigate('dashboard');

      // N-04: Do not auto-enter unlocked workspace if session was locked/logged out or no student is registered yet
      if (this.isLocked || !this.registry.students || this.registry.students.length === 0) {
        this.isLocked = true;
        this.studyTimer.resetActivityState();
        root.WordRecall.Leaderboard.openLockScreenOverlay(this);
      }

      window.addEventListener('beforeunload', (e) => {
        if (this.guidedCourse) {
          e.preventDefault();
          e.returnValue = '오늘의 공부 코스가 아직 진행 중입니다.';
        }
      });

      if (root.WordRecall.Speech.isTTSSupported()) {
        window.speechSynthesis.getVoices();
      }
    }

    save() {
      if (!this.registry.activeStudentId) return true;
      const ok = root.WordRecall.Accounts.saveStudentState(this.registry.activeStudentId, this.state);
      if (!ok) {
        const now = Date.now();
        if (now - this.lastSaveErrorAt > 8000 && root.WordRecall.UI && root.WordRecall.UI.showToast) {
          this.lastSaveErrorAt = now;
          root.WordRecall.UI.showToast(
            '⚠️ 브라우저 저장 공간 부족 또는 저장 오류로 학습 기록이 저장되지 않았습니다. JSON 백업 후 브라우저 저장 공간을 확인해 주세요.',
            'error'
          );
        }
      }
      return ok;
    }

    syncDailyAdminReport(triggerAutoWebhook) {
      const Accounts = root.WordRecall.Accounts;
      const todayKey = root.WordRecall.SRS.getDateKey();
      const report = Accounts.buildDailyAdminReport(
        this.registry,
        this.registry.activeStudentId,
        todayKey,
        null,
        this.state
      );
      if (!report) return null;
      Accounts.saveDailyAdminReport(this.registry, report);

      const settings = this.registry.admin && this.registry.admin.reportSettings;
      const sentKey = `${report.studentId}::${todayKey}`;
      if (
        triggerAutoWebhook &&
        settings &&
        settings.autoSendDaily &&
        settings.webhookUrl &&
        !(settings.lastAutoSentMap && settings.lastAutoSentMap[sentKey])
      ) {
        Accounts.sendDailyAdminReportViaWebhook(this.registry, report).catch(() => {});
      }
      return report;
    }

    savePausedSession(session) {
      if (!session || typeof session.exportPauseSnapshot !== 'function') return;
      const snap = session.exportPauseSnapshot();
      if (!snap) {
        this.clearPausedSession();
        return;
      }
      const todayKey = root.WordRecall.SRS.getDateKey();
      this.state.pausedSession = {
        ...snap,
        date: todayKey,
        packId: this.state.activePackId,
        isGuided: Boolean(this.guidedCourse),
        guidedSteps: this.guidedCourse ? this.guidedCourse.steps : null,
        guidedIndex: this.guidedCourse ? this.guidedCourse.currentIndex : 0,
        guidedUnmetSteps: this.guidedCourse ? (this.guidedCourse.unmetSteps || []) : [],
        savedAt: Date.now()
      };
      this.save();
    }

    clearPausedSession() {
      if (this.state && this.state.pausedSession) {
        this.state.pausedSession = null;
        this.save();
      }
    }

    getValidPausedSession() {
      const p = this.state && this.state.pausedSession;
      if (!p || !Array.isArray(p.wordIds) || p.wordIds.length === 0) return null;
      const todayKey = root.WordRecall.SRS.getDateKey();
      if (p.date !== todayKey || p.packId !== this.state.activePackId) return null;
      if (typeof p.index !== 'number' || p.index < 0 || p.index >= p.wordIds.length) return null;
      return p;
    }

    resumePausedSession() {
      const p = this.getValidPausedSession();
      if (!p) return false;
      const words = this.getActiveWords();
      const byId = new Map(words.map((w) => [w.id, w]));
      const orderedWords = p.wordIds.map((id) => byId.get(id)).filter(Boolean);
      if (orderedWords.length === 0 || p.index >= orderedWords.length) {
        this.clearPausedSession();
        return false;
      }

      if (p.isGuided && Array.isArray(p.guidedSteps) && p.guidedSteps.length > 0) {
        this.guidedCourse = {
          steps: p.guidedSteps,
          currentIndex: Math.max(0, Math.min(p.guidedSteps.length - 1, p.guidedIndex || 0)),
          unmetSteps: Array.isArray(p.guidedUnmetSteps) ? p.guidedUnmetSteps.slice() : []
        };
        document.body.classList.add('guided-mode-active');
        this.runGuidedStep(this.guidedCourse.currentIndex, p);
        return true;
      }

      this.startTraining({
        mode: p.mode,
        title: p.title,
        words: orderedWords,
        setIndex: p.setIndex,
        resumeState: p,
        returnView: 'dashboard'
      });
      return true;
    }

    getCurrentStudent() {
      const found =
        this.registry.students.find((s) => s.id === this.registry.activeStudentId) ||
        this.registry.students[0];
      if (found) return found;
      return {
        id: null,
        name: '사용자 등록 필요',
        avatar: '🦊',
        schoolLevel: 'high',
        passwordConfigured: false,
        isUnregistered: true
      };
    }

    openAccountModal(initialTab) {
      if (this.guidedCourse) {
        root.WordRecall.UI.showToast('오늘의 공부 완주 중에는 학생을 전환할 수 없습니다.', 'warn');
        this.showGuidedAbortModal(() => {
          this.guidedCourse = null;
          document.body.classList.remove('guided-mode-active');
          root.WordRecall.Leaderboard.openAccountModal(this, initialTab);
        });
        return;
      }
      root.WordRecall.Leaderboard.openAccountModal(this, initialTab);
    }

    registerNewStudent({ name, password, avatar, schoolLevel, recoveryQuestion, recoveryAnswer }) {
      this.save();
      const res = root.WordRecall.Accounts.registerStudent(this.registry, {
        name,
        password,
        avatar,
        schoolLevel,
        recoveryQuestion,
        recoveryAnswer
      });
      if (!res.ok) return res;
      this.isLocked = false;
      this.isAdminSession = false;
      this.studyTimer.resetActivityState();
      root.WordRecall.Leaderboard.lockAdminSession();
      this.state = root.WordRecall.Accounts.loadStudentState(res.student.id);
      this.ensureDaily();
      this.updateHud();
      this.navigate('dashboard', { forceLeaveGuided: true });
      return res;
    }

    setSchoolLevel(schoolLevel) {
      const res = root.WordRecall.Accounts.updateStudentProfileMeta(
        this.registry,
        this.registry.activeStudentId,
        { schoolLevel }
      );
      if (res.ok) {
        const lv = root.WordRecall.Accounts.SCHOOL_LEVELS[schoolLevel];
        root.WordRecall.UI.showToast(`학습 수준을 [${lv.label}]으로 변경했습니다.`, 'info');
        this.updateHud();
      }
      return res;
    }

    switchStudent(studentId, password) {
      this.save();
      const res = root.WordRecall.Accounts.authenticateAndSwitch(this.registry, studentId, password);
      if (!res.ok) return res;
      this.isLocked = false;
      this.isAdminSession = false;
      this.studyTimer.resetActivityState();
      root.WordRecall.Leaderboard.lockAdminSession();
      this.state = root.WordRecall.Accounts.loadStudentState(res.student.id);
      this.ensureDaily();
      this.updateHud();
      this.navigate('dashboard', { forceLeaveGuided: true });
      return res;
    }

    lockSession() {
      const doLock = () => {
        this.save();
        if (this.activeSession) {
          this.activeSession.destroy();
          this.activeSession = null;
        }
        this.guidedCourse = null;
        document.body.classList.remove('guided-mode-active');
        this.isLocked = true;
        this.isAdminSession = false;
        this.studyTimer.resetActivityState();
        root.WordRecall.Leaderboard.lockAdminSession();
        root.WordRecall.Accounts.lockStudentSession(this.registry);
        this.updateHud();
        root.WordRecall.Leaderboard.openLockScreenOverlay(this);
      };
      if (this.guidedCourse) {
        this.showGuidedAbortModal(doLock);
        return;
      }
      doLock();
    }

    getActiveWords() {
      return root.WordRecall.Storage.getPackWords(this.state, this.state.activePackId);
    }

    getActiveProgressMap() {
      const id = this.state.activePackId;
      if (!this.state.packs[id]) {
        this.state.packs[id] = { id, customWords: [], overrides: {}, progress: {} };
      }
      return this.state.packs[id].progress;
    }

    getWordProgress(wordId) {
      return root.WordRecall.SRS.ensureProgress(this.getActiveProgressMap(), wordId);
    }

    ensureDaily(forceRebuildSets) {
      const words = this.getActiveWords();
      root.WordRecall.Daily.ensureDailyRoutine(this.state, words, Date.now(), forceRebuildSets);
      this.save();
    }

    setDailyNewTarget(targetNum) {
      this.state.settings.dailyNewTarget = Math.max(0, Math.floor(Number(targetNum) || 0));
      this.ensureDaily(true);
      this.updateHud();
      root.WordRecall.UI.showToast(
        this.state.settings.dailyNewTarget === 0
          ? '일일 신규 목표를 0개(복습 전용)로 설정했습니다.'
          : `일일 신규 목표를 최대 ${this.state.settings.dailyNewTarget}개로 설정했습니다.`,
        'info'
      );
      if (this.currentView === 'dashboard') {
        this.renderDashboard(document.getElementById('main-content'));
      }
    }

    switchPack(packId) {
      if (this.guidedCourse) {
        root.WordRecall.UI.showToast('오늘의 공부 완주 코스가 진행 중입니다. 끝까지 완료하거나 중단 요청을 확인해 주세요.', 'warn');
        this.showGuidedAbortModal(() => {
          this.guidedCourse = null;
          this.switchPack(packId);
        });
        return;
      }
      if (!root.WordRecall.WordPacks.WORD_PACKS[packId]) return;
      if (this.activeSession) {
        this.activeSession.destroy();
        this.activeSession = null;
      }
      this.state.activePackId = packId;
      this.ensureDaily();
      this.updateHud();
      const packName = root.WordRecall.WordPacks.WORD_PACKS[packId].name;
      root.WordRecall.UI.showToast(`[${packName}] 단어팩으로 전환했습니다.`, 'info');
      this.navigate(this.currentView === 'session' ? 'dashboard' : this.currentView);
    }

    recordWordAnswer(word, isCorrect, modeKey, hintUsed, reviewOpts) {
      const progMap = this.getActiveProgressMap();
      const prevProg = root.WordRecall.SRS.ensureProgress(progMap, word.id);
      const wasNew = prevProg.stage === 0;

      const reviewResult = root.WordRecall.SRS.applyReview(prevProg, isCorrect, Date.now(), {
        hintUsed: Boolean(hintUsed),
        ...(reviewOpts || {})
      });
      progMap[word.id] = reviewResult.progress;

      const reward = root.WordRecall.Rewards.applyAnswerReward({
        profile: this.state.profile,
        wordProgress: progMap[word.id],
        reviewResult,
        mode: modeKey,
        isCorrect,
        hintUsed: Boolean(hintUsed),
        totalWordCount: this.getActiveWords().length
      });

      if (!reviewResult.isEarlyPractice && !reviewResult.isAssistedPractice) {
        this.ensureDaily();
        root.WordRecall.Daily.recordDailyAnswer(this.state.dailyRoutine, word.id, isCorrect, wasNew);
      }

      this.save();
      return { reviewResult, reward };
    }

    claimBossVictory(isWeekly) {
      const result = root.WordRecall.Rewards.applyBossVictory(
        this.state.profile,
        isWeekly,
        Date.now(),
        this.getActiveWords().length
      );
      if (!isWeekly && this.state.dailyRoutine) {
        this.state.dailyRoutine.bossCleared = true;
      }
      this.save();
      return result;
    }

    bindShellEvents() {
      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-nav');
          this.navigate(target);
        });
      });

      document.querySelectorAll('[data-pack-switch]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.switchPack(btn.getAttribute('data-pack-switch'));
        });
      });

      const soundBtn = document.getElementById('btn-toggle-sound');
      if (soundBtn) {
        soundBtn.addEventListener('click', () => {
          this.state.settings.soundEnabled = !this.state.settings.soundEnabled;
          this.save();
          this.updateHud();
        });
      }

      document.getElementById('btn-open-account-modal')?.addEventListener('click', () => {
        this.openAccountModal('switch');
      });

      document.getElementById('btn-sidebar-register')?.addEventListener('click', () => {
        this.openAccountModal('register');
      });

      document.getElementById('btn-sidebar-admin')?.addEventListener('click', () => {
        if (!this.isAdminMode()) {
          root.WordRecall.UI.showToast('학생 계정 로그인 중에는 관리자 기능이 비활성화됩니다. [🔑 로그인 > 🛡️ 관리자 로그인] 또는 로그아웃 후 이용해 주세요.', 'warn');
          return;
        }
        root.WordRecall.Leaderboard.openAdminRewardsModal(this, () => {
          this.updateHud();
          if (this.currentView === 'dashboard') this.renderDashboard(document.getElementById('main-content'));
          else if (this.currentView === 'leaderboard') this.leaderboardCtrl.render(document.getElementById('main-content'));
        }, 'users');
      });

      document.getElementById('btn-mobile-account')?.addEventListener('click', () => {
        this.openAccountModal('switch');
      });

      document.getElementById('btn-mobile-admin')?.addEventListener('click', () => {
        if (!this.isAdminMode()) {
          root.WordRecall.UI.showToast('학생 계정 로그인 중에는 관리자 기능이 비활성화됩니다.', 'warn');
          return;
        }
        root.WordRecall.Leaderboard.openAdminRewardsModal(this, () => {
          this.updateHud();
          if (this.currentView === 'dashboard') this.renderDashboard(document.getElementById('main-content'));
        }, 'users');
      });

      document.getElementById('btn-sidebar-lock')?.addEventListener('click', () => {
        this.lockSession();
      });

      document.getElementById('btn-mobile-lock')?.addEventListener('click', () => {
        this.lockSession();
      });

      document.getElementById('btn-hud-streak')?.addEventListener('click', () => {
        root.WordRecall.Leaderboard.openAttendanceModal(this, this.registry.activeStudentId);
      });

      document.addEventListener('keydown', (e) => {
        if (this.currentView === 'session' && this.activeSession) {
          this.activeSession.handleKeydown(e);
        } else if (this.currentView === 'diagnostic') {
          this.diagnosticCtrl.handleKeydown(e);
        }
      });

      // Global click-to-pronounce for any clickable English word across the entire app!
      document.addEventListener('click', (e) => {
        const el = e.target && e.target.closest ? e.target.closest('[data-speak-word]') : null;
        if (!el) return;
        if (el.hasAttribute('data-choice-id') || el.hasAttribute('data-bingo-cell')) return;
        const wordText = el.getAttribute('data-speak-word');
        if (wordText) {
          root.WordRecall.Speech.speak(wordText, this.state.settings.ttsRate);
        }
      });
    }

    updateHud() {
      const profile = this.state.profile;
      const lvl = root.WordRecall.Rewards.getLevelInfo(profile.xp);
      const words = this.getActiveWords();
      const buckets = root.WordRecall.SRS.getReviewQueueBuckets(words, this.getActiveProgressMap());
      const title = profile.equippedTitle || lvl.defaultTitle;

      const setEl = (id, text) => {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
      };

      const adminActive = this.isAdminMode();
      const adminUsername = (this.registry.admin && this.registry.admin.username) || 'admin';
      const currentStudent = this.getCurrentStudent();
      const hasRegistered = Boolean(currentStudent && !currentStudent.isUnregistered && this.registry.students.length > 0);
      const avatarEl = document.getElementById('sidebar-student-avatar');
      if (adminActive) {
        if (avatarEl) {
          avatarEl.innerHTML = '<span class="sab-admin-emblem" aria-hidden="true">🛡️</span>';
        }
        setEl('sidebar-student-name', `${adminUsername} (관리자)`);
        setEl('mobile-student-name', `🛡️ ${adminUsername}`);
        setEl('sidebar-student-count', `관리자 계정 · 학생 ${this.registry.students.length}명 관리`);
      } else {
        if (avatarEl && root.WordRecall.Mascots) {
          avatarEl.innerHTML = root.WordRecall.Mascots.renderAvatarSvg(currentStudent ? currentStudent.avatar : '🦊', 34);
        } else {
          setEl('sidebar-student-avatar', currentStudent ? currentStudent.avatar : '🦊');
        }
        setEl('sidebar-student-name', hasRegistered ? currentStudent.name : '사용자 등록 필요');
        setEl('mobile-student-name', hasRegistered ? currentStudent.name : '등록·로그인');
        setEl('sidebar-student-count', hasRegistered ? `학생 계정 · 등록 ${this.registry.students.length}명` : '등록된 사용자 0명');
      }
      document.body.setAttribute('data-pack', this.state.activePackId || 'csat');

      const unreadAdminMsgs = root.WordRecall.Accounts.getUnreadAdminMessagesCount
        ? root.WordRecall.Accounts.getUnreadAdminMessagesCount(this.registry)
        : 0;
      const sidebarAdminBtn = document.getElementById('btn-sidebar-admin');
      if (sidebarAdminBtn) {
        sidebarAdminBtn.disabled = !adminActive;
        sidebarAdminBtn.classList.toggle('is-admin-unlocked', adminActive);
        sidebarAdminBtn.textContent = adminActive && unreadAdminMsgs > 0
          ? `🛡️ 관리자 (${unreadAdminMsgs})`
          : '🛡️ 관리자';
        sidebarAdminBtn.title = adminActive
          ? (unreadAdminMsgs > 0 ? `관리자 센터 열기 (새 보상 신청 메시지 ${unreadAdminMsgs}건)` : '관리자 센터 열기')
          : '학생 계정 로그인 중에는 관리자 버튼이 비활성화됩니다 (관리자 아이디 admin으로 로그인 필요)';
      }
      const mobileAdminBtn = document.getElementById('btn-mobile-admin');
      if (mobileAdminBtn) {
        mobileAdminBtn.disabled = !adminActive;
        mobileAdminBtn.title = adminActive ? '관리자 센터 열기' : '학생 로그인 중 관리자 비활성화';
      }

      setEl('hud-level', `Lv.${lvl.level}`);
      setEl('hud-title', title);
      setEl('hud-xp-text', `${lvl.currentLevelXp} / ${lvl.nextLevelXp} XP`);
      setEl('hud-streak', `${profile.streak}일`);
      setEl('hud-combo', `${profile.combo}콤보`);
      setEl('hud-coins', `${profile.coins}`);
      setEl('nav-due-badge', buckets.dueNow.length > 0 ? String(buckets.dueNow.length) : '');

      const xpFill = document.getElementById('hud-xp-fill');
      if (xpFill) xpFill.style.width = `${lvl.percent}%`;

      const soundBtn = document.getElementById('btn-toggle-sound');
      if (soundBtn) {
        soundBtn.textContent = this.state.settings.soundEnabled ? '🔊 효과음' : '🔇 음소거';
      }

      document.querySelectorAll('[data-pack-switch]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-pack-switch') === this.state.activePackId);
      });
    }

    navigate(view, opts) {
      if (this.guidedCourse && !(opts && opts.forceLeaveGuided)) {
        root.WordRecall.UI.showToast('오늘의 공부 완주 중에는 다른 메뉴로 이동할 수 없습니다!', 'warn');
        this.showGuidedAbortModal(() => {
          if (this.activeSession) this.savePausedSession(this.activeSession);
          this.guidedCourse = null;
          document.body.classList.remove('guided-mode-active');
          this.navigate(view, { ...opts, forceLeaveGuided: true });
        });
        return;
      }
      if (this.activeSession) {
        this.activeSession.destroy();
        this.activeSession = null;
      }
      if (this.comprehensionCtrl && view !== 'comprehension') {
        this.comprehensionCtrl.stopAudio();
      }
      this.currentView = view;

      document.querySelectorAll('[data-nav]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-nav') === view);
      });

      const main = document.getElementById('main-content');
      if (!main) return;

      this.ensureDaily();
      this.updateHud();

      if (view === 'dashboard') this.renderDashboard(main);
      else if (view === 'arena') this.renderArena(main);
      else if (view === 'comprehension' && this.comprehensionCtrl) this.comprehensionCtrl.render(main, opts);
      else if (view === 'diagnostic') this.diagnosticCtrl.render(main);
      else if (view === 'library') this.libraryCtrl.render(main, opts);
      else if (view === 'stats') this.statsCtrl.render(main);
      else if (view === 'leaderboard') this.leaderboardCtrl.render(main);

      main.scrollTop = 0;
      window.scrollTo({ top: 0, behavior: 'instant' });
    }

    startGuidedCourse(opts) {
      const fresh = Boolean(opts && opts.fresh);
      if (!fresh) {
        const paused = this.getValidPausedSession();
        if (paused && paused.isGuided) {
          root.WordRecall.UI.showToast(`멈춘 위치(${paused.index + 1}/${paused.wordIds.length}번)부터 이어서 시작합니다!`, 'info');
          this.resumePausedSession();
          return;
        }
      } else {
        this.clearPausedSession();
      }
      this.ensureDaily();
      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const routine = this.state.dailyRoutine;
      const steps = root.WordRecall.Daily.buildGuidedCourseSteps(words, progMap, routine, Date.now(), {
        includeStageGames: true
      });
      if (steps.length === 0) {
        root.WordRecall.UI.showToast('오늘의 모든 단계를 이미 완료했습니다! 🎉', 'success');
        this.navigate('arena');
        return;
      }
      this.guidedCourse = {
        steps,
        currentIndex: 0,
        unmetSteps: [],
        usedActivityIds: [],
        lastActivityId: null,
        lastStageWordIds: []
      };
      document.body.classList.add('guided-mode-active');
      this.runGuidedStep(0);
    }

    launchStageBonusActivity(bonus, returnView, guidedOpts) {
      if (!bonus || !Array.isArray(bonus.words) || bonus.words.length === 0) return false;
      const main = document.getElementById('main-content');
      if (!main) return false;
      if (this.activeSession) this.activeSession.destroy();
      this.currentView = 'session';
      this.lastStandaloneBonusId = bonus.activityId;

      const progMap = this.getActiveProgressMap();
      const finishCb = (res) => {
        this.syncDailyAdminReport(false);
        this.activeSession = null;
        if (guidedOpts && typeof guidedOpts.onStepComplete === 'function') {
          guidedOpts.onStepComplete(res);
          return;
        }
        this.navigate(returnView || 'dashboard');
      };

      const guided = guidedOpts ? guidedOpts.guided : null;

      if (bonus.kind === 'minigame_bingo') {
        this.activeSession = new root.WordRecall.MiniGames.WordBingoSession(this, {
          size: bonus.size || 3,
          targetLines: guided ? 1 : 2,
          title: bonus.title,
          words: bonus.words,
          progressMap: progMap,
          guided,
          onFinish: finishCb
        });
        this.activeSession.start(main);
        return true;
      }

      if (bonus.kind === 'minigame_puzzle') {
        this.activeSession = new root.WordRecall.MiniGames.WordPuzzleSession(this, {
          subGame: bonus.subGame || 'crossword',
          title: bonus.title,
          words: bonus.words,
          maxWords: bonus.words.length,
          gridSize: bonus.gridSize || 9,
          progressMap: progMap,
          guided,
          onFinish: finishCb
        });
        this.activeSession.start(main);
        return true;
      }

      this.activeSession = new root.WordRecall.Modes.TrainingSession(this, {
        mode: bonus.mode || 'flashcard',
        title: bonus.title,
        words: bonus.words,
        allWords: this.getActiveWords(),
        guided,
        onFinish: finishCb
      });
      this.activeSession.start(main);
      return true;
    }

    runGuidedStep(idx, resumeSnapshot) {
      if (!this.guidedCourse) return;
      const { steps } = this.guidedCourse;
      if (idx >= steps.length) {
        this.finishGuidedCourse();
        return;
      }

      this.guidedCourse.currentIndex = idx;
      const step = steps[idx];
      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const routine = this.state.dailyRoutine;
      const SRS = root.WordRecall.SRS;
      const Daily = root.WordRecall.Daily;
      const byId = new Map(words.map((w) => [w.id, w]));

      const guidedAbortHandler = () => {
        this.showGuidedAbortModal(() => {
          if (this.activeSession && typeof this.activeSession.exportPauseSnapshot === 'function') {
            this.savePausedSession(this.activeSession);
          }
          this.guidedCourse = null;
          document.body.classList.remove('guided-mode-active');
          root.WordRecall.UI.showToast('멈춘 위치를 저장했습니다. 다음에 바로 이어서 시작할 수 있어요!', 'info');
          this.navigate('dashboard', { forceLeaveGuided: true });
        });
      };

      // Stage-end random Arena game/drill step (includes recently learned + previously learned words!)
      if (step.kind === 'stage_game' && !resumeSnapshot) {
        let recentIds = Array.isArray(this.guidedCourse.lastStageWordIds)
          ? this.guidedCourse.lastStageWordIds.slice()
          : [];
        if (recentIds.length === 0 && typeof step.setIndex === 'number' && routine.sets[step.setIndex]) {
          recentIds = routine.sets[step.setIndex].wordIds || [];
        }
        const rolled = Daily.pickStageInterleaveActivity(words, progMap, {
          recentWordIds: recentIds,
          usedActivityIds: this.guidedCourse.usedActivityIds || [],
          lastActivityId: this.guidedCourse.lastActivityId || null,
          stagePrefix: step.stagePrefix || '단계 마무리 랜덤 미션'
        });

        if (!rolled) {
          this.runGuidedStep(idx + 1);
          return;
        }

        if (!Array.isArray(this.guidedCourse.usedActivityIds)) this.guidedCourse.usedActivityIds = [];
        this.guidedCourse.usedActivityIds.push(rolled.activityId);
        this.guidedCourse.lastActivityId = rolled.activityId;
        step.shortLabel = rolled.shortLabel;
        step.title = rolled.title;

        root.WordRecall.UI.showToast(
          `🎲 랜덤 게임·훈련 출제: [${rolled.icon} ${rolled.label}] — 방금 배운 단어가 포함되어 진행됩니다!`,
          'gold'
        );

        this.launchStageBonusActivity(rolled, 'dashboard', {
          guided: {
            steps,
            currentIndex: idx,
            onAbortRequest: guidedAbortHandler
          },
          onStepComplete: () => {
            if (!this.guidedCourse) {
              this.navigate('dashboard', { forceLeaveGuided: true });
              return;
            }
            this.runGuidedStep(idx + 1);
          }
        });
        return;
      }

      let mode = 'flashcard';
      let sessionWords = [];
      let setIndex = null;

      if (resumeSnapshot && Array.isArray(resumeSnapshot.wordIds) && resumeSnapshot.wordIds.length > 0) {
        mode = resumeSnapshot.mode;
        setIndex = typeof resumeSnapshot.setIndex === 'number' ? resumeSnapshot.setIndex : null;
        sessionWords = resumeSnapshot.wordIds.map((id) => byId.get(id)).filter(Boolean);
      } else if (step.kind === 'review') {
        mode = 'flashcard';
        sessionWords = SRS.buildTodayReviewQueue(words, progMap);
      } else if (step.kind === 'set_study') {
        mode = 'new_set_study';
        setIndex = step.setIndex;
        const setObj = routine.sets[setIndex];
        sessionWords = (setObj ? setObj.wordIds : []).map((id) => byId.get(id)).filter(Boolean);
      } else if (step.kind === 'set_test') {
        mode = 'mini_test';
        setIndex = step.setIndex;
        const setObj = routine.sets[setIndex];
        sessionWords = SRS.shuffle((setObj ? setObj.wordIds : []).map((id) => byId.get(id)).filter(Boolean));
      } else if (step.kind === 'boss') {
        mode = 'boss';
        sessionWords = Daily.buildBossQueue(words, progMap, routine, false);
      } else if (step.kind === 'bedtime') {
        mode = 'bedtime';
        sessionWords = Daily.buildBedtimeQueue(words, progMap, routine);
      }

      if (sessionWords.length === 0) {
        this.runGuidedStep(idx + 1);
        return;
      }

      const main = document.getElementById('main-content');
      if (this.activeSession) this.activeSession.destroy();
      this.currentView = 'session';

      this.activeSession = new root.WordRecall.Modes.TrainingSession(this, {
        mode,
        title: (resumeSnapshot && resumeSnapshot.title) || step.title,
        words: sessionWords,
        allWords: words,
        setIndex,
        resumeState: resumeSnapshot || null,
        guided: {
          steps,
          currentIndex: idx,
          onAbortRequest: guidedAbortHandler
        },
        onFinish: (result) => {
          this.syncDailyAdminReport(false);
          this.activeSession = null;
          if (!this.guidedCourse) {
            this.navigate('dashboard', { forceLeaveGuided: true });
            return;
          }
          // Record practiced words so the immediately following stage-end random game/drill includes them!
          if (result && Array.isArray(result.wordIds) && result.wordIds.length > 0) {
            this.guidedCourse.lastStageWordIds = result.wordIds.slice();
          } else if (sessionWords.length > 0) {
            this.guidedCourse.lastStageWordIds = sessionWords.map((w) => w.id);
          }
          // Track mini-test failure (<70%) or boss defeat so completion status is accurate
          if (step.kind === 'set_test' && result && result.passed === false) {
            this.guidedCourse.unmetSteps.push({
              title: step.title,
              reason: `정답률 ${result.accuracy || 0}% (70% 이상 통과 필요)`
            });
          }
          if (step.kind === 'boss' && result && result.bossDefeated === false) {
            this.guidedCourse.unmetSteps.push({
              title: step.title,
              reason: '보스 격파 실패 (방패 소진)'
            });
          }
          this.runGuidedStep(idx + 1);
        }
      });
      this.activeSession.start(main);
    }

    finishGuidedCourse() {
      this.clearPausedSession();
      const completedStepsCount = this.guidedCourse ? this.guidedCourse.steps.length : 0;
      const unmetSteps = (this.guidedCourse && this.guidedCourse.unmetSteps) || [];
      this.guidedCourse = null;
      document.body.classList.remove('guided-mode-active');

      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const summaryInfo = root.WordRecall.Daily.buildCourseFinishSummary(
        words,
        progMap,
        this.state.dailyRoutine,
        Date.now(),
        unmetSteps
      );

      let bonus = null;
      if (summaryInfo.isFullyCleared) {
        bonus = root.WordRecall.Rewards.applyGuidedCourseCompletionBonus(
          this.state.profile,
          Date.now(),
          words.length
        );
        root.WordRecall.Speech.SFX.levelUp(this.state.settings.soundEnabled);
        if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(28);
      }

      this.save();
      this.syncDailyAdminReport(true);
      this.updateHud();

      const main = document.getElementById('main-content');
      if (!main) return;
      const { escHtml } = root.WordRecall.UI;
      const timeLog = this.studyTimer.getTodayTimeLog();
      const ST = root.WordRecall.StudyTimer;
      const focusPct = ST.calcFocusRate(timeLog.activeSeconds, timeLog.screenSeconds);

      main.innerHTML = `
        <div class="summary-card course-complete-card">
          <div class="summary-header">
            <div class="trophy-hero">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderCoachMascot(summaryInfo.isFullyCleared ? 'excited' : 'happy', 110) : '🏆'}</div>
            <h2>${summaryInfo.isFullyCleared ? '오늘의 공부 코스 끝까지 완주! 🎉' : '코스 진행 종료 — 미통과 단계 재도전 필요'}</h2>
            <p>${summaryInfo.isFullyCleared
              ? `총 ${completedStepsCount}단계를 모두 통과하며 끝까지 해냈어요. 정말 대단해요!`
              : `총 ${completedStepsCount}단계를 끝까지 마쳤지만 ${unmetSteps.length}개 단계에서 통과 기준을 채우지 못했어요. 재도전 후 완주 보상을 받아 보세요!`}</p>
          </div>

          ${summaryInfo.isFullyCleared && bonus ? `
            <div class="boss-reward-callout">
              ${bonus.alreadyClaimed
                ? '오늘 완주 보너스는 이미 수령했습니다. 추가 복습까지 완벽해요!'
                : `끝까지 완주 특별 보상: <strong>+${bonus.xpGained} XP</strong> · <strong>+${bonus.coinsGained} 코인</strong> 지급!`}
            </div>
          ` : `
            <div class="summary-wrong-list">
              <h4>재도전이 필요한 단계 (${unmetSteps.length}개)</h4>
              <div class="wrong-chips">
                ${unmetSteps.map((u) => `<span class="wrong-chip"><b>${escHtml(u.title)}</b> · ${escHtml(u.reason)}</span>`).join('')}
              </div>
            </div>
          `}

          ${summaryInfo.hasRemainingScheduled ? `
            <div class="course-remaining-notice">
              <strong>⏰ 오늘 남은 예약 복습 안내</strong>
              <p>${escHtml(summaryInfo.remainingNotice)}</p>
            </div>
          ` : ''}

          ${summaryInfo.bedtimeAvailable ? `
            <div class="course-evening-notice">
              <strong>🌙 저녁 미션 안내 (자기 전 5분 복습)</strong>
              <p>오늘 배운 ${summaryInfo.bedtimeQueueSize}개 단어가 저녁 복습 큐에 준비되었습니다. 잠들기 전 5분만 가볍게 확인해 보세요!</p>
            </div>
          ` : ''}

          <div class="summary-metrics">
            <div class="metric-tile"><span>화면을 켠 전체 시간</span><strong>${ST.formatDurationKo(timeLog.screenSeconds)}</strong></div>
            <div class="metric-tile safe-tile"><span>활동 기반 학습시간</span><strong>${ST.formatDurationKo(timeLog.activeSeconds)}</strong></div>
            <div class="metric-tile accent-xp"><span>오늘 집중도</span><strong>${focusPct}%</strong></div>
          </div>

          <div class="summary-actions">
            ${!summaryInfo.isFullyCleared ? '<button type="button" class="btn btn-primary btn-lg" id="btn-course-retry">미통과 단계 다시 도전하기</button>' : ''}
            <button type="button" class="btn ${summaryInfo.isFullyCleared ? 'btn-primary' : 'btn-secondary'} btn-lg" id="btn-course-home">홈으로 돌아가기</button>
            <button type="button" class="btn btn-secondary btn-lg" id="btn-course-stats">내 기록·통계 보기</button>
          </div>
        </div>
      `;

      main.querySelector('#btn-course-retry')?.addEventListener('click', () => this.startGuidedCourse());
      main.querySelector('#btn-course-home')?.addEventListener('click', () => this.navigate('dashboard', { forceLeaveGuided: true }));
      main.querySelector('#btn-course-stats')?.addEventListener('click', () => this.navigate('stats', { forceLeaveGuided: true }));
    }

    showGuidedAbortModal(onConfirmAbort) {
      const existing = document.getElementById('guided-abort-modal');
      if (existing) existing.remove();

      const remain = this.guidedCourse
        ? Math.max(1, this.guidedCourse.steps.length - this.guidedCourse.currentIndex)
        : 1;

      const overlay = document.createElement('div');
      overlay.id = 'guided-abort-modal';
      overlay.className = 'modal-backdrop';
      overlay.innerHTML = `
        <div class="abort-modal" role="dialog" aria-modal="true" aria-labelledby="abort-modal-title">
          <h3 id="abort-modal-title">잠깐! 아직 오늘 공부가 ${remain}단계 남았어요</h3>
          <p>지금 중단하면 <strong>끝까지 완주 보너스(+100 XP · +50 코인)</strong>를 받을 수 없어요. 조금만 더 힘내서 오늘 분량을 끝까지 마쳐 볼까요?</p>
          <div class="abort-modal-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-modal-keep-going">계속 공부하기 (추천)</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-modal-confirm-abort" disabled>정말 급한 일로 중단하기 (5초)</button>
          </div>
        </div>
      `;
      document.body.appendChild(overlay);

      let waitSec = 5;
      const confirmBtn = overlay.querySelector('#btn-modal-confirm-abort');
      const timer = setInterval(() => {
        waitSec -= 1;
        if (waitSec <= 0) {
          clearInterval(timer);
          if (confirmBtn) {
            confirmBtn.disabled = false;
            confirmBtn.textContent = '그래도 중단하고 나가기';
          }
        } else if (confirmBtn) {
          confirmBtn.textContent = `정말 급한 일로 중단하기 (${waitSec}초)`;
        }
      }, 1000);

      const close = () => {
        clearInterval(timer);
        overlay.remove();
      };

      overlay.querySelector('#btn-modal-keep-going')?.addEventListener('click', close);
      confirmBtn?.addEventListener('click', () => {
        if (confirmBtn.disabled) return;
        close();
        if (typeof onConfirmAbort === 'function') onConfirmAbort();
      });
    }

    startBingoGame(size, returnView) {
      const main = document.getElementById('main-content');
      if (!main) return;
      if (this.activeSession) this.activeSession.destroy();
      this.currentView = 'session';
      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const eligible = root.WordRecall.Daily.buildMinigamePool(words, progMap);
      this.activeSession = new root.WordRecall.MiniGames.WordBingoSession(this, {
        size: size || 4,
        words: eligible,
        progressMap: progMap,
        onFinish: () => {
          this.syncDailyAdminReport(false);
          this.activeSession = null;
          this.navigate(returnView || 'arena');
        }
      });
      this.activeSession.start(main);
    }

    startPuzzleGame(subGame, returnView) {
      const main = document.getElementById('main-content');
      if (!main) return;
      if (this.activeSession) this.activeSession.destroy();
      this.currentView = 'session';
      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const eligible = root.WordRecall.Daily.buildMinigamePool(words, progMap);
      this.activeSession = new root.WordRecall.MiniGames.WordPuzzleSession(this, {
        subGame: subGame || 'crossword',
        words: eligible,
        progressMap: progMap,
        onFinish: () => {
          this.syncDailyAdminReport(false);
          this.activeSession = null;
          this.navigate(returnView || 'arena');
        }
      });
      this.activeSession.start(main);
    }

    startTraining(config) {
      const main = document.getElementById('main-content');
      if (!main) return;
      if (this.activeSession) {
        this.activeSession.destroy();
      }
      this.currentView = 'session';
      const returnView = config.returnView || 'dashboard';

      this.activeSession = new root.WordRecall.Modes.TrainingSession(this, {
        ...config,
        allWords: this.getActiveWords(),
        onFinish: (result) => {
          this.syncDailyAdminReport(false);
          this.activeSession = null;
          if (result && result.startMiniTest && typeof result.setIndex === 'number') {
            this.startSetMiniTest(result.setIndex);
            return;
          }
          if (result && result.launchStageBonus) {
            this.launchStageBonusActivity(result.launchStageBonus, returnView);
            return;
          }
          if (config.afterFinish) config.afterFinish(result);
          this.navigate(returnView);
        }
      });
      this.activeSession.start(main);
    }

    startSetStudy(setIndex) {
      this.ensureDaily();
      const setObj = this.state.dailyRoutine.sets[setIndex];
      if (!setObj || setObj.wordIds.length === 0) {
        root.WordRecall.UI.showToast('배정된 신규 단어가 없습니다. (복습 우선 조절 또는 신규 목표 설정을 확인하세요)', 'info');
        return;
      }
      const byId = new Map(this.getActiveWords().map((w) => [w.id, w]));
      const setWords = setObj.wordIds.map((id) => byId.get(id)).filter(Boolean);
      this.startTraining({
        mode: 'new_set_study',
        title: `${setObj.label} (${setWords.length}단어 익히기)`,
        words: setWords,
        setIndex,
        returnView: 'dashboard'
      });
    }

    startSetMiniTest(setIndex) {
      this.ensureDaily();
      const paused = this.getValidPausedSession();
      if (paused && paused.mode === 'mini_test' && paused.setIndex === setIndex) {
        root.WordRecall.UI.showToast(`멈춘 위치(${paused.index + 1}/${paused.wordIds.length}번)부터 이어서 시작합니다!`, 'info');
        this.resumePausedSession();
        return;
      }
      const setObj = this.state.dailyRoutine.sets[setIndex];
      if (!setObj || setObj.wordIds.length === 0) return;
      const byId = new Map(this.getActiveWords().map((w) => [w.id, w]));
      const setWords = root.WordRecall.SRS.shuffle(setObj.wordIds.map((id) => byId.get(id)).filter(Boolean));
      this.startTraining({
        mode: 'mini_test',
        title: `${setObj.label} 미니 테스트`,
        words: setWords,
        setIndex,
        offerStageBonus: true,
        returnView: 'dashboard'
      });
    }

    renderDashboard(main) {
      const { escHtml } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const Daily = root.WordRecall.Daily;
      const Rewards = root.WordRecall.Rewards;

      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const routine = Daily.ensureDailyRoutine(this.state, words);
      const buckets = SRS.getReviewQueueBuckets(words, progMap);
      const dueNow = buckets.dueNow;
      const upcomingToday = buckets.upcomingToday;
      const totalRemainingToday = buckets.totalRemainingToday;

      const intensive = SRS.getIntensiveWords(words, progMap);
      const undiagImported = SRS.getUndiagnosedImportedWords(words, progMap);
      const recovery = SRS.getRecoveryProgress(words, progMap);
      const packMeta = root.WordRecall.WordPacks.WORD_PACKS[this.state.activePackId];
      const todayKey = SRS.getDateKey();
      const todayLog = (this.state.profile.dailyLogs && this.state.profile.dailyLogs[todayKey]) || {
        reviewed: 0,
        newLearned: 0,
        xpEarned: 0
      };
      const weekKey = Rewards.getIsoWeekKey();
      const weeklyDone = this.state.profile.lastWeeklyBossWinWeek === weekKey;

      const activeSets = (routine.sets || []).filter((s) => s && Array.isArray(s.wordIds) && s.wordIds.length > 0);
      const setsPassed = activeSets.filter((s) => s.miniTestPassed).length;
      const nextSet = activeSets.find((s) => !s.miniTestPassed) || activeSets[0] || null;
      const step1Done = totalRemainingToday === 0 && todayLog.reviewed > 0;
      const step2Done = activeSets.length > 0 && setsPassed >= activeSets.length;
      const userNewSetting =
        this.state.settings && typeof this.state.settings.dailyNewTarget === 'number'
          ? this.state.settings.dailyNewTarget
          : 30;
      const earliestText = buckets.earliestUpcomingAt
        ? SRS.formatRelativeDue(buckets.earliestUpcomingAt, 1)
        : '';

      const guidedSteps = Daily.buildGuidedCourseSteps(words, progMap, routine, Date.now(), {
        includeStageGames: true
      });
      const timeLog = this.studyTimer.getTodayTimeLog();
      const ST = root.WordRecall.StudyTimer;
      const focusPct = ST.calcFocusRate(timeLog.activeSeconds, timeLog.screenSeconds);
      const currentStudent = this.getCurrentStudent();
      const currProg = root.WordRecall.Accounts.computeCurriculumProgress(this.state, currentStudent.schoolLevel);
      const adminRewards = (this.registry.admin && this.registry.admin.rewards) || [];
      const myCoins = this.state.profile.coins || 0;
      const nextReward = adminRewards.find((r) => r.cost > myCoins) || adminRewards[adminRewards.length - 1] || null;

      const bossQueueNow = Daily.buildBossQueue(words, progMap, routine, false);
      const bedtimeQueueNow = Daily.buildBedtimeQueue(words, progMap, routine);
      const canOptInExtraNew =
        userNewSetting > 0 &&
        SRS.getNewWords(words, progMap).length > (routine.allocatedNewTarget || 0) &&
        ((routine.lockedNewCap || 0) < userNewSetting || activeSets.length === 0);

      const pausedSnap = this.getValidPausedSession();

      // Single clearest primary CTA: resumes paused session from exact spot if one exists, else launches Guided Course!
      let primaryAction = pausedSnap
        ? {
            stepLabel: `⏸️ 멈춘 위치 저장됨 (${pausedSnap.index + 1} / ${pausedSnap.wordIds.length}번)`,
            title: `멈췄던 [${pausedSnap.title}] ${pausedSnap.index + 1}번 문제부터 바로 이어할까요?`,
            desc: `이전에 풀던 문제 순서와 점수(O ${pausedSnap.correctCount} · X ${pausedSnap.wrongCount})가 그대로 보관되어 있습니다.`,
            btnText: `▶ 멈춘 곳부터 이어하기 (${pausedSnap.index + 1}/${pausedSnap.wordIds.length}번)`,
            btnId: 'btn-primary-go',
            action: () => this.resumePausedSession()
          }
        : {
            stepLabel: guidedSteps.length > 0 ? `낮 공부 ${guidedSteps.length}단계 자동 연결` : '오늘 낮 공부 완료 🎉',
            title: guidedSteps.length > 0
              ? `오늘 할 공부 ${guidedSteps.length}단계를 끝까지 완주해 볼까요?`
              : (upcomingToday.length > 0
                ? `잠시 후 예정 복습 ${upcomingToday.length}개가 남아 있어요!`
                : '오늘 할 공부를 끝까지 모두 완료했어요!'),
            desc: guidedSteps.length > 0
              ? `매 단계가 끝나면 빙고·낱말퍼즐·플래시카드·딕테이션 등 랜덤 게임·훈련이 배웠던 단어와 함께 자동으로 이어집니다! 완주 시 +100 XP · +50 코인`
              : (upcomingToday.length > 0
                ? `가장 빠른 복습 예정은 ${earliestText}입니다. 예약 시각이 지나면 정식 복습으로 열립니다.`
                : '오늘 루틴을 모두 마쳤습니다. 저녁에는 자기 전 5분 복습을, 여유가 있다면 빙고·퍼즐 게임을 즐겨보세요.'),
            btnText: guidedSteps.length > 0
              ? `▶ 오늘의 공부 끝까지 시작하기 (${guidedSteps.length}단계)`
              : '🎮 게임·연습장으로 가기',
            btnId: 'btn-primary-go',
            action: () => (guidedSteps.length > 0 ? this.startGuidedCourse() : this.navigate('arena'))
          };

      if (dueNow.length === 0 && undiagImported.length > 0) {
        primaryAction = {
          stepLabel: '기존 단어 정리 먼저',
          title: `가져온 기존 단어 ${undiagImported.length}개를 먼저 분류해 볼까요?`,
          desc: '아는 단어와 모르는 단어만 빠르게 나누면 복습 일정이 자동으로 잡혀요.',
          btnText: `🧭 외운 단어 진단 시작하기 (${undiagImported.length}개)`,
          btnId: 'btn-primary-go',
          action: () => this.navigate('diagnostic')
        };
      }

      const activeStepNum = dueNow.length > 0 ? 1 : (!step2Done && activeSets.length > 0 ? 2 : (!routine.bossCleared ? 3 : 4));
      const coachMood = guidedSteps.length === 0 ? 'excited' : (activeStepNum === 4 ? 'sleepy' : 'happy');
      const coachLine = guidedSteps.length === 0
        ? `대단해, ${currentStudent.name}! 오늘 분량을 끝까지 완주했어! ✨`
        : (dueNow.length > 0
          ? `${currentStudent.name}, 지금 복습 ${dueNow.length}개만 먼저 잡으면 큰 XP 터진다구! 🔥`
          : `안녕 ${currentStudent.name}! 시작 버튼 한 번만 누르면 마지막 단계까지 내가 같이 갈게! 🚀`);

      main.innerHTML = `
        <div class="dashboard-wide-grid">
          <!-- Left Main Column: Start Action + 4-Step Order -->
          <div class="dashboard-main-col">
            <section class="hero-strip hero-simple">
              <div class="hero-simple-top">
                <span class="pack-chip" style="--pack-accent:${packMeta.accentColor}">${escHtml(packMeta.name)} · ${words.length}단어</span>
                <span class="hero-step-pill">${escHtml(primaryAction.stepLabel)}</span>
                <button type="button" class="hero-student-chip" id="btn-hero-account">
                  ${this.isAdminMode()
                    ? `<span>🛡️ ${(this.registry.admin && this.registry.admin.username) || 'admin'} (관리자 모드) · 계정 전환</span>`
                    : `<span class="mini-av-wrap">${root.WordRecall.Mascots.renderAvatarSvg(currentStudent.avatar, 22)}</span><span>${escHtml(currentStudent.name)} (${escHtml(currProg.schoolLevel.shortLabel)}) · 전환</span>`}
                </button>
              </div>

              <div class="coach-hero-row">
                <div class="coach-hero-copy">
                  <h1 class="hero-simple-title">${escHtml(primaryAction.title)}</h1>
                  <p class="hero-simple-desc">${escHtml(primaryAction.desc)}</p>
                  <div class="hero-simple-actions">
                    <div class="hero-primary-row">
                      <button type="button" class="btn btn-primary btn-xl" id="${primaryAction.btnId}">${escHtml(primaryAction.btnText)}</button>
                      ${pausedSnap ? '<button type="button" class="btn btn-ghost btn-sm" id="btn-hero-discard-pause">처음부터 다시</button>' : ''}
                    </div>
                    <div class="hero-quick-row">
                      <button type="button" class="btn hero-quick-pill quick-amber" id="btn-hero-min-mission">⚡ 바쁜 날 5분만</button>
                      <button type="button" class="btn hero-quick-pill" id="btn-hero-reading">📖 지문 독해</button>
                      <button type="button" class="btn hero-quick-pill" id="btn-hero-listening">🎧 듣기 평가</button>
                      <button type="button" class="btn hero-quick-pill" id="btn-hero-bingo">🎯 빙고</button>
                      <button type="button" class="btn hero-quick-pill" id="btn-hero-puzzle">🧩 퍼즐</button>
                    </div>
                  </div>
                </div>

                <div class="coach-widget">
                  <div class="speech-bubble">${escHtml(coachLine)}</div>
                  <div class="coach-figure">${root.WordRecall.Mascots.renderCoachMascot(coachMood, 96)}</div>
                </div>
              </div>

              <!-- Compact 3-bucket review status line -->
              <div class="simple-status-strip">
                <div class="rt-cell"><span>지금 복습 가능</span><strong class="${dueNow.length > 0 ? 'text-amber' : 'text-safe'}">${dueNow.length}개</strong></div>
                <div class="rt-cell"><span>잠시 후 예정</span><strong>${upcomingToday.length}개${earliestText ? ` (${escHtml(earliestText)})` : ''}</strong></div>
                <div class="rt-cell"><span>오늘 남은 복습</span><strong>${totalRemainingToday}개</strong></div>
              </div>
            </section>

            <!-- 4-Step Vertical Checklist -->
            <section class="routine-section">
              <div class="section-heading">
                <h2>오늘의 4단계 순서</h2>
                <span>단계마다 랜덤 게임·훈련 자동 연결</span>
              </div>

              <div class="stage-interleave-banner">
                <span class="sib-badge">🎲 자동 게임·훈련 연동</span>
                <span>각 단계가 끝날 때마다 <strong>플래시카드 · 단어 빙고 · 가로세로 낱말 퍼즐 · 딕테이션</strong> 등 중 하나가 <strong>배웠던 단어 일부와 함께 랜덤 출제</strong>됩니다!</span>
              </div>

              <div class="step-list">
                <div class="step-row-card ${activeStepNum === 1 ? 'is-current' : ''} ${step1Done ? 'is-done' : ''}">
                  <div class="step-num-circle">${step1Done ? '✓' : '1'}</div>
                  <div class="step-row-body">
                    <div class="step-row-head">
                      <strong>복습 먼저 하기</strong>
                      <span class="status-pill ${dueNow.length === 0 ? 'pill-ok' : 'pill-due'}">
                        ${dueNow.length > 0 ? `지금 ${dueNow.length}개 가능` : (upcomingToday.length > 0 ? `${escHtml(earliestText)} 예정` : '완료')}
                      </span>
                    </div>
                    <p>기한이 돌아온 단어를 먼저 복습해요. 오래된 단어일수록 보상이 커요.</p>
                  </div>
                  <div class="step-row-action">
                    <button type="button" class="btn ${activeStepNum === 1 ? 'btn-primary' : 'btn-secondary'}" id="btn-step1-flash" ${dueNow.length === 0 ? 'disabled' : ''}>복습 시작</button>
                  </div>
                </div>

                <div class="step-row-card ${activeStepNum === 2 ? 'is-current' : ''} ${step2Done ? 'is-done' : ''}">
                  <div class="step-num-circle">${step2Done ? '✓' : '2'}</div>
                  <div class="step-row-body">
                    <div class="step-row-head">
                      <strong>새 단어 익히기 (오늘 상한 ${routine.allocatedNewTarget}개)</strong>
                      <span class="status-pill ${step2Done ? 'pill-ok' : ''}">${setsPassed} / ${activeSets.length} 세트 완료</span>
                    </div>
                    <p>${activeSets.length === 0 ? escHtml(routine.loadCapReason || '오늘은 복습에 집중하는 날이에요.') : '10개씩 짧게 보고 바로 미니 테스트로 확인해요. (오늘 상한은 최초 복습량 기준으로 고정)'}</p>
                    ${activeSets.length > 0 ? `
                      <div class="compact-sets-row">
                        ${routine.sets.filter((s) => s.wordIds.length > 0).map((s) => `
                          <div class="compact-set-chip ${s.miniTestPassed ? 'done' : ''}">
                            <span>${escHtml(s.label)} (${s.wordIds.length})</span>
                            <div class="set-chip-btns">
                              <button type="button" class="btn btn-ghost btn-xs" data-study-set="${s.index}">보기</button>
                              <button type="button" class="btn ${s.miniTestPassed ? 'btn-secondary' : 'btn-primary'} btn-xs" data-test-set="${s.index}">${s.miniTestPassed ? `${s.bestScore}% ✓` : (s.bestScore > 0 ? `재도전(${s.bestScore}%)` : '테스트')}</button>
                            </div>
                          </div>
                        `).join('')}
                      </div>
                    ` : ''}
                    ${canOptInExtraNew ? `
                      <div class="optin-extra-row">
                        <button type="button" class="btn btn-ghost btn-xs" id="btn-request-extra-new">+ 추가 신규 10개 더 하기 (선택)</button>
                      </div>
                    ` : ''}
                  </div>
                </div>

                <div class="step-row-card ${activeStepNum === 3 ? 'is-current' : ''} ${routine.bossCleared ? 'is-done' : ''}">
                  <div class="step-num-circle">${routine.bossCleared ? '✓' : '3'}</div>
                  <div class="step-row-body">
                    <div class="step-row-head">
                      <strong>틀린 단어 보스전</strong>
                      <span class="status-pill ${routine.bossCleared ? 'pill-ok' : 'pill-boss'}">${routine.bossCleared ? '격파 완료' : (bossQueueNow.length > 0 ? `출제 ${bossQueueNow.length}개` : '학습 후 개방')}</span>
                    </div>
                    <p>이미 학습한 단어 중 틀렸던 단어·집중 공략 단어만 출제해요.</p>
                  </div>
                  <div class="step-row-action">
                    <button type="button" class="btn ${activeStepNum === 3 ? 'btn-danger' : 'btn-secondary'}" id="btn-step3-boss" ${bossQueueNow.length === 0 ? 'disabled' : ''}>⚔️ 일일 보스</button>
                    <button type="button" class="btn btn-ghost btn-sm" id="btn-weekly-boss">👑 주간${weeklyDone ? '✓' : ''}</button>
                  </div>
                </div>

                <div class="step-row-card evening-mission-card ${routine.bedtimeCompleted ? 'is-done' : ''}">
                  <div class="step-num-circle">🌙</div>
                  <div class="step-row-body">
                    <div class="step-row-head">
                      <strong>저녁 미션 · 자기 전 5분 복습</strong>
                      <span class="status-pill ${routine.bedtimeCompleted ? 'pill-ok' : ''}">${routine.bedtimeCompleted ? '완료 🌙' : (bedtimeQueueNow.length > 0 ? `저녁 별도 · ${bedtimeQueueNow.length}개` : '학습 후 개방')}</span>
                    </div>
                    <p>낮 코스와 별도로, 잠들기 전 이미 학습한 단어만 5분간 가볍게 되짚어요.</p>
                  </div>
                  <div class="step-row-action">
                    <button type="button" class="btn btn-secondary" id="btn-step4-bedtime" ${bedtimeQueueNow.length === 0 ? 'disabled' : ''}>🌙 저녁 5분 복습</button>
                  </div>
                </div>
              </div>
            </section>
          </div>

          <!-- Right Summary Rail: Uses wide desktop space so key info is visible without scrolling! -->
          <aside class="dashboard-side-col">
            <!-- 1. Today's Activity-Based Study Time Widget -->
            <div class="panel-card side-widget sw-focus">
              <div class="sw-head">
                <strong>⏱️ 활동 기반 학습시간</strong>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-side-attendance">📅 출석 달력</button>
              </div>
              <div class="sw-time-pair">
                <div class="sw-tbox safe">
                  <span>활동 학습시간</span>
                  <strong id="live-active-time-ko" class="tabular">${ST.formatDurationKo(timeLog.activeSeconds)}</strong>
                </div>
                <div class="sw-tbox">
                  <span>화면 켠 전체</span>
                  <strong id="live-screen-time-ko" class="tabular">${ST.formatDurationKo(timeLog.screenSeconds)}</strong>
                </div>
              </div>
              <div class="ft-rate-head"><span>오늘 집중도</span><strong id="live-focus-rate" class="tabular">${focusPct}%</strong></div>
              <div class="progress-bar-slim ft-bar"><div class="progress-fill" id="live-focus-bar" style="width:${focusPct}%"></div></div>
              <div class="sw-tip">학습 화면에서 입력 + 무작위 위치로 돌출되는 오늘 배운 영단어를 클릭해야 순수 공부 시간이 반영됩니다.</div>
            </div>

            <!-- 2. Active Pack Goal & Overall Progress -->
            <div class="panel-card side-widget sw-progress">
              <div class="sw-head">
                <strong>🎓 ${currProg.isSchoolPack ? '내 학년 · 전체 진도' : `${escHtml(currProg.schoolLevel.label)} 진도`}</strong>
                <span class="tier-badge-sm">${escHtml(currProg.currentTier.gradeLabel)}</span>
              </div>
              ${currProg.isSchoolPack ? `
                <div class="grade-mini-tabs">
                  ${Object.values(root.WordRecall.Accounts.SCHOOL_LEVELS).map((lv) => `
                    <button type="button" class="btn btn-xs ${(currentStudent.schoolLevel || 'high') === lv.id ? 'btn-primary' : 'btn-secondary'}" data-home-level="${lv.id}">${escHtml(lv.label)}</button>
                  `).join('')}
                </div>
              ` : ''}
              <div class="sw-prog-line">
                <span>${escHtml(packMeta.name)} 단어장 진도</span>
                <strong>${currProg.studiedWords} / ${currProg.totalPackWords}${currProg.unitLabel} (${currProg.packProgressPct}%)</strong>
              </div>
              <div class="progress-bar-slim"><div class="progress-fill" style="width:${currProg.packProgressPct}%"></div></div>
              <div class="sw-prog-line">
                <span>${escHtml(currProg.schoolLevel.goalTitle)}</span>
                <strong>${currProg.roadmapStudied}${currProg.unitLabel} (${currProg.hs1GoalPct}%)</strong>
              </div>
              <div class="sw-link-row">
                <button type="button" class="btn btn-ghost btn-xs" id="btn-home-to-roadmap">${currProg.isSchoolPack ? '학년별 로드맵 →' : `${escHtml(packMeta.name)} 로드맵 →`}</button>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-home-to-leaderboard">🏆 학생 경쟁 →</button>
              </div>
            </div>

            <!-- 3. Next Admin Coin Reward Widget -->
            <div class="panel-card side-widget reward-side-widget">
              <div class="sw-head">
                <strong>🎁 코인 보상 목표</strong>
                <button type="button" class="btn btn-ghost btn-xs" id="btn-side-admin-rewards" ${this.isAdminMode() ? '' : 'disabled title="학생 계정 로그인 중에는 비활성화됩니다 (관리자 로그인 필요)"'}>🔐 상품 설정</button>
              </div>
              ${nextReward ? `
                <div class="sw-reward-row">
                  <span class="sw-rw-icon">${escHtml(nextReward.icon)}</span>
                  <div>
                    <strong>${escHtml(nextReward.name)}</strong>
                    <span>보유 🪙 ${myCoins} / ${nextReward.cost} 코인</span>
                  </div>
                </div>
                <div class="progress-bar-slim"><div class="progress-fill" style="width:${Math.min(100, Math.round((myCoins / Math.max(1, nextReward.cost)) * 100))}%"></div></div>
              ` : '<p class="tiny-hint">관리자 상품을 추가해 목표를 만들어 보세요!</p>'}
            </div>

            <!-- 4. Quick 420-word & Settings Card -->
            <div class="panel-card side-widget recovery-board-card">
              <div class="sw-head">
                <strong>📦 420단어 · 세부 설정</strong>
                <strong class="recovery-pct">진단 ${recovery.diagnosedPercent}%</strong>
              </div>
              <div class="sw-btn-row">
                <button type="button" class="btn btn-secondary btn-xs" id="btn-hero-import">📂 CSV/JSON 넣기</button>
                <button type="button" class="btn btn-secondary btn-xs" id="btn-hero-diagnostic">🧭 외운 단어 진단</button>
              </div>
              <div class="new-target-bar sw-target-bar">
                <span>하루 새 단어:</span>
                ${[0, 10, 20, 30].map((n) => `
                  <button type="button" class="btn btn-xs ${userNewSetting === n ? 'btn-primary' : 'btn-ghost'}" data-set-new-target="${n}">${n === 0 ? '0개' : `${n}`}</button>
                `).join('')}
              </div>
              <div class="sw-tip">💡 팁: 복습할 때 <kbd>1~4</kbd> 숫자키와 <kbd>Space</kbd>, <kbd>Enter</kbd>를 쓰면 훨씬 빠르게 끝나요!</div>
            </div>
          </aside>
        </div>
      `;

      const startDue = (mode, label) => {
        const q = SRS.buildTodayReviewQueue(this.getActiveWords(), this.getActiveProgressMap());
        this.startTraining({ mode, title: `오늘의 복습 · ${label}`, words: q, offerStageBonus: true, returnView: 'dashboard' });
      };

      main.querySelector('#btn-primary-go')?.addEventListener('click', () => primaryAction.action());
      main.querySelector('#btn-hero-discard-pause')?.addEventListener('click', () => {
        this.clearPausedSession();
        this.renderDashboard(main);
      });
      main.querySelector('#btn-hero-account')?.addEventListener('click', () => this.openAccountModal('switch'));
      main.querySelector('#btn-home-to-roadmap')?.addEventListener('click', () => this.navigate('stats'));
      main.querySelector('#btn-home-to-leaderboard')?.addEventListener('click', () => this.navigate('leaderboard'));
      main.querySelector('#btn-side-attendance')?.addEventListener('click', () => {
        root.WordRecall.Leaderboard.openAttendanceModal(this, this.registry.activeStudentId);
      });
      main.querySelector('#btn-side-admin-rewards')?.addEventListener('click', () => {
        if (!this.isAdminMode()) return;
        root.WordRecall.Leaderboard.openAdminRewardsModal(this, () => this.renderDashboard(main));
      });
      main.querySelectorAll('[data-home-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.setSchoolLevel(btn.getAttribute('data-home-level'));
          this.renderDashboard(main);
        });
      });
      main.querySelector('#btn-hero-min-mission')?.addEventListener('click', () => {
        const minQ = Daily.buildMinimumMissionQueue(this.getActiveWords(), this.getActiveProgressMap(), Date.now(), {
          allowNew: userNewSetting > 0
        });
        if (minQ.length === 0) {
          root.WordRecall.UI.showToast('출제할 학습 단어가 아직 없습니다. 기존 단어 진단을 먼저 진행하거나 신규 목표를 늘려 주세요.', 'warn');
          return;
        }
        this.startTraining({ mode: 'min_mission', title: '바쁜 날 5분 최소 미션', words: minQ, returnView: 'dashboard' });
      });
      main.querySelector('#btn-hero-reading')?.addEventListener('click', () => this.navigate('comprehension', { tab: 'reading' }));
      main.querySelector('#btn-hero-listening')?.addEventListener('click', () => this.navigate('comprehension', { tab: 'listening' }));
      main.querySelector('#btn-hero-bingo')?.addEventListener('click', () => this.startBingoGame(4, 'dashboard'));
      main.querySelector('#btn-hero-puzzle')?.addEventListener('click', () => this.startPuzzleGame('crossword', 'dashboard'));
      main.querySelector('#btn-hero-diagnostic')?.addEventListener('click', () => this.navigate('diagnostic'));
      main.querySelector('#btn-hero-import')?.addEventListener('click', () => this.navigate('library', { openImport: true }));

      main.querySelector('#btn-step1-flash')?.addEventListener('click', () => startDue('flashcard', '플래시카드'));
      main.querySelector('#btn-step1-choice')?.addEventListener('click', () => startDue('choice', '뜻 고르기'));
      main.querySelector('#btn-step1-spell')?.addEventListener('click', () => startDue('spelling', '철자 타이핑'));

      main.querySelectorAll('[data-set-new-target]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.setDailyNewTarget(parseInt(btn.getAttribute('data-set-new-target'), 10));
        });
      });

      main.querySelectorAll('[data-study-set]').forEach((btn) => {
        btn.addEventListener('click', () => this.startSetStudy(parseInt(btn.getAttribute('data-study-set'), 10)));
      });
      main.querySelectorAll('[data-test-set]').forEach((btn) => {
        btn.addEventListener('click', () => this.startSetMiniTest(parseInt(btn.getAttribute('data-test-set'), 10)));
      });

      main.querySelector('#btn-request-extra-new')?.addEventListener('click', () => {
        const res = Daily.requestExtraNewSet(this.state, this.getActiveWords(), 10);
        if (!res.ok) {
          root.WordRecall.UI.showToast(res.error, 'warn');
          return;
        }
        this.save();
        root.WordRecall.UI.showToast(`추가 신규 단어 ${res.addedCount}개를 선택 배정했습니다!`, 'success');
        this.renderDashboard(main);
      });

      main.querySelector('#btn-step3-boss')?.addEventListener('click', () => {
        const bossWords = Daily.buildBossQueue(this.getActiveWords(), this.getActiveProgressMap(), routine, false);
        if (bossWords.length === 0) {
          root.WordRecall.UI.showToast('아직 학습한 단어가 없어 보스전을 열 수 없습니다. 복습이나 새 단어 익히기를 먼저 진행해 주세요!', 'warn');
          return;
        }
        this.startTraining({ mode: 'boss', title: '일일 보스전: 오답 그림자', words: bossWords, offerStageBonus: true, returnView: 'dashboard' });
      });

      main.querySelector('#btn-weekly-boss')?.addEventListener('click', () => {
        const bossWords = Daily.buildBossQueue(this.getActiveWords(), this.getActiveProgressMap(), routine, true);
        if (bossWords.length === 0) {
          root.WordRecall.UI.showToast('아직 학습한 단어가 없어 주간 보스전을 열 수 없습니다. 먼저 단어를 학습하거나 진단해 주세요!', 'warn');
          return;
        }
        this.startTraining({ mode: 'weekly_boss', title: '주간 대보스전: 망각의 군주', words: bossWords, offerStageBonus: true, returnView: 'dashboard' });
      });

      main.querySelector('#btn-step4-bedtime')?.addEventListener('click', () => {
        const bedtimeWords = Daily.buildBedtimeQueue(this.getActiveWords(), this.getActiveProgressMap(), routine);
        if (bedtimeWords.length === 0) {
          root.WordRecall.UI.showToast('오늘 학습한 단어가 아직 없어 저녁 5분 복습을 열 수 없습니다.', 'warn');
          return;
        }
        this.startTraining({ mode: 'bedtime', title: '저녁 미션 · 자기 전 5분 복습', words: bedtimeWords, offerStageBonus: true, returnView: 'dashboard' });
      });
    }

    renderArena(main) {
      const { escHtml } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const words = this.getActiveWords();
      const progMap = this.getActiveProgressMap();
      const buckets = SRS.getReviewQueueBuckets(words, progMap);

      const counts = {
        due: buckets.dueNow.length,
        intensive: SRS.getIntensiveWords(words, progMap).length,
        new: SRS.getNewWords(words, progMap).length,
        all: words.length
      };

      const modes = [
        { id: 'flashcard', icon: '🃏', name: '플래시카드', mult: '×1.0', desc: '뜻 가리고 3초 떠올리기' },
        { id: 'choice', icon: '🎯', name: '뜻 고르기', mult: '×1.0', desc: '4지선다 뜻 빠르게 찾기' },
        { id: 'cloze', icon: '🧩', name: '예문 빈칸', mult: '×1.25', desc: '문맥에 맞는 단어 채우기' },
        { id: 'spelling', icon: '⌨️', name: '철자 타이핑', mult: '×1.45', desc: '뜻 보고 영단어 직접 입력' },
        { id: 'dictation', icon: '🎧', name: '딕테이션', mult: '×1.6', desc: '원어민 발음 듣고 받아쓰기' },
        { id: 'shadowing', icon: '🎙️', name: '쉐도잉', mult: '×1.3', desc: '원어민 발음 듣고 따라 말하기' }
      ];

      const minigameEligibleCount = root.WordRecall.Daily.buildMinigamePool(words, progMap).length;
      const bingoUnlocked = minigameEligibleCount >= 9;
      const puzzleUnlocked = minigameEligibleCount >= 1;

      main.innerHTML = `
        <div class="arena-onescreen">
          <!-- Compact Top Header + Inline Filter Strip -->
          <div class="arena-topbar">
            <div class="arena-title-wrap">
              <h1>🎮 게임 · 연습장</h1>
              <span class="arena-sub-chip">학습 단어 ${minigameEligibleCount}개</span>
            </div>
            <div class="arena-inline-filters">
              <div class="pill-selector compact-pills" aria-label="출제 범위">
                <button type="button" class="pill-btn ${this.arenaScope === 'due' ? 'active' : ''}" data-arena-scope="due">복습 (${counts.due})</button>
                <button type="button" class="pill-btn ${this.arenaScope === 'intensive' ? 'active' : ''}" data-arena-scope="intensive">집중공략 (${counts.intensive})</button>
                <button type="button" class="pill-btn ${this.arenaScope === 'new' ? 'active' : ''}" data-arena-scope="new">신규 (${counts.new})</button>
                <button type="button" class="pill-btn ${this.arenaScope === 'all' ? 'active' : ''}" data-arena-scope="all">전체 (${counts.all})</button>
              </div>
              <div class="pill-selector compact-pills" aria-label="문제 수">
                ${[5, 10, 15, 20].map((n) => `<button type="button" class="pill-btn ${this.arenaCount === n ? 'active' : ''}" data-arena-count="${n}">${n}문제</button>`).join('')}
              </div>
            </div>
          </div>

          <!-- Row 1: 2 Compact Horizontal Word Games -->
          <div class="arena-section-label">🎲 단어 게임 <small>(1회 +20 / 2회 +5 코인)</small></div>
          <div class="arena-games-compact">
            <div class="ag-card ag-bingo">
              <div class="ag-left">
                <span class="ag-icon">🎯</span>
                <div>
                  <strong>영어 단어 빙고</strong>
                  <span>${bingoUnlocked ? '학습 단어 빙고판 완성하기' : `🔒 ${minigameEligibleCount}/9단어 학습 후 개방`}</span>
                </div>
              </div>
              <div class="ag-btns">
                <button type="button" class="btn btn-primary btn-sm" id="btn-arena-bingo4">${bingoUnlocked ? '4×4 시작' : '잠금 안내'}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-arena-bingo3" ${bingoUnlocked ? '' : 'disabled'}>3×3</button>
              </div>
            </div>

            <div class="ag-card ag-puzzle">
              <div class="ag-left">
                <span class="ag-icon">🧩</span>
                <div>
                  <strong>영어 낱말 퍼즐</strong>
                  <span>${puzzleUnlocked ? '가로세로 퍼즐 · 조립 · 단어찾기' : '🔒 1단어 이상 학습 후 개방'}</span>
                </div>
              </div>
              <div class="ag-btns">
                <button type="button" class="btn btn-primary btn-sm" id="btn-arena-puz-crossword">${puzzleUnlocked ? '가로세로' : '잠금 안내'}</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-arena-puz-scramble" ${puzzleUnlocked ? '' : 'disabled'}>조립</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-arena-puz-search" ${puzzleUnlocked ? '' : 'disabled'}>찾기</button>
              </div>
            </div>
          </div>

          <!-- Row 2: 6 Ultra-Clean Clickable Core Training Tiles (3x2, Zero Scroll!) -->
          <div class="arena-section-label">⚡ 핵심 훈련 6종 <small>(카드를 누르면 바로 시작)</small></div>
          <div class="arena-modes-compact">
            ${modes.map((m) => `
              <button type="button" class="am-tile" data-launch-mode="${m.id}" data-launch-name="${escHtml(m.name)}">
                <div class="am-tile-top">
                  <span class="am-icon">${m.icon}</span>
                  <span class="mult-badge">XP ${m.mult}</span>
                </div>
                <strong class="am-name">${escHtml(m.name)}</strong>
                <span class="am-desc">${escHtml(m.desc)}</span>
                <span class="am-go">훈련 시작 →</span>
              </button>
            `).join('')}
          </div>
        </div>
      `;

      main.querySelector('#btn-arena-bingo4')?.addEventListener('click', () => this.startBingoGame(4, 'arena'));
      main.querySelector('#btn-arena-bingo3')?.addEventListener('click', () => this.startBingoGame(3, 'arena'));
      main.querySelector('#btn-arena-puz-crossword')?.addEventListener('click', () => this.startPuzzleGame('crossword', 'arena'));
      main.querySelector('#btn-arena-puz-scramble')?.addEventListener('click', () => this.startPuzzleGame('scramble', 'arena'));
      main.querySelector('#btn-arena-puz-search')?.addEventListener('click', () => this.startPuzzleGame('search', 'arena'));

      main.querySelectorAll('[data-arena-scope]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.arenaScope = btn.getAttribute('data-arena-scope');
          this.renderArena(main);
        });
      });

      main.querySelectorAll('[data-arena-count]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.arenaCount = parseInt(btn.getAttribute('data-arena-count'), 10);
          this.renderArena(main);
        });
      });

      main.querySelectorAll('[data-launch-mode]').forEach((btn) => {
        btn.addEventListener('click', () => {
          let modeId = btn.getAttribute('data-launch-mode');
          let modeName = btn.getAttribute('data-launch-name');
          let pool = [];
          if (this.arenaScope === 'due') pool = SRS.buildTodayReviewQueue(words, progMap);
          else if (this.arenaScope === 'intensive') pool = SRS.getIntensiveWords(words, progMap);
          else if (this.arenaScope === 'new') pool = SRS.getNewWords(words, progMap);
          else pool = words;

          if (pool.length === 0) {
            root.WordRecall.UI.showToast('선택한 범위에 단어가 없습니다. "신규 미학습" 또는 "팩 전체"를 선택해 보세요.', 'warn');
            return;
          }

          // I-06: Exclude words without valid examples from cloze mode; fallback to choice if none qualify
          if (modeId === 'cloze') {
            const validCloze = pool.filter((w) => SRS.hasValidClozeExample(w));
            if (validCloze.length === 0) {
              modeId = 'choice';
              modeName = '뜻 고르기 (예문 미등록 단어 대체)';
              root.WordRecall.UI.showToast('선택한 단어에 정상 예문이 없어 [뜻 고르기] 모드로 대체합니다.', 'info');
            } else {
              if (validCloze.length < pool.length) {
                root.WordRecall.UI.showToast(`예문이 없는 ${pool.length - validCloze.length}개 단어는 예문 빈칸에서 제외했습니다.`, 'info');
              }
              pool = validCloze;
            }
          }

          const selected = SRS.shuffle(pool).slice(0, this.arenaCount);
          this.startTraining({
            mode: modeId,
            title: modeName,
            words: selected,
            returnView: 'arena'
          });
        });
      });
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const app = new WordRecallApp();
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.app = app;
    app.init();
  });
})(typeof window !== 'undefined' ? window : globalThis);
