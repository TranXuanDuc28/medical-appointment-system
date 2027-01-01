const logger = require("../utils/logger");
const channels = require("../services/notify/channels");
const prefs = require("../services/notify/prefs");
const push = require("../services/notify/push");
const zaloPersonal = require("../services/notify/zaloPersonal");
const zaloOA = require("../services/notify/zaloOA");
const deviceTokens = require("../services/deviceTokenService");
const { sendPushNotification } = require("../config/firebase");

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
  if (channel === "zaloPersonal") await zaloPersonal.send(phone, `${title}\n${body}`, { gapMs: 1000 });
  else if (channel === "zaloOA") await zaloOA.send(phone, { title, body });
  else if (channel === "push") {
    const tokens = await deviceTokens.getTokens(req.user.id);
    if (!tokens.length) throw bad("Tài khoản này chưa bật thông báo trên thiết bị nào");
    const results = await Promise.all(tokens.map((t) => sendPushNotification(t, title, body, { type: "TEST" })));
    if (push.serverReady() && !results.some(Boolean)) throw new Error("Firebase không nhận tin nào, xem log máy chủ");
  } else throw bad("Kênh thử không hợp lệ");
  return true;
});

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

module.exports = { myChannels, savePrefs, addDevice, removeDevice, get, update, zaloQr, zaloStatus, zaloLogout, zaloCode, test, importSession };
