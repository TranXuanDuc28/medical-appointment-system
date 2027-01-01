/**
 * Gửi tin bằng MỘT tài khoản Zalo cá nhân của bệnh viện (thư viện zca-js, không phải API chính thức của Zalo).
 * Kết nối bằng cách quét QR, hoặc nhận phiên từ tiện ích trình duyệt kèm mã dùng một lần.
 * Vì dễ bị Zalo khoá nếu gửi dồn dập: gửi lần lượt, giãn cách vài giây và có trần mỗi ngày.
 */
const crypto = require("crypto");
const logger = require("../../utils/logger");
const store = require("./secretStore");
const { toVnPhone } = require("./phone");

const SESSION = "NOTIFY_ZALO_PERSONAL";
const GAP_MS = () => 3000 + Math.floor(Math.random() * 4000);
const DAILY_CAP = Number(process.env.ZALO_DAILY_CAP) || 150;
const CODE_TTL_MS = 10 * 60 * 1000;

// Cho phép test thay thư viện bằng bản giả.
let lib = () => require("zca-js");
const useLibrary = (fn) => { lib = fn; api = null; };

let api = null;
let profile = null;
let qr = null; // { image, status, error }
let tail = Promise.resolve();
let sent = { day: "", count: 0 };
const codes = new Map(); // mã kết nối tiện ích -> hết hạn lúc nào

const newZalo = () => new (lib().Zalo)({ logging: false, selfListen: false });

const adopt = async (loggedIn, credentials) => {
  api = loggedIn;
  let id = null;
  try { id = String(await api.getOwnId()); } catch (e) { /* không bắt buộc */ }
  profile = { zaloId: id, connectedAt: new Date().toISOString() };
  await store.write(SESSION, { credentials, profile });
};

const startQr = async () => {
  qr = { image: null, status: "starting", error: null };
  const attempt = qr;
  let credentials = null;
  newZalo()
    .loginQR({}, (event) => {
      if (attempt !== qr) return;
      const T = lib().LoginQRCallbackEventType;
      if (event.type === T.QRCodeGenerated) Object.assign(attempt, { image: event.data.image, status: "waiting" });
      else if (event.type === T.QRCodeScanned) attempt.status = "scanned";
      else if (event.type === T.QRCodeExpired) attempt.status = "expired";
      else if (event.type === T.QRCodeDeclined) attempt.status = "declined";
      else if (event.type === T.GotLoginInfo) credentials = event.data;
    })
    .then(async (loggedIn) => {
      await adopt(loggedIn, credentials);
      if (attempt === qr) attempt.status = "connected";
    })
    .catch((e) => {
      logger.warn("[Zalo] đăng nhập QR thất bại:", e.message);
      if (attempt === qr) Object.assign(attempt, { status: "error", error: e.message });
    });
};

const loginWithCookies = async ({ cookie, imei, userAgent }) => {
  if (!Array.isArray(cookie) || !cookie.length) throw Object.assign(new Error("Không có cookie đăng nhập"), { status: 400 });
  const credentials = { cookie, imei: imei || crypto.randomUUID(), userAgent: userAgent || "Mozilla/5.0" };
  await adopt(await newZalo().login(credentials), credentials);
  return profile;
};

/** Sau khi máy chủ khởi động lại: đăng nhập lại bằng phiên đã lưu (chỉ khi cần dùng). */
const ensure = async () => {
  if (api) return api;
  const saved = await store.read(SESSION);
  if (!saved || !saved.credentials) throw new Error("Chưa kết nối tài khoản Zalo");
  api = await newZalo().login(saved.credentials);
  profile = saved.profile;
  return api;
};

const status = async () => {
  const saved = await store.read(SESSION);
  return {
    connected: !!(saved && saved.credentials),
    profile: saved ? saved.profile : null,
    qr: qr ? { status: qr.status, image: qr.image, error: qr.error } : null,
    sentToday: sent.day === new Date().toDateString() ? sent.count : 0,
    dailyCap: DAILY_CAP,
  };
};

const logout = async () => {
  api = null; profile = null; qr = null;
  await store.remove(SESSION);
};

const issueCode = () => {
  const code = crypto.randomBytes(8).toString("hex");
  codes.set(code, Date.now() + CODE_TTL_MS);
  return { code, expiresInSec: CODE_TTL_MS / 1000 };
};

const consumeCode = (code) => {
  const expires = codes.get(String(code || ""));
  codes.delete(String(code || ""));
  return !!expires && expires > Date.now();
};

const deliver = async (phone, text) => {
  const day = new Date().toDateString();
  if (sent.day !== day) sent = { day, count: 0 };
  if (sent.count >= DAILY_CAP) throw new Error(`Đã đạt trần ${DAILY_CAP} tin Zalo hôm nay`);
  const client = await ensure();
  const user = await client.findUser(`0${phone.slice(2)}`);
  if (!user || !user.uid) throw new Error("Số điện thoại không tìm thấy trên Zalo");
  sent.count++;
  await client.sendMessage({ msg: text }, user.uid, lib().ThreadType.User);
};

/** Xếp hàng gửi; trả Promise của riêng tin này. */
const send = (rawPhone, text, { gapMs = GAP_MS() } = {}) => {
  const phone = toVnPhone(rawPhone);
  if (!phone) return Promise.reject(new Error("Số điện thoại không hợp lệ"));
  const job = tail.then(() => deliver(phone, text));
  tail = job.catch(() => {}).then(() => new Promise((r) => setTimeout(r, gapMs)));
  return job;
};

module.exports = { startQr, loginWithCookies, status, logout, issueCode, consumeCode, send, useLibrary };
