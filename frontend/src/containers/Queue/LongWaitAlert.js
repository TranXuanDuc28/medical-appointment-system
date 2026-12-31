import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { AlertTriangle } from "lucide-react";
import queueApi from "../../services/queueServices";
import { errorText } from "./queueUtils";
import "./LongWaitAlert.scss";

const POLL_MS = 30000;

/** Cảnh báo người chờ quá lâu cho lễ tân và điều phối. Không có ai thì không hiện gì. */
export default function LongWaitAlert({ canTransfer }) {
  const isVi = useSelector((s) => !s.app || s.app.language !== "en");
  const [data, setData] = useState(null);
  const [busy, setBusy] = useState(null);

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
      </div>
      <ul>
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
            <b className="lw-min">{t.waitedMin} {isVi ? "phút" : "min"}</b>
            {canTransfer &&
              (t.transferable ? (
                <button type="button" disabled={busy === t.id} onClick={() => transfer(t)}>
                  {isVi ? "Chuyển phòng vắng hơn" : "Move to a shorter queue"}
                </button>
              ) : (
                <small>{isVi ? "Đã đặt đúng bác sĩ" : "Booked with this doctor"}</small>
              ))}
          </li>
        ))}
      </ul>
    </div>
  );
}
