import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import queueApi from "../../services/queueServices";
import { errorText, formatHm, minutesText, PRIORITY_LABEL, REASON_LABEL, SOURCE_LABEL } from "./queueUtils";
import "./Triage.scss";

const POLL_MS = 10000;

/** Phút đã chờ kể từ lúc check-in. */
const waitedMin = (iso, now) => (iso ? Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000)) : null);

/** Phân loại khẩn cấp (điều dưỡng/bác sĩ): mọi bệnh nhân đang chờ hôm nay theo phòng, nâng khẩn cấp có lý do bắt buộc: /triage */
export default function Triage() {
  const userInfo = useSelector((s) => s.user.userInfo);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [filter, setFilter] = useState("");
  const [target, setTarget] = useState(null); // vé đang nhập lý do khẩn cấp
  const [reason, setReason] = useState("");
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const res = await queueApi.triage();
    loadingRef.current = false;
    if (res.ok) { setData(res.data); setError(""); } else setError(errorText(res));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  const submit = async () => {
    if (!reason.trim()) { toast.warn("Cần nhập lý do khẩn cấp"); return; }
    if (busy) return;
    const t = target;
    setBusy(true);
    const res = await queueApi.emergency(t.id, reason.trim());
    setBusy(false);
    if (res.ok) { toast.success(`Đã đưa ${t.displayNo} lên đầu hàng`); setTarget(null); setReason(""); } else toast.error(errorText(res));
    load();
  };

  if (!userInfo || !userInfo.id) return <div className="tr-page"><p>Cần đăng nhập.</p></div>;

  const q = filter.trim().toLowerCase();
  const match = (t) => !q || (t.displayNo || "").toLowerCase().includes(q) || (t.patientName || "").toLowerCase().includes(q);
  const rooms = data ? data.rooms.map((r) => ({ ...r, tickets: r.tickets.filter(match) })).filter((r) => r.tickets.length) : [];

  return (
    <div className="tr-page">
      <div className="tr-top">
        <h2>Phân loại khẩn cấp</h2>
        <input className="form-control tr-search" placeholder="Tìm theo số hoặc tên bệnh nhân" value={filter} onChange={(e) => setFilter(e.target.value)} />
      </div>
      <p className="tr-hint">Chỉ nâng ưu tiên khi bệnh nhân có dấu hiệu cần khám ngay. Lý do bắt buộc và được ghi vào nhật ký. Danh sách tự cập nhật mỗi 10 giây.</p>
      {error && <div className="tr-error">{error}</div>}
      {data && <p className="tr-total">Đang chờ: <b>{data.total}</b> bệnh nhân</p>}
      {data && rooms.length === 0 && <p className="tr-empty">{q ? "Không có bệnh nhân khớp." : "Hiện không có bệnh nhân đang chờ."}</p>}

      {rooms.map((r) => (
        <section className="tr-room" key={r.room.id}>
          <h4>{r.room.name || r.room.code} <small>({r.tickets.length} chờ)</small></h4>
          <table className="tr-table">
            <thead><tr><th>Số</th><th>Bệnh nhân</th><th>Nguồn</th><th>Đã chờ</th><th>Dự kiến gọi</th><th /></tr></thead>
            <tbody>
              {r.tickets.map((t) => {
                const emg = t.priority === "EMERGENCY";
                const w = waitedMin(t.checkInAt, now);
                return (
                  <tr key={t.id} className={emg ? "emg" : ""}>
                    <td className="tr-no">{t.displayNo}</td>
                    <td>
                      {t.patientName || "—"}
                      {t.priority !== "NORMAL" && <span className={`tr-pri ${t.priority}`} title={REASON_LABEL[t.priorityReason] || ""}>{PRIORITY_LABEL[t.priority] || t.priority}</span>}
                    </td>
                    <td>{SOURCE_LABEL[t.source] || t.source}</td>
                    <td>{w === null ? "—" : `${w} phút`}</td>
                    <td>{t.estimatedStartAt ? `${formatHm(t.estimatedStartAt)} (~${minutesText(t.estimatedWaitMin)})` : "—"}</td>
                    <td>
                      {emg ? <span className="tr-done">Đã khẩn cấp</span>
                        : <button className="btn btn-sm btn-danger" disabled={busy} onClick={() => { setTarget(t); setReason(""); }}>Nâng khẩn cấp</button>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      ))}

      <Modal show={!!target} onHide={() => setTarget(null)} centered>
        <Modal.Header closeButton><Modal.Title>Nâng khẩn cấp {target ? target.displayNo : ""}</Modal.Title></Modal.Header>
        <Modal.Body>
          <p>{target && target.patientName ? <b>{target.patientName}</b> : null} sẽ được đưa lên đầu hàng của phòng. Lý do được lưu vào nhật ký (bắt buộc).</p>
          <textarea className="form-control" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: đau ngực cấp, khó thở, sốt cao co giật…" autoFocus />
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setTarget(null)}>Huỷ</Button>
          <Button variant="danger" disabled={busy} onClick={submit}>Xác nhận khẩn cấp</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
