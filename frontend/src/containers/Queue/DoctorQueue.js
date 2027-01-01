import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import {
  AlertTriangle,
  Ban,
  BellRing,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  ExternalLink,
  FileText,
  Monitor,
  PhoneCall,
  Pill,
  Play,
  Plus,
  RefreshCw,
  Search,
  Siren,
  Sparkles,
  Stethoscope,
  Timer,
  Trash2,
  Users,
  UserX,
} from "lucide-react";
import queueApi from "../../services/queueServices";
import { showConfirm } from "../../components/dialog/dialog";
import useQueueSocket from "../../hooks/useQueueSocket";
import { errorText, formatElapsed, formatHm, minutesText, recallWaitSec } from "./queueUtils";
import { getDoctorQueueText } from "./doctorQueueI18n";
import MedicalSummaryModal from "../System/Doctor/MedicalSummaryModal";
import "./DoctorQueue.scss";

const POLL_MS = 20000;
const EMPTY_LINE = { name: "", quantity: 1, price: "", dosage: "", note: "" };
const EMPTY_FORM = { diagnosis: "", clinicalExam: "", conclusion: "", advice: "", allergy: "", examFee: "", lines: [{ ...EMPTY_LINE }] };

const ageFromDob = (dob) => {
  if (!dob || !/^\d{4}-\d{2}-\d{2}/.test(String(dob))) return null;
  const d = new Date(`${String(dob).slice(0, 10)}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime()) || d.getTime() > Date.now()) return null;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000)));
};

const actualMinutes = (startIso, endIso) => {
  if (!startIso || !endIso) return null;
  const diff = Math.round((new Date(endIso).getTime() - new Date(startIso).getTime()) / 60000);
  return Number.isFinite(diff) && diff >= 0 ? diff : null;
};

const fmtWait = (min, lang) => {
  if (lang === "en") return min === null || min === undefined ? "—" : `${Math.round(min)} min`;
  return minutesText(min);
};

/** Bảng hàng đợi của bác sĩ: /doctor/queue */
export default function DoctorQueue() {
  const userInfo = useSelector((s) => s.user.userInfo);
  const language = useSelector((s) => (s.app && s.app.language) || "vi");
  const lang = language === "en" ? "en" : "vi";
  const txt = useMemo(() => getDoctorQueueText(lang), [lang]);
  const doctorId = userInfo && userInfo.id;

  const [board, setBoard] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [search, setSearch] = useState("");
  const [emergency, setEmergency] = useState(null);
  const [reason, setReason] = useState("");
  const [finishing, setFinishing] = useState(null);
  const [summaryTarget, setSummaryTarget] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [medicines, setMedicines] = useState([]);
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    const res = await queueApi.doctorBoard();
    loadingRef.current = false;
    setLoading(false);
    if (res.ok) { setBoard(res.data); setError(""); } else setError(errorText(res));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (!doctorId) return;
    queueApi.medicines().then((r) => { if (r.ok && Array.isArray(r.data)) setMedicines(r.data); });
  }, [doctorId]);

  const { connected } = useQueueSocket({
    doctorId,
    handlers: {
      DOCTOR_QUEUE_UPDATED: () => load(),
      ERROR: (e) => setError((e && e.message) || "Lỗi kết nối"),
    },
  });

  const act = async (fn, okMsg) => {
    if (busy) return;
    setBusy(true);
    const res = await fn();
    setBusy(false);
    if (res.ok) { if (okMsg) toast.success(okMsg); } else toast.error(errorText(res));
    load();
  };

  const appendPreset = (preset) => {
    setReason((cur) => {
      const trimmed = cur.trim();
      if (!trimmed) return preset;
      const parts = trimmed.split(/,\s*/);
      if (parts.some((p) => p.toLowerCase() === preset.toLowerCase())) {
        return parts.filter((p) => p.toLowerCase() !== preset.toLowerCase()).join(", ");
      }
      return `${trimmed}, ${preset}`;
    });
  };

  const submitEmergency = async () => {
    if (!reason.trim()) { toast.warn(txt.warnReason); return; }
    const t = emergency;
    setEmergency(null);
    setReason("");
    await act(() => queueApi.emergency(t.id, reason.trim()), txt.escalatedToast(t.displayNo));
  };

  const openFinish = (t) => {
    setForm({ ...EMPTY_FORM, lines: [{ ...EMPTY_LINE }] });
    setFinishing(t);
  };
  const setField = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setLine = (i, k, v) => {
    setForm((f) => ({
      ...f,
      lines: f.lines.map((l, j) => {
        if (j !== i) return l;
        if (k === "name") {
          const hit = medicines.find((m) => m.name && m.name.toLowerCase() === String(v).trim().toLowerCase());
          if (hit && hit.price !== null && hit.price !== undefined && (l.price === "" || Number(l.price) === 0)) {
            return { ...l, name: v, price: String(Math.round(hit.price)) };
          }
        }
        return { ...l, [k]: v };
      }),
    }));
  };
  const quickAddMedicine = (medId) => {
    const med = medicines.find((m) => String(m.id) === String(medId));
    if (!med) return;
    const price = med.price !== null && med.price !== undefined ? String(Math.round(med.price)) : "";
    setForm((f) => {
      const emptyIdx = f.lines.findIndex((l) => !l.name.trim());
      if (emptyIdx >= 0) {
        return {
          ...f,
          lines: f.lines.map((l, i) => (i === emptyIdx ? { ...l, name: med.name, price, quantity: l.quantity || 1 } : l)),
        };
      }
      return { ...f, lines: [...f.lines, { ...EMPTY_LINE, name: med.name, price }] };
    });
  };
  const addLine = () => setForm((f) => ({ ...f, lines: [...f.lines, { ...EMPTY_LINE }] }));
  const removeLine = (i) => setForm((f) => ({ ...f, lines: f.lines.length > 1 ? f.lines.filter((_, j) => j !== i) : [{ ...EMPTY_LINE }] }));
  const medicineLines = form.lines.filter((l) => l.name.trim());
  const medicineTotal = medicineLines.reduce((s, l) => s + (Number(l.quantity) || 1) * (Number(l.price) || 0), 0);
  const examFeeNum = form.examFee === "" ? null : Number(form.examFee);

  const submitFinish = async () => {
    const t = finishing;
    const fee = form.examFee === "" ? undefined : Number(form.examFee);
    if (fee !== undefined && (!Number.isInteger(fee) || fee < 0)) { toast.warn(txt.examFeeWarn); return; }
    const encounter = {
      examFee: fee,
      exam: { diagnosis: form.diagnosis, clinicalExam: form.clinicalExam, conclusion: form.conclusion, advice: form.advice, allergy: form.allergy },
      prescription: medicineLines.map((l) => ({ name: l.name.trim(), quantity: Number(l.quantity) || 1, price: Number(l.price) || 0, dosage: l.dosage, note: l.note })),
    };
    setFinishing(null);
    await act(() => queueApi.finish(t.id, encounter), txt.finishedToast(t.displayNo));
  };

  const current = board && board.current[0];
  const waiting = useMemo(() => (board ? board.waiting : []), [board]);

  // Bấm "Gọi" ở người chưa đứng đầu hàng là gọi vượt: hỏi lại để tránh bấm nhầm
  const callFromRow = async (t) => {
    const ahead = waiting.findIndex((w) => w.id === t.id);
    if (ahead > 0 && !(await showConfirm(txt.confirmSkip(t.displayNo, ahead), { title: txt.skipTitle, confirmText: txt.skipYes }))) return;
    act(() => queueApi.call(t.id), txt.calledToast(t.displayNo));
  };
  const done = useMemo(() => (board ? board.done : []), [board]);
  const stats = board ? board.stats : null;
  const activeRoom = (current && current.room) || (waiting[0] && waiting[0].room) || (done[0] && done[0].room) || null;

  const filteredWaiting = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return waiting;
    return waiting.filter((t) =>
      String(t.displayNo || "").toLowerCase().includes(q) ||
      String(t.patientName || "").toLowerCase().includes(q) ||
      String(t.phoneNumber || "").toLowerCase().includes(q) ||
      String(t.note || "").toLowerCase().includes(q)
    );
  }, [waiting, search]);

  if (!doctorId) {
    return <div className="dq-shell"><div className="dq-page"><p>{txt.needLogin}</p></div></div>;
  }

  const elapsedSec = (t) => {
    const from = t.status === "IN_PROGRESS" ? t.startedAt : t.calledAt;
    return from ? Math.max(0, (now - new Date(from).getTime()) / 1000) : 0;
  };

  const renderPatientMeta = (t) => {
    const age = ageFromDob(t.dateOfBirth);
    const parts = [
      age !== null ? txt.ageYears(age) : null,
      t.gender ? (txt.gender[t.gender] || t.gender) : null,
      t.phoneNumber || null,
    ].filter(Boolean);
    const reasonHint = t.priorityReason ? txt.reasonLabel[t.priorityReason] : "";
    return { parts, reasonHint };
  };

  const curSec = current ? elapsedSec(current) : 0;
  const curPredMin = current && current.status === "IN_PROGRESS" && current.predictedDurationMin ? current.predictedDurationMin : null;
  const curPct = curPredMin ? Math.min(100, Math.round(((curSec / 60) / curPredMin) * 100)) : 0;
  const curOver = curPredMin ? curSec / 60 > curPredMin : false;
  const curMeta = current ? renderPatientMeta(current) : null;

  return (
    <div className="dq-shell">
      <div className="dq-page">
        <div className="dq-hero">
          <div className="dq-hero-left">
            <div className="dq-hero-icon"><Stethoscope size={23} strokeWidth={2} /></div>
            <div>
              <div className="dq-hero-title-row">
                <h2>{txt.heroTitle}</h2>
                {activeRoom && (
                  <span className="dq-room-pill">
                    {activeRoom.code ? `${activeRoom.code} · ` : ""}{activeRoom.name}
                    {activeRoom.floor !== null && activeRoom.floor !== undefined ? ` (${txt.floorPrefix} ${activeRoom.floor})` : ""}
                  </span>
                )}
              </div>
              <p>{txt.heroSub}</p>
            </div>
          </div>

          <div className="dq-hero-actions">
            <span className={`dq-conn ${connected ? "on" : "off"}`}>
              <span className="dq-dot" /> {connected ? txt.live : txt.offline}
            </span>
            {activeRoom && (
              <a
                className="dq-action-btn ghost"
                href={`/tv/${activeRoom.id}`}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Monitor size={15} strokeWidth={2} /> {txt.openTv} <ExternalLink size={12} strokeWidth={2} />
              </a>
            )}
            <button type="button" className="dq-action-btn" onClick={load} disabled={loading}>
              <RefreshCw size={15} strokeWidth={2} className={loading ? "dq-spin" : ""} /> {txt.reload}
            </button>
          </div>
        </div>

        {error && (
          <div className="dq-error">
            <AlertTriangle size={16} strokeWidth={2} /> <span>{error}</span>
          </div>
        )}

        {stats && (
          <div className="dq-stats">
            <div className="dq-stat blue">
              <span className="dq-stat-ico"><Users size={19} strokeWidth={2} /></span>
              <div><b>{stats.waiting}</b><span>{txt.statWaiting}</span></div>
            </div>
            <div className="dq-stat green">
              <span className="dq-stat-ico"><CheckCircle2 size={19} strokeWidth={2} /></span>
              <div><b>{stats.done}</b><span>{txt.statDone}</span></div>
            </div>
            <div className="dq-stat red">
              <span className="dq-stat-ico"><UserX size={19} strokeWidth={2} /></span>
              <div><b>{stats.noShow}</b><span>{txt.statNoShow}</span></div>
            </div>
            <div className="dq-stat slate">
              <span className="dq-stat-ico"><Ban size={19} strokeWidth={2} /></span>
              <div><b>{stats.cancelled}</b><span>{txt.statCancelled}</span></div>
            </div>
            <div className="dq-stat teal">
              <span className="dq-stat-ico"><Timer size={19} strokeWidth={2} /></span>
              <div><b>{stats.avgDurationMin ? `${stats.avgDurationMin}'` : "—"}</b><span>{txt.statAvg}</span></div>
            </div>
          </div>
        )}

        <div className="dq-layout">
          <div className="dq-main">
            {/* ---- Ca hiện tại ---- */}
            <section className={`dq-current ${current ? (current.priority === "EMERGENCY" ? "is-emg" : current.status === "IN_PROGRESS" ? "is-exam" : "is-called") : "is-idle"}`}>
              {current ? (
                <>
                  <div className="dq-cur-head">
                    <div className="dq-no-block">
                      <span className="dq-no">{current.displayNo}</span>
                      <span className={`dq-stage-pill ${current.status === "IN_PROGRESS" ? "exam" : "called"}`}>
                        {current.status === "IN_PROGRESS" ? txt.currentBadgeExam : txt.currentBadgeCalled(current.callCount || 1)}
                      </span>
                    </div>

                    <div className="dq-cur-patient">
                      <div className="dq-name-row">
                        <span className="dq-name">{current.patientName || txt.patientFallback}</span>
                        {current.priority !== "NORMAL" && (
                          <span className={`dq-pri ${current.priority}`}>
                            {txt.priority[current.priority] || current.priority}
                          </span>
                        )}
                      </div>
                      <div className="dq-meta">
                        <span className={`dq-src-tag ${current.source === "WALK_IN" ? "walkin" : "booked"}`}>
                          {txt.source[current.source] || current.source}
                        </span>
                        {curMeta && curMeta.parts.length > 0 && <span>{curMeta.parts.join(" · ")}</span>}
                        {curMeta && curMeta.reasonHint && <span className="dq-reason-hi">{curMeta.reasonHint}</span>}
                      </div>
                      {current.note && (
                        <div className={`dq-cur-note ${current.priority === "EMERGENCY" ? "emg" : ""}`}>
                          <FileText size={14} strokeWidth={2} />
                          <span>
                            <b>{current.priority === "EMERGENCY" ? txt.emgNotePrefix : txt.notePrefix}:</b> {current.note}
                          </span>
                        </div>
                      )}
                      {current.symptoms && (
                        <div className="dq-cur-note symptoms">
                          <FileText size={14} strokeWidth={2} />
                          <span>
                            <b>{txt.symptomsLabel}:</b>
                            {"\n"}
                            {current.symptoms}
                          </span>
                        </div>
                      )}
                    </div>

                    <div className="dq-timer">
                      <div className={`dq-timer-val ${curOver ? "over" : ""}`}>{formatElapsed(curSec)}</div>
                      {curPredMin ? (
                        <div className={`dq-timer-sub ${curOver ? "over" : ""}`}>
                          {curOver ? txt.overDuration(curPredMin) : txt.estDuration(curPredMin)}
                        </div>
                      ) : (
                        <div className="dq-timer-sub">{txt.sinceCalled}</div>
                      )}
                      {curPredMin && (
                        <div className="dq-progress">
                          <div className={`dq-progress-bar ${curOver ? "over" : curPct >= 80 ? "warn" : ""}`} style={{ width: `${curPct}%` }} />
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="dq-actions">
                    {current.status === "CALLED" && (
                      <>
                        <Button disabled={busy} variant="success" size="lg" className="dq-btn-ico" onClick={() => act(() => queueApi.start(current.id), txt.startedToast)}>
                          <Play size={18} strokeWidth={2.2} /> {txt.startExamBtn}
                        </Button>
                        <Button disabled={busy || recallWaitSec(current.calledAt, now) > 0} variant="outline-primary" className="dq-btn-ico" onClick={() => act(() => queueApi.call(current.id), txt.recalledToast(current.displayNo))}>
                          <BellRing size={16} strokeWidth={2} /> {txt.recallBtn}
                          {recallWaitSec(current.calledAt, now) > 0 ? ` (${recallWaitSec(current.calledAt, now)}s)` : ""}
                        </Button>
                        <Button
                          disabled={busy}
                          variant="outline-danger"
                          className="dq-btn-ico"
                          title={(current.callCount || 0) < 3 ? txt.noShowHint(current.callCount || 0) : ""}
                          onClick={() => act(() => queueApi.noShow(current.id), txt.noShowToast)}
                        >
                          <UserX size={16} strokeWidth={2} /> {txt.noShowBtn}
                        </Button>
                        {(current.callCount || 0) < 3 && (
                          <span className="dq-noshow-hint">{txt.noShowHint(current.callCount || 0)}</span>
                        )}
                      </>
                    )}
                    {current.status === "IN_PROGRESS" && (
                      <>
                        <Button disabled={busy} variant="primary" size="lg" className="dq-btn-ico" onClick={() => openFinish(current)}>
                          <ClipboardCheck size={18} strokeWidth={2.2} /> {txt.finishBtn}
                        </Button>
                        {current.patientUserId && (
                          <Button
                            disabled={busy}
                            variant="outline-primary"
                            className="dq-btn-ico"
                            onClick={() => setSummaryTarget({ patientId: current.patientUserId, patientName: current.patientName })}
                          >
                            <Sparkles size={16} strokeWidth={2} /> {txt.aiSummaryBtn}
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </>
              ) : (
                <div className="dq-idle">
                  <div className="dq-idle-info">
                    <div className="dq-idle-ico"><Stethoscope size={24} strokeWidth={1.8} /></div>
                    <div>
                      <b>{txt.idleTitle}</b>
                      <p>{txt.idleSub}</p>
                    </div>
                  </div>
                  <Button
                    disabled={busy || waiting.length === 0}
                    variant="success"
                    size="lg"
                    className="dq-btn-ico"
                    onClick={() => act(() => queueApi.callNext(), txt.calledNextToast)}
                  >
                    <PhoneCall size={18} strokeWidth={2.2} />
                    {txt.callNextBtn}{waiting[0] ? ` (${waiting[0].displayNo})` : ""}
                  </Button>
                </div>
              )}
            </section>

            {/* ---- Hàng chờ ---- */}
            <section className="dq-card">
              <div className="dq-card-head">
                <h4><Users size={18} strokeWidth={2} /> {txt.waitingTitle} <span className="dq-count">{waiting.length}</span></h4>
                {waiting.length > 0 && (
                  <div className="dq-search-wrap">
                    <Search size={15} strokeWidth={2} className="dq-search-ico" />
                    <input
                      className="form-control dq-search"
                      placeholder={txt.searchPh}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                  </div>
                )}
              </div>

              {waiting.length === 0 ? (
                <p className="dq-empty">{txt.waitingEmpty}</p>
              ) : filteredWaiting.length === 0 ? (
                <p className="dq-empty">{txt.waitingNoMatch}</p>
              ) : (
                <div className="dq-table-wrap">
                  <table className="dq-table">
                    <thead>
                      <tr>
                        <th style={{ width: 110 }}>{txt.colNo}</th>
                        <th>{txt.colPatient}</th>
                        <th style={{ width: 155 }}>{txt.colSource}</th>
                        <th style={{ width: 95 }}>{txt.colSince}</th>
                        <th style={{ width: 205 }}>{txt.colEta}</th>
                        <th style={{ width: 165, textAlign: "right" }}>{txt.colAction}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredWaiting.map((t) => {
                        const meta = renderPatientMeta(t);
                        const emg = t.priority === "EMERGENCY";
                        return (
                          <tr key={t.id} className={emg ? "emg" : ""}>
                            <td className="dq-no-sm">{t.displayNo}</td>
                            <td>
                              <div className="dq-pat-name">{t.patientName || "—"}</div>
                              {(meta.parts.length > 0 || meta.reasonHint) && (
                                <div className="dq-pat-meta">
                                  {meta.parts.join(" · ")}
                                  {meta.parts.length > 0 && meta.reasonHint ? " · " : ""}
                                  {meta.reasonHint && <span className="dq-reason-hi">{meta.reasonHint}</span>}
                                </div>
                              )}
                              {t.note && (
                                <div className={`dq-row-note ${emg ? "emg" : ""}`}>
                                  <FileText size={12} strokeWidth={2} />
                                  <span>{t.note}</span>
                                </div>
                              )}
                            </td>
                            <td>
                              <span className={`dq-src-tag ${t.source === "WALK_IN" ? "walkin" : "booked"}`}>
                                {txt.source[t.source] || t.source}
                              </span>
                              {t.priority !== "NORMAL" && (
                                <span className={`dq-pri ${t.priority}`}>{txt.priority[t.priority] || t.priority}</span>
                              )}
                            </td>
                            <td><span className="dq-time-mono">{formatHm(t.checkInAt)}</span></td>
                            <td title={txt.etaBasis[t.etaBasis] || ""}>
                              <div className="dq-eta-time">
                                <b>{formatHm(t.estimatedStartAt)}</b>
                                {t.etaBasis === "ml" && (
                                  <span className="dq-ai-tag" title={txt.etaBasis.ml}>
                                    <Sparkles size={11} strokeWidth={2.2} /> AI
                                  </span>
                                )}
                              </div>
                              <small className="dq-eta-sub">{txt.aheadText(fmtWait(t.estimatedWaitMin, lang), t.aheadCount)}</small>
                            </td>
                            <td className="dq-row-actions">
                              <Button
                                size="sm"
                                variant="outline-primary"
                                disabled={busy || !!current}
                                title={current ? txt.callBusyTip : ""}
                                onClick={() => callFromRow(t)}
                              >
                                {txt.callBtn}
                              </Button>
                              {!emg && (
                                <Button
                                  size="sm"
                                  variant="outline-danger"
                                  disabled={busy}
                                  onClick={() => { setEmergency(t); setReason(""); }}
                                >
                                  {txt.emergencyBtn}
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
              {waiting.length > 0 && !current && (
                <p className="dq-hint">{txt.waitingTip}</p>
              )}
            </section>
          </div>

          {/* ---- Cột phải: Đã khám gần đây ---- */}
          <aside className="dq-side">
            <section className="dq-card">
              <div className="dq-card-head">
                <h4><Clock size={17} strokeWidth={2} /> {txt.doneTitle} <span className="dq-count">{done.length}</span></h4>
              </div>
              {done.length === 0 ? (
                <p className="dq-empty">{txt.doneEmpty}</p>
              ) : (
                <ul className="dq-done">
                  {done.map((t) => {
                    const dur = actualMinutes(t.startedAt, t.finishedAt);
                    return (
                      <li key={t.id}>
                        <span className="dq-done-no">{t.displayNo}</span>
                        <div className="dq-done-info">
                          <b>{t.patientName || txt.patientFallback}</b>
                          <small>
                            {formatHm(t.startedAt)} – {formatHm(t.finishedAt)}
                            {dur !== null ? ` · ${txt.durationMin(dur)}` : ""}
                          </small>
                        </div>
                        <CheckCircle2 size={15} strokeWidth={2} className="dq-done-ok" />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </aside>
        </div>

        {/* ---- Modal Hoàn thành ca khám ---- */}
        <Modal show={!!finishing} onHide={() => setFinishing(null)} centered size="lg" className="dq-finish" dialogClassName="dq-modal">
          <Modal.Header closeButton>
            <Modal.Title className="dq-modal-title">
              <ClipboardCheck size={18} strokeWidth={2.2} /> {txt.finishTitle(finishing ? finishing.displayNo : "")}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {finishing && (
              <div className="dq-modal-summary">
                <span className="dq-ms-no">{finishing.displayNo}</span>
                <div className="dq-ms-info">
                  <b>{finishing.patientName || txt.patientFallback}</b>
                  <small>
                    {[
                      ageFromDob(finishing.dateOfBirth) !== null ? txt.ageYears(ageFromDob(finishing.dateOfBirth)) : null,
                      finishing.gender ? (txt.gender[finishing.gender] || finishing.gender) : null,
                      finishing.note ? `${txt.notePrefix}: ${finishing.note}` : null,
                    ].filter(Boolean).join(" · ")}
                  </small>
                </div>
              </div>
            )}
            <p className="dq-modal-hint">{txt.finishHint}</p>

            <div className="row g-3">
              <div className="col-md-6">
                <label className="dq-flabel">{txt.diagnosis}</label>
                <textarea className="form-control" rows={2} placeholder={txt.diagnosisPh} value={form.diagnosis} onChange={(e) => setField("diagnosis", e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="dq-flabel">{txt.clinicalExam}</label>
                <textarea className="form-control" rows={2} placeholder={txt.clinicalExamPh} value={form.clinicalExam} onChange={(e) => setField("clinicalExam", e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="dq-flabel">{txt.conclusion}</label>
                <textarea className="form-control" rows={2} placeholder={txt.conclusionPh} value={form.conclusion} onChange={(e) => setField("conclusion", e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="dq-flabel">{txt.advice}</label>
                <textarea className="form-control" rows={2} placeholder={txt.advicePh} value={form.advice} onChange={(e) => setField("advice", e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="dq-flabel">{txt.allergy}</label>
                <input className="form-control" placeholder={txt.allergyPh} value={form.allergy} onChange={(e) => setField("allergy", e.target.value)} />
              </div>
              <div className="col-md-6">
                <label className="dq-flabel">{txt.examFee}</label>
                <input className="form-control" inputMode="numeric" value={form.examFee} onChange={(e) => setField("examFee", e.target.value.replace(/[^0-9]/g, ""))} />
              </div>
            </div>

            <div className="dq-rx-head">
              <h6><Pill size={16} strokeWidth={2} /> {txt.prescriptionTitle}</h6>
              {medicines.length > 0 && (
                <select
                  className="form-control dq-med-picker"
                  value=""
                  onChange={(e) => { if (e.target.value) quickAddMedicine(e.target.value); }}
                >
                  <option value="">{txt.quickAddMed}</option>
                  {medicines.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.name}{m.price ? ` — ${Number(m.price).toLocaleString("vi-VN")} đ` : ""}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <datalist id="dq-med-list">
              {medicines.map((m) => <option key={m.id} value={m.name} />)}
            </datalist>

            {form.lines.map((l, i) => (
              <div className="row g-2 mb-2 dq-line" key={i}>
                <div className="col-md-4">
                  <input className="form-control" list="dq-med-list" placeholder={txt.medNamePh} value={l.name} onChange={(e) => setLine(i, "name", e.target.value)} />
                </div>
                <div className="col-md-1">
                  <input className="form-control" placeholder={txt.medQtyPh} inputMode="numeric" value={l.quantity} onChange={(e) => setLine(i, "quantity", e.target.value.replace(/[^0-9]/g, ""))} />
                </div>
                <div className="col-md-2">
                  <input className="form-control" placeholder={txt.medPricePh} inputMode="numeric" value={l.price} onChange={(e) => setLine(i, "price", e.target.value.replace(/[^0-9]/g, ""))} />
                </div>
                <div className="col-md-2">
                  <input className="form-control" placeholder={txt.medDosagePh} value={l.dosage} onChange={(e) => setLine(i, "dosage", e.target.value)} />
                </div>
                <div className="col-md-2">
                  <input className="form-control" placeholder={txt.medNotePh} value={l.note} onChange={(e) => setLine(i, "note", e.target.value)} />
                </div>
                <div className="col-md-1 d-flex align-items-center">
                  <Button size="sm" variant="outline-danger" onClick={() => removeLine(i)} title={txt.removeLineTip}>
                    <Trash2 size={14} strokeWidth={2} />
                  </Button>
                </div>
              </div>
            ))}

            <div className="dq-rx-foot">
              <Button size="sm" variant="outline-primary" className="dq-btn-ico" onClick={addLine}>
                <Plus size={14} strokeWidth={2.2} /> {txt.addMedBtn}
              </Button>
              <div className="dq-cost-summary">
                <span>{txt.sumExamFee}: <b>{examFeeNum !== null ? `${examFeeNum.toLocaleString("vi-VN")} đ` : txt.sumExamFeeDefault}</b></span>
                <span>{txt.sumMedTotal}: <b>{medicineTotal.toLocaleString("vi-VN")} đ</b></span>
                {examFeeNum !== null && (
                  <span className="dq-cost-total">{txt.sumGrandTotal}: <b>{(examFeeNum + medicineTotal).toLocaleString("vi-VN")} đ</b></span>
                )}
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setFinishing(null)}>{txt.backBtn}</Button>
            <Button variant="primary" disabled={busy} onClick={submitFinish}>{txt.submitFinishBtn}</Button>
          </Modal.Footer>
        </Modal>

        {/* ---- Modal Ưu tiên khẩn cấp ---- */}
        <Modal show={!!emergency} onHide={() => setEmergency(null)} centered dialogClassName="dq-modal dq-emg-modal">
          <Modal.Header closeButton>
            <Modal.Title className="dq-modal-title emg">
              <Siren size={18} strokeWidth={2.2} /> {txt.emgModalTitle(emergency ? emergency.displayNo : "")}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <p className="dq-modal-hint">{txt.emgModalDesc}</p>
            <div className="dq-presets">
              <div className="dq-presets-label">{txt.emgQuickLabel}</div>
              <div className="dq-presets-list">
                {txt.presets.map((p) => {
                  const active = reason.toLowerCase().includes(p.toLowerCase());
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`dq-preset-chip ${active ? "on" : ""}`}
                      onClick={() => appendPreset(p)}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>
            <label className="dq-flabel">{txt.emgReasonLabel}</label>
            <textarea
              className="form-control"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={txt.emgPlaceholder}
              autoFocus
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setEmergency(null)}>{txt.cancelBtn}</Button>
            <Button variant="danger" onClick={submitEmergency}>{txt.confirmEmgBtn}</Button>
          </Modal.Footer>
        </Modal>

        <MedicalSummaryModal
          isOpenModal={!!summaryTarget}
          dataModal={summaryTarget || {}}
          closeSummaryModal={() => setSummaryTarget(null)}
        />
      </div>
    </div>
  );
}
