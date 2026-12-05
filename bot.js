const bcrypt = require('bcryptjs');

const BOT_TOKEN = (
  process.env.TELEGRAM_BOT_TOKEN || '8799341728:AAFM36nmFkyal6vpzZvrntpSY4Tfo9z76Jw'
).trim();
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

async function tgRequest(method, payload) {
  try {
    const res = await fetch(`${TG_API}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json();
    if (!data.ok) {
      console.error(`Telegram API (${method}) xato:`, data.description);
      return null;
    }
    return data.result;
  } catch (err) {
    console.error(`Telegram so‘rov xatosi (${method}):`, err.message);
    return null;
  }
}

async function sendParentMessage(chatId, htmlText) {
  if (!chatId) return;
  await tgRequest('sendMessage', {
    chat_id: chatId,
    text: htmlText,
    parse_mode: 'HTML'
  });
}

function formatStatusLabel(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'present') return 'keldi ✅';
  if (s === 'excused') return 'sababli qatnashmadi ℹ️';
  return 'kelmadi ❌';
}

async function notifyAttendanceChange(dbAll, studentId, lessonDate, status) {
  if (!studentId) return;
  const rows = await dbAll(
    `SELECT id, full_name, level, group_name, parent_chat_id FROM users WHERE id = ? AND role = 'student'`,
    [studentId]
  );
  const st = rows[0];
  if (!st || !st.parent_chat_id) return;

  const statusText = formatStatusLabel(status);
  const msg =
    status === 'present'
      ? `🎄 <b>Empower Academy — Davomat</b>\n` +
        `Bugun (<b>${lessonDate}</b>) darsga o‘g‘lingiz/qizingiz <b>${st.full_name}</b> <b>keldi</b>.\n` +
        `Guruh: <b>${st.group_name || '-'}</b> (${st.level || '-'})`
      : `🔔 <b>Empower Academy — Davomat</b>\n` +
        `Sana: <b>${lessonDate}</b>\n` +
        `O‘quvchi: <b>${st.full_name}</b>\n` +
        `Holati: <b>${statusText}</b>\n` +
        `Guruh: <b>${st.group_name || '-'}</b> (${st.level || '-'})`;

  await sendParentMessage(st.parent_chat_id, msg);
}

async function notifyBalanceChange(dbAll, studentId, type, amount) {
  if (!studentId) return;
  const rows = await dbAll(
    `SELECT id, full_name, group_name, balance, parent_chat_id FROM users WHERE id = ? AND role = 'student'`,
    [studentId]
  );
  const st = rows[0];
  if (!st || !st.parent_chat_id) return;

  const sign = type === 'deposit' ? '+' : '-';
  const actionLabel = type === 'deposit' ? 'Hisob to‘ldirildi 💳' : 'Hisobdan yechildi 📉';
  const msg =
    `<b>${actionLabel} — Empower Academy</b>\n` +
    `O‘quvchi: <b>${st.full_name}</b> (${st.group_name || '-'})\n` +
    `Summa: <b>${sign}${Number(amount || 0).toLocaleString()} so‘m</b>\n` +
    `Joriy balans: <b>${Number(st.balance || 0).toLocaleString()} so‘m</b>`;

  await sendParentMessage(st.parent_chat_id, msg);
}

async function notifySkillsUpdated(dbAll, studentId, averages) {
  if (!studentId) return;
  const rows = await dbAll(
    `SELECT id, full_name, group_name, parent_chat_id FROM users WHERE id = ? AND role = 'student'`,
    [studentId]
  );
  const st = rows[0];
  if (!st || !st.parent_chat_id) return;

  const vals = [
    averages.grammar,
    averages.listening,
    averages.reading,
    averages.vocabulary,
    averages.writing,
    averages.speaking
  ].map((v) => Number(v) || 0);
  const avg = Math.round(vals.reduce((a, b) => a + b, 0) / 6);

  const msg =
    `🏆 <b>Bilim natijasi yangilandi — Empower Academy</b>\n` +
    `O‘quvchi: <b>${st.full_name}</b> (${st.group_name || '-'})\n` +
    `O‘rtacha ball: <b>${avg}%</b>\n` +
    `Grammar: <b>${vals[0]}%</b> | Listening: <b>${vals[1]}%</b> | Reading: <b>${vals[2]}%</b>\n` +
    `Vocabulary: <b>${vals[3]}%</b> | Writing: <b>${vals[4]}%</b> | Speaking: <b>${vals[5]}%</b>`;

  await sendParentMessage(st.parent_chat_id, msg);
}

async function notifyHomeworkGraded(dbAll, submissionId, grade, feedback) {
  if (!submissionId) return;
  const rows = await dbAll(
    `SELECT sub.student_id, a.title AS assignment_title, u.full_name, u.group_name, u.parent_chat_id
     FROM assignment_submissions sub
     JOIN users u ON u.id = sub.student_id
     LEFT JOIN assignments a ON a.id = sub.assignment_id
     WHERE sub.id = ?`,
    [submissionId]
  );
  const info = rows[0];
  if (!info || !info.parent_chat_id) return;

  const fbLine = feedback && String(feedback).trim() ? `\nIzoh: <i>${String(feedback).trim()}</i>` : '';
  const msg =
    `📝 <b>Uyga vazifa baholandi — Empower Academy</b>\n` +
    `O‘quvchi: <b>${info.full_name}</b> (${info.group_name || '-'})\n` +
    `Topshiriq: <b>${info.assignment_title || 'Uyga vazifa'}</b>\n` +
    `Baho: <b>${Number(grade) || 0}%</b>${fbLine}`;

  await sendParentMessage(info.parent_chat_id, msg);
}

function startEmpowerBot({ dbGet, dbRun, dbAll }) {
  let offset = 0;
  let running = false;

  async function processMessage(msg) {
    if (!msg || !msg.text || !msg.chat) return;
    const chatId = String(msg.chat.id);
    const text = msg.text.trim();

    if (text === '/start') {
      await sendParentMessage(
        chatId,
        `🎄 <b>Empower Academy — Ota-onalar Nazorat Boti</b>\n\n` +
          `Farzandingiz davomati (keldi/kelmadi), balansi va baholarini Telegram orqali kuzatish uchun saytdagi <b>login</b> va <b>parol</b>ni quyidagi ko‘rinishda yuboring:\n\n` +
          `<code>login parol</code>\n\n` +
          `Masalan: <code>ali 12345</code>`
      );
      return;
    }

    if (text === '/unlink' || text === '/chiqish') {
      await dbRun(`UPDATE users SET parent_chat_id = NULL WHERE parent_chat_id = ?`, [chatId]);
      await sendParentMessage(chatId, `🔌 Nazorat uzildi. Qayta ulash uchun <code>login parol</code> yuboring.`);
      return;
    }

    const parts = text.split(/\s+/);
    if (parts.length === 2) {
      const [username, password] = parts;
      const student = await dbGet(
        `SELECT id, full_name, username, password, level, group_name, balance, grammar, listening, reading, vocabulary, writing, speaking
         FROM users WHERE username = ? AND role = 'student'`,
        [username]
      );

      if (!student || !bcrypt.compareSync(password, student.password)) {
        await sendParentMessage(chatId, `❌ Login yoki parol noto‘g‘ri. Qayta urinib ko‘ring.`);
        return;
      }

      await dbRun(`UPDATE users SET parent_chat_id = ? WHERE id = ?`, [chatId, student.id]);

      const avg = Math.round(
        (Number(student.grammar || 0) +
          Number(student.listening || 0) +
          Number(student.reading || 0) +
          Number(student.vocabulary || 0) +
          Number(student.writing || 0) +
          Number(student.speaking || 0)) / 6
      );

      await sendParentMessage(
        chatId,
        `✅ <b>Muvaffaqiyatli ulandi!</b>\n\n` +
          `O‘quvchi: <b>${student.full_name}</b>\n` +
          `Guruh: <b>${student.group_name || '-'}</b> (${student.level || '-'})\n` +
          `Joriy balans: <b>${Number(student.balance || 0).toLocaleString()} so‘m</b>\n` +
          `O‘rtacha bilim balli: <b>${avg}%</b>\n\n` +
          `Endi saytdan davomat, balans yoki baho kiritilganda shu yerga xabar keladi.`
      );
      return;
    }

    await sendParentMessage(
      chatId,
      `ℹ️ Ulanish uchun <code>login parol</code> formatida yuboring (masalan: <code>ali 12345</code>) yoki uzish uchun <code>/unlink</code> buyrug‘ini bering.`
    );
  }

  async function pollLoop() {
    if (running) return;
    running = true;
    while (true) {
      try {
        const res = await fetch(`${TG_API}/getUpdates?timeout=25&offset=${offset}`);
        const data = await res.json();
        if (data.ok && Array.isArray(data.result)) {
          for (const upd of data.result) {
            offset = upd.update_id + 1;
            if (upd.message) {
              await processMessage(upd.message);
            }
          }
        }
      } catch (_) {
        await new Promise((r) => setTimeout(r, 3000));
      }
    }
  }

  pollLoop();
  console.log('Empower Academy Telegram nazorat boti ishga tushdi.');
}

module.exports = {
  startEmpowerBot,
  notifyAttendanceChange,
  notifyBalanceChange,
  notifySkillsUpdated,
  notifyHomeworkGraded
};
