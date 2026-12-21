(function (root) {
  'use strict';

  function getSRS() {
    if (typeof module !== 'undefined' && module.exports) {
      return require('./srs.js');
    }
    return root.WordRecall.SRS;
  }

  /**
   * N-02 helper: strictly check if a word has actually been studied or diagnosed
   * into SRS (stage >= 1). Excludes both undiagnosed imported words and unstudied
   * stage 0 new words.
   */
  function isLearnedWord(word, progressMap) {
    if (!word || !progressMap) return false;
    const p = progressMap[word.id];
    return Boolean(p && (p.stage || 0) >= 1);
  }

  /**
   * I-01 / N-01: Auto-balance daily new words based on today's initial scheduled review load.
   * - 0..60 due today  -> max 30 new
   * - 61..100 due      -> max 20 new
   * - 101..150 due     -> max 10 new
   * - 151+ due         -> max 0 new (review-only recovery day)
   * Explicitly honors userDailyNewTarget === 0 without falsy fallback!
   */
  function calculateRecommendedNewTarget(dueTodayCount, userDailyNewTarget) {
    const due = Math.max(0, Number(dueTodayCount) || 0);
    const userCap =
      typeof userDailyNewTarget === 'number' && !Number.isNaN(userDailyNewTarget)
        ? Math.max(0, Math.floor(userDailyNewTarget))
        : 30;

    let loadCap = 30;
    let loadReason = '여유 있는 복습량 (최대 30개 신규 가능)';
    if (due >= 151) {
      loadCap = 0;
      loadReason = '오늘 최초 복습량 151개 이상 — 복습 집중을 위해 오늘 신규 상한 0개로 고정';
    } else if (due >= 101) {
      loadCap = 10;
      loadReason = '오늘 최초 복습량 101~150개 — 과부하 방지를 위해 오늘 신규 상한 10개로 고정';
    } else if (due >= 61) {
      loadCap = 20;
      loadReason = '오늘 최초 복습량 61~100개 — 오늘 신규 상한 20개로 고정';
    }

    const effectiveTarget = Math.min(userCap, loadCap);
    const reason = userCap === 0 ? '사용자 설정: 신규 0개 (복습 전용 모드)' : loadReason;

    return {
      userCap,
      loadCap,
      effectiveTarget,
      reason
    };
  }

  function buildSetsFromIds(selectedNewIds) {
    const sets = [];
    const totalSlots = Math.max(3, Math.ceil(selectedNewIds.length / 10));
    for (let i = 0; i < totalSlots; i++) {
      sets.push({
        index: i,
        label: `신규 세트 ${i + 1}`,
        wordIds: selectedNewIds.slice(i * 10, (i + 1) * 10),
        studied: false,
        miniTestPassed: false,
        bestScore: 0
      });
    }
    return sets;
  }

  /**
   * Daily Structure Manager:
   * N-01: Lock the day's initial review-load new-word cap (`initialDueTodayCount` & `lockedNewCap`)
   * on first calculation for that date/pack so completing reviews NEVER automatically inflates
   * today's new word allocation. Extra new words are added ONLY when explicitly requested via
   * `requestExtraNewSet()`.
   */
  function ensureDailyRoutine(state, words, nowMs, forceRebuildSets) {
    const SRS = getSRS();
    const today = SRS.getDateKey(nowMs);
    const packId = state.activePackId;
    const progressMap = state.packs[packId].progress;

    const buckets = SRS.getReviewQueueBuckets(words, progressMap, nowMs);
    const userTarget =
      state.settings && typeof state.settings.dailyNewTarget === 'number'
        ? state.settings.dailyNewTarget
        : 30;

    const isSameDayAndPack =
      state.dailyRoutine &&
      state.dailyRoutine.date === today &&
      state.dailyRoutine.packId === packId;

    if (isSameDayAndPack) {
      const prev = state.dailyRoutine;
      if (!Array.isArray(prev.sets)) prev.sets = [];
      for (const s of prev.sets) {
        if (s && !Array.isArray(s.wordIds)) s.wordIds = [];
      }
      if (!Array.isArray(prev.todayWrongIds)) prev.todayWrongIds = [];
      if (!Array.isArray(prev.todayNewTouchedIds)) prev.todayNewTouchedIds = [];
      // N-01 Two-way load guard (high-water mark for today's review load):
      // - Finishing reviews lowers buckets.totalRemainingToday, so baseline never drops (cap never auto-rises!)
      // - Running diagnosis INCREASES buckets.totalRemainingToday, so baseline rises & cap tightens downward!
      const prevBaseline =
        typeof prev.initialDueTodayCount === 'number'
          ? prev.initialDueTodayCount
          : buckets.totalRemainingToday;
      const effectiveBaselineDue = Math.max(prevBaseline, buckets.totalRemainingToday);
      const baseRec = calculateRecommendedNewTarget(effectiveBaselineDue, userTarget);
      const lockedLoadCap =
        typeof prev.lockedNewCap === 'number'
          ? Math.min(prev.lockedNewCap, baseRec.loadCap)
          : baseRec.loadCap;

      prev.initialDueTodayCount = effectiveBaselineDue;
      prev.lockedNewCap = lockedLoadCap;

      // Effective cap never rises above lockedLoadCap automatically; user or higher load can lower it
      const lockedAutoTarget = Math.min(baseRec.userCap, lockedLoadCap);
      const extraOptIn = baseRec.userCap === 0 ? 0 : Math.max(0, prev.extraNewRequested || 0);
      if (baseRec.userCap === 0) prev.extraNewRequested = 0;

      const desiredTarget = lockedAutoTarget + extraOptIn;
      prev.recommendedNewTarget = lockedAutoTarget;
      prev.loadCapReason = baseRec.reason;

      if (!forceRebuildSets) {
        // Never auto-increase allocatedNewTarget as reviews are completed!
        // Shrink unstarted sets if user lowered dailyNewTarget OR diagnosis increased review load!
        if (desiredTarget < (prev.allocatedNewTarget || 0)) {
          const anySetStarted = (prev.sets || []).some((s) => s.studied || s.miniTestPassed);
          if (!anySetStarted) {
            const newCandidates = SRS.shuffle(SRS.getNewWords(words, progressMap));
            const selected = newCandidates.slice(0, Math.min(desiredTarget, newCandidates.length)).map((w) => w.id);
            prev.sets = buildSetsFromIds(selected);
            prev.allocatedNewTarget = selected.length;
          } else {
            // Keep already-started sets intact, but drop excess words from unstarted sets
            let keptCount = 0;
            for (const s of prev.sets || []) {
              if (s.studied || s.miniTestPassed) {
                keptCount += (s.wordIds || []).length;
              } else {
                const room = Math.max(0, desiredTarget - keptCount);
                s.wordIds = (s.wordIds || []).slice(0, room);
                keptCount += s.wordIds.length;
              }
            }
            prev.allocatedNewTarget = keptCount;
          }
        }
        return prev;
      }

      // forceRebuildSets === true (e.g. user changed dailyNewTarget in settings)
      const newCandidates = SRS.shuffle(SRS.getNewWords(words, progressMap));
      const targetCount = Math.min(desiredTarget, newCandidates.length);
      const selectedNewIds = newCandidates.slice(0, targetCount).map((w) => w.id);
      prev.allocatedNewTarget = targetCount;
      prev.sets = buildSetsFromIds(selectedNewIds);
      return prev;
    }

    // Fresh day or switched pack: establish today's locked baseline from initial review load
    const initialDueTodayCount = buckets.totalRemainingToday;
    const rec = calculateRecommendedNewTarget(initialDueTodayCount, userTarget);
    const newCandidates = SRS.shuffle(SRS.getNewWords(words, progressMap));
    const targetCount = Math.min(rec.effectiveTarget, newCandidates.length);
    const selectedNewIds = newCandidates.slice(0, targetCount).map((w) => w.id);

    state.dailyRoutine = {
      date: today,
      packId,
      initialDueTodayCount,
      lockedNewCap: rec.loadCap,
      extraNewRequested: 0,
      reviewCompletedCount: 0,
      reviewClearedAt: null,
      allocatedNewTarget: targetCount,
      recommendedNewTarget: rec.effectiveTarget,
      loadCapReason: rec.reason,
      sets: buildSetsFromIds(selectedNewIds),
      todayWrongIds: [],
      todayNewTouchedIds: [],
      bossCleared: false,
      bedtimeCompleted: false,
      minMissionCompleted: false
    };

    return state.dailyRoutine;
  }

  /**
   * N-01 Opt-in: Student explicitly asks for an extra set of new words (e.g. +10)
   * after finishing their heavy review load.
   */
  function requestExtraNewSet(state, words, count, nowMs) {
    const SRS = getSRS();
    const routine = ensureDailyRoutine(state, words, nowMs, false);
    const addCount = Math.max(1, Math.min(30, Math.floor(Number(count) || 10)));
    const progressMap = state.packs[state.activePackId].progress;

    const alreadyAssigned = new Set();
    for (const s of routine.sets || []) {
      for (const id of s.wordIds || []) alreadyAssigned.add(id);
    }

    const available = SRS.shuffle(
      SRS.getNewWords(words, progressMap).filter((w) => !alreadyAssigned.has(w.id))
    ).slice(0, addCount);

    if (available.length === 0) {
      return { ok: false, addedCount: 0, error: '추가할 수 있는 미학습 신규 단어가 더 이상 없습니다.' };
    }

    const pickedIds = available.map((w) => w.id);
    // Fill an empty unstarted set slot first, or append a new set
    const emptySlot = (routine.sets || []).find((s) => (!s.wordIds || s.wordIds.length === 0) && !s.studied && !s.miniTestPassed);
    if (emptySlot) {
      emptySlot.wordIds = pickedIds;
      emptySlot.studied = false;
      emptySlot.miniTestPassed = false;
      emptySlot.bestScore = 0;
    } else {
      const nextIdx = (routine.sets || []).length;
      routine.sets.push({
        index: nextIdx,
        label: `추가 신규 세트 ${nextIdx + 1}`,
        wordIds: pickedIds,
        studied: false,
        miniTestPassed: false,
        bestScore: 0
      });
    }

    routine.extraNewRequested = (routine.extraNewRequested || 0) + pickedIds.length;
    routine.allocatedNewTarget = (routine.allocatedNewTarget || 0) + pickedIds.length;
    return { ok: true, addedCount: pickedIds.length, routine };
  }

  function recordDailyAnswer(routine, wordId, isCorrect, wasNew) {
    if (!routine) return;
    if (wasNew && !routine.todayNewTouchedIds.includes(wordId)) {
      routine.todayNewTouchedIds.push(wordId);
    }
    if (!wasNew && isCorrect) {
      routine.reviewCompletedCount = (routine.reviewCompletedCount || 0) + 1;
    }
    if (!isCorrect && !routine.todayWrongIds.includes(wordId)) {
      routine.todayWrongIds.push(wordId);
    }
  }

  /**
   * N-02: Boss Queue (Daily & Weekly)
   * STRICTLY excludes undiagnosed imported words and unstudied (stage 0) new words.
   * If fewer learned words exist than target size, returns only the available learned words
   * (or [] when 0 learned words exist — caller skips or shows friendly notice).
   */
  function buildBossQueue(words, progressMap, routine, isWeekly, nowMs) {
    const SRS = getSRS();
    const wordById = new Map(words.map((w) => [w.id, w]));
    const picked = new Map();

    const tryAdd = (w, limit) => {
      if (!w || picked.size >= limit) return;
      if (!isLearnedWord(w, progressMap)) return;
      if (!picked.has(w.id)) picked.set(w.id, w);
    };

    if (isWeekly) {
      for (const w of SRS.getIntensiveWords(words, progressMap)) {
        tryAdd(w, 10);
      }
      const studied = words
        .filter((w) => isLearnedWord(w, progressMap))
        .sort((a, b) => (progressMap[b.id].wrongCount || 0) - (progressMap[a.id].wrongCount || 0));
      for (const w of studied) {
        tryAdd(w, 15);
      }
      return SRS.shuffle(Array.from(picked.values()));
    }

    // Daily boss: today's wrong -> intensive -> due now -> other learned words (never stage 0!)
    const wrongIds = (routine && routine.todayWrongIds) || [];
    for (const id of wrongIds) {
      tryAdd(wordById.get(id), 12);
    }
    for (const w of SRS.getIntensiveWords(words, progressMap)) {
      tryAdd(w, 12);
    }
    if (picked.size < 6) {
      for (const w of SRS.buildTodayReviewQueue(words, progressMap, nowMs)) {
        tryAdd(w, 8);
      }
    }
    if (picked.size < 5) {
      const otherLearned = words
        .filter((w) => isLearnedWord(w, progressMap))
        .sort((a, b) => (progressMap[b.id].wrongCount || 0) - (progressMap[a.id].wrongCount || 0));
      for (const w of otherLearned) {
        tryAdd(w, 6);
      }
    }

    return SRS.shuffle(Array.from(picked.values()));
  }

  /**
   * N-02: Bedtime 5-Minute Evening Review Queue
   * STRICTLY draws only from already-learned words (stage >= 1).
   * Never leaks undiagnosed or unstudied stage 0 words!
   */
  function buildBedtimeQueue(words, progressMap, routine, nowMs) {
    const SRS = getSRS();
    const wordById = new Map(words.map((w) => [w.id, w]));
    const picked = new Map();

    const tryAdd = (w, limit) => {
      if (!w || picked.size >= limit) return;
      if (!isLearnedWord(w, progressMap)) return;
      if (!picked.has(w.id)) picked.set(w.id, w);
    };

    for (const id of (routine && routine.todayWrongIds) || []) {
      tryAdd(wordById.get(id), 18);
    }
    for (const w of SRS.buildTodayReviewQueue(words, progressMap, nowMs)) {
      tryAdd(w, 18);
    }
    for (const id of (routine && routine.todayNewTouchedIds) || []) {
      tryAdd(wordById.get(id), 18);
    }
    for (const w of SRS.getIntensiveWords(words, progressMap)) {
      tryAdd(w, 18);
    }
    if (picked.size < 8) {
      const learnedFallback = words
        .filter((w) => isLearnedWord(w, progressMap))
        .sort((a, b) => (progressMap[b.id].lastReviewedAt || 0) - (progressMap[a.id].lastReviewedAt || 0));
      for (const w of learnedFallback) {
        tryAdd(w, 12);
      }
    }

    return SRS.shuffle(Array.from(picked.values()));
  }

  /**
   * Busy-Day 5-Minute Minimum Mission Queue (오늘의 최소 미션)
   * Respects `allowNew` (false when userDailyNewTarget === 0) and NEVER leaks
   * undiagnosed imported words.
   */
  function buildMinimumMissionQueue(words, progressMap, nowMs, options) {
    const SRS = getSRS();
    const opts = options || {};
    const allowNew = opts.allowNew !== false;
    const picked = new Map();

    const tryAddLearned = (w) => {
      if (!w || picked.size >= 8) return;
      if (!isLearnedWord(w, progressMap)) return;
      if (!picked.has(w.id)) picked.set(w.id, w);
    };

    for (const w of SRS.buildTodayReviewQueue(words, progressMap, nowMs)) {
      tryAddLearned(w);
    }
    for (const w of SRS.getIntensiveWords(words, progressMap)) {
      tryAddLearned(w);
    }
    if (picked.size < 8 && allowNew) {
      for (const w of SRS.shuffle(SRS.getNewWords(words, progressMap))) {
        if (picked.size < 8 && !picked.has(w.id)) picked.set(w.id, w);
      }
    }
    if (picked.size < 8) {
      const otherLearned = words
        .filter((w) => isLearnedWord(w, progressMap))
        .sort((a, b) => (progressMap[b.id].wrongCount || 0) - (progressMap[a.id].wrongCount || 0));
      for (const w of otherLearned) {
        tryAddLearned(w);
      }
    }

    return SRS.shuffle(Array.from(picked.values()));
  }

  /**
   * Stage-end random game & drill activities drawn from the Arena catalog.
   * After every major daily stage completes, one activity is randomly picked
   * (without back-to-back repeats) using a mix of recently practiced + previously learned words.
   */
  const STAGE_GAME_ACTIVITIES = [
    { id: 'bingo', kind: 'minigame_bingo', icon: '🎯', label: '영어 단어 빙고', shortLabel: '🎲 빙고', minWords: 9, targetCount: 9, size: 3 },
    { id: 'crossword', kind: 'minigame_puzzle', subGame: 'crossword', icon: '🧩', label: '가로세로 낱말 퍼즐', shortLabel: '🎲 낱말퍼즐', minWords: 3, targetCount: 5, singleWordOnly: true },
    { id: 'puzzle_scramble', kind: 'minigame_puzzle', subGame: 'scramble', icon: '🔤', label: '알파벳 조립 퍼즐', shortLabel: '🎲 알파벳조립', minWords: 2, targetCount: 4, singleWordOnly: true },
    { id: 'word_search', kind: 'minigame_puzzle', subGame: 'search', icon: '🔎', label: '숨은 단어 찾기', shortLabel: '🎲 단어찾기', minWords: 3, targetCount: 4, singleWordOnly: true, gridSize: 9 },
    { id: 'flashcard', kind: 'training', mode: 'flashcard', icon: '🃏', label: '플래시카드 꺼내기', shortLabel: '🎲 플래시카드', minWords: 2, targetCount: 5 },
    { id: 'choice', kind: 'training', mode: 'choice', icon: '🎯', label: '뜻 고르기', shortLabel: '🎲 뜻고르기', minWords: 2, targetCount: 5 },
    { id: 'cloze', kind: 'training', mode: 'cloze', icon: '✏️', label: '예문 빈칸', shortLabel: '🎲 예문빈칸', minWords: 2, targetCount: 5, requireCloze: true },
    { id: 'spelling', kind: 'training', mode: 'spelling', icon: '⌨️', label: '철자 타이핑', shortLabel: '🎲 철자타이핑', minWords: 2, targetCount: 5 },
    { id: 'dictation', kind: 'training', mode: 'dictation', icon: '🎧', label: '딕테이션 (듣고 쓰기)', shortLabel: '🎲 딕테이션', minWords: 2, targetCount: 5 },
    { id: 'shadowing', kind: 'training', mode: 'shadowing', icon: '🎙️', label: '쉐도잉 (따라 말하기)', shortLabel: '🎲 쉐도잉', minWords: 2, targetCount: 4 }
  ];

  /**
   * Build the word subset for a stage-end random game/drill.
   * - STRICTLY draws from already-learned/graduated words (buildMinigamePool: never undiagnosed or stage 0).
   * - Mixes a portion of recently studied stage words (`recentWordIds`) together with previously learned words.
   */
  function buildStageBonusWords(words, progressMap, options) {
    const SRS = getSRS();
    const opts = options || {};
    const targetCount = Math.max(1, opts.targetCount || 5);
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;

    const shuffleWithRng = (arr) => {
      const copy = arr.slice();
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(rng() * (i + 1));
        const t = copy[i];
        copy[i] = copy[j];
        copy[j] = t;
      }
      return copy;
    };

    let eligible = buildMinigamePool(words, progressMap);
    if (opts.singleWordOnly) {
      eligible = eligible.filter((w) => /^[a-zA-Z]{3,11}$/.test(String(w.word || '').trim()));
    }
    if (opts.requireCloze) {
      eligible = eligible.filter((w) => SRS.hasValidClozeExample(w));
    }
    if (eligible.length === 0) return [];

    const recentIdSet = new Set(Array.isArray(opts.recentWordIds) ? opts.recentWordIds : []);
    const recentLearned = shuffleWithRng(eligible.filter((w) => recentIdSet.has(w.id)));
    const olderLearned = shuffleWithRng(eligible.filter((w) => !recentIdSet.has(w.id)));

    const picked = [];
    if (recentLearned.length > 0 && olderLearned.length > 0) {
      // Blend ~60% from just-learned stage words + ~40% from previously learned words
      const desiredRecent = Math.min(recentLearned.length, Math.max(1, Math.ceil(targetCount * 0.6)));
      picked.push(...recentLearned.slice(0, desiredRecent));
      const remain = targetCount - picked.length;
      if (remain > 0) picked.push(...olderLearned.slice(0, remain));
      // Top up from remaining recent words if older pool was smaller than remain
      if (picked.length < targetCount) {
        picked.push(...recentLearned.slice(desiredRecent, desiredRecent + (targetCount - picked.length)));
      }
    } else {
      const combined = recentLearned.length > 0 ? recentLearned : olderLearned;
      picked.push(...combined.slice(0, targetCount));
    }

    return shuffleWithRng(picked);
  }

  /**
   * Randomly pick one eligible Arena game/drill to run right after a stage finishes.
   * Avoids repeating activities already played earlier in the same guided course.
   */
  function pickStageInterleaveActivity(words, progressMap, options) {
    const opts = options || {};
    const rng = typeof opts.rng === 'function' ? opts.rng : Math.random;
    const usedSet = new Set(Array.isArray(opts.usedActivityIds) ? opts.usedActivityIds : []);
    const lastId = opts.lastActivityId || null;
    const recentWordIds = Array.isArray(opts.recentWordIds) ? opts.recentWordIds : [];

    const candidates = [];
    for (const act of STAGE_GAME_ACTIVITIES) {
      const pickedWords = buildStageBonusWords(words, progressMap, {
        recentWordIds,
        targetCount: act.targetCount,
        singleWordOnly: Boolean(act.singleWordOnly),
        requireCloze: Boolean(act.requireCloze),
        rng
      });
      if (pickedWords.length >= act.minWords) {
        candidates.push({ act, words: pickedWords });
      }
    }

    if (candidates.length === 0) return null;

    // Prefer activities not yet used in today's course, else any except the immediately previous one
    let pool = candidates.filter((c) => !usedSet.has(c.act.id));
    if (pool.length === 0) {
      pool = candidates.filter((c) => c.act.id !== lastId);
    }
    if (pool.length === 0) pool = candidates;

    const chosen = pool[Math.floor(rng() * pool.length)];
    const stagePrefix = opts.stagePrefix ? `${opts.stagePrefix} · ` : '';

    return {
      activityId: chosen.act.id,
      kind: chosen.act.kind,
      mode: chosen.act.mode || null,
      subGame: chosen.act.subGame || null,
      size: chosen.act.size || null,
      gridSize: chosen.act.gridSize || null,
      icon: chosen.act.icon,
      label: chosen.act.label,
      shortLabel: chosen.act.shortLabel,
      title: `${stagePrefix}${chosen.act.icon} ${chosen.act.label} (배운 단어 포함)`,
      words: chosen.words
    };
  }

  /**
   * Build the ordered end-to-end daytime Guided Course pipeline.
   * - Bedtime 5-min review is separated as a dedicated Evening Mission (only included if opts.includeBedtime === true).
   * - When opts.includeStageGames === true, interleaves a random Arena game/drill step
   *   after every major stage (Review, each New Set Mini-Test, and Boss Battle) with learned words!
   * - Boss step is omitted if there are neither learned words nor pending new sets to learn.
   */
  function buildGuidedCourseSteps(words, progressMap, routine, nowMs, options) {
    const SRS = getSRS();
    const opts = options || {};
    const includeStageGames = Boolean(opts.includeStageGames);
    const steps = [];
    const dueNow = SRS.buildTodayReviewQueue(words, progressMap, nowMs);

    if (dueNow.length > 0) {
      steps.push({
        id: 'review',
        kind: 'review',
        shortLabel: '복습',
        title: `1단계 · 오늘의 복습 (${dueNow.length}단어)`
      });
      if (includeStageGames) {
        steps.push({
          id: 'stage-game-review',
          kind: 'stage_game',
          afterStage: 'review',
          stagePrefix: '1단계 마무리 게임·훈련',
          shortLabel: '🎲 랜덤게임',
          title: '1단계 마무리 · 랜덤 게임·훈련'
        });
      }
    }

    const sets = (routine && routine.sets) || [];
    let pendingSetCount = 0;
    for (const s of sets) {
      if (!s.wordIds || s.wordIds.length === 0) continue;
      if (s.miniTestPassed) continue;
      pendingSetCount += 1;
      if (!s.studied) {
        steps.push({
          id: `set-study-${s.index}`,
          kind: 'set_study',
          setIndex: s.index,
          shortLabel: `세트${s.index + 1} 보기`,
          title: `2단계 · ${s.label} 익히기 (${s.wordIds.length}단어)`
        });
      }
      steps.push({
        id: `set-test-${s.index}`,
        kind: 'set_test',
        setIndex: s.index,
        shortLabel: `세트${s.index + 1} 시험`,
        title: `2단계 · ${s.label} 미니 테스트`
      });
      if (includeStageGames) {
        steps.push({
          id: `stage-game-set-${s.index}`,
          kind: 'stage_game',
          afterStage: 'set_test',
          setIndex: s.index,
          stagePrefix: `세트${s.index + 1} 마무리 게임·훈련`,
          shortLabel: '🎲 랜덤훈련',
          title: `2단계(세트${s.index + 1}) 마무리 · 랜덤 게임·훈련`
        });
      }
    }

    const bossNow = buildBossQueue(words, progressMap, routine, false, nowMs);
    if ((!routine || !routine.bossCleared) && (bossNow.length > 0 || pendingSetCount > 0)) {
      steps.push({
        id: 'boss',
        kind: 'boss',
        shortLabel: '보스전',
        title: '3단계 · 틀린 단어 일일 보스전'
      });
      if (includeStageGames) {
        steps.push({
          id: 'stage-game-boss',
          kind: 'stage_game',
          afterStage: 'boss',
          stagePrefix: '3단계 피날레 게임·훈련',
          shortLabel: '🎲 피날레',
          title: '3단계 마무리 · 랜덤 게임·훈련'
        });
      }
    }

    if (opts.includeBedtime && (!routine || !routine.bedtimeCompleted)) {
      const bedtimeNow = buildBedtimeQueue(words, progressMap, routine, nowMs);
      if (bedtimeNow.length > 0 || pendingSetCount > 0) {
        steps.push({
          id: 'bedtime',
          kind: 'bedtime',
          shortLabel: '저녁 5분',
          title: '저녁 미션 · 자기 전 5분 복습'
        });
      }
    }

    return steps;
  }

  /**
   * Build completion summary guidance after Guided Course finishes:
   * clearly notifies the student about remaining scheduled (upcomingToday / dueNow) reviews
   * and any unmet steps (mini-test < 70% or boss defeat).
   */
  function buildCourseFinishSummary(words, progressMap, routine, nowMs, unmetSteps) {
    const SRS = getSRS();
    const buckets = SRS.getReviewQueueBuckets(words, progressMap, nowMs);
    const earliestUpcomingText = buckets.earliestUpcomingAt
      ? SRS.formatRelativeDue(buckets.earliestUpcomingAt, 1, nowMs)
      : '';
    const unmet = Array.isArray(unmetSteps) ? unmetSteps : [];
    const hasRemainingScheduled = buckets.dueNow.length > 0 || buckets.upcomingToday.length > 0;

    let remainingNotice = '';
    if (buckets.dueNow.length > 0 && buckets.upcomingToday.length > 0) {
      remainingNotice = `지금 복습 가능 ${buckets.dueNow.length}개와 잠시 후 예정된 복습 ${buckets.upcomingToday.length}개(${earliestUpcomingText})가 남아 있습니다.`;
    } else if (buckets.dueNow.length > 0) {
      remainingNotice = `지금 바로 복습할 수 있는 단어가 ${buckets.dueNow.length}개 남아 있습니다.`;
    } else if (buckets.upcomingToday.length > 0) {
      remainingNotice = `잠시 후 예정된 복습 ${buckets.upcomingToday.length}개(${earliestUpcomingText})가 남아 있어요. 예약 시각이 지나면 '지금 복습 가능'으로 전환됩니다.`;
    }

    const bedtimeQueueSize = buildBedtimeQueue(words, progressMap, routine, nowMs).length;

    return {
      isFullyCleared: unmet.length === 0,
      unmetSteps: unmet,
      dueNowCount: buckets.dueNow.length,
      upcomingTodayCount: buckets.upcomingToday.length,
      totalRemainingToday: buckets.totalRemainingToday,
      earliestUpcomingText,
      hasRemainingScheduled,
      remainingNotice,
      bedtimeAvailable: bedtimeQueueSize > 0 && !(routine && routine.bedtimeCompleted),
      bedtimeQueueSize
    };
  }

  /**
   * V5-01: Shared Minigame Word Pool Filter (Bingo & Puzzle)
   * - STRICTLY excludes undiagnosed imported words (source==='imported' && stage===0 && !diagnosedAt)
   * - Excludes unstudied stage-0 new words by default (even when allowNew is true, respects dailyNewTarget > 0)
   * - Allows all learned words (stage 1..6, due or early-practice) AND graduated words (stage 7)
   * - Early-practice words remain safe because SRS.applyReview enforces C-01 free practice!
   */
  function buildMinigamePool(words, progressMap, options) {
    const SRS = getSRS();
    const opts = options || {};
    const allowNew = Boolean(opts.allowNew) && opts.dailyNewTarget !== 0;

    const learnedAndGraduated = (words || []).filter((w) => isLearnedWord(w, progressMap));
    if (!allowNew) {
      return learnedAndGraduated;
    }

    const learnedIds = new Set(learnedAndGraduated.map((w) => w.id));
    const safeNew = SRS.getNewWords(words, progressMap).filter((w) => !learnedIds.has(w.id));
    return [...learnedAndGraduated, ...safeNew];
  }

  const api = {
    STAGE_GAME_ACTIVITIES,
    isLearnedWord,
    calculateRecommendedNewTarget,
    ensureDailyRoutine,
    requestExtraNewSet,
    recordDailyAnswer,
    buildBossQueue,
    buildBedtimeQueue,
    buildMinimumMissionQueue,
    buildMinigamePool,
    buildStageBonusWords,
    pickStageInterleaveActivity,
    buildGuidedCourseSteps,
    buildCourseFinishSummary
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Daily = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
