const bcrypt = require('bcryptjs');

const BOT_TOKEN = (
  process.env.TELEGRAM_BOT_TOKEN || '8799341728:AAFM36nmFkyal6vpzZvrntpSY4Tfo9z76Jw'
).trim();
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;
// Saytingiz manzili (Mini App uchun keyingi bosqichda kerak bo'ladi)
const WEB_APP_URL = (process.env.WEB_APP_URL || '').trim();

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

function getMainKeyboard() {
  const keyboard = [
    [{ text: '📊 Davomat' }, { text: '💳 Balans' }],
    [{ text: '🏆 Baholar & Reyting' }, { text: '📝 Uyga vazifalar' }],
    [{ text: '📅 Dars jadvali' }, { text: '📢 E’lonlar' }],
    [{ text: '👤 Mening profilim' }, { text: '🔌 Chiqish' }]
  ];

  // Agar sayt manzili kiritilgan bo'lsa, Mini App tugmasini ham qo'shamiz
  if (WEB_APP_URL && WEB_APP_URL.startsWith('https://')) {
    keyboard.unshift([{ text: '🌐 Shaxsiy kabinetni ochish', web_app: { url: WEB_APP_URL } }]);
  }

  return {
    keyboard,
    resize_keyboard: true,
    persistent: true
  };
}

async function sendParentMessage(chatId, htmlText, withKeyboard = false) {
  if (!chatId) return;
  const payload = {
    chat_id: chatId,
    text: htmlText,
    parse_mode: 'HTML'
  };
  if (withKeyboard) {
    payload.reply_markup = getMainKeyboard();
  }
  await tgRequest('sendMessage', payload);
}

function formatStatusLabel(status) {
  const s = String(status || '').trim().toLowerCase();
  if (s === 'present') return 'keldi ✅';
  if (s === 'excused') return 'sababli qatnashmadi ℹ️';
  return 'kelmadi ❌';
}

// ==========================================
// SERVER.JS DAN CHAQRILADIGAN BILDIRISHNOMALAR
// ==========================================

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
        `Bugun (<b>${lessonDate}</b>) darsga o‘quvchi <b>${st.full_name}</b> <b>keldi</b> ✅\n` +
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

// ==========================================
// BOTNING ASOSIY MANTIQI VA TUGMALAR
// ==========================================

function startEmpowerBot({ dbGet, dbRun, dbAll }) {
  let offset = 0;
  let running = false;

  async function getLinkedStudents(chatId) {
    return await dbAll(
      `SELECT * FROM users WHERE parent_chat_id = ? AND role = 'student' ORDER BY id ASC`,
      [chatId]
    );
  }

  async function processMessage(msg) {
    if (!msg || !msg.text || !msg.chat) return;
    const chatId = String(msg.chat.id);
    const text = msg.text.trim();

    // 1. /start komandasi
    if (text === '/start') {
      const linked = await getLinkedStudents(chatId);
      if (linked.length > 0) {
        const names = linked.map((s) => `<b>${s.full_name}</b>`).join(', ');
        await sendParentMessage(
          chatId,
          `👋 Xush kelibsiz! Sizga ulangan o‘quvchi(lar): ${names}\n\n` +
            `Quyidagi menyu tugmalari orqali ma’lumotlarni ko‘rishingiz mumkin 👇`,
          true
        );
      } else {
        await sendParentMessage(
          chatId,
          `🎄 <b>Empower Academy — Shaxsiy Kabinet Boti</b>\n\n` +
            `Farzandingiz yoki o‘zingizning davomatingiz, balansingiz, baholar va uyga vazifalarni ko‘rish uchun saytdagi <b>login</b> va <b>parol</b>ni quyidagi ko‘rinishda yuboring:\n\n` +
            `<code>login parol</code>\n\n` +
            `Masalan: <code>ali 12345</code>`
        );
      }
      return;
    }

    // 2. Tizimdan chiqish (/unlink yoki tugma)
    if (text === '/unlink' || text === '/chiqish' || text === '🔌 Chiqish') {
      await dbRun(`UPDATE users SET parent_chat_id = NULL WHERE parent_chat_id = ?`, [chatId]);
      await tgRequest('sendMessage', {
        chat_id: chatId,
        text: `🔌 Nazorat uzildi. Qayta ulash uchun <code>login parol</code> yuboring.`,
        parse_mode: 'HTML',
        reply_markup: { remove_keyboard: true }
      });
      return;
    }

    // 3. Login va parol tekshiruvi
    const parts = text.split(/\s+/);
    if (parts.length === 2 && !text.startsWith('📊') && !text.startsWith('💳') && !text.startsWith('🏆') && !text.startsWith('📝') && !text.startsWith('📅') && !text.startsWith('📢') && !text.startsWith('👤')) {
      const [username, password] = parts;
      const student = await dbGet(
        `SELECT * FROM users WHERE username = ? AND role = 'student'`,
        [username]
      );

      if (!student || !bcrypt.compareSync(password, student.password)) {
        await sendParentMessage(chatId, `❌ Login yoki parol noto‘g‘ri. Qayta urinib ko‘ring.`);
        return;
      }

      await dbRun(`UPDATE users SET parent_chat_id = ? WHERE id = ?`, [chatId, student.id]);

      await sendParentMessage(
        chatId,
        `✅ <b>Muvaffaqiyatli ulandi!</b>\n\n` +
          `O‘quvchi: <b>${student.full_name}</b>\n` +
          `Guruh: <b>${student.group_name || '-'}</b> (${student.level || '-'})\n\n` +
          `Pastdagi menyu tugmalaridan foydalanishingiz mumkin 👇`,
        true
      );
      return;
    }

    // Tizimga ulangan o'quvchilarni olish
    const students = await getLinkedStudents(chatId);
    if (students.length === 0) {
      await sendParentMessage(
        chatId,
        `ℹ️ Siz hali birorta o‘quvchiga ulanmagansiz.\nUlanish uchun <code>login parol</code> formatida yuboring (masalan: <code>ali 12345</code>).`
      );
      return;
    }

    // ==========================================
    // MENYU TUGMALARI BO'YICHA JAVOBLAR
    // ==========================================

    // 📊 DAVOMAT
    if (text === '📊 Davomat') {
      for (const st of students) {
        const attList = await dbAll(
          `SELECT lesson_date, status FROM attendance WHERE student_id = ? ORDER BY lesson_date DESC LIMIT 10`,
          [st.id]
        );
        const total = attList.length;
        const present = attList.filter((a) => a.status === 'present').length;
        const rate = total > 0 ? Math.round((present / total) * 100) : 0;

        let lines = `📊 <b>Davomat — ${st.full_name}</b>\n`;
        lines += `Oxirgi ${total} ta darsdan qatnashish: <b>${rate}%</b> (${present}/${total})\n\n`;

        if (total === 0) {
          lines += `<i>Hali davomat yozuvlari yo‘q.</i>`;
        } else {
          for (const a of attList) {
            lines += `• <b>${a.lesson_date}</b> — ${formatStatusLabel(a.status)}\n`;
          }
        }
        await sendParentMessage(chatId, lines, true);
      }
      return;
    }

    // 💳 BALANS
    if (text === '💳 Balans') {
      for (const st of students) {
        const trList = await dbAll(
          `SELECT amount, type, description, created_at FROM transactions WHERE student_id = ? ORDER BY id DESC LIMIT 5`,
          [st.id]
        );
        const bal = Number(st.balance || 0);
        const fee = Number(st.monthly_fee || 0);
        const statusEmoji = bal < 0 ? '🔴 Qarzdorlik bor' : '🟢 Ijobiy';

        let lines = `💳 <b>Balans va To‘lovlar — ${st.full_name}</b>\n\n`;
        lines += `Joriy balans: <b>${bal.toLocaleString()} so‘m</b> (${statusEmoji})\n`;
        lines += `Oylik to‘lov tarifi: <b>${fee.toLocaleString()} so‘m</b>\n\n`;
        lines += `<b>Oxirgi 5 ta amaliyot:</b>\n`;

        if (trList.length === 0) {
          lines += `<i>Hali to‘lovlar tarixi yo‘q.</i>`;
        } else {
          for (const t of trList) {
            const sign = t.type === 'deposit' ? '➕' : '➖';
            const dateStr = t.created_at ? t.created_at.slice(0, 10) : '';
            lines += `${sign} <b>${Number(t.amount).toLocaleString()} so‘m</b> — ${t.description || ''} <i>(${dateStr})</i>\n`;
          }
        }
        await sendParentMessage(chatId, lines, true);
      }
      return;
    }

    // 🏆 BAHOLAR & REYTING
    if (text === '🏆 Baholar & Reyting') {
      const allStudents = await dbAll(
        `SELECT id, full_name, grammar, listening, reading, vocabulary, writing, speaking FROM users WHERE role = 'student'`
      );
      const ranked = allStudents
        .map((s) => {
          const avg = Math.round(
            (Number(s.grammar || 0) +
              Number(s.listening || 0) +
              Number(s.reading || 0) +
              Number(s.vocabulary || 0) +
              Number(s.writing || 0) +
              Number(s.speaking || 0)) / 6
          );
          return { id: s.id, avg };
        })
        .sort((a, b) => b.avg - a.avg);

      for (const st of students) {
        const rankIdx = ranked.findIndex((r) => r.id === st.id);
        const myRank = rankIdx >= 0 ? rankIdx + 1 : '-';
        const myAvg = rankIdx >= 0 ? ranked[rankIdx].avg : 0;

        const lines =
          `🏆 <b>Bilim ko‘rsatkichlari — ${st.full_name}</b>\n\n` +
          `O‘rtacha ball: <b>${myAvg}%</b>\n` +
          `Markazdagi reyting o‘rni: <b>${myRank}-o‘rin</b> (${ranked.length} ta o‘quvchi ichida)\n\n` +
          `📚 Grammar: <b>${st.grammar || 0}%</b>\n` +
          `🎧 Listening: <b>${st.listening || 0}%</b>\n` +
          `📖 Reading: <b>${st.reading || 0}%</b>\n` +
          `🔤 Vocabulary: <b>${st.vocabulary || 0}%</b>\n` +
          `✍️ Writing: <b>${st.writing || 0}%</b>\n` +
          `🗣 Speaking: <b>${st.speaking || 0}%</b>`;

        await sendParentMessage(chatId, lines, true);
      }
      return;
    }

    // 📝 UYGA VAZIFALAR
    if (text === '📝 Uyga vazifalar') {
      for (const st of students) {
        const assigns = await dbAll(
          `SELECT id, title, due_date FROM assignments WHERE level = ? OR level = 'ALL' ORDER BY id DESC LIMIT 5`,
          [st.level]
        );
        const subs = await dbAll(
          `SELECT assignment_id, grade, teacher_feedback FROM assignment_submissions WHERE student_id = ?`,
          [st.id]
        );
        const subMap = new Map(subs.map((s) => [s.assignment_id, s]));

        let lines = `📝 <b>Uyga vazifalar — ${st.full_name}</b> (${st.level})\n\n`;
        if (assigns.length === 0) {
          lines += `<i>Hozircha faol uyga vazifalar yo‘q.</i>`;
        } else {
          for (const a of assigns) {
            const sub = subMap.get(a.id);
            let statusStr = '⏳ Topshirilmagan';
            if (sub) {
              statusStr =
                sub.grade !== null && sub.grade !== undefined
                  ? `✅ Baholangan: <b>${sub.grade}%</b>`
                  : '📩 Topshirilgan (tekshirilmoqda)';
            }
            const due = a.due_date ? ` | Muddat: ${a.due_date}` : '';
            lines += `📌 <b>${a.title}</b>${due}\n   Holati: ${statusStr}\n`;
            if (sub && sub.teacher_feedback) {
              lines += `   Izoh: <i>${sub.teacher_feedback}</i>\n`;
            }
            lines += `\n`;
          }
        }
        await sendParentMessage(chatId, lines, true);
      }
      return;
    }

    // 📅 DARS JADVALI
    if (text === '📅 Dars jadvali') {
      for (const st of students) {
        const schList = await dbAll(
          `SELECT day_of_week, lesson_time, room_or_teacher FROM schedules WHERE group_name = ? OR level = ? ORDER BY id ASC`,
          [st.group_name, st.level]
        );

        let lines = `📅 <b>Dars jadvali — ${st.full_name}</b>\nGuruh: <b>${st.group_name}</b> (${st.level})\n\n`;
        if (schList.length === 0) {
          lines += `<i>Dars jadvali hali kiritilmagan.</i>`;
        } else {
          for (const sc of schList) {
            lines += `🗓 <b>${sc.day_of_week}</b> | ⏰ ${sc.lesson_time}\n   👨‍🏫 ${sc.room_or_teacher}\n\n`;
          }
        }
        await sendParentMessage(chatId, lines, true);
      }
      return;
    }

    // 📢 E'LONLAR
    if (text === '📢 E’lonlar') {
      const st = students[0];
      const anns = await dbAll(
        `SELECT title, message, created_at FROM announcements WHERE target_level = ? OR target_level = 'ALL' ORDER BY id DESC LIMIT 5`,
        [st.level]
      );

      let lines = `📢 <b>Empower Academy — So‘nggi E’lonlar</b>\n\n`;
      if (anns.length === 0) {
        lines += `<i>Hozircha yangi e’lonlar yo‘q.</i>`;
      } else {
        for (const an of anns) {
          const d = an.created_at ? an.created_at.slice(0, 10) : '';
          lines += `🔸 <b>${an.title}</b> <i>(${d})</i>\n${an.message}\n\n`;
        }
      }
      await sendParentMessage(chatId, lines, true);
      return;
    }

    // 👤 MENING PROFILIM
    if (text === '👤 Mening profilim') {
      let lines = `👤 <b>Ulangan o‘quvchi(lar) ma’lumoti:</b>\n\n`;
      for (const st of students) {
        lines += `• Ism: <b>${st.full_name}</b>\n`;
        lines += `• Login: <code>${st.username}</code>\n`;
        lines += `• Daraja: <b>${st.level}</b> | Guruh: <b>${st.group_name}</b>\n`;
        lines += `• Balans: <b>${Number(st.balance || 0).toLocaleString()} so‘m</b>\n\n`;
      }
      lines += `<i>Yana bir farzandingizni ulash uchun uning <code>login parol</code>ini yuboring.</i>`;
      await sendParentMessage(chatId, lines, true);
      return;
    }

    // Boshqa matn yozilsa
    await sendParentMessage(
      chatId,
      `Quyidagi menyu tugmalaridan birini tanlang 👇`,
      true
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
  console.log('Empower Academy Telegram nazorat boti (tugmali menyu bilan) ishga tushdi.');
}

module.exports = {
  startEmpowerBot,
  notifyAttendanceChange,
  notifyBalanceChange,
  notifySkillsUpdated,
  notifyHomeworkGraded
};
