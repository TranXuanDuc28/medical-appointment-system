import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Activity, RefreshCw } from "lucide-react";
import moment from "moment";
import LongWaitAlert from "./LongWaitAlert";
import QueueLog from "./QueueLog";
import queueApi from "../../services/queueServices";
import { errorText, minutesText } from "./queueUtils";
import EtaAccuracy from "./EtaAccuracy";
import FeedbackSummary from "./FeedbackSummary";
import "./Coordinator.scss";

const POLL_MS = 15000;
const CO_TEXT = {
  vi: {
    levels: {
      GREEN: { text: "Thông thoáng", cls: "green" },
      YELLOW: { text: "Hơi đông", cls: "yellow" },
      RED: { text: "Quá tải", cls: "red" },
      IDLE: { text: "Trống / chưa có bác sĩ", cls: "idle" },
    },
    title: "Điều phối & Thống kê vận hành",
    subtitle: "Theo dõi tải phòng khám theo thời gian thực, thống kê lượt khám, độ chính xác ETA và đánh giá bệnh nhân.",
    tabHeatmap: "Bản đồ nhiệt phòng khám",
    tabStats: "Thống kê",
    tabEta: "Độ chính xác ETA",
    tabFeedback: "Đánh giá",
    tabLog: "Nhật ký hàng đợi",
    date: "Ngày",
    refresh: "Làm mới",
    liveEvery15: "Trực tiếp (15 giây/lần)",
    pastNoColor: "Số liệu đã qua – không có màu tải",
    thresholdLegend: (y, r) => `Chờ dự kiến của người mới: xanh < ${y}', vàng ${y}–${r}', đỏ ≥ ${r}'`,
    noActiveRooms: "Chưa có phòng khám nào đang hoạt động.",
    floorPrefix: (f) => ` · tầng ${f}`,
    roughEst: " (ước tính thô)",
    doneVisits: (n) => `${n} ca khám`,
    roomMeta: (w, s, d) => `${w} chờ · ${s} đang khám · ${d} xong`,
    tileTotal: "tổng vé",
    tileWalkin: "vãng lai",
    tileEmergency: "khẩn cấp",
    tileNoShow: "vắng mặt",
    tileAvgWait: "phút chờ TB",
    tileAvgExam: "phút khám TB",
    onDutyDoctors: "Bác sĩ đang trực",
    noDoctors: "Không có bác sĩ nào đang trực trong ca này.",
    docLine: (name, w, eta) => `BS ${name}: ${w} người chờ, người mới chờ ~${eta}`,
    transferBtn: "Chuyển bệnh nhân sang phòng khác…",
    transferOnlyCoord: "Chuyển vé giữa phòng do điều phối viên thực hiện.",
    transferFrom: (name) => `Chuyển vé khỏi ${name}`,
    close: "Đóng",
    transferNotePre: "Chỉ chuyển được bệnh nhân ",
    transferNoteBold: "vãng lai đang chờ",
    transferNotePost: ". Người đã đặt lịch theo bác sĩ không được chuyển (hệ thống sẽ từ chối). Vé giữ nguyên lượt chờ, chỉ đổi phòng và nhận số mới.",
    loading: "Đang tải…",
    noWaitingInRoom: "Phòng này không có người đang chờ.",
    ticketLabel: "Vé cần chuyển (5 người kế tiếp)",
    choose: "— chọn —",
    targetLabel: "Phòng / bác sĩ đích",
    autoTarget: "Tự chọn phòng chờ ngắn nhất (chỉ chuyển nếu ngắn hơn)",
    targetOpt: (room, name, w, eta) => `${room} – BS ${name} (${w} người, ~${eta})`,
    reasonLabel: "Lý do (bắt buộc, lưu vào nhật ký)",
    reasonPh: "Ví dụ: phòng 1 quá tải",
    transferring: "Đang chuyển…",
    submitTransfer: "Chuyển vé",
    warnTicket: "Chọn vé cần chuyển",
    warnReason: "Cần nêu lý do chuyển phòng",
    transferOk: (room, no) => `Đã chuyển sang ${room}, số mới ${no}`,
    errNoBetter: "Không có phòng nào chờ ngắn hơn phòng hiện tại.",
    errUnavailable: "Bác sĩ đích không trực hoặc khác chuyên khoa.",
    from: "Từ",
    to: "Đến",
    max92: "Tối đa 92 ngày",
    statDone: "đã khám",
    statNoShowRate: (n) => `tỉ lệ vắng mặt (${n})`,
    statBookedWalkin: "đặt lịch / vãng lai",
    statAgePriority: "ưu tiên tuổi",
    byDay: "Theo ngày",
    byDoctor: "Theo bác sĩ",
    noDataRange: "Không có dữ liệu trong khoảng này.",
    noData: "Không có dữ liệu.",
    colDate: "Ngày",
    colTickets: "Số vé",
    colNoShow: "Vắng mặt",
    colAvgWait: "Chờ TB",
    colAvgExam: "Khám TB",
    colDoctor: "Bác sĩ",
    colDone: "Đã khám",
    statsNote: "Tỉ lệ vắng mặt = vắng / (đã khám + vắng); chỉ tính các ca đã có kết cục. Thời gian chờ tính từ lúc vào hàng đến lúc bắt đầu khám.",
  },
  en: {
    levels: {
      GREEN: { text: "Clear", cls: "green" },
      YELLOW: { text: "Moderate", cls: "yellow" },
      RED: { text: "Overloaded", cls: "red" },
      IDLE: { text: "Idle / No doctor", cls: "idle" },
    },
    title: "Operations Coordinator & Analytics",
    subtitle: "Monitor clinic room load in real time, visit statistics, AI ETA accuracy, and patient feedback.",
    tabHeatmap: "Room Load Heatmap",
    tabStats: "Statistics",
    tabEta: "ETA Accuracy",
    tabFeedback: "Feedback",
    tabLog: "Queue log",
    date: "Date",
    refresh: "Refresh",
    liveEvery15: "Live (every 15s)",
    pastNoColor: "Historical data – load colors disabled",
    thresholdLegend: (y, r) => `Estimated wait for new patient: green < ${y}m, yellow ${y}–${r}m, red ≥ ${r}m`,
    noActiveRooms: "No active clinic rooms available.",
    floorPrefix: (f) => ` · Floor ${f}`,
    roughEst: " (rough est.)",
    doneVisits: (n) => `${n} visits`,
    roomMeta: (w, s, d) => `${w} waiting · ${s} in exam · ${d} done`,
    tileTotal: "total tickets",
    tileWalkin: "walk-in",
    tileEmergency: "emergency",
    tileNoShow: "no-show",
    tileAvgWait: "avg wait (min)",
    tileAvgExam: "avg exam (min)",
    onDutyDoctors: "Doctors on Duty",
    noDoctors: "No doctors currently on duty in this shift.",
    docLine: (name, w, eta) => `Dr. ${name}: ${w} waiting, new patient est. ~${eta}`,
    transferBtn: "Transfer patient to another room…",
    transferOnlyCoord: "Inter-room ticket transfers are restricted to coordinators.",
    transferFrom: (name) => `Transfer ticket from ${name}`,
    close: "Close",
    transferNotePre: "Only ",
    transferNoteBold: "waiting walk-in patients",
    transferNotePost: " can be transferred. Booked appointments with a specific doctor cannot be moved. The ticket keeps its original priority and receives a new room number.",
    loading: "Loading…",
    noWaitingInRoom: "No patients waiting in this room.",
    ticketLabel: "Ticket to transfer (next 5 in queue)",
    choose: "— select —",
    targetLabel: "Destination room / doctor",
    autoTarget: "Auto-select shortest-wait room (only if shorter)",
    targetOpt: (room, name, w, eta) => `${room} – Dr. ${name} (${w} waiting, ~${eta})`,
    reasonLabel: "Reason (required, recorded in audit log)",
    reasonPh: "E.g., Room 1 overloaded",
    transferring: "Transferring…",
    submitTransfer: "Transfer Ticket",
    warnTicket: "Please select a ticket to transfer",
    warnReason: "Please enter a transfer reason",
    transferOk: (room, no) => `Transferred to ${room}, new ticket ${no}`,
    errNoBetter: "No other room has a shorter estimated wait time.",
    errUnavailable: "Target doctor is off duty or in a different specialty.",
    from: "From",
    to: "To",
    max92: "Max 92 days",
    statDone: "completed",
    statNoShowRate: (n) => `no-show rate (${n})`,
    statBookedWalkin: "booked / walk-in",
    statAgePriority: "age priority",
    byDay: "By Day",
    byDoctor: "By Doctor",
    noDataRange: "No data in this date range.",
    noData: "No data available.",
    colDate: "Date",
    colTickets: "Tickets",
    colNoShow: "No-show",
    colAvgWait: "Avg Wait",
    colAvgExam: "Avg Exam",
    colDoctor: "Doctor",
    colDone: "Completed",
    statsNote: "No-show rate = no-shows / (completed + no-shows) for finalized visits. Waiting time is measured from queue entry to exam start.",
  },
};
const fmtWaitCo = (min, lang) => (lang === "en" ? (min === null || min === undefined ? "—" : `${Math.round(min)} min`) : minutesText(min));
const today = () => moment().format("YYYY-MM-DD");
const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);
const num = (v) => (v === null || v === undefined ? "—" : v);

/* ------------------------------ chuyển vé giữa phòng ------------------------------ */
function TransferPanel({ room, rooms, onClose, onDone, lang, txt }) {
  const [tickets, setTickets] = useState(null);
  const [ticketId, setTicketId] = useState("");
  const [toDoctorId, setToDoctorId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    queueApi.roomDisplay(room.roomId).then((r) => {
      if (r.ok) setTickets(r.data.next || []); else { setTickets([]); toast.error(errorText(r)); }
    });
  }, [room.roomId]);

  // Bác sĩ đang trực ở các phòng KHÁC (cùng chuyên khoa nếu phòng có chuyên khoa)
  const targets = [];
  rooms.filter((r) => r.roomId !== room.roomId && (!room.specialtyId || r.specialtyId === room.specialtyId))
    .forEach((r) => r.doctors.forEach((d) => targets.push({ ...d, room: r.name })));

  const submit = async () => {
    if (!ticketId) { toast.warn(txt.warnTicket); return; }
    if (reason.trim().length < 3) { toast.warn(txt.warnReason); return; }
    setBusy(true);
    const res = await queueApi.transfer(Number(ticketId), { ...(toDoctorId ? { toDoctorId: Number(toDoctorId) } : {}), reason: reason.trim() });
    setBusy(false);
    if (res.ok) {
      const t = res.data;
      toast.success(txt.transferOk(t.room && t.room.name, t.displayNo));
      onDone();
    } else {
      toast.error(res.reason === "NO_BETTER_ROOM" ? txt.errNoBetter :
        res.reason === "TARGET_UNAVAILABLE" ? txt.errUnavailable : errorText(res));
    }
  };

  return (
    <div className="co-transfer">
      <div className="co-transfer-head"><b>{txt.transferFrom(room.name)}</b><button className="co-link" onClick={onClose}>{txt.close}</button></div>
      <p className="co-note">{txt.transferNotePre}<b>{txt.transferNoteBold}</b>{txt.transferNotePost}</p>
      {tickets === null && <div>{txt.loading}</div>}
      {tickets && tickets.length === 0 && <div className="co-empty">{txt.noWaitingInRoom}</div>}
      {tickets && tickets.length > 0 && (
        <>
          <label>{txt.ticketLabel}
            <select className="form-control" value={ticketId} onChange={(e) => setTicketId(e.target.value)}>
              <option value="">{txt.choose}</option>
              {tickets.map((t) => <option key={t.ticketId} value={t.ticketId}>{t.displayNo}</option>)}
            </select>
          </label>
          <label>{txt.targetLabel}
            <select className="form-control" value={toDoctorId} onChange={(e) => setToDoctorId(e.target.value)}>
              <option value="">{txt.autoTarget}</option>
              {targets.map((d) => <option key={d.doctorId} value={d.doctorId}>{txt.targetOpt(d.room, d.name, d.waiting, fmtWaitCo(d.waitMin, lang))}</option>)}
            </select>
          </label>
          <label>{txt.reasonLabel}
            <input className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder={txt.reasonPh} />
          </label>
          <button className="co-btn" disabled={busy} onClick={submit}>{busy ? txt.transferring : txt.submitTransfer}</button>
        </>
      )}
    </div>
  );
}

/* ------------------------------ bản đồ nhiệt ------------------------------ */
function HeatmapTab({ canTransfer, lang, txt }) {
  const [date, setDate] = useState(today());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState(null);
  const [transfer, setTransfer] = useState(false);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    const res = await queueApi.heatmap({ date });
    loadingRef.current = false;
    if (res.ok) { setData(res.data); setError(""); } else setError(errorText(res));
  }, [date]);

  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => {
    if (date !== today()) return undefined; // chỉ hôm nay mới trực tiếp
    const t = setInterval(load, POLL_MS);
    return () => clearInterval(t);
  }, [load, date]);

  const rooms = data ? data.rooms : [];
  const sel = rooms.find((r) => r.roomId === selected) || null;
  const th = data && data.thresholds;
  const LEVEL = txt.levels;

  return (
    <div>
      <div className="co-bar">
        <label>{txt.date} <input type="date" className="form-control" value={date} max={today()} onChange={(e) => { setDate(e.target.value || today()); setSelected(null); }} /></label>
        <button className="co-link" onClick={load}><RefreshCw size={14} /><span>{txt.refresh}</span></button>
        {data && <span className={`co-live ${data.live ? "on" : ""}`}>{data.live ? txt.liveEvery15 : txt.pastNoColor}</span>}
      </div>
      {error && <div className="co-error">{error}</div>}

      {data && data.live && (
        <div className="co-summary">
          {["RED", "YELLOW", "GREEN", "IDLE"].map((k) => (
            <div key={k} className={`co-chip ${LEVEL[k].cls}`}><b>{data.summary[k]}</b> {LEVEL[k].text}</div>
          ))}
          {th && <small>{txt.thresholdLegend(th.yellow, th.red)}</small>}
        </div>
      )}

      {data && rooms.length === 0 && <div className="co-empty">{txt.noActiveRooms}</div>}

      <div className="co-grid">
        {rooms.map((r) => {
          const lv = r.level ? LEVEL[r.level] : { text: "", cls: "past" };
          return (
            <button key={r.roomId} className={`co-room ${lv.cls} ${selected === r.roomId ? "sel" : ""}`} onClick={() => { setSelected(r.roomId); setTransfer(false); }}>
              <div className="co-room-name">{r.name}{r.floor !== null && r.floor !== undefined && r.floor !== "" ? <small>{txt.floorPrefix(r.floor)}</small> : null}</div>
              {data.live ? (
                <>
                  <div className="co-room-wait">{r.waitMin === null ? "—" : fmtWaitCo(r.waitMin, lang)}</div>
                  <div className="co-room-lv">{lv.text}{r.waitBasis === "estimate" ? txt.roughEst : ""}</div>
                </>
              ) : <div className="co-room-wait">{txt.doneVisits(r.done)}</div>}
              <div className="co-room-meta">{txt.roomMeta(r.waiting, r.inService, r.done)}</div>
            </button>
          );
        })}
      </div>

      {sel && (
        <div className="co-detail">
          <h4>{sel.name}</h4>
          <div className="co-tiles">
            <div><b>{sel.total}</b><span>{txt.tileTotal}</span></div>
            <div><b>{sel.walkIn}</b><span>{txt.tileWalkin}</span></div>
            <div><b>{sel.emergency}</b><span>{txt.tileEmergency}</span></div>
            <div><b>{sel.noShow}</b><span>{txt.tileNoShow}</span></div>
            <div><b>{num(sel.avgWaitMin)}</b><span>{txt.tileAvgWait}</span></div>
            <div><b>{num(sel.avgExamMin)}</b><span>{txt.tileAvgExam}</span></div>
          </div>
          <h5>{txt.onDutyDoctors}</h5>
          {sel.doctors.length === 0 ? <div className="co-empty">{txt.noDoctors}</div> : (
            <ul className="co-docs">{sel.doctors.map((d) => <li key={d.doctorId}>{txt.docLine(d.name, d.waiting, fmtWaitCo(d.waitMin, lang))}</li>)}</ul>
          )}
          {canTransfer && data.live && !transfer && <button className="co-btn" onClick={() => setTransfer(true)}>{txt.transferBtn}</button>}
          {canTransfer && data.live && transfer && <TransferPanel room={sel} rooms={rooms} lang={lang} txt={txt} onClose={() => setTransfer(false)} onDone={() => { setTransfer(false); load(); }} />}
          {!canTransfer && <div className="co-note">{txt.transferOnlyCoord}</div>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ thống kê ------------------------------ */
function StatsTab({ txt }) {
  const [from, setFrom] = useState(moment().subtract(6, "days").format("YYYY-MM-DD"));
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await queueApi.stats({ from, to });
    setLoading(false);
    if (res.ok) { setData(res.data); setError(""); } else { setData(null); setError(errorText(res)); }
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  const tot = data && data.totals;
  const maxDay = data ? Math.max(1, ...data.byDay.map((d) => d.total)) : 1;

  return (
    <div>
      <div className="co-bar">
        <label>{txt.from} <input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>{txt.to} <input type="date" className="form-control" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <small>{txt.max92}</small>
        {loading && <small>{txt.loading}</small>}
      </div>
      {error && <div className="co-error">{error}</div>}
      {tot && (
        <>
          <div className="co-tiles big">
            <div><b>{tot.total}</b><span>{txt.tileTotal}</span></div>
            <div><b>{tot.done}</b><span>{txt.statDone}</span></div>
            <div><b>{pct(tot.noShowRate)}</b><span>{txt.statNoShowRate(tot.noShow)}</span></div>
            <div><b>{num(tot.avgWaitMin)}</b><span>{txt.tileAvgWait}</span></div>
            <div><b>{num(tot.avgExamMin)}</b><span>{txt.tileAvgExam}</span></div>
            <div><b>{tot.booked} / {tot.walkIn}</b><span>{txt.statBookedWalkin}</span></div>
            <div><b>{tot.emergency}</b><span>{txt.tileEmergency}</span></div>
            <div><b>{tot.elderly}</b><span>{txt.statAgePriority}</span></div>
          </div>

          <h5>{txt.byDay}</h5>
          {data.byDay.length === 0 ? <div className="co-empty">{txt.noDataRange}</div> : (
            <table className="co-table">
              <thead><tr><th>{txt.colDate}</th><th>{txt.colTickets}</th><th /><th>{txt.colNoShow}</th><th>{txt.colAvgWait}</th><th>{txt.colAvgExam}</th></tr></thead>
              <tbody>
                {data.byDay.map((d) => (
                  <tr key={d.date}>
                    <td>{moment(d.date).format("DD/MM")}</td>
                    <td>{d.total}</td>
                    <td className="co-barcell"><div className="co-bar-fill" style={{ width: `${(d.total / maxDay) * 100}%` }} /></td>
                    <td>{pct(d.noShowRate)}</td>
                    <td>{num(d.avgWaitMin)}'</td>
                    <td>{num(d.avgExamMin)}'</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          <h5>{txt.byDoctor}</h5>
          {data.byDoctor.length === 0 ? <div className="co-empty">{txt.noData}</div> : (
            <table className="co-table">
              <thead><tr><th>{txt.colDoctor}</th><th>{txt.colTickets}</th><th>{txt.colDone}</th><th>{txt.colNoShow}</th><th>{txt.colAvgWait}</th><th>{txt.colAvgExam}</th></tr></thead>
              <tbody>
                {data.byDoctor.map((d) => (
                  <tr key={d.doctorId}>
                    <td>{d.name || `Dr #${d.doctorId}`}</td><td>{d.total}</td><td>{d.done}</td>
                    <td>{pct(d.noShowRate)}</td><td>{num(d.avgWaitMin)}'</td><td>{num(d.avgExamMin)}'</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="co-note">{txt.statsNote}</p>
        </>
      )}
    </div>
  );
}

/** Điều phối / quản trị hàng đợi: /coordinator (R7 điều phối viên, R1 quản trị viên – R1 chỉ xem) */
export default function Coordinator() {
  const userInfo = useSelector((s) => s.user.userInfo);
  const language = useSelector((s) => (s.app && s.app.language) || "vi");
  const lang = language === "en" ? "en" : "vi";
  const txt = CO_TEXT[lang];
  const [tab, setTab] = useState("heatmap");
  const canTransfer = !!userInfo && userInfo.roleId === "R7";
  return (
    <div className="co-page">
      <div className="co-header-card">
        <div className="co-header-left">
          <div className="co-header-icon">
            <Activity size={22} />
          </div>
          <div>
            <h2>{txt.title}</h2>
            <p>{txt.subtitle}</p>
          </div>
        </div>
        <div className="co-tabs">
          <button className={tab === "heatmap" ? "on" : ""} onClick={() => setTab("heatmap")}>{txt.tabHeatmap}</button>
          <button className={tab === "stats" ? "on" : ""} onClick={() => setTab("stats")}>{txt.tabStats}</button>
          <button className={tab === "eta" ? "on" : ""} onClick={() => setTab("eta")}>{txt.tabEta}</button>
          <button className={tab === "feedback" ? "on" : ""} onClick={() => setTab("feedback")}>{txt.tabFeedback}</button>
          <button className={tab === "log" ? "on" : ""} onClick={() => setTab("log")}>{txt.tabLog}</button>
        </div>
      </div>
      <LongWaitAlert canTransfer={canTransfer} />
      <div className="co-panel">
        {tab === "heatmap" ? <HeatmapTab canTransfer={canTransfer} lang={lang} txt={txt} /> : tab === "stats" ? <StatsTab txt={txt} /> : tab === "eta" ? <EtaAccuracy /> : tab === "log" ? <QueueLog lang={lang} /> : <FeedbackSummary />}
      </div>
    </div>
  );
}
