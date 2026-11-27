/**
 * js/export.js
 * ระบบส่งออกตารางอ่านหนังสือ (PNG, PDF, พิมพ์)
 * และระบบสำรอง/นำเข้าข้อมูล (Backup & Restore JSON)
 */

function closeExportMenu() {
  const exportMenu = $('exportMenu');
  const btnExportMenu = $('btnExportMenu');
  if (exportMenu) exportMenu.classList.add('hidden');
  if (btnExportMenu) btnExportMenu.setAttribute('aria-expanded', 'false');
}

function closeResetMenu() {
  const resetMenu = $('resetMenu');
  const btnResetMenu = $('btnResetMenu');
  if (resetMenu) resetMenu.classList.add('hidden');
  if (btnResetMenu) btnResetMenu.setAttribute('aria-expanded', 'false');
}

function showLoading(text) {
  const loadingText = $('loadingText');
  const loadingOverlay = $('loadingOverlay');
  if (loadingText) loadingText.textContent = text;
  if (loadingOverlay) loadingOverlay.classList.remove('hidden');
}

function hideLoading() {
  const loadingOverlay = $('loadingOverlay');
  if (loadingOverlay) loadingOverlay.classList.add('hidden');
}

// ถ่ายภาพหน้าตาราง (html2canvas)
async function captureTimetable() {
  const printableArea = $('printableArea');
  const scrollWrapper = document.querySelector('.timetable-scroll-wrapper');
  const origScrollLeft = scrollWrapper ? scrollWrapper.scrollLeft : 0;
  if (scrollWrapper) scrollWrapper.scrollLeft = 0;

  document.body.classList.add('exporting');
  const origStartHour = state.startHour;
  const origEndHour = state.endHour;

  // ขยายช่วงเวลาอัตโนมัติให้ครอบคลุมทุกคาบที่มีการลงตารางไว้
  const { minH, maxH } = getSessionsCoverRange();
  const needExpand = (minH < state.startHour || maxH > state.endHour);
  if (needExpand) {
    state.startHour = minH;
    state.endHour = maxH;
    renderVerticalTimetable();
  }

  try {
    if (document.fonts) {
      await document.fonts.ready;
    }
    await new Promise((r) => setTimeout(r, 250));

    return await html2canvas(printableArea, {
      scale: 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      scrollX: 0,
      scrollY: 0,
      windowWidth: 1500,
      onclone: (clonedDoc) => {
        // 1. ลบวันที่ออกให้หมดเกลี้ยง (ตามคำขอของผู้ใช้: ลบวันที่ตรงที่แคปออกเวลาปริ้นเป็นรูปหรือ pdf)
        clonedDoc.querySelectorAll('.day-date-badge, .week-title-date').forEach((el) => el.remove());

        // เคลียร์วันที่ในหัวตารางให้เหลือเฉพาะ จันทร์ – อาทิตย์
        const clonedRange = clonedDoc.getElementById('timetableWeekRange');
        if (clonedRange) {
          clonedRange.innerHTML = '<span class="week-title-base">จันทร์ – อาทิตย์</span>';
        }

        // 2. ซ่อน/ลบ element ที่ไม่ควรติดไปในภาพหรือ PDF
        clonedDoc.querySelectorAll('.no-export, .now-line, .today-flag, .vdays-slot-clickable, .week-nav').forEach((el) => el.remove());

        // 3. แก้เรื่องตัวหนังสือขาดอย่างเด็ดขาด (Thai diacritics & tone marks clipping fix)
        clonedDoc.querySelectorAll('.block-subject-name').forEach((el) => {
          el.style.overflow = 'visible';
          el.style.textOverflow = 'clip';
          el.style.whiteSpace = 'nowrap';
          el.style.lineHeight = '1.55';
          el.style.paddingTop = '2px';
          el.style.display = 'inline-block';
          el.style.maxHeight = 'none';
          el.style.height = 'auto';
        });
        clonedDoc.querySelectorAll('.block-row').forEach((el) => {
          el.style.overflow = 'visible';
          el.style.alignItems = 'flex-start';
        });
        clonedDoc.querySelectorAll('.block-time').forEach((el) => {
          el.style.lineHeight = '1.4';
          el.style.marginTop = '2px';
        });
        clonedDoc.querySelectorAll('.block-topic').forEach((el) => {
          el.style.overflow = 'visible';
          el.style.lineHeight = '1.45';
          el.style.paddingTop = '1px';
          el.style.whiteSpace = 'nowrap';
          el.style.textOverflow = 'clip';
        });
        clonedDoc.querySelectorAll('.vdays-session-block').forEach((el) => {
          el.style.overflow = 'visible';
          el.style.paddingTop = '6px';
          el.style.paddingBottom = '5px';
        });

        // 4. จัด Layout ตารางให้แสดงคอลัมน์วันซ้ายสุดชัดเจน ไม่โดนเลื่อนตกขอบ
        const clonedWrapper = clonedDoc.querySelector('.timetable-scroll-wrapper');
        if (clonedWrapper) {
          clonedWrapper.scrollLeft = 0;
          clonedWrapper.style.overflow = 'visible';
        }
        clonedDoc.querySelectorAll('.vdays-day-cell, .vdays-corner-cell').forEach((el) => {
          el.style.position = 'static';
          el.style.width = '140px';
          el.style.minWidth = '140px';
          el.style.maxWidth = '140px';
          el.style.boxSizing = 'border-box';
          el.style.background = '#ffffff';
        });
        clonedDoc.querySelectorAll('.day-badge').forEach((el) => {
          el.style.display = 'inline-flex';
          el.style.fontSize = '12.5px';
          el.style.padding = '4px 10px';
          el.style.fontWeight = '700';
        });
      }
    });
  } finally {
    if (scrollWrapper) {
      scrollWrapper.scrollLeft = origScrollLeft;
    }
    if (needExpand) {
      state.startHour = origStartHour;
      state.endHour = origEndHour;
      renderVerticalTimetable();
    }
    document.body.classList.remove('exporting');
  }
}

// ผูก Event การส่งออกและล้างข้อมูล
document.addEventListener('DOMContentLoaded', () => {
  const exportMenu = $('exportMenu');
  const btnExportMenu = $('btnExportMenu');
  const resetMenu = $('resetMenu');
  const btnResetMenu = $('btnResetMenu');

  // เปิด/ปิด Export Menu
  btnExportMenu?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeResetMenu();
    const open = exportMenu.classList.toggle('hidden') === false;
    btnExportMenu.setAttribute('aria-expanded', String(open));
  });

  // เปิด/ปิด Reset Menu
  btnResetMenu?.addEventListener('click', (e) => {
    e.stopPropagation();
    closeExportMenu();
    const open = resetMenu.classList.toggle('hidden') === false;
    btnResetMenu.setAttribute('aria-expanded', String(open));
  });

  // คลิกนอกเมนูเพื่อปิด
  document.addEventListener('click', (e) => {
    if (exportMenu && !exportMenu.contains(e.target) && !btnExportMenu?.contains(e.target)) closeExportMenu();
    if (resetMenu && !resetMenu.contains(e.target) && !btnResetMenu?.contains(e.target)) closeResetMenu();
  });

  // พิมพ์ A4 แนวนอน
  $('btnPrint')?.addEventListener('click', () => {
    closeExportMenu();
    const { minH, maxH } = getSessionsCoverRange();
    const needExpand = (minH < state.startHour || maxH > state.endHour);
    const origStart = state.startHour;
    const origEnd = state.endHour;
    if (needExpand) {
      state.startHour = minH;
      state.endHour = maxH;
      renderVerticalTimetable();
    }
    window.print();
    if (needExpand) {
      setTimeout(() => {
        state.startHour = origStart;
        state.endHour = origEnd;
        renderVerticalTimetable();
      }, 1000);
    }
  });

  // ส่งออกรูปภาพ PNG
  $('btnExportImage')?.addEventListener('click', async () => {
    closeExportMenu();
    try {
      showLoading('กำลังบันทึกเป็นรูปภาพ (PNG)...');
      const canvas = await captureTimetable();
      const link = document.createElement('a');
      link.download = `ตารางอ่านหนังสือ_${new Date().toISOString().slice(0, 10)}.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
      hideLoading();
      showToast('บันทึกรูปภาพแล้ว');
    } catch (err) {
      console.error('Export PNG failed', err);
      hideLoading();
      showToast('บันทึกรูปภาพไม่สำเร็จ กรุณาลองใหม่อีกครั้ง', 'error');
    }
  });

  // ส่งออกเป็นเอกสาร PDF
  $('btnExportPdf')?.addEventListener('click', async () => {
    closeExportMenu();
    try {
      showLoading('กำลังส่งออกเป็นเอกสาร PDF (A4)...');
      const canvas = await captureTimetable();
      const imgData = canvas.toDataURL('image/png');
      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a4' });

      const pdfW = pdf.internal.pageSize.getWidth();
      const pdfH = pdf.internal.pageSize.getHeight();
      const margin = 8;
      const availW = pdfW - margin * 2;
      const availH = pdfH - margin * 2;

      const ratio = canvas.width / canvas.height;
      let renderW = availW;
      let renderH = renderW / ratio;
      if (renderH > availH) {
        renderH = availH;
        renderW = renderH * ratio;
      }

      pdf.addImage(imgData, 'PNG', (pdfW - renderW) / 2, (pdfH - renderH) / 2, renderW, renderH, undefined, 'MEDIUM');
      pdf.save(`ตารางอ่านหนังสือ_${new Date().toISOString().slice(0, 10)}.pdf`);
      hideLoading();
      showToast('ส่งออก PDF แล้ว');
    } catch (err) {
      console.error('Export PDF failed', err);
      hideLoading();
      showToast('ส่งออก PDF ไม่สำเร็จ: ' + err.message, 'error');
    }
  });

  // 📥 สำรองข้อมูล (Backup JSON)
  $('btnBackupData')?.addEventListener('click', () => {
    closeResetMenu();
    try {
      const backupObj = {
        app: 'SmartStudyPlanner',
        version: '2.0',
        exportedAt: new Date().toISOString(),
        state,
        appSettings
      };
      const blob = new Blob([JSON.stringify(backupObj, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `StudyPlanner_Backup_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast('สำรองข้อมูลเรียบร้อยแล้ว (ไฟล์ .json) 📥');
    } catch (err) {
      showToast('สำรองข้อมูลไม่สำเร็จ: ' + err.message, 'error');
    }
  });

  // 📤 นำเข้าข้อมูล (Restore JSON)
  $('btnRestoreData')?.addEventListener('click', () => {
    closeResetMenu();
    $('inputRestoreFile')?.click();
  });

  $('inputRestoreFile')?.addEventListener('change', (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target.result);
        if (!data || !data.state) {
          throw new Error('รูปแบบไฟล์ไม่ถูกต้อง');
        }
        if (confirm('ยืนยันการนำเข้าข้อมูลใช่หรือไม่?\n\nข้อมูลเดิมบนเครื่องนี้จะถูกแทนที่ด้วยข้อมูลจากไฟล์สำรอง')) {
          state = { ...JSON.parse(JSON.stringify(DEFAULT_DATA)), ...data.state };
          if (!state.homework) state.homework = [];
          if (!state.exams) state.exams = [];
          if (!state.subjects) state.subjects = [];
          if (!state.sessions) state.sessions = [];
          if (data.appSettings) appSettings = { ...DEFAULT_SETTINGS, ...data.appSettings };
          saveData();
          saveSettings();
          syncHeaderControls();
          applySettings();
          renderAll();
          showToast('นำเข้าข้อมูลสำเร็จแล้ว! พร้อมใช้งาน 🚀', 'success');
        }
      } catch (err) {
        showToast('นำเข้าไฟล์ไม่สำเร็จ: ' + err.message, 'error');
      }
      e.target.value = '';
    };
    reader.readAsText(file);
  });

  // ล้างตารางสัปดาห์
  $('btnClearSessions')?.addEventListener('click', () => {
    closeResetMenu();
    if (confirm('ล้างตารางอ่านทั้งหมดใช่หรือไม่?\n(ข้อมูลวิชาและหัวข้อยังอยู่ครบ คาบที่ลงไว้จะถูกลบ)')) {
      state.sessions = [];
      saveData();
      renderSummary();
      renderToday();
      renderVerticalTimetable();
      showToast('ล้างตารางอ่านเรียบร้อยแล้ว ✨');
    }
  });

  // ล้างวิชาเรียนทั้งหมด
  $('btnClearSubjects')?.addEventListener('click', () => {
    closeResetMenu();
    if (confirm('⚠️ ล้างวิชาเรียนทั้งหมดใช่หรือไม่?\n\nวิชาและหัวข้อที่สร้างไว้ทั้งหมดจะถูกลบ\nกด OK เพื่อยืนยัน')) {
      state.subjects = [];
      saveData();
      renderSubjectDashboard();
      renderSummary();
      renderVerticalTimetable();
      showToast('ล้างวิชาเรียนทั้งหมดเรียบร้อยแล้ว 📚');
    }
  });

  // ล้างรายการการบ้านทั้งหมด
  $('btnClearHomework')?.addEventListener('click', () => {
    closeResetMenu();
    if (confirm('⚠️ ล้างรายการการบ้านทั้งหมดใช่หรือไม่?\n\nรายการการบ้านและงานที่บันทึกไว้ทั้งหมดจะถูกลบ\nกด OK เพื่อยืนยัน')) {
      state.homework = [];
      saveData();
      if (typeof renderHomework === 'function') renderHomework();
      showToast('ล้างรายการการบ้านทั้งหมดเรียบร้อยแล้ว 📝');
    }
  });

  // รีเซ็ตทุกอย่าง
  $('btnClearAll')?.addEventListener('click', () => {
    closeResetMenu();
    if (confirm('⚠️ รีเซ็ตทุกอย่างใช่หรือไม่?\n\nข้อมูลวิชา หัวข้อ และตารางทั้งหมดจะหายไปและกลับไปใช้ตัวอย่างเริ่มต้น\nกด OK เพื่อยืนยัน')) {
      localStorage.removeItem(STORAGE_KEY);
      state = JSON.parse(JSON.stringify(DEFAULT_DATA));
      syncHeaderControls();
      renderAll();
      showToast('รีเซ็ตเรียบร้อยแล้ว กลับสู่ข้อมูลตัวอย่าง');
    }
  });
});
