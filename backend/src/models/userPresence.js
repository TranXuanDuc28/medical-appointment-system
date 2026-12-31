"use strict";
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "UserPresence",
    {
      userId: { type: DataTypes.BIGINT.UNSIGNED, primaryKey: true },
      lastSeenAt: DataTypes.DATE,
    },
    { tableName: "user_presence", timestamps: false }
  );
