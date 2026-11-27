/**
 * js/subjects.js
 * ระบบจัดการวิชาเรียน หัวข้อเนื้อหา บันทึกโน้ตย่อ (Quick Notes) สรุปภาพรวม และคาบเรียนวันนี้
 */

// เรนเดอร์การ์ดวิชาทั้งหมด
function renderSubjectDashboard() {
  const subjectCardsGrid = $('subjectCardsGrid');
  if (!subjectCardsGrid) return;
  subjectCardsGrid.innerHTML = '';

  if (!state.subjects.length) {
    subjectCardsGrid.innerHTML = `
      <div class="empty-state">
        📚 ยังไม่มีวิชา — เริ่มต้นด้วยการเพิ่มวิชาแรกของคุณ
        <div><button type="button" class="btn btn-primary btn-empty-add">เพิ่มวิชาใหม่</button></div>
      </div>`;
    return;
  }

  state.subjects.forEach((subject) => {
    const topics = subject.topics || [];
    const total = topics.length;
    const completed = topics.filter((t) => t.completed).length;
    const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
    const currentTopic = topics.find((t) => !t.completed);
    const currentText = currentTopic ? currentTopic.name : (total > 0 ? 'จบครบทุกบทแล้ว 🎉' : 'ยังไม่มีหัวข้อ');
    const col = colorOf(subject.color);

    const card = document.createElement('div');
    card.className = 'subject-card';
    card.style.setProperty('--c', col.main);
    card.style.setProperty('--cs', col.soft);

    card.innerHTML = `
      <div>
        <div class="sc-head">
          <div class="sc-title">
            <span class="sc-dot"></span>
            <h4>${escapeHtml(subject.name)}</h4>
          </div>
          <div class="sc-actions">
            <button type="button" class="icon-btn btn-plan-sub" data-id="${subject.id}" title="ลงตารางอ่านวิชานี้" aria-label="ลงตารางอ่านวิชานี้">
              <i data-lucide="calendar-plus" class="ico"></i>
            </button>
            <button type="button" class="icon-btn btn-edit-sub" data-id="${subject.id}" title="แก้ไขวิชา / หัวข้อ" aria-label="แก้ไขวิชา">
              <i data-lucide="pencil" class="ico"></i>
            </button>
          </div>
        </div>

        <div class="sc-percent">
          <strong>${percent}%</strong>
          <span>${completed}/${total} หัวข้อ</span>
        </div>
        <div class="sc-track"><div class="sc-bar" style="width:${percent}%"></div></div>

        <div class="sc-now">
          <small>กำลังอ่านถึง</small>
          <div title="${escapeHtml(currentText)}">${escapeHtml(currentText)}</div>
        </div>

        <div class="sc-topics">
          ${topics.map((t) => `
            <div class="topic-row ${t.completed ? 'done' : ''}">
              <label>
                <input type="checkbox" class="topic-checkbox" data-subid="${subject.id}" data-topid="${t.id}" ${t.completed ? 'checked' : ''}>
                <span title="${escapeHtml(t.name)}">${escapeHtml(t.name)}</span>
              </label>
              <button type="button" class="btn-del-topic" data-subid="${subject.id}" data-topid="${t.id}" title="ลบหัวข้อนี้" aria-label="ลบหัวข้อ">×</button>
            </div>`).join('')}
        </div>

        <div class="sc-notes">
          <div class="sc-notes-head">
            <span class="sc-notes-title"><i data-lucide="notebook-pen" class="ico-sm"></i> โน้ตย่อ &amp; สูตรสำคัญ</span>
            <span class="sc-notes-hint">✨ บันทึกอัตโนมัติ</span>
          </div>
          <textarea class="sc-notes-textarea" data-subid="${subject.id}" placeholder="จดสูตรสำคัญที่มักลืม, เทคนิคจำ, จุดเน้นก่อนสอบ...">${escapeHtml(subject.notes || '')}</textarea>
        </div>
      </div>

      <div class="sc-add">
        <input type="text" placeholder="+ เพิ่มหัวข้อ แล้วกด Enter" class="input-inline-topic" data-subid="${subject.id}">
      </div>
    `;
    subjectCardsGrid.appendChild(card);
  });
}

// สรุปสถิติภาพรวม
function renderSummary() {
  const overallPercentage = $('overallPercentage');
  const overallCompletedRatio = $('overallCompletedRatio');
  const overallProgressBar = $('overallProgressBar');
  const ringProgress = $('ringProgress');
  const heroHours = $('heroHours');
  const heroSessionsDone = $('heroSessionsDone');
  const heroSessionsBar = $('heroSessionsBar');

  let totalTopics = 0;
  let doneTopics = 0;
  state.subjects.forEach((s) => {
    totalTopics += (s.topics || []).length;
    doneTopics += (s.topics || []).filter((t) => t.completed).length;
  });
  const pct = totalTopics > 0 ? Math.round((doneTopics / totalTopics) * 100) : 0;
  if (overallPercentage) overallPercentage.textContent = `${pct}%`;
  if (overallCompletedRatio) overallCompletedRatio.textContent = `(${doneTopics}/${totalTopics} หัวข้อ)`;
  if (overallProgressBar) overallProgressBar.style.width = `${pct}%`;
  if (ringProgress) ringProgress.setAttribute('stroke-dashoffset', String(RING_C * (1 - pct / 100)));

  const totalSes = state.sessions.length;
  const doneSes = state.sessions.filter((s) => s.completed).length;
  const mins = state.sessions.reduce((sum, s) => sum + Math.max(0, timeToMinutes(s.endTime) - timeToMinutes(s.startTime)), 0);
  if (heroHours) heroHours.textContent = formatHours(mins);
  if (heroSessionsDone) heroSessionsDone.textContent = `${doneSes}/${totalSes}`;
  if (heroSessionsBar) heroSessionsBar.style.width = `${totalSes ? Math.round((doneSes / totalSes) * 100) : 0}%`;
}

// เรนเดอร์กล่องคาบเรียนวันนี้
function renderToday() {
  const todayDateLabel = $('todayDateLabel');
  const todayList = $('todayList');
  if (!todayList) return;

  const key = todayKey();
  const dayConf = DAYS.find((d) => d.key === key);
  if (todayDateLabel) {
    todayDateLabel.textContent = new Date().toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  const list = state.sessions
    .filter((s) => s.day === key)
    .sort((a, b) => timeToMinutes(a.startTime) - timeToMinutes(b.startTime));

  if (!list.length) {
    todayList.innerHTML = `<div class="today-empty">${dayConf ? dayConf.thName : 'วันนี้'}ยังไม่มีคาบอ่าน<br>กด "เพิ่ม" เพื่อวางแผนได้เลย</div>`;
    return;
  }

  const now = nowMinutes();
  const nextId = (list.find((s) => !s.completed && timeToMinutes(s.endTime) > now) || {}).id;

  todayList.innerHTML = list.map((s) => {
    const col = colorOf(s.color);
    return `
      <div class="today-item ${s.completed ? 'done' : ''} ${s.id === nextId ? 'is-next' : ''}" data-id="${s.id}" style="--c:${col.main};--cs:${col.soft}">
        <button type="button" class="check-btn ${s.completed ? 'on' : ''}" data-toggle="${s.id}" aria-label="ทำเครื่องหมายว่าอ่านเสร็จ">✓</button>
        <div class="ti-body">
          <div class="ti-subject">${escapeHtml(s.subject)}</div>
          <div class="ti-meta">${s.startTime}–${s.endTime}${s.topic ? ' · ' + escapeHtml(s.topic) : ''}</div>
        </div>
        ${s.id === nextId ? '<span class="next-pill">ถัดไป</span>' : ''}
      </div>`;
  }).join('');
}

// สลับสถานะคาบเรียน (เสร็จ / ยังไม่เสร็จ)
function toggleSession(id) {
  const ses = state.sessions.find((s) => s.id === id);
  if (!ses) return;
  ses.completed = !ses.completed;
  saveData();
  renderSummary();
  renderToday();
  renderVerticalTimetable();
  if (ses.completed) showCheerModal(ses.topic || ses.subject, ses.subject);
}

// เปิดโมดอลเพิ่มวิชาใหม่
function openAddSubjectModal() {
  const subjectModal = $('subjectModal');
  if (!subjectModal) return;
  $('subjectModalTitle').innerHTML = '<i data-lucide="book-plus" class="ico"></i><span>เพิ่มวิชาใหม่</span>';
  $('subjectForm').reset();
  $('formSubjectId').value = '';
  $('formSubjectTopicsTextarea').value = '';
  const notesField = $('formSubjectNotesTextarea');
  if (notesField) notesField.value = '';
  $('btnDeleteSubject')?.classList.add('hidden');
  showModal(subjectModal);
  setTimeout(() => $('formSubjectNameInput')?.focus(), 60);
}

// เปิดโมดอลแก้ไขวิชา
function openEditSubjectModal(subId) {
  const sub = state.subjects.find((s) => s.id === subId);
  const subjectModal = $('subjectModal');
  if (!sub || !subjectModal) return;

  $('subjectModalTitle').innerHTML = '<i data-lucide="pencil" class="ico"></i><span>แก้ไขวิชา & หัวข้อ</span>';
  $('formSubjectId').value = sub.id;
  $('formSubjectNameInput').value = sub.name;

  const colorRadio = document.querySelector(`input[name="subColor"][value="${sub.color}"]`);
  if (colorRadio) colorRadio.checked = true;

  $('formSubjectTopicsTextarea').value = (sub.topics || []).map((t) => t.name).join('\n');
  const notesField = $('formSubjectNotesTextarea');
  if (notesField) notesField.value = sub.notes || '';
  $('btnDeleteSubject')?.classList.remove('hidden');
  showModal(subjectModal);
}

// ผูก Event การ์ดวิชาและแบบฟอร์มวิชา
document.addEventListener('DOMContentLoaded', () => {
  const subjectCardsGrid = $('subjectCardsGrid');
  const subjectForm = $('subjectForm');
  const btnDeleteSubject = $('btnDeleteSubject');
  const todayList = $('todayList');

  if (subjectCardsGrid) {
    // บันทึกโน้ตย่ออัตโนมัติ
    subjectCardsGrid.addEventListener('input', (e) => {
      const ta = e.target.closest('.sc-notes-textarea');
      if (!ta) return;
      const sub = state.subjects.find((s) => s.id === ta.dataset.subid);
      if (sub) {
        sub.notes = ta.value;
        saveData();
      }
    });

    // เช็ค/ยกเลิกหัวข้อ
    subjectCardsGrid.addEventListener('change', (e) => {
      const cb = e.target.closest('.topic-checkbox');
      if (!cb) return;
      const sub = state.subjects.find((s) => s.id === cb.dataset.subid);
      const top = sub && sub.topics.find((t) => t.id === cb.dataset.topid);
      if (!top) return;
      top.completed = cb.checked;
      saveData();
      renderSubjectDashboard();
      renderSummary();
      refreshIcons();
      if (top.completed) {
        showCheerModal(top.name, sub ? sub.name : '');
      }
    });

    // เพิ่มหัวข้อ inline ด้วย Enter
    subjectCardsGrid.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' || e.isComposing) return;
      const input = e.target.closest('.input-inline-topic');
      if (!input || !input.value.trim()) return;
      const subId = input.dataset.subid;
      const sub = state.subjects.find((s) => s.id === subId);
      if (!sub) return;
      if (!sub.topics) sub.topics = [];
      sub.topics.push({ id: uid('top'), name: input.value.trim(), completed: false });
      saveData();
      renderSubjectDashboard();
      renderSummary();
      refreshIcons();
      const next = subjectCardsGrid.querySelector(`.input-inline-topic[data-subid="${subId}"]`);
      if (next) next.focus();
    });

    // คลิกปุ่มต่างๆ บนการ์ดวิชา
    subjectCardsGrid.addEventListener('click', (e) => {
      const edit = e.target.closest('.btn-edit-sub');
      if (edit) return openEditSubjectModal(edit.dataset.id);

      const plan = e.target.closest('.btn-plan-sub');
      if (plan) {
        const sub = state.subjects.find((s) => s.id === plan.dataset.id);
        return openAddSessionModal(todayKey(), '08:30', '10:30', sub ? sub.name : '');
      }

      const del = e.target.closest('.btn-del-topic');
      if (del) {
        const sub = state.subjects.find((s) => s.id === del.dataset.subid);
        if (!sub) return;
        sub.topics = sub.topics.filter((t) => t.id !== del.dataset.topid);
        saveData();
        renderSubjectDashboard();
        renderSummary();
        refreshIcons();
        return;
      }

      if (e.target.closest('.btn-empty-add')) openAddSubjectModal();
    });
  }

  // Today list delegation
  if (todayList) {
    todayList.addEventListener('click', (e) => {
      const tg = e.target.closest('[data-toggle]');
      if (tg) return toggleSession(tg.dataset.toggle);
      const item = e.target.closest('.today-item');
      if (item) {
        const ses = state.sessions.find((s) => s.id === item.dataset.id);
        if (ses) openEditSessionModal(ses);
      }
    });
  }

  // Submit subject form
  if (subjectForm) {
    subjectForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('formSubjectId').value;
      const name = $('formSubjectNameInput').value.trim();
      const color = document.querySelector('input[name="subColor"]:checked')?.value || 'indigo';
      const lines = $('formSubjectTopicsTextarea').value.split('\n').map((l) => l.trim()).filter(Boolean);
      const notesField = $('formSubjectNotesTextarea');
      const notes = notesField ? notesField.value.trim() : '';

      if (id) {
        const sub = state.subjects.find((s) => s.id === id);
        if (sub) {
          const oldName = sub.name;
          const existing = new Map((sub.topics || []).map((t) => [t.name, t]));
          sub.name = name;
          sub.color = color;
          sub.notes = notes;
          sub.topics = lines.map((line) => {
            const old = existing.get(line);
            return { id: old ? old.id : uid('top'), name: line, completed: old ? old.completed : false };
          });
          if (oldName !== name) {
            state.sessions.forEach((s) => { if (s.subject === oldName) s.subject = name; });
            if (state.homework) {
              state.homework.forEach((h) => { if (h.subject === oldName) { h.subject = name; h.color = color; } });
            }
          } else {
            state.sessions.forEach((s) => { if (s.subject === name) s.color = color; });
            if (state.homework) {
              state.homework.forEach((h) => { if (h.subject === name) h.color = color; });
            }
          }
        }
      } else {
        state.subjects.push({
          id: uid('sub'),
          name,
          color,
          notes,
          topics: lines.map((line) => ({ id: uid('top'), name: line, completed: false }))
        });
      }

      saveData();
      renderAll();
      closeModal($('subjectModal'));
      showToast(id ? 'บันทึกวิชาแล้ว' : 'เพิ่มวิชาใหม่แล้ว');
    });
  }

  // Delete subject
  if (btnDeleteSubject) {
    btnDeleteSubject.addEventListener('click', () => {
      const id = $('formSubjectId').value;
      if (!id || !confirm('ต้องการลบวิชานี้และหัวข้อทั้งหมดใช่หรือไม่?\n(คาบอ่านในตารางจะยังอยู่)')) return;
      state.subjects = state.subjects.filter((s) => s.id !== id);
      saveData();
      renderAll();
      closeModal($('subjectModal'));
      showToast('ลบวิชาแล้ว');
    });
  }
});
