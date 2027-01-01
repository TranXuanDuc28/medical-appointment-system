"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");

const d = require("../src/services/ai/copilotDialog");

const clarified = (first) => [{ isBot: false, text: first }, { isBot: true, text: d.clarifyReply("vi") }];

test("triệu chứng chưa nói bị bao lâu thì hỏi thêm trước", () => {
  for (const q of ["Tôi bị đau đầu gối, giờ tôi phải làm sao đây", "đau đầu gối", "dau bung qua", "I have knee pain"]) {
    assert.equal(d.needsClarification(q, []), true, q);
  }
});

test("đã nói thời gian, hoặc không phải triệu chứng, thì không hỏi thêm", () => {
  for (const q of ["Tôi đau đầu gối 3 ngày nay", "đau họng từ hôm qua", "cough for 2 weeks", "Giá gói khám tổng quát?", "Xin chào"]) {
    assert.equal(d.needsClarification(q, []), false, q);
  }
});

test("lượt trả lời câu hỏi thêm: không hỏi lại, ghép với triệu chứng ban đầu", () => {
  const history = clarified("tôi đau đầu gối");
  assert.equal(d.isAnsweringClarify(history), true);
  assert.equal(d.needsClarification("hơi sưng, đau vừa", history), false);
  assert.equal(d.symptomText("hơi sưng, đau vừa", history), "tôi đau đầu gối. hơi sưng, đau vừa");
});

test("triệu chứng toàn thân không bị hỏi vị trí / sưng", () => {
  for (const q of ["tôi mệt", "tôi bị sốt", "I feel dizzy"]) {
    assert.doesNotMatch(d.clarifyReply("vi", q), /vị trí|sưng/, q);
  }
  assert.match(d.clarifyReply("vi", "tôi mệt và đau đầu gối"), /vị trí/);
});

test("không phân loại được thì không đoán khoa, không báo thiếu bác sĩ", async (t) => {
  t.mock.method(require("../src/services/ai/triageService"), "triage", async () => ({ available: false }));
  const copilot = require("../src/services/ai/lifecareCopilotService");
  const res = await copilot.chat({ message: "tôi đau đầu gối 3 ngày nay" });
  assert.equal(res.modelUsed, "dialog-no-specialty");
  assert.doesNotMatch(res.reply, /chưa có bác sĩ|Cơ xương khớp/i);
});

test("đau tức ngực dữ dội lan ra tay được coi là cấp cứu, kể cả không dấu", () => {
  const { detectRedFlag } = require("../src/services/ai/lifecareCopilotService");
  assert.ok(detectRedFlag("tự nhiên đau tức ngực dữ dội lan ra tay trái"));
  assert.ok(detectRedFlag("tu nhien tuc nguc du doi"));
  assert.equal(detectRedFlag("dạo này hơi tức ngực khi leo cầu thang"), null);
});

test("luật chuyên khoa cho các nhóm mô hình không biết", () => {
  const { ruleSpecialties } = require("../src/services/ai/copilotDialog");
  assert.deepEqual(ruleSpecialties("con em 5 tuổi bị sốt với ho"), ["Nhi khoa"]);
  assert.deepEqual(ruleSpecialties("em trễ kinh 2 tuần"), ["Sản Phụ khoa"]);
  assert.deepEqual(ruleSpecialties("mắt em mờ dần"), ["Mắt & Khúc xạ"]);
  assert.deepEqual(ruleSpecialties("đau đầu gối"), []);
});
