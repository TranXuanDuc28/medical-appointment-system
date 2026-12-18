"use strict";

module.exports = {
  async up(queryInterface, Sequelize) {
    const tables = await queryInterface.showAllTables();
    const has = (name) =>
      tables.some((t) =>
        typeof t === "string"
          ? t.toLowerCase() === name
          : Object.values(t).some((v) => String(v).toLowerCase() === name)
      );

    if (!has("ai_api_keys")) {
      await queryInterface.createTable("ai_api_keys", {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          primaryKey: true,
          autoIncrement: true,
        },
        provider: {
          type: Sequelize.STRING(32),
          allowNull: false,
          defaultValue: "GEMINI",
        },
        label: {
          type: Sequelize.STRING(120),
          allowNull: false,
        },
        key_encrypted: {
          type: Sequelize.TEXT,
          allowNull: false,
        },
        key_masked: {
          type: Sequelize.STRING(40),
          allowNull: false,
        },
        model_name: {
          type: Sequelize.STRING(80),
          allowNull: false,
          defaultValue: "gemini-2.5-flash",
        },
        priority: {
          type: Sequelize.INTEGER,
          allowNull: false,
          defaultValue: 100,
        },
        status: {
          type: Sequelize.STRING(24),
          allowNull: false,
          defaultValue: "ACTIVE",
        },
        cooldown_until: {
          type: Sequelize.DATE,
          allowNull: true,
        },
        request_count: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        success_count: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        error_count: {
          type: Sequelize.INTEGER.UNSIGNED,
          allowNull: false,
          defaultValue: 0,
        },
        last_used_at: {
          type: Sequelize.DATE,
          allowNull: true,
        },
        last_error: {
          type: Sequelize.STRING(500),
          allowNull: true,
        },
        created_by: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      });
      await queryInterface.addIndex("ai_api_keys", ["provider", "status", "priority"], {
        name: "idx_ai_api_keys_pool",
      });
    }

    if (!has("chat_feedbacks")) {
      await queryInterface.createTable("chat_feedbacks", {
        id: {
          type: Sequelize.BIGINT.UNSIGNED,
          primaryKey: true,
          autoIncrement: true,
        },
        session_id: {
          type: Sequelize.STRING(100),
          allowNull: false,
        },
        user_id: {
          type: Sequelize.BIGINT.UNSIGNED,
          allowNull: true,
        },
        rating: {
          type: Sequelize.TINYINT,
          allowNull: false,
        },
        user_message: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        bot_message: {
          type: Sequelize.TEXT,
          allowNull: true,
        },
        comment: {
          type: Sequelize.STRING(500),
          allowNull: true,
        },
        model_used: {
          type: Sequelize.STRING(80),
          allowNull: true,
        },
        created_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
        updated_at: {
          type: Sequelize.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      });
      await queryInterface.addIndex("chat_feedbacks", ["rating", "created_at"], {
        name: "idx_chat_feedbacks_rating_date",
      });
    }
  },

  async down(queryInterface) {
    await queryInterface.dropTable("chat_feedbacks").catch(() => {});
    await queryInterface.dropTable("ai_api_keys").catch(() => {});
  },
};
