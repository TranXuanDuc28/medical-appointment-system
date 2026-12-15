"use strict";
/**
 * Song ngữ gói khám (package_translations) + nội dung động trang Tại viện (hospital_guide_items / hospital_guide_translations).
 * Bổ sung thêm original_price và badge_color trên bảng packages để hiển thị đầy đủ từ DB, không hardcode ở frontend.
 */
const ENGINE = "ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci";
const TS = `created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP`;

module.exports = {
  up: async (queryInterface) => {
    const q = (sql) => queryInterface.sequelize.query(sql);

    // 1) Bổ sung cột hiển thị tuỳ chọn cho packages (giá gốc, màu nhãn)
    const [pkgCols] = await q("SHOW COLUMNS FROM packages");
    const colNames = new Set(pkgCols.map((c) => c.Field));
    if (!colNames.has("original_price")) {
      await q("ALTER TABLE packages ADD COLUMN original_price DECIMAL(12,2) NULL AFTER price");
    }
    if (!colNames.has("badge_color")) {
      await q("ALTER TABLE packages ADD COLUMN badge_color VARCHAR(32) NULL AFTER category");
    }

    // 2) Bảng bản dịch gói khám (vi / en)
    await q(`CREATE TABLE IF NOT EXISTS package_translations (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      package_id BIGINT UNSIGNED NOT NULL,
      lang CHAR(2) NOT NULL,
      name VARCHAR(255) NOT NULL,
      badge VARCHAR(64) NULL,
      description TEXT NULL,
      items_summary VARCHAR(255) NULL,
      included_services TEXT NULL,
      excluded_services TEXT NULL,
      requirements TEXT NULL,
      notes TEXT NULL,
      ${TS},
      PRIMARY KEY (id),
      UNIQUE KEY uq_package_translations (package_id, lang),
      CONSTRAINT chk_package_translations_lang CHECK (lang IN ('vi','en')),
      CONSTRAINT chk_pt_included CHECK (included_services IS NULL OR JSON_VALID(included_services)),
      CONSTRAINT chk_pt_excluded CHECK (excluded_services IS NULL OR JSON_VALID(excluded_services)),
      CONSTRAINT fk_pt_package FOREIGN KEY (package_id) REFERENCES packages (id) ON DELETE CASCADE
    ) ${ENGINE}`);

    // 3) Nội dung hướng dẫn/thông tin bệnh viện (quy trình, BHYT, bảng giá, sơ đồ tầng, chỉ dẫn)
    await q(`CREATE TABLE IF NOT EXISTS hospital_guide_items (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      section_type ENUM('process','insurance','pricing','floor','direction') NOT NULL,
      item_key VARCHAR(64) NOT NULL,
      sort_order INT NOT NULL DEFAULT 0,
      icon VARCHAR(64) NULL,
      color VARCHAR(64) NULL,
      is_active TINYINT(1) NOT NULL DEFAULT 1,
      ${TS},
      PRIMARY KEY (id),
      UNIQUE KEY uq_hgi_key (item_key),
      KEY idx_hgi_section (section_type, is_active, sort_order)
    ) ${ENGINE}`);

    await q(`CREATE TABLE IF NOT EXISTS hospital_guide_translations (
      id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      item_id BIGINT UNSIGNED NOT NULL,
      lang CHAR(2) NOT NULL,
      badge VARCHAR(64) NULL,
      title VARCHAR(255) NOT NULL,
      subtitle VARCHAR(255) NULL,
      description MEDIUMTEXT NULL,
      extra_json TEXT NULL,
      ${TS},
      PRIMARY KEY (id),
      UNIQUE KEY uq_hgt_item_lang (item_id, lang),
      CONSTRAINT chk_hgt_lang CHECK (lang IN ('vi','en')),
      CONSTRAINT chk_hgt_extra CHECK (extra_json IS NULL OR JSON_VALID(extra_json)),
      CONSTRAINT fk_hgt_item FOREIGN KEY (item_id) REFERENCES hospital_guide_items (id) ON DELETE CASCADE
    ) ${ENGINE}`);
  },

  down: async (queryInterface) => {
    const q = (sql) => queryInterface.sequelize.query(sql);
    await q("DROP TABLE IF EXISTS hospital_guide_translations");
    await q("DROP TABLE IF EXISTS hospital_guide_items");
    await q("DROP TABLE IF EXISTS package_translations");

    const [pkgCols] = await q("SHOW COLUMNS FROM packages");
    const colNames = new Set(pkgCols.map((c) => c.Field));
    if (colNames.has("badge_color")) {
      await q("ALTER TABLE packages DROP COLUMN badge_color");
    }
    if (colNames.has("original_price")) {
      await q("ALTER TABLE packages DROP COLUMN original_price");
    }
  },
};
