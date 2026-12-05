import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText } from "./queueUtils";
import "./FeedbackSummary.scss";

const today = () => moment().format("YYYY-MM-DD");
const f = (v) => (v === null || v === undefined ? "—" : v);
const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);
/** Sao: đỏ cho 1–2, cam 3, xanh 4–5 (kèm số nên không phụ thuộc màu). */
const scoreColor = (s) => (s >= 4 ? "#16a34a" : s >= 3 ? "#f59e0b" : "#dc2626");

function Distribution({ distribution }) {
  const max = Math.max(1, ...distribution.map((d) => d.count));
  const total = distribution.reduce((a, d) => a + d.count, 0);
  return (
    <div className="fs-dist">
      {[...distribution].reverse().map((d) => (
        <div className="fs-dist-row" key={d.score}>
          <span className="fs-dist-label">{d.score} ★</span>
          <div className="fs-dist-track"><div style={{ width: `${(d.count / max) * 100}%`, background: scoreColor(d.score) }} /></div>
          <span className="fs-dist-n">{d.count} <small>({total ? Math.round((d.count / total) * 100) : 0}%)</small></span>
        </div>
      ))}
    </div>
  );
}

function Trend({ byDay }) {
  const W = 560, H = 160, L = 30, R = 10, T = 10, B = 24;
  if (byDay.length < 2) return <div className="co-empty">Cần dữ liệu từ ít nhất 2 ngày để vẽ xu hướng.</div>;
  const x = (i) => L + (i * (W - L - R)) / (byDay.length - 1);
  const y = (v) => T + (1 - (v - 1) / 4) * (H - T - B); // trục 1–5
  const pts = byDay.map((d, i) => (d.avgRating === null ? null : [x(i), y(d.avgRating)]));
  const path = pts.filter(Boolean).map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
  return (
    <svg className="fs-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Điểm hài lòng trung bình theo ngày">
      {[1, 3, 5].map((t) => (
        <g key={t}><line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e2e8f0" /><text x={L - 6} y={y(t) + 4} textAnchor="end" className="fs-axis">{t}</text></g>
      ))}
      {byDay.map((d, i) => (i % Math.ceil(byDay.length / 8) === 0 || i === byDay.length - 1) && (
        <text key={d.date} x={x(i)} y={H - 6} textAnchor="middle" className="fs-axis">{moment(d.date).format("DD/MM")}</text>
      ))}
      <path d={path} fill="none" stroke="#2563eb" strokeWidth="2.5" />
      {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r="3.5" fill="#2563eb"><title>{`${moment(byDay[i].date).format("DD/MM")}: ${byDay[i].avgRating}/5 (${byDay[i].n} đánh giá)`}</title></circle>)}
    </svg>
  );
}

/** Tab "Đánh giá": tổng hợp đánh giá sau khám cho quản trị / điều phối. */
export default function FeedbackSummary() {
  const [from, setFrom] = useState(moment().subtract(29, "days").format("YYYY-MM-DD"));
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await queueApi.feedbackSummary({ from, to });
    setLoading(false);
    if (res.ok) { setData(res.data); setError(""); } else { setData(null); setError(errorText(res)); }
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  return (
    <div className="fs-page">
      <div className="co-bar">
        <label>Từ <input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Đến <input type="date" className="form-control" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <small>Tối đa 92 ngày</small>
        {loading && <small>đang tải…</small>}
      </div>
      {error && <div className="co-error">{error}</div>}

      {data && data.n === 0 && (
        <div className="co-empty">Chưa có đánh giá nào trong khoảng này. Bệnh nhân đánh giá tại trang "Vé khám của tôi" sau khi khám xong{data.eligible ? ` (có ${data.eligible} lượt khám đủ điều kiện)` : ""}.</div>
      )}

      {data && data.n > 0 && (
        <>
          {data.simulated > 0 && (
            <div className="fs-warn fs-sim" role="alert">
              <b>Dữ liệu mô phỏng:</b> {data.simulated}/{data.n} đánh giá (góp ý bắt đầu bằng “[mô phỏng]”) do script <code>seed-sim-metrics</code> sinh ra để demo — không phải ý kiến thật của bệnh nhân.
            </div>
          )}
          {data.n < 30 && <div className="fs-warn">Mới có {data.n} đánh giá — quá ít để kết luận. Số liệu chỉ mang tính tham khảo.</div>}
          <div className="co-tiles big">
            <div><b>{data.n}</b><span>đánh giá</span></div>
            <div><b>{f(data.avgRating)}<small>/5</small></b><span>hài lòng chung</span></div>
            <div className="good"><b>{pct(data.satisfiedPct)}</b><span>hài lòng (4–5 sao)</span></div>
            <div className="bad"><b>{pct(data.unsatisfiedPct)}</b><span>không hài lòng (1–2 sao)</span></div>
            <div><b>{f(data.avgWaitRating)}<small>/5</small></b><span>thời gian chờ</span></div>
            <div><b>{f(data.avgDoctorRating)}<small>/5</small></b><span>bác sĩ</span></div>
            <div><b>{pct(data.responseRatePct)}</b><span>tỉ lệ phản hồi ({data.n}/{data.eligible})</span></div>
          </div>

          <div className="fs-cols">
            <div><h5>Phân bố số sao</h5><Distribution distribution={data.distribution} /></div>
            <div><h5>Điểm hài lòng trung bình theo ngày</h5><Trend byDay={data.byDay} /></div>
          </div>

          <h5>Chờ lâu có chấm thấp hơn không?</h5>
          <p className="co-note">So điểm với thời gian chờ thực tế (từ lúc vào hàng đến lúc bắt đầu khám). Nếu điểm giảm rõ ở nhóm chờ lâu thì cải thiện hàng đợi sẽ tăng mức hài lòng.</p>
          <table className="co-table">
            <thead><tr><th>Nhóm thời gian chờ</th><th>Số đánh giá</th><th>Hài lòng chung</th><th>Điểm thời gian chờ</th></tr></thead>
            <tbody>
              {data.byWait.map((b) => (
                <tr key={b.key}><td>{b.label}</td><td>{b.n}</td><td><b>{f(b.avgRating)}</b></td><td>{f(b.avgWaitRating)}</td></tr>
              ))}
            </tbody>
          </table>

          <h5>Theo bác sĩ</h5>
          <table className="co-table">
            <thead><tr><th>Bác sĩ</th><th>Số đánh giá</th><th>Hài lòng chung</th><th>Điểm bác sĩ</th><th>Điểm thời gian chờ</th></tr></thead>
            <tbody>
              {data.byDoctor.map((d) => (
                <tr key={d.doctorId} className={d.reliable ? "" : "fs-dim"}>
                  <td>{d.name || `BS #${d.doctorId}`}{!d.reliable && <small> · ít mẫu</small>}</td>
                  <td>{d.n}</td><td><b>{f(d.avgRating)}</b></td><td>{f(d.avgDoctorRating)}</td><td>{f(d.avgWaitRating)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h5>Góp ý mới nhất</h5>
          {data.comments.length === 0 ? <div className="co-empty">Chưa có góp ý bằng lời.</div> : (
            <ul className="fs-comments">
              {data.comments.map((c) => (
                <li key={c.id}>
                  <span className="fs-stars" style={{ color: scoreColor(c.rating) }} aria-label={`${c.rating} sao`}>{"★".repeat(c.rating)}{"☆".repeat(5 - c.rating)}</span>
                  <small> {moment(c.date).format("DD/MM")}{c.doctorName ? ` · BS ${c.doctorName}` : ""}</small>
                  <div>{c.comment}</div>
                </li>
              ))}
            </ul>
          )}
          <p className="co-note">{data.note}</p>
        </>
      )}
    </div>
  );
}
