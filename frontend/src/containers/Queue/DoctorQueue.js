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

  /** Lịch hẹn còn S2 sau khi khám xong: bác sĩ phải lập đơn thuốc/hoá đơn ở Quản lý bệnh nhân thì thu ngân mới thu được. */
  const needsInvoice = (t) => !!(t && t.booking && t.booking.status === "CONFIRMED");
  const billingHint = (t) => (needsInvoice(t) ? "Hoàn thành ca khám. Nhớ lập đơn thuốc/hoá đơn ở mục Quản lý bệnh nhân để thu ngân thu tiền." : "Hoàn thành ca khám");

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
                <Button disabled={busy} variant="primary" size="lg" onClick={() => act(() => queueApi.finish(current.id), billingHint(current))}>Hoàn thành</Button>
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
              <li key={t.id}><b>{t.displayNo}</b> {t.patientName || ""} <small>{formatHm(t.startedAt)}–{formatHm(t.finishedAt)}</small>{needsInvoice(t) ? <span className="dq-pri" title="Vào Quản lý bệnh nhân để lập đơn thuốc/hoá đơn">Chưa lập hoá đơn</span> : null}</li>
            ))}
          </ul>
        )}
      </section>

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
