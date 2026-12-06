import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText } from "./queueUtils";
import "./EtaAccuracy.scss";

const today = () => moment().format("YYYY-MM-DD");
const f1 = (v) => (v === null || v === undefined ? "—" : v);
const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);
const signed = (v) => (v === null || v === undefined ? "—" : `${v > 0 ? "+" : ""}${v}'`);

/** Màu cố định cho 3 cách ước tính (phân biệt được cả khi in đen trắng nhờ nét đứt/ký hiệu). */
const SERIES = [
  { key: "etaMae", label: "ETA hệ thống", color: "#2563eb", dash: "" },
  { key: "baselineMae", label: "TB lịch sử × số người", color: "#d97706", dash: "6 3" },
  { key: "const15Mae", label: "Cố định 15' × số người", color: "#64748b", dash: "2 3" },
];
const BASIS_LABEL = { ml: "Mô hình ML", history: "Trung bình lịch sử", default: "Mặc định 15'", unknown: "Không rõ" };
const AHEAD_LABEL = { "0": "Đứng đầu hàng", "1-2": "1–2 người trước", "3-5": "3–5 người trước", "6+": "≥ 6 người trước", unknown: "Không rõ" };

/** Thứ tự cột phân bố: báo ngắn hơn (đỏ) -> đúng (xanh) -> báo lâu hơn (cam) */
const bucketColor = (key) => (key === "-2..2" ? "#16a34a" : key.startsWith("-") || key === "lt-10" ? "#dc2626" : "#f59e0b");

/* ------------------------------ biểu đồ ------------------------------ */
function TrendChart({ byDay }) {
  const W = 640, H = 220, L = 38, R = 12, T = 12, B = 28;
  if (byDay.length < 2) return <div className="co-empty">Cần dữ liệu từ ít nhất 2 ngày để vẽ xu hướng.</div>;
  const max = Math.max(1, ...byDay.flatMap((d) => SERIES.map((s) => d[s.key] || 0)));
  const top = Math.ceil(max / 5) * 5 || 5;
  const x = (i) => L + (i * (W - L - R)) / (byDay.length - 1);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const ticks = [0, top / 2, top];
  return (
    <svg className="eta-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Sai số tuyệt đối trung bình theo ngày">
      {ticks.map((t) => (
        <g key={t}>
          <line x1={L} x2={W - R} y1={y(t)} y2={y(t)} stroke="#e2e8f0" />
          <text x={L - 6} y={y(t) + 4} textAnchor="end" className="eta-axis">{t}'</text>
        </g>
      ))}
      {byDay.map((d, i) => (i % Math.ceil(byDay.length / 8) === 0 || i === byDay.length - 1) && (
        <text key={d.date} x={x(i)} y={H - 8} textAnchor="middle" className="eta-axis">{moment(d.date).format("DD/MM")}</text>
      ))}
      {SERIES.map((s) => {
        const pts = byDay.map((d, i) => (d[s.key] === null || d[s.key] === undefined ? null : [x(i), y(d[s.key])]));
        const path = pts.filter(Boolean).map((p, i) => `${i ? "L" : "M"}${p[0]},${p[1]}`).join(" ");
        return (
          <g key={s.key}>
            <path d={path} fill="none" stroke={s.color} strokeWidth={s.key === "etaMae" ? 2.5 : 1.8} strokeDasharray={s.dash} />
            {pts.map((p, i) => p && <circle key={i} cx={p[0]} cy={p[1]} r={s.key === "etaMae" ? 3.5 : 2.5} fill={s.color}><title>{`${moment(byDay[i].date).format("DD/MM")} · ${s.label}: ${byDay[i][s.key]}' (${byDay[i].n} ca)`}</title></circle>)}
          </g>
        );
      })}
    </svg>
  );
}

function Histogram({ histogram }) {
  const total = histogram.reduce((a, b) => a + b.count, 0);
  const max = Math.max(1, ...histogram.map((b) => b.count));
  return (
    <div className="eta-hist">
      {histogram.map((b) => (
        <div className="eta-hist-row" key={b.key}>
          <span className="eta-hist-label">{b.label}</span>
          <div className="eta-hist-track"><div style={{ width: `${(b.count / max) * 100}%`, background: bucketColor(b.key) }} /></div>
          <span className="eta-hist-n">{b.count} <small>({total ? Math.round((b.count / total) * 100) : 0}%)</small></span>
        </div>
      ))}
    </div>
  );
}

function Scatter({ samples }) {
  const S = 260, P = 32;
  if (!samples.length) return <div className="co-empty">Chưa có ca nào.</div>;
  const max = Math.max(10, ...samples.flatMap((s) => [s.eta, s.actual]));
  const top = Math.ceil(max / 10) * 10;
  const p = (v) => P + (v / top) * (S - P - 8);
  const q = (v) => S - P - (v / top) * (S - P - 8);
  return (
    <svg className="eta-svg scatter" viewBox={`0 0 ${S} ${S}`} role="img" aria-label="ETA dự đoán so với thời gian chờ thực tế">
      <line x1={p(0)} y1={q(0)} x2={p(top)} y2={q(top)} stroke="#16a34a" strokeDasharray="4 3" />
      <line x1={P} y1={S - P} x2={S - 8} y2={S - P} stroke="#94a3b8" />
      <line x1={P} y1={S - P} x2={P} y2={8} stroke="#94a3b8" />
      {[0, top / 2, top].map((t) => (
        <g key={t}>
          <text x={p(t)} y={S - P + 14} textAnchor="middle" className="eta-axis">{t}'</text>
          <text x={P - 5} y={q(t) + 4} textAnchor="end" className="eta-axis">{t}'</text>
        </g>
      ))}
      <text x={S / 2} y={S - 4} textAnchor="middle" className="eta-axis">ETA dự đoán</text>
      <text x={8} y={S / 2} className="eta-axis" transform={`rotate(-90 8 ${S / 2})`} textAnchor="middle">Chờ thực tế</text>
      {samples.map((s, i) => <circle key={i} cx={p(s.eta)} cy={q(s.actual)} r="3.5" fill="#2563eb" fillOpacity="0.55"><title>{`ETA ${s.eta}' · thực tế ${s.actual}'`}</title></circle>)}
    </svg>
  );
}

/* ------------------------------ màn hình ------------------------------ */
/** Tab "Độ chính xác ETA": ETA đã báo lúc vào hàng so với thời gian chờ thực tế (nguồn: ai_predictions). */
export default function EtaAccuracy() {
  const [from, setFrom] = useState(moment().subtract(13, "days").format("YYYY-MM-DD"));
  const [to, setTo] = useState(today());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const res = await queueApi.etaAccuracy({ from, to });
    setLoading(false);
    if (res.ok) { setData(res.data); setError(""); } else { setData(null); setError(errorText(res)); }
  }, [from, to]);
  useEffect(() => { load(); }, [load]);

  const o = data && data.overall;
  const few = o && o.n > 0 && o.n < 30;
  const biasHint = !o || o.eta.bias === null ? "" : Math.abs(o.eta.bias) < 1 ? "cân bằng, không lệch hẳn về phía nào"
    : o.eta.bias > 0 ? "có xu hướng báo LÂU hơn thực tế (bệnh nhân thường được gọi sớm hơn dự kiến)" : "có xu hướng báo NGẮN hơn thực tế (bệnh nhân phải chờ lâu hơn đã báo)";

  return (
    <div className="eta-page">
      <div className="co-bar">
        <label>Từ <input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>Đến <input type="date" className="form-control" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <small>Tối đa 92 ngày</small>
        {loading && <small>đang tải…</small>}
      </div>
      {error && <div className="co-error">{error}</div>}

      {data && o.n === 0 && (
        <div className="co-empty">Chưa có ca nào đã khám xong có ghi ETA trong khoảng này. Dữ liệu được ghi tự động khi bệnh nhân vào hàng và khi khám xong.</div>
      )}

      {data && o.n > 0 && (
        <>
          {data.simulated > 0 && (
            <div className="eta-warn eta-sim" role="alert">
              <b>Dữ liệu mô phỏng:</b> {data.simulated}/{o.n} ca do script <code>seed-sim-metrics</code> sinh ra để demo, ETA của chúng được tạo từ chính thời gian chờ thực tế nên đẹp một cách giả tạo.
              Không dùng các con số này làm kết quả đánh giá mô hình.
            </div>
          )}
          {few && <div className="eta-warn">Mới có {o.n} ca — quá ít để kết luận. Số liệu chỉ mang tính tham khảo.</div>}

          <div className="co-tiles big">
            <div><b>{o.n}</b><span>ca đã khám có ETA</span></div>
            <div><b>{f1(o.eta.mae)}'</b><span>sai số TB của ETA (MAE)</span></div>
            <div><b>{pct(o.eta.within5Pct)}</b><span>ca lệch ≤ 5 phút</span></div>
            <div><b>{pct(o.eta.within10Pct)}</b><span>ca lệch ≤ 10 phút</span></div>
            <div><b>{signed(o.eta.bias)}</b><span>độ lệch TB (+ báo lâu hơn)</span></div>
            <div className="good"><b>{pct(o.improvementVsConst15Pct)}</b><span>chính xác hơn "15'/người"</span></div>
            <div className="good"><b>{pct(o.improvementVsBaselinePct)}</b><span>chính xác hơn TB lịch sử</span></div>
          </div>
          <p className="co-note">Độ lệch: {biasHint}.</p>

          <h5>So sánh 3 cách ước tính (cùng các ca)</h5>
          <table className="co-table">
            <thead><tr><th>Cách ước tính</th><th>Sai số TB (MAE)</th><th>Độ lệch TB</th><th>≤ 5'</th><th>≤ 10'</th></tr></thead>
            <tbody>
              {[["eta", SERIES[0]], ["baseline", SERIES[1]], ["const15", SERIES[2]]].map(([k, s]) => (
                <tr key={k} className={k === "eta" ? "eta-hl" : ""}>
                  <td><i className="eta-dot" style={{ background: s.color }} />{s.label}</td>
                  <td>{f1(o[k].mae)}'</td><td>{signed(o[k].bias)}</td><td>{pct(o[k].within5Pct)}</td><td>{pct(o[k].within10Pct)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <div className="eta-cols">
            <div>
              <h5>Sai số trung bình theo ngày (thấp hơn = tốt hơn)</h5>
              <div className="eta-legend">{SERIES.map((s) => <span key={s.key}><i className="eta-dot" style={{ background: s.color }} />{s.label}</span>)}</div>
              <TrendChart byDay={data.byDay} />
            </div>
            <div>
              <h5>ETA dự đoán và thực tế ({data.samples.length} ca gần nhất)</h5>
              <Scatter samples={data.samples} />
              <p className="co-note">Càng sát đường chéo xanh càng chính xác. Điểm phía dưới đường = bệnh nhân được gọi sớm hơn dự kiến.</p>
            </div>
          </div>

          <h5>Phân bố sai số (dự đoán − thực tế)</h5>
          <Histogram histogram={data.histogram} />

          <h5>Theo số người đứng trước lúc vào hàng</h5>
          <p className="co-note">Vé đứng đầu hàng gần như luôn "đoán đúng" nên nhóm này không nói lên nhiều; hãy nhìn các nhóm đông người.</p>
          <table className="co-table">
            <thead><tr><th>Nhóm</th><th>Số ca</th><th>Chờ thực tế TB</th><th>MAE ETA</th><th>MAE TB lịch sử</th><th>MAE 15'/người</th><th>Độ lệch</th></tr></thead>
            <tbody>
              {data.byAhead.map((a) => (
                <tr key={a.band}><td>{AHEAD_LABEL[a.band] || a.band}</td><td>{a.n}</td><td>{f1(a.avgActualWaitMin)}'</td><td><b>{f1(a.etaMae)}'</b></td><td>{f1(a.baselineMae)}'</td><td>{f1(a.const15Mae)}'</td><td>{signed(a.bias)}</td></tr>
              ))}
            </tbody>
          </table>

          <h5>Theo nguồn ước tính</h5>
          <table className="co-table">
            <thead><tr><th>Nguồn</th><th>Số ca</th><th>MAE ETA</th><th>MAE TB lịch sử</th><th>MAE 15'/người</th><th>Độ lệch</th></tr></thead>
            <tbody>
              {data.byBasis.map((b) => (
                <tr key={b.basis}><td>{BASIS_LABEL[b.basis] || b.basis}</td><td>{b.n}</td><td><b>{f1(b.etaMae)}'</b></td><td>{f1(b.baselineMae)}'</td><td>{f1(b.const15Mae)}'</td><td>{signed(b.bias)}</td></tr>
              ))}
            </tbody>
          </table>

          <h5>Theo bác sĩ</h5>
          <table className="co-table">
            <thead><tr><th>Bác sĩ</th><th>Số ca</th><th>MAE ETA</th><th>≤ 5'</th><th>Độ lệch</th><th>MAE 15'/người</th></tr></thead>
            <tbody>
              {data.byDoctor.map((d) => (
                <tr key={d.doctorId}><td>{d.name || `BS #${d.doctorId}`}</td><td>{d.n}</td><td><b>{f1(d.etaMae)}'</b></td><td>{pct(d.within5Pct)}</td><td>{signed(d.bias)}</td><td>{f1(d.const15Mae)}'</td></tr>
              ))}
            </tbody>
          </table>
          <p className="co-note">{data.note}</p>
        </>
      )}
    </div>
  );
}
