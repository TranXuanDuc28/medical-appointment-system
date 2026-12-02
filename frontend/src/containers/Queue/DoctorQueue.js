import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import queueApi from "../../services/queueServices";
import useQueueSocket from "../../hooks/useQueueSocket";
import {
  errorText, formatElapsed, formatHm, minutesText,
  PRIORITY_LABEL, SOURCE_LABEL, ETA_BASIS_LABEL,
} from "./queueUtils";
import "./DoctorQueue.scss";

const POLL_MS = 20000;
const EMPTY_LINE = { name: "", quantity: 1, price: "", dosage: "", note: "" };
const EMPTY_FORM = { diagnosis: "", clinicalExam: "", conclusion: "", advice: "", allergy: "", examFee: "", lines: [{ ...EMPTY_LINE }] };

/** Bảng hàng đợi của bác sĩ: /doctor/queue */
export default function DoctorQueue() {
  const userInfo = useSelector((s) => s.user.userInfo);
  const doctorId = userInfo && userInfo.id;

  const [board, setBoard] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [emergency, setEmergency] = useState(null); // vé đang nhập lý do khẩn cấp
  const [reason, setReason] = useState("");
  const [finishing, setFinishing] = useState(null); // ca đang hoàn thành (hộp thoại bệnh án)
  const [form, setForm] = useState(EMPTY_FORM);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const res = await queueApi.doctorBoard();
    loadingRef.current = false;
    if (res.ok) { setBoard(res.data); setError(""); } else setError(errorText(res));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);

  const { connected } = useQueueSocket({
    doctorId,
    handlers: {
      DOCTOR_QUEUE_UPDATED: () => load(),
      ERROR: (e) => setError((e && e.message) || "Lỗi kết nối"),
    },
  });

  /** Chạy một thao tác, chặn bấm đúp, báo lỗi bằng tiếng Việt, rồi tải lại bảng. */
  const act = async (fn, okMsg) => {
    if (busy) return;
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res.ok) { if (okMsg) toast.success(okMsg); } else toast.error(errorText(res));
    load();
  };

  const submitEmergency = async () => {
    if (!reason.trim()) { toast.warn("Cần nhập lý do khẩn cấp"); return; }
    const t = emergency;
    setEmergency(null);
    setReason("");
    await act(() => queueApi.emergency(t.id, reason.trim()), `Đã đưa ${t.displayNo} lên đầu hàng`);
  };

  const openFinish = (t) => { setForm({ ...EMPTY_FORM, lines: [{ ...EMPTY_LINE }] }); setFinishing(t); };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setLine = (i, k, v) => setForm((f) => ({ ...f, lines: f.lines.map((l, j) => (j === i ? { ...l, [k]: v } : l)) }));
  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { ...EMPTY_LINE }] }));
  const removeLine = (i) => setForm((f) => ({ ...f, lines: f.lines.length > 1 ? f.lines.filter((_, j) => j !== i) : [{ ...EMPTY_LINE }] }));
  const medicineLines = form.lines.filter((l) => l.name.trim());
  const medicineTotal = medicineLines.reduce((s, l) => s + (Number(l.quantity) || 1) * (Number(l.price) || 0), 0);

  /** Hoàn thành ca khám: gửi kèm bệnh án (chẩn đoán, đơn thuốc, tiền khám). Hoá đơn (tiền khám + thuốc) và bệnh án được ghi cùng lúc. */
  const submitFinish = async () => {
    const t = finishing;
    const fee = form.examFee === "" ? undefined : Number(form.examFee);
    if (fee !== undefined && (!Number.isInteger(fee) || fee < 0)) { toast.warn("Tiền khám phải là số nguyên không âm"); return; }
    const encounter = {
      examFee: fee,
      exam: { diagnosis: form.diagnosis, clinicalExam: form.clinicalExam, conclusion: form.conclusion, advice: form.advice, allergy: form.allergy },
      prescription: medicineLines.map((l) => ({ name: l.name.trim(), quantity: Number(l.quantity) || 1, price: Number(l.price) || 0, dosage: l.dosage, note: l.note })),
    };
    setFinishing(null);
    await act(() => queueApi.finish(t.id, encounter), `Đã hoàn thành ${t.displayNo}. Hoá đơn đã lập, thu ngân thu tiền được ngay.`);
  };

  if (!doctorId) return <div className="dq-page"><p>Cần đăng nhập bằng tài khoản bác sĩ.</p></div>;

  const current = board && board.current[0];
  const waiting = board ? board.waiting : [];
  const done = board ? board.done : [];
  const stats = board ? board.stats : null;

  const elapsedSec = (t) => {
    const from = t.status === "IN_PROGRESS" ? t.startedAt : t.calledAt;
    return from ? (now - new Date(from).getTime()) / 1000 : 0;
  };

  return (
    <div className="dq-page">
      <div className="dq-top">
        <h2>Hàng đợi khám bệnh</h2>
        <span className={`dq-conn ${connected ? "on" : "off"}`}>{connected ? "Trực tiếp" : "Mất kết nối – tự tải lại"}</span>
        <button className="dq-link" onClick={load}>Tải lại</button>
      </div>

      {error && <div className="dq-error">{error}</div>}

      {stats && (
        <div className="dq-stats">
          <div><b>{stats.waiting}</b><span>đang chờ</span></div>
          <div><b>{stats.done}</b><span>đã khám</span></div>
          <div><b>{stats.noShow}</b><span>vắng mặt</span></div>
          <div><b>{stats.cancelled}</b><span>đã huỷ</span></div>
          <div><b>{stats.avgDurationMin ? `${stats.avgDurationMin}'` : "—"}</b><span>TB/ca</span></div>
        </div>
      )}

      {/* ---- ca hiện tại ---- */}
      <section className="dq-current">
        {current ? (
          <>
            <div className="dq-cur-head">
              <span className="dq-no">{current.displayNo}</span>
              <div>
                <div className="dq-name">{current.patientName || "Bệnh nhân"}</div>
                <div className="dq-meta">
                  {current.status === "IN_PROGRESS" ? "Đang khám" : `Đã gọi (lần ${current.callCount})`} · {SOURCE_LABEL[current.source] || current.source}
                  {current.priority !== "NORMAL" && <span className={`dq-pri ${current.priority}`}>{PRIORITY_LABEL[current.priority]}</span>}
                </div>
              </div>
              <div className="dq-timer">
                <div className="dq-timer-val">{formatElapsed(elapsedSec(current))}</div>
                {current.status === "IN_PROGRESS" && current.predictedDurationMin ? (
                  <div className={`dq-timer-sub ${elapsedSec(current) / 60 > current.predictedDurationMin ? "over" : ""}`}>
                    dự kiến {current.predictedDurationMin} phút
                  </div>
                ) : <div className="dq-timer-sub">kể từ lúc gọi</div>}
              </div>
            </div>
            <div className="dq-actions">
              {current.status === "CALLED" && (
                <>
                  <Button disabled={busy} variant="success" size="lg" onClick={() => act(() => queueApi.start(current.id), "Bắt đầu khám")}>Bắt đầu khám</Button>
                  <Button disabled={busy} variant="outline-primary" onClick={() => act(() => queueApi.call(current.id), `Đã gọi lại ${current.displayNo}`)}>Gọi lại</Button>
                  <Button disabled={busy} variant="outline-danger" onClick={() => act(() => queueApi.noShow(current.id), "Đã đánh vắng mặt")}>Vắng mặt</Button>
                </>
              )}
              {current.status === "IN_PROGRESS" && (
                <Button disabled={busy} variant="primary" size="lg" onClick={() => openFinish(current)}>Hoàn thành</Button>
              )}
            </div>
          </>
        ) : (
          <div className="dq-idle">
            <div>Chưa có ca nào đang khám.</div>
            <Button disabled={busy || waiting.length === 0} variant="success" size="lg" onClick={() => act(() => queueApi.callNext(), "Đã gọi số tiếp theo")}>
              Gọi số tiếp theo{waiting[0] ? ` (${waiting[0].displayNo})` : ""}
            </Button>
          </div>
        )}
      </section>

      {/* ---- hàng chờ ---- */}
      <section className="dq-card">
        <h4>Hàng chờ ({waiting.length})</h4>
        {waiting.length === 0 ? <p className="dq-empty">Không có bệnh nhân đang chờ.</p> : (
          <table className="dq-table">
            <thead><tr><th>Số</th><th>Bệnh nhân</th><th>Loại</th><th>Đã chờ từ</th><th>Dự kiến vào khám</th><th /></tr></thead>
            <tbody>
              {waiting.map((t) => (
                <tr key={t.id} className={t.priority === "EMERGENCY" ? "emg" : ""}>
                  <td className="dq-no-sm">{t.displayNo}</td>
                  <td>{t.patientName || "—"}</td>
                  <td>
                    {SOURCE_LABEL[t.source] || t.source}
                    {t.priority !== "NORMAL" && <span className={`dq-pri ${t.priority}`}>{PRIORITY_LABEL[t.priority]}</span>}
                  </td>
                  <td>{formatHm(t.checkInAt)}</td>
                  <td title={ETA_BASIS_LABEL[t.etaBasis] || ""}>
                    {formatHm(t.estimatedStartAt)} <small>({minutesText(t.estimatedWaitMin)}, trước {t.aheadCount ?? "?"} người)</small>
                  </td>
                  <td className="dq-row-actions">
                    <Button size="sm" variant="outline-primary" disabled={busy || !!current} title={current ? "Hoàn thành ca hiện tại trước" : ""}
                      onClick={() => act(() => queueApi.call(t.id), `Đã gọi ${t.displayNo}`)}>Gọi</Button>
                    {t.priority !== "EMERGENCY" && (
                      <Button size="sm" variant="outline-danger" disabled={busy} onClick={() => setEmergency(t)}>Khẩn cấp</Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        {waiting.length > 0 && !current && (
          <p className="dq-hint">Mẹo: nút "Gọi số tiếp theo" ở trên luôn lấy đúng người đứng đầu hàng theo quy tắc ưu tiên.</p>
        )}
      </section>

      {/* ---- đã xong ---- */}
      <section className="dq-card">
        <h4>Đã khám gần đây</h4>
        {done.length === 0 ? <p className="dq-empty">Chưa có ca nào hoàn thành.</p> : (
          <ul className="dq-done">
            {done.map((t) => (
              <li key={t.id}><b>{t.displayNo}</b> {t.patientName || ""} <small>{formatHm(t.startedAt)}–{formatHm(t.finishedAt)}</small></li>
            ))}
          </ul>
        )}
      </section>

      <Modal show={!!finishing} onHide={() => setFinishing(null)} centered size="lg" className="dq-finish">
        <Modal.Header closeButton><Modal.Title>Hoàn thành ca khám {finishing ? finishing.displayNo : ""}</Modal.Title></Modal.Header>
        <Modal.Body>
          <p className="text-muted">Mọi mục đều không bắt buộc. Hoá đơn tiền khám luôn được lập tự động; thuốc kê ở đây sẽ được cộng vào hoá đơn.</p>
          <div className="row g-2">
            <div className="col-md-6"><label>Chẩn đoán</label><textarea className="form-control" rows={2} value={form.diagnosis} onChange={(e) => setField("diagnosis", e.target.value)} /></div>
            <div className="col-md-6"><label>Khám lâm sàng</label><textarea className="form-control" rows={2} value={form.clinicalExam} onChange={(e) => setField("clinicalExam", e.target.value)} /></div>
            <div className="col-md-6"><label>Kết luận / hướng điều trị</label><textarea className="form-control" rows={2} value={form.conclusion} onChange={(e) => setField("conclusion", e.target.value)} /></div>
            <div className="col-md-6"><label>Lời dặn</label><textarea className="form-control" rows={2} value={form.advice} onChange={(e) => setField("advice", e.target.value)} /></div>
            <div className="col-md-6"><label>Dị ứng</label><input className="form-control" value={form.allergy} onChange={(e) => setField("allergy", e.target.value)} /></div>
            <div className="col-md-6"><label>Tiền khám (đ) — để trống = giá của bác sĩ</label><input className="form-control" inputMode="numeric" value={form.examFee} onChange={(e) => setField("examFee", e.target.value.replace(/[^0-9]/g, ""))} /></div>
          </div>
          <h6 className="mt-3">Đơn thuốc</h6>
          {form.lines.map((l, i) => (
            <div className="row g-1 mb-1 dq-line" key={i}>
              <div className="col-md-4"><input className="form-control" placeholder="Tên thuốc" value={l.name} onChange={(e) => setLine(i, "name", e.target.value)} /></div>
              <div className="col-md-1"><input className="form-control" placeholder="SL" inputMode="numeric" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value.replace(/[^0-9]/g, ""))} /></div>
              <div className="col-md-2"><input className="form-control" placeholder="Đơn giá" inputMode="numeric" value={l.price} onChange={(e) => setLine(i, "price", e.target.value.replace(/[^0-9]/g, ""))} /></div>
              <div className="col-md-2"><input className="form-control" placeholder="Liều dùng" value={l.dosage} onChange={(e) => setLine(i, "dosage", e.target.value)} /></div>
              <div className="col-md-2"><input className="form-control" placeholder="Cách dùng" value={l.note} onChange={(e) => setLine(i, "note", e.target.value)} /></div>
              <div className="col-md-1"><Button size="sm" variant="outline-danger" onClick={() => removeLine(i)} title="Xoá dòng">×</Button></div>
            </div>
          ))}
          <Button size="sm" variant="outline-primary" onClick={addLine}>+ Thêm thuốc</Button>
          <div className="mt-2">Tiền thuốc: <b>{medicineTotal.toLocaleString("vi-VN")} đ</b></div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setFinishing(null)}>Quay lại</Button>
          <Button variant="primary" disabled={busy} onClick={submitFinish}>Hoàn thành ca khám</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={!!emergency} onHide={() => setEmergency(null)} centered>
        <Modal.Header closeButton><Modal.Title>Ưu tiên khẩn cấp {emergency ? emergency.displayNo : ""}</Modal.Title></Modal.Header>
        <Modal.Body>
          <p>Ca này sẽ được đưa lên đầu hàng. Lý do được lưu vào nhật ký (bắt buộc).</p>
          <textarea className="form-control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: đau ngực cấp, khó thở…" autoFocus />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setEmergency(null)}>Huỷ</Button>
          <Button variant="danger" onClick={submitEmergency}>Xác nhận khẩn cấp</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
