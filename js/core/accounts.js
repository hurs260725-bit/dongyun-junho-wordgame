(function (root) {
  'use strict';

  const ACCOUNTS_KEY = 'wordrecall_accounts_v1';
  const STATE_PREFIX = 'wordrecall_student_state_v1_';
  const LEGACY_STATE_KEY = 'wordrecall_app_state_v1';
  const ADMIN_USERNAME = 'admin';

  const AVATARS = ['🦊', '🦁', '🐯', '🐼', '🚀', '⚡', '🎯', '🦉'];

  const RECOVERY_QUESTIONS = [
    '가장 좋아하는 음식은?',
    '가장 좋아하는 색깔은?',
    '태어난 도시(지역)는?',
    '가장 좋아하는 동물 또는 캐릭터는?',
    '다닌 초등학교 이름은?'
  ];

  const SCHOOL_LEVELS = {
    elementary: {
      id: 'elementary',
      label: '초등학생',
      shortLabel: '초등',
      badgeColor: '#059669',
      recommendedGoal: 800,
      goalTitle: '초등 필수 어휘 목표 (800단어)',
      milestones: [
        { id: 'el-1', targetWords: 100, gradeLabel: '초등 입문', title: '초등 기초 (100단어)', desc: '일상 기초 영단어와 파닉스 핵심 어휘 시작' },
        { id: 'el-2', targetWords: 300, gradeLabel: '초등 중급', title: '초등 4~5학년 (300단어)', desc: '초등 교과서 기본 대화와 짧은 읽기 지문 커버' },
        { id: 'el-3', targetWords: 500, gradeLabel: '초등 심화', title: '초등 6학년 (500단어)', desc: '초등 필수 문장과 기본 동사·형용사 탄탄하게 정착' },
        { id: 'el-4', targetWords: 800, gradeLabel: '초등 목표선', title: '초등 졸업 필수 (800단어)', desc: '교육과정 초등 권장 어휘 800단어 완전 정복!', isPrimaryTarget: true },
        { id: 'el-5', targetWords: 1200, gradeLabel: '중학 선행', title: '예비 중1 도약 (1,200단어)', desc: '중학교 1학년 영어 내신까지 자신 있게 앞서가기' }
      ]
    },
    middle: {
      id: 'middle',
      label: '중학생',
      shortLabel: '중등',
      badgeColor: '#0284C7',
      recommendedGoal: 1200,
      goalTitle: '중등 필수 어휘 목표 (1,200단어)',
      milestones: [
        { id: 'md-1', targetWords: 200, gradeLabel: '중1 기초', title: '중학 1학년 기초 (200단어)', desc: '중학교 교과서 첫 단원 핵심 어휘 완성' },
        { id: 'md-2', targetWords: 500, gradeLabel: '중2 핵심', title: '중학 2학년 내신 (500단어)', desc: '중간·기말고사 서술형과 본문 해석 기본기' },
        { id: 'md-3', targetWords: 900, gradeLabel: '중3 내신', title: '중학 3학년 상위권 (900단어)', desc: '중학 고난도 독해와 문법 지문까지 안정적 해석' },
        { id: 'md-4', targetWords: 1200, gradeLabel: '중등 목표선', title: '중등 필수 완성 (1,200단어)', desc: '중학교 교육과정 필수 어휘 1,200단어 완전 정복!', isPrimaryTarget: true },
        { id: 'md-5', targetWords: 1800, gradeLabel: '예비 고1', title: '고등 진입 준비 (1,800단어)', desc: '고등학교 첫 3월 학력평가 1~2등급 대비 선행' }
      ]
    },
    high: {
      id: 'high',
      label: '고등학생',
      shortLabel: '고등',
      badgeColor: '#1D4ED8',
      recommendedGoal: 1500,
      goalTitle: '고1 추천 목표 (1,500단어)',
      milestones: [
        { id: 'hs-1', targetWords: 300, gradeLabel: '고1 입문선', title: '고1 3월 학평 기초 (300단어)', desc: '예비 고1 필수 어휘 출발선 · 기존 420단어 복습으로 바로 돌파!' },
        { id: 'hs-2', targetWords: 800, gradeLabel: '고1 내신 기본', title: '고1 1학기 내신 안정권 (800단어)', desc: '고1 교과서 본문과 기본 모의고사 지문 핵심 어휘 커버' },
        { id: 'hs-3', targetWords: 1500, gradeLabel: '고1 목표선', title: '고1 내신·학평 1~2등급 (1,500단어)', desc: '예비 고1~고1 1년간 반드시 정복해야 할 핵심 어휘 목표', isPrimaryTarget: true },
        { id: 'hs-4', targetWords: 2500, gradeLabel: '고2 심화권', title: '고2 모의고사·수능 기초 (2,500단어)', desc: '빈칸 추론·어휘 추론 고난도 지문까지 흔들리지 않는 어휘력' },
        { id: 'hs-5', targetWords: 3500, gradeLabel: '수능 1등급 완성', title: '수능 영어 1등급 마스터 (3,500단어+)', desc: '고등 교육과정 기본 어휘 + 수능 기출 핵심 어휘 완전 정복' }
      ]
    }
  };

  // Keep HS1_MILESTONES exported for backwards test compatibility
  const HS1_MILESTONES = SCHOOL_LEVELS.high.milestones;

  // Dedicated Goal Roadmaps for TOEIC & Conversation packs (distinct from School CSAT roadmap!)
  const PACK_ROADMAPS = {
    toeic: {
      id: 'toeic',
      label: '토익(TOEIC)',
      shortLabel: '토익',
      unitLabel: '단어',
      headerTitle: '전체 학습 진도 · 토익(TOEIC) 목표 점수별 어휘 현황',
      headerDesc: '토익 RC/LC 빈출 비즈니스·실무 어휘 기준에 맞춰 현재 진도와 목표 점수를 안내합니다.',
      roadmapQuestion: '토익 점수를 올리려면 어디까지 외워야 할까? (비즈니스 어휘 로드맵)',
      badgeColor: '#0F766E',
      recommendedGoal: 1200,
      goalTitle: '토익 800점 목표 (1,200단어)',
      dailyPace: 25,
      milestones: [
        { id: 'tc-1', targetWords: 400, gradeLabel: '토익 550 기초', title: '오피스·이메일 기초 (400단어)', desc: '일정·회의·예약·출장 등 기본 비즈니스 어휘 출발선' },
        { id: 'tc-2', targetWords: 800, gradeLabel: '토익 700 안정', title: 'Part 5/6 핵심 어휘 (800단어)', desc: '토익 빈출 동사·형용사·품사 변형 문제 안정적 풀이' },
        { id: 'tc-3', targetWords: 1200, gradeLabel: '토익 800 목표선', title: '취업·졸업 기준 800+ (1,200단어)', desc: '실전 비즈니스 독해와 패러프레이징을 뚫는 핵심 목표', isPrimaryTarget: true },
        { id: 'tc-4', targetWords: 1800, gradeLabel: '토익 900 고득점', title: '계약·재무·물류 심화 (1,800단어)', desc: '이중·삼중 지문과 까다로운 동의어 치환까지 완벽 대비' },
        { id: 'tc-5', targetWords: 2500, gradeLabel: '토익 950+ 완성', title: '토익 만점권 마스터 (2,500단어+)', desc: '실무 영문 보고서·고난도 어휘까지 흔들림 없는 완성 단계' }
      ]
    },
    conv: {
      id: 'conv',
      label: '영어 회화',
      shortLabel: '회화',
      unitLabel: '표현',
      headerTitle: '전체 학습 진도 · 실전 영어 회화 레벨별 표현 현황',
      headerDesc: '원어민 일상 구동사·관용 표현 기준에 맞춰 현재 회화 어휘 수준과 목표를 안내합니다.',
      roadmapQuestion: '유창하게 말하려면 어디까지 익혀야 할까? (실전 회화 표현 로드맵)',
      badgeColor: '#7C3AED',
      recommendedGoal: 1000,
      goalTitle: '일상 자유 소통 목표 (1,000표현)',
      dailyPace: 20,
      milestones: [
        { id: 'cv-1', targetWords: 200, gradeLabel: '생존 회화', title: '여행·일상 기본 표현 (200표현)', desc: '공항·식당·길 묻기·인사 등 바로 써먹는 필수 구어체' },
        { id: 'cv-2', targetWords: 500, gradeLabel: '일상 대화 입문', title: '친구·학교 일상 대화 (500표현)', desc: '감정·취미·약속을 자연스럽게 이어가는 핵심 구동사' },
        { id: 'cv-3', targetWords: 1000, gradeLabel: '자유 소통 목표선', title: '미드·일상 자유 회화 (1,000표현)', desc: '원어민이 매일 쓰는 구동사·관용구 1,000개로 말문 트기', isPrimaryTarget: true },
        { id: 'cv-4', targetWords: 1600, gradeLabel: '유창한 토론', title: '의견 제시·설득 회화 (1,600표현)', desc: '생각과 이유를 자연스럽게 설명하고 토론하는 중상급 표현' },
        { id: 'cv-5', targetWords: 2400, gradeLabel: '원어민급 완성', title: '뉘앙스·스몰톡 마스터 (2,400표현+)', desc: '세밀한 뉘앙스·관용 표현·유머까지 자유자재로 구사' }
      ]
    }
  };

  const DEFAULT_ADMIN_REWARDS = [
    {
      id: 'adm-rew-1',
      icon: '🍦',
      name: '좋아하는 아이스크림 / 간식 1개',
      cost: 100,
      desc: '관리자(부모님)에게 교환 화면을 보여주면 간식 1개 지급!'
    },
    {
      id: 'adm-rew-2',
      icon: '🎮',
      name: '주말 자유·게임 시간 +30분 추가권',
      cost: 250,
      desc: '열심히 공부한 보상으로 주말 자유 시간 30분 추가!'
    },
    {
      id: 'adm-rew-3',
      icon: '🍗',
      name: '원하는 저녁 메뉴(치킨·피자 등) 선택권',
      cost: 500,
      desc: '가족 저녁 메뉴를 내 마음대로 고를 수 있는 스페셜 티켓!'
    }
  ];

  function getDependencies() {
    if (typeof module !== 'undefined' && module.exports) {
      return {
        Storage: require('./storage.js'),
        SRS: require('./srs.js'),
        Rewards: require('./rewards.js'),
        StudyTimer: require('./studyTimer.js')
      };
    }
    return {
      Storage: root.WordRecall.Storage,
      SRS: root.WordRecall.SRS,
      Rewards: root.WordRecall.Rewards,
      StudyTimer: root.WordRecall.StudyTimer
    };
  }

  function hashPassword(password, salt) {
    const input = `${String(salt || '')}::${String(password || '')}::wordrecall-v1`;
    let h1 = 0x811c9dc5;
    let h2 = 0x9e3779b9;
    for (let i = 0; i < input.length; i++) {
      const c = input.charCodeAt(i);
      h1 ^= c;
      h1 = Math.imul(h1, 0x01000193);
      h2 ^= (c + i * 31);
      h2 = Math.imul(h2, 0x85ebca6b);
    }
    h1 ^= h1 >>> 16;
    h2 ^= h2 >>> 13;
    return `${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
  }

  function makeSalt(seed) {
    const rnd = Math.floor(Math.random() * 1e9).toString(36);
    return `s_${Date.now().toString(36)}_${rnd}_${String(seed || '').slice(0, 4)}`;
  }

  function getStudentStateKey(studentId) {
    return `${STATE_PREFIX}${studentId}`;
  }

  function createDefaultAdminConfig() {
    return {
      username: ADMIN_USERNAME,
      pinSalt: null,
      pinHash: null,
      pinConfigured: false,
      isDefaultPin: false,
      rewards: DEFAULT_ADMIN_REWARDS.map((r) => ({ ...r })),
      redemptions: [], // { id, studentId, studentName, rewardId, rewardName, icon, cost, note, requestedAt, fulfilled, messageId }
      messages: [], // { id, type, redemptionId, studentId, studentName, icon, rewardName, cost, note, subject, messageText, createdAt, read, deliveryStatus, deliveryChannel, sentAt, lastError }
      reportSettings: {
        adminEmail: '',
        adminPhone: '',
        webhookUrl: '',
        autoSendDaily: true,
        lastAutoSentMap: {}
      },
      dailyReports: [] // { id, dateKey, studentId, studentName, subject, summaryText, metrics, status, updatedAt, sentAt, lastError }
    };
  }

  function createDefaultRegistry() {
    return {
      activeStudentId: null,
      sessionLocked: true,
      admin: createDefaultAdminConfig(),
      students: []
    };
  }

  function isUntouchedDefaultPlaceholder(student) {
    if (!student) return false;
    // Remove ANY legacy auto-seeded '예비고1 학생' placeholder (even if user previously clicked test quizzes or typed a lock-screen PIN)
    // Real user accounts or renamed accounts (name !== '예비고1 학생') are always preserved.
    if (student.id === 'student-default' && String(student.name || '').trim() === '예비고1 학생') {
      return true;
    }
    return false;
  }

  function ensureRegistryFields(reg) {
    if (typeof reg.sessionLocked !== 'boolean') {
      reg.sessionLocked = false;
    }
    if (!reg.admin || typeof reg.admin !== 'object') {
      reg.admin = createDefaultAdminConfig();
    }
    if (!reg.admin.username || typeof reg.admin.username !== 'string') {
      reg.admin.username = ADMIN_USERNAME;
    }
    // Migrate legacy default '0000' admin config -> force first-time PIN setup (N-04)
    if (reg.admin.isDefaultPin === true || !reg.admin.pinHash) {
      reg.admin.pinConfigured = false;
      reg.admin.pinHash = null;
      reg.admin.pinSalt = null;
      reg.admin.isDefaultPin = false;
    } else if (typeof reg.admin.pinConfigured !== 'boolean') {
      reg.admin.pinConfigured = Boolean(reg.admin.pinHash);
    }
    if (!Array.isArray(reg.admin.rewards)) {
      reg.admin.rewards = DEFAULT_ADMIN_REWARDS.map((r) => ({ ...r }));
    }
    if (!Array.isArray(reg.admin.redemptions)) {
      reg.admin.redemptions = [];
    }
    if (!Array.isArray(reg.admin.messages)) {
      reg.admin.messages = [];
    }
    if (!reg.admin.reportSettings || typeof reg.admin.reportSettings !== 'object') {
      reg.admin.reportSettings = { adminEmail: '', adminPhone: '', webhookUrl: '', autoSendDaily: true, lastAutoSentMap: {} };
    }
    if (typeof reg.admin.reportSettings.adminPhone !== 'string') {
      reg.admin.reportSettings.adminPhone = '';
    }
    if (!reg.admin.reportSettings.lastAutoSentMap || typeof reg.admin.reportSettings.lastAutoSentMap !== 'object') {
      reg.admin.reportSettings.lastAutoSentMap = {};
    }
    if (!Array.isArray(reg.admin.dailyReports)) {
      reg.admin.dailyReports = [];
    }
    for (const s of reg.students || []) {
      if (!s.schoolLevel || !SCHOOL_LEVELS[s.schoolLevel]) {
        s.schoolLevel = 'high';
      }
      // Migrate legacy default '1234' student -> password not yet configured (no hardcoded default PIN shown)
      if (s.isDefaultPin === true) {
        s.passwordConfigured = false;
        s.salt = null;
        s.passwordHash = null;
        s.isDefaultPin = false;
      } else if (typeof s.passwordConfigured !== 'boolean') {
        s.passwordConfigured = Boolean(s.passwordHash);
      }
    }
    return reg;
  }

  function loadRegistry(storageObj) {
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!ls) return createDefaultRegistry();

    try {
      const raw = ls.getItem(ACCOUNTS_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.students)) {
          ensureRegistryFields(parsed);
          // Automatically prune auto-seeded placeholder '예비고1 학생' (no password configured)
          const beforeLen = parsed.students.length;
          const pruned = parsed.students.filter((s) => !isUntouchedDefaultPlaceholder(s));
          if (pruned.length !== beforeLen) {
            parsed.students = pruned;
            try {
              if (typeof ls.removeItem === 'function') {
                ls.removeItem(getStudentStateKey('student-default'));
                ls.removeItem(LEGACY_STATE_KEY);
              }
            } catch (_) {}
            if (parsed.students.length === 0) {
              parsed.activeStudentId = null;
              parsed.sessionLocked = true;
            } else if (!parsed.students.some((s) => s.id === parsed.activeStudentId)) {
              parsed.activeStudentId = parsed.students[0].id;
            }
            saveRegistry(parsed, ls);
            return parsed;
          }
          if (parsed.students.length === 0) {
            parsed.activeStudentId = null;
            parsed.sessionLocked = true;
          } else if (!parsed.students.some((s) => s.id === parsed.activeStudentId)) {
            parsed.activeStudentId = parsed.students[0].id;
          }
          return parsed;
        }
      }
    } catch (e) {
      console.warn('[WordRecall] Failed to load account registry:', e);
    }

    const reg = createDefaultRegistry();
    try {
      const legacy = ls.getItem(LEGACY_STATE_KEY);
      if (legacy) {
        const parsedLegacy = JSON.parse(legacy);
        const hasLegacyProgress = Boolean(
          parsedLegacy &&
          parsedLegacy.profile &&
          ((parsedLegacy.profile.xp || 0) > 0 || (parsedLegacy.profile.stats && parsedLegacy.profile.stats.totalAnswered > 0))
        );
        if (hasLegacyProgress) {
          reg.students.push({
            id: 'student-default',
            name: '기존 사용자',
            avatar: '🦊',
            schoolLevel: 'high',
            salt: null,
            passwordHash: null,
            passwordConfigured: false,
            isDefaultPin: false,
            createdAt: Date.now()
          });
          reg.activeStudentId = 'student-default';
          reg.sessionLocked = false;
          ls.setItem(getStudentStateKey('student-default'), legacy);
        }
      }
      ls.setItem(ACCOUNTS_KEY, JSON.stringify(reg));
    } catch (e) {}
    return reg;
  }

  function saveRegistry(registry, storageObj) {
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!ls) return false;
    try {
      if (registry && typeof registry === 'object') {
        registry.updatedAt = Date.now();
      }
      ls.setItem(ACCOUNTS_KEY, JSON.stringify(registry));
      if (!storageObj && root.WordRecall && typeof root.WordRecall._onLocalRegistrySaved === 'function') {
        root.WordRecall._onLocalRegistrySaved(registry);
      }
      return true;
    } catch (e) {
      return false;
    }
  }

  function loadStudentState(studentId, storageObj) {
    const { Storage } = getDependencies();
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!ls || !studentId) return Storage.createDefaultState();
    try {
      const raw = ls.getItem(getStudentStateKey(studentId));
      if (!raw) {
        if (studentId === 'student-default') {
          const legacy = ls.getItem(LEGACY_STATE_KEY);
          if (legacy) return Storage.mergeLoadedState(JSON.parse(legacy));
        }
        return Storage.createDefaultState();
      }
      return Storage.mergeLoadedState(JSON.parse(raw));
    } catch (e) {
      return Storage.createDefaultState();
    }
  }

  function saveStudentState(studentId, state, storageObj) {
    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!ls) return false;
    if (!studentId) return true;
    const primaryKey = getStudentStateKey(studentId);
    let prevPrimary = null;
    let primaryWritten = false;
    try {
      prevPrimary = ls.getItem(primaryKey);
      if (state && typeof state === 'object') {
        state.updatedAt = Date.now();
      }
      const json = JSON.stringify(state);
      ls.setItem(primaryKey, json);
      primaryWritten = true;
      if (studentId === 'student-default') {
        ls.setItem(LEGACY_STATE_KEY, json);
      }
      if (!storageObj && root.WordRecall && typeof root.WordRecall._onLocalStudentStateSaved === 'function') {
        root.WordRecall._onLocalStudentStateSaved(studentId, state);
      }
      return true;
    } catch (e) {
      // N-05: Partial save rollback! If legacy compatibility key failed after primary succeeded,
      // immediately restore primary key back to its previous persisted snapshot!
      if (primaryWritten) {
        try {
          if (prevPrimary !== null && prevPrimary !== undefined) {
            ls.setItem(primaryKey, prevPrimary);
          } else if (typeof ls.removeItem === 'function') {
            ls.removeItem(primaryKey);
          }
        } catch (rollbackErr) {}
      }
      return false;
    }
  }

  function registerStudent(registry, { name, password, avatar, schoolLevel, recoveryQuestion, recoveryAnswer }, storageObj) {
    const cleanName = String(name || '').trim();
    const cleanPw = String(password || '');
    if (!cleanName || cleanName.length < 1 || cleanName.length > 20) {
      return { ok: false, error: '학생 이름은 1~20자로 입력해 주세요.' };
    }
    if (cleanName.toLowerCase() === ADMIN_USERNAME || cleanName === '관리자') {
      return { ok: false, error: `"${cleanName}"은(는) 관리자 전용 아이디입니다. 학생 본인의 이름을 입력해 주세요.` };
    }
    if (cleanPw.length < 4) {
      return { ok: false, error: '비밀번호는 4자 이상으로 설정해 주세요.' };
    }
    if (registry.students.some((s) => s.name.toLowerCase() === cleanName.toLowerCase())) {
      return { ok: false, error: '이미 같은 이름의 학생이 등록되어 있습니다.' };
    }

    const levelId = SCHOOL_LEVELS[schoolLevel] ? schoolLevel : 'high';
    const id = `student-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const salt = makeSalt(cleanName);
    const cleanRecQ = String(recoveryQuestion || '').trim();
    const cleanRecA = String(recoveryAnswer || '').trim().toLowerCase().replace(/\s+/g, '');
    const recSalt = cleanRecQ && cleanRecA ? makeSalt(`rec_${cleanName}`) : null;

    const newStudent = {
      id,
      name: cleanName,
      avatar: avatar || AVATARS[registry.students.length % AVATARS.length],
      schoolLevel: levelId,
      salt,
      passwordHash: hashPassword(cleanPw, salt),
      passwordConfigured: true,
      isDefaultPin: false,
      recoveryQuestion: cleanRecQ && cleanRecA ? cleanRecQ : '',
      recoverySalt: recSalt,
      recoveryAnswerHash: recSalt ? hashPassword(cleanRecA, recSalt) : null,
      createdAt: Date.now()
    };

    registry.students.push(newStudent);
    registry.activeStudentId = id;
    registry.sessionLocked = false;

    const { Storage } = getDependencies();
    saveStudentState(id, Storage.createDefaultState(), storageObj);
    saveRegistry(registry, storageObj);
    return { ok: true, student: newStudent };
  }

  function verifyStudentPassword(student, password) {
    if (!student) return false;
    if (!student.passwordConfigured || !student.passwordHash) return false;
    return hashPassword(String(password || ''), student.salt) === student.passwordHash;
  }

  function authenticateAndSwitch(registry, studentId, password, storageObj) {
    ensureRegistryFields(registry);
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '선택한 학생을 찾을 수 없습니다.' };
    if (!target.passwordConfigured) {
      const cleanPw = String(password || '');
      if (cleanPw.length < 4) {
        return { ok: false, error: '이 계정은 아직 비밀번호가 설정되지 않았습니다. 4자 이상 새 비밀번호를 입력해 주세요.' };
      }
      const newSalt = makeSalt(target.name);
      target.salt = newSalt;
      target.passwordHash = hashPassword(cleanPw, newSalt);
      target.passwordConfigured = true;
      target.isDefaultPin = false;
    } else if (!verifyStudentPassword(target, password)) {
      return { ok: false, error: '비밀번호가 일치하지 않습니다.' };
    }
    registry.activeStudentId = target.id;
    registry.sessionLocked = false;
    saveRegistry(registry, storageObj);
    return { ok: true, student: target };
  }

  function lockStudentSession(registry, storageObj) {
    ensureRegistryFields(registry);
    registry.sessionLocked = true;
    saveRegistry(registry, storageObj);
    return { ok: true };
  }

  function changeStudentPassword(registry, studentId, currentPassword, newPassword, storageObj) {
    ensureRegistryFields(registry);
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '학생 정보를 찾을 수 없습니다.' };
    if (target.passwordConfigured && !verifyStudentPassword(target, currentPassword)) {
      return { ok: false, error: '현재 비밀번호가 올바르지 않습니다.' };
    }
    const cleanNew = String(newPassword || '');
    if (cleanNew.length < 4) {
      return { ok: false, error: '새 비밀번호는 4자 이상이어야 합니다.' };
    }
    const newSalt = makeSalt(target.name);
    target.salt = newSalt;
    target.passwordHash = hashPassword(cleanNew, newSalt);
    target.passwordConfigured = true;
    target.isDefaultPin = false;
    saveRegistry(registry, storageObj);
    return { ok: true };
  }

  function updateRecoveryQuestion(registry, studentId, question, answer, storageObj) {
    ensureRegistryFields(registry);
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '학생 정보를 찾을 수 없습니다.' };
    const cleanQ = String(question || '').trim();
    const cleanA = String(answer || '').trim().toLowerCase().replace(/\s+/g, '');
    if (!cleanQ || !cleanA) {
      return { ok: false, error: '비밀번호 찾기 질문과 답변을 모두 입력해 주세요.' };
    }
    const recSalt = makeSalt(`rec_${target.name}`);
    target.recoveryQuestion = cleanQ;
    target.recoverySalt = recSalt;
    target.recoveryAnswerHash = hashPassword(cleanA, recSalt);
    if (!saveRegistry(registry, storageObj)) {
      return { ok: false, storageFailed: true, error: '저장 오류로 비밀번호 찾기 질문을 저장하지 못했습니다.' };
    }
    return { ok: true, student: target };
  }

  function resetStudentPasswordByRecovery(registry, studentId, answer, newPassword, storageObj) {
    ensureRegistryFields(registry);
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '학생 정보를 찾을 수 없습니다.' };
    if (!target.recoveryQuestion || !target.recoveryAnswerHash) {
      return { ok: false, error: '이 계정은 비밀번호 찾기 질문이 등록되어 있지 않습니다. [관리자 비밀번호로 재설정]을 이용해 주세요.' };
    }
    const cleanA = String(answer || '').trim().toLowerCase().replace(/\s+/g, '');
    if (hashPassword(cleanA, target.recoverySalt) !== target.recoveryAnswerHash) {
      return { ok: false, error: '본인 확인 질문의 답변이 일치하지 않습니다.' };
    }
    const cleanNew = String(newPassword || '');
    if (cleanNew.length < 4) {
      return { ok: false, error: '새 비밀번호는 4자 이상으로 입력해 주세요.' };
    }
    const newSalt = makeSalt(target.name);
    target.salt = newSalt;
    target.passwordHash = hashPassword(cleanNew, newSalt);
    target.passwordConfigured = true;
    target.isDefaultPin = false;
    if (!saveRegistry(registry, storageObj)) {
      return { ok: false, storageFailed: true, error: '저장 오류로 비밀번호를 재설정하지 못했습니다.' };
    }
    return { ok: true, student: target };
  }

  function resetStudentPasswordByAdmin(registry, studentId, adminPin, newPassword, storageObj, opts) {
    ensureRegistryFields(registry);
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '학생 정보를 찾을 수 없습니다.' };
    const skipPinCheck = Boolean(opts && opts.adminAlreadyAuthenticated);
    if (!skipPinCheck) {
      if (needsAdminPinSetup(registry)) {
        return { ok: false, error: '관리자 비밀번호가 아직 설정되지 않았습니다. 먼저 [🛡️ 관리자] 메뉴에서 관리자 비밀번호를 설정해 주세요.' };
      }
      if (!verifyAdminPin(registry, adminPin)) {
        return { ok: false, error: '관리자 비밀번호가 일치하지 않습니다.' };
      }
    }
    const cleanNew = String(newPassword || '');
    if (cleanNew.length < 4) {
      return { ok: false, error: '새 비밀번호는 4자 이상으로 입력해 주세요.' };
    }
    const newSalt = makeSalt(target.name);
    target.salt = newSalt;
    target.passwordHash = hashPassword(cleanNew, newSalt);
    target.passwordConfigured = true;
    target.isDefaultPin = false;
    if (!saveRegistry(registry, storageObj)) {
      return { ok: false, storageFailed: true, error: '저장 오류로 비밀번호를 재설정하지 못했습니다.' };
    }
    return { ok: true, student: target };
  }

  function deleteStudentAccount(registry, studentId, storageObj) {
    ensureRegistryFields(registry);
    if (registry.students.length <= 1) {
      return { ok: false, error: '최소 1명의 학생 계정은 남겨두어야 합니다.' };
    }
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '삭제할 학생을 찾을 수 없습니다.' };

    const prevStudents = registry.students.slice();
    const prevActive = registry.activeStudentId;
    const prevDeleted = registry.deletedStudentIds ? { ...registry.deletedStudentIds } : {};
    if (!registry.deletedStudentIds || typeof registry.deletedStudentIds !== 'object') {
      registry.deletedStudentIds = {};
    }
    registry.deletedStudentIds[studentId] = Date.now();
    registry.students = registry.students.filter((s) => s.id !== studentId);
    if (registry.activeStudentId === studentId) {
      registry.activeStudentId = registry.students[0].id;
    }

    if (!saveRegistry(registry, storageObj)) {
      registry.students = prevStudents;
      registry.activeStudentId = prevActive;
      registry.deletedStudentIds = prevDeleted;
      return { ok: false, storageFailed: true, error: '저장 오류로 학생 계정을 삭제하지 못했습니다.' };
    }

    const ls = storageObj || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (ls && typeof ls.removeItem === 'function') {
      try {
        ls.removeItem(getStudentStateKey(studentId));
      } catch (e) {}
    }
    return { ok: true, deleted: target, nextActiveId: registry.activeStudentId };
  }

  function updateStudentProfileMeta(registry, studentId, { name, avatar, schoolLevel }, storageObj) {
    const target = registry.students.find((s) => s.id === studentId);
    if (!target) return { ok: false, error: '학생 정보를 찾을 수 없습니다.' };
    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName || cleanName.length > 20) return { ok: false, error: '이름은 1~20자로 입력해 주세요.' };
      if (registry.students.some((s) => s.id !== studentId && s.name.toLowerCase() === cleanName.toLowerCase())) {
        return { ok: false, error: '이미 사용 중인 이름입니다.' };
      }
      target.name = cleanName;
    }
    if (avatar) target.avatar = avatar;
    if (schoolLevel && SCHOOL_LEVELS[schoolLevel]) target.schoolLevel = schoolLevel;
    saveRegistry(registry, storageObj);
    return { ok: true, student: target };
  }

  // --- Admin Custom Coin Rewards (N-04: First-time PIN setup forced, no default 0000 active) ---
  function needsAdminPinSetup(registry) {
    ensureRegistryFields(registry);
    return !registry.admin.pinConfigured || !registry.admin.pinHash;
  }

  function setupInitialAdminPin(registry, newPin, confirmPin, storageObj) {
    ensureRegistryFields(registry);
    if (!needsAdminPinSetup(registry)) {
      return { ok: false, error: '관리자 비밀번호가 이미 설정되어 있습니다. 비밀번호 변경 기능을 사용해 주세요.' };
    }
    const clean = String(newPin || '');
    if (clean.length < 4) {
      return { ok: false, error: '관리자 비밀번호는 4자 이상으로 설정해 주세요.' };
    }
    if (clean === '0000' || clean === '1234') {
      return { ok: false, error: '보안을 위해 0000이나 1234 대신 부모님만 아는 4자 이상 비밀번호를 설정해 주세요.' };
    }
    if (confirmPin !== undefined && clean !== String(confirmPin)) {
      return { ok: false, error: '비밀번호 확인이 일치하지 않습니다.' };
    }
    const prevAdmin = { ...registry.admin };
    const newSalt = makeSalt('admin');
    registry.admin.pinSalt = newSalt;
    registry.admin.pinHash = hashPassword(clean, newSalt);
    registry.admin.pinConfigured = true;
    registry.admin.pinUpdatedAt = Date.now();
    registry.admin.isDefaultPin = false;
    if (!saveRegistry(registry, storageObj)) {
      registry.admin = prevAdmin;
      return { ok: false, storageFailed: true, error: '저장 오류로 관리자 비밀번호를 저장하지 못했습니다.' };
    }
    return { ok: true };
  }

  function verifyAdminPin(registry, pin) {
    ensureRegistryFields(registry);
    if (needsAdminPinSetup(registry)) return false;
    return hashPassword(String(pin || ''), registry.admin.pinSalt) === registry.admin.pinHash;
  }

  function verifyAdminCredentials(registry, username, pin) {
    ensureRegistryFields(registry);
    const expectedUser = String(registry.admin.username || ADMIN_USERNAME).trim().toLowerCase();
    const enteredUser = String(username || '').trim().toLowerCase();
    if (enteredUser !== expectedUser) {
      return { ok: false, error: `관리자 아이디가 올바르지 않습니다. (관리자 아이디: ${registry.admin.username || ADMIN_USERNAME})` };
    }
    if (!verifyAdminPin(registry, pin)) {
      return { ok: false, error: '관리자 비밀번호가 일치하지 않습니다.' };
    }
    return { ok: true, username: registry.admin.username || ADMIN_USERNAME };
  }

  function changeAdminPin(registry, currentPin, newPin, storageObj) {
    if (needsAdminPinSetup(registry)) {
      return { ok: false, error: '먼저 관리자 최초 비밀번호를 설정해 주세요.' };
    }
    if (!verifyAdminPin(registry, currentPin)) {
      return { ok: false, error: '현재 관리자 비밀번호가 일치하지 않습니다.' };
    }
    const clean = String(newPin || '');
    if (clean.length < 4) return { ok: false, error: '새 관리자 비밀번호는 4자 이상이어야 합니다.' };
    if (clean === '0000' || clean === '1234') {
      return { ok: false, error: '보안을 위해 0000이나 1234 이외의 비밀번호를 사용해 주세요.' };
    }
    const prevSalt = registry.admin.pinSalt;
    const prevHash = registry.admin.pinHash;
    const newSalt = makeSalt('admin');
    registry.admin.pinSalt = newSalt;
    registry.admin.pinHash = hashPassword(clean, newSalt);
    registry.admin.pinConfigured = true;
    registry.admin.pinUpdatedAt = Date.now();
    registry.admin.isDefaultPin = false;
    if (!saveRegistry(registry, storageObj)) {
      registry.admin.pinSalt = prevSalt;
      registry.admin.pinHash = prevHash;
      return { ok: false, storageFailed: true, error: '저장 오류로 관리자 비밀번호를 변경하지 못했습니다.' };
    }
    return { ok: true };
  }

  function addAdminReward(registry, { name, cost, icon, desc }, storageObj) {
    ensureRegistryFields(registry);
    const cleanName = String(name || '').trim();
    const numCost = Math.floor(Number(cost) || 0);
    if (!cleanName) return { ok: false, error: '상품 이름을 입력해 주세요.' };
    if (numCost < 1) return { ok: false, error: '필요 코인은 1 이상 숫자로 입력해 주세요.' };

    const item = {
      id: `adm-rew-${Date.now().toString(36)}-${Math.floor(Math.random() * 1000)}`,
      icon: String(icon || '🎁').trim() || '🎁',
      name: cleanName,
      cost: numCost,
      desc: String(desc || '').trim() || `${numCost} 코인으로 교환할 수 있는 관리자 특별 상품`
    };
    const prevRewards = registry.admin.rewards.slice();
    registry.admin.rewards.push(item);
    registry.admin.rewards.sort((a, b) => a.cost - b.cost);
    registry.admin.rewardsUpdatedAt = Date.now();
    if (!saveRegistry(registry, storageObj)) {
      registry.admin.rewards = prevRewards;
      return { ok: false, storageFailed: true, error: '저장 오류로 상품을 등록하지 못했습니다.' };
    }
    return { ok: true, reward: item };
  }

  function removeAdminReward(registry, rewardId, storageObj) {
    ensureRegistryFields(registry);
    const prevRewards = registry.admin.rewards.slice();
    registry.admin.rewards = registry.admin.rewards.filter((r) => r.id !== rewardId);
    if (!saveRegistry(registry, storageObj)) {
      registry.admin.rewards = prevRewards;
      return { ok: false, storageFailed: true, error: '저장 오류로 상품을 삭제하지 못했습니다.' };
    }
    return { ok: true };
  }

  function updateAdminReward(registry, rewardId, { name, cost, icon, desc }, storageObj) {
    ensureRegistryFields(registry);
    const idx = registry.admin.rewards.findIndex((r) => r.id === rewardId);
    if (idx < 0) return { ok: false, error: '수정할 보상 상품을 찾을 수 없습니다.' };

    const cleanName = String(name || '').trim();
    const numCost = Math.floor(Number(cost) || 0);
    if (!cleanName) return { ok: false, error: '상품 이름을 입력해 주세요.' };
    if (numCost < 1) return { ok: false, error: '필요 코인은 1 이상 숫자로 입력해 주세요.' };

    const prevRewards = registry.admin.rewards.map((r) => ({ ...r }));
    const existing = registry.admin.rewards[idx];
    registry.admin.rewards[idx] = {
      ...existing,
      icon: String(icon || existing.icon || '🎁').trim() || '🎁',
      name: cleanName,
      cost: numCost,
      desc: String(desc !== undefined ? desc : existing.desc).trim() || `${numCost} 코인으로 교환할 수 있는 관리자 특별 상품`
    };
    registry.admin.rewards.sort((a, b) => a.cost - b.cost);

    if (!saveRegistry(registry, storageObj)) {
      registry.admin.rewards = prevRewards;
      return { ok: false, storageFailed: true, error: '저장 오류로 상품 정보를 수정하지 못했습니다.' };
    }
    const updated = registry.admin.rewards.find((r) => r.id === rewardId);
    return { ok: true, reward: updated };
  }

  function buildRedemptionNotificationMessage(record, remainingCoins) {
    const dt = new Date(record.requestedAt || Date.now());
    const timeStr = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')} ${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}`;
    const subject = `[동윤준호 단어게임 보상 신청] ${record.studentName} — ${record.rewardName} (${record.cost}코인)`;
    const lines = [
      `🎁 [동윤준호 단어게임 보상 상품 신청 알림]`,
      `• 신청 학생: ${record.studentName}`,
      `• 신청 상품: ${record.icon || '🎁'} ${record.rewardName}`,
      `• 사용 코인: ${record.cost} 코인${typeof remainingCoins === 'number' ? ` (남은 코인: ${remainingCoins} 코인)` : ''}`,
      `• 신청 시각: ${timeStr}`
    ];
    if (record.note && String(record.note).trim()) {
      lines.push(`• 학생 메시지: "${String(record.note).trim()}"`);
    }
    lines.push(``);
    lines.push(`👉 관리자 센터 [교환·알림] 탭에서 확인 후 지급 완료 처리해 주세요!`);
    return {
      subject,
      messageText: lines.join('\n')
    };
  }

  /**
   * N-05: Atomic coin redemption with strict storage save verification & rollback,
   * PLUS automatic creation of an unread Admin Notification Message in registry.admin.messages.
   */
  function redeemAdminReward(registry, student, studentState, rewardId, storageObj, opts) {
    ensureRegistryFields(registry);
    const reward = registry.admin.rewards.find((r) => r.id === rewardId);
    if (!reward) return { ok: false, error: '존재하지 않는 상품입니다.' };
    const prevCoins = studentState.profile.coins || 0;
    if (prevCoins < reward.cost) {
      return { ok: false, error: `코인이 부족합니다. (${reward.cost} 코인 필요, 현재 ${prevCoins} 코인)` };
    }

    const cleanNote = String((opts && opts.note) || '').trim().slice(0, 120);
    const now = Date.now();
    const recordId = `red-${now.toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const msgId = `msg-${now.toString(36)}-${Math.floor(Math.random() * 1000)}`;
    const remainingCoins = prevCoins - reward.cost;

    const record = {
      id: recordId,
      messageId: msgId,
      studentId: student.id,
      studentName: student.name,
      rewardId: reward.id,
      rewardName: reward.name,
      icon: reward.icon,
      cost: reward.cost,
      note: cleanNote,
      requestedAt: now,
      fulfilled: false,
      deliveryStatus: 'inbox',
      deliveryChannel: 'inbox'
    };

    const builtMsg = buildRedemptionNotificationMessage(record, remainingCoins);
    const adminMessage = {
      id: msgId,
      type: 'redemption',
      redemptionId: recordId,
      studentId: student.id,
      studentName: student.name,
      icon: reward.icon || '🎁',
      rewardName: reward.name,
      cost: reward.cost,
      remainingCoins,
      note: cleanNote,
      subject: builtMsg.subject,
      messageText: builtMsg.messageText,
      createdAt: now,
      read: false,
      deliveryStatus: 'inbox',
      deliveryChannel: 'inbox',
      sentAt: null,
      lastError: ''
    };

    studentState.profile.coins = remainingCoins;
    registry.admin.redemptions.unshift(record);
    registry.admin.messages.unshift(adminMessage);
    if (registry.admin.messages.length > 100) {
      registry.admin.messages = registry.admin.messages.slice(0, 100);
    }

    const savedStudent = saveStudentState(student.id, studentState, storageObj);
    if (!savedStudent) {
      studentState.profile.coins = prevCoins;
      registry.admin.redemptions.shift();
      registry.admin.messages.shift();
      return {
        ok: false,
        storageFailed: true,
        error: '브라우저 저장 오류로 코인 교환을 완료하지 못했습니다. 코인 잔액은 원래대로 복구되었습니다.'
      };
    }

    const savedRegistry = saveRegistry(registry, storageObj);
    if (!savedRegistry) {
      studentState.profile.coins = prevCoins;
      registry.admin.redemptions.shift();
      registry.admin.messages.shift();
      saveStudentState(student.id, studentState, storageObj);
      return {
        ok: false,
        storageFailed: true,
        error: '교환 내역 저장에 실패해 코인 교환이 취소되었습니다. 코인 잔액은 안전하게 복구되었습니다.'
      };
    }

    return { ok: true, record, message: adminMessage };
  }

  function updateAdminMessageDelivery(registry, messageId, deliveryMeta, storageObj) {
    ensureRegistryFields(registry);
    const msg = registry.admin.messages.find((m) => m.id === messageId);
    if (!msg) return { ok: false, error: '메시지를 찾을 수 없습니다.' };
    if (deliveryMeta.deliveryStatus) msg.deliveryStatus = deliveryMeta.deliveryStatus;
    if (deliveryMeta.deliveryChannel) msg.deliveryChannel = deliveryMeta.deliveryChannel;
    if (deliveryMeta.sentAt) msg.sentAt = deliveryMeta.sentAt;
    if (deliveryMeta.lastError !== undefined) msg.lastError = deliveryMeta.lastError;

    const red = registry.admin.redemptions.find((r) => r.id === msg.redemptionId || r.messageId === msg.id);
    if (red) {
      if (deliveryMeta.deliveryStatus) red.deliveryStatus = deliveryMeta.deliveryStatus;
      if (deliveryMeta.deliveryChannel) red.deliveryChannel = deliveryMeta.deliveryChannel;
    }
    saveRegistry(registry, storageObj);
    return { ok: true, message: msg };
  }

  function markAdminMessageRead(registry, messageId, storageObj) {
    ensureRegistryFields(registry);
    const msg = registry.admin.messages.find((m) => m.id === messageId);
    if (!msg) return { ok: false };
    msg.read = true;
    msg.readAt = Date.now();
    saveRegistry(registry, storageObj);
    return { ok: true, message: msg };
  }

  function markAllAdminMessagesRead(registry, storageObj) {
    ensureRegistryFields(registry);
    const now = Date.now();
    for (const m of registry.admin.messages) {
      if (!m.read) {
        m.read = true;
        m.readAt = now;
      }
    }
    saveRegistry(registry, storageObj);
    return { ok: true };
  }

  function getUnreadAdminMessagesCount(registry) {
    ensureRegistryFields(registry);
    return registry.admin.messages.filter((m) => !m.read).length;
  }

  function buildRedemptionMailtoUrl(adminEmail, messageObj) {
    const to = encodeURIComponent(String(adminEmail || '').trim());
    const subj = encodeURIComponent((messageObj && messageObj.subject) || '[동윤준호 단어게임 보상 상품 신청]');
    const body = encodeURIComponent((messageObj && messageObj.messageText) || '');
    return `mailto:${to}?subject=${subj}&body=${body}`;
  }

  function buildRedemptionSmsUrl(adminPhone, messageObj) {
    const cleanPhone = String(adminPhone || '').replace(/[^0-9+]/g, '');
    const body = encodeURIComponent((messageObj && messageObj.messageText) || '');
    return `sms:${cleanPhone}?body=${body}`;
  }

  async function sendRedemptionAlertViaWebhook(registry, messageObj, fetchFn, storageObj) {
    ensureRegistryFields(registry);
    const url = (registry.admin.reportSettings && registry.admin.reportSettings.webhookUrl) || '';
    if (!url) {
      return { ok: false, skipped: true, error: '관리자 웹훅 URL이 미등록되어 관리자 메시지함으로만 전달되었습니다.' };
    }
    const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!doFetch) {
      return { ok: false, error: '이 환경에서 웹훅 전송을 사용할 수 없습니다.' };
    }
    try {
      const res = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: messageObj.messageText,
          text: messageObj.messageText,
          subject: messageObj.subject,
          type: 'reward_redemption',
          redemption: messageObj
        })
      });
      if (!res || !res.ok) {
        const errText = `HTTP ${(res && res.status) || 'ERR'}`;
        updateAdminMessageDelivery(registry, messageObj.id, { deliveryStatus: 'failed', deliveryChannel: 'webhook', lastError: errText }, storageObj);
        return { ok: false, error: `웹훅 전송 실패 (${errText})` };
      }
      const now = Date.now();
      updateAdminMessageDelivery(registry, messageObj.id, { deliveryStatus: 'sent', deliveryChannel: 'webhook', sentAt: now, lastError: '' }, storageObj);
      return { ok: true, sentAt: now };
    } catch (err) {
      const errText = (err && err.message) || '네트워크 오류';
      updateAdminMessageDelivery(registry, messageObj.id, { deliveryStatus: 'failed', deliveryChannel: 'webhook', lastError: errText }, storageObj);
      return { ok: false, error: `웹훅 전송 실패 (${errText})` };
    }
  }

  function toggleRedemptionFulfilled(registry, redemptionId, storageObj) {
    ensureRegistryFields(registry);
    const rec = registry.admin.redemptions.find((r) => r.id === redemptionId);
    if (!rec) return { ok: false, error: '교환 내역을 찾을 수 없습니다.' };
    const prevFulfilled = rec.fulfilled;
    const prevAt = rec.fulfilledAt;
    rec.fulfilled = !rec.fulfilled;
    rec.fulfilledAt = rec.fulfilled ? Date.now() : null;
    if (rec.fulfilled) {
      const linkedMsg = registry.admin.messages.find((m) => m.redemptionId === rec.id || m.id === rec.messageId);
      if (linkedMsg && !linkedMsg.read) {
        linkedMsg.read = true;
        linkedMsg.readAt = Date.now();
      }
    }
    if (!saveRegistry(registry, storageObj)) {
      rec.fulfilled = prevFulfilled;
      rec.fulfilledAt = prevAt;
      return { ok: false, storageFailed: true, error: '저장 오류로 지급 상태를 변경하지 못했습니다.' };
    }
    return { ok: true, record: rec };
  }

  // --- Daily Admin Summary Report Builder & Delivery (Email / Webhook / Clipboard / Local Inbox) ---
  function updateAdminReportSettings(registry, { adminEmail, adminPhone, webhookUrl, autoSendDaily }, storageObj) {
    ensureRegistryFields(registry);
    const cleanEmail = String(adminEmail || '').trim();
    const cleanPhone = String(adminPhone !== undefined ? adminPhone : (registry.admin.reportSettings.adminPhone || '')).trim();
    const cleanWebhook = String(webhookUrl || '').trim();
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      return { ok: false, error: '올바른 관리자 이메일 주소를 입력해 주세요.' };
    }
    if (cleanWebhook && !/^https?:\/\/.+/i.test(cleanWebhook)) {
      return { ok: false, error: '웹훅 URL은 http:// 또는 https:// 로 시작해야 합니다.' };
    }
    const prev = { ...registry.admin.reportSettings };
    registry.admin.reportSettings = {
      ...registry.admin.reportSettings,
      adminEmail: cleanEmail,
      adminPhone: cleanPhone,
      webhookUrl: cleanWebhook,
      autoSendDaily: autoSendDaily !== false
    };
    if (!saveRegistry(registry, storageObj)) {
      registry.admin.reportSettings = prev;
      return { ok: false, storageFailed: true, error: '저장 오류로 관리자 리포트 설정을 저장하지 못했습니다.' };
    }
    return { ok: true, reportSettings: registry.admin.reportSettings };
  }

  function buildDailyAdminReport(registry, studentId, dateKey, storageObj, studentStateOverride) {
    ensureRegistryFields(registry);
    const { SRS, Rewards, StudyTimer, Storage } = getDependencies();
    const targetKey = dateKey || SRS.getDateKey();
    const student = registry.students.find((s) => s.id === studentId) || registry.students[0];
    if (!student) return null;

    const state = studentStateOverride || loadStudentState(student.id, storageObj);
    const profile = state.profile || Rewards.createInitialProfile();
    const log = (profile.dailyLogs && profile.dailyLogs[targetKey]) || {
      reviewed: 0,
      newLearned: 0,
      correct: 0,
      answered: 0,
      diagnosticCount: 0,
      newStudyCards: 0,
      practiceActions: 0,
      focusClicks: 0,
      xpEarned: 0,
      screenSeconds: 0,
      activeSeconds: 0
    };

    const levelInfo = Rewards.getLevelInfo(profile.xp || 0);
    const levelDef = SCHOOL_LEVELS[student.schoolLevel] || SCHOOL_LEVELS.high;
    const curr = computeCurriculumProgress(state, levelDef.id);
    const words = Storage.getPackWords(state, state.activePackId || 'csat');
    const progMap = (state.packs[state.activePackId || 'csat'] && state.packs[state.activePackId || 'csat'].progress) || {};
    const intensive = SRS.getIntensiveWords(words, progMap);

    const byId = new Map(words.map((w) => [w.id, w]));
    const routine = state.dailyRoutine && state.dailyRoutine.date === targetKey ? state.dailyRoutine : null;
    const wrongWordsToday = ((routine && routine.todayWrongIds) || [])
      .map((id) => byId.get(id))
      .filter(Boolean)
      .slice(0, 8);

    const activeSec = log.activeSeconds || 0;
    const screenSec = log.screenSeconds || 0;
    const focusPct = StudyTimer.calcFocusRate(activeSec, screenSec);
    const accPct = (log.answered || 0) > 0 ? Math.round(((log.correct || 0) / log.answered) * 100) : 0;
    const mgClears = (log.minigameClears && typeof log.minigameClears === 'object')
      ? log.minigameClears
      : { bingo: 0, puzzle: 0 };

    const subject = `[동윤준호 단어게임 일일 학습 리포트] ${student.name} (${targetKey})`;
    const lines = [
      `📘 동윤준호 단어게임 일일 학습 요약 리포트`,
      `• 날짜: ${targetKey}`,
      `• 학생: ${student.name} (${levelDef.label} · Lv.${levelInfo.level} · 연속 출석 ${profile.streak || 0}일)`,
      ``,
      `⏱️ [시간 및 집중도 정보]`,
      `• 순수 공부 시간 (활동+돌출 영단어 클릭 인증): ${StudyTimer.formatDurationKo(activeSec)}`,
      `• 화면을 켠 전체 시간: ${StudyTimer.formatDurationKo(screenSec)}`,
      `• 오늘 집중도: ${focusPct}% (집중 확인 영단어 클릭 ${log.focusClicks || 0}회)`,
      ``,
      `📚 [오늘 공부한 내용 요약]`,
      `• 정식 복습: ${log.reviewed || 0}회 / 신규 학습: ${log.newLearned || 0}회 / 진단: ${log.diagnosticCount || 0}개`,
      `• 오늘 정답률: ${accPct}% (정답 ${log.correct || 0} / 총 ${log.answered || 0}문제)`,
      `• 오늘 획득 XP: +${log.xpEarned || 0} XP (누적 ${(profile.xp || 0).toLocaleString()} XP · 보유 🪙 ${profile.coins || 0} 코인)`,
      `• 미니게임 클리어: 빙고 ${mgClears.bingo || 0}회 / 낱말 퍼즐 ${mgClears.puzzle || 0}회`,
      `• 누적 어휘 진도: 총 ${curr.allPacksStudied}단어 학습 (장기 정착 ${curr.allPacksSolid}단어 · 졸업 ${curr.graduatedCount}단어)`,
      `• 현재 집중 공략 약점 단어: ${intensive.length}개`
    ];

    if (wrongWordsToday.length > 0) {
      lines.push(``);
      lines.push(`⚠️ [오늘 틀린 주요 단어 (복습 권장)]`);
      wrongWordsToday.forEach((w) => {
        lines.push(`- ${w.word}: ${w.meaning}`);
      });
    }

    const pendingRewards = (registry.admin.redemptions || []).filter((r) => r.studentId === student.id && !r.fulfilled);
    if (pendingRewards.length > 0) {
      lines.push(``);
      lines.push(`🎁 [미지급 보상 상품 신청 (${pendingRewards.length}건)]`);
      pendingRewards.forEach((r) => {
        lines.push(`- ${r.icon || '🎁'} ${r.rewardName} (${r.cost}코인)${r.note ? ` · 메모: ${r.note}` : ''}`);
      });
    }

    return {
      id: `rep-${student.id}-${targetKey}`,
      dateKey: targetKey,
      studentId: student.id,
      studentName: student.name,
      schoolLabel: levelDef.label,
      subject,
      summaryText: lines.join('\n'),
      metrics: {
        activeSeconds: activeSec,
        screenSeconds: screenSec,
        focusPct,
        focusClicks: log.focusClicks || 0,
        reviewed: log.reviewed || 0,
        newLearned: log.newLearned || 0,
        answered: log.answered || 0,
        correct: log.correct || 0,
        accuracyPct: accPct,
        xpEarned: log.xpEarned || 0,
        coins: profile.coins || 0,
        streak: profile.streak || 0,
        intensiveCount: intensive.length
      },
      updatedAt: Date.now()
    };
  }

  function saveDailyAdminReport(registry, report, deliveryMeta, storageObj) {
    ensureRegistryFields(registry);
    if (!report || !report.id) return { ok: false, error: '유효하지 않은 리포트입니다.' };

    const prevList = registry.admin.dailyReports.slice();
    const existingIdx = registry.admin.dailyReports.findIndex((r) => r.id === report.id);
    const existing = existingIdx >= 0 ? registry.admin.dailyReports[existingIdx] : null;

    const merged = {
      ...report,
      status: (deliveryMeta && deliveryMeta.status) || (existing && existing.status) || 'saved',
      sentAt: (deliveryMeta && deliveryMeta.sentAt) || (existing && existing.sentAt) || null,
      channel: (deliveryMeta && deliveryMeta.channel) || (existing && existing.channel) || 'inbox',
      lastError: (deliveryMeta && deliveryMeta.lastError !== undefined) ? deliveryMeta.lastError : (existing ? existing.lastError : '')
    };

    if (existingIdx >= 0) {
      registry.admin.dailyReports[existingIdx] = merged;
    } else {
      registry.admin.dailyReports.unshift(merged);
    }
    // Keep most recent 60 daily reports
    registry.admin.dailyReports.sort((a, b) => (b.dateKey > a.dateKey ? 1 : (b.dateKey < a.dateKey ? -1 : (b.updatedAt - a.updatedAt))));
    if (registry.admin.dailyReports.length > 60) {
      registry.admin.dailyReports = registry.admin.dailyReports.slice(0, 60);
    }

    if (!saveRegistry(registry, storageObj)) {
      registry.admin.dailyReports = prevList;
      return { ok: false, storageFailed: true, error: '저장 오류로 일일 리포트를 저장하지 못했습니다.' };
    }
    return { ok: true, report: merged };
  }

  function buildAdminMailtoUrl(adminEmail, report) {
    const to = encodeURIComponent(String(adminEmail || '').trim());
    const subj = encodeURIComponent((report && report.subject) || '[WordRecall 일일 학습 리포트]');
    const body = encodeURIComponent((report && report.summaryText) || '');
    return `mailto:${to}?subject=${subj}&body=${body}`;
  }

  async function sendDailyAdminReportViaWebhook(registry, report, fetchFn, storageObj) {
    ensureRegistryFields(registry);
    const url = (registry.admin.reportSettings && registry.admin.reportSettings.webhookUrl) || '';
    if (!url) {
      return { ok: false, error: '등록된 관리자 웹훅 URL이 없습니다.' };
    }
    const doFetch = fetchFn || (typeof fetch === 'function' ? fetch : null);
    if (!doFetch) {
      return { ok: false, error: '이 환경에서 네트워크 전송(fetch)을 사용할 수 없습니다.' };
    }
    try {
      const res = await doFetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          content: report.summaryText,
          text: report.summaryText,
          subject: report.subject,
          report
        })
      });
      if (!res || !res.ok) {
        const msg = `HTTP ${(res && res.status) || 'ERR'}`;
        saveDailyAdminReport(registry, report, { status: 'failed', channel: 'webhook', lastError: msg }, storageObj);
        return { ok: false, error: `웹훅 전송 실패 (${msg})` };
      }
      const now = Date.now();
      registry.admin.reportSettings.lastAutoSentMap[`${report.studentId}::${report.dateKey}`] = now;
      saveDailyAdminReport(registry, report, { status: 'sent', channel: 'webhook', sentAt: now, lastError: '' }, storageObj);
      return { ok: true, sentAt: now };
    } catch (err) {
      const msg = (err && err.message) || '네트워크 오류';
      saveDailyAdminReport(registry, report, { status: 'failed', channel: 'webhook', lastError: msg }, storageObj);
      return { ok: false, error: `웹훅 전송 실패 (${msg})` };
    }
  }

  // --- Attendance & Daily Study Time History (per student) ---
  function getStudentAttendanceHistory(registry, studentId, storageObj) {
    const student = registry.students.find((s) => s.id === studentId) || registry.students[0];
    if (!student) return null;
    const state = loadStudentState(student.id, storageObj);
    const profile = state.profile || {};
    const dailyLogs = profile.dailyLogs || {};

    const recordsByDate = {};
    const attendedDates = [];
    let totalActiveSeconds = 0;
    let totalScreenSeconds = 0;

    for (const [dateKey, log] of Object.entries(dailyLogs)) {
      const answered = log.answered || 0;
      const diagnosticCount = log.diagnosticCount || 0;
      const newStudyCards = log.newStudyCards || 0;
      const practiceActions = log.practiceActions || 0;
      const activeSec = log.activeSeconds || 0;
      const screenSec = log.screenSeconds || 0;
      // N-03: Attendance strictly requires genuine learning actions (answer, diagnostic, or new-word study).
      // Idle browsing or moving the mouse on Home/Leaderboard never counts as attendance!
      const learningActions = answered + diagnosticCount + newStudyCards + practiceActions;
      const attended = learningActions > 0;
      totalActiveSeconds += activeSec;
      totalScreenSeconds += screenSec;

      const entry = {
        dateKey,
        attended,
        reviewed: log.reviewed || 0,
        newLearned: log.newLearned || 0,
        answered,
        diagnosticCount,
        newStudyCards,
        practiceActions,
        learningActions,
        correct: log.correct || 0,
        xpEarned: log.xpEarned || 0,
        activeSeconds: activeSec,
        screenSeconds: screenSec
      };
      recordsByDate[dateKey] = entry;
      if (attended) attendedDates.push(entry);
    }

    attendedDates.sort((a, b) => (a.dateKey < b.dateKey ? 1 : -1));

    return {
      student,
      streak: profile.streak || 0,
      bestStreak: profile.bestStreak || 0,
      totalAttendedDays: attendedDates.length,
      totalActiveSeconds,
      totalScreenSeconds,
      recordsByDate,
      attendedDates
    };
  }

  /**
   * Compute curriculum progress tailored to BOTH the active word pack (csat / toeic / conv)
   * AND (for csat) the student's chosen schoolLevel (elementary / middle / high).
   * Each pack tracks its own independent studied progress and pack-appropriate roadmap!
   */
  function computeCurriculumProgress(state, schoolLevelId) {
    const { Storage } = getDependencies();
    const packId = state.activePackId || 'csat';
    const isSchoolPack = packId === 'csat';
    const levelDef = isSchoolPack
      ? (SCHOOL_LEVELS[schoolLevelId] || SCHOOL_LEVELS.high)
      : (PACK_ROADMAPS[packId] || SCHOOL_LEVELS.high);
    const words = Storage.getPackWords(state, packId);
    const progMap = (state.packs[packId] && state.packs[packId].progress) || {};

    let newCount = 0;
    let shortTermCount = 0;
    let longTermCount = 0;
    let graduatedCount = 0;

    for (const w of words) {
      const p = progMap[w.id];
      const st = p ? (p.stage || 0) : 0;
      if (st === 0) newCount += 1;
      else if (st <= 3) shortTermCount += 1;
      else if (st <= 6) longTermCount += 1;
      else graduatedCount += 1;
    }

    const totalPackWords = words.length;
    const studiedWords = shortTermCount + longTermCount + graduatedCount;
    const solidWords = longTermCount + graduatedCount;
    const packProgressPct = totalPackWords > 0 ? Math.round((studiedWords / totalPackWords) * 100) : 0;
    const packSolidPct = totalPackWords > 0 ? Math.round((solidWords / totalPackWords) * 100) : 0;

    let allPacksStudied = 0;
    let allPacksSolid = 0;
    for (const pid of Object.keys(state.packs || {})) {
      const pMap = state.packs[pid]?.progress || {};
      for (const p of Object.values(pMap)) {
        if ((p.stage || 0) >= 1) allPacksStudied += 1;
        if ((p.stage || 0) >= 4) allPacksSolid += 1;
      }
    }

    // Use THIS pack's own studied count for this pack's roadmap so switching CSAT/TOEIC/Conv is 100% independent!
    const roadmapStudied = studiedWords;
    const roadmapSolid = solidWords;
    const unitLabel = levelDef.unitLabel || '단어';

    const milestones = levelDef.milestones;
    let currentTier = {
      id: 'ms-start',
      gradeLabel: `${levelDef.shortLabel} 출발`,
      title: `${levelDef.label} 기초 ${unitLabel} 쌓기 시작`,
      targetWords: 0
    };
    let nextMilestone = milestones[0];

    for (let i = 0; i < milestones.length; i++) {
      if (roadmapStudied >= milestones[i].targetWords) {
        currentTier = milestones[i];
        nextMilestone = milestones[i + 1] || null;
      } else {
        nextMilestone = milestones[i];
        break;
      }
    }

    const hs1GoalTarget = levelDef.recommendedGoal;
    const hs1GoalPct = Math.min(100, Math.round((roadmapStudied / hs1GoalTarget) * 100));
    const remainingToNext = nextMilestone ? Math.max(0, nextMilestone.targetWords - roadmapStudied) : 0;
    const dailyPace = typeof levelDef.dailyPace === 'number'
      ? levelDef.dailyPace
      : (levelDef.id === 'elementary' ? 15 : (levelDef.id === 'middle' ? 20 : 30));
    const estimatedDaysAt30 = remainingToNext > 0 ? Math.ceil(remainingToNext / dailyPace) : 0;

    return {
      packId,
      isSchoolPack,
      unitLabel,
      schoolLevel: levelDef,
      totalPackWords,
      newCount,
      shortTermCount,
      longTermCount,
      graduatedCount,
      studiedWords,
      solidWords,
      roadmapStudied,
      roadmapSolid,
      packProgressPct,
      packSolidPct,
      allPacksStudied,
      allPacksSolid,
      currentTier,
      nextMilestone,
      hs1GoalTarget,
      hs1GoalPct,
      remainingToNext,
      dailyPace,
      estimatedDaysAt30,
      milestones
    };
  }

  function buildLeaderboard(registry, sortBy, storageObj, nowMs) {
    const { Rewards, SRS, StudyTimer } = getDependencies();
    const todayKey = SRS.getDateKey(nowMs);
    const sortKey = sortBy || 'xp';

    const rows = registry.students.map((st) => {
      const state = loadStudentState(st.id, storageObj);
      const profile = state.profile || Rewards.createInitialProfile();
      const lvl = Rewards.getLevelInfo(profile.xp || 0);
      const todayLog = (profile.dailyLogs && profile.dailyLogs[todayKey]) || {
        reviewed: 0,
        newLearned: 0,
        correct: 0,
        answered: 0,
        xpEarned: 0,
        screenSeconds: 0,
        activeSeconds: 0
      };
      const levelDef = SCHOOL_LEVELS[st.schoolLevel] || SCHOOL_LEVELS.high;
      const prog = computeCurriculumProgress(state, levelDef.id);
      const acc = profile.totalAnswered > 0
        ? Math.round((profile.totalCorrect / profile.totalAnswered) * 100)
        : 0;
      const focusPct = StudyTimer.calcFocusRate(todayLog.activeSeconds || 0, todayLog.screenSeconds || 0);

      return {
        studentId: st.id,
        name: st.name,
        avatar: st.avatar || '🦊',
        schoolLevel: levelDef.id,
        schoolLabel: levelDef.label,
        schoolShort: levelDef.shortLabel,
        isCurrent: st.id === registry.activeStudentId,
        level: lvl.level,
        title: profile.equippedTitle || lvl.defaultTitle,
        xp: profile.xp || 0,
        coins: profile.coins || 0,
        streak: profile.streak || 0,
        badgesCount: (profile.badges || []).length,
        accuracy: acc,
        totalAnswered: profile.totalAnswered || 0,
        studiedWords: prog.allPacksStudied,
        solidWords: prog.allPacksSolid,
        graduatedWords: prog.graduatedCount,
        totalPackWords: prog.totalPackWords,
        packProgressPct: prog.packProgressPct,
        todayActiveSeconds: todayLog.activeSeconds || 0,
        todayScreenSeconds: todayLog.screenSeconds || 0,
        todayFocusPct: focusPct,
        todayReviewed: (todayLog.reviewed || 0) + (todayLog.newLearned || 0),
        gradeLabel: prog.currentTier.gradeLabel
      };
    });

    rows.sort((a, b) => {
      if (sortKey === 'activeTime') return (b.todayActiveSeconds - a.todayActiveSeconds) || (b.xp - a.xp);
      if (sortKey === 'studied') return (b.studiedWords - a.studiedWords) || (b.solidWords - a.solidWords) || (b.xp - a.xp);
      if (sortKey === 'streak') return (b.streak - a.streak) || (b.xp - a.xp);
      return (b.xp - a.xp) || (b.studiedWords - a.studiedWords);
    });

    return rows.map((row, idx) => ({ ...row, rank: idx + 1 }));
  }

  /**
   * Export / Import ALL students + Admin config (PIN, rewards, redemptions, messages) + all student states
   * in a single JSON file so users can migrate cleanly between localhost, GitHub Pages, and smartphones!
   */
  function exportWorkspaceBundleJson(registry, storageObj) {
    ensureRegistryFields(registry);
    const studentStates = {};
    for (const st of registry.students || []) {
      studentStates[st.id] = loadStudentState(st.id, storageObj);
    }
    return JSON.stringify({
      app: 'WordRecallWorkspaceBundle',
      version: 1,
      exportedAt: new Date().toISOString(),
      registry,
      studentStates
    }, null, 2);
  }

  function importWorkspaceBundleJson(jsonText, storageObj) {
    try {
      const parsed = JSON.parse(String(jsonText || ''));
      if (!parsed || parsed.app !== 'WordRecallWorkspaceBundle' || !parsed.registry || !Array.isArray(parsed.registry.students) || parsed.registry.students.length === 0) {
        return { ok: false, error: '올바른 전체 통합 백업(WorkspaceBundle) 파일이 아닙니다.' };
      }
      const reg = parsed.registry;
      ensureRegistryFields(reg);
      const states = parsed.studentStates || {};
      const { Storage } = getDependencies();
      for (const st of reg.students) {
        const rawSt = states[st.id];
        const mergedSt = rawSt
          ? (typeof Storage.mergeLoadedState === 'function' ? Storage.mergeLoadedState(rawSt) : rawSt)
          : Storage.createDefaultState();
        if (!saveStudentState(st.id, mergedSt, storageObj)) {
          return { ok: false, error: '브라우저 저장 공간 부족으로 전체 데이터를 복원하지 못했습니다.' };
        }
      }
      if (!saveRegistry(reg, storageObj)) {
        return { ok: false, error: '계정 목록 저장에 실패했습니다.' };
      }
      const activeState = loadStudentState(reg.activeStudentId, storageObj);
      return { ok: true, registry: reg, activeState, studentCount: reg.students.length };
    } catch (e) {
      return { ok: false, error: 'JSON 파일을 읽을 수 없습니다. 올바른 백업 파일인지 확인해 주세요.' };
    }
  }

  const api = {
    ACCOUNTS_KEY,
    STATE_PREFIX,
    LEGACY_STATE_KEY,
    ADMIN_USERNAME,
    AVATARS,
    RECOVERY_QUESTIONS,
    SCHOOL_LEVELS,
    PACK_ROADMAPS,
    HS1_MILESTONES,
    DEFAULT_ADMIN_REWARDS,
    hashPassword,
    loadRegistry,
    saveRegistry,
    loadStudentState,
    saveStudentState,
    registerStudent,
    verifyStudentPassword,
    authenticateAndSwitch,
    lockStudentSession,
    changeStudentPassword,
    updateRecoveryQuestion,
    resetStudentPasswordByRecovery,
    resetStudentPasswordByAdmin,
    deleteStudentAccount,
    updateStudentProfileMeta,
    needsAdminPinSetup,
    setupInitialAdminPin,
    verifyAdminPin,
    verifyAdminCredentials,
    changeAdminPin,
    addAdminReward,
    updateAdminReward,
    removeAdminReward,
    buildRedemptionNotificationMessage,
    redeemAdminReward,
    updateAdminMessageDelivery,
    markAdminMessageRead,
    markAllAdminMessagesRead,
    getUnreadAdminMessagesCount,
    buildRedemptionMailtoUrl,
    buildRedemptionSmsUrl,
    sendRedemptionAlertViaWebhook,
    toggleRedemptionFulfilled,
    updateAdminReportSettings,
    buildDailyAdminReport,
    saveDailyAdminReport,
    buildAdminMailtoUrl,
    sendDailyAdminReportViaWebhook,
    getStudentAttendanceHistory,
    computeCurriculumProgress,
    buildLeaderboard,
    exportWorkspaceBundleJson,
    importWorkspaceBundleJson
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Accounts = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
