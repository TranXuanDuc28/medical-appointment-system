/**
 * Ghi bệnh án theo LƯỢT KHÁM (một luồng cho "Hoàn thành" và "Khám & Kê đơn"). Cần MySQL thật (RUN_DB_TESTS=1), dùng dữ liệu tạm "qtest-*".
 */
const test = require("node:test");
const { after } = test;
const assert = require("node:assert/strict");

const enabled = process.env.RUN_DB_TESTS === "1";
const opt = { skip: !enabled };

after(async () => {
  if (enabled) await require("../src/models/index").sequelize.close();
});


const setup = async () => {
  const db = require("../src/models/index");
  const queue = require("../src/services/queue/queueService");
  const { DEFAULT_ROLE_PERMISSIONS } = require("../src/config/permissions");
  const { todayDate } = require("../src/utils/dateKey");
  const today = todayDate();

  // Bác sĩ RIÊNG của bài test (không sửa hồ sơ/lịch/phòng của bác sĩ demo, và không bị lịch sử khám của họ làm lệch ước tính chờ)
  const base = await db.DoctorProfile.findOne({ attributes: ["priceId", "provinceId", "paymentId"], raw: true, order: [["doctorId", "ASC"]] });
  assert.ok(base, "cần ít nhất 1 bác sĩ có hồ sơ trong DB để lấy phòng khám/mã giá");
  const undo = { schedules: [], created: [], rooms: [], specialtyId: null, users: [] };

  const specialty = await db.Specialty.create({ sortOrder: 0, isActive: true });
  undo.specialtyId = specialty.id;

  const doctors = [];
  for (let i = 0; i < 2; i++) {
    const user = await db.User.create({ email: `qtest-transfer${i}-${Date.now()}@example.com`, firstName: "BS", lastName: `Bal${i}`, roleId: "R2", isActive: true, tokenVersion: 0 });
    undo.users.push(user.id);
    await db.DoctorProfile.create({ doctorId: user.id, specialtyId: specialty.id, priceId: base.priceId, provinceId: base.provinceId, paymentId: base.paymentId });
    const room = await db.Room.create({ specialtyId: specialty.id, code: `QB${i}${Date.now() % 100000}`, name: `Phòng QB ${i}`, isActive: true });
    undo.rooms.push(room.id);
    // đủ lịch hôm nay cho cả 2 ca, gán phòng tạm
    for (const tc of ["T1", "T2", "T3", "T5", "T6"]) {
      const row = await db.Schedule.create({ doctorId: user.id, workDate: today, timeType: tc, maxNumber: 5, currentNumber: 0, status: "available", roomId: room.id });
      undo.created.push(row.id);
    }
    doctors.push({ id: Number(user.id), room });
  }
  const mkStaff = async (role, tag) => {
    const u = await db.User.create({ email: `qtest-${tag}-${Date.now()}@example.com`, firstName: "Q", lastName: tag, roleId: role, isActive: true, tokenVersion: 0 });
    undo.users.push(u.id);
    return { id: Number(u.id), permissions: new Set(DEFAULT_ROLE_PERMISSIONS[role]) };
  };
  const receptionist = await mkStaff("R5", "balance");
  return { db, queue, doctors, receptionist, specialtyId: Number(specialty.id), undo, DEFAULT_ROLE_PERMISSIONS };
};

const teardown = async (ctx) => {
  const { db, undo } = ctx;
  const tickets = await db.Visit.findAll({ where: { roomId: undo.rooms }, attributes: ["id"], raw: true });
  if (tickets.length) await db.QueueEvent.destroy({ where: { ticketId: tickets.map((t) => t.id) } });
  await require("../src/utils/devPurge").dropInvoicesOfVisits(db, { roomId: undo.rooms });
  await db.sequelize.query("DELETE FROM prescription_items WHERE encounter_id IN (SELECT id FROM encounters WHERE visit_id IN (SELECT id FROM visits WHERE room_id IN (?)))", { replacements: [undo.rooms] });
  await db.sequelize.query("DELETE FROM encounters WHERE visit_id IN (SELECT id FROM visits WHERE room_id IN (?))", { replacements: [undo.rooms] });
  await db.Visit.destroy({ where: { roomId: undo.rooms } });
  if (undo.created.length) await db.Schedule.destroy({ where: { id: undo.created } });
  await db.Room.destroy({ where: { id: undo.rooms } });
  if (undo.users.length) await db.User.destroy({ where: { id: undo.users }, force: true });
  await require("../src/utils/devPurge").dropOrphanPatients(db);
  await db.Specialty.destroy({ where: { id: undo.specialtyId } });
};

const expectErr = async (promise, reason) =>
  assert.rejects(promise, (e) => {
    assert.equal(e.name, "QueueError", `lỗi lạ: ${e.message}`);
    assert.equal(e.code, reason, `mong ${reason} nhưng nhận ${e.code}: ${e.message}`);
    return true;
  });

const mkCoord = async (ctx) => {
  const u = await ctx.db.User.create({ email: `qtest-coord-${Date.now()}@example.com`, firstName: "Q", lastName: "coord", roleId: "R7", isActive: true, tokenVersion: 0 });
  ctx.undo.users.push(u.id);
  return { id: Number(u.id), permissions: new Set(ctx.DEFAULT_ROLE_PERMISSIONS.R7) };
};

test("sendRemedy: khách vãng lai, đúng bác sĩ, không gửi email, sửa lại được khi chưa thu tiền", opt, async () => {
  const ctx = await setup();
  const { queue, doctors, receptionist, db } = ctx;
  const [d1, d2] = doctors;
  try {
    const service = require("../src/services/doctorServices").default || require("../src/services/doctorServices");
    const doctor = { id: d1.id, permissions: new Set(ctx.DEFAULT_ROLE_PERMISSIONS.R2) };
    const ticket = await queue.createWalkIn({ doctorId: d1.id, name: "Khách vãng lai", actor: receptionist });
    const body = (extra) => ({
      doctorId: d1.id, visitId: ticket.id, sendEmail: false, patientInfo: { fullName: "Khách vãng lai" },
      examInfo: { diagnosis: "M17.9 - Thoái hoá khớp gối" }, prescription: [{ name: "Paracetamol", quantity: 10, price: 1000, dosage: "1 viên x 2 lần" }], ...extra,
    });

    assert.equal((await service.sendRemedyService(body())).errCode, 3, "chưa bắt đầu khám thì không lập được");
    await queue.callTicket({ ticketId: ticket.id, actor: doctor });
    await queue.startTicket({ ticketId: ticket.id, actor: doctor });

    assert.equal((await service.sendRemedyService(body({ doctorId: d2.id }))).errCode, 2, "bác sĩ khác không được ghi");
    assert.equal((await service.sendRemedyService(body({ examInfo: { diagnosis: " " } }))).errCode, 1, "thiếu chẩn đoán");
    assert.equal((await service.sendRemedyService(body({ sendEmail: true }))).errCode, 1, "chọn gửi email mà không có email");

    const done = await service.sendRemedyService(body());
    assert.equal(done.errCode, 0, done.errMessage);
    assert.equal(done.emailed, false);
    assert.equal((await db.Visit.findOne({ where: { id: ticket.id }, raw: true })).status, "COMPLETED");

    const record = (await service.getVisitRecord({ visitId: ticket.id, doctorId: d1.id })).data;
    assert.equal(record.encounter.diagnosis, "M17.9 - Thoái hoá khớp gối");
    assert.equal(record.encounter.clinicalExam, "", "không có kết quả khám điền sẵn");
    assert.equal((await db.Encounter.findOne({ where: { visitId: ticket.id }, raw: true })).diagnosisCode, "M17.9", "lưu mã bệnh kèm tên");
    assert.equal(record.encounter.items[0].quantity, 10);
    assert.equal((await service.getVisitRecord({ visitId: ticket.id, doctorId: d2.id })).errCode, 2);

    assert.equal((await service.sendRemedyService(body({ prescription: [] }))).errCode, 0, "sửa khi chưa thu tiền");
    const invoice = await db.Invoice.findOne({ where: { visitId: ticket.id }, raw: true });
    assert.equal(Number(invoice.total), record.examinationPrice, "bỏ thuốc thì còn lại tiền khám");
    await db.Invoice.update({ status: "PAID" }, { where: { id: invoice.id } });
    assert.equal((await service.sendRemedyService(body())).errCode, 2, "đã thu tiền thì khoá");
  } finally {
    await teardown(ctx);
  }
});
