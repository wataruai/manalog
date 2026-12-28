(function (global) {
  const Manalog = global.Manalog;

  let periodMode = 'week'; // today | yesterday | 3daysAgo | week | lastWeek | month | lastMonth | 30days | 90days | thisYear | all | custom
  let customStart = Manalog.todayISO(-14);
  let customEnd = Manalog.todayISO(0);
  let filterCatId = 'all';
  let filterSubId = 'all';
  let filterWeatherId = 'all';

  function getRangeDates() {
    const today = Manalog.todayISO(0);
    const now = new Date();
    if (periodMode === 'today') return [today, today];
    if (periodMode === 'yesterday') return [Manalog.todayISO(-1), Manalog.todayISO(-1)];
    if (periodMode === '3daysAgo') return [Manalog.todayISO(-3), Manalog.todayISO(-3)];
    if (periodMode === 'week') {
      const day = now.getDay(); // 0:Sun..6:Sat -> 月曜始まり風または直近7日
      const diffToMon = (day + 6) % 7;
      return [Manalog.todayISO(-diffToMon), today];
    }
    if (periodMode === 'lastWeek') {
      const day = now.getDay();
      const diffToMon = (day + 6) % 7;
      return [Manalog.todayISO(-diffToMon - 7), Manalog.todayISO(-diffToMon - 1)];
    }
    if (periodMode === 'month') return [today.slice(0, 7) + '-01', today];
    if (periodMode === 'lastMonth') {
      const lm = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const lmEnd = new Date(now.getFullYear(), now.getMonth(), 0);
      const f = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      return [f(lm), f(lmEnd)];
    }
    if (periodMode === '30days') return [Manalog.todayISO(-29), today];
    if (periodMode === '90days') return [Manalog.todayISO(-89), today];
    if (periodMode === 'thisYear') return [`${now.getFullYear()}-01-01`, today];
    if (periodMode === 'custom') return [customStart || '0000-01-01', customEnd || '9999-12-31'];
    return ['0000-01-01', '9999-12-31'];
  }

  function getFilteredLogs() {
    const [startDate, endDate] = getRangeDates();
    return Manalog.data.logs.filter(l => {
      if (l.date < startDate || l.date > endDate) return false;
      const sub = Manalog.getSubject(l.subjectId);
      if (filterCatId !== 'all' && sub.categoryId !== filterCatId) return false;
      if (filterSubId !== 'all' && l.subjectId !== filterSubId) return false;
      if (filterWeatherId !== 'all' && l.weather !== filterWeatherId) return false;
      return true;
    });
  }

  function syncFilterButtons() {
    document.querySelectorAll('#an-quick-periods > button[data-period]').forEach(b => {
      b.classList.toggle('active', b.dataset.period === periodMode);
    });
    const moreBtn = document.getElementById('btn-an-more-period');
    const moreLabels = { month:'今月', lastMonth:'先月', '30days':'過去30日', '90days':'過去90日', thisYear:'今年', all:'全期間', custom:'カスタム期間' };
    if (moreLabels[periodMode]) {
      moreBtn.textContent = `${moreLabels[periodMode]} ▾`;
      moreBtn.classList.add('active');
    } else {
      moreBtn.textContent = 'その他の期間 ▾';
      moreBtn.classList.remove('active');
    }

    const isCustom = periodMode === 'custom';
    document.getElementById('an-custom-start-wrap').style.display = isCustom ? 'flex' : 'none';
    document.getElementById('an-custom-end-wrap').style.display = isCustom ? 'flex' : 'none';
    document.getElementById('an-start-date-btn').innerHTML = `<span class="picker-left">${customStart}</span><span class="picker-caret">▾</span>`;
    document.getElementById('an-end-date-btn').innerHTML = `<span class="picker-left">${customEnd}</span><span class="picker-caret">▾</span>`;

    // Category Button
    const catBtn = document.getElementById('an-category-btn');
    if (filterCatId === 'all') {
      catBtn.innerHTML = `<span class="picker-left">すべての教科</span><span class="picker-caret">▾</span>`;
    } else {
      const c = Manalog.getCategory(filterCatId);
      catBtn.innerHTML = `<span class="picker-left">${Manalog.getIconSVG(c.icon, 15, c.color)} <span>${Manalog.escapeHTML(c.name)}</span></span><span class="picker-caret">▾</span>`;
    }

    // Subject Button
    Manalog.ui.setSubjectBtnLabel(document.getElementById('an-subject-btn'), filterSubId);

    // Weather Button
    const wBtn = document.getElementById('an-weather-btn');
    if (filterWeatherId === 'all') {
      wBtn.innerHTML = `<span class="picker-left">すべての天気</span><span class="picker-caret">▾</span>`;
    } else {
      const w = Manalog.WEATHERS.find(x => x.id === filterWeatherId);
      wBtn.innerHTML = `<span class="picker-left">${Manalog.getWeatherSVG(w.id, 16)} <span>${w.label}</span></span><span class="picker-caret">▾</span>`;
    }
  }

  function bindTooltips(container) {
    const tip = document.getElementById('chart-tooltip');
    container.querySelectorAll('[data-tip]').forEach(el => {
      el.addEventListener('mousemove', e => {
        tip.textContent = el.dataset.tip; tip.style.display = 'block';
        tip.style.left = `${e.clientX + 12}px`; tip.style.top = `${e.clientY - 28}px`;
      });
      el.addEventListener('mouseleave', () => { tip.style.display = 'none'; });
    });
  }

  function renderDailyBar(logs) {
    const box = document.getElementById('chart-daily-bar');
    if (!logs.length) { box.innerHTML = '<div class="empty-state">表示できるデータがありません</div>'; return; }

    const dateSet = new Set(logs.map(l => l.date));
    const dates = [...dateSet].sort().slice(-14);
    const dayData = dates.map(d => {
      const dayLogs = logs.filter(l => l.date === d);
      const bySub = {}; let total = 0;
      dayLogs.forEach(l => { bySub[l.subjectId] = (bySub[l.subjectId] || 0) + l.durationMinutes; total += l.durationMinutes; });
      return { date: d, bySub, total };
    });

    const maxTotal = Math.max(60, ...dayData.map(d => d.total));
    const W = 580, H = 230, padL = 44, padB = 30, padT = 16, padR = 12;
    const plotW = W - padL - padR, plotH = H - padT - padB;
    const barW = Math.min(34, (plotW / dates.length) * 0.62);

    let svg = `<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto;overflow:visible;">`;
    [0, 0.5, 1].forEach(r => {
      const y = padT + plotH * (1 - r);
      svg += `<line x1="${padL}" y1="${y}" x2="${W - padR}" y2="${y}" stroke="rgba(150,155,180,0.22)" stroke-dasharray="4 4"/>`;
      svg += `<text x="${padL - 8}" y="${y + 4}" text-anchor="end" font-size="10" fill="#8a8d9b">${Math.round(maxTotal * r)}分</text>`;
    });

    dayData.forEach((d, idx) => {
      const cx = padL + (plotW / dates.length) * (idx + 0.5);
      let curY = padT + plotH;
      Object.entries(d.bySub).forEach(([subId, mins]) => {
        const sub = Manalog.getSubject(subId);
        const bh = (mins / maxTotal) * plotH; curY -= bh;
        svg += `<rect x="${cx - barW / 2}" y="${curY}" width="${barW}" height="${Math.max(2, bh)}" rx="5" fill="${sub.color}" opacity="0.9"
          data-tip="${d.date}・${Manalog.escapeHTML(sub.name)}: ${Manalog.formatMinutes(mins)}"/>`;
      });
      svg += `<text x="${cx}" y="${H - 8}" text-anchor="middle" font-size="10" fill="#5c5e6b">${d.date.slice(5).replace('-', '/')}</text>`;
    });
    svg += '</svg>';
    box.innerHTML = svg;
    bindTooltips(box);
  }

  function renderDonut(logs, totalMins) {
    const box = document.getElementById('chart-subject-donut');
    if (!logs.length || totalMins === 0) { box.innerHTML = '<div class="empty-state">データがありません</div>'; return; }

    const subTotals = {};
    const catTotals = {};
    logs.forEach(l => {
      subTotals[l.subjectId] = (subTotals[l.subjectId] || 0) + l.durationMinutes;
      const sub = Manalog.getSubject(l.subjectId);
      const cid = sub.categoryId || '__none';
      catTotals[cid] = (catTotals[cid] || 0) + l.durationMinutes;
    });

    const items = Object.entries(subTotals).map(([id, mins]) => ({ sub: Manalog.getSubject(id), mins })).sort((a, b) => b.mins - a.mins);
    const R = 60, C = 2 * Math.PI * R;
    let offset = 0, circles = '';
    items.forEach(it => {
      const frac = it.mins / totalMins, len = frac * C;
      circles += `<circle cx="85" cy="85" r="${R}" fill="none" stroke="${it.sub.color}" stroke-width="22" stroke-dasharray="${len} ${C - len}" stroke-dashoffset="${-offset}" data-tip="${Manalog.escapeHTML(it.sub.name)}: ${Manalog.formatMinutes(it.mins)} (${Math.round(frac * 100)}%)"/>`;
      offset += len;
    });

    const legend = items.map(it => `
      <div style="display:flex;align-items:center;justify-content:space-between;font-size:0.78rem;padding:3px 0;">
        <span style="display:flex;align-items:center;gap:6px;"><span class="subject-dot" style="background:${it.sub.color};"></span>${Manalog.escapeHTML(it.sub.name)}</span>
        <strong>${Manalog.formatMinutes(it.mins)} (${Math.round((it.mins / totalMins) * 100)}%)</strong>
      </div>`).join('');

    const catChips = Object.entries(catTotals).map(([cid, mins]) => {
      const c = Manalog.getCategory(cid);
      return `<span class="subject-badge" style="font-size:0.72rem;">${Manalog.getIconSVG(c.icon, 12, c.color)} ${Manalog.escapeHTML(c.name)}: ${Manalog.formatMinutes(mins)}</span>`;
    }).join('');

    box.innerHTML = `
      <div style="display:flex;flex-direction:column;align-items:center;">
        <svg width="170" height="170" viewBox="0 0 170 170" style="transform:rotate(-90deg);">
          <circle cx="85" cy="85" r="${R}" fill="none" stroke="rgba(255,255,255,0.45)" stroke-width="22"/>
          ${circles}
        </svg>
        <div style="width:100%;margin-top:8px;">${legend}</div>
        <div style="width:100%;margin-top:10px;padding-top:8px;border-top:1px solid rgba(0,0,0,0.06);display:flex;gap:6px;flex-wrap:wrap;">${catChips}</div>
      </div>`;
    bindTooltips(box);
  }

  function renderWeatherCorr(logs) {
    const box = document.getElementById('chart-weather-correlation');
    const stats = Manalog.WEATHERS.map(w => {
      const matched = logs.filter(l => l.weather === w.id);
      const sum = matched.reduce((s, l) => s + l.durationMinutes, 0);
      return { ...w, count: matched.length, avg: matched.length ? Math.round(sum / matched.length) : 0 };
    }).filter(s => s.count > 0);
    if (!stats.length) { box.innerHTML = '<div class="empty-state">天気付きの学習データがまだありません</div>'; return; }

    const maxAvg = Math.max(...stats.map(s => s.avg), 1);
    box.innerHTML = stats.map(s => `
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:12px;">
        <div style="display:flex;align-items:center;gap:6px;width:92px;flex-shrink:0;">${Manalog.getWeatherSVG(s.id, 22)}<span style="font-size:0.82rem;">${s.label}</span></div>
        <div style="flex:1;height:14px;background:rgba(255,255,255,0.45);border-radius:999px;overflow:hidden;border:1px solid rgba(255,255,255,0.65);">
          <div style="width:${(s.avg / maxAvg) * 100}%;height:100%;background:${s.color};border-radius:999px;"></div>
        </div>
        <div style="width:115px;text-align:right;font-size:0.78rem;color:var(--text-secondary);">平均 <strong>${s.avg}分</strong> (${s.count}回)</div>
      </div>`).join('');
  }

  function renderHeatmap() {
    const box = document.getElementById('chart-heatmap');
    const dailyTotals = {};
    Manalog.data.logs.forEach(l => { dailyTotals[l.date] = (dailyTotals[l.date] || 0) + l.durationMinutes; });
    const goal = Manalog.data.settings.dailyGoalMinutes || 120;

    let html = '<div class="heatmap-grid">';
    for (let i = -83; i <= 0; i++) {
      const d = Manalog.todayISO(i);
      const mins = dailyTotals[d] || 0;
      const intensity = mins === 0 ? 0 : Math.min(1, 0.25 + (mins / goal) * 0.75);
      const bg = mins === 0 ? 'rgba(255,255,255,0.42)' : `rgba(255, 107, 157, ${intensity.toFixed(2)})`;
      html += `<div class="heat-cell" style="background:${bg};" data-tip="${d}: ${Manalog.formatMinutes(mins)}"></div>`;
    }
    html += '</div>';
    box.innerHTML = html;
    bindTooltips(box);
  }

  function exportCSV() {
    const logs = getFilteredLogs();
    if (!logs.length) return Manalog.showToast('書き出す対象データがありません');

    const escCSV = val => `"${String(val == null ? '' : val).replace(/"/g, '""')}"`;
    const headers = ['日付', '開始時刻', '教科', '科目', '教材', '学習時間(分)', '心の天気', 'メモ'];
    const rows = logs.map(l => {
      const sub = Manalog.getSubject(l.subjectId);
      const cat = Manalog.getCategory(sub.categoryId);
      const mat = Manalog.getMaterial(l.materialId);
      const w = Manalog.WEATHERS.find(x => x.id === l.weather);
      return [
        l.date, l.startTime || '不問', cat.name, sub.name,
        mat ? mat.title : '', l.durationMinutes, w ? w.label : '', l.memo || ''
      ].map(escCSV).join(',');
    });

    const csvContent = '\uFEFF' + [headers.map(escCSV).join(','), ...rows].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Manalog_Report_${Manalog.todayISO(0).replace(/-/g, '')}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    Manalog.showToast(`CSV を書き出しました（${logs.length}件）`);
  }

  Manalog.analytics = {
    init() {
      document.querySelectorAll('#an-quick-periods > button[data-period]').forEach(btn => {
        btn.addEventListener('click', () => {
          periodMode = btn.dataset.period;
          this.render();
        });
      });

      const moreBtn = document.getElementById('btn-an-more-period');
      const moreMenu = document.getElementById('an-more-period-menu');
      moreBtn.addEventListener('click', e => { e.stopPropagation(); moreMenu.classList.toggle('open'); });
      moreMenu.querySelectorAll('button[data-period]').forEach(btn => {
        btn.addEventListener('click', () => {
          periodMode = btn.dataset.period;
          moreMenu.classList.remove('open');
          this.render();
        });
      });
      document.addEventListener('click', () => moreMenu.classList.remove('open'));

      document.getElementById('an-start-date-btn').addEventListener('click', () => {
        Manalog.ui.openDatePicker(customStart, d => { customStart = d; this.render(); });
      });
      document.getElementById('an-end-date-btn').addEventListener('click', () => {
        Manalog.ui.openDatePicker(customEnd, d => { customEnd = d; this.render(); });
      });

      document.getElementById('an-category-btn').addEventListener('click', () => {
        const opts = [
          { id: 'all', label: 'すべての教科', iconHTML: Manalog.getIconSVG('star', 16) },
          ...Manalog.data.categories.map(c => ({ id: c.id, label: c.name, iconHTML: Manalog.getIconSVG(c.icon, 16, c.color) }))
        ];
        Manalog.ui.openOptionPicker({
          title: '教科（グループ）で絞り込む',
          currentId: filterCatId,
          options: opts,
          onSelect: id => { filterCatId = id; this.render(); }
        });
      });

      document.getElementById('an-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: filterSubId,
          includeAll: true,
          allLabel: 'すべての科目',
          onSelect: id => { filterSubId = id; this.render(); }
        });
      });

      document.getElementById('an-weather-btn').addEventListener('click', () => {
        const opts = [
          { id: 'all', label: 'すべての天気', iconHTML: '' },
          ...Manalog.WEATHERS.map(w => ({ id: w.id, label: w.label, iconHTML: Manalog.getWeatherSVG(w.id, 18) }))
        ];
        Manalog.ui.openOptionPicker({
          title: '心の天気で絞り込む',
          currentId: filterWeatherId,
          options: opts,
          onSelect: id => { filterWeatherId = id; this.render(); }
        });
      });

      document.getElementById('btn-export-csv').addEventListener('click', exportCSV);
    },

    render() {
      syncFilterButtons();
      const logs = getFilteredLogs();
      const totalMins = logs.reduce((s, l) => s + l.durationMinutes, 0);
      const count = logs.length;
      const avg = count ? Math.round(totalMins / count) : 0;

      const wMap = {};
      logs.forEach(l => {
        if (!l.weather) return;
        if (!wMap[l.weather]) wMap[l.weather] = { sum: 0, count: 0 };
        wMap[l.weather].sum += l.durationMinutes;
        wMap[l.weather].count++;
      });
      let bestW = null, bestAvg = 0;
      Object.entries(wMap).forEach(([id, st]) => {
        const a = st.sum / st.count;
        if (a > bestAvg) { bestAvg = a; bestW = id; }
      });

      document.getElementById('an-kpi-total').textContent = Manalog.formatMinutes(totalMins);
      document.getElementById('an-kpi-count').textContent = `${count}回`;
      document.getElementById('an-kpi-avg').textContent = `${avg}分`;
      if (bestW) {
        const wObj = Manalog.WEATHERS.find(w => w.id === bestW);
        document.getElementById('an-kpi-best-weather').innerHTML =
          `<span style="display:inline-flex;align-items:center;gap:6px;">${Manalog.getWeatherSVG(bestW, 22)} ${wObj.label} <small style="font-size:0.78rem;color:var(--text-muted);">(平均${Math.round(bestAvg)}分)</small></span>`;
      } else {
        document.getElementById('an-kpi-best-weather').textContent = 'データなし';
      }

      renderDailyBar(logs);
      renderDonut(logs, totalMins);
      renderWeatherCorr(logs);
      renderHeatmap();
    }
  };
})(window);