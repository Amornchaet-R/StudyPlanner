/**
 * sw.js - Service Worker สำหรับ Study Planner & Tracker
 * รองรับการทำงานแบบออฟไลน์ (Offline-Ready) และเป็น Progressive Web App (PWA)
 */

const CACHE_NAME = 'study-planner-v2.3';
const CORE_ASSETS = [
  './',
  './index.html',
  './style.css',
  './logo.svg',
  './favicon.png',
  './apple-touch-icon.png',
  './apple-touch-icon-precomposed.png',
  './manifest.json',
  './icons/icon-192.png',
  './icons/icon-512.png',
  './icons/icon-maskable-512.png',
  './icons/apple-touch-icon.png',
  './js/constants.js',
  './js/cheer-data.js',
  './js/utils.js',
  './js/storage.js',
  './js/pomodoro.js',
  './js/bunny.js',
  './js/countdown.js',
  './js/homework.js',
  './js/subjects.js',
  './js/timetable.js',
  './js/export.js',
  './js/app.js'
];

// ติดตั้ง Service Worker และบันทึกไฟล์แคชหลัก
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        CORE_ASSETS.map((url) => cache.add(url).catch((err) => console.warn('Cache note for:', url, err)))
      );
    }).then(() => self.skipWaiting())
  );
});

// เคลียร์แคชเวอร์ชันเก่าเมื่อมีการอัปเดต Service Worker
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key))
      );
    }).then(() => self.clients.claim())
  );
});

// ดักจับการเรียกไฟล์ (Network First สำหรับเอกสาร, Stale-while-revalidate สำหรับ Asset อื่นๆ)
self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return;

  const url = new URL(req.url);

  // สำหรับไฟล์ภายในเว็บของเรา
  if (url.origin === location.origin) {
    event.respondWith(
      fetch(req).then((networkRes) => {
        // ถ้าดึงข้อมูลจากเน็ตสำเร็จ ให้แคชเวอร์ชันใหม่เก็บไว้ด้วย
        if (networkRes && networkRes.status === 200) {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        }
        return networkRes;
      }).catch(() => {
        // ถ้าไม่มีเน็ต (Offline) ให้ดึงไฟล์จากแคชในเครื่อง
        return caches.match(req).then((cachedRes) => {
          if (cachedRes) return cachedRes;
          if (req.mode === 'navigate') return caches.match('./index.html');
          return null;
        });
      })
    );
    return;
  }

  // สำหรับ CDN ภายนอก (Google Fonts, Tailwind, Lucide Icons)
  event.respondWith(
    caches.match(req).then((cachedRes) => {
      if (cachedRes) return cachedRes;
      return fetch(req).then((networkRes) => {
        if (networkRes && networkRes.status === 200) {
          const resClone = networkRes.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(req, resClone));
        }
        return networkRes;
      }).catch(() => null);
    })
  );
});
