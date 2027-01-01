import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { AlertTriangle } from "lucide-react";
import queueApi from "../../services/queueServices";
import { durationText, errorText } from "./queueUtils";
import "./LongWaitAlert.scss";

const POLL_MS = 30000;

/** Đổi bác sĩ cho người đã đặt lịch: phải chọn bác sĩ cụ thể và xác nhận bệnh nhân đã đồng ý. */
function Reassign({ item, isVi, onDone }) {
  const [candidates, setCandidates] = useState(null);
  const [doctorId, setDoctorId] = useState("");
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const open = async () => {
    const res = await queueApi.suggestWalkIn({ specialtyId: item.specialtyId });
    if (!res.ok) return toast.error(errorText(res));
    setCandidates(res.data.candidates.filter((c) => c.doctorId !== (item.doctor && item.doctor.id)));
  };

  const submit = async () => {
    setBusy(true);
    const res = await queueApi.transfer(item.id, {
      toDoctorId: Number(doctorId),
      patientConsent: true,
      reason: `Bệnh nhân đồng ý đổi bác sĩ do chờ ${item.waitedMin} phút`,
    });
    setBusy(false);
    if (!res.ok) return toast.error(errorText(res));
    const t = res.data || {};
    toast.success(isVi ? `Đã đổi bác sĩ. Số mới: ${t.displayNo}` : `Doctor changed. New number: ${t.displayNo}`);
    onDone();
  };

  if (!candidates)
    return (
      <button type="button" onClick={open}>
        {isVi ? "Đổi bác sĩ (cần bệnh nhân đồng ý)" : "Change doctor (needs consent)"}
      </button>
    );
  if (!candidates.length) return <small>{isVi ? "Không có bác sĩ cùng khoa đang trực" : "No other doctor on duty"}</small>;
  return (
    <span className="lw-reassign">
      <select value={doctorId} onChange={(e) => { setDoctorId(e.target.value); setConsent(false); }}>
        <option value="">{isVi ? "Chọn bác sĩ" : "Choose a doctor"}</option>
        {candidates.map((c) => (
          <option key={c.doctorId} value={c.doctorId}>
            {c.doctorName} · {c.room.name} · {isVi ? "chờ" : "wait"} {c.waitMin} {isVi ? "phút" : "min"}
          </option>
        ))}
      </select>
      <label>
        <input type="checkbox" checked={consent} disabled={!doctorId} onChange={(e) => setConsent(e.target.checked)} />{" "}
        {isVi ? "Bệnh nhân đã đồng ý (tiền khám theo bác sĩ mới)" : "Patient agreed (fee follows the new doctor)"}
      </label>
      <button type="button" disabled={!doctorId || !consent || busy} onClick={submit}>
        {isVi ? "Đổi" : "Change"}
      </button>
    </span>
  );
}

/** Cảnh báo người chờ quá lâu cho lễ tân và điều phối. Không có ai thì không hiện gì. */
export default function LongWaitAlert({ canTransfer, canReassign = canTransfer }) {
  const isVi = useSelector((s) => !s.app || s.app.language !== "en");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);
  const [expanded, setExpanded] = useState(false); // thu gọn sẵn để không đẩy mất phần làm việc

  const load = useCallback(async () => {
    const res = await queueApi.longWaits();
    if (res && res.ok) setData(res.data);
  }, []);

  useEffect(() => {
    load();
    const timer = setInterval(load, POLL_MS);
    return () => clearInterval(timer);
  }, [load]);

  const transfer = async (item) => {
    setBusy(item.id);
    const res = await queueApi.transfer(item.id, { reason: `Chờ quá lâu (${item.waitedMin} phút)` });
    setBusy(null);
    if (res.ok) {
      const t = (res.data && res.data.ticket) || res.data || {};
      const to = [t.displayNo, t.room && t.room.name].filter(Boolean).join(" · ");
      toast.success(isVi ? `Đã chuyển. Báo cho ${item.patientName || item.displayNo} số mới ${to}` : `Moved. Tell ${item.patientName || item.displayNo} the new number ${to}`, { autoClose: false });
      load();
    } else toast.error(errorText(res));
  };

  const items = (data && data.items) || [];
  if (!items.length) return null;
  return (
    <div className="lw-alert" role="alert">
      <div className="lw-title">
        <AlertTriangle size={18} />
        <b>{isVi ? `${items.length} bệnh nhân chờ quá ${data.thresholdMin} phút` : `${items.length} patients waiting over ${data.thresholdMin} minutes`}</b>
        <span>
          · {isVi ? "lâu nhất" : "longest"} {durationText(Math.max(...items.map((i) => i.waitedMin)), isVi)}
        </span>
        <button type="button" className="lw-toggle" aria-expanded={expanded} onClick={() => setExpanded((v) => !v)}>
          {expanded ? (isVi ? "Thu gọn" : "Hide") : isVi ? "Xem danh sách" : "Show list"}
        </button>
      </div>
      {expanded && <ul>
        {items.map((t) => (
          <li key={t.id}>
            <b className="lw-no">{t.displayNo}</b>
            <span className="lw-who">
              {t.patientName || "—"}
              {t.phoneNumber ? ` · ${t.phoneNumber}` : ""}
            </span>
            <span>
              {isVi ? "BS. " : "Dr. "}
              {t.doctor && t.doctor.name} · {t.room && t.room.name}
            </span>
            <b className="lw-min">{durationText(t.waitedMin, isVi)}</b>
            {t.booked && canReassign && <Reassign item={t} isVi={isVi} onDone={load} />}
            {!t.booked &&
              canTransfer && (
                <button type="button" disabled={busy === t.id} onClick={() => transfer(t)}>
                  {isVi ? "Chuyển phòng vắng hơn" : "Move to a shorter queue"}
                </button>
              )}
          </li>
        ))}
      </ul>}
    </div>
  );
}
