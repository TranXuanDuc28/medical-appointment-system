"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");
const { toLogRow } = require("../src/services/queue/queueLogService");

test("dòng nhật ký không mang tên bệnh nhân, giữ dấu gọi vượt hàng", () => {
  const row = toLogRow(
    { id: 1, eventType: "CALL", createdAt: new Date(), payload: { outOfOrder: true }, ticket: { displayNo: "P202-003", roomId: 5 }, actor: { firstName: "Vũ", lastName: "Hòe", roleId: "R2" } },
    { 5: { code: "P202" } }
  );
  assert.equal(row.outOfOrder, true);
  assert.equal(row.room, "P202");
  assert.deepEqual(row.actor, { name: "Vũ Hòe", roleId: "R2" });
  assert.ok(!("patientName" in row));
});
