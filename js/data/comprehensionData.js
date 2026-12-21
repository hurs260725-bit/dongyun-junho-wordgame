(function (root) {
  'use strict';

  /**
   * Authentic English Reading Comprehension Passages (CSAT / TOEIC / Conversation)
   * Every sentence integrates seamlessly with the offline Hover Dictionary (MiniDict).
   */
  const READING_PASSAGES = [
    {
      id: 'read-csat-1',
      packId: 'csat',
      level: '고1·수능 기본',
      category: '인지심리 · 학습법',
      title: 'The Power of Spaced Repetition',
      keyVocab: ['consistent', 'inevitable', 'enhance', 'fundamental', 'retention'],
      passageEn: [
        'Many students try to memorize dozens of English words in a single night before an exam. Although cramming may help them recognize answers the next morning, rapid forgetting is almost inevitable within a few days.',
        'Cognitive scientists have found a much more effective method called spaced repetition. Instead of passive rereading, learners actively recall each word just before they are about to forget it—after ten minutes, one day, three days, and one week.',
        'This consistent routine strengthens neural pathways in the brain and greatly enhances long-term retention. Mastering a fundamental habit like daily ten-minute review often pays off far more than studying for five straight hours once a month.'
      ],
      passageKo: [
        '많은 학생들이 시험 전날 하룻밤 사이에 수십 개의 영어 단어를 암기하려고 한다. 벼락치기가 다음 날 아침 정답을 알아보는 데는 도움이 될 수 있지만, 며칠 안에 빠르게 잊어버리는 것은 거의 피할 수 없다.',
        '인지 과학자들은 간격 반복이라는 훨씬 더 효과적인 방법을 발견했다. 수동적으로 다시 읽기만 하는 대신, 학습자는 단어를 막 잊으려는 시점—10분 뒤, 1일 뒤, 3일 뒤, 1주일 뒤—에 능동적으로 단어를 떠올린다.',
        '이러한 꾸준한 루틴은 뇌의 신경 회로를 강화하고 장기 기억 유지력을 크게 높여 준다. 매일 10분 복습 같은 기본적인 습관을 익히는 것은 한 달에 한 번 다섯 시간 연속으로 공부하는 것보다 훨씬 큰 성과를 거두는 경우가 많다.'
      ],
      questions: [
        {
          id: 'rc1-q1',
          typeLabel: '주제 파악',
          prompt: '윗글의 주제로 가장 적절한 것은?',
          options: [
            '시험 전날 벼락치기가 집중력에 미치는 장점',
            '간격 반복과 능동적 인출이 장기 기억을 강화하는 원리',
            '하루에 100개 이상의 단어를 빠르게 외우는 암기법',
            '영어 시험에서 문법보다 듣기 평가가 더 중요한 이유'
          ],
          answerIndex: 1,
          explanation: '벼락치기의 한계를 지적하고, 간격 반복(spaced repetition)과 능동적 인출(actively recall)이 장기 기억(long-term retention)을 크게 높여 준다는 것이 글의 핵심 주제입니다.'
        },
        {
          id: 'rc1-q2',
          typeLabel: '세부 내용 일치',
          prompt: '윗글의 내용과 일치하지 않는 것은?',
          options: [
            '벼락치기로 외운 단어는 며칠 안에 빠르게 잊히기 쉽다.',
            '간격 반복은 단어를 막 잊기 직전에 다시 떠올리는 방식이다.',
            '수동적으로 여러 번 눈으로 읽기만 하는 것이 가장 효과적이다.',
            '매일 10분씩 꾸준히 복습하는 습관이 장기적으로 큰 성과를 낸다.'
          ],
          answerIndex: 2,
          explanation: '2문단에서 "Instead of passive rereading, learners actively recall..."이라고 했으므로, 수동적 재읽기가 아니라 능동적 인출이 효과적입니다.'
        },
        {
          id: 'rc1-q3',
          typeLabel: '어휘 문맥',
          prompt: '윗글에서 밑줄 친 표현 "pays off"의 문맥상 의미로 가장 알맞은 것은?',
          options: [
            '큰 비용이 들다',
            '좋은 성과를 거두다',
            '일정을 연기하다',
            '갑자기 중단되다'
          ],
          answerIndex: 1,
          explanation: '"pay off"는 노력이 좋은 결과·성과로 보답받다는 뜻의 핵심 구동사입니다.'
        }
      ]
    },
    {
      id: 'read-csat-2',
      packId: 'csat',
      level: '고1·수능 중급',
      category: '환경 · 도시 생태',
      title: 'Why Modern Cities Need Urban Forests',
      keyVocab: ['diverse', 'substantial', 'mitigate', 'sustain', 'vulnerable'],
      passageEn: [
        'As urban areas expand rapidly, concrete buildings and dark roads absorb intense sunlight and trap heat throughout the summer. This urban heat island effect makes city residents more vulnerable to extreme temperatures and increases electricity demand.',
        'Planting diverse trees along streets and parks offers a practical solution. Urban forests provide natural shade, release cool moisture into the air, and mitigate air pollution by filtering harmful particles.',
        'Beyond lowering temperatures, green spaces bring together neighbors from different backgrounds and reduce daily stress. Therefore, city planners view urban forests not as extra decoration, but as a substantial investment to sustain healthy communities.'
      ],
      passageKo: [
        '도시 지역이 빠르게 확장되면서 콘크리트 건물과 어두운 도로는 강한 햇빛을 흡수하고 여름 내내 열기를 가둔다. 이러한 도시 열섬 현상은 도시 주민들을 극심한 기온에 더 취약하게 만들고 전력 수요를 증가시킨다.',
        '거리와 공원에 다양한 나무를 심는 것은 실용적인 해결책을 제공한다. 도시 숲은 자연 그늘을 만들고, 시원한 수분을 공기 중으로 방출하며, 유해 입자를 걸러 내어 대기 오염을 완화한다.',
        '기온을 낮추는 것을 넘어, 녹지 공간은 서로 다른 배경을 가진 이웃들을 한자리에 모으고 일상의 스트레스를 줄여 준다. 따라서 도시 계획가들은 도시 숲을 단순한 추가 장식이 아니라 건강한 공동체를 유지하기 위한 실질적인 투자로 본다.'
      ],
      questions: [
        {
          id: 'rc2-q1',
          typeLabel: '요지 파악',
          prompt: '윗글의 필자가 주장하는 바로 가장 적절한 것은?',
          options: [
            '도시 숲은 단순한 미관용이 아니라 건강한 도시를 위한 필수 투자이다.',
            '콘크리트 건물을 모두 철거하고 시골로 이주해야 한다.',
            '여름철 전력 소비를 줄이기 위해 에어컨 사용을 금지해야 한다.',
            '도시 공원에는 한 가지 종류의 나무만 통일해서 심는 것이 좋다.'
          ],
          answerIndex: 0,
          explanation: '마지막 문장("not as extra decoration, but as a substantial investment to sustain healthy communities")에 필자의 핵심 주장이 명확히 드러납니다.'
        },
        {
          id: 'rc2-q2',
          typeLabel: '내용 이해',
          prompt: '도시 숲이 제공하는 혜택으로 글에 언급되지 않은 것은?',
          options: [
            '자연 그늘과 수분 방출을 통한 기온 완화',
            '유해 입자 여과를 통한 대기 오염 감소',
            '이웃 간의 교류 촉진과 일상 스트레스 완화',
            '대중교통 요금 인하 및 도로 교통량 자동 통제'
          ],
          answerIndex: 3,
          explanation: '대중교통 요금 인하나 도로 교통량 통제는 지문에 언급되지 않았습니다.'
        }
      ]
    },
    {
      id: 'read-csat-3',
      packId: 'csat',
      level: '고1·수능 중급',
      category: '미디어 리터러시',
      title: 'Checking Online Sources Critically',
      keyVocab: ['credible', 'verify', 'distort', 'objective', 'coherent'],
      passageEn: [
        'Every day, teenagers encounter hundreds of headlines and short video clips on social media. Because emotional stories spread faster than calm facts, sensational posts can easily distort how readers understand complex issues.',
        'Before sharing an alarming claim, smart readers pause to verify where the information comes from. Checking whether an article cites a credible institution, original data, or multiple objective experts takes less than two minutes.',
        'Developing this critical mindset does not mean doubting everything. Rather, it helps students separate solid evidence from rumors and build coherent arguments of their own.'
      ],
      passageKo: [
        '매일 청소년들은 소셜 미디어에서 수백 개의 헤드라인과 짧은 영상 클립을 접한다. 감정적인 이야기가 차분한 사실보다 더 빨리 퍼지기 때문에, 자극적인 게시물은 독자가 복잡한 문제를 이해하는 방식을 쉽게 왜곡할 수 있다.',
        '충격적인 주장을 공유하기 전에, 현명한 독자는 그 정보가 어디에서 왔는지 검증하기 위해 잠시 멈춘다. 기사가 신뢰할 만한 기관, 원본 데이터, 또는 여러 객관적 전문가를 인용하는지 확인하는 데는 2분도 걸리지 않는다.',
        '이러한 비판적 사고방식을 기른다고 해서 모든 것을 의심해야 하는 것은 아니다. 오히려 학생들이 탄탄한 증거와 소문을 구분하고 자신만의 논리 정연한 주장을 세우도록 돕는다.'
      ],
      questions: [
        {
          id: 'rc3-q1',
          typeLabel: '제목 추론',
          prompt: '윗글의 제목으로 가장 적절한 것은?',
          options: [
            'How to Make Viral Short Videos on Social Media',
            'Smart Habits for Verifying Online Information',
            'Why Paper Newspapers Disappeared Forever',
            'The History of International News Agencies'
          ],
          answerIndex: 1,
          explanation: '소셜 미디어의 자극적 정보에 휩쓸리지 않고 출처와 근거를 검증하는 현명한 습관을 다루므로 "Smart Habits for Verifying Online Information"이 가장 적절합니다.'
        },
        {
          id: 'rc3-q2',
          typeLabel: '빈칸 추론',
          prompt: '글의 흐름상, 자극적인 게시물을 공유하기 전에 독자가 해야 할 행동으로 가장 적절한 것은?',
          options: [
            '즉시 친구들에게 링크를 전달한다.',
            '정보의 출처와 신뢰할 만한 근거를 2분 안에 확인한다.',
            '모든 온라인 기사를 무조건 거짓으로 단정한다.',
            '제목만 읽고 댓글에 감정을 표현한다.'
          ],
          answerIndex: 1,
          explanation: '2문단에서 공유 전 잠시 멈추어 신뢰할 만한 기관·원본 데이터·전문가 인용 여부를 확인하라고 조언합니다.'
        }
      ]
    },
    {
      id: 'read-csat-4',
      packId: 'csat',
      level: '고1·수능 심화',
      category: '과학 · 기술',
      title: 'How AI Tools Complement Human Creativity',
      keyVocab: ['indispensable', 'accelerate', 'innovative', 'comprehensive', 'perspective'],
      passageEn: [
        'Artificial intelligence tools can summarize long documents, translate foreign languages, and generate visual drafts in seconds. As these systems accelerate routine tasks, many people wonder whether human creativity will lose its value.',
        'However, real-world projects show that technology works best when it complements human judgment rather than replacing it. While software excels at finding patterns in huge datasets, humans bring empathy, ethical responsibility, and original perspective.',
        'In the coming decade, students who combine strong fundamental thinking with innovative digital tools will become indispensable problem solvers across science, art, and business.'
      ],
      passageKo: [
        '인공지능 도구는 긴 문서를 요약하고, 외국어를 번역하며, 시각적 초안을 몇 초 만에 생성할 수 있다. 이러한 시스템이 반복적인 업무를 가속화하면서, 많은 사람들이 인간의 창의성이 가치를 잃을지 궁금해한다.',
        '하지만 실제 프로젝트들은 기술이 인간의 판단을 대체하기보다 보완할 때 가장 잘 작동한다는 것을 보여 준다. 소프트웨어는 방대한 데이터에서 패턴을 찾는 데 뛰어나지만, 인간은 공감 능력, 윤리적 책임감, 그리고 독창적인 관점을 가져온다.',
        '앞으로 10년 동안 탄탄한 기본 사고력과 혁신적인 디지털 도구를 결합하는 학생들은 과학·예술·비즈니스 전반에서 없어서는 안 될 문제 해결자가 될 것이다.'
      ],
      questions: [
        {
          id: 'rc4-q1',
          typeLabel: '핵심 내용',
          prompt: '윗글에서 인공지능과 인간의 관계에 대한 필자의 관점은?',
          options: [
            '인공지능이 인간의 판단과 창의성을 완전히 대체할 것이다.',
            '기술이 인간의 판단을 보완하고 협력할 때 최고의 결과를 낸다.',
            '학생들은 디지털 도구 사용을 피하고 손으로만 작업해야 한다.',
            '소프트웨어는 데이터 패턴 분석보다 윤리적 판단에 더 뛰어나다.'
          ],
          answerIndex: 1,
          explanation: '2문단의 "technology works best when it complements human judgment rather than replacing it"이 핵심 관점입니다.'
        },
        {
          id: 'rc4-q2',
          typeLabel: '세부 정보',
          prompt: '글에서 인간이 지닌 강점으로 언급된 것이 아닌 것은?',
          options: [
            '공감 능력 (empathy)',
            '윤리적 책임감 (ethical responsibility)',
            '독창적인 관점 (original perspective)',
            '수초 만에 방대한 문서를 번역하는 속도'
          ],
          answerIndex: 3,
          explanation: '수초 만에 문서를 번역·요약하는 것은 인공지능 도구의 특징으로 언급되었습니다.'
        }
      ]
    },
    {
      id: 'read-toeic-1',
      packId: 'toeic',
      level: '토익 Part 7 기본',
      category: '사내 공지 · 이메일',
      title: 'Notice: Third-Floor Office Renovation',
      keyVocab: ['renovate', 'mandatory', 'accommodate', 'reimburse', 'deadline'],
      passageEn: [
        'To: All Staff Members. Please be advised that the main office on the third floor will undergo a scheduled renovation from May 12 to May 16 to upgrade lighting and meeting rooms.',
        'During this five-day period, employees in the marketing and finance departments are encouraged to work remotely. For staff who must visit the building, temporary desks have been arranged on the second floor to accommodate everyone comfortably.',
        'All remote-work internet receipts must be submitted to the accounting office by May 25 so the company can reimburse approved expenses promptly.'
      ],
      passageKo: [
        '수신: 전 직원. 조명과 회의실을 업그레이드하기 위해 3층 본 사무실이 5월 12일부터 5월 16일까지 예정된 리모델링을 진행함을 안내드립니다.',
        '이 5일간 마케팅 및 재무 부서 직원들은 재택근무가 권장됩니다. 건물에 반드시 방문해야 하는 직원들을 위해 2층에 모두가 편안히 이용할 수 있도록 임시 책상이 마련되어 있습니다.',
        '재택근무 인터넷 영수증은 회사가 승인된 비용을 신속히 환급할 수 있도록 5월 25일까지 회계팀에 제출해 주시기 바랍니다.'
      ],
      questions: [
        {
          id: 'rt1-q1',
          typeLabel: '목적 파악',
          prompt: '이 공지문의 주된 목적은 무엇인가?',
          options: [
            '신입 직원 채용 면접 일정을 발표하기 위해',
            '3층 사무실 리모델링 기간의 근무 안내를 전달하기 위해',
            '회계 부서의 사무실 영구 이전을 공지하기 위해',
            '새 회의실 예약 소프트웨어 사용법을 교육하기 위해'
          ],
          answerIndex: 1,
          explanation: '5월 12~16일 3층 사무실 리모델링 일정과 기간 중 재택근무·임시 좌석·경비 환급 마감일을 안내하는 공지문입니다.'
        },
        {
          id: 'rt1-q2',
          typeLabel: '세부 날짜',
          prompt: '재택근무 경비 환급(reimburse)을 위해 영수증을 제출해야 하는 마감일은?',
          options: [
            '5월 12일',
            '5월 16일',
            '5월 25일',
            '6월 1일'
          ],
          answerIndex: 2,
          explanation: '마지막 문장에 "submitted to the accounting office by May 25"라고 명시되어 있습니다.'
        }
      ]
    },
    {
      id: 'read-toeic-2',
      packId: 'toeic',
      level: '토익 Part 7 중급',
      category: '고객 안내 · 배송',
      title: 'Customer Update: Express Shipping & Warranty',
      keyVocab: ['expedite', 'warranty', 'complimentary', 'dispatch', 'confirmation'],
      passageEn: [
        'Dear Valued Customer, thank you for choosing BlueWave Electronics. Starting next Monday, all online orders placed before 2:00 PM will be dispatched from our central warehouse on the same business day.',
        'Customers who need urgent delivery can select our express option to expedite shipping within 24 hours. In addition, every laptop purchase now includes a complimentary two-year warranty covering mechanical repairs.',
        'Once your item leaves our warehouse, you will receive an email confirmation with a live tracking number.'
      ],
      passageKo: [
        '소중한 고객님께, BlueWave Electronics를 선택해 주셔서 감사합니다. 다음 주 월요일부터 오후 2시 이전에 접수된 모든 온라인 주문은 당일 영업일에 중앙 물류창고에서 발송됩니다.',
        '긴급 배송이 필요한 고객은 24시간 이내 배송을 앞당기는 특급 옵션을 선택할 수 있습니다. 또한 모든 노트북 구매 시 기계적 수리를 보장하는 무료 2년 보증이 기본 포함됩니다.',
        '상품이 창고에서 출고되면 실시간 배송 추적 번호가 담긴 확인 이메일을 받으실 수 있습니다.'
      ],
      questions: [
        {
          id: 'rt2-q1',
          typeLabel: '세부 내용',
          prompt: '당일 발송(same business day dispatch)을 받기 위한 주문 마감 시각은?',
          options: [
            '오전 10시 이전',
            '정오 12시 이전',
            '오후 2시 이전',
            '오후 6시 이전'
          ],
          answerIndex: 2,
          explanation: '첫 문단에 "orders placed before 2:00 PM will be dispatched... on the same business day"라고 명시되어 있습니다.'
        },
        {
          id: 'rt2-q2',
          typeLabel: '어휘 이해',
          prompt: '안내문에서 "complimentary two-year warranty"가 의미하는 것은?',
          options: [
            '유료 2년 연장 보험',
            '무료로 제공되는 2년 품질 보증',
            '칭찬 리뷰 작성 시 2년 할인권',
            '2주 이내 단순 변심 환불 정책'
          ],
          answerIndex: 1,
          explanation: '토익 최빈출 어휘 complimentary는 "무료의(free)"를 뜻하며, warranty는 "품질 보증"입니다.'
        }
      ]
    },
    {
      id: 'read-conv-1',
      packId: 'conv',
      level: '일상 회화 · 학교생활',
      category: '동아리 · 우정',
      title: 'Joining the High School Coding Club',
      keyVocab: ['figure out', 'keep up with', 'come up with', 'turn out', 'hang out'],
      passageEn: [
        'When Minho started high school, he felt nervous about joining the coding club because he had never built an app before. During the first week, it was tough to keep up with the faster students.',
        'Instead of giving up, Minho decided to hang out with his teammates after class and ask honest questions. Together, they figured out how to fix errors step by step and came up with a fun vocabulary game for freshmen.',
        'At the school festival, their project turned out to be the most popular booth. Minho realized that teamwork and steady practice really pay off.'
      ],
      passageKo: [
        '민호가 고등학교를 시작했을 때, 앱을 만들어 본 적이 없어서 코딩 동아리에 들어가는 것이 긴장되었다. 첫 주 동안에는 속도가 빠른 학생들을 따라잡기가 힘들었다.',
        '포기하는 대신 민호는 방과 후 팀원들과 어울리며 솔직하게 질문하기로 결심했다. 함께 단계별로 오류를 고치는 법을 알아냈고, 신입생을 위한 재미있는 영단어 게임을 떠올렸다.',
        '학교 축제에서 그들의 프로젝트는 가장 인기 있는 부스로 판명되었다. 민호는 팀워크와 꾸준한 연습이 정말 큰 결실을 맺는다는 것을 깨달았다.'
      ],
      questions: [
        {
          id: 'rcv1-q1',
          typeLabel: '심정 변화',
          prompt: '글에서 민호의 상황과 깨달음으로 가장 적절한 것은?',
          options: [
            '처음에는 긴장하고 힘들었지만, 팀워크와 연습으로 축제에서 큰 성공을 거두었다.',
            '코딩 동아리가 너무 쉬워서 일주일 만에 그만두었다.',
            '혼자서만 앱을 개발해 다른 팀원들과 갈등이 생겼다.',
            '축제 부스에 사람이 오지 않아 다음 학기에 주제를 바꾸었다.'
          ],
          answerIndex: 0,
          explanation: '처음에는 nervous하고 따라가기 tough했지만, 팀원들과 협력해 축제에서 가장 인기 있는 부스를 만들며 보람을 느꼈습니다.'
        },
        {
          id: 'rcv1-q2',
          typeLabel: '구동사 이해',
          prompt: '윗글의 "came up with"와 의미가 가장 가까운 것은?',
          options: [
            '취소했다',
            '아이디어를 떠올렸다',
            '연락이 끊겼다',
            '지각했다'
          ],
          answerIndex: 1,
          explanation: '"come up with"는 새로운 아이디어·계획·해결책을 떠올리다라는 필수 회화 구동사입니다.'
        }
      ]
    },
    {
      id: 'read-conv-2',
      packId: 'conv',
      level: '일상 회화 · 여가',
      category: '주말 계획 · 여행',
      title: 'A Rainy Day Change of Plans',
      keyVocab: ['look forward to', 'call off', 'cheer up', 'grab', 'make sense'],
      passageEn: [
        'Junho and his family had been looking forward to a Sunday mountain hike all week. However, heavy rain and thick fog arrived early in the morning, so they had to call off the outdoor trip for safety.',
        'At first, everyone felt disappointed. Then Junho suggested a smart backup plan: visiting the interactive science museum downtown and grabbing warm hot chocolate afterward.',
        'His idea made total sense and cheered everyone up right away. By the end of the afternoon, they agreed that the sudden change of plans had created an unforgettable weekend.'
      ],
      passageKo: [
        '준호와 가족은 일주일 내내 일요일 등산을 고대하고 있었다. 하지만 이른 아침부터 폭우와 짙은 안개가 몰려와 안전을 위해 야외 여행을 취소해야 했다.',
        '처음에는 모두가 실망했다. 그때 준호가 멋진 대안을 제안했다. 시내 체험형 과학관에 가고 나서 따뜻한 핫초코를 마시자는 것이었다.',
        '그의 아이디어는 완전히 일리가 있었고 모두의 기분을 단번에 북돋아 주었다. 오후가 끝날 무렵, 그들은 갑작스러운 계획 변경이 잊지 못할 주말을 만들었다는 데 동의했다.'
      ],
      questions: [
        {
          id: 'rcv2-q1',
          typeLabel: '원인 파악',
          prompt: '준호 가족이 원래 계획했던 등산을 취소(call off)한 이유는?',
          options: [
            '가족 중 한 명이 늦잠을 잤기 때문에',
            '아침부터 내린 폭우와 짙은 안개로 안전이 우려되어서',
            '등산로 입구에서 축제가 열려 길이 막혀서',
            '과학관 입장권 할인 마감일이 일요일이어서'
          ],
          answerIndex: 1,
          explanation: '1문단에 "heavy rain and thick fog arrived early in the morning, so they had to call off the outdoor trip for safety"라고 나와 있습니다.'
        },
        {
          id: 'rcv2-q2',
          typeLabel: '세부 내용',
          prompt: '준호가 제안한 대체 계획은 무엇인가?',
          options: [
            '집에서 하루 종일 영화만 보기',
            '시내 체험형 과학관 방문 후 따뜻한 핫초코 마시기',
            '비옷을 입고 산 정상까지 등산 강행하기',
            '다음 주말로 가족 모임 미루기'
          ],
          answerIndex: 1,
          explanation: '2문단에서 체험형 과학관 방문과 핫초코 마시기(grabbing warm hot chocolate)를 제안했습니다.'
        }
      ]
    }
  ];

  /**
   * Authentic English Listening Assessment Items (CSAT / TOEIC / Conversation)
   * Played cleanly via browser Web Speech TTS with multi-speaker pitch differentiation.
   */
  const LISTENING_ITEMS = [
    {
      id: 'lc-csat-1',
      packId: 'csat',
      level: '수능·내신 듣기 1번 유형',
      category: '목적 파악 (안내 방송)',
      title: '학교 도서관 야간 개방 안내',
      prompt: '다음 안내 방송을 듣고, 방송의 목적으로 가장 적절한 것을 고르세요.',
      script: [
        {
          speaker: 'A',
          speakerLabel: '안내 방송',
          en: 'Attention, students. Midterm exams are just two weeks away. Starting this Monday, the school library will remain open until nine PM on weekdays so that everyone has a quiet place to study.',
          ko: '학생 여러분 주목해 주세요. 중간고사가 단 2주 앞으로 다가왔습니다. 이번 주 월요일부터 모두가 조용히 공부할 공간을 가질 수 있도록 학교 도서관이 평일 밤 9시까지 개방됩니다.'
        },
        {
          speaker: 'A',
          speakerLabel: '안내 방송',
          en: 'Please remember to bring your student ID card when entering after five PM, and keep your phone on silent mode inside the reading hall.',
          ko: '오후 5시 이후 입장 시 학생증을 꼭 지참해 주시고, 열람실 안에서는 휴대폰을 무음 모드로 유지해 주세요.'
        }
      ],
      options: [
        '도서관 신간 도서 추천 목록을 홍보하려고',
        '중간고사 기간 도서관 연장 개방과 이용 수칙을 안내하려고',
        '학생증 분실 시 재발급 절차를 설명하려고',
        '도서관 리모델링으로 인한 임시 휴관을 공지하려고'
      ],
      answerIndex: 1,
      explanation: '중간고사를 앞두고 평일 밤 9시까지 도서관 연장 개방(remain open until nine PM)과 오후 5시 이후 학생증 지참·무음 수칙을 안내하고 있습니다.'
    },
    {
      id: 'lc-csat-2',
      packId: 'csat',
      level: '수능·내신 듣기 숫자 계산형',
      category: '금액 계산 (대화)',
      title: '과학관 입장권 할인 계산',
      prompt: '대화를 듣고, 남학생이 지불할 총 금액을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '매표소 직원', en: 'Welcome to the City Science Museum. How can I help you today?', ko: '시립 과학관에 오신 것을 환영합니다. 무엇을 도와드릴까요?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Hi! I would like two student tickets and one adult ticket, please.', ko: '안녕하세요! 학생 표 두 장과 성인 표 한 장 주세요.' },
        { speaker: 'W', speakerLabel: '매표소 직원', en: 'Sure. A student ticket is ten dollars, and an adult ticket is twenty dollars.', ko: '네. 학생 표는 10달러이고, 성인 표는 20달러입니다.' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Great. I also have a ten percent discount coupon on my phone. Can I use it?', ko: '좋아요. 제 휴대폰에 10퍼센트 할인 쿠폰도 있는데 사용할 수 있나요?' },
        { speaker: 'W', speakerLabel: '매표소 직원', en: 'Of course! That brings your total down by ten percent. You can tap your card right here.', ko: '물론이죠! 총액에서 10퍼센트 할인됩니다. 여기 카드를 대시면 됩니다.' }
      ],
      options: [
        '$30',
        '$36',
        '$40',
        '$44'
      ],
      answerIndex: 1,
      explanation: '학생 표 2장($10 × 2 = $20) + 성인 표 1장($20) = $40이며, 여기서 10% 할인($4 차감)을 적용하면 총 $36입니다.'
    },
    {
      id: 'lc-csat-3',
      packId: 'csat',
      level: '수능·내신 듣기 할 일 파악',
      category: '할 일 파악 (대화)',
      title: '영어 발표 자료 준비하기',
      prompt: '대화를 듣고, 남자가 대화 직후에 할 일로 가장 적절한 것을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '여학생', en: 'Junho, are we ready for tomorrow\'s English presentation on renewable energy?', ko: '준호야, 내일 재생 에너지 영어 발표 준비 다 됐어?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Almost! I finished writing the main script and checked all the key vocabulary.', ko: '거의 다 됐어! 본문 대본 작성을 끝냈고 핵심 어휘도 다 확인했어.' },
        { speaker: 'W', speakerLabel: '여학생', en: 'Awesome. I already added the charts to our slides. What about the short video clip?', ko: '멋지다. 나는 슬라이드에 도표를 이미 넣었어. 짧은 영상 클립은 어때?' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Oh, right! The video link broke earlier. I will find a working clip and insert it into slide five right now.', ko: '아 맞다! 아까 영상 링크가 끊겼어. 지금 바로 정상 작동하는 클립을 찾아서 5번 슬라이드에 넣을게.' }
      ],
      options: [
        '영어 발표 본문 대본 새로 작성하기',
        '슬라이드에 통계 도표 추가하기',
        '작동하는 영상 클립을 찾아 5번 슬라이드에 넣기',
        '선생님께 발표 날짜 연기 요청하기'
      ],
      answerIndex: 2,
      explanation: '마지막 대사에서 남자가 "I will find a working clip and insert it into slide five right now"라고 말했습니다.'
    },
    {
      id: 'lc-csat-4',
      packId: 'csat',
      level: '수능·내신 듣기 적절한 응답',
      category: '적절한 응답 (대화)',
      title: '갑작스러운 비와 우산 빌리기',
      prompt: '대화를 듣고, 여자의 마지막 말에 대한 남자의 응답으로 가장 적절한 것을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '여학생', en: 'Oh no! Look outside the window. It started pouring rain all of a sudden.', ko: '이런! 창밖을 봐. 갑자기 비가 쏟아지기 시작했어.' },
        { speaker: 'M', speakerLabel: '남학생', en: 'Really? The weather forecast this morning said it would stay sunny all afternoon.', ko: '정말? 오늘 아침 일기예보에서는 오후 내내 맑을 거라고 했는데.' },
        { speaker: 'W', speakerLabel: '여학생', en: 'I left my umbrella at home, and I have to walk to the bus station in ten minutes. What should I do?', ko: '나 우산을 집에 두고 왔는데 10분 뒤에 버스 정류장까지 걸어가야 해. 어떡하지?' }
      ],
      options: [
        'Don\'t worry. I have an extra folding umbrella in my backpack you can borrow.',
        'I already finished reading that novel yesterday afternoon.',
        'The bus station was built ten years ago near the park.',
        'You should turn off the lights before leaving the classroom.'
      ],
      answerIndex: 0,
      explanation: '우산이 없어 곤란해하는 친구에게 "걱정 마, 가방에 여분 접이식 우산이 있으니 빌려줄게"라고 답하는 1번이 가장 자연스럽습니다.'
    },
    {
      id: 'lc-csat-5',
      packId: 'csat',
      level: '수능·내신 듣기 담화 요지',
      category: '요지 파악 (라디오 담화)',
      title: '청소년의 수면과 기억력',
      prompt: '다음 라디오 강연을 듣고, 화자가 강조하는 핵심 내용으로 가장 적절한 것을 고르세요.',
      script: [
        {
          speaker: 'M',
          speakerLabel: '진행자',
          en: 'Welcome back to Teen Health Radio. Many high school students stay up past midnight looking at bright smartphone screens, thinking that extra hour will help them finish more tasks.',
          ko: '청소년 건강 라디오에 다시 오신 것을 환영합니다. 많은 고등학생들이 한 시간 더 깨어 있으면 과제를 더 끝낼 수 있을 거라 생각하며 자정이 넘도록 밝은 스마트폰 화면을 봅니다.'
        },
        {
          speaker: 'M',
          speakerLabel: '진행자',
          en: 'However, sleep research proves that the brain organizes and locks in newly learned vocabulary during deep sleep. Putting your phone away thirty minutes before bed and sleeping at least seven hours actually boosts next-day memory and focus.',
          ko: '하지만 수면 연구는 뇌가 깊은 잠을 자는 동안 새로 배운 어휘를 정리하고 고정한다는 것을 증명합니다. 잠들기 30분 전에 휴대폰을 치우고 최소 7시간 자는 것이 실제로 다음 날 기억력과 집중력을 높여 줍니다.'
        }
      ],
      options: [
        '자정 이후 스마트폰으로 단어를 외우면 암기력이 배가된다.',
        '잠들기 30분 전 스마트폰을 멀리하고 충분히 자는 것이 기억력과 집중력을 높인다.',
        '고등학생은 낮잠을 3시간 이상 자는 것이 가장 좋다.',
        '수면 시간과 어휘 기억 유지 사이에는 아무런 관련이 없다.'
      ],
      answerIndex: 1,
      explanation: '깊은 수면 중 뇌가 새 어휘를 정착시키므로, 취침 30분 전 휴대폰을 치우고 7시간 이상 자는 것이 기억력과 집중력을 높인다는 내용입니다.'
    },
    {
      id: 'lc-csat-6',
      packId: 'csat',
      level: '수능·내신 듣기 세부 불일치',
      category: '세부 내용 파악 (안내)',
      title: '가을 영어 말하기 대회 공지',
      prompt: '안내 방송을 듣고, 영어 말하기 대회에 관한 내용과 일치하지 않는 것을 고르세요.',
      script: [
        {
          speaker: 'W',
          speakerLabel: '선생님',
          en: 'Good morning, everyone. Our annual English Speech Contest will take place in the main auditorium on Friday, October 20, starting at two PM.',
          ko: '여러분 좋은 아침입니다. 연례 영어 말하기 대회가 10월 20일 금요일 오후 2시에 본 강당에서 열립니다.'
        },
        {
          speaker: 'W',
          speakerLabel: '선생님',
          en: 'Any freshman or sophomore may enter. Each participant will speak for three minutes on the topic of future technology. Please submit your application form online by this Wednesday.',
          ko: '1학년이나 2학년 학생 누구나 참가할 수 있습니다. 각 참가자는 미래 기술이라는 주제로 3분간 발표합니다. 이번 주 수요일까지 온라인으로 참가 신청서를 제출해 주세요.'
        }
      ],
      options: [
        '대회는 10월 20일 금요일 오후 2시에 본 강당에서 열린다.',
        '1학년과 2학년 학생이 참가할 수 있다.',
        '발표 주제는 미래 기술이며 발표 시간은 3분이다.',
        '참가 신청서는 종이 양식으로 교무실에 직접 제출해야 한다.'
      ],
      answerIndex: 3,
      explanation: '마지막 문장에서 "submit your application form online"이라고 했으므로 종이 제출이 아니라 온라인 제출입니다.'
    },
    {
      id: 'lc-toeic-1',
      packId: 'toeic',
      level: '토익 Part 3 대화',
      category: '비즈니스 일정 조율',
      title: '분기 예산 회의 일정 변경',
      prompt: '대화를 듣고, 두 사람이 예산 검토 회의를 언제 열기로 결정했는지 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '팀장', en: 'David, are we still on for the quarterly budget review tomorrow morning at ten?', ko: '데이비드, 내일 오전 10시 분기 예산 검토 회의 그대로 진행하나요?' },
        { speaker: 'M', speakerLabel: '담당자', en: 'Actually, our accounting director just called. Her flight from Singapore was delayed, so she will not arrive until noon.', ko: '사실 방금 회계 이사님이 전화하셨어요. 싱가포르발 항공편이 지연돼서 정오가 되어야 도착하신대요.' },
        { speaker: 'W', speakerLabel: '팀장', en: 'I see. Let\'s move the meeting to three PM tomorrow afternoon in Conference Room B instead.', ko: '알겠어요. 그럼 회의를 내일 오후 3시 B회의실로 옮기죠.' },
        { speaker: 'M', speakerLabel: '담당자', en: 'Sounds good. I will send an updated calendar invite to the whole team right away.', ko: '좋습니다. 지금 바로 팀 전체에 수정된 일정 초대장을 보내겠습니다.' }
      ],
      options: [
        '오늘 오후 3시',
        '내일 오전 10시',
        '내일 정오 12시',
        '내일 오후 3시'
      ],
      answerIndex: 3,
      explanation: '회계 이사 항공편 지연으로 내일 오전 10시 회의를 내일 오후 3시("three PM tomorrow afternoon")로 변경했습니다.'
    },
    {
      id: 'lc-toeic-2',
      packId: 'toeic',
      level: '토익 Part 4 공지',
      category: '사내 안내 방송',
      title: '신입 사원 오리엔테이션 장소 변경',
      prompt: '안내 방송을 듣고, 신입 사원들이 이동해야 할 장소와 제공되는 혜택을 고르세요.',
      script: [
        {
          speaker: 'A',
          speakerLabel: '사내 안내',
          en: 'Good morning, new employees. Due to air conditioning maintenance in Room 401, today\'s onboarding workshop has been moved to the Grand Hall on the second floor.',
          ko: '신입 사원 여러분 좋은 아침입니다. 401호 냉방기 점검으로 인해 오늘 신입 교육 워크숍이 2층 그랜드 홀로 변경되었습니다.'
        },
        {
          speaker: 'A',
          speakerLabel: '사내 안내',
          en: 'The session will still begin at nine thirty sharp, and a complimentary lunch will be served right after the morning briefing.',
          ko: '세션은 예정대로 9시 30분 정각에 시작하며, 오전 브리핑 직후 무료 점심 식사가 제공됩니다.'
        }
      ],
      options: [
        '401호 · 유료 카페 쿠폰',
        '2층 그랜드 홀 · 무료 점심 식사',
        '1층 로비 · 교통비 환급',
        '3층 회의실 · 무료 노트북 대여'
      ],
      answerIndex: 1,
      explanation: '장소는 2층 그랜드 홀(Grand Hall on the second floor)로 변경되었고, 무료 점심(complimentary lunch)이 제공됩니다.'
    },
    {
      id: 'lc-conv-1',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '카페 주문 (대화)',
      title: '카페에서 음료와 디저트 주문하기',
      prompt: '대화를 듣고, 손님이 최종적으로 주문한 내용을 고르세요.',
      script: [
        { speaker: 'W', speakerLabel: '바리스타', en: 'Hi there! What can I get started for you today?', ko: '안녕하세요! 오늘 어떤 메뉴로 준비해 드릴까요?' },
        { speaker: 'M', speakerLabel: '손님', en: 'Could I have a medium iced latte with less ice, please?', ko: '아이스 라떼 미디엄 사이즈로 얼음 적게 해서 한 잔 주시겠어요?' },
        { speaker: 'W', speakerLabel: '바리스타', en: 'Sure thing. Would you like to add any bakery items? Our blueberry muffins just came out of the oven.', ko: '물론이죠. 베이커리 메뉴도 추가하시겠어요? 블루베리 머핀이 방금 오븐에서 나왔어요.' },
        { speaker: 'M', speakerLabel: '손님', en: 'That sounds amazing! I\'ll grab one blueberry muffin to go as well.', ko: '정말 맛있겠네요! 블루베리 머핀도 하나 포장해 갈게요.' }
      ],
      options: [
        '따뜻한 아메리카노 1잔',
        '얼음 적은 아이스 라떼 미디엄 1잔 + 블루베리 머핀 1개',
        '아이스 라떼 라지 2잔 + 초콜릿 케이크',
        '블루베리 주스 1잔 (매장 이용)'
      ],
      answerIndex: 1,
      explanation: '얼음 적은 미디엄 아이스 라떼(medium iced latte with less ice)와 블루베리 머핀 1개(to go)를 주문했습니다.'
    },
    {
      id: 'lc-conv-2',
      packId: 'conv',
      level: '실전 회화 듣기',
      category: '일상 대화 · 적절한 응답',
      title: '시험 끝나고 친구와 약속 잡기',
      prompt: '대화를 듣고, 여자의 제안에 대한 남자의 응답으로 가장 자연스러운 것을 고르세요.',
      script: [
        { speaker: 'M', speakerLabel: '남학생', en: 'Finally, all our exams are over! I feel like a giant weight just lifted off my shoulders.', ko: '드디어 시험이 다 끝났다! 어깨에서 거대한 짐을 내려놓은 기분이야.' },
        { speaker: 'W', speakerLabel: '여학생', en: 'Same here! You studied super hard this month. Why don\'t we hang out this Saturday and celebrate with pizza?', ko: '나도 그래! 이번 달에 정말 열심히 공부했잖아. 이번 토요일에 같이 만나서 피자 먹으며 축하할까?' }
      ],
      options: [
        'Count me in! Let\'s meet at noon near the subway station.',
        'No thanks, I forgot to bring my science textbook to class.',
        'The midterm exam starts next Monday morning at nine.',
        'I think this backpack is too heavy to carry upstairs.'
      ],
      answerIndex: 0,
      explanation: '시험 종료를 축하하며 토요일에 피자를 먹자는 제안에 "나도 낄게(Count me in)! 정오에 지하철역 앞에서 만나자"라고 답하는 1번이 가장 자연스럽습니다.'
    }
  ];

  // Merge extended monthly pool (+16 reading, +14 listening -> 24 reading & 24 listening total!)
  let extraBank = null;
  if (typeof module !== 'undefined' && module.exports) {
    try { extraBank = require('./comprehensionBankExtra.js'); } catch (_) {}
  } else if (root.WordRecall && root.WordRecall.ComprehensionBankExtra) {
    extraBank = root.WordRecall.ComprehensionBankExtra;
  }
  if (extraBank) {
    if (Array.isArray(extraBank.EXTRA_READING_PASSAGES)) {
      READING_PASSAGES.push(...extraBank.EXTRA_READING_PASSAGES);
    }
    if (Array.isArray(extraBank.EXTRA_LISTENING_ITEMS)) {
      LISTENING_ITEMS.push(...extraBank.EXTRA_LISTENING_ITEMS);
    }
  }

  function getReadingPassages(packId) {
    if (!packId || packId === 'all') return READING_PASSAGES.slice();
    const matched = READING_PASSAGES.filter((p) => p.packId === packId);
    return matched.length > 0 ? matched : READING_PASSAGES.slice();
  }

  function getListeningItems(packId) {
    if (!packId || packId === 'all') return LISTENING_ITEMS.slice();
    const matched = LISTENING_ITEMS.filter((it) => it.packId === packId);
    return matched.length > 0 ? matched : LISTENING_ITEMS.slice();
  }

  /**
   * Monthly Edition Metadata (auto-rotates every calendar month on the 1st!)
   */
  function getMonthlyEditionInfo(nowDate) {
    const d = nowDate instanceof Date ? nowDate : new Date(nowDate || Date.now());
    const year = d.getFullYear();
    const month = d.getMonth() + 1; // 1..12
    const monthIndex = year * 12 + (month - 1);
    const nextMonthStart = new Date(year, d.getMonth() + 1, 1);
    const todayStart = new Date(year, d.getMonth(), d.getDate());
    const daysUntilNextUpdate = Math.max(1, Math.round((nextMonthStart.getTime() - todayStart.getTime()) / 86400000));
    const nextYear = nextMonthStart.getFullYear();
    const nextMonth = nextMonthStart.getMonth() + 1;
    return {
      year,
      month,
      monthIndex,
      label: `${year}년 ${month}월호`,
      nextUpdateDateKey: `${nextYear}-${String(nextMonth).padStart(2, '0')}-01`,
      daysUntilNextUpdate,
      totalReadingPool: READING_PASSAGES.length,
      totalListeningPool: LISTENING_ITEMS.length
    };
  }

  function buildMonthlyRotatedBatch(pool, batchSize, stageNum, nowDate) {
    const edition = getMonthlyEditionInfo(nowDate);
    const n = pool.length;
    if (n === 0) {
      return { edition, items: [], stage: 1, totalStages: 1, totalInPool: 0, batchSize };
    }
    const totalStages = Math.max(1, Math.ceil(n / batchSize));
    const monthlyStart = (edition.monthIndex * batchSize) % n;
    // Build cyclically rotated pool for this month
    const rotated = [];
    for (let i = 0; i < n; i++) {
      rotated.push(pool[(monthlyStart + i) % n]);
    }
    if (stageNum === 'all') {
      return { edition, items: rotated, stage: 'all', totalStages, totalInPool: n, batchSize };
    }
    const safeStage = Math.max(1, Math.min(totalStages, Number(stageNum) || 1));
    const startIdx = (safeStage - 1) * batchSize;
    const items = rotated.slice(startIdx, startIdx + batchSize);
    return { edition, items, stage: safeStage, totalStages, totalInPool: n, batchSize };
  }

  function getMonthlyReadingBatch(packId, stageNum, nowDate) {
    const pool = getReadingPassages(packId);
    const batchSize = (!packId || packId === 'all') ? 4 : (pool.length >= 12 ? 4 : 2);
    return buildMonthlyRotatedBatch(pool, batchSize, stageNum, nowDate);
  }

  function getMonthlyListeningBatch(packId, stageNum, nowDate) {
    const pool = getListeningItems(packId);
    const batchSize = (!packId || packId === 'all') ? 6 : (pool.length >= 12 ? 4 : 2);
    return buildMonthlyRotatedBatch(pool, batchSize, stageNum, nowDate);
  }

  const api = {
    READING_PASSAGES,
    LISTENING_ITEMS,
    getReadingPassages,
    getListeningItems,
    getMonthlyEditionInfo,
    getMonthlyReadingBatch,
    getMonthlyListeningBatch
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.ComprehensionData = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
