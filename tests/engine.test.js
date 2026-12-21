'use strict';

const assert = require('assert');
const WordPacks = require('../js/data/wordPacks.js');
const SRS = require('../js/core/srs.js');
const Rewards = require('../js/core/rewards.js');
const Storage = require('../js/core/storage.js');
const Daily = require('../js/core/daily.js');
const Speech = require('../js/core/speech.js');
const StudyTimer = require('../js/core/studyTimer.js');
const Accounts = require('../js/core/accounts.js');
const MiniGames = require('../js/ui/minigames.js');

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    console.log(`  PASS  ${name}`);
    passed += 1;
  } catch (err) {
    console.error(`  FAIL  ${name}\n        ${err.message}`);
    failed += 1;
  }
}

console.log('\n=== WordRecall Automated Engine & Regression Verification ===\n');

test('1. 내장 수능·내신 단어 72개 9필드 완전성 + 어원/연상·파생 분리 + 5개 어원 교정 검증', () => {
  const csat = WordPacks.getBuiltInWords('csat');
  assert(csat.length >= 60, `Expected >= 60 CSAT words, got ${csat.length}`);
  const seen = new Set();
  const byWord = new Map();
  for (const w of csat) {
    assert(w.word && !seen.has(w.word.toLowerCase()), `Duplicate or empty word: ${w.word}`);
    seen.add(w.word.toLowerCase());
    byWord.set(w.word.toLowerCase(), w);
    assert(w.phonetic && w.phonetic.includes('/'), `Missing phonetic for ${w.word}`);
    assert(w.pos, `Missing pos for ${w.word}`);
    assert(w.meaning, `Missing meaning for ${w.word}`);
    assert(w.exampleEn && w.exampleKo, `Missing examples for ${w.word}`);
    assert(SRS.hasValidClozeExample(w), `Built-in word must have valid cloze example: ${w.word}`);
    assert(Array.isArray(w.collocations) && w.collocations.length >= 1, `Missing collocations for ${w.word}`);
    assert(Array.isArray(w.derivatives), `Missing derivatives array for ${w.word}`);
    assert(w.etymology && w.mnemonic, `Missing separated etymology/mnemonic for ${w.word}`);
    assert(Array.isArray(w.synonyms) && w.synonyms.length >= 1, `Missing synonyms for ${w.word}`);
    assert(Array.isArray(w.antonyms) && w.antonyms.length >= 1, `Missing antonyms for ${w.word}`);
  }
  assert(byWord.get('anticipate').etymology.includes('ante') && byWord.get('anticipate').etymology.includes('capere'));
  assert(byWord.get('fundamental').etymology.includes('fundamentum'));
  assert(byWord.get('legitimate').etymology.includes('lex/legis') && byWord.get('legitimate').etymology.includes('legitimus'));
  assert(byWord.get('derive').etymology.includes('rivus'));
  assert(byWord.get('manipulate').etymology.includes('manipulus'));
});

test('2. SRS 8단계 전이 (신규→10분→1일→3일→7일→14일→30일→졸업)', () => {
  let now = Date.UTC(2026, 11, 21, 9, 0, 0);
  let p = SRS.createInitialProgress('csat-001');
  const expectedIntervals = [
    10 * SRS.MINUTE_MS,
    1 * SRS.DAY_MS,
    3 * SRS.DAY_MS,
    7 * SRS.DAY_MS,
    14 * SRS.DAY_MS,
    30 * SRS.DAY_MS,
    null
  ];

  for (let expectedStage = 1; expectedStage <= 7; expectedStage++) {
    const res = SRS.applyReview(p, true, now);
    p = res.progress;
    assert.strictEqual(p.stage, expectedStage, `Stage mismatch at step ${expectedStage}`);
    if (expectedStage < 7) {
      assert.strictEqual(p.nextReviewAt, now + expectedIntervals[expectedStage - 1]);
      now = p.nextReviewAt; // exact due timestamp
    } else {
      assert.strictEqual(p.nextReviewAt, null);
      assert.strictEqual(res.graduatedNow, true);
    }
  }
});

test('3. [회귀 C-01] 신규 정답 1초 뒤 / 9분 59초 뒤 단계 상승 및 정식 XP 없음 (자유 연습 분리)', () => {
  const t0 = Date.UTC(2026, 11, 21, 9, 0, 0);
  const profile = Rewards.createInitialProfile();
  let p = SRS.createInitialProgress('csat-001');

  // Initial new word correct -> Stage 1 (10 min scheduled)
  const r0 = SRS.applyReview(p, true, t0);
  p = r0.progress;
  assert.strictEqual(p.stage, 1);
  assert.strictEqual(p.nextReviewAt, t0 + 10 * SRS.MINUTE_MS);

  // 1 second later -> must be early practice, stage remains 1, XP = 0
  const r1s = SRS.applyReview(p, true, t0 + 1000);
  assert.strictEqual(r1s.isEarlyPractice, true);
  assert.strictEqual(r1s.newStage, 1);
  assert.strictEqual(r1s.progress.nextReviewAt, t0 + 10 * SRS.MINUTE_MS);
  const rew1s = Rewards.applyAnswerReward({
    profile,
    wordProgress: r1s.progress,
    reviewResult: r1s,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: t0 + 1000
  });
  assert.strictEqual(rew1s.xpGained, 0);
  assert.strictEqual(rew1s.isEarlyPractice, true);

  // 9 min 59 sec later -> still early practice, stage remains 1, XP = 0
  const t959 = t0 + 9 * SRS.MINUTE_MS + 59 * 1000;
  const r959 = SRS.applyReview(p, true, t959);
  assert.strictEqual(r959.isEarlyPractice, true);
  assert.strictEqual(r959.newStage, 1);
  const rew959 = Rewards.applyAnswerReward({
    profile,
    wordProgress: r959.progress,
    reviewResult: r959,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: t959
  });
  assert.strictEqual(rew959.xpGained, 0);

  // Queue buckets must classify as upcomingToday (NOT dueNow)
  const wordObj = WordPacks.getBuiltInWords('csat')[0];
  const bucketsBefore = SRS.getReviewQueueBuckets([wordObj], { [wordObj.id]: p }, t959);
  assert.strictEqual(bucketsBefore.dueNow.length, 0);
  assert.strictEqual(bucketsBefore.upcomingToday.length, 1);
  assert.strictEqual(bucketsBefore.totalRemainingToday, 1);
});

test('4. [회귀 C-01] 정확히 10분 뒤 정식 복습 가능 (단계 1→2 상승 및 정식 XP 지급)', () => {
  const t0 = Date.UTC(2026, 11, 21, 9, 0, 0);
  const profile = Rewards.createInitialProfile();
  let p = SRS.applyReview(SRS.createInitialProgress('csat-001'), true, t0).progress;

  const t10m = t0 + 10 * SRS.MINUTE_MS;
  const wordObj = WordPacks.getBuiltInWords('csat')[0];
  const bucketsDue = SRS.getReviewQueueBuckets([wordObj], { [wordObj.id]: p }, t10m);
  assert.strictEqual(bucketsDue.dueNow.length, 1);
  assert.strictEqual(bucketsDue.upcomingToday.length, 0);

  const r10m = SRS.applyReview(p, true, t10m);
  assert.strictEqual(r10m.isEarlyPractice, false);
  assert.strictEqual(r10m.wasDueNow, true);
  assert.strictEqual(r10m.newStage, 2); // 1일 단계
  const rew10m = Rewards.applyAnswerReward({
    profile,
    wordProgress: r10m.progress,
    reviewResult: r10m,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: t10m
  });
  assert(rew10m.xpGained > 0, 'Official review after 10 min must award XP');
});

test('5. [회귀 C-02] 30일·14일·7일·졸업 단계 오답 후 10분 뒤 재성공 시 즉시 장기 단계 복귀 방지', () => {
  const t0 = Date.UTC(2026, 11, 21, 10, 0, 0);
  const cases = [
    { startStage: 0, expectedAfterRelearn: 2, label: '신규 -> 1일' },
    { startStage: 3, expectedAfterRelearn: 2, label: '3일 -> 1일' },
    { startStage: 4, expectedAfterRelearn: 3, label: '7일 -> 3일' },
    { startStage: 5, expectedAfterRelearn: 3, label: '14일 -> 3일(3~7일)' },
    { startStage: 6, expectedAfterRelearn: 4, label: '30일 -> 7일 (즉시 30일 복귀 금지)' },
    { startStage: 7, expectedAfterRelearn: 4, label: '졸업 -> 7일 (즉시 졸업 복귀 금지)' }
  ];

  for (const c of cases) {
    const p = { ...SRS.createInitialProgress(`w-${c.startStage}`), stage: c.startStage, nextReviewAt: t0 - 1000 };
    const wrongRes = SRS.applyReview(p, false, t0);
    assert.strictEqual(wrongRes.progress.stage, 1, `${c.label}: must enter 10-min relearning stage 1`);
    assert.strictEqual(wrongRes.progress.nextReviewAt, t0 + 10 * SRS.MINUTE_MS);

    const recoverRes = SRS.applyReview(wrongRes.progress, true, t0 + 10 * SRS.MINUTE_MS);
    assert.strictEqual(
      recoverRes.progress.stage,
      c.expectedAfterRelearn,
      `${c.label}: expected stage ${c.expectedAfterRelearn}, got ${recoverRes.progress.stage}`
    );
    assert.strictEqual(recoverRes.progress.relearningTargetStage, null);
  }
});

test('6. [회귀 I-03] 집중 공략 등록(2회 오답) 후 3연속 정식 정답으로 졸업 시 목록에서 즉시 제거', () => {
  let now = Date.UTC(2026, 11, 21, 10, 0, 0);
  const wordObj = WordPacks.getBuiltInWords('csat')[0];
  let p = SRS.createInitialProgress(wordObj.id);

  // Two wrong answers -> intensive = true
  p = SRS.applyReview(p, false, now).progress;
  now = p.nextReviewAt;
  const r2 = SRS.applyReview(p, false, now);
  p = r2.progress;
  assert.strictEqual(p.intensive, true);
  assert.strictEqual(SRS.getIntensiveWords([wordObj], { [wordObj.id]: p }).length, 1);

  // 3 consecutive official correct answers -> graduates intensive
  for (let i = 1; i <= 3; i++) {
    now = p.nextReviewAt;
    const res = SRS.applyReview(p, true, now);
    p = res.progress;
    if (i < 3) {
      assert.strictEqual(p.intensive, true);
      assert.strictEqual(res.graduatedIntensive, false);
    } else {
      assert.strictEqual(p.intensive, false);
      assert.strictEqual(res.graduatedIntensive, true);
    }
  }

  // Must be completely removed from intensive list even though wrongCount === 2!
  assert.strictEqual(p.wrongCount, 2);
  assert.strictEqual(SRS.getIntensiveWords([wordObj], { [wordObj.id]: p }).length, 0);
});

test('7. [회귀 I-04] 오답·정답 반복 시 리벤지 XP 단어별 하루 1회 상한 + 오답 XP 무차감', () => {
  let now = Date.UTC(2026, 11, 21, 11, 0, 0);
  const profile = Rewards.createInitialProfile();
  let p = { ...SRS.createInitialProgress('w-rev'), stage: 2, nextReviewAt: now - 1000 };

  // Wrong #1 -> 0 XP deducted
  const xp0 = profile.xp;
  const w1 = SRS.applyReview(p, false, now);
  p = w1.progress;
  const rewW1 = Rewards.applyAnswerReward({
    profile,
    wordProgress: p,
    reviewResult: w1,
    mode: 'spelling',
    isCorrect: false,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });
  assert.strictEqual(rewW1.xpGained, 0);
  assert.strictEqual(profile.xp, xp0);

  // Early retry before 10 min -> NO revenge bonus
  const earlyTry = SRS.applyReview(p, true, now + 60 * 1000);
  const rewEarly = Rewards.applyAnswerReward({
    profile,
    wordProgress: earlyTry.progress,
    reviewResult: earlyTry,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now + 60 * 1000
  });
  assert.strictEqual(rewEarly.recoveryBonus, 0);
  assert.strictEqual(rewEarly.xpGained, 0);

  // Legitimate recovery after 10 min -> +15 XP revenge bonus granted ONCE
  now = p.nextReviewAt;
  const rec1 = SRS.applyReview(p, true, now);
  p = rec1.progress;
  const rewRec1 = Rewards.applyAnswerReward({
    profile,
    wordProgress: p,
    reviewResult: rec1,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });
  assert.strictEqual(rewRec1.recoveryBonus, Rewards.RECOVERY_BONUS_XP);

  // Same day: force word due again, fail and recover a second time -> NO 2nd revenge bonus!
  p.nextReviewAt = now;
  const w2 = SRS.applyReview(p, false, now + 1000);
  p = w2.progress;
  const rec2 = SRS.applyReview(p, true, p.nextReviewAt);
  p = rec2.progress;
  const rewRec2 = Rewards.applyAnswerReward({
    profile,
    wordProgress: p,
    reviewResult: rec2,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: p.lastReviewedAt
  });
  assert.strictEqual(rewRec2.recoveryBonus, 0, '2nd revenge bonus on same word same day must be blocked');
  assert.strictEqual(rewRec2.revengeBonusCapped, true);
});

test('8. [회귀 I-02] 미진단 가져온 기존 단어는 신규 후보에서 제외', () => {
  const state = Storage.createDefaultState();
  const parsed = Storage.parseWordsImport('word,meaning\nimportedonly,가져온단어', 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  const allWords = Storage.getPackWords(state, 'csat');
  const newCandidates = SRS.getNewWords(allWords, state.packs.csat.progress);

  assert(!newCandidates.some((w) => w.word === 'importedonly'), 'Undiagnosed imported word must be excluded from new words');
  assert.strictEqual(SRS.getUndiagnosedImportedWords(allWords, state.packs.csat.progress).length, 1);
});

test('9. [회귀 I-02] 애매함(fuzzy) 진단 시 다음 날 예약 보장 (당일 10분 뒤 정식 복습 불가)', () => {
  const now = Date.UTC(2026, 11, 21, 14, 0, 0);
  const pFuzzy = SRS.applyDiagnostic(SRS.createInitialProgress('w-fuzzy'), 'fuzzy', now);

  assert.strictEqual(pFuzzy.stage, 2);
  assert(pFuzzy.nextReviewAt > SRS.getEndOfTodayMs(now), 'Fuzzy word must be scheduled strictly for tomorrow');
  assert.strictEqual(SRS.isWordDueNow(pFuzzy, now + 10 * SRS.MINUTE_MS), false);

  // Attempting 10 minutes later is early practice -> cannot skip to Stage 3
  const earlyAttempt = SRS.applyReview(pFuzzy, true, now + 10 * SRS.MINUTE_MS);
  assert.strictEqual(earlyAttempt.isEarlyPractice, true);
  assert.strictEqual(earlyAttempt.newStage, 2);

  // Next day -> official review advances 2 -> 3 (3d)
  const nextDayAttempt = SRS.applyReview(pFuzzy, true, pFuzzy.nextReviewAt);
  assert.strictEqual(nextDayAttempt.isEarlyPractice, false);
  assert.strictEqual(nextDayAttempt.newStage, 3);
});

test('10. [회귀 I-01] 복습량 연동 신규 자동 축소 (0~60→30, 61~100→20, 101~150→10, 151+→0)', () => {
  assert.strictEqual(Daily.calculateRecommendedNewTarget(0, 30).effectiveTarget, 30);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(60, 30).effectiveTarget, 30);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(61, 30).effectiveTarget, 20);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(100, 30).effectiveTarget, 20);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(101, 30).effectiveTarget, 10);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(150, 30).effectiveTarget, 10);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(151, 30).effectiveTarget, 0);
  assert.strictEqual(Daily.calculateRecommendedNewTarget(210, 30).effectiveTarget, 0);

  // Full integration check with 155 due words in state
  const state = Storage.createDefaultState();
  const lines = ['word,meaning'];
  for (let i = 1; i <= 155; i++) lines.push(`dueword${i},뜻${i}`);
  const parsed = Storage.parseWordsImport(lines.join('\n'), 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  const now = Date.UTC(2026, 11, 21, 14, 0, 0);
  const all = Storage.getPackWords(state, 'csat');
  for (const w of all.filter((x) => x.source === 'imported')) {
    state.packs.csat.progress[w.id] = {
      ...SRS.createInitialProgress(w.id),
      stage: 2,
      nextReviewAt: now - 1000,
      diagnosedAt: now - 5000
    };
  }
  const routine = Daily.ensureDailyRoutine(state, all, now, true);
  assert.strictEqual(routine.allocatedNewTarget, 0);
  const totalAssigned = routine.sets.reduce((acc, s) => acc + s.wordIds.length, 0);
  assert.strictEqual(totalAssigned, 0, 'When due >= 151, assigned new words must be 0');
});

test('11. [회귀 I-01] 일일 신규 목표 0개 설정 시 실제로 0개 배정 (falsy 버그 없음)', () => {
  const state = Storage.createDefaultState();
  state.settings.dailyNewTarget = 0;
  const merged = Storage.mergeLoadedState(state);
  assert.strictEqual(merged.settings.dailyNewTarget, 0);

  const words = Storage.getPackWords(merged, 'csat');
  const routine = Daily.ensureDailyRoutine(merged, words, Date.now(), true);
  assert.strictEqual(routine.allocatedNewTarget, 0);
  const totalAssigned = routine.sets.reduce((acc, s) => acc + s.wordIds.length, 0);
  assert.strictEqual(totalAssigned, 0);
});

test('12. [회귀 I-05] 예문 빈칸에서 활용형(attributed 등) 정답 처리', () => {
  const csat = WordPacks.getBuiltInWords('csat');
  const attrWord = csat.find((w) => w.word === 'attribute');
  assert(attrWord, 'attribute must exist');
  assert.strictEqual(SRS.getClozeAnswer(attrWord), 'attributed');
  assert.strictEqual(SRS.checkClozeAnswer(attrWord, 'attributed'), true);
  assert.strictEqual(SRS.checkClozeAnswer(attrWord, 'ATTRIBUTED'), true);
  assert.strictEqual(SRS.checkClozeAnswer(attrWord, 'wrong'), false);

  const conv = WordPacks.getBuiltInWords('conv');
  const payOff = conv.find((w) => w.word === 'pay off');
  assert.strictEqual(SRS.getClozeAnswer(payOff), 'paid off');
  assert.strictEqual(SRS.checkClozeAnswer(payOff, 'paid off'), true);
});

test('13. [회귀 I-06] 예문 없이 가져온 단어는 더미 예문 미생성 및 빈칸 모드 제외', () => {
  const parsed = Storage.parseWordsImport('word,meaning\nserendipity,뜻밖의 행운', 'csv');
  assert.strictEqual(parsed.ok, true);
  const w = parsed.words[0];
  assert.strictEqual(w.exampleEn, '', 'Missing exampleEn must stay empty, not a fabricated dummy sentence');
  assert.strictEqual(SRS.hasValidClozeExample(w), false, 'Word without valid example must be excluded from cloze mode');
});

test('14. 기존 420개 단어 CSV 대량 가져오기 및 JSON 백업 복원 왕복 테스트', () => {
  const state = Storage.createDefaultState();
  const lines = ['철자,뜻,품사,예문,예문해석'];
  for (let i = 1; i <= 420; i++) {
    lines.push(`vocabword${i},"뜻 ${i}, 보조뜻 ${i}",명사,"This is example ${i} for vocabword${i}.","예문 해석 ${i}"`);
  }
  const parsed = Storage.parseWordsImport('\uFEFF' + lines.join('\n'), 'csv');
  assert.strictEqual(parsed.ok, true);
  assert.strictEqual(parsed.words.length, 420);

  const importRes = Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  assert.strictEqual(importRes.addedCount, 420);
  assert.strictEqual(Storage.getPackWords(state, 'csat').length, 492);

  state.profile.xp = 540;
  const restored = Storage.importFullBackupJson(Storage.exportFullBackupJson(state));
  assert.strictEqual(restored.ok, true);
  assert.strictEqual(restored.state.profile.xp, 540);
  assert.strictEqual(Storage.getPackWords(restored.state, 'csat').length, 492);
});

test('15. 오래된 단어 XP > 신규 XP, 어려운 모드 가중, 주간 보스 중복 방지 & STT 유사도', () => {
  const now = Date.UTC(2026, 11, 21, 14, 0, 0);
  const profile = Rewards.createInitialProfile();
  const revNew = SRS.applyReview(SRS.createInitialProgress('w-new'), true, now);
  const rewNew = Rewards.applyAnswerReward({
    profile,
    wordProgress: revNew.progress,
    reviewResult: revNew,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });

  const revOld = SRS.applyReview({ ...SRS.createInitialProgress('w-old'), stage: 5, nextReviewAt: now - 1000 }, true, now);
  const rewOld = Rewards.applyAnswerReward({
    profile,
    wordProgress: revOld.progress,
    reviewResult: revOld,
    mode: 'choice',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });
  assert(rewOld.xpGained > rewNew.xpGained);

  const revDict = SRS.applyReview(SRS.createInitialProgress('w-dict'), true, now);
  const rewDict = Rewards.applyAnswerReward({
    profile,
    wordProgress: revDict.progress,
    reviewResult: revDict,
    mode: 'dictation',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });
  assert(rewDict.xpGained > rewNew.xpGained);

  const wb1 = Rewards.applyBossVictory(profile, true, now, 72);
  const wb2 = Rewards.applyBossVictory(profile, true, now + 1000, 72);
  assert(wb1.xpGained > 0 && !wb1.alreadyClaimed);
  assert.strictEqual(wb2.xpGained, 0);
  assert.strictEqual(wb2.alreadyClaimed, true);

  assert.strictEqual(Speech.scoreSpeechSimilarity('inevitable', 'inevitable'), 100);
  assert(Speech.scoreSpeechSimilarity('inevitable', 'banana') < 40);
});

test('16. 화면 켠 전체 시간 vs 활동 기반 학습시간 분리 추적 검증', () => {
  const t0 = 1_000_000;
  // Learning screen + recent mouse/keyboard input (5s ago) + visible & focused -> both increment
  const activeTick = StudyTimer.evaluateTick({
    nowMs: t0 + 5000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: true,
    idleThresholdMs: 15000
  });
  assert.strictEqual(activeTick.addScreenSeconds, 1);
  assert.strictEqual(activeTick.addActiveSeconds, 1);
  assert.strictEqual(activeTick.isActiveStudying, true);

  // Learning screen + active TTS/shadowing audio playback (even without mouse input) -> increments
  const audioTick = StudyTimer.evaluateTick({
    nowMs: t0 + 30000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: true,
    isAudioLearningActive: true,
    idleThresholdMs: 15000
  });
  assert.strictEqual(audioTick.addActiveSeconds, 1);

  // Idle (20s since last input, no audio) -> screen increments, study timer pauses (0)
  const idleTick = StudyTimer.evaluateTick({
    nowMs: t0 + 20000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: true,
    isAudioLearningActive: false,
    idleThresholdMs: 15000
  });
  assert.strictEqual(idleTick.addScreenSeconds, 1);
  assert.strictEqual(idleTick.addActiveSeconds, 0);
  assert.strictEqual(idleTick.isActiveStudying, false);

  // Window unfocused even with recent input -> study timer pauses (0)
  const unfocusedTick = StudyTimer.evaluateTick({
    nowMs: t0 + 2000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: false,
    isLearningContext: true,
    idleThresholdMs: 15000
  });
  assert.strictEqual(unfocusedTick.addScreenSeconds, 1);
  assert.strictEqual(unfocusedTick.addActiveSeconds, 0);

  assert.strictEqual(StudyTimer.calcFocusRate(90, 120), 75);
});

test('17. 연속 완주 코스 단계 자동 연결 (저녁 미션 분리) & 하루 1회 완주 보너스 검증', () => {
  const state = Storage.createDefaultState();
  const words = Storage.getPackWords(state, 'csat');
  const routine = Daily.ensureDailyRoutine(state, words);

  // Daytime guided course: 3 sets (study+test = 6) + boss = 7 steps (bedtime separated as Evening Mission!)
  const steps = Daily.buildGuidedCourseSteps(words, state.packs.csat.progress, routine);
  assert.strictEqual(steps.length, 7);
  assert.strictEqual(steps[0].kind, 'set_study');
  assert.strictEqual(steps[1].kind, 'set_test');
  assert.strictEqual(steps[steps.length - 1].kind, 'boss');
  assert.strictEqual(steps.some((s) => s.kind === 'bedtime'), false, 'Bedtime must be separated as Evening Mission by default');

  // Completion bonus granted once per day
  const now = Date.UTC(2026, 11, 21, 15, 0, 0);
  const b1 = Rewards.applyGuidedCourseCompletionBonus(state.profile, now, words.length);
  const b2 = Rewards.applyGuidedCourseCompletionBonus(state.profile, now + 5000, words.length);
  assert.strictEqual(b1.xpGained, 100);
  assert.strictEqual(b1.coinsGained, 50);
  assert.strictEqual(b1.alreadyClaimed, false);
  assert.strictEqual(b2.xpGained, 0);
  assert.strictEqual(b2.alreadyClaimed, true);
});

test('18. 멀티 학생 등록·비밀번호 인증·학생별 독립 저장·비밀번호 변경 검증', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  const reg = Accounts.loadRegistry(mockStorage);
  assert.strictEqual(reg.students.length, 0, 'Fresh install must NOT auto-register placeholder student');

  // Register student A & student B
  const rA = Accounts.registerStudent(reg, { name: '민수', password: 'pw1111', avatar: '🦁' }, mockStorage);
  assert.strictEqual(rA.ok, true);
  const stA = Accounts.loadStudentState(rA.student.id, mockStorage);
  stA.profile.xp = 320;
  Accounts.saveStudentState(rA.student.id, stA, mockStorage);

  const rB = Accounts.registerStudent(reg, { name: '서연', password: 'pw2222', avatar: '🐼' }, mockStorage);
  assert.strictEqual(rB.ok, true);
  const stB = Accounts.loadStudentState(rB.student.id, mockStorage);
  assert.strictEqual(stB.profile.xp, 0, 'New student must have isolated clean state');
  stB.profile.xp = 510;
  Accounts.saveStudentState(rB.student.id, stB, mockStorage);

  // Wrong password must fail switch
  const badAuth = Accounts.authenticateAndSwitch(reg, rA.student.id, 'wrongpw', mockStorage);
  assert.strictEqual(badAuth.ok, false);

  // Correct password switches & preserves isolated XP
  const goodAuth = Accounts.authenticateAndSwitch(reg, rA.student.id, 'pw1111', mockStorage);
  assert.strictEqual(goodAuth.ok, true);
  assert.strictEqual(Accounts.loadStudentState(rA.student.id, mockStorage).profile.xp, 320);

  // Change password -> old rejected, new accepted
  const chBad = Accounts.changeStudentPassword(reg, rA.student.id, 'wrongold', 'new9999', mockStorage);
  assert.strictEqual(chBad.ok, false);
  const chOk = Accounts.changeStudentPassword(reg, rA.student.id, 'pw1111', 'new9999', mockStorage);
  assert.strictEqual(chOk.ok, true);
  assert.strictEqual(Accounts.authenticateAndSwitch(reg, rA.student.id, 'pw1111', mockStorage).ok, false);
  assert.strictEqual(Accounts.authenticateAndSwitch(reg, rA.student.id, 'new9999', mockStorage).ok, true);
});

test('19. 전체 학생 경쟁 현황판(리더보드) 정렬 검증 (XP / 순수 공부 시간 / 익힌 단어)', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };
  const now = Date.UTC(2026, 11, 21, 15, 0, 0);
  const todayKey = SRS.getDateKey(now);

  const reg = Accounts.loadRegistry(mockStorage);
  const r1 = Accounts.registerStudent(reg, { name: '지호', password: '1234', avatar: '🚀' }, mockStorage);
  const s1 = Accounts.loadStudentState(r1.student.id, mockStorage);
  s1.profile.xp = 200;
  s1.profile.dailyLogs[todayKey] = { reviewed: 5, newLearned: 5, correct: 9, answered: 10, xpEarned: 200, screenSeconds: 900, activeSeconds: 840 };
  Accounts.saveStudentState(r1.student.id, s1, mockStorage);

  const r2 = Accounts.registerStudent(reg, { name: '유진', password: '1234', avatar: '⚡' }, mockStorage);
  const s2 = Accounts.loadStudentState(r2.student.id, mockStorage);
  s2.profile.xp = 450;
  s2.profile.dailyLogs[todayKey] = { reviewed: 2, newLearned: 2, correct: 4, answered: 4, xpEarned: 100, screenSeconds: 600, activeSeconds: 300 };
  Accounts.saveStudentState(r2.student.id, s2, mockStorage);

  const byXp = Accounts.buildLeaderboard(reg, 'xp', mockStorage, now);
  assert.strictEqual(byXp[0].name, '유진');
  assert.strictEqual(byXp[0].rank, 1);

  const byTime = Accounts.buildLeaderboard(reg, 'activeTime', mockStorage, now);
  assert.strictEqual(byTime[0].name, '지호');
  assert.strictEqual(byTime[0].todayActiveSeconds, 840);
});

test('20. 전체 단어장 진도율 & 고1 필수 어휘 5단계 수준 로드맵 계산 검증', () => {
  const state = Storage.createDefaultState();
  const words = Storage.getPackWords(state, 'csat');
  // Simulate 10 words studied (5 short-term, 4 long-term, 1 graduated)
  for (let i = 0; i < 5; i++) state.packs.csat.progress[words[i].id] = { ...SRS.createInitialProgress(words[i].id), stage: 2 };
  for (let i = 5; i < 9; i++) state.packs.csat.progress[words[i].id] = { ...SRS.createInitialProgress(words[i].id), stage: 5 };
  state.packs.csat.progress[words[9].id] = { ...SRS.createInitialProgress(words[9].id), stage: 7 };

  const p = Accounts.computeCurriculumProgress(state);
  assert.strictEqual(p.totalPackWords, 72);
  assert.strictEqual(p.studiedWords, 10);
  assert.strictEqual(p.solidWords, 5);
  assert.strictEqual(p.graduatedCount, 1);
  assert.strictEqual(p.milestones.length, 5);
  assert.strictEqual(p.hs1GoalTarget, 1500);
  assert.strictEqual(p.nextMilestone.targetWords, 300);
  assert.strictEqual(p.remainingToNext, 290);
});

test('21. 초등·중등·고등 학년 수준 선택 및 학년별 맞춤 목표 로드맵 검증', () => {
  const state = Storage.createDefaultState();
  const pEl = Accounts.computeCurriculumProgress(state, 'elementary');
  const pMd = Accounts.computeCurriculumProgress(state, 'middle');
  const pHs = Accounts.computeCurriculumProgress(state, 'high');

  assert.strictEqual(pEl.schoolLevel.label, '초등학생');
  assert.strictEqual(pEl.hs1GoalTarget, 800);
  assert.strictEqual(pMd.schoolLevel.label, '중학생');
  assert.strictEqual(pMd.hs1GoalTarget, 1200);
  assert.strictEqual(pHs.schoolLevel.label, '고등학생');
  assert.strictEqual(pHs.hs1GoalTarget, 1500);
});

test('22. 관리자 코인 보상 상품 작성·교환(코인 차감)·지급 완료·PIN 검증', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  const reg = Accounts.loadRegistry(mockStorage);
  assert.strictEqual(Accounts.needsAdminPinSetup(reg), true);
  assert.strictEqual(Accounts.verifyAdminPin(reg, '0000'), false, 'Default 0000 must NOT work before setup');
  const setupRes = Accounts.setupInitialAdminPin(reg, '4829', '4829', mockStorage);
  assert.strictEqual(setupRes.ok, true);
  assert.strictEqual(Accounts.verifyAdminPin(reg, '4829'), true);
  assert.strictEqual(Accounts.verifyAdminPin(reg, '9999'), false);

  const addRes = Accounts.addAdminReward(reg, { name: '영화 보기', cost: 150, icon: '🎬', desc: '주말 영화 1편' }, mockStorage);
  assert.strictEqual(addRes.ok, true);

  const student = Accounts.registerStudent(reg, { name: '동윤', password: 'pw1234', schoolLevel: 'high' }, mockStorage).student;
  const st = Accounts.loadStudentState(student.id, mockStorage);
  st.profile.coins = 50;
  const failRedeem = Accounts.redeemAdminReward(reg, student, st, addRes.reward.id, mockStorage);
  assert.strictEqual(failRedeem.ok, false, 'Insufficient coins must fail redemption');

  st.profile.coins = 200;
  const okRedeem = Accounts.redeemAdminReward(reg, student, st, addRes.reward.id, mockStorage);
  assert.strictEqual(okRedeem.ok, true);
  assert.strictEqual(st.profile.coins, 50, 'Coins must be deducted upon redemption');
  assert.strictEqual(okRedeem.record.fulfilled, false);

  const tog = Accounts.toggleRedemptionFulfilled(reg, okRedeem.record.id, mockStorage);
  assert.strictEqual(tog.record.fulfilled, true);
});

test('23. 학생별 출석 달력 & 날짜별 순수 공부 시간 집계 검증', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  const reg = Accounts.loadRegistry(mockStorage);
  Accounts.registerStudent(reg, { name: '동윤', password: 'pw1234', schoolLevel: 'high' }, mockStorage);
  const st = Accounts.loadStudentState(reg.activeStudentId, mockStorage);
  st.profile.streak = 2;
  st.profile.bestStreak = 5;
  st.profile.dailyLogs['2026-12-20'] = { reviewed: 10, newLearned: 10, correct: 18, answered: 20, xpEarned: 240, screenSeconds: 1500, activeSeconds: 1260 };
  st.profile.dailyLogs['2026-12-21'] = { reviewed: 5, newLearned: 10, correct: 14, answered: 15, xpEarned: 190, screenSeconds: 1000, activeSeconds: 900 };
  Accounts.saveStudentState(reg.activeStudentId, st, mockStorage);

  const hist = Accounts.getStudentAttendanceHistory(reg, reg.activeStudentId, mockStorage);
  assert.strictEqual(hist.totalAttendedDays, 2);
  assert.strictEqual(hist.totalActiveSeconds, 2160);
  assert.strictEqual(hist.recordsByDate['2026-12-20'].activeSeconds, 1260);
  assert.strictEqual(hist.attendedDates[0].dateKey, '2026-12-21');
});

test('24. 영어 단어 빙고 가로·세로·대각선 줄 완성 판정 검증', () => {
  // 3x3 grid: top row + main diagonal completed
  const grid = [
    true, true, true,
    false, true, false,
    false, false, true
  ];
  const lines = MiniGames.countBingoLines(grid, 3);
  assert.strictEqual(lines.length, 2, `Expected 2 bingo lines (row 0 + diag1), got ${lines.length}`);
  assert(lines.some((l) => l.type === 'row' && l.index === 0));
  assert(lines.some((l) => l.type === 'diag1'));
});

test('25. 영어 단어 퍼즐 (알파벳 섞기 & 11×11 숨은 단어 격자 생성) 검증', () => {
  const scrambled = MiniGames.scrambleWordLetters('inevitable');
  assert.strictEqual(scrambled.length, 10);
  assert.strictEqual([...scrambled].sort().join(''), 'inevitable'.split('').sort().join(''));

  const csat = WordPacks.getBuiltInWords('csat');
  const ws = MiniGames.generateWordSearchGrid(csat, 11, 6);
  assert.strictEqual(ws.size, 11);
  assert.strictEqual(ws.placed.length, 6);
  for (const p of ws.placed) {
    const readBack = p.coords.map(({ r, c }) => ws.grid[r][c]).join('');
    assert.strictEqual(readBack, p.upper, `Word search placement mismatch for ${p.upper}`);
  }
});

// ================= Codex v4 Re-audit Regression Tests (26 ~ 35) =================

test('26. [회귀 N-01] 복습 151개 완료 후 신규 0 유지 (학생 선택 추가 시에만 증가)', () => {
  const state = Storage.createDefaultState();
  state.settings.dailyNewTarget = 30;
  const lines = ['word,meaning'];
  for (let i = 1; i <= 155; i++) lines.push(`heavy${i},뜻${i}`);
  const parsed = Storage.parseWordsImport(lines.join('\n'), 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');

  const now = Date.UTC(2026, 11, 21, 9, 0, 0);
  const all = Storage.getPackWords(state, 'csat');
  for (const w of all.filter((x) => x.source === 'imported')) {
    state.packs.csat.progress[w.id] = {
      ...SRS.createInitialProgress(w.id),
      stage: 2,
      nextReviewAt: now - 1000,
      diagnosedAt: now - 5000
    };
  }

  // Morning start: 155 due -> lockedNewCap = 0, allocatedNewTarget = 0
  const r1 = Daily.ensureDailyRoutine(state, all, now, false);
  assert.strictEqual(r1.lockedNewCap, 0);
  assert.strictEqual(r1.allocatedNewTarget, 0);

  // Complete ALL 155 reviews (move nextReviewAt to +3 days)
  for (const w of all.filter((x) => x.source === 'imported')) {
    state.packs.csat.progress[w.id] = SRS.applyReview(state.packs.csat.progress[w.id], true, now + 1000).progress;
  }

  // Re-run ensureDailyRoutine on the same day -> MUST stay 0!
  const r2 = Daily.ensureDailyRoutine(state, all, now + 5000, false);
  assert.strictEqual(r2.allocatedNewTarget, 0, 'Completing 151+ reviews must NOT auto-raise new word quota');
  assert.strictEqual(r2.sets.reduce((s, x) => s + x.wordIds.length, 0), 0);

  // Even forceRebuildSets with dailyNewTarget=30 must respect lockedNewCap=0
  const r3 = Daily.ensureDailyRoutine(state, all, now + 6000, true);
  assert.strictEqual(r3.allocatedNewTarget, 0);

  // Student explicitly opts in for +10 extra new words -> allowed!
  const opt = Daily.requestExtraNewSet(state, all, 10, now + 7000);
  assert.strictEqual(opt.ok, true);
  assert.strictEqual(opt.addedCount, 10);
  assert.strictEqual(state.dailyRoutine.allocatedNewTarget, 10);
});

test('27. [회귀 N-02] 미진단만 있을 때 보스전(일일·주간)·자기 전 복습 출제 0', () => {
  const state = Storage.createDefaultState();
  const parsed = Storage.parseWordsImport('word,meaning\nalpha,알파\nbeta,베타\ngamma,감마', 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  // Replace word list with ONLY undiagnosed imported words (progress empty)
  const undiagOnly = parsed.words;
  const prog = {};
  const routine = { todayWrongIds: [], todayNewTouchedIds: [], sets: [] };

  assert.strictEqual(Daily.buildBossQueue(undiagOnly, prog, routine, false).length, 0, 'Daily boss must emit 0 when only undiagnosed words exist');
  assert.strictEqual(Daily.buildBossQueue(undiagOnly, prog, routine, true).length, 0, 'Weekly boss must emit 0 when only undiagnosed words exist');
  assert.strictEqual(Daily.buildBedtimeQueue(undiagOnly, prog, routine).length, 0, 'Bedtime queue must emit 0 when only undiagnosed words exist');
  assert.strictEqual(Daily.buildMinimumMissionQueue(undiagOnly, prog, Date.now(), { allowNew: true }).length, 0, 'Minimum mission must never leak undiagnosed words');
});

test('28. [회귀 N-02] 신규 0 설정에서 미학습 유입 없음 (보스전·저녁 복습·최소 미션)', () => {
  const state = Storage.createDefaultState();
  state.settings.dailyNewTarget = 0;
  const words = Storage.getPackWords(state, 'csat');
  // Only 2 words have been studied (stage >= 1); remaining 70 are unstudied (stage 0)
  const now = Date.UTC(2026, 11, 21, 14, 0, 0);
  const learnedIds = new Set([words[0].id, words[1].id]);
  state.packs.csat.progress[words[0].id] = { ...SRS.createInitialProgress(words[0].id), stage: 2, nextReviewAt: now - 1000 };
  state.packs.csat.progress[words[1].id] = { ...SRS.createInitialProgress(words[1].id), stage: 1, nextReviewAt: now + 600000, wrongCount: 1 };

  const routine = Daily.ensureDailyRoutine(state, words, now, true);
  assert.strictEqual(routine.allocatedNewTarget, 0);

  const dailyBoss = Daily.buildBossQueue(words, state.packs.csat.progress, routine, false, now);
  const weeklyBoss = Daily.buildBossQueue(words, state.packs.csat.progress, routine, true, now);
  const bedtime = Daily.buildBedtimeQueue(words, state.packs.csat.progress, routine, now);
  const minMission = Daily.buildMinimumMissionQueue(words, state.packs.csat.progress, now, { allowNew: false });

  for (const [label, q] of [['dailyBoss', dailyBoss], ['weeklyBoss', weeklyBoss], ['bedtime', bedtime], ['minMission', minMission]]) {
    assert(q.length > 0 && q.length <= 2, `${label} should only include learned words (got ${q.length})`);
    for (const w of q) {
      assert(learnedIds.has(w.id), `${label} leaked unstudied stage-0 word: ${w.word}`);
    }
  }
});

test('29. [회귀 N-03] 홈 화면 마우스 이동 시 학습시간 증가 없음 (학습 화면에서만 인정)', () => {
  const t0 = 2_000_000;
  // Non-learning screens: dashboard, leaderboard, stats, library, arena
  for (const view of ['dashboard', 'leaderboard', 'stats', 'library', 'arena']) {
    assert.strictEqual(StudyTimer.isLearningContextActive(view, null, null, false), false);
  }
  // Session summary screen or modal open -> NOT learning context
  assert.strictEqual(StudyTimer.isLearningContextActive('session', { summaryShown: true }, null, false), false);
  assert.strictEqual(StudyTimer.isLearningContextActive('session', { summaryShown: false }, null, true), false);
  // Active quiz session & active diagnostic -> IS learning context
  assert.strictEqual(StudyTimer.isLearningContextActive('session', { summaryShown: false }, null, false), true);
  assert.strictEqual(StudyTimer.isLearningContextActive('diagnostic', null, { phase: 'classify' }, false), true);
  assert.strictEqual(StudyTimer.isLearningContextActive('diagnostic', null, { phase: 'setup' }, false), false);

  // Even with mouse activity 1s ago on Home screen (isLearningContext: false) -> addActiveSeconds MUST be 0
  const homeTick = StudyTimer.evaluateTick({
    nowMs: t0 + 1000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: false,
    idleThresholdMs: 15000
  });
  assert.strictEqual(homeTick.addScreenSeconds, 1);
  assert.strictEqual(homeTick.addActiveSeconds, 0, 'Mouse activity on Home must NOT increase active learning time');
});

test('30. [회귀 N-03] 무응답 홈 사용 시 출석 불인정 (실제 학습 행동 조건 포함)', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };
  const reg = Accounts.loadRegistry(mockStorage);
  Accounts.registerStudent(reg, { name: '동윤', password: 'pw1234', schoolLevel: 'high' }, mockStorage);
  const st = Accounts.loadStudentState(reg.activeStudentId, mockStorage);
  // Student sat on Home screen for 30 minutes (even if activeSeconds somehow non-zero, 0 answers/diag/study)
  st.profile.dailyLogs['2026-12-21'] = {
    reviewed: 0,
    newLearned: 0,
    correct: 0,
    answered: 0,
    diagnosticCount: 0,
    newStudyCards: 0,
    practiceActions: 0,
    xpEarned: 0,
    screenSeconds: 1800,
    activeSeconds: 0
  };
  Accounts.saveStudentState(reg.activeStudentId, st, mockStorage);

  const histBefore = Accounts.getStudentAttendanceHistory(reg, reg.activeStudentId, mockStorage);
  assert.strictEqual(histBefore.totalAttendedDays, 0, 'Idle Home screen usage without learning actions must NOT count as attendance');
  assert.strictEqual(histBefore.recordsByDate['2026-12-21'].attended, false);

  // Once student completes a diagnostic rating or new-word study card -> counts as attendance!
  Rewards.recordLearningAttendanceAction(st.profile, 'diagnostic', Date.UTC(2026, 11, 21, 15, 0, 0));
  Accounts.saveStudentState(reg.activeStudentId, st, mockStorage);
  const histAfter = Accounts.getStudentAttendanceHistory(reg, reg.activeStudentId, mockStorage);
  assert.strictEqual(histAfter.totalAttendedDays, 1);
  assert.strictEqual(histAfter.streak, 1);
});

test('31. [회귀 보완] 코스 종료 시 남은 예약 복습 안내 및 미통과 단계 구분', () => {
  const state = Storage.createDefaultState();
  const words = Storage.getPackWords(state, 'csat');
  const now = Date.UTC(2026, 11, 21, 14, 0, 0);
  // 2 words scheduled 8 minutes from now (upcomingToday)
  state.packs.csat.progress[words[0].id] = { ...SRS.createInitialProgress(words[0].id), stage: 1, nextReviewAt: now + 8 * SRS.MINUTE_MS };
  state.packs.csat.progress[words[1].id] = { ...SRS.createInitialProgress(words[1].id), stage: 1, nextReviewAt: now + 10 * SRS.MINUTE_MS };
  const routine = Daily.ensureDailyRoutine(state, words, now);

  const summaryClean = Daily.buildCourseFinishSummary(words, state.packs.csat.progress, routine, now, []);
  assert.strictEqual(summaryClean.isFullyCleared, true);
  assert.strictEqual(summaryClean.upcomingTodayCount, 2);
  assert.strictEqual(summaryClean.hasRemainingScheduled, true);
  assert(summaryClean.remainingNotice.includes('2개'), 'Finish summary must announce remaining scheduled reviews');

  const summaryUnmet = Daily.buildCourseFinishSummary(words, state.packs.csat.progress, routine, now, [
    { title: '2단계 · 신규 세트 1 미니 테스트', reason: '정답률 50%' }
  ]);
  assert.strictEqual(summaryUnmet.isFullyCleared, false, 'Unmet mini-test/boss must distinguish incomplete finish');
});

test('32. [회귀 보완] 학생 전환 시 타이머 입력 상태 초기화 검증', () => {
  const fakeApp = {
    currentView: 'session',
    activeSession: { summaryShown: false },
    diagnosticCtrl: null,
    isLocked: false,
    state: Storage.createDefaultState(),
    save() {}
  };
  const tracker = new StudyTimer.StudyTimerTracker(fakeApp, 15000);
  tracker.lastInputMs = Date.now();
  tracker.audioActiveUntilMs = Date.now() + 10000;
  tracker.isActiveStudying = true;
  tracker.saveTickCounter = 4;

  // Simulate switching student -> must wipe previous student's input/audio/active state
  tracker.resetActivityState();
  assert.strictEqual(tracker.lastInputMs, 0);
  assert.strictEqual(tracker.audioActiveUntilMs, 0);
  assert.strictEqual(tracker.isActiveStudying, false);
  assert.strictEqual(tracker.saveTickCounter, 0);
});

test('33. [회귀 N-05] 코인 교환 저장 실패 시 잔액 및 교환 내역 완벽 롤백 보존', () => {
  const mem = new Map();
  let failOnKeyPrefix = null;
  const flakyStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => {
      if (failOnKeyPrefix && k.startsWith(failOnKeyPrefix)) {
        throw new Error('QuotaExceededError');
      }
      mem.set(k, String(v));
    }
  };

  const reg = Accounts.loadRegistry(flakyStorage);
  const student = Accounts.registerStudent(reg, { name: '준호', password: 'pw1234', schoolLevel: 'high' }, flakyStorage).student;
  const st = Accounts.loadStudentState(student.id, flakyStorage);
  st.profile.coins = 300;
  Accounts.saveStudentState(student.id, st, flakyStorage);

  const rewardId = reg.admin.rewards[0].id; // 100 coins

  // Case A: Student state save fails -> coins & redemptions rolled back
  failOnKeyPrefix = Accounts.STATE_PREFIX;
  const failA = Accounts.redeemAdminReward(reg, student, st, rewardId, flakyStorage);
  assert.strictEqual(failA.ok, false);
  assert.strictEqual(failA.storageFailed, true);
  assert.strictEqual(st.profile.coins, 300, 'Coins must be restored when student state save fails');
  assert.strictEqual(reg.admin.redemptions.length, 0, 'Redemption record must be rolled back');

  // Case B: Student save succeeds, Registry save fails -> both in-memory & stored coins rolled back
  failOnKeyPrefix = Accounts.ACCOUNTS_KEY;
  const failB = Accounts.redeemAdminReward(reg, student, st, rewardId, flakyStorage);
  assert.strictEqual(failB.ok, false);
  assert.strictEqual(failB.storageFailed, true);
  assert.strictEqual(st.profile.coins, 300, 'Coins must be restored when registry save fails');
  assert.strictEqual(reg.admin.redemptions.length, 0);
  assert.strictEqual(Accounts.loadStudentState(student.id, flakyStorage).profile.coins, 300, 'Persisted coins must also be rolled back');
});

test('34. [회귀 N-04] 관리자 최초 사용 시 PIN 설정 강제 (0000 차단) 및 학생 잠금/해제 검증', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v))
  };

  const reg = Accounts.loadRegistry(mockStorage);
  // Admin first use must require PIN setup; default 0000 rejected
  assert.strictEqual(Accounts.needsAdminPinSetup(reg), true);
  assert.strictEqual(Accounts.verifyAdminPin(reg, '0000'), false);
  assert.strictEqual(Accounts.setupInitialAdminPin(reg, '0000', '0000', mockStorage).ok, false, 'Trivial 0000 must be rejected');
  assert.strictEqual(Accounts.setupInitialAdminPin(reg, '7391', '7391', mockStorage).ok, true);
  assert.strictEqual(Accounts.needsAdminPinSetup(reg), false);
  assert.strictEqual(Accounts.verifyAdminPin(reg, '7391'), true);

  // Register student, then logout / lock persists sessionLocked=true across reload
  const regSt = Accounts.registerStudent(reg, { name: '준호', password: 'my5522', schoolLevel: 'high' }, mockStorage);
  assert.strictEqual(regSt.ok, true);
  Accounts.lockStudentSession(reg, mockStorage);
  const reloaded = Accounts.loadRegistry(mockStorage);
  assert.strictEqual(reloaded.sessionLocked, true, 'Reload after lock must keep session locked (no auto-login)');

  // Unlocking student with correct password unlocks session
  const unlock = Accounts.authenticateAndSwitch(reloaded, reloaded.students[0].id, 'my5522', mockStorage);
  assert.strictEqual(unlock.ok, true);
  assert.strictEqual(reloaded.sessionLocked, false);
  assert.strictEqual(reloaded.students[0].passwordConfigured, true);
});

test('35. [회귀 보완] 조기 연습 오답 시 기존 복습 예약 시각 유지 및 예약 유지 안내 검증', () => {
  const t0 = Date.UTC(2026, 11, 21, 14, 0, 0);
  const scheduledAt = t0 + 3 * SRS.DAY_MS;
  const prog = {
    ...SRS.createInitialProgress('w-early-wrong'),
    stage: 3, // 3일 단계
    nextReviewAt: scheduledAt,
    wrongCount: 0,
    consecutiveCorrect: 2
  };
  const profile = Rewards.createInitialProfile();
  profile.xp = 120;

  // Wrong answer BEFORE scheduledAt (early practice)
  const rev = SRS.applyReview(prog, false, t0 + 5 * SRS.MINUTE_MS);
  assert.strictEqual(rev.isEarlyPractice, true);
  assert.strictEqual(rev.newStage, 3, 'Stage must remain unchanged on early practice wrong');
  assert.strictEqual(rev.nextReviewAt, scheduledAt, 'Existing scheduled nextReviewAt must remain untouched');
  assert.strictEqual(rev.progress.wrongCount, 0, 'Wrong count must not increase on early practice');

  const rew = Rewards.applyAnswerReward({
    profile,
    wordProgress: rev.progress,
    reviewResult: rev,
    mode: 'choice',
    isCorrect: false,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: t0 + 5 * SRS.MINUTE_MS
  });
  assert.strictEqual(rew.xpGained, 0);
  assert.strictEqual(profile.xp, 120);
  assert.strictEqual(rew.schedulePreserved, true);
  assert(rew.reason.includes('유지'), `Early practice wrong reason must explicitly state schedule is preserved: ${rew.reason}`);
});

// ================= Codex v5 Audit Regression Tests (36 ~ 43) =================

test('36. [회귀 V5-01] 미진단 420개만 있을 때 빙고·퍼즐 출제 0 (학습·졸업 단어만 허용)', () => {
  const state = Storage.createDefaultState();
  const lines = ['word,meaning'];
  for (let i = 1; i <= 420; i++) lines.push(`undiagword${i},미진단뜻${i}`);
  const parsed = Storage.parseWordsImport(lines.join('\n'), 'csv');
  assert.strictEqual(parsed.words.length, 420);

  // Only 420 undiagnosed imported words -> pool MUST be 0 even if allowNew is true
  const poolDefault = Daily.buildMinigamePool(parsed.words, {});
  const poolAllowNew = Daily.buildMinigamePool(parsed.words, {}, { allowNew: true, dailyNewTarget: 30 });
  assert.strictEqual(poolDefault.length, 0, 'Undiagnosed 420 words must emit 0 for minigames');
  assert.strictEqual(poolAllowNew.length, 0, 'Undiagnosed 420 words must never leak even with allowNew');

  // Once 2 words are learned (stage 1) and 1 word graduated (stage 7) -> exactly those 3 allowed
  const prog = {};
  prog[parsed.words[0].id] = { ...SRS.createInitialProgress(parsed.words[0].id), stage: 1, nextReviewAt: Date.now() + 600000 };
  prog[parsed.words[1].id] = { ...SRS.createInitialProgress(parsed.words[1].id), stage: 3, nextReviewAt: Date.now() + SRS.DAY_MS };
  prog[parsed.words[2].id] = { ...SRS.createInitialProgress(parsed.words[2].id), stage: 7, nextReviewAt: null };
  const poolMixed = Daily.buildMinigamePool(parsed.words, prog);
  assert.strictEqual(poolMixed.length, 3, 'Learned (stage 1..6) and graduated (stage 7) words must be allowed');
});

test('37. [회귀 V5-01] 신규 0 설정에서 미니게임 미학습 유입 없음', () => {
  const state = Storage.createDefaultState();
  state.settings.dailyNewTarget = 0;
  const words = Storage.getPackWords(state, 'csat');
  // 5 learned words, 67 unstudied built-in words
  const learnedIds = new Set();
  for (let i = 0; i < 5; i++) {
    learnedIds.add(words[i].id);
    state.packs.csat.progress[words[i].id] = {
      ...SRS.createInitialProgress(words[i].id),
      stage: 2,
      nextReviewAt: Date.now() + SRS.DAY_MS
    };
  }
  const pool = Daily.buildMinigamePool(words, state.packs.csat.progress, {
    allowNew: true,
    dailyNewTarget: state.settings.dailyNewTarget
  });
  assert.strictEqual(pool.length, 5);
  for (const w of pool) {
    assert(learnedIds.has(w.id), `Unstudied stage-0 word leaked into minigame pool: ${w.word}`);
  }
});

test('38. [회귀 V5-02] 예약 전 빙고 반복 시 일일 보너스 상한 적용 (1회 20 / 2회 5 / 3회 0)', () => {
  const day1 = Date.UTC(2026, 11, 21, 14, 0, 0);
  const day2 = day1 + SRS.DAY_MS;
  const profile = Rewards.createInitialProfile();
  const startCoins = profile.coins;

  // Early-practice word answer grants 0 XP & 0 coins
  const earlyProg = { ...SRS.createInitialProgress('w-bingo-early'), stage: 2, nextReviewAt: day1 + SRS.DAY_MS };
  const rev = SRS.applyReview(earlyProg, true, day1);
  assert.strictEqual(rev.isEarlyPractice, true);
  const ansRew = Rewards.applyAnswerReward({
    profile,
    wordProgress: rev.progress,
    reviewResult: rev,
    mode: 'bingo',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: day1
  });
  assert.strictEqual(ansRew.xpGained, 0);
  assert.strictEqual(ansRew.coinsGained, 0);

  // Repeated Bingo clears on same day: 1st=+20, 2nd=+5, 3rd=0, 4th=0
  const b1 = Rewards.applyMinigameBonus(profile, 'bingo', day1);
  const b2 = Rewards.applyMinigameBonus(profile, 'bingo', day1 + 60000);
  const b3 = Rewards.applyMinigameBonus(profile, 'bingo', day1 + 120000);
  const b4 = Rewards.applyMinigameBonus(profile, 'bingo', day1 + 180000);
  assert.strictEqual(b1.coinsGained, 20);
  assert.strictEqual(b2.coinsGained, 5);
  assert.strictEqual(b3.coinsGained, 0);
  assert.strictEqual(b3.capped, true);
  assert.strictEqual(b4.coinsGained, 0);
  assert.strictEqual(profile.coins, startCoins + 25);

  // Next day resets cap
  const bNextDay = Rewards.applyMinigameBonus(profile, 'bingo', day2);
  assert.strictEqual(bNextDay.coinsGained, 20);
  assert.strictEqual(profile.coins, startCoins + 45);
});

test('39. [회귀 V5-02] 퍼즐 반복 시 일일 보너스 상한 적용 (1회 20 / 2회 5 / 3회 0)', () => {
  const day1 = Date.UTC(2026, 11, 21, 16, 0, 0);
  const profileA = Rewards.createInitialProfile();
  const profileB = Rewards.createInitialProfile();

  const p1 = Rewards.applyMinigameBonus(profileA, 'puzzle', day1);
  const p2 = Rewards.applyMinigameBonus(profileA, 'puzzle', day1 + 10000);
  const p3 = Rewards.applyMinigameBonus(profileA, 'puzzle', day1 + 20000);
  assert.strictEqual(p1.coinsGained, 20);
  assert.strictEqual(p2.coinsGained, 5);
  assert.strictEqual(p3.coinsGained, 0);
  assert.strictEqual(p3.capped, true);

  // Different student has independent daily cap
  const pB1 = Rewards.applyMinigameBonus(profileB, 'puzzle', day1);
  assert.strictEqual(pB1.coinsGained, 20);
});

test('40. [회귀 V5-03] 전 글자 힌트 시 독립 인출 미기록·단계 상승 제한 + 일부 힌트 구분 + 숨은 단어 별도 모드', () => {
  const now = Date.UTC(2026, 11, 21, 15, 0, 0);
  const profile = Rewards.createInitialProfile();

  // Case A: All letters hinted -> NO stage advance, NO independent recall, 0 XP/coins
  const dueProg = { ...SRS.createInitialProgress('w-hint-all'), stage: 1, nextReviewAt: now - 1000, correctCount: 1, consecutiveCorrect: 1 };
  const revAll = SRS.applyReview(dueProg, true, now, { hintUsed: true, allHinted: true });
  assert.strictEqual(revAll.isAssistedPractice, true);
  assert.strictEqual(revAll.newStage, 1, 'All-hinted completion must NOT advance SRS stage');
  assert.strictEqual(revAll.progress.correctCount, 1, 'All-hinted completion must NOT increment independent correctCount');
  assert.strictEqual(revAll.progress.lastAnswerHintUsed, true);

  const rewAll = Rewards.applyAnswerReward({
    profile,
    wordProgress: revAll.progress,
    reviewResult: revAll,
    mode: 'puzzle_scramble',
    isCorrect: true,
    hintUsed: true,
    totalWordCount: 72,
    nowMs: now
  });
  assert.strictEqual(rewAll.xpGained, 0);
  assert.strictEqual(rewAll.coinsGained, 0);
  assert.strictEqual(profile.totalCorrect, 0, 'All-hinted completion must NOT increment independent totalCorrect');

  // Case B: Partial hint -> distinguished as assisted practice success (assistedCorrectCount++, independent unchanged)
  const dueProg2 = { ...SRS.createInitialProgress('w-hint-part'), stage: 1, nextReviewAt: now - 1000 };
  const revPart = SRS.applyReview(dueProg2, true, now, { hintUsed: true, allHinted: false });
  assert.strictEqual(revPart.hintUsed, true);
  assert.strictEqual(revPart.progress.assistedCorrectCount, 1);
  assert.strictEqual(revPart.progress.independentCorrectCount || 0, 0);
  const rewPart = Rewards.applyAnswerReward({
    profile,
    wordProgress: revPart.progress,
    reviewResult: revPart,
    mode: 'puzzle_scramble',
    isCorrect: true,
    hintUsed: true,
    totalWordCount: 72,
    nowMs: now
  });
  assert(rewPart.reason.includes('힌트'), 'Partial-hint answer reason must distinguish assisted practice');
  assert.strictEqual(profile.modeStats.puzzle_scramble.assistedCorrect, 1);

  // Case C: Word Search recorded under separate 'word_search' mode, NOT 'spelling'
  const dueProg3 = { ...SRS.createInitialProgress('w-ws'), stage: 2, nextReviewAt: now - 1000 };
  const revWs = SRS.applyReview(dueProg3, true, now, { hintUsed: false, allHinted: false });
  Rewards.applyAnswerReward({
    profile,
    wordProgress: revWs.progress,
    reviewResult: revWs,
    mode: 'word_search',
    isCorrect: true,
    hintUsed: false,
    totalWordCount: 72,
    nowMs: now
  });
  assert.strictEqual(profile.modeStats.word_search.answered, 1);
  assert.strictEqual(profile.modeStats.word_search.correct, 1);
  assert.strictEqual(profile.modeStats.spelling.answered, 0, 'Word search must NOT pollute spelling stats');
});

test('41. [회귀 N-01 역방향] 진단 후 복습 151개 발생 시 당일 신규 상한 0으로 즉시 축소', () => {
  const state = Storage.createDefaultState();
  state.settings.dailyNewTarget = 30;
  const now = Date.UTC(2026, 11, 21, 10, 0, 0);

  // Morning start: 0 due -> lockedNewCap = 30, allocated = 30
  const initWords = Storage.getPackWords(state, 'csat');
  const rMorning = Daily.ensureDailyRoutine(state, initWords, now, false);
  assert.strictEqual(rMorning.lockedNewCap, 30);
  assert.strictEqual(rMorning.allocatedNewTarget, 30);

  // Student imports 160 existing words and diagnoses 151 as 'unknown' (due immediately today!)
  const lines = ['word,meaning'];
  for (let i = 1; i <= 160; i++) lines.push(`diagdue${i},진단뜻${i}`);
  const parsed = Storage.parseWordsImport(lines.join('\n'), 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  const allWords = Storage.getPackWords(state, 'csat');
  const imported = allWords.filter((w) => w.source === 'imported');
  for (let i = 0; i < 151; i++) {
    state.packs.csat.progress[imported[i].id] = SRS.applyDiagnostic(
      SRS.createInitialProgress(imported[i].id),
      'unknown',
      now + 1000,
      i
    );
  }

  // Calling ensureDailyRoutine again on same day MUST tighten lockedNewCap downward to 0!
  const rAfterDiag = Daily.ensureDailyRoutine(state, allWords, now + 2000, false);
  assert.strictEqual(rAfterDiag.lockedNewCap, 0, 'Diagnosis adding 151+ due words must lower lockedNewCap to 0');
  assert.strictEqual(rAfterDiag.allocatedNewTarget, 0, 'Unstarted new sets must shrink to 0');
  assert.strictEqual(rAfterDiag.sets.reduce((s, x) => s + x.wordIds.length, 0), 0);
});

test('42. [회귀 N-05 부분실패] 호환용 레거시 키 저장만 실패 시 기본 키 실제 저장 잔액까지 원상 복구', () => {
  const mem = new Map();
  let failOnlyLegacyKey = false;
  const flakyStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => {
      if (failOnlyLegacyKey && k === Accounts.LEGACY_STATE_KEY) {
        throw new Error('QuotaExceededError on legacy key');
      }
      mem.set(k, String(v));
    },
    removeItem: (k) => mem.delete(k)
  };

  // Seed legacy pre-multi-account state with real XP so student-default migration path is exercised
  const legacyState = Storage.createDefaultState();
  legacyState.profile.xp = 120;
  legacyState.profile.coins = 300;
  flakyStorage.setItem(Accounts.LEGACY_STATE_KEY, JSON.stringify(legacyState));

  const reg = Accounts.loadRegistry(flakyStorage);
  const defaultStudent = reg.students[0]; // 'student-default' migrated from legacy state
  const st = Accounts.loadStudentState(defaultStudent.id, flakyStorage);
  st.profile.coins = 300;
  assert.strictEqual(Accounts.saveStudentState(defaultStudent.id, st, flakyStorage), true);

  // Trigger partial failure: primary key succeeds, legacy compatibility key throws!
  failOnlyLegacyKey = true;
  const rewardId = reg.admin.rewards[0].id; // 100 coins
  const res = Accounts.redeemAdminReward(reg, defaultStudent, st, rewardId, flakyStorage);
  assert.strictEqual(res.ok, false);
  assert.strictEqual(res.storageFailed, true);
  assert.strictEqual(st.profile.coins, 300, 'In-memory coins must be restored');
  assert.strictEqual(reg.admin.redemptions.length, 0, 'Redemption record must be rolled back');

  // Critical N-05 check: reloaded persisted primary key MUST ALSO still have 300 coins!
  const reloaded = Accounts.loadStudentState(defaultStudent.id, flakyStorage);
  assert.strictEqual(reloaded.profile.coins, 300, 'Persisted primary key coins must also be rolled back on partial legacy write failure');
});

test('43. [회귀 보완] 미니게임 종료·잠금 화면에서 학습시간 미증가 검증', () => {
  const t0 = 5_000_000;
  // Finished Bingo (won: true / summaryShown: true) -> NOT learning context!
  assert.strictEqual(
    StudyTimer.isLearningContextActive('session', { won: true, summaryShown: true }, null, false),
    false,
    'Finished Bingo screen must NOT count as active learning context'
  );
  // Finished Puzzle (summaryShown: true) -> NOT learning context!
  assert.strictEqual(
    StudyTimer.isLearningContextActive('session', { summaryShown: true }, null, false),
    false,
    'Finished Puzzle screen must NOT count as active learning context'
  );
  // Active minigame (won: false, summaryShown: false) -> IS learning context
  assert.strictEqual(
    StudyTimer.isLearningContextActive('session', { won: false, summaryShown: false }, null, false),
    true
  );

  // Tick on finished minigame screen even with mouse input 1s ago -> addActiveSeconds MUST be 0
  const finishedTick = StudyTimer.evaluateTick({
    nowMs: t0 + 1000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: StudyTimer.isLearningContextActive('session', { won: true, summaryShown: true }, null, false),
    idleThresholdMs: 15000
  });
  assert.strictEqual(finishedTick.addScreenSeconds, 1);
  assert.strictEqual(finishedTick.addActiveSeconds, 0);
});

test('44. 가로세로 영어 낱말 퍼즐(Crossword) 교차 생성·번호 배정·첫/끝 글자 힌트 검증', () => {
  const csat = WordPacks.getBuiltInWords('csat').slice(0, 30);
  const cw = MiniGames.generateCrosswordPuzzle(csat, 8);
  assert(cw.words.length >= 4, `Expected at least 4 interlocking crossword words, got ${cw.words.length}`);
  assert(cw.rows > 0 && cw.cols > 0);
  // Verify every placed word matches the grid and has first & last letters prefilled
  for (const w of cw.words) {
    assert(w.clueNum >= 1, 'Each crossword word must have a clue number');
    const first = cw.grid[w.coords[0].r][w.coords[0].c];
    const last = cw.grid[w.coords[w.coords.length - 1].r][w.coords[w.coords.length - 1].c];
    assert.strictEqual(first.prefilled, true, 'First letter must be prefilled like reference crossword');
    assert.strictEqual(last.prefilled, true, 'Last letter must be prefilled like reference crossword');
    const spelled = w.coords.map(({ r, c }) => cw.grid[r][c].answer).join('');
    assert.strictEqual(spelled, w.lower, 'Crossword cells must match word spelling exactly');
  }
});

test('45. 무작위 돌출 영단어 클릭 미확인 시 순수 공부 시간 미증가 & 클릭 후 반영 검증', () => {
  const t0 = 6_000_000;
  // On learning screen with recent mouse input, but floating English word NOT clicked yet -> 0 active seconds!
  const unclicked = StudyTimer.evaluateTick({
    nowMs: t0 + 1000,
    lastInputMs: t0,
    isVisible: true,
    isFocused: true,
    isLearningContext: true,
    focusClickVerified: false,
    idleThresholdMs: 15000
  });
  assert.strictEqual(unclicked.addScreenSeconds, 1);
  assert.strictEqual(unclicked.addActiveSeconds, 0, 'Active study time must NOT increment before clicking popped-up English word');
  assert.strictEqual(unclicked.waitingForFocusClick, true);

  // After clicking popped-up English word -> active seconds increments!
  const clicked = StudyTimer.evaluateTick({
    nowMs: t0 + 2000,
    lastInputMs: t0 + 1500,
    isVisible: true,
    isFocused: true,
    isLearningContext: true,
    focusClickVerified: true,
    idleThresholdMs: 15000
  });
  assert.strictEqual(clicked.addActiveSeconds, 1);
  assert.strictEqual(clicked.waitingForFocusClick, false);

  // Random position generator stays within safe viewport bounds & default interval is 3 minutes (180,000ms)
  assert.strictEqual(StudyTimer.DEFAULT_FOCUS_VALID_MS, 3 * 60 * 1000, 'Focus popup respawn interval must be 3 minutes');
  const pos = StudyTimer.computeRandomPopupPosition(1440, 900);
  assert(pos.left >= 100 && pos.left <= 1200);
  assert(pos.top >= 90 && pos.top <= 800);
});

test('46. 관리자 일일 학습 요약 리포트 생성·보관·이메일 mailto·웹훅 전송 검증', () => {
  const mem = new Map();
  const mockStorage = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };
  const reg = Accounts.loadRegistry(mockStorage);
  Accounts.registerStudent(reg, { name: '동윤', password: 'pw1234', schoolLevel: 'high' }, mockStorage);
  const st = Accounts.loadStudentState(reg.activeStudentId, mockStorage);
  st.profile.xp = 240;
  st.profile.streak = 3;
  st.profile.dailyLogs['2026-12-21'] = {
    reviewed: 12,
    newLearned: 10,
    correct: 19,
    answered: 22,
    diagnosticCount: 5,
    focusClicks: 4,
    xpEarned: 240,
    screenSeconds: 1500,
    activeSeconds: 1120
  };
  Accounts.saveStudentState(reg.activeStudentId, st, mockStorage);

  const rep = Accounts.buildDailyAdminReport(reg, reg.activeStudentId, '2026-12-21', mockStorage);
  assert(rep && rep.summaryText.includes('순수 공부 시간'));
  assert(rep.summaryText.includes('18분 40초'));
  assert(rep.summaryText.includes('집중 확인 영단어 클릭 4회'));
  assert.strictEqual(rep.metrics.accuracyPct, 86);

  const saved = Accounts.saveDailyAdminReport(reg, rep, null, mockStorage);
  assert.strictEqual(saved.ok, true);
  assert.strictEqual(reg.admin.dailyReports.length, 1);

  const cfg = Accounts.updateAdminReportSettings(reg, {
    adminEmail: 'parent@example.com',
    webhookUrl: 'https://example.com/webhook',
    autoSendDaily: true
  }, mockStorage);
  assert.strictEqual(cfg.ok, true);

  const mailto = Accounts.buildAdminMailtoUrl('parent@example.com', rep);
  assert(mailto.startsWith('mailto:parent%40example.com?subject='));
});

test('47. 수능·내신(72) / 토익(30) / 회화(30) 단어팩 완전 분리 및 팩별 독립 로드맵 검증', () => {
  const csat = WordPacks.getBuiltInWords('csat');
  const toeic = WordPacks.getBuiltInWords('toeic');
  const conv = WordPacks.getBuiltInWords('conv');
  assert.strictEqual(csat.length, 72);
  assert.strictEqual(toeic.length, 30);
  assert.strictEqual(conv.length, 30);

  // Zero overlap between the 3 packs
  const csatSet = new Set(csat.map((w) => w.word.toLowerCase()));
  const toeicSet = new Set(toeic.map((w) => w.word.toLowerCase()));
  for (const w of toeic) assert(!csatSet.has(w.word.toLowerCase()), `TOEIC overlaps CSAT: ${w.word}`);
  for (const w of conv) {
    assert(!csatSet.has(w.word.toLowerCase()), `Conv overlaps CSAT: ${w.word}`);
    assert(!toeicSet.has(w.word.toLowerCase()), `Conv overlaps TOEIC: ${w.word}`);
  }

  // Studying 10 words in CSAT must NOT leak into TOEIC or Conv roadmaps, and roadmaps must differ!
  const state = Storage.createDefaultState();
  for (let i = 0; i < 10; i++) {
    state.packs.csat.progress[csat[i].id] = { ...SRS.createInitialProgress(csat[i].id), stage: 2 };
  }

  state.activePackId = 'csat';
  const pCsat = Accounts.computeCurriculumProgress(state, 'high');
  assert.strictEqual(pCsat.isSchoolPack, true);
  assert.strictEqual(pCsat.roadmapStudied, 10);
  assert.strictEqual(pCsat.hs1GoalTarget, 1500);

  state.activePackId = 'toeic';
  const pToeic = Accounts.computeCurriculumProgress(state, 'high');
  assert.strictEqual(pToeic.isSchoolPack, false);
  assert.strictEqual(pToeic.roadmapStudied, 0, 'CSAT studied count must not pollute TOEIC progress');
  assert.strictEqual(pToeic.hs1GoalTarget, 1200);
  assert(pToeic.milestones[0].gradeLabel.includes('토익'));

  state.activePackId = 'conv';
  const pConv = Accounts.computeCurriculumProgress(state, 'high');
  assert.strictEqual(pConv.isSchoolPack, false);
  assert.strictEqual(pConv.roadmapStudied, 0, 'CSAT studied count must not pollute Conv progress');
  assert.strictEqual(pConv.hs1GoalTarget, 1000);
  assert(pConv.milestones[0].gradeLabel.includes('회화'));
});

test('48. 매 단계 완료 후 랜덤 게임·훈련 자동 삽입 + 배운 단어 혼합 출제 + 중복 방지 검증', () => {
  const now = Date.UTC(2026, 11, 21, 16, 0, 0);
  const state = Storage.createDefaultState();
  const words = Storage.getPackWords(state, 'csat');
  const prog = state.packs.csat.progress;

  // Mark 12 words as learned (2 due now so review stage exists), plus 10 undiagnosed imported words
  for (let i = 0; i < 12; i++) {
    prog[words[i].id] = {
      ...SRS.createInitialProgress(words[i].id),
      stage: i < 2 ? 2 : 3,
      nextReviewAt: i < 2 ? now - 60_000 : now + 3600_000,
      diagnosed: true
    };
  }
  const importedLines = ['word,meaning'];
  for (let i = 1; i <= 10; i++) importedLines.push(`undiagword${i},미진단뜻${i}`);
  const parsed = Storage.parseWordsImport(importedLines.join('\n'), 'csv');
  Storage.importWordsIntoPack(state, 'csat', parsed.words, 'skip');
  const allWords = Storage.getPackWords(state, 'csat');

  const routine = Daily.ensureDailyRoutine(state, allWords, now);
  const steps = Daily.buildGuidedCourseSteps(allWords, prog, routine, now, { includeStageGames: true });

  // Every major stage (review, set_test x3, boss) must be immediately followed by a stage_game step!
  const reviewIdx = steps.findIndex((s) => s.kind === 'review');
  assert(reviewIdx >= 0 && steps[reviewIdx + 1].kind === 'stage_game', 'review must be followed by stage_game');

  const setTests = steps.map((s, i) => ({ s, i })).filter((x) => x.s.kind === 'set_test');
  assert.strictEqual(setTests.length, 3);
  for (const { i } of setTests) {
    assert.strictEqual(steps[i + 1].kind, 'stage_game', 'every set_test must be followed by stage_game');
  }

  const bossIdx = steps.findIndex((s) => s.kind === 'boss');
  assert(bossIdx >= 0 && steps[bossIdx + 1].kind === 'stage_game', 'boss must be followed by stage_game');

  // Verify buildStageBonusWords blends recent + previously learned words and NEVER leaks undiagnosed/stage-0
  const recentIds = [words[0].id, words[1].id, words[2].id];
  const bonusWords = Daily.buildStageBonusWords(allWords, prog, { recentWordIds: recentIds, targetCount: 5 });
  assert.strictEqual(bonusWords.length, 5);
  assert(bonusWords.some((w) => recentIds.includes(w.id)), 'Must include some recently learned stage words');
  assert(bonusWords.some((w) => !recentIds.includes(w.id)), 'Must blend with previously learned words');
  for (const w of bonusWords) {
    assert(Daily.isLearnedWord(w, prog), `Stage bonus leaked unlearned/undiagnosed word: ${w.word}`);
  }

  // Verify consecutive rolls pick distinct activities without repeating
  const used = [];
  let lastId = null;
  for (let k = 0; k < 4; k++) {
    const pick = Daily.pickStageInterleaveActivity(allWords, prog, {
      recentWordIds: recentIds,
      usedActivityIds: used,
      lastActivityId: lastId
    });
    assert(pick && pick.words.length >= 2);
    assert(!used.includes(pick.activityId), `Repeated activity ${pick.activityId}`);
    used.push(pick.activityId);
    lastId = pick.activityId;
  }
  assert.strictEqual(new Set(used).size, 4, '4 consecutive stage games must all be distinct activities');
});

test('49. 사용자 등록(본인확인 질문) · 비번찾기(질문/관리자 재설정) · 관리자 계정 삭제 검증', () => {
  const mem = new Map();
  const mockLS = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => mem.set(k, String(v)),
    removeItem: (k) => mem.delete(k)
  };

  const reg = Accounts.loadRegistry(mockLS);
  Accounts.registerStudent(reg, { name: '허동윤', password: 'basepw12', avatar: '🦊', schoolLevel: 'high' }, mockLS);
  const r1 = Accounts.registerStudent(reg, {
    name: '허준호',
    password: 'oldpw123',
    avatar: '🐯',
    schoolLevel: 'high',
    recoveryQuestion: '가장 좋아하는 음식은?',
    recoveryAnswer: '치킨'
  }, mockLS);
  assert.strictEqual(r1.ok, true);
  assert.strictEqual(r1.student.recoveryQuestion, '가장 좋아하는 음식은?');

  // Wrong recovery answer fails
  const badRec = Accounts.resetStudentPasswordByRecovery(reg, r1.student.id, '피자', 'newpw999', mockLS);
  assert.strictEqual(badRec.ok, false);

  // Correct recovery answer resets password and allows login
  const okRec = Accounts.resetStudentPasswordByRecovery(reg, r1.student.id, ' 치킨 ', 'newpw999', mockLS);
  assert.strictEqual(okRec.ok, true);
  assert.strictEqual(Accounts.authenticateAndSwitch(reg, r1.student.id, 'oldpw123', mockLS).ok, false);
  assert.strictEqual(Accounts.authenticateAndSwitch(reg, r1.student.id, 'newpw999', mockLS).ok, true);

  // Admin PIN reset
  assert.strictEqual(Accounts.setupInitialAdminPin(reg, '9876', '9876', mockLS).ok, true);
  assert.strictEqual(Accounts.resetStudentPasswordByAdmin(reg, r1.student.id, '1111', 'admpw77', mockLS).ok, false);
  assert.strictEqual(Accounts.resetStudentPasswordByAdmin(reg, r1.student.id, '9876', 'admpw77', mockLS).ok, true);
  assert.strictEqual(Accounts.authenticateAndSwitch(reg, r1.student.id, 'admpw77', mockLS).ok, true);

  // Admin delete user (cannot delete last remaining user)
  const del1 = Accounts.deleteStudentAccount(reg, r1.student.id, mockLS);
  assert.strictEqual(del1.ok, true);
  assert.strictEqual(reg.students.length, 1);
  const delLast = Accounts.deleteStudentAccount(reg, reg.students[0].id, mockLS);
  assert.strictEqual(delLast.ok, false, 'Must not delete the last remaining student account');
});

test('50. 문장 속 단어·숙어 호버 사전 100% 커버리지 및 숙어(brought together 등) 감지 검증', () => {
  const MiniDict = require('../js/data/miniDict.js');
  const all = [
    ...WordPacks.getBuiltInWords('csat'),
    ...WordPacks.getBuiltInWords('toeic'),
    ...WordPacks.getBuiltInWords('conv')
  ];
  for (const w of all) {
    const tokens = (w.exampleEn || '').match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
    for (const t of tokens) {
      const info = MiniDict.lookup(t);
      assert(info && info.meaning, `Missing hover dictionary entry for token "${t}" in "${w.exampleEn}"`);
    }
  }

  // Exact Image-2 sentence idiom & pack word detection
  const html = MiniDict.annotateSentenceHtml('The festival brought together musicians from diverse cultural backgrounds.');
  assert(html.includes('data-dict-key="brought together"'), 'Must recognize idiom "brought together"');
  assert(html.includes('data-dict-key="cultural backgrounds"'), 'Must recognize collocation "cultural backgrounds"');
  assert(html.includes('dict-pack') && html.includes('data-dict-key="diverse"'), 'Must recognize pack word "diverse"');

  const idiomInfo = MiniDict.lookup('brought together');
  assert.strictEqual(idiomInfo.base, 'bring together');
  assert(idiomInfo.meaning.includes('모으다'));
});

test('51. 관리자 보상 상품 수정(updateAdminReward) · 재정렬 · 저장 실패 롤백 검증', () => {
  const mem = new Map();
  let failSave = false;
  const mockLS = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { if (failSave) throw new Error('QuotaExceeded'); mem.set(k, String(v)); }
  };
  const reg = Accounts.loadRegistry(mockLS);
  const firstId = reg.admin.rewards[0].id;

  // Edit icon, name, cost (higher cost should re-sort cleanly), desc
  const okRes = Accounts.updateAdminReward(reg, firstId, {
    icon: '🍕',
    name: '피자 라지 1판',
    cost: 600,
    desc: '주말 가족 피자 파티!'
  }, mockLS);
  assert.strictEqual(okRes.ok, true);
  assert.strictEqual(okRes.reward.icon, '🍕');
  assert.strictEqual(okRes.reward.name, '피자 라지 1판');
  assert.strictEqual(okRes.reward.cost, 600);
  assert.strictEqual(reg.admin.rewards[reg.admin.rewards.length - 1].id, firstId, 'Must re-sort by cost ascending');

  // Validation error on cost <= 0
  assert.strictEqual(Accounts.updateAdminReward(reg, firstId, { name: '잘못된 상품', cost: 0 }, mockLS).ok, false);

  // Storage failure must roll back cleanly
  failSave = true;
  const failRes = Accounts.updateAdminReward(reg, firstId, { name: '실패 테스트', cost: 50 }, mockLS);
  assert.strictEqual(failRes.ok, false);
  const afterRollback = reg.admin.rewards.find((r) => r.id === firstId);
  assert.strictEqual(afterRollback.name, '피자 라지 1판', 'Reward name must roll back on storage error');
  assert.strictEqual(afterRollback.cost, 600, 'Reward cost must roll back on storage error');
});

test('52. 영어 지문 독해(8편) · 영어 듣기 평가(10문항) 데이터 무결성 + 100% 호버 사전 커버리지 검증', () => {
  const CompData = require('../js/data/comprehensionData.js');
  const MiniDict = require('../js/data/miniDict.js');

  assert(CompData.READING_PASSAGES.length >= 8);
  assert(CompData.LISTENING_ITEMS.length >= 10);

  // Check every pack has both reading passages and listening items
  for (const pid of ['csat', 'toeic', 'conv']) {
    assert(CompData.getReadingPassages(pid).length >= 2, `Pack ${pid} needs reading passages`);
    assert(CompData.getListeningItems(pid).length >= 2, `Pack ${pid} needs listening items`);
  }

  // Verify every question has 4 options, valid answerIndex, explanation, and 100% hover dictionary coverage
  for (const p of CompData.READING_PASSAGES) {
    assert(p.passageEn.length >= 2 && p.passageKo.length === p.passageEn.length);
    for (const para of p.passageEn) {
      const toks = para.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
      for (const t of toks) {
        assert(MiniDict.lookup(t), `Missing dictionary entry "${t}" in reading passage ${p.id}`);
      }
    }
    for (const q of p.questions) {
      assert.strictEqual(q.options.length, 4);
      assert(q.answerIndex >= 0 && q.answerIndex < 4);
      assert(q.explanation && q.explanation.length > 5);
    }
  }

  for (const lc of CompData.LISTENING_ITEMS) {
    assert(lc.script.length >= 2);
    for (const line of lc.script) {
      const toks = line.en.match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
      for (const t of toks) {
        assert(MiniDict.lookup(t), `Missing dictionary entry "${t}" in listening item ${lc.id}`);
      }
    }
    assert.strictEqual(lc.options.length, 4);
    assert(lc.answerIndex >= 0 && lc.answerIndex < 4);
  }

  // StudyTimer treats comprehension screen as an active learning context
  assert.strictEqual(StudyTimer.isLearningContextActive('comprehension', null, null, false), true);
  assert.strictEqual(StudyTimer.isLearningContextActive('comprehension', null, null, true), false);
});

test('53. 철자 타이핑 단계별 알파벳 힌트 점진 축소 (0~1단계 첫+끝 → 2~3단계 첫 글자만 → 4단계+ 미제공) 검증', () => {
  const UI = require('../js/ui/components.js');

  // Stage 0 (신규) & Stage 1 (10분): first + last revealed
  const p0 = UI.getSpellingHintPolicy(0);
  const p1 = UI.getSpellingHintPolicy(1);
  assert.strictEqual(p0.tier, 'first_last');
  assert.strictEqual(p0.revealFirst, true);
  assert.strictEqual(p0.revealLast, true);
  assert.strictEqual(p1.tier, 'first_last');

  const html0 = UI.renderLetterSlots('sustain', { revealFirst: p0.revealFirst, revealLast: p0.revealLast });
  const revealed0 = [...html0.matchAll(/<span class="slot-box revealed">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepStrictEqual(revealed0, ['s', 'n'], 'Stage 0~1 must reveal first and last letters (s, n)');

  // Stage 2 (1일) & Stage 3 (3일): first letter ONLY
  const p2 = UI.getSpellingHintPolicy(2);
  const p3 = UI.getSpellingHintPolicy(3);
  assert.strictEqual(p2.tier, 'first_only');
  assert.strictEqual(p2.revealFirst, true);
  assert.strictEqual(p2.revealLast, false);
  assert.strictEqual(p3.tier, 'first_only');

  const html2 = UI.renderLetterSlots('sustain', { revealFirst: p2.revealFirst, revealLast: p2.revealLast });
  const revealed2 = [...html2.matchAll(/<span class="slot-box revealed">([^<]+)<\/span>/g)].map((m) => m[1]);
  assert.deepStrictEqual(revealed2, ['s'], 'Stage 2~3 must reveal ONLY first letter (s)');

  // Stage 4 (7일) ~ Stage 7 (졸업): NO letters revealed
  for (const st of [4, 5, 6, 7]) {
    const pst = UI.getSpellingHintPolicy(st);
    assert.strictEqual(pst.tier, 'none');
    assert.strictEqual(pst.revealFirst, false);
    assert.strictEqual(pst.revealLast, false);
    const htmlSt = UI.renderLetterSlots('sustain', { revealFirst: pst.revealFirst, revealLast: pst.revealLast });
    const revealedSt = [...htmlSt.matchAll(/<span class="slot-box revealed">([^<]+)<\/span>/g)].map((m) => m[1]);
    assert.deepStrictEqual(revealedSt, [], `Stage ${st} must reveal NO letters`);
  }
});

test('54. 내장 132개 전 단어 + 가져온 커스텀 단어 오프라인 일러스트 카드 100% 커버리지 검증', () => {
  const WordVisuals = require('../js/ui/wordVisuals.js');
  const allBuiltIn = [
    ...WordPacks.WORD_PACKS.csat.words,
    ...WordPacks.WORD_PACKS.toeic.words,
    ...WordPacks.WORD_PACKS.conv.words
  ];
  assert.strictEqual(allBuiltIn.length, 132);

  for (const w of allBuiltIn) {
    const key = w.word.toLowerCase();
    assert(WordVisuals.WORD_VISUAL_MAP[key], `Missing explicit visual entry for built-in word: ${w.word}`);
    const spec = WordVisuals.classifyWordVisual(w);
    assert(WordVisuals.SCENES[spec.scene], `Invalid scene "${spec.scene}" for ${w.word}`);
    const html = WordVisuals.renderWordVisualCard(w);
    assert(html.includes('<svg') && html.includes('word-visual-card') && html.includes(spec.tag), `Visual card SVG failed for ${w.word}`);
  }

  // Imported custom word without explicit entry gets smart semantic illustration fallback
  const customWord = { id: 'imp-1', word: 'perseverance', pos: '명사', meaning: '끈기, 인내하며 목표를 이루는 힘' };
  const customHtml = WordVisuals.renderWordVisualCard(customWord);
  assert(customHtml.includes('<svg') && customHtml.includes('word-visual-card'), 'Imported word must receive semantic illustration');

  // Custom imageUrl renders photo element
  const photoWord = { id: 'imp-2', word: 'apple', pos: '명사', meaning: '사과', imageUrl: 'data:image/png;base64,AAAA' };
  const photoHtml = WordVisuals.renderWordVisualCard(photoWord);
  assert(photoHtml.includes('wv-custom-photo') && photoHtml.includes('data:image/png;base64,AAAA'), 'Custom imageUrl must render img element');
});

test('55. 보상 상품 교환 신청 시 관리자 메시지 자동 전달 · 이메일/SMS · 미확인 배지 · 저장 실패 롤백 검증', () => {
  const mem = new Map();
  let failSave = false;
  const mockLS = {
    getItem: (k) => (mem.has(k) ? mem.get(k) : null),
    setItem: (k, v) => { if (failSave) throw new Error('QuotaExceeded'); mem.set(k, String(v)); }
  };

  const reg = Accounts.loadRegistry(mockLS);
  const stRes = Accounts.registerStudent(reg, { name: '허정호', password: 'pw1234', schoolLevel: 'high' }, mockLS);
  assert.strictEqual(stRes.ok, true);
  const stState = Accounts.loadStudentState(stRes.student.id, mockLS);
  stState.profile.coins = 220;
  Accounts.saveStudentState(stRes.student.id, stState, mockLS);

  Accounts.updateAdminReportSettings(reg, {
    adminEmail: 'parent@example.com',
    adminPhone: '010-1234-5678',
    webhookUrl: 'https://example.com/hook',
    autoSendDaily: true
  }, mockLS);

  // Redeem reward with student note -> creates unread admin message
  const rewardId = reg.admin.rewards[0].id;
  const redRes = Accounts.redeemAdminReward(reg, stRes.student, stState, rewardId, mockLS, { note: '초코맛 아이스크림 부탁해요!' });
  assert.strictEqual(redRes.ok, true);
  assert(redRes.message && redRes.message.id, 'Redemption must create an admin message');
  assert.strictEqual(redRes.message.read, false);
  assert(redRes.message.messageText.includes('허정호') && redRes.message.messageText.includes('초코맛 아이스크림 부탁해요!'));
  assert.strictEqual(Accounts.getUnreadAdminMessagesCount(reg), 1);

  // Mailto & SMS links properly populated
  const mailto = Accounts.buildRedemptionMailtoUrl('parent@example.com', redRes.message);
  assert(mailto.startsWith('mailto:parent%40example.com?subject=') && mailto.includes('body='));
  const sms = Accounts.buildRedemptionSmsUrl('010-1234-5678', redRes.message);
  assert(sms.startsWith('sms:01012345678?body='));

  // Daily Admin Report also summarizes pending rewards
  const dailyRep = Accounts.buildDailyAdminReport(reg, stRes.student.id, SRS.getDateKey(), mockLS, stState);
  assert(dailyRep.summaryText.includes('미지급 보상 상품 신청'), 'Daily report should include pending reward request');

  // Marking fulfilled automatically clears unread flag
  Accounts.toggleRedemptionFulfilled(reg, redRes.record.id, mockLS);
  assert.strictEqual(Accounts.getUnreadAdminMessagesCount(reg), 0);

  // Storage failure must roll back coins, redemptions, AND admin messages atomically
  const prevCoins = stState.profile.coins;
  const prevMsgLen = reg.admin.messages.length;
  failSave = true;
  const failRed = Accounts.redeemAdminReward(reg, stRes.student, stState, rewardId, mockLS, { note: '롤백 테스트' });
  assert.strictEqual(failRed.ok, false);
  assert.strictEqual(stState.profile.coins, prevCoins);
  assert.strictEqual(reg.admin.messages.length, prevMsgLen, 'Admin message must roll back on storage failure');
});

test('57. 독해 24편·듣기 24문항 확장 풀 및 매월 1일 자동 순환(1단계→2단계→3단계) 검증', () => {
  const CompData = require('../js/data/comprehensionData.js');
  assert.strictEqual(CompData.READING_PASSAGES.length, 24, 'Reading bank must have 24 passages');
  assert.strictEqual(CompData.LISTENING_ITEMS.length, 24, 'Listening bank must have 24 items');

  // Verify consecutive months produce fresh non-overlapping Stage-1 sets!
  const dec2026 = new Date(2026, 11, 21);
  const jan2027 = new Date(2027, 0, 5);
  const feb2027 = new Date(2027, 1, 10);

  const rDec = CompData.getMonthlyReadingBatch('csat', 1, dec2026);
  const rJan = CompData.getMonthlyReadingBatch('csat', 1, jan2027);
  const rFeb = CompData.getMonthlyReadingBatch('csat', 1, feb2027);
  assert.strictEqual(rDec.edition.label, '2026년 12월호');
  assert.strictEqual(rJan.edition.label, '2027년 1월호');
  assert.strictEqual(rDec.totalStages, 3);

  const decIds = new Set(rDec.items.map((x) => x.id));
  const janIds = new Set(rJan.items.map((x) => x.id));
  const febIds = new Set(rFeb.items.map((x) => x.id));
  for (const id of janIds) assert(!decIds.has(id), 'Jan Stage-1 reading must rotate away from Dec Stage-1');
  for (const id of febIds) assert(!janIds.has(id), 'Feb Stage-1 reading must rotate away from Jan Stage-1');

  // Listening monthly rotation & multi-stage disjointness for conv pack (6 items -> 3 stages of 2)
  const lS1 = CompData.getMonthlyListeningBatch('conv', 1, dec2026);
  const lS2 = CompData.getMonthlyListeningBatch('conv', 2, dec2026);
  const lS3 = CompData.getMonthlyListeningBatch('conv', 3, dec2026);
  assert.strictEqual(lS1.totalStages, 3);
  const allStageIds = new Set([...lS1.items, ...lS2.items, ...lS3.items].map((x) => x.id));
  assert.strictEqual(allStageIds.size, 6, 'Stages 1..3 must cover all 6 conv listening items with zero duplicates');

  const lJan1 = CompData.getMonthlyListeningBatch('conv', 1, jan2027);
  assert.notStrictEqual(lJan1.items[0].id, lS1.items[0].id, 'Next month listening Stage-1 must auto-rotate');
});

test('58. 내 기록·진도 일간·월간·연간 누적 학습 및 집중도 자가진단 집계 검증', () => {
  const Stats = require('../js/ui/stats.js');
  const nowMs = Date.UTC(2026, 11, 21, 14, 0, 0); // 2026-12-21
  const mockProfile = {
    dailyLogs: {
      '2025-11-10': { activeSeconds: 1800, screenSeconds: 2000, answered: 30, correct: 27, reviewed: 20, newLearned: 10, xpEarned: 400 },
      '2026-11-15': { activeSeconds: 900, screenSeconds: 1500, answered: 20, correct: 16, reviewed: 10, newLearned: 10, xpEarned: 250 },
      '2026-12-20': { activeSeconds: 1200, screenSeconds: 1500, answered: 25, correct: 20, reviewed: 15, newLearned: 10, xpEarned: 320 },
      '2026-12-21': { activeSeconds: 600, screenSeconds: 1000, answered: 15, correct: 12, reviewed: 5, newLearned: 10, xpEarned: 180 }
    }
  };

  const res = Stats.buildCumulativeStudyAnalytics(mockProfile, nowMs);
  assert.strictEqual(res.todaySummary.activeSeconds, 600);
  assert.strictEqual(res.todaySummary.focusPct, 60);

  assert.strictEqual(res.monthSummary.daysAttended, 2, 'Dec 2026 must aggregate 2 attended days');
  assert.strictEqual(res.monthSummary.activeSeconds, 1800);
  assert.strictEqual(res.monthSummary.screenSeconds, 2500);
  assert.strictEqual(res.monthSummary.focusPct, 72);
  assert.strictEqual(res.monthSummary.answered, 40);

  assert.strictEqual(res.yearSummary.daysAttended, 3, '2026 must aggregate Nov + Dec (3 days)');
  assert.strictEqual(res.yearSummary.activeSeconds, 2700);
  assert.strictEqual(res.yearSummary.screenSeconds, 4000);

  assert.strictEqual(res.allTimeSummary.daysAttended, 4, 'All-time must aggregate 2025 + 2026 (4 days)');
  assert.strictEqual(res.allTimeSummary.activeSeconds, 4500);
  assert.strictEqual(res.allTimeSummary.screenSeconds, 6000);
  assert.strictEqual(res.allTimeSummary.focusPct, 75);
  assert.strictEqual(res.focusDiagnosis.grade, 'A', '75% overall focus should diagnose as A grade');

  assert.strictEqual(res.dailySeries.length, 14);
  assert.strictEqual(res.monthlySeries.length, 12);
  assert.strictEqual(res.yearlySeries.length, 2, 'Must list both 2025 and 2026');
});

test('59. 관리자 별도 아이디(admin) 분리 · 학생(허정호) 전용 등록 · 예약 아이디 차단 검증', () => {
  const mem = new Map();
  const mockLS = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
  const reg = Accounts.loadRegistry(mockLS);

  assert.strictEqual(reg.admin.username, 'admin');
  // Student cannot register with reserved admin ID
  assert.strictEqual(Accounts.registerStudent(reg, { name: 'admin', password: 'pw1234' }, mockLS).ok, false);
  assert.strictEqual(Accounts.registerStudent(reg, { name: 'ADMIN', password: 'pw1234' }, mockLS).ok, false);
  assert.strictEqual(Accounts.registerStudent(reg, { name: '관리자', password: 'pw1234' }, mockLS).ok, false);

  // 허정호 registers cleanly strictly as a student
  const st = Accounts.registerStudent(reg, { name: '허정호', password: 'pw1234', schoolLevel: 'high' }, mockLS);
  assert.strictEqual(st.ok, true);

  // Admin PIN setup + credential verification requires username === 'admin'
  assert.strictEqual(Accounts.setupInitialAdminPin(reg, '7391', '7391', mockLS).ok, true);
  assert.strictEqual(Accounts.verifyAdminCredentials(reg, '허정호', '7391').ok, false, 'Student name must NOT authenticate as admin');
  assert.strictEqual(Accounts.verifyAdminCredentials(reg, 'admin', '9999').ok, false, 'Wrong admin password must fail');
  const okAdmin = Accounts.verifyAdminCredentials(reg, 'admin', '7391');
  assert.strictEqual(okAdmin.ok, true);
  assert.strictEqual(okAdmin.username, 'admin');
});

test('60. 전체 학생 + 관리자 설정 통합 백업/복원(exportWorkspaceBundleJson / importWorkspaceBundleJson) 검증', () => {
  const memSrc = new Map();
  const srcLS = { getItem: (k) => (memSrc.has(k) ? memSrc.get(k) : null), setItem: (k, v) => memSrc.set(k, String(v)) };
  const regSrc = Accounts.loadRegistry(srcLS);
  Accounts.setupInitialAdminPin(regSrc, '7391', '7391', srcLS);
  const s1 = Accounts.registerStudent(regSrc, { name: '허정호', password: 'pw1234', schoolLevel: 'high' }, srcLS);
  const st1 = Accounts.loadStudentState(s1.student.id, srcLS);
  st1.profile.xp = 888;
  st1.profile.coins = 140;
  Accounts.saveStudentState(s1.student.id, st1, srcLS);

  const bundleJson = Accounts.exportWorkspaceBundleJson(regSrc, srcLS);

  // Restore into a completely fresh domain/device storage
  const memDst = new Map();
  const dstLS = { getItem: (k) => (memDst.has(k) ? memDst.get(k) : null), setItem: (k, v) => memDst.set(k, String(v)) };
  const imp = Accounts.importWorkspaceBundleJson(bundleJson, dstLS);
  assert.strictEqual(imp.ok, true);
  assert.strictEqual(imp.registry.students.some((s) => s.name === '허정호'), true);
  assert.strictEqual(Accounts.verifyAdminCredentials(imp.registry, 'admin', '7391').ok, true, 'Admin PIN must transfer cleanly');
  const restoredSt1 = Accounts.loadStudentState(s1.student.id, dstLS);
  assert.strictEqual(restoredSt1.profile.xp, 888);
  assert.strictEqual(restoredSt1.profile.coins, 140);
});

test('61. 카카오톡·인앱 브라우저 감지 및 외부 브라우저(크롬·Safari) 원클릭 이동 URL 생성 검증', () => {
  const UI = require('../js/ui/components.js');
  const liveUrl = 'https://hurs260725-bit.github.io/dongyun-junho-wordgame/';

  const kakaoAndroidUa = 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36 KAKAOTALK 10.6.0';
  const kakaoEnv = UI.detectInAppBrowser(kakaoAndroidUa);
  assert.strictEqual(kakaoEnv.isInApp, true);
  assert.strictEqual(kakaoEnv.isKakaoTalk, true);
  assert.strictEqual(kakaoEnv.isAndroid, true);
  assert.strictEqual(kakaoEnv.appName, '카카오톡');
  assert.strictEqual(
    UI.buildExternalBrowserUrl(liveUrl, kakaoAndroidUa),
    'kakaotalk://web/openExternal?url=' + encodeURIComponent(liveUrl)
  );

  const naverAndroidUa = 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 NAVER(inapp; search; 1000; 12.6.0)';
  const naverEnv = UI.detectInAppBrowser(naverAndroidUa);
  assert.strictEqual(naverEnv.isInApp, true);
  assert.strictEqual(naverEnv.appName, '네이버 앱');
  const naverIntent = UI.buildExternalBrowserUrl(liveUrl, naverAndroidUa);
  assert(naverIntent && naverIntent.startsWith('intent://hurs260725-bit.github.io/dongyun-junho-wordgame/#Intent;scheme=https;package=com.android.chrome;'));

  const normalChromeUa = 'Mozilla/5.0 (Linux; Android 14; SM-S928N) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Mobile Safari/537.36';
  const chromeEnv = UI.detectInAppBrowser(normalChromeUa);
  assert.strictEqual(chromeEnv.isInApp, false);
  assert.strictEqual(UI.buildExternalBrowserUrl(liveUrl, normalChromeUa), null);
});

test('62. 신규 기기·스마트폰 설치 시 "예비고1 학생" 자동 등록 금지 및 미사용 임시 계정 자동 정리 검증', () => {
  // 1) Brand new smartphone / browser install -> 0 registered students, no '예비고1 학생'!
  const memFresh = new Map();
  const freshLS = {
    getItem: (k) => (memFresh.has(k) ? memFresh.get(k) : null),
    setItem: (k, v) => memFresh.set(k, String(v)),
    removeItem: (k) => memFresh.delete(k)
  };
  const freshReg = Accounts.loadRegistry(freshLS);
  assert.strictEqual(freshReg.students.length, 0, 'Fresh install must start with 0 registered students');
  assert.strictEqual(freshReg.activeStudentId, null);
  assert.strictEqual(freshReg.sessionLocked, true);

  // 2) Existing phone that had auto-generated '예비고1 학생' (even with passwordConfigured or 10 XP preview clicks) -> auto-pruned on load!
  const memGhost = new Map();
  const ghostLS = {
    getItem: (k) => (memGhost.has(k) ? memGhost.get(k) : null),
    setItem: (k, v) => memGhost.set(k, String(v)),
    removeItem: (k) => memGhost.delete(k)
  };
  ghostLS.setItem(Accounts.ACCOUNTS_KEY, JSON.stringify({
    activeStudentId: 'student-default',
    sessionLocked: false,
    students: [{
      id: 'student-default',
      name: '예비고1 학생',
      avatar: '🦊',
      schoolLevel: 'high',
      salt: 'some_salt',
      passwordHash: 'some_hash',
      passwordConfigured: true
    }]
  }));
  const previewState = Storage.createDefaultState();
  previewState.profile.xp = 10;
  Accounts.saveStudentState('student-default', previewState, ghostLS);
  const cleanedReg = Accounts.loadRegistry(ghostLS);
  assert.strictEqual(cleanedReg.students.length, 0, 'Auto-generated placeholder 예비고1 학생 must always be pruned');
  assert.strictEqual(cleanedReg.activeStudentId, null);
  assert.strictEqual(cleanedReg.sessionLocked, true);

  // 3) Safety check: a renamed or user-registered student account is ALWAYS preserved!
  const memReal = new Map();
  const realLS = {
    getItem: (k) => (memReal.has(k) ? memReal.get(k) : null),
    setItem: (k, v) => memReal.set(k, String(v)),
    removeItem: (k) => memReal.delete(k)
  };
  realLS.setItem(Accounts.ACCOUNTS_KEY, JSON.stringify({
    activeStudentId: 'student-default',
    sessionLocked: false,
    students: [{
      id: 'student-default',
      name: '허준호',
      avatar: '🦊',
      schoolLevel: 'high',
      salt: 'custom_salt',
      passwordHash: 'hash_abc',
      passwordConfigured: true
    }]
  }));
  const realState = Storage.createDefaultState();
  realState.profile.xp = 350;
  Accounts.saveStudentState('student-default', realState, realLS);
  const keptReg = Accounts.loadRegistry(realLS);
  assert.strictEqual(keptReg.students.length, 1, 'Renamed or user-registered student account must be preserved');
});

test('63. Firebase 클라우드 자동 동기화 — PC 계정·관리자 비번·삭제 이력 → 신규 스마트폰 무충돌 병합 검증', () => {
  const CloudSync = require('../js/core/cloudSync.js');

  // PC has admin PIN + 2 students (허동윤, 허준호) + custom reward
  const pcMem = new Map();
  const pcLS = { getItem: (k) => (pcMem.has(k) ? pcMem.get(k) : null), setItem: (k, v) => pcMem.set(k, String(v)), removeItem: (k) => pcMem.delete(k) };
  const pcReg = Accounts.loadRegistry(pcLS);
  Accounts.setupInitialAdminPin(pcReg, '7391', '7391', pcLS);
  const s1 = Accounts.registerStudent(pcReg, { name: '허동윤', password: 'pw1111', schoolLevel: 'high' }, pcLS).student;
  const s2 = Accounts.registerStudent(pcReg, { name: '허준호', password: 'pw2222', schoolLevel: 'middle' }, pcLS).student;
  Accounts.addAdminReward(pcReg, { name: '치킨 교환권', cost: 400, icon: '🍗', desc: '주말 치킨' }, pcLS);

  // Brand-new smartphone starts completely empty (0 students, unconfigured admin PIN)
  const phMem = new Map();
  const phLS = { getItem: (k) => (phMem.has(k) ? phMem.get(k) : null), setItem: (k, v) => phMem.set(k, String(v)), removeItem: (k) => phMem.delete(k) };
  const phoneReg = Accounts.loadRegistry(phLS);
  assert.strictEqual(phoneReg.students.length, 0);
  assert.strictEqual(Accounts.needsAdminPinSetup(phoneReg), true);

  // Merge remote PC registry onto fresh phone -> admin PIN + both students + reward appear immediately!
  const merged = CloudSync.mergeRegistries(phoneReg, pcReg);
  assert.strictEqual(merged.students.length, 2);
  assert.strictEqual(Accounts.needsAdminPinSetup(merged), false, 'Phone must adopt PC admin PIN automatically');
  assert.strictEqual(Accounts.verifyAdminCredentials(merged, 'admin', '7391').ok, true);
  assert(merged.admin.rewards.some((r) => r.name === '치킨 교환권'));

  // Deleting a student on PC propagates deletion cleanly on next sync
  Accounts.deleteStudentAccount(pcReg, s2.id, pcLS);
  const mergedAfterDel = CloudSync.mergeRegistries(merged, pcReg);
  assert.strictEqual(mergedAfterDel.students.length, 1);
  assert.strictEqual(mergedAfterDel.students[0].id, s1.id);

  // Config snippet URL parser works with both raw URL and full Firebase config JS object
  const snippet = 'const firebaseConfig = { apiKey: "AIzaTestKey123", databaseURL: "https://my-app-default-rtdb.asia-southeast1.firebasedatabase.app/" };';
  assert.strictEqual(CloudSync.normalizeDatabaseUrl(snippet), 'https://my-app-default-rtdb.asia-southeast1.firebasedatabase.app');
  assert.strictEqual(CloudSync.extractApiKeyFromSnippet(snippet), 'AIzaTestKey123');
});

test('64. Firebase 클라우드 자동 동기화 — 학생별 SRS 진도·일일 기록 무충돌 병합 및 모의 RTDB 왕복 동기화 검증', () => {
  const CloudSync = require('../js/core/cloudSync.js');

  const pcState = Storage.createDefaultState();
  pcState.updatedAt = 1000;
  pcState.profile.xp = 240;
  pcState.profile.dailyLogs['2026-12-22'] = { reviewed: 5, newLearned: 10, correct: 14, answered: 15, xpEarned: 240, screenSeconds: 600, activeSeconds: 480 };
  pcState.packs.csat.progress['csat-001'] = { ...SRS.createInitialProgress('csat-001'), stage: 3, lastReviewedAt: 2000, correctCount: 3 };

  const phoneState = Storage.createDefaultState();
  phoneState.updatedAt = 3000;
  phoneState.profile.xp = 310;
  phoneState.profile.coins = 85;
  phoneState.profile.dailyLogs['2026-12-22'] = { reviewed: 8, newLearned: 10, correct: 17, answered: 18, xpEarned: 310, screenSeconds: 900, activeSeconds: 720 };
  phoneState.packs.csat.progress['csat-002'] = { ...SRS.createInitialProgress('csat-002'), stage: 2, lastReviewedAt: 2500, correctCount: 2 };

  const merged = CloudSync.mergeStudentStates(pcState, phoneState);
  assert.strictEqual(merged.profile.xp, 310);
  assert.strictEqual(merged.profile.coins, 85);
  assert.strictEqual(merged.profile.dailyLogs['2026-12-22'].activeSeconds, 720);
  assert.strictEqual(merged.packs.csat.progress['csat-001'].stage, 3, 'PC word progress must NOT be lost');
  assert.strictEqual(merged.packs.csat.progress['csat-002'].stage, 2, 'Phone word progress must NOT be lost');

  // RTDB URL builder
  const url = CloudSync.buildRtdbPathUrl({
    databaseURL: 'https://family-app-default-rtdb.asia-southeast1.firebasedatabase.app/',
    workspaceKey: 'dongyun-junho-main'
  }, 'registry');
  assert.strictEqual(url, 'https://family-app-default-rtdb.asia-southeast1.firebasedatabase.app/wordrecall/dongyun-junho-main/registry.json');

  // Regression: Firebase RTDB strips empty arrays (wordIds:[], todayWrongIds:[], badges:[]) -> mergeLoadedState restores all safely!
  const strippedFromFirebase = {
    activePackId: 'csat',
    profile: { xp: 100 },
    dailyRoutine: {
      date: SRS.getDateKey(),
      packId: 'csat',
      sets: [
        { index: 0, label: '세트 1', wordIds: ['csat-001'], studied: false, miniTestPassed: false, bestScore: 0 },
        { index: 1, label: '세트 2', studied: false, miniTestPassed: false, bestScore: 0 } // wordIds stripped!
      ]
      // todayWrongIds & todayNewTouchedIds stripped!
    }
  };
  const restored = Storage.mergeLoadedState(strippedFromFirebase);
  assert(Array.isArray(restored.profile.badges));
  assert(Array.isArray(restored.dailyRoutine.sets[1].wordIds));
  assert(Array.isArray(restored.dailyRoutine.todayWrongIds));
  assert(Array.isArray(restored.dailyRoutine.todayNewTouchedIds));
});

// Async webhook delivery verification
(async () => {
  try {
    const mem = new Map();
    const mockLS = { getItem: (k) => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)) };
    const reg = Accounts.loadRegistry(mockLS);
    const stRes = Accounts.registerStudent(reg, { name: '허정호', password: 'pw1234', schoolLevel: 'high' }, mockLS);
    const stState = Accounts.loadStudentState(stRes.student.id, mockLS);
    stState.profile.coins = 200;
    Accounts.saveStudentState(stRes.student.id, stState, mockLS);
    Accounts.updateAdminReportSettings(reg, { adminEmail: 'parent@example.com', webhookUrl: 'https://example.com/hook', autoSendDaily: true }, mockLS);
    const redRes = Accounts.redeemAdminReward(reg, stRes.student, stState, reg.admin.rewards[0].id, mockLS, { note: '웹훅 알림 테스트' });
    let postedBody = null;
    const whRes = await Accounts.sendRedemptionAlertViaWebhook(reg, redRes.message, async (_u, opt) => {
      postedBody = JSON.parse(opt.body);
      return { ok: true, status: 200 };
    }, mockLS);
    assert.strictEqual(whRes.ok, true);
    assert(postedBody && postedBody.type === 'reward_redemption');
    assert.strictEqual(reg.admin.messages[0].deliveryStatus, 'sent');
    assert.strictEqual(reg.admin.messages[0].deliveryChannel, 'webhook');
    console.log('  PASS  56. 보상 상품 신청 관리자 웹훅 자동 전송 및 상태 갱신 검증');
    passed += 1;
  } catch (err) {
    console.error('  FAIL  56. 보상 상품 신청 관리자 웹훅 자동 전송 및 상태 갱신 검증\n        ' + err.message);
    failed += 1;
  }
  console.log(`\nResult: ${passed} passed, ${failed} failed\n`);
  if (failed > 0) process.exit(1);
})();
