/**
 * Danh mục dùng khi khám: thuốc và mã bệnh ICD-10. Không xoá hẳn, chỉ ngừng sử dụng, để đơn thuốc và bệnh án cũ vẫn đúng.
 */
const db = require("../models");

const fail = (errMessage, errCode = 1) => ({ errCode, errMessage });
const text = (v, n) => String(v === undefined || v === null ? "" : v).trim().slice(0, n);
const CODE_RE = /^[A-Z]\d{2}(\.\d{1,2})?$/;

const medicineRow = (m) => ({ id: m.id, name: m.name, unit: m.unit || "", description: m.description || "", price: Number(m.price), isActive: !!m.isActive });
const codeRow = (c) => ({ code: c.code, name: c.name, groupName: c.groupName, isActive: !!c.isActive });

const listMedicines = async () => {
  const rows = await db.Medicine.findAll({ order: [["name", "ASC"]], raw: true });
  return { errCode: 0, data: rows.map(medicineRow) };
};

/** Tạo (không có id) hoặc sửa một thuốc. */
const saveMedicine = async (id, body = {}) => {
  const current = id ? await db.Medicine.findByPk(Number(id), { raw: false }) : null;
  if (id && !current) return fail("Không tìm thấy thuốc", 2);
  const has = (k) => body[k] !== undefined;
  const values = {};
  if (!current || has("name")) {
    values.name = text(body.name, 255);
    if (!values.name) return fail("Vui lòng nhập tên thuốc");
  }
  if (!current || has("price")) {
    const price = Number(body.price);
    if (body.price === "" || !Number.isInteger(price) || price < 0 || price > 1e9) return fail("Đơn giá phải là số nguyên không âm");
    values.price = price;
  }
  if (has("unit")) values.unit = text(body.unit, 50) || null;
  if (has("description")) values.description = text(body.description, 2000) || null;
  if (has("isActive")) values.isActive = !!body.isActive;
  else if (!current) values.isActive = true;
  if (values.name) {
    const same = await db.Medicine.findOne({ where: { name: values.name }, attributes: ["id"], raw: true });
    if (same && (!current || Number(same.id) !== Number(current.id))) return fail("Đã có thuốc trùng tên này");
  }
  const saved = current ? await current.update(values) : await db.Medicine.create(values);
  return { errCode: 0, data: medicineRow(saved.get({ plain: true })) };
};

const listCodes = async ({ activeOnly = false } = {}) => {
  const rows = await db.Icd10Code.findAll({ where: activeOnly ? { isActive: true } : {}, order: [["groupName", "ASC"], ["code", "ASC"]], raw: true });
  return { errCode: 0, data: rows.map(codeRow) };
};

/** Thêm mã mới (code rỗng) hoặc sửa mã đã có. */
const saveCode = async (code, body = {}) => {
  const current = code ? await db.Icd10Code.findByPk(String(code), { raw: false }) : null;
  if (code && !current) return fail("Không tìm thấy mã bệnh", 2);
  const values = {};
  if (!current) {
    values.code = text(body.code, 8).toUpperCase();
    if (!CODE_RE.test(values.code)) return fail("Mã ICD-10 có dạng một chữ cái và hai số, ví dụ M17 hoặc M17.9");
    if (await db.Icd10Code.findByPk(values.code)) return fail("Mã này đã có trong danh mục");
  }
  if (!current || body.name !== undefined) {
    values.name = text(body.name, 255);
    if (!values.name) return fail("Vui lòng nhập tên bệnh");
  }
  if (!current || body.groupName !== undefined) values.groupName = text(body.groupName, 100) || "Khác";
  if (body.isActive !== undefined) values.isActive = !!body.isActive;
  else if (!current) values.isActive = true;
  const saved = current ? await current.update(values) : await db.Icd10Code.create(values);
  return { errCode: 0, data: codeRow(saved.get({ plain: true })) };
};

module.exports = { listMedicines, saveMedicine, listCodes, saveCode };
