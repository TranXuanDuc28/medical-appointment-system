"use strict";

/** Nhật ký gửi thông báo ra ngoài ứng dụng: đi kênh nào, được hay lỗi. Chuông trong web không ghi ở đây. */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable("notification_deliveries", {
      id: { type: Sequelize.BIGINT, primaryKey: true, autoIncrement: true },
      user_id: { type: Sequelize.INTEGER, allowNull: true },
      recipient: { type: Sequelize.STRING(80), allowNull: true }, // số điện thoại đã che, dùng khi gửi thử
      type: { type: Sequelize.STRING(50), allowNull: false },
      title: { type: Sequelize.STRING(200), allowNull: false },
      channel: { type: Sequelize.STRING(20), allowNull: false },
      status: { type: Sequelize.STRING(10), allowNull: false },
      detail: { type: Sequelize.STRING(300), allowNull: true },
      created_at: { type: Sequelize.DATE, allowNull: false, defaultValue: Sequelize.literal("CURRENT_TIMESTAMP") },
    });
    await queryInterface.addIndex("notification_deliveries", ["created_at"]);
  },
  async down(queryInterface) {
    await queryInterface.dropTable("notification_deliveries");
  },
};
