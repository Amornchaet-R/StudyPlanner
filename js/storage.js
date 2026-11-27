/**
 * js/storage.js
 * ระบบบันทึก โหลด และซิงก์การตั้งค่าและข้อมูลตารางเรียนผ่าน LocalStorage
 */

// โหลดการตั้งค่า
function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (raw) appSettings = { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch (e) {
    console.warn('LocalStorage load settings error, using defaults', e);
  }
}

// บันทึกการตั้งค่า
function saveSettings() {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(appSettings));
  } catch (e) {
    console.warn('LocalStorage save settings error', e);
  }
}

// นำการตั้งค่าไปใช้กับ UI ทันที
function applySettings() {
  // Dark Mode
  document.documentElement.classList.toggle('dark-mode', !!appSettings.darkMode);

  // Today card
  const todayCard = document.querySelector('.today-card');
  if (todayCard) todayCard.style.display = appSettings.showTodayPanel ? '' : 'none';

  // Exam Countdown section
  const countdownEl = document.getElementById('sec-countdown');
  if (countdownEl) countdownEl.style.display = appSettings.showCountdown !== false ? '' : 'none';

  // Homework & tasks section
  const homeworkEl = document.getElementById('sec-homework');
  if (homeworkEl) homeworkEl.style.display = appSettings.showHomework !== false ? '' : 'none';

  // Overview panel (stat cards)
  const overviewEl = document.getElementById('sec-overview');
  if (overviewEl) overviewEl.style.display = appSettings.showOverviewPanel ? '' : 'none';

  // Pomodoro widget
  const pomo = document.getElementById('pomodoroWidget');
  if (pomo) pomo.style.display = appSettings.pomodoroEnabled ? '' : 'none';

  // Cute Bunny mascot
  const bunny = document.getElementById('bunnyMascot');
  if (bunny) {
    bunny.style.display = appSettings.bunnyEnabled !== false ? '' : 'none';
    bunny.classList.toggle('bottom-dock', !appSettings.pomodoroEnabled);
  }

  // ซิงก์ค่าในแผง Settings
  syncSettingsUI();
}

// ซิงก์ค่าบน Settings Panel
function syncSettingsUI() {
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
    if (el) el.checked = !!appSettings[key];
  });

  const nameInput = document.getElementById('settingCustomName');
  if (nameInput) nameInput.value = appSettings.customName || '';

  const goalInput = document.getElementById('settingWeeklyGoal');
  if (goalInput) goalInput.value = appSettings.weeklyGoalHours || 20;

  const wMins = appSettings.pomodoroWorkMins || 25;
  const bMins = appSettings.pomodoroBreakMins || 5;

  const pomoWorkInput = document.getElementById('pomodoroWorkMins');
  if (pomoWorkInput) pomoWorkInput.value = wMins;
  const pomoBreakInput = document.getElementById('pomodoroBreakMins');
  if (pomoBreakInput) pomoBreakInput.value = bMins;

  const setPomoWork = document.getElementById('settingPomoWork');
  if (setPomoWork) setPomoWork.value = wMins;
  const setPomoBreak = document.getElementById('settingPomoBreak');
  if (setPomoBreak) setPomoBreak.value = bMins;
}

// โหลดข้อมูลตารางและวิชา
function loadData() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) state = { ...JSON.parse(JSON.stringify(DEFAULT_DATA)), ...JSON.parse(raw) };
  } catch (e) {
    console.warn('LocalStorage load error, using default', e);
  }
  if (!state.exams) state.exams = JSON.parse(JSON.stringify(DEFAULT_DATA.exams || []));
  if (!state.homework) state.homework = JSON.parse(JSON.stringify(DEFAULT_DATA.homework || []));
  if (!state.subjects) state.subjects = [];

  // ตรวจสอบและขยายช่วงเวลาตารางอัตโนมัติหากมี session อยู่นอกช่วงเวลา
  if (state.sessions && state.sessions.length > 0) {
    let minH = Number(state.startHour) || 7;
    let maxH = Number(state.endHour) || 23;
    state.sessions.forEach((s) => {
      const sh = Math.floor(timeToMinutes(s.startTime) / 60);
      const eh = Math.ceil(timeToMinutes(s.endTime) / 60);
      if (sh < minH) minH = sh;
      if (eh > maxH) maxH = eh;
    });
    state.startHour = Math.max(0, minH);
    state.endHour = Math.min(24, Math.max(maxH, minH + 1));
  }
}

// บันทึกข้อมูลตารางและวิชา
function saveData() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.warn('LocalStorage save error', e);
  }
}

// เรนเดอร์ส่วนประกอบทั้งหมดใหม่
function renderAll() {
  renderExamCountdown();
  if (typeof renderHomework === 'function') renderHomework();
  renderSubjectDashboard();
  renderSummary();
  renderToday();
  renderVerticalTimetable();
  refreshIcons();
}
