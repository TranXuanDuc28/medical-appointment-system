"use strict";

/** Chat: thời điểm hoạt động cuối (hiện "Hoạt động X phút trước") và trạng thái đã đọc của tin nhắn. */
module.exports = {
  async up(queryInterface, Sequelize) {
    // Bảng riêng thay vì cột trong users để thời điểm hoạt động không lọt ra các API công khai về bác sĩ
    await queryInterface.createTable("user_presence", {
      user_id: {
        type: Sequelize.BIGINT.UNSIGNED, allowNull: false, primaryKey: true,
        references: { model: "users", key: "id" }, onDelete: "CASCADE",
      },
      last_seen_at: { type: Sequelize.DATE, allowNull: false },
    });
    await queryInterface.addColumn("messages", "read_at", { type: Sequelize.DATE, allowNull: true });
    // Tin cũ coi như đã đọc, tránh báo hàng loạt sau khi nâng cấp
    await queryInterface.sequelize.query("UPDATE messages SET read_at = created_at");
    await queryInterface.addIndex("messages", ["receiver_id", "read_at"], { name: "idx_messages_unread" });
  },
  async down(queryInterface) {
    await queryInterface.removeIndex("messages", "idx_messages_unread");
    await queryInterface.removeColumn("messages", "read_at");
    await queryInterface.dropTable("user_presence");
  },
};
