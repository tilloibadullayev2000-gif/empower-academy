const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.DATABASE_URL && !process.env.DATABASE_URL.includes('localhost')
      ? { rejectUnauthorized: false }
      : false
});

function nowFormatted() {
  const d = new Date(Date.now() + 5 * 3600 * 1000);
  return d.toISOString().replace('T', ' ').slice(0, 19);
}

async function initPostgresDb() {
  await pool.query(`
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

  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_url TEXT`).catch(() => {});
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS photo_locked BOOLEAN DEFAULT FALSE`).catch(() => {});
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS phone TEXT`).catch(() => {});
  await pool.query(`ALTER TABLE users ADD COLUMN IF NOT EXISTS parent_chat_id TEXT`).catch(() => {});

  const adminRes = await pool.query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
  if (adminRes.rows.length === 0) {
    const adminPass = bcrypt.hashSync('admin123', 10);
    await pool.query(
      `INSERT INTO users (full_name, username, password, role, level, group_name, created_at)
       VALUES ($1, $2, $3, 'admin', 'ALL', 'Administration', $4)`,
      ['Asosiy Admin', 'admin', adminPass, nowFormatted()]
    );
  }
}

initPostgresDb().catch((err) => {
  console.error('db.js PostgreSQL ulanish xatoligi:', err.message);
});

module.exports = pool;
