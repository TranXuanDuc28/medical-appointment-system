/** Quản trị chọn kênh: đẩy thông báo Firebase (bật/tắt) và Zalo (tắt | tài khoản cá nhân | Official Account). */
const store = require("./secretStore");

const CHANNELS = "NOTIFY_CHANNELS";
const ZALO_MODES = ["off", "personal", "oa"];
const DEFAULTS = { pushEnabled: true, zaloMode: "off" };

const get = async () => ({ ...DEFAULTS, ...(await store.read(CHANNELS, {})) });

const update = async ({ pushEnabled, zaloMode }) => {
  const next = await get();
  if (pushEnabled !== undefined) next.pushEnabled = !!pushEnabled;
  if (zaloMode !== undefined) {
    if (!ZALO_MODES.includes(zaloMode)) throw Object.assign(new Error("Chế độ Zalo không hợp lệ"), { status: 400 });
    next.zaloMode = zaloMode;
  }
  await store.write(CHANNELS, next);
  return next;
};

module.exports = { get, update, ZALO_MODES };
