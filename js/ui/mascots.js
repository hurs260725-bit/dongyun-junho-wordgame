(function (root) {
  'use strict';

  /**
   * Custom hand-crafted SVG Mascots, Student Avatars, Boss Monsters & Celebration FX
   * Zero external images or CDN dependencies — crisp at any DPI on desktop & mobile.
   */

  const AVATAR_SVG_MAP = {
    '🦊': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#FFF3E0"/>
        <path d="M16 32 L22 10 L35 23 Z" fill="#F97316"/>
        <path d="M21 26 L24 15 L31 23 Z" fill="#FED7AA"/>
        <path d="M64 32 L58 10 L45 23 Z" fill="#F97316"/>
        <path d="M59 26 L56 15 L49 23 Z" fill="#FED7AA"/>
        <ellipse cx="40" cy="45" rx="26" ry="23" fill="#FB923C"/>
        <path d="M16 46 Q40 36 64 46 Q60 68 40 68 Q20 68 16 46 Z" fill="#FFFFFF"/>
        <circle cx="30" cy="43" r="4.2" fill="#1E1B4B"/>
        <circle cx="50" cy="43" r="4.2" fill="#1E1B4B"/>
        <circle cx="31.4" cy="41.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="51.4" cy="41.5" r="1.5" fill="#FFFFFF"/>
        <ellipse cx="23" cy="50" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.7"/>
        <ellipse cx="57" cy="50" rx="4.5" ry="2.6" fill="#FDA4AF" opacity="0.7"/>
        <ellipse cx="40" cy="50" rx="3.8" ry="2.8" fill="#1E1B4B"/>
        <path d="M35 55 Q40 59.5 45 55" stroke="#1E1B4B" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
    '🦁': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#FEF3C7"/>
        <circle cx="40" cy="42" r="29" fill="#D97706"/>
        <circle cx="22" cy="24" r="9" fill="#F59E0B"/>
        <circle cx="58" cy="24" r="9" fill="#F59E0B"/>
        <circle cx="40" cy="44" r="21" fill="#FCD34D"/>
        <ellipse cx="40" cy="51" rx="11" ry="8" fill="#FEF9C3"/>
        <circle cx="32" cy="41" r="3.8" fill="#1E1B4B"/>
        <circle cx="48" cy="41" r="3.8" fill="#1E1B4B"/>
        <circle cx="33.2" cy="39.8" r="1.3" fill="#FFFFFF"/>
        <circle cx="49.2" cy="39.8" r="1.3" fill="#FFFFFF"/>
        <polygon points="36,47 44,47 40,51" fill="#92400E"/>
        <path d="M36 54 Q40 57.5 44 54" stroke="#92400E" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
    '🐯': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#FFEDD5"/>
        <circle cx="21" cy="22" r="9" fill="#F59E0B"/>
        <circle cx="59" cy="22" r="9" fill="#F59E0B"/>
        <circle cx="40" cy="43" r="24" fill="#FB923C"/>
        <path d="M35 20 L40 28 L45 20" stroke="#7C2D12" stroke-width="3" stroke-linecap="round"/>
        <path d="M18 39 L26 41 M18 46 L25 46 M62 39 L54 41 M62 46 L55 46" stroke="#7C2D12" stroke-width="2.6" stroke-linecap="round"/>
        <ellipse cx="40" cy="51" rx="13" ry="10" fill="#FFFBEB"/>
        <circle cx="31" cy="41" r="3.8" fill="#1E1B4B"/>
        <circle cx="49" cy="41" r="3.8" fill="#1E1B4B"/>
        <circle cx="32.2" cy="39.8" r="1.4" fill="#FFFFFF"/>
        <circle cx="50.2" cy="39.8" r="1.4" fill="#FFFFFF"/>
        <ellipse cx="40" cy="48" rx="3.5" ry="2.5" fill="#1E1B4B"/>
        <path d="M35 53 Q40 57 45 53" stroke="#1E1B4B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
    '🐼': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#ECFDF5"/>
        <circle cx="21" cy="22" r="9.5" fill="#1E293B"/>
        <circle cx="59" cy="22" r="9.5" fill="#1E293B"/>
        <circle cx="40" cy="44" r="24" fill="#FFFFFF" stroke="#E2E8F0" stroke-width="2"/>
        <ellipse cx="29" cy="43" rx="7" ry="8.5" transform="rotate(-14 29 43)" fill="#1E293B"/>
        <ellipse cx="51" cy="43" rx="7" ry="8.5" transform="rotate(14 51 43)" fill="#1E293B"/>
        <circle cx="30" cy="42" r="2.6" fill="#FFFFFF"/>
        <circle cx="50" cy="42" r="2.6" fill="#FFFFFF"/>
        <ellipse cx="22" cy="52" rx="4" ry="2.4" fill="#FDA4AF" opacity="0.75"/>
        <ellipse cx="58" cy="52" rx="4" ry="2.4" fill="#FDA4AF" opacity="0.75"/>
        <ellipse cx="40" cy="49" rx="3.8" ry="2.6" fill="#1E293B"/>
        <path d="M35 54 Q40 58 45 54" stroke="#1E293B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
    '🚀': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#EDE9FE"/>
        <path d="M40 12 C52 22 55 38 52 54 L28 54 C25 38 28 22 40 12 Z" fill="#6366F1"/>
        <path d="M40 12 C46 18 49 24 50 28 L30 28 C31 24 34 18 40 12 Z" fill="#A5B4FC"/>
        <circle cx="40" cy="37" r="8" fill="#E0F2FE" stroke="#FFFFFF" stroke-width="2.5"/>
        <path d="M28 45 L17 56 L27 56 Z" fill="#F43F5E"/>
        <path d="M52 45 L63 56 L53 56 Z" fill="#F43F5E"/>
        <path d="M34 54 L40 68 L46 54 Z" fill="#F59E0B"/>
        <path d="M37 54 L40 63 L43 54 Z" fill="#FEF08A"/>
      </svg>`,
    '⚡': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#DBEAFE"/>
        <circle cx="40" cy="42" r="24" fill="#FACC15"/>
        <path d="M21 24 L29 14 L34 26 Z" fill="#EAB308"/>
        <path d="M59 24 L51 14 L46 26 Z" fill="#EAB308"/>
        <circle cx="31" cy="41" r="4" fill="#1E1B4B"/>
        <circle cx="49" cy="41" r="4" fill="#1E1B4B"/>
        <circle cx="32.2" cy="39.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="50.2" cy="39.5" r="1.5" fill="#FFFFFF"/>
        <circle cx="24" cy="48" r="4.5" fill="#FB7185" opacity="0.8"/>
        <circle cx="56" cy="48" r="4.5" fill="#FB7185" opacity="0.8"/>
        <path d="M35 49 Q40 54 45 49" stroke="#1E1B4B" stroke-width="2.4" stroke-linecap="round"/>
      </svg>`,
    '🎯': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#FCE7F3"/>
        <path d="M26 26 C26 12 34 10 35 24 Z" fill="#F472B6"/>
        <path d="M54 26 C54 12 46 10 45 24 Z" fill="#F472B6"/>
        <circle cx="40" cy="45" r="22" fill="#FFFFFF" stroke="#F9A8D4" stroke-width="2.5"/>
        <circle cx="32" cy="43" r="3.6" fill="#1E1B4B"/>
        <circle cx="48" cy="43" r="3.6" fill="#1E1B4B"/>
        <circle cx="33.2" cy="41.8" r="1.3" fill="#FFFFFF"/>
        <circle cx="49.2" cy="41.8" r="1.3" fill="#FFFFFF"/>
        <ellipse cx="40" cy="48" rx="3" ry="2" fill="#F472B6"/>
        <path d="M36 52 Q40 56 44 52" stroke="#1E1B4B" stroke-width="2.2" stroke-linecap="round"/>
      </svg>`,
    '🦉': (size) => `
      <svg class="mascot-svg" width="${size}" height="${size}" viewBox="0 0 80 80" fill="none" aria-hidden="true">
        <circle cx="40" cy="40" r="38" fill="#E0E7FF"/>
        <ellipse cx="40" cy="45" rx="24" ry="23" fill="#6366F1"/>
        <ellipse cx="40" cy="54" rx="14" ry="12" fill="#E0E7FF"/>
        <circle cx="30" cy="39" r="9.5" fill="#FFFFFF"/>
        <circle cx="50" cy="39" r="9.5" fill="#FFFFFF"/>
        <circle cx="31" cy="39" r="4.5" fill="#1E1B4B"/>
        <circle cx="49" cy="39" r="4.5" fill="#1E1B4B"/>
        <circle cx="32.4" cy="37.4" r="1.6" fill="#FFFFFF"/>
        <circle cx="50.4" cy="37.4" r="1.6" fill="#FFFFFF"/>
        <polygon points="36,45 44,45 40,51" fill="#F59E0B"/>
      </svg>`
  };

  function renderAvatarSvg(emoji, size) {
    const s = size || 40;
    const fn = AVATAR_SVG_MAP[emoji] || AVATAR_SVG_MAP['🦊'];
    return fn(s);
  }

  /**
   * Main Hero Coach Character ("Recall Fox" with headset & mood expressions)
   * mood: 'happy' | 'excited' | 'sleepy' | 'cheer'
   */
  function renderCoachMascot(mood, size) {
    const s = size || 98;
    const isExcited = mood === 'excited' || mood === 'cheer';
    const isSleepy = mood === 'sleepy';
    return `
      <svg class="coach-svg mood-${mood || 'happy'}" width="${s}" height="${s}" viewBox="0 0 120 120" fill="none" aria-hidden="true">
        <!-- Soft aura -->
        <circle cx="60" cy="62" r="52" fill="url(#coachBg)" />
        <defs>
          <linearGradient id="coachBg" x1="12" y1="10" x2="108" y2="112" gradientUnits="userSpaceOnUse">
            <stop stop-color="#DBEAFE"/>
            <stop offset="1" stop-color="#EDE9FE"/>
          </linearGradient>
        </defs>
        <!-- Headset band -->
        <path d="M22 56 C22 28 98 28 98 56" stroke="#3B82F6" stroke-width="7" stroke-linecap="round"/>
        <!-- Fox ears -->
        <path d="M28 48 L34 18 L52 36 Z" fill="#F97316"/>
        <path d="M34 40 L37 25 L47 36 Z" fill="#FED7AA"/>
        <path d="M92 48 L86 18 L68 36 Z" fill="#F97316"/>
        <path d="M86 40 L83 25 L73 36 Z" fill="#FED7AA"/>
        <!-- Head -->
        <ellipse cx="60" cy="65" rx="34" ry="30" fill="#FB923C"/>
        <path d="M28 67 Q60 52 92 67 Q87 95 60 95 Q33 95 28 67 Z" fill="#FFFFFF"/>
        <!-- Headset earcups -->
        <rect x="18" y="54" width="11" height="22" rx="5.5" fill="#1D4ED8"/>
        <rect x="91" y="54" width="11" height="22" rx="5.5" fill="#1D4ED8"/>
        <rect x="21" y="59" width="4" height="12" rx="2" fill="#60A5FA"/>
        <rect x="95" y="59" width="4" height="12" rx="2" fill="#60A5FA"/>
        <!-- Eyes -->
        ${isSleepy ? `
          <path d="M40 62 Q46 67 52 62" stroke="#1E1B4B" stroke-width="3.2" stroke-linecap="round"/>
          <path d="M68 62 Q74 67 80 62" stroke="#1E1B4B" stroke-width="3.2" stroke-linecap="round"/>
        ` : (isExcited ? `
          <path d="M41 64 L46 57 L51 64" stroke="#1E1B4B" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
          <path d="M69 64 L74 57 L79 64" stroke="#1E1B4B" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/>
        ` : `
          <circle cx="46" cy="62" r="5.5" fill="#1E1B4B"/>
          <circle cx="74" cy="62" r="5.5" fill="#1E1B4B"/>
          <circle cx="48" cy="60" r="2" fill="#FFFFFF"/>
          <circle cx="76" cy="60" r="2" fill="#FFFFFF"/>
        `)}
        <!-- Cheeks -->
        <ellipse cx="36" cy="72" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.75"/>
        <ellipse cx="84" cy="72" rx="6" ry="3.4" fill="#FDA4AF" opacity="0.75"/>
        <!-- Nose & Smile -->
        <ellipse cx="60" cy="71" rx="4.5" ry="3.3" fill="#1E1B4B"/>
        <path d="M52 78 Q60 85 68 78" stroke="#1E1B4B" stroke-width="3" stroke-linecap="round"/>
        <!-- Sparkles -->
        <path d="M102 22 L105 28 L111 31 L105 34 L102 40 L99 34 L93 31 L99 28 Z" fill="#F59E0B"/>
        <circle cx="17" cy="28" r="3.5" fill="#60A5FA"/>
      </svg>
    `;
  }

  /**
   * Cute-but-fierce Boss Monster SVG for Daily Boss & Weekly Boss Arena
   */
  function renderBossSvg(isWeekly, hitShake) {
    const cls = `boss-monster-svg ${hitShake ? 'boss-hit' : ''}`;
    if (isWeekly) {
      return `
        <svg class="${cls}" width="76" height="76" viewBox="0 0 90 90" fill="none" aria-hidden="true">
          <path d="M26 24 L33 10 L45 20 L57 10 L64 24 Z" fill="#FACC15" stroke="#D97706" stroke-width="2"/>
          <path d="M20 52 C20 30 30 22 45 22 C60 22 70 30 70 52 L70 76 L60 69 L52 76 L45 69 L38 76 L30 69 L20 76 Z" fill="#7C3AED"/>
          <path d="M28 45 L40 50 L28 53 Z" fill="#FEF08A"/>
          <path d="M62 45 L50 50 L62 53 Z" fill="#FEF08A"/>
          <path d="M35 61 Q45 55 55 61" stroke="#FDE047" stroke-width="3" stroke-linecap="round"/>
          <circle cx="45" cy="17" r="3" fill="#EF4444"/>
        </svg>
      `;
    }
    return `
      <svg class="${cls}" width="72" height="72" viewBox="0 0 90 90" fill="none" aria-hidden="true">
        <path d="M22 30 L30 14 L38 28 Z" fill="#F43F5E"/>
        <path d="M68 30 L60 14 L52 28 Z" fill="#F43F5E"/>
        <path d="M16 58 C16 34 28 24 45 24 C62 24 74 34 74 58 C74 72 64 78 45 78 C26 78 16 72 16 58 Z" fill="#E11D48"/>
        <ellipse cx="35" cy="48" rx="6" ry="7" fill="#FFFFFF"/>
        <ellipse cx="55" cy="48" rx="6" ry="7" fill="#FFFFFF"/>
        <circle cx="36" cy="49" r="3.2" fill="#0F172A"/>
        <circle cx="54" cy="49" r="3.2" fill="#0F172A"/>
        <path d="M28 40 L40 44 M62 40 L50 44" stroke="#881337" stroke-width="3.2" stroke-linecap="round"/>
        <path d="M35 63 L40 59 L45 63 L50 59 L55 63" stroke="#FFFFFF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>
    `;
  }

  /**
   * Lightweight CSS confetti burst on correct milestones / level-up / course completion
   */
  function burstConfetti(count) {
    if (typeof document === 'undefined') return;
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const n = Math.min(28, count || 16);
    const colors = ['#3B82F6', '#F59E0B', '#10B981', '#EC4899', '#8B5CF6', '#F97316'];
    const wrap = document.createElement('div');
    wrap.className = 'confetti-layer';
    for (let i = 0; i < n; i++) {
      const piece = document.createElement('span');
      piece.className = 'confetti-piece';
      const left = 18 + Math.random() * 64;
      const dx = (Math.random() - 0.5) * 180;
      const rot = Math.floor(Math.random() * 360);
      const delay = Math.random() * 0.14;
      piece.style.left = `${left}%`;
      piece.style.background = colors[i % colors.length];
      piece.style.setProperty('--dx', `${dx}px`);
      piece.style.setProperty('--rot', `${rot}deg`);
      piece.style.animationDelay = `${delay}s`;
      wrap.appendChild(piece);
    }
    document.body.appendChild(wrap);
    setTimeout(() => wrap.remove(), 1100);
  }

  const api = {
    renderAvatarSvg,
    renderCoachMascot,
    renderBossSvg,
    burstConfetti
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Mascots = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
