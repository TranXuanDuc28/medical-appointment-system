import React from "react";
import "./DraftNotice.scss";

const two = (n) => String(n).padStart(2, "0");

/** Dòng báo đã khôi phục bản nháp, kèm nút bỏ nháp. `at` rỗng thì không hiện. */
export default function DraftNotice({ at, onDiscard, en }) {
  if (!at) return null;
  const d = new Date(at);
  const time = `${two(d.getHours())}:${two(d.getMinutes())}`;
  return (
    <div className="draft-notice" role="status">
      <span>{en ? `Restored what you were typing (saved at ${time}).` : `Đã khôi phục nội dung bạn đang nhập dở (lưu lúc ${time}).`}</span>
      <button type="button" onClick={onDiscard}>{en ? "Discard draft" : "Xoá nháp"}</button>
    </div>
  );
}
