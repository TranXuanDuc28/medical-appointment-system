import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Redirect, Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import { toast } from "react-toastify";
import { QRCodeSVG } from "qrcode.react";
import moment from "moment";
import HomeHeader from "../HomePage/HomeHeader";
import queueApi from "../../services/queueServices";
import { getPatientAppointments } from "../../services/userServices";
import useQueueSocket from "../../hooks/useQueueSocket";
import { errorText, formatHm, minutesText, PRIORITY_LABEL, ETA_BASIS_LABEL } from "../Queue/queueUtils";
import VisitFeedback from "./VisitFeedback";
import "./MyQueue.scss";

const POLL_MS = 30000;
const MAX_POSTPONE = 2;

const STATUS_VIEW = {
  WAITING: { text: "Đang chờ", cls: "waiting" },
  CALLED: { text: "Đến lượt bạn – mời vào phòng khám", cls: "called" },
  IN_PROGRESS: { text: "Đang khám", cls: "progress" },
  DONE: { text: "Đã khám xong", cls: "done" },
  NO_SHOW: { text: "Đã bị đánh vắng mặt", cls: "ended" },
  CANCELLED: { text: "Đã huỷ", cls: "ended" },
};

/** Nội dung QR để nhân viên quầy quét/nhập khi check-in: chỉ chứa mã lịch hẹn, không có thông tin cá nhân. */
export const checkInPayload = (bookingId) => `MAS:CHECKIN:${bookingId}`;

function TicketCard({ t, onAct, busy, highlight }) {
  const view = STATUS_VIEW[t.status] || { text: t.status, cls: "" };
  const active = ["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status);
  const range = t.etaBasis === "ml" && t.predictedDurationRangeMin;
  return (
    <div className={`mq-ticket ${view.cls} ${highlight ? "flash" : ""}`}>
      <div className="mq-t-head">
        <div className="mq-no">{t.displayNo}</div>
        <div>
          <div className={`mq-status ${view.cls}`}>{view.text}</div>
          <div className="mq-where">
            {t.room && t.room.name ? t.room.name : ""}{t.room && t.room.floor !== null && t.room.floor !== undefined && t.room.floor !== "" ? ` · tầng ${t.room.floor}` : ""}
            {t.doctor && t.doctor.name ? ` · BS ${t.doctor.name}` : ""}
          </div>
          {t.priority && t.priority !== "NORMAL" && <span className="mq-pri">{PRIORITY_LABEL[t.priority]}</span>}
        </div>
      </div>

      {t.status === "WAITING" && (
        <div className="mq-eta">
          <div><b>{t.aheadCount ?? "?"}</b><span>người trước bạn</span></div>
          <div><b>{minutesText(t.estimatedWaitMin)}</b><span>dự kiến chờ</span></div>
          <div><b>{formatHm(t.estimatedStartAt)}</b><span>dự kiến vào khám</span></div>
        </div>
      )}
      {t.status === "WAITING" && (
        <div className="mq-note">
          Ước lượng: {ETA_BASIS_LABEL[t.etaBasis] || "—"}
          {range ? ` · mỗi ca khám khoảng ${range[0]}–${range[1]} phút` : ""}. Thời gian có thể thay đổi theo tình hình thực tế.
        </div>
      )}
      {t.status === "CALLED" && <div className="mq-call">Số của bạn đã được gọi{t.callCount > 1 ? ` (lần ${t.callCount})` : ""}. Vui lòng đến phòng khám ngay.</div>}

      {t.booking && active && (
        <div className="mq-qr">
          <QRCodeSVG value={checkInPayload(t.booking.id)} size={120} />
          <small>Mã vé: <b>{t.booking.code || t.booking.id}</b> · đưa mã QR hoặc mã vé này cho nhân viên quầy nếu cần</small>
        </div>
      )}

      {t.status === "WAITING" && (
        <div className="mq-actions">
          <button disabled={busy || (t.postponedCount || 0) >= MAX_POSTPONE} onClick={() => onAct("postpone", t)}>
            Dời lượt (nhường 2 người){(t.postponedCount || 0) > 0 ? ` – đã dời ${t.postponedCount}/${MAX_POSTPONE}` : ""}
          </button>
          <button className="danger" disabled={busy} onClick={() => onAct("cancel", t)}>Huỷ vé</button>
        </div>
      )}
    </div>
  );
}

/** Vé khám của bệnh nhân + theo dõi hàng đợi trực tiếp: /ve-kham */
export default function MyQueue() {
  const patient = useSelector((s) => s.patient.patientInfo);
  const loggedIn = useSelector((s) => s.patient.isLoggedInPatient);
  // redux-persist khôi phục trạng thái đăng nhập bất đồng bộ: chưa xong thì chưa được kết luận "chưa đăng nhập"
  // (nếu không, nhấn F5 trên trang này sẽ bị đẩy về trang chủ)
  const rehydrated = useSelector((s) => !s.patient._persist || s.patient._persist.rehydrated !== false);

  const [tickets, setTickets] = useState([]);
  const [bookings, setBookings] = useState([]); // lịch hẹn hôm nay chưa có vé
  const [pendingFeedback, setPendingFeedback] = useState([]); // lượt khám đã xong chưa đánh giá
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (!patient || loadingRef.current) return;
    loadingRef.current = true;
    const [tr, fr, ar] = await Promise.all([
      queueApi.myTickets(),
      queueApi.feedbackPending(),
      getPatientAppointments(patient.id).catch(() => null),
    ]);
    loadingRef.current = false;
    setLoading(false);
    if (fr.ok) setPendingFeedback(fr.data || []);
    if (!tr.ok) { setError(errorText(tr)); return; }
    setError("");
    setTickets(tr.data || []);
    const ticketBookingIds = new Set((tr.data || []).filter((t) => t.booking).map((t) => String(t.booking.id)));
    if (ar && ar.errCode === 0) {
      setBookings((ar.data || []).filter((b) => moment(+b.time).isSame(moment(), "day") && !ticketBookingIds.has(String(b.id))));
    }
  }, [patient]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);

  const { connected } = useQueueSocket({
    enabled: !!patient,
    handlers: {
      QUEUE_TICKET_UPDATED: ({ ticket }) => {
        if (!ticket) return;
        setTickets((cur) => (cur.some((x) => x.id === ticket.id) ? cur.map((x) => (x.id === ticket.id ? ticket : x)) : [...cur, ticket]));
      },
      TICKET_CALLED: (p) => {
        toast.success(`Đã đến lượt số ${p.displayNo} – mời vào ${p.roomName || "phòng khám"}`, { autoClose: 15000 });
        if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 600]);
        load();
        setFlashId(p.displayNo);
        setTimeout(() => setFlashId(null), 10000);
      },
      ERROR: () => {},
    },
  });

  const act = async (kind, t) => {
    if (kind === "cancel" && !window.confirm(`Huỷ vé ${t.displayNo}? Bạn sẽ phải check-in lại nếu vẫn muốn khám.`)) return;
    if (busy) return;
    setBusy(true);
    const res = kind === "postpone" ? await queueApi.postpone(t.id) : await queueApi.cancel(t.id);
    setBusy(false);
    if (res.ok) toast.success(kind === "postpone" ? "Đã dời lượt" : "Đã huỷ vé"); else toast.error(errorText(res));
    load();
  };

  const checkIn = async (b) => {
    if (busy) return;
    setBusy(true);
    const res = await queueApi.checkIn(b.id);
    setBusy(false);
    if (res.ok) toast.success("Check-in thành công – bạn đã vào hàng đợi"); else toast.error(errorText(res));
    load();
  };

  if (!rehydrated) return <div className="container py-4">Đang tải…</div>;
  if (!loggedIn || !patient) return <Redirect to="/home" />;

  const live = tickets.filter((t) => ["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status));
  const past = tickets.filter((t) => !["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status));

  return (
    <div>
      <HomeHeader isShowBanner={false} />
      <div className="mq-page container py-4">
        <nav className="mq-breadcrumb" aria-label="Breadcrumb">
          <Link to="/home">
            <Home size={13} />
            <span>Trang chủ</span>
          </Link>
          <ChevronRight size={13} className="sep" />
          <span className="current">Vé khám của tôi</span>
        </nav>
        <div className="mq-top">
          <h2>Vé khám của tôi</h2>
          <span className={`mq-conn ${connected ? "on" : "off"}`}>{connected ? "Cập nhật trực tiếp" : "Đang kết nối lại…"}</span>
        </div>
        <p className="mq-sub">Hôm nay, {moment().format("DD/MM/YYYY")} · <Link to="/lich-hen">Xem tất cả lịch hẹn</Link></p>

        {loading && <div>Đang tải…</div>}
        {error && <div className="mq-error">{error}</div>}

        {!loading && live.length === 0 && bookings.length === 0 && !error && (
          <div className="mq-empty">Hôm nay bạn chưa có vé khám hay lịch hẹn nào.</div>
        )}

        {live.map((t) => <TicketCard key={t.id} t={t} onAct={act} busy={busy} highlight={flashId === t.displayNo} />)}

        {bookings.length > 0 && (
          <section className="mq-bookings">
            <h4>Lịch hẹn hôm nay – chưa check-in</h4>
            {bookings.map((b) => (
              <div className="mq-booking" key={b.id}>
                <div>
                  <b>{b.timeType}</b> · BS {b.doctorName} · {b.specialty}
                  <div className="mq-b-status">Trạng thái: {b.status} · Mã vé: <b>{b.code || b.id}</b></div>
                </div>
                <div className="mq-b-qr"><QRCodeSVG value={checkInPayload(b.id)} size={84} /></div>
                <button disabled={busy} onClick={() => checkIn(b)}>Tôi đã đến – Check-in</button>
                <small className="d-block text-muted">Tự check-in được từ 1 giờ trước giờ hẹn; hoặc đưa mã QR cho lễ tân.</small>
              </div>
            ))}
            <div className="mq-note">Chỉ check-in được lịch hẹn đã xác nhận qua email và đúng ngày khám. Bạn cũng có thể đưa mã QR cho nhân viên quầy.</div>
          </section>
        )}

        <VisitFeedback pending={pendingFeedback} onDone={(id) => setPendingFeedback((cur) => cur.filter((x) => x.visitId !== id))} />

        {past.length > 0 && (
          <section className="mq-past">
            <h4>Đã kết thúc</h4>
            {past.map((t) => <TicketCard key={t.id} t={t} onAct={act} busy={busy} />)}
          </section>
        )}
      </div>
    </div>
  );
}
