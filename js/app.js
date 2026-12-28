(function (global) {
  const Manalog = global.Manalog;

  function applyTheme(themeName) {
    document.body.setAttribute('data-theme', themeName || 'sakura');
    document.querySelectorAll('#theme-picker button').forEach(b => {
      b.classList.toggle('active', b.dataset.theme === themeName);
    });
  }

  function switchTab(tabId) {
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tab === tabId);
    });
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.toggle('active', sec.id === `view-${tabId}`);
    });
    if (tabId === 'calendar') Manalog.calendar.render();
    if (tabId === 'analytics') Manalog.analytics.render();
    if (tabId === 'bookshelf') Manalog.bookshelf.render();
    if (tabId === 'logs') Manalog.logs.renderAll();
    if (tabId === 'extensions') Manalog.extensions.renderList();
    if (tabId === 'settings') renderSettings();
    if (tabId === 'dashboard') Manalog.logs.renderDashboard();
    Manalog.emit('tabChanged', tabId);
  }

  Manalog.switchTab = switchTab;

  function renderSettings() {
    document.getElementById('set-daily-goal').value = Manalog.data.settings.dailyGoalMinutes || 120;
    document.getElementById('set-auto-backup').checked = Manalog.data.settings.autoDailyBackup !== false;
    applyTheme(Manalog.data.settings.ambientTheme);
    Manalog.updateStorageUsage();
  }

  function exportAllManalog(prefix = 'Manalog', dateLabel = null) {
    const stamp = (dateLabel || Manalog.todayISO(0)).replace(/-/g, '');
    Manalog.downloadJSONFile(
      { ...Manalog.data, fileType: 'manalog', exportedAt: new Date().toISOString() },
      `${prefix}_${stamp}.manalog`
    );
  }

  function checkDailyAutoBackup() {
    const today = Manalog.todayISO(0);
    const lastDate = Manalog.storage.getItem(Manalog.AUTO_BACKUP_DATE_KEY);

    if (!lastDate) {
      Manalog.storage.setItem(Manalog.AUTO_BACKUP_DATE_KEY, today);
      return;
    }

    if (lastDate < today && Manalog.data.settings.autoDailyBackup !== false) {
      exportAllManalog('Manalog_AutoBackup', lastDate);
      Manalog.storage.setItem(Manalog.AUTO_BACKUP_DATE_KEY, today);
      Manalog.showToast(`前日（${lastDate}）までのセーブデータを自動保存しました`);
    } else if (lastDate !== today) {
      Manalog.storage.setItem(Manalog.AUTO_BACKUP_DATE_KEY, today);
    }
  }

  function initApp() {
    try {
      if (!Manalog) {
        throw new Error('js/core.js が読み込まれていません。');
      }
      const requiredModules = [
        ['ui', 'js/ui.js'],
        ['timer', 'js/timer.js'],
        ['logs', 'js/logs.js'],
        ['bookshelf', 'js/bookshelf.js'],
        ['calendar', 'js/calendar.js'],
        ['analytics', 'js/analytics.js'],
        ['extensions', 'js/extensions.js']
      ];
      const missing = requiredModules.filter(([key]) => !Manalog[key]).map(([, file]) => file);
      if (missing.length > 0) {
        throw new Error('次のファイルが読み込まれていません（index.html の <script> 記述・ファイル配置・コンソールエラーをご確認ください）: ' + missing.join(', '));
      }

      applyTheme(Manalog.data.settings.ambientTheme);

      document.querySelectorAll('.nav-btn').forEach(btn => {
        btn.addEventListener('click', () => switchTab(btn.dataset.tab));
      });
      document.getElementById('btn-dash-to-logs').addEventListener('click', () => switchTab('logs'));

      const burgerBtn = document.getElementById('btn-hamburger');
      const burgerMenu = document.getElementById('hamburger-menu');
      burgerBtn.addEventListener('click', e => {
        e.stopPropagation();
        burgerMenu.classList.toggle('open');
      });
      document.addEventListener('click', () => burgerMenu.classList.remove('open'));
      burgerMenu.addEventListener('click', e => e.stopPropagation());

      burgerMenu.querySelectorAll('[data-menu-tab]').forEach(item => {
        item.addEventListener('click', () => {
          burgerMenu.classList.remove('open');
          switchTab(item.dataset.menuTab);
        });
      });

      document.querySelectorAll('#quick-theme-dots .theme-dot').forEach(dot => {
        dot.addEventListener('click', () => {
          Manalog.data.settings.ambientTheme = dot.dataset.theme;
          applyTheme(dot.dataset.theme);
          Manalog.saveData();
          Manalog.showToast('テーマを変更しました');
        });
      });

      document.getElementById('menu-quick-export').addEventListener('click', () => {
        burgerMenu.classList.remove('open');
        exportAllManalog();
        Manalog.showToast('.manalog ファイルを書き出しました');
      });

      document.querySelectorAll('[data-close-modal]').forEach(btn => {
        btn.addEventListener('click', () => Manalog.closeModal(btn.dataset.closeModal));
      });
      document.querySelectorAll('.modal-backdrop').forEach(bd => {
        bd.addEventListener('click', e => {
          if (e.target === bd && bd.id !== 'modal-ui-dialog') bd.classList.remove('open');
        });
      });

      document.querySelectorAll('#theme-picker button').forEach(btn => {
        btn.addEventListener('click', () => {
          Manalog.data.settings.ambientTheme = btn.dataset.theme;
          applyTheme(btn.dataset.theme);
          Manalog.saveData();
        });
      });

      document.getElementById('btn-save-settings').addEventListener('click', () => {
        const goal = parseInt(document.getElementById('set-daily-goal').value, 10);
        if (goal >= 10) Manalog.data.settings.dailyGoalMinutes = goal;
        Manalog.data.settings.autoDailyBackup = document.getElementById('set-auto-backup').checked;
        Manalog.saveData();
        Manalog.logs.renderDashboard();
        Manalog.showToast('設定を保存しました');
      });

      document.getElementById('btn-export-manalog').addEventListener('click', () => {
        exportAllManalog();
        Manalog.showToast('.manalog ファイルを書き出しました');
      });

      document.getElementById('btn-export-heartweather').addEventListener('click', () => {
        const stamp = Manalog.todayISO(0).replace(/-/g, '');
        Manalog.downloadJSONFile({
          fileType: 'heartweather',
          version: 1,
          exportedAt: new Date().toISOString(),
          heartWeathers: Manalog.data.heartWeathers
        }, `HeartWeather_${stamp}.heartweather`);
        Manalog.showToast('.heartweather ファイルを書き出しました');
      });

      const importInput = document.getElementById('import-file-input');
      document.getElementById('btn-trigger-import').addEventListener('click', () => importInput.click());
      importInput.addEventListener('change', e => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = async ev => {
          try {
            const parsed = JSON.parse(ev.target.result);
            if (file.name.endsWith('.heartweather') || parsed.fileType === 'heartweather') {
              if (!Array.isArray(parsed.heartWeathers)) throw new Error('Invalid');
              const existing = new Set(Manalog.data.heartWeathers.map(h => h.id));
              let added = 0;
              parsed.heartWeathers.forEach(hw => {
                if (!existing.has(hw.id)) { Manalog.data.heartWeathers.push(hw); added++; }
              });
              Manalog.saveData();
              Manalog.logs.renderDashboard();
              Manalog.showToast(`心の天気を ${added}件 読み込みました`);
            } else if (parsed.subjects && parsed.logs) {
              if (!(await Manalog.ui.confirm('現在のデータを読み込んだ .manalog データで置き換えますか？'))) return;
              Manalog.data = {
                version: parsed.version || 2,
                settings: { dailyGoalMinutes: 120, ambientTheme: 'sakura', autoDailyBackup: true, ...(parsed.settings || {}) },
                categories: parsed.categories || [{ id: 'cat_1', name: '基本教科', icon: 'folder', color: '#FF7EB6' }],
                subjects: (parsed.subjects || []).map(s => ({ icon: 'book', categoryId: 'cat_1', ...s })),
                materials: parsed.materials || [],
                logs: parsed.logs || [],
                heartWeathers: parsed.heartWeathers || []
              };
              Manalog.saveData();
              applyTheme(Manalog.data.settings.ambientTheme);
              Manalog.logs.renderDashboard();
              Manalog.bookshelf.render();
              Manalog.logs.renderAll();
              Manalog.showToast('.manalog データを復元しました');
            } else {
              throw new Error('Unknown schema');
            }
          } catch (err) {
            Manalog.showToast('ファイルの形式が正しくありません');
          }
          e.target.value = '';
        };
        reader.readAsText(file);
      });

      document.getElementById('btn-reset-all').addEventListener('click', async () => {
        if (!(await Manalog.ui.confirm('本当にすべての学習記録・教材データを初期化しますか？'))) return;
        Manalog.data = Manalog.createInitialData();
        Manalog.saveData();
        applyTheme(Manalog.data.settings.ambientTheme);
        Manalog.logs.renderDashboard();
        Manalog.bookshelf.render();
        Manalog.logs.renderAll();
        renderSettings();
        Manalog.showToast('データを初期化しました');
      });

      Manalog.timer.init();
      Manalog.logs.init();
      Manalog.bookshelf.init();
      Manalog.calendar.init();
      Manalog.analytics.init();
      Manalog.extensions.init();

      Manalog.logs.renderDashboard();
      Manalog.updateStorageUsage();

      checkDailyAutoBackup();
    } catch (err) {
      console.error(err);
      const warn = document.createElement('div');
      warn.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:9999;background:#d9304f;color:#fff;padding:12px 20px;font-size:14px;';
      warn.textContent = '初期化エラー: ' + err.message;
      document.body.prepend(warn);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})(window);