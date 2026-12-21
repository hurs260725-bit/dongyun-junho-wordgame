(function (root) {
  'use strict';

  const SAMPLE_CSV = [
    'word,phonetic,pos,meaning,exampleEn,exampleKo,collocations,etymology,synonyms,antonyms',
    'perseverance,/ˌpɜːr.səˈvɪr.əns/,명사,"인내, 끈기",Perseverance is the secret behind mastering 420 English words.,인내는 420개 영단어를 정복하는 비결이다.,show perseverance; great perseverance,per(끝까지) + severe(엄격하게) → 끝까지 버티는 끈기,persistence; tenacity,laziness; apathy',
    'scrutiny,/ˈskruː.tə.ni/,명사,"면밀한 조사, 정밀 검토",The new proposal came under intense public scrutiny.,새 제안은 대중의 면밀한 검토 대상이 되었다.,under scrutiny; close scrutiny,scrut(샅샅이 뒤지다) → 꼼꼼히 조사하는 것,inspection; examination,neglect; oversight',
    'alleviate,/əˈliː.vi.eɪt/,동사,"완화하다, 덜어 주다",Regular breaks help alleviate eye strain while studying.,규칙적인 휴식은 공부 중 눈의 피로를 완화하는 데 도움이 된다.,alleviate pain; alleviate stress,al(~로) + levi(가벼운) → 무거운 고통을 가볍게 덜어주다,ease; relieve; mitigate,worsen; aggravate'
  ].join('\n');

  const SAMPLE_JSON = JSON.stringify(
    [
      {
        word: 'ubiquitous',
        phonetic: '/juːˈbɪk.wə.təs/',
        pos: '형용사',
        meaning: '어디에나 있는, 아주 흔한',
        exampleEn: 'Smartphones have become ubiquitous in classrooms and cafes alike.',
        exampleKo: '스마트폰은 교실과 카페 어디에서나 흔히 볼 수 있게 되었다.',
        collocations: ['ubiquitous presence', 'become ubiquitous'],
        etymology: 'ubi(어디에나, 라틴어) → 곳곳에 존재하는',
        synonyms: ['omnipresent', 'everywhere'],
        antonyms: ['rare', 'scarce']
      },
      {
        word: 'pragmatic',
        phonetic: '/præɡˈmæt.ɪk/',
        pos: '형용사',
        meaning: '실용적인, 현실적인',
        exampleEn: 'She took a pragmatic approach by reviewing ten words during every bus ride.',
        exampleKo: '그녀는 버스 탈 때마다 10단어씩 복습하는 실용적인 접근을 택했다.',
        collocations: ['pragmatic approach', 'pragmatic solution'],
        etymology: 'pragma(행동/실제 일) → 이론보다 실제 효과를 중시하는',
        synonyms: ['practical', 'realistic'],
        antonyms: ['idealistic', 'impractical']
      }
    ],
    null,
    2
  );

  class LibraryController {
    constructor(app) {
      this.app = app;
      this.searchQuery = '';
      this.stageFilter = 'all';
      this.expandedId = null;
      this.activeTab = 'browse'; // 'browse' | 'import' | 'add' | 'backup'
      this.lastImportResult = null;
    }

    render(container, opts) {
      this.container = container;
      if (opts && opts.openImport) this.activeTab = 'import';

      const words = this.app.getActiveWords();
      const packMeta = root.WordRecall.WordPacks.WORD_PACKS[this.app.state.activePackId];
      const { escHtml } = root.WordRecall.UI;

      this.container.innerHTML = `
        <div class="page-header">
          <div>
            <h1>단어장 · 데이터 관리</h1>
            <p class="page-sub">현재 팩: <strong>${escHtml(packMeta.name)}</strong> (${words.length}개 단어) · 기존 420개 단어 CSV/JSON 가져오기 및 전체 학습 기록 백업</p>
          </div>
          <div class="tab-bar">
            <button type="button" class="tab-btn ${this.activeTab === 'browse' ? 'active' : ''}" data-lib-tab="browse">단어 목록 (${words.length})</button>
            <button type="button" class="tab-btn ${this.activeTab === 'import' ? 'active' : ''}" data-lib-tab="import">CSV/JSON 가져오기</button>
            <button type="button" class="tab-btn ${this.activeTab === 'add' ? 'active' : ''}" data-lib-tab="add">단어 직접 추가</button>
            <button type="button" class="tab-btn ${this.activeTab === 'backup' ? 'active' : ''}" data-lib-tab="backup">기록 백업·복원</button>
          </div>
        </div>
        <div id="library-tab-body"></div>
      `;

      this.container.querySelectorAll('[data-lib-tab]').forEach((btn) => {
        btn.addEventListener('click', () => {
          this.activeTab = btn.getAttribute('data-lib-tab');
          this.render(this.container);
        });
      });

      const body = this.container.querySelector('#library-tab-body');
      if (this.activeTab === 'browse') this.renderBrowse(body, words);
      else if (this.activeTab === 'import') this.renderImport(body);
      else if (this.activeTab === 'add') this.renderAddForm(body);
      else this.renderBackup(body, words);
    }

    renderBrowse(body, words) {
      const { escHtml, renderWordDetails } = root.WordRecall.UI;
      const SRS = root.WordRecall.SRS;
      const progMap = this.app.getActiveProgressMap();

      const q = this.searchQuery.trim().toLowerCase();
      const filtered = words.filter((w) => {
        const p = progMap[w.id] || SRS.createInitialProgress(w.id);
        if (this.stageFilter === 'intensive' && p.intensive !== true) return false;
        if (this.stageFilter === 'due' && !SRS.isWordDueNow(p)) return false;
        if (this.stageFilter === 'upcoming' && !SRS.isWordScheduledLaterToday(p)) return false;
        if (/^\d$/.test(this.stageFilter) && p.stage !== parseInt(this.stageFilter, 10)) return false;
        if (!q) return true;
        return (
          w.word.toLowerCase().includes(q) ||
          w.meaning.toLowerCase().includes(q) ||
          (w.etymology || '').toLowerCase().includes(q) ||
          (w.mnemonic || '').toLowerCase().includes(q)
        );
      });

      body.innerHTML = `
        <div class="panel-card">
          <div class="filter-bar">
            <input type="search" id="lib-search" class="text-input" placeholder="철자, 뜻, 어원, 연상 검색..." value="${escHtml(this.searchQuery)}" />
            <select id="lib-stage-filter" class="select-input">
              <option value="all" ${this.stageFilter === 'all' ? 'selected' : ''}>전체 단계 (${words.length})</option>
              <option value="due" ${this.stageFilter === 'due' ? 'selected' : ''}>지금 복습 가능</option>
              <option value="upcoming" ${this.stageFilter === 'upcoming' ? 'selected' : ''}>오늘 예정 (대기)</option>
              <option value="intensive" ${this.stageFilter === 'intensive' ? 'selected' : ''}>집중 공략 (진행 중)</option>
              ${SRS.STAGES.map((s) => `<option value="${s.stage}" ${this.stageFilter === String(s.stage) ? 'selected' : ''}>${s.label} 단계</option>`).join('')}
            </select>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-export-pack-csv">현재 팩 CSV 내보내기</button>
          </div>

          <div class="word-table-list">
            ${filtered.length === 0 ? '<div class="empty-inline">검색 조건에 맞는 단어가 없습니다.</div>' : filtered.map((w) => {
              const p = progMap[w.id] || SRS.createInitialProgress(w.id);
              const sDef = SRS.STAGES[p.stage || 0];
              const isOpen = this.expandedId === w.id;
              return `
                <div class="word-row-item ${isOpen ? 'expanded' : ''}">
                  <div class="word-row-summary" data-toggle-word="${escHtml(w.id)}">
                    <div class="w-col-main">
                      <span class="w-spelling">${escHtml(w.word)}</span>
                      <span class="w-phonetic">${escHtml(w.phonetic || '')}</span>
                      <span class="pos-tag">${escHtml(w.pos)}</span>
                      ${w.source === 'imported' ? '<span class="source-tag">가져옴</span>' : ''}
                      ${p.intensive ? '<span class="intensive-tag">집중공략</span>' : ''}
                    </div>
                    <div class="w-col-meaning">${escHtml(w.meaning)}</div>
                    <div class="w-col-meta">
                      <span class="stage-pill" style="--stage-color:${sDef.color}">${sDef.label}</span>
                      <span class="due-text">${escHtml(SRS.formatRelativeDue(p.nextReviewAt, p.stage))}</span>
                      <button type="button" class="icon-btn speak-inline" data-speak="${escHtml(w.word)}" title="발음 듣기">🔊</button>
                    </div>
                  </div>
                  ${isOpen ? `<div class="word-row-expand">${renderWordDetails(w, p)}</div>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;

      body.querySelector('#lib-search')?.addEventListener('input', (e) => {
        this.searchQuery = e.target.value;
        this.renderBrowse(body, words);
        const inp = body.querySelector('#lib-search');
        if (inp) {
          inp.focus();
          inp.setSelectionRange(inp.value.length, inp.value.length);
        }
      });

      body.querySelector('#lib-stage-filter')?.addEventListener('change', (e) => {
        this.stageFilter = e.target.value;
        this.renderBrowse(body, words);
      });

      body.querySelector('#btn-export-pack-csv')?.addEventListener('click', () => {
        const csv = root.WordRecall.Storage.exportPackWordsCsv(words);
        root.WordRecall.UI.downloadFile(`wordrecall_${this.app.state.activePackId}_words.csv`, csv, 'text/csv;charset=utf-8');
        root.WordRecall.UI.showToast('단어장 CSV 파일을 다운로드했습니다.', 'success');
      });

      body.querySelectorAll('.speak-inline').forEach((btn) => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          root.WordRecall.Speech.speak(btn.getAttribute('data-speak'), this.app.state.settings.ttsRate);
        });
      });

      body.querySelectorAll('[data-toggle-word]').forEach((row) => {
        row.addEventListener('click', () => {
          const id = row.getAttribute('data-toggle-word');
          this.expandedId = this.expandedId === id ? null : id;
          this.renderBrowse(body, words);
        });
      });
    }

    renderImport(body) {
      const { escHtml } = root.WordRecall.UI;
      body.innerHTML = `
        <div class="panel-card">
          <h3>기존 420개 단어 CSV / JSON 가져오기</h3>
          <p class="panel-desc">엑셀/구글시트에서 저장한 CSV 또는 JSON 파일을 불러오거나 아래에 직접 붙여넣으세요. 최소 <strong>word(철자)</strong>와 <strong>meaning(뜻)</strong> 열만 있어도 가져올 수 있습니다.</p>

          <div class="sample-download-row">
            <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-sample-csv">📄 샘플 CSV 다운로드</button>
            <button type="button" class="btn btn-secondary btn-sm" id="btn-dl-sample-json">📄 샘플 JSON 다운로드</button>
            <button type="button" class="btn btn-ghost btn-sm" id="btn-fill-sample">예시 데이터 3개 채워보기</button>
          </div>

          <div class="import-controls-grid">
            <div class="form-group">
              <label class="form-label" for="import-file-input">1) 파일 선택 (.csv, .json)</label>
              <input type="file" id="import-file-input" accept=".csv,.json,.txt" class="file-input" />
            </div>
            <div class="form-group">
              <label class="form-label" for="import-dup-policy">중복 단어 처리</label>
              <select id="import-dup-policy" class="select-input">
                <option value="skip">기존 단어 유지 (중복 건너뛰기)</option>
                <option value="overwrite">새 데이터로 덮어쓰기</option>
              </select>
            </div>
          </div>

          <div class="form-group">
            <label class="form-label" for="import-textarea">2) 또는 CSV / JSON 텍스트 직접 붙여넣기</label>
            <textarea id="import-textarea" class="code-textarea" rows="8" placeholder="word,meaning,pos,phonetic,exampleEn,exampleKo&#10;inevitable,피할 수 없는,형용사,/ɪnˈev.ɪ.tə.bəl/,Change is inevitable.,변화는 피할 수 없다."></textarea>
          </div>

          <div class="import-actions">
            <button type="button" class="btn btn-primary btn-lg" id="btn-run-import">현재 단어팩으로 가져오기</button>
          </div>

          ${this.lastImportResult ? `
            <div class="import-result-box">
              <strong>가져오기 완료:</strong>
              신규 추가 <b>${this.lastImportResult.addedCount}개</b> · 덮어쓰기 <b>${this.lastImportResult.updatedCount}개</b> · 중복 건너뜀 <b>${this.lastImportResult.skippedCount}개</b>
              ${this.lastImportResult.errors.length > 0 ? `<div class="tiny-warn">주의: ${escHtml(this.lastImportResult.errors.slice(0, 3).join(' / '))}</div>` : ''}
              <div class="import-next-cta">
                <span>이미 2주간 외웠던 단어라면 지금 바로 진단 모드로 분류해 복습 간격을 배정하세요!</span>
                <button type="button" class="btn btn-primary btn-sm" id="btn-after-import-diag">기존 단어 진단 모드로 이동</button>
              </div>
            </div>
          ` : ''}
        </div>
      `;

      body.querySelector('#btn-dl-sample-csv')?.addEventListener('click', () => {
        root.WordRecall.UI.downloadFile('wordrecall_sample_420_template.csv', '\uFEFF' + SAMPLE_CSV, 'text/csv;charset=utf-8');
      });
      body.querySelector('#btn-dl-sample-json')?.addEventListener('click', () => {
        root.WordRecall.UI.downloadFile('wordrecall_sample_template.json', SAMPLE_JSON, 'application/json;charset=utf-8');
      });
      body.querySelector('#btn-fill-sample')?.addEventListener('click', () => {
        const ta = body.querySelector('#import-textarea');
        if (ta) ta.value = SAMPLE_CSV;
      });

      body.querySelector('#import-file-input')?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const ta = body.querySelector('#import-textarea');
          if (ta) ta.value = String(reader.result || '');
          root.WordRecall.UI.showToast(`파일 "${file.name}"을 불러왔습니다. [가져오기] 버튼을 눌러 반영하세요.`, 'info');
        };
        reader.readAsText(file, 'utf-8');
      });

      body.querySelector('#btn-run-import')?.addEventListener('click', () => {
        const text = body.querySelector('#import-textarea')?.value || '';
        const policy = body.querySelector('#import-dup-policy')?.value || 'skip';
        const parsed = root.WordRecall.Storage.parseWordsImport(text);
        if (!parsed.ok) {
          root.WordRecall.UI.showToast(parsed.errors[0] || '가져오기 실패', 'error');
          return;
        }
        const res = root.WordRecall.Storage.importWordsIntoPack(
          this.app.state,
          this.app.state.activePackId,
          parsed.words,
          policy
        );
        this.lastImportResult = { ...res, errors: parsed.errors };
        const badges = root.WordRecall.Rewards.evaluateBadges(
          this.app.state.profile,
          this.app.getActiveWords().length,
          {}
        );
        for (const b of badges) root.WordRecall.UI.showToast(`배지 획득: ${b.icon} ${b.name}`, 'gold');
        this.app.save();
        this.app.updateHud();
        root.WordRecall.UI.showToast(`${res.addedCount}개 단어 추가 완료!`, 'success');
        this.render(this.container);
      });

      body.querySelector('#btn-after-import-diag')?.addEventListener('click', () => {
        this.app.navigate('diagnostic');
      });
    }

    renderAddForm(body) {
      body.innerHTML = `
        <div class="panel-card">
          <h3>단어 1개 직접 추가</h3>
          <form id="single-word-form" class="two-col-form">
            <div class="form-group">
              <label class="form-label">영단어 철자 *</label>
              <input type="text" name="word" class="text-input" required placeholder="예: resilient" />
            </div>
            <div class="form-group">
              <label class="form-label">한국어 뜻 *</label>
              <input type="text" name="meaning" class="text-input" required placeholder="예: 회복력이 있는" />
            </div>
            <div class="form-group">
              <label class="form-label">품사</label>
              <input type="text" name="pos" class="text-input" placeholder="예: 형용사, 동사, 명사" />
            </div>
            <div class="form-group">
              <label class="form-label">발음기호</label>
              <input type="text" name="phonetic" class="text-input" placeholder="예: /rɪˈzɪl.jənt/" />
            </div>
            <div class="form-group full-span">
              <label class="form-label">영어 예문</label>
              <input type="text" name="exampleEn" class="text-input" placeholder="예: Resilient students bounce back quickly from mistakes." />
            </div>
            <div class="form-group full-span">
              <label class="form-label">한글 예문 해석</label>
              <input type="text" name="exampleKo" class="text-input" placeholder="예: 회복력 있는 학생들은 실수에서 빠르게 다시 일어선다." />
            </div>
            <div class="form-group">
              <label class="form-label">연어 (세미콜론 ; 으로 구분)</label>
              <input type="text" name="collocations" class="text-input" placeholder="예: mentally resilient; resilient learner" />
            </div>
            <div class="form-group">
              <label class="form-label">파생 표현 (; 구분)</label>
              <input type="text" name="derivatives" class="text-input" placeholder="예: resilience (명사: 회복탄력성)" />
            </div>
            <div class="form-group">
              <label class="form-label">어원</label>
              <input type="text" name="etymology" class="text-input" placeholder="예: 라틴어 re-(다시) + salire(튀어 오르다)" />
            </div>
            <div class="form-group">
              <label class="form-label">암기 연상</label>
              <input type="text" name="mnemonic" class="text-input" placeholder="예: 용수철처럼 눌려도 다시 튀어 오르는" />
            </div>
            <div class="form-group">
              <label class="form-label">예문 빈칸 정답 (활용형이 다를 때만 입력)</label>
              <input type="text" name="clozeAnswer" class="text-input" placeholder="예: attributed (비워두면 자동 추출)" />
            </div>
            <div class="form-group">
              <label class="form-label">유의어 (; 구분)</label>
              <input type="text" name="synonyms" class="text-input" placeholder="예: adaptable; tough" />
            </div>
            <div class="form-group">
              <label class="form-label">반의어 (; 구분)</label>
              <input type="text" name="antonyms" class="text-input" placeholder="예: fragile; rigid" />
            </div>
            <div class="full-span">
              <button type="submit" class="btn btn-primary btn-lg">단어장에 추가</button>
            </div>
          </form>
        </div>
      `;

      body.querySelector('#single-word-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const raw = Object.fromEntries(fd.entries());
        const parsed = root.WordRecall.Storage.parseWordsImport(JSON.stringify([raw]), 'json');
        if (!parsed.ok) {
          root.WordRecall.UI.showToast('철자와 뜻을 입력해 주세요.', 'error');
          return;
        }
        const res = root.WordRecall.Storage.importWordsIntoPack(
          this.app.state,
          this.app.state.activePackId,
          parsed.words,
          'overwrite'
        );
        this.app.save();
        root.WordRecall.UI.showToast(
          res.addedCount > 0 ? `"${raw.word}" 단어를 추가했습니다.` : `"${raw.word}" 단어를 업데이트했습니다.`,
          'success'
        );
        e.target.reset();
        this.activeTab = 'browse';
        this.render(this.container);
      });
    }

    renderBackup(body) {
      const { escHtml } = root.WordRecall.UI;
      const curStudent = this.app.getCurrentStudent();
      const studentName = curStudent ? curStudent.name : '현재 학생';
      const totalStudents = (this.app.registry && this.app.registry.students && this.app.registry.students.length) || 1;
      body.innerHTML = `
        <div class="panel-card" style="margin-bottom:16px; border:1.5px solid #93C5FD; background:linear-gradient(135deg,#EFF6FF,#FFFFFF);">
          <h3>📦 전체 계정·관리자·보상 통합 이사/백업 (PC ↔ 스마트폰 · 주소 이동용)</h3>
          <p class="panel-desc">등록된 <strong>모든 학생(${totalStudents}명)의 계정·비밀번호·학습 기록</strong>과 <strong>관리자(admin) 비밀번호·보상 상품·교환 내역</strong>을 파일 1개로 통째로 옮깁니다. (예: <code>127.0.0.1</code> → GitHub Pages / 스마트폰)</p>
          <div class="inline-actions" style="flex-wrap:wrap; gap:10px; align-items:center;">
            <button type="button" class="btn btn-primary" id="btn-export-workspace">📦 전체 통합 백업 다운로드 (학생 ${totalStudents}명 + 관리자)</button>
            <label class="btn btn-secondary" style="cursor:pointer;">
              📥 전체 통합 백업 불러오기
              <input type="file" id="workspace-file-input" accept=".json" style="display:none;" />
            </label>
          </div>
        </div>

        <div class="diag-grid">
          <div class="panel-card">
            <h3>현재 학생(${escHtml(studentName)}) 학습 기록 JSON 내보내기</h3>
            <p class="panel-desc"><strong>${escHtml(studentName)}</strong> 학생 1명의 단어팩, 가져온 420개 단어, SRS 복습 단계, XP/레벨/코인/배지 기록만 개별 백업합니다.</p>
            <button type="button" class="btn btn-secondary" id="btn-export-backup">💾 현재 학생 기록만 다운로드</button>
          </div>

          <div class="panel-card">
            <h3>현재 학생(${escHtml(studentName)}) 학습 기록 JSON 복원하기</h3>
            <p class="panel-desc">개별 백업 파일 또는 전체 통합 백업 파일을 불러와 복원할 수 있습니다.</p>
            <input type="file" id="backup-file-input" accept=".json" class="file-input" />
            <div class="danger-zone">
              <h4>현재 학생 기록 초기화</h4>
              <p>테스트 후 현재 학생의 학습 진행만 처음 상태로 되돌리고 싶을 때 사용하세요.</p>
              <button type="button" class="btn btn-danger-soft btn-sm" id="btn-reset-all">현재 학생 학습 기록 초기화</button>
            </div>
          </div>
        </div>
      `;

      body.querySelector('#btn-export-workspace')?.addEventListener('click', () => {
        this.app.save();
        const json = root.WordRecall.Accounts.exportWorkspaceBundleJson(this.app.registry);
        const dateKey = root.WordRecall.SRS.getDateKey();
        root.WordRecall.UI.downloadFile(`dongyun_junho_ALL_backup_${dateKey}.json`, json, 'application/json;charset=utf-8');
        root.WordRecall.UI.showToast(`📦 전체 학생(${totalStudents}명) + 관리자 통합 백업 파일을 저장했습니다!`, 'success');
      });

      const handleWorkspaceRestore = (text) => {
        const res = root.WordRecall.Accounts.importWorkspaceBundleJson(text);
        if (!res.ok) {
          root.WordRecall.UI.showToast(res.error, 'error');
          return;
        }
        this.app.registry = res.registry;
        this.app.state = res.activeState;
        this.app.isLocked = false;
        this.app.isAdminSession = false;
        this.app.ensureDaily();
        this.app.updateHud();
        root.WordRecall.UI.showToast(`🎉 전체 학생 ${res.studentCount}명 + 관리자 설정이 그대로 복원되었습니다!`, 'success');
        this.app.navigate('dashboard');
      };

      body.querySelector('#workspace-file-input')?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => handleWorkspaceRestore(String(reader.result || ''));
        reader.readAsText(file, 'utf-8');
      });

      body.querySelector('#btn-export-backup')?.addEventListener('click', () => {
        const json = root.WordRecall.Storage.exportFullBackupJson(this.app.state);
        const dateKey = root.WordRecall.SRS.getDateKey();
        const safeName = studentName.replace(/[^a-zA-Z0-9가-힣_-]+/g, '_');
        root.WordRecall.UI.downloadFile(`wordrecall_${safeName}_backup_${dateKey}.json`, json, 'application/json;charset=utf-8');
        root.WordRecall.UI.showToast(`${studentName} 학생의 학습 기록 JSON 파일을 저장했습니다.`, 'success');
      });

      body.querySelector('#backup-file-input')?.addEventListener('change', (e) => {
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          const text = String(reader.result || '');
          // Auto-detect full workspace bundle even if dropped into single-student file picker!
          if (text.includes('"WordRecallWorkspaceBundle"')) {
            handleWorkspaceRestore(text);
            return;
          }
          const result = root.WordRecall.Storage.importFullBackupJson(text);
          if (!result.ok) {
            root.WordRecall.UI.showToast(result.error, 'error');
            return;
          }
          this.app.state = result.state;
          this.app.save();
          this.app.updateHud();
          root.WordRecall.UI.showToast('학습 기록을 성공적으로 복원했습니다!', 'success');
          this.app.navigate('dashboard');
        };
        reader.readAsText(file, 'utf-8');
      });

      body.querySelector('#btn-reset-all')?.addEventListener('click', () => {
        if (!window.confirm('정말로 모든 학습 진행 기록과 추가한 단어를 초기화할까요?')) return;
        this.app.state = root.WordRecall.Storage.createDefaultState();
        this.app.save();
        this.app.updateHud();
        root.WordRecall.UI.showToast('모든 기록을 초기화했습니다.', 'info');
        this.app.navigate('dashboard');
      });
    }
  }

  const api = { LibraryController, SAMPLE_CSV, SAMPLE_JSON };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  } else {
    root.WordRecall = root.WordRecall || {};
    root.WordRecall.Library = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
