"use strict";
/**
 * Bổ sung cột song ngữ (EN) và siêu dữ liệu hiển thị cho hệ thống bài test đánh giá sức khỏe
 * (category_questions, questions, question_options). Giữ tương thích 100% với CRUD quản trị cũ.
 */
module.exports = {
  up: async (queryInterface) => {
    const q = (sql) => queryInterface.sequelize.query(sql);

    const [catCols] = await q("SHOW COLUMNS FROM category_questions");
    const catSet = new Set(catCols.map((c) => c.Field));
    if (!catSet.has("title_en")) {
      await q("ALTER TABLE category_questions ADD COLUMN title_en VARCHAR(255) NULL AFTER title");
    }
    if (!catSet.has("summary_vi")) {
      await q("ALTER TABLE category_questions ADD COLUMN summary_vi TEXT NULL AFTER description");
    }
    if (!catSet.has("summary_en")) {
      await q("ALTER TABLE category_questions ADD COLUMN summary_en TEXT NULL AFTER summary_vi");
    }
    if (!catSet.has("icon")) {
      await q("ALTER TABLE category_questions ADD COLUMN icon VARCHAR(64) NULL AFTER summary_en");
    }
    if (!catSet.has("recommended_specialty_id")) {
      await q("ALTER TABLE category_questions ADD COLUMN recommended_specialty_id BIGINT UNSIGNED NULL AFTER icon");
      await q(
        "ALTER TABLE category_questions ADD CONSTRAINT fk_cq_recommended_specialty FOREIGN KEY (recommended_specialty_id) REFERENCES specialties (id) ON DELETE SET NULL"
      );
    }

    const [qCols] = await q("SHOW COLUMNS FROM questions");
    const qSet = new Set(qCols.map((c) => c.Field));
    if (!qSet.has("question_text_en")) {
      await q("ALTER TABLE questions ADD COLUMN question_text_en TEXT NULL AFTER question_text");
    }

    const [optCols] = await q("SHOW COLUMNS FROM question_options");
    const optSet = new Set(optCols.map((c) => c.Field));
    if (!optSet.has("option_text_en")) {
      await q("ALTER TABLE question_options ADD COLUMN option_text_en VARCHAR(255) NULL AFTER option_text");
    }
  },

  down: async (queryInterface) => {
    const q = (sql) => queryInterface.sequelize.query(sql);

    const [optCols] = await q("SHOW COLUMNS FROM question_options");
    if (optCols.some((c) => c.Field === "option_text_en")) {
      await q("ALTER TABLE question_options DROP COLUMN option_text_en");
    }

    const [qCols] = await q("SHOW COLUMNS FROM questions");
    if (qCols.some((c) => c.Field === "question_text_en")) {
      await q("ALTER TABLE questions DROP COLUMN question_text_en");
    }

    const [catCols] = await q("SHOW COLUMNS FROM category_questions");
    const catSet = new Set(catCols.map((c) => c.Field));
    if (catSet.has("recommended_specialty_id")) {
      await q("ALTER TABLE category_questions DROP FOREIGN KEY fk_cq_recommended_specialty");
      await q("ALTER TABLE category_questions DROP COLUMN recommended_specialty_id");
    }
    if (catSet.has("icon")) await q("ALTER TABLE category_questions DROP COLUMN icon");
    if (catSet.has("summary_en")) await q("ALTER TABLE category_questions DROP COLUMN summary_en");
    if (catSet.has("summary_vi")) await q("ALTER TABLE category_questions DROP COLUMN summary_vi");
    if (catSet.has("title_en")) await q("ALTER TABLE category_questions DROP COLUMN title_en");
  },
};
