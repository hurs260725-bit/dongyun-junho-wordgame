(function (root) {
  'use strict';

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function escapeRegExp(str) {
    return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function annotateSentence(sentence) {
    const MD = root.WordRecall && root.WordRecall.MiniDict;
    if (MD && typeof MD.annotateSentenceHtml === 'function') {
      const extra = root.WordRecall.app && typeof root.WordRecall.app.getActiveWords === 'function'
        ? root.WordRecall.app.getActiveWords()
        : null;
      return MD.annotateSentenceHtml(sentence, extra);
    }
    return escHtml(sentence);
  }

  /**
   * I-05: Mask the exact clozeAnswer (including inflections like "attributed", "paid off") in an English sentence,
   * while keeping all surrounding words hoverable with the offline dictionary!
   */
  function maskWordInSentence(sentence, targetWord, explicitAnswer) {
    const raw = String(sentence || '');
    if (!raw) return '';

    const PLACEHOLDER = '___CLOZE_BLANK_SLOT___';
    const SRS = root.WordRecall && root.WordRecall.SRS;
    const answer = explicitAnswer || (SRS ? SRS.getClozeAnswer({ word: targetWord, exampleEn: raw }) : targetWord);
    let working = raw;
    let replaced = false;

    if (answer) {
      const re = new RegExp(escapeRegExp(answer), 'i');
      if (re.test(working)) {
        working = working.replace(re, PLACEHOLDER);
        replaced = true;
      }
    }

    if (!replaced) {
      const word = String(targetWord || '').trim();
      if (word) {
        const stem = word.length > 4 && /[ey]$/.test(word) ? word.slice(0, -1) : word;
        const pattern = new RegExp(`\\b(${escapeRegExp(word)}[a-z]*|${escapeRegExp(stem)}(?:ed|ing|es|s|d|ied|ies|er|est)?)\\b`, 'i');
        working = working.replace(pattern, () => {
          replaced = true;
          return PLACEHOLDER;
        });
      }
    }

    if (!replaced) {
      return `${annotateSentence(raw)} <span class="cloze-blank">[ ____ ]</span>`;
    }
    const parts = working.split(PLACEHOLDER);
    return parts.map((chunk) => annotateSentence(chunk)).join('<span class="cloze-blank">________</span>');
  }

  function renderSpellingDiff(expected, typed) {
    const exp = String(expected || '');
    const got = String(typed || '');
    const maxLen = Math.max(exp.length, got.length);
    let expectedHtml = '';
    let typedHtml = '';

    for (let i = 0; i < maxLen; i++) {
      const ec = exp[i] || '';
      const gc = got[i] || '';
      const match = ec.toLowerCase() === gc.toLowerCase() && ec !== '';
      if (ec) {
        expectedHtml += `<span class="diff-char ${match ? 'diff-ok' : 'diff-miss'}">${escHtml(ec)}</span>`;
      }
      if (gc) {
        typedHtml += `<span class="diff-char ${match ? 'diff-ok' : 'diff-wrong'}">${escHtml(gc)}</span>`;
      }
    }

    return `
      <div class="spelling-diff">
        <div class="diff-row"><span class="diff-label">내 입력</span><div class="diff-chars">${typedHtml || '<span class="muted">(빈 입력)</span>'}</div></div>
        <div class="diff-row"><span class="diff-label">정답</span><div class="diff-chars">${expectedHtml}</div></div>
      </div>
    `;
  }

  /**
   * Render full linguistic card details: includes tailored visual illustration card,
   * separates etymology vs mnemonic, collocations vs derivatives.
   */
  function renderWordDetails(word, progress, opts) {
    const SRS = root.WordRecall.SRS;
    const stageDef = SRS.STAGES[progress ? Math.min(7, Math.max(0, progress.stage || 0)) : 0];
    const hasEx = Boolean(word.exampleEn && !SRS.isDummyExample(word.exampleEn));
    const showVisual = !(opts && opts.hideVisual === true);
    const visualHtml = showVisual && root.WordRecall && root.WordRecall.WordVisuals
      ? root.WordRecall.WordVisuals.renderWordVisualCard(word, { compact: Boolean(opts && opts.compactVisual) })
      : '';

    const collocations = (word.collocations || []).length
      ? `<div class="detail-row"><span class="detail-key">연어</span><div class="chip-group">${word.collocations.map((c) => `<span class="mini-chip speak-word-clickable" data-speak-word="${escHtml(c)}" title="클릭해서 발음 듣기">${escHtml(c)}</span>`).join('')}</div></div>`
      : '';
    const derivatives = (word.derivatives || []).length
      ? `<div class="detail-row"><span class="detail-key">파생 표현</span><div class="chip-group">${word.derivatives.map((d) => `<span class="mini-chip chip-deriv speak-word-clickable" data-speak-word="${escHtml(String(d).split('(')[0].trim())}" title="클릭해서 발음 듣기">${escHtml(d)}</span>`).join('')}</div></div>`
      : '';
    const synAnt = ((word.synonyms || []).length || (word.antonyms || []).length)
      ? `
        <div class="detail-row syn-ant-row">
          ${(word.synonyms || []).length ? `<div><span class="detail-key">유의어</span> <span class="syn-list">${word.synonyms.map((s) => `<span class="speak-word-clickable" data-speak-word="${escHtml(s)}" title="클릭해서 발음 듣기">${escHtml(s)}</span>`).join(', ')}</span></div>` : ''}
          ${(word.antonyms || []).length ? `<div><span class="detail-key">반의어</span> <span class="ant-list">${word.antonyms.map((a) => `<span class="speak-word-clickable" data-speak-word="${escHtml(a)}" title="클릭해서 발음 듣기">${escHtml(a)}</span>`).join(', ')}</span></div>` : ''}
        </div>
      `
      : '';

    return `
      <div class="word-detail-panel">
        ${visualHtml}
        ${hasEx ? `
          <div class="detail-example">
            <div class="example-en-row">
              <p class="example-en dict-sentence">${annotateSentence(word.exampleEn)}</p>
              <button type="button" class="icon-btn speak-btn" data-speak="${escHtml(word.exampleEn)}" title="예문 듣기" aria-label="예문 발음 듣기">🔊 예문</button>
            </div>
            ${word.exampleKo ? `<p class="example-ko">${escHtml(word.exampleKo)}</p>` : ''}
          </div>
        ` : `<div class="detail-example muted-note">등록된 예문이 없습니다. (예문 빈칸·문장 쉐도잉에서는 자동 제외됩니다)</div>`}
        ${collocations}
        ${derivatives}
        ${word.etymology ? `
          <div class="detail-row">
            <span class="detail-key">어원</span>
            <span class="detail-val">${escHtml(word.etymology)}</span>
          </div>
        ` : ''}
        ${word.mnemonic ? `
          <div class="detail-row">
            <span class="detail-key">암기 연상</span>
            <span class="detail-val">${escHtml(word.mnemonic)}</span>
          </div>
        ` : ''}
        ${synAnt}
        ${progress ? `
          <div class="detail-meta">
            <span class="stage-pill" style="--stage-color:${stageDef.color}">${stageDef.label} 단계</span>
            <span>다음 복습: ${escHtml(SRS.formatRelativeDue(progress.nextReviewAt, progress.stage))}</span>
            <span>정답 ${progress.correctCount || 0} / 오답 ${progress.wrongCount || 0}</span>
            ${progress.intensive ? '<span class="intensive-tag">집중 공략</span>' : ''}
          </div>
        ` : ''}
      </div>
    `;
  }

  function showToast(message, variant) {
    let container = document.getElementById('toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'toast-container';
      container.className = 'toast-container';
      document.body.appendChild(container);
    }
    const toast = document.createElement('div');
    toast.className = `toast toast-${variant || 'info'}`;
    toast.textContent = message;
    container.appendChild(toast);

    requestAnimationFrame(() => toast.classList.add('show'));
    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => toast.remove(), 260);
    }, 3400);
  }

  function buildChoiceOptions(targetWord, allWords, count, rng) {
    const SRS = root.WordRecall.SRS;
    const n = count || 4;
    const pool = allWords.filter((w) => w.id !== targetWord.id && w.meaning !== targetWord.meaning);
    const samePos = pool.filter((w) => w.pos === targetWord.pos);
    const otherPos = pool.filter((w) => w.pos !== targetWord.pos);

    const distractors = [];
    for (const w of SRS.shuffle(samePos, rng)) {
      if (distractors.length < n - 1) distractors.push(w);
    }
    for (const w of SRS.shuffle(otherPos, rng)) {
      if (distractors.length < n - 1) distractors.push(w);
    }
    return SRS.shuffle([targetWord, ...distractors], rng);
  }

  /**
   * Progressive spelling letter-hint scaffolding based on SRS stage:
   * - Stage 0~1 (신규 · 10분): Reveal BOTH first and last letter
   * - Stage 2~3 (1일 · 3일): Reveal FIRST letter only
   * - Stage 4~7 (7일 · 14일 · 30일 · 졸업): Reveal NO letters (pure recall)
   */
  function getSpellingHintPolicy(stage) {
    const s = Math.max(0, Math.min(7, Number(stage) || 0));
    if (s <= 1) {
      return {
        tier: 'first_last',
        revealFirst: true,
        revealLast: true,
        label: '초기 단계 힌트 · 첫 글자 + 끝 글자 제공',
        shortLabel: '첫+끝 글자'
      };
    }
    if (s <= 3) {
      return {
        tier: 'first_only',
        revealFirst: true,
        revealLast: false,
        label: '중급 단계 힌트 · 첫 글자만 제공',
        shortLabel: '첫 글자만'
      };
    }
    return {
      tier: 'none',
      revealFirst: false,
      revealLast: false,
      label: '장기 기억 실전 · 알파벳 힌트 미제공',
      shortLabel: '힌트 없음'
    };
  }

  function renderLetterSlots(word, revealOpt) {
    let revealFirst = false;
    let revealLast = false;
    if (typeof revealOpt === 'boolean') {
      revealFirst = revealOpt;
    } else if (revealOpt && typeof revealOpt === 'object') {
      revealFirst = Boolean(revealOpt.revealFirst);
      revealLast = Boolean(revealOpt.revealLast);
    }

    const chars = String(word || '').split('');
    const alphaIndices = [];
    for (let i = 0; i < chars.length; i++) {
      if (/[a-zA-Z]/.test(chars[i])) alphaIndices.push(i);
    }
    const firstIdx = alphaIndices.length > 0 ? alphaIndices[0] : -1;
    const lastIdx = alphaIndices.length >= 3 ? alphaIndices[alphaIndices.length - 1] : -1;

    return chars
      .map((ch, idx) => {
        if (ch === ' ') return '<span class="slot-space"></span>';
        if (ch === '-' || ch === "'") return `<span class="slot-punct">${escHtml(ch)}</span>`;
        if ((revealFirst && idx === firstIdx) || (revealLast && idx === lastIdx)) {
          return `<span class="slot-box revealed">${escHtml(ch)}</span>`;
        }
        return '<span class="slot-box">_</span>';
      })
      .join('');
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      a.remove();
      URL.revokeObjectURL(url);
    }, 100);
  }

  /**
   * Global Hover Dictionary Popover for words & idioms in English sentences.
   * Hovering (or focusing) any `.dict-token` displays its base form, POS, phonetic, Korean meaning,
   * grammatical/inflection note, etymology, synonyms/antonyms, and one-click pronunciation!
   */
  let hoverDictInitialized = false;
  function initHoverDictionary(getExtraWords, speakFn) {
    if (hoverDictInitialized || typeof document === 'undefined') return;
    hoverDictInitialized = true;

    let popover = document.getElementById('dict-hover-popover');
    if (!popover) {
      popover = document.createElement('div');
      popover.id = 'dict-hover-popover';
      popover.className = 'dict-hover-popover';
      popover.setAttribute('role', 'tooltip');
      popover.style.display = 'none';
      document.body.appendChild(popover);
    }

    let hideTimer = null;
    let activeToken = null;

    const hidePopover = () => {
      popover.style.display = 'none';
      popover.classList.remove('visible');
      if (activeToken) {
        activeToken.classList.remove('is-hovered');
        activeToken = null;
      }
    };

    const scheduleHide = () => {
      if (hideTimer) clearTimeout(hideTimer);
      hideTimer = setTimeout(hidePopover, 160);
    };

    const cancelHide = () => {
      if (hideTimer) {
        clearTimeout(hideTimer);
        hideTimer = null;
      }
    };

    const showForToken = (tokenEl) => {
      const MD = root.WordRecall && root.WordRecall.MiniDict;
      if (!MD || !tokenEl) return;
      const key = tokenEl.getAttribute('data-dict-key') || tokenEl.textContent || '';
      const surface = tokenEl.getAttribute('data-dict-surface') || tokenEl.textContent || '';
      const extra = typeof getExtraWords === 'function' ? getExtraWords() : null;
      const entry = MD.lookup(key, extra) || MD.lookup(surface, extra);
      if (!entry) return;

      cancelHide();
      if (activeToken && activeToken !== tokenEl) activeToken.classList.remove('is-hovered');
      activeToken = tokenEl;
      activeToken.classList.add('is-hovered');

      const kindLabel = entry.kind === 'idiom'
        ? '숙어 · 핵심 표현'
        : (entry.kind === 'pack' ? '단어장 핵심 어휘' : '문장 속 어휘');
      const kindCls = entry.kind === 'idiom' ? 'dk-idiom' : (entry.kind === 'pack' ? 'dk-pack' : 'dk-word');

      popover.innerHTML = `
        <div class="dhp-top">
          <div class="dhp-word-col">
            <div class="dhp-word-row">
              <strong class="dhp-word">${escHtml(entry.base || surface)}</strong>
              <span class="dhp-pos">${escHtml(entry.pos || '')}</span>
            </div>
            ${entry.phonetic ? `<div class="dhp-phonetic">${escHtml(entry.phonetic)}</div>` : ''}
          </div>
          <button type="button" class="dhp-speak-btn" data-dhp-speak="${escHtml(entry.base || surface)}" title="발음 듣기">🔊</button>
        </div>
        <div class="dhp-meaning">${escHtml(entry.meaning)}</div>
        ${entry.note ? `<div class="dhp-note">💡 ${escHtml(entry.note)}</div>` : ''}
        ${entry.etymology ? `<div class="dhp-extra"><b>어원</b> ${escHtml(entry.etymology)}</div>` : ''}
        ${entry.mnemonic ? `<div class="dhp-extra"><b>연상</b> ${escHtml(entry.mnemonic)}</div>` : ''}
        ${entry.collocations && entry.collocations.length ? `<div class="dhp-extra"><b>연어</b> ${escHtml(entry.collocations.join(' · '))}</div>` : ''}
        ${entry.synonyms && entry.synonyms.length ? `<div class="dhp-extra"><b>유의어</b> <span class="dhp-syn">${escHtml(entry.synonyms.join(', '))}</span></div>` : ''}
        <div class="dhp-foot">
          <span class="dhp-kind-pill ${kindCls}">${kindLabel}</span>
          <span class="dhp-click-tip">단어 클릭 시 발음 재생</span>
        </div>
      `;

      popover.style.display = 'block';
      popover.style.visibility = 'hidden';

      // Position smartly above token, flipping below if near top of viewport
      const rect = tokenEl.getBoundingClientRect();
      const pw = Math.min(340, popover.offsetWidth || 300);
      const ph = popover.offsetHeight || 140;
      const vw = window.innerWidth;
      const vh = window.innerHeight;

      let left = rect.left + rect.width / 2 - pw / 2;
      left = Math.max(12, Math.min(vw - pw - 12, left));

      let top = rect.top - ph - 10;
      if (top < 12) {
        top = Math.min(vh - ph - 12, rect.bottom + 10);
      }

      popover.style.left = `${Math.round(left)}px`;
      popover.style.top = `${Math.round(top)}px`;
      popover.style.visibility = 'visible';
      popover.classList.add('visible');
    };

    document.addEventListener('mouseover', (e) => {
      const tok = e.target && e.target.closest ? e.target.closest('.dict-token') : null;
      if (tok) {
        showForToken(tok);
      }
    });

    document.addEventListener('mouseout', (e) => {
      const tok = e.target && e.target.closest ? e.target.closest('.dict-token') : null;
      if (tok) {
        scheduleHide();
      }
    });

    document.addEventListener('focusin', (e) => {
      const tok = e.target && e.target.closest ? e.target.closest('.dict-token') : null;
      if (tok) showForToken(tok);
    });

    document.addEventListener('focusout', (e) => {
      const tok = e.target && e.target.closest ? e.target.closest('.dict-token') : null;
      if (tok) scheduleHide();
    });

    popover.addEventListener('mouseenter', cancelHide);
    popover.addEventListener('mouseleave', scheduleHide);
    popover.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('[data-dhp-speak]') : null;
      if (btn && typeof speakFn === 'function') {
        speakFn(btn.getAttribute('data-dhp-speak'));
      }
    });

    window.addEventListener('scroll', hidePopover, true);
    document.addEventListener('click', (e) => {
      const onToken = e.target && e.target.closest ? e.target.closest('.dict-token') : null;
      if (onToken) {
        // Smartphone/touch support: tapping any word/idiom shows dictionary popover right away!
        showForToken(onToken);
        return;
      }
      if (!activeToken && !popover.classList.contains('visible')) return;
      const insidePopover = popover.contains(e.target);
      if (!insidePopover) {
        hidePopover();
      }
    }, true);
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') hidePopover();
    });
    api.hideHoverDictionary = hidePopover;
  }

  function detectInAppBrowser(userAgent) {
    const ua = String(
      userAgent !== undefined
        ? userAgent
        : (typeof navigator !== 'undefined' && navigator.userAgent ? navigator.userAgent : '')
    );
    const isKakaoTalk = /KAKAOTALK/i.test(ua);
    const isNaver = /NAVER\(inapp|NAVER\//i.test(ua);
    const isInstagram = /Instagram/i.test(ua);
    const isFacebook = /FBAN|FBAV/i.test(ua);
    const isLine = /Line\//i.test(ua);
    const isAndroid = /Android/i.test(ua);
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isSamsungBrowser = /SamsungBrowser/i.test(ua);
    const isInApp = isKakaoTalk || isNaver || isInstagram || isFacebook || isLine;
    let appName = '';
    if (isKakaoTalk) appName = '카카오톡';
    else if (isNaver) appName = '네이버 앱';
    else if (isInstagram) appName = '인스타그램';
    else if (isFacebook) appName = '페이스북';
    else if (isLine) appName = '라인';

    return {
      ua,
      isInApp,
      isKakaoTalk,
      isNaver,
      isInstagram,
      isFacebook,
      isLine,
      isAndroid,
      isIOS,
      isSamsungBrowser,
      appName
    };
  }

  function buildExternalBrowserUrl(targetUrl, userAgent) {
    const raw = String(targetUrl || '').trim();
    if (!/^https?:\/\//i.test(raw)) return null;
    const env = detectInAppBrowser(userAgent);
    if (env.isKakaoTalk) {
      return `kakaotalk://web/openExternal?url=${encodeURIComponent(raw)}`;
    }
    if (env.isAndroid && env.isInApp) {
      try {
        const parsed = new URL(raw);
        const scheme = parsed.protocol.replace(':', '') || 'https';
        const hostPath = `${parsed.host}${parsed.pathname}${parsed.search}${parsed.hash}`;
        return `intent://${hostPath}#Intent;scheme=${scheme};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(raw)};end`;
      } catch (_) {
        return null;
      }
    }
    return null;
  }

  const api = {
    escHtml,
    annotateSentence,
    maskWordInSentence,
    renderSpellingDiff,
    renderWordDetails,
    initHoverDictionary,
    hideHoverDictionary: () => {},
    showToast,
    buildChoiceOptions,
    getSpellingHintPolicy,
    renderLetterSlots,
    downloadFile,
    detectInAppBrowser,
    buildExternalBrowserUrl
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.UI = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
