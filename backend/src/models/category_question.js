"use strict";
module.exports = (sequelize, DataTypes) => {
  const C = sequelize.define(
    "Category_Question",
    {
      title: { type: DataTypes.STRING(255), allowNull: false },
      title_en: DataTypes.STRING(255),
      description: DataTypes.TEXT,
      summary_vi: DataTypes.TEXT,
      summary_en: DataTypes.TEXT,
      icon: DataTypes.STRING(64),
      recommended_specialty_id: DataTypes.BIGINT.UNSIGNED,
      is_active: { type: DataTypes.BOOLEAN, defaultValue: true },
    },
    { tableName: "category_questions" }
  );
  C.associate = (models) => {
    C.hasMany(models.Question, { foreignKey: "category_question_id", as: "questions" });
    C.belongsTo(models.Specialty, { foreignKey: "recommended_specialty_id", as: "recommendedSpecialty" });
  };
  return C;
};
