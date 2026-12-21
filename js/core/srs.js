(function (root) {
  'use strict';

  const MINUTE_MS = 60 * 1000;
  const DAY_MS = 24 * 60 * 60 * 1000;

  // 8-stage Spaced Repetition System
  // 0: 신규 -> 1: 10분 -> 2: 1일 -> 3: 3일 -> 4: 7일 -> 5: 14일 -> 6: 30일 -> 7: 졸업
  const STAGES = [
    { stage: 0, key: 'new', label: '신규', shortLabel: '신규', intervalMs: 0, color: '#64748B' },
    { stage: 1, key: '10m', label: '10분', shortLabel: '10분', intervalMs: 10 * MINUTE_MS, color: '#EA580C' },
    { stage: 2, key: '1d', label: '1일', shortLabel: '1일', intervalMs: 1 * DAY_MS, color: '#D97706' },
    { stage: 3, key: '3d', label: '3일', shortLabel: '3일', intervalMs: 3 * DAY_MS, color: '#CA8A04' },
    { stage: 4, key: '7d', label: '7일', shortLabel: '7일', intervalMs: 7 * DAY_MS, color: '#2563EB' },
    { stage: 5, key: '14d', label: '14일', shortLabel: '14일', intervalMs: 14 * DAY_MS, color: '#4F46E5' },
    { stage: 6, key: '30d', label: '30일', shortLabel: '30일', intervalMs: 30 * DAY_MS, color: '#7C3AED' },
    { stage: 7, key: 'graduated', label: '졸업', shortLabel: '졸업', intervalMs: null, color: '#059669' }
  ];

  // C-02: Target stage after succeeding on a 10-minute relearning check following a wrong answer
  // 0(신규), 1(10분), 2(1일), 3(3일) -> Stage 2 (1일)
  // 4(7일) -> Stage 3 (3일)
  // 5(14일) -> Stage 3 (3일; safe 3~7d re-consolidation)
  // 6(30일), 7(졸업) -> Stage 4 (7일)
  function getRelearningTargetStage(stageAtWrong) {
    if (stageAtWrong <= 3) return 2;
    if (stageAtWrong === 4) return 3;
    if (stageAtWrong === 5) return 3;
    return 4;
  }

  function getDateKey(ts) {
    const d = new Date(ts || Date.now());
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function getEndOfTodayMs(nowMs) {
    const d = new Date(nowMs || Date.now());
    d.setHours(23, 59, 59, 999);
    return d.getTime();
  }

  function getStartOfTomorrowMs(nowMs) {
    const d = new Date(nowMs || Date.now());
    d.setHours(24, 0, 0, 0);
    return d.getTime();
  }

  function createInitialProgress(wordId) {
    return {
      wordId,
      stage: 0,
      nextReviewAt: null,
      lastReviewedAt: null,
      correctCount: 0,
      wrongCount: 0,
      consecutiveCorrect: 0,
      needsRecoveryBonus: false,
      relearningTargetStage: null,
      lastWrongStage: null,
      lastRevengeBonusDate: null,
      intensive: false,
      diagnosedAt: null,
      lastDiagnosis: null,
      todayXpHits: 0,
      todayXpDate: null
    };
  }

  function ensureProgress(progressMap, wordId) {
    if (!progressMap[wordId]) {
      progressMap[wordId] = createInitialProgress(wordId);
    }
    return progressMap[wordId];
  }

  function shuffle(array, rng) {
    const copy = [...array];
    const rand = typeof rng === 'function' ? rng : Math.random;
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const tmp = copy[i];
      copy[i] = copy[j];
      copy[j] = tmp;
    }
    return copy;
  }

  function isWordDueNow(progress, nowMs) {
    const now = nowMs || Date.now();
    if (!progress || progress.stage === 0 || progress.stage >= 7) return false;
    if (!progress.nextReviewAt) return true;
    return progress.nextReviewAt <= now;
  }

  function isWordScheduledLaterToday(progress, nowMs) {
    const now = nowMs || Date.now();
    if (!progress || progress.stage === 0 || progress.stage >= 7) return false;
    if (!progress.nextReviewAt) return false;
    return progress.nextReviewAt > now && progress.nextReviewAt <= getEndOfTodayMs(now);
  }

  function isWordDueToday(progress, nowMs) {
    return isWordDueNow(progress, nowMs) || isWordScheduledLaterToday(progress, nowMs);
  }

  /**
   * C-01: Split today's review queue into:
   * - dueNow: eligible for official review & stage progression right now
   * - upcomingToday: scheduled later today (waiting for nextReviewAt)
   * - totalRemainingToday: dueNow + upcomingToday
   */
  function getReviewQueueBuckets(words, progressMap, nowMs, rng) {
    const now = nowMs || Date.now();
    const dueNow = [];
    const upcomingToday = [];

    for (const word of words) {
      const p = progressMap[word.id];
      if (!p || p.stage === 0 || p.stage >= 7) continue;
      if (isWordDueNow(p, now)) {
        dueNow.push(word);
      } else if (isWordScheduledLaterToday(p, now)) {
        upcomingToday.push(word);
      }
    }

    upcomingToday.sort((a, b) => (progressMap[a.id].nextReviewAt || 0) - (progressMap[b.id].nextReviewAt || 0));
    const earliestUpcomingAt = upcomingToday.length > 0 ? progressMap[upcomingToday[0].id].nextReviewAt : null;

    return {
      dueNow: shuffle(dueNow, rng),
      upcomingToday,
      totalRemainingToday: dueNow.length + upcomingToday.length,
      earliestUpcomingAt
    };
  }

  /**
   * Apply a review answer to a word's SRS state.
   *
   * C-01: If a word is in stages 1..6 and nextReviewAt > now, treat as early free practice:
   *       no stage progression, no interval overwrite, no official XP.
   * C-02: Wrong answers enter 10-minute relearning (stage 1) with an explicit conservative
   *       relearningTargetStage so long-term words never jump straight back to 30d/14d.
   * I-03: Report graduatedIntensive when 3 consecutive official correct answers clear intensive flag.
   */
  function applyReview(progress, isCorrect, nowMs, options) {
    const now = nowMs || Date.now();
    const opts = options || {};
    const hintUsed = Boolean(opts.hintUsed);
    const allHinted = Boolean(opts.allHinted);
    const prevStage = progress.stage || 0;
    const isDueNow = prevStage === 0 || isWordDueNow(progress, now);
    const isEarlyPractice = prevStage >= 1 && prevStage <= 6 && !isDueNow;
    const hadRecoveryBonus = Boolean(progress.needsRecoveryBonus);
    const wasIntensive = Boolean(progress.intensive);

    // V5-03: Full-hint completion (e.g. every letter hinted in puzzle) MUST NOT count as
    // independent recall or advance SRS stage!
    if (isCorrect && allHinted) {
      const assistedProg = {
        ...progress,
        assistedPracticeCount: (progress.assistedPracticeCount || 0) + 1,
        lastAnswerHintUsed: true
      };
      return {
        progress: assistedProg,
        prevStage,
        newStage: prevStage,
        wasDueNow: false,
        wasDue: false,
        isEarlyPractice: false,
        isAssistedPractice: true,
        hintUsed: true,
        allHinted: true,
        recoveredFromWrong: false,
        becameIntensive: false,
        graduatedIntensive: false,
        graduatedNow: false,
        nextReviewAt: progress.nextReviewAt
      };
    }

    // C-01: Early practice before scheduled nextReviewAt -> keep SRS state untouched
    if (isEarlyPractice) {
      return {
        progress: { ...progress },
        prevStage,
        newStage: prevStage,
        wasDueNow: false,
        wasDue: false,
        isEarlyPractice: true,
        isAssistedPractice: false,
        hintUsed,
        allHinted: false,
        recoveredFromWrong: false,
        becameIntensive: false,
        graduatedIntensive: false,
        graduatedNow: false,
        nextReviewAt: progress.nextReviewAt
      };
    }

    const updated = { ...progress };
    updated.lastReviewedAt = now;
    updated.lastAnswerHintUsed = hintUsed;

    if (isCorrect) {
      updated.correctCount = (updated.correctCount || 0) + 1;
      if (hintUsed) {
        updated.assistedCorrectCount = (updated.assistedCorrectCount || 0) + 1;
      } else {
        updated.independentCorrectCount = (updated.independentCorrectCount || 0) + 1;
      }
      updated.consecutiveCorrect = (updated.consecutiveCorrect || 0) + 1;

      let nextStage = prevStage;
      if (prevStage === 0) {
        nextStage = 1; // 신규 -> 10분
      } else if (prevStage === 7) {
        nextStage = 7; // 졸업 유지
      } else if (typeof updated.relearningTargetStage === 'number') {
        // C-02: Complete 10-minute relearning into conservative target interval
        nextStage = updated.relearningTargetStage;
        updated.relearningTargetStage = null;
      } else {
        nextStage = Math.min(7, prevStage + 1);
      }

      updated.stage = nextStage;
      const stageDef = STAGES[nextStage];
      updated.nextReviewAt = nextStage === 7 ? null : now + stageDef.intervalMs;

      if (hadRecoveryBonus) {
        updated.needsRecoveryBonus = false;
      }

      // I-03: Graduate from intensive list after 3 consecutive correct official answers
      if (updated.intensive && updated.consecutiveCorrect >= 3) {
        updated.intensive = false;
      }
    } else {
      updated.wrongCount = (updated.wrongCount || 0) + 1;
      updated.consecutiveCorrect = 0;

      // C-02: Compute conservative relearning target stage
      const computedTarget = getRelearningTargetStage(prevStage);
      if (typeof updated.relearningTargetStage === 'number') {
        updated.relearningTargetStage = Math.min(updated.relearningTargetStage, 2);
      } else {
        updated.relearningTargetStage = computedTarget;
      }
      updated.lastWrongStage = prevStage;

      // Enter 10-minute relearning loop
      updated.stage = 1;
      updated.nextReviewAt = now + 10 * MINUTE_MS;
      updated.needsRecoveryBonus = true;

      // 2+ wrong answers -> Intensive Attack List
      if (updated.wrongCount >= 2) {
        updated.intensive = true;
      }
    }

    return {
      progress: updated,
      prevStage,
      newStage: updated.stage,
      wasDueNow: isDueNow,
      wasDue: isDueNow,
      isEarlyPractice: false,
      isAssistedPractice: false,
      hintUsed,
      allHinted: false,
      recoveredFromWrong: isCorrect && hadRecoveryBonus && isDueNow,
      becameIntensive: !wasIntensive && Boolean(updated.intensive),
      graduatedIntensive: wasIntensive && !updated.intensive,
      graduatedNow: prevStage < 7 && updated.stage === 7,
      nextReviewAt: updated.nextReviewAt
    };
  }

  /**
   * Diagnostic mode placement for existing/imported words.
   * rating: 'unknown' | 'fuzzy' | 'known'
   *
   * I-02:
   * - 'unknown': Stage 1 (10-min), immediately due now for today's review queue
   * - 'fuzzy': Stage 2 (1-day), scheduled strictly for tomorrow (next day verification guaranteed; cannot jump to 3d in 10 mins)
   * - 'known': Stage 4 (7-day), spread across 5~8 days to prevent review avalanche
   */
  function applyDiagnostic(progress, rating, nowMs, spreadIndex) {
    const now = nowMs || Date.now();
    const updated = { ...progress };
    updated.diagnosedAt = now;
    updated.lastDiagnosis = rating;
    updated.lastReviewedAt = now;
    updated.relearningTargetStage = null;

    if (rating === 'unknown') {
      updated.stage = 1;
      updated.nextReviewAt = now;
      updated.relearningTargetStage = 2; // After succeeding on 10m check, move to 1 day
      updated.needsRecoveryBonus = true;
      updated.wrongCount = Math.max(updated.wrongCount || 0, 1);
      updated.consecutiveCorrect = 0;
    } else if (rating === 'fuzzy') {
      updated.stage = 2;
      updated.nextReviewAt = getStartOfTomorrowMs(now); // Guaranteed next-day check
      updated.needsRecoveryBonus = false;
      updated.consecutiveCorrect = 0;
    } else {
      updated.stage = 4;
      const offsetDays = typeof spreadIndex === 'number' ? 5 + (spreadIndex % 4) : 7;
      updated.nextReviewAt = now + offsetDays * DAY_MS;
      updated.needsRecoveryBonus = false;
      updated.correctCount = Math.max(updated.correctCount || 0, 1);
      updated.consecutiveCorrect = Math.max(updated.consecutiveCorrect || 0, 1);
    }

    return updated;
  }

  /**
   * Build official review queue: ONLY words whose nextReviewAt <= now (due now), randomized.
   */
  function buildTodayReviewQueue(words, progressMap, nowMs, rng) {
    return getReviewQueueBuckets(words, progressMap, nowMs, rng).dueNow;
  }

  /**
   * I-03: Intensive Attack List strictly follows current `intensive === true` state
   * so graduating after 3 consecutive correct answers removes the word immediately.
   */
  function getIntensiveWords(words, progressMap) {
    return words
      .filter((w) => {
        const p = progressMap[w.id];
        return Boolean(p && p.intensive === true);
      })
      .sort((a, b) => {
        const pa = progressMap[a.id];
        const pb = progressMap[b.id];
        return (pb.wrongCount || 0) - (pa.wrongCount || 0);
      });
  }

  /**
   * I-02: Imported existing words that haven't been diagnosed yet must NOT enter the new-word study pool.
   */
  function isUndiagnosedImportedWord(word, progress) {
    return word && word.source === 'imported' && (!progress || !progress.diagnosedAt);
  }

  function getNewWords(words, progressMap) {
    return words.filter((w) => {
      const p = progressMap[w.id];
      if (isUndiagnosedImportedWord(w, p)) return false;
      return !p || p.stage === 0;
    });
  }

  function getUndiagnosedImportedWords(words, progressMap) {
    return words.filter((w) => isUndiagnosedImportedWord(w, progressMap[w.id]));
  }

  function getStageDistribution(words, progressMap) {
    const counts = STAGES.map((s) => ({ ...s, count: 0 }));
    for (const w of words) {
      const p = progressMap[w.id];
      const stageIdx = p ? Math.min(7, Math.max(0, p.stage || 0)) : 0;
      counts[stageIdx].count += 1;
    }
    return counts;
  }

  /**
   * Recovery progress board for imported (420) or full pack words.
   */
  function getRecoveryProgress(words, progressMap) {
    const imported = words.filter((w) => w.source === 'imported');
    const targetWords = imported.length > 0 ? imported : words;
    const isImportedScope = imported.length > 0;

    let diagnosed = 0;
    let undiagnosed = 0;
    let relearning = 0;   // stage 1-2
    let stabilizing = 0;  // stage 3-5
    let longTerm = 0;     // stage 6-7

    for (const w of targetWords) {
      const p = progressMap[w.id];
      if (p && (p.diagnosedAt || p.stage > 0)) {
        diagnosed += 1;
      } else {
        undiagnosed += 1;
      }
      const st = p ? (p.stage || 0) : 0;
      if (st === 1 || st === 2) relearning += 1;
      else if (st >= 3 && st <= 5) stabilizing += 1;
      else if (st >= 6) longTerm += 1;
    }

    const total = targetWords.length;
    return {
      isImportedScope,
      total,
      diagnosed,
      undiagnosed,
      diagnosedPercent: total > 0 ? Math.round((diagnosed / total) * 100) : 0,
      relearning,
      stabilizing,
      longTerm
    };
  }

  // I-05 & I-06: Cloze answer extraction & valid example detection
  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function isDummyExample(exampleEn) {
    const s = String(exampleEn || '').trim();
    if (!s) return true;
    if (/^Review the word\s+["']/i.test(s)) return true;
    return false;
  }

  function buildClozeRegex(targetWord, explicitAnswer) {
    const explicit = String(explicitAnswer || '').trim();
    if (explicit) {
      return new RegExp(`\\b${escapeRegExp(explicit)}\\b`, 'i');
    }
    const word = String(targetWord || '').trim();
    if (!word) return null;
    if (word.includes(' ')) {
      return new RegExp(escapeRegExp(word), 'i');
    }
    const stem = word.length > 4 && /[ey]$/.test(word) ? word.slice(0, -1) : word;
    return new RegExp(`\\b(${escapeRegExp(word)}[a-z]*|${escapeRegExp(stem)}(?:ed|ing|es|s|d|ied|ies|er|est)?)\\b`, 'i');
  }

  function getClozeAnswer(wordObj) {
    if (!wordObj) return '';
    if (wordObj.clozeAnswer && String(wordObj.clozeAnswer).trim()) {
      return String(wordObj.clozeAnswer).trim();
    }
    const ex = String(wordObj.exampleEn || '');
    if (!ex || isDummyExample(ex)) return '';
    const re = buildClozeRegex(wordObj.word, '');
    if (!re) return '';
    const match = ex.match(re);
    return match ? match[0] : '';
  }

  function hasValidClozeExample(wordObj) {
    if (!wordObj || isDummyExample(wordObj.exampleEn)) return false;
    const ans = getClozeAnswer(wordObj);
    if (!ans) return false;
    const re = new RegExp(escapeRegExp(ans), 'i');
    return re.test(wordObj.exampleEn);
  }

  function checkClozeAnswer(wordObj, userInput) {
    const expected = getClozeAnswer(wordObj);
    if (!expected) return false;
    const norm = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
    return norm(userInput) === norm(expected);
  }

  function formatRelativeDue(nextReviewAt, stage, nowMs) {
    const now = nowMs || Date.now();
    if (stage === 0) return '미학습 (신규)';
    if (stage === 7) return '졸업 완료';
    if (!nextReviewAt) return '지금 복습 가능';
    const diff = nextReviewAt - now;
    if (diff <= 0) return '지금 복습 가능';
    const mins = Math.ceil(diff / MINUTE_MS);
    if (mins < 60) return `${mins}분 후`;
    const hours = Math.ceil(mins / 60);
    if (hours < 24) return `${hours}시간 후`;
    const days = Math.ceil(diff / DAY_MS);
    return `${days}일 후`;
  }

  const api = {
    MINUTE_MS,
    DAY_MS,
    STAGES,
    getRelearningTargetStage,
    getDateKey,
    getEndOfTodayMs,
    getStartOfTomorrowMs,
    createInitialProgress,
    ensureProgress,
    shuffle,
    isWordDueNow,
    isWordScheduledLaterToday,
    isWordDueToday,
    getReviewQueueBuckets,
    applyReview,
    applyDiagnostic,
    buildTodayReviewQueue,
    getIntensiveWords,
    isUndiagnosedImportedWord,
    getNewWords,
    getUndiagnosedImportedWords,
    getStageDistribution,
    getRecoveryProgress,
    isDummyExample,
    getClozeAnswer,
    hasValidClozeExample,
    checkClozeAnswer,
    formatRelativeDue
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.SRS = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
