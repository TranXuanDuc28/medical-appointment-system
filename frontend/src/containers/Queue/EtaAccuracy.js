import React, { useCallback, useEffect, useState } from "react";
import moment from "moment";
import queueApi from "../../services/queueServices";
import { errorText } from "./queueUtils";
import "./EtaAccuracy.scss";
import { tr } from "../../utils/tr";

const today = () => moment().format("YYYY-MM-DD");
const f1 = (v) => (v === null || v === undefined ? "—" : v);
const pct = (v) => (v === null || v === undefined ? "—" : `${v}%`);
const signed = (v) => (v === null || v === undefined ? "—" : `${v > 0 ? "+" : ""}${v}'`);

/** Màu cố định cho 3 cách ước tính (phân biệt được cả khi in đen trắng nhờ nét đứt/ký hiệu). */
const SERIES = [
  { key: "etaMae", get label() { return tr("ETA hệ thống", "System ETA"); }, color: "#2563eb", dash: "" },
  { key: "baselineMae", get label() { return tr("TB lịch sử × số người", "Historical average × people"); }, color: "#d97706", dash: "6 3" },
  { key: "const15Mae", get label() { return tr("Cố định 15' × số người", "Fixed 15' × people"); }, color: "#64748b", dash: "2 3" },
];
const BASIS_LABEL = { get ml() { return tr("Mô hình ML", "ML model"); }, get history() { return tr("Trung bình lịch sử", "Historical average"); }, get default() { return tr("Mặc định 15'", "Default 15'"); }, get unknown() { return tr("Không rõ", "Unknown"); } };
const AHEAD_LABEL = { get "0"() { return tr("Đứng đầu hàng", "First in line"); }, get "1-2"() { return tr("1–2 người trước", "1–2 ahead"); }, get "3-5"() { return tr("3–5 người trước", "3–5 ahead"); }, get "6+"() { return tr("≥ 6 người trước", "≥ 6 ahead"); }, get unknown() { return tr("Không rõ", "Unknown"); } };

/** Thứ tự cột phân bố: báo ngắn hơn (đỏ) -> đúng (xanh) -> báo lâu hơn (cam) */
const bucketColor = (key) => (key === "-2..2" ? "#16a34a" : key.startsWith("-") || key === "lt-10" ? "#dc2626" : "#f59e0b");

/* ------------------------------ biểu đồ ------------------------------ */
function TrendChart({ byDay }) {
  const W = 640, H = 220, L = 38, R = 12, T = 12, B = 28;
  if (byDay.length < 2) return <div className="co-empty">{tr("Cần dữ liệu từ ít nhất 2 ngày để vẽ xu hướng.", "At least 2 days of data are needed to draw a trend.")}</div>;
  const max = Math.max(1, ...byDay.flatMap((d) => SERIES.map((s) => d[s.key] || 0)));
  const top = Math.ceil(max / 5) * 5 || 5;
  const x = (i) => L + (i * (W - L - R)) / (byDay.length - 1);
  const y = (v) => T + (1 - v / top) * (H - T - B);
  const ticks = [0, top / 2, top];
  return (
    <svg className="eta-svg" viewBox={`0 0 ${W} ${H}`} role="img" aria-label={tr("Sai số tuyệt đối trung bình theo ngày", "Daily mean absolute error")}>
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
  if (!samples.length) return <div className="co-empty">{tr("Chưa có ca nào.", "No visits yet.")}</div>;
  const max = Math.max(10, ...samples.flatMap((s) => [s.eta, s.actual]));
  const top = Math.ceil(max / 10) * 10;
  const p = (v) => P + (v / top) * (S - P - 8);
  const q = (v) => S - P - (v / top) * (S - P - 8);
  return (
    <svg className="eta-svg scatter" viewBox={`0 0 ${S} ${S}`} role="img" aria-label={tr("ETA dự đoán so với thời gian chờ thực tế", "Predicted ETA against actual waiting time")}>
      <line x1={p(0)} y1={q(0)} x2={p(top)} y2={q(top)} stroke="#16a34a" strokeDasharray="4 3" />
      <line x1={P} y1={S - P} x2={S - 8} y2={S - P} stroke="#94a3b8" />
      <line x1={P} y1={S - P} x2={P} y2={8} stroke="#94a3b8" />
      {[0, top / 2, top].map((t) => (
        <g key={t}>
          <text x={p(t)} y={S - P + 14} textAnchor="middle" className="eta-axis">{t}'</text>
          <text x={P - 5} y={q(t) + 4} textAnchor="end" className="eta-axis">{t}'</text>
        </g>
      ))}
      <text x={S / 2} y={S - 4} textAnchor="middle" className="eta-axis">{tr("ETA dự đoán", "Predicted ETA")}</text>
      <text x={8} y={S / 2} className="eta-axis" transform={`rotate(-90 8 ${S / 2})`} textAnchor="middle">{tr("Chờ thực tế", "Actual wait")}</text>
      {samples.map((s, i) => <circle key={i} cx={p(s.eta)} cy={q(s.actual)} r="3.5" fill="#2563eb" fillOpacity="0.55"><title>{tr(`ETA ${s.eta}' · thực tế ${s.actual}'`, `ETA ${s.eta}' · actual ${s.actual}'`)}</title></circle>)}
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
  const biasHint = !o || o.eta.bias === null ? "" : Math.abs(o.eta.bias) < 1 ? tr("cân bằng, không lệch hẳn về phía nào", "balanced, no clear bias either way")
    : o.eta.bias > 0 ? tr("có xu hướng báo LÂU hơn thực tế (bệnh nhân thường được gọi sớm hơn dự kiến)", "tends to overestimate (patients are usually called earlier than predicted)") : tr("có xu hướng báo NGẮN hơn thực tế (bệnh nhân phải chờ lâu hơn đã báo)", "tends to underestimate (patients wait longer than they were told)");

  return (
    <div className="eta-page">
      <div className="co-bar">
        <label>{tr("Từ", "From")}{" "}<input type="date" className="form-control" value={from} max={to} onChange={(e) => setFrom(e.target.value)} /></label>
        <label>{tr("Đến", "To")}{" "}<input type="date" className="form-control" value={to} min={from} max={today()} onChange={(e) => setTo(e.target.value)} /></label>
        <small>{tr("Tối đa 92 ngày", "Up to 92 days")}</small>
        {loading && <small>{tr("đang tải…", "loading…")}</small>}
      </div>
      {error && <div className="co-error">{error}</div>}

      {data && o.n === 0 && (
        <div className="co-empty">{tr("Chưa có ca nào đã khám xong có ghi ETA trong khoảng này. Dữ liệu được ghi tự động khi bệnh nhân vào hàng và khi khám xong.", "No completed visit with a recorded ETA in this range. Data is recorded automatically when patients join the queue and finish their visit.")}</div>
      )}

      {data && o.n > 0 && (
        <>
          {data.simulated > 0 && (
            <div className="eta-warn eta-sim" role="alert">
              <b>{tr("Dữ liệu mô phỏng:", "Simulated data:")}</b> {data.simulated}/{o.n} ca do script <code>seed-sim-metrics</code>{" "}{tr("sinh ra để demo, ETA của chúng được tạo từ chính thời gian chờ thực tế nên đẹp một cách giả tạo. Không dùng các con số này làm kết quả đánh giá mô hình.", "were generated for the demo, and their ETA was derived from the actual waiting time, so it looks artificially good. Do not use these figures to evaluate the model.")}
            </div>
          )}
          {few && <div className="eta-warn">{tr("Mới có", "Only")}{" "}{o.n}{" "}{tr("ca — quá ít để kết luận. Số liệu chỉ mang tính tham khảo.", "visits — too few to draw conclusions. Figures are indicative only.")}</div>}

          <div className="co-tiles big">
            <div><b>{o.n}</b><span>{tr("ca đã khám có ETA", "visits with an ETA")}</span></div>
            <div><b>{f1(o.eta.mae)}'</b><span>{tr("sai số TB của ETA (MAE)", "mean ETA error (MAE)")}</span></div>
            <div><b>{pct(o.eta.within5Pct)}</b><span>{tr("ca lệch ≤ 5 phút", "visits within 5 min")}</span></div>
            <div><b>{pct(o.eta.within10Pct)}</b><span>{tr("ca lệch ≤ 10 phút", "visits within 10 min")}</span></div>
            <div><b>{signed(o.eta.bias)}</b><span>{tr("độ lệch TB (+ báo lâu hơn)", "mean bias (+ overestimate)")}</span></div>
            <div className="good"><b>{pct(o.improvementVsConst15Pct)}</b><span>{tr("chính xác hơn \"15'/người\"", "more accurate than \"15'/person\"")}</span></div>
            <div className="good"><b>{pct(o.improvementVsBaselinePct)}</b><span>{tr("chính xác hơn TB lịch sử", "more accurate than historical average")}</span></div>
          </div>
          <p className="co-note">{tr("Độ lệch:", "Bias:")}{" "}{biasHint}.</p>

          <h5>{tr("So sánh 3 cách ước tính (cùng các ca)", "Three estimation methods compared (same visits)")}</h5>
          <table className="co-table">
            <thead><tr><th>{tr("Cách ước tính", "Method")}</th><th>{tr("Sai số TB (MAE)", "Mean error (MAE)")}</th><th>{tr("Độ lệch TB", "Mean bias")}</th><th>≤ 5'</th><th>≤ 10'</th></tr></thead>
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
              <h5>{tr("Sai số trung bình theo ngày (thấp hơn = tốt hơn)", "Daily mean error (lower is better)")}</h5>
              <div className="eta-legend">{SERIES.map((s) => <span key={s.key}><i className="eta-dot" style={{ background: s.color }} />{s.label}</span>)}</div>
              <TrendChart byDay={data.byDay} />
            </div>
            <div>
              <h5>{tr("ETA dự đoán và thực tế (", "Predicted vs actual ETA (")}{data.samples.length}{" "}{tr("ca gần nhất)", "latest visits)")}</h5>
              <Scatter samples={data.samples} />
              <p className="co-note">{tr("Càng sát đường chéo xanh càng chính xác. Điểm phía dưới đường = bệnh nhân được gọi sớm hơn dự kiến.", "Closer to the green diagonal is more accurate. Points below the line mean patients were called earlier than predicted.")}</p>
            </div>
          </div>

          <h5>{tr("Phân bố sai số (dự đoán − thực tế)", "Error distribution (predicted − actual)")}</h5>
          <Histogram histogram={data.histogram} />

          <h5>{tr("Theo số người đứng trước lúc vào hàng", "By number of people ahead at check-in")}</h5>
          <p className="co-note">{tr("Vé đứng đầu hàng gần như luôn \"đoán đúng\" nên nhóm này không nói lên nhiều; hãy nhìn các nhóm đông người.", "Tickets first in line are almost always \"right\", so that group says little; look at the busier groups.")}</p>
          <table className="co-table">
            <thead><tr><th>{tr("Nhóm", "Group")}</th><th>{tr("Số ca", "Visits")}</th><th>{tr("Chờ thực tế TB", "Average actual wait")}</th><th>MAE ETA</th><th>{tr("MAE TB lịch sử", "MAE historical average")}</th><th>{tr("MAE 15'/người", "MAE 15'/person")}</th><th>{tr("Độ lệch", "Bias")}</th></tr></thead>
            <tbody>
              {data.byAhead.map((a) => (
                <tr key={a.band}><td>{AHEAD_LABEL[a.band] || a.band}</td><td>{a.n}</td><td>{f1(a.avgActualWaitMin)}'</td><td><b>{f1(a.etaMae)}'</b></td><td>{f1(a.baselineMae)}'</td><td>{f1(a.const15Mae)}'</td><td>{signed(a.bias)}</td></tr>
              ))}
            </tbody>
          </table>

          <h5>{tr("Theo nguồn ước tính", "By estimation source")}</h5>
          <table className="co-table">
            <thead><tr><th>{tr("Nguồn", "Source")}</th><th>{tr("Số ca", "Visits")}</th><th>MAE ETA</th><th>{tr("MAE TB lịch sử", "MAE historical average")}</th><th>{tr("MAE 15'/người", "MAE 15'/person")}</th><th>{tr("Độ lệch", "Bias")}</th></tr></thead>
            <tbody>
              {data.byBasis.map((b) => (
                <tr key={b.basis}><td>{BASIS_LABEL[b.basis] || b.basis}</td><td>{b.n}</td><td><b>{f1(b.etaMae)}'</b></td><td>{f1(b.baselineMae)}'</td><td>{f1(b.const15Mae)}'</td><td>{signed(b.bias)}</td></tr>
              ))}
            </tbody>
          </table>

          <h5>{tr("Theo bác sĩ", "By doctor")}</h5>
          <table className="co-table">
            <thead><tr><th>{tr("Bác sĩ", "Doctor")}</th><th>{tr("Số ca", "Visits")}</th><th>MAE ETA</th><th>≤ 5'</th><th>{tr("Độ lệch", "Bias")}</th><th>{tr("MAE 15'/người", "MAE 15'/person")}</th></tr></thead>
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
