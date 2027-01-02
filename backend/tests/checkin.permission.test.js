"use strict";
require("@babel/register");
process.env.JWT_SECRET = process.env.JWT_SECRET || "test-secret";
const test = require("node:test");
const assert = require("node:assert/strict");
const queue = require("../src/services/queue/queueService");
const controller = require("../src/controllers/queueController");
const { P } = require("../src/config/permissions");

const call = async (permissions) => {
  const res = { status(code) { this.code = code; return this; }, json(body) { this.body = body; return this; } };
  await controller.checkIn({ body: { code: "ABC" }, user: { permissions: new Set(permissions) } }, res);
  return res;
};

test("check-in tại quầy: nhân viên có quyền queue:checkin không cần quét mã QR tại sảnh", async (t) => {
  process.env.CHECKIN_QR_REQUIRED = "true";
  t.mock.method(queue, "checkIn", async () => ({ id: 1 }));
  assert.equal((await call([P.QUEUE_CHECKIN])).code, 200);
  const patient = await call([]);
  assert.equal(patient.code, 409);
  assert.equal(patient.body.reason, "SITE_REQUIRED");
});
