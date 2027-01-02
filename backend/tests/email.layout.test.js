"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");
const templates = require("../src/utils/emailTemplates");
const { sender } = require("../src/utils/emailLayout");

test("người gửi là tên bệnh viện", () => {
  assert.deepEqual(sender("a@b.vn"), { name: "Bệnh viện Quốc tế Life Care", address: "a@b.vn" });
});

test("mọi mẫu thư dùng chung đầu thư, chân thư và escape dữ liệu người dùng", () => {
  const data = { patientName: "<img src=x>", patientInfo: { fullName: "<img src=x>" }, redirectLink: "http://x/y?a=1&b=2", body: "b", where: "<script>", amount: 1000, time: "t", language: "vi" };
  for (const [name, build] of Object.entries(templates)) {
    const { subject, html } = build(data);
    assert.ok(subject, name);
    assert.ok(html.includes("Bệnh viện Quốc tế Life Care") && html.includes("1900-2805"), name);
    assert.ok(!html.includes("<img") && !html.includes("<script"), name);
  }
});

test("thư xác nhận có nút xác nhận và hạn giữ chỗ", () => {
  const { html } = templates.bookingConfirm({ redirectLink: "http://x/verify", holdMinutes: 15, language: "vi" });
  assert.match(html, /href="http:\/\/x\/verify"[^>]*>Xác nhận lịch khám</);
  assert.doesNotMatch(html, />http:\/\/x\/verify</); // không in link thô dưới nút
  assert.match(html, /trong 15 phút/);
});
