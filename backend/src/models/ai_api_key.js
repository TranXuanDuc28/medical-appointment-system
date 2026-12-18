"use strict";
/** Kho API token AI (Gemini...) mã hoá AES-256-GCM phục vụ xoay vòng tự động khi 429 / hết hạn. */
module.exports = (sequelize, DataTypes) => {
  const AiApiKey = sequelize.define(
    "AiApiKey",
    {
      provider: {
        type: DataTypes.STRING(32),
        allowNull: false,
        defaultValue: "GEMINI",
      },
      label: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      keyEncrypted: {
        type: DataTypes.TEXT,
        allowNull: false,
        field: "key_encrypted",
      },
      keyMasked: {
        type: DataTypes.STRING(40),
        allowNull: false,
        field: "key_masked",
      },
      modelName: {
        type: DataTypes.STRING(80),
        allowNull: false,
        defaultValue: "gemini-2.5-flash",
        field: "model_name",
      },
      priority: {
        type: DataTypes.INTEGER,
        allowNull: false,
        defaultValue: 100,
      },
      status: {
        type: DataTypes.STRING(24),
        allowNull: false,
        defaultValue: "ACTIVE",
      },
      cooldownUntil: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "cooldown_until",
      },
      requestCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "request_count",
      },
      successCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "success_count",
      },
      errorCount: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        defaultValue: 0,
        field: "error_count",
      },
      lastUsedAt: {
        type: DataTypes.DATE,
        allowNull: true,
        field: "last_used_at",
      },
      lastError: {
        type: DataTypes.STRING(500),
        allowNull: true,
        field: "last_error",
      },
      createdBy: {
        type: DataTypes.BIGINT.UNSIGNED,
        allowNull: true,
        field: "created_by",
      },
    },
    { tableName: "ai_api_keys" }
  );
  return AiApiKey;
};
