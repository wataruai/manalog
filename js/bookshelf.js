(function (global) {
  const Manalog = global.Manalog;

  const selectedSubjects = new Set();
  const selectedMaterials = new Set();
  let dragSubjectIndex = null;
  let dragMaterialIndex = null;

  let bulkTargetSubjectId = '';
  let catModalIcon = 'folder';
  let catModalColor = '#FF7EB6';
  let subModalIcon = 'book';
  let subModalCategoryId = '';
  let matModalSubjectId = '';

  /* Cropper State */
  const CROP_VIEW_W = 210, CROP_VIEW_H = 294;
  let cropState = {
    loaded: false, coverModified: false, sourceType: 'file', rawSrc: '',
    imgObj: null, baseScale: 1, zoom: 1, tx: 0, ty: 0,
    dragging: false, startX: 0, startY: 0, origTx: 0, origTy: 0
  };

  function renderIconPicker(containerId, activeId, onPick) {
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = '';
    Manalog.ICONS.forEach(ic => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `icon-pick-btn ${ic.id === activeId ? 'active' : ''}`;
      btn.title = ic.label;
      btn.innerHTML = Manalog.getIconSVG(ic.id, 18);
      btn.onclick = () => { onPick(ic.id); renderIconPicker(containerId, ic.id, onPick); };
      wrap.appendChild(btn);
    });
  }

  function renderColorPresets(containerId, activeColor, onPick) {
    const wrap = document.getElementById(containerId);
    wrap.innerHTML = '';
    Manalog.SUBJECT_COLOR_PRESETS.forEach(col => {
      const sw = document.createElement('button');
      sw.type = 'button';
      sw.className = `color-swatch ${col.toLowerCase() === activeColor.toLowerCase() ? 'active' : ''}`;
      sw.style.background = col;
      sw.onclick = () => { onPick(col); renderColorPresets(containerId, col, onPick); };
      wrap.appendChild(sw);
    });
  }

  function syncCategoryButton(btnEl, catId) {
    const c = Manalog.data.categories.find(x => x.id === catId);
    if (!c) {
      btnEl.innerHTML = `<span class="picker-left" style="color:var(--text-muted);">未分類</span><span class="picker-caret">▾</span>`;
      return;
    }
    btnEl.innerHTML = `<span class="picker-left">${Manalog.getIconSVG(c.icon, 15, c.color)} <span>${Manalog.escapeHTML(c.name)}</span></span><span class="picker-caret">▾</span>`;
  }

  function updateSubjectBulkBar() {
    const bar = document.getElementById('subject-bulk-bar');
    if (selectedSubjects.size > 0) {
      bar.style.display = 'inline-flex';
      document.getElementById('subject-selected-count').textContent = `${selectedSubjects.size}件選択中`;
    } else {
      bar.style.display = 'none';
    }
  }

  function updateMaterialBulkBar() {
    const bar = document.getElementById('material-bulk-bar');
    if (selectedMaterials.size > 0) {
      bar.style.display = 'inline-flex';
      document.getElementById('material-selected-count').textContent = `${selectedMaterials.size}件選択中`;
      if (!bulkTargetSubjectId && Manalog.data.subjects[0]) bulkTargetSubjectId = Manalog.data.subjects[0].id;
      Manalog.ui.setSubjectBtnLabel(document.getElementById('bulk-material-subject-btn'), bulkTargetSubjectId, '移動先の科目');
    } else {
      bar.style.display = 'none';
    }
  }

  /* Cropper Logic */
  function clampCropOffsets() {
    if (!cropState.imgObj) return;
    const totalScale = cropState.baseScale * cropState.zoom;
    const dispW = cropState.imgObj.naturalWidth * totalScale;
    const dispH = cropState.imgObj.naturalHeight * totalScale;
    const maxTx = Math.max(0, (dispW - CROP_VIEW_W) / 2);
    const maxTy = Math.max(0, (dispH - CROP_VIEW_H) / 2);
    cropState.tx = Math.min(maxTx, Math.max(-maxTx, cropState.tx));
    cropState.ty = Math.min(maxTy, Math.max(-maxTy, cropState.ty));
  }

  function applyCropperTransform() {
    clampCropOffsets();
    const totalScale = cropState.baseScale * cropState.zoom;
    document.getElementById('crop-preview-img').style.transform =
      `translate(calc(-50% + ${cropState.tx}px), calc(-50% + ${cropState.ty}px)) scale(${totalScale})`;
  }

  function setupCropperWithImage(img, src, type) {
    const nw = img.naturalWidth || 300, nh = img.naturalHeight || 420;
    cropState.loaded = true;
    cropState.coverModified = true;
    cropState.sourceType = type;
    cropState.rawSrc = src;
    cropState.imgObj = img;
    cropState.baseScale = Math.max(CROP_VIEW_W / nw, CROP_VIEW_H / nh);
    cropState.zoom = 1; cropState.tx = 0; cropState.ty = 0;

    const previewEl = document.getElementById('crop-preview-img');
    previewEl.src = src;
    previewEl.style.width = `${nw}px`;
    previewEl.style.height = `${nh}px`;
    document.getElementById('crop-zoom-range').value = '1';
    document.getElementById('cropper-container').style.display = 'block';
    applyCropperTransform();
  }

  function initCropperImage(src, type) {
    const img = new Image();
    if (type === 'url') img.crossOrigin = 'anonymous';
    img.onload = () => setupCropperWithImage(img, src, type);
    img.onerror = () => {
      if (type === 'url') {
        const fb = new Image();
        fb.onload = () => setupCropperWithImage(fb, src, 'url-nocors');
        fb.onerror = () => Manalog.showToast('画像を読み込めませんでした');
        fb.src = src;
      } else {
        Manalog.showToast('画像の読み込みに失敗しました');
      }
    };
    img.src = src;
  }

  function handleLocalImageFile(file) {
    if (!file.type.startsWith('image/')) return Manalog.showToast('画像ファイルを選択してください');
    const reader = new FileReader();
    reader.onload = ev => initCropperImage(ev.target.result, 'file');
    reader.readAsDataURL(file);
  }

  function exportCroppedBookData() {
    const OUT_W = 300, OUT_H = 420, ratio = OUT_W / CROP_VIEW_W;
    if (cropState.sourceType === 'url-nocors') {
      return {
        coverType: 'url', coverSrc: cropState.rawSrc,
        crop: { zoom: cropState.zoom, offsetX: Math.round((cropState.tx / CROP_VIEW_W) * 1000) / 10, offsetY: Math.round((cropState.ty / CROP_VIEW_H) * 1000) / 10 }
      };
    }
    try {
      const canvas = document.createElement('canvas');
      canvas.width = OUT_W; canvas.height = OUT_H;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff'; ctx.fillRect(0, 0, OUT_W, OUT_H);
      const totalScale = cropState.baseScale * cropState.zoom * ratio;
      const drawW = cropState.imgObj.naturalWidth * totalScale;
      const drawH = cropState.imgObj.naturalHeight * totalScale;
      ctx.drawImage(cropState.imgObj, (OUT_W / 2) + (cropState.tx * ratio) - (drawW / 2), (OUT_H / 2) + (cropState.ty * ratio) - (drawH / 2), drawW, drawH);
      return { coverType: 'data', coverSrc: canvas.toDataURL('image/jpeg', 0.84), crop: null };
    } catch (err) {
      return {
        coverType: 'url', coverSrc: cropState.rawSrc,
        crop: { zoom: cropState.zoom, offsetX: Math.round((cropState.tx / CROP_VIEW_W) * 1000) / 10, offsetY: Math.round((cropState.ty / CROP_VIEW_H) * 1000) / 10 }
      };
    }
  }

  Manalog.bookshelf = {
    init() {
      /* Category Modal */
      document.getElementById('btn-open-category-modal').addEventListener('click', () => {
        document.getElementById('modal-category-title').textContent = '教科を追加';
        document.getElementById('category-edit-id').value = '';
        document.getElementById('category-name-input').value = '';
        catModalIcon = 'folder';
        catModalColor = '#FF7EB6';
        renderIconPicker('category-icon-picker', catModalIcon, id => { catModalIcon = id; });
        renderColorPresets('category-color-presets', catModalColor, c => { catModalColor = c; });
        Manalog.openModal('modal-category');
      });

      document.getElementById('form-category').addEventListener('submit', e => {
        e.preventDefault();
        const id = document.getElementById('category-edit-id').value;
        const name = document.getElementById('category-name-input').value.trim();
        if (!name) return;
        if (id) {
          const idx = Manalog.data.categories.findIndex(c => c.id === id);
          if (idx >= 0) Manalog.data.categories[idx] = { id, name, icon: catModalIcon, color: catModalColor };
          Manalog.showToast('教科を更新しました');
        } else {
          Manalog.data.categories.push({ id: Manalog.uid('cat'), name, icon: catModalIcon, color: catModalColor });
          Manalog.showToast('教科を追加しました');
        }
        Manalog.saveData();
        Manalog.closeModal('modal-category');
        this.render();
      });

      /* Subject Modal */
      document.getElementById('subject-color-input').addEventListener('input', e => {
        document.getElementById('subject-color-preview-dot').style.background = e.target.value;
        renderColorPresets('subject-color-presets', e.target.value, c => {
          document.getElementById('subject-color-input').value = c;
          document.getElementById('subject-color-preview-dot').style.background = c;
        });
      });

      document.getElementById('subject-category-btn').addEventListener('click', () => {
        const opts = [
          { id: '', label: '未分類', iconHTML: '' },
          ...Manalog.data.categories.map(c => ({ id: c.id, label: c.name, iconHTML: Manalog.getIconSVG(c.icon, 16, c.color) }))
        ];
        Manalog.ui.openOptionPicker({
          title: '所属する教科を選択',
          currentId: subModalCategoryId,
          options: opts,
          onSelect: id => { subModalCategoryId = id; syncCategoryButton(document.getElementById('subject-category-btn'), id); }
        });
      });

      document.getElementById('btn-open-subject-modal').addEventListener('click', () => {
        document.getElementById('modal-subject-title').textContent = '科目を追加';
        document.getElementById('subject-edit-id').value = '';
        document.getElementById('subject-name-input').value = '';
        subModalIcon = 'book';
        subModalCategoryId = Manalog.data.categories[0] ? Manalog.data.categories[0].id : '';
        syncCategoryButton(document.getElementById('subject-category-btn'), subModalCategoryId);
        renderIconPicker('subject-icon-picker', subModalIcon, id => { subModalIcon = id; });
        document.getElementById('subject-color-input').value = '#FF7EB6';
        document.getElementById('subject-color-preview-dot').style.background = '#FF7EB6';
        renderColorPresets('subject-color-presets', '#FF7EB6', c => {
          document.getElementById('subject-color-input').value = c;
          document.getElementById('subject-color-preview-dot').style.background = c;
        });
        Manalog.openModal('modal-subject');
      });

      document.getElementById('form-subject').addEventListener('submit', e => {
        e.preventDefault();
        const id = document.getElementById('subject-edit-id').value;
        const name = document.getElementById('subject-name-input').value.trim();
        const color = document.getElementById('subject-color-input').value;
        if (!name) return;
        const payload = { id: id || Manalog.uid('sub'), name, icon: subModalIcon, color, categoryId: subModalCategoryId };
        if (id) {
          const idx = Manalog.data.subjects.findIndex(s => s.id === id);
          if (idx >= 0) Manalog.data.subjects[idx] = payload;
          Manalog.showToast('科目を更新しました');
        } else {
          Manalog.data.subjects.push(payload);
          Manalog.showToast('科目を追加しました');
        }
        Manalog.saveData();
        Manalog.closeModal('modal-subject');
        this.render();
        Manalog.logs.renderDashboard();
      });

      /* Subject Bulk */
      document.getElementById('btn-clear-subject-selection').addEventListener('click', () => { selectedSubjects.clear(); this.renderSubjects(); });
      document.getElementById('btn-bulk-delete-subjects').addEventListener('click', async () => {
        if (!selectedSubjects.size) return;
        if (Manalog.data.subjects.length - selectedSubjects.size < 1) return Manalog.showToast('最低1つの科目を残してください');
        if (!(await Manalog.ui.confirm(`選択した ${selectedSubjects.size} 件の科目を削除しますか？`))) return;
        Manalog.data.subjects = Manalog.data.subjects.filter(s => !selectedSubjects.has(s.id));
        selectedSubjects.clear();
        Manalog.saveData();
        this.render();
        Manalog.logs.renderDashboard();
        Manalog.showToast('選択した科目を削除しました');
      });

      /* Material Modal & Cropper */
      document.getElementById('btn-open-material-modal').addEventListener('click', () => this.openMaterialModal());
      document.getElementById('mat-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: matModalSubjectId,
          allowNone: false,
          onSelect: id => {
            matModalSubjectId = id;
            Manalog.ui.setSubjectBtnLabel(document.getElementById('mat-subject-btn'), id);
          }
        });
      });

      document.querySelectorAll('#mat-source-switch button').forEach(btn => {
        btn.addEventListener('click', () => {
          document.querySelectorAll('#mat-source-switch button').forEach(b => b.classList.remove('active'));
          btn.classList.add('active');
          const src = btn.dataset.src;
          document.getElementById('mat-src-file-area').style.display = src === 'file' ? 'block' : 'none';
          document.getElementById('mat-src-url-area').style.display = src === 'url' ? 'block' : 'none';
        });
      });

      const dropzone = document.getElementById('mat-dropzone');
      const fileInput = document.getElementById('mat-file-input');
      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', e => { e.preventDefault(); dropzone.classList.remove('dragover'); if (e.dataTransfer.files[0]) handleLocalImageFile(e.dataTransfer.files[0]); });
      fileInput.addEventListener('change', e => { if (e.target.files[0]) handleLocalImageFile(e.target.files[0]); });
      document.getElementById('btn-load-url-img').addEventListener('click', () => {
        const url = document.getElementById('mat-url-input').value.trim();
        if (!url) return Manalog.showToast('画像URLを入力してください');
        initCropperImage(url, 'url');
      });

      document.getElementById('crop-zoom-range').addEventListener('input', e => {
        cropState.zoom = parseFloat(e.target.value);
        cropState.coverModified = true;
        applyCropperTransform();
      });

      const viewport = document.getElementById('crop-viewport');
      viewport.addEventListener('pointerdown', e => {
        if (!cropState.loaded) return;
        cropState.dragging = true;
        cropState.startX = e.clientX; cropState.startY = e.clientY;
        cropState.origTx = cropState.tx; cropState.origTy = cropState.ty;
        viewport.setPointerCapture(e.pointerId);
      });
      viewport.addEventListener('pointermove', e => {
        if (!cropState.dragging) return;
        cropState.tx = cropState.origTx + (e.clientX - cropState.startX);
        cropState.ty = cropState.origTy + (e.clientY - cropState.startY);
        cropState.coverModified = true;
        applyCropperTransform();
      });
      viewport.addEventListener('pointerup', e => {
        cropState.dragging = false;
        try { viewport.releasePointerCapture(e.pointerId); } catch (_) {}
      });

      document.getElementById('form-material').addEventListener('submit', async e => {
        e.preventDefault();
        const editId = document.getElementById('mat-edit-id').value;
        const title = document.getElementById('mat-title-input').value.trim();
        if (!title || !matModalSubjectId) {
          await Manalog.ui.alert('タイトルと関連科目を入力してください。', '入力エラー');
          return;
        }

        if (editId) {
          const idx = Manalog.data.materials.findIndex(m => m.id === editId);
          if (idx >= 0) {
            const cur = Manalog.data.materials[idx];
            let coverData = { coverType: cur.coverType, coverSrc: cur.coverSrc, crop: cur.crop };
            if (cropState.loaded && cropState.coverModified) coverData = exportCroppedBookData();
            Manalog.data.materials[idx] = { ...cur, title, subjectId: matModalSubjectId, ...coverData };
            Manalog.showToast('教材内容を更新しました');
          }
        } else {
          let coverData = cropState.loaded
            ? exportCroppedBookData()
            : { coverType: 'data', coverSrc: Manalog.generateDefaultBookCover(title, Manalog.getSubject(matModalSubjectId).color), crop: null };
          Manalog.data.materials.unshift({ id: Manalog.uid('mat'), title, subjectId: matModalSubjectId, ...coverData });
          Manalog.showToast('本棚に教材を追加しました');
        }
        Manalog.saveData();
        Manalog.closeModal('modal-material');
        this.render();
        Manalog.logs.renderDashboard();
      });

      /* Material Bulk */
      document.getElementById('bulk-material-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: bulkTargetSubjectId,
          allowNone: false,
          onSelect: id => {
            bulkTargetSubjectId = id;
            Manalog.ui.setSubjectBtnLabel(document.getElementById('bulk-material-subject-btn'), id);
          }
        });
      });
      document.getElementById('btn-clear-material-selection').addEventListener('click', () => { selectedMaterials.clear(); this.renderMaterials(); });
      document.getElementById('btn-bulk-move-materials').addEventListener('click', () => {
        if (!bulkTargetSubjectId || !selectedMaterials.size) return;
        Manalog.data.materials.forEach(m => { if (selectedMaterials.has(m.id)) m.subjectId = bulkTargetSubjectId; });
        selectedMaterials.clear();
        Manalog.saveData();
        this.renderMaterials();
        Manalog.logs.renderDashboard();
        Manalog.showToast('選択した教材の科目を変更しました');
      });
      document.getElementById('btn-bulk-delete-materials').addEventListener('click', async () => {
        if (!selectedMaterials.size) return;
        if (!(await Manalog.ui.confirm(`選択した ${selectedMaterials.size} 冊の教材を削除しますか？`))) return;
        Manalog.data.materials = Manalog.data.materials.filter(m => !selectedMaterials.has(m.id));
        selectedMaterials.clear();
        Manalog.saveData();
        this.renderMaterials();
        Manalog.logs.renderDashboard();
        Manalog.showToast('選択した教材を削除しました');
      });
    },

    openMaterialModal(mat = null) {
      const isEdit = !!mat;
      document.getElementById('modal-material-title').textContent = isEdit ? '教材を編集' : '教材（本）を追加';
      document.getElementById('btn-save-material').textContent = isEdit ? '変更を保存する' : '本棚に追加する';
      document.getElementById('mat-edit-id').value = isEdit ? mat.id : '';
      document.getElementById('mat-title-input').value = isEdit ? mat.title : '';
      document.getElementById('mat-url-input').value = (isEdit && mat.coverType === 'url') ? mat.coverSrc : '';
      document.getElementById('mat-file-input').value = '';

      matModalSubjectId = isEdit ? mat.subjectId : (Manalog.data.subjects[0] ? Manalog.data.subjects[0].id : '');
      Manalog.ui.setSubjectBtnLabel(document.getElementById('mat-subject-btn'), matModalSubjectId);

      cropState.loaded = false; cropState.coverModified = false; cropState.rawSrc = '';
      document.getElementById('cropper-container').style.display = 'none';
      if (isEdit && mat.coverSrc) {
        initCropperImage(mat.coverSrc, mat.coverType === 'url' ? 'url' : 'file');
        setTimeout(() => { cropState.coverModified = false; }, 120);
      }
      Manalog.openModal('modal-material');
    },

    render() {
      this.renderCategories();
      this.renderSubjects();
      this.renderMaterials();
    },

    renderCategories() {
      const wrap = document.getElementById('categories-list');
      wrap.innerHTML = '';
      Manalog.data.categories.forEach(c => {
        const chip = document.createElement('div');
        chip.className = 'subject-chip';
        chip.style.cursor = 'default';
        chip.innerHTML = `
          ${Manalog.getIconSVG(c.icon, 16, c.color)}
          <span>${Manalog.escapeHTML(c.name)}</span>
          <button type="button" class="btn btn-icon btn-sm" style="width:24px;height:24px;font-size:0.72rem;">✎</button>
          <button type="button" class="btn btn-icon btn-sm btn-danger" style="width:24px;height:24px;font-size:0.72rem;">✕</button>
        `;
        const [editBtn, delBtn] = chip.querySelectorAll('button');
        editBtn.onclick = () => {
          document.getElementById('modal-category-title').textContent = '教科を編集';
          document.getElementById('category-edit-id').value = c.id;
          document.getElementById('category-name-input').value = c.name;
          catModalIcon = c.icon; catModalColor = c.color;
          renderIconPicker('category-icon-picker', catModalIcon, id => { catModalIcon = id; });
          renderColorPresets('category-color-presets', catModalColor, col => { catModalColor = col; });
          Manalog.openModal('modal-category');
        };
        delBtn.onclick = async () => {
          if (!(await Manalog.ui.confirm(`教科「${c.name}」を削除しますか？（所属科目は未分類になります）`))) return;
          Manalog.data.categories = Manalog.data.categories.filter(x => x.id !== c.id);
          Manalog.saveData();
          this.render();
        };
        wrap.appendChild(chip);
      });
    },

    renderSubjects() {
      const subWrap = document.getElementById('subjects-list');
      subWrap.innerHTML = '';
      Manalog.data.subjects.forEach((s, idx) => {
        const cat = Manalog.getCategory(s.categoryId);
        const chip = document.createElement('div');
        chip.className = `subject-chip ${selectedSubjects.has(s.id) ? 'is-selected' : ''}`;
        chip.draggable = true;
        chip.innerHTML = `
          <span class="drag-handle" title="ドラッグで並び替え">⋮⋮</span>
          <label class="glass-check-label">
            <input type="checkbox" class="glass-checkbox" ${selectedSubjects.has(s.id) ? 'checked' : ''} />
            <span class="glass-check-box"></span>
          </label>
          <span class="subject-dot" style="background:${s.color}; width:11px; height:11px;"></span>
          ${Manalog.getIconSVG(s.icon, 16, s.color)}
          <span>${Manalog.escapeHTML(s.name)}</span>
          <span style="font-size:0.7rem;color:var(--text-muted);">(${Manalog.escapeHTML(cat.name)})</span>
          <button type="button" class="btn btn-icon btn-sm" style="width:24px;height:24px;font-size:0.72rem;" title="編集">✎</button>
          <button type="button" class="btn btn-icon btn-sm btn-danger" style="width:24px;height:24px;font-size:0.72rem;" title="削除">✕</button>
        `;

        const chk = chip.querySelector('input[type="checkbox"]');
        chk.addEventListener('change', () => {
          if (chk.checked) selectedSubjects.add(s.id); else selectedSubjects.delete(s.id);
          chip.classList.toggle('is-selected', chk.checked);
          updateSubjectBulkBar();
        });

        const [editBtn, delBtn] = chip.querySelectorAll('button');
        editBtn.addEventListener('click', () => {
          document.getElementById('modal-subject-title').textContent = '科目を編集';
          document.getElementById('subject-edit-id').value = s.id;
          document.getElementById('subject-name-input').value = s.name;
          subModalIcon = s.icon || 'book';
          subModalCategoryId = s.categoryId || '';
          syncCategoryButton(document.getElementById('subject-category-btn'), subModalCategoryId);
          renderIconPicker('subject-icon-picker', subModalIcon, id => { subModalIcon = id; });
          document.getElementById('subject-color-input').value = s.color;
          document.getElementById('subject-color-preview-dot').style.background = s.color;
          renderColorPresets('subject-color-presets', s.color, c => {
            document.getElementById('subject-color-input').value = c;
            document.getElementById('subject-color-preview-dot').style.background = c;
          });
          Manalog.openModal('modal-subject');
        });
        delBtn.addEventListener('click', async () => {
          if (Manalog.data.subjects.length <= 1) return Manalog.showToast('最低1つの科目が必要です');
          if (!(await Manalog.ui.confirm(`科目「${s.name}」を削除しますか？`))) return;
          Manalog.data.subjects = Manalog.data.subjects.filter(x => x.id !== s.id);
          selectedSubjects.delete(s.id);
          Manalog.saveData();
          this.render();
          Manalog.logs.renderDashboard();
        });

        chip.addEventListener('dragstart', e => { dragSubjectIndex = idx; e.dataTransfer.effectAllowed = 'move'; });
        chip.addEventListener('dragover', e => { e.preventDefault(); if (dragSubjectIndex !== null && dragSubjectIndex !== idx) chip.classList.add('drag-over'); });
        chip.addEventListener('dragleave', () => chip.classList.remove('drag-over'));
        chip.addEventListener('drop', e => {
          e.preventDefault(); chip.classList.remove('drag-over');
          if (dragSubjectIndex === null || dragSubjectIndex === idx) return;
          const moved = Manalog.data.subjects.splice(dragSubjectIndex, 1)[0];
          Manalog.data.subjects.splice(idx, 0, moved);
          dragSubjectIndex = null;
          Manalog.saveData();
          this.renderSubjects();
          Manalog.logs.renderDashboard();
          Manalog.showToast('科目の並び順を変更しました');
        });
        chip.addEventListener('dragend', () => { dragSubjectIndex = null; });
        subWrap.appendChild(chip);
      });
      updateSubjectBulkBar();
    },

    renderMaterials() {
      const grid = document.getElementById('bookshelf-grid');
      grid.innerHTML = '';
      if (!Manalog.data.materials.length) {
        grid.innerHTML = '<div class="empty-state" style="grid-column:1/-1;">まだ教材がありません。「+ 教材を追加」から本の表紙を取り込めます。</div>';
        updateMaterialBulkBar();
        return;
      }

      Manalog.data.materials.forEach((m, idx) => {
        const sub = Manalog.getSubject(m.subjectId);
        const card = document.createElement('div');
        card.className = `glass-sub book-card ${selectedMaterials.has(m.id) ? 'is-selected' : ''}`;
        card.draggable = true;
        card.innerHTML = `
          <div class="book-card-topbar">
            <label class="glass-check-label">
              <input type="checkbox" class="glass-checkbox" ${selectedMaterials.has(m.id) ? 'checked' : ''} />
              <span class="glass-check-box"></span>
            </label>
            <span class="drag-handle" title="ドラッグで並び替え">⋮⋮</span>
          </div>
          <div class="book-cover-frame">${Manalog.renderBookCoverElement(m)}</div>
          <div class="book-title">${Manalog.escapeHTML(m.title)}</div>
          <div class="book-footer">
            <span class="subject-badge" style="font-size:0.71rem;padding:3px 8px;">
              <span class="subject-dot" style="background:${sub.color};"></span>
              ${Manalog.getIconSVG(sub.icon, 12, sub.color)}
              ${Manalog.escapeHTML(sub.name)}
            </span>
            <div style="display:flex;gap:4px;">
              <button type="button" class="btn btn-icon btn-sm" style="width:26px;height:26px;font-size:0.74rem;" title="編集">✎</button>
              <button type="button" class="btn btn-icon btn-sm btn-danger" style="width:26px;height:26px;font-size:0.74rem;" title="削除">✕</button>
            </div>
          </div>
        `;

        const chk = card.querySelector('input[type="checkbox"]');
        chk.addEventListener('change', () => {
          if (chk.checked) selectedMaterials.add(m.id); else selectedMaterials.delete(m.id);
          card.classList.toggle('is-selected', chk.checked);
          updateMaterialBulkBar();
        });

        const [editBtn, delBtn] = card.querySelectorAll('.book-footer button');
        editBtn.addEventListener('click', () => this.openMaterialModal(m));
        delBtn.addEventListener('click', async () => {
          if (!(await Manalog.ui.confirm(`教材「${m.title}」を削除しますか？`))) return;
          Manalog.data.materials = Manalog.data.materials.filter(x => x.id !== m.id);
          selectedMaterials.delete(m.id);
          Manalog.saveData();
          this.renderMaterials();
          Manalog.logs.renderDashboard();
          Manalog.showToast('教材を削除しました');
        });

        card.addEventListener('dragstart', e => { dragMaterialIndex = idx; e.dataTransfer.effectAllowed = 'move'; });
        card.addEventListener('dragover', e => { e.preventDefault(); if (dragMaterialIndex !== null && dragMaterialIndex !== idx) card.classList.add('drag-over'); });
        card.addEventListener('dragleave', () => card.classList.remove('drag-over'));
        card.addEventListener('drop', e => {
          e.preventDefault(); card.classList.remove('drag-over');
          if (dragMaterialIndex === null || dragMaterialIndex === idx) return;
          const moved = Manalog.data.materials.splice(dragMaterialIndex, 1)[0];
          Manalog.data.materials.splice(idx, 0, moved);
          dragMaterialIndex = null;
          Manalog.saveData();
          this.renderMaterials();
          Manalog.logs.renderDashboard();
          Manalog.showToast('教材の並び順を変更しました');
        });
        card.addEventListener('dragend', () => { dragMaterialIndex = null; });
        grid.appendChild(card);
      });
      updateMaterialBulkBar();
    }
  };
})(window);