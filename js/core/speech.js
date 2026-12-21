(function (root) {
  'use strict';

  // Browser-native TTS, STT, and lightweight Web Audio SFX (zero external APIs or audio files)
  let audioCtx = null;

  function getAudioCtx() {
    if (typeof window === 'undefined') return null;
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    if (!audioCtx) {
      try {
        audioCtx = new AudioContextClass();
      } catch (e) {
        return null;
      }
    }
    if (audioCtx.state === 'suspended') {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(freq, durationSec, type, volume, delaySec) {
    const ctx = getAudioCtx();
    if (!ctx) return;
    try {
      const start = ctx.currentTime + (delaySec || 0);
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(volume || 0.08, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + durationSec);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationSec);
    } catch (e) {
      // Ignore audio errors on restricted environments
    }
  }

  const SFX = {
    correct(enabled, combo) {
      if (!enabled) return;
      const boost = Math.min(8, combo || 0) * 28;
      playTone(523.25 + boost, 0.12, 'triangle', 0.08, 0);
      playTone(659.25 + boost, 0.16, 'triangle', 0.09, 0.08);
    },
    wrong(enabled) {
      if (!enabled) return;
      playTone(230, 0.16, 'sawtooth', 0.05, 0);
      playTone(190, 0.2, 'sawtooth', 0.04, 0.1);
    },
    bossHit(enabled) {
      if (!enabled) return;
      playTone(180, 0.09, 'square', 0.08, 0);
      playTone(620, 0.14, 'triangle', 0.09, 0.05);
    },
    levelUp(enabled) {
      if (!enabled) return;
      playTone(523.25, 0.12, 'triangle', 0.09, 0);
      playTone(659.25, 0.12, 'triangle', 0.09, 0.1);
      playTone(783.99, 0.14, 'triangle', 0.1, 0.2);
      playTone(1046.5, 0.28, 'triangle', 0.1, 0.32);
    }
  };

  function isTTSSupported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  function pickEnglishVoice() {
    if (!isTTSSupported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    return (
      voices.find((v) => /en-US/i.test(v.lang) && /Google|Microsoft|Natural|Samantha|Aria|Jenny/i.test(v.name)) ||
      voices.find((v) => /^en-US$/i.test(v.lang)) ||
      voices.find((v) => /^en/i.test(v.lang)) ||
      null
    );
  }

  function speak(text, rate, onEnd) {
    if (!isTTSSupported() || !text) {
      if (typeof onEnd === 'function') onEnd(false);
      return false;
    }
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(String(text));
      utter.lang = 'en-US';
      utter.rate = typeof rate === 'number' ? rate : 0.95;
      const voice = pickEnglishVoice();
      if (voice) utter.voice = voice;
      utter.onstart = () => {
        if (root.WordRecall && root.WordRecall.app && root.WordRecall.app.studyTimer) {
          const estMs = Math.max(3000, Math.min(18000, String(text).length * 140));
          root.WordRecall.app.studyTimer.notifyAudioActivity(estMs);
        }
      };
      utter.onend = () => {
        if (typeof onEnd === 'function') onEnd(true);
      };
      utter.onerror = () => {
        if (typeof onEnd === 'function') onEnd(false);
      };
      if (root.WordRecall && root.WordRecall.app && root.WordRecall.app.studyTimer) {
        const estMs = Math.max(3000, Math.min(18000, String(text).length * 140));
        root.WordRecall.app.studyTimer.notifyAudioActivity(estMs);
      }
      window.speechSynthesis.speak(utter);
      return true;
    } catch (e) {
      if (typeof onEnd === 'function') onEnd(false);
      return false;
    }
  }

  function stopSpeaking() {
    if (isTTSSupported()) {
      try {
        window.speechSynthesis.cancel();
      } catch (e) {}
    }
  }

  function getSpeechRecognitionCtor() {
    if (typeof window === 'undefined') return null;
    return window.SpeechRecognition || window.webkitSpeechRecognition || null;
  }

  function isSTTSupported() {
    return Boolean(getSpeechRecognitionCtor());
  }

  function levenshtein(a, b) {
    const s = a.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    const t = b.toLowerCase().replace(/[^a-z0-9\s]/g, '').trim();
    if (!s) return t.length;
    if (!t) return s.length;
    const dp = Array.from({ length: s.length + 1 }, () => new Array(t.length + 1).fill(0));
    for (let i = 0; i <= s.length; i++) dp[i][0] = i;
    for (let j = 0; j <= t.length; j++) dp[0][j] = j;
    for (let i = 1; i <= s.length; i++) {
      for (let j = 1; j <= t.length; j++) {
        const cost = s[i - 1] === t[j - 1] ? 0 : 1;
        dp[i][j] = Math.min(dp[i - 1][j] + 1, dp[i][j - 1] + 1, dp[i - 1][j - 1] + cost);
      }
    }
    return dp[s.length][t.length];
  }

  function scoreSpeechSimilarity(expected, spoken) {
    const cleanExp = String(expected || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    const cleanSpk = String(spoken || '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
    if (!cleanExp || !cleanSpk) return 0;
    if (cleanSpk.includes(cleanExp)) return 100;
    const dist = levenshtein(cleanExp, cleanSpk);
    const maxLen = Math.max(cleanExp.length, cleanSpk.length);
    return Math.max(0, Math.round((1 - dist / maxLen) * 100));
  }

  function startListening({ onResult, onError, onEnd }) {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      if (typeof onError === 'function') onError('unsupported');
      return null;
    }
    try {
      const recognition = new Ctor();
      recognition.lang = 'en-US';
      recognition.interimResults = false;
      recognition.maxAlternatives = 3;
      recognition.onresult = (event) => {
        const alts = [];
        for (let i = 0; i < event.results[0].length; i++) {
          alts.push(event.results[0][i].transcript);
        }
        if (typeof onResult === 'function') onResult(alts);
      };
      recognition.onerror = (event) => {
        if (typeof onError === 'function') onError(event.error || 'error');
      };
      recognition.onend = () => {
        if (typeof onEnd === 'function') onEnd();
      };
      if (root.WordRecall && root.WordRecall.app && root.WordRecall.app.studyTimer) {
        root.WordRecall.app.studyTimer.notifyAudioActivity(10000);
      }
      recognition.start();
      return recognition;
    } catch (err) {
      if (typeof onError === 'function') onError(err.message || 'failed');
      return null;
    }
  }

  let activeDialogueRunId = 0;

  function pickVoiceForSpeaker(speakerCode) {
    if (!isTTSSupported()) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const enVoices = voices.filter((v) => /^en/i.test(v.lang));
    if (speakerCode === 'W') {
      return (
        enVoices.find((v) => /Aria|Jenny|Zira|Samantha|Google US English|Female/i.test(v.name)) ||
        pickEnglishVoice()
      );
    }
    if (speakerCode === 'M') {
      return (
        enVoices.find((v) => /Guy|David|Mark|Daniel|Alex|Male/i.test(v.name)) ||
        pickEnglishVoice()
      );
    }
    return pickEnglishVoice();
  }

  /**
   * Sequentially speak a multi-speaker dialogue or passage with distinct pitch/voice per speaker.
   * Returns a stop() function to cleanly cancel playback.
   */
  function speakDialogue(lines, rate, callbacks) {
    const cb = callbacks || {};
    if (!isTTSSupported() || !Array.isArray(lines) || lines.length === 0) {
      if (typeof cb.onEnd === 'function') cb.onEnd(false);
      return () => {};
    }
    const runId = ++activeDialogueRunId;
    try {
      window.speechSynthesis.cancel();
    } catch (e) {}

    let idx = 0;
    const playNext = () => {
      if (runId !== activeDialogueRunId) return;
      if (idx >= lines.length) {
        if (typeof cb.onEnd === 'function') cb.onEnd(true);
        return;
      }
      const line = lines[idx];
      const text = typeof line === 'string' ? line : String(line.en || '');
      const speaker = typeof line === 'object' ? (line.speaker || 'A') : 'A';
      if (!text.trim()) {
        idx += 1;
        playNext();
        return;
      }
      if (typeof cb.onLineStart === 'function') cb.onLineStart(idx, line);

      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'en-US';
      utter.rate = typeof rate === 'number' ? rate : 0.95;
      utter.pitch = speaker === 'W' ? 1.12 : (speaker === 'M' ? 0.86 : 1.0);
      const voice = pickVoiceForSpeaker(speaker);
      if (voice) utter.voice = voice;

      if (root.WordRecall && root.WordRecall.app && root.WordRecall.app.studyTimer) {
        const estMs = Math.max(4000, Math.min(24000, text.length * 145));
        root.WordRecall.app.studyTimer.notifyAudioActivity(estMs);
      }

      utter.onend = () => {
        if (runId !== activeDialogueRunId) return;
        idx += 1;
        setTimeout(playNext, 260);
      };
      utter.onerror = () => {
        if (runId !== activeDialogueRunId) return;
        if (typeof cb.onEnd === 'function') cb.onEnd(false);
      };
      window.speechSynthesis.speak(utter);
    };

    playNext();
    return () => {
      if (runId === activeDialogueRunId) {
        activeDialogueRunId += 1;
        try { window.speechSynthesis.cancel(); } catch (e) {}
      }
    };
  }

  const api = {
    SFX,
    isTTSSupported,
    speak,
    speakDialogue,
    stopSpeaking,
    isSTTSupported,
    levenshtein,
    scoreSpeechSimilarity,
    startListening
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Speech = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
