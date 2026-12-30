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
