(function (root) {
  'use strict';

  /**
   * Expanded Monthly Rotation Pool (+16 Reading Passages & +14 Listening Assessments)
   * Combined with comprehensionData.js -> 24 Reading Passages + 24 Listening Items
   * Rotates automatically every month so students always receive fresh sets!
   */
  const EXTRA_READING_PASSAGES = [
    {
      id: 'read-csat-5',
      packId: 'csat',
      level: '고1·수능 기본',
      category: '소통 · 대인관계',
      title: 'The Art of Active Listening',
      keyVocab: ['attentive', 'empathy', 'clarify', 'respond', 'trust'],
      passageEn: [
        'In daily conversations, many people wait for their turn to talk rather than truly listening to the speaker. While their minds prepare a quick reply, they often miss important feelings and subtle details in what their friend is sharing.',
        'Active listening means giving your full attention with steady eye contact and open posture. Asking simple follow-up questions to clarify a point shows genuine empathy and helps build lasting trust in both school and family life.'
      ],
      passageKo: [
        '일상 대화에서 많은 사람들은 화자의 말에 진심으로 귀 기울이기보다 자신이 말할 차례를 기다린다. 머릿속으로 빠른 대답을 준비하는 동안, 친구가 나누는 중요한 감정과 미묘한 세부 내용을 놓치기 쉽다.',
        '적극적 경청은 안정적인 눈 맞춤과 열린 자세로 온전히 집중하는 것을 뜻한다. 요점을 분명히 하기 위해 간단한 후속 질문을 하는 것은 진정한 공감을 보여 주며 학교와 가정 모두에서 오래가는 신뢰를 쌓도록 돕는다.'
      ],
      questions: [
        {
          id: 'rc5-q1',
          typeLabel: '주제 파악',
          prompt: '윗글의 핵심 메시지로 가장 적절한 것은?',
          options: [
            '대화를 주도하려면 상대방보다 먼저 말하는 습관을 길러야 한다.',
            '진정한 경청과 공감적 질문이 신뢰 있는 인간관계를 만든다.',
            '짧은 문자 메시지가 직접 대화보다 오해를 줄이는 데 유리하다.',
            '말을 많이 할수록 친구들과 더 빠르게 친해질 수 있다.'
          ],
          answerIndex: 1,
          explanation: '적극적 경청(active listening)과 후속 질문을 통한 공감이 오래가는 신뢰(lasting trust)를 쌓는다는 것이 핵심입니다.'
        },
        {
          id: 'rc5-q2',
          typeLabel: '세부 내용',
          prompt: '글에서 언급된 적극적 경청의 실천 방법이 아닌 것은?',
          options: [
            '안정적인 눈 맞춤 유지하기',
            '열린 자세로 온전히 집중하기',
            '요점을 확인하는 간단한 후속 질문하기',
            '상대방 말이 끝나기 전에 빠른 반박 준비하기'
          ],
          answerIndex: 3,
          explanation: '1문단에서 빠른 대답을 미리 준비하는 것은 화자의 감정과 세부 내용을 놓치게 만드는 비효과적 습관으로 지적했습니다.'
        }
      ]
    },
    {
      id: 'read-csat-6',
      packId: 'csat',
      level: '고1·수능 중급',
      category: '생물 · 자연과학',
      title: 'How Honeybees Share Directions',
      keyVocab: ['navigate', 'indicate', 'angle', 'colony', 'efficient'],
      passageEn: [
        'Honeybees travel several kilometers away from their hive to collect sweet nectar, yet they rarely get lost. Scientists discovered that bees use the position of the sun as a natural compass to navigate back home safely.',
        'Even more remarkably, a scout bee performs a figure-eight waggle dance inside the dark hive to guide other workers. The angle and duration of the dance indicate both the exact direction and distance of a rich flower field, making the whole colony remarkably efficient.'
      ],
      passageKo: [
        '꿀벌은 달콤한 꿀을 모으기 위해 벌집에서 수 킬로미터 떨어진 곳까지 이동하지만 좀처럼 길을 잃지 않는다. 과학자들은 벌들이 태양의 위치를 자연 나침반처럼 사용해 안전하게 집으로 돌아온다는 사실을 발견했다.',
        '더 놀라운 점은 정찰벌이 어두운 벌집 안에서 팔자 모양의 춤을 추어 다른 일벌들을 안내한다는 것이다. 춤의 각도와 지속 시간은 풍성한 꽃밭의 정확한 방향과 거리를 알려 주어 벌 무리 전체를 매우 효율적으로 만든다.'
      ],
      questions: [
        {
          id: 'rc6-q1',
          typeLabel: '세부 내용 일치',
          prompt: '꿀벌의 팔자 춤(waggle dance)이 알려 주는 정보로 옳은 것은?',
          options: [
            '다가오는 태풍의 강도와 비가 오는 시간',
            '풍성한 꽃밭의 정확한 방향과 거리',
            '벌집 주변 천적의 숫자와 크기',
            '겨울철 벌집 내부의 적정 온도'
          ],
          answerIndex: 1,
          explanation: '춤의 각도(angle)와 지속 시간(duration)이 꽃밭의 방향(direction)과 거리(distance)를 알려 줍니다.'
        },
        {
          id: 'rc6-q2',
          typeLabel: '내용 이해',
          prompt: '꿀벌이 멀리 이동하고도 집으로 돌아올 때 활용하는 것은?',
          options: [
            '태양의 위치',
            '강물의 흐름',
            '나무의 그림자 길이',
            '바람의 온도 변화'
          ],
          answerIndex: 0,
          explanation: '1문단에서 태양의 위치(position of the sun)를 자연 나침반으로 사용한다고 설명했습니다.'
        }
      ]
    },
    {
      id: 'read-csat-7',
      packId: 'csat',
      level: '고1·수능 기본',
      category: '기술 · 자기관리',
      title: 'Digital Minimalism for Students',
      keyVocab: ['notification', 'distract', 'focus', 'intentional', 'balance'],
      passageEn: [
        'Every time a smartphone buzzes with a new notification, a student loses valuable focus. Research shows that even a brief glance at a message can take more than ten minutes to fully recover deep concentration.',
        'Digital minimalism does not require throwing away modern devices. Instead, it encourages intentional habits such as silencing non-urgent alerts during study sessions and keeping phones outside the bedroom at night to restore healthy mental balance.'
      ],
      passageKo: [
        '스마트폰이 새 알림으로 울릴 때마다 학생은 소중한 집중력을 잃는다. 연구에 따르면 메시지를 잠깐만 훑어보아도 깊은 집중력을 완전히 회복하는 데 10분 이상이 걸릴 수 있다.',
        '디지털 미니멀리즘은 현대 기기를 모두 버리라는 뜻이 아니다. 대신 공부 시간 동안 급하지 않은 알림을 끄고 밤에는 침실 밖에 휴대폰을 두는 등 의도적인 습관을 통해 건강한 정신적 균형을 되찾도록 권장한다.'
      ],
      questions: [
        {
          id: 'rc7-q1',
          typeLabel: '요지 파악',
          prompt: '필자가 설명하는 디지털 미니멀리즘의 올바른 방향은?',
          options: [
            '스마트폰과 컴퓨터를 완전히 없애고 종이만 사용하는 것',
            '공부·수면 시간에 알림과 기기 사용을 의도적으로 조절하는 것',
            '모든 SNS 계정을 하루에 5번 이상 확인하는 것',
            '알림 소리를 더 크게 설정해 중요한 연락을 놓치지 않는 것'
          ],
          answerIndex: 1,
          explanation: '기기를 버리는 것이 아니라 급하지 않은 알림을 끄고 침실 밖에 두는 의도적 습관(intentional habits)을 강조합니다.'
        },
        {
          id: 'rc7-q2',
          typeLabel: '세부 내용',
          prompt: '메시지를 잠깐 확인한 뒤 깊은 집중력을 회복하는 데 걸리는 시간은?',
          options: [
            '약 10초 이내',
            '정확히 2분',
            '10분 이상',
            '하루 종일'
          ],
          answerIndex: 2,
          explanation: '"take more than ten minutes to fully recover deep concentration"이라고 명시되어 있습니다.'
        }
      ]
    },
    {
      id: 'read-csat-8',
      packId: 'csat',
      level: '고1·수능 심화',
      category: '경제 · 지속가능성',
      title: 'The Hidden Cost of Fast Fashion',
      keyVocab: ['affordable', 'trend', 'waste', 'durable', 'sustainable'],
      passageEn: [
        'Fast fashion brands produce trendy clothes at very affordable prices so shoppers can update their wardrobes every season. However, this rapid cycle consumes huge amounts of fresh water and creates millions of tons of textile waste each year.',
        'More young consumers are now choosing quality over quantity. Repairing worn garments, buying durable pieces, and swapping outfits with friends are simple yet powerful ways to support a more sustainable future.'
      ],
      passageKo: [
        '패스트 패션 브랜드는 소비자가 매 계절 옷장을 바꿀 수 있도록 유행하는 옷을 매우 저렴한 가격에 생산한다. 그러나 이러한 빠른 순환은 막대한 양의 담수를 소비하고 매년 수백만 톤의 의류 폐기물을 만들어 낸다.',
        '이제 더 많은 젊은 소비자들이 양보다 질을 선택하고 있다. 낡은 옷을 수선하고, 튼튼한 옷을 사며, 친구들과 옷을 교환하는 것은 더 지속 가능한 미래를 지지하는 간단하지만 강력한 방법이다.'
      ],
      questions: [
        {
          id: 'rc8-q1',
          typeLabel: '주제 파악',
          prompt: '윗글의 제목으로 가장 적절한 것은?',
          options: [
            'How to Design Your Own Fashion Brand',
            'Beyond Cheap Trends: Moving Toward Sustainable Fashion',
            'Why Cotton Costs More Than Wool in Winter',
            'The History of Traditional Korean Clothing'
          ],
          answerIndex: 1,
          explanation: '저렴한 유행 의류(fast fashion)의 환경적 비용을 짚고 지속 가능한 소비(sustainable fashion)로의 전환을 다룹니다.'
        },
        {
          id: 'rc8-q2',
          typeLabel: '세부 내용',
          prompt: '지속 가능한 미래를 위해 젊은 소비자들이 실천하는 방법으로 언급되지 않은 것은?',
          options: [
            '낡은 옷 수선해서 입기',
            '튼튼하고 오래 입을 수 있는 옷 고르기',
            '친구들과 옷 교환하기',
            '매주 유행하는 새 옷을 여러 벌 구매하기'
          ],
          answerIndex: 3,
          explanation: '매 시즌 새 옷을 사는 패스트 패션 소비는 환경 부담의 원인으로 지적된 행동입니다.'
        }
      ]
    },
    {
      id: 'read-csat-9',
      packId: 'csat',
      level: '고1·수능 중급',
      category: '스포츠 · 뇌과학',
      title: 'Why Music Boosts Running Endurance',
      keyVocab: ['rhythm', 'fatigue', 'endurance', 'pace', 'motivation'],
      passageEn: [
        'Have you ever noticed that running feels easier when you listen to upbeat songs? Sports psychologists explain that steady musical rhythm competes with signals of physical fatigue traveling to the brain.',
        'When runners match their footsteps to a consistent beat, they maintain a smoother pace and use oxygen more efficiently. Choosing music with a motivating tempo can therefore enhance both endurance and overall enjoyment during workouts.'
      ],
      passageKo: [
        '신나는 노래를 들으며 달릴 때 덜 힘들게 느껴진 적이 있는가? 스포츠 심리학자들은 일정한 음악의 리듬이 뇌로 전달되는 신체 피로 신호와 경쟁한다고 설명한다.',
        '달리는 사람들이 일정한 박자에 발걸음을 맞추면 더 매끄러운 페이스를 유지하고 산소를 더 효율적으로 사용한다. 따라서 의욕을 돋우는 템포의 음악을 고르면 운동 중 지구력과 전반적인 즐거움을 모두 높일 수 있다.'
      ],
      questions: [
        {
          id: 'rc9-q1',
          typeLabel: '원리 이해',
          prompt: '음악이 달리기할 때 덜 힘들게 느껴지게 돕는 과학적 이유는?',
          options: [
            '음악의 리듬이 뇌로 가는 피로 신호와 경쟁하기 때문에',
            '이어폰이 바깥 공기를 막아 체온을 낮춰 주기 때문에',
            '느린 노래를 들으면 발걸음이 자동으로 멈추기 때문에',
            '음악이 근육의 무게를 일시적으로 줄여 주기 때문에'
          ],
          answerIndex: 0,
          explanation: '1문단에서 "steady musical rhythm competes with signals of physical fatigue traveling to the brain"이라고 설명했습니다.'
        },
        {
          id: 'rc9-q2',
          typeLabel: '세부 내용',
          prompt: '일정한 박자에 발걸음을 맞출 때 나타나는 효과가 아닌 것은?',
          options: [
            '더 안정적인 페이스 유지',
            '효율적인 산소 사용',
            '지구력과 운동 즐거움 향상',
            '운동 직후 수면 시간 단축'
          ],
          answerIndex: 3,
          explanation: '수면 시간 단축은 지문에 언급되지 않았습니다.'
        }
      ]
    },
    {
      id: 'read-csat-10',
      packId: 'csat',
      level: '고1·수능 심화',
      category: '공학 · 혁신',
      title: 'Biomimicry: Learning from Nature',
      keyVocab: ['inspire', 'observe', 'structure', 'efficient', 'innovation'],
      passageEn: [
        'For billions of years, living organisms have solved tough survival challenges with remarkable elegance. Engineers who practice biomimicry carefully observe nature to inspire practical human innovation.',
        'A famous example is the nose of a Japanese high-speed train, which was modeled after the sleek beak of a kingfisher bird. This simple shape allowed the train to enter tunnels quietly while reducing air resistance and saving substantial electricity.'
      ],
      passageKo: [
        '수십억 년 동안 살아 있는 생명체들은 까다로운 생존 과제를 놀라운 정교함으로 해결해 왔다. 생체 모방 기술을 연구하는 공학자들은 실용적인 인간의 혁신에 영감을 얻기 위해 자연을 세심하게 관찰한다.',
        '유명한 사례로 물총새의 날렵한 부리를 본떠 만든 일본 고속열차의 앞부분이 있다. 이 단순한 형태 덕분에 열차는 터널에 조용히 진입하면서도 공기 저항을 줄이고 상당한 전력을 절약할 수 있었다.'
      ],
      questions: [
        {
          id: 'rc10-q1',
          typeLabel: '개념 이해',
          prompt: '글에서 설명하는 생체 모방(biomimicry)의 의미는?',
          options: [
            '동물을 실험실로 데려와 기계를 대신 조종하게 하는 것',
            '자연의 구조와 원리를 관찰해 실용적인 공학 혁신에 응용하는 것',
            '인공지능을 이용해 새로운 동식물 종을 만들어 내는 것',
            '기차 선로 주변에 새들이 날아오지 못하도록 벽을 세우는 것'
          ],
          answerIndex: 1,
          explanation: '자연을 세심하게 관찰해 실용적인 인간의 혁신에 영감을 얻는 기술(observe nature to inspire practical human innovation)입니다.'
        },
        {
          id: 'rc10-q2',
          typeLabel: '세부 내용',
          prompt: '물총새 부리를 본뜬 고속열차 앞부분이 거둔 성과는?',
          options: [
            '승객 좌석 수 두 배 증가',
            '소음 감소, 공기 저항 축소 및 전력 절약',
            '티켓 가격 50% 인하',
            '터널 건설 기간 단축'
          ],
          answerIndex: 1,
          explanation: '터널 진입 시 소음을 줄이고(enter tunnels quietly), 공기 저항 감소와 상당한 전력 절약 효과를 얻었습니다.'
        }
      ]
    },
    {
      id: 'read-csat-11',
      packId: 'csat',
      level: '고1·수능 기본',
      category: '심리 · 습관',
      title: 'Why Tiny Habits Beat Big Resolutions',
      keyVocab: ['resolution', 'overwhelming', 'consistent', 'momentum', 'achieve'],
      passageEn: [
        'At the start of every semester, students often make ambitious resolutions like studying four extra hours every single day. Unfortunately, huge goals can feel overwhelming after a tiring week, leading many people to quit completely.',
        'Behavior experts recommend starting with tiny habits that take less than five minutes, such as reviewing five vocabulary cards right after dinner. Small daily wins build steady momentum and help learners achieve impressive long-term results.'
      ],
      passageKo: [
        '매 학기 초 학생들은 매일 네 시간씩 추가로 공부하겠다는 야심 찬 결심을 하곤 한다. 안타깝게도 너무 큰 목표는 지친 한 주를 보낸 뒤 부담스럽게 느껴져 많은 이들이 완전히 포기하게 만든다.',
        '행동 전문가들은 저녁 식사 직후 영단어 카드 5장 복습하기처럼 5분도 걸리지 않는 아주 작은 습관으로 시작하라고 권한다. 매일의 작은 성공이 꾸준한 추진력을 만들어 장기적으로 놀라운 결과를 이루도록 돕는다.'
      ],
      questions: [
        {
          id: 'rc11-q1',
          typeLabel: '요지 파악',
          prompt: '윗글의 핵심 주장으로 가장 알맞은 것은?',
          options: [
            '처음부터 하루 4시간 이상 무리하게 목표를 세워야 성공한다.',
            '5분 이내의 작은 습관을 꾸준히 쌓는 것이 장기 목표 달성에 효과적이다.',
            '방학 동안에는 모든 학습 계획을 중단하고 쉬는 것이 좋다.',
            '계획표는 친구들과 경쟁하며 매일 바꾸어야 한다.'
          ],
          answerIndex: 1,
          explanation: '부담스러운 큰 결심보다 5분 이내의 작은 습관(tiny habits)이 꾸준한 추진력을 만든다는 내용입니다.'
        },
        {
          id: 'rc11-q2',
          typeLabel: '세부 내용',
          prompt: '글에서 제시된 작은 습관의 구체적인 예시는?',
          options: [
            '새벽 4시에 일어나 10km 달리기',
            '저녁 식사 직후 단어 카드 5장 복습하기',
            '주말마다 도서관에서 책 3권 완독하기',
            '매일 영어 소설 한 장씩 필사하기'
          ],
          answerIndex: 1,
          explanation: '2문단에 "reviewing five vocabulary cards right after dinner"라고 예시가 제시되어 있습니다.'
        }
      ]
    },
    {
      id: 'read-csat-12',
      packId: 'csat',
      level: '고1·수능 중급',
      category: '천문 · 환경',
      title: 'Protecting Dark Skies from Light Pollution',
      keyVocab: ['artificial', 'disrupt', 'wildlife', 'conserve', 'galaxy'],
      passageEn: [
        'Bright streetlights make modern cities feel safe at night, yet excessive artificial light creates serious light pollution. Today, a large majority of city residents can no longer see the Milky Way galaxy from their own neighborhoods.',
        'Wasted upward light also disrupts migrating birds and nocturnal insects that depend on natural darkness. By installing shielded lamps that point downward and turning off empty office lights, communities can conserve energy while protecting both wildlife and starry skies.'
      ],
      passageKo: [
        '밝은 가로등은 밤에도 현대 도시를 안전하게 느끼도록 하지만, 과도한 인공 조명은 심각한 빛 공해를 일으킨다. 오늘날 대다수 도시 주민들은 더 이상 자기 동네에서 은하수를 볼 수 없다.',
        '위쪽으로 낭비되는 빛은 자연의 어둠에 의존하는 철새와 야행성 곤충에게도 혼란을 준다. 아래쪽을 향하는 차광 등을 설치하고 빈 사무실 불을 끔으로써 지역 사회는 에너지를 절약하면서도 야생동물과 별이 빛나는 밤하늘을 지킬 수 있다.'
      ],
      questions: [
        {
          id: 'rc12-q1',
          typeLabel: '내용 일치',
          prompt: '빛 공해를 줄이기 위해 글에서 제안한 해결책은?',
          options: [
            '도시의 모든 가로등을 완전히 철거하기',
            '아래를 비추는 차광 등 설치 및 빈 사무실 소등하기',
            '밤에 하늘을 향해 더 밝은 레이저 조명 켜기',
            '철새 이동 경로에 거대한 유리 벽 세우기'
          ],
          answerIndex: 1,
          explanation: '마지막 문장에서 아래를 향하는 차광 등(shielded lamps that point downward) 설치와 빈 사무실 소등을 제안합니다.'
        },
        {
          id: 'rc12-q2',
          typeLabel: '세부 내용',
          prompt: '과도한 인공 조명이 부정적 영향을 주는 대상으로 언급된 것은?',
          options: [
            '철새와 야행성 곤충',
            '바다 깊은 곳의 산호초',
            '지하철 선로와 교량',
            '태양광 발전 패널'
          ],
          answerIndex: 0,
          explanation: '2문단에서 "disrupts migrating birds and nocturnal insects"라고 명시되어 있습니다.'
        }
      ]
    },
    // === TOEIC +4 (total 6) ===
    {
      id: 'read-toeic-3',
      packId: 'toeic',
      level: '토익 Part 7 공지',
      category: '기업 공지 · 친환경 물류',
      title: 'Eco-Friendly Packaging Initiative',
      keyVocab: ['initiative', 'packaging', 'recyclable', 'shipment', 'reduce'],
      passageEn: [
        'To All Logistics Staff: Starting May 1, GreenBox Supply will replace all plastic foam fillers with 100% recyclable paper cushions across our domestic shipment centers.',
        'This initiative will reduce packaging waste by forty percent each year without increasing shipping costs. Please attend a brief fifteen-minute demonstration at your packing station this Thursday morning to learn the new sealing guidelines.'
      ],
      passageKo: [
        '물류팀 전 직원 귀하: 5월 1일부터 그린박스 서플라이는 국내 배송 센터 전반의 모든 플라스틱 폼 충전재를 100% 재활용 가능한 종이 완충재로 교체합니다.',
        '이 정책은 배송비를 올리지 않고도 매년 포장 폐기물을 40% 줄여 줄 것입니다. 새로운 밀봉 지침을 익히기 위해 이번 목요일 오전 담당 포장 구역에서 열리는 15분간의 간단한 시연에 참석해 주세요.'
      ],
      questions: [
        {
          id: 'rt3-q1',
          typeLabel: '목적 파악',
          prompt: '이 사내 공지의 주된 목적은 무엇인가?',
          options: [
            '배송 요금 인상 계획 안내',
            '친환경 종이 완충재 도입 및 시연 참석 안내',
            '해외 지사 신규 채용 공고',
            '물류 창고 임시 휴업 통보'
          ],
          answerIndex: 1,
          explanation: '5월 1일부터 재활용 종이 완충재로 교체하는 정책과 목요일 오전 시연 참석을 알리는 공지입니다.'
        },
        {
          id: 'rt3-q2',
          typeLabel: '세부 내용',
          prompt: '직원들이 이번 목요일 오전에 해야 할 일은?',
          options: [
            '새 배송 트럭 운전 면허 갱신하기',
            '15분간 진행되는 새 밀봉 지침 시연 참석하기',
            '고객에게 직접 사과 이메일 보내기',
            '기존 플라스틱 재고 가격 할인 판매하기'
          ],
          answerIndex: 1,
          explanation: '"attend a brief fifteen-minute demonstration... to learn the new sealing guidelines"라고 안내했습니다.'
        }
      ]
    },
    {
      id: 'read-toeic-4',
      packId: 'toeic',
      level: '토익 Part 7 안내문',
      category: '마케팅 · 멤버십 안내',
      title: 'Customer Loyalty Program Upgrade',
      keyVocab: ['loyalty', 'eligible', 'redeem', 'complimentary', 'purchase'],
      passageEn: [
        'Dear Valued Member: We are excited to announce major improvements to our Horizon Rewards program. Beginning next month, members will earn two points for every dollar spent on online or in-store purchases.',
        'Customers who accumulate at least five hundred points become eligible for complimentary express delivery and early access to seasonal sales. Points never expire as long as your account remains active once a year.'
      ],
      passageKo: [
        '소중한 회원님께: 호라이즌 리워즈 프로그램의 대대적인 개선 소식을 전해 드리게 되어 기쁩니다. 다음 달부터 회원님께서는 온라인 또는 매장 구매 시 1달러당 2포인트를 적립받게 됩니다.',
        '500포인트 이상을 누적한 고객께는 무료 특급 배송과 시즌 세일 사전 입장 자격이 주어집니다. 포인트는 1년에 한 번 이상 계정 활동이 유지되는 한 절대 소멸되지 않습니다.'
      ],
      questions: [
        {
          id: 'rt4-q1',
          typeLabel: '세부 내용',
          prompt: '500포인트 이상 누적한 회원이 받는 혜택은?',
          options: [
            '연회비 전액 면제',
            '무료 특급 배송 및 시즌 세일 사전 입장',
            '매월 현금 50달러 환급',
            '모든 상품 평생 50% 할인'
          ],
          answerIndex: 1,
          explanation: '"eligible for complimentary express delivery and early access to seasonal sales"라고 명시되어 있습니다.'
        },
        {
          id: 'rt4-q2',
          typeLabel: '조건 확인',
          prompt: '적립된 포인트가 소멸되지 않기 위한 조건은?',
          options: [
            '매주 최소 한 번 이상 매장 방문',
            '1년에 한 번 이상 계정 활동 유지',
            '친구 3명 이상 신규 추천',
            '신용카드 자동 결제 등록'
          ],
          answerIndex: 1,
          explanation: '"as long as your account remains active once a year"라고 조건을 명시했습니다.'
        }
      ]
    },
    {
      id: 'read-toeic-5',
      packId: 'toeic',
      level: '토익 Part 7 사내 메일',
      category: 'IT 보안 · 규정 준수',
      title: 'Annual IT Security Audit Notice',
      keyVocab: ['mandatory', 'verify', 'password', 'compliance', 'deadline'],
      passageEn: [
        'From: IT Operations Team. To maintain strict data security compliance, all employees must complete a mandatory password update before 5:00 PM this Friday.',
        'Please make sure your new password includes at least ten characters and avoids reusing previous combinations. Staff members who need assistance verifying their two-factor login app may visit the IT Help Desk on the third floor.'
      ],
      passageKo: [
        '발신: IT 운영팀. 엄격한 데이터 보안 규정 준수를 유지하기 위해 모든 직원은 이번 주 금요일 오후 5시까지 의무 비밀번호 변경을 완료해야 합니다.',
        '새 비밀번호는 최소 10자 이상으로 구성하고 이전 조합을 재사용하지 않도록 해 주세요. 2단계 로그인 앱 확인에 도움이 필요한 직원께서는 3층 IT 헬프 데스크를 방문해 주시기 바랍니다.'
      ],
      questions: [
        {
          id: 'rt5-q1',
          typeLabel: '마감 기한',
          prompt: '직원들이 비밀번호 변경을 완료해야 하는 마감 시각은?',
          options: [
            '이번 주 수요일 정오',
            '이번 주 금요일 오후 5시',
            '다음 주 월요일 오전 9시',
            '이번 달 말일 자정'
          ],
          answerIndex: 1,
          explanation: '"before 5:00 PM this Friday"라고 명시되어 있습니다.'
        },
        {
          id: 'rt5-q2',
          typeLabel: '세부 내용',
          prompt: '2단계 로그인 앱 확인에 도움이 필요할 때 방문할 곳은?',
          options: [
            '1층 로비 안내 데스크',
            '2층 인사팀 사무실',
            '3층 IT 헬프 데스크',
            '지하 1층 물류 창고'
          ],
          answerIndex: 2,
          explanation: '"visit the IT Help Desk on the third floor"라고 안내했습니다.'
        }
      ]
    },
    {
      id: 'read-toeic-6',
      packId: 'toeic',
      level: '토익 Part 7 보도자료',
      category: '경영 · 사업 확장',
      title: 'Regional Distribution Hub Opens in Busan',
      keyVocab: ['distribution', 'capacity', 'expedite', 'local', 'revenue'],
      passageEn: [
        'BUSAN — Pacific Tech Logistics officially opened its new automated distribution hub near Busan Port yesterday. The facility doubles the company\'s storage capacity and will expedite next-day delivery across southern Korea.',
        'Company executives expect the expansion to create over one hundred twenty local jobs and boost annual revenue by fifteen percent within two years.'
      ],
      passageKo: [
        '부산 — 퍼시픽 테크 로지스틱스가 어제 부산항 인근에 새로운 자동화 물류 허브를 공식 개장했다. 이 시설은 회사의 보관 수용력을 두 배로 늘리며 남부 지역 전역의 익일 배송을 앞당길 예정이다.',
        '회사 경영진은 이번 확장이 120개 이상의 지역 일자리를 창출하고 2년 내에 연간 매출을 15% 끌어올릴 것으로 기대하고 있다.'
      ],
      questions: [
        {
          id: 'rt6-q1',
          typeLabel: '세부 내용',
          prompt: '부산 신규 물류 허브 개장으로 기대되는 효과가 아닌 것은?',
          options: [
            '보관 수용력 두 배 확대',
            '남부 지역 익일 배송 신속화',
            '120개 이상 지역 일자리 창출',
            '본사 사무실 해외 이전'
          ],
          answerIndex: 3,
          explanation: '본사 해외 이전은 보도자료에 언급되지 않았습니다.'
        },
        {
          id: 'rt6-q2',
          typeLabel: '수치 확인',
          prompt: '경영진이 2년 내 예상하는 연간 매출 증가율은?',
          options: [
            '5%',
            '10%',
            '15%',
            '40%'
          ],
          answerIndex: 2,
          explanation: '"boost annual revenue by fifteen percent within two years"라고 명시했습니다.'
        }
      ]
    },
    // === CONVERSATION +4 (total 6) ===
    {
      id: 'read-conv-3',
      packId: 'conv',
      level: '실전 회화 독해',
      category: '야외 활동 · 문자 대화',
      title: 'Planning a Saturday Hiking Trip',
      keyVocab: ['trail', 'weather', 'pack', 'meet up', 'refreshing'],
      passageEn: [
        'Minho: Hey Jisu! The weather forecast says this Saturday will be sunny and cool. Are you still up for hiking Bukhansan Trail?',
        'Jisu: Definitely! I really need some fresh air after sitting at my desk all week. Let\'s meet up at Exit 2 of the subway station at eight thirty, and I\'ll pack extra water bottles and sandwiches for both of us.'
      ],
      passageKo: [
        '민호: 지수야! 일기예보 보니까 이번 토요일 맑고 선선하대. 북한산 등산로 가기로 한 거 여전히 괜찮지?',
        '지수: 당연하지! 일주일 내내 책상에 앉아 있었더니 신선한 공기가 정말 필요해. 8시 30분에 지하철역 2번 출구에서 만나자, 내가 우리 둘 다 마실 여분 물병이랑 샌드위치 챙겨 갈게.'
      ],
      questions: [
        {
          id: 'rcv3-q1',
          typeLabel: '세부 내용',
          prompt: '두 사람이 토요일에 만나기로 한 시간과 장소는?',
          options: [
            '오전 7시 30분, 학교 정문',
            '오전 8시 30분, 지하철역 2번 출구',
            '오전 9시, 공원 주차장',
            '정오 12시, 카페 앞'
          ],
          answerIndex: 1,
          explanation: '"meet up at Exit 2 of the subway station at eight thirty"라고 약속했습니다.'
        },
        {
          id: 'rcv3-q2',
          typeLabel: '내용 이해',
          prompt: '지수가 등산을 위해 챙겨 가겠다고 한 것은?',
          options: [
            '등산 스틱과 카메라',
            '여분 물병과 샌드위치',
            '우산과 여벌 재킷',
            '손전등과 지도'
          ],
          answerIndex: 1,
          explanation: '"I\'ll pack extra water bottles and sandwiches for both of us"라고 말했습니다.'
        }
      ]
    },
    {
      id: 'read-conv-4',
      packId: 'conv',
      level: '실전 회화 독해',
      category: '문화 교류 · 블로그',
      title: 'Welcoming an Exchange Student',
      keyVocab: ['exchange', 'comfortable', 'culture', 'curious', 'memorable'],
      passageEn: [
        'Last spring, our family hosted Leo, a high school exchange student from Canada, for two weeks. At first I felt nervous about speaking English every day, but Leo was friendly and curious about everything in Korea.',
        'We shared homemade kimchi fried rice, visited a traditional market, and laughed whenever we taught each other funny slang words. Hosting him turned out to be the most memorable experience of my entire year.'
      ],
      passageKo: [
        '지난봄 우리 가족은 캐나다에서 온 고등학생 교환학생 레오를 2주 동안 홈스테이로 맞이했다. 처음에는 매일 영어로 말해야 해서 긴장되었지만, 레오는 친절했고 한국의 모든 것에 호기심이 많았다.',
        '우리는 집에서 만든 김치볶음밥을 나눠 먹고 전통 시장에 갔으며, 서로 재미있는 유행어를 가르쳐 줄 때마다 크게 웃었다. 그를 맞이한 일은 결국 내 한 해 중 가장 기억에 남는 경험이 되었다.'
      ],
      questions: [
        {
          id: 'rcv4-q1',
          typeLabel: '심경 변화',
          prompt: '글쓴이의 심경 변화로 가장 적절한 것은?',
          options: [
            '긴장됨 → 즐겁고 기억에 남음',
            '지루함 → 매우 화가 남',
            '자신감 넘침 → 크게 실망함',
            '외로움 → 불안하고 두려움'
          ],
          answerIndex: 0,
          explanation: '처음에는 긴장(nervous)했지만 함께 어울리며 가장 기억에 남는 경험(most memorable experience)으로 바뀌었습니다.'
        },
        {
          id: 'rcv4-q2',
          typeLabel: '세부 내용',
          prompt: '글쓴이와 레오가 함께한 활동이 아닌 것은?',
          options: [
            '김치볶음밥 나눠 먹기',
            '전통 시장 방문하기',
            '서로 재미있는 유행어 알려 주기',
            '캐나다로 함께 비행기 여행 가기'
          ],
          answerIndex: 3,
          explanation: '캐나다로 함께 여행을 간 것은 지문에 언급되지 않았습니다.'
        }
      ]
    },
    {
      id: 'read-conv-5',
      packId: 'conv',
      level: '실전 회화 독해',
      category: '일상 · 요리 도전',
      title: 'My First Homemade Tomato Pasta',
      keyVocab: ['recipe', 'ingredient', 'simmer', 'proud', 'worthwhile'],
      passageEn: [
        'I used to think cooking dinner was too complicated, so I always ordered delivery food on weekends. Yesterday, however, I decided to follow a simple online recipe to make tomato garlic pasta from scratch.',
        'After chopping fresh tomatoes and letting the sauce simmer slowly, the whole kitchen smelled amazing. My parents gave it two thumbs up, and cleaning the dishes felt totally worthwhile because I felt so proud.'
      ],
      passageKo: [
        '나는 예전에 저녁 요리가 너무 복잡하다고 생각해서 주말마다 늘 배달 음식을 시켜 먹었다. 하지만 어제는 간단한 온라인 레시피를 따라 처음부터 직접 토마토 마늘 파스타를 만들어 보기로 결심했다.',
        '신선한 토마토를 썰고 소스를 천천히 끓이자 주방 전체에 근사한 냄새가 퍼졌다. 부모님께서 엄지척을 두 개나 날려 주셨고, 너무 뿌듯해서 설거지하는 것조차 완전히 보람 있게 느껴졌다.'
      ],
      questions: [
        {
          id: 'rcv5-q1',
          typeLabel: '내용 일치',
          prompt: '글쓴이가 어제 처음으로 직접 만든 음식은?',
          options: [
            '토마토 마늘 파스타',
            '크림 버섯 리조또',
            '해물 볶음 우동',
            '치즈 감자 피자'
          ],
          answerIndex: 0,
          explanation: '"make tomato garlic pasta from scratch"라고 명시되어 있습니다.'
        },
        {
          id: 'rcv5-q2',
          typeLabel: '어휘 문맥',
          prompt: '글에서 "two thumbs up"이 뜻하는 바로 가장 알맞은 것은?',
          options: [
            '재료가 부족하다는 신호',
            '아주 훌륭하다는 최고의 칭찬',
            '음식이 너무 맵다는 경고',
            '두 그릇 더 주문하라는 요청'
          ],
          answerIndex: 1,
          explanation: '"give two thumbs up"은 양손 엄지를 치켜세우며 아주 훌륭하다고 칭찬하는 일상 표현입니다.'
        }
      ]
    },
    {
      id: 'read-conv-6',
      packId: 'conv',
      level: '실전 회화 독해',
      category: '학교 생활 · 동아리',
      title: 'Joining the Weekend Animal Shelter Club',
      keyVocab: ['volunteer', 'shelter', 'reliable', 'rewarding', 'responsibility'],
      passageEn: [
        'Are you looking for a meaningful weekend activity? Our school volunteer club visits the local animal shelter every second Saturday morning to walk dogs, refill water bowls, and clean cozy cages.',
        'You do not need any prior experience—just a reliable attitude and genuine care for animals. Many members say watching shy puppies wag their tails is the most rewarding part of their week.'
      ],
      passageKo: [
        '의미 있는 주말 활동을 찾고 있나요? 우리 학교 봉사 동아리는 둘째 주 토요일 아침마다 지역 동물 보호소를 방문해 강아지를 산책시키고 물그릇을 채우며 아늑한 우리를 청소합니다.',
        '사전 경험은 전혀 필요 없으며, 믿음직한 태도와 동물을 향한 진심 어린 마음만 있으면 됩니다. 많은 부원들은 수줍던 강아지들이 꼬리를 흔드는 모습을 보는 것이 일주일 중 가장 보람찬 순간이라고 말합니다.'
      ],
      questions: [
        {
          id: 'rcv6-q1',
          typeLabel: '세부 내용',
          prompt: '봉사 동아리가 동물 보호소를 방문하는 주기는?',
          options: [
            '매주 월요일 방과 후',
            '매월 둘째 주 토요일 아침',
            '매주 일요일 저녁',
            '방학 기간 중 매일'
          ],
          answerIndex: 1,
          explanation: '"every second Saturday morning"이라고 명시되어 있습니다.'
        },
        {
          id: 'rcv6-q2',
          typeLabel: '지원 자격',
          prompt: '동아리 가입에 필요한 조건으로 옳은 것은?',
          options: [
            '반려동물 훈련 자격증 필수',
            '사전 경험 없이도 믿음직한 태도와 동물 사랑',
            '고등학교 3학년 학생만 지원 가능',
            '매달 5만 원의 회비 납부'
          ],
          answerIndex: 1,
          explanation: '사전 경험은 필요 없고 믿음직한 태도와 동물에 대한 진심 어린 관심만 있으면 됩니다.'
        }
      ]
    }
  ];

  const EXTRA_LISTENING_ITEMS = [
    // === CSAT +6 (total 12) ===
    {
      id: 'lc-csat-7',
      packId: 'csat',
      level: '수능·내신 듣기 1번 유형',
      category: '목적 파악 (안내)',
      title: '학교 체육관 바닥 보수 공사 안내',
      prompt: '다음을 듣고, 여자가 하는 말의 목적으로 가장 적절한 것을 고르세요.',
      script: [
        {
          speaker: 'W',
          speakerLabel: '체육 선생님',
          en: 'Attention, students. Our school gym floor will be repainted and polished starting next Monday through Wednesday to prevent slipping during basketball games.',
          ko: '학생 여러분 주목해 주세요. 농구 경기 중 미끄러짐을 방지하기 위해 다음 주 월요일부터 수요일까지 학교 체육관 바닥 도색 및 광택 공사가 진행됩니다.'
        },
        {
          speaker: 'W',
          speakerLabel: '체육 선생님',
          en: 'During those three days, all physical education classes will be held on the outdoor track instead. Please bring comfortable running shoes and a water bottle.',
          ko: '그 사흘 동안 모든 체육 수업은 야외 트랙에서 진행됩니다. 편안한 운동화와 물병을 챙겨 와 주세요.'
        }
      ],
      options: [
        '신규 농구 동아리 부원 모집 홍보',
        '체육관 바닥 공사에 따른 체육 수업 장소 변경 안내',
        '학교 운동회 날짜 연기 공지',
        '체육복 공동 구매 신청 마감 안내'
      ],
      answerIndex: 1,
      explanation: '월~수 체육관 바닥 보수 공사로 인해 체육 수업을 야외 트랙에서 진행함을 알리는 안내입니다.'
    },
    {
      id: 'lc-csat-8',
      packId: 'csat',
      level: '수능·내신 듣기 숫자 계산형',
      category: '금액 계산 (대화)',
      title: '미술관 기념품 할인 구매 계산',
      prompt: '대화를 듣고, 여자가 지불할 최종 금액을 고르세요.',
      script: [
        { speaker: 'M', speakerLabel: '매장 직원', en: 'Welcome to the Art Museum Gift Shop. Did you find everything you were looking for?', ko: '미술관 기념품점에 오신 것을 환영합니다. 찾으시던 물건은 다 고르셨나요?' },
        { speaker: 'W', speakerLabel: '관람객', en: 'Yes! I would like two art postcard sets and one canvas tote bag, please.', ko: '네! 미술 엽서 세트 두 개랑 캔버스 에코백 하나 주세요.' },
        { speaker: 'M', speakerLabel: '매장 직원', en: 'Each postcard set is ten dollars, and the tote bag is twenty dollars. That comes to forty dollars total.', ko: '엽서 세트는 개당 10달러이고, 에코백은 20달러입니다. 총 40달러입니다.' },
        { speaker: 'W', speakerLabel: '관람객', en: 'Great! I also have today\'s museum admission ticket, which gives a twenty percent discount, right?', ko: '좋아요! 오늘 미술관 입장권도 있는데, 20% 할인이 되죠?' },
        { speaker: 'M', speakerLabel: '매장 직원', en: 'That is right! With twenty percent off, I will ring that up for you now.', ko: '맞습니다! 20% 할인 적용해서 지금 바로 계산해 드리겠습니다.' }
      ],
      options: [
        '$24',
        '$28',
        '$32',
        '$36'
      ],
      answerIndex: 2,
      explanation: '엽서 2세트($10×2=$20) + 에코백 1개($20) = $40이며, 입장권 20% 할인($8 차감)을 적용하면 최종 금액은 $32입니다.'
    },
    {
      id: 'lc-csat-9',
      packId: 'csat',
      level: '수능·내신 듣기 할 일 파악',
      category: '할 일 파악 (대화)',
      title: '과학 발표 슬라이드와 대본 분담',
      prompt: '대화를 듣고, 남자가 지금 바로 할 일로 가장 적절한 것을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '여학생', en: 'Minjun, our solar energy presentation is tomorrow morning. Have you finished checking the data charts?', ko: '민준아, 우리 태양 에너지 발표가 내일 아침이야. 데이터 차트 확인은 끝났어?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Yes, all the charts look accurate! I already inserted them into the slides. What about the opening script?', ko: '응, 차트는 다 정확해! 슬라이드에도 이미 넣어 뒀어. 도입부 대본은 어때?' },
        { speaker: 'W', speakerLabel: '여학생', en: 'I am polishing the script right now, so could you print five handouts for the judges before the copy room closes?', ko: '내가 지금 대본 다듬고 있으니까, 복사기가 닫기 전에 심사위원용 유인물 5부 출력해 줄 수 있어?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Sure thing! I will head over to the copy room and print them right away.', ko: '물론이지! 지금 바로 복사실로 가서 출력할게.' }
      ],
      options: [
        '데이터 차트 숫자 다시 계산하기',
        '발표 도입부 대본 새로 작성하기',
        '복사실에서 심사위원용 유인물 5부 출력하기',
        '태양광 패널 모형 새로 조립하기'
      ],
      answerIndex: 2,
      explanation: '남학생이 "head over to the copy room and print them right away"라고 답했으므로 유인물 5부를 출력할 예정입니다.'
    },
    {
      id: 'lc-csat-10',
      packId: 'csat',
      level: '수능·내신 듣기 담화 요지',
      category: '요지 파악 (라디오 강연)',
      title: '아침 식사가 오전 수업 집중력에 미치는 영향',
      prompt: '라디오 강연을 듣고, 화자가 강조하는 핵심 요지를 고르세요.',
      script: [
        {
          speaker: 'M',
          speakerLabel: '영양 전문가',
          en: 'Many teenagers skip breakfast to sleep ten extra minutes, believing it saves energy for school. In reality, your brain runs low on glucose after a long night of rest.',
          ko: '많은 청소년들이 10분 더 자려고 아침을 거르며 학교 갈 체력을 아낀다고 생각합니다. 실제로는 긴 밤 휴식 뒤 뇌의 포도당이 부족해집니다.'
        },
        {
          speaker: 'M',
          speakerLabel: '영양 전문가',
          en: 'Eating even a light meal—such as boiled eggs, yogurt, or fruit—steadies blood sugar and sharply improves morning focus and memory during first-period classes.',
          ko: '삶은 달걀이나 요거트, 과일처럼 가벼운 식사라도 챙겨 먹으면 혈당이 안정되어 1교시 수업 중 집중력과 기억력이 눈에 띄게 높아집니다.'
        }
      ],
      options: [
        '아침을 굶고 10분 더 자는 것이 1교시 집중에 가장 좋다.',
        '가벼운 아침 식사가 오전 수업의 집중력과 기억력을 크게 높인다.',
        '저녁 식사를 거르면 아침에 포도당 수치가 자동으로 오른다.',
        '단 음료를 많이 마실수록 기억력이 오래 유지된다.'
      ],
      answerIndex: 1,
      explanation: '가벼운 아침 식사가 혈당을 안정시켜 오전 집중력과 기억력을 높여 준다는 것이 핵심 요지입니다.'
    },
    {
      id: 'lc-csat-11',
      packId: 'csat',
      level: '수능·내신 듣기 세부 불일치',
      category: '세부 내용 파악 (안내)',
      title: '시험 기간 학교 도서관 연장 운영 안내',
      prompt: '안내 방송을 듣고, 도서관 연장 운영 내용과 일치하지 않는 것을 고르세요.',
      script: [
        {
          speaker: 'W',
          speakerLabel: '사서 선생님',
          en: 'Hello, students. To support your final exam preparation, the school library will stay open until nine PM from Monday to Thursday next week.',
          ko: '안녕하세요, 학생 여러분. 기말고사 준비를 돕기 위해 다음 주 월요일부터 목요일까지 학교 도서관을 밤 9시까지 연장 운영합니다.'
        },
        {
          speaker: 'W',
          speakerLabel: '사서 선생님',
          en: 'Silent reading seats on the second floor can be reserved through the library kiosk. Please remember that snacks are not allowed inside, though sealed water bottles are fine.',
          ko: '2층 정숙 열람석은 도서관 키오스크에서 예약할 수 있습니다. 밀폐된 물병은 괜찮지만 간식 반입은 금지되니 꼭 기억해 주세요.'
        }
      ],
      options: [
        '다음 주 월요일부터 목요일까지 밤 9시까지 연장 운영한다.',
        '2층 정숙 열람석은 도서관 키오스크에서 예약할 수 있다.',
        '밀폐된 물병은 도서관 안에 가지고 들어갈 수 있다.',
        '시험 기간에는 도서관 안에서 간단한 간식 섭취가 허용된다.'
      ],
      answerIndex: 3,
      explanation: '"snacks are not allowed inside"라고 명시했으므로 간식 섭취는 금지입니다.'
    },
    {
      id: 'lc-csat-12',
      packId: 'csat',
      level: '수능·내신 듣기 적절한 응답',
      category: '적절한 응답 (대화)',
      title: '비 오는 날 우산 함께 쓰고 하교하기',
      prompt: '대화를 듣고, 여자의 말에 대한 남자의 응답으로 가장 적절한 것을 고르세요.',
      script: [
        { speaker: 'M', speakerLabel: '남학생', en: 'Oh no, it started pouring rain! I checked the weather this morning, so I left my umbrella at home.', ko: '이런, 비가 쏟아지기 시작했네! 오늘 아침 날씨 보고 우산을 집에 두고 왔는데.' },
        { speaker: 'W', speakerLabel: '여학생', en: 'Don\'t worry, I have a huge umbrella today and we take the same bus home. Would you like to share mine to the bus stop?', ko: '걱정 마, 나 오늘 엄청 큰 우산 가져왔고 우리 집 가는 버스도 같잖아. 버스 정류장까지 같이 쓸래?' }
      ],
      options: [
        'That would be awesome! Thank you so much for saving me.',
        'Actually, I prefer walking in the snow during winter.',
        'The school bus already left two hours ago yesterday.',
        'Sure, I will lend you my umbrella when we arrive.'
      ],
      answerIndex: 0,
      explanation: '우산을 같이 쓰자는 친절한 제안에 고맙다고 수락하는 1번("That would be awesome! Thank you so much for saving me.")이 가장 자연스럽습니다.'
    },
    // === TOEIC +4 (total 6) ===
    {
      id: 'lc-toeic-3',
      packId: 'toeic',
      level: '토익 Part 3 대화',
      category: '물류 · 배송 대응',
      title: '거래처 샘플 배송 지연 해결',
      prompt: '대화를 듣고, 여자가 제안한 해결책을 고르세요.',
      script: [
        { speaker: 'M', speakerLabel: '영업 담당', en: 'Rachel, the fabric samples for our client in Osaka still haven\'t left the warehouse because of a customs form error.', ko: '레이철, 오사카 거래처로 보낼 원단 샘플이 통관 서류 오류 때문에 아직 창고에서 출발을 못 했대요.' },
        { speaker: 'W', speakerLabel: '물류 팀장', en: 'Oh, we need those samples there by Thursday morning. I will correct the form right now and upgrade the shipment to overnight air express.', ko: '이런, 목요일 오전까지는 도착해야 하는데요. 제가 지금 바로 서류를 수정하고 익일 항공 특송으로 업그레이드할게요.' },
        { speaker: 'M', speakerLabel: '영업 담당', en: 'Thanks a lot. I will email the client with the new tracking number once it ships.', ko: '정말 고마워요. 발송되면 제가 거래처에 새 운송장 번호를 이메일로 보낼게요.' }
      ],
      options: [
        '거래처 주문을 전면 취소한다.',
        '서류를 수정하고 익일 항공 특송으로 업그레이드한다.',
        '다음 주 배편으로 천천히 발송한다.',
        '직원이 직접 오사카에 가지 않고 사진만 보낸다.'
      ],
      answerIndex: 1,
      explanation: '여자는 서류를 수정한 뒤 익일 항공 특송(overnight air express)으로 업그레이드하겠다고 했습니다.'
    },
    {
      id: 'lc-toeic-4',
      packId: 'toeic',
      level: '토익 Part 3 대화',
      category: '마케팅 · 행사 준비',
      title: '신제품 출시 행사 좌석 및 다과 점검',
      prompt: '대화를 듣고, 두 사람이 추가로 준비하기로 한 것은 무엇인지 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '행사 기획자', en: 'Kevin, we just received thirty more RSVPs for Friday\'s product launch event. That brings the total to one hundred fifty guests.', ko: '케빈, 금요일 신제품 출시 행사 참석 회신이 방금 30명 더 들어왔어요. 총 150명이 되네요.' },
        { speaker: 'M', speakerLabel: '운영 매니저', en: 'That is wonderful news! Our main hall easily fits two hundred people, so seating is fine, but we should call the catering company to order extra refreshments.', ko: '정말 반가운 소식이네요! 메인 홀은 200명도 넉넉히 들어가니 좌석은 괜찮은데, 케이터링 업체에 전화해서 다과를 추가 주문해야겠어요.' },
        { speaker: 'W', speakerLabel: '행사 기획자', en: 'Good catch. I will call them before noon to add thirty more snack boxes.', ko: '잘 짚었어요. 정오 전에 전화해서 간식 박스 30개를 추가할게요.' }
      ],
      options: [
        '더 큰 행사장으로 장소 변경',
        '간식 박스 30개 추가 주문',
        '초대장 50장 인쇄 취소',
        '행사 날짜를 다음 주로 연기'
      ],
      answerIndex: 1,
      explanation: '좌석은 충분하지만 다과(refreshments)가 부족하므로 간식 박스 30개를 추가 주문하기로 했습니다.'
    },
    {
      id: 'lc-toeic-5',
      packId: 'toeic',
      level: '토익 Part 4 음성 안내',
      category: '고객센터 · 자동 응답',
      title: '전자제품 고객센터 운영 안내',
      prompt: '음성 안내를 듣고, 제품 수리 상태 확인을 위해 눌러야 할 번호를 고르세요.',
      script: [
        {
          speaker: 'A',
          speakerLabel: '자동 안내',
          en: 'Thank you for calling Nova Electronics Customer Care. Our representatives are available Monday through Friday from nine AM to six PM.',
          ko: '노바 전자 고객센터에 전화해 주셔서 감사합니다. 상담원은 월요일부터 금요일 오전 9시부터 오후 6시까지 연결 가능합니다.'
        },
        {
          speaker: 'A',
          speakerLabel: '자동 안내',
          en: 'Press one for new product orders, press two to check your repair status, or press three to speak with technical support.',
          ko: '신규 제품 주문은 1번, 수리 상태 확인은 2번, 기술 지원 상담은 3번을 눌러 주세요.'
        }
      ],
      options: [
        '1번',
        '2번',
        '3번',
        '0번'
      ],
      answerIndex: 1,
      explanation: '"press two to check your repair status"라고 안내했습니다.'
    },
    {
      id: 'lc-toeic-6',
      packId: 'toeic',
      level: '토익 Part 4 사내 공지',
      category: '인사 · 복지 안내',
      title: '연례 사내 건강검진 예약 마감 안내',
      prompt: '안내 방송을 듣고, 건강검진 예약과 관련해 사실인 것을 고르세요.',
      script: [
        {
          speaker: 'A',
          speakerLabel: '인사팀 안내',
          en: 'Reminder to all full-time staff: registration for this year\'s free annual health checkup closes next Friday, November 15.',
          ko: '정규직 전 직원 여러분께 알려 드립니다. 올해 무료 연례 건강검진 신청이 다음 주 금요일인 11월 15일에 마감됩니다.'
        },
        {
          speaker: 'A',
          speakerLabel: '인사팀 안내',
          en: 'Employees may select either our downtown partner clinic or the hospital near the west subway exit through the internal portal. Half a day of paid leave is provided on your checkup date.',
          ko: '직원 여러분은 사내 포털에서 시내 제휴 의원이나 서쪽 지하철 출구 인근 병원 중 선택하실 수 있습니다. 검진 당일에는 반차 유급 휴가가 제공됩니다.'
        }
      ],
      options: [
        '건강검진 비용의 절반은 직원이 부담한다.',
        '예약은 전화로만 신청할 수 있다.',
        '검진 당일 반차 유급 휴가가 제공된다.',
        '지정된 병원 한 곳에서만 검진이 가능하다.'
      ],
      answerIndex: 2,
      explanation: '"Half a day of paid leave is provided on your checkup date"라고 명시했습니다.'
    },
    // === CONVERSATION +4 (total 6) ===
    {
      id: 'lc-conv-3',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '여행 · 길 찾기',
      title: '지하철 환승하고 박물관 찾아가기',
      prompt: '대화를 듣고, 관광객이 국립박물관에 가기 위해 내려야 할 역과 출구를 고르세요.',
      script: [
        { speaker: 'M', speakerLabel: '관광객', en: 'Excuse me, could you tell me how to get to the National Museum from here?', ko: '실례합니다, 여기서 국립박물관에 어떻게 가는지 알려 주실 수 있나요?' },
        { speaker: 'W', speakerLabel: '시민', en: 'Sure! Take the Green Line for three stops and get off at Central Park Station.', ko: '물론이죠! 초록색 노선을 타고 세 정거장 가서 센트럴 파크 역에서 내리세요.' },
        { speaker: 'M', speakerLabel: '관광객', en: 'Got it. And which exit should I take?', ko: '알겠습니다. 몇 번 출구로 나가야 할까요?' },
        { speaker: 'W', speakerLabel: '시민', en: 'Go out Exit 4 and walk straight for five minutes. You can\'t miss the big glass entrance on your right.', ko: '4번 출구로 나가서 5분만 직진하세요. 오른편에 큰 유리 입구가 바로 보일 거예요.' }
      ],
      options: [
        '센트럴 파크 역 · 2번 출구',
        '센트럴 파크 역 · 4번 출구',
        '시청 역 · 4번 출구',
        '국립극장 역 · 1번 출구'
      ],
      answerIndex: 1,
      explanation: '센트럴 파크 역(Central Park Station)에서 내려 4번 출구(Exit 4)로 나가 직진하라고 안내했습니다.'
    },
    {
      id: 'lc-conv-4',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '일상 · 전화 예약',
      title: '치과 정기 검진 시간 변경 전화',
      prompt: '대화를 듣고, 남자가 변경한 새 치과 예약 시간을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '병원 직원', en: 'Bright Smile Dental Clinic, how may I help you?', ko: '브라이트 스마일 치과입니다. 무엇을 도와드릴까요?' },
        { speaker: 'M', speakerLabel: '환자', en: 'Hi, I have a cleaning appointment at two PM this Thursday, but my school club meeting got moved to that time. Could I reschedule?', ko: '안녕하세요, 이번 목요일 오후 2시에 스케일링 예약이 있는데 학교 동아리 회의가 그 시간으로 옮겨졌어요. 예약을 바꿀 수 있을까요?' },
        { speaker: 'W', speakerLabel: '병원 직원', en: 'Let me check. We have an opening on Thursday at four thirty PM or Friday at ten AM.', ko: '확인해 볼게요. 목요일 오후 4시 30분이나 금요일 오전 10시가 비어 있습니다.' },
        { speaker: 'M', speakerLabel: '환자', en: 'Thursday at four thirty PM works perfectly for me. Thank you!', ko: '목요일 오후 4시 30분이 딱 좋아요. 감사합니다!' }
      ],
      options: [
        '목요일 오후 2시',
        '목요일 오후 4시 30분',
        '금요일 오전 10시',
        '토요일 오전 11시'
      ],
      answerIndex: 1,
      explanation: '남자는 목요일 오후 4시 30분("Thursday at four thirty PM")으로 예약을 변경했습니다.'
    },
    {
      id: 'lc-conv-5',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '여가 · 영화관 대화',
      title: '주말 영화 예매와 좌석 고르기',
      prompt: '대화를 듣고, 두 사람이 고른 영화 상영 시간과 좌석 위치를 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '여학생', en: 'Let\'s watch the new space adventure movie! Should we pick the four PM show or the six thirty show?', ko: '새 우주 모험 영화 보자! 오후 4시 상영으로 할까, 6시 30분 상영으로 할까?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'The four PM show is almost sold out except the front row. Let\'s book the six thirty show so we can sit right in the middle.', ko: '4시 거는 맨 앞줄 빼고 거의 매진이네. 가운데 자리에 앉을 수 있게 6시 30분 거 예매하자.' },
        { speaker: 'W', speakerLabel: '여학생', en: 'Smart idea! That also gives us plenty of time to grab some caramel popcorn before it starts.', ko: '좋은 생각이야! 시작 전에 카라멜 팝콘 살 시간도 넉넉하겠다.' }
      ],
      options: [
        '오후 4시 · 맨 앞줄',
        '오후 4시 · 가운데 자리',
        '오후 6시 30분 · 가운데 자리',
        '오후 6시 30분 · 맨 뒷줄'
      ],
      answerIndex: 2,
      explanation: '오후 6시 30분 상영(six thirty show)의 가운데 자리(right in the middle)를 예매하기로 했습니다.'
    },
    {
      id: 'lc-conv-6',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '쇼핑 · 매장 교환',
      title: '운동화 사이즈 교환 요청하기',
      prompt: '대화를 듣고, 손님이 매장을 방문한 이유를 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '매장 직원', en: 'Hi! Welcome to RunFast Shoes. How can I help you today?', ko: '안녕하세요! 런패스트 슈즈에 오신 걸 환영합니다. 무엇을 도와드릴까요?' },
        { speaker: 'M', speakerLabel: '손님', en: 'I bought these running shoes yesterday, and I love the color, but they feel a bit tight around my toes. Could I exchange them for one size larger?', ko: '어제 이 운동화를 샀는데 색깔은 정말 마음에 드는데 발가락 쪽이 조금 꽉 끼어요. 한 치수 큰 걸로 교환할 수 있을까요?' },
        { speaker: 'W', speakerLabel: '매장 직원', en: 'Of course! Since you have the receipt and they haven\'t been worn outside, let me grab the larger size from the back right now.', ko: '물론이죠! 영수증도 있고 밖에서 신지 않으셨으니 지금 바로 창고에서 한 치수 큰 사이즈를 가져다드릴게요.' }
      ],
      options: [
        '운동화 색상을 다른 색으로 바꾸려고',
        '조금 꽉 끼는 운동화를 한 치수 큰 사이즈로 교환하려고',
        '끈이 떨어진 헌 운동화를 수선 맡기려고',
        '할인 쿠폰을 사용해 양말을 무료로 받으려고'
      ],
      answerIndex: 1,
      explanation: '발가락 쪽이 꽉 끼어 한 치수 큰 사이즈("one size larger")로 교환하기 위해 매장을 방문했습니다.'
    }
  ];

  const api = {
    EXTRA_READING_PASSAGES,
    EXTRA_LISTENING_ITEMS
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.ComprehensionBankExtra = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
