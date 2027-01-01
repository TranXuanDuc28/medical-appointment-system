"use strict";
require("@babel/register");
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
const test = require("node:test");
const assert = require("node:assert/strict");
const qr = require("../src/utils/siteQr");

test("mã QR tại sảnh: còn hạn trong phút hiện tại và phút liền trước, sau đó hết tác dụng", () => {
  const t0 = 1_000_000 * 60 * 1000;
  const { code } = qr.currentCode(t0);
  assert.ok(qr.isValidCode(code, t0 + 30 * 1000));
  assert.ok(qr.isValidCode(code, t0 + 90 * 1000));
  assert.ok(!qr.isValidCode(code, t0 + 121 * 1000));
  assert.ok(!qr.isValidCode("sai", t0));
});

test("giấy thông hành: cấp từ mã hợp lệ, chuỗi lạ bị từ chối", () => {
  assert.ok(qr.isValidPass(qr.issuePass().pass));
  assert.ok(!qr.isValidPass("abc"));
  assert.ok(!qr.isValidPass(undefined));
});
