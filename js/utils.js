/**
 * js/utils.js
 * ฟังก์ชันช่วยเหลือส่วนกลาง (DOM, เวลา, ฟอร์แมต, ไอคอน, การแจ้งเตือน)
 */

const $ = (id) => document.getElementById(id);

function timeToMinutes(str) {
  if (!str) return 0;
  const parts = str.split(':').map(Number);
  const h = isNaN(parts[0]) ? 0 : parts[0];
  const m = isNaN(parts[1]) ? 0 : parts[1];
  return h * 60 + m;
}

function minutesToTime(mins) {
  const m = Math.max(0, Math.min(mins, 23 * 60 + 59));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

function formatHours(mins) {
  const hrs = (mins / 60).toFixed(1);
  return hrs.endsWith('.0') ? parseInt(hrs) : hrs;
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  }[m]));
}

function uid(prefix) {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
}

function todayKey() {
  return JS_DAY_KEYS[new Date().getDay()];
}

function nowMinutes() {
  const d = new Date();
  return d.getHours() * 60 + d.getMinutes();
}

function refreshIcons() {
  if (window.lucide) window.lucide.createIcons();
}

function showToast(message, type = 'info') {
  const host = $('toastHost');
  if (!host) return;
  const el = document.createElement('div');
  el.className = `toast ${type === 'error' ? 'error' : type === 'success' ? 'success' : ''}`;
  el.textContent = message;
  host.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600);
  setTimeout(() => el.remove(), 3000);
}

// 🔔 Web Audio Chime สำหรับแจ้งเตือนเมื่อหมดเวลา Pomodoro
function playPomodoroChime() {
  if (appSettings.soundEnabled === false) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const now = ctx.currentTime;

    // โน้ต 1
    const o1 = ctx.createOscillator();
    const g1 = ctx.createGain();
    o1.type = 'sine';
    o1.frequency.setValueAtTime(659.25, now); // E5
    g1.gain.setValueAtTime(0.25, now);
    g1.gain.exponentialRampToValueAtTime(0.001, now + 0.6);
    o1.connect(g1);
    g1.connect(ctx.destination);
    o1.start(now);
    o1.stop(now + 0.6);

    // โน้ต 2
    const o2 = ctx.createOscillator();
    const g2 = ctx.createGain();
    o2.type = 'sine';
    o2.frequency.setValueAtTime(880, now + 0.16); // A5
    g2.gain.setValueAtTime(0.3, now + 0.16);
    g2.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    o2.connect(g2);
    g2.connect(ctx.destination);
    o2.start(now + 0.16);
    o2.stop(now + 1.1);
  } catch (e) { /* ignore audio error */ }
}
