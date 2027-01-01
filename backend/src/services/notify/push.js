/**
 * Khoá Firebase phía web: quản trị dán trên giao diện (không cần build lại), hoặc lấy từ biến môi trường.
 * Đây là khoá công khai của ứng dụng web; khoá bí mật của máy chủ vẫn ở biến môi trường FIREBASE_*.
 */
const store = require("./secretStore");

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

module.exports = { webConfig, saveWebConfig, isWebReady, serverReady, FIELDS };
