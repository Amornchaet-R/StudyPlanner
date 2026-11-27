/**
 * js/homework.js
 * ระบบโน้ตการบ้าน & งานที่ต้องส่ง (Homework & Tasks Tracker)
 * จัดการรายการการบ้าน, คำนวณเดดไลน์, ตัวกรองสถานะ, และ Quick Presets
 */

let currentHomeworkFilter = 'all'; // 'all' | 'pending' | 'done'

// แปลงวันที่ไทยแบบย่อ (เช่น 28 พ.ย.)
function formatThaiDateShort(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${d} ${thaiMonths[m - 1]}`;
}

// คำนวณสถานะความเร่งด่วนของเดดไลน์
function getHomeworkDeadlineInfo(dueDate, dueTime, completed) {
  if (completed) {
    return {
      tierClass: 'hw-tier-done',
      badgeIcon: 'check-circle-2',
      badgeText: '✓ เสร็จเรียบร้อย',
      humanSub: `กำหนดเดิม: ${formatThaiDateShort(dueDate)} ${dueTime || '23:59'}`,
      isOverdue: false,
      diffMinutes: 0
    };
  }

  const timePart = dueTime || '23:59';
  const targetDate = new Date(`${dueDate}T${timePart}:00`);
  const now = new Date();

  // คำนวณความต่างเวลา (มิลลิวินาที)
  const diffMs = targetDate.getTime() - now.getTime();
  const totalMins = Math.floor(diffMs / (1000 * 60));
  const totalHours = Math.floor(diffMs / (1000 * 60 * 60));

  // วันนี้/พรุ่งนี้ (เปรียบเทียบจากปฏิทิน)
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dueDate.split('-').map(Number);
  const targetDay = new Date(y, m - 1, d);
  targetDay.setHours(0, 0, 0, 0);
  const dayDiff = Math.round((targetDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));

  // 1. เลยกำหนดส่งแล้ว
  if (diffMs < 0) {
    const overdueMins = Math.abs(totalMins);
    const overdueHours = Math.abs(totalHours);
    const overdueDays = Math.abs(dayDiff);
    let overdueText = '';
    if (overdueDays >= 1) {
      overdueText = `เลยมาแล้ว ${overdueDays} วัน (${formatThaiDateShort(dueDate)} ${timePart})`;
    } else if (overdueHours >= 1) {
      overdueText = `เลยมาแล้ว ${overdueHours} ชม.`;
    } else {
      overdueText = `เลยมาแล้ว ${overdueMins} นาที`;
    }
    return {
      tierClass: 'hw-tier-overdue',
      badgeIcon: 'alert-triangle',
      badgeText: '🚨 เลยกำหนดส่งแล้ว!',
      humanSub: overdueText,
      isOverdue: true,
      diffMinutes: totalMins
    };
  }

  // 2. ต้องส่งวันนี้
  if (dayDiff === 0) {
    let remainText = '';
    if (totalHours >= 1) {
      const remainMins = totalMins % 60;
      remainText = `เหลืออีก ${totalHours} ชม. ${remainMins > 0 ? `${remainMins} นาที` : ''} · ส่งภายใน ${timePart}`;
    } else {
      remainText = `ด่วนมาก! เหลืออีกเพียง ${Math.max(1, totalMins)} นาที · ส่งภายใน ${timePart}`;
    }
    return {
      tierClass: 'hw-tier-urgent',
      badgeIcon: 'clock',
      badgeText: '⏳ ต้องส่งวันนี้!',
      humanSub: remainText,
      isOverdue: false,
      diffMinutes: totalMins
    };
  }

  // 3. ต้องส่งพรุ่งนี้
  if (dayDiff === 1) {
    return {
      tierClass: 'hw-tier-warning',
      badgeIcon: 'calendar-clock',
      badgeText: '⚠️ ส่งพรุ่งนี้',
      humanSub: `ส่งภายในพรุ่งนี้ ${timePart} (เหลืออีก ~${totalHours} ชม.)`,
      isOverdue: false,
      diffMinutes: totalMins
    };
  }

  // 4. ส่งภายใน 2-3 วัน
  if (dayDiff <= 3) {
    return {
      tierClass: 'hw-tier-soon',
      badgeIcon: 'calendar',
      badgeText: `📅 เหลืออีก ${dayDiff} วัน`,
      humanSub: `กำหนดส่ง: ${formatThaiDateShort(dueDate)} ${timePart}`,
      isOverdue: false,
      diffMinutes: totalMins
    };
  }

  // 5. สัปดาห์หน้าหรือทั่วไป
  return {
    tierClass: 'hw-tier-normal',
    badgeIcon: 'calendar-days',
    badgeText: `📅 ${dayDiff} วัน (${formatThaiDateShort(dueDate)})`,
    humanSub: `ส่งภายในเวลา ${timePart}`,
    isOverdue: false,
    diffMinutes: totalMins
  };
}

// เรนเดอร์การ์ดการบ้านทั้งหมด
function renderHomework() {
  const grid = $('homeworkGrid');
  if (!grid) return;
  grid.innerHTML = '';

  const list = state.homework || [];

  // นับจำนวน
  const countAll = list.length;
  const countPending = list.filter((h) => !h.completed).length;
  const countDone = list.filter((h) => h.completed).length;

  const countAllEl = $('hwCountAll');
  const countPendingEl = $('hwCountPending');
  const countDoneEl = $('hwCountDone');
  if (countAllEl) countAllEl.textContent = String(countAll);
  if (countPendingEl) countPendingEl.textContent = String(countPending);
  if (countDoneEl) countDoneEl.textContent = String(countDone);

  // กรองตามแท็บที่เลือก
  let filtered = list.slice();
  if (currentHomeworkFilter === 'pending') {
    filtered = filtered.filter((h) => !h.completed);
  } else if (currentHomeworkFilter === 'done') {
    filtered = filtered.filter((h) => h.completed);
  }

  // ถ้าไม่มีการบ้านในเงื่อนไขที่เลือก
  if (!filtered.length) {
    let emptyMsg = '📝 ยังไม่มีรายการการบ้าน — กดปุ่ม "+ เพิ่มการบ้าน" เพื่อจดงานและตั้งเดดไลน์ได้เลย';
    if (currentHomeworkFilter === 'pending' && countAll > 0) {
      emptyMsg = '🎉 สุดยอดดด! เคลียร์การบ้านครบทุกงานแล้ว ไม่มีงานค้างเลย พักผ่อนได้เต็มที่ 💖';
    } else if (currentHomeworkFilter === 'done') {
      emptyMsg = '⏳ ยังไม่มีการบ้านที่ทำเสร็จ — มาเริ่มทำทีละชิ้นกันเลย สู้ๆ นะ! 💪';
    }
    grid.innerHTML = `
      <div class="empty-state hw-empty">
        <div class="mb-2">${emptyMsg}</div>
        <button type="button" class="btn btn-primary btn-sm btn-empty-add-hw">
          <i data-lucide="plus" class="ico"></i> เพิ่มการบ้านใหม่
        </button>
      </div>`;
    grid.querySelector('.btn-empty-add-hw')?.addEventListener('click', openAddHomeworkModal);
    refreshIcons();
    return;
  }

  // เรียงลำดับ: งานที่ยังไม่เสร็จ (เลยกำหนดก่อน -> กำหนดส่งใกล้สุดก่อน) แล้วตามด้วยงานที่เสร็จแล้ว
  filtered.sort((a, b) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;
    const timeA = new Date(`${a.dueDate}T${a.dueTime || '23:59'}:00`).getTime();
    const timeB = new Date(`${b.dueDate}T${b.dueTime || '23:59'}:00`).getTime();
    return timeA - timeB;
  });

  filtered.forEach((hw) => {
    const info = getHomeworkDeadlineInfo(hw.dueDate, hw.dueTime, hw.completed);

    // หาสีประจำวิชา
    let subjectColor = hw.color || 'slate';
    const foundSub = (state.subjects || []).find((s) => s.name === hw.subject);
    if (foundSub && foundSub.color) {
      subjectColor = foundSub.color;
    }
    const colTheme = colorOf(subjectColor);

    const card = document.createElement('div');
    card.className = `homework-card ${hw.completed ? 'is-done' : ''} ${info.tierClass}`;
    card.style.setProperty('--c', colTheme.main);
    card.style.setProperty('--cs', colTheme.soft);

    card.innerHTML = `
      <div class="hw-card-top">
        <div class="hw-card-left">
          <button type="button" class="hw-checkbox ${hw.completed ? 'checked' : ''}" data-id="${hw.id}" aria-label="เปลี่ยนสถานะว่าส่งหรือยัง">
            ${hw.completed ? '✓' : ''}
          </button>
          <div class="hw-card-content">
            ${hw.subject ? `<span class="hw-subject-badge" style="background:${colTheme.soft}; color:${colTheme.main};">${escapeHtml(hw.subject)}</span>` : ''}
            <h4 class="hw-title">${escapeHtml(hw.title)}</h4>
            ${hw.notes ? `<div class="hw-notes">${escapeHtml(hw.notes)}</div>` : ''}
          </div>
        </div>
        <div class="hw-actions">
          <button type="button" class="icon-btn btn-edit-hw" data-id="${hw.id}" title="แก้ไขการบ้าน" aria-label="แก้ไขการบ้าน">
            <i data-lucide="pencil" class="ico"></i>
          </button>
          <button type="button" class="icon-btn btn-delete-hw hover:text-rose-500" data-id="${hw.id}" title="ลบการบ้าน" aria-label="ลบการบ้าน">
            <i data-lucide="trash-2" class="ico"></i>
          </button>
        </div>
      </div>
      <div class="hw-card-bottom">
        <div class="hw-deadline-badge ${info.tierClass}">
          <i data-lucide="${info.badgeIcon}" class="ico-sm"></i>
          <span>${info.badgeText}</span>
        </div>
        <div class="hw-due-sub">${escapeHtml(info.humanSub)}</div>
      </div>
    `;

    // ผูก Event เช็คสถานะ
    card.querySelector('.hw-checkbox')?.addEventListener('click', (e) => {
      e.stopPropagation();
      toggleHomework(hw.id);
    });

    // ผูก Event แก้ไข
    card.querySelector('.btn-edit-hw')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openEditHomeworkModal(hw);
    });

    // ผูก Event ลบ
    card.querySelector('.btn-delete-hw')?.addEventListener('click', (e) => {
      e.stopPropagation();
      deleteHomework(hw.id);
    });

    grid.appendChild(card);
  });

  refreshIcons();
}

// สลับสถานะทำเสร็จ / ยังไม่เสร็จ
function toggleHomework(hwId) {
  const hw = (state.homework || []).find((h) => h.id === hwId);
  if (!hw) return;
  hw.completed = !hw.completed;
  hw.completedAt = hw.completed ? new Date().toISOString() : null;
  saveData();
  renderHomework();

  if (hw.completed) {
    if (appSettings.soundEnabled) playPomodoroChime();
    showToast(`🎉 เก่งมาก! ทำการบ้าน "${hw.title}" เสร็จเรียบร้อยแล้ว ✨`);
    if (appSettings.bunnyEnabled && typeof cheerBunny === 'function') {
      cheerBunny();
    }
  } else {
    showToast(`เปลี่ยนสถานะ "${hw.title}" เป็นยังไม่เสร็จ`);
  }
}

// เปิด Modal เพิ่มการบ้านใหม่
function openAddHomeworkModal() {
  const modal = $('homeworkModal');
  const title = $('homeworkModalTitle');
  const form = $('homeworkForm');
  const btnDel = $('btnDeleteHomework');
  if (!modal || !form) return;

  form.reset();
  $('formHwId').value = '';
  if (title) title.innerHTML = '<i data-lucide="clipboard-check" class="ico"></i><span>เพิ่มการบ้านใหม่</span>';
  if (btnDel) btnDel.classList.add('hidden');

  // ใส่ค่าเริ่มต้น: กำหนดส่งเป็นวันพรุ่งนี้ เวลา 23:59
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowStr = tomorrow.toISOString().slice(0, 10);
  $('formHwDueDate').value = tomorrowStr;
  $('formHwDueTime').value = '23:59';

  // เติมตัวเลือกรายชื่อวิชาที่มีในระบบ
  populateHomeworkSubjects();

  modal.classList.remove('hidden');
  setTimeout(() => modal.classList.remove('opacity-0'), 10);
  $('formHwTitle')?.focus();
  refreshIcons();
}

// เปิด Modal แก้ไขการบ้าน
function openEditHomeworkModal(hw) {
  const modal = $('homeworkModal');
  const title = $('homeworkModalTitle');
  const btnDel = $('btnDeleteHomework');
  if (!modal || !hw) return;

  $('formHwId').value = hw.id;
  $('formHwTitle').value = hw.title || '';
  $('formHwDueDate').value = hw.dueDate || '';
  $('formHwDueTime').value = hw.dueTime || '23:59';
  $('formHwNotes').value = hw.notes || '';

  populateHomeworkSubjects(hw.subject);

  if (title) title.innerHTML = '<i data-lucide="pencil" class="ico"></i><span>แก้ไขการบ้าน</span>';
  if (btnDel) btnDel.classList.remove('hidden');

  modal.classList.remove('hidden');
  setTimeout(() => modal.classList.remove('opacity-0'), 10);
  $('formHwTitle')?.focus();
  refreshIcons();
}

// เติมรายชื่อวิชาลงใน <select>
function populateHomeworkSubjects(selectedSub = '') {
  const select = $('formHwSubject');
  if (!select) return;
  select.innerHTML = '<option value="">(ไม่มีวิชา / ทั่วไป)</option>';

  const subjects = state.subjects || [];
  subjects.forEach((sub) => {
    const opt = document.createElement('option');
    opt.value = sub.name;
    opt.textContent = sub.name;
    if (sub.name === selectedSub) opt.selected = true;
    select.appendChild(opt);
  });
}

// ปิด Modal การบ้าน
function closeHomeworkModal() {
  const modal = $('homeworkModal');
  if (!modal) return;
  modal.classList.add('opacity-0');
  setTimeout(() => modal.classList.add('hidden'), 200);
}

// ลบการบ้าน
function deleteHomework(hwId) {
  const hw = (state.homework || []).find((h) => h.id === hwId);
  const name = hw ? hw.title : 'การบ้านนี้';
  if (!confirm(`ต้องการลบ "${name}" ใช่หรือไม่?`)) return;

  state.homework = (state.homework || []).filter((h) => h.id !== hwId);
  saveData();
  renderHomework();
  closeHomeworkModal();
  showToast('ลบการบ้านเรียบร้อยแล้ว');
}

// ตั้งค่า Preset วันที่และเวลาด่วน
function applyHomeworkPreset(preset) {
  const dateInput = $('formHwDueDate');
  const timeInput = $('formHwDueTime');
  if (!dateInput || !timeInput) return;

  const now = new Date();
  const pad = (n) => String(n).padStart(2, '0');
  const toDateStr = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

  switch (preset) {
    case 'today-18':
      dateInput.value = toDateStr(now);
      timeInput.value = '18:00';
      break;
    case 'today-midnight':
      dateInput.value = toDateStr(now);
      timeInput.value = '23:59';
      break;
    case 'tomorrow-18': {
      const tm = new Date(now);
      tm.setDate(tm.getDate() + 1);
      dateInput.value = toDateStr(tm);
      timeInput.value = '18:00';
      break;
    }
    case 'tomorrow-midnight': {
      const tm = new Date(now);
      tm.setDate(tm.getDate() + 1);
      dateInput.value = toDateStr(tm);
      timeInput.value = '23:59';
      break;
    }
    case 'in-3-days': {
      const d3 = new Date(now);
      d3.setDate(d3.getDate() + 3);
      dateInput.value = toDateStr(d3);
      timeInput.value = '23:59';
      break;
    }
    case 'next-week': {
      const d7 = new Date(now);
      d7.setDate(d7.getDate() + 7);
      dateInput.value = toDateStr(d7);
      timeInput.value = '23:59';
      break;
    }
  }
}

// ผูก Event ต่างๆ เมื่อ DOM โหลดเสร็จ
document.addEventListener('DOMContentLoaded', () => {
  // ปุ่มเพิ่มการบ้าน
  $('btnAddHomework')?.addEventListener('click', openAddHomeworkModal);

  // แท็บกรองสถานะ (ทั้งหมด / ต้องส่ง / เสร็จแล้ว)
  document.querySelectorAll('.hw-filter-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.hw-filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      currentHomeworkFilter = btn.dataset.filter || 'all';
      renderHomework();
    });
  });

  // ปุ่ม Presets ด่วน
  document.querySelectorAll('.hw-preset-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      applyHomeworkPreset(btn.dataset.preset);
    });
  });

  // ฟอร์มบันทึกการบ้าน
  $('homeworkForm')?.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = $('formHwId').value.trim();
    const title = $('formHwTitle').value.trim();
    const subject = $('formHwSubject').value.trim();
    const dueDate = $('formHwDueDate').value;
    const dueTime = $('formHwDueTime').value || '23:59';
    const notes = $('formHwNotes').value.trim();

    if (!title || !dueDate) {
      showToast('กรุณากรอกชื่องานและกำหนดส่งให้ครบถ้วน', 'error');
      return;
    }

    if (!state.homework) state.homework = [];

    // หาสีประจำวิชา
    let color = 'slate';
    const foundSub = (state.subjects || []).find((s) => s.name === subject);
    if (foundSub && foundSub.color) color = foundSub.color;

    if (id) {
      // แก้ไข
      const idx = state.homework.findIndex((h) => h.id === id);
      if (idx !== -1) {
        state.homework[idx] = {
          ...state.homework[idx],
          title,
          subject,
          color,
          dueDate,
          dueTime,
          notes
        };
        showToast('แก้ไขข้อมูลการบ้านเรียบร้อยแล้ว ✨');
      }
    } else {
      // เพิ่มใหม่
      state.homework.push({
        id: 'hw_' + Date.now(),
        title,
        subject,
        color,
        dueDate,
        dueTime,
        notes,
        completed: false,
        createdAt: new Date().toISOString()
      });
      showToast(`📝 บันทึกการบ้าน "${title}" เรียบร้อยแล้ว ✨`);
    }

    saveData();
    renderHomework();
    closeHomeworkModal();
  });

  // ปุ่มลบในการบ้าน Modal
  $('btnDeleteHomework')?.addEventListener('click', () => {
    const id = $('formHwId').value;
    if (id) deleteHomework(id);
  });

  // ปิด Modal
  document.querySelectorAll('#homeworkModal .btn-close-modal').forEach((btn) => {
    btn.addEventListener('click', closeHomeworkModal);
  });
  $('homeworkModal')?.addEventListener('click', (e) => {
    if (e.target.id === 'homeworkModal') closeHomeworkModal();
  });
});
