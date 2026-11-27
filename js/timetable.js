/**
 * js/timetable.js
 * ระบบตารางอ่านหนังสือประจำสัปดาห์ (Vertical Timetable)
 * การคำนวณ Lane ซ้อน, การขยายช่วงเวลาอัตโนมัติ, การจัดการคาบเรียน (Session Modal)
 */

let currentWeekOffset = 0;
const THAI_MONTHS_SHORT = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];

// คำนวณวันที่ของแต่ละวันในสัปดาห์ตาม offset
function getWeekDates(offsetWeeks = 0) {
  const now = new Date();
  now.setDate(now.getDate() + offsetWeeks * 7);
  const day = now.getDay();
  // ให้วันจันทร์เป็นวันเริ่มต้นของสัปดาห์
  const diffToMonday = (day === 0 ? -6 : 1) - day;
  const monday = new Date(now);
  monday.setDate(now.getDate() + diffToMonday);
  monday.setHours(0, 0, 0, 0);

  const week = [];
  const keys = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
  for (let i = 0; i < 7; i++) {
    const cur = new Date(monday);
    cur.setDate(monday.getDate() + i);
    week.push({
      key: keys[i],
      date: cur,
      thaiDateShort: `${cur.getDate()} ${THAI_MONTHS_SHORT[cur.getMonth()]}`,
      thaiDateFull: `${cur.getDate()} ${THAI_MONTHS_SHORT[cur.getMonth()]} ${cur.getFullYear() + 543}`
    });
  }
  return week;
}

// ซิงก์ตัวควบคุมช่วงเวลาและชื่อตาราง
function syncHeaderControls() {
  const titleInput = $('timetableTitleInput');
  const subtitleInput = $('timetableSubtitleInput');
  const selectStart = $('selectStartHour');
  const selectEnd = $('selectEndHour');

  if (titleInput) titleInput.value = state.title;
  if (subtitleInput) subtitleInput.value = state.subtitle;

  if (selectStart && selectEnd) {
    selectStart.innerHTML = '';
    selectEnd.innerHTML = '';
    for (let h = 0; h <= 23; h++) {
      selectStart.insertAdjacentHTML('beforeend', `<option value="${h}">${String(h).padStart(2, '0')}:00</option>`);
    }
    for (let h = 1; h <= 24; h++) {
      selectEnd.insertAdjacentHTML('beforeend', `<option value="${h}">${String(h).padStart(2, '0')}:00</option>`);
    }
    selectStart.value = String(state.startHour);
    selectEnd.value = String(state.endHour);
  }
}

// คำนวณ Lane เมื่อมีคาบเวลาซ้อนทับกัน
function assignLanes(sessions) {
  const sorted = [...sessions].sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));
  const laneEnds = [];
  const laneOf = new Map();
  sorted.forEach((s) => {
    const st = timeToMinutes(s.startTime);
    const en = timeToMinutes(s.endTime);
    let lane = laneEnds.findIndex((end) => end <= st);
    if (lane === -1) {
      lane = laneEnds.length;
      laneEnds.push(en);
    } else {
      laneEnds[lane] = en;
    }
    laneOf.set(s.id, lane);
  });
  return { sorted, laneOf, lanes: Math.max(1, laneEnds.length) };
}

// หาช่วงเวลาที่ครอบคลุมทุกคาบที่มีการลงไว้
function getSessionsCoverRange() {
  let minH = Number(state.startHour) || 7;
  let maxH = Number(state.endHour) || 23;
  if (!state.sessions || state.sessions.length === 0) return { minH, maxH };

  state.sessions.forEach((s) => {
    const sMin = timeToMinutes(s.startTime);
    const eMin = timeToMinutes(s.endTime);
    const sh = Math.floor(sMin / 60);
    const eh = Math.ceil(eMin / 60);
    if (sh < minH) minH = sh;
    if (eh > maxH) maxH = eh;
  });

  return {
    minH: Math.max(0, minH),
    maxH: Math.min(24, Math.max(maxH, minH + 1))
  };
}

// ขยายช่วงเวลาอัตโนมัติให้เห็นครบทุกคาบ
function autoFitTimeRange() {
  const { minH, maxH } = getSessionsCoverRange();
  state.startHour = minH;
  state.endHour = maxH;
  saveData();
  syncHeaderControls();
  renderVerticalTimetable();
  showToast(`ขยายช่วงเวลาเป็น ${String(minH).padStart(2, '0')}:00 – ${String(maxH).padStart(2, '0')}:00 ครอบคลุมทุกคาบแล้ว ✨`);
}

// เรนเดอร์ตารางสัปดาห์
function renderVerticalTimetable() {
  const verticalDaysTimetable = $('verticalDaysTimetable');
  const timetableTotalHours = $('timetableTotalHours');
  const hiddenNote = $('hiddenNote');
  if (!verticalDaysTimetable) return;

  const startHour = Number(state.startHour);
  const endHour = Number(state.endHour);
  const totalHours = endHour - startHour;
  const totalMinutes = totalHours * 60;
  const baseMin = startHour * 60;
  const endLimitMin = endHour * 60;
  const today = todayKey();
  const nowMin = nowMinutes();

  const weekDates = getWeekDates(currentWeekOffset);
  const weekRangeEl = document.getElementById('timetableWeekRange');
  if (weekRangeEl && weekDates.length >= 7) {
    weekRangeEl.innerHTML = `<span class="week-title-base">จันทร์ – อาทิตย์</span><span class="week-title-date"> · ${weekDates[0].thaiDateShort} – ${weekDates[6].thaiDateFull}</span>`;
  }

  verticalDaysTimetable.innerHTML = '';

  // แถวหัวตารางเวลา
  const headerRow = document.createElement('div');
  headerRow.className = 'vdays-header-row';
  headerRow.innerHTML = '<div class="vdays-corner-cell"><span>วัน / เวลา</span></div>';
  const slots = document.createElement('div');
  slots.className = 'vdays-time-slots-header';
  for (let h = startHour; h < endHour; h++) {
    const c = document.createElement('div');
    c.className = 'vdays-hour-header';
    c.textContent = `${String(h).padStart(2, '0')}:00`;
    slots.appendChild(c);
  }
  headerRow.appendChild(slots);
  verticalDaysTimetable.appendChild(headerRow);

  let totalScheduledMins = 0;
  let hiddenCount = 0;

  DAYS.forEach((dayConfig) => {
    const isToday = (dayConfig.key === today) && (currentWeekOffset === 0);
    const dayDate = weekDates.find((d) => d.key === dayConfig.key);
    const row = document.createElement('div');
    row.className = `vdays-row ${isToday ? 'is-today' : ''}`;

    const daySessions = state.sessions.filter((s) => s.day === dayConfig.key);
    const visible = daySessions.filter((s) => {
      const sMin = timeToMinutes(s.startTime);
      const eMin = timeToMinutes(s.endTime);
      const inRange = eMin > baseMin && sMin < endLimitMin && eMin > sMin;
      if (!inRange) hiddenCount++;
      return inRange;
    });

    const dayMins = visible.reduce((sum, s) => {
      return sum + (Math.min(timeToMinutes(s.endTime), endLimitMin) - Math.max(timeToMinutes(s.startTime), baseMin));
    }, 0);
    totalScheduledMins += dayMins;

    // คอลัมน์วันฝั่งซ้าย
    const dayCell = document.createElement('div');
    dayCell.className = 'vdays-day-cell';
    dayCell.innerHTML = `
      <div class="day-cell-top">
        <span class="day-badge ${dayConfig.tagClass}">${dayConfig.thName}</span>
        <span class="day-date-badge">${dayDate ? dayDate.thaiDateShort : ''}</span>
      </div>
      <div class="day-cell-bottom">
        <span class="day-sub">${visible.length ? `${visible.length} คาบ · ${formatHours(dayMins)} ชม.` : 'ว่าง'}</span>
        ${isToday ? '<span class="today-flag">วันนี้</span>' : ''}
      </div>
    `;
    row.appendChild(dayCell);

    // เลนชั่วโมง
    const { laneOf, lanes } = assignLanes(visible);
    const lane = document.createElement('div');
    lane.className = 'vdays-timeline-lane';
    lane.style.height = `${lanes * LANE_H + 8}px`;

    for (let h = 0; h < totalHours; h++) {
      const guide = document.createElement('div');
      guide.className = 'vdays-hour-guideline';
      const clickZone = document.createElement('div');
      clickZone.className = 'vdays-slot-clickable';
      const curH = startHour + h;
      clickZone.title = `คลิกเพื่อลงตาราง ${dayConfig.thName} ${String(curH).padStart(2, '0')}:00`;
      clickZone.addEventListener('click', () => {
        openAddSessionModal(dayConfig.key, minutesToTime(curH * 60), minutesToTime((curH + 1) * 60));
      });
      guide.appendChild(clickZone);
      lane.appendChild(guide);
    }

    visible.forEach((session) => {
      const clampedStart = Math.max(timeToMinutes(session.startTime), baseMin);
      const clampedEnd = Math.min(timeToMinutes(session.endTime), endLimitMin);
      const durationMins = clampedEnd - clampedStart;
      const leftPercent = ((clampedStart - baseMin) / totalMinutes) * 100;
      const widthPercent = ((clampedEnd - clampedStart) / totalMinutes) * 100;
      const laneIdx = laneOf.get(session.id) || 0;
      const isCompact = durationMins <= 45;

      const block = document.createElement('div');
      block.className = `vdays-session-block theme-${session.color || 'slate'} ${session.completed ? 'completed' : ''} ${isCompact ? 'is-compact' : ''}`;
      block.style.left = `calc(${leftPercent}% + 2px)`;
      block.style.width = `calc(${widthPercent}% - 4px)`;
      block.style.top = `${4 + laneIdx * LANE_H}px`;
      block.style.height = `${LANE_H - 4}px`;
      block.title = `${session.subject}${session.topic ? ' — ' + session.topic : ''}\n⏰ ${session.startTime}–${session.endTime}`;

      block.innerHTML = `
        <div class="block-row">
          <button type="button" class="check-btn block-check no-export ${session.completed ? 'on' : ''}" data-toggle="${session.id}" aria-label="ทำเครื่องหมายว่าอ่านเสร็จ">✓</button>
          <span class="block-subject-name">${escapeHtml(session.subject)}</span>
          <span class="block-time">${session.startTime}–${session.endTime}</span>
        </div>
        ${session.topic ? `<div class="block-topic" title="${escapeHtml(session.topic)}">${escapeHtml(session.topic)}</div>` : ''}
      `;

      block.addEventListener('click', (e) => {
        e.stopPropagation();
        const tg = e.target.closest('[data-toggle]');
        if (tg) return toggleSession(tg.dataset.toggle);
        openEditSessionModal(session);
      });
      lane.appendChild(block);
    });

    // เส้นเวลาปัจจุบัน
    if (isToday && appSettings.showNowLine && nowMin >= baseMin && nowMin <= endLimitMin) {
      const line = document.createElement('div');
      line.className = 'now-line';
      line.style.left = `${((nowMin - baseMin) / totalMinutes) * 100}%`;
      lane.appendChild(line);
    }

    row.appendChild(lane);
    verticalDaysTimetable.appendChild(row);
  });

  if (timetableTotalHours) timetableTotalHours.textContent = `${formatHours(totalScheduledMins)} ชม. / สัปดาห์`;
  if (hiddenNote) {
    if (hiddenCount > 0) {
      hiddenNote.innerHTML = `⚠️ มี ${hiddenCount} คาบอยู่นอกช่วงเวลาที่แสดง — <a href="javascript:void(0)" id="btnAutoFitRange" style="text-decoration:underline; font-weight:700; color:var(--brand); cursor:pointer;">คลิกเพื่อขยายให้เห็นครบทุกคาบ</a>`;
      document.getElementById('btnAutoFitRange')?.addEventListener('click', (e) => {
        e.preventDefault();
        autoFitTimeRange();
      });
    } else {
      hiddenNote.textContent = '';
    }
  }
}

// ตัวเลือกวิชาใน Modal ลงตาราง
function populateSubjectDropdown(selectedSubjectName) {
  const formSubjectSelect = $('formSubjectSelect');
  const formCustomSubject = $('formCustomSubject');
  if (!formSubjectSelect) return;
  formSubjectSelect.innerHTML = '';
  const names = state.subjects.map((s) => s.name);

  if (selectedSubjectName && !names.includes(selectedSubjectName)) {
    const extra = document.createElement('option');
    extra.value = selectedSubjectName;
    extra.textContent = selectedSubjectName;
    extra.selected = true;
    formSubjectSelect.appendChild(extra);
  }

  state.subjects.forEach((sub) => {
    const opt = document.createElement('option');
    opt.value = sub.name;
    opt.textContent = sub.name;
    if (sub.name === selectedSubjectName) opt.selected = true;
    formSubjectSelect.appendChild(opt);
  });

  const customOpt = document.createElement('option');
  customOpt.value = '__custom__';
  customOpt.textContent = '✏️ พิมพ์ชื่อวิชา/กิจกรรมเอง...';
  formSubjectSelect.appendChild(customOpt);

  if (formCustomSubject) {
    formCustomSubject.classList.add('hidden');
    formCustomSubject.value = '';
  }
  updateTopicSuggestions(false);
}

// อัปเดตรายการหัวข้อที่แนะนำตามวิชาที่เลือก
function updateTopicSuggestions(applyColor = true) {
  const formTopicDatalist = $('formTopicDatalist');
  const formSubjectSelect = $('formSubjectSelect');
  if (!formTopicDatalist || !formSubjectSelect) return;
  formTopicDatalist.innerHTML = '';
  const matched = state.subjects.find((s) => s.name === formSubjectSelect.value);
  if (!matched) return;
  (matched.topics || []).forEach((t) => {
    const opt = document.createElement('option');
    opt.value = t.name;
    formTopicDatalist.appendChild(opt);
  });
  if (applyColor) {
    const radio = document.querySelector(`input[name="formColor"][value="${matched.color}"]`);
    if (radio) radio.checked = true;
  }
}

// เปิดโมดอลลงตารางอ่านหนังสือ
function openAddSessionModal(day = todayKey(), start = '08:30', end = '10:30', subjectName = '') {
  const sessionModal = $('sessionModal');
  const sessionModalTitle = $('sessionModalTitle');
  const sessionForm = $('sessionForm');
  const formSessionId = $('formSessionId');
  const formStartTime = $('formStartTime');
  const formEndTime = $('formEndTime');
  const btnDeleteSession = $('btnDeleteSession');
  if (!sessionModal) return;

  if (sessionModalTitle) sessionModalTitle.innerHTML = '<i data-lucide="calendar-plus" class="ico"></i><span>ลงตารางอ่านหนังสือ</span>';
  if (sessionForm) sessionForm.reset();
  if (formSessionId) formSessionId.value = '';

  const dayRadio = document.querySelector(`input[name="formDay"][value="${day}"]`);
  if (dayRadio) dayRadio.checked = true;

  const first = subjectName || (state.subjects[0] ? state.subjects[0].name : '');
  populateSubjectDropdown(first);
  const sub = state.subjects.find((s) => s.name === first);
  const colorRadio = document.querySelector(`input[name="formColor"][value="${sub ? sub.color : 'slate'}"]`);
  if (colorRadio) colorRadio.checked = true;

  if (formStartTime) formStartTime.value = start;
  if (formEndTime) formEndTime.value = end;
  if (btnDeleteSession) btnDeleteSession.classList.add('hidden');
  showModal(sessionModal);
}

// เปิดโมดอลแก้ไขคาบอ่าน
function openEditSessionModal(session) {
  const sessionModal = $('sessionModal');
  const sessionModalTitle = $('sessionModalTitle');
  const sessionForm = $('sessionForm');
  const formSessionId = $('formSessionId');
  const formTopicInput = $('formTopicInput');
  const formStartTime = $('formStartTime');
  const formEndTime = $('formEndTime');
  const btnDeleteSession = $('btnDeleteSession');
  if (!sessionModal) return;

  if (sessionModalTitle) sessionModalTitle.innerHTML = '<i data-lucide="pencil" class="ico"></i><span>แก้ไขคาบอ่านหนังสือ</span>';
  if (sessionForm) sessionForm.reset();
  if (formSessionId) formSessionId.value = session.id;

  const dayRadio = document.querySelector(`input[name="formDay"][value="${session.day}"]`);
  if (dayRadio) dayRadio.checked = true;

  populateSubjectDropdown(session.subject);
  if (formTopicInput) formTopicInput.value = session.topic || '';
  if (formStartTime) formStartTime.value = session.startTime;
  if (formEndTime) formEndTime.value = session.endTime;

  const colorRadio = document.querySelector(`input[name="formColor"][value="${session.color || 'slate'}"]`);
  if (colorRadio) colorRadio.checked = true;

  if (btnDeleteSession) btnDeleteSession.classList.remove('hidden');
  showModal(sessionModal);
}

// การเปลี่ยนสัปดาห์
function initWeekNav() {
  $('btnPrevWeek')?.addEventListener('click', () => {
    currentWeekOffset--;
    renderVerticalTimetable();
  });
  $('btnNextWeek')?.addEventListener('click', () => {
    currentWeekOffset++;
    renderVerticalTimetable();
  });
  $('btnCurrentWeek')?.addEventListener('click', () => {
    currentWeekOffset = 0;
    renderVerticalTimetable();
  });
}

// ผูก Event คาบอ่านและตัวควบคุมตาราง
document.addEventListener('DOMContentLoaded', () => {
  const sessionForm = $('sessionForm');
  const btnDeleteSession = $('btnDeleteSession');
  const formSubjectSelect = $('formSubjectSelect');
  const formCustomSubject = $('formCustomSubject');
  const selectStartHour = $('selectStartHour');
  const selectEndHour = $('selectEndHour');
  const timetableTitleInput = $('timetableTitleInput');
  const timetableSubtitleInput = $('timetableSubtitleInput');

  // เปลี่ยนชื่อตาราง
  if (timetableTitleInput) {
    timetableTitleInput.addEventListener('input', (e) => {
      state.title = e.target.value;
      saveData();
    });
  }
  if (timetableSubtitleInput) {
    timetableSubtitleInput.addEventListener('input', (e) => {
      state.subtitle = e.target.value;
      saveData();
    });
  }

  // เปลี่ยนช่วงเวลา
  function onRangeChange() {
    let s = Number(selectStartHour.value);
    let e = Number(selectEndHour.value);
    if (s >= e) {
      if (this === selectStartHour) {
        e = Math.min(24, s + 1);
        selectEndHour.value = String(e);
      } else {
        s = Math.max(0, e - 1);
        selectStartHour.value = String(s);
      }
    }
    state.startHour = s;
    state.endHour = e;
    saveData();
    renderVerticalTimetable();
  }
  if (selectStartHour) selectStartHour.addEventListener('change', onRangeChange);
  if (selectEndHour) selectEndHour.addEventListener('change', onRangeChange);

  // สลับพิมพ์ชื่อวิชาเอง
  if (formSubjectSelect) {
    formSubjectSelect.addEventListener('change', () => {
      const isCustom = formSubjectSelect.value === '__custom__';
      if (formCustomSubject) {
        formCustomSubject.classList.toggle('hidden', !isCustom);
        if (isCustom) formCustomSubject.focus();
      }
      updateTopicSuggestions(true);
    });
  }

  // ปุ่มชิปลัดเลือกเวลา 45น., 1ชม., 1.5ชม., 2ชม.
  document.querySelectorAll('.chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const formStartTime = $('formStartTime');
      const formEndTime = $('formEndTime');
      const start = timeToMinutes(formStartTime?.value || '08:30');
      if (formEndTime) formEndTime.value = minutesToTime(start + Number(btn.dataset.mins));
    });
  });

  // บันทึกฟอร์มคาบอ่าน
  if (sessionForm) {
    sessionForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const formSessionId = $('formSessionId');
      const formTopicInput = $('formTopicInput');
      const formStartTime = $('formStartTime');
      const formEndTime = $('formEndTime');

      const day = document.querySelector('input[name="formDay"]:checked')?.value || 'mon';
      const color = document.querySelector('input[name="formColor"]:checked')?.value || 'slate';
      const id = formSessionId?.value;

      const subject = formSubjectSelect.value === '__custom__' ? formCustomSubject?.value.trim() : formSubjectSelect.value;
      if (!subject) {
        showToast('กรุณาระบุชื่อวิชาหรือกิจกรรม', 'error');
        return;
      }

      if (timeToMinutes(formEndTime.value) <= timeToMinutes(formStartTime.value)) {
        showToast('เวลาสิ้นสุดต้องมากกว่าเวลาเริ่มต้น', 'error');
        return;
      }

      const sessionData = {
        id: id || uid('ses'),
        day,
        subject,
        topic: formTopicInput ? formTopicInput.value.trim() : '',
        startTime: formStartTime.value,
        endTime: formEndTime.value,
        color,
        completed: false
      };

      if (id) {
        const idx = state.sessions.findIndex((s) => s.id === id);
        if (idx !== -1) {
          sessionData.completed = state.sessions[idx].completed;
          state.sessions[idx] = sessionData;
        }
      } else {
        state.sessions.push(sessionData);
      }

      // ขยายช่วงเวลาอัตโนมัติหากคาบที่ลงใหม่อยู่นอกช่วงเวลา
      const sHour = Math.floor(timeToMinutes(formStartTime.value) / 60);
      const eHour = Math.ceil(timeToMinutes(formEndTime.value) / 60);
      let rangeExpanded = false;
      if (sHour < state.startHour) {
        state.startHour = Math.max(0, sHour);
        rangeExpanded = true;
      }
      if (eHour > state.endHour) {
        state.endHour = Math.min(24, eHour);
        rangeExpanded = true;
      }
      if (rangeExpanded) syncHeaderControls();

      saveData();
      renderSummary();
      renderToday();
      renderVerticalTimetable();
      closeModal($('sessionModal'));
      showToast(id ? 'บันทึกการแก้ไขแล้ว' : 'เพิ่มคาบอ่านแล้ว');
    });
  }

  // ลบคาบอ่าน
  if (btnDeleteSession) {
    btnDeleteSession.addEventListener('click', () => {
      const id = $('formSessionId')?.value;
      if (!id || !confirm('คุณต้องการลบคาบอ่านหนังสือนี้ใช่หรือไม่?')) return;
      state.sessions = state.sessions.filter((s) => s.id !== id);
      saveData();
      renderSummary();
      renderToday();
      renderVerticalTimetable();
      closeModal($('sessionModal'));
      showToast('ลบคาบอ่านแล้ว');
    });
  }
});
