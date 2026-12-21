(function (root) {
  'use strict';

  // Base XP by previous SRS stage: Older words give significantly more XP than new words!
  const STAGE_BASE_XP = {
    0: 10, // 신규 학습
    1: 15, // 10분 복습
    2: 22, // 1일 복습
    3: 30, // 3일 복습
    4: 42, // 7일 복습
    5: 58, // 14일 복습
    6: 80, // 30일 복습 -> 졸업!
    7: 32  // 졸업 단어 유지 점검
  };

  // Harder modes grant higher multipliers
  const MODE_MULTIPLIER = {
    flashcard: 1.0,
    choice: 1.0,
    cloze: 1.25,
    shadowing: 1.3,
    spelling: 1.45,
    dictation: 1.6,
    boss: 1.5,
    weekly_boss: 1.7,
    bedtime: 1.15,
    min_mission: 1.15,
    bingo: 1.0,
    crossword: 1.25,
    puzzle_scramble: 1.15,
    word_search: 1.0
  };

  const MODE_LABELS = {
    flashcard: '플래시카드',
    choice: '뜻 고르기',
    cloze: '예문 빈칸',
    spelling: '철자 타이핑',
    dictation: '딕테이션',
    shadowing: '쉐도잉',
    boss: '일일 보스전',
    weekly_boss: '주간 보스전',
    bedtime: '자기 전 5분 복습',
    min_mission: '바쁜 날 5분 최소 미션',
    bingo: '영어 단어 빙고',
    crossword: '가로세로 낱말 퍼즐',
    puzzle_scramble: '알파벳 조립 퍼즐',
    word_search: '숨은 단어 찾기'
  };

  // V5-02: Per-student, per-day minigame bonus coin tiers (1st clear = 20, 2nd = 5, 3rd+ = 0)
  const MINIGAME_BONUS_TIERS = [20, 5];

  const RECOVERY_BONUS_XP = 15;
  const MAX_FREE_PRACTICE_XP_HITS_PER_DAY = 2;

  const BADGES = [
    { id: 'first_step', name: '기억 회수 개시', icon: '⚡', desc: '첫 단어 학습을 완료했습니다.' },
    { id: 'diagnostic_hero', name: '420 재시동', icon: '🧭', desc: '기존 단어 진단 모드를 10개 이상 완료했습니다.' },
    { id: 'combo_10', name: '10연속 집중', icon: '🔥', desc: '한 번에 10콤보를 달성했습니다.' },
    { id: 'revenge_5', name: '오답 리벤지', icon: '🛡️', desc: '틀렸던 단어를 5회 이상 다시 맞혔습니다.' },
    { id: 'old_memory_10', name: '장기 기억 수호자', icon: '🏛️', desc: '3일 이상 단계 단어를 10회 복습 성공했습니다.' },
    { id: 'dictation_master', name: '귀가 트였다', icon: '🎧', desc: '딕테이션 모드에서 10문제 이상 정답을 맞혔습니다.' },
    { id: 'shadowing_voice', name: '입이 기억한다', icon: '🎙️', desc: '쉐도잉 모드에서 5문제 이상 완료했습니다.' },
    { id: 'daily_boss_slayer', name: '오답 보스 격파', icon: '⚔️', desc: '틀린 단어 보스전을 승리했습니다.' },
    { id: 'weekly_boss_slayer', name: '주간 대보스 정복', icon: '👑', desc: '주간 보스전을 격파했습니다.' },
    { id: 'streak_7', name: '7일 연속 출석', icon: '📅', desc: '7일 연속 학습 기록을 세웠습니다.' },
    { id: 'graduate_1', name: '첫 졸업 단어', icon: '🎓', desc: '30일 단계를 넘어 졸업 단어를 배출했습니다.' },
    { id: 'collector_100', name: '단어 창고 확장', icon: '📦', desc: '단어장에 100개 이상의 단어를 보유했습니다.' }
  ];

  const SHOP_ITEMS = [
    {
      id: 'streak_freeze',
      name: '출석 방어권 (Streak Freeze)',
      desc: '하루 깜빡하고 접속하지 못해도 연속 출석 일수를 1회 지켜줍니다.',
      cost: 80,
      icon: '🧊',
      consumable: true
    },
    {
      id: 'title_hunter',
      name: '칭호: 기억 사냥꾼',
      desc: '상단 프로필에 [기억 사냥꾼] 칭호를 장착합니다.',
      cost: 60,
      icon: '🎯',
      consumable: false
    },
    {
      id: 'title_slayer',
      name: '칭호: 420 단어 격파왕',
      desc: '상단 프로필에 [420 단어 격파왕] 칭호를 장착합니다.',
      cost: 120,
      icon: '🏆',
      consumable: false
    },
    {
      id: 'title_csat',
      name: '칭호: 수능 1등급 예비생',
      desc: '상단 프로필에 [수능 1등급 예비생] 칭호를 장착합니다.',
      cost: 180,
      icon: '⭐',
      consumable: false
    }
  ];

  function createInitialProfile() {
    return {
      xp: 0,
      coins: 20,
      combo: 0,
      bestCombo: 0,
      streak: 0,
      bestStreak: 0,
      lastStudyDate: null,
      streakFreezes: 0,
      badges: [],
      ownedItems: [],
      equippedTitle: '',
      totalAnswered: 0,
      totalCorrect: 0,
      revengeSuccessCount: 0,
      oldMemorySuccessCount: 0,
      diagnosticCompletedCount: 0,
      dailyBossWins: 0,
      weeklyBossWins: 0,
      lastWeeklyBossWinWeek: null,
      modeStats: {
        flashcard: { answered: 0, correct: 0 },
        choice: { answered: 0, correct: 0 },
        cloze: { answered: 0, correct: 0 },
        spelling: { answered: 0, correct: 0 },
        dictation: { answered: 0, correct: 0 },
        shadowing: { answered: 0, correct: 0 },
        boss: { answered: 0, correct: 0 },
        weekly_boss: { answered: 0, correct: 0 },
        bedtime: { answered: 0, correct: 0 },
        min_mission: { answered: 0, correct: 0 },
        bingo: { answered: 0, correct: 0 },
        crossword: { answered: 0, correct: 0 },
        puzzle_scramble: { answered: 0, correct: 0 },
        word_search: { answered: 0, correct: 0 }
      },
      dailyLogs: {}
    };
  }

  function xpRequiredForLevel(level) {
    return 100 + level * 40 + (level - 1) * 20;
  }

  function getLevelInfo(totalXp) {
    let xp = Math.max(0, Math.floor(totalXp || 0));
    let level = 1;
    while (xp >= xpRequiredForLevel(level)) {
      xp -= xpRequiredForLevel(level);
      level += 1;
    }
    const needed = xpRequiredForLevel(level);
    const ranks = [
      '단어 입문자',
      '기억 탐험가',
      '복습 루키',
      '어휘 추적자',
      '장기기억 수호자',
      '인출 전문가',
      '고등 어휘 마스터'
    ];
    const defaultTitle = ranks[Math.min(ranks.length - 1, Math.floor((level - 1) / 2))];
    return {
      level,
      currentLevelXp: xp,
      nextLevelXp: needed,
      percent: Math.min(100, Math.round((xp / needed) * 100)),
      defaultTitle
    };
  }

  function getIsoWeekKey(nowMs) {
    const d = new Date(nowMs || Date.now());
    const date = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    const dayNum = date.getUTCDay() || 7;
    date.setUTCDate(date.getUTCDate() + 4 - dayNum);
    const yearStart = new Date(Date.UTC(date.getUTCFullYear(), 0, 1));
    const weekNo = Math.ceil(((date - yearStart) / 86400000 + 1) / 7);
    return `${date.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
  }

  function getDateKey(nowMs) {
    const d = new Date(nowMs || Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function diffDays(dateKeyA, dateKeyB) {
    const a = new Date(`${dateKeyA}T00:00:00`);
    const b = new Date(`${dateKeyB}T00:00:00`);
    return Math.round((b - a) / (24 * 60 * 60 * 1000));
  }

  function updateStreak(profile, nowMs) {
    const today = getDateKey(nowMs);
    if (profile.lastStudyDate === today) {
      return { streakChanged: false, freezeUsed: false };
    }

    let freezeUsed = false;
    if (!profile.lastStudyDate) {
      profile.streak = 1;
    } else {
      const gap = diffDays(profile.lastStudyDate, today);
      if (gap === 1) {
        profile.streak = (profile.streak || 0) + 1;
      } else if (gap === 2 && (profile.streakFreezes || 0) > 0) {
        profile.streakFreezes -= 1;
        profile.streak = (profile.streak || 0) + 1;
        freezeUsed = true;
      } else if (gap > 1) {
        profile.streak = 1;
      }
    }
    profile.lastStudyDate = today;
    profile.bestStreak = Math.max(profile.bestStreak || 0, profile.streak);
    return { streakChanged: true, freezeUsed };
  }

  function ensureDailyLog(profile, nowMs) {
    const today = getDateKey(nowMs);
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
        xpEarned: 0
      };
    }
    const log = profile.dailyLogs[today];
    if (typeof log.diagnosticCount !== 'number') log.diagnosticCount = 0;
    if (typeof log.newStudyCards !== 'number') log.newStudyCards = 0;
    if (typeof log.practiceActions !== 'number') log.practiceActions = 0;
    return log;
  }

  /**
   * N-03: Record genuine learning actions (diagnostic rating, new-word card study,
   * or practice submission) so attendance & streak reflect real study actions—never idle home mouse moves.
   */
  function recordLearningAttendanceAction(profile, actionType, nowMs) {
    const now = nowMs || Date.now();
    updateStreak(profile, now);
    const log = ensureDailyLog(profile, now);
    if (actionType === 'diagnostic') log.diagnosticCount += 1;
    else if (actionType === 'new_study') log.newStudyCards += 1;
    else log.practiceActions += 1;
    return log;
  }

  /**
   * Calculate and apply rewards for a single answer.
   *
   * C-01: Early practice (before nextReviewAt) grants 0 XP & does not alter SRS/rewards.
   * I-04: Revenge bonus (+15 XP) is strictly capped to ONCE per word per day AND only when
   *       the scheduled re-quiz time has genuinely elapsed (wasDueNow === true).
   * Wrong answer NEVER deducts XP.
   */
  function applyAnswerReward({
    profile,
    wordProgress,
    reviewResult,
    mode,
    isCorrect,
    hintUsed,
    totalWordCount,
    nowMs
  }) {
    const now = nowMs || Date.now();
    const today = getDateKey(now);
    const prevLevel = getLevelInfo(profile.xp).level;

    // V5-03: Full-hint assisted completion -> practice only (no independent recall, no SRS stage up, no XP/coins)
    if (reviewResult && reviewResult.isAssistedPractice) {
      recordLearningAttendanceAction(profile, 'practice', now);
      return {
        xpGained: 0,
        coinsGained: 0,
        combo: profile.combo || 0,
        recoveryBonus: 0,
        revengeBonusCapped: false,
        antiFarmCapped: false,
        isEarlyPractice: false,
        isAssistedPractice: true,
        hintUsed: true,
        allHinted: true,
        leveledUp: false,
        newLevel: prevLevel,
        newBadges: [],
        reason: '모든 글자를 힌트로 완성해 연습 완료로만 기록되었습니다 (독립 인출·단계 상승·보상 미적용)'
      };
    }

    // C-01: Early practice before scheduled time -> separate free practice (no stage/XP/schedule impact)
    if (reviewResult && reviewResult.isEarlyPractice) {
      // N-03: Still counts as a genuine answer submission for attendance, while keeping SRS/XP untouched
      recordLearningAttendanceAction(profile, 'practice', now);
      return {
        xpGained: 0,
        coinsGained: 0,
        combo: profile.combo || 0,
        recoveryBonus: 0,
        revengeBonusCapped: false,
        antiFarmCapped: false,
        isEarlyPractice: true,
        schedulePreserved: true,
        leveledUp: false,
        newLevel: prevLevel,
        newBadges: [],
        reason: isCorrect
          ? '예약 시각 전 자유 연습입니다 (단계·보상·기존 예약 시각 유지 · 예약 시각이 지나면 정식 복습 인정)'
          : '예약 시각 전 자유 연습 오답입니다 (단계·XP 차감 없음 · 기존 복습 예약 시각은 그대로 유지됩니다)'
      };
    }

    updateStreak(profile, now);
    const log = ensureDailyLog(profile, now);

    profile.totalAnswered = (profile.totalAnswered || 0) + 1;
    log.answered += 1;

    if (!profile.modeStats) profile.modeStats = {};
    if (!profile.modeStats[mode]) profile.modeStats[mode] = { answered: 0, correct: 0, assistedCorrect: 0 };
    profile.modeStats[mode].answered += 1;

    if (reviewResult.prevStage === 0) {
      log.newLearned += 1;
    } else {
      log.reviewed += 1;
    }

    if (wordProgress.todayXpDate !== today) {
      wordProgress.todayXpDate = today;
      wordProgress.todayXpHits = 0;
    }

    if (!isCorrect) {
      profile.combo = 0;
      const newBadges = evaluateBadges(profile, totalWordCount, reviewResult);
      return {
        xpGained: 0,
        coinsGained: 0,
        combo: 0,
        recoveryBonus: 0,
        revengeBonusCapped: false,
        antiFarmCapped: false,
        isEarlyPractice: false,
        leveledUp: false,
        newLevel: prevLevel,
        newBadges,
        reason: '오답은 XP 차감 없음 · 10분 뒤 예약 시각이 지나면 재출제됩니다!'
      };
    }

    profile.totalCorrect = (profile.totalCorrect || 0) + 1;
    profile.modeStats[mode].correct += 1;
    if (hintUsed) {
      profile.modeStats[mode].assistedCorrect = (profile.modeStats[mode].assistedCorrect || 0) + 1;
    }
    log.correct += 1;

    profile.combo = (profile.combo || 0) + 1;
    profile.bestCombo = Math.max(profile.bestCombo || 0, profile.combo);

    if (reviewResult.recoveredFromWrong) {
      profile.revengeSuccessCount = (profile.revengeSuccessCount || 0) + 1;
    }
    if (reviewResult.prevStage >= 3) {
      profile.oldMemorySuccessCount = (profile.oldMemorySuccessCount || 0) + 1;
    }

    const baseXp = STAGE_BASE_XP[reviewResult.prevStage] || 10;
    const modeMult = MODE_MULTIPLIER[mode] || 1.0;
    const hintFactor = hintUsed ? 0.8 : 1.0;

    let xpGained = 0;
    let recoveryBonus = 0;
    let revengeBonusCapped = false;
    let antiFarmCapped = false;
    let reason = '';

    // Official review (new or dueNow) vs graduated maintenance practice
    const isOfficialDue = reviewResult.wasDueNow || reviewResult.prevStage === 0;
    if (isOfficialDue) {
      // Prevent farming base XP on the same word by intentionally failing/passing repeatedly in one day
      if (wordProgress.todayXpHits < MAX_FREE_PRACTICE_XP_HITS_PER_DAY) {
        xpGained = Math.round(baseXp * modeMult * hintFactor);
        wordProgress.todayXpHits += 1;
      } else {
        antiFarmCapped = true;
      }

      // I-04: Revenge bonus ONLY once per word per day AND only after actual scheduled re-quiz time elapsed
      if (reviewResult.recoveredFromWrong && reviewResult.wasDueNow) {
        if (wordProgress.lastRevengeBonusDate !== today) {
          recoveryBonus = RECOVERY_BONUS_XP;
          xpGained += recoveryBonus;
          wordProgress.lastRevengeBonusDate = today;
          antiFarmCapped = false;
        } else {
          revengeBonusCapped = true;
        }
      }

      if (antiFarmCapped && recoveryBonus === 0) {
        reason = '오늘 이미 이 단어의 일일 XP 상한에 도달했습니다 (무한 파밍 방지 · 실력 다지기)';
      } else if (recoveryBonus > 0) {
        reason = '오답 후 재성공 리벤지 보너스 (+15 XP, 단어당 하루 1회)!';
      } else if (revengeBonusCapped) {
        reason = '재성공 완료 (리벤지 보너스는 단어당 하루 1회 이미 지급됨)';
      } else if (reviewResult.prevStage >= 3) {
        reason = hintUsed
          ? `힌트 사용 연습 성공 (장기 기억 ${reviewResult.prevStage}단계 · 80% XP)`
          : `장기 기억(${reviewResult.prevStage}단계) 인출 보너스!`;
      } else {
        reason = hintUsed
          ? '힌트 사용 연습 성공 (독립 인출과 구분 기록 · 80% XP)'
          : '정식 복습·학습 보상';
      }
    } else if (wordProgress.todayXpHits < MAX_FREE_PRACTICE_XP_HITS_PER_DAY) {
      // Graduated word maintenance practice
      xpGained = Math.max(4, Math.round(baseXp * modeMult * 0.4 * hintFactor));
      wordProgress.todayXpHits += 1;
      reason = '졸업 단어 유지 연습 (40% 연습 XP)';
    } else {
      xpGained = 0;
      antiFarmCapped = true;
      reason = '오늘 이미 충분히 보상을 받은 단어입니다 (무한 XP 방지 · 실력 다지기)';
    }

    let coinsGained = 0;
    if (!antiFarmCapped || recoveryBonus > 0) {
      coinsGained = reviewResult.prevStage >= 3 ? 3 : 1;
      if (profile.combo > 0 && profile.combo % 5 === 0) {
        coinsGained += 5;
      }
      if (reviewResult.graduatedNow) {
        coinsGained += 15;
        xpGained += 30;
      }
      if (reviewResult.graduatedIntensive) {
        coinsGained += 8;
      }
    }

    profile.xp = (profile.xp || 0) + xpGained;
    profile.coins = (profile.coins || 0) + coinsGained;
    log.xpEarned += xpGained;

    const newLevelInfo = getLevelInfo(profile.xp);
    const leveledUp = newLevelInfo.level > prevLevel;
    const newBadges = evaluateBadges(profile, totalWordCount, reviewResult);

    return {
      xpGained,
      coinsGained,
      combo: profile.combo,
      recoveryBonus,
      revengeBonusCapped,
      antiFarmCapped,
      isEarlyPractice: false,
      isAssistedPractice: false,
      hintUsed: Boolean(hintUsed),
      allHinted: false,
      leveledUp,
      newLevel: newLevelInfo.level,
      newBadges,
      reason
    };
  }

  function applyBossVictory(profile, isWeekly, nowMs, totalWordCount) {
    const now = nowMs || Date.now();
    const weekKey = getIsoWeekKey(now);
    const prevLevel = getLevelInfo(profile.xp).level;
    const log = ensureDailyLog(profile, now);

    let xpGained = 0;
    let coinsGained = 0;
    let alreadyClaimed = false;

    if (isWeekly) {
      if (profile.lastWeeklyBossWinWeek === weekKey) {
        alreadyClaimed = true;
      } else {
        profile.lastWeeklyBossWinWeek = weekKey;
        profile.weeklyBossWins = (profile.weeklyBossWins || 0) + 1;
        xpGained = 180;
        coinsGained = 60;
      }
    } else {
      profile.dailyBossWins = (profile.dailyBossWins || 0) + 1;
      const todayKey = getDateKey(now);
      if (profile.lastDailyBossRewardDate === todayKey) {
        alreadyClaimed = true;
      } else {
        profile.lastDailyBossRewardDate = todayKey;
        xpGained = 75;
        coinsGained = 25;
      }
    }

    profile.xp += xpGained;
    profile.coins += coinsGained;
    log.xpEarned += xpGained;

    const newLevel = getLevelInfo(profile.xp).level;
    const newBadges = evaluateBadges(profile, totalWordCount, {});

    return {
      xpGained,
      coinsGained,
      alreadyClaimed,
      leveledUp: newLevel > prevLevel,
      newLevel,
      newBadges
    };
  }

  function evaluateBadges(profile, totalWordCount, reviewResult) {
    if (!profile.badges) profile.badges = [];
    const unlocked = [];
    const grant = (id) => {
      if (!profile.badges.includes(id)) {
        profile.badges.push(id);
        const def = BADGES.find((b) => b.id === id);
        if (def) unlocked.push(def);
      }
    };

    if ((profile.totalAnswered || 0) >= 1) grant('first_step');
    if ((profile.diagnosticCompletedCount || 0) >= 10) grant('diagnostic_hero');
    if ((profile.bestCombo || 0) >= 10) grant('combo_10');
    if ((profile.revengeSuccessCount || 0) >= 5) grant('revenge_5');
    if ((profile.oldMemorySuccessCount || 0) >= 10) grant('old_memory_10');
    if ((profile.modeStats?.dictation?.correct || 0) >= 10) grant('dictation_master');
    if ((profile.modeStats?.shadowing?.answered || 0) >= 5) grant('shadowing_voice');
    if ((profile.dailyBossWins || 0) >= 1) grant('daily_boss_slayer');
    if ((profile.weeklyBossWins || 0) >= 1) grant('weekly_boss_slayer');
    if ((profile.bestStreak || 0) >= 7) grant('streak_7');
    if (reviewResult && reviewResult.graduatedNow) grant('graduate_1');
    if ((totalWordCount || 0) >= 100) grant('collector_100');

    return unlocked;
  }

  function buyShopItem(profile, itemId) {
    const item = SHOP_ITEMS.find((i) => i.id === itemId);
    if (!item) return { ok: false, message: '존재하지 않는 아이템입니다.' };
    if (!item.consumable && profile.ownedItems.includes(itemId)) {
      profile.equippedTitle = item.name.replace('칭호: ', '');
      return { ok: true, message: `${profile.equippedTitle} 칭호를 장착했습니다.` };
    }
    if ((profile.coins || 0) < item.cost) {
      return { ok: false, message: `코인이 부족합니다. (${item.cost} 코인 필요)` };
    }
    profile.coins -= item.cost;
    if (item.id === 'streak_freeze') {
      profile.streakFreezes = (profile.streakFreezes || 0) + 1;
      return { ok: true, message: '출석 방어권 1개를 구매했습니다!' };
    }
    profile.ownedItems.push(itemId);
    profile.equippedTitle = item.name.replace('칭호: ', '');
    return { ok: true, message: `${profile.equippedTitle} 칭호를 구매하고 장착했습니다!` };
  }

  function applyGuidedCourseCompletionBonus(profile, nowMs, totalWordCount) {
    const now = nowMs || Date.now();
    const todayKey = getDateKey(now);
    const prevLevel = getLevelInfo(profile.xp).level;
    const log = ensureDailyLog(profile, now);

    if (profile.lastGuidedCourseBonusDate === todayKey) {
      return {
        xpGained: 0,
        coinsGained: 0,
        alreadyClaimed: true,
        leveledUp: false,
        newLevel: prevLevel,
        newBadges: []
      };
    }

    profile.lastGuidedCourseBonusDate = todayKey;
    const xpGained = 100;
    const coinsGained = 50;
    profile.xp = (profile.xp || 0) + xpGained;
    profile.coins = (profile.coins || 0) + coinsGained;
    log.xpEarned += xpGained;

    const newLevel = getLevelInfo(profile.xp).level;
    const newBadges = evaluateBadges(profile, totalWordCount, {});
    return {
      xpGained,
      coinsGained,
      alreadyClaimed: false,
      leveledUp: newLevel > prevLevel,
      newLevel,
      newBadges
    };
  }

  /**
   * V5-02: Centralized per-student, per-day minigame bonus coin reward manager.
   * - gameCategory: 'bingo' | 'puzzle'
   * - Tiered daily cap: 1st clear = +20 coins, 2nd clear = +5 coins, 3rd+ = 0 coins (record only).
   * Prevents coin farming via repeated early-practice minigames.
   */
  function applyMinigameBonus(profile, gameCategory, nowMs) {
    const now = nowMs || Date.now();
    const category = gameCategory === 'bingo' ? 'bingo' : 'puzzle';
    const log = ensureDailyLog(profile, now);
    if (!log.minigameClears || typeof log.minigameClears !== 'object') {
      log.minigameClears = { bingo: 0, puzzle: 0 };
    }
    if (!log.minigameCoins || typeof log.minigameCoins !== 'object') {
      log.minigameCoins = { bingo: 0, puzzle: 0 };
    }

    const prevClears = log.minigameClears[category] || 0;
    const coinsGained = prevClears < MINIGAME_BONUS_TIERS.length ? MINIGAME_BONUS_TIERS[prevClears] : 0;
    const nextClears = prevClears + 1;

    log.minigameClears[category] = nextClears;
    log.minigameCoins[category] = (log.minigameCoins[category] || 0) + coinsGained;
    profile.coins = (profile.coins || 0) + coinsGained;

    const label = category === 'bingo' ? '빙고' : '퍼즐';
    const capped = coinsGained === 0;
    const reason = capped
      ? `오늘 ${label} 보너스 코인 일일 상한(${MINIGAME_BONUS_TIERS.length}회)에 도달했습니다 (플레이 기록만 저장)`
      : `오늘 ${nextClears}회차 ${label} 클리어 보너스 (+${coinsGained} 코인 · 일일 ${nextClears}/${MINIGAME_BONUS_TIERS.length}회)`;

    return {
      category,
      coinsGained,
      clearCountToday: nextClears,
      dailyLimit: MINIGAME_BONUS_TIERS.length,
      capped,
      reason
    };
  }

  const api = {
    STAGE_BASE_XP,
    MODE_MULTIPLIER,
    MODE_LABELS,
    MINIGAME_BONUS_TIERS,
    RECOVERY_BONUS_XP,
    MAX_FREE_PRACTICE_XP_HITS_PER_DAY,
    BADGES,
    SHOP_ITEMS,
    createInitialProfile,
    xpRequiredForLevel,
    getLevelInfo,
    getIsoWeekKey,
    getDateKey,
    updateStreak,
    ensureDailyLog,
    recordLearningAttendanceAction,
    applyAnswerReward,
    applyBossVictory,
    applyGuidedCourseCompletionBonus,
    applyMinigameBonus,
    evaluateBadges,
    buyShopItem
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Rewards = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
