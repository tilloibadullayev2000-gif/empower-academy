const express = require('express');
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const path = require('path');
const fs = require('fs');
const botModule = require('./bot');
const {
  startEmpowerBot,
  notifyAttendanceChange,
  notifyBalanceChange,
  notifySkillsUpdated,
  notifyHomeworkGraded
} = botModule;

const app = express();
const PORT = process.env.PORT || 5000;
const JWT_SECRET = process.env.JWT_SECRET || 'empower_academy_secret_key_2026';
const CLOSE_MONTH_DELETE_PASSWORD = process.env.CLOSE_MONTH_DELETE_PASSWORD || '972400660';

app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

const FRONTEND_DIR = __dirname;
const UPLOADS_DIR = path.join(__dirname, 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

// 1x1 shaffof PNG (zaxira rasm)
const TRANSPARENT_PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64'
);

function sendFallbackAvatar(res) {
  const candidates = [
    path.join(FRONTEND_DIR, 'default-avatar.png'),
    path.join(FRONTEND_DIR, 'default-avatar.jpg'),
    path.join(FRONTEND_DIR, 'avatar.png'),
    path.join(FRONTEND_DIR, 'logo.png'),
    path.join(FRONTEND_DIR, 'logo.jpg')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return res.sendFile(candidate);
    }
  }
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=300');
  return res.status(200).send(TRANSPARENT_PNG);
}

app.use('/uploads', (req, res) => {
  const safeRel = path.normalize(req.path).replace(/^(\.\.[/\\])+/, '');
  const fullPath = path.join(UPLOADS_DIR, safeRel);
  if (!fullPath.startsWith(UPLOADS_DIR)) {
    return sendFallbackAvatar(res);
  }
  if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
    return res.sendFile(fullPath);
  }
  return sendFallbackAvatar(res);
});

if (!process.env.DATABASE_URL) {
  console.warn('DIQQAT: DATABASE_URL topilmadi! Render Environment bo‘limiga asosiy Neon PostgreSQL URL qo‘shing.');
}

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
    ? { rejectUnauthorized: false }
    : false
});

// Ikkinchi baza: rasmlar, fayllar, chat va tezkor kesh/auto-refresh yuklamasi uchun
const hasSeparateMediaDb = Boolean(
  process.env.MEDIA_DATABASE_URL &&
  String(process.env.MEDIA_DATABASE_URL).trim() !== String(process.env.DATABASE_URL || '').trim()
);

const mediaPool = hasSeparateMediaDb
  ? new Pool({
      connectionString: process.env.MEDIA_DATABASE_URL,
      ssl: !process.env.MEDIA_DATABASE_URL.includes('localhost')
        ? { rejectUnauthorized: false }
        : false
    })
  : pool;

if (!hasSeparateMediaDb) {
  console.warn('ESLATMA: MEDIA_DATABASE_URL topilmadi yoki asosiy baza bilan bir xil. Rasmlar asosiy bazaga yoziladi.');
} else {
  console.log('MEDIA_DATABASE_URL ulandi: rasmlar va media fayllar alohida bazada saqlanadi.');
}

// ==========================================
// AUTO-REFRESH (Auto: 20s) UCHUN TEZKOR KESH TIZIMI
// Har 20 soniyada brauzer so'rov yuborganda asosiy Neon bazasini uyg'otmaslik uchun
// ==========================================
const autoRefreshCache = new Map();
const CACHE_TTL_MS = 22 * 1000; // 22 soniya (Auto: 20s uchun optimal)

function getCachedData(key) {
  const entry = autoRefreshCache.get(key);
  if (!entry) return null;
  if (Date.now() - entry.ts > CACHE_TTL_MS) {
    autoRefreshCache.delete(key);
    return null;
  }
  return entry.data;
}

function setCachedData(key, data) {
  autoRefreshCache.set(key, { ts: Date.now(), data });
  if (autoRefreshCache.size > 300) {
    const firstKey = autoRefreshCache.keys().next().value;
    if (firstKey) autoRefreshCache.delete(firstKey);
  }
}

function invalidateAutoCache(prefix = '') {
  if (!prefix) {
    autoRefreshCache.clear();
    return;
  }
  for (const key of autoRefreshCache.keys()) {
    if (key.startsWith(prefix)) {
      autoRefreshCache.delete(key);
    }
  }
}

// Mutatsiya (POST/PUT/DELETE) bo'lganda keshni avtomatik tozalash
app.use('/api', (req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD' && req.method !== 'OPTIONS') {
    res.on('finish', () => {
      if (res.statusCode >= 200 && res.statusCode < 400) {
        invalidateAutoCache();
      }
    });
  }
  next();
});

// ==========================================
// IKkinchi BAZADAN MEDIA (RASM/FAYL) UZATISH ENDPOINTI
// ==========================================
const mediaMemoryCache = new Map();

app.get('/media/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id) || id <= 0) {
      return sendFallbackAvatar(res);
    }

    let item = mediaMemoryCache.get(id);
    if (!item) {
      const row = await mediaDbGet(
        `SELECT mime_type, file_name, base64_data FROM media_files WHERE id = ?`,
        [id]
      );
      if (!row || !row.base64_data) {
        return sendFallbackAvatar(res);
      }
      const buf = Buffer.from(row.base64_data, 'base64');
      item = {
        mimeType: row.mime_type || 'image/jpeg',
        fileName: row.file_name || `file_${id}`,
        buffer: buf
      };
      if (buf.length <= 3 * 1024 * 1024) {
        mediaMemoryCache.set(id, item);
        if (mediaMemoryCache.size > 120) {
          const oldest = mediaMemoryCache.keys().next().value;
          if (oldest) mediaMemoryCache.delete(oldest);
        }
      }
    }

    res.setHeader('Content-Type', item.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    return res.status(200).send(item.buffer);
  } catch (err) {
    console.error('/media/:id xatosi:', err.message);
    return sendFallbackAvatar(res);
  }
});

app.use(express.static(FRONTEND_DIR));

app.get('/mobile', (req, res) => {
  res.sendFile(path.join(FRONTEND_DIR, 'mobile.html'));
});

const ACADEMY_LEVELS = [
  { id: 1, level: 'Starter', groupCodes: ['1001'], defaultGroup: '1001' },
  { id: 2, level: 'Beginner', groupCodes: ['1002'], defaultGroup: '1002' },
  { id: 3, level: 'Elementary (A1)', groupCodes: ['2001'], defaultGroup: '2001' },
  { id: 4, level: 'Pre-Intermediate', groupCodes: ['4001'], defaultGroup: '4001' },
  { id: 5, level: 'Intermediate (A2)', groupCodes: ['2002'], defaultGroup: '2002' },
  { id: 6, level: 'CEFR', groupCodes: ['7001'], defaultGroup: '7001' },
  { id: 7, level: 'Prime', groupCodes: ['1001', '1002'], defaultGroup: '1001, 1002' }
];

const DEFAULT_LEVEL = 'Starter';
const DEFAULT_GROUP_CODE = '1001';

const DAILY_KPI_TASKS = [
  { key: 'group_progress', title: "Guruh o'zlashtirish ko'rsatkichi", points: 15 },
  { key: 'student_activity', title: "O'quvchilar faolligi", points: 10 },
  { key: 'lesson_plan', title: 'Dars rejasining bajarilishi', points: 15 },
  { key: 'student_motivation', title: "O'quvchilarni rag'batlantirish", points: 15 },
  { key: 'contests', title: 'Tanlov va bellashuvlar', points: 10 },
  { key: 'top10_work', title: "TOP-10 o'quvchilar bilan ishlash", points: 10 },
  { key: 'attendance_control', title: 'Guruh davomati nazorati', points: 10 },
  { key: 'mock_skill_eval', title: 'MOCK TEST / Skill baholash', points: 15 }
];

const chatSseClients = new Set();

function broadcastChatEvent(payload) {
  const line = `data: ${JSON.stringify(payload)}\n\n`;
  for (const clientRes of chatSseClients) {
    try {
      clientRes.write(line);
    } catch (_) {
      chatSseClients.delete(clientRes);
    }
  }
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function todayKeyTashkent() {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  return d.toISOString().slice(0, 10);
}

function normalizeUzsAmount(val, allowNegative = false) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  if (num === 0) return 0;
  if (!allowNegative && num < 0) return 0;
  if (Math.abs(num) > 0 && Math.abs(num) < 1000) {
    return Math.round(num * 1000);
  }
  return Math.round(num);
}

function normalizeLevel(val) {
  if (!val) return DEFAULT_LEVEL;
  const raw = String(val).trim();
  if (raw.toUpperCase() === 'ALL') return 'ALL';

  const matched = ACADEMY_LEVELS.find(
    (item) => item.level.toLowerCase() === raw.toLowerCase()
  );
  if (matched) return matched.level;

  const upper = raw.toUpperCase();
  if (upper === 'STARTER') return 'Starter';
  if (upper === 'BEGINNER') return 'Beginner';
  if (upper === 'A1' || upper === 'ELEMENTARY' || upper === 'ELEMENTARY (A1)') return 'Elementary (A1)';
  if (upper === 'PRE-INTERMEDIATE' || upper === 'PRE INTERMEDIATE') return 'Pre-Intermediate';
  if (upper === 'A2' || upper === 'INTERMEDIATE' || upper === 'INTERMEDIATE (A2)') return 'Intermediate (A2)';
  if (upper === 'CEFR' || upper === 'B1' || upper === 'B2' || upper === 'C1' || upper === 'C2') return 'CEFR';
  if (upper === 'PRIME') return 'Prime';

  return raw;
}

function normalizeGroupCode(val, levelName = '') {
  const cleaned = String(val || '').trim();
  if (cleaned) {
    const parts = cleaned
      .split(',')
      .map((p) => p.trim())
      .filter(Boolean);
    if (parts.length > 0) return parts.join(', ');
  }
  const normalizedLvl = normalizeLevel(levelName);
  const found = ACADEMY_LEVELS.find(
    (item) => item.level.toLowerCase() === normalizedLvl.toLowerCase()
  );
  return found ? found.defaultGroup : DEFAULT_GROUP_CODE;
}

function parseGroupCodesList(groupStr) {
  return String(groupStr || '')
    .split(',')
    .map((g) => g.trim().toLowerCase())
    .filter(Boolean);
}

const SKILL_KEYS = ['grammar', 'listening', 'reading', 'vocabulary', 'writing', 'speaking'];
const SKILL_LABELS = {
  grammar: 'Grammar',
  listening: 'Listening',
  reading: 'Reading',
  vocabulary: 'Vocabulary',
  writing: 'Writing',
  speaking: 'Speaking'
};

function formatPgSql(sql) {
  let idx = 0;
  return sql.replace(/\?/g, () => `$${++idx}`);
}

function nowFormatted() {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

async function dbRun(sql, params = [], client = pool) {
  const pgSql = formatPgSql(sql);
  const res = await client.query(pgSql, params);
  return {
    lastID: res.rows && res.rows[0] && res.rows[0].id !== undefined ? res.rows[0].id : null,
    rowCount: res.rowCount || 0,
    rows: res.rows || []
  };
}

async function dbGet(sql, params = [], client = pool) {
  const pgSql = formatPgSql(sql);
  const res = await client.query(pgSql, params);
  return res.rows[0] || null;
}

async function dbAll(sql, params = [], client = pool) {
  const pgSql = formatPgSql(sql);
  const res = await client.query(pgSql, params);
  return res.rows || [];
}

// Media (ikkinchi) baza uchun yordamchi funksiyalar
async function mediaDbRun(sql, params = []) {
  return dbRun(sql, params, mediaPool);
}

async function mediaDbGet(sql, params = []) {
  return dbGet(sql, params, mediaPool);
}

async function mediaDbAll(sql, params = []) {
  return dbAll(sql, params, mediaPool);
}

async function ensureMediaTables() {
  await mediaDbRun(`
    CREATE TABLE IF NOT EXISTS media_files (
      id SERIAL PRIMARY KEY,
      category TEXT DEFAULT 'general',
      mime_type TEXT NOT NULL DEFAULT 'image/jpeg',
      file_name TEXT,
      base64_data TEXT NOT NULL,
      created_at TEXT
    )
  `);
}

// Rasmlar va fayllarni ikkinchi bazaga (MEDIA_DATABASE_URL) saqlaydi va asosiy bazaga qisqa /media/:id qaytaradi
async function saveBase64File(base64Str, prefix = 'file', originalName = '') {
  if (!base64Str || typeof base64Str !== 'string') return null;
  const trimmed = base64Str.trim();
  if (!trimmed) return null;

  // Allaqachon tashqi URL yoki /media/:id bo'lsa o'zini qaytaramiz
  if (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('/media/')
  ) {
    return trimmed;
  }

  let outMime = 'image/jpeg';
  let pureBase64 = trimmed;

  const dataUrlMatch = trimmed.match(/^data:([^;]+);base64,(.+)$/s);
  if (dataUrlMatch) {
    outMime = dataUrlMatch[1].trim() || 'image/jpeg';
    pureBase64 = dataUrlMatch[2].trim();
  } else {
    const ext = path.extname(originalName || '').replace('.', '').toLowerCase() || 'jpg';
    const mimeMap = {
      jpg: 'image/jpeg',
      jpeg: 'image/jpeg',
      png: 'image/png',
      webp: 'image/webp',
      gif: 'image/gif',
      pdf: 'application/pdf',
      mp3: 'audio/mpeg',
      mp4: 'video/mp4'
    };
    outMime = mimeMap[ext] || 'image/jpeg';
  }

  if (!pureBase64) return null;

  try {
    await ensureMediaTables();
    const inserted = await mediaDbRun(
      `INSERT INTO media_files (category, mime_type, file_name, base64_data, created_at)
       VALUES (?, ?, ?, ?, ?) RETURNING id`,
      [prefix, outMime, (originalName || '').trim(), pureBase64, nowFormatted()]
    );
    if (inserted.lastID) {
      return `/media/${inserted.lastID}`;
    }
  } catch (err) {
    console.error('Media bazaga saqlashda xato (zaxira usul ishlatildi):', err.message);
  }

  return `data:${outMime};base64,${pureBase64}`;
}

// Asosiy bazada oldindan qolib ketgan base64 rasmlarni ikkinchi bazaga avtomatik ko'chirish
async function migrateExistingBase64ToMediaDb() {
  if (!hasSeparateMediaDb) return;
  try {
    await ensureMediaTables();

    const usersWithBase64 = await dbAll(
      `SELECT id, photo_url FROM users WHERE photo_url LIKE 'data:%' LIMIT 100`
    );
    for (const u of usersWithBase64) {
      const newUrl = await saveBase64File(u.photo_url, 'migrated_user', `user_${u.id}.jpg`);
      if (newUrl && newUrl.startsWith('/media/')) {
        await dbRun(`UPDATE users SET photo_url = ? WHERE id = ?`, [newUrl, u.id]);
      }
    }

    const lessonsWithBase64 = await dbAll(
      `SELECT id, file_url, file_name FROM lessons WHERE file_url LIKE 'data:%' LIMIT 50`
    );
    for (const l of lessonsWithBase64) {
      const newUrl = await saveBase64File(l.file_url, 'migrated_lesson', l.file_name || `lesson_${l.id}`);
      if (newUrl && newUrl.startsWith('/media/')) {
        await dbRun(`UPDATE lessons SET file_url = ? WHERE id = ?`, [newUrl, l.id]);
      }
    }

    if (usersWithBase64.length > 0 || lessonsWithBase64.length > 0) {
      console.log(
        `Migratsiya: ${usersWithBase64.length} ta profil rasmi va ${lessonsWithBase64.length} ta fayl media bazaga ko'chirildi.`
      );
    }
  } catch (err) {
    console.error('Base64 migratsiya xatosi:', err.message);
  }
}

function calcSkillsAvg(user) {
  const skills = SKILL_KEYS.map((k) => Number(user[k]) || 0);
  return Math.round(skills.reduce((a, b) => a + b, 0) / skills.length);
}

function calcStudentOverallScore(user, gradedSubmissions = []) {
  const skillsAvg = calcSkillsAvg(user);
  const validGrades = (gradedSubmissions || [])
    .map((s) => Number(s.grade))
    .filter((g) => Number.isFinite(g));

  if (validGrades.length === 0) {
    return {
      overallScore: skillsAvg,
      skillsAvg,
      homeworkAvg: null,
      gradedHomeworkCount: 0
    };
  }

  const homeworkAvg = Math.round(
    validGrades.reduce((acc, g) => acc + g, 0) / validGrades.length
  );
  const overallScore = Math.round(skillsAvg * 0.5 + homeworkAvg * 0.5);

  return {
    overallScore,
    skillsAvg,
    homeworkAvg,
    gradedHomeworkCount: validGrades.length
  };
}

async function getGradedSubmissionsByStudentMap(client = pool) {
  const rows = await dbAll(
    `SELECT student_id, grade FROM assignment_submissions WHERE grade IS NOT NULL`,
    [],
    client
  );
  const map = new Map();
  for (const r of rows) {
    const num = Number(r.grade);
    if (!Number.isFinite(num)) continue;
    if (!map.has(r.student_id)) map.set(r.student_id, []);
    map.get(r.student_id).push({ grade: num });
  }
  return map;
}

function clampScore(val) {
  const num = Number(val);
  if (!Number.isFinite(num)) return 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

let userColumnsEnsured = false;
async function ensureUserExtraColumns() {
  if (userColumnsEnsured) return;
  await dbRun(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT`).catch(() => {});
  await dbRun(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_locked BOOLEAN DEFAULT FALSE`).catch(() => {});
  await dbRun(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT`).catch(() => {});
  await dbRun(`ALTER TABLE users ADD COLUMN IF NOT EXISTS parent_chat_id TEXT`).catch(() => {});
  await dbRun(`ALTER TABLE users ADD COLUMN IF NOT EXISTS fcm_token TEXT`).catch(() => {});
  userColumnsEnsured = true;
}

async function migrateSmallUzsAmounts() {
  await dbRun(
    `UPDATE users SET balance = balance * 1000
     WHERE role = 'student' AND balance != 0 AND ABS(balance) < 1000`
  ).catch(() => {});
  await dbRun(
    `UPDATE users SET monthly_fee = monthly_fee * 1000
     WHERE role = 'student' AND monthly_fee > 0 AND monthly_fee < 1000`
  ).catch(() => {});
  await dbRun(
    `UPDATE transactions SET amount = amount * 1000
     WHERE amount > 0 AND amount < 1000`
  ).catch(() => {});
}

// Umumiy chat va Auto-refresh chat holati ikkinchi bazada (mediaPool) saqlanadi
let chatTableEnsured = false;
async function ensureChatTable() {
  if (chatTableEnsured) return;
  await mediaDbRun(`
    CREATE TABLE IF NOT EXISTS general_chat_messages (
      id SERIAL PRIMARY KEY,
      sender_id INTEGER,
      sender_name TEXT NOT NULL,
      sender_role TEXT NOT NULL DEFAULT 'student',
      photo_url TEXT,
      message TEXT NOT NULL,
      created_at TEXT NOT NULL
    )
  `);

  await mediaDbRun(`
    CREATE TABLE IF NOT EXISTS general_chat_state (
      id INTEGER PRIMARY KEY,
      clear_seq INTEGER NOT NULL DEFAULT 0,
      cleared_at TEXT,
      cleared_by TEXT
    )
  `);

  await mediaDbRun(`
    INSERT INTO general_chat_state (id, clear_seq, cleared_at, cleared_by)
    VALUES (1, 0, NULL, NULL)
    ON CONFLICT (id) DO NOTHING
  `);
  chatTableEnsured = true;
}

async function getChatState() {
  await ensureChatTable();
  const st = await mediaDbGet(`SELECT clear_seq, cleared_at, cleared_by FROM general_chat_state WHERE id = 1`);
  return {
    clear_seq: Number(st?.clear_seq || 0),
    cleared_at: st?.cleared_at || null,
    cleared_by: st?.cleared_by || null
  };
}

async function forwardChatSmsToTelegram(msg) {
  const roleLabel =
    msg.sender_role === 'admin'
      ? 'ADMIN'
      : msg.sender_role === 'teacher'
        ? 'USTOZ'
        : "O'QUVCHI";

  const plainText =
    `💬 Empower Academy — Yangi SMS\n` +
    `👤 ${msg.sender_name} (${roleLabel})\n` +
    `✉️ ${msg.message}\n` +
    `🕒 ${msg.created_at}`;

  const htmlText =
    `💬 <b>Empower Academy — Yangi SMS</b>\n` +
    `👤 <b>${escapeHtml(msg.sender_name)}</b> (${escapeHtml(roleLabel)})\n` +
    `✉️ ${escapeHtml(msg.message)}\n` +
    `🕒 <code>${escapeHtml(msg.created_at)}</code>`;

  if (typeof botModule.notifyChatMessage === 'function') {
    await botModule.notifyChatMessage(dbAll, msg, plainText, htmlText).catch(() => {});
  }

  const botToken = process.env.TELEGRAM_BOT_TOKEN || botModule.TELEGRAM_BOT_TOKEN || '';
  if (!botToken || typeof fetch !== 'function') return;

  const targetChats = new Set();
  const envChatId = process.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID || botModule.TELEGRAM_CHAT_ID || '';
  if (String(envChatId).trim()) {
    targetChats.add(String(envChatId).trim());
  }

  try {
    const dbChatRows = await dbAll(
      `SELECT DISTINCT parent_chat_id FROM users WHERE parent_chat_id IS NOT NULL AND TRIM(parent_chat_id) <> ''`
    );
    for (const r of dbChatRows) {
      if (r.parent_chat_id) targetChats.add(String(r.parent_chat_id).trim());
    }
  } catch (_) {}

  for (const chatId of targetChats) {
    try {
      await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: chatId,
          text: htmlText,
          parse_mode: 'HTML'
        })
      });
    } catch (err) {
      console.error('Telegram SMS yuborishda xato:', err.message);
    }
  }
}

async function forwardChatSmsToApk(msg) {
  if (typeof fetch !== 'function') return;

  const payload = {
    event: 'new_sms',
    app: 'Empower Academy',
    title: `SMS: ${msg.sender_name}`,
    body: msg.message,
    message: msg
  };

  const apkWebhook = process.env.APK_PUSH_WEBHOOK_URL || process.env.MOBILE_PUSH_WEBHOOK_URL || '';
  if (apkWebhook) {
    try {
      await fetch(apkWebhook, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
    } catch (err) {
      console.error('APK webhook yuborishda xato:', err.message);
    }
  }

  const fcmKey = process.env.FCM_SERVER_KEY || '';
  if (fcmKey) {
    try {
      const tokenRows = await dbAll(
        `SELECT DISTINCT fcm_token FROM users WHERE fcm_token IS NOT NULL AND TRIM(fcm_token) <> ''`
      );
      const tokens = tokenRows.map((r) => String(r.fcm_token).trim()).filter(Boolean);
      if (tokens.length > 0) {
        await fetch('https://fcm.googleapis.com/fcm/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `key=${fcmKey}`
          },
          body: JSON.stringify({
            registration_ids: tokens,
            notification: {
              title: `SMS • ${msg.sender_name}`,
              body: msg.message,
              sound: 'default'
            },
            data: {
              type: 'chat_sms',
              id: String(msg.id || ''),
              sender_name: String(msg.sender_name || ''),
              sender_role: String(msg.sender_role || ''),
              message: String(msg.message || ''),
              created_at: String(msg.created_at || '')
            }
          })
        });
      }
    } catch (err) {
      console.error('FCM push yuborishda xato:', err.message);
    }
  }
}

async function initDb() {
  if (!process.env.DATABASE_URL) return;

  await ensureMediaTables();

  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      full_name TEXT NOT NULL,
      username TEXT UNIQUE NOT NULL,
      password TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student',
      level TEXT DEFAULT 'Starter',
      group_name TEXT DEFAULT '1001',
      phone TEXT,
      photo_url TEXT,
      photo_locked BOOLEAN DEFAULT FALSE,
      parent_chat_id TEXT,
      fcm_token TEXT,
      balance DOUBLE PRECISION DEFAULT 0,
      monthly_fee DOUBLE PRECISION DEFAULT 500000,
      grammar INTEGER DEFAULT 0,
      listening INTEGER DEFAULT 0,
      reading INTEGER DEFAULT 0,
      vocabulary INTEGER DEFAULT 0,
      writing INTEGER DEFAULT 0,
      speaking INTEGER DEFAULT 0,
      created_at TEXT
    )
  `);

  await ensureUserExtraColumns();
  await migrateSmallUzsAmounts();

  await dbRun(`
    CREATE TABLE IF NOT EXISTS skill_evaluations (
      id SERIAL PRIMARY KEY,
      student_id INTEGER NOT NULL,
      grammar INTEGER DEFAULT 0,
      listening INTEGER DEFAULT 0,
      reading INTEGER DEFAULT 0,
      vocabulary INTEGER DEFAULT 0,
      writing INTEGER DEFAULT 0,
      speaking INTEGER DEFAULT 0,
      created_by TEXT,
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      student_id INTEGER NOT NULL,
      amount DOUBLE PRECISION NOT NULL,
      type TEXT NOT NULL,
      description TEXT,
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      student_id INTEGER NOT NULL,
      lesson_date TEXT NOT NULL,
      status TEXT NOT NULL
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS lessons (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      level TEXT DEFAULT 'ALL',
      material_url TEXT,
      file_url TEXT,
      file_name TEXT,
      description TEXT,
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS assignments (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      description TEXT,
      level TEXT DEFAULT 'ALL',
      due_date TEXT,
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS assignment_submissions (
      id SERIAL PRIMARY KEY,
      assignment_id INTEGER NOT NULL,
      student_id INTEGER NOT NULL,
      answer_text TEXT,
      answer_url TEXT,
      grade INTEGER,
      teacher_feedback TEXT,
      submitted_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS announcements (
      id SERIAL PRIMARY KEY,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      target_level TEXT DEFAULT 'ALL',
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS schedules (
      id SERIAL PRIMARY KEY,
      group_name TEXT NOT NULL,
      level TEXT NOT NULL,
      day_of_week TEXT NOT NULL,
      lesson_time TEXT NOT NULL,
      room_or_teacher TEXT NOT NULL
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS teacher_schedules (
      id SERIAL PRIMARY KEY,
      teacher_id INTEGER NOT NULL,
      teacher_name TEXT,
      group_name TEXT NOT NULL,
      level TEXT DEFAULT 'Starter',
      days_of_week TEXT NOT NULL,
      lesson_time TEXT NOT NULL,
      room_name TEXT DEFAULT '',
      note TEXT DEFAULT '',
      created_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS teacher_kpi_daily (
      id SERIAL PRIMARY KEY,
      teacher_id INTEGER NOT NULL,
      day_key TEXT NOT NULL,
      completed_keys TEXT NOT NULL DEFAULT '[]',
      points_earned INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT,
      UNIQUE(teacher_id, day_key)
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS monthly_closings (
      id SERIAL PRIMARY KEY,
      month_key TEXT NOT NULL,
      student_id INTEGER NOT NULL,
      full_name TEXT,
      level TEXT,
      group_name TEXT,
      avg_score DOUBLE PRECISION DEFAULT 0,
      skills_json TEXT,
      attendance_percent DOUBLE PRECISION DEFAULT 0,
      present_count INTEGER DEFAULT 0,
      total_count INTEGER DEFAULT 0,
      monthly_fee DOUBLE PRECISION DEFAULT 0,
      balance_before DOUBLE PRECISION DEFAULT 0,
      balance_after DOUBLE PRECISION DEFAULT 0,
      closed_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS history_clear_logs (
      id SERIAL PRIMARY KEY,
      section_key TEXT NOT NULL,
      cleared_by TEXT NOT NULL,
      cleared_at TEXT
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS sms_logs (
      id SERIAL PRIMARY KEY,
      target_type TEXT NOT NULL,
      target_label TEXT,
      channels TEXT,
      message TEXT NOT NULL,
      sent_by TEXT,
      created_at TEXT
    )
  `);

  await ensureChatTable();

  const adminExists = await dbGet(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
  if (!adminExists) {
    const hash = bcrypt.hashSync('admin123', 10);
    await dbRun(
      `INSERT INTO users (full_name, username, password, role, created_at) VALUES (?, ?, ?, 'admin', ?)`,
      ['Super Admin', 'admin', hash, nowFormatted()]
    );
  }

  // Eski base64 rasmlarni asosiy bazadan media bazaga ko'chirish
  await migrateExistingBase64ToMediaDb();
}

async function recalculateStudentSkillsFromEvaluations(studentId) {
  const allEvals = await dbAll(
    `SELECT grammar, listening, reading, vocabulary, writing, speaking FROM skill_evaluations WHERE student_id = ?`,
    [studentId]
  );

  const averages = {};
  for (const key of SKILL_KEYS) {
    const sum = allEvals.reduce((acc, row) => acc + (Number(row[key]) || 0), 0);
    averages[key] = allEvals.length > 0 ? Math.round(sum / allEvals.length) : 0;
  }

  await dbRun(
    `UPDATE users SET grammar=?, listening=?, reading=?, vocabulary=?, writing=?, speaking=?
     WHERE id=? AND role='student'`,
    [
      averages.grammar,
      averages.listening,
      averages.reading,
      averages.vocabulary,
      averages.writing,
      averages.speaking,
      studentId
    ]
  );

  return averages;
}

async function recordAndRecalculateSkills(studentId, body, actorName = 'system') {
  const existing = await dbGet(
    `SELECT id, grammar, listening, reading, vocabulary, writing, speaking FROM users WHERE id = ? AND role = 'student'`,
    [studentId]
  );
  if (!existing) {
    throw new Error('O‘quvchi topilmadi!');
  }

  const historyRows = await dbAll(
    `SELECT grammar, listening, reading, vocabulary, writing, speaking FROM skill_evaluations WHERE student_id = ?`,
    [studentId]
  );

  const hasAnyNonZero = SKILL_KEYS.some((k) => Number(existing[k]) > 0);
  if (historyRows.length === 0 && hasAnyNonZero) {
    await dbRun(
      `INSERT INTO skill_evaluations (student_id, grammar, listening, reading, vocabulary, writing, speaking, created_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        studentId,
        clampScore(existing.grammar),
        clampScore(existing.listening),
        clampScore(existing.reading),
        clampScore(existing.vocabulary),
        clampScore(existing.writing),
        clampScore(existing.speaking),
        'initial',
        nowFormatted()
      ]
    );
  }

  const newEntry = {
    grammar: clampScore(body.grammar),
    listening: clampScore(body.listening),
    reading: clampScore(body.reading),
    vocabulary: clampScore(body.vocabulary),
    writing: clampScore(body.writing),
    speaking: clampScore(body.speaking)
  };

  await dbRun(
    `INSERT INTO skill_evaluations (student_id, grammar, listening, reading, vocabulary, writing, speaking, created_by, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      studentId,
      newEntry.grammar,
      newEntry.listening,
      newEntry.reading,
      newEntry.vocabulary,
      newEntry.writing,
      newEntry.speaking,
      actorName,
      nowFormatted()
    ]
  );

  return await recalculateStudentSkillsFromEvaluations(studentId);
}

async function buildStudentMonthDetail(student, monthKey, gradedSubmissionsForScore, chargeFee, client = pool) {
  const attRows = await dbAll(
    `SELECT lesson_date, status FROM attendance
     WHERE student_id = ? AND SUBSTRING(lesson_date, 1, 7) = ?
     ORDER BY lesson_date ASC`,
    [student.id, monthKey],
    client
  );

  const totalClasses = attRows.length;
  const presentCount = attRows.filter((r) =>
    ['present', 'keldi', 'bor', '1', 'true'].includes(String(r.status || '').trim().toLowerCase())
  ).length;
  const absentCount = attRows.filter((r) =>
    ['absent', 'kelmadi', 'yoq'].includes(String(r.status || '').trim().toLowerCase())
  ).length;
  const excusedCount = attRows.filter((r) =>
    ['excused', 'sababli'].includes(String(r.status || '').trim().toLowerCase())
  ).length;
  const attendancePercent = totalClasses > 0 ? Math.round((presentCount / totalClasses) * 100) : 0;

  const hwRows = await dbAll(
    `SELECT sub.id, sub.grade, sub.teacher_feedback, sub.submitted_at, a.title
     FROM assignment_submissions sub
     LEFT JOIN assignments a ON a.id = sub.assignment_id
     WHERE sub.student_id = ?
     ORDER BY sub.id DESC`,
    [student.id],
    client
  );

  const gradedHw = hwRows.filter(
    (h) => h.grade !== null && h.grade !== undefined && String(h.grade).trim() !== ''
  );
  const homeworkAvg = gradedHw.length > 0
    ? Math.round(gradedHw.reduce((acc, h) => acc + Number(h.grade), 0) / gradedHw.length)
    : null;

  const scoreInfo = calcStudentOverallScore(student, gradedSubmissionsForScore || []);
  const monthlyFee = normalizeUzsAmount(student.monthly_fee, false);
  const balanceBefore = Number(student.balance) || 0;
  const appliedFee = chargeFee ? monthlyFee : 0;
  const balanceAfter = balanceBefore - appliedFee;

  return {
    student_id: student.id,
    full_name: student.full_name || 'Student',
    level: normalizeLevel(student.level),
    group_name: normalizeGroupCode(student.group_name, student.level),
    avg_score: scoreInfo.overallScore,
    skills_avg: scoreInfo.skillsAvg,
    homework_avg: homeworkAvg,
    homework_total_count: hwRows.length,
    homework_graded_count: gradedHw.length,
    homework_items: gradedHw.map((h) => ({
      title: h.title || 'Uyga vazifa',
      grade: Number(h.grade),
      feedback: h.teacher_feedback || '',
      submitted_at: h.submitted_at || ''
    })),
    attendance_percent: attendancePercent,
    present_count: presentCount,
    absent_count: absentCount,
    excused_count: excusedCount,
    total_count: totalClasses,
    monthly_fee: appliedFee,
    balance_before: balanceBefore,
    balance_after: balanceAfter,
    debt_amount: balanceAfter < 0 ? Math.abs(balanceAfter) : 0
  };
}

function parseClosingRow(row) {
  let meta = {};
  try {
    meta = row.skills_json ? JSON.parse(row.skills_json) : {};
  } catch (_) {
    meta = {};
  }
  const balanceAfter = Number(row.balance_after) || 0;
  const normLevel = normalizeLevel(row.level);
  return {
    id: row.id,
    month_key: row.month_key,
    student_id: row.student_id,
    full_name: row.full_name || 'Student',
    level: normLevel,
    group_name: normalizeGroupCode(row.group_name, normLevel),
    avg_score: Number(row.avg_score) || 0,
    skills_avg: meta.skills_avg ?? 0,
    homework_avg: meta.homework_avg ?? null,
    homework_total_count: meta.homework_total_count ?? 0,
    homework_graded_count: meta.homework_graded_count ?? 0,
    homework_items: Array.isArray(meta.homework_items) ? meta.homework_items : [],
    attendance_percent: Number(row.attendance_percent) || 0,
    present_count: Number(row.present_count) || 0,
    absent_count: Number(meta.absent_count) || 0,
    excused_count: Number(meta.excused_count) || 0,
    total_count: Number(row.total_count) || 0,
    monthly_fee: Number(row.monthly_fee) || 0,
    balance_before: Number(row.balance_before) || 0,
    balance_after: balanceAfter,
    debt_amount: balanceAfter < 0 ? Math.abs(balanceAfter) : 0,
    closed_at: row.closed_at
  };
}

function authMiddleware(req, res, next) {
  const auth = req.headers.authorization || '';
  const token = auth.startsWith('Bearer ') ? auth.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Token yo‘q' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch (e) {
    return res.status(401).json({ error: 'Token yaroqsiz' });
  }
}

function adminOnly(req, res, next) {
  if (req.user.role !== 'admin') {
    return res.status(403).json({ error: 'Faqat admin uchun!' });
  }
  next();
}

function teacherOrAdmin(req, res, next) {
  if (req.user.role !== 'admin' && req.user.role !== 'teacher') {
    return res.status(403).json({ error: 'Ruxsat yo‘q!' });
  }
  next();
}

async function verifyAdminPassword(userId, password) {
  const admin = await dbGet(`SELECT * FROM users WHERE id = ?`, [userId]);
  if (!admin) throw new Error('Admin topilmadi');
  const cleanPass = String(password || '').trim();
  if (!cleanPass) throw new Error('Parol kiritilmadi!');
  if (cleanPass === CLOSE_MONTH_DELETE_PASSWORD) return admin;
  if (bcrypt.compareSync(cleanPass, admin.password)) return admin;
  throw new Error('Parol noto‘g‘ri!');
}

async function insertAttendanceRecords(lesson_date, records) {
  for (const r of records) {
    await dbRun(
      `DELETE FROM attendance WHERE student_id = ? AND lesson_date = ?`,
      [r.student_id, lesson_date]
    );
    await dbRun(
      `INSERT INTO attendance (student_id, lesson_date, status) VALUES (?, ?, ?)`,
      [r.student_id, lesson_date, r.status]
    );
    if (typeof notifyAttendanceChange === 'function') {
      await notifyAttendanceChange(dbAll, r.student_id, lesson_date, r.status).catch(() => {});
    }
  }
}

async function createLessonRecord(body) {
  const { title, level, material_url, description, file_base64, file_name } = body;
  if (!title || !String(title).trim()) {
    throw new Error('Darslik nomi majburiy!');
  }
  const savedFileUrl = await saveBase64File(file_base64, 'lesson', file_name);
  const cleanLvl = normalizeLevel(level);
  await dbRun(
    `INSERT INTO lessons (title, level, material_url, file_url, file_name, description, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      cleanLvl,
      (material_url || '').trim(),
      savedFileUrl || '',
      (file_name || '').trim(),
      (description || '').trim(),
      nowFormatted()
    ]
  );
}

async function createAssignmentRecord(body) {
  const { title, description, level, due_date } = body;
  if (!title || !String(title).trim()) {
    throw new Error('Vazifa nomi majburiy!');
  }
  const cleanLvl = normalizeLevel(level);
  await dbRun(
    `INSERT INTO assignments (title, description, level, due_date, created_at) VALUES (?, ?, ?, ?, ?)`,
    [
      String(title).trim(),
      (description || '').trim(),
      cleanLvl,
      (due_date || '').trim(),
      nowFormatted()
    ]
  );
}

async function verifyTeacherKpiTaskCompletion(user, taskKey, dayKey) {
  if (user.role === 'admin') {
    return { ok: true };
  }

  const teacher = await dbGet(
    `SELECT id, full_name, username FROM users WHERE id = ?`,
    [user.id]
  );
  if (!teacher) {
    return { ok: false, reason: 'O‘qituvchi profili topilmadi!' };
  }

  const tFull = String(teacher.full_name || '').trim().toLowerCase();
  const tUser = String(teacher.username || '').trim().toLowerCase();

  const mySchedules = await dbAll(
    `SELECT group_name FROM teacher_schedules WHERE teacher_id = ?`,
    [teacher.id]
  );
  const myGroupCodes = new Set();
  mySchedules.forEach((sc) => {
    parseGroupCodesList(sc.group_name).forEach((code) => myGroupCodes.add(code));
  });

  const todayAttendance = await dbAll(
    `SELECT a.id, u.group_name
     FROM attendance a
     JOIN users u ON u.id = a.student_id
     WHERE a.lesson_date = ?`,
    [dayKey]
  );
  const myTodayAttendanceCount = myGroupCodes.size > 0
    ? todayAttendance.filter((r) => parseGroupCodesList(r.group_name).some((c) => myGroupCodes.has(c))).length
    : todayAttendance.length;

  const todayEvals = await dbAll(
    `SELECT id, created_by FROM skill_evaluations WHERE SUBSTRING(created_at, 1, 10) = ?`,
    [dayKey]
  );
  const myTodayEvalCount = todayEvals.filter((ev) => {
    const by = String(ev.created_by || '').trim().toLowerCase();
    return by && (by === tFull || by === tUser);
  }).length;

  const todayLessonsRow = await dbGet(
    `SELECT COUNT(*) as cnt FROM lessons WHERE SUBSTRING(created_at, 1, 10) = ?`,
    [dayKey]
  );
  const todayLessonsCount = Number(todayLessonsRow?.cnt || 0);

  const todayAssignmentsRow = await dbGet(
    `SELECT COUNT(*) as cnt FROM assignments WHERE SUBSTRING(created_at, 1, 10) = ?`,
    [dayKey]
  );
  const todayAssignmentsCount = Number(todayAssignmentsRow?.cnt || 0);

  const gradedSubsRow = await dbGet(
    `SELECT COUNT(*) as cnt FROM assignment_submissions WHERE grade IS NOT NULL`
  );
  const gradedSubsCount = Number(gradedSubsRow?.cnt || 0);

  switch (taskKey) {
    case 'attendance_control':
      if (myTodayAttendanceCount === 0) {
        return {
          ok: false,
          reason: 'Bugun hali davomat olinmagan! Avval "Davomat" bo‘limida bugungi davomatni saqlang.'
        };
      }
      return { ok: true };

    case 'mock_skill_eval':
      if (myTodayEvalCount === 0) {
        return {
          ok: false,
          reason: 'Bugun hali birorta o‘quvchiga ko‘nikma bahosi qo‘yilmagan! Avval "Ko‘nikmalar & Reyting" bo‘limida baho kiriting.'
        };
      }
      return { ok: true };

    case 'lesson_plan':
      if (todayLessonsCount === 0 && todayAssignmentsCount === 0) {
        return {
          ok: false,
          reason: 'Bugun hali darslik yuklanmagan yoki uyga vazifa yaratilmagan! Avval "Darsliklar" yoki "Vazifalar" bo‘limidan material qo‘shing.'
        };
      }
      return { ok: true };

    case 'student_motivation':
      if (myTodayEvalCount === 0 && gradedSubsCount === 0) {
        return {
          ok: false,
          reason: 'O‘quvchilarni rag‘batlantirish uchun avval uyga vazifa javobini baholang yoki ko‘nikma balli bering!'
        };
      }
      return { ok: true };

    case 'top10_work':
      if (myTodayEvalCount === 0 && gradedSubsCount === 0) {
        return {
          ok: false,
          reason: 'TOP-10 nazorati uchun avval o‘quvchi natijalarini baholang!'
        };
      }
      return { ok: true };

    case 'group_progress': {
      const students = await dbAll(
        `SELECT group_name, grammar, listening, reading, vocabulary, writing, speaking
         FROM users WHERE role = 'student'`
      );
      const targetStudents = myGroupCodes.size > 0
        ? students.filter((s) => parseGroupCodesList(s.group_name).some((c) => myGroupCodes.has(c)))
        : students;

      if (targetStudents.length === 0) {
        return {
          ok: false,
          reason: 'Sizga biriktirilgan guruhda o‘quvchilar topilmadi!'
        };
      }
      const avg = Math.round(
        targetStudents.reduce((sum, s) => sum + calcSkillsAvg(s), 0) / targetStudents.length
      );
      if (avg < 50 && myTodayEvalCount === 0) {
        return {
          ok: false,
          reason: `Guruh o‘rtacha ko‘rsatkichi ${avg}% (kamida 50% bo‘lishi yoki bugun baholash o‘tkazilgan bo‘lishi kerak).`
        };
      }
      return { ok: true };
    }

    case 'student_activity':
    case 'contests':
      if (
        myTodayAttendanceCount === 0 &&
        myTodayEvalCount === 0 &&
        todayLessonsCount === 0 &&
        todayAssignmentsCount === 0
      ) {
        return {
          ok: false,
          reason: 'Bugun dars faolligi (davomat, baholash, darslik yoki vazifa) hali qayd etilmagan!'
        };
      }
      return { ok: true };

    default:
      return { ok: false, reason: 'Noma’lum KPI vazifa!' };
  }
}

app.get('/api/meta/levels', authMiddleware, async (req, res) => {
  res.json({ levels: ACADEMY_LEVELS });
});

app.post('/api/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const user = await dbGet(`SELECT * FROM users WHERE username = ?`, [(username || '').trim()]);
    if (!user || !bcrypt.compareSync(String(password || ''), user.password)) {
      return res.status(401).json({ error: 'Login yoki parol noto‘g‘ri!' });
    }
    const token = jwt.sign(
      { id: user.id, username: user.username, role: user.role, full_name: user.full_name },
      JWT_SECRET,
      { expiresIn: '7d' }
    );
    res.json({
      token,
      role: user.role,
      full_name: user.full_name,
      photo_url: user.photo_url || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/push/register', authMiddleware, async (req, res) => {
  try {
    await ensureUserExtraColumns();
    const fcmToken = String(req.body?.fcm_token || req.body?.token || '').trim();
    if (!fcmToken) {
      return res.status(400).json({ error: 'fcm_token majburiy!' });
    }
    await dbRun(`UPDATE users SET fcm_token = ? WHERE id = ?`, [fcmToken, req.user.id]);
    res.json({ ok: true, message: 'Push token saqlandi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ADMIN: O'QITUVCHILAR VA USTOZ BALLARI
// ==========================================

app.get('/api/admin/teachers', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:teachers');
    if (cached) return res.json(cached);

    await ensureUserExtraColumns();
    const todayKey = todayKeyTashkent();
    const [teachers, schedules, students, evaluations, gradedMap, kpiRows] = await Promise.all([
      dbAll(
        `SELECT id, full_name, username, phone, photo_url
         FROM users WHERE role = 'teacher' ORDER BY id DESC`
      ),
      dbAll(`SELECT teacher_id, group_name, level FROM teacher_schedules`),
      dbAll(
        `SELECT id, full_name, level, group_name, grammar, listening, reading, vocabulary, writing, speaking
         FROM users WHERE role = 'student'`
      ),
      dbAll(`SELECT created_by, grammar, listening, reading, vocabulary, writing, speaking FROM skill_evaluations`),
      getGradedSubmissionsByStudentMap(),
      dbAll(`SELECT teacher_id, points_earned FROM teacher_kpi_daily WHERE day_key = ?`, [todayKey])
    ]);

    const kpiMap = new Map(
      kpiRows.map((r) => [Number(r.teacher_id), Math.min(100, Math.max(0, Number(r.points_earned) || 0))])
    );

    const enrichedStudents = students.map((s) => {
      const scoreInfo = calcStudentOverallScore(s, gradedMap.get(s.id) || []);
      return {
        ...s,
        groupCodes: parseGroupCodesList(s.group_name),
        overallScore: scoreInfo.overallScore
      };
    });

    const result = teachers.map((t) => {
      const mySchedules = schedules.filter((sc) => Number(sc.teacher_id) === Number(t.id));
      const myGroupSet = new Set();
      mySchedules.forEach((sc) => {
        parseGroupCodesList(sc.group_name).forEach((code) => myGroupSet.add(code));
      });

      const myStudents = enrichedStudents.filter((st) =>
        st.groupCodes.some((code) => myGroupSet.has(code))
      );

      const studentsAvgScore = myStudents.length > 0
        ? Math.round(myStudents.reduce((acc, st) => acc + st.overallScore, 0) / myStudents.length)
        : null;

      const tFull = String(t.full_name || '').trim().toLowerCase();
      const tUser = String(t.username || '').trim().toLowerCase();
      const myEvals = evaluations.filter((ev) => {
        const by = String(ev.created_by || '').trim().toLowerCase();
        return by && (by === tFull || by === tUser);
      });

      const evalAvgScore = myEvals.length > 0
        ? Math.round(
            myEvals.reduce((acc, ev) => acc + calcSkillsAvg(ev), 0) / myEvals.length
          )
        : null;

      const kpiPoints = kpiMap.get(Number(t.id)) || 0;

      let baseScore = 0;
      if (studentsAvgScore !== null && evalAvgScore !== null) {
        baseScore = Math.round(studentsAvgScore * 0.7 + evalAvgScore * 0.3);
      } else if (studentsAvgScore !== null) {
        baseScore = studentsAvgScore;
      } else if (evalAvgScore !== null) {
        baseScore = evalAvgScore;
      }

      const teacherScore = baseScore > 0
        ? Math.min(100, Math.round(baseScore * 0.7 + kpiPoints * 0.3))
        : kpiPoints;

      return {
        ...t,
        groups_list: Array.from(myGroupSet),
        students_count: myStudents.length,
        evaluations_count: myEvals.length,
        students_avg_score: studentsAvgScore ?? 0,
        kpi_points: kpiPoints,
        kpi_day_key: todayKey,
        avg_score: teacherScore
      };
    });

    setCachedData('admin:teachers', result);
    res.json(result);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/teachers', authMiddleware, adminOnly, async (req, res) => {
  try {
    await ensureUserExtraColumns();
    const { full_name, username, password, phone, photo_base64, photo_url, avatar_url, photo_name } = req.body;
    if (!full_name || !username || !password) {
      return res.status(400).json({ error: 'Ism, login va parol majburiy!' });
    }
    const hashed = bcrypt.hashSync(String(password), 10);
    const rawPhoto = photo_base64 || photo_url || avatar_url || '';
    const savedPhotoUrl = await saveBase64File(rawPhoto, 'teacher', photo_name);

    const result = await dbRun(
      `INSERT INTO users (full_name, username, password, role, phone, photo_url, created_at)
       VALUES (?, ?, ?, 'teacher', ?, ?, ?) RETURNING id`,
      [full_name.trim(), username.trim(), hashed, (phone || '').trim(), savedPhotoUrl, nowFormatted()]
    );
    res.json({ message: 'O‘qituvchi qo‘shildi!', id: result.lastID, photo_url: savedPhotoUrl });
  } catch (err) {
    res.status(400).json({ error: 'Bu login band yoki ma’lumot xato: ' + err.message });
  }
});

app.delete('/api/admin/teachers/:id', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await dbRun(`DELETE FROM teacher_kpi_daily WHERE teacher_id = ?`, [req.params.id], client);
    await dbRun(`DELETE FROM teacher_schedules WHERE teacher_id = ?`, [req.params.id], client);
    await dbRun(`DELETE FROM users WHERE id = ? AND role = 'teacher'`, [req.params.id], client);
    await client.query('COMMIT');
    res.json({ message: 'O‘qituvchi o‘chirildi' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ==========================================
// ADMIN: O'QITUVCHIGA DARS O'TISH JADVALI TUZISH
// ==========================================

app.get('/api/admin/teacher-schedules', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { teacher_id } = req.query;
    const cacheKey = `admin:teacher-schedules:${teacher_id || 'all'}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    const rows = teacher_id && String(teacher_id).trim()
      ? await dbAll(
          `SELECT ts.*, u.full_name as live_teacher_name, u.phone as teacher_phone
           FROM teacher_schedules ts
           LEFT JOIN users u ON u.id = ts.teacher_id
           WHERE ts.teacher_id = ?
           ORDER BY ts.id DESC`,
          [Number(teacher_id)]
        )
      : await dbAll(
          `SELECT ts.*, u.full_name as live_teacher_name, u.phone as teacher_phone
           FROM teacher_schedules ts
           LEFT JOIN users u ON u.id = ts.teacher_id
           ORDER BY ts.id DESC`
        );

    const mapped = rows.map((r) => ({
      ...r,
      teacher_name: r.live_teacher_name || r.teacher_name || 'O‘qituvchi',
      level: normalizeLevel(r.level),
      group_name: normalizeGroupCode(r.group_name, r.level)
    }));
    setCachedData(cacheKey, mapped);
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/teacher-schedules', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { teacher_id, group_name, level, days_of_week, lesson_time, room_name, note } = req.body || {};
    if (!teacher_id || !group_name || !days_of_week || !lesson_time) {
      return res.status(400).json({ error: 'O‘qituvchi, guruh, dars kunlari va vaqti majburiy!' });
    }

    const teacher = await dbGet(
      `SELECT id, full_name FROM users WHERE id = ? AND role = 'teacher'`,
      [Number(teacher_id)]
    );
    if (!teacher) {
      return res.status(404).json({ error: 'O‘qituvchi topilmadi!' });
    }

    const normLevel = normalizeLevel(level);
    const normGroup = normalizeGroupCode(group_name, normLevel);

    const created = await dbRun(
      `INSERT INTO teacher_schedules (
        teacher_id, teacher_name, group_name, level, days_of_week, lesson_time, room_name, note, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING *`,
      [
        teacher.id,
        teacher.full_name,
        normGroup,
        normLevel,
        String(days_of_week).trim(),
        String(lesson_time).trim(),
        (room_name || '').trim(),
        (note || '').trim(),
        nowFormatted()
      ]
    );

    res.json({
      message: 'O‘qituvchiga dars o‘tish jadvali saqlandi!',
      schedule: created.rows[0] || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/teacher-schedules/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    await dbRun(`DELETE FROM teacher_schedules WHERE id = ?`, [Number(req.params.id)]);
    res.json({ message: 'Dars o‘tish jadvali o‘chirildi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// O'QITUVCHI KABINETI API MARSHRUTLARI & 24 SOATLIK KPI
// ==========================================

app.get('/api/teacher/kpi', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const dayKey = todayKeyTashkent();
    const row = await dbGet(
      `SELECT completed_keys, points_earned, updated_at
       FROM teacher_kpi_daily
       WHERE teacher_id = ? AND day_key = ?`,
      [req.user.id, dayKey]
    );

    let completed = [];
    try {
      completed = row ? JSON.parse(row.completed_keys || '[]') : [];
    } catch (_) {
      completed = [];
    }

    const validSet = new Set(DAILY_KPI_TASKS.map((t) => t.key));
    const filteredCompleted = completed.filter((k) => validSet.has(k));
    const earned = Math.min(
      100,
      DAILY_KPI_TASKS
        .filter((t) => filteredCompleted.includes(t.key))
        .reduce((sum, t) => sum + t.points, 0)
    );

    res.json({
      day_key: dayKey,
      max_points: 100,
      points_earned: earned,
      completed_keys: filteredCompleted,
      tasks: DAILY_KPI_TASKS,
      updated_at: row ? row.updated_at : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teacher/kpi/toggle', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const { task_key, completed } = req.body || {};
    const task = DAILY_KPI_TASKS.find((t) => t.key === task_key);
    if (!task) {
      return res.status(400).json({ error: 'Noto‘g‘ri KPI vazifa kaliti!' });
    }

    const dayKey = todayKeyTashkent();
    const existing = await dbGet(
      `SELECT completed_keys
       FROM teacher_kpi_daily
       WHERE teacher_id = ? AND day_key = ?`,
      [req.user.id, dayKey]
    );

    let keys = [];
    try {
      keys = existing ? JSON.parse(existing.completed_keys || '[]') : [];
    } catch (_) {
      keys = [];
    }

    const set = new Set(keys);
    const shouldCheck = completed !== undefined ? Boolean(completed) : !set.has(task_key);

    if (shouldCheck) {
      const checkResult = await verifyTeacherKpiTaskCompletion(req.user, task_key, dayKey);
      if (!checkResult.ok) {
        return res.status(400).json({
          error: checkResult.reason || 'Vazifa hali bajarilmagan!'
        });
      }
      set.add(task_key);
    } else {
      set.delete(task_key);
    }

    const nextKeys = Array.from(set);
    const pointsEarned = Math.min(
      100,
      DAILY_KPI_TASKS
        .filter((t) => nextKeys.includes(t.key))
        .reduce((s, t) => s + t.points, 0)
    );
    const ts = nowFormatted();

    await dbRun(
      `INSERT INTO teacher_kpi_daily (teacher_id, day_key, completed_keys, points_earned, updated_at)
       VALUES (?, ?, ?, ?, ?)
       ON CONFLICT (teacher_id, day_key)
       DO UPDATE SET completed_keys = EXCLUDED.completed_keys,
                     points_earned = EXCLUDED.points_earned,
                     updated_at = EXCLUDED.updated_at`,
      [req.user.id, dayKey, JSON.stringify(nextKeys), pointsEarned, ts]
    );

    res.json({
      day_key: dayKey,
      max_points: 100,
      points_earned: pointsEarned,
      completed_keys: nextKeys,
      updated_at: ts
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/dashboard', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const cacheKey = `teacher:dashboard:${req.user.id}:${req.user.role}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    await ensureUserExtraColumns();
    const dayKey = todayKeyTashkent();
    const teacher = await dbGet(
      `SELECT id, full_name, username, phone, photo_url FROM users WHERE id = ?`,
      [req.user.id]
    );
    const kpiRow = await dbGet(
      `SELECT completed_keys, points_earned, updated_at
       FROM teacher_kpi_daily WHERE teacher_id = ? AND day_key = ?`,
      [req.user.id, dayKey]
    );
    let completedKeys = [];
    try {
      completedKeys = kpiRow ? JSON.parse(kpiRow.completed_keys || '[]') : [];
    } catch (_) {
      completedKeys = [];
    }

    const students = await dbAll(
      `SELECT id, full_name, username, level, group_name, photo_url,
              grammar, listening, reading, vocabulary, writing, speaking
       FROM users WHERE role = 'student' ORDER BY id DESC`
    );
    const gradedMap = await getGradedSubmissionsByStudentMap();

    const enrichedStudents = students.map((s) => {
      const scoreInfo = calcStudentOverallScore(s, gradedMap.get(s.id) || []);
      const normLvl = normalizeLevel(s.level);
      return {
        ...s,
        level: normLvl,
        group_name: normalizeGroupCode(s.group_name, normLvl),
        skills_avg: scoreInfo.skillsAvg,
        homework_avg: scoreInfo.homeworkAvg,
        avg_score: scoreInfo.overallScore
      };
    });

    const lessonsRaw = await dbAll(`SELECT * FROM lessons ORDER BY id DESC`);
    const lessons = lessonsRaw.map((l) => ({
      ...l,
      level: normalizeLevel(l.level)
    }));

    const assignmentsRaw = await dbAll(`SELECT * FROM assignments ORDER BY id DESC`);
    const assignments = assignmentsRaw.map((a) => ({
      ...a,
      level: normalizeLevel(a.level)
    }));

    const submissions = await dbAll(
      `SELECT sub.*, u.full_name, u.level, a.title as assignment_title
       FROM assignment_submissions sub
       JOIN users u ON u.id = sub.student_id
       JOIN assignments a ON a.id = sub.assignment_id
       ORDER BY sub.id DESC`
    );
    const schedules = await dbAll(`SELECT * FROM schedules ORDER BY id DESC`);
    const teacherSchedules = req.user.role === 'admin'
      ? await dbAll(`SELECT * FROM teacher_schedules ORDER BY id DESC`)
      : await dbAll(`SELECT * FROM teacher_schedules WHERE teacher_id = ? ORDER BY id DESC`, [req.user.id]);

    const groupSummaryMap = new Map();
    for (const s of enrichedStudents) {
      const key = `${s.group_name || DEFAULT_GROUP_CODE}__${s.level || DEFAULT_LEVEL}`;
      if (!groupSummaryMap.has(key)) {
        groupSummaryMap.set(key, {
          group_name: s.group_name || DEFAULT_GROUP_CODE,
          level: s.level || DEFAULT_LEVEL,
          students_count: 0,
          score_sum: 0
        });
      }
      const g = groupSummaryMap.get(key);
      g.students_count += 1;
      g.score_sum += s.avg_score;
    }

    const groupsSummary = Array.from(groupSummaryMap.values()).map((g) => ({
      group_name: g.group_name,
      level: g.level,
      students_count: g.students_count,
      avg_score: g.students_count > 0 ? Math.round(g.score_sum / g.students_count) : 0
    }));

    const payload = {
      teacher,
      kpi: {
        day_key: dayKey,
        max_points: 100,
        points_earned: Number(kpiRow ? kpiRow.points_earned : 0) || 0,
        completed_keys: completedKeys,
        tasks: DAILY_KPI_TASKS
      },
      students: enrichedStudents,
      groupsSummary,
      lessons,
      assignments,
      submissions,
      schedules,
      teacherSchedules,
      levels: ACADEMY_LEVELS
    };
    setCachedData(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/students', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    await ensureUserExtraColumns();
    const { group, level } = req.query;
    const conditions = [`role = 'student'`];
    const params = [];

    if (group && String(group).trim()) {
      conditions.push(`group_name = ?`);
      params.push(String(group).trim());
    }
    if (level && String(level).trim() && String(level).trim().toUpperCase() !== 'ALL') {
      conditions.push(`level = ?`);
      params.push(normalizeLevel(level));
    }

    const rows = await dbAll(
      `SELECT id, full_name, username, level, group_name, photo_url,
              grammar, listening, reading, vocabulary, writing, speaking
       FROM users WHERE ${conditions.join(' AND ')} ORDER BY id DESC`,
      params
    );
    const gradedMap = await getGradedSubmissionsByStudentMap();

    res.json(
      rows.map((s) => {
        const scoreInfo = calcStudentOverallScore(s, gradedMap.get(s.id) || []);
        const normLvl = normalizeLevel(s.level);
        return {
          ...s,
          level: normLvl,
          group_name: normalizeGroupCode(s.group_name, normLvl),
          skills_avg: scoreInfo.skillsAvg,
          homework_avg: scoreInfo.homeworkAvg,
          avg_score: scoreInfo.overallScore
        };
      })
    );
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/attendance', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const { date, group } = req.query;
    const conditions = [];
    const params = [];

    if (date && String(date).trim()) {
      conditions.push(`a.lesson_date = ?`);
      params.push(String(date).trim());
    }
    if (group && String(group).trim()) {
      conditions.push(`u.group_name = ?`);
      params.push(String(group).trim());
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = await dbAll(
      `SELECT a.id, a.lesson_date, a.status, u.full_name, u.group_name, u.level
       FROM attendance a JOIN users u ON u.id = a.student_id
       ${whereClause}
       ORDER BY a.id DESC LIMIT 200`,
      params
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/lessons', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const rows = await dbAll(`SELECT * FROM lessons ORDER BY id DESC`);
    res.json(rows.map((l) => ({ ...l, level: normalizeLevel(l.level) })));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/assignments', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const assignmentsRaw = await dbAll(`SELECT * FROM assignments ORDER BY id DESC`);
    const assignments = assignmentsRaw.map((a) => ({ ...a, level: normalizeLevel(a.level) }));
    const submissions = await dbAll(
      `SELECT sub.*, u.full_name, u.level, a.title as assignment_title
       FROM assignment_submissions sub
       JOIN users u ON u.id = sub.student_id
       JOIN assignments a ON a.id = sub.assignment_id
       ORDER BY sub.id DESC`
    );
    res.json({ assignments, submissions });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teacher/attendance', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const { student_id, lesson_date, status } = req.body;
    await insertAttendanceRecords(lesson_date, [{ student_id, status }]);
    res.json({ message: 'Davomat saqlandi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teacher/attendance/bulk', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const { lesson_date, records } = req.body;
    await insertAttendanceRecords(lesson_date, records || []);
    res.json({ message: 'Davomat saqlandi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/teacher/skills/:id', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const averages = await recordAndRecalculateSkills(
      req.params.id,
      req.body,
      req.user.full_name || req.user.username || 'teacher'
    );
    if (typeof notifySkillsUpdated === 'function') {
      await notifySkillsUpdated(dbAll, req.params.id, averages).catch(() => {});
    }
    res.json({ message: 'Yangi baho qo‘shildi va o‘rtacha ball hisoblandi!', averages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/teacher/skill-evaluations', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const rows = await dbAll(
      `SELECT se.*, u.full_name
       FROM skill_evaluations se
       JOIN users u ON u.id = se.student_id
       ORDER BY se.id DESC LIMIT 200`
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/teacher/lessons', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    await createLessonRecord(req.body);
    res.json({ message: 'Darslik yuklandi!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.post('/api/teacher/assignments', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    await createAssignmentRecord(req.body);
    res.json({ message: 'Vazifa yaratildi!' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.put('/api/teacher/submissions/:id/grade', authMiddleware, teacherOrAdmin, async (req, res) => {
  try {
    const { grade, teacher_feedback } = req.body;
    const cleanGrade = clampScore(grade);
    const fb = teacher_feedback || '';
    await dbRun(
      `UPDATE assignment_submissions SET grade = ?, teacher_feedback = ? WHERE id = ?`,
      [cleanGrade, fb, req.params.id]
    );
    if (typeof notifyHomeworkGraded === 'function') {
      await notifyHomeworkGraded(dbAll, req.params.id, cleanGrade, fb).catch(() => {});
    }
    res.json({ message: 'Vazifa baholandi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// ADMIN: OYLIK YAKUN, HISOBOTLAR & STATISTIKA
// ==========================================

app.get('/api/admin/monthly-closings', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { month_key, student_id } = req.query;
    const cacheKey = `admin:monthly-closings:${month_key || 'all'}:${student_id || 'all'}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    const closings = await dbAll(
      `SELECT month_key,
              COUNT(*) as students_count,
              ROUND(AVG(avg_score)::numeric, 1) as avg_score,
              ROUND(AVG(attendance_percent)::numeric, 1) as avg_attendance,
              SUM(CASE WHEN balance_after < 0 THEN ABS(balance_after) ELSE 0 END) as total_debt,
              MAX(closed_at) as closed_at
       FROM monthly_closings
       GROUP BY month_key
       ORDER BY month_key DESC`
    );

    const yearlyLeadersRaw = await dbAll(
      `SELECT student_id, MAX(full_name) as full_name, MAX(level) as level,
              ROUND(AVG(avg_score)::numeric, 1) as yearly_avg,
              MAX(avg_score) as best_score
       FROM monthly_closings
       GROUP BY student_id
       ORDER BY yearly_avg DESC, best_score DESC`
    );
    const yearlyLeaders = yearlyLeadersRaw.map((yl) => ({
      ...yl,
      level: normalizeLevel(yl.level)
    }));

    const conditions = [];
    const params = [];
    if (month_key && String(month_key).trim()) {
      conditions.push(`month_key = ?`);
      params.push(String(month_key).trim());
    }
    if (student_id && String(student_id).trim()) {
      conditions.push(`student_id = ?`);
      params.push(Number(student_id));
    }
    const whereSql = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const detailRows = await dbAll(
      `SELECT * FROM monthly_closings ${whereSql} ORDER BY month_key DESC, full_name ASC`,
      params
    );
    const studentReports = detailRows.map(parseClosingRow);

    const payload = { closings, yearly_leaders: yearlyLeaders, student_reports: studentReports };
    setCachedData(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/monthly-close/:monthKey', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const { password } = req.body || {};
    const admin = await verifyAdminPassword(req.user.id, password);

    const cleanMonth = decodeURIComponent(req.params.monthKey || '').trim();
    if (!cleanMonth) return res.status(400).json({ error: 'Oy kaliti topilmadi' });

    const row = await dbGet(`SELECT COUNT(*) as cnt FROM monthly_closings WHERE month_key = ?`, [cleanMonth], client);
    if (!row || Number(row.cnt) === 0) {
      return res.status(404).json({ error: `${cleanMonth} oyi arxivi topilmadi` });
    }

    await client.query('BEGIN');
    await dbRun(`DELETE FROM monthly_closings WHERE month_key = ?`, [cleanMonth], client);
    await dbRun(`DELETE FROM transactions WHERE type = 'charge' AND description LIKE ?`, [`${cleanMonth} oy yakuni%`], client);
    await dbRun(
      `INSERT INTO history_clear_logs (section_key, cleared_by, cleared_at) VALUES (?, ?, ?)`,
      [`monthly_close:${cleanMonth}`, admin.full_name || admin.username || 'admin', nowFormatted()],
      client
    );
    await client.query('COMMIT');

    res.json({ message: `${cleanMonth} oy yopilishi o‘chirildi!` });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    const status = err.message === 'Parol noto‘g‘ri!' ? 403 : 500;
    res.status(status).json({ error: err.message });
  } finally {
    client.release();
  }
});

app.post('/api/admin/close-month', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      month_key,
      password,
      reset_skills = true,
      charge_fee,
      charge_monthly_fee,
      clear_month_attendance,
      clear_attendance,
      clear_lessons = true,
      clear_assignments = true
    } = req.body || {};

    const shouldChargeFee = charge_fee !== undefined
      ? Boolean(charge_fee)
      : (charge_monthly_fee !== undefined ? Boolean(charge_monthly_fee) : true);

    const shouldClearAttendance = clear_month_attendance !== undefined
      ? Boolean(clear_month_attendance)
      : (clear_attendance !== undefined ? Boolean(clear_attendance) : true);

    await verifyAdminPassword(req.user.id, password);

    if (!month_key || !/^\d{4}-\d{2}$/.test(String(month_key).trim())) {
      return res.status(400).json({
        error: "Oy formati YYYY-MM ko'rinishida bo'lishi kerak (masalan: 2026-11)"
      });
    }

    const cleanMonth = String(month_key).trim();
    const existing = await dbGet(`SELECT COUNT(*) as cnt FROM monthly_closings WHERE month_key = ?`, [cleanMonth], client);
    if (existing && Number(existing.cnt) > 0) {
      return res.status(400).json({ error: `${cleanMonth} oyi allaqachon yopilgan!` });
    }

    const students = await dbAll(
      `SELECT id, full_name, level, group_name, balance, monthly_fee,
              grammar, listening, reading, vocabulary, writing, speaking
       FROM users WHERE role = 'student'`,
      [],
      client
    );
    const gradedMap = await getGradedSubmissionsByStudentMap(client);

    const studentReports = [];
    const closedTime = nowFormatted();

    await client.query('BEGIN');

    for (const st of students) {
      const grammar = Number(st.grammar) || 0;
      const listening = Number(st.listening) || 0;
      const reading = Number(st.reading) || 0;
      const vocabulary = Number(st.vocabulary) || 0;
      const writing = Number(st.writing) || 0;
      const speaking = Number(st.speaking) || 0;

      const report = await buildStudentMonthDetail(
        st,
        cleanMonth,
        gradedMap.get(st.id) || [],
        shouldChargeFee,
        client
      );
      studentReports.push(report);

      await dbRun(
        `INSERT INTO monthly_closings (
          month_key, student_id, full_name, level, group_name,
          avg_score, skills_json, attendance_percent, present_count, total_count,
          monthly_fee, balance_before, balance_after, closed_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cleanMonth,
          st.id,
          report.full_name,
          report.level,
          report.group_name,
          report.avg_score,
          JSON.stringify({
            grammar,
            listening,
            reading,
            vocabulary,
            writing,
            speaking,
            skills_avg: report.skills_avg,
            homework_avg: report.homework_avg,
            homework_total_count: report.homework_total_count,
            homework_graded_count: report.homework_graded_count,
            homework_items: report.homework_items,
            absent_count: report.absent_count,
            excused_count: report.excused_count
          }),
          report.attendance_percent,
          report.present_count,
          report.total_count,
          report.monthly_fee,
          report.balance_before,
          report.balance_after,
          closedTime
        ],
        client
      );

      if (shouldChargeFee && report.monthly_fee > 0) {
        await dbRun(
          `INSERT INTO transactions (student_id, amount, type, description, created_at) VALUES (?, ?, 'charge', ?, ?)`,
          [st.id, report.monthly_fee, `${cleanMonth} oy yakuni — oylik to'lov hisoblandi`, closedTime],
          client
        );
      }

      await dbRun(
        `UPDATE users
         SET balance = ?, grammar = ?, listening = ?, reading = ?, vocabulary = ?, writing = ?, speaking = ?
         WHERE id = ? AND role = 'student'`,
        [
          report.balance_after,
          reset_skills ? 0 : grammar,
          reset_skills ? 0 : listening,
          reset_skills ? 0 : reading,
          reset_skills ? 0 : vocabulary,
          reset_skills ? 0 : writing,
          reset_skills ? 0 : speaking,
          st.id
        ],
        client
      );
    }

    if (reset_skills) {
      await dbRun(`DELETE FROM skill_evaluations`, [], client);
    }

    if (shouldClearAttendance) {
      await dbRun(`DELETE FROM attendance WHERE SUBSTRING(lesson_date, 1, 7) = ?`, [cleanMonth], client);
    }

    if (clear_lessons) {
      await dbRun(`DELETE FROM lessons`, [], client);
    }

    if (clear_assignments) {
      await dbRun(`DELETE FROM assignment_submissions`, [], client);
      await dbRun(`DELETE FROM assignments`, [], client);
    }

    await client.query('COMMIT');

    res.json({
      message: `${cleanMonth} oyi yopildi! Har bir o‘quvchi bo‘yicha davomat, pul va uyga vazifa hisoboti tayyorlandi.`,
      month_key: cleanMonth,
      processed_students: students.length,
      student_reports: studentReports
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    const status = err.message === 'Parol noto‘g‘ri!' ? 403 : 500;
    res.status(status).json({ error: err.message });
  } finally {
    client.release();
  }
});

// ==========================================
// ADMIN: TARIXNI TOZALASH & LOGLAR
// ==========================================

app.get('/api/admin/clear-logs', authMiddleware, adminOnly, async (req, res) => {
  try {
    res.json(await dbAll(`SELECT * FROM history_clear_logs ORDER BY id DESC LIMIT 50`));
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/clear-history', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { section, password } = req.body;
    const allowedSections = {
      transactions: `DELETE FROM transactions`,
      attendance: `DELETE FROM attendance`,
      lessons: `DELETE FROM lessons`,
      assignments: `DELETE FROM assignments`,
      submissions: `DELETE FROM assignment_submissions`,
      announcements: `DELETE FROM announcements`,
      schedules: `DELETE FROM schedules`,
      chat: `DELETE FROM general_chat_messages`,
      sms_logs: `DELETE FROM sms_logs`,
      clear_logs: `DELETE FROM history_clear_logs`
    };

    if (!allowedSections[section]) {
      return res.status(400).json({ error: 'Noto‘g‘ri bo‘lim tanlandi!' });
    }

    const admin = await verifyAdminPassword(req.user.id, password);
    const clearedAt = nowFormatted();

    if (section === 'chat') {
      await ensureChatTable();
      await mediaDbRun(`DELETE FROM general_chat_messages`);
      await mediaDbRun(
        `UPDATE general_chat_state
         SET clear_seq = clear_seq + 1, cleared_at = ?, cleared_by = ?
         WHERE id = 1`,
        [clearedAt, admin.full_name || admin.username || 'admin']
      );
      const st = await getChatState();
      broadcastChatEvent({ type: 'chat_cleared', clear_seq: st.clear_seq, cleared_at: clearedAt });
    } else {
      await dbRun(allowedSections[section]);
    }

    if (section !== 'clear_logs') {
      await dbRun(
        `INSERT INTO history_clear_logs (section_key, cleared_by, cleared_at) VALUES (?, ?, ?)`,
        [section, admin.full_name || admin.username, clearedAt]
      );
    }

    res.json({ message: 'Tarix muvaffaqiyatli tozalandi!' });
  } catch (err) {
    res.status(403).json({ error: err.message });
  }
});

// ==========================================
// ADMIN: O'QUVCHILAR, BALANS, DAVOMAT, BALLAR, DARSLIK, VAZIFA, E'LON, JADVAL
// ==========================================

app.get('/api/admin/students', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { group, level } = req.query;
    const cacheKey = `admin:students:${group || 'all'}:${level || 'all'}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    await ensureUserExtraColumns();
    const conditions = [`role = 'student'`];
    const params = [];

    if (group && String(group).trim()) {
      conditions.push(`group_name = ?`);
      params.push(String(group).trim());
    }
    if (level && String(level).trim() && String(level).trim().toUpperCase() !== 'ALL') {
      conditions.push(`level = ?`);
      params.push(normalizeLevel(level));
    }

    const rows = await dbAll(
      `SELECT id, full_name, username, level, group_name, balance, monthly_fee, photo_url, photo_locked,
              grammar, listening, reading, vocabulary, writing, speaking
       FROM users WHERE ${conditions.join(' AND ')} ORDER BY id DESC`,
      params
    );
    const gradedMap = await getGradedSubmissionsByStudentMap();

    const mapped = rows.map((s) => {
      const scoreInfo = calcStudentOverallScore(s, gradedMap.get(s.id) || []);
      const normLvl = normalizeLevel(s.level);
      return {
        ...s,
        level: normLvl,
        group_name: normalizeGroupCode(s.group_name, normLvl),
        skills_avg: scoreInfo.skillsAvg,
        homework_avg: scoreInfo.homeworkAvg,
        avg_score: scoreInfo.overallScore
      };
    });
    setCachedData(cacheKey, mapped);
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/students', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const {
      full_name, username, password, level, group_name, monthly_fee, balance,
      photo_base64, photo_url, avatar_url, photo_name
    } = req.body;

    if (!full_name || !username || !password) {
      return res.status(400).json({ error: 'Ism, login va parol majburiy!' });
    }

    await ensureUserExtraColumns();
    const hashed = bcrypt.hashSync(String(password), 10);
    const savedPhotoUrl = await saveBase64File(photo_base64 || photo_url || avatar_url, 'student', photo_name);
    const normLevel = normalizeLevel(level);
    const normGroup = normalizeGroupCode(group_name, normLevel);
    const feeAmount = monthly_fee !== undefined && monthly_fee !== ''
      ? normalizeUzsAmount(monthly_fee, false)
      : 500000;

    const initBalance = balance !== undefined && balance !== ''
      ? normalizeUzsAmount(balance, true)
      : -feeAmount;
    const ts = nowFormatted();

    await client.query('BEGIN');

    const result = await dbRun(
      `INSERT INTO users (full_name, username, password, role, level, group_name, balance, monthly_fee, photo_url, photo_locked, created_at)
       VALUES (?, ?, ?, 'student', ?, ?, ?, ?, ?, FALSE, ?) RETURNING id`,
      [
        String(full_name).trim(),
        String(username).trim(),
        hashed,
        normLevel,
        normGroup,
        initBalance,
        feeAmount,
        savedPhotoUrl,
        ts
      ],
      client
    );

    const newStudentId = result.lastID;
    await client.query('COMMIT');
    res.json({
      message: 'O‘quvchi ro‘yxatga olindi (balans minus bilan boshlandi)!',
      id: newStudentId,
      photo_url: savedPhotoUrl
    });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(400).json({ error: 'Bu login band yoki ma’lumot xato: ' + err.message });
  } finally {
    client.release();
  }
});

app.put('/api/admin/students/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const {
      full_name, level, group_name, monthly_fee, balance, new_password, password,
      photo_base64, photo_url, avatar_url, photo_name
    } = req.body;
    await ensureUserExtraColumns();

    const savedPhotoUrl = await saveBase64File(photo_base64 || photo_url || avatar_url, 'student', photo_name);
    const normLevel = normalizeLevel(level);
    const normGroup = normalizeGroupCode(group_name, normLevel);
    const feeAmount = monthly_fee !== undefined && monthly_fee !== ''
      ? normalizeUzsAmount(monthly_fee, false)
      : 500000;

    const sets = ['full_name = ?', 'level = ?', 'group_name = ?', 'monthly_fee = ?'];
    const params = [full_name, normLevel, normGroup, feeAmount];

    if (balance !== undefined && balance !== null && String(balance).trim() !== '') {
      sets.push('balance = ?');
      params.push(normalizeUzsAmount(balance, true));
    }

    if (savedPhotoUrl) {
      sets.push('photo_url = ?');
      params.push(savedPhotoUrl);
    }

    const finalNewPass = String(new_password || password || '').trim();
    if (finalNewPass.length > 0) {
      sets.push('password = ?');
      params.push(bcrypt.hashSync(finalNewPass, 10));
    }
    params.push(req.params.id);

    await dbRun(`UPDATE users SET ${sets.join(', ')} WHERE id = ? AND role = 'student'`, params);
    res.json({ message: 'O‘quvchi ma’lumotlari yangilandi', photo_url: savedPhotoUrl });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/students/:id', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    await client.query('BEGIN');
    await dbRun(`DELETE FROM skill_evaluations WHERE student_id = ?`, [id], client);
    await dbRun(`DELETE FROM attendance WHERE student_id = ?`, [id], client);
    await dbRun(`DELETE FROM transactions WHERE student_id = ?`, [id], client);
    await dbRun(`DELETE FROM assignment_submissions WHERE student_id = ?`, [id], client);
    await dbRun(`DELETE FROM users WHERE id = ? AND role = 'student'`, [id], client);
    await client.query('COMMIT');
    res.json({ message: 'O‘quvchi o‘chirildi' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

async function handleAdminBalanceTransaction(req, res) {
  try {
    const { student_id, amount, type, description } = req.body;
    const numAmount = normalizeUzsAmount(amount, false);
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return res.status(400).json({ error: 'Summa 0 dan katta bo‘lishi kerak!' });
    }
    const delta = type === 'deposit' ? numAmount : -numAmount;

    await dbRun(`UPDATE users SET balance = balance + ? WHERE id = ? AND role = 'student'`, [delta, student_id]);
    await dbRun(
      `INSERT INTO transactions (student_id, amount, type, description, created_at) VALUES (?, ?, ?, ?, ?)`,
      [student_id, numAmount, type, description || (type === 'deposit' ? 'Hisob to‘ldirildi' : 'Oylik dars to‘lovi yechildi'), nowFormatted()]
    );
    if (typeof notifyBalanceChange === 'function') {
      await notifyBalanceChange(dbAll, student_id, type, numAmount).catch(() => {});
    }
    res.json({ message: 'Balans yangilandi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

app.post('/api/admin/balance', authMiddleware, adminOnly, handleAdminBalanceTransaction);
app.post('/api/admin/transactions', authMiddleware, adminOnly, handleAdminBalanceTransaction);

app.get('/api/admin/transactions', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:transactions');
    if (cached) return res.json(cached);

    const rows = await dbAll(
      `SELECT t.id, t.amount, t.type, t.description, t.created_at, u.full_name, u.group_name
       FROM transactions t JOIN users u ON u.id = t.student_id
       ORDER BY t.id DESC LIMIT 200`
    );
    setCachedData('admin:transactions', rows);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/attendance', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { student_id, lesson_date, status } = req.body;
    await insertAttendanceRecords(lesson_date, [{ student_id, status }]);
    res.json({ message: 'Davomat saqlandi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/attendance/bulk', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { lesson_date, records } = req.body;
    if (!lesson_date || !Array.isArray(records) || records.length === 0) {
      return res.status(400).json({ error: 'Davomat ma’lumotlari to‘liq emas' });
    }
    await insertAttendanceRecords(lesson_date, records);
    res.json({ message: 'Barcha davomat yozuvlari saqlandi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/attendance', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:attendance');
    if (cached) return res.json(cached);

    const rows = await dbAll(
      `SELECT a.id, a.lesson_date, a.status, u.full_name, u.group_name
       FROM attendance a JOIN users u ON u.id = a.student_id
       ORDER BY a.id DESC LIMIT 200`
    );
    setCachedData('admin:attendance', rows);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/skill-evaluations', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:skill-evaluations');
    if (cached) return res.json(cached);

    const rows = await dbAll(
      `SELECT se.*, u.full_name
       FROM skill_evaluations se
       JOIN users u ON u.id = se.student_id
       ORDER BY se.id DESC LIMIT 200`
    );
    setCachedData('admin:skill-evaluations', rows);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/skill-evaluations/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const ev = await dbGet(`SELECT student_id FROM skill_evaluations WHERE id = ?`, [req.params.id]);
    if (!ev) return res.status(404).json({ error: 'Yozuv topilmadi' });

    await dbRun(`DELETE FROM skill_evaluations WHERE id = ?`, [req.params.id]);
    const averages = await recalculateStudentSkillsFromEvaluations(ev.student_id);

    res.json({ message: 'Baho yozuvi o‘chirildi va o‘rtacha ball qayta hisoblandi!', averages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.put('/api/admin/skills/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    const averages = await recordAndRecalculateSkills(
      req.params.id,
      req.body,
      req.user.full_name || req.user.username || 'admin'
    );
    if (typeof notifySkillsUpdated === 'function') {
      await notifySkillsUpdated(dbAll, req.params.id, averages).catch(() => {});
    }
    res.json({ message: 'Yangi baho qo‘shildi va o‘rtacha ball hisoblandi!', averages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/skills', authMiddleware, adminOnly, async (req, res) => {
  try {
    const studentId = Number(req.body.student_id);
    if (!studentId) return res.status(400).json({ error: 'O‘quvchi tanlanmagan!' });
    const averages = await recordAndRecalculateSkills(
      studentId,
      req.body,
      req.user.full_name || req.user.username || 'admin'
    );
    if (typeof notifySkillsUpdated === 'function') {
      await notifySkillsUpdated(dbAll, studentId, averages).catch(() => {});
    }
    res.json({ message: 'Yangi baho qo‘shildi va o‘rtacha ball hisoblandi!', averages });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/lessons', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:lessons');
    if (cached) return res.json(cached);

    const rows = await dbAll(`SELECT * FROM lessons ORDER BY id DESC`);
    const mapped = rows.map((l) => ({ ...l, level: normalizeLevel(l.level) }));
    setCachedData('admin:lessons', mapped);
    res.json(mapped);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/lessons', authMiddleware, adminOnly, async (req, res) => {
  try {
    await createLessonRecord(req.body);
    res.json({ message: 'Darslik qo‘shildi' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/lessons/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    await dbRun(`DELETE FROM lessons WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Darslik o‘chirildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/announcements', authMiddleware, async (req, res) => {
  try {
    const cached = getCachedData('common:announcements');
    if (cached) return res.json(cached);

    const rows = await dbAll(`SELECT * FROM announcements ORDER BY id DESC LIMIT 20`);
    setCachedData('common:announcements', rows);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/announcements', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { title, message, target_level } = req.body;
    const cleanLvl = normalizeLevel(target_level);
    await dbRun(
      `INSERT INTO announcements (title, message, target_level, created_at) VALUES (?, ?, ?, ?)`,
      [title, message, cleanLvl, nowFormatted()]
    );
    res.json({ message: 'E’lon joylandi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/announcements/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    await dbRun(`DELETE FROM announcements WHERE id = ?`, [req.params.id]);
    res.json({ message: 'E’lon o‘chirildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/schedules', authMiddleware, async (req, res) => {
  try {
    const cached = getCachedData('common:schedules');
    if (cached) return res.json(cached);

    const rows = await dbAll(`SELECT * FROM schedules ORDER BY id DESC`);
    setCachedData('common:schedules', rows);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/schedules', authMiddleware, adminOnly, async (req, res) => {
  try {
    const { group_name, level, day_of_week, lesson_time, room_or_teacher } = req.body;
    const normLevel = normalizeLevel(level);
    const normGroup = normalizeGroupCode(group_name, normLevel);
    await dbRun(
      `INSERT INTO schedules (group_name, level, day_of_week, lesson_time, room_or_teacher)
       VALUES (?, ?, ?, ?, ?)`,
      [normGroup, normLevel, day_of_week, lesson_time, room_or_teacher]
    );
    res.json({ message: 'Dars jadvali qo‘shildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.delete('/api/admin/schedules/:id', authMiddleware, adminOnly, async (req, res) => {
  try {
    await dbRun(`DELETE FROM schedules WHERE id = ?`, [req.params.id]);
    res.json({ message: 'Jadval o‘chirildi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/admin/assignments', authMiddleware, adminOnly, async (req, res) => {
  try {
    const cached = getCachedData('admin:assignments');
    if (cached) return res.json(cached);

    const assignmentsRaw = await dbAll(`SELECT * FROM assignments ORDER BY id DESC`);
    const assignments = assignmentsRaw.map((a) => ({ ...a, level: normalizeLevel(a.level) }));
    const submissions = await dbAll(
      `SELECT sub.*, u.full_name, u.level, a.title as assignment_title
       FROM assignment_submissions sub
       JOIN users u ON u.id = sub.student_id
       JOIN assignments a ON a.id = sub.assignment_id
       ORDER BY sub.id DESC`
    );
    const payload = { assignments, submissions };
    setCachedData('admin:assignments', payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/assignments', authMiddleware, adminOnly, async (req, res) => {
  try {
    await createAssignmentRecord(req.body);
    res.json({ message: 'Vazifa yaratildi' });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
});

app.delete('/api/admin/assignments/:id', authMiddleware, adminOnly, async (req, res) => {
  const client = await pool.connect();
  try {
    const id = req.params.id;
    await client.query('BEGIN');
    await dbRun(`DELETE FROM assignment_submissions WHERE assignment_id = ?`, [id], client);
    await dbRun(`DELETE FROM assignments WHERE id = ?`, [id], client);
    await client.query('COMMIT');
    res.json({ message: 'Topshiriq o‘chirildi' });
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    res.status(500).json({ error: err.message });
  } finally {
    client.release();
  }
});

async function handleAdminGradeSubmission(req, res) {
  try {
    const { grade, teacher_feedback } = req.body;
    const cleanGrade = clampScore(grade);
    const fb = teacher_feedback || '';
    await dbRun(
      `UPDATE assignment_submissions SET grade = ?, teacher_feedback = ? WHERE id = ?`,
      [cleanGrade, fb, req.params.id]
    );
    if (typeof notifyHomeworkGraded === 'function') {
      await notifyHomeworkGraded(dbAll, req.params.id, cleanGrade, fb).catch(() => {});
    }
    res.json({ message: 'Vazifa baholandi' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

app.put('/api/admin/submissions/:id/grade', authMiddleware, adminOnly, handleAdminGradeSubmission);
app.post('/api/admin/submissions/:id/grade', authMiddleware, adminOnly, handleAdminGradeSubmission);

// ==========================================
// ADMIN: SMS • TELEGRAM BOT • APK XABAR YUBORISH
// ==========================================

app.get('/api/admin/sms/logs', authMiddleware, adminOnly, async (req, res) => {
  try {
    const rows = await dbAll(`SELECT * FROM sms_logs ORDER BY id DESC LIMIT 100`);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/admin/sms/send', authMiddleware, adminOnly, async (req, res) => {
  try {
    const {
      message,
      target_type = 'all_students',
      group_name = '',
      student_id = null,
      send_telegram = true,
      send_apk = true
    } = req.body || {};

    const cleanMsg = String(message || '').trim();
    if (!cleanMsg) {
      return res.status(400).json({ error: 'Xabar matni bo‘sh!' });
    }

    let targetLabel = 'Barcha o‘quvchilar';
    let targetStudents = [];

    if (target_type === 'group' && group_name) {
      targetLabel = `Guruh: ${group_name}`;
      targetStudents = await dbAll(
        `SELECT id, full_name, parent_chat_id, fcm_token FROM users WHERE role = 'student' AND group_name ILIKE ?`,
        [`%${String(group_name).trim()}%`]
      );
    } else if (target_type === 'student' && student_id) {
      const st = await dbGet(
        `SELECT id, full_name, parent_chat_id, fcm_token FROM users WHERE id = ? AND role = 'student'`,
        [Number(student_id)]
      );
      if (st) {
        targetLabel = st.full_name;
        targetStudents = [st];
      }
    } else {
      targetStudents = await dbAll(
        `SELECT id, full_name, parent_chat_id, fcm_token FROM users WHERE role = 'student'`
      );
    }

    const channelsList = [];
    if (send_telegram) channelsList.push('Telegram Bot');
    if (send_apk) channelsList.push('APK App');

    const createdAt = nowFormatted();
    const senderName = req.user.full_name || req.user.username || 'Admin';

    await dbRun(
      `INSERT INTO sms_logs (target_type, target_label, channels, message, sent_by, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [target_type, targetLabel, channelsList.join(' + '), cleanMsg, senderName, createdAt]
    );

    const smsPayload = {
      id: Date.now(),
      sender_name: `${senderName} (${targetLabel})`,
      sender_role: 'admin',
      message: cleanMsg,
      created_at: createdAt
    };

    if (send_telegram) {
      forwardChatSmsToTelegram(smsPayload).catch(() => {});
    }
    if (send_apk) {
      forwardChatSmsToApk(smsPayload).catch(() => {});
      broadcastChatEvent({
        type: 'sms_notification',
        target_type,
        group_name,
        student_id,
        notification: {
          title: `Empower Academy • ${targetLabel}`,
          body: cleanMsg,
          created_at: createdAt
        }
      });
    }

    res.json({
      message: `Xabar yuborildi (${targetStudents.length} ta o‘quvchi bazasi bo‘yicha)!`
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// STUDENT MARSHRUTLARI (RASMNI IKKINCHI BAZAGA YUKLASH)
// ==========================================

async function handleStudentPhotoUpload(req, res) {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Faqat o‘quvchilar uchun!' });
    }
    await ensureUserExtraColumns();
    const studentId = req.user.id;
    const student = await dbGet(
      `SELECT id, photo_url FROM users WHERE id = ? AND role = 'student'`,
      [studentId]
    );
    if (!student) {
      return res.status(404).json({ error: 'O‘quvchi topilmadi!' });
    }

    const { photo_base64, photo_url, avatar_url, photo_name } = req.body || {};
    const savedPhotoUrl = await saveBase64File(
      photo_base64 || photo_url || avatar_url || '',
      'student',
      photo_name
    );
    if (!savedPhotoUrl) {
      return res.status(400).json({ error: 'Rasm fayli topilmadi yoki yaroqsiz!' });
    }

    await dbRun(
      `UPDATE users SET photo_url = ?, photo_locked = FALSE WHERE id = ? AND role = 'student'`,
      [savedPhotoUrl, studentId]
    );

    res.json({
      message: 'Profil rasmi muvaffaqiyatli yangilandi!',
      photo_url: savedPhotoUrl,
      photo_locked: false
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

app.post('/api/student/photo', authMiddleware, handleStudentPhotoUpload);
app.post('/api/student/avatar', authMiddleware, handleStudentPhotoUpload);

app.post('/api/student/assignments/:id/submit', authMiddleware, async (req, res) => {
  try {
    if (req.user.role !== 'student') {
      return res.status(403).json({ error: 'Faqat o‘quvchilar javob yubora oladi!' });
    }
    const { answer_text, answer_url } = req.body;
    const assignmentId = req.params.id;
    const studentId = req.user.id;

    if ((!answer_text || !answer_text.trim()) && (!answer_url || !answer_url.trim())) {
      return res.status(400).json({ error: 'Javob matni yoki havola kiriting!' });
    }

    const existing = await dbGet(
      `SELECT id FROM assignment_submissions WHERE assignment_id = ? AND student_id = ?`,
      [assignmentId, studentId]
    );
    if (existing) {
      return res.status(400).json({ error: 'Siz bu vazifaga allaqachon javob yuborgansiz!' });
    }

    await dbRun(
      `INSERT INTO assignment_submissions (assignment_id, student_id, answer_text, answer_url, submitted_at)
       VALUES (?, ?, ?, ?, ?)`,
      [assignmentId, studentId, (answer_text || '').trim(), (answer_url || '').trim(), nowFormatted()]
    );
    res.json({ message: 'Javobingiz qabul qilindi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/student/change-password', authMiddleware, async (req, res) => {
  try {
    const { old_password, current_password, new_password } = req.body;
    const oldPass = old_password || current_password;
    if (!new_password || new_password.length < 4) {
      return res.status(400).json({ error: 'Yangi parol kamida 4 belgidan iborat bo‘lsin' });
    }

    const user = await dbGet(`SELECT * FROM users WHERE id = ?`, [req.user.id]);
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });
    if (!bcrypt.compareSync(oldPass, user.password)) {
      return res.status(400).json({ error: 'Eski parol noto‘g‘ri' });
    }

    await dbRun(`UPDATE users SET password = ? WHERE id = ?`, [bcrypt.hashSync(new_password, 10), req.user.id]);
    res.json({ message: 'Parol muvaffaqiyatli yangilandi!' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.get('/api/student/dashboard', authMiddleware, async (req, res) => {
  try {
    const studentId = req.user.id;
    const cacheKey = `student:dashboard:${studentId}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    await ensureUserExtraColumns();

    const student = await dbGet(`SELECT * FROM users WHERE id = ? AND role = 'student'`, [studentId]);
    if (!student) return res.status(404).json({ error: 'O‘quvchi topilmadi' });

    const normStudentLevel = normalizeLevel(student.level);
    const normStudentGroup = normalizeGroupCode(student.group_name, normStudentLevel);
    const isPhotoLocked = false;

    const allStudents = await dbAll(
      `SELECT id, full_name, level, group_name, photo_url,
              grammar, listening, reading, vocabulary, writing, speaking
       FROM users WHERE role = 'student'`
    );
    const gradedMap = await getGradedSubmissionsByStudentMap();

    const myScoreInfo = calcStudentOverallScore(student, gradedMap.get(studentId) || []);
    const myAvg = myScoreInfo.overallScore;

    const rankingList = allStudents
      .map((s) => {
        const info = calcStudentOverallScore(s, gradedMap.get(s.id) || []);
        const sLvl = normalizeLevel(s.level);
        return {
          ...s,
          level: sLvl,
          group_name: normalizeGroupCode(s.group_name, sLvl),
          skills_avg: info.skillsAvg,
          homework_avg: info.homeworkAvg,
          avg_score: info.overallScore
        };
      })
      .sort((a, b) => b.avg_score - a.avg_score);

    const rankIdx = rankingList.findIndex((s) => s.id === studentId);
    const myRank = rankIdx >= 0 ? rankIdx + 1 : rankingList.length + 1;

    const attendanceList = await dbAll(
      `SELECT * FROM attendance WHERE student_id = ? ORDER BY lesson_date DESC`,
      [studentId]
    );
    const totalClasses = attendanceList.length;
    const attendedClasses = attendanceList.filter((a) => a.status === 'present').length;
    const attendanceRate = totalClasses > 0 ? Math.round((attendedClasses / totalClasses) * 100) : 0;

    const [
      transactions,
      lessons,
      announcements,
      schedules,
      assignments,
      submissions,
      skillEvaluations,
      myMonthlyRaw,
      yearlyTopRaw
    ] = await Promise.all([
      dbAll(`SELECT * FROM transactions WHERE student_id = ? ORDER BY created_at DESC`, [studentId]),
      dbAll(`SELECT * FROM lessons WHERE level = ? OR level = 'ALL' ORDER BY id DESC`, [normStudentLevel]),
      dbAll(`SELECT * FROM announcements WHERE target_level = ? OR target_level = 'ALL' ORDER BY id DESC`, [normStudentLevel]),
      dbAll(`SELECT * FROM schedules WHERE level = ? OR group_name = ? ORDER BY id DESC`, [normStudentLevel, normStudentGroup]),
      dbAll(`SELECT * FROM assignments WHERE level = ? OR level = 'ALL' ORDER BY id DESC`, [normStudentLevel]),
      dbAll(
        `SELECT sub.*, a.title as assignment_title
         FROM assignment_submissions sub
         LEFT JOIN assignments a ON a.id = sub.assignment_id
         WHERE sub.student_id = ? ORDER BY sub.id DESC`,
        [studentId]
      ),
      dbAll(
        `SELECT id, grammar, listening, reading, vocabulary, writing, speaking, created_by, created_at
         FROM skill_evaluations WHERE student_id = ? ORDER BY id DESC`,
        [studentId]
      ),
      dbAll(
        `SELECT * FROM monthly_closings WHERE student_id = ? ORDER BY month_key ASC`,
        [studentId]
      ),
      dbAll(
        `SELECT student_id, MAX(full_name) as full_name, MAX(level) as level,
                ROUND(AVG(avg_score)::numeric, 1) as yearly_avg,
                MAX(avg_score) as best_score
         FROM monthly_closings
         GROUP BY student_id
         ORDER BY yearly_avg DESC, best_score DESC`
      )
    ]);

    const yearlyTopList = yearlyTopRaw.map((yl) => ({
      ...yl,
      level: normalizeLevel(yl.level)
    }));

    const myMonthlyParsed = myMonthlyRaw.map(parseClosingRow);
    const myMonthlyHistory = myMonthlyParsed.map((m) => ({
      month_key: m.month_key,
      avg_score: m.avg_score,
      attendance_percent: m.attendance_percent
    }));
    const monthlyClosings = myMonthlyParsed.map((m) => ({
      month_key: m.month_key,
      avg_score: m.avg_score,
      avg_attendance: m.attendance_percent,
      total_debt: m.debt_amount,
      closed_at: m.closed_at
    }));
    const lastClosedMonthReport = myMonthlyParsed.length > 0
      ? myMonthlyParsed[myMonthlyParsed.length - 1]
      : null;

    const gradeHistory = [];
    for (const ev of skillEvaluations) {
      for (const key of SKILL_KEYS) {
        if (ev[key] !== null && ev[key] !== undefined && String(ev[key]).trim() !== '') {
          gradeHistory.push({
            date: ev.created_at || '-',
            subject: SKILL_LABELS[key],
            category: 'Ko‘nikma',
            score: Number(ev[key]) || 0,
            by: ev.created_by || 'O‘qituvchi'
          });
        }
      }
    }
    for (const sub of submissions) {
      if (sub.grade !== null && sub.grade !== undefined && String(sub.grade).trim() !== '') {
        gradeHistory.push({
          date: sub.submitted_at || '-',
          subject: sub.assignment_title || 'Uyga vazifa',
          category: 'Uyga vazifa',
          score: Number(sub.grade) || 0,
          by: 'O‘qituvchi / Admin'
        });
      }
    }
    gradeHistory.sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const prevMonth = myMonthlyHistory.length > 0 ? myMonthlyHistory[myMonthlyHistory.length - 1] : null;
    const improvement = prevMonth ? Number((myAvg - Number(prevMonth.avg_score || 0)).toFixed(1)) : 0;

    const payload = {
      student: {
        id: student.id,
        full_name: student.full_name,
        level: normStudentLevel,
        group_name: normStudentGroup,
        photo_url: student.photo_url || null,
        photo_locked: isPhotoLocked,
        balance: student.balance,
        monthly_fee: student.monthly_fee,
        grammar: student.grammar,
        listening: student.listening,
        reading: student.reading,
        vocabulary: student.vocabulary,
        writing: student.writing,
        speaking: student.speaking
      },
      attendanceSummary: {
        percent: attendanceRate,
        presentCount: attendedClasses,
        totalCount: totalClasses
      },
      performanceSummary: {
        avgScore: myAvg,
        skillsAvg: myScoreInfo.skillsAvg,
        homeworkAvg: myScoreInfo.homeworkAvg,
        gradedHomeworkCount: myScoreInfo.gradedHomeworkCount,
        improvement,
        skillsTracked: 6
      },
      myRank,
      avgScore: myAvg,
      rankingList,
      attendance: attendanceList,
      transactions,
      lessons,
      announcements,
      schedules,
      assignments,
      submissions,
      gradeHistory,
      myMonthlyHistory,
      monthlyClosings,
      student_reports: myMonthlyParsed,
      lastClosedMonthReport,
      yearlyTopList,
      levels: ACADEMY_LEVELS
    };
    setCachedData(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ==========================================
// UMUMIY CHAT (IKKINCHI BAZADA SAQLANADI + KESH BILAN)
// ==========================================

async function handleGetChatMessages(req, res) {
  try {
    await ensureChatTable();
    const afterId = Math.max(0, Number(req.query.afterId || 0) || 0);
    const clientClearSeq = Math.max(0, Number(req.query.clearSeq || 0) || 0);

    const cacheKey = `chat:messages:${afterId}:${clientClearSeq}`;
    const cached = getCachedData(cacheKey);
    if (cached) return res.json(cached);

    const chatState = await getChatState();

    let rows;
    if (afterId > 0) {
      rows = await mediaDbAll(
        `SELECT id, sender_id, sender_name, sender_role, photo_url, message, created_at
         FROM general_chat_messages
         WHERE id > ?
         ORDER BY id ASC
         LIMIT 100`,
        [afterId]
      );
    } else {
      const latest = await mediaDbAll(
        `SELECT id, sender_id, sender_name, sender_role, photo_url, message, created_at
         FROM general_chat_messages
         ORDER BY id DESC
         LIMIT 80`
      );
      rows = Array.isArray(latest) ? latest.reverse() : [];
    }

    const safeRows = rows || [];
    const notifications = afterId > 0
      ? safeRows.map((m) => ({
          id: m.id,
          title: `SMS • ${m.sender_name}`,
          body: m.message,
          sender_name: m.sender_name,
          sender_role: m.sender_role,
          created_at: m.created_at
        }))
      : [];

    const payload = {
      messages: safeRows,
      notifications,
      chat_cleared_seq: chatState.clear_seq,
      chat_cleared_at: chatState.cleared_at,
      chat_cleared_by: chatState.cleared_by,
      history_was_cleared: clientClearSeq > 0 && chatState.clear_seq > clientClearSeq
    };
    setCachedData(cacheKey, payload);
    res.json(payload);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function handlePostChatMessage(req, res) {
  try {
    await ensureChatTable();
    const rawMsg = String(req.body?.message ?? req.body?.text ?? '').trim();
    if (!rawMsg) {
      return res.status(400).json({ error: 'Xabar matni bo‘sh bo‘lmasligi kerak!' });
    }

    const message = rawMsg.slice(0, 1000);
    const senderId = req.user?.id || null;
    const rawRole = String(req.user?.role || 'student').toLowerCase();
    const senderRole = ['admin', 'teacher', 'student'].includes(rawRole) ? rawRole : 'student';

    let senderName = String(req.body?.sender_name || req.user?.full_name || req.user?.username || '').trim();
    let photoUrl = null;

    if (senderId) {
      const u = await dbGet(
        `SELECT full_name, photo_url FROM users WHERE id = ?`,
        [senderId]
      );
      if (u?.full_name) senderName = u.full_name;
      if (u?.photo_url) photoUrl = u.photo_url;
    }

    if (!senderName) senderName = 'Foydalanuvchi';
    senderName = senderName.slice(0, 80);

    const createdAt = nowFormatted();
    const inserted = await mediaDbRun(
      `INSERT INTO general_chat_messages (sender_id, sender_name, sender_role, photo_url, message, created_at)
       VALUES (?, ?, ?, ?, ?, ?) RETURNING *`,
      [senderId, senderName, senderRole, photoUrl, message, createdAt]
    );

    const createdRow = inserted.rows && inserted.rows[0] ? inserted.rows[0] : {
      id: inserted.lastID,
      sender_id: senderId,
      sender_name: senderName,
      sender_role: senderRole,
      photo_url: photoUrl,
      message,
      created_at: createdAt
    };

    const chatState = await getChatState();

    broadcastChatEvent({
      type: 'new_chat_message',
      message: createdRow,
      notification: {
        id: createdRow.id,
        title: `SMS • ${createdRow.sender_name}`,
        body: createdRow.message,
        sender_name: createdRow.sender_name,
        sender_role: createdRow.sender_role,
        created_at: createdRow.created_at
      }
    });

    forwardChatSmsToTelegram(createdRow).catch(() => {});
    forwardChatSmsToApk(createdRow).catch(() => {});

    res.status(201).json({
      message: createdRow,
      chat_cleared_seq: chatState.clear_seq,
      notification: {
        id: createdRow.id,
        title: `SMS • ${createdRow.sender_name}`,
        body: createdRow.message,
        created_at: createdRow.created_at
      }
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

async function handleClearChatHistory(req, res) {
  try {
    await ensureChatTable();
    const clearedAt = nowFormatted();
    const actor = req.user?.full_name || req.user?.username || 'Admin';

    await mediaDbRun(`DELETE FROM general_chat_messages`);
    await mediaDbRun(
      `UPDATE general_chat_state
       SET clear_seq = clear_seq + 1, cleared_at = ?, cleared_by = ?
       WHERE id = 1`,
      [clearedAt, actor]
    );
    await dbRun(
      `INSERT INTO history_clear_logs (section_key, cleared_by, cleared_at) VALUES (?, ?, ?)`,
      ['chat', actor, clearedAt]
    );

    const chatState = await getChatState();
    broadcastChatEvent({
      type: 'chat_cleared',
      clear_seq: chatState.clear_seq,
      cleared_at: clearedAt,
      cleared_by: actor
    });

    const botToken = process.env.TELEGRAM_BOT_TOKEN || botModule.TELEGRAM_BOT_TOKEN || '';
    const envChatId = process.env.TELEGRAM_CHAT_ID || process.env.TELEGRAM_ADMIN_CHAT_ID || botModule.TELEGRAM_CHAT_ID || '';
    if (botToken && String(envChatId).trim() && typeof fetch === 'function') {
      fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: String(envChatId).trim(),
          text: `🧹 <b>${escapeHtml(actor)}</b> umumiy chat tarixini hamma uchun tozalandi (<code>${escapeHtml(clearedAt)}</code>).`,
          parse_mode: 'HTML'
        })
      }).catch(() => {});
    }

    res.json({
      ok: true,
      cleared: true,
      message: 'Umumiy chat tarixi hamma uchun tozalandi!',
      chat_cleared_seq: chatState.clear_seq,
      cleared_at: clearedAt
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

function handleChatStream(req, res) {
  const token = String(req.query.token || '').trim();
  if (!token) {
    return res.status(401).json({ error: 'Token yo‘q' });
  }
  try {
    jwt.verify(token, JWT_SECRET);
  } catch (_) {
    return res.status(401).json({ error: 'Token yaroqsiz' });
  }

  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  res.write(`data: ${JSON.stringify({ type: 'connected' })}\n\n`);
  chatSseClients.add(res);

  const keepAlive = setInterval(() => {
    try {
      res.write(`: ping\n\n`);
    } catch (_) {
      clearInterval(keepAlive);
      chatSseClients.delete(res);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(keepAlive);
    chatSseClients.delete(res);
  });
}

app.get('/api/chat/messages', authMiddleware, handleGetChatMessages);
app.post('/api/chat/messages', authMiddleware, handlePostChatMessage);
app.delete('/api/chat/messages', authMiddleware, adminOnly, handleClearChatHistory);
app.post('/api/chat/clear', authMiddleware, adminOnly, handleClearChatHistory);

app.get('/api/chat/common', authMiddleware, handleGetChatMessages);
app.post('/api/chat/common', authMiddleware, handlePostChatMessage);
app.delete('/api/chat/common', authMiddleware, adminOnly, handleClearChatHistory);
app.get('/api/chat/stream', handleChatStream);

app.get('/api/app/chat/messages', authMiddleware, async (req, res) => {
  try {
    await ensureChatTable();
    const rows = await mediaDbAll(
      `SELECT id, sender_id, sender_name, sender_role, photo_url, message, created_at
       FROM general_chat_messages
       WHERE sender_role = 'student' OR message LIKE '[APP]%'
       ORDER BY id DESC LIMIT 60`
    );
    res.json({ messages: (rows || []).reverse() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

app.post('/api/app/chat/messages', authMiddleware, handlePostChatMessage);

async function startServer() {
  try {
    await initDb();
    console.log('PostgreSQL (asosiy + media) muvaffaqiyatli tayyorlandi.');
  } catch (err) {
    console.error('Baza tayyorlashda xatolik:', err);
  }

  try {
    if (typeof startEmpowerBot === 'function') {
      startEmpowerBot({ dbGet, dbRun, dbAll });
    }
  } catch (err) {
    console.error('Telegram botni ishga tushirishda xatolik:', err);
  }

  app.listen(PORT, () => {
    console.log(`Server ishga tushdi: http://localhost:${PORT}`);

    const renderUrl = process.env.RENDER_EXTERNAL_URL;
    if (renderUrl && typeof fetch === 'function') {
      setInterval(() => {
        fetch(`${renderUrl.replace(/\/+$/, '')}/mobile`).catch(() => {});
      }, 10 * 60 * 1000);
    }
  });
}

startServer();
