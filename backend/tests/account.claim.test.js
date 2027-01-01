"use strict";
require("@babel/register");
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
const test = require("node:test");
const assert = require("node:assert/strict");
const jwt = require("jsonwebtoken");

const load = () => {
  const db = require("../src/models/index");
  const mail = require("../src/services/emailServices");
  return { db: db.default || db, mail: mail.default || mail, claim: require("../src/services/accountClaimService") };
};

test("email khách: gửi link đặt mật khẩu; link đặt được mật khẩu; token không phải access token", async (t) => {
  const { db, mail, claim } = load();
  const guest = { id: 7, email: "k@demo.local", roleId: "R3", password: null, isActive: true };
  let link = "";
  let saved = null;
  t.mock.method(db.User, "findOne", async () => guest);
  t.mock.method(db.User, "update", async (values) => (saved = values));
  t.mock.method(mail, "sendAccountClaimEmail", async ({ redirectLink }) => (link = redirectLink));

  assert.equal((await claim.requestClaim(guest.email)).errCode, 0);
  const token = new URL(link, "http://x").searchParams.get("token");
  assert.throws(() => jwt.verify(token, process.env.JWT_SECRET));
  assert.equal((await claim.claim({ token, password: "ngan" })).errCode, 1);
  assert.equal(saved, null);
  assert.equal((await claim.claim({ token, password: "MatKhau@123" })).errCode, 0);
  assert.ok(saved.password && saved.password !== "MatKhau@123");

  guest.password = saved.password; // đã có mật khẩu: link hết tác dụng, đăng ký lại báo trùng
  assert.equal((await claim.claim({ token, password: "MatKhau@456" })).errCode, 2);
  assert.equal(await claim.requestClaim(guest.email), null);
});
