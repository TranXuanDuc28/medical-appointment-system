"use strict";

/** Lựa chọn nhận thông báo của từng người: đẩy ra điện thoại (mặc định bật) và Zalo (chỉ khi người bệnh tự đồng ý). */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("notification_prefs", {
      user_id: { type: Sequelize.INTEGER, primaryKey: true, allowNull: false },
      push: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: true },
      zalo: { type: Sequelize.BOOLEAN, allowNull: false, defaultValue: false },
      updated_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
  },
  async down(queryInterface) {
    await queryInterface.dropTable("notification_prefs");
  },
};
