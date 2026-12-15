"use strict";
module.exports = (sequelize, DataTypes) => {
  const HospitalGuideTranslation = sequelize.define(
    "HospitalGuideTranslation",
    {
      itemId: DataTypes.BIGINT.UNSIGNED,
      lang: DataTypes.CHAR(2),
      badge: DataTypes.STRING(64),
      title: DataTypes.STRING,
      subtitle: DataTypes.STRING,
      description: DataTypes.TEXT("medium"),
      extraJson: DataTypes.TEXT,
    },
    { tableName: "hospital_guide_translations" }
  );
  HospitalGuideTranslation.associate = (models) => {
    HospitalGuideTranslation.belongsTo(models.HospitalGuideItem, {
      foreignKey: "itemId",
      as: "item",
    });
  };
  return HospitalGuideTranslation;
};
