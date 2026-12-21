(function (root) {
  'use strict';

  const REWARD_ICONS = ['🎁', '🍦', '🎮', '🍗', '🍕', '🎬', '📚', '💵', '🎧', '🎟️'];

  /**
   * Overall Pack Progress + Student's Selected Grade (초등/중등/고등) Vocabulary Roadmap
   */
  function renderCurriculumRoadmapHtml(state, student) {
    const { escHtml } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;
    const schoolLevelId = (student && student.schoolLevel) || 'high';
    const prog = Accounts.computeCurriculumProgress(state, schoolLevelId);
    const total = Math.max(1, prog.totalPackWords);

    const pctGrad = Math.round((prog.graduatedCount / total) * 100);
    const pctLong = Math.round((prog.longTermCount / total) * 100);
    const pctShort = Math.round((prog.shortTermCount / total) * 100);

    const unit = prog.unitLabel || '단어';
    const headerTitle = prog.isSchoolPack
      ? `전체 학습 진도 · ${prog.schoolLevel.label} 필수 어휘 수준 현황`
      : (prog.schoolLevel.headerTitle || `전체 학습 진도 · ${prog.schoolLevel.label} 현황`);
    const headerDesc = prog.isSchoolPack
      ? '본인의 학년 수준을 선택하면 해당 교육과정 필수 어휘 기준에 맞춰 현재 진도와 목표를 안내합니다.'
      : (prog.schoolLevel.headerDesc || '선택한 단어팩의 필수 어휘 기준에 맞춰 현재 진도와 목표를 안내합니다.');
    const roadmapQuestion = prog.isSchoolPack
      ? `${prog.schoolLevel.label}은 어디까지 외워야 할까? (필수 어휘 로드맵)`
      : (prog.schoolLevel.roadmapQuestion || `${prog.schoolLevel.label} 필수 어휘 로드맵`);

    return `
      <div class="panel-card roadmap-panel">
        <div class="panel-head-row">
          <div>
            <h3>${escHtml(headerTitle)}</h3>
            <p class="panel-desc">${escHtml(headerDesc)}</p>
          </div>
          ${prog.isSchoolPack ? `
            <div class="school-level-switcher" role="group" aria-label="학년 수준 선택">
              ${Object.values(Accounts.SCHOOL_LEVELS).map((lv) => `
                <button type="button" class="pill-btn btn-xs ${lv.id === schoolLevelId ? 'active' : ''}" data-set-school-level="${lv.id}">
                  ${escHtml(lv.label)}
                </button>
              `).join('')}
            </div>
          ` : `
            <span class="pack-chip" style="--pack-accent:${prog.schoolLevel.badgeColor}">${escHtml(prog.schoolLevel.label)} 전용 로드맵</span>
          `}
        </div>

        <!-- 1. Current Word Pack Progress -->
        <div class="pack-progress-block">
          <div class="pp-head">
            <strong>현재 [${escHtml(prog.isSchoolPack ? '수능·내신' : prog.schoolLevel.label)}] 단어장 진도 (${prog.studiedWords} / ${prog.totalPackWords}${unit} · ${prog.packProgressPct}%)</strong>
            <span class="pp-sub">장기 기억 정착(7일+): <b>${prog.solidWords}개</b> (${prog.packSolidPct}%) · 졸업: <b>${prog.graduatedCount}개</b></span>
          </div>
          <div class="stacked-bar" aria-label="단어장 진도 분포">
            <div class="sb-seg sb-grad" style="width:${pctGrad}%" title="졸업 ${prog.graduatedCount}개"></div>
            <div class="sb-seg sb-long" style="width:${pctLong}%" title="장기(7~30일) ${prog.longTermCount}개"></div>
            <div class="sb-seg sb-short" style="width:${pctShort}%" title="단기(10분~3일) ${prog.shortTermCount}개"></div>
          </div>
          <div class="stacked-legend">
            <span><i class="lg-dot sb-grad"></i> 졸업 (${prog.graduatedCount})</span>
            <span><i class="lg-dot sb-long"></i> 장기 기억 7~30일 (${prog.longTermCount})</span>
            <span><i class="lg-dot sb-short"></i> 단기 학습 10분~3일 (${prog.shortTermCount})</span>
            <span><i class="lg-dot sb-new"></i> 미학습 (${prog.newCount})</span>
          </div>
        </div>

        <!-- 2. Pack-Specific Vocabulary Benchmark Roadmap -->
        <div class="hs1-roadmap-block">
          <div class="hs1-head">
            <div>
              <strong>${escHtml(roadmapQuestion)}</strong>
              <p class="hs1-guide">
                현재 이 팩 학습 어휘: <b>${prog.roadmapStudied}${unit}</b> (장기 정착 ${prog.roadmapSolid}${unit})
                ${prog.nextMilestone
                  ? ` · 다음 목표 <strong>[${escHtml(prog.nextMilestone.gradeLabel)} · ${prog.nextMilestone.targetWords.toLocaleString()}${unit}]</strong>까지 <b>${prog.remainingToNext.toLocaleString()}${unit}</b> 남음 (하루 ${prog.dailyPace}개 기준 약 ${prog.estimatedDaysAt30}일)`
                  : ` · ${escHtml(prog.schoolLevel.label)} 최고 단계 기준을 돌파했습니다! 🎉`}
              </p>
            </div>
            <div class="hs1-goal-pill">${escHtml(prog.schoolLevel.goalTitle)} 달성률 <strong>${prog.hs1GoalPct}%</strong></div>
          </div>

          <div class="milestone-grid">
            ${prog.milestones.map((m) => {
              const reached = prog.roadmapStudied >= m.targetWords;
              const isNext = prog.nextMilestone && prog.nextMilestone.id === m.id;
              return `
                <div class="milestone-card ${reached ? 'reached' : ''} ${isNext ? 'is-next' : ''} ${m.isPrimaryTarget ? 'is-hs1-target' : ''}">
                  <div class="ms-top">
                    <span class="ms-label">${reached ? '✓ ' : ''}${escHtml(m.gradeLabel)}</span>
                    <strong class="ms-num">${m.targetWords.toLocaleString()}${unit}</strong>
                  </div>
                  <div class="ms-title">${escHtml(m.title)}</div>
                  <p class="ms-desc">${escHtml(m.desc)}</p>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Reusable HTML block for Admin Custom Coin Rewards (shown on Leaderboard & Stats Shop)
   */
  function renderAdminRewardsShowcaseHtml(app) {
    const { escHtml } = root.WordRecall.UI;
    const rewards = (app.registry.admin && app.registry.admin.rewards) || [];
    const redemptions = (app.registry.admin && app.registry.admin.redemptions) || [];
    const student = app.getCurrentStudent();
    const myCoins = app.state.profile.coins || 0;
    const myPending = redemptions.filter((r) => r.studentId === student.id && !r.fulfilled);

    const isAdminAllowed = typeof app.isAdminMode === 'function' ? app.isAdminMode() : false;
    return `
      <div class="panel-card admin-rewards-showcase">
        <div class="panel-head-row">
          <div>
            <h3>🎁 관리자(부모님) 코인 보상 상품</h3>
            <p class="panel-desc">공부로 모은 코인으로 실제 상품을 교환할 수 있어요! 현재 보유: <strong>🪙 ${myCoins} 코인</strong></p>
          </div>
          <button type="button" class="btn btn-secondary btn-sm" data-open-admin-rewards="1" ${isAdminAllowed ? '' : 'disabled title="학생 계정 로그인 중에는 비활성화됩니다 (관리자 로그인 필요)"'}>🔐 관리자 상품 작성·관리</button>
        </div>

        ${rewards.length === 0 ? `
          <div class="empty-inline">등록된 관리자 상품이 없습니다. 우측 [관리자 상품 작성·관리] 버튼에서 코인별 상품을 추가해 보세요!</div>
        ` : `
          <div class="admin-reward-grid">
            ${rewards.map((rw) => {
              const pct = Math.min(100, Math.round((myCoins / Math.max(1, rw.cost)) * 100));
              const canBuy = myCoins >= rw.cost;
              return `
                <div class="admin-reward-card ${canBuy ? 'can-redeem' : ''}">
                  <div class="ar-top">
                    <span class="ar-icon">${escHtml(rw.icon || '🎁')}</span>
                    <span class="ar-cost">🪙 ${rw.cost.toLocaleString()} 코인</span>
                  </div>
                  <strong class="ar-name">${escHtml(rw.name)}</strong>
                  <p class="ar-desc">${escHtml(rw.desc || '')}</p>
                  <div class="progress-bar-slim ar-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
                  <div class="ar-foot">
                    <span class="ar-pct">${canBuy ? '교환 가능! 🎉' : `${rw.cost - myCoins} 코인 더 필요 (${pct}%)`}</span>
                    <button type="button" class="btn ${canBuy ? 'btn-primary' : 'btn-secondary'} btn-xs" data-redeem-admin-reward="${escHtml(rw.id)}" ${canBuy ? '' : 'disabled'}>교환 신청</button>
                  </div>
                </div>
              `;
            }).join('')}
          </div>
        `}

        ${myPending.length > 0 ? `
          <div class="pending-redemptions-box">
            <strong>⏳ 지급 대기 중인 내 교환 신청 (${myPending.length}건):</strong>
            ${myPending.map((p) => `
              <span class="pending-chip">
                ${escHtml(p.icon)} ${escHtml(p.rewardName)} (${p.cost}코인)
                <button type="button" class="pending-msg-btn" data-open-pending-msg="${escHtml(p.id)}" title="관리자에게 전달된 신청 메시지 보기 · 다시 보내기">📩 메시지</button>
              </span>
            `).join('')}
          </div>
        ` : ''}
      </div>
    `;
  }

  /**
   * Student Reward Redemption + Admin Message Delivery Modal
   * Works both for new redemptions (with optional student note) and for viewing/resending existing pending requests.
   */
  function openRedeemMessageModal(app, opts, rerenderFn) {
    const existing = document.getElementById('redeem-msg-modal-backdrop');
    if (existing) existing.remove();

    const { escHtml, showToast } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;
    const student = app.getCurrentStudent();

    let step = opts.existingRecord ? 'sent' : 'confirm';
    let reward = opts.reward || null;
    let record = opts.existingRecord || null;
    let messageObj = opts.existingMessage || null;
    let webhookState = 'idle'; // 'idle' | 'sending' | 'sent' | 'skipped' | 'failed'
    let webhookDetail = '';
    let errorMsg = '';

    // Backfill message object for legacy pending redemptions created before v2.5
    if (record && !messageObj) {
      const linked = (app.registry.admin.messages || []).find((m) => m.redemptionId === record.id || m.id === record.messageId);
      if (linked) {
        messageObj = linked;
      } else {
        const built = Accounts.buildRedemptionNotificationMessage(record, app.state.profile.coins || 0);
        messageObj = {
          id: record.messageId || `msg-legacy-${record.id}`,
          redemptionId: record.id,
          studentName: record.studentName,
          icon: record.icon || '🎁',
          rewardName: record.rewardName,
          cost: record.cost,
          note: record.note || '',
          subject: built.subject,
          messageText: built.messageText,
          createdAt: record.requestedAt,
          deliveryStatus: record.deliveryStatus || 'inbox',
          deliveryChannel: record.deliveryChannel || 'inbox'
        };
      }
    }

    const backdrop = document.createElement('div');
    backdrop.id = 'redeem-msg-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();

    const render = () => {
      const repSettings = (app.registry.admin && app.registry.admin.reportSettings) || {};
      const myCoins = app.state.profile.coins || 0;

      if (step === 'confirm' && reward) {
        const afterCoins = Math.max(0, myCoins - reward.cost);
        backdrop.innerHTML = `
          <div class="account-modal redeem-msg-modal" role="dialog" aria-modal="true" aria-label="보상 상품 신청 및 관리자 메시지 전달">
            <div class="am-header">
              <h3>🎁 보상 상품 신청 · 관리자 메시지 전달</h3>
              <button type="button" class="icon-btn" id="btn-rm-close" aria-label="닫기">✕</button>
            </div>
            ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}
            <div class="rm-summary-card">
              <span class="rm-big-icon">${escHtml(reward.icon || '🎁')}</span>
              <div class="rm-summary-body">
                <strong>${escHtml(reward.name)}</strong>
                <p>${escHtml(reward.desc || '관리자(부모님)에게 확인 후 지급되는 보상 상품입니다.')}</p>
                <div class="rm-coin-calc">
                  <span>사용: <b>🪙 ${reward.cost} 코인</b></span>
                  <span>→</span>
                  <span>신청 후 잔액: <b>🪙 ${afterCoins} 코인</b></span>
                </div>
              </div>
            </div>
            <form id="form-confirm-redeem" class="am-form">
              <div class="form-group">
                <label class="form-label" for="rm-student-note">관리자(부모님)에게 함께 보낼 한마디 (선택)</label>
                <input type="text" id="rm-student-note" class="text-input full-width" maxlength="120" placeholder="예: 오늘 단어 열심히 외웠어요! 초코맛으로 부탁해요 😊" />
              </div>
              <div class="am-info-note">
                📩 신청 즉시 <strong>관리자 메시지함</strong>으로 알림이 전달됩니다.${repSettings.webhookUrl ? ' (등록된 관리자 웹훅으로도 자동 발송!)' : ' 신청 완료 화면에서 이메일·문자·카톡으로도 바로 보낼 수 있어요.'}
              </div>
              <div class="inline-actions" style="justify-content:flex-end;">
                <button type="button" class="btn btn-ghost" id="btn-rm-cancel">취소</button>
                <button type="submit" class="btn btn-primary btn-lg">🎁 신청하고 관리자 메시지 보내기</button>
              </div>
            </form>
          </div>
        `;

        backdrop.querySelector('#btn-rm-close')?.addEventListener('click', close);
        backdrop.querySelector('#btn-rm-cancel')?.addEventListener('click', close);
        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
        setTimeout(() => backdrop.querySelector('#rm-student-note')?.focus(), 20);

        backdrop.querySelector('#form-confirm-redeem')?.addEventListener('submit', async (e) => {
          e.preventDefault();
          const note = backdrop.querySelector('#rm-student-note')?.value || '';
          const res = Accounts.redeemAdminReward(app.registry, student, app.state, reward.id, null, { note });
          if (!res.ok) {
            errorMsg = res.error;
            showToast(res.error, res.storageFailed ? 'error' : 'warn');
            render();
            if (typeof rerenderFn === 'function') rerenderFn();
            return;
          }
          record = res.record;
          messageObj = res.message;
          step = 'sent';
          errorMsg = '';
          app.updateHud();
          if (root.WordRecall.Mascots) root.WordRecall.Mascots.burstConfetti(22);
          root.WordRecall.Speech.SFX.levelUp(app.state.settings.soundEnabled);
          showToast(`🎉 "${record.rewardName}" 신청 완료! 관리자에게 메시지가 전달되었습니다.`, 'gold');
          if (typeof rerenderFn === 'function') rerenderFn();

          if (repSettings.webhookUrl) {
            webhookState = 'sending';
            render();
            const whRes = await Accounts.sendRedemptionAlertViaWebhook(app.registry, messageObj);
            if (whRes.ok) {
              webhookState = 'sent';
              webhookDetail = '관리자 웹훅(메신저/앱스스크립트)으로 자동 전송 완료!';
            } else {
              webhookState = 'failed';
              webhookDetail = whRes.error || '웹훅 전송 실패 (관리자 메시지함에는 정상 보관됨)';
            }
            render();
          } else {
            webhookState = 'skipped';
            render();
          }
        });
        return;
      }

      // Step === 'sent': Message delivered confirmation & quick external delivery actions
      const statusPillHtml = webhookState === 'sending'
        ? '<span class="rm-status-pill sending">⏳ 관리자 웹훅 자동 전송 중...</span>'
        : (webhookState === 'sent'
          ? '<span class="rm-status-pill ok">🚀 관리자 메시지함 도착 + 웹훅 자동 전송 완료!</span>'
          : (webhookState === 'failed'
            ? `<span class="rm-status-pill warn">✅ 관리자 메시지함 도착 (웹훅 오류: ${escHtml(webhookDetail)})</span>`
            : '<span class="rm-status-pill ok">✅ 관리자 메시지함에 신청 알림이 전달되었습니다!</span>'));

      backdrop.innerHTML = `
        <div class="account-modal redeem-msg-modal" role="dialog" aria-modal="true" aria-label="관리자 메시지 전달 완료">
          <div class="am-header">
            <h3>📩 관리자에게 보상 신청 메시지 전달됨</h3>
            <button type="button" class="icon-btn" id="btn-rm-close" aria-label="닫기">✕</button>
          </div>

          <div class="rm-delivery-banner">
            ${statusPillHtml}
            <p class="tiny-hint" style="margin:6px 0 0;">부모님(관리자)이 로그인하면 알림 배지와 함께 즉시 확인·지급 처리할 수 있으며, 아래 버튼으로 휴대폰·이메일·카톡에도 바로 전달할 수 있어요.</p>
          </div>

          <div class="report-preview-box" id="rm-msg-preview">${escHtml(messageObj ? messageObj.messageText : '')}</div>

          <div class="report-send-actions" style="margin-top:12px;">
            <button type="button" class="btn btn-primary btn-sm" id="btn-rm-copy">💬 카톡·문자용 메시지 복사</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-rm-mailto">📧 관리자 이메일로 보내기</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-rm-sms">📱 문자(SMS)로 보내기</button>
          </div>

          <div class="inline-actions" style="justify-content:flex-end; margin-top:14px;">
            <button type="button" class="btn btn-primary" id="btn-rm-done">확인</button>
          </div>
        </div>
      `;

      backdrop.querySelector('#btn-rm-close')?.addEventListener('click', close);
      backdrop.querySelector('#btn-rm-done')?.addEventListener('click', close);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

      backdrop.querySelector('#btn-rm-copy')?.addEventListener('click', async () => {
        if (!messageObj) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(messageObj.messageText);
          }
          Accounts.updateAdminMessageDelivery(app.registry, messageObj.id, { deliveryStatus: 'copied', deliveryChannel: 'clipboard', sentAt: Date.now() });
          showToast('💬 관리자 전달용 메시지를 복사했습니다! 카톡·문자에 붙여넣으세요.', 'success');
        } catch (e) {
          showToast('위 메시지 내용을 직접 선택해 복사해 주세요.', 'warn');
        }
      });

      backdrop.querySelector('#btn-rm-mailto')?.addEventListener('click', () => {
        if (!messageObj) return;
        const url = Accounts.buildRedemptionMailtoUrl(repSettings.adminEmail || '', messageObj);
        Accounts.updateAdminMessageDelivery(app.registry, messageObj.id, { deliveryStatus: 'sent', deliveryChannel: 'mailto', sentAt: Date.now() });
        window.location.href = url;
        showToast('📧 메일 앱으로 관리자 보상 신청 메시지를 열었습니다!', 'info');
      });

      backdrop.querySelector('#btn-rm-sms')?.addEventListener('click', () => {
        if (!messageObj) return;
        const url = Accounts.buildRedemptionSmsUrl(repSettings.adminPhone || '', messageObj);
        Accounts.updateAdminMessageDelivery(app.registry, messageObj.id, { deliveryStatus: 'sent', deliveryChannel: 'sms', sentAt: Date.now() });
        window.location.href = url;
        showToast('📱 문자 앱으로 관리자 보상 신청 메시지를 열었습니다!', 'info');
      });
    };

    render();
  }

  function bindRoadmapAndRewardsEvents(container, app, rerenderFn) {
    container.querySelectorAll('[data-set-school-level]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const lv = btn.getAttribute('data-set-school-level');
        app.setSchoolLevel(lv);
        if (typeof rerenderFn === 'function') rerenderFn();
      });
    });

    container.querySelectorAll('[data-open-admin-rewards]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (typeof app.isAdminMode === 'function' && !app.isAdminMode()) {
          root.WordRecall.UI.showToast('학생 계정 로그인 중에는 관리자 기능이 비활성화됩니다.', 'warn');
          return;
        }
        openAdminRewardsModal(app, rerenderFn);
      });
    });

    container.querySelectorAll('[data-redeem-admin-reward]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const rewardId = btn.getAttribute('data-redeem-admin-reward');
        const reward = (app.registry.admin.rewards || []).find((r) => r.id === rewardId);
        if (!reward) return;
        openRedeemMessageModal(app, { reward }, rerenderFn);
      });
    });

    container.querySelectorAll('[data-open-pending-msg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const redId = btn.getAttribute('data-open-pending-msg');
        const rec = (app.registry.admin.redemptions || []).find((r) => r.id === redId);
        if (!rec) return;
        openRedeemMessageModal(app, { existingRecord: rec }, rerenderFn);
      });
    });
  }

  /**
   * Attendance Calendar & Daily Study Time Detail Modal (triggered by clicking 연속 출석!)
   */
  function openAttendanceModal(app, studentId) {
    const existing = document.getElementById('attendance-modal-backdrop');
    if (existing) existing.remove();

    app.save();
    const { escHtml } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;
    const ST = root.WordRecall.StudyTimer;

    const history = Accounts.getStudentAttendanceHistory(app.registry, studentId || app.registry.activeStudentId);
    if (!history) return;

    const now = new Date();
    let viewYear = now.getFullYear();
    let viewMonth = now.getMonth(); // 0-indexed
    let selectedDateKey = history.attendedDates[0] ? history.attendedDates[0].dateKey : root.WordRecall.SRS.getDateKey();

    const backdrop = document.createElement('div');
    backdrop.id = 'attendance-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();

    const render = () => {
      const firstDay = new Date(viewYear, viewMonth, 1);
      const startDow = firstDay.getDay(); // 0=Sun
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const todayKey = root.WordRecall.SRS.getDateKey();

      const cells = [];
      for (let i = 0; i < startDow; i++) cells.push({ empty: true });
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const rec = history.recordsByDate[key] || null;
        cells.push({
          empty: false,
          day: d,
          dateKey: key,
          isToday: key === todayKey,
          rec
        });
      }

      const selectedRec = history.recordsByDate[selectedDateKey] || null;
      const monthTitle = `${viewYear}년 ${viewMonth + 1}월`;

      backdrop.innerHTML = `
        <div class="attendance-modal" role="dialog" aria-modal="true" aria-label="출석 및 공부 시간 기록">
          <div class="am-header">
            <div class="att-title-group">
              <span>${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(history.student.avatar, 36) : escHtml(history.student.avatar)}</span>
              <div>
                <h3>📅 ${escHtml(history.student.name)} 출석 · 공부 시간 기록</h3>
                <span class="att-sub">날짜를 클릭하면 그날의 순수 공부 시간(시간·분)과 학습량을 자세히 볼 수 있어요</span>
              </div>
            </div>
            <button type="button" class="icon-btn" id="btn-att-close" aria-label="닫기">✕</button>
          </div>

          <div class="att-kpi-row">
            <div class="att-kpi"><span>현재 연속 출석</span><strong>🔥 ${history.streak}일</strong></div>
            <div class="att-kpi"><span>최고 연속 출석</span><strong>🏆 ${history.bestStreak}일</strong></div>
            <div class="att-kpi"><span>총 출석 일수</span><strong>📅 ${history.totalAttendedDays}일</strong></div>
            <div class="att-kpi att-kpi-safe"><span>누적 순수 공부</span><strong>⏱️ ${ST.formatDurationKo(history.totalActiveSeconds)}</strong></div>
          </div>

          <div class="att-cal-header">
            <button type="button" class="btn btn-secondary btn-xs" id="btn-cal-prev">◀ 이전 달</button>
            <strong>${monthTitle}</strong>
            <button type="button" class="btn btn-secondary btn-xs" id="btn-cal-next">다음 달 ▶</button>
          </div>

          <div class="att-weekdays">
            <span>일</span><span>월</span><span>화</span><span>수</span><span>목</span><span>금</span><span>토</span>
          </div>
          <div class="att-calendar-grid">
            ${cells.map((c) => {
              if (c.empty) return '<div class="cal-cell empty"></div>';
              const attended = Boolean(c.rec && c.rec.attended);
              const mins = c.rec ? Math.floor((c.rec.activeSeconds || 0) / 60) : 0;
              const secs = c.rec ? (c.rec.activeSeconds || 0) : 0;
              const timeTag = attended
                ? (mins >= 60 ? `${Math.floor(mins / 60)}h${mins % 60}m` : (mins > 0 ? `${mins}분` : `${secs}초`))
                : '';
              return `
                <button type="button" class="cal-cell ${attended ? 'attended' : ''} ${c.isToday ? 'today' : ''} ${c.dateKey === selectedDateKey ? 'selected' : ''}" data-cal-date="${c.dateKey}">
                  <span class="cal-day">${c.day}</span>
                  ${attended ? `<span class="cal-badge">${timeTag}</span>` : ''}
                </button>
              `;
            }).join('')}
          </div>

          <div class="att-selected-detail">
            ${selectedRec && selectedRec.attended ? `
              <div class="asd-head">
                <strong>✅ ${escHtml(selectedDateKey)} 출석 상세</strong>
                <span class="asd-focus">집중도 ${ST.calcFocusRate(selectedRec.activeSeconds, selectedRec.screenSeconds)}%</span>
              </div>
              <div class="asd-grid">
                <div><span>순수 공부 시간</span><strong>${ST.formatDurationKo(selectedRec.activeSeconds)}</strong></div>
                <div><span>화면 켠 전체 시간</span><strong>${ST.formatDurationKo(selectedRec.screenSeconds)}</strong></div>
                <div><span>학습량</span><strong>복습 ${selectedRec.reviewed} · 신규 ${selectedRec.newLearned}</strong></div>
                <div><span>획득 XP</span><strong>+${selectedRec.xpEarned} XP</strong></div>
              </div>
            ` : `
              <div class="asd-empty"><strong>${escHtml(selectedDateKey)}</strong>에는 출석 학습 기록이 없습니다.</div>
            `}
          </div>

          <div class="att-list-section">
            <h4>최근 출석 날짜별 공부 시간 (${history.attendedDates.length}일)</h4>
            ${history.attendedDates.length === 0 ? `
              <div class="empty-inline-sm">아직 출석 기록이 없습니다. 오늘 첫 문제를 풀면 바로 기록됩니다!</div>
            ` : `
              <div class="att-history-list">
                ${history.attendedDates.slice(0, 14).map((d) => `
                  <div class="att-hist-row ${d.dateKey === selectedDateKey ? 'selected' : ''}" data-cal-date="${d.dateKey}">
                    <strong>${escHtml(d.dateKey)}</strong>
                    <span class="att-hist-time">⏱️ 순수 <b>${ST.formatDurationKo(d.activeSeconds)}</b> <small>(전체 ${ST.formatDurationKo(d.screenSeconds)})</small></span>
                    <span class="att-hist-meta">${d.answered}문제 · +${d.xpEarned} XP</span>
                  </div>
                `).join('')}
              </div>
            `}
          </div>
        </div>
      `;

      backdrop.querySelector('#btn-att-close')?.addEventListener('click', close);
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
      backdrop.querySelector('#btn-cal-prev')?.addEventListener('click', () => {
        viewMonth -= 1;
        if (viewMonth < 0) { viewMonth = 11; viewYear -= 1; }
        render();
      });
      backdrop.querySelector('#btn-cal-next')?.addEventListener('click', () => {
        viewMonth += 1;
        if (viewMonth > 11) { viewMonth = 0; viewYear += 1; }
        render();
      });
      backdrop.querySelectorAll('[data-cal-date]').forEach((el) => {
        el.addEventListener('click', () => {
          selectedDateKey = el.getAttribute('data-cal-date');
          render();
        });
      });
    };

    render();
  }

  /**
   * Admin Reward Manager Modal (N-04: First-time PIN setup forced, zero default PIN hints)
   */
  let adminSessionUnlocked = false;
  function lockAdminSession() {
    adminSessionUnlocked = false;
  }

  function openAdminRewardsModal(app, onUpdated, initialTab) {
    const existing = document.getElementById('admin-rewards-modal-backdrop');
    if (existing) existing.remove();

    const { escHtml, showToast } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;

    let tab = initialTab || 'users'; // 'users' | 'reports' | 'rewards' | 'redemptions' | 'pin'
    let pickedIcon = '🎁';
    let resetTargetId = null;
    let editRewardId = null;
    let editRewardIcon = '🎁';
    let errorMsg = '';

    const backdrop = document.createElement('div');
    backdrop.id = 'admin-rewards-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);

    const close = () => {
      backdrop.remove();
      if (typeof onUpdated === 'function') onUpdated();
    };

    const render = () => {
      const admin = app.registry.admin;
      const pendingCount = (admin.redemptions || []).filter((r) => !r.fulfilled).length;

      // N-04: Force new PIN setup before first admin use (never show or accept '0000')
      if (Accounts.needsAdminPinSetup(app.registry)) {
        adminSessionUnlocked = false;
        backdrop.innerHTML = `
          <div class="account-modal" role="dialog" aria-modal="true" aria-label="관리자 최초 비밀번호 설정">
            <div class="am-header">
              <h3>🔐 관리자(부모님·선생님) 최초 비밀번호 설정</h3>
              <button type="button" class="icon-btn" id="btn-adm-close">✕</button>
            </div>
            ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}
            <form id="form-admin-first-setup" class="am-form">
              <p class="panel-desc">처음 관리자 메뉴를 사용하기 전에 부모님·선생님만 아는 <strong>새 관리자 비밀번호(4자 이상)</strong>를 먼저 설정해 주세요.</p>
              <div class="form-group">
                <label class="form-label" for="admin-setup-pin">새 관리자 비밀번호 (4자 이상)</label>
                <input type="password" id="admin-setup-pin" class="text-input full-width" placeholder="4자 이상 비밀번호 입력" minlength="4" required autocomplete="new-password" />
              </div>
              <div class="form-group">
                <label class="form-label" for="admin-setup-pin2">새 관리자 비밀번호 확인</label>
                <input type="password" id="admin-setup-pin2" class="text-input full-width" placeholder="비밀번호 한 번 더 입력" minlength="4" required autocomplete="new-password" />
              </div>
              <button type="submit" class="btn btn-primary btn-lg full-width">관리자 비밀번호 설정하고 열기</button>
            </form>
          </div>
        `;
        backdrop.querySelector('#btn-adm-close')?.addEventListener('click', close);
        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
        setTimeout(() => backdrop.querySelector('#admin-setup-pin')?.focus(), 20);
        backdrop.querySelector('#form-admin-first-setup')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const p1 = backdrop.querySelector('#admin-setup-pin')?.value || '';
          const p2 = backdrop.querySelector('#admin-setup-pin2')?.value || '';
          const res = Accounts.setupInitialAdminPin(app.registry, p1, p2);
          if (!res.ok) {
            errorMsg = res.error;
            render();
            return;
          }
          adminSessionUnlocked = true;
          if (typeof app.setAdminMode === 'function') app.setAdminMode(true);
          errorMsg = '';
          showToast('관리자 비밀번호가 안전하게 설정되었습니다!', 'success');
          render();
        });
        return;
      }

      if (!adminSessionUnlocked) {
        backdrop.innerHTML = `
          <div class="account-modal" role="dialog" aria-modal="true" aria-label="관리자 인증">
            <div class="am-header">
              <h3>🔐 관리자(부모님·선생님) 인증</h3>
              <button type="button" class="icon-btn" id="btn-adm-close">✕</button>
            </div>
            ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}
            <form id="form-admin-auth" class="am-form">
              <p class="panel-desc">코인 보상 상품을 작성·수정하거나 학생의 교환 신청을 지급 완료 처리하려면 설정한 관리자 비밀번호를 입력하세요.</p>
              <div class="form-group">
                <label class="form-label" for="admin-pin-input">관리자 비밀번호</label>
                <input type="password" id="admin-pin-input" class="text-input full-width" placeholder="관리자 비밀번호 입력" required autocomplete="current-password" />
              </div>
              <button type="submit" class="btn btn-primary btn-lg full-width">관리자 모드 열기</button>
            </form>
          </div>
        `;
        backdrop.querySelector('#btn-adm-close')?.addEventListener('click', close);
        backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
        setTimeout(() => backdrop.querySelector('#admin-pin-input')?.focus(), 20);
        backdrop.querySelector('#form-admin-auth')?.addEventListener('submit', (e) => {
          e.preventDefault();
          const pin = backdrop.querySelector('#admin-pin-input')?.value || '';
          if (!Accounts.verifyAdminPin(app.registry, pin)) {
            errorMsg = '관리자 비밀번호가 일치하지 않습니다.';
            render();
            return;
          }
          adminSessionUnlocked = true;
          if (typeof app.setAdminMode === 'function') app.setAdminMode(true);
          errorMsg = '';
          render();
        });
        return;
      }

      let selectedReportStudentId = app.registry.activeStudentId;
      // Ensure today's latest report is compiled into admin inbox
      const liveTodayReport = Accounts.buildDailyAdminReport(
        app.registry,
        selectedReportStudentId,
        root.WordRecall.SRS.getDateKey(),
        null,
        selectedReportStudentId === app.registry.activeStudentId ? app.state : null
      );
      if (liveTodayReport) {
        Accounts.saveDailyAdminReport(app.registry, liveTodayReport);
      }

      const repSettings = admin.reportSettings || { adminEmail: '', adminPhone: '', webhookUrl: '', autoSendDaily: true };
      const dailyReports = admin.dailyReports || [];
      const adminMessages = admin.messages || [];
      const unreadMsgs = adminMessages.filter((m) => !m.read);
      const userRows = Accounts.buildLeaderboard(app.registry, 'xp');

      backdrop.innerHTML = `
        <div class="account-modal admin-modal-wide" role="dialog" aria-modal="true" aria-label="관리자 센터">
          <div class="am-header">
            <h3>🛡️ 관리자 센터 (사용자 · 리포트 · 보상 · 알림)</h3>
            <div class="inline-actions">
              <button type="button" class="btn btn-ghost btn-xs" id="btn-adm-lock">🔒 잠금</button>
              <button type="button" class="icon-btn" id="btn-adm-close">✕</button>
            </div>
          </div>

          ${unreadMsgs.length > 0 && tab !== 'redemptions' ? `
            <div class="adm-unread-alert-bar">
              <div>
                <strong>🔔 새 보상 상품 신청 메시지 ${unreadMsgs.length}건 도착!</strong>
                <span>${escHtml(unreadMsgs[0].studentName)} — ${escHtml(unreadMsgs[0].icon)} ${escHtml(unreadMsgs[0].rewardName)} (${unreadMsgs[0].cost}코인)</span>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-adm-jump-redemptions">메시지 확인하기 →</button>
            </div>
          ` : ''}

          <div class="tab-bar am-tabs">
            <button type="button" class="tab-btn ${tab === 'users' ? 'active' : ''}" data-adm-tab="users">👥 사용자 관리 (${app.registry.students.length})</button>
            <button type="button" class="tab-btn ${tab === 'reports' ? 'active' : ''}" data-adm-tab="reports">📩 일일 리포트 (${dailyReports.length})</button>
            <button type="button" class="tab-btn ${tab === 'rewards' ? 'active' : ''}" data-adm-tab="rewards">🎁 보상 상품 (${admin.rewards.length})</button>
            <button type="button" class="tab-btn ${tab === 'redemptions' ? 'active' : ''}" data-adm-tab="redemptions">🔔 교환·알림 (${pendingCount})${unreadMsgs.length > 0 ? `<span class="adm-tab-dot">${unreadMsgs.length}</span>` : ''}</button>
            <button type="button" class="tab-btn ${tab === 'cloud' ? 'active' : ''}" data-adm-tab="cloud">☁️ 자동 동기화</button>
            <button type="button" class="tab-btn ${tab === 'pin' ? 'active' : ''}" data-adm-tab="pin">🔐 관리자 비번</button>
          </div>

          ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}

          ${tab === 'users' ? `
            <div class="am-form">
              <div class="panel-head-row" style="margin-bottom:6px;">
                <span class="panel-desc" style="margin:0;">등록된 학생의 학습 현황을 확인하고 비밀번호 초기화·학년 변경·계정 삭제를 관리합니다.</span>
                <button type="button" class="btn btn-primary btn-xs" id="btn-adm-add-user">+ 새 사용자 등록</button>
              </div>
              <div class="admin-edit-list">
                ${app.registry.students.map((st) => {
                  const row = userRows.find((r) => r.studentId === st.id);
                  const lv = Accounts.SCHOOL_LEVELS[st.schoolLevel] || Accounts.SCHOOL_LEVELS.high;
                  const isResetOpen = resetTargetId === st.id;
                  return `
                    <div class="admin-user-card">
                      <div class="admin-edit-row" style="border:none; padding:0; background:transparent;">
                        <div class="aer-left">
                          <span class="aer-icon">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(st.avatar || '🦊', 36) : escHtml(st.avatar || '🦊')}</span>
                          <div>
                            <strong>${escHtml(st.name)}</strong>
                            ${st.id === app.registry.activeStudentId ? '<span class="me-tag">접속 중</span>' : ''}
                            <span class="school-pill pill-${st.schoolLevel}">${escHtml(lv.shortLabel)}</span>
                            <div class="aer-desc">
                              Lv.${row ? row.level : 1} · ${row ? row.xp : 0} XP · 🪙 ${row ? row.coins : 0}코인 ·
                              오늘 순수 ${root.WordRecall.StudyTimer.formatDurationKo(row ? row.todayActiveSeconds : 0)} ·
                              ${st.recoveryQuestion ? '비번찾기 질문 등록됨' : '비번찾기 미등록'}
                            </div>
                          </div>
                        </div>
                        <div class="inline-actions">
                          <button type="button" class="btn btn-secondary btn-xs" data-adm-reset-pw="${escHtml(st.id)}">🔑 비번 재설정</button>
                          ${app.registry.students.length > 1
                            ? `<button type="button" class="btn btn-danger-soft btn-xs" data-adm-del-user="${escHtml(st.id)}">삭제</button>`
                            : ''}
                        </div>
                      </div>
                      ${isResetOpen ? `
                        <form class="inline-form-row adm-reset-inline" data-adm-reset-form="${escHtml(st.id)}" style="margin-top:10px; padding-top:10px; border-top:1px dashed var(--border);">
                          <input type="password" class="text-input" placeholder="${escHtml(st.name)}의 새 비밀번호 (4자 이상)" minlength="4" required autocomplete="new-password" />
                          <button type="submit" class="btn btn-primary btn-xs">저장</button>
                          <button type="button" class="btn btn-ghost btn-xs" data-adm-cancel-reset="1">취소</button>
                        </form>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          ` : ''}

          ${tab === 'reports' ? `
            <div class="am-form am-divider">
              <div class="panel-head-row" style="margin-bottom:8px;">
                <label class="form-label" style="margin:0;">오늘의 학습 요약 미리보기</label>
                <select id="adm-report-student-sel" class="select-input" style="max-width:200px;">
                  ${app.registry.students.map((st) => `<option value="${escHtml(st.id)}" ${st.id === selectedReportStudentId ? 'selected' : ''}>${escHtml(st.name)}</option>`).join('')}
                </select>
              </div>
              <div class="report-preview-box" id="adm-report-preview">${escHtml(liveTodayReport ? liveTodayReport.summaryText : '리포트 데이터가 없습니다.')}</div>
              <div class="report-send-actions">
                <button type="button" class="btn btn-primary btn-sm" id="btn-rep-mailto">📧 이메일로 바로 전송</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-copy">📋 카톡·문자용 복사</button>
                <button type="button" class="btn btn-secondary btn-sm" id="btn-rep-webhook" ${repSettings.webhookUrl ? '' : 'disabled title="아래에서 웹훅 URL을 먼저 저장하세요"'}>🚀 웹훅 즉시 전송</button>
                <button type="button" class="btn btn-ghost btn-sm" id="btn-rep-download">📄 .txt 저장</button>
              </div>
            </div>

            <form id="form-admin-report-settings" class="am-form am-divider">
              <label class="form-label">관리자 수신 및 알림 연락처 설정 (일일 리포트 + 보상 상품 신청 알림 공통)</label>
              <div class="two-col-mini">
                <input type="email" id="adm-rep-email" class="text-input" placeholder="관리자 이메일 (예: parent@gmail.com)" value="${escHtml(repSettings.adminEmail || '')}" />
                <input type="tel" id="adm-rep-phone" class="text-input" placeholder="관리자 휴대폰 (문자 알림용, 예: 010-1234-5678)" value="${escHtml(repSettings.adminPhone || '')}" />
              </div>
              <input type="url" id="adm-rep-webhook" class="text-input full-width" placeholder="자동 전송 웹훅 URL (Discord / Slack / Google Apps Script — 등록 시 보상 신청 즉시 알림)" value="${escHtml(repSettings.webhookUrl || '')}" />
              <label class="tiny-hint" style="display:flex; align-items:center; gap:8px; margin-top:6px;">
                <input type="checkbox" id="adm-rep-auto" ${repSettings.autoSendDaily !== false ? 'checked' : ''} />
                <span>매일 학습 종료·코스 완주 시 관리자 리포트 함에 자동 저장 (웹훅 등록 시 자동 전송)</span>
              </label>
              <p class="tiny-hint" style="margin:4px 0 8px;">💡 서버 없는 로컬 앱이므로 이메일 백그라운드 자동 발송은 무료 Google Apps Script/Discord/Slack 웹훅 URL을 등록하면 자동 전송되며, 미등록 시에도 매일 관리자 리포트 함에 자동 보관되고 이메일/카톡 복사로 1클릭 전송할 수 있습니다.</p>
              <button type="submit" class="btn btn-secondary btn-sm">수신 설정 저장</button>
            </form>

            <div class="admin-edit-list">
              <label class="form-label">매일 자동 보관된 학습 리포트 이력 (최근 ${dailyReports.length}건)</label>
              ${dailyReports.length === 0 ? '<div class="empty-inline-sm">아직 생성된 일일 리포트가 없습니다.</div>' : dailyReports.slice(0, 14).map((rep) => `
                <div class="report-log-row">
                  <div>
                    <strong>${escHtml(rep.dateKey)} · ${escHtml(rep.studentName)}</strong>
                    <div class="aer-desc">순수 ${root.WordRecall.StudyTimer.formatDurationKo(rep.metrics?.activeSeconds || 0)} (전체 ${root.WordRecall.StudyTimer.formatDurationKo(rep.metrics?.screenSeconds || 0)}) · ${rep.metrics?.answered || 0}문제 · 정답률 ${rep.metrics?.accuracyPct || 0}%</div>
                  </div>
                  <div class="inline-actions">
                    <span class="report-status-pill ${rep.status === 'sent' ? 'sent' : (rep.status === 'failed' ? 'failed' : 'saved')}">
                      ${rep.status === 'sent' ? '전송 완료' : (rep.status === 'failed' ? '전송 실패' : '자동 보관')}
                    </span>
                    <button type="button" class="btn btn-ghost btn-xs" data-copy-hist-rep="${escHtml(rep.id)}">복사</button>
                  </div>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${tab === 'rewards' ? `
            <form id="form-add-admin-reward" class="am-form am-divider">
              <label class="form-label">새 보상 상품 추가 (모든 학생에게 즉시 반영)</label>
              <div class="avatar-picker">
                ${REWARD_ICONS.map((ic) => `<button type="button" class="icon-pick-btn ${pickedIcon === ic ? 'active' : ''}" data-pick-ricon="${ic}">${ic}</button>`).join('')}
              </div>
              <div class="two-col-mini">
                <input type="text" id="ar-input-name" class="text-input" placeholder="예: 치킨 시켜 먹기 / 용돈 5천원" required />
                <input type="number" id="ar-input-cost" class="text-input" placeholder="필요 코인 (예: 300)" min="1" max="99999" required />
              </div>
              <input type="text" id="ar-input-desc" class="text-input full-width" placeholder="설명 (예: 주말에 가족과 함께 먹기)" />
              <button type="submit" class="btn btn-primary">+ 상품 등록하기</button>
            </form>

            <div class="admin-edit-list">
              ${admin.rewards.length === 0 ? '<div class="empty-inline-sm">등록된 상품이 없습니다. 위에서 새 상품을 추가해 보세요.</div>' : admin.rewards.map((rw) => {
                const isEditing = editRewardId === rw.id;
                return `
                  <div class="admin-user-card">
                    <div class="admin-edit-row" style="border:none; padding:0; background:transparent;">
                      <div class="aer-left">
                        <span class="aer-icon">${escHtml(rw.icon)}</span>
                        <div>
                          <strong>${escHtml(rw.name)}</strong> <span class="ar-cost-inline">🪙 ${rw.cost} 코인</span>
                          <div class="aer-desc">${escHtml(rw.desc)}</div>
                        </div>
                      </div>
                      <div class="inline-actions">
                        <button type="button" class="btn btn-secondary btn-xs" data-edit-reward="${escHtml(rw.id)}">${isEditing ? '닫기' : '✏️ 수정'}</button>
                        <button type="button" class="btn btn-danger-soft btn-xs" data-del-reward="${escHtml(rw.id)}">삭제</button>
                      </div>
                    </div>
                    ${isEditing ? `
                      <form class="am-form" data-save-reward-form="${escHtml(rw.id)}" style="margin-top:10px; padding-top:10px; border-top:1px dashed var(--border);">
                        <div class="avatar-picker">
                          ${REWARD_ICONS.map((ic) => `<button type="button" class="icon-pick-btn ${editRewardIcon === ic ? 'active' : ''}" data-edit-ricon="${ic}">${ic}</button>`).join('')}
                        </div>
                        <div class="two-col-mini">
                          <input type="text" class="text-input" name="rname" value="${escHtml(rw.name)}" placeholder="상품 이름" required />
                          <input type="number" class="text-input" name="rcost" value="${rw.cost}" placeholder="필요 코인" min="1" max="99999" required />
                        </div>
                        <input type="text" class="text-input full-width" name="rdesc" value="${escHtml(rw.desc)}" placeholder="상품 설명" />
                        <div class="inline-actions" style="justify-content:flex-end;">
                          <button type="button" class="btn btn-ghost btn-xs" data-cancel-edit-reward="1">취소</button>
                          <button type="submit" class="btn btn-primary btn-xs">수정 저장</button>
                        </div>
                      </form>
                    ` : ''}
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}

          ${tab === 'redemptions' ? `
            <div class="am-form am-divider">
              <div class="panel-head-row" style="margin-bottom:6px;">
                <label class="form-label" style="margin:0;">🔔 학생 보상 신청 메시지함 (${adminMessages.length}건 · 미확인 ${unreadMsgs.length}건)</label>
                ${unreadMsgs.length > 0 ? '<button type="button" class="btn btn-ghost btn-xs" id="btn-adm-read-all">모두 읽음 처리</button>' : ''}
              </div>
              ${adminMessages.length === 0 ? '<div class="empty-inline-sm">아직 학생이 보낸 보상 신청 메시지가 없습니다.</div>' : `
                <div class="admin-edit-list">
                  ${adminMessages.slice(0, 20).map((msg) => `
                    <div class="adm-msg-card ${msg.read ? 'is-read' : 'is-unread'}">
                      <div class="adm-msg-top">
                        <div>
                          ${!msg.read ? '<span class="adm-new-pill">NEW</span>' : ''}
                          <strong>${escHtml(msg.studentName)}</strong> · ${escHtml(msg.icon)} ${escHtml(msg.rewardName)} <span class="ar-cost-inline">(${msg.cost}코인)</span>
                        </div>
                        <span class="aer-desc">${new Date(msg.createdAt).toLocaleString('ko-KR')}</span>
                      </div>
                      ${msg.note ? `<div class="adm-msg-note">💬 "${escHtml(msg.note)}"</div>` : ''}
                      <div class="adm-msg-foot">
                        <span class="report-status-pill ${msg.deliveryStatus === 'sent' ? 'sent' : (msg.deliveryStatus === 'failed' ? 'failed' : 'saved')}">
                          ${msg.deliveryChannel === 'webhook' && msg.deliveryStatus === 'sent' ? '웹훅 전송됨'
                            : (msg.deliveryChannel === 'mailto' ? '이메일 발송'
                            : (msg.deliveryChannel === 'sms' ? '문자 발송'
                            : (msg.deliveryChannel === 'clipboard' ? '메시지 복사됨' : '관리자함 도착')))}
                        </span>
                        ${!msg.read ? `<button type="button" class="btn btn-secondary btn-xs" data-mark-msg-read="${escHtml(msg.id)}">✓ 확인(읽음)</button>` : '<span class="aer-desc">확인 완료</span>'}
                      </div>
                    </div>
                  `).join('')}
                </div>
              `}
            </div>

            <div class="admin-edit-list">
              <label class="form-label">🎁 상품 교환 지급 관리 (${admin.redemptions.length}건)</label>
              ${admin.redemptions.length === 0 ? '<div class="empty-inline-sm">아직 학생이 신청한 상품 교환 내역이 없습니다.</div>' : admin.redemptions.map((rec) => `
                <div class="admin-edit-row ${rec.fulfilled ? 'fulfilled' : ''}">
                  <div class="aer-left">
                    <span class="aer-icon">${escHtml(rec.icon || '🎁')}</span>
                    <div>
                      <strong>${escHtml(rec.studentName)}</strong> · ${escHtml(rec.rewardName)} <span class="ar-cost-inline">(${rec.cost}코인)</span>
                      ${rec.note ? `<div class="aer-desc" style="color:var(--accent-hover); font-weight:700;">💬 "${escHtml(rec.note)}"</div>` : ''}
                      <div class="aer-desc">${new Date(rec.requestedAt).toLocaleString('ko-KR')}</div>
                    </div>
                  </div>
                  <button type="button" class="btn ${rec.fulfilled ? 'btn-secondary' : 'btn-success'} btn-xs" data-toggle-fulfill="${escHtml(rec.id)}">
                    ${rec.fulfilled ? '지급 완료 ✓' : '지급 완료 처리'}
                  </button>
                </div>
              `).join('')}
            </div>
          ` : ''}

          ${tab === 'cloud' ? (() => {
            const cs = app.cloudSync;
            const info = cs ? cs.getStatusInfo() : { enabled: false, status: 'unconfigured', databaseURL: '', workspaceKey: 'dongyun-junho-main', lastSyncAt: null, lastError: '' };
            const cfg = root.WordRecall.CloudSync ? root.WordRecall.CloudSync.loadCloudConfig() : info;
            const statusText = !info.enabled
              ? '🟡 미연결 — 아래에 무료 Firebase Realtime Database 주소를 입력하면 PC와 모든 학생 스마트폰이 실시간 자동 동기화됩니다.'
              : (info.status === 'synced'
                ? `🟢 자동 동기화 연결됨 · 최근 동기화: ${info.lastSyncAt ? new Date(info.lastSyncAt).toLocaleTimeString('ko-KR') : '방금'}`
                : (info.status === 'offline' ? '✈️ 오프라인 상태 (인터넷 연결 시 자동 동기화)' : `⚠️ 상태: ${info.lastError || info.status}`));
            return `
              <div class="am-form">
                <div class="am-info-note">
                  <strong>☁️ Firebase Spark 무료 플랜 실시간 자동 동기화 (월 0원 · 카드 등록 불필요)</strong><br/>
                  ${escHtml(statusText)}
                </div>

                <form id="form-adm-cloud-cfg" class="am-form">
                  <div class="form-group">
                    <label class="form-label" for="adm-cloud-url">Firebase Realtime Database URL (또는 Firebase 설정 통째로 붙여넣기)</label>
                    <input type="text" id="adm-cloud-url" class="text-input full-width" value="${escHtml(cfg.databaseURL || '')}" placeholder="예: https://내프로젝트-default-rtdb.asia-southeast1.firebasedatabase.app" />
                  </div>
                  <div class="two-col-mini">
                    <div class="form-group">
                      <label class="form-label" for="adm-cloud-ws">가족·학급 동기화 코드</label>
                      <input type="text" id="adm-cloud-ws" class="text-input full-width" value="${escHtml(cfg.workspaceKey || 'dongyun-junho-main')}" placeholder="dongyun-junho-main" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="adm-cloud-apikey">Firebase Web API Key (선택)</label>
                      <input type="text" id="adm-cloud-apikey" class="text-input full-width" value="${escHtml(cfg.apiKey || '')}" placeholder="Anonymous Auth 사용 시 입력" />
                    </div>
                  </div>
                  <div class="inline-actions" style="flex-wrap:wrap;">
                    <button type="button" class="btn btn-secondary btn-sm" id="btn-adm-cloud-test">🔌 연결 테스트</button>
                    <button type="submit" class="btn btn-primary btn-sm">💾 저장하고 지금 전체 동기화</button>
                    ${info.enabled ? `<button type="button" class="btn btn-ghost btn-sm" id="btn-adm-cloud-sync-now">🔄 지금 즉시 동기화</button>` : ''}
                  </div>
                </form>

                <div class="pwa-os-card" style="margin-top:4px;">
                  <strong>📖 1분 만에 무료 Firebase DB 주소 만드는 방법</strong>
                  <ol>
                    <li><a href="https://console.firebase.google.com/" target="_blank" rel="noopener">console.firebase.google.com</a> 에 구글 계정으로 로그인 → <strong>프로젝트 추가</strong> (무료 Spark 요금제, 카드 불필요)</li>
                    <li>왼쪽 메뉴 <strong>빌드 → Realtime Database → 데이터베이스 만들기</strong> (위치: 싱가포르 추천, 테스트 모드 시작)</li>
                    <li>상단에 표시되는 <code>https://...firebasedatabase.app</code> 주소를 복사해 위 칸에 붙여넣고 저장하면 끝!</li>
                  </ol>
                </div>
              </div>
            `;
          })() : ''}

          ${tab === 'pin' ? `
            <form id="form-admin-pin-change" class="am-form">
              <div class="form-group">
                <label class="form-label">현재 관리자 비밀번호</label>
                <input type="password" id="adm-cur-pin" class="text-input full-width" required />
              </div>
              <div class="form-group">
                <label class="form-label">새 관리자 비밀번호 (4자 이상)</label>
                <input type="password" id="adm-new-pin" class="text-input full-width" minlength="4" required />
              </div>
              <button type="submit" class="btn btn-primary btn-lg full-width">관리자 비밀번호 변경</button>
            </form>
          ` : ''}
        </div>
      `;

      backdrop.querySelector('#btn-adm-close')?.addEventListener('click', close);
      backdrop.querySelector('#btn-adm-lock')?.addEventListener('click', () => {
        adminSessionUnlocked = false;
        if (typeof app.setAdminMode === 'function') app.setAdminMode(false);
        showToast('관리자 모드를 잠갔습니다. 학생 계정에서는 관리자 버튼이 비활성화됩니다.', 'info');
        close();
      });
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });
      backdrop.querySelectorAll('[data-adm-tab]').forEach((b) => {
        b.addEventListener('click', () => { tab = b.getAttribute('data-adm-tab'); errorMsg = ''; render(); });
      });

      // Daily Report Tab Event Handlers
      const getSelectedReport = () => {
        const sid = backdrop.querySelector('#adm-report-student-sel')?.value || app.registry.activeStudentId;
        return Accounts.buildDailyAdminReport(
          app.registry,
          sid,
          root.WordRecall.SRS.getDateKey(),
          null,
          sid === app.registry.activeStudentId ? app.state : null
        );
      };
      backdrop.querySelector('#adm-report-student-sel')?.addEventListener('change', () => {
        const rep = getSelectedReport();
        const box = backdrop.querySelector('#adm-report-preview');
        if (box && rep) box.textContent = rep.summaryText;
      });
      backdrop.querySelector('#btn-rep-copy')?.addEventListener('click', async () => {
        const rep = getSelectedReport();
        if (!rep) return;
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(rep.summaryText);
          }
          Accounts.saveDailyAdminReport(app.registry, rep, { status: 'sent', channel: 'clipboard', sentAt: Date.now(), lastError: '' });
          showToast('📋 일일 학습 요약을 클립보드에 복사했습니다! 카톡·문자에 붙여넣으세요.', 'success');
          render();
        } catch (e) {
          showToast('클립보드 복사에 실패했습니다. 미리보기 텍스트를 직접 복사해 주세요.', 'warn');
        }
      });
      backdrop.querySelector('#btn-rep-mailto')?.addEventListener('click', () => {
        const rep = getSelectedReport();
        if (!rep) return;
        const email = (backdrop.querySelector('#adm-rep-email')?.value || repSettings.adminEmail || '').trim();
        const mailtoUrl = Accounts.buildAdminMailtoUrl(email, rep);
        Accounts.saveDailyAdminReport(app.registry, rep, { status: 'sent', channel: 'mailto', sentAt: Date.now(), lastError: '' });
        window.location.href = mailtoUrl;
        showToast('📧 메일 앱으로 일일 학습 리포트를 열었습니다!', 'info');
        render();
      });
      backdrop.querySelector('#btn-rep-webhook')?.addEventListener('click', async () => {
        const rep = getSelectedReport();
        if (!rep) return;
        const res = await Accounts.sendDailyAdminReportViaWebhook(app.registry, rep);
        if (!res.ok) {
          errorMsg = res.error;
          showToast(res.error, 'error');
        } else {
          errorMsg = '';
          showToast('🚀 관리자 웹훅으로 일일 리포트를 전송했습니다!', 'success');
        }
        render();
      });
      backdrop.querySelector('#btn-rep-download')?.addEventListener('click', () => {
        const rep = getSelectedReport();
        if (!rep) return;
        root.WordRecall.UI.downloadFile(`wordrecall_report_${rep.dateKey}.txt`, rep.summaryText, 'text/plain;charset=utf-8');
        showToast('📄 일일 리포트 텍스트 파일을 저장했습니다.', 'success');
      });
      backdrop.querySelector('#btn-adm-jump-redemptions')?.addEventListener('click', () => {
        tab = 'redemptions';
        errorMsg = '';
        render();
      });
      backdrop.querySelector('#btn-adm-read-all')?.addEventListener('click', () => {
        Accounts.markAllAdminMessagesRead(app.registry);
        app.updateHud();
        render();
      });
      backdrop.querySelectorAll('[data-mark-msg-read]').forEach((b) => {
        b.addEventListener('click', () => {
          Accounts.markAdminMessageRead(app.registry, b.getAttribute('data-mark-msg-read'));
          app.updateHud();
          render();
        });
      });
      backdrop.querySelector('#form-admin-report-settings')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const adminEmail = backdrop.querySelector('#adm-rep-email')?.value || '';
        const adminPhone = backdrop.querySelector('#adm-rep-phone')?.value || '';
        const webhookUrl = backdrop.querySelector('#adm-rep-webhook')?.value || '';
        const autoSendDaily = Boolean(backdrop.querySelector('#adm-rep-auto')?.checked);
        const res = Accounts.updateAdminReportSettings(app.registry, { adminEmail, adminPhone, webhookUrl, autoSendDaily });
        if (!res.ok) { errorMsg = res.error; render(); return; }
        errorMsg = '';
        showToast('관리자 리포트·알림 수신 설정을 저장했습니다!', 'success');
        render();
      });
      backdrop.querySelectorAll('[data-copy-hist-rep]').forEach((b) => {
        b.addEventListener('click', async () => {
          const rid = b.getAttribute('data-copy-hist-rep');
          const found = (app.registry.admin.dailyReports || []).find((r) => r.id === rid);
          if (!found) return;
          try {
            if (navigator.clipboard && navigator.clipboard.writeText) {
              await navigator.clipboard.writeText(found.summaryText);
            }
            showToast(`${found.dateKey} 리포트를 복사했습니다!`, 'success');
          } catch (e) {}
        });
      });
      backdrop.querySelectorAll('[data-pick-ricon]').forEach((b) => {
        b.addEventListener('click', () => { pickedIcon = b.getAttribute('data-pick-ricon'); render(); });
      });

      backdrop.querySelector('#form-add-admin-reward')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = backdrop.querySelector('#ar-input-name')?.value || '';
        const cost = backdrop.querySelector('#ar-input-cost')?.value || '';
        const desc = backdrop.querySelector('#ar-input-desc')?.value || '';
        const res = Accounts.addAdminReward(app.registry, { name, cost, icon: pickedIcon, desc });
        if (!res.ok) { errorMsg = res.error; render(); return; }
        showToast(`상품 "${res.reward.name}" (${res.reward.cost}코인)이 등록되었습니다!`, 'success');
        errorMsg = '';
        render();
      });

      backdrop.querySelectorAll('[data-edit-reward]').forEach((b) => {
        b.addEventListener('click', () => {
          const rid = b.getAttribute('data-edit-reward');
          if (editRewardId === rid) {
            editRewardId = null;
          } else {
            editRewardId = rid;
            const found = (app.registry.admin.rewards || []).find((r) => r.id === rid);
            editRewardIcon = (found && found.icon) || '🎁';
          }
          errorMsg = '';
          render();
        });
      });

      backdrop.querySelectorAll('[data-edit-ricon]').forEach((b) => {
        b.addEventListener('click', () => {
          editRewardIcon = b.getAttribute('data-edit-ricon');
          render();
        });
      });

      backdrop.querySelectorAll('[data-cancel-edit-reward]').forEach((b) => {
        b.addEventListener('click', () => {
          editRewardId = null;
          errorMsg = '';
          render();
        });
      });

      backdrop.querySelectorAll('[data-save-reward-form]').forEach((form) => {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const rid = form.getAttribute('data-save-reward-form');
          const name = form.querySelector('[name="rname"]')?.value || '';
          const cost = form.querySelector('[name="rcost"]')?.value || '';
          const desc = form.querySelector('[name="rdesc"]')?.value || '';
          const res = Accounts.updateAdminReward(app.registry, rid, { name, cost, icon: editRewardIcon, desc });
          if (!res.ok) { errorMsg = res.error; render(); return; }
          editRewardId = null;
          errorMsg = '';
          showToast(`상품 "${res.reward.name}" (${res.reward.cost}코인)으로 수정되었습니다!`, 'success');
          render();
        });
      });

      backdrop.querySelectorAll('[data-del-reward]').forEach((b) => {
        b.addEventListener('click', () => {
          const rid = b.getAttribute('data-del-reward');
          const res = Accounts.removeAdminReward(app.registry, rid);
          if (!res.ok) { errorMsg = res.error; render(); return; }
          if (editRewardId === rid) editRewardId = null;
          showToast('상품을 삭제했습니다.', 'info');
          render();
        });
      });

      backdrop.querySelectorAll('[data-toggle-fulfill]').forEach((b) => {
        b.addEventListener('click', () => {
          const res = Accounts.toggleRedemptionFulfilled(app.registry, b.getAttribute('data-toggle-fulfill'));
          if (!res.ok) { errorMsg = res.error; render(); return; }
          app.updateHud();
          render();
        });
      });

      backdrop.querySelector('#btn-adm-add-user')?.addEventListener('click', () => {
        close();
        app.openAccountModal('register');
      });

      backdrop.querySelectorAll('[data-adm-reset-pw]').forEach((b) => {
        b.addEventListener('click', () => {
          const sid = b.getAttribute('data-adm-reset-pw');
          resetTargetId = resetTargetId === sid ? null : sid;
          errorMsg = '';
          render();
        });
      });

      backdrop.querySelectorAll('[data-adm-cancel-reset]').forEach((b) => {
        b.addEventListener('click', () => {
          resetTargetId = null;
          render();
        });
      });

      backdrop.querySelectorAll('[data-adm-reset-form]').forEach((form) => {
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const sid = form.getAttribute('data-adm-reset-form');
          const newPw = form.querySelector('input')?.value || '';
          const res = Accounts.resetStudentPasswordByAdmin(app.registry, sid, '', newPw, null, { adminAlreadyAuthenticated: true });
          if (!res.ok) { errorMsg = res.error; render(); return; }
          resetTargetId = null;
          errorMsg = '';
          showToast(`${res.student.name} 학생의 비밀번호를 재설정했습니다!`, 'success');
          render();
        });
      });

      backdrop.querySelectorAll('[data-adm-del-user]').forEach((b) => {
        b.addEventListener('click', () => {
          const sid = b.getAttribute('data-adm-del-user');
          const st = app.registry.students.find((x) => x.id === sid);
          if (!st) return;
          if (!window.confirm(`"${st.name}" 사용자 계정과 해당 학습 기록을 정말 삭제할까요?`)) return;
          const wasActive = sid === app.registry.activeStudentId;
          const res = Accounts.deleteStudentAccount(app.registry, sid);
          if (!res.ok) { errorMsg = res.error; render(); return; }
          showToast(`"${res.deleted.name}" 계정을 삭제했습니다.`, 'info');
          if (wasActive) {
            app.state = Accounts.loadStudentState(res.nextActiveId);
            app.ensureDaily();
            app.updateHud();
            app.navigate('dashboard', { forceLeaveGuided: true });
          } else {
            app.updateHud();
          }
          render();
        });
      });

      backdrop.querySelector('#btn-adm-cloud-test')?.addEventListener('click', async () => {
        if (!app.cloudSync) return;
        const databaseURL = backdrop.querySelector('#adm-cloud-url')?.value || '';
        const workspaceKey = backdrop.querySelector('#adm-cloud-ws')?.value || 'dongyun-junho-main';
        const apiKey = backdrop.querySelector('#adm-cloud-apikey')?.value || '';
        showToast('🔌 Firebase 연결을 테스트하는 중...', 'info');
        const res = await app.cloudSync.testConnection({ databaseURL, workspaceKey, apiKey });
        if (!res.ok) {
          errorMsg = res.error;
          render();
          return;
        }
        errorMsg = '';
        showToast('✅ Firebase 연결 성공! [저장하고 지금 전체 동기화]를 눌러 시작하세요.', 'success');
        render();
      });

      backdrop.querySelector('#form-adm-cloud-cfg')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        if (!app.cloudSync) return;
        const databaseURL = backdrop.querySelector('#adm-cloud-url')?.value || '';
        const workspaceKey = backdrop.querySelector('#adm-cloud-ws')?.value || 'dongyun-junho-main';
        const apiKey = backdrop.querySelector('#adm-cloud-apikey')?.value || '';
        const saveRes = app.cloudSync.updateConfig({ enabled: Boolean(databaseURL.trim()), databaseURL, workspaceKey, apiKey });
        if (!saveRes.ok) { errorMsg = saveRes.error; render(); return; }
        if (app.cloudSync.isEnabled()) {
          app.cloudSync.pendingRegistry = true;
          for (const st of app.registry.students || []) app.cloudSync.pendingStudentIds.add(st.id);
          await app.cloudSync.flushPendingPushes();
          await app.cloudSync.pullAll({ timeoutMs: 5000 });
          app.cloudSync.startAutoSync();
          showToast('☁️ Firebase 자동 동기화가 활성화되고 전체 데이터를 동기화했습니다!', 'success');
        } else {
          app.cloudSync.stopAutoSync();
          showToast('클라우드 동기화를 비활성화했습니다.', 'info');
        }
        errorMsg = '';
        app.updateHud();
        render();
      });

      backdrop.querySelector('#btn-adm-cloud-sync-now')?.addEventListener('click', async () => {
        if (!app.cloudSync || !app.cloudSync.isEnabled()) return;
        showToast('🔄 클라우드와 양방향 동기화 중...', 'info');
        app.cloudSync.pendingRegistry = true;
        if (app.registry.activeStudentId) app.cloudSync.pendingStudentIds.add(app.registry.activeStudentId);
        await app.cloudSync.flushPendingPushes();
        const res = await app.cloudSync.pullAll({ timeoutMs: 5000 });
        if (res && res.ok) {
          showToast('✅ PC·스마트폰 최신 데이터로 동기화 완료!', 'success');
          app.updateHud();
        } else {
          errorMsg = (res && res.error) || '동기화에 실패했습니다.';
        }
        render();
      });

      backdrop.querySelector('#form-admin-pin-change')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const curP = backdrop.querySelector('#adm-cur-pin')?.value || '';
        const newP = backdrop.querySelector('#adm-new-pin')?.value || '';
        const res = Accounts.changeAdminPin(app.registry, curP, newP);
        if (!res.ok) { errorMsg = res.error; render(); return; }
        showToast('관리자 비밀번호가 변경되었습니다.', 'success');
        errorMsg = '';
        render();
      });
    };

    render();
  }

  class LeaderboardController {
    constructor(app) {
      this.app = app;
      this.sortBy = 'xp';
    }

    render(container) {
      this.container = container;
      const { escHtml } = root.WordRecall.UI;
      const Accounts = root.WordRecall.Accounts;
      const ST = root.WordRecall.StudyTimer;

      this.app.save();
      const rows = Accounts.buildLeaderboard(this.app.registry, this.sortBy);
      const myRow = rows.find((r) => r.isCurrent) || rows[0];
      const aboveRow = myRow && myRow.rank > 1 ? rows[myRow.rank - 2] : null;

      let rivalCallout = '';
      if (rows.length === 0) {
        rivalCallout = `아직 등록된 학생이 없습니다. <strong>[+ 새 학생 등록]</strong> 버튼을 눌러 첫 사용자를 등록하거나 PC 전체 백업 파일을 불러오세요!`;
      } else if (rows.length <= 1) {
        rivalCallout = `현재 등록된 학생이 1명입니다. 형제·친구 이름을 추가하면 같은 기기에서 서로 기록을 겨루며 게임처럼 공부할 수 있어요!`;
      } else if (myRow.rank === 1) {
        rivalCallout = `🥇 현재 <strong>1위</strong>를 달리고 있어요! 2위 <b>${escHtml(rows[1].name)}</b>님과 격차를 계속 지켜내세요!`;
      } else if (aboveRow) {
        if (this.sortBy === 'xp') {
          rivalCallout = `현재 <strong>${myRow.rank}위</strong>! 바로 위 <b>${escHtml(aboveRow.name)}</b>님(${aboveRow.rank}위)까지 <strong>${Math.max(1, aboveRow.xp - myRow.xp)} XP</strong> 남았어요!`;
        } else if (this.sortBy === 'activeTime') {
          rivalCallout = `현재 <strong>${myRow.rank}위</strong>! <b>${escHtml(aboveRow.name)}</b>님까지 순수 공부 시간 <strong>${ST.formatDurationKo(Math.max(1, aboveRow.todayActiveSeconds - myRow.todayActiveSeconds))}</strong> 남았어요!`;
        } else if (this.sortBy === 'studied') {
          rivalCallout = `현재 <strong>${myRow.rank}위</strong>! <b>${escHtml(aboveRow.name)}</b>님까지 <strong>${Math.max(1, aboveRow.studiedWords - myRow.studiedWords)}단어</strong> 남았어요!`;
        } else {
          rivalCallout = `현재 <strong>${myRow.rank}위</strong>! <b>${escHtml(aboveRow.name)}</b>님의 연속 출석(${aboveRow.streak}일)에 도전해 보세요!`;
        }
      }

      const medalFor = (rank) => (rank === 1 ? '🥇' : (rank === 2 ? '🥈' : (rank === 3 ? '🥉' : `#${rank}`)));

      container.innerHTML = `
        <div class="page-header">
          <div>
            <h1>🏆 전체 학생 경쟁 현황판</h1>
            <p class="page-sub">각 학생의 <strong>연속 출석</strong> 칸을 누르면 어떤 날짜에 몇 시간 몇 분 공부했는지 달력으로 자세히 볼 수 있습니다.</p>
          </div>
          <div class="inline-actions">
            <button type="button" class="btn btn-primary btn-sm" id="btn-lb-add-student">+ 새 학생 등록</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-lb-switch-student">🔄 학생 전환 · 비번</button>
            <button type="button" class="btn btn-warn-soft btn-sm" data-open-admin-rewards="1" ${this.app.isAdminMode() ? '' : 'disabled title="학생 계정 로그인 중에는 비활성화됩니다 (관리자 로그인 필요)"'}>🎁 관리자 상품</button>
          </div>
        </div>

        <div class="rival-banner">
          <span>${rivalCallout}</span>
        </div>

        <div class="panel-card lb-panel">
          <div class="panel-head-row">
            <div class="pill-selector">
              <button type="button" class="pill-btn ${this.sortBy === 'xp' ? 'active' : ''}" data-lb-sort="xp">⭐ 총 XP 랭킹</button>
              <button type="button" class="pill-btn ${this.sortBy === 'activeTime' ? 'active' : ''}" data-lb-sort="activeTime">⏱️ 오늘 순수 공부 시간</button>
              <button type="button" class="pill-btn ${this.sortBy === 'studied' ? 'active' : ''}" data-lb-sort="studied">📚 익힌 단어 수</button>
              <button type="button" class="pill-btn ${this.sortBy === 'streak' ? 'active' : ''}" data-lb-sort="streak">🔥 연속 출석</button>
            </div>
            <span class="lb-count">등록 학생 총 ${rows.length}명</span>
          </div>

          <div class="lb-list">
            ${rows.map((r) => `
              <div class="lb-row ${r.isCurrent ? 'is-me' : ''}">
                <div class="lb-rank">${medalFor(r.rank)}</div>
                <div class="lb-student">
                  <span class="lb-avatar">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(r.avatar, 44) : escHtml(r.avatar)}</span>
                  <div>
                    <div class="lb-name-line">
                      <strong>${escHtml(r.name)}</strong>
                      ${r.isCurrent ? '<span class="me-tag">접속 중</span>' : ''}
                      <span class="school-pill pill-${r.schoolLevel}">${escHtml(r.schoolLabel)}</span>
                      <span class="lb-level">Lv.${r.level}</span>
                    </div>
                    <div class="lb-sub">${escHtml(r.gradeLabel)} · 배지 ${r.badgesCount}개 · 🪙 ${r.coins} 코인</div>
                  </div>
                </div>

                <div class="lb-metrics">
                  <div class="lbm-cell">
                    <span>총 XP</span>
                    <strong class="tabular">${r.xp.toLocaleString()}</strong>
                  </div>
                  <div class="lbm-cell">
                    <span>익힌 단어</span>
                    <strong class="tabular">${r.studiedWords}개 <small>(장기 ${r.solidWords})</small></strong>
                  </div>
                  <div class="lbm-cell">
                    <span>정답률</span>
                    <strong class="tabular">${r.accuracy}%</strong>
                  </div>
                  <div class="lbm-cell lbm-time">
                    <span>오늘 순수 / 전체</span>
                    <strong class="tabular">${ST.formatDuration(r.todayActiveSeconds)} <small>/ ${ST.formatDuration(r.todayScreenSeconds)} (${r.todayFocusPct}%)</small></strong>
                  </div>
                  <button type="button" class="lbm-cell lbm-streak-btn" data-open-attendance="${escHtml(r.studentId)}" title="클릭해서 날짜별 출석·공부 시간 확인">
                    <span>연속 출석 🔍</span>
                    <strong class="tabular">🔥 ${r.streak}일</strong>
                    <small>날짜·시간 보기</small>
                  </button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>

        ${renderAdminRewardsShowcaseHtml(this.app)}
        ${renderCurriculumRoadmapHtml(this.app.state, this.app.getCurrentStudent())}
      `;

      container.querySelectorAll('[data-lb-sort]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.sortBy = btn.getAttribute('data-lb-sort');
          this.render(container);
        });
      });

      container.querySelectorAll('[data-open-attendance]').forEach((btn) => {
        btn.addEventListener('click', () => {
          openAttendanceModal(this.app, btn.getAttribute('data-open-attendance'));
        });
      });

      container.querySelector('#btn-lb-add-student')?.addEventListener('click', () => {
        this.app.openAccountModal('register');
      });
      container.querySelector('#btn-lb-switch-student')?.addEventListener('click', () => {
        this.app.openAccountModal('switch');
      });

      bindRoadmapAndRewardsEvents(container, this.app, () => this.render(container));
    }
  }

  /**
   * Account Switch / Register / Password & School Level Modal
   */
  function openAccountModal(app, initialTab) {
    const existing = document.getElementById('account-modal-backdrop');
    if (existing) existing.remove();

    const { escHtml, showToast } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;

    const hasStudents = app.registry.students.length > 0;
    let activeTab = initialTab || (hasStudents ? 'switch' : 'register'); // 'switch' | 'register' | 'recover' | 'password' | 'admin_login'
    if (!hasStudents && (activeTab === 'switch' || activeTab === 'password' || activeTab === 'recover')) {
      activeTab = 'register';
    }
    let selectedStudentId = app.registry.activeStudentId;
    let recoverStudentId = app.registry.activeStudentId;
    let recoverMethod = 'question'; // 'question' | 'admin'
    let chosenAvatar = Accounts.AVATARS[app.registry.students.length % Accounts.AVATARS.length];
    let chosenRegLevel = 'high';
    let errorMsg = '';

    const backdrop = document.createElement('div');
    backdrop.id = 'account-modal-backdrop';
    backdrop.className = 'modal-backdrop';
    document.body.appendChild(backdrop);

    const close = () => backdrop.remove();

    const renderModal = () => {
      const currentStudent = app.getCurrentStudent();
      const selectedStudent = app.registry.students.find((s) => s.id === selectedStudentId) || app.registry.students[0];
      const recoverStudent = app.registry.students.find((s) => s.id === recoverStudentId) || app.registry.students[0];
      const recQuestions = Accounts.RECOVERY_QUESTIONS || ['가장 좋아하는 음식은?'];

      backdrop.innerHTML = `
        <div class="account-modal" role="dialog" aria-modal="true" aria-label="사용자 계정 관리">
          <div class="am-header">
            <h3>👤 사용자 로그인 · 등록 · 비번 찾기</h3>
            <div class="inline-actions">
              <button type="button" class="btn btn-danger-soft btn-xs" id="btn-am-logout-lock">🚪 로그아웃</button>
              <button type="button" class="icon-btn" id="btn-am-close" aria-label="닫기">✕</button>
            </div>
          </div>

          <div class="tab-bar am-tabs">
            <button type="button" class="tab-btn ${activeTab === 'switch' ? 'active' : ''}" data-am-tab="switch">🔑 로그인 (${app.registry.students.length})</button>
            <button type="button" class="tab-btn ${activeTab === 'register' ? 'active' : ''}" data-am-tab="register">➕ 사용자 등록</button>
            <button type="button" class="tab-btn ${activeTab === 'recover' ? 'active' : ''}" data-am-tab="recover">🔎 비번 찾기</button>
            <button type="button" class="tab-btn ${activeTab === 'password' ? 'active' : ''}" data-am-tab="password">⚙️ 내 정보·비번</button>
            <button type="button" class="tab-btn ${activeTab === 'admin_login' ? 'active' : ''}" data-am-tab="admin_login">🛡️ 관리자 로그인</button>
          </div>

          ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}

          <div class="am-body">
            ${activeTab === 'switch' ? (app.registry.students.length === 0 ? `
              <div class="am-form">
                <div class="am-info-note">아직 이 기기에 등록된 사용자가 없습니다.<br/><strong>[➕ 사용자 등록]</strong> 탭에서 본인의 이름과 비밀번호로 등록해 시작해 주세요!</div>
                <button type="button" class="btn btn-primary btn-lg full-width" data-am-tab="register">➕ 새 사용자 등록하러 가기</button>
              </div>
            ` : `
              <form id="form-switch-student" class="am-form">
                <label class="form-label">로그인할 사용자를 선택하세요</label>
                <div class="student-pick-grid">
                  ${app.registry.students.map((st) => {
                    const lv = Accounts.SCHOOL_LEVELS[st.schoolLevel] || Accounts.SCHOOL_LEVELS.high;
                    return `
                      <button type="button" class="student-pick-card ${st.id === selectedStudentId ? 'selected' : ''}" data-pick-student="${escHtml(st.id)}">
                        <span class="sp-avatar">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(st.avatar || '🦊', 38) : escHtml(st.avatar || '🦊')}</span>
                        <div>
                          <strong>${escHtml(st.name)} <small class="sp-lv">${escHtml(lv.shortLabel)}</small></strong>
                          <span>${st.id === app.registry.activeStudentId ? '현재 로그인 중' : (st.passwordConfigured ? '비밀번호 보호' : '비밀번호 미설정')}</span>
                        </div>
                      </button>
                    `;
                  }).join('')}
                </div>

                ${selectedStudent && selectedStudent.id !== app.registry.activeStudentId ? `
                  <div class="form-group">
                    <label class="form-label" for="switch-pw-input"><strong>${escHtml(selectedStudent.name)}</strong> 사용자의 ${selectedStudent.passwordConfigured ? '비밀번호' : '새 비밀번호 설정 (4자 이상)'}</label>
                    <input type="password" id="switch-pw-input" class="text-input full-width" placeholder="${selectedStudent.passwordConfigured ? '비밀번호 입력' : '4자 이상 새 비밀번호 설정'}" minlength="4" required autocomplete="current-password" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg full-width">로그인하기</button>
                  <button type="button" class="btn btn-ghost btn-sm" id="btn-go-recover-from-switch">비밀번호를 잊으셨나요? 🔎 비번 찾기 →</button>
                ` : `
                  <div class="am-info-note">현재 <strong>${escHtml(currentStudent.name)}</strong> 사용자로 로그인 중입니다. 사용이 끝나면 <strong>[🚪 로그아웃]</strong> 버튼을 눌러 안전하게 잠글 수 있어요.</div>
                `}
              </form>
            `) : ''}

            ${activeTab === 'register' ? `
              <form id="form-register-student" class="am-form">
                <div class="form-group">
                  <label class="form-label">본인의 학년 수준 선택 *</label>
                  <div class="grade-choice-grid">
                    ${Object.values(Accounts.SCHOOL_LEVELS).map((lv) => `
                      <button type="button" class="grade-choice-btn ${chosenRegLevel === lv.id ? 'active' : ''}" data-reg-level="${lv.id}">
                        <strong>${escHtml(lv.label)}</strong>
                        <span>목표 ${lv.recommendedGoal.toLocaleString()}단어</span>
                      </button>
                    `).join('')}
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label">캐릭터 아바타 선택</label>
                  <div class="avatar-picker">
                    ${Accounts.AVATARS.map((av) => `
                      <button type="button" class="avatar-opt ${chosenAvatar === av ? 'active' : ''}" data-pick-avatar="${av}" title="${av}">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(av, 42) : av}</button>
                    `).join('')}
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-name">사용자 이름 *</label>
                  <input type="text" id="reg-name" class="text-input full-width" placeholder="예: 동윤, 준호" maxlength="20" required />
                </div>
                <div class="two-col-mini">
                  <div class="form-group">
                    <label class="form-label" for="reg-pw">비밀번호 (4자 이상) *</label>
                    <input type="password" id="reg-pw" class="text-input full-width" placeholder="4자 이상" minlength="4" required autocomplete="new-password" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="reg-pw2">비밀번호 확인 *</label>
                    <input type="password" id="reg-pw2" class="text-input full-width" placeholder="다시 입력" minlength="4" required autocomplete="new-password" />
                  </div>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-rec-q">🔎 비밀번호 찾기 본인 확인 질문 (권장)</label>
                  <select id="reg-rec-q" class="select-input full-width">
                    ${recQuestions.map((q) => `<option value="${escHtml(q)}">${escHtml(q)}</option>`).join('')}
                  </select>
                </div>
                <div class="form-group">
                  <label class="form-label" for="reg-rec-a">본인 확인 답변 (비번 분실 시 재설정용)</label>
                  <input type="text" id="reg-rec-a" class="text-input full-width" placeholder="예: 피자, 파란색, 서울 (비워둬도 등록 가능)" maxlength="40" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg full-width">사용자 등록하고 바로 시작하기</button>
              </form>
            ` : ''}

            ${activeTab === 'recover' ? (app.registry.students.length === 0 ? `
              <div class="am-form">
                <div class="am-info-note">등록된 사용자가 아직 없습니다. 먼저 <strong>[➕ 사용자 등록]</strong> 탭에서 계정을 만들어 주세요.</div>
              </div>
            ` : `
              <div class="am-form">
                <label class="form-label">비밀번호를 찾을 사용자를 선택하세요</label>
                <div class="student-pick-grid">
                  ${app.registry.students.map((st) => `
                    <button type="button" class="student-pick-card ${st.id === recoverStudentId ? 'selected' : ''}" data-recover-pick="${escHtml(st.id)}">
                      <span class="sp-avatar">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(st.avatar || '🦊', 34) : escHtml(st.avatar || '🦊')}</span>
                      <div>
                        <strong>${escHtml(st.name)}</strong>
                        <span>${st.recoveryQuestion ? '질문 등록됨' : '관리자 인증 필요'}</span>
                      </div>
                    </button>
                  `).join('')}
                </div>

                <div class="segmented-mini" style="align-self:flex-start;">
                  <button type="button" class="seg-btn ${recoverMethod === 'question' ? 'active' : ''}" data-rec-method="question">① 본인 확인 질문으로 찾기</button>
                  <button type="button" class="seg-btn ${recoverMethod === 'admin' ? 'active' : ''}" data-rec-method="admin">② 관리자 비번으로 재설정</button>
                </div>

                ${recoverMethod === 'question' ? (recoverStudent && recoverStudent.recoveryQuestion ? `
                  <form id="form-recover-by-question" class="am-form">
                    <div class="am-info-note">질문: <strong>${escHtml(recoverStudent.recoveryQuestion)}</strong></div>
                    <div class="form-group">
                      <label class="form-label" for="rec-answer-input">질문 답변 입력</label>
                      <input type="text" id="rec-answer-input" class="text-input full-width" placeholder="등록했던 답변을 입력하세요" required />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="rec-new-pw1">새 비밀번호 (4자 이상)</label>
                      <input type="password" id="rec-new-pw1" class="text-input full-width" minlength="4" required autocomplete="new-password" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="rec-new-pw2">새 비밀번호 확인</label>
                      <input type="password" id="rec-new-pw2" class="text-input full-width" minlength="4" required autocomplete="new-password" />
                    </div>
                    <button type="submit" class="btn btn-primary btn-lg full-width">본인 확인 후 새 비밀번호 설정</button>
                  </form>
                ` : `
                  <div class="am-info-note"><strong>${escHtml(recoverStudent ? recoverStudent.name : '')}</strong> 계정은 아직 비밀번호 찾기 질문이 등록되지 않았습니다.<br/>위의 <strong>[② 관리자 비번으로 재설정]</strong>을 선택해 부모님(관리자) 비밀번호로 바로 재설정할 수 있어요!</div>
                `) : `
                  <form id="form-recover-by-admin" class="am-form">
                    <div class="form-group">
                      <label class="form-label" for="rec-admin-pin">관리자(부모님) 비밀번호</label>
                      <input type="password" id="rec-admin-pin" class="text-input full-width" placeholder="관리자 비밀번호 입력" required autocomplete="current-password" />
                    </div>
                    <div class="form-group">
                      <label class="form-label" for="rec-adm-new-pw"><strong>${escHtml(recoverStudent ? recoverStudent.name : '')}</strong>의 새 비밀번호 (4자 이상)</label>
                      <input type="password" id="rec-adm-new-pw" class="text-input full-width" minlength="4" required autocomplete="new-password" />
                    </div>
                    <button type="submit" class="btn btn-primary btn-lg full-width">관리자 인증으로 비밀번호 재설정</button>
                  </form>
                `}
              </div>
            `) : ''}

            ${activeTab === 'password' ? (app.registry.students.length === 0 || currentStudent.isUnregistered ? `
              <div class="am-form">
                <div class="am-info-note">먼저 <strong>[➕ 사용자 등록]</strong> 탭에서 사용자를 등록한 뒤 내 정보와 비밀번호를 변경할 수 있습니다.</div>
              </div>
            ` : `
              <div class="am-form am-divider">
                <label class="form-label">현재 사용자의 학년 수준 변경</label>
                <div class="grade-choice-grid">
                  ${Object.values(Accounts.SCHOOL_LEVELS).map((lv) => `
                    <button type="button" class="grade-choice-btn ${(currentStudent.schoolLevel || 'high') === lv.id ? 'active' : ''}" data-edit-level="${lv.id}">
                      <strong>${escHtml(lv.label)}</strong>
                      <span>목표 ${lv.recommendedGoal.toLocaleString()}단어</span>
                    </button>
                  `).join('')}
                </div>
              </div>

              <form id="form-change-meta" class="am-form am-divider">
                <div class="form-group">
                  <label class="form-label" for="edit-name">현재 사용자 이름 변경</label>
                  <div class="inline-form-row">
                    <input type="text" id="edit-name" class="text-input" value="${escHtml(currentStudent.name)}" maxlength="20" required />
                    <button type="submit" class="btn btn-secondary btn-sm">이름 저장</button>
                  </div>
                </div>
              </form>

              <form id="form-change-pw" class="am-form am-divider">
                ${currentStudent.passwordConfigured ? `
                  <div class="form-group">
                    <label class="form-label" for="cur-pw">현재 비밀번호</label>
                    <input type="password" id="cur-pw" class="text-input full-width" placeholder="현재 비밀번호 입력" required autocomplete="current-password" />
                  </div>
                ` : `
                  <div class="am-info-note">아직 이 사용자의 비밀번호가 설정되지 않았습니다. 아래에서 본인만의 4자 이상 비밀번호를 설정해 주세요.</div>
                `}
                <div class="form-group">
                  <label class="form-label" for="new-pw">새 비밀번호 (4자 이상)</label>
                  <input type="password" id="new-pw" class="text-input full-width" placeholder="새 비밀번호 4자 이상" minlength="4" required autocomplete="new-password" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="new-pw2">새 비밀번호 확인</label>
                  <input type="password" id="new-pw2" class="text-input full-width" placeholder="새 비밀번호 다시 입력" minlength="4" required autocomplete="new-password" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg full-width">${currentStudent.passwordConfigured ? '비밀번호 변경하기' : '비밀번호 설정하기'}</button>
              </form>

              <form id="form-set-recovery-q" class="am-form">
                <label class="form-label">🔎 비밀번호 찾기 질문 설정 ${currentStudent.recoveryQuestion ? '(현재 등록됨)' : '(미등록)'}</label>
                <select id="edit-rec-q" class="select-input full-width">
                  ${recQuestions.map((q) => `<option value="${escHtml(q)}" ${currentStudent.recoveryQuestion === q ? 'selected' : ''}>${escHtml(q)}</option>`).join('')}
                </select>
                <div class="inline-form-row">
                  <input type="text" id="edit-rec-a" class="text-input" placeholder="새 답변 입력" maxlength="40" required />
                  <button type="submit" class="btn btn-secondary btn-sm">질문 저장</button>
                </div>
              </form>
            `) : ''}

            ${activeTab === 'admin_login' ? `
              ${app.isAdminMode() ? `
                <div class="am-form">
                  <div class="am-info-note">🛡️ 현재 전용 관리자 계정 <strong>admin</strong>으로 로그인 중입니다. 학생 계정과 분리되어 관리 기능만 사용할 수 있습니다.</div>
                  <div class="inline-actions">
                    <button type="button" class="btn btn-primary btn-lg" id="btn-am-open-admin-center">🛡️ 관리자 센터 열기</button>
                    <button type="button" class="btn btn-secondary btn-lg" id="btn-am-lock-admin-mode">🔒 관리자 로그아웃(학생 전환)</button>
                  </div>
                </div>
              ` : (Accounts.needsAdminPinSetup(app.registry) ? `
                <form id="form-am-admin-setup" class="am-form">
                  <div class="am-info-note">학생 계정(<strong>${escHtml(currentStudent.name)}</strong>)과 분리된 <strong>전용 관리자 아이디 <code>admin</code></strong>의 최초 비밀번호(4자 이상)를 설정해 주세요.</div>
                  <div class="form-group">
                    <label class="form-label" for="am-adm-setup-id">관리자 아이디 (고정)</label>
                    <input type="text" id="am-adm-setup-id" class="text-input full-width" value="${escHtml((app.registry.admin && app.registry.admin.username) || 'admin')}" readonly />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="am-adm-setup-pin1">새 관리자 비밀번호 (4자 이상)</label>
                    <input type="password" id="am-adm-setup-pin1" class="text-input full-width" minlength="4" required autocomplete="new-password" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="am-adm-setup-pin2">새 관리자 비밀번호 확인</label>
                    <input type="password" id="am-adm-setup-pin2" class="text-input full-width" minlength="4" required autocomplete="new-password" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg full-width">🛡️ admin 계정 비밀번호 설정 후 로그인</button>
                </form>
              ` : `
                <form id="form-am-admin-login" class="am-form">
                  <div class="am-info-note">학생 계정(<strong>${escHtml(currentStudent.name)}</strong>)은 학생 전용입니다. 관리자 기능을 사용하려면 전용 관리자 아이디 <strong><code>admin</code></strong>과 비밀번호로 로그인하세요.</div>
                  <div class="form-group">
                    <label class="form-label" for="am-adm-id">관리자 아이디</label>
                    <input type="text" id="am-adm-id" class="text-input full-width" value="${escHtml((app.registry.admin && app.registry.admin.username) || 'admin')}" placeholder="admin" required autocomplete="username" />
                  </div>
                  <div class="form-group">
                    <label class="form-label" for="am-adm-pin">관리자 비밀번호</label>
                    <input type="password" id="am-adm-pin" class="text-input full-width" placeholder="관리자 비밀번호 입력" required autocomplete="current-password" />
                  </div>
                  <button type="submit" class="btn btn-primary btn-lg full-width">🛡️ admin 관리자로 로그인하기</button>
                </form>
              `)}
            ` : ''}
          </div>
        </div>
      `;

      backdrop.querySelector('#btn-am-close')?.addEventListener('click', close);
      backdrop.querySelector('#btn-am-logout-lock')?.addEventListener('click', () => {
        close();
        app.lockSession();
      });
      backdrop.addEventListener('click', (e) => { if (e.target === backdrop) close(); });

      backdrop.querySelectorAll('[data-am-tab]').forEach((btn) => {
        btn.addEventListener('click', () => { activeTab = btn.getAttribute('data-am-tab'); errorMsg = ''; renderModal(); });
      });

      backdrop.querySelectorAll('[data-pick-student]').forEach((btn) => {
        btn.addEventListener('click', () => {
          selectedStudentId = btn.getAttribute('data-pick-student');
          errorMsg = '';
          renderModal();
          setTimeout(() => backdrop.querySelector('#switch-pw-input')?.focus(), 20);
        });
      });

      backdrop.querySelectorAll('[data-pick-avatar]').forEach((btn) => {
        btn.addEventListener('click', () => { chosenAvatar = btn.getAttribute('data-pick-avatar'); renderModal(); });
      });

      backdrop.querySelectorAll('[data-reg-level]').forEach((btn) => {
        btn.addEventListener('click', () => { chosenRegLevel = btn.getAttribute('data-reg-level'); renderModal(); });
      });

      backdrop.querySelectorAll('[data-edit-level]').forEach((btn) => {
        btn.addEventListener('click', () => {
          app.setSchoolLevel(btn.getAttribute('data-edit-level'));
          renderModal();
        });
      });

      backdrop.querySelector('#form-switch-student')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pw = backdrop.querySelector('#switch-pw-input')?.value || '';
        const res = app.switchStudent(selectedStudentId, pw);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast(`${res.student.name} 학생으로 전환했습니다!`, 'success');
        close();
      });

      backdrop.querySelector('#btn-go-recover-from-switch')?.addEventListener('click', () => {
        recoverStudentId = selectedStudentId;
        activeTab = 'recover';
        errorMsg = '';
        renderModal();
      });

      backdrop.querySelectorAll('[data-recover-pick]').forEach((btn) => {
        btn.addEventListener('click', () => {
          recoverStudentId = btn.getAttribute('data-recover-pick');
          errorMsg = '';
          renderModal();
        });
      });

      backdrop.querySelectorAll('[data-rec-method]').forEach((btn) => {
        btn.addEventListener('click', () => {
          recoverMethod = btn.getAttribute('data-rec-method');
          errorMsg = '';
          renderModal();
        });
      });

      backdrop.querySelector('#form-recover-by-question')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const ans = backdrop.querySelector('#rec-answer-input')?.value || '';
        const np1 = backdrop.querySelector('#rec-new-pw1')?.value || '';
        const np2 = backdrop.querySelector('#rec-new-pw2')?.value || '';
        if (np1 !== np2) { errorMsg = '새 비밀번호 확인이 일치하지 않습니다.'; renderModal(); return; }
        const res = Accounts.resetStudentPasswordByRecovery(app.registry, recoverStudentId, ans, np1);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast(`${res.student.name} 사용자의 비밀번호가 재설정되었습니다! 새 비밀번호로 로그인해 주세요.`, 'success');
        selectedStudentId = recoverStudentId;
        activeTab = 'switch';
        errorMsg = '';
        renderModal();
      });

      backdrop.querySelector('#form-recover-by-admin')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pin = backdrop.querySelector('#rec-admin-pin')?.value || '';
        const np = backdrop.querySelector('#rec-adm-new-pw')?.value || '';
        const res = Accounts.resetStudentPasswordByAdmin(app.registry, recoverStudentId, pin, np);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast(`${res.student.name} 사용자의 비밀번호가 재설정되었습니다!`, 'success');
        selectedStudentId = recoverStudentId;
        activeTab = 'switch';
        errorMsg = '';
        renderModal();
      });

      backdrop.querySelector('#form-register-student')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = backdrop.querySelector('#reg-name')?.value || '';
        const pw = backdrop.querySelector('#reg-pw')?.value || '';
        const pw2 = backdrop.querySelector('#reg-pw2')?.value || '';
        const recoveryQuestion = backdrop.querySelector('#reg-rec-q')?.value || '';
        const recoveryAnswer = backdrop.querySelector('#reg-rec-a')?.value || '';
        if (pw !== pw2) { errorMsg = '비밀번호 확인이 일치하지 않습니다.'; renderModal(); return; }
        const res = app.registerNewStudent({ name, password: pw, avatar: chosenAvatar, schoolLevel: chosenRegLevel, recoveryQuestion, recoveryAnswer });
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast(`${res.student.name} 사용자가 등록되었습니다!`, 'success');
        close();
      });

      backdrop.querySelector('#form-set-recovery-q')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = backdrop.querySelector('#edit-rec-q')?.value || '';
        const a = backdrop.querySelector('#edit-rec-a')?.value || '';
        const res = Accounts.updateRecoveryQuestion(app.registry, app.registry.activeStudentId, q, a);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast('비밀번호 찾기 본인 확인 질문이 저장되었습니다!', 'success');
        errorMsg = '';
        renderModal();
      });

      backdrop.querySelector('#form-change-meta')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = backdrop.querySelector('#edit-name')?.value || '';
        const res = Accounts.updateStudentProfileMeta(app.registry, app.registry.activeStudentId, { name });
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        app.updateHud();
        showToast(`학생 이름을 "${res.student.name}"(으)로 변경했습니다.`, 'success');
        if (app.currentView === 'leaderboard') app.navigate('leaderboard');
        renderModal();
      });

      backdrop.querySelector('#form-change-pw')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const curPw = backdrop.querySelector('#cur-pw')?.value || '';
        const newPw = backdrop.querySelector('#new-pw')?.value || '';
        const newPw2 = backdrop.querySelector('#new-pw2')?.value || '';
        if (newPw !== newPw2) { errorMsg = '새 비밀번호 확인이 일치하지 않습니다.'; renderModal(); return; }
        const res = Accounts.changeStudentPassword(app.registry, app.registry.activeStudentId, curPw, newPw);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        showToast('비밀번호를 안전하게 변경했습니다!', 'success');
        close();
      });

      backdrop.querySelector('#btn-am-open-admin-center')?.addEventListener('click', () => {
        close();
        openAdminRewardsModal(app, () => {
          app.updateHud();
        }, 'users');
      });

      backdrop.querySelector('#btn-am-lock-admin-mode')?.addEventListener('click', () => {
        lockAdminSession();
        if (typeof app.setAdminMode === 'function') app.setAdminMode(false);
        showToast('관리자 모드를 잠갔습니다.', 'info');
        renderModal();
      });

      backdrop.querySelector('#form-am-admin-setup')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const p1 = backdrop.querySelector('#am-adm-setup-pin1')?.value || '';
        const p2 = backdrop.querySelector('#am-adm-setup-pin2')?.value || '';
        const res = Accounts.setupInitialAdminPin(app.registry, p1, p2);
        if (!res.ok) { errorMsg = res.error; renderModal(); return; }
        adminSessionUnlocked = true;
        if (typeof app.setAdminMode === 'function') app.setAdminMode(true);
        showToast('관리자 모드로 로그인했습니다!', 'success');
        close();
        const startTab = Accounts.getUnreadAdminMessagesCount(app.registry) > 0 ? 'redemptions' : 'users';
        openAdminRewardsModal(app, () => app.updateHud(), startTab);
      });

      backdrop.querySelector('#form-am-admin-login')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = backdrop.querySelector('#am-adm-id')?.value || 'admin';
        const pin = backdrop.querySelector('#am-adm-pin')?.value || '';
        const auth = Accounts.verifyAdminCredentials(app.registry, uid, pin);
        if (!auth.ok) {
          errorMsg = auth.error;
          renderModal();
          return;
        }
        adminSessionUnlocked = true;
        if (typeof app.setAdminMode === 'function') app.setAdminMode(true);
        showToast(`🛡️ 관리자(${auth.username}) 계정으로 로그인했습니다!`, 'success');
        close();
        const startTab = Accounts.getUnreadAdminMessagesCount(app.registry) > 0 ? 'redemptions' : 'users';
        openAdminRewardsModal(app, () => app.updateHud(), startTab);
      });
    };

    renderModal();
  }

  /**
   * N-04: Student Lock / Login Overlay (shown on logout/lock and on page reload while locked)
   */
  function openLockScreenOverlay(app) {
    const existing = document.getElementById('student-lock-overlay');
    if (existing) existing.remove();

    const { escHtml, showToast } = root.WordRecall.UI;
    const Accounts = root.WordRecall.Accounts;

    let selectedId = app.registry.activeStudentId || (app.registry.students[0] && app.registry.students[0].id) || null;
    let mode = app.registry.students.length > 0 ? 'login' : 'register'; // 'login' | 'admin' | 'register' | 'recover'
    let lockRecMethod = 'question'; // 'question' | 'admin'
    let chosenAvatar = Accounts.AVATARS[app.registry.students.length % Accounts.AVATARS.length];
    let chosenLevel = 'high';
    let errorMsg = '';

    const overlay = document.createElement('div');
    overlay.id = 'student-lock-overlay';
    overlay.className = 'modal-backdrop lock-screen-backdrop';
    document.body.appendChild(overlay);

    const renderLock = () => {
      const selected = app.registry.students.find((s) => s.id === selectedId) || app.registry.students[0];
      const recQuestions = Accounts.RECOVERY_QUESTIONS || ['가장 좋아하는 음식은?'];
      const unreadCount = Accounts.getUnreadAdminMessagesCount ? Accounts.getUnreadAdminMessagesCount(app.registry) : 0;
      const needsAdminSetup = Accounts.needsAdminPinSetup(app.registry);
      const UI = root.WordRecall.UI;
      const env = UI && typeof UI.detectInAppBrowser === 'function' ? UI.detectInAppBrowser() : { isInApp: false };
      const isStandalone = typeof app.isStandaloneApp === 'function' ? app.isStandaloneApp() : false;
      const extUrl = env.isInApp && UI && typeof UI.buildExternalBrowserUrl === 'function' && typeof app.getLivePublicUrl === 'function'
        ? UI.buildExternalBrowserUrl(app.getLivePublicUrl())
        : null;

      const lockInstallBannerHtml = !isStandalone
        ? (env.isInApp
          ? `
            <div class="lock-pwa-strip is-inapp">
              <div class="lps-text">
                <strong>💬 ${escHtml(env.appName || '인앱')} 내부 화면으로 열렸습니다</strong>
                <span>앱을 설치하려면 먼저 크롬·삼성 인터넷(또는 Safari)으로 열어주세요!</span>
              </div>
              <div class="lps-actions">
                ${extUrl
                  ? `<button type="button" class="btn btn-primary btn-sm full-width" id="btn-lock-open-external">🌐 크롬·외부 브라우저로 바로 열기 →</button>`
                  : `<button type="button" class="btn btn-primary btn-sm full-width" id="btn-lock-install-app">📲 앱 설치 방법 보기</button>`}
              </div>
            </div>
          `
          : `
            <div class="lock-pwa-strip">
              <div class="lps-text">
                <strong>📲 스마트폰 앱으로 먼저 설치할까요?</strong>
                <span>홈 화면에 앱 아이콘을 설치하면 전체 화면·오프라인으로 쓸 수 있어요.</span>
              </div>
              <button type="button" class="btn btn-primary btn-xs" id="btn-lock-install-app">📲 앱 설치</button>
            </div>
          `)
        : '';

      const appVer = (document.querySelector('.brand-version-badge')?.textContent || 'v3.4').trim();

      overlay.innerHTML = `
        <div class="account-modal lock-modal" role="dialog" aria-modal="true" aria-label="사용자 로그인">
          <div class="am-header lock-am-header">
            <h3>🔑 동윤준호 단어게임 <span class="brand-version-badge" style="vertical-align:middle;">${escHtml(appVer)}</span></h3>
            <button type="button" class="btn ${mode === 'admin' ? 'btn-primary' : 'btn-secondary'} btn-xs lock-admin-top-btn" id="btn-lock-open-admin">
              🛡️ 관리자${unreadCount > 0 ? ` (${unreadCount})` : ''}
            </button>
          </div>
          ${lockInstallBannerHtml}
          <p class="panel-desc">${app.registry.students.length === 0
            ? '처음 설치하셨나요? 아래에서 <strong>새 사용자를 등록</strong>하거나, PC에서 사용하던 <strong>전체 백업 파일(.json)</strong>을 불러와 바로 이어서 공부할 수 있어요.'
            : '학생 계정으로 공부하거나, 부모님·선생님은 <strong>[🛡️ 관리자 로그인]</strong> 탭에서 관리자 비밀번호로 로그인하세요.'}</p>

          <div class="tab-bar am-tabs">
            <button type="button" class="tab-btn ${mode === 'login' ? 'active' : ''}" data-lock-tab="login">🔑 학생 로그인${app.registry.students.length > 0 ? ` (${app.registry.students.length})` : ''}</button>
            <button type="button" class="tab-btn ${mode === 'admin' ? 'active' : ''}" data-lock-tab="admin">🛡️ 관리자 로그인${unreadCount > 0 ? `<span class="adm-tab-dot">${unreadCount}</span>` : ''}</button>
            <button type="button" class="tab-btn ${mode === 'register' ? 'active' : ''}" data-lock-tab="register">➕ 사용자 등록</button>
            <button type="button" class="tab-btn ${mode === 'recover' ? 'active' : ''}" data-lock-tab="recover">🔎 비번 찾기</button>
          </div>

          ${errorMsg ? `<div class="am-error">${escHtml(errorMsg)}</div>` : ''}

          ${mode === 'login' ? (app.registry.students.length === 0 || !selected ? `
            <div class="am-form">
              <div class="am-info-note">아직 이 기기에 등록된 사용자가 없습니다.<br/>새로 사용자를 등록하거나, PC에서 내보낸 전체 백업 파일(<code>.json</code>)을 불러와 기존 아이디와 기록을 그대로 옮겨오세요.</div>
              <button type="button" class="btn btn-primary btn-lg full-width" data-lock-tab="register">➕ 새 사용자 등록하기</button>
              <label class="btn btn-secondary btn-lg full-width file-btn" style="text-align:center;">
                📂 PC 전체 백업 파일(.json) 불러오기
                <input type="file" id="lock-bundle-import-file" accept=".json,application/json" hidden />
              </label>
            </div>
          ` : `
            <form id="form-lock-login" class="am-form">
              <div class="student-pick-grid">
                ${app.registry.students.map((st) => {
                  const lv = Accounts.SCHOOL_LEVELS[st.schoolLevel] || Accounts.SCHOOL_LEVELS.high;
                  return `
                    <button type="button" class="student-pick-card ${st.id === selectedId ? 'selected' : ''}" data-lock-pick="${escHtml(st.id)}">
                      <span class="sp-avatar">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(st.avatar || '🦊', 38) : escHtml(st.avatar || '🦊')}</span>
                      <div>
                        <strong>${escHtml(st.name)} <small class="sp-lv">${escHtml(lv.shortLabel)}</small></strong>
                        <span>${st.passwordConfigured ? '비밀번호 보호' : '새 비밀번호 설정 필요'}</span>
                      </div>
                    </button>
                  `;
                }).join('')}
              </div>

              <div class="form-group">
                <label class="form-label" for="lock-pw-input">
                  <strong>${escHtml(selected.name)}</strong> ${selected.passwordConfigured ? '비밀번호' : '새 비밀번호 설정 (4자 이상)'}
                </label>
                <input type="password" id="lock-pw-input" class="text-input full-width" placeholder="${selected.passwordConfigured ? '비밀번호 입력' : '4자 이상 새 비밀번호 설정'}" minlength="4" required autocomplete="current-password" />
              </div>
              <button type="submit" class="btn btn-primary btn-lg full-width">로그인하고 공부 시작</button>
              <button type="button" class="btn btn-ghost btn-sm" id="btn-lock-go-recover">비밀번호를 잊으셨나요? 🔎 비번 찾기 →</button>
            </form>
          `) : (mode === 'admin' ? `
            ${unreadCount > 0 ? `
              <div class="adm-unread-alert-bar" style="margin-bottom:12px;">
                <div>
                  <strong>🔔 미확인 학생 보상 상품 신청 ${unreadCount}건 대기 중!</strong>
                  <span>관리자 로그인 후 바로 메시지를 확인하고 지급 처리할 수 있습니다.</span>
                </div>
              </div>
            ` : ''}
            ${needsAdminSetup ? `
              <form id="form-lock-admin-setup" class="am-form">
                <div class="am-info-note">관리자 전용 아이디는 <strong><code>admin</code></strong>입니다. 학생 계정과 완전히 분리되며, 최초 1회 관리자 비밀번호(4자 이상)를 설정해 주세요.</div>
                <div class="form-group">
                  <label class="form-label" for="lock-adm-setup-id">관리자 아이디 (고정)</label>
                  <input type="text" id="lock-adm-setup-id" class="text-input full-width" value="${escHtml((app.registry.admin && app.registry.admin.username) || 'admin')}" readonly />
                </div>
                <div class="form-group">
                  <label class="form-label" for="lock-adm-setup1">새 관리자 비밀번호 (4자 이상)</label>
                  <input type="password" id="lock-adm-setup1" class="text-input full-width" placeholder="4자 이상 비밀번호 설정" minlength="4" required autocomplete="new-password" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="lock-adm-setup2">새 관리자 비밀번호 확인</label>
                  <input type="password" id="lock-adm-setup2" class="text-input full-width" placeholder="비밀번호 한 번 더 입력" minlength="4" required autocomplete="new-password" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg full-width">🛡️ admin 비밀번호 설정하고 로그인</button>
              </form>
            ` : `
              <form id="form-lock-admin-login" class="am-form">
                <div class="am-info-note">전용 관리자 아이디 <strong><code>admin</code></strong>과 비밀번호로 로그인하면 학생 계정과 분리된 <strong>관리자 모드</strong>로 접속됩니다.</div>
                <div class="form-group">
                  <label class="form-label" for="lock-adm-id">관리자 아이디</label>
                  <input type="text" id="lock-adm-id" class="text-input full-width" value="${escHtml((app.registry.admin && app.registry.admin.username) || 'admin')}" placeholder="admin" required autocomplete="username" />
                </div>
                <div class="form-group">
                  <label class="form-label" for="lock-adm-pin">관리자 비밀번호</label>
                  <input type="password" id="lock-adm-pin" class="text-input full-width" placeholder="관리자 비밀번호 입력" required autocomplete="current-password" />
                </div>
                <button type="submit" class="btn btn-primary btn-lg full-width">🛡️ admin 관리자로 로그인하기</button>
              </form>
            `}
          ` : (mode === 'register' ? `
            <form id="form-lock-register" class="am-form">
              <div class="form-group">
                <label class="form-label">학년 수준 선택 *</label>
                <div class="grade-choice-grid">
                  ${Object.values(Accounts.SCHOOL_LEVELS).map((lv) => `
                    <button type="button" class="grade-choice-btn ${chosenLevel === lv.id ? 'active' : ''}" data-lock-level="${lv.id}">
                      <strong>${escHtml(lv.label)}</strong>
                      <span>목표 ${lv.recommendedGoal.toLocaleString()}단어</span>
                    </button>
                  `).join('')}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label">캐릭터 선택</label>
                <div class="avatar-picker">
                  ${Accounts.AVATARS.map((av) => `
                    <button type="button" class="avatar-opt ${chosenAvatar === av ? 'active' : ''}" data-lock-avatar="${av}">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(av, 38) : av}</button>
                  `).join('')}
                </div>
              </div>
              <div class="form-group">
                <label class="form-label" for="lock-reg-name">사용자 이름 *</label>
                <input type="text" id="lock-reg-name" class="text-input full-width" placeholder="예: 동윤, 준호" maxlength="20" required />
              </div>
              <div class="form-group">
                <label class="form-label" for="lock-reg-pw">비밀번호 (4자 이상) *</label>
                <input type="password" id="lock-reg-pw" class="text-input full-width" minlength="4" required autocomplete="new-password" />
              </div>
              <div class="form-group">
                <label class="form-label" for="lock-reg-rec-q">🔎 비밀번호 찾기 본인 확인 질문</label>
                <select id="lock-reg-rec-q" class="select-input full-width">
                  ${recQuestions.map((q) => `<option value="${escHtml(q)}">${escHtml(q)}</option>`).join('')}
                </select>
              </div>
              <div class="form-group">
                <label class="form-label" for="lock-reg-rec-a">본인 확인 답변 (선택)</label>
                <input type="text" id="lock-reg-rec-a" class="text-input full-width" placeholder="비번 분실 시 사용할 답변" maxlength="40" />
              </div>
              <button type="submit" class="btn btn-primary btn-lg full-width">사용자 등록하고 시작하기</button>
              ${app.registry.students.length === 0 ? `
                <div class="am-info-note" style="margin-top:6px;">
                  📦 PC에서 이미 등록한 계정(허준호·허정호·admin)과 공부 기록이 있다면?<br/>
                  PC [단어장·넣기 → 전체 기기 이전 백업] 파일을 카톡으로 보내 아래에서 불러오면 그대로 복원됩니다!
                </div>
                <label class="btn btn-secondary full-width file-btn" style="text-align:center;">
                  📂 PC 전체 백업 파일(.json) 바로 불러오기
                  <input type="file" id="lock-bundle-import-file" accept=".json,application/json" hidden />
                </label>
              ` : ''}
            </form>
          ` : (app.registry.students.length === 0 || !selected ? `
            <div class="am-form">
              <div class="am-info-note">아직 등록된 사용자가 없습니다. 먼저 <strong>[➕ 사용자 등록]</strong> 탭에서 계정을 등록해 주세요.</div>
              <button type="button" class="btn btn-primary btn-lg full-width" data-lock-tab="register">➕ 사용자 등록하러 가기</button>
            </div>
          ` : `
            <div class="am-form">
              <div class="student-pick-grid">
                ${app.registry.students.map((st) => `
                  <button type="button" class="student-pick-card ${st.id === selectedId ? 'selected' : ''}" data-lock-pick="${escHtml(st.id)}">
                    <span class="sp-avatar">${root.WordRecall.Mascots ? root.WordRecall.Mascots.renderAvatarSvg(st.avatar || '🦊', 34) : escHtml(st.avatar || '🦊')}</span>
                    <div>
                      <strong>${escHtml(st.name)}</strong>
                      <span>${st.recoveryQuestion ? '질문 등록됨' : '관리자 인증 필요'}</span>
                    </div>
                  </button>
                `).join('')}
              </div>
              <div class="segmented-mini" style="align-self:flex-start;">
                <button type="button" class="seg-btn ${lockRecMethod === 'question' ? 'active' : ''}" data-lock-rec-m="question">① 본인 확인 질문</button>
                <button type="button" class="seg-btn ${lockRecMethod === 'admin' ? 'active' : ''}" data-lock-rec-m="admin">② 관리자 비번 재설정</button>
              </div>
              ${lockRecMethod === 'question' ? (selected && selected.recoveryQuestion ? `
                <form id="form-lock-rec-q" class="am-form">
                  <div class="am-info-note">질문: <strong>${escHtml(selected.recoveryQuestion)}</strong></div>
                  <input type="text" id="lock-rec-ans" class="text-input full-width" placeholder="등록한 답변 입력" required />
                  <input type="password" id="lock-rec-newpw" class="text-input full-width" placeholder="새 비밀번호 (4자 이상)" minlength="4" required autocomplete="new-password" />
                  <button type="submit" class="btn btn-primary btn-lg full-width">새 비밀번호로 재설정</button>
                </form>
              ` : `
                <div class="am-info-note"><strong>${escHtml(selected.name)}</strong> 계정은 본인 확인 질문이 미등록 상태입니다. <strong>[② 관리자 비번 재설정]</strong>을 이용해 주세요.</div>
              `) : `
                <form id="form-lock-rec-adm" class="am-form">
                  <input type="password" id="lock-rec-admpin" class="text-input full-width" placeholder="관리자(부모님) 비밀번호 입력" required autocomplete="current-password" />
                  <input type="password" id="lock-rec-admnew" class="text-input full-width" placeholder="${escHtml(selected.name)}의 새 비밀번호 (4자 이상)" minlength="4" required autocomplete="new-password" />
                  <button type="submit" class="btn btn-primary btn-lg full-width">관리자 인증으로 재설정</button>
                </form>
              `}
            </div>
          `))) }
        </div>
      `;

      const completeAdminLoginFromLock = () => {
        adminSessionUnlocked = true;
        app.isLocked = false;
        app.registry.sessionLocked = false;
        Accounts.saveRegistry(app.registry);
        if (typeof app.setAdminMode === 'function') app.setAdminMode(true);
        overlay.remove();
        showToast('🛡️ 관리자 모드로 로그인했습니다!', 'success');
        const startTab = Accounts.getUnreadAdminMessagesCount(app.registry) > 0 ? 'redemptions' : 'users';
        openAdminRewardsModal(app, () => app.updateHud(), startTab);
      };

      overlay.querySelector('#btn-lock-open-external')?.addEventListener('click', () => {
        if (typeof app.launchExternalBrowserFromInApp === 'function') {
          app.launchExternalBrowserFromInApp();
        }
      });
      overlay.querySelector('#btn-lock-install-app')?.addEventListener('click', () => {
        if (typeof app.triggerInstallOrGuide === 'function') {
          app.triggerInstallOrGuide();
        }
      });
      overlay.querySelector('#btn-lock-open-admin')?.addEventListener('click', () => {
        mode = 'admin';
        errorMsg = '';
        renderLock();
      });
      overlay.querySelector('#form-lock-admin-setup')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const p1 = overlay.querySelector('#lock-adm-setup1')?.value || '';
        const p2 = overlay.querySelector('#lock-adm-setup2')?.value || '';
        const res = Accounts.setupInitialAdminPin(app.registry, p1, p2);
        if (!res.ok) { errorMsg = res.error; renderLock(); return; }
        completeAdminLoginFromLock();
      });
      overlay.querySelector('#form-lock-admin-login')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const uid = overlay.querySelector('#lock-adm-id')?.value || 'admin';
        const pin = overlay.querySelector('#lock-adm-pin')?.value || '';
        const auth = Accounts.verifyAdminCredentials(app.registry, uid, pin);
        if (!auth.ok) {
          errorMsg = auth.error;
          renderLock();
          return;
        }
        completeAdminLoginFromLock();
      });
      overlay.querySelector('#btn-lock-go-recover')?.addEventListener('click', () => {
        mode = 'recover';
        errorMsg = '';
        renderLock();
      });
      overlay.querySelectorAll('[data-lock-rec-m]').forEach((b) => {
        b.addEventListener('click', () => { lockRecMethod = b.getAttribute('data-lock-rec-m'); errorMsg = ''; renderLock(); });
      });
      overlay.querySelectorAll('[data-lock-tab]').forEach((b) => {
        b.addEventListener('click', () => { mode = b.getAttribute('data-lock-tab'); errorMsg = ''; renderLock(); });
      });
      overlay.querySelectorAll('[data-lock-pick]').forEach((b) => {
        b.addEventListener('click', () => { selectedId = b.getAttribute('data-lock-pick'); errorMsg = ''; renderLock(); });
      });
      overlay.querySelectorAll('[data-lock-level]').forEach((b) => {
        b.addEventListener('click', () => { chosenLevel = b.getAttribute('data-lock-level'); renderLock(); });
      });
      overlay.querySelectorAll('[data-lock-avatar]').forEach((b) => {
        b.addEventListener('click', () => { chosenAvatar = b.getAttribute('data-lock-avatar'); renderLock(); });
      });

      overlay.querySelector('#form-lock-login')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pw = overlay.querySelector('#lock-pw-input')?.value || '';
        const res = app.switchStudent(selectedId, pw);
        if (!res.ok) { errorMsg = res.error; renderLock(); return; }
        app.isLocked = false;
        overlay.remove();
        showToast(`${res.student.name} 사용자로 로그인했습니다!`, 'success');
      });

      overlay.querySelector('#form-lock-register')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const name = overlay.querySelector('#lock-reg-name')?.value || '';
        const pw = overlay.querySelector('#lock-reg-pw')?.value || '';
        const recoveryQuestion = overlay.querySelector('#lock-reg-rec-q')?.value || '';
        const recoveryAnswer = overlay.querySelector('#lock-reg-rec-a')?.value || '';
        const res = app.registerNewStudent({ name, password: pw, avatar: chosenAvatar, schoolLevel: chosenLevel, recoveryQuestion, recoveryAnswer });
        if (!res.ok) { errorMsg = res.error; renderLock(); return; }
        app.isLocked = false;
        overlay.remove();
        showToast(`${res.student.name} 사용자가 등록되었습니다!`, 'success');
      });

      overlay.querySelector('#form-lock-rec-q')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const ans = overlay.querySelector('#lock-rec-ans')?.value || '';
        const np = overlay.querySelector('#lock-rec-newpw')?.value || '';
        const res = Accounts.resetStudentPasswordByRecovery(app.registry, selectedId, ans, np);
        if (!res.ok) { errorMsg = res.error; renderLock(); return; }
        showToast(`${res.student.name} 비밀번호가 재설정되었습니다! 새 비밀번호로 로그인해 주세요.`, 'success');
        mode = 'login';
        errorMsg = '';
        renderLock();
      });

      overlay.querySelector('#form-lock-rec-adm')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const pin = overlay.querySelector('#lock-rec-admpin')?.value || '';
        const np = overlay.querySelector('#lock-rec-admnew')?.value || '';
        const res = Accounts.resetStudentPasswordByAdmin(app.registry, selectedId, pin, np);
        if (!res.ok) { errorMsg = res.error; renderLock(); return; }
        showToast(`${res.student.name} 비밀번호가 재설정되었습니다! 새 비밀번호로 로그인해 주세요.`, 'success');
        mode = 'login';
        errorMsg = '';
        renderLock();
      });

      overlay.querySelector('#lock-bundle-import-file')?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const res = Accounts.importWorkspaceBundleJson(String(reader.result || ''));
          if (!res.ok) {
            errorMsg = res.error || '백업 파일을 불러오지 못했습니다.';
            renderLock();
            return;
          }
          app.registry = res.registry;
          app.state = res.activeState || Accounts.loadStudentState(res.registry.activeStudentId);
          app.isLocked = false;
          app.registry.sessionLocked = false;
          Accounts.saveRegistry(app.registry);
          app.isAdminSession = false;
          app.studyTimer.resetActivityState();
          app.ensureDaily();
          app.updateHud();
          overlay.remove();
          showToast(`🎉 PC 백업 복원 완료! 등록 학생 ${res.studentCount}명과 관리자 설정을 그대로 가져왔습니다.`, 'success');
          app.navigate('dashboard', { forceLeaveGuided: true });
        };
        reader.readAsText(file, 'utf-8');
        e.target.value = '';
      });

      setTimeout(() => overlay.querySelector('#lock-pw-input, #lock-adm-pin, #lock-adm-setup1, #lock-reg-name')?.focus(), 20);
    };

    renderLock();
  }

  const api = {
    LeaderboardController,
    renderCurriculumRoadmapHtml,
    renderAdminRewardsShowcaseHtml,
    bindRoadmapAndRewardsEvents,
    openAttendanceModal,
    openRedeemMessageModal,
    openAdminRewardsModal,
    lockAdminSession,
    openAccountModal,
    openLockScreenOverlay
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Leaderboard = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
