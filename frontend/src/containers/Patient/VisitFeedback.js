import React, { useState } from "react";
import { toast } from "react-toastify";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText } from "../Queue/queueUtils";
import "./VisitFeedback.scss";

const LABELS = ["", "Rất tệ", "Chưa tốt", "Bình thường", "Tốt", "Rất tốt"];
const COMMENT_MAX = 1000;

/** Chọn 1–5 sao bằng nút radio (bàn phím và đọc màn hình dùng được). `value` = 0 nghĩa là chưa chọn; `allowClear` cho bấm lại để bỏ chọn (mục tuỳ chọn). */
export function StarPicker({ value, onChange, name, disabled, allowClear }) {
  return (
    <div className="vf-stars" role="radiogroup" aria-label={name}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sao – ${LABELS[n]}`}
          className={n <= value ? "on" : ""} disabled={disabled} onClick={() => onChange(allowClear && value === n ? 0 : n)}
        >
          ★
        </button>
      ))}
      <span className="vf-label">{value ? LABELS[value] : "Chưa chọn"}</span>
    </div>
  );
}

/** Form đánh giá một lượt khám đã xong. `onDone(visitId)` gọi sau khi gửi thành công hoặc khi đã đánh giá từ trước. */
function FeedbackCard({ item, onDone }) {
  const [rating, setRating] = useState(0);
  const [waitRating, setWait] = useState(0);
  const [doctorRating, setDoctor] = useState(0);
  const [comment, setComment] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    if (!rating) { toast.warn("Hãy chọn số sao hài lòng chung"); return; }
    setBusy(true);
    const res = await queueApi.submitFeedback({
      visitId: item.visitId, rating,
      ...(waitRating ? { waitRating } : {}), ...(doctorRating ? { doctorRating } : {}),
      ...(comment.trim() ? { comment: comment.trim() } : {}),
    });
    setBusy(false);
    if (res.ok) { toast.success("Cảm ơn bạn đã đánh giá!"); onDone(item.visitId); return; }
    if (res.reason === "ALREADY") { toast.info("Bạn đã đánh giá lượt khám này rồi"); onDone(item.visitId); return; }
    toast.error(errorText(res));
  };

  return (
    <div className="vf-card">
      <div className="vf-head">
        <b>Số {item.displayNo}</b> · {moment(item.visitDate).format("DD/MM/YYYY")}
        {item.doctorName ? ` · BS ${item.doctorName}` : ""}{item.roomName ? ` · ${item.roomName}` : ""}
      </div>
      <div className="vf-row"><span>Hài lòng chung <i>*</i></span><StarPicker name="Hài lòng chung" value={rating} onChange={setRating} disabled={busy} /></div>
      <div className="vf-row"><span>Thời gian chờ</span><StarPicker allowClear name="Thời gian chờ" value={waitRating} onChange={setWait} disabled={busy} /></div>
      <div className="vf-row"><span>Bác sĩ</span><StarPicker allowClear name="Bác sĩ" value={doctorRating} onChange={setDoctor} disabled={busy} /></div>
      <textarea
        className="form-control" rows={2} maxLength={COMMENT_MAX} placeholder="Góp ý thêm (không bắt buộc)"
        value={comment} onChange={(e) => setComment(e.target.value)} disabled={busy}
      />
      <div className="vf-foot">
        <small>{comment.length}/{COMMENT_MAX}</small>
        <button className="vf-submit" disabled={busy || !rating} onClick={submit}>{busy ? "Đang gửi…" : "Gửi đánh giá"}</button>
      </div>
    </div>
  );
}

/** Danh sách lượt khám đã xong chưa đánh giá (30 ngày gần nhất). Không có lượt nào thì không hiển thị gì. */
export default function VisitFeedback({ pending, onDone }) {
  if (!pending || pending.length === 0) return null;
  return (
    <section className="vf-section">
      <h4>Đánh giá lần khám</h4>
      <p className="vf-sub">Ý kiến của bạn giúp phòng khám giảm thời gian chờ và phục vụ tốt hơn.</p>
      <div className="vf-cards-list">
        {pending.map((p) => <FeedbackCard key={p.visitId} item={p} onDone={onDone} />)}
      </div>
    </section>
  );
}
