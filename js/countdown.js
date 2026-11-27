/**
 * js/countdown.js
 * ระบบนับถอยหลังวันสอบ (Exam Countdown) และฟังก์ชันจัดการวันสอบ
 */

function daysBetween(dateStr) {
  if (!dateStr) return 0;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);
  const diffTime = target.getTime() - today.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

function formatThaiDate(dateStr) {
  if (!dateStr) return '-';
  const [y, m, d] = dateStr.split('-').map(Number);
  const thaiMonths = ['ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.', 'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.'];
  return `${d} ${thaiMonths[m - 1]} ${y + 543}`;
}

function renderExamCountdown() {
  const countdownGrid = $('countdownGrid');
  if (!countdownGrid) return;
  countdownGrid.innerHTML = '';

  const exams = (state.exams || []).slice().sort((a, b) => new Date(a.date) - new Date(b.date));

  if (!exams.length) {
    countdownGrid.innerHTML = `
      <div class="empty-state cd-empty">
        <div class="mb-2">⏳ ยังไม่มีวันสอบที่บันทึกไว้ — เพิ่มวันสอบสำคัญเพื่อเริ่มนับถอยหลังได้เลย</div>
        <button type="button" class="btn btn-primary btn-sm btn-empty-add-exam">
          <i data-lucide="plus" class="ico"></i> เพิ่มวันสอบแรก
        </button>
      </div>`;
    return;
  }

  exams.forEach((exam) => {
    const days = daysBetween(exam.date);
    let tierClass = 'cd-tier-calm';
    let badgeText = `เหลืออีก ${days} วัน`;
    let hintText = 'สม่ำเสมอวันละนิด เข้าใกล้เป้าหมาย ✨';

    if (days < 0) {
      tierClass = 'cd-tier-past';
      badgeText = 'สอบเสร็จแล้ว';
      hintText = 'เก่งมาก ผ่านสนามนี้ไปได้แล้ว! 🏆';
    } else if (days === 0) {
      tierClass = 'cd-tier-today';
      badgeText = '🎯 วันนี้วันสอบ!';
      hintText = 'ทำให้เต็มที่ มีสมาธิ ขอให้คะแนนปังๆ! 🎉';
    } else if (days <= 7) {
      tierClass = 'cd-tier-urgent';
      badgeText = `เหลืออีก ${days} วัน 🔥`;
      hintText = 'โค้งสุดท้าย! ทวนสูตรสำคัญ พักผ่อนให้พอ สู้สุดใจ';
    } else if (days <= 30) {
      tierClass = 'cd-tier-warning';
      badgeText = `เหลืออีก ${days} วัน ⚡`;
      hintText = 'เริ่มเข้มข้น! ลุยข้อสอบเก่าและเก็บจุดอ่อน';
    }

    const card = document.createElement('div');
    card.className = `countdown-card ${tierClass}`;
    card.innerHTML = `
      <div class="cd-card-top">
        <div class="cd-title-wrap">
          <span class="cd-date-tag"><i data-lucide="calendar" class="ico-sm"></i> ${formatThaiDate(exam.date)}</span>
          <h4 class="cd-title">${escapeHtml(exam.title)}</h4>
        </div>
        <div class="cd-actions">
          <button type="button" class="icon-btn btn-edit-exam" data-id="${exam.id}" title="แก้ไขวันสอบ" aria-label="แก้ไขวันสอบ">
            <i data-lucide="pencil" class="ico"></i>
          </button>
        </div>
      </div>

      <div class="cd-badge-row">
        <div class="cd-days-badge">${badgeText}</div>
      </div>

      <div class="cd-focus-box">
        <div class="cd-focus-label"><i data-lucide="target" class="ico-sm"></i> วิชา / จุดเน้นก่อนสอบ:</div>
        <div class="cd-focus-val">${escapeHtml(exam.subject || 'ทบทวนเนื้อหารวมทุกบท')}</div>
      </div>

      <div class="cd-hint">${hintText}</div>
    `;

    countdownGrid.appendChild(card);
  });
}

function openAddExamModal() {
  const examModal = $('examModal');
  if (!examModal) return;
  $('examModalTitle').innerHTML = '<i data-lucide="calendar-plus" class="ico"></i><span>เพิ่มวันสอบ</span>';
  $('examForm').reset();
  $('formExamId').value = '';
  const d = new Date();
  d.setDate(d.getDate() + 30);
  $('formExamDate').value = d.toISOString().split('T')[0];
  $('btnDeleteExam')?.classList.add('hidden');
  showModal(examModal);
  setTimeout(() => $('formExamTitle')?.focus(), 60);
}

function openEditExamModal(examId) {
  const exam = (state.exams || []).find((x) => x.id === examId);
  const examModal = $('examModal');
  if (!exam || !examModal) return;
  $('examModalTitle').innerHTML = '<i data-lucide="pencil" class="ico"></i><span>แก้ไขวันสอบ</span>';
  $('formExamId').value = exam.id;
  $('formExamTitle').value = exam.title;
  $('formExamDate').value = exam.date;
  $('formExamSubject').value = exam.subject || '';
  $('btnDeleteExam')?.classList.remove('hidden');
  showModal(examModal);
}

// ผูก Event ของวันสอบ
document.addEventListener('DOMContentLoaded', () => {
  const countdownGrid = $('countdownGrid');
  const btnAddExam = $('btnAddExam');
  const examForm = $('examForm');
  const btnDeleteExam = $('btnDeleteExam');

  // Preset buttons เฉพาะใน Exam Modal
  document.querySelectorAll('#examPresets .btn-preset').forEach((btn) => {
    btn.addEventListener('click', () => {
      const titleInput = $('formExamTitle');
      if (titleInput) {
        titleInput.value = btn.dataset.preset;
        titleInput.focus();
      }
    });
  });

  if (countdownGrid) {
    countdownGrid.addEventListener('click', (e) => {
      const edit = e.target.closest('.btn-edit-exam');
      if (edit) return openEditExamModal(edit.dataset.id);
      if (e.target.closest('.btn-empty-add-exam')) openAddExamModal();
    });
  }

  if (btnAddExam) btnAddExam.addEventListener('click', openAddExamModal);

  if (examForm) {
    examForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = $('formExamId').value;
      const title = $('formExamTitle').value.trim();
      const date = $('formExamDate').value;
      const subject = $('formExamSubject').value.trim();

      if (!state.exams) state.exams = [];
      if (id) {
        const ex = state.exams.find((x) => x.id === id);
        if (ex) {
          ex.title = title;
          ex.date = date;
          ex.subject = subject;
        }
      } else {
        state.exams.push({ id: uid('exam'), title, date, subject });
      }
      saveData();
      renderExamCountdown();
      closeModal($('examModal'));
      refreshIcons();
      showToast(id ? 'บันทึกวันสอบแล้ว ⏳' : 'เพิ่มวันสอบเรียบร้อย ⏳');
    });
  }

  if (btnDeleteExam) {
    btnDeleteExam.addEventListener('click', () => {
      const id = $('formExamId').value;
      if (!id || !confirm('ต้องการลบวันสอบนี้ใช่หรือไม่?')) return;
      state.exams = (state.exams || []).filter((x) => x.id !== id);
      saveData();
      renderExamCountdown();
      closeModal($('examModal'));
      refreshIcons();
      showToast('ลบวันสอบแล้ว');
    });
  }
});
