import React, { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";
import queueApi from "../../services/queueServices";
import { getAllSpecialty } from "../../services/userServices";
import { errorText, formatHm, minutesText, PRIORITY_LABEL, ETA_BASIS_LABEL } from "./queueUtils";
import "./Reception.scss";

/**
 * Lấy mã lịch hẹn từ nội dung máy quét QR (gõ như bàn phím) hoặc nhập tay.
 * Chấp nhận: "MAS:CHECKIN:123" hoặc "123".
 */
export const parseBookingId = (raw) => {
  const s = String(raw || "").trim();
  const m = s.match(/^MAS:CHECKIN:(\d+)$/i) || s.match(/^(\d+)$/);
  return m ? Number(m[1]) : null;
};

function TicketResult({ result, onClear }) {
  const t = result.ticket;
  return (
    <div className="rc-result">
      <div className="rc-print-area">
        <div className="rc-print-title">PHIẾU SỐ THỨ TỰ KHÁM</div>
        <div className="rc-print-no">{t.displayNo}</div>
        <div>{t.room && t.room.name}{t.room && t.room.floor ? ` – tầng ${t.room.floor}` : ""}</div>
        <div>Bác sĩ: {t.doctor && t.doctor.name}</div>
        {t.patientName && <div>Bệnh nhân: {t.patientName}</div>}
        {t.priority !== "NORMAL" && <div className="rc-print-pri">Ưu tiên: {PRIORITY_LABEL[t.priority]}</div>}
        {t.estimatedWaitMin !== undefined && (
          <div>Dự kiến chờ: {minutesText(t.estimatedWaitMin)} (khoảng {formatHm(t.estimatedStartAt)})</div>
        )}
        <div className="rc-print-foot">Giờ nhận số: {formatHm(t.checkInAt)} · Theo dõi số trên màn hình sảnh</div>
      </div>
      <div className="rc-result-info">
        <div className="rc-ok">{result.title}</div>
        {t.etaBasis && <small>Ước lượng: {ETA_BASIS_LABEL[t.etaBasis] || "—"}</small>}
        {result.note && <div className="rc-note">{result.note}</div>}
        <div className="rc-result-actions">
          <button className="rc-btn" onClick={() => window.print()}>In phiếu</button>
          <button className="rc-btn ghost" onClick={onClear}>Xong</button>
        </div>
      </div>
    </div>
  );
}

function CheckInPanel({ onDone }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState([]);
  const inputRef = useRef(null);

  const focus = () => { if (inputRef.current) inputRef.current.focus(); };
  useEffect(focus, []);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const id = parseBookingId(value);
    if (!id) { toast.warn("Mã không hợp lệ. Quét mã QR của bệnh nhân hoặc nhập mã lịch hẹn (chỉ gồm số)."); return; }
    setBusy(true);
    const res = await queueApi.checkIn(id);
    setBusy(false);
    if (res.ok) {
      const t = res.data;
      setResult({ ticket: t, title: `Check-in thành công: ${t.displayNo}` });
      setRecent((r) => [{ id: t.id, displayNo: t.displayNo, name: t.patientName, at: new Date().toISOString() }, ...r].slice(0, 8));
      setValue("");
      if (onDone) onDone();
    } else {
      setResult(null);
      toast.error(errorText(res));
    }
    focus();
  };

  return (
    <div className="rc-panel">
      <h3>Check-in lịch hẹn</h3>
      <form onSubmit={submit} className="rc-row">
        <input ref={inputRef} className="form-control rc-input" value={value} onChange={(e) => setValue(e.target.value)}
          placeholder="Quét QR hoặc nhập mã lịch hẹn rồi Enter" autoComplete="off" />
        <button className="rc-btn" disabled={busy || !value.trim()}>Check-in</button>
      </form>
      <small className="rc-hint">Máy quét mã vạch hoạt động như bàn phím: bấm vào ô trên rồi quét. Bệnh nhân xem mã trong mục "Vé khám của tôi".</small>
      {result && <TicketResult result={result} onClear={() => { setResult(null); focus(); }} />}
      {recent.length > 0 && (
        <div className="rc-recent">
          <h5>Vừa check-in</h5>
          <ul>{recent.map((r) => <li key={r.id}><b>{r.displayNo}</b> {r.name || ""} <small>{formatHm(r.at)}</small></li>)}</ul>
        </div>
      )}
    </div>
  );
}

function WalkInPanel() {
  const [specialties, setSpecialties] = useState([]);
  const [form, setForm] = useState({ fullName: "", phone: "", specialtyId: "", priority: "NORMAL", doctorId: "" });
  const [suggest, setSuggest] = useState(null);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const seq = useRef(0);

  useEffect(() => {
    getAllSpecialty({ lang: "vi" }).then((r) => { if (r && r.errCode === 0) setSpecialties(r.data || []); }).catch(() => {});
  }, []);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k !== "doctorId" ? { doctorId: "" } : {}) }));

  const loadSuggest = useCallback(async () => {
    if (!form.specialtyId) { setSuggest(null); return; }
    const mine = ++seq.current;
    setLoadingSuggest(true);
    const res = await queueApi.suggestWalkIn({ specialtyId: form.specialtyId, priority: form.priority });
    if (mine !== seq.current) return; // bỏ kết quả cũ khi đã đổi lựa chọn
    setLoadingSuggest(false);
    if (res.ok) setSuggest(res.data); else { setSuggest(null); toast.error(errorText(res)); }
  }, [form.specialtyId, form.priority]);

  useEffect(() => { loadSuggest(); }, [loadSuggest]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (form.fullName.trim().length < 2) { toast.warn("Nhập họ tên bệnh nhân"); return; }
    if (!form.specialtyId) { toast.warn("Chọn chuyên khoa"); return; }
    setBusy(true);
    const res = await queueApi.walkIn({
      fullName: form.fullName.trim(), phone: form.phone.trim() || undefined,
      specialtyId: Number(form.specialtyId), priority: form.priority,
      ...(form.doctorId ? { doctorId: Number(form.doctorId) } : {}),
    });
    setBusy(false);
    if (res.ok) {
      const manual = !!form.doctorId;
      setResult({ ticket: res.data, title: `Đã đăng ký: ${res.data.displayNo}`, note: manual ? "Xếp theo bác sĩ do lễ tân chọn." : "Hệ thống tự chọn bác sĩ có thời gian chờ ngắn nhất." });
      setForm((f) => ({ ...f, fullName: "", phone: "", doctorId: "" }));
      loadSuggest();
    } else toast.error(errorText(res));
  };

  const cands = suggest ? suggest.candidates : [];
  const specName = (s) => s.name || (s.specialtyData && s.specialtyData.name) || `Chuyên khoa ${s.id}`;

  return (
    <div className="rc-panel">
      <h3>Đăng ký bệnh nhân vãng lai</h3>
      <form onSubmit={submit}>
        <div className="rc-grid">
          <label>Họ tên *<input className="form-control" value={form.fullName} onChange={set("fullName")} /></label>
          <label>Số điện thoại<input className="form-control" value={form.phone} onChange={set("phone")} inputMode="tel" /></label>
          <label>Chuyên khoa *
            <select className="form-control" value={form.specialtyId} onChange={set("specialtyId")}>
              <option value="">— chọn —</option>
              {specialties.map((s) => <option key={s.id} value={s.id}>{specName(s)}</option>)}
            </select>
          </label>
          <label>Mức ưu tiên
            <select className="form-control" value={form.priority} onChange={set("priority")}>
              <option value="NORMAL">Thường</option>
              <option value="ELDERLY">Người cao tuổi / trẻ nhỏ</option>
            </select>
            <small className="text-muted">Ca khẩn cấp do bác sĩ hoặc điều dưỡng xác nhận trên hàng đợi, lễ tân không chọn.</small>
          </label>
        </div>

        {form.specialtyId && (
          <div className="rc-suggest">
            <div className="rc-suggest-head">
              <b>Bác sĩ đang trực</b>
              <button type="button" className="rc-link" onClick={loadSuggest}>Làm mới</button>
              {loadingSuggest && <small>đang tính…</small>}
            </div>
            {!loadingSuggest && cands.length === 0 && <div className="rc-warn">Hiện không có bác sĩ nào đang trực cho chuyên khoa này.</div>}
            {cands.length > 0 && (
              <table className="rc-table">
                <thead><tr><th /><th>Bác sĩ</th><th>Phòng</th><th>Đang chờ</th><th>Chờ dự kiến</th></tr></thead>
                <tbody>
                  <tr className={!form.doctorId ? "sel" : ""} onClick={() => setForm((f) => ({ ...f, doctorId: "" }))}>
                    <td><input type="radio" readOnly checked={!form.doctorId} /></td>
                    <td colSpan={4}><b>Tự chọn người chờ ngắn nhất</b> (khuyến nghị)</td>
                  </tr>
                  {cands.map((c) => (
                    <tr key={c.doctorId} className={String(form.doctorId) === String(c.doctorId) ? "sel" : ""} onClick={() => setForm((f) => ({ ...f, doctorId: c.doctorId }))}>
                      <td><input type="radio" readOnly checked={String(form.doctorId) === String(c.doctorId)} /></td>
                      <td>{c.doctorName}{c.doctorId === suggest.recommendedDoctorId ? " ★" : ""}</td>
                      <td>{c.room && c.room.name}</td>
                      <td>{c.waitingCount} người{c.inServiceCount ? " + 1 đang khám" : ""}</td>
                      <td>{minutesText(c.waitMin)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            <small className="rc-hint">Chỉ chọn tay khi bệnh nhân yêu cầu đúng bác sĩ; ★ là bác sĩ hệ thống sẽ chọn.</small>
          </div>
        )}

        <button className="rc-btn big" disabled={busy}>{busy ? "Đang đăng ký…" : "Đăng ký và cấp số"}</button>
      </form>
      {result && <TicketResult result={result} onClear={() => setResult(null)} />}
    </div>
  );
}

/** Quầy lễ tân: /reception */
export default function Reception() {
  const [tab, setTab] = useState("checkin");
  return (
    <div className="rc-page">
      <div className="rc-tabs">
        <button className={tab === "checkin" ? "on" : ""} onClick={() => setTab("checkin")}>Check-in lịch hẹn</button>
        <button className={tab === "walkin" ? "on" : ""} onClick={() => setTab("walkin")}>Bệnh nhân vãng lai</button>
      </div>
      {tab === "checkin" ? <CheckInPanel /> : <WalkInPanel />}
    </div>
  );
}
