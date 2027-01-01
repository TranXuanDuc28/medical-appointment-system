const db = require("../../models");

const get = async (userId) => {
  const [rows] = await db.sequelize.query("SELECT push, zalo FROM notification_prefs WHERE user_id = ?", { replacements: [userId] });
  return rows.length ? { push: !!rows[0].push, zalo: !!rows[0].zalo } : { push: true, zalo: false };
};

const save = async (userId, changes = {}) => {
  const next = await get(userId);
  if (changes.push !== undefined) next.push = !!changes.push;
  if (changes.zalo !== undefined) next.zalo = !!changes.zalo;
  await db.sequelize.query(
    "INSERT INTO notification_prefs (user_id, push, zalo, updated_at) VALUES (?, ?, ?, NOW()) ON DUPLICATE KEY UPDATE push = VALUES(push), zalo = VALUES(zalo), updated_at = NOW()",
    { replacements: [userId, next.push, next.zalo] }
  );
  return next;
};

module.exports = { get, save };
