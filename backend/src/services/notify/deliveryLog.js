const db = require("../../models");
const logger = require("../../utils/logger");

const KEEP_DAYS = 90;
const maskPhone = (p) => (p ? `${String(p).slice(0, 3)}****${String(p).slice(-3)}` : null);

/** status: SENT | FAILED | SKIPPED. Ghi lỗi không bao giờ làm hỏng việc gửi. */
const record = async ({ userId = null, phone = null, type, title, channel, status, detail = null }) => {
  try {
    await db.sequelize.query(
      "INSERT INTO notification_deliveries (user_id, recipient, type, title, channel, status, detail, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
      { replacements: [userId, maskPhone(phone), type, String(title).slice(0, 200), channel, status, detail ? String(detail).slice(0, 300) : null, new Date()] }
    );
  } catch (e) {
    logger.warn("[Notify] không ghi được nhật ký gửi:", e.message);
  }
};

const recent = async (limit = 30) => {
  await db.sequelize.query("DELETE FROM notification_deliveries WHERE created_at < ?", {
    replacements: [new Date(Date.now() - KEEP_DAYS * 86400000)],
  });
  const [rows] = await db.sequelize.query(
    `SELECT d.id, d.type, d.title, d.channel, d.status, d.detail, d.recipient, d.created_at AS createdAt,
            TRIM(CONCAT(COALESCE(u.last_name, ''), ' ', COALESCE(u.first_name, ''))) AS userName
       FROM notification_deliveries d LEFT JOIN users u ON u.id = d.user_id
      ORDER BY d.id DESC LIMIT ?`,
    { replacements: [Math.min(Math.max(Number(limit) || 30, 1), 100)] }
  );
  return rows;
};

module.exports = { record, recent, maskPhone };
