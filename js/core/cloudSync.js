(function (root) {
  'use strict';

  const CLOUD_CONFIG_KEY = 'wordrecall_cloud_sync_cfg_v1';
  const PENDING_SYNC_KEY = 'wordrecall_cloud_pending_v1';

  /**
   * Built-in Firebase Realtime Database config (Spark Free Plan — $0/month, no credit card).
   * Once databaseURL is set here and deployed to GitHub Pages, EVERY PC and EVERY student
   * smartphone automatically syncs accounts, admin PIN, rewards, notifications, and study
   * progress without any manual file transfer or per-phone setup!
   */
  const BUILTIN_FIREBASE_CONFIG = {
    databaseURL: 'https://dongyun-wordgame-default-rtdb.asia-southeast1.firebasedatabase.app',
    apiKey: '',
    workspaceKey: 'dongyun-junho-main'
  };

  function getDeps() {
    if (typeof module !== 'undefined' && module.exports) {
      return {
        Accounts: require('./accounts.js'),
        Storage: require('./storage.js')
      };
    }
    return {
      Accounts: root.WordRecall && root.WordRecall.Accounts,
      Storage: root.WordRecall && root.WordRecall.Storage
    };
  }

  function normalizeDatabaseUrl(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    // Allow pasting full Firebase JS/JSON config snippet and extract databaseURL automatically
    if (str.includes('{') && str.includes('databaseURL')) {
      const m = str.match(/["']?databaseURL["']?\s*:\s*["'](https?:\/\/[^"']+)["']/i);
      if (m && m[1]) return m[1].replace(/\/+$/, '');
    }
    if (!/^https?:\/\//i.test(str)) return '';
    return str.replace(/\/+$/, '');
  }

  function extractApiKeyFromSnippet(raw) {
    const str = String(raw || '').trim();
    if (!str) return '';
    if (str.includes('{') && str.includes('apiKey')) {
      const m = str.match(/["']?apiKey["']?\s*:\s*["']([^"']+)["']/i);
      if (m && m[1]) return m[1].trim();
    }
    return '';
  }

  function normalizeWorkspaceKey(raw) {
    const clean = String(raw || '').trim().toLowerCase().replace(/[^a-z0-9_-]/g, '');
    return clean || 'dongyun-junho-main';
  }

  function loadCloudConfig(storageObj) {
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    let saved = null;
    if (ls) {
      try {
        const raw = ls.getItem(CLOUD_CONFIG_KEY);
        if (raw) saved = JSON.parse(raw);
      } catch (_) {}
    }
    const dbUrl = normalizeDatabaseUrl(
      (saved && saved.databaseURL) || BUILTIN_FIREBASE_CONFIG.databaseURL || ''
    );
    const apiKey = String(
      (saved && saved.apiKey) || BUILTIN_FIREBASE_CONFIG.apiKey || ''
    ).trim();
    const workspaceKey = normalizeWorkspaceKey(
      (saved && saved.workspaceKey) || BUILTIN_FIREBASE_CONFIG.workspaceKey || 'dongyun-junho-main'
    );
    const enabled = Boolean(dbUrl) && (!saved || saved.enabled !== false);
    const isBuiltin = Boolean(BUILTIN_FIREBASE_CONFIG.databaseURL && dbUrl === normalizeDatabaseUrl(BUILTIN_FIREBASE_CONFIG.databaseURL));

    return {
      enabled,
      databaseURL: dbUrl,
      apiKey,
      workspaceKey,
      isBuiltin
    };
  }

  function saveCloudConfig(cfg, storageObj) {
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    const normalized = {
      enabled: cfg && cfg.enabled !== false,
      databaseURL: normalizeDatabaseUrl(cfg && cfg.databaseURL),
      apiKey: String((cfg && cfg.apiKey) || extractApiKeyFromSnippet(cfg && cfg.databaseURL) || '').trim(),
      workspaceKey: normalizeWorkspaceKey(cfg && cfg.workspaceKey)
    };
    if (!ls) return { ok: true, config: normalized };
    try {
      ls.setItem(CLOUD_CONFIG_KEY, JSON.stringify(normalized));
      return { ok: true, config: normalized };
    } catch (e) {
      return { ok: false, error: '클라우드 설정을 저장하지 못했습니다.' };
    }
  }

  function buildRtdbPathUrl(config, relativePath, idToken) {
    const base = normalizeDatabaseUrl(config && config.databaseURL);
    if (!base) return null;
    const ws = normalizeWorkspaceKey(config && config.workspaceKey);
    const cleanRel = String(relativePath || '').replace(/^\/+/, '').replace(/\.json$/i, '');
    const url = `${base}/wordrecall/${encodeURIComponent(ws)}/${cleanRel}.json`;
    return idToken ? `${url}?auth=${encodeURIComponent(idToken)}` : url;
  }

  function mergeById(localArr, remoteArr, preferFn) {
    const map = new Map();
    for (const item of (Array.isArray(localArr) ? localArr : [])) {
      if (item && item.id) map.set(item.id, { ...item });
    }
    for (const item of (Array.isArray(remoteArr) ? remoteArr : [])) {
      if (!item || !item.id) continue;
      const existing = map.get(item.id);
      if (!existing) {
        map.set(item.id, { ...item });
      } else {
        map.set(item.id, preferFn ? preferFn(existing, item) : { ...existing, ...item });
      }
    }
    return Array.from(map.values());
  }

  /**
   * Conflict-free merge of local & remote account registries.
   * Ensures admin PIN, students, rewards, redemption alerts, and deletions sync cleanly across all devices.
   */
  function mergeRegistries(localReg, remoteReg) {
    if (!remoteReg || typeof remoteReg !== 'object') return localReg;
    if (!localReg || typeof localReg !== 'object') return remoteReg;

    const localDeleted = (localReg.deletedStudentIds && typeof localReg.deletedStudentIds === 'object') ? localReg.deletedStudentIds : {};
    const remoteDeleted = (remoteReg.deletedStudentIds && typeof remoteReg.deletedStudentIds === 'object') ? remoteReg.deletedStudentIds : {};
    const deletedStudentIds = { ...localDeleted };
    for (const [sid, ts] of Object.entries(remoteDeleted)) {
      deletedStudentIds[sid] = Math.max(Number(deletedStudentIds[sid] || 0), Number(ts || 0));
    }

    const mergedStudents = mergeById(localReg.students, remoteReg.students, (loc, rem) => {
      const locTs = Number(loc.updatedAt || loc.createdAt || 0);
      const remTs = Number(rem.updatedAt || rem.createdAt || 0);
      return remTs >= locTs ? { ...loc, ...rem } : { ...rem, ...loc };
    }).filter((s) => {
      if (!s || !s.id) return false;
      if (s.id === 'student-default' && String(s.name || '').trim() === '예비고1 학생') return false;
      const delAt = Number(deletedStudentIds[s.id] || 0);
      if (delAt > 0 && delAt >= Number(s.createdAt || 0)) return false;
      return true;
    });

    const locAdm = localReg.admin || {};
    const remAdm = remoteReg.admin || {};
    const locPinTs = Number(locAdm.pinUpdatedAt || (locAdm.pinConfigured ? 1 : 0));
    const remPinTs = Number(remAdm.pinUpdatedAt || (remAdm.pinConfigured ? 1 : 0));
    const useRemotePin = remAdm.pinConfigured && (!locAdm.pinConfigured || remPinTs >= locPinTs);

    const locRewTs = Number(locAdm.rewardsUpdatedAt || 0);
    const remRewTs = Number(remAdm.rewardsUpdatedAt || 0);
    const mergedRewards = remRewTs > locRewTs && Array.isArray(remAdm.rewards)
      ? remAdm.rewards.map((r) => ({ ...r }))
      : (locRewTs > remRewTs && Array.isArray(locAdm.rewards)
        ? locAdm.rewards.map((r) => ({ ...r }))
        : mergeById(locAdm.rewards, remAdm.rewards, (loc, rem) => (Number(rem.updatedAt || 0) >= Number(loc.updatedAt || 0) ? { ...loc, ...rem } : { ...rem, ...loc })));

    const mergedRedemptions = mergeById(locAdm.redemptions, remAdm.redemptions, (loc, rem) => ({
      ...loc,
      ...rem,
      fulfilled: Boolean(loc.fulfilled || rem.fulfilled),
      fulfilledAt: Math.max(Number(loc.fulfilledAt || 0), Number(rem.fulfilledAt || 0)) || null
    })).sort((a, b) => Number(b.requestedAt || 0) - Number(a.requestedAt || 0));

    const mergedMessages = mergeById(locAdm.messages, remAdm.messages, (loc, rem) => ({
      ...loc,
      ...rem,
      read: Boolean(loc.read || rem.read),
      sentAt: Math.max(Number(loc.sentAt || 0), Number(rem.sentAt || 0)) || null
    })).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

    const mergedReports = mergeById(locAdm.dailyReports, remAdm.dailyReports, (loc, rem) => (
      Number(rem.updatedAt || 0) >= Number(loc.updatedAt || 0) ? { ...loc, ...rem } : { ...rem, ...loc }
    )).sort((a, b) => Number(b.updatedAt || 0) - Number(a.updatedAt || 0)).slice(0, 60);

    const locRepCfg = locAdm.reportSettings || {};
    const remRepCfg = remAdm.reportSettings || {};
    const mergedRepCfg = Number(remRepCfg.updatedAt || 0) >= Number(locRepCfg.updatedAt || 0)
      ? { ...locRepCfg, ...remRepCfg, lastAutoSentMap: { ...(locRepCfg.lastAutoSentMap || {}), ...(remRepCfg.lastAutoSentMap || {}) } }
      : { ...remRepCfg, ...locRepCfg, lastAutoSentMap: { ...(remRepCfg.lastAutoSentMap || {}), ...(locRepCfg.lastAutoSentMap || {}) } };

    // Keep local device's own activeStudentId & sessionLocked (never unexpectedly switch student on another phone!)
    let activeStudentId = localReg.activeStudentId;
    let sessionLocked = Boolean(localReg.sessionLocked);
    if (mergedStudents.length === 0) {
      activeStudentId = null;
      sessionLocked = true;
    } else if (!mergedStudents.some((s) => s.id === activeStudentId)) {
      activeStudentId = mergedStudents[0].id;
      sessionLocked = true;
    }

    return {
      ...localReg,
      activeStudentId,
      sessionLocked,
      deletedStudentIds,
      updatedAt: Math.max(Number(localReg.updatedAt || 0), Number(remoteReg.updatedAt || 0), Date.now()),
      students: mergedStudents,
      admin: {
        ...locAdm,
        username: remAdm.username || locAdm.username || 'admin',
        pinSalt: useRemotePin ? remAdm.pinSalt : locAdm.pinSalt,
        pinHash: useRemotePin ? remAdm.pinHash : locAdm.pinHash,
        pinConfigured: Boolean(useRemotePin ? remAdm.pinConfigured : locAdm.pinConfigured),
        pinUpdatedAt: Math.max(locPinTs, remPinTs),
        isDefaultPin: false,
        rewards: mergedRewards,
        rewardsUpdatedAt: Math.max(locRewTs, remRewTs),
        redemptions: mergedRedemptions,
        messages: mergedMessages,
        dailyReports: mergedReports,
        reportSettings: mergedRepCfg
      }
    };
  }

  /**
   * Conflict-free merge of a single student's study state across devices (e.g., PC + Phone).
   */
  function mergeStudentStates(localState, remoteState) {
    if (!remoteState || typeof remoteState !== 'object') return localState;
    if (!localState || typeof localState !== 'object') return remoteState;

    const locUpdated = Number(localState.updatedAt || 0);
    const remUpdated = Number(remoteState.updatedAt || 0);
    const newer = remUpdated >= locUpdated ? remoteState : localState;
    const older = remUpdated >= locUpdated ? localState : remoteState;

    const locP = localState.profile || {};
    const remP = remoteState.profile || {};
    const mergedDailyLogs = {};
    const allDates = new Set([
      ...Object.keys(locP.dailyLogs || {}),
      ...Object.keys(remP.dailyLogs || {})
    ]);
    for (const dk of allDates) {
      const a = (locP.dailyLogs && locP.dailyLogs[dk]) || {};
      const b = (remP.dailyLogs && remP.dailyLogs[dk]) || {};
      mergedDailyLogs[dk] = {
        reviewed: Math.max(Number(a.reviewed || 0), Number(b.reviewed || 0)),
        newLearned: Math.max(Number(a.newLearned || 0), Number(b.newLearned || 0)),
        correct: Math.max(Number(a.correct || 0), Number(b.correct || 0)),
        answered: Math.max(Number(a.answered || 0), Number(b.answered || 0)),
        diagnosticCount: Math.max(Number(a.diagnosticCount || 0), Number(b.diagnosticCount || 0)),
        newStudyCards: Math.max(Number(a.newStudyCards || 0), Number(b.newStudyCards || 0)),
        practiceActions: Math.max(Number(a.practiceActions || 0), Number(b.practiceActions || 0)),
        focusClicks: Math.max(Number(a.focusClicks || 0), Number(b.focusClicks || 0)),
        xpEarned: Math.max(Number(a.xpEarned || 0), Number(b.xpEarned || 0)),
        screenSeconds: Math.max(Number(a.screenSeconds || 0), Number(b.screenSeconds || 0)),
        activeSeconds: Math.max(Number(a.activeSeconds || 0), Number(b.activeSeconds || 0))
      };
    }

    const mergedPacks = {};
    const allPackIds = new Set([
      ...Object.keys(localState.packs || {}),
      ...Object.keys(remoteState.packs || {})
    ]);
    for (const pid of allPackIds) {
      const lp = (localState.packs && localState.packs[pid]) || { id: pid, customWords: [], overrides: {}, progress: {} };
      const rp = (remoteState.packs && remoteState.packs[pid]) || { id: pid, customWords: [], overrides: {}, progress: {} };
      const mergedProg = {};
      const wordIds = new Set([
        ...Object.keys(lp.progress || {}),
        ...Object.keys(rp.progress || {})
      ]);
      for (const wid of wordIds) {
        const a = lp.progress && lp.progress[wid];
        const b = rp.progress && rp.progress[wid];
        if (!a) mergedProg[wid] = { ...b };
        else if (!b) mergedProg[wid] = { ...a };
        else {
          const aRev = Number(a.lastReviewedAt || 0);
          const bRev = Number(b.lastReviewedAt || 0);
          const aTot = Number(a.correctCount || 0) + Number(a.wrongCount || 0);
          const bTot = Number(b.correctCount || 0) + Number(b.wrongCount || 0);
          if (bRev > aRev || (bRev === aRev && bTot > aTot)) mergedProg[wid] = { ...b };
          else mergedProg[wid] = { ...a };
        }
      }
      mergedPacks[pid] = {
        id: pid,
        customWords: mergeById(lp.customWords, rp.customWords),
        overrides: { ...(older.packs && older.packs[pid] ? older.packs[pid].overrides : {}), ...(newer.packs && newer.packs[pid] ? newer.packs[pid].overrides : {}) },
        progress: mergedProg
      };
    }

    const locStats = locP.stats || {};
    const remStats = remP.stats || {};
    const badges = Array.from(new Set([...(locP.badges || []), ...(remP.badges || [])]));
    const weeklyCleared = Array.from(new Set([...(locP.weeklyBossClearedWeeks || []), ...(remP.weeklyBossClearedWeeks || [])]));

    // Coins can legitimately go DOWN when redeeming a reward, so trust the newer timestamp for coins!
    const newerP = newer.profile || {};
    const mergedProfile = {
      ...older.profile,
      ...newerP,
      xp: Math.max(Number(locP.xp || 0), Number(remP.xp || 0)),
      coins: typeof newerP.coins === 'number' ? newerP.coins : Number(locP.coins || 0),
      streak: Math.max(Number(locP.streak || 0), Number(remP.streak || 0)),
      bestStreak: Math.max(Number(locP.bestStreak || 0), Number(remP.bestStreak || 0)),
      badges,
      weeklyBossClearedWeeks: weeklyCleared,
      dailyLogs: mergedDailyLogs,
      stats: {
        ...locStats,
        ...remStats,
        totalAnswered: Math.max(Number(locStats.totalAnswered || 0), Number(remStats.totalAnswered || 0)),
        totalCorrect: Math.max(Number(locStats.totalCorrect || 0), Number(remStats.totalCorrect || 0)),
        totalReviews: Math.max(Number(locStats.totalReviews || 0), Number(remStats.totalReviews || 0)),
        revengeSuccesses: Math.max(Number(locStats.revengeSuccesses || 0), Number(remStats.revengeSuccesses || 0))
      }
    };

    const locPausedAt = Number(localState.pausedSession && localState.pausedSession.savedAt || 0);
    const remPausedAt = Number(remoteState.pausedSession && remoteState.pausedSession.savedAt || 0);
    const pausedSession = remPausedAt > locPausedAt ? remoteState.pausedSession : (locPausedAt > remPausedAt ? localState.pausedSession : newer.pausedSession || null);

    return {
      ...older,
      ...newer,
      updatedAt: Math.max(locUpdated, remUpdated, Date.now()),
      profile: mergedProfile,
      packs: mergedPacks,
      pausedSession
    };
  }

  class CloudSyncManager {
    constructor(app, opts) {
      this.app = app;
      this.fetchFn = (opts && opts.fetchFn) || (typeof fetch === 'function' ? fetch.bind(globalThis) : null);
      this.storageObj = (opts && opts.storageObj) || null;
      this.config = loadCloudConfig(this.storageObj);
      this.status = this.config.enabled ? 'connecting' : 'unconfigured'; // 'unconfigured' | 'connecting' | 'synced' | 'syncing' | 'offline' | 'error'
      this.lastSyncAt = null;
      this.lastError = '';
      this.idToken = null;
      this.idTokenExpiresAt = 0;
      this.pushTimer = null;
      this.pollTimer = null;
      this.pendingRegistry = false;
      this.pendingStudentIds = new Set();
      this.isPulling = false;
      this.listeners = [];
    }

    isEnabled() {
      return Boolean(this.config && this.config.enabled && this.config.databaseURL && this.fetchFn);
    }

    onStatusChange(fn) {
      if (typeof fn === 'function') this.listeners.push(fn);
    }

    emitStatus() {
      for (const fn of this.listeners) {
        try { fn(this.getStatusInfo()); } catch (_) {}
      }
    }

    getStatusInfo() {
      return {
        status: this.status,
        enabled: this.isEnabled(),
        databaseURL: this.config.databaseURL,
        workspaceKey: this.config.workspaceKey,
        lastSyncAt: this.lastSyncAt,
        lastError: this.lastError
      };
    }

    updateConfig(newCfg) {
      const res = saveCloudConfig(newCfg, this.storageObj);
      if (!res.ok) return res;
      this.config = loadCloudConfig(this.storageObj);
      this.idToken = null;
      this.idTokenExpiresAt = 0;
      this.status = this.isEnabled() ? 'connecting' : 'unconfigured';
      this.lastError = '';
      this.emitStatus();
      return { ok: true, config: this.config };
    }

    async ensureAuthToken() {
      if (!this.config.apiKey) return null;
      if (this.idToken && Date.now() < this.idTokenExpiresAt - 60000) {
        return this.idToken;
      }
      try {
        const res = await this.fetchFn(
          `https://identitytoolkit.googleapis.com/v1/accounts:signUp?key=${encodeURIComponent(this.config.apiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ returnSecureToken: true })
          }
        );
        if (res && res.ok) {
          const data = await res.json();
          if (data && data.idToken) {
            this.idToken = data.idToken;
            this.idTokenExpiresAt = Date.now() + (Number(data.expiresIn || 3600) * 1000);
            return this.idToken;
          }
        }
      } catch (_) {}
      return null;
    }

    async rtdbGet(relativePath, timeoutMs) {
      if (!this.isEnabled()) return { ok: false, error: '클라우드 동기화 미설정' };
      const token = await this.ensureAuthToken();
      const url = buildRtdbPathUrl(this.config, relativePath, token);
      if (!url) return { ok: false, error: '잘못된 Firebase 주소입니다.' };

      const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
      const timer = ctrl && timeoutMs ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
      try {
        const res = await this.fetchFn(url, {
          method: 'GET',
          cache: 'no-store',
          signal: ctrl ? ctrl.signal : undefined
        });
        if (timer) clearTimeout(timer);
        if (!res.ok) {
          return { ok: false, status: res.status, error: `Firebase 읽기 오류 (HTTP ${res.status})` };
        }
        const data = await res.json();
        return { ok: true, data };
      } catch (err) {
        if (timer) clearTimeout(timer);
        return { ok: false, offline: true, error: (err && err.message) || '네트워크 연결 오류' };
      }
    }

    async rtdbPut(relativePath, payload) {
      if (!this.isEnabled()) return { ok: false, error: '클라우드 동기화 미설정' };
      const token = await this.ensureAuthToken();
      const url = buildRtdbPathUrl(this.config, relativePath, token);
      if (!url) return { ok: false, error: '잘못된 Firebase 주소입니다.' };

      try {
        const res = await this.fetchFn(url, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        if (!res.ok) {
          return { ok: false, status: res.status, error: `Firebase 저장 오류 (HTTP ${res.status})` };
        }
        return { ok: true };
      } catch (err) {
        return { ok: false, offline: true, error: (err && err.message) || '네트워크 연결 오류' };
      }
    }

    async testConnection(testCfg) {
      const cfg = testCfg
        ? {
            enabled: true,
            databaseURL: normalizeDatabaseUrl(testCfg.databaseURL),
            apiKey: String(testCfg.apiKey || extractApiKeyFromSnippet(testCfg.databaseURL) || '').trim(),
            workspaceKey: normalizeWorkspaceKey(testCfg.workspaceKey)
          }
        : this.config;
      if (!cfg.databaseURL) {
        return { ok: false, error: 'Firebase Realtime Database URL을 입력해 주세요.' };
      }
      const prevCfg = this.config;
      this.config = cfg;
      this.idToken = null;
      try {
        const pingRes = await this.rtdbPut('_ping', { at: Date.now(), app: 'WordRecall' });
        if (!pingRes.ok) {
          return {
            ok: false,
            error: pingRes.status === 401 || pingRes.status === 403
              ? 'Firebase 데이터베이스 권한이 거부되었습니다 (HTTP ' + pingRes.status + '). 규칙(Rules) 또는 Anonymous 인증 설정을 확인해 주세요.'
              : pingRes.error
          };
        }
        return { ok: true, databaseURL: cfg.databaseURL, workspaceKey: cfg.workspaceKey };
      } finally {
        this.config = prevCfg;
      }
    }

    schedulePushRegistry() {
      if (!this.isEnabled()) return;
      this.pendingRegistry = true;
      this._scheduleFlush();
    }

    schedulePushStudentState(studentId) {
      if (!this.isEnabled() || !studentId) return;
      this.pendingStudentIds.add(studentId);
      this._scheduleFlush();
    }

    _scheduleFlush() {
      if (this.pushTimer) clearTimeout(this.pushTimer);
      this.pushTimer = setTimeout(() => {
        this.pushTimer = null;
        this.flushPendingPushes().catch(() => {});
      }, 1100);
    }

    async flushPendingPushes() {
      if (!this.isEnabled()) return { ok: false };
      if (!this.pendingRegistry && this.pendingStudentIds.size === 0) return { ok: true };
      const { Accounts } = getDeps();

      this.status = 'syncing';
      this.emitStatus();

      let allOk = true;
      if (this.pendingRegistry && this.app && this.app.registry) {
        // Pull-merge before push so we never overwrite another phone's concurrent change!
        const remote = await this.rtdbGet('registry', 4000);
        if (remote.ok && remote.data) {
          this.app.registry = mergeRegistries(this.app.registry, remote.data);
          Accounts.saveRegistry(this.app.registry, this.storageObj);
        }
        const safeReg = {
          updatedAt: Date.now(),
          deletedStudentIds: this.app.registry.deletedStudentIds || {},
          students: this.app.registry.students || [],
          admin: this.app.registry.admin || {}
        };
        const putRes = await this.rtdbPut('registry', safeReg);
        if (putRes.ok) {
          this.pendingRegistry = false;
        } else {
          allOk = false;
          this.lastError = putRes.error || '';
        }
      }

      const idsToPush = Array.from(this.pendingStudentIds);
      for (const sid of idsToPush) {
        const localSt = this.app && this.app.registry && this.app.registry.activeStudentId === sid && this.app.state
          ? this.app.state
          : Accounts.loadStudentState(sid, this.storageObj);
        if (!localSt) continue;
        localSt.updatedAt = Date.now();
        const putSt = await this.rtdbPut(`students/${encodeURIComponent(sid)}`, localSt);
        if (putSt.ok) {
          this.pendingStudentIds.delete(sid);
        } else {
          allOk = false;
          this.lastError = putSt.error || '';
        }
      }

      if (allOk) {
        this.status = 'synced';
        this.lastSyncAt = Date.now();
        this.lastError = '';
      } else {
        this.status = (typeof navigator !== 'undefined' && navigator.onLine === false) ? 'offline' : 'error';
      }
      this.emitStatus();
      return { ok: allOk };
    }

    async pullAll(opts) {
      if (!this.isEnabled() || this.isPulling) return { ok: false, skipped: true };
      const { Accounts, Storage } = getDeps();
      const timeoutMs = (opts && opts.timeoutMs) || 4000;
      this.isPulling = true;
      this.status = 'syncing';
      this.emitStatus();

      try {
        const regRes = await this.rtdbGet('registry', timeoutMs);
        if (!regRes.ok) {
          this.status = regRes.offline ? 'offline' : 'error';
          this.lastError = regRes.error || '';
          this.emitStatus();
          return { ok: false, error: regRes.error };
        }

        let changed = false;
        if (regRes.data && typeof regRes.data === 'object') {
          const prevJson = JSON.stringify({
            s: this.app.registry.students,
            a: this.app.registry.admin
          });
          this.app.registry = mergeRegistries(this.app.registry, regRes.data);
          Accounts.saveRegistry(this.app.registry, this.storageObj);
          const nextJson = JSON.stringify({
            s: this.app.registry.students,
            a: this.app.registry.admin
          });
          if (prevJson !== nextJson) changed = true;
        } else if (this.app.registry && (this.app.registry.students.length > 0 || (this.app.registry.admin && this.app.registry.admin.pinConfigured))) {
          // Remote Firebase DB is brand new & empty, while this PC already has data -> auto-seed cloud!
          this.pendingRegistry = true;
          for (const st of this.app.registry.students) {
            this.pendingStudentIds.add(st.id);
          }
          await this.flushPendingPushes();
        }

        // Pull all students' states (small JSON payloads) so leaderboard, admin reports, and switching are 100% up-to-date!
        const allStRes = await this.rtdbGet('students', timeoutMs);
        if (allStRes.ok && allStRes.data && typeof allStRes.data === 'object') {
          for (const st of this.app.registry.students || []) {
            const remState = allStRes.data[st.id];
            if (!remState) continue;
            const localState = (st.id === this.app.registry.activeStudentId && this.app.state)
              ? this.app.state
              : Accounts.loadStudentState(st.id, this.storageObj);
            const normalizedRem = typeof Storage.mergeLoadedState === 'function'
              ? Storage.mergeLoadedState(remState)
              : remState;
            const merged = mergeStudentStates(localState, normalizedRem);
            Accounts.saveStudentState(st.id, merged, this.storageObj);
            if (st.id === this.app.registry.activeStudentId) {
              this.app.state = merged;
              changed = true;
            }
          }
        }

        this.status = 'synced';
        this.lastSyncAt = Date.now();
        this.lastError = '';
        this.emitStatus();
        return { ok: true, changed };
      } finally {
        this.isPulling = false;
      }
    }

    startAutoSync() {
      if (!this.isEnabled()) return;
      if (this.pollTimer) clearInterval(this.pollTimer);
      this.pollTimer = setInterval(() => {
        if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
        this.pullAll({ timeoutMs: 4000 }).then((res) => {
          if (res && res.changed && this.app && typeof this.app.onCloudDataUpdated === 'function') {
            this.app.onCloudDataUpdated();
          }
        }).catch(() => {});
      }, 15000);

      if (typeof window !== 'undefined') {
        window.addEventListener('online', () => {
          this.flushPendingPushes().then(() => this.pullAll({ timeoutMs: 4000 })).catch(() => {});
        });
        window.addEventListener('offline', () => {
          this.status = 'offline';
          this.emitStatus();
        });
      }
      if (typeof document !== 'undefined') {
        document.addEventListener('visibilitychange', () => {
          if (document.visibilityState === 'visible' && this.isEnabled()) {
            this.pullAll({ timeoutMs: 4000 }).then((res) => {
              if (res && res.changed && this.app && typeof this.app.onCloudDataUpdated === 'function') {
                this.app.onCloudDataUpdated();
              }
            }).catch(() => {});
          }
        });
      }
    }

    stopAutoSync() {
      if (this.pollTimer) {
        clearInterval(this.pollTimer);
        this.pollTimer = null;
      }
      if (this.pushTimer) {
        clearTimeout(this.pushTimer);
        this.pushTimer = null;
      }
    }
  }

  const api = {
    CLOUD_CONFIG_KEY,
    PENDING_SYNC_KEY,
    BUILTIN_FIREBASE_CONFIG,
    normalizeDatabaseUrl,
    extractApiKeyFromSnippet,
    normalizeWorkspaceKey,
    loadCloudConfig,
    saveCloudConfig,
    buildRtdbPathUrl,
    mergeRegistries,
    mergeStudentStates,
    CloudSyncManager
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.CloudSync = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
