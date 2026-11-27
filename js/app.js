/**
 * js/app.js
 * จุดเริ่มต้นหลักของแอปพลิเคชัน (Main Entry Point)
 * การจัดการ Modal ส่วนกลาง, แผงการตั้งค่า (Settings Panel), และการเริ่มทำงานของระบบ
 */

// ---------- Modal Utilities ----------
function showModal(el) {
  if (!el) return;
  el.classList.remove('hidden');
  refreshIcons();
  setTimeout(() => el.classList.add('show-modal'), 10);
}

function closeModal(el) {
  if (!el) return;
  el.classList.remove('show-modal');
  setTimeout(() => el.classList.add('hidden'), 150);
}

// ---------- Settings Panel ----------
function initSettingsPanel() {
  const btnOpen = $('btnSettings');
  const panel = $('settingsPanel');
  const btnClose = $('btnCloseSettings');
  if (!btnOpen || !panel) return;

  btnOpen.addEventListener('click', () => {
    syncSettingsUI();
    panel.classList.toggle('settings-open');
  });
  if (btnClose) btnClose.addEventListener('click', () => panel.classList.remove('settings-open'));

  // ปิดเมื่อคลิกนอกแผง
  document.addEventListener('click', (e) => {
    if (!panel.contains(e.target) && !btnOpen.contains(e.target)) {
      panel.classList.remove('settings-open');
    }
  });

  // สวิตช์เปิด/ปิดฟังก์ชัน
  const toggleMap = {
    'tog-cheer': 'cheerEnabled',
    'tog-dark': 'darkMode',
    'tog-today': 'showTodayPanel',
    'tog-countdown': 'showCountdown',
    'tog-homework': 'showHomework',
    'tog-overview': 'showOverviewPanel',
    'tog-nowline': 'showNowLine',
    'tog-pomodoro': 'pomodoroEnabled',
    'tog-bunny': 'bunnyEnabled',
    'tog-sound': 'soundEnabled',
  };

  Object.entries(toggleMap).forEach(([elId, key]) => {
    const el = document.getElementById(elId);
    if (!el) return;
    el.addEventListener('change', () => {
      appSettings[key] = el.checked;
      saveSettings();
      applySettings();
      if (key === 'darkMode' || key === 'showNowLine') renderAll();
      if (key === 'showOverviewPanel' || key === 'showTodayPanel' || key === 'showCountdown' || key === 'showHomework') renderAll();
      if (key === 'pomodoroEnabled') {
        const pomo = $('pomodoroWidget');
        if (pomo) pomo.style.display = appSettings.pomodoroEnabled ? '' : 'none';
        const bunny = $('bunnyMascot');
        if (bunny) bunny.classList.toggle('bottom-dock', !appSettings.pomodoroEnabled);
      }
      if (key === 'bunnyEnabled') {
        const bunny = $('bunnyMascot');
        if (bunny) bunny.style.display = appSettings.bunnyEnabled !== false ? '' : 'none';
      }
      showToast(`${el.checked ? '✅ เปิด' : '⏸ ปิด'} ${el.closest('.setting-row')?.querySelector('.setting-label')?.textContent || ''}`);
    });
  });

  // เปลี่ยนชื่อเรียกผู้อ่าน
  const nameInput = $('settingCustomName');
  if (nameInput) {
    nameInput.addEventListener('input', () => {
      appSettings.customName = nameInput.value.trim();
      saveSettings();
    });
  }

  // เปลี่ยนเป้าหมายชั่วโมงอ่านต่อสัปดาห์
  const goalInput = $('settingWeeklyGoal');
  if (goalInput) {
    goalInput.addEventListener('change', () => {
      appSettings.weeklyGoalHours = Number(goalInput.value) || 20;
      saveSettings();
      renderSummary();
    });
  }

  // ตั้งเวลา Pomodoro ในแผงตั้งค่า
  const setPomoWork = $('settingPomoWork');
  if (setPomoWork) {
    setPomoWork.addEventListener('focus', () => setPomoWork.select());
    setPomoWork.addEventListener('click', () => setPomoWork.select());
    setPomoWork.addEventListener('change', () => {
      let v = parseInt(setPomoWork.value) || 25;
      if (v < 1) v = 1;
      if (v > 180) v = 180;
      setPomoWork.value = v;
      appSettings.pomodoroWorkMins = v;
      saveSettings();
      const wIn = $('pomodoroWorkMins');
      if (wIn) wIn.value = v;
      if (!pomodoroRunning && pomodoroMode === 'work') {
        pomodoroRemaining = v * 60;
        updatePomodoroDisplay();
      }
      showToast(`⏱ ตั้งเวลาโฟกัส ${v} นาทีแล้ว`);
    });
  }

  const setPomoBreak = $('settingPomoBreak');
  if (setPomoBreak) {
    setPomoBreak.addEventListener('focus', () => setPomoBreak.select());
    setPomoBreak.addEventListener('click', () => setPomoBreak.select());
    setPomoBreak.addEventListener('change', () => {
      let v = parseInt(setPomoBreak.value) || 5;
      if (v < 1) v = 1;
      if (v > 60) v = 60;
      setPomoBreak.value = v;
      appSettings.pomodoroBreakMins = v;
      saveSettings();
      const bIn = $('pomodoroBreakMins');
      if (bIn) bIn.value = v;
      if (!pomodoroRunning && pomodoroMode === 'break') {
        pomodoroRemaining = v * 60;
        updatePomodoroDisplay();
      }
      showToast(`☕ ตั้งเวลาพัก ${v} นาทีแล้ว`);
    });
  }
}

// ---------- DOMContentLoaded Initialization ----------
window.addEventListener('DOMContentLoaded', () => {
  // โหลดข้อมูลและการตั้งค่า
  loadSettings();
  loadData();
  syncHeaderControls();
  applySettings();
  renderAll();

  // เริ่มต้นโมดูลต่างๆ
  initSettingsPanel();
  initPomodoro();
  initBunnyMascot();
  initWeekNav();

  // ลงทะเบียน Service Worker สำหรับ PWA และรองรับ Offline
  if ('serviceWorker' in navigator && (window.location.protocol === 'https:' || window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch((err) => {
      console.log('SW registration note:', err);
    });
  }

  // ปุ่มปิด Modal ทั่วไป (.btn-close-modal)
  document.querySelectorAll('.btn-close-modal').forEach((btn) => {
    btn.addEventListener('click', () => {
      closeModal($('sessionModal'));
      closeModal($('subjectModal'));
      closeModal($('examModal'));
      if (typeof closeHomeworkModal === 'function') closeHomeworkModal();
    });
  });

  // คลิก Backdrop ปิด Modal
  [$('sessionModal'), $('subjectModal'), $('examModal'), $('homeworkModal')].forEach((modal) => {
    if (modal) {
      modal.addEventListener('click', (e) => {
        if (e.target === modal) {
          if (modal.id === 'homeworkModal' && typeof closeHomeworkModal === 'function') {
            closeHomeworkModal();
          } else {
            closeModal(modal);
          }
        }
      });
    }
  });

  // กดปุ่ม Escape ปิดทุกอย่าง
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeModal($('sessionModal'));
      closeModal($('subjectModal'));
      closeModal($('examModal'));
      if (typeof closeHomeworkModal === 'function') closeHomeworkModal();
      closeCheerModal();
      closeExportMenu();
      closeResetMenu();
      const panel = $('settingsPanel');
      if (panel) panel.classList.remove('settings-open');
    }
  });

  // ปุ่ม Header ลัด
  $('btnNewSubject')?.addEventListener('click', openAddSubjectModal);
  $('btnOpenSubjectManager')?.addEventListener('click', openAddSubjectModal);
  $('btnQuickAddSession')?.addEventListener('click', () => openAddSessionModal(todayKey(), '08:30', '10:30'));
  $('btnAddToday')?.addEventListener('click', () => openAddSessionModal(todayKey(), '08:30', '10:30'));

  // อัปเดตเส้นเวลาและคาบถัดไปทุก 1 นาที
  setInterval(() => {
    if (document.hidden) return;
    renderToday();
    renderVerticalTimetable();
  }, 60000);
});
