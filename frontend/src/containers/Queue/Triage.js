import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useSelector } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  FileText,
  QrCode,
  RefreshCw,
  Search,
  ShieldAlert,
  Siren,
  Star,
  Stethoscope,
  Users,
} from "lucide-react";
import queueApi from "../../services/queueServices";
import { errorText, formatHm } from "./queueUtils";
import { getTriageText } from "./triageI18n";
import "./Triage.scss";

const POLL_MS = 10000;
const LONG_WAIT_MIN = 30;

/** Phút đã chờ kể từ lúc check-in. */
const waitedMin = (iso, now) => (iso ? Math.max(0, Math.round((now - new Date(iso).getTime()) / 60000)) : null);

/** Tính tuổi tròn từ YYYY-MM-DD. */
const ageFromDob = (dob) => {
  if (!dob || !/^\d{4}-\d{2}-\d{2}/.test(String(dob))) return null;
  const d = new Date(`${String(dob).slice(0, 10)}T00:00:00+07:00`);
  if (Number.isNaN(d.getTime()) || d.getTime() > Date.now()) return null;
  return Math.max(0, Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 3600 * 1000)));
};

const waitTone = (m) => {
  if (m === null || m === undefined) return "neutral";
  if (m <= 15) return "low";
  if (m <= LONG_WAIT_MIN) return "mid";
  return "high";
};

/** Phân loại khẩn cấp (điều dưỡng/bác sĩ): /triage */
export default function Triage() {
  const userInfo = useSelector((s) => s.user.userInfo);
  const language = useSelector((s) => (s.app && s.app.language) || "vi");
  const lang = language === "en" ? "en" : "vi";
  const txt = useMemo(() => getTriageText(lang), [lang]);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [filter, setFilter] = useState("");
  const [roomFilter, setRoomFilter] = useState("ALL");
  const [levelFilter, setLevelFilter] = useState("ALL"); // ALL | EMERGENCY | PRIORITY | LONG_WAIT
  const [target, setTarget] = useState(null);
  const [reason, setReason] = useState("");
  const loadingRef = useRef(false);

  const load = useCallback(async () => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    setLoading(true);
    const res = await queueApi.triage();
    loadingRef.current = false;
    setLoading(false);
    if (res.ok) {
      setData(res.data);
      setError("");
    } else setError(errorText(res));
  }, []);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(t); }, []);

  const allRooms = useMemo(() => (data && Array.isArray(data.rooms) ? data.rooms : []), [data]);

  const stats = useMemo(() => {
    let total = 0;
    let emergency = 0;
    let priority = 0;
    let longWait = 0;
    for (const r of allRooms) {
      for (const t of r.tickets) {
        total += 1;
        if (t.priority === "EMERGENCY") emergency += 1;
        else if (t.priority === "PRIORITY") priority += 1;
        const w = waitedMin(t.checkInAt, now);
        if (w !== null && w > LONG_WAIT_MIN) longWait += 1;
      }
    }
    return { total, emergency, priority, longWait };
  }, [allRooms, now]);

  const filteredRooms = useMemo(() => {
    const q = filter.trim().toLowerCase();
    return allRooms
      .filter((r) => roomFilter === "ALL" || String(r.room.id) === String(roomFilter))
      .map((r) => ({
        ...r,
        tickets: r.tickets.filter((t) => {
          if (levelFilter === "EMERGENCY" && t.priority !== "EMERGENCY") return false;
          if (levelFilter === "PRIORITY" && t.priority !== "PRIORITY") return false;
          if (levelFilter === "LONG_WAIT") {
            const w = waitedMin(t.checkInAt, now);
            if (w === null || w <= LONG_WAIT_MIN) return false;
          }
          if (!q) return true;
          return (
            String(t.displayNo || "").toLowerCase().includes(q) ||
            String(t.patientName || "").toLowerCase().includes(q) ||
            String(t.phoneNumber || "").toLowerCase().includes(q) ||
            String((t.doctor && t.doctor.name) || "").toLowerCase().includes(q) ||
            String(t.note || "").toLowerCase().includes(q)
          );
        }),
      }))
      .filter((r) => r.tickets.length > 0);
  }, [allRooms, roomFilter, levelFilter, filter, now]);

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

  const submit = async () => {
    if (!reason.trim()) {
      toast.warn(txt.warnReason);
      return;
    }
    if (busy || !target) return;
    const t = target;
    setBusy(true);
    const res = await queueApi.emergency(t.id, reason.trim());
    setBusy(false);
    if (res.ok) {
      toast.success(txt.escalatedOk(t.displayNo));
      setTarget(null);
      setReason("");
    } else toast.error(errorText(res));
    load();
  };

  if (!userInfo || !userInfo.id) {
    return <div className="tr-shell"><div className="tr-page"><p>{txt.needLogin}</p></div></div>;
  }

  const hasActiveFilter = !!filter.trim() || roomFilter !== "ALL" || levelFilter !== "ALL";
  const targetAge = target ? ageFromDob(target.dateOfBirth) : null;

  return (
    <div className="tr-shell">
      <div className="tr-page">
        <div className="tr-hero">
          <div className="tr-hero-left">
            <div className="tr-hero-icon"><Siren size={23} strokeWidth={2} /></div>
            <div>
              <h2>{txt.heroTitle}</h2>
              <p>{txt.heroSub}</p>
            </div>
          </div>

          <div className="tr-hero-actions">
            {data && data.generatedAt && (
              <span className="tr-updated">{txt.updatedAt(formatHm(data.generatedAt))}</span>
            )}
            <Link to="/reception" className="tr-action-btn ghost">
              <QrCode size={15} strokeWidth={2} /> {txt.checkinLink}
            </Link>
            <button type="button" className="tr-action-btn" onClick={load} disabled={loading}>
              <RefreshCw size={15} strokeWidth={2} className={loading ? "tr-spin" : ""} /> {txt.refresh}
            </button>
          </div>
        </div>

        <div className="tr-kpis">
          <button
            type="button"
            className={`tr-kpi total ${levelFilter === "ALL" ? "on" : ""}`}
            onClick={() => setLevelFilter("ALL")}
          >
            <span className="tr-kpi-ico"><Users size={20} strokeWidth={2} /></span>
            <div>
              <b>{stats.total}</b>
              <span>{txt.kpiTotal}</span>
            </div>
          </button>

          <button
            type="button"
            className={`tr-kpi emg ${stats.emergency > 0 ? "is-alert" : ""} ${levelFilter === "EMERGENCY" ? "on" : ""}`}
            onClick={() => setLevelFilter((v) => (v === "EMERGENCY" ? "ALL" : "EMERGENCY"))}
          >
            <span className="tr-kpi-ico"><Siren size={20} strokeWidth={2} /></span>
            <div>
              <b>{stats.emergency}</b>
              <span>{txt.kpiEmergency}</span>
            </div>
          </button>

          <button
            type="button"
            className={`tr-kpi pri ${levelFilter === "PRIORITY" ? "on" : ""}`}
            onClick={() => setLevelFilter((v) => (v === "PRIORITY" ? "ALL" : "PRIORITY"))}
          >
            <span className="tr-kpi-ico"><Star size={20} strokeWidth={2} /></span>
            <div>
              <b>{stats.priority}</b>
              <span>{txt.kpiPriority}</span>
            </div>
          </button>

          <button
            type="button"
            className={`tr-kpi wait ${stats.longWait > 0 ? "is-alert" : ""} ${levelFilter === "LONG_WAIT" ? "on" : ""}`}
            onClick={() => setLevelFilter((v) => (v === "LONG_WAIT" ? "ALL" : "LONG_WAIT"))}
          >
            <span className="tr-kpi-ico"><Clock size={20} strokeWidth={2} /></span>
            <div>
              <b>{stats.longWait}</b>
              <span>{txt.kpiLongWait}</span>
            </div>
          </button>
        </div>

        <div className="tr-callout">
          <ShieldAlert size={16} strokeWidth={2} />
          <span>{txt.auditBanner}</span>
        </div>

        <div className="tr-toolbar">
          <div className="tr-search-wrap">
            <Search size={16} strokeWidth={2} className="tr-search-ico" />
            <input
              className="form-control tr-search"
              placeholder={txt.searchPh}
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            />
          </div>

          <div className="tr-pills">
            <button type="button" className={levelFilter === "ALL" ? "on" : ""} onClick={() => setLevelFilter("ALL")}>
              {txt.filterAll}
            </button>
            <button type="button" className={levelFilter === "EMERGENCY" ? "on emg" : ""} onClick={() => setLevelFilter("EMERGENCY")}>
              {txt.filterEmergency} ({stats.emergency})
            </button>
            <button type="button" className={levelFilter === "PRIORITY" ? "on pri" : ""} onClick={() => setLevelFilter("PRIORITY")}>
              {txt.filterPriority} ({stats.priority})
            </button>
            <button type="button" className={levelFilter === "LONG_WAIT" ? "on wait" : ""} onClick={() => setLevelFilter("LONG_WAIT")}>
              {txt.filterLongWait} ({stats.longWait})
            </button>
          </div>
        </div>

        {allRooms.length > 1 && (
          <div className="tr-room-tabs">
            <button
              type="button"
              className={roomFilter === "ALL" ? "on" : ""}
              onClick={() => setRoomFilter("ALL")}
            >
              <Building2 size={14} strokeWidth={2} /> {txt.allRooms} ({stats.total})
            </button>
            {allRooms.map((r) => (
              <button
                key={r.room.id}
                type="button"
                className={String(roomFilter) === String(r.room.id) ? "on" : ""}
                onClick={() => setRoomFilter(String(r.room.id))}
              >
                <span className="tr-rt-code">{r.room.code || `#${r.room.id}`}</span>
                {r.room.name} ({r.tickets.length})
              </button>
            ))}
          </div>
        )}

        {error && (
          <div className="tr-error">
            <AlertTriangle size={16} strokeWidth={2} /> <span>{error}</span>
          </div>
        )}

        {data && filteredRooms.length === 0 && (
          <div className="tr-empty-card">
            <CheckCircle2 size={32} strokeWidth={1.6} />
            <p>{hasActiveFilter ? txt.emptyMatch : txt.emptyWaiting}</p>
          </div>
        )}

        {filteredRooms.map((r) => {
          const emgCount = r.tickets.filter((t) => t.priority === "EMERGENCY").length;
          return (
            <section className="tr-room" key={r.room.id}>
              <div className="tr-room-head">
                <div className="tr-room-title">
                  {r.room.code && <span className="tr-room-code">{r.room.code}</span>}
                  <h4>{r.room.name || r.room.code}</h4>
                  {r.room.floor !== null && r.room.floor !== undefined && (
                    <span className="tr-room-floor">{txt.floorPrefix} {r.room.floor}</span>
                  )}
                </div>
                <div className="tr-room-badges">
                  {emgCount > 0 && (
                    <span className="tr-badge emg">
                      <Siren size={12} strokeWidth={2.2} /> {txt.emergencyBadge(emgCount)}
                    </span>
                  )}
                  <span className="tr-badge neutral">{txt.waitingBadge(r.tickets.length)}</span>
                </div>
              </div>

              <div className="tr-table-wrap">
                <table className="tr-table">
                  <thead>
                    <tr>
                      <th style={{ width: 115 }}>{txt.colNo}</th>
                      <th>{txt.colPatient}</th>
                      <th style={{ width: 220 }}>{txt.colDoctorSource}</th>
                      <th style={{ width: 120 }}>{txt.colWaited}</th>
                      <th style={{ width: 165 }}>{txt.colEstCall}</th>
                      <th style={{ width: 165, textAlign: "right" }}>{txt.colAction}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {r.tickets.map((t) => {
                      const emg = t.priority === "EMERGENCY";
                      const w = waitedMin(t.checkInAt, now);
                      const age = ageFromDob(t.dateOfBirth);
                      const metaParts = [
                        age !== null ? txt.ageYears(age) : null,
                        t.gender ? (txt.gender[t.gender] || t.gender) : null,
                        t.phoneNumber || null,
                      ].filter(Boolean);
                      const reasonHint = t.priorityReason ? txt.reasonLabel[t.priorityReason] : "";

                      return (
                        <tr key={t.id} className={emg ? "emg" : ""}>
                          <td className="tr-no">{t.displayNo}</td>
                          <td>
                            <div className="tr-pat-line">
                              <b>{t.patientName || "—"}</b>
                              {t.priority !== "NORMAL" && (
                                <span className={`tr-pri ${t.priority}`} title={reasonHint}>
                                  {txt.priority[t.priority] || t.priority}
                                </span>
                              )}
                            </div>
                            {(metaParts.length > 0 || reasonHint) && (
                              <div className="tr-pat-meta">
                                {metaParts.join(" · ")}
                                {metaParts.length > 0 && reasonHint ? " · " : ""}
                                {reasonHint && <span className="tr-reason-tag">{reasonHint}</span>}
                              </div>
                            )}
                            {t.note && (
                              <div className={`tr-pat-note ${emg ? "emg" : ""}`}>
                                <FileText size={12} strokeWidth={2} />
                                <span>
                                  <b>{emg ? txt.emgNotePrefix : txt.notePrefix}:</b> {t.note}
                                </span>
                              </div>
                            )}
                          </td>
                          <td>
                            <div className="tr-doc-line">
                              <Stethoscope size={13} strokeWidth={2} />
                              <span>{(t.doctor && t.doctor.name) || "—"}</span>
                            </div>
                            <span className={`tr-src-tag ${t.source === "WALK_IN" ? "walkin" : "booked"}`}>
                              {txt.source[t.source] || t.source}
                            </span>
                          </td>
                          <td>
                            <span className={`tr-wait-pill ${waitTone(w)}`}>
                              {txt.formatWait(w)}
                            </span>
                          </td>
                          <td>
                            {t.estimatedStartAt ? (
                              <div className="tr-est">
                                <b>{formatHm(t.estimatedStartAt)}</b>
                                <small>{txt.estWaitShort(t.estimatedWaitMin)}</small>
                              </div>
                            ) : "—"}
                          </td>
                          <td style={{ textAlign: "right" }}>
                            {emg ? (
                              <span className="tr-done">
                                <CheckCircle2 size={15} strokeWidth={2.2} /> {txt.alreadyEmergency}
                              </span>
                            ) : (
                              <button
                                type="button"
                                className="tr-emg-btn"
                                disabled={busy}
                                onClick={() => { setTarget(t); setReason(""); }}
                              >
                                <Siren size={14} strokeWidth={2.2} /> {txt.escalateBtn}
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}

        <Modal show={!!target} onHide={() => setTarget(null)} centered dialogClassName="tr-modal">
          <Modal.Header closeButton>
            <Modal.Title className="tr-modal-title">
              <Siren size={18} strokeWidth={2.2} /> {txt.modalTitle(target ? target.displayNo : "")}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {target && (
              <div className="tr-modal-summary">
                <div className="tr-ms-no">{target.displayNo}</div>
                <div className="tr-ms-info">
                  <b>{target.patientName || "—"}</b>
                  <small>
                    {[
                      targetAge !== null ? txt.ageYears(targetAge) : null,
                      target.gender ? (txt.gender[target.gender] || target.gender) : null,
                      target.room && target.room.name ? `${txt.modalRoom}: ${target.room.name}` : null,
                      target.doctor && target.doctor.name ? `${txt.modalDoctor}: ${target.doctor.name}` : null,
                    ].filter(Boolean).join(" · ")}
                  </small>
                </div>
              </div>
            )}
            <p className="tr-modal-desc">
              {target && target.patientName ? <b>{target.patientName}</b> : null} {txt.modalDesc}
            </p>

            <div className="tr-presets">
              <div className="tr-presets-label">{txt.modalQuickLabel}</div>
              <div className="tr-presets-list">
                {txt.presets.map((p) => {
                  const active = reason.toLowerCase().includes(p.toLowerCase());
                  return (
                    <button
                      key={p}
                      type="button"
                      className={`tr-preset-chip ${active ? "on" : ""}`}
                      onClick={() => appendPreset(p)}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            <label className="tr-reason-label">{txt.modalReasonLabel}</label>
            <textarea
              className="form-control"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder={txt.modalPlaceholder}
              autoFocus
            />
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setTarget(null)}>{txt.cancelBtn}</Button>
            <Button variant="danger" disabled={busy} onClick={submit}>
              {busy ? txt.confirming : txt.confirmBtn}
            </Button>
          </Modal.Footer>
        </Modal>
      </div>
    </div>
  );
}
