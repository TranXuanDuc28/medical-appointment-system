"use strict";
/**
 * Check-in tại sảnh: màn hình bệnh viện hiện mã QR đổi mỗi phút; bệnh nhân quét để chứng tỏ đang có mặt.
 * Mã trên màn hình đổi lấy "giấy thông hành" sống 10 phút (đủ thời gian đăng nhập rồi bấm Check-in).
 */
const crypto = require("crypto");
const jwt = require("jsonwebtoken");

const WINDOW_MS = 60 * 1000;
const PASS_TTL_SEC = 10 * 60;
const secret = (tag) => `${process.env.JWT_SECRET}:${tag}`;

const codeOfWindow = (n) => crypto.createHmac("sha256", secret("site-qr")).update(String(n)).digest("hex").slice(0, 16);

const currentCode = (now = Date.now()) => ({
  code: codeOfWindow(Math.floor(now / WINDOW_MS)),
  expiresInSec: Math.ceil((WINDOW_MS - (now % WINDOW_MS)) / 1000),
});

/** Chấp nhận mã của phút hiện tại và phút liền trước (quét đúng lúc mã vừa đổi). */
const isValidCode = (code, now = Date.now()) => {
  const n = Math.floor(now / WINDOW_MS);
  return typeof code === "string" && [n, n - 1].some((w) => codeOfWindow(w) === code);
};

const issuePass = () => ({ pass: jwt.sign({ p: "site" }, secret("site-pass"), { expiresIn: PASS_TTL_SEC }), expiresInSec: PASS_TTL_SEC });

const isValidPass = (pass) => {
  try {
    return !!pass && jwt.verify(String(pass), secret("site-pass")).p === "site";
  } catch (_) {
    return false;
  }
};

/** Tắt bằng CHECKIN_QR_REQUIRED=false (ví dụ khi chưa có màn hình ở sảnh). */
const qrRequired = () => String(process.env.CHECKIN_QR_REQUIRED || "true").toLowerCase() !== "false";

module.exports = { currentCode, isValidCode, issuePass, isValidPass, qrRequired };
