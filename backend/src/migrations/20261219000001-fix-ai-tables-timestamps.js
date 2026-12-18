"use strict";

/**
 * Chuẩn hoá tên cột thời gian của ai_api_keys & chat_feedbacks sang snake_case (created_at, updated_at)
 * để khớp cấu hình global `underscored: true` của Sequelize (models/index.js).
 * Dùng raw ALTER TABLE ... CHANGE COLUMN để tránh lỗi Sequelize bọc chuỗi 'CURRENT_TIMESTAMP' trên MySQL 8.
 */
module.exports = {
  async up(queryInterface) {
    const renameIfNeeded = async (tableName, hasRatingIdx = false) => {
      let cols = null;
      try {
        cols = await queryInterface.describeTable(tableName);
      } catch (_) {
        return;
      }
      if (!cols) return;

      if (hasRatingIdx && cols.createdAt && !cols.created_at) {
        await queryInterface
          .removeIndex(tableName, "idx_chat_feedbacks_rating_date")
          .catch(() => {});
      }
      if (cols.createdAt && !cols.created_at) {
        await queryInterface.sequelize.query(
          `ALTER TABLE \`${tableName}\` CHANGE COLUMN \`createdAt\` \`created_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`
        );
      }
      if (cols.updatedAt && !cols.updated_at) {
        await queryInterface.sequelize.query(
          `ALTER TABLE \`${tableName}\` CHANGE COLUMN \`updatedAt\` \`updated_at\` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP`
        );
      }
      if (hasRatingIdx && cols.createdAt && !cols.created_at) {
        await queryInterface
          .addIndex(tableName, ["rating", "created_at"], {
            name: "idx_chat_feedbacks_rating_date",
          })
          .catch(() => {});
      }
    };

    await renameIfNeeded("ai_api_keys", false);
    await renameIfNeeded("chat_feedbacks", true);
  },

  async down() {
    // No-op: snake_case is the canonical schema convention.
  },
};
