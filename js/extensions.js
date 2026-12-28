(function (global) {
  const Manalog = global.Manalog;
  let installedExts = [];

  const BUILTIN_SAMPLES = [
    {
      id: 'ext_rpg_study_status',
      name: '学習RPGステータス＆レベル',
      version: '2.0.0',
      author: 'Manalog Studio',
      description: '総学習時間からあなたのレベル・経験値・称号・科目別スキルゲージを計算して表示します。',
      mountPoint: 'dashboard-side',
      styles: '.rpg-wrap{display:flex;flex-direction:column;gap:10px;}.rpg-head{display:flex;justify-content:space-between;align-items:center;}.rpg-lv{font-size:1.3rem;color:var(--accent);}.rpg-title{font-size:0.78rem;padding:3px 10px;border-radius:999px;background:rgba(255,255,255,0.78);}',
      html: '<div class="rpg-wrap" id="ext-rpg-root"></div>',
      script: "function(api){function render(){var s=api.getStats();var xp=s.totalMinutes;var lv=Math.floor(xp/60)+1;var next=xp%60;var pct=Math.round((next/60)*100);var titles=['見習い学習者','集中トラベラー','知識の探求者','習慣マスター','大賢者'];var t=titles[Math.min(titles.length-1,Math.floor((lv-1)/3))];var data=api.getData();var subs=data.subjects.slice(0,3).map(function(sub){var m=data.logs.filter(function(l){return l.subjectId===sub.id;}).reduce(function(a,b){return a+b.durationMinutes;},0);return '<div style=\"font-size:0.76rem;display:flex;justify-content:space-between;margin-top:4px;\"><span>'+sub.name+'</span><span>Lv.'+(Math.floor(m/30)+1)+' ('+m+'分)</span></div>';}).join('');api.container.querySelector('#ext-rpg-root').innerHTML='<div class=\"rpg-head\"><span class=\"rpg-lv\">Lv.'+lv+'</span><span class=\"rpg-title\">'+t+'</span></div>'+api.ui.progressBar(pct,'var(--accent)')+'<div style=\"font-size:0.74rem;color:var(--text-muted);\">次のレベルまであと '+(60-next)+'分 (累計 '+xp+' EXP)</div>'+subs;}render();api.on('logSaved',function(){render();api.toast('EXPを獲得しました！');});}"
    },
    {
      id: 'ext_focus_sound_studio',
      name: '集中サウンドスタジオ（雨音＆せせらぎ）',
      version: '2.0.0',
      author: 'Manalog Studio',
      description: '外部音声不要で「雨音」と「やさしいせせらぎ」をリアルタイム合成・ミックスできる集中用BGMプラグインです。',
      mountPoint: 'extensions-panel',
      styles: '.snd-box{display:flex;flex-direction:column;gap:12px;}.snd-row{display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 12px;border-radius:14px;background:rgba(255,255,255,0.52);}',
      html: '<div class="snd-box"><div class="snd-row"><span>穏やかな雨音</span><input type="range" id="snd-rain" min="0" max="0.4" step="0.01" value="0" style="width:140px;accent-color:var(--accent);"></div><div class="snd-row"><span>集中ホワイトノイズ</span><input type="range" id="snd-wind" min="0" max="0.25" step="0.01" value="0" style="width:140px;accent-color:var(--accent);"></div><div style="display:flex;gap:8px;"><button type="button" class="btn btn-primary btn-sm" id="snd-start">サウンド開始</button><button type="button" class="btn btn-sm" id="snd-stop">停止</button></div></div>',
      script: "function(api){var ctx=null,rainG=null,windG=null;var rIn=api.container.querySelector('#snd-rain'),wIn=api.container.querySelector('#snd-wind');function ensureCtx(){if(ctx)return;var AC=window.AudioContext||window.webkitAudioContext;ctx=new AC();var sz=2*ctx.sampleRate,buf=ctx.createBuffer(1,sz,ctx.sampleRate),out=buf.getChannelData(0),b0=0,b1=0,b2=0;for(var i=0;i<sz;i++){var w=Math.random()*2-1;b0=0.997*b0+w*0.029;b1=0.985*b1+w*0.032;b2=0.95*b2+w*0.048;out[i]=(b0+b1+b2+w*0.05)*0.4;}var s1=ctx.createBufferSource();s1.buffer=buf;s1.loop=true;var f1=ctx.createBiquadFilter();f1.type='lowpass';f1.frequency.value=850;rainG=ctx.createGain();rainG.gain.value=parseFloat(rIn.value);s1.connect(f1);f1.connect(rainG);rainG.connect(ctx.destination);s1.start();var buf2=ctx.createBuffer(1,sz,ctx.sampleRate),out2=buf2.getChannelData(0);for(var j=0;j<sz;j++){out2[j]=(Math.random()*2-1)*0.25;}var s2=ctx.createBufferSource();s2.buffer=buf2;s2.loop=true;var f2=ctx.createBiquadFilter();f2.type='bandpass';f2.frequency.value=420;windG=ctx.createGain();windG.gain.value=parseFloat(wIn.value);s2.connect(f2);f2.connect(windG);windG.connect(ctx.destination);s2.start();}api.container.querySelector('#snd-start').addEventListener('click',function(){ensureCtx();if(parseFloat(rIn.value)===0&&parseFloat(wIn.value)===0){rIn.value=0.14;rainG.gain.value=0.14;}api.toast('集中サウンドを再生中');});api.container.querySelector('#snd-stop').addEventListener('click',function(){if(ctx){ctx.close();ctx=null;rainG=null;windG=null;}api.toast('サウンドを停止しました');});rIn.addEventListener('input',function(){if(rainG)rainG.gain.value=parseFloat(rIn.value);});wIn.addEventListener('input',function(){if(windG)windG.gain.value=parseFloat(wIn.value);});}"
    }
  ];

  function loadExtensions() {
    try {
      const raw = Manalog.storage.getItem(Manalog.EXT_KEY);
      installedExts = raw ? JSON.parse(raw) : [];
    } catch (e) {
      installedExts = [];
    }
  }

  function saveExtensions() {
    Manalog.storage.setItem(Manalog.EXT_KEY, JSON.stringify(installedExts));
  }

  function computeStats() {
    const today = Manalog.todayISO(0);
    const weekStart = Manalog.todayISO(-6);
    let totalMinutes = 0;
    let todayMinutes = 0;
    let weekMinutes = 0;

    Manalog.data.logs.forEach(l => {
      const m = Number(l.durationMinutes || 0);
      totalMinutes += m;
      if (l.date === today) todayMinutes += m;
      if (l.date >= weekStart && l.date <= today) weekMinutes += m;
    });

    return {
      totalMinutes,
      todayMinutes,
      weekMinutes,
      totalLogs: Manalog.data.logs.length
    };
  }

  function mountAllEnabled() {
    const mountPoints = {
      'dashboard-side': document.getElementById('ext-mount-dashboard-side'),
      'dashboard-main': document.getElementById('ext-mount-dashboard-main'),
      'extensions-panel': document.getElementById('ext-mount-extensions-panel')
    };

    Object.values(mountPoints).forEach(el => { if (el) el.innerHTML = ''; });
    document.querySelectorAll('style[data-ext-style]').forEach(s => s.remove());

    const activeExts = installedExts.filter(ext => ext.enabled);

    activeExts.forEach(ext => {
      const target = mountPoints[ext.mountPoint] || mountPoints['extensions-panel'];
      if (!target) return;

      if (ext.styles) {
        const styleEl = document.createElement('style');
        styleEl.setAttribute('data-ext-style', ext.id);
        styleEl.textContent = ext.styles;
        document.head.appendChild(styleEl);
      }

      const card = document.createElement('div');
      card.className = 'glass card';
      card.setAttribute('data-ext-id', ext.id);
      card.innerHTML = `
        <div class="card-header" style="margin-bottom:12px;">
          <h3 class="card-title" style="font-size:0.98rem;">${Manalog.escapeHTML(ext.name)}</h3>
          <span style="font-size:0.72rem;color:var(--text-muted);">v${Manalog.escapeHTML(ext.version || '1.0')}</span>
        </div>
        <div class="ext-body">${ext.html || ''}</div>
      `;
      target.appendChild(card);

      if (ext.script) {
        try {
          const fn = new Function('return (' + ext.script + ')')();
          if (typeof fn === 'function') {
            const api = {
              container: card.querySelector('.ext-body'),
              getData: () => JSON.parse(JSON.stringify(Manalog.data)),
              getStats: computeStats,
              toast: msg => Manalog.showToast(msg),
              on: (ev, cb) => Manalog.on(ev, cb),
              ui: {
                progressBar: (pct, color = 'var(--accent)') => {
                  const p = Math.max(0, Math.min(100, Number(pct) || 0));
                  return `<div style="width:100%;height:12px;border-radius:999px;background:rgba(255,255,255,0.52);border:1px solid rgba(255,255,255,0.78);overflow:hidden;"><div style="width:${p}%;height:100%;background:${color};border-radius:999px;transition:width 0.35s;"></div></div>`;
                }
              },
              actions: {
                navigate: tab => { if (Manalog.switchTab) Manalog.switchTab(tab); },
                addLog: partial => {
                  const firstSub = Manalog.data.subjects[0] ? Manalog.data.subjects[0].id : '';
                  const entry = {
                    id: Manalog.uid('log'),
                    date: partial.date || Manalog.todayISO(0),
                    startTime: partial.startTime !== undefined ? partial.startTime : '',
                    durationMinutes: Math.max(1, Number(partial.durationMinutes || 15)),
                    subjectId: partial.subjectId || firstSub,
                    materialId: partial.materialId || '',
                    weather: partial.weather || 'sunny',
                    memo: partial.memo || '[拡張機能から記録]',
                    createdAt: Date.now()
                  };
                  Manalog.data.logs.unshift(entry);
                  Manalog.saveData();
                  Manalog.logs.renderDashboard();
                  Manalog.logs.renderAll();
                  Manalog.emit('logSaved', entry);
                }
              },
              storage: {
                get: () => {
                  try { return JSON.parse(Manalog.storage.getItem(`manalog_ext_store_${ext.id}`) || 'null'); }
                  catch (_) { return null; }
                },
                set: val => Manalog.storage.setItem(`manalog_ext_store_${ext.id}`, JSON.stringify(val))
              }
            };
            fn(api);
          }
        } catch (err) {
          console.error(`Extension [${ext.id}] error:`, err);
          card.querySelector('.ext-body').innerHTML += `<p style="color:#d9304f;font-size:0.8rem;margin-top:6px;">実行エラー: ${Manalog.escapeHTML(err.message)}</p>`;
        }
      }
    });

    if (mountPoints['extensions-panel'] && mountPoints['extensions-panel'].innerHTML === '') {
      mountPoints['extensions-panel'].innerHTML = '<div class="empty-state">「拡張機能パネル」向け拡張機能を有効にするとここに表示されます。</div>';
    }
  }

  function registerExtensionObject(ext) {
    if (!ext || !ext.id || !ext.name) throw new Error('id と name は必須です');
    const idx = installedExts.findIndex(x => x.id === ext.id);
    const entry = {
      id: String(ext.id),
      name: String(ext.name),
      version: String(ext.version || '1.0.0'),
      author: String(ext.author || 'Unknown'),
      description: String(ext.description || ''),
      mountPoint: ext.mountPoint || 'dashboard-side',
      styles: ext.styles || '',
      html: ext.html || '',
      script: ext.script || '',
      enabled: true
    };
    if (idx >= 0) installedExts[idx] = entry;
    else installedExts.push(entry);
    return entry;
  }

  function installFromFile(file) {
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const ext = JSON.parse(ev.target.result);
        const entry = registerExtensionObject(ext);
        saveExtensions();
        Manalog.extensions.renderList();
        mountAllEnabled();
        Manalog.showToast(`拡張機能「${entry.name}」を読み込みました`);
      } catch (err) {
        Manalog.showToast(`.manalogext の形式が不正です: ${err.message}`);
      }
    };
    reader.readAsText(file);
  }

  Manalog.extensions = {
    init() {
      loadExtensions();
      mountAllEnabled();

      const dropzone = document.getElementById('ext-dropzone');
      const fileInput = document.getElementById('ext-file-input');

      dropzone.addEventListener('click', () => fileInput.click());
      dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('dragover'); });
      dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
      dropzone.addEventListener('drop', e => {
        e.preventDefault();
        dropzone.classList.remove('dragover');
        [...e.dataTransfer.files].forEach(installFromFile);
      });
      fileInput.addEventListener('change', e => {
        [...e.target.files].forEach(installFromFile);
        e.target.value = '';
      });

      document.getElementById('btn-install-builtin-samples').addEventListener('click', () => {
        BUILTIN_SAMPLES.forEach(registerExtensionObject);
        saveExtensions();
        this.renderList();
        mountAllEnabled();
        Manalog.showToast('公式サンプル拡張機能（2種）を読み込みました');
      });
    },

    renderList() {
      const wrap = document.getElementById('extensions-list');
      if (!installedExts.length) {
        wrap.innerHTML = '<div class="empty-state">拡張機能はまだ読み込まれていません。<br>上の「公式サンプルを読み込む」または <code>.manalogext</code> ファイルをドロップしてください。</div>';
        return;
      }

      wrap.innerHTML = '';
      installedExts.forEach(ext => {
        const item = document.createElement('div');
        item.className = 'log-item';
        item.innerHTML = `
          <div class="log-left">
            <div class="log-meta">
              <div class="log-top-row">
                <strong style="font-size:0.94rem;">${Manalog.escapeHTML(ext.name)}</strong>
                <span class="subject-badge" style="font-size:0.72rem;">v${Manalog.escapeHTML(ext.version)} / ${Manalog.escapeHTML(ext.author)}</span>
              </div>
              <div class="log-memo" style="white-space:normal;">${Manalog.escapeHTML(ext.description)}</div>
            </div>
          </div>
          <div class="log-right">
            <button type="button" class="btn btn-sm ${ext.enabled ? 'btn-primary' : ''}">${ext.enabled ? '有効' : '無効'}</button>
            <button type="button" class="btn btn-icon btn-sm btn-danger" title="削除">✕</button>
          </div>`;
        const [toggleBtn, delBtn] = item.querySelectorAll('button');
        toggleBtn.addEventListener('click', () => {
          ext.enabled = !ext.enabled;
          saveExtensions();
          this.renderList();
          mountAllEnabled();
        });
        delBtn.addEventListener('click', async () => {
          if (!(await Manalog.ui.confirm(`拡張機能「${ext.name}」を削除しますか？`))) return;
          installedExts = installedExts.filter(x => x.id !== ext.id);
          saveExtensions();
          this.renderList();
          mountAllEnabled();
        });
        wrap.appendChild(item);
      });
    }
  };
})(window);