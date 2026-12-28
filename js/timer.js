(function (global) {
  const Manalog = global.Manalog;

  let timerState = {
    mode: 'stopwatch',
    running: false,
    startTimestamp: null,
    accumulatedMs: 0,
    pomoDurationMs: 25 * 60 * 1000,
    subjectId: '',
    materialId: ''
  };
  let timerInterval = null;

  function persistTimerState() {
    Manalog.storage.setItem(Manalog.TIMER_STATE_KEY, JSON.stringify(timerState));
  }

  function getElapsedMs() {
    if (!timerState.running || !timerState.startTimestamp) return timerState.accumulatedMs;
    return timerState.accumulatedMs + (Date.now() - timerState.startTimestamp);
  }

  function updateModeUI() {
    document.querySelectorAll('#timer-mode-switch button').forEach(b => {
      b.classList.toggle('active', b.dataset.mode === timerState.mode);
    });
  }

  function syncPickerButtons() {
    // 選んだ科目が存在しない場合や未選択の場合、教材も整合性をとる
    if (timerState.subjectId && !Manalog.data.subjects.some(s => s.id === timerState.subjectId)) {
      timerState.subjectId = '';
      timerState.materialId = '';
    }
    if (timerState.materialId) {
      const m = Manalog.getMaterial(timerState.materialId);
      if (!m || m.subjectId !== timerState.subjectId) timerState.materialId = '';
    }
    Manalog.ui.setSubjectBtnLabel(document.getElementById('timer-subject-btn'), timerState.subjectId, '科目を選択（必須）');
    Manalog.ui.setMaterialBtnLabel(document.getElementById('timer-material-btn'), timerState.materialId);
  }

  function startLoop() {
    if (timerInterval) clearInterval(timerInterval);
    timerInterval = setInterval(() => {
      updateDisplay();
      Manalog.emit('timerTick', { elapsedMs: getElapsedMs(), mode: timerState.mode });
    }, 500);
  }

  function pause() {
    if (!timerState.running) return;
    timerState.accumulatedMs = getElapsedMs();
    timerState.running = false;
    timerState.startTimestamp = null;
    clearInterval(timerInterval);
    persistTimerState();
    updateDisplay();
  }

  function updateDisplay() {
    const elapsed = getElapsedMs();
    const displayEl = document.getElementById('timer-display');
    const statusEl = document.getElementById('timer-status-label');
    const circleEl = document.getElementById('timer-progress-circle');
    const circumference = 2 * Math.PI * 102;

    let shownMs = elapsed;
    let progress = 0;

    if (timerState.mode === 'pomodoro') {
      const remain = Math.max(0, timerState.pomoDurationMs - elapsed);
      shownMs = remain;
      progress = Math.min(1, elapsed / timerState.pomoDurationMs);
      if (remain === 0 && timerState.running) {
        pause();
        Manalog.showToast('ポモドーロ 25分完了！お疲れさまでした');
      }
    } else {
      progress = ((elapsed / 1000) % 3600) / 3600;
    }

    const totalSec = Math.floor(shownMs / 1000);
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    displayEl.textContent = `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
    circleEl.style.strokeDashoffset = circumference * (1 - progress);

    const btnToggle = document.getElementById('btn-timer-toggle');
    const btnFinish = document.getElementById('btn-timer-finish');
    const btnReset = document.getElementById('btn-timer-reset');

    if (timerState.running) {
      statusEl.textContent = timerState.mode === 'pomodoro' ? '集中タイム中...' : '計測中...';
      btnToggle.textContent = '一時停止';
      btnFinish.style.display = 'inline-flex';
      btnReset.style.display = 'inline-flex';
    } else if (elapsed > 0) {
      statusEl.textContent = '一時停止中';
      btnToggle.textContent = '再開';
      btnFinish.style.display = 'inline-flex';
      btnReset.style.display = 'inline-flex';
    } else {
      statusEl.textContent = timerState.mode === 'pomodoro' ? '25分集中モード' : '待機中';
      btnToggle.textContent = 'スタート';
      btnFinish.style.display = 'none';
      btnReset.style.display = 'none';
    }
  }

  Manalog.timer = {
    init() {
      try {
        const raw = Manalog.storage.getItem(Manalog.TIMER_STATE_KEY);
        if (raw) {
          timerState = { ...timerState, ...JSON.parse(raw) };
          updateModeUI();
          if (timerState.running) startLoop();
        }
      } catch (e) {}
      syncPickerButtons();
      updateDisplay();

      document.getElementById('timer-subject-btn').addEventListener('click', () => {
        Manalog.ui.openSubjectPicker({
          currentId: timerState.subjectId,
          allowNone: true,
          onSelect: id => {
            timerState.subjectId = id;
            timerState.materialId = '';
            persistTimerState();
            syncPickerButtons();
          }
        });
      });

      document.getElementById('timer-material-btn').addEventListener('click', () => {
        Manalog.ui.openMaterialPicker({
          currentId: timerState.materialId,
          subjectId: timerState.subjectId,
          onSelect: id => {
            timerState.materialId = id;
            persistTimerState();
            syncPickerButtons();
          }
        });
      });

      document.querySelectorAll('#timer-mode-switch button').forEach(btn => {
        btn.addEventListener('click', () => {
          if (timerState.running || timerState.accumulatedMs > 0) {
            Manalog.showToast('計測中はリセットしてからモードを切り替えてください');
            return;
          }
          timerState.mode = btn.dataset.mode;
          persistTimerState();
          updateModeUI();
          updateDisplay();
        });
      });

      document.getElementById('btn-timer-toggle').addEventListener('click', async () => {
        if (timerState.running) {
          pause();
        } else {
          // 少なくとも科目が選ばれていない場合はポップアップエラー
          if (!timerState.subjectId) {
            await Manalog.ui.alert('タイマーを開始するには、先に「科目」を選択してください。', '科目が未選択です');
            return;
          }
          timerState.running = true;
          timerState.startTimestamp = Date.now();
          persistTimerState();
          startLoop();
          updateDisplay();
        }
      });

      document.getElementById('btn-timer-reset').addEventListener('click', () => this.reset());

      document.getElementById('btn-timer-finish').addEventListener('click', () => {
        pause();
        const mins = Math.max(1, Math.round(timerState.accumulatedMs / 60000));
        Manalog.logs.openModal({
          durationMinutes: mins,
          subjectId: timerState.subjectId,
          materialId: timerState.materialId,
          fromTimer: true
        });
      });
    },

    syncPickers: syncPickerButtons,

    reset() {
      timerState.running = false;
      timerState.startTimestamp = null;
      timerState.accumulatedMs = 0;
      clearInterval(timerInterval);
      persistTimerState();
      updateDisplay();
    }
  };
})(window);