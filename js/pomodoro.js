/**
 * js/pomodoro.js
 * ระบบตัวจับเวลา Pomodoro โฟกัสและพักเบรก, ควบคุมการนับเวลา, การย่อ/ขยายวิดเจ็ต
 */

let pomodoroTimer = null;
let pomodoroRemaining = 25 * 60;
let pomodoroRunning = false;
let pomodoroMode = 'work'; // 'work' | 'break'

function formatPomodoroTime(secs) {
  const m = Math.floor(secs / 60);
  const s = secs % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function updatePomodoroDisplay() {
  const display = document.getElementById('pomodoroDisplay');
  const btn = document.getElementById('btnPomodoroToggle');
  const modeLabel = document.getElementById('pomodoroMode');
  const miniDisplay = document.getElementById('pomoMiniDisplay');
  const miniBtn = document.getElementById('btnPomoMiniToggle');

  const timeStr = formatPomodoroTime(pomodoroRemaining);
  if (display) display.textContent = timeStr;
  if (miniDisplay) miniDisplay.textContent = `${pomodoroMode === 'work' ? '🍅' : '☕'} ${timeStr}`;
  if (modeLabel) modeLabel.textContent = pomodoroMode === 'work' ? '🍅 โฟกัส' : '☕ พักเบรก';
  if (btn) btn.textContent = pomodoroRunning ? '⏸ หยุดชั่วคราว' : '▶ เริ่ม';
  if (miniBtn) miniBtn.textContent = pomodoroRunning ? '⏸' : '▶';
}

function tickPomodoro() {
  if (!pomodoroRunning) return;
  pomodoroRemaining--;
  updatePomodoroDisplay();
  if (pomodoroRemaining <= 0) {
    pomodoroRunning = false;
    clearInterval(pomodoroTimer);
    playPomodoroChime();
    const workSecs = (appSettings.pomodoroWorkMins || 25) * 60;
    const breakSecs = (appSettings.pomodoroBreakMins || 5) * 60;
    if (pomodoroMode === 'work') {
      pomodoroMode = 'break';
      pomodoroRemaining = breakSecs;
      showToast(`🎉 โฟกัสครบ ${appSettings.pomodoroWorkMins || 25} นาที! พักเบรก ${appSettings.pomodoroBreakMins || 5} นาทีได้เลย`, 'success');
      if (appSettings.cheerEnabled) {
        const { name, emoji } = getCheerMessage();
        showToast(`${emoji} ${name} อ่านได้ครบ ${appSettings.pomodoroWorkMins || 25} นาทีแล้ว! พักเบรกได้เลย`);
      }
    } else {
      pomodoroMode = 'work';
      pomodoroRemaining = workSecs;
      showToast('⏰ พักครบแล้ว! กลับมาโฟกัสต่อได้เลย 💪');
    }
    updatePomodoroDisplay();
  }
}

function initPomodoro() {
  const pomo = document.getElementById('pomodoroWidget');
  if (!pomo) return;
  pomo.style.display = appSettings.pomodoroEnabled ? '' : 'none';

  // ซิงก์ค่า input กับ settings
  const workInput = document.getElementById('pomodoroWorkMins');
  const breakInput = document.getElementById('pomodoroBreakMins');
  const wMins = appSettings.pomodoroWorkMins || 25;
  const bMins = appSettings.pomodoroBreakMins || 5;
  if (workInput) workInput.value = wMins;
  if (breakInput) breakInput.value = bMins;

  // เซ็ตเวลาเริ่มต้นจาก settings
  pomodoroRemaining = (pomodoroMode === 'break' ? bMins : wMins) * 60;
  updatePomodoroDisplay();

  // กดหรือแตะที่ช่องเพื่อไฮไลต์ตัวเลขทั้งหมดทันที พิมพ์ตัวเลขใหม่ทับได้ทันทีไม่ต้องกดลบ
  workInput?.addEventListener('focus', () => workInput.select());
  workInput?.addEventListener('click', () => workInput.select());
  breakInput?.addEventListener('focus', () => breakInput.select());
  breakInput?.addEventListener('click', () => breakInput.select());

  // ฟังก์ชันคำนวณและอัปเดตเวลานาทีโฟกัส
  function finalizeWork(showNotice = false) {
    if (!workInput) return;
    let raw = workInput.value.trim();
    let v = parseInt(raw, 10);
    if (isNaN(v) || v < 1) v = 1;
    if (v > 180) v = 180;
    workInput.value = v;
    appSettings.pomodoroWorkMins = v;
    saveSettings();
    const setP = document.getElementById('settingPomoWork');
    if (setP) setP.value = v;
    if (!pomodoroRunning && pomodoroMode === 'work') {
      pomodoroRemaining = v * 60;
      updatePomodoroDisplay();
    }
    if (showNotice) {
      showToast(`⏱ ตั้งเวลาโฟกัส ${v} นาทีแล้ว`);
    }
  }

  // ปล่อยให้ลบตัวเลขจนช่องว่างได้ ไม่เด้งตัวเลขเดิมกลับมาแทรกระหว่างกำลังพิมพ์
  workInput?.addEventListener('input', () => {
    const raw = workInput.value.trim();
    if (raw === '') return; // ปล่อยว่างได้ระหว่างกำลังพิมพ์ใหม่
    let v = parseInt(raw, 10);
    if (isNaN(v) || v < 1) return;
    if (v > 180) v = 180;
    appSettings.pomodoroWorkMins = v;
    saveSettings();
    const setP = document.getElementById('settingPomoWork');
    if (setP) setP.value = v;
    if (!pomodoroRunning && pomodoroMode === 'work') {
      pomodoroRemaining = v * 60;
      updatePomodoroDisplay();
    }
  });
  workInput?.addEventListener('blur', () => finalizeWork(false));
  workInput?.addEventListener('change', () => finalizeWork(true));
  workInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') workInput.blur();
  });

  // ฟังก์ชันคำนวณและอัปเดตเวลานาทีพักเบรก
  function finalizeBreak(showNotice = false) {
    if (!breakInput) return;
    let raw = breakInput.value.trim();
    let v = parseInt(raw, 10);
    if (isNaN(v) || v < 1) v = 1;
    if (v > 60) v = 60;
    breakInput.value = v;
    appSettings.pomodoroBreakMins = v;
    saveSettings();
    const setP = document.getElementById('settingPomoBreak');
    if (setP) setP.value = v;
    if (!pomodoroRunning && pomodoroMode === 'break') {
      pomodoroRemaining = v * 60;
      updatePomodoroDisplay();
    }
    if (showNotice) {
      showToast(`☕ ตั้งเวลาพัก ${v} นาทีแล้ว`);
    }
  }

  breakInput?.addEventListener('input', () => {
    const raw = breakInput.value.trim();
    if (raw === '') return; // ปล่อยว่างได้ระหว่างกำลังพิมพ์ใหม่
    let v = parseInt(raw, 10);
    if (isNaN(v) || v < 1) return;
    if (v > 60) v = 60;
    appSettings.pomodoroBreakMins = v;
    saveSettings();
    const setP = document.getElementById('settingPomoBreak');
    if (setP) setP.value = v;
    if (!pomodoroRunning && pomodoroMode === 'break') {
      pomodoroRemaining = v * 60;
      updatePomodoroDisplay();
    }
  });
  breakInput?.addEventListener('blur', () => finalizeBreak(false));
  breakInput?.addEventListener('change', () => finalizeBreak(true));
  breakInput?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') breakInput.blur();
  });

  // ปุ่ม เริ่ม/หยุด
  document.getElementById('btnPomodoroToggle')?.addEventListener('click', () => {
    if (!appSettings.pomodoroEnabled) return;
    pomodoroRunning = !pomodoroRunning;
    if (pomodoroRunning) {
      pomodoroTimer = setInterval(tickPomodoro, 1000);
    } else {
      clearInterval(pomodoroTimer);
    }
    updatePomodoroDisplay();
  });

  // ปุ่ม รีเซ็ต
  document.getElementById('btnPomodoroReset')?.addEventListener('click', () => {
    pomodoroRunning = false;
    clearInterval(pomodoroTimer);
    pomodoroMode = 'work';
    pomodoroRemaining = (appSettings.pomodoroWorkMins || 25) * 60;
    updatePomodoroDisplay();
    showToast('รีเซ็ต Pomodoro แล้ว');
  });

  // ปุ่ม พัก
  document.getElementById('btnPomodoroBreak')?.addEventListener('click', () => {
    pomodoroRunning = false;
    clearInterval(pomodoroTimer);
    pomodoroMode = 'break';
    pomodoroRemaining = (appSettings.pomodoroBreakMins || 5) * 60;
    updatePomodoroDisplay();
    showToast(`โหมดพักเบรก ${appSettings.pomodoroBreakMins || 5} นาที ☕`);
  });

  // Toggle Minimize / Expand widget (เพื่อความสะดวกบน iPad / มือถือ)
  const btnMin = document.getElementById('btnTogglePomoSize');
  const miniPill = document.getElementById('pomodoroMiniPill');
  function togglePomoMinimize() {
    pomo.classList.toggle('is-minimized');
    const isMin = pomo.classList.contains('is-minimized');
    if (btnMin) btnMin.textContent = isMin ? '▴' : '▾';
  }
  btnMin?.addEventListener('click', (e) => {
    e.stopPropagation();
    togglePomoMinimize();
  });
  miniPill?.addEventListener('click', () => {
    if (pomo.classList.contains('is-minimized')) togglePomoMinimize();
  });
  document.getElementById('btnPomoMiniToggle')?.addEventListener('click', (e) => {
    e.stopPropagation();
    document.getElementById('btnPomodoroToggle')?.click();
  });
}
