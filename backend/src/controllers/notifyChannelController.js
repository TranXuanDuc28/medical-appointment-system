const logger = require("../utils/logger");
const channels = require("../services/notify/channels");
const prefs = require("../services/notify/prefs");
const push = require("../services/notify/push");
const zaloPersonal = require("../services/notify/zaloPersonal");
const zaloOA = require("../services/notify/zaloOA");
const deviceTokens = require("../services/deviceTokenService");
const deliveryLog = require("../services/notify/deliveryLog");

const handle = (tag, fn) => async (req, res) => {
  try {
    return res.status(200).json({ errCode: 0, errMessage: "OK", data: await fn(req) });
  } catch (e) {
    const status = e.status || 500;
    logger.warn(`[NotifyChannels] ${tag}:`, e.message);
    // Lỗi cấu hình/gửi tin cần hiện cho quản trị biết nguyên nhân
    return res.status(status === 500 ? 502 : status).json({ errCode: 1, errMessage: e.message });
  }
};
const bad = (msg) => Object.assign(new Error(msg), { status: 400 });

const overview = async () => {
  const web = await push.webConfig();
  return {
    ...(await channels.get()),
    firebase: { web, webReady: push.isWebReady(web), serverReady: push.serverReady() },
    zaloPersonal: await zaloPersonal.status(),
    zaloOA: await zaloOA.describe(),
  };
};

/* ---- người dùng ---- */
const myChannels = handle("myChannels", async (req) => {
  const [config, web] = await Promise.all([channels.get(), push.webConfig()]);
  return {
    prefs: await prefs.get(req.user.id),
    push: { available: config.pushEnabled && push.isWebReady(web), config: push.isWebReady(web) ? web : null },
    zalo: { available: config.zaloMode !== "off" },
  };
});
const savePrefs = handle("savePrefs", (req) => prefs.save(req.user.id, req.body || {}));
const addDevice = handle("addDevice", async (req) => {
  const token = String((req.body && req.body.token) || "");
  if (token.length < 20 || token.length > 500) throw bad("Mã thiết bị không hợp lệ");
  await deviceTokens.saveToken(req.user.id, token);
  return true;
});
/** Gỡ thiết bị khi đăng xuất: ai giữ được mã thiết bị thì gỡ được đúng mã đó. */
const removeDevice = handle("removeDevice", async (req) => {
  const token = String((req.body && req.body.token) || "");
  if (token) await deviceTokens.removeToken(token);
  return true;
});

/* ---- quản trị ---- */
const get = handle("get", overview);
const update = handle("update", async (req) => {
  const body = req.body || {};
  await channels.update(body);
  if (body.firebaseWeb) await push.saveWebConfig(body.firebaseWeb);
  if (body.zaloOA) await zaloOA.saveConfig(body.zaloOA);
  return overview();
});
const zaloQr = handle("zaloQr", async () => { await zaloPersonal.startQr(); return zaloPersonal.status(); });
const zaloStatus = handle("zaloStatus", () => zaloPersonal.status());
const zaloLogout = handle("zaloLogout", async () => { await zaloPersonal.logout(); return zaloPersonal.status(); });
const zaloCode = handle("zaloCode", async () => zaloPersonal.issueCode());

const test = handle("test", async (req) => {
  const { channel, phone } = req.body || {};
  const title = "Thông báo thử";
  const body = "Đây là tin thử từ hệ thống đặt lịch khám Life Care.";
  if (channel === "push") {
    if (!(await deviceTokens.getTokens(req.user.id)).length) throw bad("Tài khoản này chưa bật thông báo trên thiết bị nào");
    if (!(await push.sendToUser({ userId: req.user.id, type: "TEST", title, body }))) {
      throw new Error("Firebase không nhận tin, xem bảng Tin đã gửi");
    }
    return true;
  }
  const senders = {
    zaloPersonal: ["ZALO_PERSONAL", () => zaloPersonal.send(phone, `${title}\n${body}`, { gapMs: 1000 })],
    zaloOA: ["ZALO_OA", () => zaloOA.send(phone, { title, body })],
  };
  if (!senders[channel]) throw bad("Kênh thử không hợp lệ");
  const [name, send] = senders[channel];
  const entry = { phone, type: "TEST", title, channel: name };
  try {
    await send();
  } catch (e) {
    await deliveryLog.record({ ...entry, status: "FAILED", detail: e.message });
    throw e;
  }
  await deliveryLog.record({ ...entry, status: "SENT" });
  return true;
});

const deliveries = handle("deliveries", (req) => deliveryLog.recent(req.query.limit));

/** Tiện ích trình duyệt gửi phiên Zalo. Không có đăng nhập: chỉ nhận khi kèm mã dùng một lần do quản trị vừa tạo. */
const importSession = async (req, res) => {
  if (!zaloPersonal.consumeCode(req.headers["x-connect-code"])) {
    return res.status(401).json({ success: false, error: "Mã kết nối sai hoặc đã hết hạn" });
  }
  try {
    const b = req.body || {};
    const profile = await zaloPersonal.loginWithCookies({ cookie: b.cookies, imei: b.imei, userAgent: b.user_agent });
    return res.status(200).json({ success: true, zaloId: profile.zaloId });
  } catch (e) {
    logger.warn("[NotifyChannels] nhập phiên Zalo thất bại:", e.message);
    return res.status(e.status || 502).json({ success: false, error: e.message });
  }
};

module.exports = { myChannels, savePrefs, addDevice, removeDevice, get, update, zaloQr, zaloStatus, zaloLogout, zaloCode, test, deliveries, importSession };
