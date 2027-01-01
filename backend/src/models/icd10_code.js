"use strict";
module.exports = (sequelize, DataTypes) =>
  sequelize.define(
    "Icd10Code",
    {
      code: { type: DataTypes.STRING(8), primaryKey: true },
      name: DataTypes.STRING,
      groupName: { type: DataTypes.STRING(100), field: "group_name" },
      isActive: { type: DataTypes.BOOLEAN, field: "is_active" },
    },
    { tableName: "icd10_codes" }
  );
