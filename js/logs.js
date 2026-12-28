(function (global) {
  const Manalog = global.Manalog;

  let selectedQuickWeather = 'sunny';
  let selectedQuickEnergy = 4;
  let filterSubjectId = 'all';

  let modalState = {
    date: Manalog.todayISO(0),
    time: Manalog.nowTimeHM(),
    timeUnknown: false,
    subjectId: '',
    materialId: '',
    weather: 'sunny',
    clearTimerAfterSave: false
  };

  function renderEnergyPicker() {
    const wrap = document.getElementById('hw-energy-picker');
    wrap.innerHTML = '';
    for (let i = 1; i <= 5; i++) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `heart-btn ${i <= selectedQuickEnergy ? 'active' : ''}`;
      btn.innerHTML = `<svg width="17" height="17" viewBox="0 0 24 24" fill="currentColor"><path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z"/></svg>`;
      btn.addEventListener('click', () => { selectedQuickEnergy = i; renderEnergyPicker(); });
      wrap.appendChild(btn);
    }
  }

  function calculateStreak() {
    const dates = new Set(Manalog.data.logs.map(l => l.date));
    let streak = 0;
    let offset = dates.has(Manalog.todayISO(0)) ? 0 : -1;
    while (dates.has(Manalog.todayISO(offset))) { streak++; offset--; }
    return streak;
  }

  function sortLogsDesc(list) {
    return [...list].sort((a, b) => {
      const ka = `${a.date}_${a.startTime || '00:00'}_${String(a.createdAt || 0)}`;
      const kb = `${b.date}_${b.startTime || '00:00'}_${String(b.createdAt || 0)}`;
      return kb.localeCompare(ka);
    });
  }

  function renderLogItemHTML(log, showActions = false) {
    const sub = Manalog.getSubject(log.subjectId);
    const mat = Manalog.getMaterial(log.materialId);
    const w = Manalog.WEATHERS.find(x => x.id === log.weather);
    const timeDisplay = log.startTime ? `${log.date} ${log.startTime}` : `${log.date}（時刻不問）`;

    return `
      <div class="log-item" data-log-id="${log.id}">
        <div class="log-left">
          ${mat
            ? `<div class="book-thumb-mini">${Manalog.renderBookCoverElement(mat, 'book-cover-img')}</div>`
            : `<div style="width:10px;height:38px;border-radius:6px;background:${sub.color};flex-shrink:0;"></div>`}
          <div class="log-meta">
            <div class="log-top-row">
              <span class="subject-badge">
                <span class="subject-dot" style="background:${sub.color};"></span>
                ${Manalog.getIconSVG(sub.icon, 13, sub.color)}
                ${Manalog.escapeHTML(sub.name)}
              </span>
              ${mat ? `<span style="font-size:0.82rem;">${Manalog.escapeHTML(mat.title)}</span>` : ''}
              <span class="log-time-text">${timeDisplay}</span>
            </div>
            <div class="log-memo">${log.memo ? Manalog.escapeHTML(log.memo) : '<span style="opacity:0.55;">メモなし</span>'}</div>
          </div>
        </div>
        <div class="log-right">
          ${w ? `<span title="心の天気: ${w.label}" style="display:flex;align-items:center;">${Manalog.getWeatherSVG(w.id, 22)}</span>` : ''}
          <span class="log-duration">${Manalog.formatMinutes(log.durationMinutes)}</span>
          ${showActions ? `
            <button type="button" class="btn btn-icon btn-sm" data-action="edit-log" data-id="${log.id}" title="編集">✎</button>
            <button type="button" class="btn btn-icon btn-sm btn-danger" data-action="delete-log" data-id="${log.id}" title="削除">✕</button>
          ` : ''}
        </div>
      </div>`;
  }

  function syncLogModalButtons() {
    document.getElementById('log-date-btn').innerHTML = `<span class="picker-left">${modalState.date}</span><span class="picker-caret">▾</span>`;
    const timeBtn = document.getElementById('log-time-btn');
    timeBtn.disabled = modalState.timeUnknown;
    timeBtn.innerHTML = modalState.timeUnknown
      ? `<span class="picker-left" style="color:var(--text-muted);">時刻不問</span>`
      : `<span class="picker-left">${modalState.time}</span><span class="picker-caret">▾</span>`;

    if (modalState.materialId) {
      const m = Manalog.getMaterial(modalState.materialId);
      if (!m || m.subjectId !== modalState.subjectId) modalState.materialId = '';
    }
    Manalog.ui.setSubjectBtnLabel(document.getElementById('log-subject-btn'), modalState.subjectId, '科目を選択（必須）');
    Manalog.ui.setMaterialBtnLabel(document.getElementById('log-material-btn'), modalState.materialId);
  }

  Manalog.logs = {
    renderLogItemHTML,
    sortLogsDesc,

    init() {
      Manalog.buildWeatherPicker('hw-weather-picker', selectedQuickWeather, w => { selectedQuickWeather = w; });
      renderEnergyPicker();

      document.getElementById('btn-save-hw').addEventListener('click', () => {
        const note = document.getElementById('hw-note-input').value.trim();
        const entry = {
          id: Manalog.uid('hw'),
          date: Manalog.todayISO(0),
          time: Manalog.nowTimeHM(),
          weather: selectedQuickWeather,
          energy: selectedQuickEnergy,
          note: note || `${Manalog.WEATHERS.find(w => w.id === selectedQuickWeather)?.label || ''}な気分`
        };
        Manalog.data.heartWeathers.unshift(entry);
        Manalog.saveData();
        document.getElementById('hw-note-input').value = '';
        this.renderDashboard();
        Manalog.emit('heartWeatherSaved', entry);
        Manalog.showToast('心の天気を記録しました');
      });

      document.getElementById('hw-recent-list').addEventListener('click', async e => {
        const btn = e.target.closest('[data-action="delete-hw"]');
        if (!btn) return;
        Manalog.data.heartWeathers = Manalog.data.heartWeathers.filter(h => h.id !== btn.dataset.id);
        Manalog.saveData();
        this.renderDashboard();
      });

      document.getElementById('btn-open-manual-log').addEventListener('click', () => this.openModal());
      document.getElementById('btn-add-log-view').addEventListener('click', () => this.openModal());

      document.getElementById('log-date-btn').addEventListener('click', () => {
        Manalog.ui.openDatePicker(modalState.date, d => { modalState.date = d; syncLogModalButtons(); });
      });
      document.getElementById('log-time-btn').addEventListener('click', () => {
        if (modalState.timeUnknown) return;
        Manalog.ui.openTimePicker(modalState.time, t => { modalState.time = t; syncLogModalButtons(); });
      });
      document.getElementById('log-time-unknown').addEventListener('change', e => {
        modalState.timeUnknown = e.target.checked;
        if (!modalState.timeUnknown && !modalState.time) modalState.time = Manalog.nowTimeHM();
        syncLogModalButtons();
      });

      document.getElementById('log-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: modalState.subjectId,
          allowNone: false,
          onSelect: id => {
            modalState.subjectId = id;
            modalState.materialId = '';
            syncLogModalButtons();
          }
        });
      });

      document.getElementById('log-material-btn').addEventListener('click', () => {
        Manalog.ui.openMaterialPicker({
          currentId: modalState.materialId,
          subjectId: modalState.subjectId,
          onSelect: id => { modalState.materialId = id; syncLogModalButtons(); }
        });
      });

      document.getElementById('form-log').addEventListener('submit', async e => {
        e.preventDefault();
        if (!modalState.subjectId) {
          await Manalog.ui.alert('科目を選択してください。', '入力エラー');
          return;
        }
        const editId = document.getElementById('log-edit-id').value;
        const entry = {
          id: editId || Manalog.uid('log'),
          date: modalState.date,
          startTime: modalState.timeUnknown ? '' : modalState.time,
          durationMinutes: Math.max(1, parseInt(document.getElementById('log-duration').value, 10) || 1),
          subjectId: modalState.subjectId,
          materialId: modalState.materialId,
          weather: modalState.weather,
          memo: document.getElementById('log-memo').value.trim(),
          createdAt: Date.now()
        };

        if (editId) {
          const idx = Manalog.data.logs.findIndex(l => l.id === editId);
          if (idx >= 0) Manalog.data.logs[idx] = { ...Manalog.data.logs[idx], ...entry };
          Manalog.showToast('学習ログを更新しました');
        } else {
          Manalog.data.logs.unshift(entry);
          Manalog.data.heartWeathers.unshift({
            id: Manalog.uid('hw'),
            date: entry.date,
            time: entry.startTime || Manalog.nowTimeHM(),
            weather: entry.weather,
            energy: selectedQuickEnergy,
            note: `[学習] ${Manalog.getSubject(entry.subjectId).name} (${Manalog.formatMinutes(entry.durationMinutes)})`
          });
          Manalog.showToast('学習を記録しました');
        }

        if (modalState.clearTimerAfterSave) {
          Manalog.timer.reset();
          modalState.clearTimerAfterSave = false;
        }

        Manalog.saveData();
        Manalog.closeModal('modal-log');
        this.renderDashboard();
        this.renderAll();
        if (Manalog.calendar) Manalog.calendar.render();
        Manalog.emit('logSaved', entry);
      });

      document.getElementById('all-logs-list').addEventListener('click', async e => {
        const editBtn = e.target.closest('[data-action="edit-log"]');
        const delBtn = e.target.closest('[data-action="delete-log"]');
        if (editBtn) {
          const log = Manalog.data.logs.find(l => l.id === editBtn.dataset.id);
          if (log) this.openModal(log);
        }
        if (delBtn) {
          if (!(await Manalog.ui.confirm('この学習記録を削除しますか？'))) return;
          Manalog.data.logs = Manalog.data.logs.filter(l => l.id !== delBtn.dataset.id);
          Manalog.saveData();
          this.renderDashboard();
          this.renderAll();
          Manalog.showToast('学習記録を削除しました');
        }
      });

      document.getElementById('log-search-input').addEventListener('input', () => this.renderAll());
      document.getElementById('log-filter-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: filterSubjectId,
          includeAll: true,
          allLabel: 'すべての科目',
          onSelect: id => { filterSubjectId = id; this.renderAll(); }
        });
      });
    },

    openModal(opts = {}) {
      const isEdit = !!opts.id;
      document.getElementById('modal-log-title').textContent = isEdit ? '学習記録を編集' : '学習を記録する';
      document.getElementById('log-edit-id').value = opts.id || '';

      modalState.date = opts.date || Manalog.todayISO(0);
      modalState.timeUnknown = isEdit ? !opts.startTime : false;
      modalState.time = opts.startTime || Manalog.nowTimeHM();
      modalState.subjectId = opts.subjectId || '';
      modalState.materialId = opts.materialId || '';
      modalState.weather = opts.weather || selectedQuickWeather || 'sunny';
      modalState.clearTimerAfterSave = !!opts.fromTimer;

      document.getElementById('log-time-unknown').checked = modalState.timeUnknown;
      document.getElementById('log-duration').value = opts.durationMinutes || 30;
      document.getElementById('log-memo').value = opts.memo || '';

      syncLogModalButtons();
      Manalog.buildWeatherPicker('log-weather-picker', modalState.weather, w => { modalState.weather = w; });
      Manalog.openModal('modal-log');
    },

    renderDashboard() {
      Manalog.timer.syncPickers();
      const today = Manalog.todayISO(0);
      const todayMins = Manalog.data.logs
        .filter(l => l.date === today)
        .reduce((sum, l) => sum + Number(l.durationMinutes || 0), 0);
      const goal = Manalog.data.settings.dailyGoalMinutes || 120;
      const pct = Math.min(100, Math.round((todayMins / goal) * 100));
      const remain = Math.max(0, goal - todayMins);

      document.getElementById('today-minutes-val').textContent = Manalog.formatMinutes(todayMins);
      document.getElementById('today-remain-val').textContent = remain === 0 ? '達成！' : Manalog.formatMinutes(remain);
      document.getElementById('today-goal-pct').textContent = `${pct}%`;

      const ring = document.getElementById('goal-ring-circle');
      const circ = 2 * Math.PI * 37;
      ring.style.strokeDashoffset = circ * (1 - Math.min(1, todayMins / goal));
      document.getElementById('streak-badge').textContent = `${calculateStreak()}日連続`;

      const recentWrap = document.getElementById('dashboard-recent-logs');
      const sorted = sortLogsDesc(Manalog.data.logs);
      recentWrap.innerHTML = sorted.length
        ? sorted.slice(0, 4).map(l => renderLogItemHTML(l, false)).join('')
        : '<div class="empty-state">まだ学習記録がありません。タイマーや「記録する」から始めましょう！</div>';

      const hwWrap = document.getElementById('hw-recent-list');
      const sortedHW = [...Manalog.data.heartWeathers].sort((a, b) => `${b.date}${b.time}`.localeCompare(`${a.date}${a.time}`));
      document.getElementById('hw-today-count').textContent = `今日 ${sortedHW.filter(h => h.date === today).length}件`;

      hwWrap.innerHTML = sortedHW.length
        ? sortedHW.slice(0, 4).map(h => {
            const w = Manalog.WEATHERS.find(x => x.id === h.weather);
            return `
              <div class="log-item" style="padding:10px 14px;">
                <div class="log-left" style="gap:10px;">
                  ${Manalog.getWeatherSVG(h.weather, 26)}
                  <div class="log-meta">
                    <div class="log-top-row" style="margin-bottom:2px;">
                      <strong style="font-size:0.84rem;">${w ? w.label : ''}</strong>
                      <span style="font-size:0.74rem; color:#ff6b9d;">${'♥'.repeat(h.energy || 3)}</span>
                      <span class="log-time-text">${h.date} ${h.time}</span>
                    </div>
                    <div class="log-memo">${Manalog.escapeHTML(h.note || '')}</div>
                  </div>
                </div>
                <button type="button" class="btn btn-icon btn-sm" data-action="delete-hw" data-id="${h.id}" title="削除">✕</button>
              </div>`;
          }).join('')
        : '<div class="empty-state">今の心の天気を記録してみましょう</div>';
    },

    renderAll() {
      Manalog.ui.setSubjectBtnLabel(document.getElementById('log-filter-subject-btn'), filterSubjectId);
      const q = document.getElementById('log-search-input').value.trim().toLowerCase();

      const list = sortLogsDesc(Manalog.data.logs).filter(l => {
        if (filterSubjectId !== 'all' && l.subjectId !== filterSubjectId) return false;
        if (q) {
          const mat = Manalog.getMaterial(l.materialId);
          const sub = Manalog.getSubject(l.subjectId);
          const hay = `${l.memo} ${mat ? mat.title : ''} ${sub.name}`.toLowerCase();
          if (!hay.includes(q)) return false;
        }
        return true;
      });

      const wrap = document.getElementById('all-logs-list');
      wrap.innerHTML = list.length
        ? list.map(l => renderLogItemHTML(l, true)).join('')
        : '<div class="empty-state">条件に一致する学習ログがありません。</div>';
    }
  };
})(window);