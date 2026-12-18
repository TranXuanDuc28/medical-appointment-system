import React, { useCallback, useEffect, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Activity, RefreshCw } from "lucide-react";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText, minutesText } from "./queueUtils";
import EtaAccuracy from "./EtaAccuracy";
import FeedbackSummary from "./FeedbackSummary";
import "./Coordinator.scss";

const POLL_MS = 15000;
const LEVEL = {
  GREEN: { text: "Thông thoáng", cls: "green" },
  YELLOW: { text: "Hơi đông", cls: "yellow" },
  RED: { text: "Quá tải", cls: "red" },
  IDLE: { text: "Trống / chưa có bác sĩ", cls: "idle" },
};
const today = () => moment().format("YYYY-MM-DD");
const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);
const num = (v) => (v === null || v === undefined ? "—" : v);

/* ------------------------------ chuyển vé giữa phòng ------------------------------ */
function TransferPanel({ room, rooms, onClose, onDone }) {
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
    if (!ticketId) { toast.warn("Chọn vé cần chuyển"); return; }
    if (reason.trim().length < 3) { toast.warn("Cần nêu lý do chuyển phòng"); return; }
    setBusy(true);
    const res = await queueApi.transfer(Number(ticketId), { ...(toDoctorId ? { toDoctorId: Number(toDoctorId) } : {}), reason: reason.trim() });
    setBusy(false);
    if (res.ok) {
      const t = res.data;
      toast.success(`Đã chuyển sang ${t.room && t.room.name}, số mới ${t.displayNo}`);
      onDone();
    } else {
      toast.error(res.reason === "NO_BETTER_ROOM" ? "Không có phòng nào chờ ngắn hơn phòng hiện tại." :
        res.reason === "TARGET_UNAVAILABLE" ? "Bác sĩ đích không trực hoặc khác chuyên khoa." : errorText(res));
    }
  };

  return (
    <div className="co-transfer">
      <div className="co-transfer-head"><b>Chuyển vé khỏi {room.name}</b><button className="co-link" onClick={onClose}>Đóng</button></div>
      <p className="co-note">Chỉ chuyển được bệnh nhân <b>vãng lai đang chờ</b>. Người đã đặt lịch theo bác sĩ không được chuyển (hệ thống sẽ từ chối). Vé giữ nguyên lượt chờ, chỉ đổi phòng và nhận số mới.</p>
      {tickets === null && <div>Đang tải…</div>}
      {tickets && tickets.length === 0 && <div className="co-empty">Phòng này không có người đang chờ.</div>}
      {tickets && tickets.length > 0 && (
        <>
          <label>Vé cần chuyển (5 người kế tiếp)
            <select className="form-control" value={ticketId} onChange={(e) => setTicketId(e.target.value)}>
              <option value="">— chọn —</option>
              {tickets.map((t) => <option key={t.ticketId} value={t.ticketId}>{t.displayNo}</option>)}
            </select>
          </label>
          <label>Phòng / bác sĩ đích
            <select className="form-control" value={toDoctorId} onChange={(e) => setToDoctorId(e.target.value)}>
              <option value="">Tự chọn phòng chờ ngắn nhất (chỉ chuyển nếu ngắn hơn)</option>
              {targets.map((d) => <option key={d.doctorId} value={d.doctorId}>{d.room} – BS {d.name} ({d.waiting} người, ~{minutesText(d.waitMin)})</option>)}
            </select>
          </label>
          <label>Lý do (bắt buộc, lưu vào nhật ký)
            <input className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Ví dụ: phòng 1 quá tải" />
          </label>
          <button className="co-btn" disabled={busy} onClick={submit}>{busy ? "Đang chuyển…" : "Chuyển vé"}</button>
        </>
      )}
    </div>
  );
}

/* ------------------------------ bản đồ nhiệt ------------------------------ */
function HeatmapTab({ canTransfer }) {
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

  return (
    <div>
      <div className="co-bar">
        <label>Ngày <input type="date" className="form-control" value={date} max={today()} onChange={(e) => { setDate(e.target.value || today()); setSelected(null); }} /></label>
        <button className="co-link" onClick={load}><RefreshCw size={14} /><span>Làm mới</span></button>
        {data && <span className={`co-live ${data.live ? "on" : ""}`}>{data.live ? "Trực tiếp (15 giây/lần)" : "Số liệu đã qua – không có màu tải"}</span>}
      </div>
      {error && <div className="co-error">{error}</div>}

      {data && data.live && (
        <div className="co-summary">
          {["RED", "YELLOW", "GREEN", "IDLE"].map((k) => (
            <div key={k} className={`co-chip ${LEVEL[k].cls}`}><b>{data.summary[k]}</b> {LEVEL[k].text}</div>
          ))}
          {th && <small>Chờ dự kiến của người mới: xanh &lt; {th.yellow}', vàng {th.yellow}–{th.red}', đỏ ≥ {th.red}'</small>}
        </div>
      )}

      {data && rooms.length === 0 && <div className="co-empty">Chưa có phòng khám nào đang hoạt động.</div>}

      <div className="co-grid">
        {rooms.map((r) => {
          const lv = r.level ? LEVEL[r.level] : { text: "", cls: "past" };
          return (
            <button key={r.roomId} className={`co-room ${lv.cls} ${selected === r.roomId ? "sel" : ""}`} onClick={() => { setSelected(r.roomId); setTransfer(false); }}>
              <div className="co-room-name">{r.name}{r.floor !== null && r.floor !== undefined && r.floor !== "" ? <small> · tầng {r.floor}</small> : null}</div>
              {data.live ? (
                <>
                  <div className="co-room-wait">{r.waitMin === null ? "—" : minutesText(r.waitMin)}</div>
                  <div className="co-room-lv">{lv.text}{r.waitBasis === "estimate" ? " (ước tính thô)" : ""}</div>
                </>
              ) : <div className="co-room-wait">{r.done} ca khám</div>}
              <div className="co-room-meta">{r.waiting} chờ · {r.inService} đang khám · {r.done} xong</div>
            </button>
          );
        })}
      </div>

      {sel && (
        <div className="co-detail">
          <h4>{sel.name}</h4>
          <div className="co-tiles">
            <div><b>{sel.total}</b><span>tổng vé</span></div>
            <div><b>{sel.walkIn}</b><span>vãng lai</span></div>
            <div><b>{sel.emergency}</b><span>khẩn cấp</span></div>
            <div><b>{sel.noShow}</b><span>vắng mặt</span></div>
            <div><b>{num(sel.avgWaitMin)}</b><span>phút chờ TB</span></div>
            <div><b>{num(sel.avgExamMin)}</b><span>phút khám TB</span></div>
          </div>
          <h5>Bác sĩ đang trực</h5>
          {sel.doctors.length === 0 ? <div className="co-empty">Không có bác sĩ nào đang trực trong ca này.</div> : (
            <ul className="co-docs">{sel.doctors.map((d) => <li key={d.doctorId}>BS {d.name}: {d.waiting} người chờ, người mới chờ ~{minutesText(d.waitMin)}</li>)}</ul>
          )}
          {canTransfer && data.live && !transfer && <button className="co-btn" onClick={() => setTransfer(true)}>Chuyển bệnh nhân sang phòng khác…</button>}
          {canTransfer && data.live && transfer && <TransferPanel room={sel} rooms={rooms} onClose={() => setTransfer(false)} onDone={() => { setTransfer(false); load(); }} />}
          {!canTransfer && <div className="co-note">Chuyển vé giữa phòng do điều phối viên thực hiện.</div>}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ thống kê ------------------------------ */
function StatsTab() {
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
        <label>Từ <input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Đến <input type="date" className="form-control" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <small>Tối đa 92 ngày</small>
        {loading && <small>đang tải…</small>}
      </div>
      {error && <div className="co-error">{error}</div>}
      {tot && (
        <>
          <div className="co-tiles big">
            <div><b>{tot.total}</b><span>tổng vé</span></div>
            <div><b>{tot.done}</b><span>đã khám</span></div>
            <div><b>{pct(tot.noShowRate)}</b><span>tỉ lệ vắng mặt ({tot.noShow})</span></div>
            <div><b>{num(tot.avgWaitMin)}</b><span>phút chờ TB</span></div>
            <div><b>{num(tot.avgExamMin)}</b><span>phút khám TB</span></div>
            <div><b>{tot.booked} / {tot.walkIn}</b><span>đặt lịch / vãng lai</span></div>
            <div><b>{tot.emergency}</b><span>khẩn cấp</span></div>
            <div><b>{tot.elderly}</b><span>ưu tiên tuổi</span></div>
          </div>

          <h5>Theo ngày</h5>
          {data.byDay.length === 0 ? <div className="co-empty">Không có dữ liệu trong khoảng này.</div> : (
            <table className="co-table">
              <thead><tr><th>Ngày</th><th>Số vé</th><th /><th>Vắng mặt</th><th>Chờ TB</th><th>Khám TB</th></tr></thead>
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

          <h5>Theo bác sĩ</h5>
          {data.byDoctor.length === 0 ? <div className="co-empty">Không có dữ liệu.</div> : (
            <table className="co-table">
              <thead><tr><th>Bác sĩ</th><th>Số vé</th><th>Đã khám</th><th>Vắng mặt</th><th>Chờ TB</th><th>Khám TB</th></tr></thead>
              <tbody>
                {data.byDoctor.map((d) => (
                  <tr key={d.doctorId}>
                    <td>{d.name || `BS #${d.doctorId}`}</td><td>{d.total}</td><td>{d.done}</td>
                    <td>{pct(d.noShowRate)}</td><td>{num(d.avgWaitMin)}'</td><td>{num(d.avgExamMin)}'</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="co-note">Tỉ lệ vắng mặt = vắng / (đã khám + vắng); chỉ tính các ca đã có kết cục. Thời gian chờ tính từ lúc vào hàng đến lúc bắt đầu khám.</p>
        </>
      )}
    </div>
  );
}

/** Điều phối / quản trị hàng đợi: /coordinator (R7 điều phối viên, R1 quản trị viên – R1 chỉ xem) */
export default function Coordinator() {
  const userInfo = useSelector((s) => s.user.userInfo);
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
            <h2>Điều phối &amp; Thống kê vận hành</h2>
            <p>
              Theo dõi tải phòng khám theo thời gian thực, thống kê lượt khám,
              độ chính xác ETA và đánh giá bệnh nhân.
            </p>
          </div>
        </div>
        <div className="co-tabs">
          <button className={tab === "heatmap" ? "on" : ""} onClick={() => setTab("heatmap")}>Bản đồ nhiệt phòng khám</button>
          <button className={tab === "stats" ? "on" : ""} onClick={() => setTab("stats")}>Thống kê</button>
          <button className={tab === "eta" ? "on" : ""} onClick={() => setTab("eta")}>Độ chính xác ETA</button>
          <button className={tab === "feedback" ? "on" : ""} onClick={() => setTab("feedback")}>Đánh giá</button>
        </div>
      </div>
      <div className="co-panel">
        {tab === "heatmap" ? <HeatmapTab canTransfer={canTransfer} /> : tab === "stats" ? <StatsTab /> : tab === "eta" ? <EtaAccuracy /> : <FeedbackSummary />}
      </div>
    </div>
  );
}
