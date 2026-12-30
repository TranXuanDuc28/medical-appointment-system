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
