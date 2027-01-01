/**
 * Khoá Firebase phía web: quản trị dán trên giao diện (không cần build lại), hoặc lấy từ biến môi trường.
 * Đây là khoá công khai của ứng dụng web; khoá bí mật của máy chủ vẫn ở biến môi trường FIREBASE_*.
 */
const store = require("./secretStore");
const deliveryLog = require("./deliveryLog");
const deviceTokens = require("../deviceTokenService");
const firebase = require("../../config/firebase");
const logger = require("../../utils/logger");

const CONFIG = "NOTIFY_FIREBASE_WEB";
const FIELDS = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "vapidKey"];

const webConfig = async () => {
  const saved = await store.read(CONFIG, {});
  const out = {};
  for (const f of FIELDS) out[f] = saved[f] || "";
  return out;
};

const isWebReady = (c) => !!(c.apiKey && c.projectId && c.messagingSenderId && c.appId && c.vapidKey);

const serverReady = () => !!(process.env.FIREBASE_PROJECT_ID && process.env.FIREBASE_CLIENT_EMAIL && process.env.FIREBASE_PRIVATE_KEY);

const saveWebConfig = async (input = {}) => {
  const next = await webConfig();
  for (const f of FIELDS) if (input[f] !== undefined) next[f] = String(input[f]).trim();
  await store.write(CONFIG, next);
  return next;
};

const DEAD_TOKEN = /registration-token-not-registered|invalid-registration-token/;

/** Đẩy tới mọi thiết bị của một người, gỡ thiết bị đã chết, ghi một dòng nhật ký. */
const sendToUser = async ({ userId, type, title, body, data }) => {
  const entry = { userId, type, title, channel: "PUSH" };
  try {
    const tokens = await deviceTokens.getTokens(userId);
    if (!tokens.length) {
      await deliveryLog.record({ ...entry, status: "SKIPPED", detail: "Chưa bật thông báo trên thiết bị nào" });
      return false;
    }
    const results = await Promise.allSettled(tokens.map((t) => firebase.sendPushStrict(t, title, body, { type, ...(data || {}) })));
    await Promise.all(results.map((r, i) =>
      r.status === "rejected" && DEAD_TOKEN.test(r.reason.code || "") ? deviceTokens.removeToken(tokens[i]) : null));
    const sent = results.filter((r) => r.status === "fulfilled").length;
    const failed = results.find((r) => r.status === "rejected");
    await deliveryLog.record({
      ...entry, status: sent ? "SENT" : "FAILED",
      detail: sent ? `${sent}/${tokens.length} thiết bị` : failed.reason.message,
    });
    return sent > 0;
  } catch (e) {
    logger.error("[Notify] đẩy push lỗi:", e.message);
    await deliveryLog.record({ ...entry, status: "FAILED", detail: e.message });
    return false;
  }
};

module.exports = { sendToUser, webConfig, saveWebConfig, isWebReady, serverReady, FIELDS };
