"use strict";
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert");
const { isOverdue } = require("../src/services/noShowService");

const at = (hm) => new Date(`2026-12-31T${hm}:00+07:00`);

test("chỉ quá giờ khi đã hết khung hẹn", () => {
  assert.strictEqual(isOverdue("2026-12-31", "10:00", at("09:59")), false);
  assert.strictEqual(isOverdue("2026-12-31", "10:00", at("10:01")), true);
  assert.strictEqual(isOverdue("2026-12-31", null, at("23:00")), false);
});

test("CSDL: đánh vắng mặt sau khung giờ; quét đêm chỉ đóng lịch ngày trước", { skip: !process.env.RUN_DB_TESTS }, async () => {
  const db = require("../src/models/index");
  const { markAbsent, sweepAbsent } = require("../src/services/noShowService");
  const { todayDate, msToDate } = require("../src/utils/dateKey");
  const doctor = await db.User.findOne({ where: { email: "bacsi1@demo.local" }, raw: true });
  const desk = { id: 0, permissions: new Set(["queue:checkin"]) };
  const mk = (workDate, n) => db.Appointment.create({ code: `NS${n}${Date.now() % 1e8}`.slice(0, 16), doctorId: doctor.id, workDate, timeType: "T1", bookedByUserId: doctor.id, status: "CONFIRMED", source: "ONLINE" });
  const statusOf = async (id) => (await db.Appointment.findOne({ where: { id }, raw: true })).status;
  const added = [];
  for (const workDate of [todayDate(), msToDate(Date.now() - 3 * 24 * 3600 * 1000)]) {
    const [slot, created] = await db.Schedule.findOrCreate({ where: { doctorId: doctor.id, workDate, timeType: "T1" }, defaults: { capacity: 5 } });
    if (created) added.push(slot.id);
  }
  const today = await mk(todayDate(), 1);
  const old = await mk(msToDate(Date.now() - 3 * 24 * 3600 * 1000), 2);
  try {
    await assert.rejects(markAbsent({ bookingId: today.id, actor: desk, now: new Date(`${todayDate()}T08:30:00+07:00`) }), /hết khung giờ/);
    await assert.rejects(markAbsent({ bookingId: today.id, actor: { permissions: new Set() } }), /quyền/);
    await sweepAbsent();
    assert.strictEqual(await statusOf(old.id), "NO_SHOW");
    assert.strictEqual(await statusOf(today.id), "CONFIRMED"); // trong ngày không tự đánh
    await markAbsent({ bookingId: today.id, actor: desk, now: new Date(`${todayDate()}T09:30:00+07:00`) });
    assert.strictEqual(await statusOf(today.id), "NO_SHOW");
  } finally {
    await db.Appointment.destroy({ where: { id: [today.id, old.id] } });
    if (added.length) await db.Schedule.destroy({ where: { id: added } });
  }
});
