const test = require("node:test");
const assert = require("node:assert");
const { normalizeIdentity, mask, insuranceState } = require("../src/services/patientIdentityService");

test("chuẩn hoá CCCD và số thẻ BHYT, từ chối số sai", () => {
  assert.deepStrictEqual(normalizeIdentity({ citizenId: "048 203 001234", insuranceNumber: "gd4 4800 1234 5678" }), {
    citizenId: "048203001234", insuranceNumber: "GD4480012345678",
  });
  assert.strictEqual(normalizeIdentity({ insuranceNumber: "4800123456" }).insuranceNumber, "4800123456");
  assert.strictEqual(normalizeIdentity({ citizenId: "" }).citizenId, null);
  assert.throws(() => normalizeIdentity({ citizenId: "12345" }), /12 chữ số/);
  assert.throws(() => normalizeIdentity({ insuranceNumber: "ABC" }), /BHYT/);
  assert.throws(() => normalizeIdentity({ insuranceExpiry: "31/12/2026" }), /Hạn thẻ/);
});

test("che số và trạng thái thẻ", () => {
  assert.strictEqual(mask("048203001234"), "••••••••1234");
  assert.strictEqual(insuranceState({}), null);
  assert.strictEqual(insuranceState({ insuranceNumber: "x", insuranceExpiry: "2026-12-31" }, "2027-01-01"), "EXPIRED");
  assert.strictEqual(insuranceState({ insuranceNumber: "x", insuranceExpiry: "2027-01-01" }, "2027-01-01"), "VALID");
});
