"use strict";

/** CCCD + thông tin thẻ BHYT của người bệnh (insurance_number đã có sẵn). Chỉ lưu để đối chiếu, chưa tính chi trả. */
module.exports = {
  up: async (q, Sequelize) => {
    const columns = await q.describeTable("patients");
    const add = async (name, type) => {
      if (!columns[name]) await q.addColumn("patients", name, { type, allowNull: true });
    };
    await add("citizen_id", Sequelize.STRING(12));
    await add("insurance_expiry", Sequelize.DATEONLY);
    await add("insurance_facility", Sequelize.STRING(150));
    if (!columns.citizen_id) await q.addIndex("patients", ["citizen_id"], { name: "idx_patients_citizen_id" });
  },
  down: async (q) => {
    await q.removeIndex("patients", "idx_patients_citizen_id");
    await q.removeColumn("patients", "citizen_id");
    await q.removeColumn("patients", "insurance_expiry");
    await q.removeColumn("patients", "insurance_facility");
  },
};
