const db = require("../models");
const { QueueError } = require("./queue/queueRules");
const { todayDate } = require("../utils/dateKey");

const FIELDS = ["citizenId", "insuranceNumber", "insuranceExpiry", "insuranceFacility", "address"];
const bad = (message) => new QueueError("BAD_REQUEST", message, 400);
const clean = (v) => String(v == null ? "" : v).trim();

/** Kiểm tra và chuẩn hoá; chỉ trả về những trường có gửi lên (chuỗi rỗng = xoá). */
const normalizeIdentity = (input = {}) => {
  const out = {};
  if (input.citizenId !== undefined) {
    const v = clean(input.citizenId).replace(/\s+/g, "");
    if (v && !/^\d{12}$/.test(v)) throw bad("Số CCCD phải gồm đúng 12 chữ số");
    out.citizenId = v || null;
  }
  if (input.insuranceNumber !== undefined) {
    const v = clean(input.insuranceNumber).replace(/\s+/g, "").toUpperCase();
    // Thẻ mẫu cũ 15 ký tự (2 chữ + 13 số) hoặc mã số BHXH 10 chữ số
    if (v && !/^([A-Z]{2}\d{13}|\d{10})$/.test(v)) throw bad("Số thẻ BHYT gồm 2 chữ và 13 số, hoặc mã số BHXH 10 số");
    out.insuranceNumber = v || null;
  }
  if (input.insuranceExpiry !== undefined) {
    const v = clean(input.insuranceExpiry);
    if (v && (!/^\d{4}-\d{2}-\d{2}$/.test(v) || Number.isNaN(Date.parse(v)))) throw bad("Hạn thẻ BHYT không hợp lệ");
    out.insuranceExpiry = v || null;
  }
  if (input.insuranceFacility !== undefined) out.insuranceFacility = clean(input.insuranceFacility).slice(0, 150) || null;
  if (input.address !== undefined) out.address = clean(input.address).slice(0, 255) || null;
  return out;
};

/** Che bớt số giấy tờ khi chỉ cần nhận ra: giữ 4 ký tự cuối. */
const mask = (v) => (v ? `${"•".repeat(Math.max(0, String(v).length - 4))}${String(v).slice(-4)}` : null);

const insuranceState = (p, today = todayDate()) => {
  if (!p || !p.insuranceNumber) return null;
  return p.insuranceExpiry && String(p.insuranceExpiry).slice(0, 10) < today ? "EXPIRED" : "VALID";
};

const view = (p) => ({
  id: Number(p.id),
  fullName: p.fullName,
  ...FIELDS.reduce((o, k) => ({ ...o, [k]: p[k] || "" }), {}),
  insuranceState: insuranceState(p),
});

const assertCitizenFree = async (citizenId, patientId, transaction) => {
  if (!citizenId) return;
  const other = await db.Patient.findOne({ where: { citizenId }, attributes: ["id"], raw: true, transaction });
  if (other && Number(other.id) !== Number(patientId)) throw bad("Số CCCD này đã thuộc về một hồ sơ bệnh nhân khác");
};

const findPatient = async (id, transaction) => {
  const person = await db.Patient.findOne({ where: { id }, raw: false, transaction });
  if (!person) throw new QueueError("NOT_FOUND", "Không tìm thấy hồ sơ bệnh nhân", 404);
  return person;
};

const save = async (person, input, transaction) => {
  const patch = normalizeIdentity(input);
  await assertCitizenFree(patch.citizenId, person.id, transaction);
  await person.update(patch, { transaction });
  return view(person);
};

const getById = async (id) => view(await findPatient(id));
const updateById = async (id, input) => db.sequelize.transaction(async (t) => save(await findPatient(id, t), input, t));

/** Hồ sơ "bản thân" của tài khoản; chưa có thì tạo (giống lúc đặt lịch lần đầu). */
const ownPatient = async (userId, transaction) => {
  const link = await db.AccountPatient.findOne({ where: { userId, relationship: "SELF" }, raw: true, transaction });
  if (link) return findPatient(link.patientId, transaction);
  const u = await db.User.findOne({ where: { id: userId }, attributes: ["firstName", "lastName", "phoneNumber"], raw: true, transaction });
  const person = await db.Patient.create(
    { fullName: clean(`${(u && u.firstName) || ""} ${(u && u.lastName) || ""}`) || "Bệnh nhân", phoneNumber: (u && u.phoneNumber) || null },
    { transaction }
  );
  await db.AccountPatient.create({ userId, patientId: person.id, relationship: "SELF" }, { transaction });
  return person;
};

const getOwn = async (userId) => db.sequelize.transaction(async (t) => view(await ownPatient(userId, t)));
const updateOwn = async (userId, input) => db.sequelize.transaction(async (t) => save(await ownPatient(userId, t), input, t));

module.exports = { normalizeIdentity, mask, insuranceState, assertCitizenFree, getById, updateById, getOwn, updateOwn };
