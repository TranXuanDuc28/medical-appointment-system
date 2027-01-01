import useStaffRefresh from "../../hooks/useStaffRefresh";
import { showConfirm } from "../../components/dialog/dialog";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  Ban,
  CalendarCheck,
  Camera,
  CheckCircle2,
  ChevronUp,
  ClipboardList,
  Clock,
  ExternalLink,
  FastForward,
  History,
  Hospital,
  Info,
  Monitor,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ScanLine,
  Search,
  Star,
  Stethoscope,
  Ticket,
  TrendingUp,
  UserPlus,
  XCircle,
} from "lucide-react";
import axios from "../../axios";
import LongWaitAlert from "./LongWaitAlert";
import queueApi from "../../services/queueServices";
import { getAllSpecialty } from "../../services/userServices";
import { errorText, formatHm, minutesText, parseCheckIn } from "./queueUtils";
import { getReceptionText } from "./receptionI18n";
import QrScannerModal from "./QrScannerModal";
import IdentityModal from "./IdentityModal";
import IdentityFields from "../../components/identity/IdentityFields";
import { parseCccdQr } from "../../utils/cccdQr";
import { tr } from "../../utils/tr";
import RescheduleModal from "../Patient/RescheduleModal";
import "./Reception.scss";
import DraftNotice from "../../components/draft/DraftNotice";
import { FormDraft } from "../../utils/formDraft";

const todayKey = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
const RECENT_STORAGE_KEY = () => `rc.recent.${todayKey()}`;

const loadRecentStorage = () => {
  try {
    const raw = window.sessionStorage.getItem(RECENT_STORAGE_KEY());
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 12) : [];
  } catch (e) {
    return [];
  }
};

const saveRecentStorage = (items) => {
  try {
    window.sessionStorage.setItem(RECENT_STORAGE_KEY(), JSON.stringify(items.slice(0, 12)));
  } catch (e) { /* bỏ qua */ }
};

function getAgePriorityInfo(dob, txt) {
  if (!dob || !/^\d{4}-\d{2}-\d{2}$/.test(dob)) return null;
  const birth = new Date(`${dob}T00:00:00+07:00`);
  if (Number.isNaN(birth.getTime()) || birth.getTime() > Date.now()) return null;
  const ageYears = (Date.now() - birth.getTime()) / (365.25 * 24 * 3600 * 1000);
  const whole = Math.max(0, Math.floor(ageYears));
  if (ageYears >= 65) return { code: "ELDERLY", age: whole, label: txt.autoPriorityElderly(whole) };
  if (ageYears <= 6) return { code: "CHILD", age: whole, label: txt.autoPriorityChild(whole) };
  return null;
}

function waitBadgeClass(min) {
  if (min === null || min === undefined) return "neutral";
  if (min <= 15) return "low";
  if (min <= 30) return "mid";
  return "high";
}

const TICKET_STATUS_CLS = {
  WAITING: "pending",
  CALLED: "held",
  IN_PROGRESS: "checked",
  COMPLETED: "done",
  NO_SHOW: "cancelled",
  CANCELLED: "cancelled",
};

function fmtWait(min, lang) {
  if (lang === "en") return min === null || min === undefined ? "—" : `${Math.round(min)} min`;
  return minutesText(min);
}

function TicketResult({ result, onClear, onTicketUpdated, txt, lang }) {
  const [acting, setActing] = useState(false);
  const t = result.ticket;
  const isWaiting = t.status === "WAITING";
  const isCancelled = t.status === "CANCELLED";
  const genderLabel = { M: txt.genderM, F: txt.genderF, O: txt.genderO };

  const handlePostpone = async () => {
    if (acting || !isWaiting) return;
    if (!(await showConfirm(txt.confirmPostpone(t.displayNo)))) return;
    setActing(true);
    const res = await queueApi.postpone(t.id);
    setActing(false);
    if (res.ok) {
      toast.success(txt.postponedToast(res.data.displayNo));
      onTicketUpdated({
        ticket: res.data,
        title: txt.postponedTitle(res.data.displayNo),
        note: txt.postponedNote(res.data.postponedCount || 1),
      });
    } else toast.error(errorText(res));
  };

  const handleCancel = async () => {
    if (acting || !isWaiting) return;
    if (!(await showConfirm(txt.confirmCancelTicket(t.displayNo, t.patientName), { danger: true }))) return;
    setActing(true);
    const res = await queueApi.cancel(t.id);
    setActing(false);
    if (res.ok) {
      toast.info(txt.cancelledToast(res.data.displayNo));
      onTicketUpdated({
        ticket: res.data,
        title: txt.cancelledTitle(res.data.displayNo),
        note: txt.cancelledNote,
      });
    } else toast.error(errorText(res));
  };

  return (
    <div className={`rc-result ${isCancelled ? "cancelled" : ""}`}>
      <div className={`rc-result-banner ${isCancelled ? "cancelled" : ""}`}>
        {isCancelled ? <Ban size={18} strokeWidth={2.2} /> : <CheckCircle2 size={18} strokeWidth={2.2} />}
        <div className="rc-ok">{result.title}</div>
      </div>

      <div className="rc-print-area">
        <div className="rc-print-brand">{txt.ticketBrand}</div>
        <div className="rc-print-title">{txt.ticketTitle}</div>
        <div className="rc-print-no">{t.displayNo}</div>
        {isCancelled && <div className="rc-print-pri">{txt.ticketCancelled}</div>}
        {!isCancelled && t.priority !== "NORMAL" && (
          <div className="rc-print-pri">{txt.ticketPriority}: {txt.priorityLabels[t.priority] || t.priority}</div>
        )}
        <div className="rc-print-meta">
          <div className="rc-print-row">
            <span>{txt.ticketRoom}</span>
            <b>{t.room && t.room.name}{t.room && t.room.floor ? ` – ${txt.ticketFloor} ${t.room.floor}` : ""}</b>
          </div>
          <div className="rc-print-row">
            <span>{txt.ticketDoctor}</span>
            <b>{t.doctor && t.doctor.name}</b>
          </div>
          {t.patientName && (
            <div className="rc-print-row">
              <span>{txt.ticketPatient}</span>
              <b>{t.patientName}{t.gender ? ` (${genderLabel[t.gender] || t.gender})` : ""}</b>
            </div>
          )}
          {t.note && (
            <div className="rc-print-row">
              <span>{txt.ticketReason}</span>
              <b>{t.note}</b>
            </div>
          )}
          {!isCancelled && t.estimatedWaitMin !== undefined && (
            <div className="rc-print-row">
              <span>{txt.ticketEta}</span>
              <b>{fmtWait(t.estimatedWaitMin, lang)} ({txt.ticketAround} {formatHm(t.estimatedStartAt)})</b>
            </div>
          )}
        </div>
        <div className="rc-print-foot">
          {txt.ticketFoot(formatHm(t.checkInAt))}
        </div>
      </div>

      <div className="rc-result-info">
        {!isCancelled && t.etaBasis && (
          <div className="rc-meta-line">
            <TrendingUp size={14} strokeWidth={2} />
            <span>{txt.etaSource}: {txt.etaBasisLabels[t.etaBasis] || "—"}</span>
          </div>
        )}
        {t.postponedCount > 0 && !isCancelled && (
          <div className="rc-meta-line">
            <Clock size={14} strokeWidth={2} />
            <span>{txt.postponedCount(t.postponedCount)}</span>
          </div>
        )}
        {result.note && <div className="rc-note">{result.note}</div>}
        <div className="rc-result-actions">
          <button type="button" className="rc-btn" disabled={isCancelled} onClick={() => window.print()}>
            <Printer size={15} strokeWidth={2} /> {txt.printBtn}
          </button>
          <button type="button" className="rc-btn ghost" onClick={onClear}>{txt.doneBtn}</button>
        </div>
        {isWaiting && (
          <div className="rc-result-secondary">
            <button type="button" className="rc-mini-btn warn" disabled={acting} onClick={handlePostpone}>
              <FastForward size={14} strokeWidth={2} /> {txt.postponeBtn}
            </button>
            <button type="button" className="rc-mini-btn danger" disabled={acting} onClick={handleCancel}>
              <XCircle size={14} strokeWidth={2} /> {txt.cancelTicketBtn}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function TicketPlaceholder({ tab, txt }) {
  const msg = tab === "checkin"
    ? txt.placeholderCheckin
    : tab === "walkin"
      ? txt.placeholderWalkin
      : txt.placeholderRooms;
  return (
    <div className="rc-empty-ticket">
      <div className="rc-empty-icon">
        {tab === "checkin" ? <QrCode size={24} strokeWidth={1.8} /> : <Ticket size={24} strokeWidth={1.8} />}
      </div>
      <div className="rc-empty-title">{txt.placeholderTitle}</div>
      <p>{msg}</p>
    </div>
  );
}

function RecentList({ items, onSelect, txt }) {
  if (!items.length) return null;
  return (
    <div className="rc-recent">
      <div className="rc-recent-head">
        <h5><History size={16} strokeWidth={2} /> {txt.recentTitle}</h5>
        <span className="rc-count">{items.length}</span>
      </div>
      <ul>
        {items.map((r) => {
          const st = r.payload && r.payload.ticket && r.payload.ticket.status;
          const stLabel = st ? (txt.ticketStatus[st] || st) : "";
          return (
            <li key={`${r.id}-${r.at}`}>
              <button type="button" className={`rc-recent-item ${st === "CANCELLED" ? "cancelled" : ""}`} onClick={() => onSelect(r)}>
                <span className="rc-recent-no">{r.displayNo}</span>
                <span className="rc-recent-info">
                  <b>{r.name || txt.patientFallback}</b>
                  <small>
                    {r.roomName || ""}{r.roomName ? " · " : ""}{formatHm(r.at)}
                    {stLabel ? ` · ${stLabel}` : ""}
                  </small>
                </span>
                <Printer size={14} strokeWidth={2} className="rc-recent-print" title={txt.printBtn} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function TodayBookingsCard({ refreshKey, onCheckedIn, onViewBookingTicket, canCancelBooking, txt }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);
  const [rescheduling, setRescheduling] = useState(null); // lịch đang được dời giúp bệnh nhân
  const [editingPapers, setEditingPapers] = useState(null);
  const [maxReschedules, setMaxReschedules] = useState(2);

  const load = useCallback(async (silent) => {
    if (silent !== true) setLoading(true);
    const res = await queueApi.todayBookings();
    setLoading(false);
    if (res.ok) {
      setBookings((res.data && res.data.bookings) || []);
      if (res.data && res.data.maxReschedules) setMaxReschedules(res.data.maxReschedules);
    }
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);
  useStaffRefresh(load);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return bookings.filter((b) => {
      const checked = !!(b.ticket && b.ticket.status !== "CANCELLED");
      if (filter === "PENDING" && (checked || b.status !== "CONFIRMED")) return false;
      if (filter === "DONE" && !checked) return false;
      if (!q) return true;
      return (
        (b.patientName || "").toLowerCase().includes(q) ||
        (b.phoneNumber || "").toLowerCase().includes(q) ||
        String(b.code || "").toLowerCase().includes(q) ||
        (b.doctorName || "").toLowerCase().includes(q)
      );
    });
  }, [bookings, search, filter]);

  const pendingCount = useMemo(
    () => bookings.filter((b) => b.status === "CONFIRMED" && !(b.ticket && b.ticket.status !== "CANCELLED")).length,
    [bookings]
  );

  const doCheckIn = async (b) => {
    if (busyId) return;
    setBusyId(b.id);
    const res = await queueApi.checkIn({ bookingId: b.id });
    setBusyId(null);
    if (res.ok) {
      onCheckedIn({ ticket: res.data, title: txt.checkinOk(res.data.displayNo) });
      load();
    } else toast.error(errorText(res));
  };

  const doAbsent = async (b) => {
    if (busyId) return;
    if (!(await showConfirm(txt.confirmAbsent(b.patientName, b.timeLabel), { danger: true }))) return;
    setBusyId(b.id);
    const res = await queueApi.bookingNoShow(b.id);
    setBusyId(null);
    if (res.ok) toast.info(txt.absentToast(b.patientName));
    else toast.error(errorText(res));
    load();
  };

  const doCancelBooking = async (b) => {
    if (busyId) return;
    if (!(await showConfirm(txt.confirmCancelBooking(b.patientName, b.timeLabel), { danger: true }))) return;
    setBusyId(b.id);
    const res = await queueApi.cancelBooking(b.id);
    setBusyId(null);
    if (res.ok) {
      toast.info(txt.cancelledBookingToast(b.patientName));
      load();
    } else toast.error(res.message || txt.cancelBookingFail);
  };

  return (
    <div className="rc-panel rc-bookings-card">
      <div className="rc-panel-head">
        <div>
          <h3><CalendarCheck size={18} strokeWidth={2} /> {txt.todayBookingsTitle}</h3>
          <p className="rc-sub">{txt.todayBookingsSub}</p>
        </div>
        <button type="button" className="rc-link" onClick={load} disabled={loading}>
          <RefreshCw size={14} strokeWidth={2} className={loading ? "rc-spin" : ""} /> {txt.refresh}
        </button>
      </div>

      <div className="rc-bk-toolbar">
        <div className="rc-bk-search">
          <Search size={15} strokeWidth={2} className="rc-search-icon" />
          <input
            className="form-control"
            placeholder={txt.searchBookingPh}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="rc-filter-pills">
          <button type="button" className={filter === "ALL" ? "on" : ""} onClick={() => setFilter("ALL")}>
            {txt.filterAll} ({bookings.length})
          </button>
          <button type="button" className={filter === "PENDING" ? "on" : ""} onClick={() => setFilter("PENDING")}>
            {txt.filterPending} ({pendingCount})
          </button>
          <button type="button" className={filter === "DONE" ? "on" : ""} onClick={() => setFilter("DONE")}>
            {txt.filterChecked}
          </button>
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="rc-bk-empty">
          {bookings.length === 0 ? txt.emptyBookings : txt.emptySearchBookings}
        </div>
      ) : (
        <div className="rc-table-wrap">
          <table className="rc-table rc-bk-table">
            <thead>
              <tr>
                <th>{txt.colSlotCode}</th>
                <th>{txt.colPatient}</th>
                <th>{txt.colDoctor}</th>
                <th>{txt.colStatus}</th>
                <th style={{ textAlign: "right" }}>{txt.colAction}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((b) => {
                const activeTicket = b.ticket && b.ticket.status !== "CANCELLED" ? b.ticket : null;
                const canCheckIn = b.status === "CONFIRMED" && !activeTicket;
                const canCancel = canCancelBooking && (b.status === "CONFIRMED" || b.status === "HELD") && !activeTicket;
                const canReschedule = canCancelBooking && b.status === "CONFIRMED" && !activeTicket && (b.rescheduleCount || 0) < maxReschedules;
                const stMeta = txt.bookingStatus[b.status] || { label: b.status, cls: "pending" };
                return (
                  <tr key={b.id}>
                    <td>
                      <div className="rc-bk-time">{b.timeLabel}</div>
                      {b.code && <code className="rc-bk-code">{b.code}</code>}
                    </td>
                    <td>
                      <div className="rc-doc-name">{b.patientName}</div>
                      {b.phoneNumber && <small className="rc-bk-sub">{b.phoneNumber}</small>}
                      {b.patientId && (
                        <button type="button" className={`rc-link rc-papers ${b.insuranceState || ""}`} onClick={() => setEditingPapers(b.patientId)}>
                          {b.insuranceState === "EXPIRED" ? tr("BHYT hết hạn", "Insurance expired")
                            : b.insuranceState === "VALID" ? tr("Có BHYT", "Insured") : tr("Giấy tờ", "Documents")}
                        </button>
                      )}
                    </td>
                    <td>{b.doctorName || "—"}</td>
                    <td>
                      {activeTicket ? (
                        <span className="rc-bk-badge checked">
                          {activeTicket.displayNo} · {txt.ticketStatus[activeTicket.status] || activeTicket.status}
                        </span>
                      ) : (
                        <span className={`rc-bk-badge ${b.overdue ? "overdue" : stMeta.cls}`}>{b.overdue ? txt.overdueLabel : stMeta.label}</span>
                      )}
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      {activeTicket && (
                        <button
                          type="button"
                          className="rc-mini-btn primary"
                          onClick={() => onViewBookingTicket(b)}
                          title={txt.printBtn}
                        >
                          <Printer size={13} strokeWidth={2} /> {txt.ticketBtn}
                        </button>
                      )}
                      {canCheckIn && (
                        <button
                          type="button"
                          className="rc-mini-btn primary"
                          disabled={busyId === b.id}
                          onClick={() => doCheckIn(b)}
                        >
                          {txt.checkinBtn}
                        </button>
                      )}
                      {canReschedule && (
                        <button
                          type="button"
                          className="rc-mini-btn"
                          disabled={busyId === b.id}
                          onClick={() => setRescheduling(b)}
                          style={{ marginLeft: 6 }}
                        >
                          {txt.rescheduleBtn}
                        </button>
                      )}
                      {canCancel && (
                        <button
                          type="button"
                          className="rc-mini-btn danger"
                          disabled={busyId === b.id}
                          onClick={() => doCancelBooking(b)}
                          style={{ marginLeft: 6 }}
                        >
                          {txt.cancelBookingBtn}
                        </button>
                      )}
                      {b.overdue && (
                        <button type="button" className="rc-mini-btn danger" disabled={busyId === b.id} onClick={() => doAbsent(b)} style={{ marginLeft: 6 }}>
                          {txt.absentBtn}
                        </button>
                      )}
                      {!activeTicket && !canCheckIn && !canCancel && <span className="rc-bk-sub">—</span>}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {rescheduling && (
        <RescheduleModal
          booking={{
            id: rescheduling.id, doctorId: rescheduling.doctorId, doctorName: rescheduling.doctorName,
            time: String(new Date().setHours(0, 0, 0, 0)), timeCode: rescheduling.timeType, timeType: rescheduling.timeLabel,
            rescheduleCount: rescheduling.rescheduleCount || 0, maxReschedules,
          }}
          onClose={() => setRescheduling(null)}
          onDone={() => { setRescheduling(null); load(); }}
        />
      )}
      {editingPapers && <IdentityModal patientId={editingPapers} onClose={() => setEditingPapers(null)} onSaved={load} />}
    </div>
  );
}

function CheckInPanel({ onIssued, onViewBookingTicket, canCancelBooking, refreshKey, txt, lang }) {
  const [value, setValue] = useState("");
  const [busy, setBusy] = useState(false);
  const [scanOpen, setScanOpen] = useState(false);
  const [bkTick, setBkTick] = useState(0);
  const inputRef = useRef(null);

  const focus = () => { if (inputRef.current) inputRef.current.focus(); };
  useEffect(focus, []);

  const performCheckIn = async (raw) => {
    if (busy) return;
    const target = parseCheckIn(raw);
    if (!target) {
      toast.warn(txt.invalidCode);
      return;
    }
    setBusy(true);
    const res = await queueApi.checkIn(target);
    setBusy(false);
    if (res.ok) {
      const t = res.data;
      onIssued({ ticket: t, title: txt.checkinOk(t.displayNo) });
      setValue("");
      setBkTick((n) => n + 1);
    } else {
      onIssued(null);
      toast.error(errorText(res));
    }
    focus();
  };

  const submit = async (e) => {
    e.preventDefault();
    await performCheckIn(value);
  };

  const handleQrDetected = (raw) => {
    setScanOpen(false);
    setValue(raw);
    performCheckIn(raw);
  };

  return (
    <div className="rc-stack">
      <div className="rc-panel">
        <div className="rc-panel-head">
          <div>
            <h3><QrCode size={18} strokeWidth={2} /> {txt.checkinTitle}</h3>
            <p className="rc-sub">{txt.checkinSub}</p>
          </div>
          <span className="rc-status-pill"><span className="rc-dot" /> {txt.readyScan}</span>
        </div>

        <form onSubmit={submit} className="rc-row">
          <div className="rc-input-wrap">
            <ScanLine size={18} strokeWidth={2} className="rc-input-icon" />
            <input
              ref={inputRef}
              className="form-control rc-input"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={txt.checkinPlaceholder}
              autoComplete="off"
            />
          </div>
          <button type="button" className="rc-btn ghost rc-cam-btn" onClick={() => setScanOpen(true)} title={txt.scanQrBtn}>
            <Camera size={16} strokeWidth={2} /> {txt.scanQrBtn}
          </button>
          <button className="rc-btn rc-checkin-btn" disabled={busy || !value.trim()}>
            {busy ? txt.processing : txt.checkinBtn}
          </button>
        </form>

        <div className="rc-callout">
          <Info size={16} strokeWidth={2} />
          <small className="rc-hint">
            {txt.checkinHintPrefix} <b>{txt.scanQrBtn}</b> {txt.checkinHintMid} <b>{txt.checkinHintDoc}</b>.
          </small>
        </div>
      </div>

      <TodayBookingsCard
        refreshKey={bkTick + refreshKey}
        onCheckedIn={onIssued}
        onViewBookingTicket={onViewBookingTicket}
        canCancelBooking={canCancelBooking}
        txt={txt}
      />

      {scanOpen && (
        <QrScannerModal
          language={lang}
          onDetected={handleQrDetected}
          onClose={() => { setScanOpen(false); focus(); }}
        />
      )}
    </div>
  );
}

function TodayWalkInsCard({ refreshKey, onSelectTicket, onTicketUpdated, onOpenForm, formOpen, txt }) {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("ALL");
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async (silent) => {
    if (silent !== true) setLoading(true);
    const res = await queueApi.todayTickets({ source: "WALK_IN" });
    setLoading(false);
    if (res.ok) setTickets((res.data && res.data.tickets) || []);
  }, []);

  useEffect(() => { load(); }, [load, refreshKey]);
  useStaffRefresh(load);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tickets.filter((t) => {
      if (filter === "WAITING" && t.status !== "WAITING") return false;
      if (filter === "ACTIVE" && !["CALLED", "IN_PROGRESS"].includes(t.status)) return false;
      if (filter === "CLOSED" && !["COMPLETED", "NO_SHOW", "CANCELLED"].includes(t.status)) return false;
      if (!q) return true;
      return (
        String(t.displayNo || "").toLowerCase().includes(q) ||
        String(t.patientName || "").toLowerCase().includes(q) ||
        String(t.phoneNumber || "").toLowerCase().includes(q) ||
        String((t.doctor && t.doctor.name) || "").toLowerCase().includes(q) ||
        String((t.room && t.room.name) || "").toLowerCase().includes(q)
      );
    });
  }, [tickets, search, filter]);

  const waitingCount = useMemo(() => tickets.filter((t) => t.status === "WAITING").length, [tickets]);

  const doPostpone = async (t) => {
    if (busyId) return;
    if (!(await showConfirm(txt.confirmPostpone(t.displayNo)))) return;
    setBusyId(t.id);
    const res = await queueApi.postpone(t.id);
    setBusyId(null);
    if (res.ok) {
      toast.success(txt.postponedToast(res.data.displayNo));
      onTicketUpdated({ ticket: res.data, title: txt.postponedTitle(res.data.displayNo), note: txt.postponedNote(res.data.postponedCount || 1) });
      load();
    } else toast.error(errorText(res));
  };

  const doCancel = async (t) => {
    if (busyId) return;
    if (!(await showConfirm(txt.confirmCancelTicket(t.displayNo, t.patientName), { danger: true }))) return;
    setBusyId(t.id);
    const res = await queueApi.cancel(t.id);
    setBusyId(null);
    if (res.ok) {
      toast.info(txt.cancelledToast(res.data.displayNo));
      onTicketUpdated({ ticket: res.data, title: txt.cancelledTitle(res.data.displayNo), note: txt.cancelledNote });
      load();
    } else toast.error(errorText(res));
  };

  return (
    <div className="rc-panel rc-bookings-card">
      <div className="rc-panel-head">
        <div>
          <h3><ClipboardList size={18} strokeWidth={2} /> {txt.todayWalkinsTitle}</h3>
          <p className="rc-sub">{txt.todayWalkinsSub}</p>
        </div>
        <div className="rc-head-actions">
          <button type="button" className="rc-link" onClick={load} disabled={loading}>
            <RefreshCw size={14} strokeWidth={2} className={loading ? "rc-spin" : ""} /> {txt.refresh}
          </button>
          {!formOpen && (
            <button type="button" className="rc-btn rc-open-walkin-btn" onClick={onOpenForm}>
              <Plus size={16} strokeWidth={2.2} /> {txt.openWalkinBtn}
            </button>
          )}
        </div>
      </div>

      <div className="rc-bk-toolbar">
        <div className="rc-bk-search">
          <Search size={15} strokeWidth={2} className="rc-search-icon" />
          <input
            className="form-control"
            placeholder={txt.searchWalkinPh}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="rc-filter-pills">
          <button type="button" className={filter === "ALL" ? "on" : ""} onClick={() => setFilter("ALL")}>
            {txt.filterAll} ({tickets.length})
          </button>
          <button type="button" className={filter === "WAITING" ? "on" : ""} onClick={() => setFilter("WAITING")}>
            {txt.filterWaiting} ({waitingCount})
          </button>
          <button type="button" className={filter === "ACTIVE" ? "on" : ""} onClick={() => setFilter("ACTIVE")}>
            {txt.filterInService}
          </button>
          <button type="button" className={filter === "CLOSED" ? "on" : ""} onClick={() => setFilter("CLOSED")}>
            {txt.filterClosed}
          </button>
        </div>
      </div>

      {!loading && filtered.length === 0 ? (
        <div className="rc-bk-empty">
          {tickets.length === 0 ? txt.emptyWalkins : txt.emptySearchWalkins}
        </div>
      ) : (
        <div className="rc-table-wrap">
          <table className="rc-table rc-bk-table">
            <thead>
              <tr>
                <th>{txt.colTicketTime}</th>
                <th>{txt.colPatient}</th>
                <th>{txt.colRoomDoctor}</th>
                <th>{txt.colStatus}</th>
                <th style={{ textAlign: "right" }}>{txt.colAction}</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((t) => {
                const isWaiting = t.status === "WAITING";
                const cls = TICKET_STATUS_CLS[t.status] || "pending";
                return (
                  <tr key={t.id}>
                    <td>
                      <div className="rc-bk-time">{t.displayNo}</div>
                      <small className="rc-bk-sub">{formatHm(t.checkInAt)}</small>
                    </td>
                    <td>
                      <div className="rc-doc-name">
                        {t.patientName || txt.patientFallback}
                        {t.priority !== "NORMAL" && (
                          <span className="rc-pri-tag">{txt.priorityLabels[t.priority] || t.priority}</span>
                        )}
                      </div>
                      {t.phoneNumber && <small className="rc-bk-sub">{t.phoneNumber}</small>}
                    </td>
                    <td>
                      <div>{(t.room && t.room.name) || "—"}</div>
                      <small className="rc-bk-sub">{(t.doctor && t.doctor.name) || ""}</small>
                    </td>
                    <td>
                      <span className={`rc-bk-badge ${cls}`}>{txt.ticketStatus[t.status] || t.status}</span>
                    </td>
                    <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                      <button
                        type="button"
                        className="rc-mini-btn primary"
                        onClick={() => onSelectTicket({ ticket: t, title: txt.viewWalkinTitle(t.displayNo) })}
                        title={txt.printBtn}
                      >
                        <Printer size={13} strokeWidth={2} /> {txt.ticketBtn}
                      </button>
                      {isWaiting && (
                        <>
                          <button
                            type="button"
                            className="rc-mini-btn warn"
                            disabled={busyId === t.id}
                            onClick={() => doPostpone(t)}
                            style={{ marginLeft: 5 }}
                            title={txt.postponeBtn}
                          >
                            {txt.postponeShort}
                          </button>
                          <button
                            type="button"
                            className="rc-mini-btn danger"
                            disabled={busyId === t.id}
                            onClick={() => doCancel(t)}
                            style={{ marginLeft: 5 }}
                            title={txt.cancelTicketBtn}
                          >
                            {txt.cancelShort}
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function WalkInPanel({ onIssued, onSelectTicket, onTicketUpdated, refreshKey, txt, lang }) {
  const [formOpen, setFormOpen] = useState(false);
  const [specialties, setSpecialties] = useState([]);
  const [form, setForm] = useState({ fullName: "", phone: "", dateOfBirth: "", gender: "", reason: "", specialtyId: "", priority: "NORMAL", doctorId: "" });
  const [picked, setPicked] = useState(null);
  const [papers, setPapers] = useState({}); // CCCD / BHYT: không lưu vào nháp trên máy
  const [scanCard, setScanCard] = useState(false);
  const [editingPapers, setEditingPapers] = useState(null);
  const [term, setTerm] = useState("");
  const [found, setFound] = useState([]);
  const searchSeq = useRef(0);
  const [suggest, setSuggest] = useState(null);
  const [loadingSuggest, setLoadingSuggest] = useState(false);
  const [busy, setBusy] = useState(false);
  const seq = useRef(0);
  const draft = useRef(new FormDraft("walkin"));
  const [draftAt, setDraftAt] = useState(null);

  // Nháp đăng ký tại quầy: mở lại trang thì form tự bung ra với nội dung đang gõ dở
  useEffect(() => {
    const restored = draft.current.start("new", { form, picked: null });
    if (!restored) return;
    setForm(restored.data.form);
    setPicked(restored.data.picked);
    setDraftAt(restored.at);
    setFormOpen(true);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const firstKeep = useRef(true);
  useEffect(() => {
    if (firstKeep.current) { firstKeep.current = false; return; } // lượt đầu chưa khôi phục xong, không được ghi đè nháp
    // Chỉ giữ nháp khi đã gõ thông tin người bệnh (mỗi chọn chuyên khoa thì không cần)
    if (picked || form.fullName || form.phone || form.dateOfBirth || form.reason) draft.current.keep({ form, picked });
    else draft.current.discard();
  }, [form, picked]);
  const discardDraft = () => {
    const base = draft.current.discard();
    if (base) { setForm(base.form); setPicked(base.picked); }
    setDraftAt(null);
  };

  const genderOptions = [
    { code: "M", label: txt.genderM },
    { code: "F", label: txt.genderF },
    { code: "O", label: txt.genderO },
  ];

  const agePriority = useMemo(() => getAgePriorityInfo(form.dateOfBirth, txt), [form.dateOfBirth, txt]);
  const effectivePriority = form.priority === "NORMAL" && agePriority ? "PRIORITY" : form.priority;

  useEffect(() => {
    getAllSpecialty({ lang: lang === "en" ? "en" : "vi" })
      .then((r) => { if (r && r.errCode === 0) setSpecialties(r.data || []); })
      .catch(() => {});
  }, [lang]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value, ...(k !== "doctorId" ? { doctorId: "" } : {}) }));

  const loadSuggest = useCallback(async () => {
    if (!form.specialtyId) { setSuggest(null); return; }
    const mine = ++seq.current;
    setLoadingSuggest(true);
    const res = await queueApi.suggestWalkIn({ specialtyId: form.specialtyId, priority: effectivePriority });
    if (mine !== seq.current) return;
    setLoadingSuggest(false);
    if (res.ok) setSuggest(res.data); else { setSuggest(null); toast.error(errorText(res)); }
  }, [form.specialtyId, effectivePriority]);

  useEffect(() => { loadSuggest(); }, [loadSuggest]);

  useEffect(() => {
    const q = term.trim();
    if (q.length < 2) { setFound([]); return undefined; }
    const mine = ++searchSeq.current;
    const t = setTimeout(async () => {
      const res = await queueApi.searchPatients(q);
      if (mine === searchSeq.current) setFound(res.ok ? res.data : []);
    }, 300);
    return () => clearTimeout(t);
  }, [term]);

  // Quét CCCD (camera hoặc máy quét gõ vào ô tìm): điền sẵn và tìm đúng hồ sơ cũ
  const applyCard = useCallback(async (text) => {
    const card = parseCccdQr(text);
    setScanCard(false);
    if (!card) { toast.warn(tr("Đây không phải mã QR trên CCCD", "This is not a citizen ID QR code")); return; }
    setTerm("");
    setPicked(null);
    setPapers({ citizenId: card.citizenId, address: card.address });
    setForm((f) => ({ ...f, fullName: card.fullName, dateOfBirth: card.dateOfBirth, gender: card.gender, doctorId: "" }));
    const res = await queueApi.searchPatients(card.citizenId);
    if (res.ok && res.data.length) {
      const p = res.data[0];
      setPicked(p);
      setForm((f) => ({ ...f, fullName: p.fullName, phone: p.phoneNumber || "", dateOfBirth: p.dateOfBirth || "", gender: p.gender || "" }));
    }
  }, []);

  useEffect(() => { if (parseCccdQr(term)) applyCard(term); }, [term, applyCard]);

  const pick = (p) => {
    setPapers({});
    setPicked(p);
    setForm((f) => ({ ...f, fullName: p.fullName, phone: p.phoneNumber || "", dateOfBirth: p.dateOfBirth || "", gender: p.gender || "" }));
    setTerm("");
    setFound([]);
  };
  const unpick = () => { setPapers({}); setPicked(null); setForm((f) => ({ ...f, fullName: "", phone: "", dateOfBirth: "", gender: "" })); };

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    if (form.fullName.trim().length < 2) { toast.warn(txt.warnName); return; }
    if (!form.specialtyId) { toast.warn(txt.warnSpecialty); return; }
    setBusy(true);
    const res = await queueApi.walkIn({
      fullName: form.fullName.trim(),
      phone: form.phone.trim() || undefined,
      dateOfBirth: form.dateOfBirth || undefined,
      gender: form.gender || undefined,
      reason: form.reason.trim() || undefined,
      ...(picked ? { patientId: picked.id } : {}),
      ...papers,
      specialtyId: Number(form.specialtyId),
      priority: form.priority,
      ...(form.doctorId ? { doctorId: Number(form.doctorId) } : {}),
    });
    setBusy(false);
    if (res.ok) {
      const manual = !!form.doctorId;
      onIssued({
        ticket: res.data,
        title: txt.registeredOk(res.data.displayNo),
        note: manual ? txt.noteManualDoc : txt.noteAutoDoc,
      });
      setForm((f) => ({ ...f, fullName: "", phone: "", dateOfBirth: "", gender: "", reason: "", doctorId: "" }));
      setPicked(null);
      setPapers({});
      setFormOpen(false);
      draft.current.discard();
      setDraftAt(null);
      loadSuggest();
    } else toast.error(errorText(res));
  };

  const cands = suggest ? suggest.candidates : [];
  const specName = (s) => s.name || (s.specialtyData && s.specialtyData.name) || `#${s.id}`;

  return (
    <div className="rc-stack">
      {formOpen && (
      <div className="rc-panel rc-walkin-drawer">
        <div className="rc-panel-head">
          <div>
            <h3><UserPlus size={18} strokeWidth={2} /> {txt.walkinTitle}</h3>
            <p className="rc-sub">{txt.walkinSub}</p>
          </div>
          <button type="button" className="rc-btn ghost rc-collapse-btn" onClick={() => setFormOpen(false)}>
            <ChevronUp size={15} strokeWidth={2} /> {txt.collapseFormBtn}
          </button>
        </div>

        {scanCard && (
          <QrScannerModal language={lang} title={tr("Quét mã QR trên CCCD", "Scan the citizen ID QR")} onDetected={applyCard} onClose={() => setScanCard(false)} />
        )}
        {editingPapers && <IdentityModal patientId={editingPapers} onClose={() => setEditingPapers(null)} />}
        <DraftNotice at={draftAt} onDiscard={discardDraft} en={lang === "en"} />
        <form onSubmit={submit}>
          <div className="rc-find">
            {picked ? (
              <div className="rc-picked">
                <div className="rc-picked-body">
                  <CheckCircle2 size={16} strokeWidth={2} />
                  <span>
                    {txt.revisitLabel}: <b>{picked.fullName}</b>
                    {picked.phoneNumber ? ` · ${picked.phoneNumber}` : ""}
                    {picked.visitCount ? ` · ${txt.visitedTimes(picked.visitCount)}` : ""}
                    {picked.citizenIdMasked ? ` · CCCD ${picked.citizenIdMasked}` : ""}
                    {picked.insuranceState === "EXPIRED" ? tr(" · BHYT hết hạn", " · Insurance expired") : ""}
                  </span>
                </div>
                <button type="button" className="rc-link" onClick={() => setEditingPapers(picked.id)}>{tr("Giấy tờ", "Documents")}</button>
                <button type="button" className="rc-link" onClick={unpick}>{txt.unpickBtn}</button>
              </div>
            ) : (
              <div className="rc-search-box">
                <div className="rc-search-label"><Search size={14} strokeWidth={2} /> {txt.searchPatientTitle}</div>
                <input
                  className="form-control rc-find-input"
                  placeholder={txt.searchPatientPh}
                  value={term}
                  onChange={(e) => setTerm(e.target.value)}
                />
                {found.length > 0 && (
                  <ul className="rc-found">
                    {found.map((p) => (
                      <li key={p.id}>
                        <button type="button" onClick={() => pick(p)}>
                          <b>{p.fullName}</b>
                          <span>{p.phoneNumber || txt.noPhone}{p.dateOfBirth ? ` · ${txt.bornPrefix} ${p.dateOfBirth}` : ""}</span>
                          <small>{p.visitCount ? txt.visitedLast(p.visitCount, p.lastVisit) : txt.noVisitsYet}</small>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          <div className="rc-section-label">
            {txt.sectionPatientInfo}
            <button type="button" className="rc-link" onClick={() => setScanCard(true)}>{tr("Quét CCCD", "Scan citizen ID")}</button>
          </div>
          <div className="rc-grid">
            <label>
              <span>{txt.fullName} <em className="rc-req">*</em></span>
              <input className="form-control" placeholder={txt.fullNamePh} value={form.fullName} onChange={set("fullName")} disabled={!!picked} />
            </label>
            <label>
              <span>{txt.phone}</span>
              <input className="form-control" placeholder={txt.phonePh} value={form.phone} onChange={set("phone")} inputMode="tel" disabled={!!picked} />
            </label>
            <label>
              <span>{txt.dob}</span>
              <input className="form-control" type="date" value={form.dateOfBirth} onChange={set("dateOfBirth")} disabled={!!picked} max={new Date().toISOString().slice(0, 10)} />
              {agePriority ? (
                <span className="rc-age-badge">
                  <Star size={13} strokeWidth={2.2} /> {agePriority.label}
                </span>
              ) : (
                <small className="rc-field-note">{txt.dobHint}</small>
              )}
            </label>
            <div className="rc-field-box">
              <span className="rc-field-title">{txt.gender}</span>
              <div className="rc-gender-group">
                {genderOptions.map((g) => (
                  <button
                    key={g.code}
                    type="button"
                    disabled={!!picked}
                    className={form.gender === g.code ? "on" : ""}
                    onClick={() => setForm((f) => ({ ...f, gender: f.gender === g.code ? "" : g.code }))}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
            <label>
              <span>{txt.specialty} <em className="rc-req">*</em></span>
              <select className="form-control" value={form.specialtyId} onChange={set("specialtyId")}>
                <option value="">{txt.chooseSpecialty}</option>
                {specialties.map((s) => <option key={s.id} value={s.id}>{specName(s)}</option>)}
              </select>
            </label>
            <label>
              <span>{txt.priority}</span>
              <select className="form-control" value={form.priority} onChange={set("priority")}>
                <option value="NORMAL">{txt.priorityNormal}</option>
                <option value="PRIORITY">{txt.priorityHigh}</option>
              </select>
              <small className="rc-field-note">{txt.priorityHint}</small>
            </label>
            <label className="rc-span-2">
              <span>{txt.reason}</span>
              <textarea
                className="form-control rc-textarea"
                rows={2}
                maxLength={300}
                placeholder={txt.reasonPh}
                value={form.reason}
                onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
              />
            </label>
          </div>

          {!picked && (
            <div className="rc-papers-block">
              <IdentityFields value={papers} onChange={setPapers} />
            </div>
          )}

          {form.specialtyId && (
            <div className="rc-suggest">
              <div className="rc-suggest-head">
                <div className="rc-suggest-title">
                  <Stethoscope size={16} strokeWidth={2} />
                  <b>{txt.doctorsOnDuty}</b>
                  {loadingSuggest && <span className="rc-loading">{txt.calculating}</span>}
                </div>
                <button type="button" className="rc-link" onClick={loadSuggest}>
                  <RefreshCw size={14} strokeWidth={2} /> {txt.refresh}
                </button>
              </div>
              {!loadingSuggest && cands.length === 0 && (
                <div className="rc-warn">
                  <AlertTriangle size={16} strokeWidth={2} /> <span>{txt.noDoctorsOnDuty}</span>
                </div>
              )}
              {cands.length > 0 && (
                <div className="rc-table-wrap">
                  <table className="rc-table">
                    <thead>
                      <tr><th style={{ width: 32 }} /><th>{txt.colDoctor}</th><th>{txt.colRoom}</th><th>{txt.colWaiting}</th><th>{txt.colEta}</th></tr>
                    </thead>
                    <tbody>
                      <tr className={!form.doctorId ? "sel" : ""} onClick={() => setForm((f) => ({ ...f, doctorId: "" }))}>
                        <td><input type="radio" readOnly checked={!form.doctorId} /></td>
                        <td colSpan={4}>
                          <b>{txt.autoBestDoctor}</b>
                          <span className="rc-badge-rec">{txt.recommended}</span>
                        </td>
                      </tr>
                      {cands.map((c) => {
                        const isRec = c.doctorId === suggest.recommendedDoctorId;
                        return (
                          <tr
                            key={c.doctorId}
                            className={String(form.doctorId) === String(c.doctorId) ? "sel" : ""}
                            onClick={() => setForm((f) => ({ ...f, doctorId: c.doctorId }))}
                          >
                            <td><input type="radio" readOnly checked={String(form.doctorId) === String(c.doctorId)} /></td>
                            <td>
                              <span className="rc-doc-name">{c.doctorName}</span>
                              {isRec && <span className="rc-star" title={txt.recommended}>★</span>}
                            </td>
                            <td>{c.room && c.room.name}</td>
                            <td>
                              <span className="rc-wait-count">
                                {txt.waitingPeople(c.waitingCount, c.inServiceCount)}
                              </span>
                            </td>
                            <td>
                              <span className={`rc-eta-pill ${waitBadgeClass(c.waitMin)}`}>
                                {fmtWait(c.waitMin, lang)}
                              </span>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              <small className="rc-hint">{txt.doctorPickHint}</small>
            </div>
          )}

          <div className="rc-form-foot">
            <button className="rc-btn big" disabled={busy}>
              <Ticket size={18} strokeWidth={2} />
              {busy ? txt.registering : txt.registerBtn}
            </button>
          </div>
        </form>
      </div>
      )}

      <TodayWalkInsCard
        refreshKey={refreshKey}
        onSelectTicket={onSelectTicket}
        onTicketUpdated={onTicketUpdated}
        onOpenForm={() => setFormOpen(true)}
        formOpen={formOpen}
        txt={txt}
      />
    </div>
  );
}

function RoomStatusPanel({ txt }) {
  const [boards, setBoards] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const r = await queueApi.listRooms();
    if (!r.ok) {
      setLoading(false);
      toast.error(r.message || txt.loadRoomsFail);
      return;
    }
    const activeRooms = (r.data || []).filter((rm) => rm.isActive !== false && rm.isActive !== 0);
    const details = await Promise.all(
      activeRooms.map(async (rm) => {
        const d = await queueApi.roomDisplay(rm.id);
        return { room: rm, display: d.ok ? d.data : null };
      })
    );
    setBoards(details);
    setLoading(false);
  }, [txt.loadRoomsFail]);

  useEffect(() => {
    load();
    const timer = setInterval(load, 15000);
    return () => clearInterval(timer);
  }, [load]);

  const totalWaiting = boards.reduce((sum, b) => sum + (b.display ? b.display.next.length : 0), 0);
  const totalServing = boards.reduce((sum, b) => sum + (b.display ? b.display.serving.length : 0), 0);

  return (
    <div className="rc-panel">
      <div className="rc-panel-head">
        <div>
          <h3><Monitor size={18} strokeWidth={2} /> {txt.roomStatusTitle}</h3>
          <p className="rc-sub">{txt.roomStatusSub}</p>
        </div>
        <button type="button" className="rc-link" onClick={load} disabled={loading}>
          <RefreshCw size={14} strokeWidth={2} className={loading ? "rc-spin" : ""} /> {txt.refresh}
        </button>
      </div>

      <div className="rc-room-summary">
        <div><b>{boards.length}</b><span>{txt.roomsOpen}</span></div>
        <div><b>{totalServing}</b><span>{txt.roomsServing}</span></div>
        <div><b>{totalWaiting}</b><span>{txt.roomsNext}</span></div>
      </div>

      {!loading && boards.length === 0 ? (
        <div className="rc-bk-empty">{txt.noActiveRooms}</div>
      ) : (
        <div className="rc-room-grid">
          {boards.map(({ room, display }) => {
            const serving = display ? display.serving : [];
            const next = display ? display.next : [];
            const main = serving[0];
            return (
              <div className="rc-room-card" key={room.id}>
                <div className="rc-room-card-head">
                  <div className="rc-room-card-title">
                    <span className="rc-room-code">{room.code || `#${room.id}`}</span>
                    <b>{room.name}</b>
                    {room.floor !== null && room.floor !== undefined && (
                      <small>{txt.floor} {room.floor}</small>
                    )}
                  </div>
                  <a
                    className="rc-room-tv-link"
                    href={`/tv/${room.id}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    title={txt.openTvTitle}
                  >
                    <ExternalLink size={13} strokeWidth={2} /> TV
                  </a>
                </div>

                <div className="rc-room-serving">
                  <span>{txt.servingNow}</span>
                  {main ? (
                    <>
                      <strong className="rc-room-no">{main.displayNo}</strong>
                      <small>{main.status === "IN_PROGRESS" ? txt.inProgress : txt.calling} · {main.doctorName}</small>
                    </>
                  ) : (
                    <em className="rc-room-idle">{txt.noNumberCalled}</em>
                  )}
                </div>

                <div className="rc-room-next">
                  <span>{txt.nextLabel} ({next.length})</span>
                  {next.length > 0 ? (
                    <div className="rc-room-chips">
                      {next.map((n) => <span key={n.ticketId}>{n.displayNo}</span>)}
                    </div>
                  ) : (
                    <small>{txt.noOneWaiting}</small>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/** Quầy lễ tân: /reception */
export default function Reception() {
  const userInfo = useSelector((s) => s.user && s.user.userInfo);
  const language = useSelector((s) => (s.app && s.app.language) || "vi");
  const lang = language === "en" ? "en" : "vi";
  const txt = useMemo(() => getReceptionText(lang), [lang]);

  const [canWalkIn, setCanWalkIn] = useState(
    () => (userInfo && userInfo.roleId) === "R5"
  );
  const [canCancelBooking, setCanCancelBooking] = useState(
    () => (userInfo && (userInfo.roleId === "R5" || userInfo.roleId === "R1"))
  );
  const [tab, setTab] = useState("checkin");
  const [result, setResult] = useState(null);
  const [recent, setRecent] = useState(() => loadRecentStorage());
  const [ticketsById, setTicketsById] = useState({});
  const [refreshKey, setRefreshKey] = useState(0);

  // Đồng bộ quyền đăng ký vãng lai & huỷ/dời lịch thực tế từ RBAC (/api/rbac/me)
  useEffect(() => {
    let alive = true;
    axios
      .get("/api/rbac/me")
      .then((res) => {
        if (!alive) return;
        if (res && Array.isArray(res.permissions)) {
          const allowed = res.permissions.includes("queue:walkin:create");
          setCanWalkIn(allowed);
          setCanCancelBooking(res.permissions.includes("booking:cancel:any"));
          if (!allowed) setTab((prev) => (prev === "walkin" ? "checkin" : prev));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [userInfo?.id, userInfo?.roleId]);

  const persistRecent = useCallback((updater) => {
    setRecent((prev) => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      saveRecentStorage(next);
      return next;
    });
  }, []);

  const syncRecentFromDb = useCallback(async () => {
    const res = await queueApi.todayTickets();
    if (!res.ok) return;
    const all = (res.data && res.data.tickets) || [];
    const byId = {};
    all.forEach((t) => { byId[t.id] = t; });
    setTicketsById(byId);
    const list = all.slice(0, 10).map((t) => ({
      id: t.id,
      displayNo: t.displayNo,
      name: t.patientName,
      roomName: t.room && t.room.name,
      at: t.checkInAt || new Date().toISOString(),
      payload: { ticket: t, title: txt.viewTicketTitle(t.displayNo) },
    }));
    persistRecent(list);
  }, [persistRecent, txt]);

  useEffect(() => { syncRecentFromDb(); }, [syncRecentFromDb, refreshKey]);
  useStaffRefresh(syncRecentFromDb);

  const handleIssued = (issued) => {
    setResult(issued);
    if (issued && issued.ticket) {
      const t = issued.ticket;
      setTicketsById((prev) => ({ ...prev, [t.id]: t }));
      persistRecent((prev) => [
        {
          id: t.id,
          displayNo: t.displayNo,
          name: t.patientName,
          roomName: t.room && t.room.name,
          at: t.checkInAt || new Date().toISOString(),
          payload: issued,
        },
        ...prev.filter((item) => item.id !== t.id),
      ].slice(0, 12));
      setRefreshKey((k) => k + 1);
    }
  };

  const handleTicketUpdated = (updated) => {
    setResult(updated);
    if (updated && updated.ticket) {
      const t = updated.ticket;
      setTicketsById((prev) => ({ ...prev, [t.id]: t }));
      persistRecent((prev) =>
        prev.map((item) => (item.id === t.id ? { ...item, payload: updated } : item))
      );
      setRefreshKey((k) => k + 1);
    }
  };

  const handleViewBookingTicket = (booking) => {
    const tk = booking.ticket;
    if (!tk) return;
    const full = ticketsById[tk.id] || {
      id: tk.id,
      displayNo: tk.displayNo,
      status: tk.status,
      priority: "NORMAL",
      room: { name: tk.roomName || "" },
      doctor: { name: booking.doctorName || "" },
      patientName: booking.patientName,
      postponedCount: tk.postponedCount || 0,
    };
    setResult({ ticket: full, title: txt.viewTicketTitle(full.displayNo) });
  };

  return (
    <div className="rc-shell">
      <div className="rc-page">
        <LongWaitAlert canReassign />
        <div className="rc-hero">
          <div className="rc-hero-left">
            <div className="rc-hero-icon"><Hospital size={23} strokeWidth={2} /></div>
            <div>
              <h2>{canWalkIn ? txt.heroTitle : txt.heroTitleCheckinOnly}</h2>
              <p>{canWalkIn ? txt.heroSub : txt.heroSubCheckinOnly}</p>
            </div>
          </div>

          <div className="rc-tabs" role="tablist">
            <button
              type="button"
              className={tab === "checkin" ? "on" : ""}
              onClick={() => setTab("checkin")}
            >
              <QrCode size={15} strokeWidth={2} /> {txt.tabCheckin}
            </button>
            {canWalkIn && (
              <button
                type="button"
                className={tab === "walkin" ? "on" : ""}
                onClick={() => setTab("walkin")}
              >
                <UserPlus size={15} strokeWidth={2} /> {txt.tabWalkin}
              </button>
            )}
            <button
              type="button"
              className={tab === "rooms" ? "on" : ""}
              onClick={() => setTab("rooms")}
            >
              <Monitor size={15} strokeWidth={2} /> {txt.tabRooms}
            </button>
          </div>
        </div>

        <div className={`rc-layout${tab === "rooms" ? " is-full" : ""}`}>
          <div className="rc-main">
            {tab === "checkin" && (
              <CheckInPanel
                onIssued={handleIssued}
                onViewBookingTicket={handleViewBookingTicket}
                canCancelBooking={canCancelBooking}
                refreshKey={refreshKey}
                txt={txt}
                lang={lang}
              />
            )}
            {canWalkIn && tab === "walkin" && (
              <WalkInPanel
                onIssued={handleIssued}
                onSelectTicket={setResult}
                onTicketUpdated={handleTicketUpdated}
                refreshKey={refreshKey}
                txt={txt}
                lang={lang}
              />
            )}
            {tab === "rooms" && <RoomStatusPanel txt={txt} />}
          </div>

          {tab !== "rooms" && (
            <aside className="rc-side">
              {result
                ? <TicketResult result={result} onClear={() => setResult(null)} onTicketUpdated={handleTicketUpdated} txt={txt} lang={lang} />
                : <TicketPlaceholder tab={tab} txt={txt} />}
              <RecentList items={recent} onSelect={(item) => setResult(item.payload)} txt={txt} />
            </aside>
          )}
        </div>
      </div>
    </div>
  );
}
