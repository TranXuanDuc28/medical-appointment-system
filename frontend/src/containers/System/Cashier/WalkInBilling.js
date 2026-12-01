import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import queueApi from "../../../services/queueServices";
import { errorText, formatHm } from "../../Queue/queueUtils";
import "./WalkInBilling.scss";

const POLL_MS = 15000;
const METHODS = { CASH: "Tiền mặt", TRANSFER: "Chuyển khoản", CARD: "Thẻ" };
const money = (n) => (n === null || n === undefined ? "—" : `${Number(n).toLocaleString("vi-VN")} đ`);
const todayStr = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** Thu tiền bệnh nhân vãng lai đã khám xong (không có lịch hẹn nên không nằm ở màn hình viện phí theo lịch hẹn): /system/walk-in-billing */
export default function WalkInBilling() {
  const [date, setDate] = useState(todayStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [target, setTarget] = useState(null); // vé đang thu tiền
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const res = await queueApi.walkInBills(date);
    loadingRef.current = false;
    if (res.ok) { setData(res.data); setError(""); } else setError(errorText(res));
  }, [date]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);

  const open = (t) => { setTarget(t); setAmount(t.suggestedAmount ? String(t.suggestedAmount) : ""); setMethod("CASH"); };

  const submit = async () => {
    if (busy || !target) return;
    const value = Number(String(amount).replace(/[^\d]/g, ""));
    if (!value) { toast.warn("Cần nhập số tiền (số nguyên dương)"); return; }
    setBusy(true);
    const res = await queueApi.billWalkIn(target.ticketId, { amount: value, method });
    setBusy(false);
    if (res.ok) { toast.success(`Đã thu ${money(value)} – ${target.displayNo}`); setTarget(null); } else toast.error(errorText(res));
    load();
  };

  const items = data ? data.items : [];

  return (
    <div className="wb-page">
      <div className="wb-top">
        <h2>Thu tiền bệnh nhân vãng lai</h2>
        <input type="date" className="form-control wb-date" value={date} max={todayStr()} onChange={(e) => setDate(e.target.value || todayStr())} />
      </div>
      <p className="wb-hint">Bệnh nhân vãng lai không có lịch hẹn nên không xuất hiện ở mục Quản lý viện phí. Chỉ thu sau khi bác sĩ đã hoàn thành ca khám; mỗi người một hoá đơn. Bệnh nhân đặt lịch vẫn thu ở mục Quản lý viện phí.</p>
      {error && <div className="wb-error">{error}</div>}
      {data && <p className="wb-total">Chưa thu: <b>{data.unpaid}</b> / {items.length} người đã khám</p>}
      {data && items.length === 0 && <p className="wb-empty">Chưa có bệnh nhân vãng lai nào khám xong trong ngày.</p>}

      {items.length > 0 && (
        <table className="wb-table">
          <thead><tr><th>Số</th><th>Bệnh nhân</th><th>Bác sĩ / phòng</th><th>Khám xong</th><th>Thanh toán</th><th /></tr></thead>
          <tbody>
            {items.map((t) => (
              <tr key={t.ticketId} className={t.paid ? "paid" : ""}>
                <td className="wb-no">{t.displayNo}</td>
                <td>{t.patientName || "—"}{t.phone ? <div className="wb-sub">{t.phone}</div> : null}</td>
                <td>{t.doctorName || "—"}<div className="wb-sub">{t.room ? t.room.name : ""}</div></td>
                <td>{formatHm(t.finishedAt)}</td>
                <td>
                  {t.paid
                    ? <span className="wb-paid">Đã thu {money(t.amount)}<div className="wb-sub">{METHODS[t.paymentMethod] || t.paymentMethod}{t.cashier ? ` · ${t.cashier}` : ""}</div></span>
                    : <span className="wb-unpaid">Chưa thu{t.suggestedAmount ? <div className="wb-sub">Giá khám: {money(t.suggestedAmount)}</div> : null}</span>}
                </td>
                <td>{!t.paid && <button className="btn btn-sm btn-primary" onClick={() => open(t)}>Thu tiền</button>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <Modal show={!!target} onHide={() => setTarget(null)} centered>
        <Modal.Header closeButton><Modal.Title>Thu tiền {target ? target.displayNo : ""}</Modal.Title></Modal.Header>
        <Modal.Body>
          <p>{target && target.patientName ? <b>{target.patientName}</b> : null}{target && target.doctorName ? ` – ${target.doctorName}` : ""}</p>
          <label className="wb-field">Số tiền (đồng)
            <input className="form-control wb-amount" inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} autoFocus />
          </label>
          <label className="wb-field">Hình thức
            <select className="form-control" value={method} onChange={(e) => setMethod(e.target.value)}>
              {Object.entries(METHODS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          <p className="wb-hint">Ghi nhận đã thanh toán ngay và không sửa được; thu nhầm thì báo quản trị viên.</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setTarget(null)}>Huỷ</Button>
          <Button variant="primary" disabled={busy} onClick={submit}>Xác nhận đã thu</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
