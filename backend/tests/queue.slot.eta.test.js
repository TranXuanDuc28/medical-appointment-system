"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");
const { notBeforeSlot } = require("../src/services/queue/queueRules");

const now = new Date("2027-01-01T13:15:00+07:00");
const slot = new Date("2027-01-01T14:00:00+07:00");

test("đến sớm: giờ dự kiến lùi về giờ hẹn", () => {
  const r = notBeforeSlot({ estimatedStartAt: now, waitMinutes: 0 }, slot, now);
  assert.equal(r.estimatedStartAt.getTime(), slot.getTime());
  assert.equal(r.waitMinutes, 45);
  assert.equal(r.heldForSlot, true);
});

test("hàng đông hoặc đã qua giờ hẹn hoặc khách vãng lai: giữ nguyên ước lượng", () => {
  const late = { estimatedStartAt: new Date("2027-01-01T14:30:00+07:00"), waitMinutes: 75 };
  assert.equal(notBeforeSlot(late, slot, now).waitMinutes, 75);
  assert.equal(notBeforeSlot({ estimatedStartAt: now, waitMinutes: 0 }, null, now).waitMinutes, 0);
  assert.equal(notBeforeSlot({ estimatedStartAt: now, waitMinutes: 0 }, slot, new Date("2027-01-01T14:05:00+07:00")).heldForSlot, false);
});
