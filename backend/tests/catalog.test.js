/** Danh mục thuốc và ICD-10. Cần MySQL thật (RUN_DB_TESTS=1); chỉ đụng bản ghi tạm "qtest" / mã Z99.x rồi dọn. */
const test = require("node:test");
const assert = require("node:assert/strict");

const enabled = process.env.RUN_DB_TESTS === "1";
const opt = { skip: !enabled };

test.after(async () => {
  if (enabled) await require("../src/models/index").sequelize.close();
});

test("thuốc: thêm, chống trùng tên, ngừng dùng thì bác sĩ không thấy", opt, async () => {
  const db = require("../src/models/index");
  const catalog = require("../src/services/catalogService");
  const medicines = require("../src/services/medicineServices");
  const name = `qtest-thuoc-${Date.now()}`;
  try {
    assert.equal((await catalog.saveMedicine(null, { name: " ", price: 1 })).errCode, 1);
    assert.equal((await catalog.saveMedicine(null, { name, price: -5 })).errCode, 1);
    const made = await catalog.saveMedicine(null, { name, price: 1500, unit: "viên" });
    assert.equal(made.errCode, 0, made.errMessage);
    assert.equal((await catalog.saveMedicine(null, { name, price: 1 })).errCode, 1, "trùng tên");
    assert.equal((await catalog.saveMedicine(made.data.id, { isActive: false })).data.price, 1500, "chỉ đổi trạng thái");
    assert.ok(!(await medicines.getAllMedicine()).data.some((m) => m.name === name));
    assert.ok((await catalog.listMedicines()).data.some((m) => m.name === name && !m.isActive));
  } finally {
    await db.Medicine.destroy({ where: { name } });
  }
});

test("ICD-10: kiểm tra định dạng mã, ẩn mã khỏi form khám", opt, async () => {
  const db = require("../src/models/index");
  const catalog = require("../src/services/catalogService");
  const code = "Z99.9";
  try {
    await db.Icd10Code.destroy({ where: { code } });
    assert.equal((await catalog.saveCode(null, { code: "abc", name: "x" })).errCode, 1);
    assert.equal((await catalog.saveCode(null, { code: "M17.9", name: "x" })).errCode, 1, "mã đã có");
    assert.equal((await catalog.saveCode(null, { code: "z99.9", name: "Mã thử" })).data.code, code);
    await catalog.saveCode(code, { isActive: false });
    assert.ok(!(await catalog.listCodes({ activeOnly: true })).data.some((c) => c.code === code));
    assert.ok((await catalog.listCodes()).data.some((c) => c.code === code));
  } finally {
    await db.Icd10Code.destroy({ where: { code } });
  }
});
