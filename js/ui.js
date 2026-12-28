(function (global) {
  const Manalog = global.Manalog;

  /* 1. Liquid Glass Alert / Confirm Dialog */
  function openDialog({ title, message, isConfirm }) {
    return new Promise(resolve => {
      const modal = document.getElementById('modal-ui-dialog');
      document.getElementById('ui-dialog-title').textContent = title || 'お知らせ';
      document.getElementById('ui-dialog-message').textContent = message || '';
      const okBtn = document.getElementById('ui-dialog-ok');
      const cancelBtn = document.getElementById('ui-dialog-cancel');
      cancelBtn.style.display = isConfirm ? 'inline-flex' : 'none';

      function cleanup(res) {
        modal.classList.remove('open');
        okBtn.onclick = null;
        cancelBtn.onclick = null;
        resolve(res);
      }
      okBtn.onclick = () => cleanup(true);
      cancelBtn.onclick = () => cleanup(false);
      modal.classList.add('open');
    });
  }

  /* 2. Subject Picker Popup (Grouped by 教科 + Icon + Color) */
  function openSubjectPicker({ currentId, includeAll, allLabel = 'すべて', allowNone = false, onSelect }) {
    document.getElementById('ui-select-title').textContent = '科目を選択';
    const body = document.getElementById('ui-select-body');
    body.innerHTML = '';

    if (allowNone) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ui-select-option ${!currentId ? 'selected' : ''}`;
      btn.innerHTML = `<span class="picker-left"><span style="opacity:0.6;">—</span> <span>選択なし</span></span>`;
      btn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect(''); };
      body.appendChild(btn);
    }

    if (includeAll) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ui-select-option ${currentId === 'all' ? 'selected' : ''}`;
      btn.innerHTML = `<span class="picker-left">${Manalog.getIconSVG('star', 16)} <span>${Manalog.escapeHTML(allLabel)}</span></span>`;
      btn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect('all'); };
      body.appendChild(btn);
    }

    const cats = [...Manalog.data.categories, { id: '__none', name: 'その他・未分類', icon: 'folder', color: '#94A3B8' }];
    cats.forEach(cat => {
      const subs = Manalog.data.subjects.filter(s => {
        if (cat.id === '__none') return !s.categoryId || !Manalog.data.categories.some(c => c.id === s.categoryId);
        return s.categoryId === cat.id;
      });
      if (!subs.length) return;

      const header = document.createElement('div');
      header.className = 'ui-select-group-title';
      header.innerHTML = `<span style="display:inline-flex;align-items:center;gap:5px;">${Manalog.getIconSVG(cat.icon, 13, cat.color)} ${Manalog.escapeHTML(cat.name)}</span>`;
      body.appendChild(header);

      subs.forEach(s => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `ui-select-option ${s.id === currentId ? 'selected' : ''}`;
        btn.innerHTML = `
          <span class="picker-left">
            <span class="subject-dot" style="background:${s.color};width:11px;height:11px;"></span>
            ${Manalog.getIconSVG(s.icon, 17, s.color)}
            <span>${Manalog.escapeHTML(s.name)}</span>
          </span>
          ${s.id === currentId ? '<span style="color:var(--accent);">✓</span>' : ''}
        `;
        btn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect(s.id); };
        body.appendChild(btn);
      });
    });

    Manalog.openModal('modal-ui-select');
  }

  /* 3. Material Picker Popup (Filtered by SubjectId + Book Cover Thumb) */
  function openMaterialPicker({ currentId, subjectId, onSelect }) {
    document.getElementById('ui-select-title').textContent = '教材（本）を選択';
    const body = document.getElementById('ui-select-body');
    body.innerHTML = '';

    const noneBtn = document.createElement('button');
    noneBtn.type = 'button';
    noneBtn.className = `ui-select-option ${!currentId ? 'selected' : ''}`;
    noneBtn.innerHTML = `<span class="picker-left">${Manalog.getIconSVG('book', 18, '#8a8d9b')} <span>教材指定なし</span></span>`;
    noneBtn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect(''); };
    body.appendChild(noneBtn);

    if (!subjectId) {
      const hint = document.createElement('div');
      hint.className = 'empty-state';
      hint.style.padding = '16px';
      hint.textContent = '先に科目を選択すると、その科目に登録された教材が表示されます。';
      body.appendChild(hint);
    } else {
      const mats = Manalog.data.materials.filter(m => m.subjectId === subjectId);
      if (!mats.length) {
        const hint = document.createElement('div');
        hint.className = 'empty-state';
        hint.style.padding = '16px';
        hint.textContent = 'この科目に紐づく教材はまだ登録されていません。';
        body.appendChild(hint);
      } else {
        mats.forEach(m => {
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = `ui-select-option ${m.id === currentId ? 'selected' : ''}`;
          btn.innerHTML = `
            <span class="picker-left">
              <div class="book-thumb-mini" style="width:26px;">${Manalog.renderBookCoverElement(m)}</div>
              <span>${Manalog.escapeHTML(m.title)}</span>
            </span>
            ${m.id === currentId ? '<span style="color:var(--accent);">✓</span>' : ''}
          `;
          btn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect(m.id); };
          body.appendChild(btn);
        });
      }
    }

    Manalog.openModal('modal-ui-select');
  }

  /* 4. Generic List Picker Popup (教科, 天気など) */
  function openOptionPicker({ title, currentId, options, onSelect }) {
    document.getElementById('ui-select-title').textContent = title;
    const body = document.getElementById('ui-select-body');
    body.innerHTML = '';
    options.forEach(opt => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `ui-select-option ${opt.id === currentId ? 'selected' : ''}`;
      btn.innerHTML = `
        <span class="picker-left">${opt.iconHTML || ''} <span>${Manalog.escapeHTML(opt.label)}</span></span>
        ${opt.id === currentId ? '<span style="color:var(--accent);">✓</span>' : ''}
      `;
      btn.onclick = () => { Manalog.closeModal('modal-ui-select'); onSelect(opt.id); };
      body.appendChild(btn);
    });
    Manalog.openModal('modal-ui-select');
  }

  /* 5. Liquid Glass Date Picker */
  function openDatePicker(currentISO, onSelect) {
    let viewDate = currentISO ? new Date(currentISO + 'T00:00:00') : new Date();
    let vy = viewDate.getFullYear(), vm = viewDate.getMonth();

    function render() {
      document.getElementById('ui-date-month-label').textContent = `${vy}年 ${vm + 1}月`;
      const grid = document.getElementById('ui-date-grid');
      grid.innerHTML = '';
      const firstDay = new Date(vy, vm, 1).getDay();
      const daysInMonth = new Date(vy, vm + 1, 0).getDate();

      for (let i = 0; i < firstDay; i++) {
        grid.appendChild(document.createElement('div'));
      }
      for (let d = 1; d <= daysInMonth; d++) {
        const iso = `${vy}-${String(vm + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `cal-mini-day ${iso === currentISO ? 'selected' : ''}`;
        btn.textContent = d;
        btn.onclick = () => { Manalog.closeModal('modal-ui-date'); onSelect(iso); };
        grid.appendChild(btn);
      }
    }

    document.getElementById('ui-date-prev').onclick = () => { vm--; if (vm < 0) { vm = 11; vy--; } render(); };
    document.getElementById('ui-date-next').onclick = () => { vm++; if (vm > 11) { vm = 0; vy++; } render(); };
    document.getElementById('ui-date-today').onclick = () => {
      Manalog.closeModal('modal-ui-date');
      onSelect(Manalog.todayISO(0));
    };

    render();
    Manalog.openModal('modal-ui-date');
  }

  /* 6. Liquid Glass Time Picker */
  function openTimePicker(currentHM, onSelect) {
    let [hh, mm] = (currentHM || Manalog.nowTimeHM()).split(':');
    const hCol = document.getElementById('ui-time-hours');
    const mCol = document.getElementById('ui-time-mins');

    function renderCols() {
      hCol.innerHTML = '';
      for (let i = 0; i < 24; i++) {
        const v = String(i).padStart(2, '0');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `time-cell-btn ${v === hh ? 'selected' : ''}`;
        btn.textContent = v;
        btn.onclick = () => { hh = v; renderCols(); };
        hCol.appendChild(btn);
      }
      mCol.innerHTML = '';
      for (let i = 0; i < 60; i++) {
        const v = String(i).padStart(2, '0');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `time-cell-btn ${v === mm ? 'selected' : ''}`;
        btn.textContent = v;
        btn.onclick = () => { mm = v; renderCols(); };
        mCol.appendChild(btn);
      }
    }

    document.getElementById('ui-time-now').onclick = () => {
      const now = Manalog.nowTimeHM().split(':');
      hh = now[0]; mm = now[1];
      renderCols();
    };
    document.getElementById('ui-time-confirm').onclick = () => {
      Manalog.closeModal('modal-ui-time');
      onSelect(`${hh}:${mm}`);
    };

    renderCols();
    Manalog.openModal('modal-ui-time');
    setTimeout(() => {
      const selH = hCol.querySelector('.selected');
      const selM = mCol.querySelector('.selected');
      if (selH) selH.scrollIntoView({ block: 'center' });
      if (selM) selM.scrollIntoView({ block: 'center' });
    }, 30);
  }

  /* Helper: Set Picker Button Display */
  function setSubjectBtnLabel(btnEl, subjectId, emptyText = '科目を選択...') {
    if (!btnEl) return;
    if (!subjectId) {
      btnEl.innerHTML = `<span class="picker-left" style="color:var(--text-muted);">${Manalog.escapeHTML(emptyText)}</span><span class="picker-caret">▾</span>`;
      return;
    }
    if (subjectId === 'all') {
      btnEl.innerHTML = `<span class="picker-left">${Manalog.getIconSVG('star', 15)} <span>すべての科目</span></span><span class="picker-caret">▾</span>`;
      return;
    }
    const s = Manalog.getSubject(subjectId);
    btnEl.innerHTML = `
      <span class="picker-left">
        <span class="subject-dot" style="background:${s.color};"></span>
        ${Manalog.getIconSVG(s.icon, 15, s.color)}
        <span>${Manalog.escapeHTML(s.name)}</span>
      </span>
      <span class="picker-caret">▾</span>
    `;
  }

  function setMaterialBtnLabel(btnEl, materialId) {
    if (!btnEl) return;
    const mat = Manalog.getMaterial(materialId);
    if (!mat) {
      btnEl.innerHTML = `<span class="picker-left" style="color:var(--text-muted);">教材指定なし</span><span class="picker-caret">▾</span>`;
      return;
    }
    btnEl.innerHTML = `
      <span class="picker-left">
        <div class="book-thumb-mini" style="width:18px;">${Manalog.renderBookCoverElement(mat)}</div>
        <span>${Manalog.escapeHTML(mat.title)}</span>
      </span>
      <span class="picker-caret">▾</span>
    `;
  }

  Manalog.ui = {
    alert: (message, title = 'お知らせ') => openDialog({ title, message, isConfirm: false }),
    confirm: (message, title = '確認') => openDialog({ title, message, isConfirm: true }),
    openSubjectPicker,
    openMaterialPicker,
    openOptionPicker,
    openDatePicker,
    openTimePicker,
    setSubjectBtnLabel,
    setMaterialBtnLabel
  };
})(window);