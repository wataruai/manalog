(function (global) {
  const Manalog = global.Manalog;

  const now = new Date();
  let viewYear = now.getFullYear();
  let viewMonth = now.getMonth();
  let selectedDate = Manalog.todayISO(0);
  let displayMode = 'all'; // 'all' | 'study' | 'weather'

  function renderSelectedDayPanel() {
    document.getElementById('cal-selected-date-title').textContent = `${selectedDate} の記録`;

    const dayLogs = Manalog.logs.sortLogsDesc(Manalog.data.logs.filter(l => l.date === selectedDate));
    const dayHWs = Manalog.data.heartWeathers.filter(h => h.date === selectedDate);
    const totalMins = dayLogs.reduce((s, l) => s + l.durationMinutes, 0);

    // Subject summary bar
    const statsEl = document.getElementById('cal-day-stats');
    const bySub = {};
    dayLogs.forEach(l => { bySub[l.subjectId] = (bySub[l.subjectId] || 0) + l.durationMinutes; });
    const chips = Object.entries(bySub).map(([id, mins]) => {
      const s = Manalog.getSubject(id);
      return `<span class="subject-badge" style="font-size:0.74rem;"><span class="subject-dot" style="background:${s.color};"></span>${Manalog.escapeHTML(s.name)} ${Manalog.formatMinutes(mins)}</span>`;
    }).join('');

    statsEl.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:${chips ? '8px' : '0'};">
        <span style="font-size:0.84rem;color:var(--text-secondary);">この日の合計学習</span>
        <strong style="font-size:1.05rem;">${Manalog.formatMinutes(totalMins)} (${dayLogs.length}件)</strong>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">${chips}</div>
    `;

    const logsEl = document.getElementById('cal-day-logs');
    logsEl.innerHTML = dayLogs.length
      ? dayLogs.map(l => Manalog.logs.renderLogItemHTML(l, false)).join('')
      : '<div class="empty-state" style="padding:16px;">この日の学習記録はありません</div>';

    const hwEl = document.getElementById('cal-day-weathers');
    hwEl.innerHTML = dayHWs.length
      ? dayHWs.map(h => {
          const w = Manalog.WEATHERS.find(x => x.id === h.weather);
          return `
            <div class="log-item" style="padding:10px 14px;">
              <div class="log-left" style="gap:10px;">
                ${Manalog.getWeatherSVG(h.weather, 24)}
                <div class="log-meta">
                  <div class="log-top-row"><strong>${w ? w.label : ''}</strong><span class="log-time-text">${h.time}</span></div>
                  <div class="log-memo">${Manalog.escapeHTML(h.note || '')}</div>
                </div>
              </div>
            </div>`;
        }).join('')
      : '<div class="empty-state" style="padding:16px;">この日の心の天気記録はありません</div>';
  }

  Manalog.calendar = {
    init() {
      document.getElementById('cal-prev-month').addEventListener('click', () => {
        viewMonth--; if (viewMonth < 0) { viewMonth = 11; viewYear--; } this.render();
      });
      document.getElementById('cal-next-month').addEventListener('click', () => {
        viewMonth++; if (viewMonth > 11) { viewMonth = 0; viewYear++; } this.render();
      });
      document.getElementById('cal-today-btn').addEventListener('click', () => {
        const d = new Date();
        viewYear = d.getFullYear(); viewMonth = d.getMonth();
        selectedDate = Manalog.todayISO(0);
        this.render();
      });
      document.querySelectorAll('#cal-display-mode button').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#cal-display-mode button').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          displayMode = btn.dataset.mode;
          this.render();
        });
      });
      document.getElementById('cal-add-for-date').addEventListener('click', () => {
        Manalog.logs.openModal({ date: selectedDate });
      });
    },

    render() {
      const monthStr = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}`;
      document.getElementById('cal-month-title').textContent = `${viewYear}年 ${viewMonth + 1}月`;

      const monthLogs = Manalog.data.logs.filter(l => l.date.startsWith(monthStr));
      const monthTotal = monthLogs.reduce((s, l) => s + l.durationMinutes, 0);
      const studyDays = new Set(monthLogs.map(l => l.date)).size;

      document.getElementById('cal-month-summary').innerHTML = `
        <span>今月の学習合計: <strong>${Manalog.formatMinutes(monthTotal)}</strong></span>
        <span>学習した日数: <strong>${studyDays}日</strong></span>
        <span>記録数: <strong>${monthLogs.length}回</strong></span>
      `;

      const grid = document.getElementById('cal-grid');
      grid.innerHTML = '';
      const firstDay = new Date(viewYear, viewMonth, 1).getDay();
      const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
      const today = Manalog.todayISO(0);

      for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement('div');
        empty.className = 'cal-cell is-empty';
        grid.appendChild(empty);
      }

      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${monthStr}-${String(d).padStart(2, '0')}`;
        const dLogs = monthLogs.filter(l => l.date === iso);
        const dMins = dLogs.reduce((s, l) => s + l.durationMinutes, 0);
        const dHW = Manalog.data.heartWeathers.find(h => h.date === iso) || dLogs.find(l => l.weather);
        const weatherId = dHW ? dHW.weather : null;

        const cell = document.createElement('button');
        cell.type = 'button';
        cell.className = `cal-cell ${iso === today ? 'is-today' : ''} ${iso === selectedDate ? 'is-selected' : ''}`;

        const subDots = [...new Set(dLogs.map(l => l.subjectId))].slice(0, 4).map(sid => {
          const s = Manalog.getSubject(sid);
          return `<span class="subject-dot" style="background:${s.color};width:7px;height:7px;"></span>`;
        }).join('');

        let bottomHTML = '';
        if (displayMode !== 'weather' && dMins > 0) {
          bottomHTML += `<span class="cal-time-badge">${Manalog.formatMinutes(dMins)}</span>`;
        }
        if (displayMode !== 'weather' && subDots) {
          bottomHTML += `<div class="cal-dots-row">${subDots}</div>`;
        }

        cell.innerHTML = `
          <div class="cal-cell-top">
            <span class="cal-day-num">${d}</span>
            ${(displayMode !== 'study' && weatherId) ? Manalog.getWeatherSVG(weatherId, 16) : ''}
          </div>
          <div>${bottomHTML}</div>
        `;
        cell.addEventListener('click', () => {
          selectedDate = iso;
          this.render();
        });
        grid.appendChild(cell);
      }

      renderSelectedDayPanel();
    }
  };
})(window);