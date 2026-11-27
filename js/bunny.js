/**
 * js/bunny.js
 * มาสคอตน้องกระต่ายเชียร์ คำพูดแฟนให้กำลังใจ และแอนิเมชันหัวใจลอย
 */

function initBunnyMascot() {
  const mascot = document.getElementById('bunnyMascot');
  const bubbleText = document.getElementById('bunnyBubbleText');
  const char = document.getElementById('bunnyChar');
  if (!mascot || !bubbleText) return;

  const FAN_CHEERS = [
    'เธอสู้ๆ แฟนเป็นกำลังใจให้นะ! 🐰💖',
    'แฟนเค้าเก่งที่สุดในโลกเลย! สู้ๆ นะคะ ✨',
    'เหนื่อยมั้ยคนดี แฟนส่งกอดอุ่นๆ ให้กำลังใจนะ 🥰',
    'อ่านเสร็จแล้ว แฟนพาไปกินของอร่อยๆ นะคนเก่ง 🧋🍰',
    'คนเก่งของแฟน อย่าลืมพักสายตาและดื่มน้ำด้วยนะคั้บ 🥤',
    'แฟนอยู่ข้างๆ เสมอเลยนะ สู้เค้าคนเก่ง! 🌟',
    'แฟนใครเนี่ย ทั้งน่ารักทั้งขยันที่สุดดด 💕',
    'แฟนส่งหัวใจและพลังบวกให้รัวๆ เลยยย 💖💖',
    'เธอเก่งมากๆ แล้วนะ ภูมิใจในตัวเธอที่สุดเลย! 🐰🤍'
  ];

  let cheerIdx = 0;

  mascot.addEventListener('click', (e) => {
    cheerIdx = (cheerIdx + 1) % FAN_CHEERS.length;
    bubbleText.textContent = FAN_CHEERS[cheerIdx];
    if (char) {
      char.classList.remove('jumping');
      void char.offsetWidth;
      char.classList.add('jumping');
    }
    const rect = mascot.getBoundingClientRect();
    spawnFloatingHeart(e.clientX || (rect.left + 30), e.clientY || (rect.top + 20));
  });
}

function spawnFloatingHeart(x, y) {
  const emojis = ['💖', '🐰', '✨', '🌸', '🥰', '💕', '🤍'];
  const el = document.createElement('div');
  el.className = 'bunny-particle';
  el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
  el.style.left = `${x - 10 + (Math.random() * 24 - 12)}px`;
  el.style.top = `${y - 15}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

// ฟังก์ชันสั่งให้น้องกระต่ายกระโดดเชียร์และปล่อยหัวใจ (เมื่อทำการบ้านเสร็จหรือทำตามเป้าสำเร็จ)
function cheerBunny(customMsg) {
  const mascot = document.getElementById('bunnyMascot');
  const bubbleText = document.getElementById('bunnyBubbleText');
  const char = document.getElementById('bunnyChar');
  if (!mascot || !bubbleText) return;

  if (customMsg) {
    bubbleText.textContent = customMsg;
  }
  if (char) {
    char.classList.remove('jumping');
    void char.offsetWidth;
    char.classList.add('jumping');
  }
  const rect = mascot.getBoundingClientRect();
  spawnFloatingHeart(rect.left + rect.width / 2, rect.top + 10);
  setTimeout(() => {
    spawnFloatingHeart(rect.left + rect.width / 2 + 15, rect.top + 18);
  }, 180);
}
