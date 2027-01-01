/**
 * Lưu nháp form đang nhập, để lỡ tải lại trang hoặc đóng form thì không mất.
 * - Nháp gắn với tài khoản đang đăng nhập (người khác dùng chung máy không mở được) và tự hết hạn sau 12 giờ.
 * - Đã đăng nhập: localStorage (còn sau khi tắt tab). Khách chưa đăng nhập: sessionStorage (đóng tab là mất, vì có thể là máy dùng chung).
 * - Đăng xuất thì xoá hết (xem redux.js). Không dùng cho mật khẩu, thanh toán, khoá API.
 */
const PREFIX = "lc_draft:";
export const DRAFT_TTL_MS = 12 * 60 * 60 * 1000;

let ownerOf = () => null;
export const bindDraftOwner = (fn) => { ownerOf = fn; };

const store = () => (ownerOf() ? window.localStorage : window.sessionStorage);

export const pickFields = (source, fields) => fields.reduce((o, k) => ({ ...o, [k]: source[k] }), {});

export const clearAllDrafts = () => {
  [window.localStorage, window.sessionStorage].forEach((s) => {
    try {
      Object.keys(s).filter((k) => k.startsWith(PREFIX)).forEach((k) => s.removeItem(k));
    } catch (e) { /* trình duyệt chặn lưu trữ: bỏ qua */ }
  });
};

export class FormDraft {
  constructor(name) {
    this.name = name;
    this.key = null;
    this.base = null;
  }

  /** Bắt đầu theo dõi một bản ghi. `values` là nội dung lúc mới mở. Trả { data, at } nếu có nháp cần khôi phục. */
  start(id, values) {
    this.key = `${PREFIX}${ownerOf() || "guest"}:${this.name}:${id}`;
    this.base = JSON.stringify(values);
    try {
      const saved = JSON.parse(store().getItem(this.key));
      if (saved && Date.now() - saved.at < DRAFT_TTL_MS && JSON.stringify(saved.data) !== this.base) {
        return { data: saved.data, at: saved.at };
      }
      store().removeItem(this.key);
    } catch (e) { /* nháp hỏng hoặc không đọc được: coi như không có */ }
    return null;
  }

  /** Gọi mỗi khi nội dung đổi: khác lúc mở thì lưu, trở về như cũ thì bỏ nháp. */
  keep(values) {
    if (!this.key) return;
    try {
      if (JSON.stringify(values) === this.base) store().removeItem(this.key);
      else store().setItem(this.key, JSON.stringify({ at: Date.now(), data: values }));
    } catch (e) { /* đầy bộ nhớ: giữ form chạy bình thường */ }
  }

  /** Người dùng bỏ nháp: trả lại nội dung lúc mới mở. */
  discard() {
    if (!this.key) return null;
    try { store().removeItem(this.key); } catch (e) { /* bỏ qua */ }
    return JSON.parse(this.base);
  }

  /** Đã lưu thành công: xoá nháp và ngừng theo dõi. */
  clear() {
    this.discard();
    this.stop();
  }

  stop() {
    this.key = null;
    this.base = null;
  }
}
