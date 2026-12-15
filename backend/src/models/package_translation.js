"use strict";
module.exports = (sequelize, DataTypes) => {
  const PackageTranslation = sequelize.define(
    "PackageTranslation",
    {
      packageId: DataTypes.BIGINT.UNSIGNED,
      lang: DataTypes.CHAR(2),
      name: DataTypes.STRING,
      badge: DataTypes.STRING(64),
      description: DataTypes.TEXT,
      itemsSummary: DataTypes.STRING,
      includedServices: DataTypes.TEXT,
      excludedServices: DataTypes.TEXT,
      requirements: DataTypes.TEXT,
      notes: DataTypes.TEXT,
    },
    { tableName: "package_translations" }
  );
  PackageTranslation.associate = (models) => {
    PackageTranslation.belongsTo(models.Package, { foreignKey: "packageId", as: "packageData" });
  };
  return PackageTranslation;
};
