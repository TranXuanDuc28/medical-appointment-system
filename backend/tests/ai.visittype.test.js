const test = require("node:test");
const assert = require("node:assert/strict");
const queueAi = require("../src/services/ai/queueAi");

test("tái khám = đã khám cùng chuyên khoa trong 90 ngày trước lượt này", () => {
  assert.equal(queueAi.visitType(undefined, "2027-01-01"), "NEW");
  assert.equal(queueAi.visitType(["2026-12-20"], "2027-01-01"), "FOLLOW_UP");
  assert.equal(queueAi.visitType(["2026-09-01"], "2027-01-01"), "NEW"); // quá 90 ngày
  assert.equal(queueAi.visitType(["2027-01-01"], "2027-01-01"), "NEW"); // cùng ngày không tính
});
