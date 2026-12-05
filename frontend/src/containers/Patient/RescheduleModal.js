import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import moment from "moment";
import { getScheduleDoctorByDate } from "../../services/doctorServices";
import queueApi from "../../services/queueServices";
import "./RescheduleModal.scss";

const MAX_DAYS_AHEAD = 60;

/** Giờ bắt đầu (phút trong ngày) của khung giờ, đọc từ nhãn "HH:MM - HH:MM"; null nếu không đọc được. */
export const slotStartMinutes = (slot) => {
  const label = slot && slot.timeTypeData && slot.timeTypeData.valueVi;
  const m = label && label.match(/^(\d{1,2}):(\d{2})/);
  return m ? parseInt(m[1], 10) * 60 + parseInt(m[2], 10) : null;
};

/** Khung giờ đã qua nếu là hôm nay và giờ bắt đầu đã đến (ngày khác thì không bao giờ qua). */
export const isSlotPast = (slot, day, now = moment()) => {
  if (!moment(day).isSame(now, "day")) return false;
  const start = slotStartMinutes(slot);
  return start !== null && now.hours() * 60 + now.minutes() >= start;
};

/**
 * Chọn ngày + khung giờ mới (cùng bác sĩ) rồi gửi dời lịch.
 * `booking`: một phần tử của /api/get-patient-appointments (cần id, doctorId, doctorName, time, timeCode, timeType).
 * `onDone()` gọi sau khi dời thành công; `onClose()` để đóng.
 */
export default function RescheduleModal({ booking, onClose, onDone }) {
  const [day, setDay] = useState(moment(+booking.time).isBefore(moment(), "day") ? moment().format("YYYY-MM-DD") : moment(+booking.time).format("YYYY-MM-DD"));
  const [slots, setSlots] = useState(null);
  const [loadError, setLoadError] = useState("");
  const [picked, setPicked] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setSlots(null); setPicked(null); setLoadError("");
    try {
      const res = await getScheduleDoctorByDate(booking.doctorId, moment(day).startOf("day").valueOf());
      if (res && res.errCode === 0) setSlots(res.data || []); else { setSlots([]); setLoadError((res && res.errMessage) || "Không tải được khung giờ"); }
    } catch (e) {
      setSlots([]); setLoadError("Không kết nối được máy chủ");
    }
  }, [booking.doctorId, day]);
  useEffect(() => { load(); }, [load]);

  const sameAsCurrent = (s) => moment(day).isSame(moment(+booking.time), "day") && s.timeType === booking.timeCode;
  const usable = (s) => s.status === "available" && !isSlotPast(s, day) && !sameAsCurrent(s);

  const submit = async () => {
    if (!picked || busy) return;
    setBusy(true);
    const res = await queueApi.rescheduleBooking({ bookingId: booking.id, date: moment(day).startOf("day").valueOf(), timeType: picked.timeType });
    setBusy(false);
    if (res.ok) { toast.success("Đã dời lịch hẹn"); onDone(); return; }
    toast.error(res.message || "Không dời được lịch hẹn");
    load(); // có thể slot vừa đầy: tải lại để thấy tình trạng mới
  };

  return (
    <div className="rs-overlay" role="dialog" aria-modal="true" aria-label="Dời lịch hẹn">
      <div className="rs-modal">
        <div className="rs-head"><b>Dời lịch hẹn</b><button className="rs-x" onClick={onClose} aria-label="Đóng">×</button></div>
        <p className="rs-cur">
          Hiện tại: <b>{moment(+booking.time).format("DD/MM/YYYY")}</b> · {booking.timeType} · BS {booking.doctorName}
          <br /><small>Chỉ dời được sang khung giờ khác của <b>cùng bác sĩ</b>. Đã dời {booking.rescheduleCount}/{booking.maxReschedules} lần.</small>
        </p>
        <label className="rs-day">Ngày khám mới
          <input type="date" className="form-control" value={day} min={moment().format("YYYY-MM-DD")} max={moment().add(MAX_DAYS_AHEAD, "days").format("YYYY-MM-DD")}
            onChange={(e) => e.target.value && setDay(e.target.value)} />
        </label>

        {slots === null && <div className="rs-note">Đang tải khung giờ…</div>}
        {loadError && <div className="rs-err">{loadError}</div>}
        {slots && !loadError && slots.length === 0 && <div className="rs-note">Bác sĩ chưa có lịch khám trong ngày này. Hãy chọn ngày khác.</div>}
        {slots && slots.length > 0 && (
          <div className="rs-slots">
            {slots.map((s) => {
              const label = (s.timeTypeData && s.timeTypeData.valueVi) || s.timeType;
              const isCur = sameAsCurrent(s);
              const why = isCur ? "Lịch hiện tại" : isSlotPast(s, day) ? "Đã qua" : s.status === "closed" ? "Đã đóng" : s.status === "booked" ? "Kín lịch" : "";
              return (
                <button key={s.timeType} type="button" className={`rs-slot ${picked && picked.timeType === s.timeType ? "on" : ""}`}
                  disabled={!usable(s)} onClick={() => setPicked(s)} aria-pressed={!!picked && picked.timeType === s.timeType}>
                  <span>{label}</span>
                  <small>{why || `còn ${Math.max(0, (Number(s.maxNumber) || 0) - (Number(s.currentNumber) || 0))} chỗ`}</small>
                </button>
              );
            })}
          </div>
        )}

        <div className="rs-foot">
          <button className="rs-cancel" onClick={onClose} disabled={busy}>Đóng</button>
          <button className="rs-ok" onClick={submit} disabled={!picked || busy}>{busy ? "Đang dời…" : "Xác nhận dời lịch"}</button>
        </div>
      </div>
    </div>
  );
}
