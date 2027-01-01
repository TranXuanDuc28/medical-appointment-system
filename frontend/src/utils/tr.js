/**
 * Chuỗi song ngữ viết tại chỗ: tr("Lưu", "Save").
 * redux.js cập nhật ngôn ngữ mỗi khi store đổi; component phải đăng ký state.app.language thì mới vẽ lại.
 */
let english = false;

export const setTrLanguage = (language) => {
  english = language === "en";
};

export const tr = (vi, en) => (english ? en : vi);
