/**
 * js/constants.js
 * ค่าคงที่เริ่มต้นและการตั้งค่าของระบบ Study Planner
 */

const STORAGE_KEY = 'antigravity_minimal_study_planner_v2';
const SETTINGS_KEY = 'antigravity_study_planner_settings_v1';

// ⚙️ DEFAULT SETTINGS — ตั้งค่าฟังก์ชันต่างๆ
const DEFAULT_SETTINGS = {
  cheerEnabled: true,         // ป๊อปอัพให้กำลังใจ
  darkMode: false,            // Dark Mode
  showTodayPanel: true,       // แสดงกล่องวันนี้
  showCountdown: true,        // แสดงนับถอยหลังวันสอบ
  showOverviewPanel: true,    // แสดงสรุปภาพรวม
  showNowLine: true,          // เส้นเวลาปัจจุบัน
  pomodoroEnabled: true,      // Pomodoro Timer
  pomodoroWorkMins: 25,       // นาทีโฟกัส
  pomodoroBreakMins: 5,       // นาทีพักเบรก
  showHomework: true,         // แสดงกล่องโน้ตการบ้าน & กำหนดส่ง
  bunnyEnabled: true,         // น้องกระต่ายเชียร์
  soundEnabled: true,         // เสียงกระดิ่งเตือนหมดเวลา
  customName: '',             // ชื่อผู้อ่าน (ถ้าไม่ใส่จะสุ่ม)
  weeklyGoalHours: 20,        // เป้าหมายชั่วโมงต่อสัปดาห์
};

let appSettings = { ...DEFAULT_SETTINGS };

// 📅 วันในสัปดาห์
const DAYS = [
  { key: 'mon', thName: 'วันจันทร์', tagClass: 'day-tag-mon' },
  { key: 'tue', thName: 'วันอังคาร', tagClass: 'day-tag-tue' },
  { key: 'wed', thName: 'วันพุธ', tagClass: 'day-tag-wed' },
  { key: 'thu', thName: 'วันพฤหัสบดี', tagClass: 'day-tag-thu' },
  { key: 'fri', thName: 'วันศุกร์', tagClass: 'day-tag-fri' },
  { key: 'sat', thName: 'วันเสาร์', tagClass: 'day-tag-sat' },
  { key: 'sun', thName: 'วันอาทิตย์', tagClass: 'day-tag-sun' }
];
const JS_DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

// 🎨 ธีมสีประจำวิชา
const COLORS = {
  indigo: { main: '#6366f1', soft: '#eef2ff' },
  emerald: { main: '#10b981', soft: '#ecfdf5' },
  amber: { main: '#f59e0b', soft: '#fffbeb' },
  rose: { main: '#f43f5e', soft: '#fff1f2' },
  blue: { main: '#3b82f6', soft: '#eff6ff' },
  purple: { main: '#a855f7', soft: '#faf5ff' },
  teal: { main: '#14b8a6', soft: '#f0fdfa' },
  slate: { main: '#475569', soft: '#f1f5f9' }
};
const colorOf = (c) => COLORS[c] || COLORS.slate;

const LANE_H = 74;   // ความสูงต่อแถวซ้อนในตาราง (px)
const RING_C = 263.9; // เส้นรอบวง Progress Ring (r = 42)

// 📚 ข้อมูลตัวอย่างเริ่มต้น
const DEFAULT_DATA = {
  title: 'ตารางอ่านหนังสือประจำสัปดาห์ (Study Timetable)',
  subtitle: 'อ่านอย่างมีวินัย ทบทวนสม่ำเสมอ ก้าวหน้าวันละ 1% สู่เป้าหมาย',
  startHour: 7,
  endHour: 23,
  exams: [
    { id: 'exam_1', title: 'TGAT / TPAT 67', date: '2026-12-13', subject: 'TGAT 1-3 & TPAT 3 (เน้นจับเวลาทำโจทย์)' },
    { id: 'exam_2', title: 'A-Level (คณิต 1 & ฟิสิกส์)', date: '2027-03-21', subject: 'คณิต 1 & ฟิสิกส์ (ทบทวนสูตรสำคัญ + เก็งข้อสอบ)' }
  ],
  homework: [
    {
      id: 'hw_1',
      title: 'แบบฝึกหัดแคลคูลัส บทที่ 3 ข้อ 1–15',
      subject: 'คณิตศาสตร์ (A-Level)',
      color: 'indigo',
      dueDate: '2026-11-28',
      dueTime: '23:59',
      notes: 'ส่งใน Google Classroom ก่อนเที่ยงคืน',
      completed: false,
      createdAt: '2026-11-27T10:00:00'
    },
    {
      id: 'hw_2',
      title: 'สรุปสูตรฟิสิกส์เรื่องคลื่นและเสียง 1 หน้า A4',
      subject: 'ฟิสิกส์',
      color: 'blue',
      dueDate: '2026-11-29',
      dueTime: '18:00',
      notes: 'เน้นสูตรการแทรกสอดและการเลี้ยวเบนของคลื่น',
      completed: false,
      createdAt: '2026-11-27T11:00:00'
    },
    {
      id: 'hw_3',
      title: 'ท่องคำศัพท์ภาษาอังกฤษ 50 คำ พร้อมทำแบบทดสอบ',
      subject: 'ภาษาอังกฤษ',
      color: 'amber',
      dueDate: '2026-11-27',
      dueTime: '23:59',
      notes: 'เตรียมตัวสอบ Vocab Quiz ต้นคาบ',
      completed: true,
      createdAt: '2026-11-26T09:00:00'
    }
  ],
  subjects: [
    {
      id: 'sub_1', name: 'คณิตศาสตร์ (A-Level)', color: 'indigo',
      notes: '• สูตรดิฟผลคูณ: (uv)\' = u\'v + uv\'\n• สูตรดิฟผลหาร: (u/v)\' = (u\'v - uv\') / v^2\n• อินทิเกรตอย่าลืม +C เสมอ!',
      topics: [
        { id: 'top_1', name: 'เซตและตรรกศาสตร์', completed: true },
        { id: 'top_2', name: 'ฟังก์ชันและเมทริกซ์', completed: true },
        { id: 'top_3', name: 'แคลคูลัส (ดิฟและอินทิกรัล)', completed: false },
        { id: 'top_4', name: 'สถิติและความน่าจะเป็น', completed: false },
        { id: 'top_5', name: 'ตะลุยโจทย์ข้อสอบเก่าย้อนหลัง 5 ปี', completed: false }
      ]
    },
    {
      id: 'sub_2', name: 'ฟิสิกส์', color: 'blue',
      notes: '• กฎนิวตัน: ΣF = ma\n• งานและพลังงาน: W = ΔEk = Ek2 - Ek1\n• คลื่น: v = fλ',
      topics: [
        { id: 'top_6', name: 'กลศาสตร์ & กฎการเคลื่อนที่นิวตัน', completed: true },
        { id: 'top_7', name: 'งานและพลังงาน', completed: true },
        { id: 'top_8', name: 'คลื่น แสง และเสียง', completed: false },
        { id: 'top_9', name: 'ไฟฟ้าสถิตและแม่เหล็กไฟฟ้า', completed: false },
        { id: 'top_10', name: 'ฟิสิกส์อะตอมและนิวเคลียร์', completed: false }
      ]
    },
    {
      id: 'sub_3', name: 'ชีววิทยา', color: 'emerald',
      notes: '• Mitosis ได้ 2 เซลล์ (2n), Meiosis ได้ 4 เซลล์ (n)\n• เมนเดล: กฎการแยกตัว & รวมกลุ่มอิสระ',
      topics: [
        { id: 'top_11', name: 'เซลล์และการทำงานของเซลล์', completed: true },
        { id: 'top_12', name: 'ระบบหมุนเวียนเลือดและหายใจ', completed: true },
        { id: 'top_13', name: 'พันธุศาสตร์และวิวัฒนาการ', completed: true },
        { id: 'top_14', name: 'ระบบนิเวศและความหลากหลาย', completed: false }
      ]
    },
    {
      id: 'sub_4', name: 'ภาษาอังกฤษ', color: 'amber',
      notes: '• Past Continuous (กำลังทำ) + Past Simple (แทรก)\n• Vocab: persistent, reluctant, crucial, obsolete',
      topics: [
        { id: 'top_15', name: 'Essential Grammar (Tenses & Voice)', completed: true },
        { id: 'top_16', name: 'Reading Comprehension 10 บทความ', completed: false },
        { id: 'top_17', name: 'Vocab คำศัพท์ท่องจำ 500 คำ', completed: false },
        { id: 'top_18', name: 'ฝึกทำข้อสอบจำลอง Mock Test 3 ชุด', completed: false }
      ]
    }
  ],
  sessions: [
    { id: 'ses_1', day: 'mon', subject: 'คณิตศาสตร์ (A-Level)', topic: 'แคลคูลัส (ดิฟและอินทิกรัล)', startTime: '08:30', endTime: '10:30', color: 'indigo', completed: false },
    { id: 'ses_2', day: 'mon', subject: 'ภาษาอังกฤษ', topic: 'Reading Comprehension', startTime: '13:00', endTime: '15:00', color: 'amber', completed: false },
    { id: 'ses_3', day: 'mon', subject: 'ฟิสิกส์', topic: 'คลื่น แสง และเสียง', startTime: '19:30', endTime: '21:30', color: 'blue', completed: false },

    { id: 'ses_4', day: 'tue', subject: 'ชีววิทยา', topic: 'ระบบนิเวศและความหลากหลาย', startTime: '09:00', endTime: '11:30', color: 'emerald', completed: false },
    { id: 'ses_5', day: 'tue', subject: 'คณิตศาสตร์ (A-Level)', topic: 'สถิติและความน่าจะเป็น', startTime: '14:00', endTime: '16:00', color: 'indigo', completed: false },
    { id: 'ses_6', day: 'tue', subject: 'ภาษาอังกฤษ', topic: 'Vocab คำศัพท์ 100 คำ', startTime: '20:00', endTime: '21:30', color: 'amber', completed: false },

    { id: 'ses_7', day: 'wed', subject: 'ฟิสิกส์', topic: 'ไฟฟ้าสถิตและแม่เหล็กไฟฟ้า', startTime: '08:30', endTime: '11:00', color: 'blue', completed: false },
    { id: 'ses_8', day: 'wed', subject: 'ชีววิทยา', topic: 'ทบทวนพันธุศาสตร์', startTime: '13:30', endTime: '15:30', color: 'emerald', completed: false },
    { id: 'ses_9', day: 'wed', subject: 'คณิตศาสตร์ (A-Level)', topic: 'ทำโจทย์แคลคูลัส 20 ข้อ', startTime: '19:30', endTime: '21:30', color: 'indigo', completed: false },

    { id: 'ses_10', day: 'thu', subject: 'ชีววิทยา', topic: 'ระบบหมุนเวียนเลือด', startTime: '09:00', endTime: '11:30', color: 'emerald', completed: false },
    { id: 'ses_11', day: 'thu', subject: 'ภาษาอังกฤษ', topic: 'Mock Test ชุดที่ 1', startTime: '14:00', endTime: '16:00', color: 'amber', completed: false },
    { id: 'ses_12', day: 'thu', subject: 'ฟิสิกส์', topic: 'โจทย์กลศาสตร์เข้มข้น', startTime: '19:30', endTime: '21:30', color: 'blue', completed: false },

    { id: 'ses_13', day: 'fri', subject: 'คณิตศาสตร์ (A-Level)', topic: 'ตะลุยโจทย์ข้อสอบเก่า', startTime: '08:30', endTime: '11:00', color: 'indigo', completed: false },
    { id: 'ses_14', day: 'fri', subject: 'ฟิสิกส์', topic: 'ฟิสิกส์อะตอม', startTime: '13:30', endTime: '15:30', color: 'blue', completed: false },
    { id: 'ses_15', day: 'fri', subject: 'ภาษาอังกฤษ', topic: 'สรุปคำศัพท์สัปดาห์นี้', startTime: '19:30', endTime: '21:00', color: 'amber', completed: false },

    { id: 'ses_16', day: 'sat', subject: '🔥 สอบจำลอง Mock Exam', topic: 'จับเวลาจริง 3 ชั่วโมงเต็ม', startTime: '08:30', endTime: '11:30', color: 'rose', completed: false },
    { id: 'ses_17', day: 'sat', subject: 'เฉลย & แก้ไขข้อผิดพลาด', topic: 'จดบันทึกวิธีคิดใหม่', startTime: '14:00', endTime: '16:30', color: 'slate', completed: false },

    { id: 'ses_18', day: 'sun', subject: 'สรุป Mind Map รวมทุกวิชา', topic: 'ทบทวนภาพรวม 1 หน้าสรุป', startTime: '09:00', endTime: '11:30', color: 'teal', completed: false },
    { id: 'ses_19', day: 'sun', subject: 'วางแผนอ่านสัปดาห์ถัดไป', topic: 'เช็คลิสต์ & เติมพลัง', startTime: '14:00', endTime: '15:30', color: 'slate', completed: false }
  ]
};

let state = JSON.parse(JSON.stringify(DEFAULT_DATA));
