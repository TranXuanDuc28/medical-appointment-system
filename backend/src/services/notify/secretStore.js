/**
 * Cấu hình kênh thông báo lưu ở app_settings, MÃ HOÁ (AES-256-GCM): khoá Firebase, token Zalo OA, cookie phiên Zalo.
 * Khoá mã hoá lấy từ INTEGRATION_SECRET (hoặc JWT_SECRET), nên chỉ đọc được bằng máy chủ có đúng biến môi trường.
 */
const crypto = require("crypto");
const db = require("../../models");
const logger = require("../../utils/logger");

const key = () => {
  const secret = process.env.INTEGRATION_SECRET || process.env.JWT_SECRET;
  if (!secret) throw new Error("Thiếu INTEGRATION_SECRET hoặc JWT_SECRET để mã hoá cấu hình");
  return crypto.createHash("sha256").update(`notify:${secret}`).digest();
};

const seal = (value) => {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key(), iv);
  const data = Buffer.concat([cipher.update(JSON.stringify(value), "utf8"), cipher.final()]);
  return Buffer.concat([iv, cipher.getAuthTag(), data]).toString("base64");
};

const open = (text) => {
  const raw = Buffer.from(text, "base64");
  const decipher = crypto.createDecipheriv("aes-256-gcm", key(), raw.subarray(0, 12));
  decipher.setAuthTag(raw.subarray(12, 28));
  return JSON.parse(Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString("utf8"));
};

const read = async (name, fallback = null) => {
  const [rows] = await db.sequelize.query("SELECT value FROM app_settings WHERE `key` = ?", { replacements: [name] });
  if (!rows.length) return fallback;
  try {
    const v = typeof rows[0].value === "string" ? JSON.parse(rows[0].value) : rows[0].value;
    return open(v.enc);
  } catch (e) {
    logger.warn(`[Notify] không đọc được cấu hình ${name} (khoá mã hoá đã đổi?)`);
    return fallback;
  }
};

const write = (name, value) =>
  db.sequelize.query(
    "INSERT INTO app_settings (`key`, value) VALUES (?, CAST(? AS JSON)) ON DUPLICATE KEY UPDATE value = VALUES(value)",
    { replacements: [name, JSON.stringify({ enc: seal(value) })] }
  );

const remove = (name) => db.sequelize.query("DELETE FROM app_settings WHERE `key` = ?", { replacements: [name] });

module.exports = { read, write, remove, seal, open };
