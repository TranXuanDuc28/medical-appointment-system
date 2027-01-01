"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");

test("đặt lịch trong khung chat gọi đúng dịch vụ đặt lịch", async (t) => {
  const services = require("../src/services/patientServices");
  const target = services.default || services;
  const seen = [];
  t.mock.method(target, "postBookAppointmentServices", async (data) => {
    seen.push(data);
    return { errCode: 0 };
  });
  const controller = require("../src/controllers/chatbotController");
  let body;
  const res = { status: () => res, json: (x) => (body = x) };
  await controller.quickBook({ body: { doctorId: 1 } }, res);
  assert.equal(body.errCode, 0);
  assert.equal(seen[0].language, "vi");
});

test("phiếu tóm tắt tiền khám không còn ký hiệu Markdown", async (t) => {
  const pool = require("../src/services/ai/aiKeyPoolService");
  t.mock.method(pool, "callGeminiWithRotation", async () => ({ ok: true, text: "- **Lý do khám:** đau gối\n* **Mức độ:** vừa" }));
  const { generateSoapSummary } = require("../src/services/ai/lifecareCopilotService");
  const { summaryText } = await generateSoapSummary({ history: [{ isBot: false, text: "đau gối" }] });
  assert.equal(summaryText, "- Lý do khám: đau gối\nMức độ: vừa");
});

test("hỏi trạng thái lịch: chỉ đúng khoá mới xem được, lịch hết hạn giữ chỗ tính là đã hủy", async (t) => {
  process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
  const db = require("../src/models");
  const patientServices = require("../src/services/patientServices");
  const controller = require("../src/controllers/chatbotController");
  let row = { status: "CONFIRMED" };
  t.mock.method(patientServices, "postBookAppointmentServices", async () => ({ errCode: 0, bookingId: 7 }));
  t.mock.method(db.Appointment, "findOne", async () => row);
  const call = async (handler, req) => {
    let out;
    const res = { status() { return this; }, json(body) { out = body; return this; } };
    await handler(req, res);
    return out;
  };
  const { statusKey } = await call(controller.quickBook, { body: {} });
  const ask = (key) => call(controller.bookingStatus, { query: { bookingId: "7", key } });

  assert.equal((await ask("sai")).errCode, 403);
  assert.equal((await ask(statusKey)).state, "confirmed");
  row = { status: "HELD", holdExpiresAt: new Date(Date.now() + 60000) };
  assert.equal((await ask(statusKey)).state, "pending");
  row = { status: "HELD", holdExpiresAt: new Date(Date.now() - 60000) };
  assert.equal((await ask(statusKey)).state, "cancelled");
});
