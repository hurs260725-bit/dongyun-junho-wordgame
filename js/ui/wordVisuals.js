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

  /**
   * 16 Bespoke Vector SVG Illustration Scenes (Zero-API, 100% Offline, Crisp Retina Artwork)
   * Each scene produces a rich layered editorial illustration matching the word's imagery.
   */
  const SCENES = {
    shield: {
      bg1: '#DBEAFE', bg2: '#EFF6FF', accent: '#2563EB', ink: '#1E3A8A', cx: 140, cy: 66,
      renderSvg: () => `
        <rect x="0" y="96" width="280" height="34" fill="#BFDBFE" opacity="0.55"/>
        <circle cx="48" cy="34" r="22" fill="#93C5FD" opacity="0.35"/>
        <circle cx="238" cy="40" r="28" fill="#60A5FA" opacity="0.22"/>
        <rect x="44" y="54" width="22" height="50" rx="4" fill="#93C5FD"/>
        <rect x="38" y="48" width="34" height="8" rx="3" fill="#3B82F6"/>
        <rect x="214" y="54" width="22" height="50" rx="4" fill="#93C5FD"/>
        <rect x="208" y="48" width="34" height="8" rx="3" fill="#3B82F6"/>
        <path d="M140 20 L182 36 V66 C182 90 163 106 140 114 C117 106 98 90 98 66 V36 Z" fill="#FFFFFF" stroke="#2563EB" stroke-width="3.5"/>
        <path d="M140 28 L174 41 V65 C174 84 159 98 140 105 C121 98 106 84 106 65 V41 Z" fill="#DBEAFE"/>
      `
    },
    growth: {
      bg1: '#D1FAE5', bg2: '#ECFDF5', accent: '#059669', ink: '#065F46', cx: 192, cy: 74,
      renderSvg: () => `
        <circle cx="232" cy="30" r="18" fill="#FDE68A"/>
        <path d="M0 108 Q70 92 140 102 T280 96 V130 H0 Z" fill="#A7F3D0" opacity="0.6"/>
        <rect x="44" y="84" width="22" height="28" rx="5" fill="#6EE7B7"/>
        <rect x="76" y="68" width="22" height="44" rx="5" fill="#34D399"/>
        <rect x="108" y="50" width="22" height="62" rx="5" fill="#10B981"/>
        <path d="M40 78 L90 54 L144 38 L206 24" fill="none" stroke="#047857" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <polygon points="214,22 198,17 203,33" fill="#047857"/>
        <circle cx="192" cy="74" r="30" fill="#FFFFFF" stroke="#10B981" stroke-width="3"/>
      `
    },
    decline: {
      bg1: '#FEE2E2', bg2: '#FFF1F2', accent: '#DC2626', ink: '#991B1B', cx: 206, cy: 54,
      renderSvg: () => `
        <path d="M0 106 Q90 96 180 110 T280 104 V130 H0 Z" fill="#FECACA" opacity="0.6"/>
        <rect x="44" y="34" width="22" height="72" rx="5" fill="#FCA5A5"/>
        <rect x="76" y="54" width="22" height="52" rx="5" fill="#F87171"/>
        <rect x="108" y="76" width="22" height="30" rx="5" fill="#EF4444"/>
        <path d="M42 28 L94 48 L142 74 L196 96" fill="none" stroke="#B91C1C" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>
        <polygon points="204,100 197,86 187,98" fill="#B91C1C"/>
        <circle cx="206" cy="54" r="30" fill="#FFFFFF" stroke="#EF4444" stroke-width="3"/>
      `
    },
    bridge: {
      bg1: '#E0E7FF', bg2: '#EEF2FF', accent: '#4F46E5', ink: '#312E81', cx: 140, cy: 56,
      renderSvg: () => `
        <path d="M0 98 Q70 88 140 98 T280 98 V130 H0 Z" fill="#93C5FD" opacity="0.55"/>
        <path d="M24 94 Q140 24 256 94" fill="none" stroke="#4F46E5" stroke-width="4"/>
        <line x1="20" y1="88" x2="260" y2="88" stroke="#312E81" stroke-width="5" stroke-linecap="round"/>
        <line x1="76" y1="62" x2="76" y2="88" stroke="#6366F1" stroke-width="3"/>
        <line x1="204" y1="62" x2="204" y2="88" stroke="#6366F1" stroke-width="3"/>
        <circle cx="52" cy="54" r="16" fill="#C7D2FE" stroke="#4F46E5" stroke-width="2.5"/>
        <circle cx="228" cy="54" r="16" fill="#C7D2FE" stroke="#4F46E5" stroke-width="2.5"/>
        <circle cx="140" cy="56" r="28" fill="#FFFFFF" stroke="#4F46E5" stroke-width="3"/>
      `
    },
    scale: {
      bg1: '#FEF3C7', bg2: '#FFFBEB', accent: '#D97706', ink: '#78350F', cx: 140, cy: 52,
      renderSvg: () => `
        <rect x="134" y="34" width="12" height="72" rx="4" fill="#B45309"/>
        <rect x="96" y="102" width="88" height="12" rx="6" fill="#92400E"/>
        <line x1="62" y1="48" x2="218" y2="48" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>
        <path d="M62 48 L44 80 H80 Z" fill="#FDE68A" stroke="#D97706" stroke-width="2.5"/>
        <path d="M218 48 L200 80 H236 Z" fill="#FDE68A" stroke="#D97706" stroke-width="2.5"/>
        <circle cx="140" cy="52" r="28" fill="#FFFFFF" stroke="#D97706" stroke-width="3"/>
      `
    },
    lab: {
      bg1: '#CFFAFE', bg2: '#ECFEFF', accent: '#0891B2', ink: '#164E63', cx: 144, cy: 60,
      renderSvg: () => `
        <circle cx="54" cy="40" r="20" fill="#A5F3FC" opacity="0.6"/>
        <circle cx="232" cy="86" r="24" fill="#67E8F9" opacity="0.4"/>
        <path d="M64 36 V62 L44 102 C41 108 45 114 52 114 H92 C99 114 103 108 100 102 L80 62 V36 Z" fill="#FFFFFF" stroke="#0891B2" stroke-width="3"/>
        <path d="M51 92 H93 L98 104 C99 107 96 110 92 110 H52 C48 110 45 107 46 104 Z" fill="#22D3EE" opacity="0.7"/>
        <circle cx="206" cy="56" r="26" fill="#FFFFFF" stroke="#0891B2" stroke-width="3.5"/>
        <line x1="224" y1="74" x2="246" y2="98" stroke="#155E75" stroke-width="7" stroke-linecap="round"/>
        <circle cx="144" cy="60" r="28" fill="#FFFFFF" stroke="#0891B2" stroke-width="3"/>
      `
    },
    spark: {
      bg1: '#FEF9C3', bg2: '#FEFCE8', accent: '#CA8A04', ink: '#713F12',
      renderSvg: () => `
        <line x1="140" y1="8" x2="140" y2="22" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
        <line x1="88" y1="24" x2="98" y2="34" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
        <line x1="192" y1="24" x2="182" y2="34" stroke="#F59E0B" stroke-width="4" stroke-linecap="round"/>
        <line x1="68" y1="62" x2="84" y2="62" stroke="#FBBF24" stroke-width="4" stroke-linecap="round"/>
        <line x1="212" y1="62" x2="196" y2="62" stroke="#FBBF24" stroke-width="4" stroke-linecap="round"/>
        <circle cx="56" cy="96" r="14" fill="#FDE68A" opacity="0.7"/>
        <circle cx="228" cy="92" r="18" fill="#FDE68A" opacity="0.65"/>
        <circle cx="140" cy="62" r="32" fill="#FFFFFF" stroke="#EAB308" stroke-width="3.5"/>
        <rect x="124" y="96" width="32" height="12" rx="5" fill="#D97706"/>
      `
    },
    compass: {
      bg1: '#E0F2FE', bg2: '#F0F9FF', accent: '#0284C7', ink: '#0C4A6E',
      renderSvg: () => `
        <path d="M0 98 L68 56 L128 92 L192 48 L280 98 V130 H0 Z" fill="#BAE6FD" opacity="0.65"/>
        <circle cx="140" cy="62" r="36" fill="#FFFFFF" stroke="#0284C7" stroke-width="3.5"/>
        <polygon points="140,30 148,56 140,62 132,56" fill="#EF4444" opacity="0.45"/>
        <polygon points="140,94 148,68 140,62 132,68" fill="#38BDF8" opacity="0.45"/>
        <circle cx="140" cy="62" r="24" fill="#F0F9FF" stroke="#7DD3FC" stroke-width="2"/>
      `
    },
    puzzle: {
      bg1: '#F3E8FF', bg2: '#FAF5FF', accent: '#7C3AED', ink: '#4C1D95',
      renderSvg: () => `
        <rect x="44" y="34" width="48" height="48" rx="10" fill="#DDD6FE" stroke="#8B5CF6" stroke-width="2.5"/>
        <circle cx="92" cy="58" r="10" fill="#DDD6FE"/>
        <rect x="188" y="42" width="48" height="48" rx="10" fill="#C4B5FD" stroke="#7C3AED" stroke-width="2.5"/>
        <circle cx="188" cy="66" r="10" fill="#C4B5FD"/>
        <circle cx="140" cy="62" r="30" fill="#FFFFFF" stroke="#7C3AED" stroke-width="3.5"/>
      `
    },
    barrier: {
      bg1: '#FFEDD5', bg2: '#FFF7ED', accent: '#EA580C', ink: '#7C2D12', cx: 140, cy: 58,
      renderSvg: () => `
        <rect x="34" y="74" width="212" height="22" rx="6" fill="#FDBA74" stroke="#EA580C" stroke-width="2.5"/>
        <line x1="60" y1="74" x2="48" y2="96" stroke="#EA580C" stroke-width="6"/>
        <line x1="94" y1="74" x2="82" y2="96" stroke="#EA580C" stroke-width="6"/>
        <line x1="196" y1="74" x2="184" y2="96" stroke="#EA580C" stroke-width="6"/>
        <line x1="230" y1="74" x2="218" y2="96" stroke="#EA580C" stroke-width="6"/>
        <rect x="54" y="96" width="14" height="24" rx="3" fill="#9A3412"/>
        <rect x="212" y="96" width="14" height="24" rx="3" fill="#9A3412"/>
        <circle cx="140" cy="58" r="30" fill="#FFFFFF" stroke="#EA580C" stroke-width="3.5"/>
      `
    },
    fog: {
      bg1: '#E2E8F0', bg2: '#F8FAFC', accent: '#475569', ink: '#1E293B',
      renderSvg: () => `
        <ellipse cx="78" cy="84" rx="52" ry="22" fill="#CBD5E1" opacity="0.8"/>
        <ellipse cx="198" cy="88" rx="58" ry="24" fill="#CBD5E1" opacity="0.75"/>
        <ellipse cx="140" cy="40" rx="46" ry="18" fill="#E2E8F0"/>
        <path d="M24 106 Q90 94 140 104 T256 102" fill="none" stroke="#94A3B8" stroke-width="4" stroke-dasharray="10 8" stroke-linecap="round"/>
        <circle cx="140" cy="62" r="30" fill="#FFFFFF" stroke="#475569" stroke-width="3"/>
      `
    },
    office: {
      bg1: '#CCFBF1', bg2: '#F0FDFA', accent: '#0F766E', ink: '#134E4A', cx: 140, cy: 64,
      renderSvg: () => `
        <rect x="38" y="30" width="66" height="80" rx="8" fill="#FFFFFF" stroke="#14B8A6" stroke-width="2.5"/>
        <line x1="50" y1="48" x2="92" y2="48" stroke="#5EEAD4" stroke-width="4" stroke-linecap="round"/>
        <line x1="50" y1="62" x2="86" y2="62" stroke="#99F6E4" stroke-width="4" stroke-linecap="round"/>
        <line x1="50" y1="76" x2="92" y2="76" stroke="#99F6E4" stroke-width="4" stroke-linecap="round"/>
        <rect x="182" y="42" width="62" height="54" rx="8" fill="#99F6E4" stroke="#0F766E" stroke-width="2.5"/>
        <rect x="200" y="34" width="26" height="10" rx="4" fill="#0F766E"/>
        <circle cx="140" cy="64" r="30" fill="#FFFFFF" stroke="#0F766E" stroke-width="3.5"/>
      `
    },
    finance: {
      bg1: '#FEF3C7', bg2: '#FFFBEB', accent: '#B45309', ink: '#78350F', cx: 140, cy: 60,
      renderSvg: () => `
        <ellipse cx="66" cy="94" rx="28" ry="10" fill="#F59E0B"/>
        <ellipse cx="66" cy="82" rx="28" ry="10" fill="#FBBF24"/>
        <ellipse cx="66" cy="70" rx="28" ry="10" fill="#FDE68A" stroke="#D97706" stroke-width="2"/>
        <circle cx="218" cy="74" r="28" fill="#FDE68A" stroke="#D97706" stroke-width="2.5"/>
        <path d="M218 74 L218 46 A28 28 0 0 1 246 74 Z" fill="#F59E0B"/>
        <circle cx="140" cy="60" r="30" fill="#FFFFFF" stroke="#D97706" stroke-width="3.5"/>
      `
    },
    chat: {
      bg1: '#FCE7F3', bg2: '#FDF2F8', accent: '#DB2777', ink: '#831843',
      renderSvg: () => `
        <rect x="30" y="28" width="84" height="44" rx="14" fill="#FBCFE8" stroke="#EC4899" stroke-width="2.5"/>
        <polygon points="50,72 64,72 46,86" fill="#FBCFE8"/>
        <rect x="166" y="48" width="84" height="44" rx="14" fill="#F9A8D4" stroke="#DB2777" stroke-width="2.5"/>
        <polygon points="216,92 230,92 234,106" fill="#F9A8D4"/>
        <circle cx="140" cy="62" r="30" fill="#FFFFFF" stroke="#DB2777" stroke-width="3.5"/>
      `
    },
    heart: {
      bg1: '#FFE4E6', bg2: '#FFF1F2', accent: '#E11D48', ink: '#881337',
      renderSvg: () => `
        <circle cx="52" cy="44" r="20" fill="#FDA4AF" opacity="0.45"/>
        <circle cx="232" cy="48" r="24" fill="#FECDD3" opacity="0.7"/>
        <path d="M0 104 Q70 90 140 102 T280 98 V130 H0 Z" fill="#FECDD3" opacity="0.6"/>
        <circle cx="140" cy="62" r="32" fill="#FFFFFF" stroke="#E11D48" stroke-width="3.5"/>
      `
    },
    trophy: {
      bg1: '#DBEAFE', bg2: '#EFF6FF', accent: '#1D4ED8', ink: '#1E3A8A',
      renderSvg: () => `
        <polygon points="140,14 156,48 194,54 166,78 174,114 140,96 106,114 114,78 86,54 124,48" fill="#BFDBFE" opacity="0.5"/>
        <circle cx="54" cy="40" r="10" fill="#FDE047"/>
        <circle cx="228" cy="36" r="12" fill="#FDE047"/>
        <circle cx="212" cy="96" r="8" fill="#93C5FD"/>
        <circle cx="68" cy="96" r="8" fill="#93C5FD"/>
        <circle cx="140" cy="62" r="32" fill="#FFFFFF" stroke="#1D4ED8" stroke-width="3.5"/>
      `
    }
  };

  /**
   * Bespoke Visual Mapping for ALL 132 Built-in Words (72 CSAT + 30 TOEIC + 30 Conv)
   */
  const WORD_VISUAL_MAP = {
    // === CSAT (72) ===
    'inevitable': { scene: 'compass', icon: '🌊', tag: '피할 수 없는 흐름', caption: '밀려오는 큰 파도처럼 막거나 피할 수 없이 반드시 일어나는 상황' },
    'substantial': { scene: 'finance', icon: '🧱', tag: '묵직하고 상당한 양', caption: '속이 꽉 차고 묵직하게 쌓여 실질적으로 상당한 크기와 가치' },
    'sustain': { scene: 'shield', icon: '🏛️', tag: '아래에서 단단히 지탱', caption: '기둥이 지붕을 떠받치듯 흔들리지 않게 계속 유지하고 지탱하는 모습' },
    'allocate': { scene: 'finance', icon: '🍰', tag: '몫을 나누어 배분', caption: '예산·시간을 여러 칸에 목적별로 똑똑하게 나누어 할당하는 모습' },
    'ambiguous': { scene: 'fog', icon: '🔀', tag: '두 갈래의 모호한 길', caption: '안개 속 갈림길처럼 어느 쪽인지 뜻이 둘로 해석되어 모호한 상태' },
    'anticipate': { scene: 'compass', icon: '🔭', tag: '앞을 미리 내다봄', caption: '망원경으로 멀리 보며 다가올 일을 앞서 예상하고 기대하는 모습' },
    'arbitrary': { scene: 'scale', icon: '🎲', tag: '기준 없는 주사위', caption: '공정한 기준 대신 주사위를 던지듯 제멋대로 임의로 결정하는 모습' },
    'attribute': { scene: 'bridge', icon: '👉', tag: '원인을 가리켜 돌림', caption: '결과의 화살표를 특정 원인 쪽으로 가리키며 ~덕분/탓으로 돌리는 모습' },
    'coherent': { scene: 'puzzle', icon: '🔗', tag: '논리적 연결 고리', caption: '생각과 문장이 사슬처럼 틈 없이 매끄럽게 이어져 일관된 모습' },
    'compel': { scene: 'barrier', icon: '💨', tag: '강하게 밀어붙임', caption: '거센 바람이 등을 떠밀듯 어쩔 수 없이 ~하게 강요하는 힘' },
    'compensate': { scene: 'scale', icon: '⚖️', tag: '기운 저울을 채워 보상', caption: '손해로 기울어진 저울 반대편에 보상을 올려 균형을 맞추는 모습' },
    'comprehend': { scene: 'spark', icon: '🧠', tag: '머릿속에 완전히 잡음', caption: '복잡한 내용의 핵심을 한 손에 꽉 쥐듯 깊이 이해하고 파악한 순간' },
    'conceive': { scene: 'spark', icon: '💡', tag: '새 아이디어를 품음', caption: '머릿속에 번뜩이는 새로운 계획과 상상을 처음으로 떠올리는 모습' },
    'constrain': { scene: 'barrier', icon: '⛓️', tag: '움직임을 묶어 제약', caption: '울타리와 사슬처럼 자유로운 행동이나 예산을 좁게 제약하는 모습' },
    'contradict': { scene: 'chat', icon: '⚡', tag: '정반대로 맞부딪힘', caption: '두 주장이 서로 정반대 방향을 가리키며 모순되고 반박하는 장면' },
    'conventional': { scene: 'shield', icon: '🏯', tag: '오래 이어진 전통', caption: '예전부터 내려온 익숙한 관습과 전통적인 방식을 그대로 따르는 모습' },
    'correlate': { scene: 'bridge', icon: '📊', tag: '함께 움직이는 두 그래프', caption: '두 요인이 다리로 연결된 듯 한쪽이 변하면 다른 쪽도 함께 변하는 관계' },
    'credible': { scene: 'shield', icon: '✅', tag: '믿을 수 있는 인증', caption: '확실한 증거 도장이 찍혀 누구나 안심하고 신뢰할 수 있는 상태' },
    'crucial': { scene: 'trophy', icon: '🔑', tag: '승부를 가르는 열쇠', caption: '성공과 실패의 교차로에서 문을 여는 결정적이고 핵심적인 열쇠' },
    'deduce': { scene: 'lab', icon: '🕵️', tag: '단서에서 결론 추론', caption: '돋보기로 단서를 모아 논리적으로 숨겨진 결론을 이끌어 내는 탐정' },
    'deficient': { scene: 'decline', icon: '🪫', tag: '배터리·영양 부족', caption: '필요한 기준치에 못 미쳐 에너지가 바닥난 결핍 상태' },
    'deliberate': { scene: 'scale', icon: '🎯', tag: '신중히 저울질한 의도', caption: '우연이 아니라 저울로 꼼꼼히 따져 보고 의도적으로 선택한 행동' },
    'depict': { scene: 'heart', icon: '🎨', tag: '생생하게 그려 묘사', caption: '화가가 붓으로 장면을 선명하게 그려내듯 말과 글로 묘사하는 모습' },
    'derive': { scene: 'compass', icon: '🏞️', tag: '강물에서 흘러 유래', caption: '큰 강물(어원·근원)에서 작은 물줄기를 끌어내어 유래하고 얻는 모습' },
    'deteriorate': { scene: 'decline', icon: '📉', tag: '점점 나빠지고 악화', caption: '건강이나 상태가 시간이 갈수록 아래로 꺾이며 악화되는 모습' },
    'diminish': { scene: 'decline', icon: '🔉', tag: '크기·힘이 줄어듦', caption: '소리 볼륨이나 빛이 점점 작아지고 약해져 줄어드는 모습' },
    'discern': { scene: 'lab', icon: '👁️', tag: '미세한 차이를 식별', caption: '비슷해 보이는 것들 사이에서 진실과 미세한 차이를 또렷이 구별해 냄' },
    'dispose': { scene: 'office', icon: '🗑️', tag: '정리해 배치·처분', caption: '필요한 것은 제자리에 배치하고, 불필요한 것은 깔끔히 처분하는 모습' },
    'distort': { scene: 'fog', icon: '🪞', tag: '거울처럼 비틀어 왜곡', caption: '볼록거울에 비친 얼굴처럼 원래 사실이 비틀리고 왜곡된 모습' },
    'diverse': { scene: 'bridge', icon: '🌈', tag: '다채롭고 서로 다름', caption: '무지개 색깔처럼 서로 다른 문화·재능·의견이 풍성하게 모인 모습' },
    'elaborate': { scene: 'puzzle', icon: '🔬', tag: '정교하고 상세히 설명', caption: '시계 톱니바퀴처럼 아주 정교하게 세부 사항까지 자세히 풀어 설명함' },
    'eliminate': { scene: 'barrier', icon: '🧹', tag: '문 밖으로 완전히 제거', caption: '불필요한 요소나 위험을 깨끗이 쓸어내어 아예 없애 버리는 모습' },
    'emerge': { scene: 'growth', icon: '🌅', tag: '수면 위로 불쑥 나타남', caption: '바다 위로 해가 떠오르듯 숨겨졌던 사실이나 인물이 새롭게 부상함' },
    'empirical': { scene: 'lab', icon: '🧪', tag: '실험과 관찰로 증명', caption: '머릿속 추측이 아니라 직접 실험하고 데이터를 측정해 확인한 경험적 근거' },
    'enhance': { scene: 'growth', icon: '✨', tag: '품질·능력을 한 단계 업', caption: '보석을 갈고닦아 빛을 더하듯 성능과 가치를 눈에 띄게 향상시키는 모습' },
    'equivalent': { scene: 'scale', icon: '🟰', tag: '가치가 똑같이 맞먹음', caption: '모양은 달라도 양쪽 저울 눈금이 정확히 수평을 이루는 동등한 가치' },
    'evoke': { scene: 'heart', icon: '🎵', tag: '기억과 감정을 깨움', caption: '익숙한 노래나 향기가 옛 추억과 따뜻한 감정을 마음속에 불러일으킴' },
    'explicit': { scene: 'spark', icon: '📢', tag: '숨김없이 분명히 명시', caption: '종이를 활짝 펼쳐 보여주듯 애매함 없이 명확하고 직접적으로 표현함' },
    'exploit': { scene: 'finance', icon: '⛏️', tag: '자원을 캐내어 이용·착취', caption: '기회나 자원을 최대한 끌어내어 활용하거나 지나치게 이용하는 모습' },
    'feasible': { scene: 'trophy', icon: '🛠️', tag: '실제로 해낼 수 있음', caption: '공상이 아니라 지금 가진 도구와 시간으로 충분히 실현 가능한 계획' },
    'fluctuate': { scene: 'compass', icon: '📈', tag: '파도처럼 오르내림', caption: '주가나 기온이 파도처럼 올라갔다 내려갔다 끊임없이 변동하는 모습' },
    'foster': { scene: 'growth', icon: '🌱', tag: '새싹을 정성껏 육성', caption: '화분의 새싹에 물을 주며 재능·협력·성장을 따뜻하게 키워내는 모습' },
    'fundamental': { scene: 'shield', icon: '🏗️', tag: '건물을 받치는 토대', caption: '높은 건물이 무너지지 않게 땅속 깊숙이 다진 가장 근본적인 기초' },
    'hypothesis': { scene: 'lab', icon: '❓', tag: '실험 전 세운 가설', caption: '연구를 시작하기 전 “이렇지 않을까?” 하고 임시로 세운 과학적 추정' },
    'implement': { scene: 'office', icon: '⚙️', tag: '계획을 현장에 실행', caption: '종이 위 계획표를 실제 도구와 톱니바퀴를 돌려 행동으로 시행하는 모습' },
    'implicit': { scene: 'fog', icon: '🤫', tag: '말 속에 은근히 내포', caption: '겉으로 직접 말하진 않았지만 표정과 문맥 속에 은근히 접혀 담긴 뜻' },
    'incentive': { scene: 'spark', icon: '🎁', tag: '행동을 이끄는 보상 동기', caption: '앞에 놓인 반짝이는 보상처럼 열심히 행동하도록 마음을 이끄는 장려책' },
    'incorporate': { scene: 'puzzle', icon: '🧩', tag: '한 몸으로 포함·통합', caption: '좋은 의견이나 부품을 큰 그림의 한 조각으로 자연스럽게 끼워 넣음' },
    'indispensable': { scene: 'trophy', icon: '💧', tag: '물처럼 꼭 필수적임', caption: '생명에게 물과 공기처럼 절대 빠져서는 안 되는 필수불가결한 존재' },
    'inhibit': { scene: 'barrier', icon: '🛑', tag: '진행을 붙잡아 억제', caption: '빨간 정지 신호처럼 성장이나 행동이 더 나아가지 못하게 억제·방해함' },
    'initiate': { scene: 'growth', icon: '🚀', tag: '첫 단추를 눌러 시작', caption: '로켓 발사 버튼을 누르듯 새로운 프로젝트나 변화를 처음으로 개시함' },
    'integrate': { scene: 'puzzle', icon: '🤝', tag: '여럿을 하나로 완전 통합', caption: '흩어져 있던 여러 시스템을 빈틈없는 하나의 완성된 체계로 합침' },
    'interpret': { scene: 'chat', icon: '🌐', tag: '의미를 풀어 해석·통역', caption: '외국어나 복잡한 그래프의 숨은 의미를 알기 쉽게 통역하고 해석해 냄' },
    'intricate': { scene: 'puzzle', icon: '🕸️', tag: '거미줄처럼 정교하고 복잡', caption: '미세한 실들이 겹겹이 얽혀 있어 아주 정교하고 복잡한 구조' },
    'justify': { scene: 'scale', icon: '📜', tag: '타당함을 논리로 증명', caption: '자신의 선택이 옳았음을 타당한 근거와 서류로 당당히 정당화하는 모습' },
    'legitimate': { scene: 'scale', icon: '🏛️', tag: '법과 규칙에 맞는 정당함', caption: '법률과 정식 절차에 어긋남 없이 누구나 인정하는 합법적이고 타당한 것' },
    'manipulate': { scene: 'barrier', icon: '🕹️', tag: '손으로 능숙히 조작', caption: '조이스틱이나 인형 줄을 손으로 쥐고 원하는 대로 교묘하게 다루고 조작함' },
    'mitigate': { scene: 'shield', icon: '☂️', tag: '충격과 피해를 완화', caption: '우산이 거센 비를 막아주듯 위험·고통·피해를 부드럽게 줄여주는 모습' },
    'notable': { scene: 'trophy', icon: '⭐', tag: '눈에 띄게 주목할 만함', caption: '여러 사람 사이에서 별처럼 환하게 빛나 기록해 둘 만한 두드러진 성과' },
    'obscure': { scene: 'fog', icon: '🌫️', tag: '구름에 가려져 모호함', caption: '짙은 구름과 안개가 시야를 가려 분명히 보이지 않거나 잘 알려지지 않음' },
    'paradox': { scene: 'fog', icon: '♾️', tag: '모순 속에 숨은 진실', caption: '“천천히 갈수록 빨리 간다”처럼 겉보기엔 모순되지만 깊은 진리가 담긴 말' },
    'perceive': { scene: 'lab', icon: '👀', tag: '감각과 생각으로 인지', caption: '눈과 귀, 직관으로 주변의 변화나 분위기를 예민하게 알아차리고 인식함' },
    'persist': { scene: 'trophy', icon: '🧗', tag: '끝까지 버티며 지속', caption: '가파른 산을 오르다 힘들어도 포기하지 않고 정상까지 끈질기게 계속함' },
    'plausible': { scene: 'chat', icon: '👍', tag: '고개가 끄덕여질 만큼 타당', caption: '완벽한 증명은 아직이어도 들어보면 “오, 그럴듯한데!” 싶은 설득력 있는 말' },
    'predominant': { scene: 'trophy', icon: '👑', tag: '압도적으로 우세한 주류', caption: '여러 요소 중 왕관을 쓴 듯 가장 큰 비중을 차지하며 지배적인 모습' },
    'profound': { scene: 'compass', icon: '🌌', tag: '바다처럼 깊고 심오함', caption: '깊은 바다와 밤하늘처럼 생각·영향·의미가 매우 깊고 지대한 울림' },
    'reconcile': { scene: 'chat', icon: '🕊️', tag: '갈등을 풀고 화해·조화', caption: '다투던 두 사람이 평화의 악수를 나누며 다시 조화롭게 하나가 되는 모습' },
    'relevant': { scene: 'bridge', icon: '📎', tag: '주제에 딱 맞게 관련됨', caption: '클립으로 본문에 딱 묶여 있듯 지금 이야기하는 주제와 직접 관련 있는 정보' },
    'resilient': { scene: 'shield', icon: '🏀', tag: '튀어 오르는 회복 탄력성', caption: '바닥에 튕긴 공이나 대나무처럼 시련을 겪어도 금세 다시 일어나는 회복력' },
    'scrutinize': { scene: 'lab', icon: '🔎', tag: '현미경처럼 면밀히 조사', caption: '작은 오타나 결함도 놓치지 않고 돋보기를 대고 아주 꼼꼼히 살피는 모습' },
    'trigger': { scene: 'spark', icon: '💥', tag: '연쇄 반응을 촉발', caption: '도미노의 첫 조각을 밀거나 방아쇠를 당기듯 큰 사건을 순식간에 유발함' },
    'versatile': { scene: 'puzzle', icon: '🧰', tag: '만능 도구처럼 다재다능', caption: '스위스 만능칼처럼 어떤 상황에서도 여러 역할을 척척 해내는 다재다능함' },

    // === TOEIC (30) ===
    'accommodate': { scene: 'office', icon: '🏨', tag: '넉넉히 수용·요구 부응', caption: '넓은 회의실이나 호텔이 손님과 특별 요청을 기분 좋게 수용해 주는 모습' },
    'authorize': { scene: 'office', icon: '🔏', tag: '공식 승인·권한 부여', caption: '책임자가 결재 서류에 공식 승인 도장을 쾅 찍어 권한을 허가하는 장면' },
    'comply': { scene: 'scale', icon: '📋', tag: '규정과 안전 수칙 준수', caption: '체크리스트에 맞춰 회사 규정과 안전 수칙을 성실히 지키는 모습' },
    'delegate': { scene: 'office', icon: '🤝', tag: '업무를 믿고 위임', caption: '팀장이 핵심 업무 일부를 믿을 수 있는 팀원에게 책임 있게 맡기는 모습' },
    'discrepancy': { scene: 'decline', icon: '⚠️', tag: '숫자·서류 간 불일치', caption: '영수증 금액과 장부 기록이 서로 맞지 않아 차이가 발생한 상황' },
    'expedite': { scene: 'growth', icon: '⚡', tag: '절차를 빠르게 앞당김', caption: '급한 배송이나 결재 절차를 특급 레일로 올려 신속하게 처리하는 모습' },
    'invoice': { scene: 'finance', icon: '🧾', tag: '거래 내역 송장·청구서', caption: '납품한 물품 수량과 결제 금액이 깔끔하게 적힌 공식 청구서' },
    'mandatory': { scene: 'barrier', icon: '📌', tag: '선택 아닌 필수 의무', caption: '모든 직원이 예외 없이 반드시 참석하거나 제출해야 하는 필수 사항' },
    'negotiate': { scene: 'chat', icon: '💼', tag: '조건을 조율하는 협상', caption: '양쪽 대표가 회의 테이블에 마주 앉아 가격과 계약 조건을 협의하는 모습' },
    'reimburse': { scene: 'finance', icon: '💳', tag: '출장비 등을 사후 환급', caption: '직원이 먼저 결제한 출장 경비를 회사가 영수증 확인 후 돌려주는 모습' },
    'streamline': { scene: 'growth', icon: '🚄', tag: '복잡한 절차를 간소화', caption: '유선형 고속열차처럼 불필요한 단계를 줄여 업무 흐름을 매끄럽게 효율화함' },
    'tentative': { scene: 'compass', icon: '🗓️', tag: '변경 가능한 잠정 일정', caption: '확정 도장 전 연필로 적어 두어 상황에 따라 바뀔 수 있는 임시 계획' },
    'itinerary': { scene: 'compass', icon: '✈️', tag: '출장·여행 상세 일정표', caption: '항공편, 호텔, 미팅 시간이 순서대로 정리된 출장 여행 일정표' },
    'procurement': { scene: 'office', icon: '📦', tag: '자재·장비 구매 조달', caption: '회사에 필요한 부품과 사무용품을 거래처에서 알맞게 구매·조달하는 업무' },
    'merchandise': { scene: 'finance', icon: '🛍️', tag: '매장에 진열된 판매 상품', caption: '백화점이나 온라인 몰에 고객에게 팔기 위해 정돈해 놓은 상품들' },
    'warranty': { scene: 'shield', icon: '🛡️', tag: '무상 수리 품질 보증서', caption: '제품에 고장이 나면 일정 기간 회사가 책임지고 고쳐주는 공식 보증서' },
    'revenue': { scene: 'growth', icon: '💰', tag: '기업의 총 매출·수익', caption: '상품과 서비스를 판매해 회사 금고로 들어오는 탄탄한 수익 흐름' },
    'deficit': { scene: 'decline', icon: '📉', tag: '수입보다 지출 큰 적자', caption: '번 돈보다 쓴 돈이 더 많아 마이너스로 내려간 예산 부족(적자) 상태' },
    'appraisal': { scene: 'scale', icon: '📝', tag: '업무 성과·가치 평가', caption: '상사가 직원의 한 해 성과를 꼼꼼히 평가하거나 물건의 가치를 감정함' },
    'subsidiary': { scene: 'bridge', icon: '🏢', tag: '모회사 아래 자회사', caption: '큰 본사 아래에서 독립적으로 특정 사업을 운영하는 계열 자회사' },
    'merger': { scene: 'bridge', icon: '🤝', tag: '두 기업의 합병', caption: '서로 다른 두 회사가 손을 잡고 더 큰 하나의 회사로 합쳐지는 모습' },
    'stipulate': { scene: 'office', icon: '✍️', tag: '계약서에 조건 명시', caption: '분쟁이 없도록 계약서 조항에 납기일과 책임을 분명히 규정해 적어 둠' },
    'inventory': { scene: 'office', icon: '🏭', tag: '창고 속 재고 물품 목록', caption: '물류 창고에 현재 남아 있는 상품 수량을 바코드로 파악한 재고 현황' },
    'quota': { scene: 'finance', icon: '🎯', tag: '정해진 할당량·목표치', caption: '이번 달 팀별로 반드시 채워야 할 영업 목표치나 생산 할당량' },
    'dispatch': { scene: 'compass', icon: '🚚', tag: '화물·인력을 신속 발송', caption: '물류 센터에서 고객에게 상품이나 기술자를 빠르게 출발·급파하는 모습' },
    'remittance': { scene: 'finance', icon: '🏦', tag: '은행을 통한 송금', caption: '해외 거래처나 가족에게 은행 계좌로 안전하게 대금을 보내는 모습' },
    'agenda': { scene: 'office', icon: '📑', tag: '회의에서 다룰 안건', caption: '회의 시작 전 오늘 논의할 주제를 1번, 2번 순서대로 적은 의제 목록' },
    'eligible': { scene: 'trophy', icon: '🎫', tag: '조건을 갖춘 적격 자격', caption: '기준 점수와 요건을 충족해 장학금이나 혜택을 받을 자격을 얻은 상태' },
    'renovation': { scene: 'growth', icon: '🔨', tag: '낡은 공간을 새 단장', caption: '오래된 사무실이나 매장을 깔끔하고 현대적으로 리모델링·개보수하는 모습' },
    'unanimous': { scene: 'chat', icon: '🙌', tag: '모두 찬성한 만장일치', caption: '회의실의 모든 참석자가 반대 없이 한마음으로 손을 들어 찬성한 순간' },

    // === CONVERSATION (30) ===
    'catch up': { scene: 'chat', icon: '☕', tag: '밀린 근황 나누기', caption: '오랜만에 만난 친구와 카페에서 그동안 못다 한 이야기를 반갑게 나누는 모습' },
    'figure out': { scene: 'puzzle', icon: '💡', tag: '고민 끝에 해법 발견', caption: '막막했던 수학 문제나 고장 원인을 곰곰이 살피다 드디어 알아낸 순간' },
    'hang in there': { scene: 'heart', icon: '💪', tag: '포기하지 마, 힘내!', caption: '조금 힘들더라도 끝까지 놓지 말고 조금만 더 버텨 보라고 응원하는 모습' },
    'make sense': { scene: 'spark', icon: '👌', tag: '고개가 끄덕여지는 이해', caption: '설명을 듣고 “아, 이제야 말이 되네! 완벽히 이해됐어!” 하고 고개 끄덕임' },
    'spontaneous': { scene: 'compass', icon: '🎒', tag: '계획 없는 즉흥 여행', caption: '미리 짜 두지 않고 기분 내키는 대로 갑자기 떠나는 자유로운 즉흥 행동' },
    'overwhelming': { scene: 'barrier', icon: '🌊', tag: '밀려오는 일에 압도됨', caption: '한꺼번에 너무 많은 과제나 감정이 파도처럼 쏟아져 감당하기 벅찬 상태' },
    'reliable': { scene: 'shield', icon: '🤝', tag: '언제나 믿음직한 친구', caption: '약속을 절대 어기지 않아 어떤 일이든 안심하고 기댈 수 있는 든든한 사람' },
    'awkward': { scene: 'fog', icon: '😅', tag: '어색하고 난처한 침묵', caption: '처음 만난 사람과 할 말이 끊겨 머쓱하고 어색한 공기가 흐르는 순간' },
    'ring a bell': { scene: 'spark', icon: '🔔', tag: '기억의 종이 딸랑!', caption: '이름을 듣자마자 머릿속 종이 울리듯 “어디서 들어본 것 같은데!” 떠오름' },
    'pay off': { scene: 'trophy', icon: '🏅', tag: '노력이 결실로 보답', caption: '매일 꾸준히 쌓은 공부가 마침내 멋진 성적과 성과로 보람 있게 돌아옴' },
    'get the hang of': { scene: 'growth', icon: '🚲', tag: '몸으로 요령을 터득', caption: '처음엔 흔들리던 자전거가 어느새 감이 잡혀 능숙하게 타게 된 순간' },
    'worthwhile': { scene: 'trophy', icon: '💎', tag: '시간 들일 가치가 충분', caption: '힘들었지만 결과와 배움이 너무 커서 투자한 시간이 아깝지 않은 가치' },
    'call it a day': { scene: 'heart', icon: '🌇', tag: '오늘 일과 깔끔히 마무리', caption: '노을 질 무렵 할 일을 마치고 “자, 오늘은 여기까지 하자!” 하며 짐을 챙김' },
    'come up with': { scene: 'spark', icon: '✨', tag: '기발한 해결책 떠올림', caption: '고민하던 중에 머릿속에서 반짝이는 아이디어가 톡 하고 튀어나온 순간' },
    'run out of': { scene: 'decline', icon: '⛽', tag: '기름·재료가 바닥남', caption: '냉장고 우유나 자동차 연료가 마지막 한 방울까지 다 떨어져 비어 버림' },
    'turn out': { scene: 'compass', icon: '🎭', tag: '결국 ~인 것으로 판명', caption: '걱정했던 일이 막상 뚜껑을 열어보니 예상 밖의 좋은 결과로 드러남' },
    'look forward to': { scene: 'heart', icon: '🎉', tag: '설레며 손꼽아 기다림', caption: '방학이나 콘서트 날짜에 동그라미를 치며 즐겁게 그날을 기대하는 모습' },
    'put off': { scene: 'barrier', icon: '⏰', tag: '할 일을 자꾸 뒤로 미룸', caption: '오늘 해야 할 숙제를 알람 끄듯 “내일 하지 뭐” 하며 계속 연기하는 모습' },
    'cheer up': { scene: 'heart', icon: '🌈', tag: '기운 내! 밝게 웃기', caption: '풀이 죽은 친구의 어깨를 토닥여 주며 다시 환하게 웃도록 힘을 북돋워 줌' },
    'hilarious': { scene: 'chat', icon: '🤣', tag: '배꼽 빠지게 웃긴 상황', caption: '너무 재미있어서 눈물이 날 정도로 다 함께 크게 웃음이 터진 장면' },
    'exhausted': { scene: 'decline', icon: '🥱', tag: '체력이 방전돼 녹초', caption: '하루 종일 뛰고 공부해 배터리가 0%가 되어 소파에 쓰러진 지친 모습' },
    'generous': { scene: 'heart', icon: '🎁', tag: '아낌없이 나누는 관대함', caption: '맛있는 간식이나 칭찬을 주변 사람들에게 넉넉하고 따뜻하게 베푸는 마음' },
    'curious': { scene: 'lab', icon: '🧐', tag: '반짝이는 호기심', caption: '“이건 왜 이렇게 움직일까?” 하고 눈을 반짝이며 궁금해하고 탐구하는 모습' },
    'convenient': { scene: 'office', icon: '🏪', tag: '가깝고 손쉬워 편리함', caption: '집 바로 앞 편의점이나 원클릭 앱처럼 언제든 편하게 쓸 수 있는 환경' },
    'make up my mind': { scene: 'compass', icon: '🧭', tag: '흔들림 없이 결심 완료', caption: '여러 선택지 사이에서 고민을 끝내고 나침반처럼 마음을 딱 정한 순간' },
    'take a break': { scene: 'heart', icon: '🍵', tag: '잠시 멈추고 꿀 휴식', caption: '열심히 집중한 뒤 따뜻한 차 한 잔과 스트레칭으로 머리를 식히는 시간' },
    'by the way': { scene: 'chat', icon: '💬', tag: '자연스레 화제 전환', caption: '대화하다가 “아, 그런데 말이야~” 하며 새로운 이야기로 부드럽게 넘어감' },
    'on the same page': { scene: 'puzzle', icon: '📖', tag: '같은 페이지를 보는 공감', caption: '둘이 똑같은 책 페이지를 펼친 것처럼 서로 생각과 목표가 딱 일치한 상태' },
    'piece of cake': { scene: 'trophy', icon: '🍰', tag: '케이크 먹듯 아주 쉬움', caption: '달콤한 케이크 한 조각 먹기처럼 식은 죽 먹기로 가볍게 해내는 쉬운 일' },
    'keep in touch': { scene: 'chat', icon: '📱', tag: '멀리 있어도 계속 연락', caption: '헤어진 뒤에도 문자와 안부로 따뜻한 인연을 오래도록 이어가는 모습' }
  };

  /**
   * Smart semantic fallback classifier for any user-imported 420+ words!
   */
  function classifyWordVisual(word) {
    const rawWord = String(word && word.word || '').trim().toLowerCase();
    if (WORD_VISUAL_MAP[rawWord]) {
      return WORD_VISUAL_MAP[rawWord];
    }

    const meaning = String(word && word.meaning || '');
    const pos = String(word && word.pos || '');

    const rules = [
      { re: /증가|성장|향상|높이|키우|발전|촉진|부상|성공|이루|개선/, scene: 'growth', icon: '📈', tag: '성장·상승 이미지' },
      { re: /감소|줄어|악화|부족|결핍|적자|지치|떨어|잃|약화/, scene: 'decline', icon: '📉', tag: '감소·부족 이미지' },
      { re: /유지|지탱|보호|방어|튼튼|회복|기초|근본|안정|보증/, scene: 'shield', icon: '🛡️', tag: '유지·기초 이미지' },
      { re: /연결|관계|통합|합치|조화|포함|관련|다양|함께|일치/, scene: 'bridge', icon: '🔗', tag: '연결·조화 이미지' },
      { re: /균형|공정|정당|합법|법|평가|규칙|준수|보상|신중/, scene: 'scale', icon: '⚖️', tag: '균형·판단 이미지' },
      { re: /조사|분석|실험|연구|추론|관찰|식별|인지|가설|궁금|호기심/, scene: 'lab', icon: '🔎', tag: '탐구·분석 이미지' },
      { re: /아이디어|생각|이해|떠올|촉발|동기|명확|분명|영감/, scene: 'spark', icon: '💡', tag: '발견·이해 이미지' },
      { re: /예상|기대|방향|계획|일정|여행|이동|변동|흐름|유래|결심/, scene: 'compass', icon: '🧭', tag: '방향·전망 이미지' },
      { re: /해결|복잡|정교|설명|조립|요령|다재다능/, scene: 'puzzle', icon: '🧩', tag: '구조·해결 이미지' },
      { re: /제약|억제|방해|금지|제거|강요|의무|미루|압도|조작/, scene: 'barrier', icon: '🛑', tag: '제약·장벽 이미지' },
      { re: /모호|왜곡|가리|숨|어색|역설|암묵|흐리/, scene: 'fog', icon: '🌫️', tag: '모호·숨김 이미지' },
      { re: /돈|수익|금액|비용|송금|청구|할당|배분|상품|투자|가격/, scene: 'finance', icon: '💰', tag: '경제·자원 이미지' },
      { re: /회사|업무|계약|서류|회의|승인|위임|실행|배치|재고/, scene: 'office', icon: '💼', tag: '업무·실행 이미지' },
      { re: /말|대화|협상|화해|반박|웃|연락|통역|찬성|표현/, scene: 'chat', icon: '💬', tag: '소통·표현 이미지' },
      { re: /기분|감정|기억|응원|휴식|마음|사랑|관대|묘사|따뜻/, scene: 'heart', icon: '❤️', tag: '감정·일상 이미지' },
      { re: /중요|결정|필수|목표|성과|가치|최고|주목|우세|쉬운/, scene: 'trophy', icon: '🏆', tag: '핵심·성취 이미지' }
    ];

    for (const r of rules) {
      if (r.re.test(meaning)) {
        return {
          scene: r.scene,
          icon: r.icon,
          tag: r.tag,
          caption: (word && word.mnemonic) ? word.mnemonic : `"${meaning}"의 핵심 이미지를 머릿속에 떠올려 보세요!`
        };
      }
    }

    const posFallback = pos.includes('동사')
      ? { scene: 'spark', icon: '⚡', tag: '동작 이미지' }
      : (pos.includes('형용사')
        ? { scene: 'heart', icon: '🎨', tag: '상태·성질 이미지' }
        : { scene: 'compass', icon: '📘', tag: '개념 이미지' });

    return {
      ...posFallback,
      caption: (word && word.mnemonic) ? word.mnemonic : `"${meaning || rawWord}"의 장면을 그림처럼 연상해 기억해 보세요!`
    };
  }

  /**
   * Render a crisp visual illustration (or custom uploaded/linked imageUrl if provided) for any word.
   */
  function renderWordVisualCard(word, opts) {
    if (!word) return '';
    const compact = Boolean(opts && opts.compact);
    const spec = classifyWordVisual(word);
    const sceneDef = SCENES[spec.scene] || SCENES.compass;
    const customImg = word.imageUrl || word.image || '';

    const gradId = `wvg-${escHtml(spec.scene)}-${escHtml(String(word.id || word.word || 'x').replace(/[^a-zA-Z0-9_-]/g, ''))}`;
    const cx = sceneDef.cx || 140;
    const cy = sceneDef.cy || 62;
    const artBlock = customImg
      ? `<img class="wv-custom-photo" src="${escHtml(customImg)}" alt="${escHtml(word.word)} 그림" loading="lazy" />`
      : `
        <svg class="wv-svg" viewBox="0 0 280 130" role="img" aria-label="${escHtml(word.word)} 연상 일러스트">
          <defs>
            <linearGradient id="${gradId}" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="${sceneDef.bg1}"/>
              <stop offset="100%" stop-color="${sceneDef.bg2}"/>
            </linearGradient>
          </defs>
          <rect width="280" height="130" rx="14" fill="url(#${gradId})"/>
          ${sceneDef.renderSvg()}
          <text x="${cx}" y="${cy}" text-anchor="middle" font-size="30" dominant-baseline="central">${spec.icon}</text>
        </svg>
      `;

    return `
      <div class="word-visual-card ${compact ? 'is-compact' : ''}" style="--wv-accent:${sceneDef.accent}; --wv-ink:${sceneDef.ink}; --wv-bg:${sceneDef.bg2};">
        <div class="wv-art-wrap">
          ${artBlock}
          <span class="wv-tag-badge">${escHtml(spec.tag)}</span>
        </div>
        <div class="wv-caption-col">
          <div class="wv-caption-head">
            <span class="wv-mini-icon">${spec.icon}</span>
            <strong>그림 연상 포인트</strong>
          </div>
          <p class="wv-caption-text">${escHtml(spec.caption)}</p>
        </div>
      </div>
    `;
  }

  const api = {
    SCENES,
    WORD_VISUAL_MAP,
    classifyWordVisual,
    renderWordVisualCard
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.WordVisuals = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
