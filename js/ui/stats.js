(function (root) {
  'use strict';

  function getDeps() {
    if (typeof module !== 'undefined' && module.exports) {
      return {
        SRS: require('../core/srs.js'),
        StudyTimer: require('../core/studyTimer.js')
      };
    }
    return {
      SRS: root.WordRecall.SRS,
      StudyTimer: root.WordRecall.StudyTimer
    };
  }

  function createEmptyBucket(key, label) {
    return {
      key,
      label,
      daysAttended: 0,
      activeSeconds: 0,
      screenSeconds: 0,
      idleSeconds: 0,
      focusPct: 0,
      focusClicks: 0,
      reviewed: 0,
      newLearned: 0,
      answered: 0,
      correct: 0,
      accuracyPct: 0,
      xpEarned: 0
    };
  }

  function addLogToBucket(bucket, log) {
    if (!log) return;
    const active = log.activeSeconds || 0;
    const screen = Math.max(active, log.screenSeconds || 0);
    const answered = log.answered || 0;
    const correct = log.correct || 0;
    const learningActions = answered + (log.diagnosticCount || 0) + (log.newStudyCards || 0) + (log.practiceActions || 0);

    if (learningActions > 0 || active > 0) {
      bucket.daysAttended += 1;
    }
    bucket.activeSeconds += active;
    bucket.screenSeconds += screen;
    bucket.focusClicks += log.focusClicks || 0;
    bucket.reviewed += log.reviewed || 0;
    bucket.newLearned += log.newLearned || 0;
    bucket.answered += answered;
    bucket.correct += correct;
    bucket.xpEarned += log.xpEarned || 0;
  }

  function finalizeBucket(bucket, StudyTimer) {
    bucket.idleSeconds = Math.max(0, bucket.screenSeconds - bucket.activeSeconds);
    bucket.focusPct = StudyTimer.calcFocusRate(bucket.activeSeconds, bucket.screenSeconds);
    bucket.accuracyPct = bucket.answered > 0 ? Math.round((bucket.correct / bucket.answered) * 100) : 0;
    return bucket;
  }

  function getFocusDiagnosis(focusPct, activeSeconds) {
    if (activeSeconds <= 0 && focusPct <= 0) {
      return {
        grade: 'START',
        badge: '🚀 집중 기록 시작 전',
        tone: 'neutral',
        message: '문제를 풀고 돌출 영단어를 클릭하면 나의 일간·월간·연간 집중도 등급이 자동으로 분석됩니다!'
      };
    }
    if (focusPct >= 80) {
      return {
        grade: 'S',
        badge: '🏆 S등급 · 초집중 마스터',
        tone: 'excellent',
        message: '화면을 켜 둔 시간의 대부분을 진짜 공부에 몰입했어요! 아주 훌륭한 자기주도 학습 습관입니다.'
      };
    }
    if (focusPct >= 65) {
      return {
        grade: 'A',
        badge: '🌟 A등급 · 탄탄한 집중력',
        tone: 'good',
        message: '안정적으로 집중해서 공부하고 있어요! 지금처럼 학습 화면에 머무는 흐름을 계속 이어 가세요.'
      };
    }
    if (focusPct >= 45) {
      return {
        grade: 'B',
        badge: '⚡ B등급 · 성장 중인 집중력',
        tone: 'mid',
        message: '꾸준히 잘하고 있어요! 중간에 화면만 켜둔 대기 시간을 조금만 줄이면 금방 A등급(65%+)에 도달할 수 있어요.'
      };
    }
    return {
      grade: 'C',
      badge: '🌱 C등급 · 집중 워밍업',
      tone: 'warn',
      message: '화면을 켜둔 전체 시간에 비해 대기 시간이 긴 편이에요. 공부할 때만 켜고 10분씩 짧고 굵게 몰입해 보세요!'
    };
  }

  /**
   * Build Daily (last 14 days), Monthly (last 12 months), Yearly (all years),
   * and Summary (Today / This Month / This Year / All-Time) cumulative analytics.
   */
  function buildCumulativeStudyAnalytics(profile, nowMs) {
    const { SRS, StudyTimer } = getDeps();
    const now = new Date(nowMs || Date.now());
    const todayKey = SRS.getDateKey(now.getTime());
    const curYearKey = String(now.getFullYear());
    const curMonthKey = `${curYearKey}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const dailyLogs = (profile && profile.dailyLogs) || {};

    const todaySummary = createEmptyBucket(todayKey, '오늘');
    const monthSummary = createEmptyBucket(curMonthKey, `${now.getFullYear()}년 ${now.getMonth() + 1}월`);
    const yearSummary = createEmptyBucket(curYearKey, `${now.getFullYear()}년`);
    const allTimeSummary = createEmptyBucket('all', '전체 누적');

    const monthMap = new Map();
    const yearMap = new Map();

    // Ensure current year & last 12 months always exist for clean trend visualization
    for (let i = 11; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const mk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const ml = `${d.getFullYear().toString().slice(-2)}.${String(d.getMonth() + 1).padStart(2, '0')}`;
      monthMap.set(mk, createEmptyBucket(mk, ml));
    }
    yearMap.set(curYearKey, createEmptyBucket(curYearKey, `${curYearKey}년`));

    const allDateKeys = Object.keys(dailyLogs).sort();
    for (const key of allDateKeys) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) continue;
      const log = dailyLogs[key];
      const yKey = key.slice(0, 4);
      const mKey = key.slice(0, 7);

      addLogToBucket(allTimeSummary, log);
      if (key === todayKey) addLogToBucket(todaySummary, log);
      if (mKey === curMonthKey) addLogToBucket(monthSummary, log);
      if (yKey === curYearKey) addLogToBucket(yearSummary, log);

      if (!monthMap.has(mKey)) {
        const [, mm] = mKey.split('-');
        monthMap.set(mKey, createEmptyBucket(mKey, `${yKey.slice(-2)}.${mm}`));
      }
      addLogToBucket(monthMap.get(mKey), log);

      if (!yearMap.has(yKey)) {
        yearMap.set(yKey, createEmptyBucket(yKey, `${yKey}년`));
      }
      addLogToBucket(yearMap.get(yKey), log);
    }

    finalizeBucket(todaySummary, StudyTimer);
    finalizeBucket(monthSummary, StudyTimer);
    finalizeBucket(yearSummary, StudyTimer);
    finalizeBucket(allTimeSummary, StudyTimer);

    // Daily series: last 14 days
    const dailySeries = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = SRS.getDateKey(d.getTime());
      const b = createEmptyBucket(key, `${d.getMonth() + 1}/${d.getDate()}`);
      if (dailyLogs[key]) addLogToBucket(b, dailyLogs[key]);
      finalizeBucket(b, StudyTimer);
      b.isCurrent = key === todayKey;
      dailySeries.push(b);
    }

    // Monthly series: sorted chronologically (most recent 12 months for chart, full list for table)
    const allMonthsSorted = [...monthMap.values()]
      .map((b) => {
        finalizeBucket(b, StudyTimer);
        b.isCurrent = b.key === curMonthKey;
        const [yy, mm] = b.key.split('-');
        b.fullLabel = `${yy}년 ${parseInt(mm, 10)}월`;
        return b;
      })
      .sort((a, b) => (a.key > b.key ? 1 : -1));
    const monthlySeries = allMonthsSorted.slice(-12);

    // Yearly series: sorted chronologically
    const yearlySeries = [...yearMap.values()]
      .map((b) => {
        finalizeBucket(b, StudyTimer);
        b.isCurrent = b.key === curYearKey;
        b.fullLabel = `${b.key}년`;
        return b;
      })
      .sort((a, b) => (a.key > b.key ? 1 : -1));

    const focusDiagnosis = getFocusDiagnosis(
      allTimeSummary.screenSeconds > 0 ? allTimeSummary.focusPct : todaySummary.focusPct,
      allTimeSummary.activeSeconds
    );

    return {
      todaySummary,
      monthSummary,
      yearSummary,
      allTimeSummary,
      dailySeries,
      monthlySeries,
      yearlySeries,
      focusDiagnosis
    };
  }

  class StatsController {
    constructor(app) {
      this.app = app;
      this.cumulativeTab = 'daily'; // 'daily' | 'monthly' | 'yearly'
    }

    render(container) {
      this.container = container;
      const { escHtml } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const Rewards = root.WordRecall.Rewards;
      const ST = root.WordRecall.StudyTimer;

      const words = this.app.getActiveWords();
      const progMap = this.app.getActiveProgressMap();
      const profile = this.app.state.profile;
      const todayKey = SRS.getDateKey();
      const todayLog = (profile.dailyLogs && profile.dailyLogs[todayKey]) || {
        reviewed: 0,
        newLearned: 0,
        correct: 0,
        answered: 0,
        xpEarned: 0,
        screenSeconds: 0,
        activeSeconds: 0
      };
      const todayScreenSec = todayLog.screenSeconds || 0;
      const todayActiveSec = todayLog.activeSeconds || 0;
      const todayFocusPct = ST.calcFocusRate(todayActiveSec, todayScreenSec);

      const analytics = buildCumulativeStudyAnalytics(profile);
      const { todaySummary, monthSummary, yearSummary, allTimeSummary, dailySeries, monthlySeries, yearlySeries, focusDiagnosis } = analytics;

      const activeSeries = this.cumulativeTab === 'monthly'
        ? monthlySeries
        : (this.cumulativeTab === 'yearly' ? yearlySeries : dailySeries);
      const maxBarSec = Math.max(60, ...activeSeries.map((b) => Math.max(b.screenSeconds, b.activeSeconds)));
      const tableRows = activeSeries.slice().reverse().filter((b, idx) => b.isCurrent || b.activeSeconds > 0 || b.screenSeconds > 0 || b.answered > 0 || idx < 7);

      const totalAcc = profile.totalAnswered > 0
        ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
        : 0;
      const dist = SRS.getStageDistribution(words, progMap);
      const maxStageCount = Math.max(1, ...dist.map((d) => d.count));
      const intensiveWords = SRS.getIntensiveWords(words, progMap);
      const recovery = SRS.getRecoveryProgress(words, progMap);
      const buckets = SRS.getReviewQueueBuckets(words, progMap);
      const levelInfo = Rewards.getLevelInfo(profile.xp);

      const coreModes = ['flashcard', 'choice', 'cloze', 'spelling', 'dictation', 'shadowing', 'bingo', 'crossword', 'puzzle_scramble', 'word_search'];

      const focusColor = (pct) => (pct >= 70 ? '#059669' : (pct >= 45 ? '#2563EB' : '#D97706'));

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1>학습 통계 · 누적 기록 · 집중도 분석</h1>
            <p class="page-sub">오늘뿐 아니라 매일·매월·매년 누적된 공부량과 나의 집중도를 한눈에 점검합니다.</p>
          </div>
        </div>

        <div class="kpi-grid">
          <div class="kpi-card">
            <span class="kpi-label">오늘 복습량</span>
            <strong class="kpi-value">${todayLog.reviewed}회</strong>
            <span class="kpi-sub">오늘 신규 ${todayLog.newLearned}회 · +${todayLog.xpEarned} XP</span>
          </div>
          <div class="kpi-card">
            <span class="kpi-label">전체 정답률</span>
            <strong class="kpi-value">${totalAcc}%</strong>
            <span class="kpi-sub">정답 ${profile.totalCorrect} / 총 ${profile.totalAnswered}문제</span>
          </div>
          <button type="button" class="kpi-card kpi-clickable" id="btn-stats-attendance" title="클릭해서 날짜별 출석·공부 시간 보기">
            <span class="kpi-label">연속 출석 🔍</span>
            <strong class="kpi-value">🔥 ${profile.streak}일</strong>
            <span class="kpi-sub">총 ${allTimeSummary.daysAttended}일 출석 · 최고 ${profile.bestStreak}일</span>
          </button>
          <div class="kpi-card">
            <span class="kpi-label">집중 공략 단어</span>
            <strong class="kpi-value text-danger">${intensiveWords.length}개</strong>
            <span class="kpi-sub">지금 복습 가능 ${buckets.dueNow.length} · 예정 ${buckets.upcomingToday.length} · 리벤지 ${profile.revengeSuccessCount || 0}회</span>
          </div>
        </div>

        <!-- 1. Today's Live Activity-Based Study Time -->
        <div class="panel-card recovery-board-card">
          <div class="panel-head-row">
            <div>
              <h3>오늘의 활동 기반 학습시간 (화면 켠 시간 vs 활동 학습시간)</h3>
              <p class="panel-desc">학습·퀴즈·진단·독해·듣기 화면에서 실제 활동하고 돌출 영단어를 클릭할 때만 순수 공부시간으로 기록됩니다.</p>
            </div>
            <strong class="recovery-pct">오늘 집중도 <span id="live-focus-rate">${todayFocusPct}%</span></strong>
          </div>
          <div class="progress-bar-slim"><div class="progress-fill" id="live-focus-bar" style="width:${todayFocusPct}%"></div></div>
          <div class="focus-time-stats-grid">
            <div class="rm-box"><span>🖥️ 화면을 켠 전체 시간</span><strong id="live-screen-time-ko">${ST.formatDurationKo(todayScreenSec)}</strong></div>
            <div class="rm-box rm-box-safe"><span>⏱️ 활동 기반 학습시간</span><strong id="live-active-time-ko">${ST.formatDurationKo(todayActiveSec)}</strong></div>
            <div class="rm-box"><span>⏸️ 대기·비학습 화면 시간</span><strong>${ST.formatDurationKo(Math.max(0, todayScreenSec - todayActiveSec))}</strong></div>
          </div>
        </div>

        <!-- 2. NEW: Cumulative Daily / Monthly / Yearly Study & Focus Analytics Dashboard -->
        <div class="panel-card cum-analytics-panel">
          <div class="panel-head-row">
            <div>
              <h3>📈 누적 학습 · 집중도 종합 현황 (일간 · 월간 · 연간)</h3>
              <p class="panel-desc">매일·매월·매년 쌓인 순수 공부 시간과 집중도를 스스로 점검하며 학습 습관을 관리하세요.</p>
            </div>
            <div class="segmented-mini" role="group" aria-label="누적 기간 선택">
              <button type="button" class="seg-btn ${this.cumulativeTab === 'daily' ? 'active' : ''}" data-cum-tab="daily">📅 일간 (14일)</button>
              <button type="button" class="seg-btn ${this.cumulativeTab === 'monthly' ? 'active' : ''}" data-cum-tab="monthly">🗓️ 월간 (12개월)</button>
              <button type="button" class="seg-btn ${this.cumulativeTab === 'yearly' ? 'active' : ''}" data-cum-tab="yearly">📆 연간 (매년)</button>
            </div>
          </div>

          <!-- Student Self-Check Focus Diagnosis Banner -->
          <div class="focus-diag-banner tone-${focusDiagnosis.tone}">
            <div class="fdb-left">
              <span class="fdb-badge">${escHtml(focusDiagnosis.badge)}</span>
              <p>${escHtml(focusDiagnosis.message)}</p>
            </div>
            <div class="fdb-right">
              <div class="fdb-metric"><span>누적 평균 집중도</span><strong>${allTimeSummary.focusPct}%</strong></div>
              <div class="fdb-metric"><span>누적 순수 공부</span><strong>${ST.formatDurationKo(allTimeSummary.activeSeconds)}</strong></div>
            </div>
          </div>

          <!-- 4-Horizon At-a-Glance Summary Cards (Today / This Month / This Year / All-Time) -->
          <div class="cum-horizon-grid">
            ${[
              { title: '오늘', sub: todaySummary.key, data: todaySummary, accent: '#2563EB' },
              { title: `이번 달 (${monthSummary.label})`, sub: `출석 ${monthSummary.daysAttended}일`, data: monthSummary, accent: '#0F766E' },
              { title: `올해 (${yearSummary.label})`, sub: `출석 ${yearSummary.daysAttended}일`, data: yearSummary, accent: '#7C3AED' },
              { title: '전체 누적 합계', sub: `총 ${allTimeSummary.daysAttended}일 공부`, data: allTimeSummary, accent: '#D97706' }
            ].map((card) => `
              <div class="cum-h-card" style="--ch-accent:${card.accent}">
                <div class="chc-head">
                  <strong>${escHtml(card.title)}</strong>
                  <span>${escHtml(card.sub)}</span>
                </div>
                <div class="chc-time">${ST.formatDurationKo(card.data.activeSeconds)}</div>
                <div class="chc-screen">화면 전체 ${ST.formatDurationKo(card.data.screenSeconds)}</div>
                <div class="chc-focus-row">
                  <span>집중도</span>
                  <strong style="color:${focusColor(card.data.focusPct)}">${card.data.focusPct}%</strong>
                </div>
                <div class="progress-bar-slim chc-bar">
                  <div class="progress-fill" style="width:${card.data.focusPct}%; background:${focusColor(card.data.focusPct)}"></div>
                </div>
                <div class="chc-foot">
                  <span>${card.data.answered}문제 (${card.data.accuracyPct}%)</span>
                  <span>+${card.data.xpEarned.toLocaleString()} XP</span>
                </div>
              </div>
            `).join('')}
          </div>

          <!-- Dual-Bar Focus & Time Trend Chart -->
          <div class="cum-chart-box">
            <div class="cum-chart-head">
              <strong>
                ${this.cumulativeTab === 'daily' ? '📅 최근 14일 일별 순수 공부 시간 & 집중도 추이'
                  : (this.cumulativeTab === 'monthly' ? '🗓️ 최근 12개월 월별 누적 공부 시간 & 집중도 추이'
                  : '📆 연도별 누적 공부 시간 & 집중도 추이')}
              </strong>
              <div class="cum-legend">
                <span><i class="cl-dot cl-active"></i> 순수 공부 시간</span>
                <span><i class="cl-dot cl-screen"></i> 화면 켠 전체 시간</span>
              </div>
            </div>
            <div class="cum-bars-grid">
              ${activeSeries.map((b) => {
                const screenH = b.screenSeconds > 0 ? Math.max(8, Math.round((b.screenSeconds / maxBarSec) * 100)) : 3;
                const activeH = b.activeSeconds > 0 ? Math.max(6, Math.round((b.activeSeconds / maxBarSec) * 100)) : 0;
                const minsLabel = b.activeSeconds >= 60 ? `${Math.round(b.activeSeconds / 60)}분` : (b.activeSeconds > 0 ? `${b.activeSeconds}초` : '');
                return `
                  <div class="cum-bar-col ${b.isCurrent ? 'is-current' : ''}" title="${escHtml(b.fullLabel || b.key)} · 순수 ${ST.formatDurationKo(b.activeSeconds)} / 전체 ${ST.formatDurationKo(b.screenSeconds)} (집중도 ${b.focusPct}%) · ${b.answered}문제">
                    <div class="cb-val">${minsLabel}</div>
                    <div class="cb-track">
                      <div class="cb-screen" style="height:${screenH}%"></div>
                      <div class="cb-active" style="height:${activeH}%"></div>
                    </div>
                    <div class="cb-pct ${b.activeSeconds > 0 ? '' : 'muted'}">${b.activeSeconds > 0 ? `${b.focusPct}%` : '-'}</div>
                    <div class="cb-label">${escHtml(b.label)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <!-- Detailed Period Breakdown Table -->
          <div class="cum-table-wrap">
            <table class="cum-table">
              <thead>
                <tr>
                  <th>기간</th>
                  ${this.cumulativeTab !== 'daily' ? '<th>출석일</th>' : ''}
                  <th>순수 공부 시간</th>
                  <th>화면 전체</th>
                  <th>집중도</th>
                  <th>풀이 문제 (정답률)</th>
                  <th>획득 XP</th>
                </tr>
              </thead>
              <tbody>
                ${tableRows.map((b) => `
                  <tr class="${b.isCurrent ? 'is-cur-row' : ''}">
                    <td>
                      <strong>${escHtml(b.fullLabel || b.key)}</strong>
                      ${b.isCurrent ? '<span class="me-tag">현재</span>' : ''}
                    </td>
                    ${this.cumulativeTab !== 'daily' ? `<td class="tabular">${b.daysAttended}일</td>` : ''}
                    <td class="tabular"><strong style="color:#047857">${ST.formatDurationKo(b.activeSeconds)}</strong></td>
                    <td class="tabular muted">${ST.formatDurationKo(b.screenSeconds)}</td>
                    <td>
                      <div class="ct-focus-cell">
                        <div class="ct-mini-bar"><div style="width:${b.focusPct}%; background:${focusColor(b.focusPct)}"></div></div>
                        <strong class="tabular" style="color:${focusColor(b.focusPct)}">${b.focusPct}%</strong>
                      </div>
                    </td>
                    <td class="tabular">${b.answered}문제 <small class="muted">(${b.accuracyPct}%)</small></td>
                    <td class="tabular"><strong>+${b.xpEarned.toLocaleString()}</strong></td>
                  </tr>
                `).join('')}
              </tbody>
            </table>
          </div>
        </div>

        ${root.WordRecall.Leaderboard.renderCurriculumRoadmapHtml(this.app.state, this.app.getCurrentStudent())}
        ${root.WordRecall.Leaderboard.renderAdminRewardsShowcaseHtml(this.app)}

        <div class="panel-card recovery-board-card">
          <div class="panel-head-row">
            <div>
              <h3>${recovery.isImportedScope ? '기존 가져온 단어 회복 진행판' : '현재 팩 회복 진행판'} (${recovery.total}단어)</h3>
              <p class="panel-desc">진단 완료율과 단계별 정착 현황을 추적합니다.</p>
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

        <div class="stats-two-col">
          <div class="panel-card">
            <h3>SRS 단계별 단어 수 (${words.length}개)</h3>
            <div class="stage-chart">
              ${dist.map((d) => `
                <div class="stage-bar-row">
                  <span class="stage-bar-label">${escHtml(d.label)}</span>
                  <div class="stage-bar-track">
                    <div class="stage-bar-fill" style="width:${Math.round((d.count / maxStageCount) * 100)}%; background:${d.color}"></div>
                  </div>
                  <strong class="stage-bar-count">${d.count}</strong>
                </div>
              `).join('')}
            </div>
          </div>

          <div class="panel-card">
            <h3>훈련 모드별 정답률</h3>
            <div class="mode-acc-grid">
              ${coreModes.map((m) => {
                const st = (profile.modeStats && profile.modeStats[m]) || { answered: 0, correct: 0 };
                const rate = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
                return `
                  <div class="mode-acc-item">
                    <span>${escHtml(Rewards.MODE_LABELS[m])}</span>
                    <strong>${st.answered > 0 ? `${rate}%` : '-'}</strong>
                    <small>${st.answered}문제</small>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>

        <div class="panel-card intensive-panel">
          <div class="panel-head-row">
            <div>
              <h3>집중 공략 목록 (2회 이상 오답 단어 · ${intensiveWords.length}개)</h3>
              <p class="panel-desc">3회 연속 정답을 맞히면 집중 공략에서 자동으로 졸업합니다.</p>
            </div>
            ${intensiveWords.length > 0 ? `
              <div class="inline-actions">
                <button type="button" class="btn btn-primary btn-sm" id="btn-train-intensive-spell">철자 집중 훈련</button>
                <button type="button" class="btn btn-danger btn-sm" id="btn-train-intensive-boss">집중 공략 보스전</button>
              </div>
            ` : ''}
          </div>
          ${intensiveWords.length === 0 ? `
            <div class="empty-inline">현재 집중 공략 목록이 비어 있습니다. 아주 잘 관리하고 있어요!</div>
          ` : `
            <div class="intensive-list">
              ${intensiveWords.map((w) => {
                const p = progMap[w.id];
                const sDef = SRS.STAGES[p.stage || 1];
                return `
                  <div class="intensive-item">
                    <div>
                      <strong class="w-spelling">${escHtml(w.word)}</strong>
                      <span class="pos-tag">${escHtml(w.pos)}</span>
                      <span class="int-meaning">${escHtml(w.meaning)}</span>
                      <div class="int-etym">${escHtml(w.mnemonic || w.etymology || '')}</div>
                    </div>
                    <div class="int-right">
                      <span class="wrong-badge">오답 ${p.wrongCount}회 · 연속 ${p.consecutiveCorrect || 0}/3</span>
                      <span class="stage-pill" style="--stage-color:${sDef.color}">${sDef.label}</span>
                      <button type="button" class="icon-btn speak-inline" data-speak="${escHtml(w.word)}">🔊</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          `}
        </div>

        <div class="stats-two-col">
          <div class="panel-card">
            <h3>업적 배지 (${profile.badges.length} / ${Rewards.BADGES.length})</h3>
            <div class="badge-grid">
              ${Rewards.BADGES.map((b) => {
                const owned = profile.badges.includes(b.id);
                return `
                  <div class="badge-tile ${owned ? 'unlocked' : 'locked'}">
                    <span class="badge-icon">${b.icon}</span>
                    <div>
                      <strong>${escHtml(b.name)}</strong>
                      <p>${escHtml(b.desc)}</p>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>

          <div class="panel-card">
            <div class="panel-head-row">
              <div>
                <h3>코인 상점</h3>
                <p class="panel-desc">현재 보유 코인: <strong>🪙 ${profile.coins}</strong> · 현재 칭호: <strong>${escHtml(profile.equippedTitle || levelInfo.defaultTitle)}</strong></p>
              </div>
            </div>
            <div class="shop-list">
              ${Rewards.SHOP_ITEMS.map((item) => {
                const owned = !item.consumable && profile.ownedItems.includes(item.id);
                const equipped = profile.equippedTitle === item.name.replace('칭호: ', '');
                return `
                  <div class="shop-item">
                    <div class="shop-info">
                      <span class="shop-icon">${item.icon}</span>
                      <div>
                        <strong>${escHtml(item.name)}</strong>
                        <p>${escHtml(item.desc)}</p>
                      </div>
                    </div>
                    <button type="button" class="btn ${owned ? 'btn-secondary' : 'btn-primary'} btn-sm" data-buy-item="${item.id}" ${equipped ? 'disabled' : ''}>
                      ${equipped ? '장착 중' : (owned ? '장착하기' : `🪙 ${item.cost}`)}
                    </button>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        </div>
      `;

      container.querySelectorAll('[data-cum-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.cumulativeTab = btn.getAttribute('data-cum-tab');
          this.render(container);
        });
      });

      container.querySelectorAll('.speak-inline').forEach((btn) => {
        btn.addEventListener('click', () => {
          root.WordRecall.Speech.speak(btn.getAttribute('data-speak'), this.app.state.settings.ttsRate);
        });
      });

      container.querySelector('#btn-train-intensive-spell')?.addEventListener('click', () => {
        this.app.startTraining({
          mode: 'spelling',
          title: '집중 공략 · 철자 타이핑',
          words: SRS.shuffle(intensiveWords)
        });
      });

      container.querySelector('#btn-train-intensive-boss')?.addEventListener('click', () => {
        this.app.startTraining({
          mode: 'boss',
          title: '집중 공략 보스전',
          words: SRS.shuffle(intensiveWords)
        });
      });

      container.querySelector('#btn-stats-attendance')?.addEventListener('click', () => {
        root.WordRecall.Leaderboard.openAttendanceModal(this.app, this.app.registry.activeStudentId);
      });

      root.WordRecall.Leaderboard.bindRoadmapAndRewardsEvents(container, this.app, () => this.render(container));

      container.querySelectorAll('[data-buy-item]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const id = btn.getAttribute('data-buy-item');
          const res = Rewards.buyShopItem(this.app.state.profile, id);
          if (res.ok) {
            this.app.save();
            this.app.updateHud();
            root.WordRecall.UI.showToast(res.message, 'success');
            this.render(container);
          } else {
            root.WordRecall.UI.showToast(res.message, 'warn');
          }
        });
      });
    }
  }

  const api = {
    StatsController,
    buildCumulativeStudyAnalytics,
    getFocusDiagnosis
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Stats = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
