"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert");
const { waitDueAt, overdueMinutes } = require("../src/services/queue/queueRules");

const at = (hm) => new Date(`2026-12-31T${hm}:00+07:00`);

test("đến sớm: tính chờ từ giờ hẹn, không tính từ lúc check-in", () => {
  assert.strictEqual(overdueMinutes(waitDueAt(at("10:05"), at("11:00")), at("11:20")), 20);
  assert.strictEqual(overdueMinutes(waitDueAt(at("10:05"), at("11:00")), at("10:50")), 0);
});

test("đến trễ hoặc vãng lai: tính từ lúc check-in", () => {
  assert.strictEqual(overdueMinutes(waitDueAt(at("11:40"), at("11:00")), at("12:15")), 35);
  assert.strictEqual(overdueMinutes(waitDueAt(at("09:00"), null), at("09:45")), 45);
});
