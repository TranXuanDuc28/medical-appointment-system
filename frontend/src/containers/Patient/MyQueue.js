import { showConfirm } from "../../components/dialog/dialog";
import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Redirect, Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  BellRing,
  Building2,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  QrCode,
  RefreshCw,
  Stethoscope,
  Ticket,
  Users,
  Wifi,
  WifiOff,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import { QRCodeSVG } from "qrcode.react";
import { getSitePass, SITE_PASS_EVENT } from "../../utils/sitePass";
import moment from "moment";
import WaitReminder from "./WaitReminder";
import PushPrompt from "../../components/notify/PushPrompt";
import HomeHeader from "../HomePage/HomeHeader";
import HomeFooter from "../HomePage/HomeFooter";
import queueApi from "../../services/queueServices";
import { getPatientAppointments } from "../../services/userServices";
import useQueueSocket from "../../hooks/useQueueSocket";
import {
  errorText,
  formatHm,
  minutesText,
  PRIORITY_LABEL,
  ETA_BASIS_LABEL,
} from "../Queue/queueUtils";
import { LANGUAGE } from "../../utils/constant";
import VisitFeedback from "./VisitFeedback";
import "./MyQueue.scss";

const POLL_MS = 30000;
const MAX_POSTPONE = 2;

const getStatusView = (status, isVi) => {
  const map = {
    WAITING: { text: isVi ? "Đang chờ lượt" : "Waiting in Queue", cls: "waiting" },
    CALLED: {
      text: isVi
        ? "Đến lượt bạn — Mời vào phòng khám"
        : "Your Turn — Please Enter Clinic Room",
      cls: "called",
    },
    IN_PROGRESS: { text: isVi ? "Đang thăm khám" : "In Consultation", cls: "progress" },
    DONE: { text: isVi ? "Đã khám xong" : "Completed", cls: "done" },
    NO_SHOW: { text: isVi ? "Đã đánh vắng mặt" : "No-Show", cls: "ended" },
    CANCELLED: { text: isVi ? "Đã huỷ vé" : "Cancelled", cls: "ended" },
  };
  return map[status] || { text: status, cls: "ended" };
};

/** Nội dung QR để nhân viên quầy quét/nhập khi check-in: chỉ chứa mã lịch hẹn, không có thông tin cá nhân. */
export const checkInPayload = (bookingId) => `MAS:CHECKIN:${bookingId}`;

function TicketCard({ t, onAct, busy, highlight, isVi }) {
  const view = getStatusView(t.status, isVi);
  const active = ["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status);
  const range = t.etaBasis === "ml" && t.predictedDurationRangeMin;
  const hasFloor =
    t.room &&
    t.room.floor !== null &&
    t.room.floor !== undefined &&
    t.room.floor !== "";

  return (
    <article className={`mq-ticket ${view.cls} ${highlight ? "flash" : ""}`}>
      {/* Top Status Strip */}
      <div className="mq-ticket-strip">
        <span className={`mq-status-pill ${view.cls}`}>
          <span className="status-dot" aria-hidden="true" />
          <span>{view.text}</span>
        </span>
        {t.priority && t.priority !== "NORMAL" && (
          <span className="mq-pri-pill">
            {PRIORITY_LABEL[t.priority] || t.priority}
          </span>
        )}
      </div>

      {/* Main Number & Room / Doctor Details */}
      <div className="mq-ticket-body">
        <div className="mq-t-head">
          <div className="mq-no-box">
            <span className="mq-no-lbl">
              {isVi ? "SỐ THỨ TỰ" : "QUEUE NO."}
            </span>
            <div className="mq-no">{t.displayNo}</div>
          </div>

          <div className="mq-t-info">
            {t.room && t.room.name && (
              <div className="mq-info-line is-room">
                <Building2 size={15} />
                <span>
                  {t.room.name}
                  {hasFloor
                    ? isVi
                      ? ` · Tầng ${t.room.floor}`
                      : ` · Floor ${t.room.floor}`
                    : ""}
                </span>
              </div>
            )}
            {t.doctor && t.doctor.name && (
              <div className="mq-info-line">
                <Stethoscope size={15} />
                <span>
                  {isVi ? `BS. ${t.doctor.name}` : `Dr. ${t.doctor.name}`}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Called Alert Banner */}
        {t.status === "CALLED" && (
          <div className="mq-call-alert">
            <BellRing size={18} />
            <span>
              {isVi
                ? `Số của bạn đã được gọi${
                    t.callCount > 1 ? ` (lần ${t.callCount})` : ""
                  }. Vui lòng di chuyển vào phòng khám ngay.`
                : `Your number has been called${
                    t.callCount > 1 ? ` (call #${t.callCount})` : ""
                  }. Please proceed to the clinic room now.`}
            </span>
          </div>
        )}

        {t.appointmentAt && (
          <div className="mq-appt">
            <CalendarCheck size={14} />
            {isVi ? "Giờ hẹn của bạn:" : "Your appointment:"} <b>{formatHm(t.appointmentAt)}</b>
          </div>
        )}

        <WaitReminder ticket={t} isVi={isVi} />

        {/* Live ETA 3-Tile Metrics */}
        {t.status === "WAITING" && (
          <>
            <div className="mq-eta">
              <div className="eta-tile">
                <span className="eta-ic">
                  <Users size={14} />
                </span>
                <b>{t.aheadCount ?? "?"}</b>
                <span>{isVi ? "Người trước bạn" : "Patients ahead"}</span>
              </div>
              <div className="eta-tile">
                <span className="eta-ic">
                  <Clock size={14} />
                </span>
                <b>{minutesText(t.estimatedWaitMin)}</b>
                <span>{isVi ? "Dự kiến chờ" : "Est. wait"}</span>
              </div>
              <div className="eta-tile">
                <span className="eta-ic">
                  <CalendarCheck size={14} />
                </span>
                <b>{formatHm(t.estimatedStartAt)}</b>
                <span>{isVi ? "Dự kiến vào khám" : "Est. start"}</span>
              </div>
            </div>
            <div className="mq-eta-note">
              {t.heldForSlot &&
                (isVi
                  ? "Bạn đến sớm nên tính theo giờ hẹn; bác sĩ trống có thể gọi sớm hơn. "
                  : "You are early, so this follows your appointment time; you may be called sooner. ")}
              {isVi ? "Ước lượng:" : "Basis:"}{" "}
              {ETA_BASIS_LABEL[t.etaBasis] || "—"}
              {range
                ? isVi
                  ? ` · mỗi ca khám khoảng ${range[0]}–${range[1]} phút`
                  : ` · approx. ${range[0]}–${range[1]} mins/visit`
                : ""}
              .{" "}
              {isVi
                ? "Thời gian có thể thay đổi theo tình hình thực tế."
                : "Times may adjust based on live clinic flow."}
            </div>
          </>
        )}

        {/* Perforated QR Pass Block */}
        {t.booking && active && (
          <div className="mq-qr-section">
            <div className="mq-qr-box">
              <QRCodeSVG value={checkInPayload(t.booking.id)} size={104} />
            </div>
            <div className="mq-qr-meta">
              <span className="qr-kicker">
                <QrCode size={14} />
                <span>
                  {isVi ? "MÃ CHECK-IN" : "CHECK-IN QR CODE"}
                </span>
              </span>
              <div className="qr-code-val">
                {isVi ? "Mã vé:" : "Ticket Code:"}{" "}
                <strong>{t.booking.code || t.booking.id}</strong>
              </div>
              <p>
                {isVi
                  ? "Đưa mã QR hoặc đọc mã vé này cho nhân viên lễ tân khi cần hỗ trợ tiếp đón."
                  : "Present this QR code or ticket code at reception whenever assistance is needed."}
              </p>
            </div>
          </div>
        )}

        {/* Waiting Actions */}
        {t.status === "WAITING" && (
          <div className="mq-actions">
            {t.behindCount > 0 && (
            <button
              type="button"
              className="btn-mq-postpone"
              disabled={busy || (t.postponedCount || 0) >= MAX_POSTPONE}
              onClick={() => onAct("postpone", t)}
            >
              <Clock size={14} />
              <span>
                {isVi ? `Dời lượt (nhường ${Math.min(t.behindCount, 2)} người)` : `Postpone (yield ${Math.min(t.behindCount, 2)})`}
                {(t.postponedCount || 0) > 0
                  ? isVi
                    ? ` · đã dời ${t.postponedCount}/${MAX_POSTPONE}`
                    : ` · ${t.postponedCount}/${MAX_POSTPONE}`
                  : ""}
              </span>
            </button>
            )}
            <button
              type="button"
              className="btn-mq-cancel"
              disabled={busy}
              onClick={() => onAct("cancel", t)}
            >
              <XCircle size={14} />
              <span>{isVi ? "Huỷ vé" : "Cancel Ticket"}</span>
            </button>
          </div>
        )}
      </div>
    </article>
  );
}

/** Vé khám của bệnh nhân + theo dõi hàng đợi trực tiếp: /ve-kham */
export default function MyQueue() {
  const patient = useSelector((s) => s.patient.patientInfo);
  const loggedIn = useSelector((s) => s.patient.isLoggedInPatient);
  const language = useSelector((s) => s.app.language);
  const isVi = language !== LANGUAGE.EN;
  // redux-persist khôi phục trạng thái đăng nhập bất đồng bộ: chưa xong thì chưa được kết luận "chưa đăng nhập"
  const rehydrated = useSelector(
    (s) => !s.patient._persist || s.patient._persist.rehydrated !== false
  );

  const [tickets, setTickets] = useState([]);
  const [bookings, setBookings] = useState([]); // lịch hẹn hôm nay chưa có vé
  const [pendingFeedback, setPendingFeedback] = useState([]); // lượt khám đã xong chưa đánh giá
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [flashId, setFlashId] = useState(null);
  const loadingRef = useRef(false);

  // Mốc check-in sớm / đến trễ (quản trị đổi được trong phần cài đặt)
  const [rules, setRules] = useState({ earlyMin: 60, graceMin: 15, qrRequired: true });
  // Đã quét mã QR tại sảnh chưa (vẽ lại khi vừa đổi được giấy thông hành)
  const [, setPassTick] = useState(0);
  useEffect(() => {
    const onPass = () => setPassTick((n) => n + 1);
    window.addEventListener(SITE_PASS_EVENT, onPass);
    return () => window.removeEventListener(SITE_PASS_EVENT, onPass);
  }, []);
  const needScan = rules.qrRequired && !getSitePass();
  // lịch chưa xác nhận email thì chưa check-in được, đếm riêng cho khỏi hiểu nhầm
  const awaitingEmailOnly = bookings.length > 0 && bookings.every((b) => b.statusCode === "HELD");
  const toCheckIn = awaitingEmailOnly ? bookings.length : bookings.filter((b) => b.statusCode !== "HELD").length;
  useEffect(() => {
    if (!loggedIn) return;
    Promise.resolve(queueApi.checkInRules && queueApi.checkInRules())
      .then((r) => r && r.ok && r.data && setRules(r.data))
      .catch(() => {});
  }, [loggedIn]);
  const earlyText =
    rules.earlyMin % 60 === 0 && rules.earlyMin > 0
      ? `${rules.earlyMin / 60} ${isVi ? "giờ" : "h"}`
      : `${rules.earlyMin} ${isVi ? "phút" : "min"}`;

  const load = useCallback(
    async (isManual = false) => {
      if (!patient || loadingRef.current) return;
      loadingRef.current = true;
      if (isManual) setRefreshing(true);
      const [tr, fr, ar] = await Promise.all([
        queueApi.myTickets(),
        queueApi.feedbackPending(),
        getPatientAppointments(patient.id).catch(() => null),
      ]);
      loadingRef.current = false;
      setLoading(false);
      setRefreshing(false);
      if (fr.ok) setPendingFeedback(fr.data || []);
      if (!tr.ok) {
        setError(errorText(tr));
        return;
      }
      setError("");
      setTickets(tr.data || []);
      const ticketBookingIds = new Set(
        (tr.data || []).filter((t) => t.booking).map((t) => String(t.booking.id))
      );
      if (ar && ar.errCode === 0) {
        setBookings(
          (ar.data || []).filter(
            (b) =>
              // chỉ lịch còn hiệu lực: đã huỷ/hết hạn/vắng mặt thì không còn gì để check-in
            ["HELD", "CONFIRMED"].includes(b.statusCode) &&
            moment(+b.time).isSame(moment(), "day") &&
              !ticketBookingIds.has(String(b.id))
          )
        );
      }
    },
    [patient]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => load(false), POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const { connected } = useQueueSocket({
    enabled: !!patient,
    handlers: {
      QUEUE_TICKET_UPDATED: ({ ticket }) => {
        if (!ticket) return;
        setTickets((cur) =>
          cur.some((x) => x.id === ticket.id)
            ? cur.map((x) => (x.id === ticket.id ? ticket : x))
            : [...cur, ticket]
        );
      },
      TICKET_CALLED: (p) => {
        toast.success(
          isVi
            ? `Đã đến lượt số ${p.displayNo} – mời vào ${
                p.roomName || "phòng khám"
              }`
            : `Number ${p.displayNo} called – please enter ${
                p.roomName || "clinic room"
              }`,
          { autoClose: 15000 }
        );
        if (navigator.vibrate) navigator.vibrate([300, 150, 300, 150, 600]);
        load();
        setFlashId(p.displayNo);
        setTimeout(() => setFlashId(null), 10000);
      },
      ERROR: () => {},
    },
  });

  const act = async (kind, t) => {
    if (
      kind === "cancel" &&
      !(await showConfirm(isVi
          ? `Huỷ vé ${t.displayNo}? Bạn sẽ phải check-in lại nếu vẫn muốn khám.`
          : `Cancel ticket ${t.displayNo}? You will need to check in again to be seen.`, { danger: true }))
    ) {
      return;
    }
    const yieldTo = Math.min(t.behindCount || 0, 2);
    if (
      kind === "postpone" &&
      !(await showConfirm(isVi
          ? `Bạn sẽ nhường ${yieldTo} người phía sau vào khám trước, nên phải chờ lâu hơn. Số ${t.displayNo} giữ nguyên. Mỗi vé chỉ dời được 2 lần. Bạn muốn dời lượt?`
          : `You will let ${yieldTo} patient(s) behind you go first, so your wait gets longer. Number ${t.displayNo} stays the same. A ticket can be postponed twice. Postpone?`))
    ) {
      return;
    }
    if (busy) return;
    setBusy(true);
    const res =
      kind === "postpone"
        ? await queueApi.postpone(t.id)
        : await queueApi.cancel(t.id);
    setBusy(false);
    if (res.ok) {
      toast.success(
        kind === "postpone"
          ? isVi
            ? "Đã dời lượt thành công"
            : "Position postponed"
          : isVi
          ? "Đã huỷ vé khám"
          : "Ticket cancelled"
      );
    } else {
      toast.error(errorText(res));
    }
    load();
  };

  const checkIn = async (b) => {
    if (busy) return;
    setBusy(true);
    const sitePass = getSitePass();
    const res = await queueApi.checkIn(sitePass ? { bookingId: b.id, sitePass } : b.id);
    setBusy(false);
    if (res.ok) {
      toast.success(
        isVi
          ? "Check-in thành công – bạn đã vào hàng đợi"
          : "Checked in successfully – you are now in the queue"
      );
    } else {
      toast.error(errorText(res));
    }
    load();
  };

  if (!rehydrated) {
    return (
      <div className="mq-rehydrating">
        <Loader2 size={24} className="mq-spin" />
        <span>{isVi ? "Đang tải…" : "Loading…"}</span>
      </div>
    );
  }
  if (!loggedIn || !patient) return <Redirect to="/home" />;

  const live = tickets.filter((t) =>
    ["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status)
  );
  const past = tickets.filter(
    (t) => !["WAITING", "CALLED", "IN_PROGRESS"].includes(t.status)
  );

  return (
    <div className="my-queue-shell">
      <HomeHeader isShowBanner={false} />

      {/* Breadcrumb Bar */}
      <div className="mq-breadcrumb-strip">
        <div className="mq-container">
          <nav className="mq-breadcrumb" aria-label="Breadcrumb">
            <Link to="/home">
              <Home size={13} />
              <span>{isVi ? "Trang chủ" : "Home"}</span>
            </Link>
            <ChevronRight size={13} className="sep" />
            <Link to="/lich-hen">
              <span>{isVi ? "Lịch hẹn" : "Appointments"}</span>
            </Link>
            <ChevronRight size={13} className="sep" />
            <span className="current">
              {isVi ? "Vé khám & Hàng đợi" : "Queue Ticket"}
            </span>
          </nav>
        </div>
      </div>

      {/* Calm Sage Mist Editorial Masthead */}
      <section className="mq-hero">
        <div className="mq-container mq-hero-grid">
          <div className="mq-hero-left">
            <span className="mq-script-tagline">
              {isVi
                ? "Tiếp đón ưu tiên"
                : "Priority Check-in"}
            </span>
            <h1>
              {isVi
                ? "Vé Khám & Hàng Đợi Trực Tiếp"
                : "My Smart Ticket & Live Queue"}
            </h1>
            <div className="mq-hero-meta">
              <span className="mq-meta-pill">
                <Calendar size={14} />
                <span>
                  {isVi ? "Hôm nay, " : "Today, "}
                  {moment().format("DD/MM/YYYY")}
                </span>
              </span>
              <span className={`mq-conn-pill ${connected ? "on" : "off"}`}>
                {connected ? <Wifi size={14} /> : <WifiOff size={14} />}
                <span>
                  {connected
                    ? isVi
                      ? "Cập nhật trực tiếp"
                      : "Live updates active"
                    : isVi
                    ? "Đang kết nối lại…"
                    : "Reconnecting…"}
                </span>
              </span>
              <Link to="/lich-hen" className="mq-link-pill">
                <span>
                  {isVi ? "Xem tất cả lịch hẹn" : "All appointments"}
                </span>
                <ArrowRight size={14} />
              </Link>
            </div>
          </div>

          <div className="mq-hero-stats-card">
            <div className="stats-top">
              <span className="stats-label">
                {isVi ? "TỔNG QUAN HÔM NAY" : "TODAY'S OVERVIEW"}
              </span>
              <button
                type="button"
                className="btn-mq-refresh"
                onClick={() => load(true)}
                disabled={refreshing}
                title={isVi ? "Làm mới trạng thái" : "Refresh status"}
              >
                <RefreshCw
                  size={13}
                  className={refreshing ? "mq-spin" : ""}
                />
                <span>{isVi ? "Làm mới" : "Refresh"}</span>
              </button>
            </div>
            <div className="stats-metrics">
              <div className="stat-cell">
                <strong>{live.length}</strong>
                <span>{isVi ? "Vé đang chờ" : "Active"}</span>
              </div>
              <div className="stat-sep" aria-hidden="true" />
              <div className="stat-cell">
                <strong>{toCheckIn}</strong>
                <span>
                  {awaitingEmailOnly ? (isVi ? "Chờ xác nhận" : "Unconfirmed") : isVi ? "Chưa check-in" : "To check-in"}
                </span>
              </div>
              <div className="stat-sep" aria-hidden="true" />
              <div className="stat-cell">
                <strong>{past.length}</strong>
                <span>{isVi ? "Đã hoàn tất" : "Finished"}</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main 2-Column Workspace */}
      <main className="mq-container mq-workspace">
        <div className="mq-main-col">
          {(tickets.length > 0 || toCheckIn > 0) && <PushPrompt />}

          {loading && (
            <div className="mq-loading-card">
              <Loader2 size={26} className="mq-spin" />
              <span>
                {isVi
                  ? "Đang tải vé khám và hàng đợi…"
                  : "Loading your queue tickets…"}
              </span>
            </div>
          )}

          {error && (
            <div className="mq-error-banner">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!loading && live.length === 0 && bookings.length === 0 && !error && (
            <div className="mq-empty-card">
              <div className="empty-ic-wrap">
                <Ticket size={28} />
              </div>
              <h3>
                {isVi
                  ? "Hôm nay bạn chưa có vé khám nào"
                  : "No Queue Tickets Today"}
              </h3>
              <p>
                {isVi
                  ? "Khi bạn có lịch hẹn khám trong ngày và đã xác nhận qua email, vé điện tử và số thứ tự trực tiếp sẽ xuất hiện tại đây."
                  : "Once you have a confirmed appointment for today, your digital pass and live queue tracker will appear here."}
              </p>
              <div className="empty-actions">
                <Link to="/doctors" className="btn-mq-primary">
                  <CalendarCheck size={16} />
                  <span>
                    {isVi ? "Đặt lịch khám ngay" : "Book an Appointment"}
                  </span>
                </Link>
                <Link to="/lich-hen" className="btn-mq-outline">
                  <span>
                    {isVi ? "Xem lịch hẹn đã đặt" : "View My Appointments"}
                  </span>
                </Link>
              </div>
            </div>
          )}

          {/* Active Live Queue Tickets */}
          {live.length > 0 && (
            <section className="mq-section-block">
              <div className="mq-sec-head">
                <h2>
                  {isVi ? "Vé khám đang hoạt động" : "Active Queue Tickets"}
                </h2>
                <span className="sec-badge">{live.length}</span>
              </div>
              {live.map((t) => (
                <TicketCard
                  key={t.id}
                  t={t}
                  onAct={act}
                  busy={busy}
                  highlight={flashId === t.displayNo}
                  isVi={isVi}
                />
              ))}
            </section>
          )}

          {/* Today's Bookings Pending Check-in */}
          {bookings.length > 0 && (
            <section className="mq-section-block">
              <div className="mq-sec-head">
                <h2>
                  {awaitingEmailOnly
                    ? isVi ? "Lịch hẹn hôm nay — Chờ xác nhận" : "Today's Appointments — Awaiting Confirmation"
                    : isVi
                    ? "Lịch hẹn hôm nay — Chưa check-in"
                    : "Today's Appointments — Pending Check-in"}
                </h2>
                <span className="sec-badge">{bookings.length}</span>
              </div>

              <div className="mq-bookings-list">
                {bookings.map((b) => (
                  <div className="mq-booking-card" key={b.id}>
                    <div className="booking-info">
                      <div className="booking-top-pills">
                        <span className="time-pill">
                          <Clock size={13} />
                          <span>{b.timeType}</span>
                        </span>
                        <span className="code-pill">
                          {isVi ? "Mã vé:" : "Code:"}{" "}
                          <strong>{b.code || b.id}</strong>
                        </span>
                      </div>
                      <h4>
                        {isVi ? `BS. ${b.doctorName}` : `Dr. ${b.doctorName}`}
                        {b.specialty ? ` · ${b.specialty}` : ""}
                      </h4>
                      <div className="booking-status-txt">
                        {isVi ? "Trạng thái:" : "Status:"}{" "}
                        <strong>{b.status}</strong>
                      </div>
                      <p className="booking-hint">
                        {b.statusCode === "HELD"
                          ? isVi
                            ? "Lịch đang được giữ chỗ. Vui lòng bấm xác nhận trong email, quá hạn lịch sẽ tự hủy."
                            : "This slot is only on hold. Confirm it from the email we sent, or it will be cancelled."
                          : needScan
                          ? isVi
                            ? `Check-in từ ${earlyText} trước hẹn: quét mã ở sảnh, hoặc đưa mã này cho lễ tân.`
                            : `Check in from ${earlyText} before your slot: scan the lobby code, or show this one at reception.`
                          : isVi
                          ? `Tự check-in được từ ${earlyText} trước giờ hẹn; hoặc đưa mã QR cho lễ tân.`
                          : `Self check-in opens ${earlyText} before your slot, or show this QR code at reception.`}
                      </p>
                    </div>

                    {b.statusCode !== "HELD" && (
                    <div className="booking-right-act">
                      <div className="booking-qr-wrap">
                        <QRCodeSVG value={checkInPayload(b.id)} size={82} />
                      </div>
                      {!needScan && (
                        <button
                        type="button"
                        className="btn-mq-checkin"
                        disabled={busy}
                        onClick={() => checkIn(b)}
                      >
                        <CheckCircle2 size={15} />
                        <span>
                          {isVi
                            ? "Tôi đã đến — Check-in"
                            : "I'm Here — Check In"}
                        </span>
                      </button>
                      )}
                    </div>
                    )}
                  </div>
                ))}
              </div>
              <p className="mq-footnote">
                {isVi
                  ? "Chỉ check-in được lịch hẹn đã xác nhận qua email và đúng ngày khám. Bạn cũng có thể đưa mã QR cho nhân viên quầy."
                  : "Only email-confirmed appointments scheduled for today can be checked in."}
              </p>
            </section>
          )}

          {/* Post-visit Feedback */}
          <VisitFeedback
            pending={pendingFeedback}
            onDone={(id) =>
              setPendingFeedback((cur) => cur.filter((x) => x.visitId !== id))
            }
          />

          {/* Finished Tickets */}
          {past.length > 0 && (
            <section className="mq-section-block mq-past-section">
              <div className="mq-sec-head">
                <h2>{isVi ? "Đã kết thúc hôm nay" : "Completed Today"}</h2>
                <span className="sec-badge is-muted">{past.length}</span>
              </div>
              {past.map((t) => (
                <TicketCard
                  key={t.id}
                  t={t}
                  onAct={act}
                  busy={busy}
                  isVi={isVi}
                />
              ))}
            </section>
          )}
        </div>

        {/* Right Sticky Guide & Quick Support Sidebar */}
        <aside className="mq-sidebar">
          <div className="mq-side-card is-sage">
            <span className="side-eyebrow">
              {isVi ? "HƯỚNG DẪN CHECK-IN" : "CHECK-IN GUIDE"}
            </span>
            <h3>
              {isVi
                ? "3 bước khám nhanh không bốc số giấy"
                : "3 Steps to Skip the Paper Queue"}
            </h3>
            <ol className="mq-steps-list">
              <li>
                <span className="step-num">01</span>
                <div>
                  <strong>
                    {isVi ? `Check-in từ ${earlyText} trước hẹn` : `Check in from ${earlyText} before your slot`}
                  </strong>
                  <span>
                    {isVi
                      ? `Đến bệnh viện, quét mã QR ở sảnh để check-in hoặc đưa mã cho lễ tân. Đến trễ quá ${rules.graceMin} phút, bạn vẫn được khám nhưng xếp theo giờ đến.`
                      : `At the hospital, scan the lobby QR code to check in or show your code at reception. If you are more than ${rules.graceMin} minutes late, you are still seen but queued by arrival time.`}
                  </span>
                </div>
              </li>
              <li>
                <span className="step-num">02</span>
                <div>
                  <strong>
                    {isVi
                      ? "Theo dõi số thứ tự trực tiếp"
                      : "Track live queue position"}
                  </strong>
                  <span>
                    {isVi
                      ? "Số người chờ và giờ vào khám dự kiến tự động cập nhật realtime."
                      : "Patients ahead and estimated start time update in real time."}
                  </span>
                </div>
              </li>
              <li>
                <span className="step-num">03</span>
                <div>
                  <strong>
                    {isVi
                      ? "Vào phòng khi được gọi số"
                      : "Enter when your number calls"}
                  </strong>
                  <span>
                    {isVi
                      ? "Hệ thống báo chuông/rung ngay khi đến lượt mời vào phòng."
                      : "Receive an instant alert as soon as your clinic room is ready."}
                  </span>
                </div>
              </li>
            </ol>
          </div>

          <div className="mq-side-card">
            <h4>{isVi ? "Tiện ích nhanh tại viện" : "Hospital Shortcuts"}</h4>
            <div className="mq-quick-links">
              <Link to="/lich-hen" className="mq-qlink">
                <CalendarCheck size={16} />
                <span>{isVi ? "Lịch hẹn của tôi" : "My Appointments"}</span>
                <ChevronRight size={15} className="q-arrow" />
              </Link>
              <Link to="/medical-facility?tab=floors" className="mq-qlink">
                <MapPin size={16} />
                <span>
                  {isVi ? "Sơ đồ tầng & Chỉ dẫn" : "Floor Map & Directions"}
                </span>
                <ChevronRight size={15} className="q-arrow" />
              </Link>
              <Link to="/chat-patient" className="mq-qlink">
                <MessageCircle size={16} />
                <span>{isVi ? "Nhắn tin với bác sĩ" : "Message a Doctor"}</span>
                <ChevronRight size={15} className="q-arrow" />
              </Link>
              <a href="tel:19002805" className="mq-qlink">
                <Phone size={16} />
                <span>Hotline 24/7: 1900-2805</span>
                <ChevronRight size={15} className="q-arrow" />
              </a>
            </div>
          </div>
        </aside>
      </main>

      <HomeFooter />
    </div>
  );
}
