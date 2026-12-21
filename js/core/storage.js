(function (root) {
  'use strict';

  const STORAGE_KEY = 'wordrecall_app_state_v1';
  const SCHEMA_VERSION = 2;

  function getDependencies() {
    if (typeof module !== 'undefined' && module.exports) {
      return {
        WordPacks: require('../data/wordPacks.js'),
        Rewards: require('./rewards.js')
      };
    }
    return {
      WordPacks: root.WordRecall.WordPacks,
      Rewards: root.WordRecall.Rewards
    };
  }

  function createDefaultState() {
    const { WordPacks, Rewards } = getDependencies();
    const packs = {};
    for (const packMeta of WordPacks.getPackList()) {
      packs[packMeta.id] = {
        id: packMeta.id,
        customWords: [],
        overrides: {},
        progress: {}
      };
    }
    return {
      version: SCHEMA_VERSION,
      activePackId: 'csat',
      settings: {
        soundEnabled: true,
        ttsRate: 0.95,
        dailyNewTarget: 30
      },
      profile: Rewards.createInitialProfile(),
      packs,
      dailyRoutine: null
    };
  }

  function mergeLoadedState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    const rawSettings = raw.settings || {};
    const mergedSettings = {
      ...base.settings,
      ...rawSettings,
      // Explicitly preserve 0 for dailyNewTarget
      dailyNewTarget:
        typeof rawSettings.dailyNewTarget === 'number' && !Number.isNaN(rawSettings.dailyNewTarget)
          ? Math.max(0, Math.floor(rawSettings.dailyNewTarget))
          : base.settings.dailyNewTarget
    };

    const rawProfile = (raw.profile && typeof raw.profile === 'object') ? raw.profile : {};
    const merged = {
      ...base,
      ...raw,
      version: SCHEMA_VERSION,
      settings: mergedSettings,
      profile: {
        ...base.profile,
        ...rawProfile,
        badges: Array.isArray(rawProfile.badges) ? rawProfile.badges : [],
        unlockedTitles: Array.isArray(rawProfile.unlockedTitles) && rawProfile.unlockedTitles.length > 0
          ? rawProfile.unlockedTitles
          : (Array.isArray(base.profile.unlockedTitles) ? base.profile.unlockedTitles.slice() : []),
        weeklyBossClearedWeeks: Array.isArray(rawProfile.weeklyBossClearedWeeks) ? rawProfile.weeklyBossClearedWeeks : [],
        rewardedWordDayMap: (rawProfile.rewardedWordDayMap && typeof rawProfile.rewardedWordDayMap === 'object') ? rawProfile.rewardedWordDayMap : {},
        revengeRewardedDayMap: (rawProfile.revengeRewardedDayMap && typeof rawProfile.revengeRewardedDayMap === 'object') ? rawProfile.revengeRewardedDayMap : {},
        minigameBonusDayMap: (rawProfile.minigameBonusDayMap && typeof rawProfile.minigameBonusDayMap === 'object') ? rawProfile.minigameBonusDayMap : {},
        stats: {
          ...(base.profile.stats || {}),
          ...(rawProfile.stats && typeof rawProfile.stats === 'object' ? rawProfile.stats : {})
        },
        modeStats: {
          ...base.profile.modeStats,
          ...(rawProfile.modeStats && typeof rawProfile.modeStats === 'object' ? rawProfile.modeStats : {})
        },
        dailyLogs: (rawProfile.dailyLogs && typeof rawProfile.dailyLogs === 'object') ? rawProfile.dailyLogs : {}
      },
      packs: { ...base.packs }
    };

    // Restore empty arrays stripped by Firebase Realtime Database inside dailyRoutine
    if (merged.dailyRoutine && typeof merged.dailyRoutine === 'object') {
      const dr = merged.dailyRoutine;
      dr.sets = Array.isArray(dr.sets)
        ? dr.sets.map((s, idx) => ({
            index: typeof (s && s.index) === 'number' ? s.index : idx,
            label: (s && s.label) || `세트 ${idx + 1}`,
            wordIds: Array.isArray(s && s.wordIds) ? s.wordIds : [],
            studied: Boolean(s && s.studied),
            miniTestPassed: Boolean(s && s.miniTestPassed),
            bestScore: Number((s && s.bestScore) || 0)
          }))
        : [];
      dr.todayWrongIds = Array.isArray(dr.todayWrongIds) ? dr.todayWrongIds : [];
      dr.todayNewTouchedIds = Array.isArray(dr.todayNewTouchedIds) ? dr.todayNewTouchedIds : [];
    }

    if (raw.packs && typeof raw.packs === 'object') {
      for (const [packId, pData] of Object.entries(raw.packs)) {
        if (!merged.packs[packId]) {
          merged.packs[packId] = { id: packId, customWords: [], overrides: {}, progress: {} };
        }
        merged.packs[packId] = {
          id: packId,
          customWords: Array.isArray(pData.customWords) ? pData.customWords : [],
          overrides: pData.overrides && typeof pData.overrides === 'object' ? pData.overrides : {},
          progress: pData.progress && typeof pData.progress === 'object' ? pData.progress : {}
        };
      }
    }

    if (!merged.packs[merged.activePackId]) {
      merged.activePackId = 'csat';
    }

    return merged;
  }

  function loadState() {
    try {
      if (typeof localStorage === 'undefined') return createDefaultState();
      const json = localStorage.getItem(STORAGE_KEY);
      if (!json) return createDefaultState();
      return mergeLoadedState(JSON.parse(json));
    } catch (err) {
      console.warn('[WordRecall] Failed to load state, resetting to default:', err);
      return createDefaultState();
    }
  }

  function saveState(state) {
    try {
      if (typeof localStorage === 'undefined') return false;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      return true;
    } catch (err) {
      console.error('[WordRecall] Failed to save state:', err);
      return false;
    }
  }

  function getPackWords(state, packId) {
    const { WordPacks } = getDependencies();
    const id = packId || state.activePackId || 'csat';
    const packState = state.packs[id] || { customWords: [], overrides: {}, progress: {} };
    const builtIn = WordPacks.getBuiltInWords(id).map((w) => {
      if (packState.overrides && packState.overrides[w.id]) {
        return { ...w, ...packState.overrides[w.id], id: w.id };
      }
      return w;
    });
    const custom = Array.isArray(packState.customWords) ? packState.customWords : [];
    return [...builtIn, ...custom];
  }

  function parseCsvRows(text) {
    const clean = String(text || '').replace(/^\uFEFF/, '');
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ',') {
          row.push(field.trim());
          field = '';
        } else if (ch === '\r' && next === '\n') {
          row.push(field.trim());
          rows.push(row);
          row = [];
          field = '';
          i += 1;
        } else if (ch === '\n' || ch === '\r') {
          row.push(field.trim());
          rows.push(row);
          row = [];
          field = '';
        } else {
          field += ch;
        }
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field.trim());
      rows.push(row);
    }

    return rows.filter((r) => r.some((cell) => cell !== ''));
  }

  const HEADER_ALIASES = {
    word: ['word', 'spelling', 'english', 'term', '철자', '영단어', '단어', '영어'],
    clozeAnswer: ['clozeanswer', 'cloze_answer', '빈칸정답', '활용형'],
    phonetic: ['phonetic', 'ipa', 'pronunciation', '발음기호', '발음'],
    pos: ['pos', 'partofspeech', 'part_of_speech', '품사'],
    meaning: ['meaning', 'korean', 'definition', 'translation', '뜻', '의미', '해석', '한글뜻'],
    exampleEn: ['exampleen', 'example_en', 'example', 'sentence', '예문', '영어예문', '예문(영)'],
    exampleKo: ['exampleko', 'example_ko', 'translation_example', '예문해석', '한글예문', '예문(한)'],
    collocations: ['collocations', 'collocation', '연어', '표현'],
    derivatives: ['derivatives', 'derivative', '파생어', '파생표현'],
    etymology: ['etymology', '어원'],
    mnemonic: ['mnemonic', 'hint', '연상힌트', '암기연상', '힌트'],
    synonyms: ['synonyms', 'synonym', '유의어', '동의어'],
    antonyms: ['antonyms', 'antonym', '반의어']
  };

  function mapHeaderToField(header) {
    const norm = String(header || '').toLowerCase().replace(/\s+/g, '').replace(/[()]/g, '');
    for (const [field, aliases] of Object.entries(HEADER_ALIASES)) {
      if (aliases.some((a) => a.replace(/[()]/g, '') === norm)) {
        return field;
      }
    }
    return null;
  }

  function splitListField(val) {
    if (Array.isArray(val)) return val.map((x) => String(x).trim()).filter(Boolean);
    if (!val) return [];
    return String(val)
      .split(/[;|/]/)
      .map((s) => s.trim())
      .filter(Boolean);
  }

  /**
   * I-06: Do NOT fabricate dummy example sentences containing the target word when
   * imported rows omit exampleEn. Keep exampleEn empty so cloze/sentence-shadowing safely exclude it.
   */
  function normalizeImportedWord(raw, index) {
    const word = String(raw.word || '').trim();
    const meaning = String(raw.meaning || '').trim();
    if (!word || !meaning) return null;

    const safeSlug = word.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `w${index}`;
    const exampleEn = String(raw.exampleEn || '').trim();
    const exampleKo = String(raw.exampleKo || '').trim();

    return {
      id: raw.id || `custom-${Date.now()}-${index}-${safeSlug}`,
      word,
      clozeAnswer: String(raw.clozeAnswer || '').trim(),
      phonetic: String(raw.phonetic || '').trim(),
      pos: String(raw.pos || '').trim() || '어휘',
      meaning,
      exampleEn,
      exampleKo,
      collocations: splitListField(raw.collocations),
      derivatives: splitListField(raw.derivatives),
      etymology: String(raw.etymology || '').trim(),
      mnemonic: String(raw.mnemonic || '').trim(),
      synonyms: splitListField(raw.synonyms),
      antonyms: splitListField(raw.antonyms),
      source: 'imported'
    };
  }

  function parseWordsImport(text, formatHint) {
    const trimmed = String(text || '').replace(/^\uFEFF/, '').trim();
    if (!trimmed) {
      return { ok: false, words: [], errors: ['가져올 내용이 비어 있습니다.'] };
    }

    const errors = [];
    const results = [];

    const looksLikeJson = formatHint === 'json' || trimmed.startsWith('[') || trimmed.startsWith('{');
    if (looksLikeJson) {
      try {
        const parsed = JSON.parse(trimmed);
        const list = Array.isArray(parsed) ? parsed : (Array.isArray(parsed.words) ? parsed.words : null);
        if (!list) {
          return { ok: false, words: [], errors: ['JSON 배열 또는 { "words": [...] } 형식이어야 합니다.'] };
        }
        list.forEach((item, idx) => {
          const normalized = normalizeImportedWord(item || {}, idx);
          if (normalized) results.push(normalized);
          else errors.push(`${idx + 1}번째 항목: 철자(word)와 뜻(meaning)은 필수입니다.`);
        });
        return { ok: results.length > 0, words: results, errors };
      } catch (err) {
        return { ok: false, words: [], errors: [`JSON 문법 오류: ${err.message}`] };
      }
    }

    const rows = parseCsvRows(trimmed);
    if (rows.length === 0) {
      return { ok: false, words: [], errors: ['유효한 CSV 행이 없습니다.'] };
    }

    const firstRowMapped = rows[0].map(mapHeaderToField);
    const hasHeader = firstRowMapped.includes('word') && firstRowMapped.includes('meaning');
    const fieldMap = hasHeader
      ? firstRowMapped
      : ['word', 'meaning', 'pos', 'phonetic', 'exampleEn', 'exampleKo', 'collocations', 'etymology', 'synonyms', 'antonyms'];

    const startRow = hasHeader ? 1 : 0;
    for (let r = startRow; r < rows.length; r++) {
      const cells = rows[r];
      const obj = {};
      fieldMap.forEach((field, colIdx) => {
        if (field && cells[colIdx] !== undefined) {
          obj[field] = cells[colIdx];
        }
      });
      const normalized = normalizeImportedWord(obj, r);
      if (normalized) {
        results.push(normalized);
      } else {
        errors.push(`${r + 1}행 건너뜀: 철자와 뜻이 모두 필요합니다.`);
      }
    }

    return { ok: results.length > 0, words: results, errors };
  }

  function importWordsIntoPack(state, packId, importedWords, duplicatePolicy) {
    const id = packId || state.activePackId || 'csat';
    const policy = duplicatePolicy || 'skip';
    const existingAll = getPackWords(state, id);
    const byLowerWord = new Map();
    for (const w of existingAll) {
      byLowerWord.set(w.word.toLowerCase(), w);
    }

    const packState = state.packs[id];
    let addedCount = 0;
    let updatedCount = 0;
    let skippedCount = 0;
    const addedIds = [];

    for (const item of importedWords) {
      const key = item.word.toLowerCase();
      const existing = byLowerWord.get(key);
      if (existing) {
        if (policy === 'overwrite') {
          if (existing.source === 'builtin') {
            packState.overrides[existing.id] = { ...item, id: existing.id, source: 'builtin' };
          } else {
            const idx = packState.customWords.findIndex((c) => c.id === existing.id);
            if (idx >= 0) {
              packState.customWords[idx] = { ...item, id: existing.id, source: 'imported' };
            }
          }
          updatedCount += 1;
        } else {
          skippedCount += 1;
        }
      } else {
        packState.customWords.push(item);
        byLowerWord.set(key, item);
        addedCount += 1;
        addedIds.push(item.id);
      }
    }

    return { addedCount, updatedCount, skippedCount, addedIds };
  }

  function exportFullBackupJson(state) {
    return JSON.stringify(
      {
        app: 'WordRecall',
        exportedAt: new Date().toISOString(),
        schemaVersion: SCHEMA_VERSION,
        state
      },
      null,
      2
    );
  }

  function importFullBackupJson(jsonText) {
    try {
      const parsed = JSON.parse(String(jsonText || ''));
      const candidate = parsed && parsed.state ? parsed.state : parsed;
      if (!candidate || typeof candidate !== 'object' || !candidate.packs) {
        return { ok: false, error: 'WordRecall 백업 파일 형식이 아닙니다.' };
      }
      const merged = mergeLoadedState(candidate);
      return { ok: true, state: merged };
    } catch (err) {
      return { ok: false, error: `백업 파일 해석 실패: ${err.message}` };
    }
  }

  function exportPackWordsCsv(words) {
    const header = [
      'word', 'clozeAnswer', 'phonetic', 'pos', 'meaning',
      'exampleEn', 'exampleKo', 'collocations', 'derivatives',
      'etymology', 'mnemonic', 'synonyms', 'antonyms'
    ];
    const esc = (v) => {
      const s = String(v == null ? '' : v);
      if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
      return s;
    };
    const lines = [header.join(',')];
    for (const w of words) {
      lines.push(
        [
          w.word,
          w.clozeAnswer || '',
          w.phonetic || '',
          w.pos || '',
          w.meaning || '',
          w.exampleEn || '',
          w.exampleKo || '',
          (w.collocations || []).join('; '),
          (w.derivatives || []).join('; '),
          w.etymology || '',
          w.mnemonic || '',
          (w.synonyms || []).join('; '),
          (w.antonyms || []).join('; ')
        ]
          .map(esc)
          .join(',')
      );
    }
    return '\uFEFF' + lines.join('\n');
  }

  const api = {
    STORAGE_KEY,
    SCHEMA_VERSION,
    createDefaultState,
    mergeLoadedState,
    loadState,
    saveState,
    getPackWords,
    parseCsvRows,
    parseWordsImport,
    importWordsIntoPack,
    exportFullBackupJson,
    importFullBackupJson,
    exportPackWordsCsv
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Storage = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
