"use strict";
module.exports = (sequelize, DataTypes) => {
  const HospitalGuideItem = sequelize.define(
    "HospitalGuideItem",
    {
      sectionType: DataTypes.ENUM("process", "insurance", "pricing", "floor", "direction"),
      itemKey: DataTypes.STRING(64),
      sortOrder: DataTypes.INTEGER,
      icon: DataTypes.STRING(64),
      color: DataTypes.STRING(64),
      isActive: DataTypes.BOOLEAN,
    },
    { tableName: "hospital_guide_items" }
  );
  HospitalGuideItem.associate = (models) => {
    HospitalGuideItem.hasMany(models.HospitalGuideTranslation, {
      foreignKey: "itemId",
      as: "translations",
    });
  };
  return HospitalGuideItem;
};
