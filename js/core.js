(function (global) {
  const Manalog = (global.Manalog = global.Manalog || {});

  Manalog.STORAGE_KEY = 'manalog_app_data_v1';
  Manalog.TIMER_STATE_KEY = 'manalog_timer_state_v1';
  Manalog.EXT_KEY = 'manalog_extensions_v1';
  Manalog.AUTO_BACKUP_DATE_KEY = 'manalog_last_auto_backup_date_v1';

  const memoryFallback = {};
  Manalog.storage = {
    getItem(key) {
      try { return global.localStorage.getItem(key); }
      catch (e) { return Object.prototype.hasOwnProperty.call(memoryFallback, key) ? memoryFallback[key] : null; }
    },
    setItem(key, val) {
      memoryFallback[key] = String(val);
      try { global.localStorage.setItem(key, String(val)); return true; }
      catch (e) { return false; }
    }
  };

  Manalog.SUBJECT_COLOR_PRESETS = [
    '#FF7EB6', '#FF8A65', '#FCC900', '#34D399',
    '#2F7A5B', '#38BDF8', '#60A5FA', '#A78BFA'
  ];

  Manalog.ICONS = [
    { id: 'book',     label: '本',         path: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>' },
    { id: 'pen',      label: 'ペン',       path: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>' },
    { id: 'globe',    label: '語学',       path: '<circle cx="12" cy="12" r="10"/><line x1="2" y1="12" x2="22" y2="12"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>' },
    { id: 'code',     label: 'コード',     path: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>' },
    { id: 'calc',     label: '数学',       path: '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" y1="6" x2="16" y2="6"/><line x1="8" y1="14" x2="8.01" y2="14"/><line x1="12" y1="14" x2="12.01" y2="14"/><line x1="16" y1="14" x2="16.01" y2="14"/><line x1="8" y1="18" x2="8.01" y2="18"/><line x1="12" y1="18" x2="12.01" y2="18"/><line x1="16" y1="18" x2="16.01" y2="18"/>' },
    { id: 'flask',    label: '理科',       path: '<path d="M9 3h6"/><path d="M10 3v6l-5 9a2 2 0 0 0 1.7 3h10.6a2 2 0 0 0 1.7-3l-5-9V3"/>' },
    { id: 'palette',  label: 'デザイン',   path: '<circle cx="13.5" cy="6.5" r="0.5"/><circle cx="17.5" cy="10.5" r="0.5"/><circle cx="8.5" cy="7.5" r="0.5"/><circle cx="6.5" cy="12.5" r="0.5"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.926 0 1.648-.746 1.648-1.688 0-.437-.18-.835-.437-1.125-.29-.289-.438-.652-.438-1.125a1.64 1.64 0 0 1 1.668-1.668h1.996c3.051 0 5.555-2.503 5.555-5.554C21.965 6.012 17.461 2 12 2z"/>' },
    { id: 'music',    label: '音楽',       path: '<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>' },
    { id: 'bulb',     label: '発想',       path: '<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5"/><path d="M9 18h6"/><path d="M10 22h4"/>' },
    { id: 'chat',     label: '会話',       path: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>' },
    { id: 'chart',    label: '分析',       path: '<line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/>' },
    { id: 'compass',  label: '社会',       path: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>' },
    { id: 'rocket',   label: '挑戦',       path: '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"/>' },
    { id: 'award',    label: '資格',       path: '<circle cx="12" cy="8" r="7"/><polyline points="8.21 13.89 7 23 12 20 17 23 15.79 13.88"/>' },
    { id: 'star',     label: 'スター',     path: '<polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>' },
    { id: 'folder',   label: 'グループ',   path: '<path d="M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.93a2 2 0 0 1-1.66-.9l-.82-1.2A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13c0 1.1.9 2 2 2Z"/>' }
  ];

  Manalog.getIconSVG = function (iconId, size = 16, color = 'currentColor') {
    const ic = Manalog.ICONS.find(x => x.id === iconId) || Manalog.ICONS[0];
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="${color}" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round" style="flex-shrink:0;">${ic.path}</svg>`;
  };

  Manalog.WEATHERS = [
    { id: 'clear',   label: '快晴',     color: '#FF9F43' },
    { id: 'sunny',   label: '晴れ',     color: '#FFC048' },
    { id: 'cloudy',  label: 'くもり',   color: '#94A3B8' },
    { id: 'rainy',   label: '雨',       color: '#60A5FA' },
    { id: 'storm',   label: 'かみなり', color: '#8B5CF6' },
    { id: 'rainbow', label: 'にじ',     color: '#FF7EB6' },
    { id: 'starry',  label: '夜空',     color: '#6366F1' }
  ];

  Manalog.listeners = {};
  Manalog.on = function (event, fn) {
    if (!this.listeners[event]) this.listeners[event] = [];
    this.listeners[event].push(fn);
  };
  Manalog.emit = function (event, payload) {
    (this.listeners[event] || []).forEach(fn => {
      try { fn(payload); } catch (e) { console.error(e); }
    });
  };

  Manalog.getWeatherSVG = function (id, size = 24) {
    const s = size;
    switch (id) {
      case 'clear':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="12" cy="12" r="5" fill="#FFB020"/><g stroke="#FFB020" stroke-width="2" stroke-linecap="round"><line x1="12" y1="2" x2="12" y2="4.5"/><line x1="12" y1="19.5" x2="12" y2="22"/><line x1="4.93" y1="4.93" x2="6.7" y2="6.7"/><line x1="17.3" y1="17.3" x2="19.07" y2="19.07"/><line x1="2" y1="12" x2="4.5" y2="12"/><line x1="19.5" y1="12" x2="22" y2="12"/><line x1="4.93" y1="19.07" x2="6.7" y2="17.3"/><line x1="17.3" y1="6.7" x2="19.07" y2="4.93"/></g></svg>`;
      case 'sunny':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><circle cx="9.5" cy="9.5" r="4.2" fill="#FFBA42"/><path d="M8 19h9a3.5 3.5 0 0 0 .4-6.98A4.8 4.8 0 0 0 8.2 10.5 3.8 3.8 0 0 0 8 19Z" fill="#E2E8F0" stroke="#CBD5E1" stroke-width="1"/></svg>`;
      case 'cloudy':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6.5 18h11a4 4 0 0 0 .5-7.97A5.5 5.5 0 0 0 7.3 8.8 4.3 4.3 0 0 0 6.5 18Z" fill="#CBD5E1" stroke="#94A3B8" stroke-width="1.2"/></svg>`;
      case 'rainy':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6.5 15h11a3.6 3.6 0 0 0 .4-7.18A5 5 0 0 0 8.2 6.8 3.8 3.8 0 0 0 6.5 15Z" fill="#94A3B8"/><path d="M8.5 18l-1 2.5M12.5 18l-1 2.5M16.5 18l-1 2.5" stroke="#3B82F6" stroke-width="2" stroke-linecap="round"/></svg>`;
      case 'storm':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M6.5 14.5h11a3.6 3.6 0 0 0 .4-7.18A5 5 0 0 0 8.2 6.3 3.8 3.8 0 0 0 6.5 14.5Z" fill="#64748B"/><polygon points="13 13 9.5 18 12.5 18 11 22 15.5 16.5 12.5 16.5" fill="#FBBF24"/></svg>`;
      case 'rainbow':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M4 17a8 8 0 0 1 16 0" stroke="#FF7EB6" stroke-width="2.4" stroke-linecap="round"/><path d="M6.8 17a5.2 5.2 0 0 1 10.4 0" stroke="#FBBF24" stroke-width="2.2" stroke-linecap="round"/><path d="M9.6 17a2.4 2.4 0 0 1 4.8 0" stroke="#60A5FA" stroke-width="2.2" stroke-linecap="round"/></svg>`;
      case 'starry':
        return `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none"><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" fill="#818CF8"/><circle cx="17" cy="6" r="1.2" fill="#FBBF24"/><circle cx="19.5" cy="9.5" r="0.9" fill="#FBBF24"/></svg>`;
      default:
        return '';
    }
  };

  Manalog.escapeXML = str => String(str).replace(/[<>&'"]/g, c => ({ '<':'&lt;', '>':'&gt;', '&':'&amp;', "'":'&apos;', '"':'&quot;' }[c]));
  Manalog.escapeHTML = str => {
    const div = document.createElement('div');
    div.textContent = str == null ? '' : String(str);
    return div.innerHTML;
  };

  Manalog.generateDefaultBookCover = function (title, color) {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="300" height="420" viewBox="0 0 300 420">
        <defs>
          <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="${color}" stop-opacity="0.88"/>
            <stop offset="100%" stop-color="#ffffff" stop-opacity="0.95"/>
          </linearGradient>
        </defs>
        <rect width="300" height="420" fill="url(#g)"/>
        <rect x="28" y="34" width="244" height="352" rx="18" fill="rgba(255,255,255,0.58)" stroke="rgba(255,255,255,0.92)" stroke-width="2"/>
        <circle cx="150" cy="145" r="46" fill="${color}" fill-opacity="0.24"/>
        <text x="150" y="245" font-family="sans-serif" font-size="22" fill="#2d2d3a" text-anchor="middle">${Manalog.escapeXML(title.slice(0, 12))}</text>
        <text x="150" y="280" font-family="sans-serif" font-size="13" fill="#686a78" text-anchor="middle">Manalog. Book</text>
      </svg>`;
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  };

  Manalog.todayISO = function (offsetDays = 0) {
    const d = new Date();
    d.setDate(d.getDate() + offsetDays);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };

  Manalog.nowTimeHM = function () {
    const d = new Date();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };

  Manalog.uid = function (prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  };

  Manalog.formatMinutes = function (mins) {
    const m = Math.round(mins);
    if (m < 60) return `${m}分`;
    const h = Math.floor(m / 60);
    const r = m % 60;
    return r === 0 ? `${h}時間` : `${h}時間 ${r}分`;
  };

  Manalog.createInitialData = function () {
    return {
      version: 2,
      settings: { dailyGoalMinutes: 120, ambientTheme: 'sakura', autoDailyBackup: true },
      categories: [
        { id: 'cat_1', name: '語学', icon: 'globe', color: '#FF7EB6' },
        { id: 'cat_2', name: 'IT・クリエイティブ', icon: 'code', color: '#60A5FA' }
      ],
      subjects: [
        { id: 'sub_1', name: '英語・TOEIC', icon: 'globe', color: '#FF7EB6', categoryId: 'cat_1' },
        { id: 'sub_2', name: 'プログラミング', icon: 'code', color: '#60A5FA', categoryId: 'cat_2' },
        { id: 'sub_3', name: 'デザイン基礎', icon: 'palette', color: '#A78BFA', categoryId: 'cat_2' }
      ],
      materials: [
        { id: 'mat_1', title: '英単語リスニング帳', subjectId: 'sub_1', coverType: 'data', coverSrc: Manalog.generateDefaultBookCover('英単語リスニング', '#FF7EB6'), crop: null },
        { id: 'mat_2', title: 'Webフロントエンド設計', subjectId: 'sub_2', coverType: 'data', coverSrc: Manalog.generateDefaultBookCover('フロントエンド設計', '#60A5FA'), crop: null },
        { id: 'mat_3', title: 'UIタイポグラフィ入門', subjectId: 'sub_3', coverType: 'data', coverSrc: Manalog.generateDefaultBookCover('UIタイポグラフィ', '#A78BFA'), crop: null }
      ],
      logs: [
        { id: 'log_1', subjectId: 'sub_1', materialId: 'mat_1', date: Manalog.todayISO(0), startTime: '08:30', durationMinutes: 45, weather: 'clear', memo: 'シャドーイング3セット完了！', createdAt: Date.now() - 7200000 },
        { id: 'log_2', subjectId: 'sub_2', materialId: 'mat_2', date: Manalog.todayISO(-1), startTime: '', durationMinutes: 75, weather: 'sunny', memo: 'Liquid Glass UI モジュール設計。', createdAt: Date.now() - 86400000 }
      ],
      heartWeathers: [
        { id: 'hw_1', date: Manalog.todayISO(0), time: '08:15', weather: 'clear', energy: 5, note: 'すっきり目覚め！今日もがんばろう。' }
      ]
    };
  };

  Manalog.loadData = function () {
    try {
      const raw = Manalog.storage.getItem(Manalog.STORAGE_KEY);
      if (!raw) {
        const seed = Manalog.createInitialData();
        Manalog.storage.setItem(Manalog.STORAGE_KEY, JSON.stringify(seed));
        return seed;
      }
      const parsed = JSON.parse(raw);
      parsed.categories = parsed.categories || [{ id: 'cat_1', name: '基本教科', icon: 'folder', color: '#FF7EB6' }];
      parsed.subjects = (parsed.subjects || []).map(s => ({
        icon: 'book',
        categoryId: parsed.categories[0] ? parsed.categories[0].id : '',
        ...s
      }));
      parsed.materials = parsed.materials || [];
      parsed.logs = parsed.logs || [];
      parsed.heartWeathers = parsed.heartWeathers || [];
      parsed.settings = { dailyGoalMinutes: 120, ambientTheme: 'sakura', autoDailyBackup: true, ...(parsed.settings || {}) };
      return parsed;
    } catch (e) {
      return Manalog.createInitialData();
    }
  };

  Manalog.data = Manalog.loadData();

  Manalog.saveData = function () {
    Manalog.storage.setItem(Manalog.STORAGE_KEY, JSON.stringify(Manalog.data));
    Manalog.updateStorageUsage();
  };

  Manalog.updateStorageUsage = function () {
    const el = document.getElementById('storage-usage-text');
    if (!el) return;
    const raw = Manalog.storage.getItem(Manalog.STORAGE_KEY) || '';
    const bytes = new Blob([raw]).size;
    el.textContent = `${(bytes / 1024).toFixed(1)} KB / 約 5,000 KB`;
  };

  Manalog.showToast = function (msg) {
    const box = document.getElementById('toast-container');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = msg;
    box.appendChild(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transition = 'opacity 0.3s';
      setTimeout(() => el.remove(), 300);
    }, 3000);
  };

  Manalog.openModal = id => { const el = document.getElementById(id); if (el) el.classList.add('open'); };
  Manalog.closeModal = id => { const el = document.getElementById(id); if (el) el.classList.remove('open'); };

  Manalog.getCategory = id => Manalog.data.categories.find(c => c.id === id) || { id: '', name: '未分類教科', icon: 'folder', color: '#94A3B8' };
  Manalog.getSubject = id => Manalog.data.subjects.find(s => s.id === id) || { id: '', name: '未分類', icon: 'book', color: '#94A3B8', categoryId: '' };
  Manalog.getMaterial = id => Manalog.data.materials.find(m => m.id === id) || null;

  Manalog.renderBookCoverElement = function (mat, imgClass = 'book-cover-img') {
    if (!mat) return '';
    if (mat.crop && mat.coverType === 'url') {
      const { zoom, offsetX, offsetY } = mat.crop;
      return `<img src="${Manalog.escapeHTML(mat.coverSrc)}" class="${imgClass}" style="position:absolute;top:50%;left:50%;transform:translate(calc(-50% + ${offsetX}%), calc(-50% + ${offsetY}%)) scale(${zoom});max-width:none;width:100%;height:auto;min-height:100%;object-fit:cover;" alt="${Manalog.escapeHTML(mat.title)}" />`;
    }
    return `<img src="${Manalog.escapeHTML(mat.coverSrc)}" class="${imgClass}" alt="${Manalog.escapeHTML(mat.title)}" />`;
  };

  Manalog.downloadJSONFile = function (obj, filename) {
    const blob = new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  Manalog.buildWeatherPicker = function (containerId, currentVal, onSelect) {
    const wrap = document.getElementById(containerId);
    if (!wrap) return;
    wrap.innerHTML = '';
    Manalog.WEATHERS.forEach(w => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `weather-option ${w.id === currentVal ? 'selected' : ''}`;
      btn.innerHTML = `${Manalog.getWeatherSVG(w.id, 24)}<span>${w.label}</span>`;
      btn.addEventListener('click', () => {
        wrap.querySelectorAll('.weather-option').forEach(x => x.classList.remove('selected'));
        btn.classList.add('selected');
        onSelect(w.id);
      });
      wrap.appendChild(btn);
    });
  };
})(window);