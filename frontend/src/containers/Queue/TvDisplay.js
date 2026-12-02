import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch } from "react-redux";
import { Link, Redirect, useHistory, useLocation, useParams } from "react-router-dom";
import queueApi from "../../services/queueServices";
import { postLogout } from "../../services/userServices";
import { processLogout } from "../../store/actions";
import useQueueSocket from "../../hooks/useQueueSocket";
import { formatClock } from "./queueUtils";
import "./TvDisplay.scss";

/**
 * Màn hình TV sảnh: /tv/:roomId
 *  - Hiển thị số đang gọi + 5 số kế tiếp (KHÔNG có tên bệnh nhân).
 *  - Chuông + đọc loa tiếng Việt khi nhận TICKET_CALLED. Trình duyệt chặn tự phát âm thanh nên phải bấm
 *    "Kích hoạt loa" một lần; không có giọng vi-VN thì chỉ phát chuông và hiển thị lớn (vẫn nhìn thấy số).
 *  - Mất socket thì tự tải lại định kỳ (dự phòng).
 */

const POLL_MS = 15000;
const SPEAK_REPEAT = 2;
const LAST_ROOM_KEY = "tv.lastRoomId";

// Ghi nhớ phòng đã mở để lần sau thiết bị TV tự vào đúng phòng.
const readLastRoom = () => { try { return window.localStorage.getItem(LAST_ROOM_KEY); } catch (e) { return null; } };
const saveLastRoom = (id) => { try { window.localStorage.setItem(LAST_ROOM_KEY, String(id)); } catch (e) { /* bỏ qua */ } };

function chime() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return Promise.resolve();
  const ctx = new Ctx();
  const tone = (freq, start, dur) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "sine";
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ctx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + start + 0.03);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    o.connect(g);
    g.connect(ctx.destination);
    o.start(ctx.currentTime + start);
    o.stop(ctx.currentTime + start + dur + 0.05);
  };
  tone(880, 0, 0.45);
  tone(660, 0.5, 0.6);
  return new Promise((r) => setTimeout(() => { ctx.close().catch(() => {}); r(); }, 1300));
}

const pickVietnameseVoice = () => {
  if (!window.speechSynthesis) return null;
  const voices = window.speechSynthesis.getVoices() || [];
  return voices.find((v) => /^vi/i.test(v.lang)) || null;
};

export default function TvDisplay() {
  const { roomId } = useParams();
  const history = useHistory();
  const location = useLocation();
  const dispatch = useDispatch();

  const handleLogout = async () => {
    try { await postLogout(); } catch (e) { /* bỏ qua */ }
    dispatch(processLogout());
  };
  const [typedRoom, setTypedRoom] = useState("");
  const [display, setDisplay] = useState(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());
  const [audioOn, setAudioOn] = useState(false);
  const [voiceOk, setVoiceOk] = useState(true);
  const [flash, setFlash] = useState(null); // displayNo vừa được gọi (nhấp nháy)
  const [rooms, setRooms] = useState([]);

  const audioOnRef = useRef(false);
  const queueRef = useRef([]);
  const playingRef = useRef(false);
  const seenRef = useRef(new Set());

  /* ---- tải dữ liệu ---- */
  const load = useCallback(async () => {
    if (!roomId) return;
    const res = await queueApi.roomDisplay(roomId);
    if (res.ok) { setDisplay(res.data); setError(""); } else setError(res.message);
  }, [roomId]);

  useEffect(() => { if (roomId) saveLastRoom(roomId); }, [roomId]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { const t = setInterval(load, POLL_MS); return () => clearInterval(t); }, [load]);
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  useEffect(() => {
    if (roomId) return;
    queueApi.listRooms().then((r) => { if (r.ok) { setRooms(r.data || []); setError(""); } else setError(r.message); });
  }, [roomId]);

  /* ---- giọng đọc ---- */
  useEffect(() => {
    if (!window.speechSynthesis) { setVoiceOk(false); return undefined; }
    const check = () => setVoiceOk(!!pickVietnameseVoice());
    check();
    window.speechSynthesis.addEventListener("voiceschanged", check);
    return () => window.speechSynthesis.removeEventListener("voiceschanged", check);
  }, []);

  const speakOnce = (text) => new Promise((resolve) => {
    const voice = pickVietnameseVoice();
    if (!window.speechSynthesis || !voice) return resolve();
    const u = new SpeechSynthesisUtterance(text);
    u.lang = "vi-VN";
    u.voice = voice;
    u.rate = 0.9;
    u.onend = resolve;
    u.onerror = resolve;
    window.speechSynthesis.speak(u);
  });

  const drain = useCallback(async () => {
    if (playingRef.current) return;
    playingRef.current = true;
    while (queueRef.current.length && audioOnRef.current) {
      const item = queueRef.current.shift();
      await chime();
      for (let i = 0; i < SPEAK_REPEAT; i += 1) {
        await speakOnce(item.announce);
        await new Promise((r) => setTimeout(r, 700));
      }
    }
    playingRef.current = false;
  }, []);

  const onCalled = useCallback((p) => {
    if (!p) return;
    setFlash(p.displayNo);
    setTimeout(() => setFlash((f) => (f === p.displayNo ? null : f)), 8000);
    // Chống phát trùng khi nhận cùng lần gọi hai lần (ví dụ kết nối lại)
    const key = `${p.displayNo}#${p.callCount}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);
    queueRef.current.push({ announce: p.announce });
    drain();
  }, [drain]);

  const { connected } = useQueueSocket({
    roomId,
    handlers: {
      QUEUE_UPDATED: (snap) => { setDisplay(snap); setError(""); },
      TICKET_CALLED: onCalled,
      ERROR: (e) => setError((e && e.message) || "Lỗi kết nối"),
    },
  });

  const enableAudio = async () => {
    audioOnRef.current = true;
    setAudioOn(true);
    await chime(); // mở khoá AudioContext bằng thao tác của người dùng
    if (window.speechSynthesis) { // phát một câu rất ngắn để mở khoá speechSynthesis
      const u = new SpeechSynthesisUtterance("Đã bật loa gọi số");
      u.lang = "vi-VN";
      const v = pickVietnameseVoice();
      if (v) u.voice = v;
      window.speechSynthesis.speak(u);
    }
  };

  /* ---- chưa chọn phòng ---- */
  if (!roomId) {
    const last = readLastRoom();
    const forcePick = /[?&]chon=1/.test(location.search);
    if (!forcePick && last && /^\d+$/.test(last)) return <Redirect to={`/tv/${last}`} />;
    const go = (e) => { e.preventDefault(); if (/^\d+$/.test(typedRoom.trim())) history.push(`/tv/${typedRoom.trim()}`); };
    const activeRooms = rooms.filter((r) => r.isActive !== false && r.isActive !== 0);
    return (
      <div className="tv-page tv-picker">
        <h1>Chọn phòng khám cho màn hình TV</h1>
        {error && <p className="tv-error">{error}</p>}
        {activeRooms.length > 0 && (
          <ul className="tv-room-list">
            {activeRooms.map((r) => (
              <li key={r.id}>
                <Link to={`/tv/${r.id}`}>
                  [{r.code || r.id}] {r.name}{r.floor !== null && r.floor !== undefined ? ` – tầng ${r.floor}` : ""}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!error && activeRooms.length === 0 && <p>Chưa có phòng nào. Quản trị viên cần tạo phòng khám trước.</p>}
        <form onSubmit={go} className="tv-picker-form">
          <label>Hoặc nhập mã phòng (số): <input value={typedRoom} onChange={(e) => setTypedRoom(e.target.value)} inputMode="numeric" /></label>
          <button>Mở</button>
          <small>Phòng đã mở sẽ được nhớ cho lần sau; muốn đổi phòng, mở /tv?chon=1.</small>
        </form>
        <button type="button" className="tv-switch-btn tv-picker-logout" onClick={handleLogout}>Đăng xuất</button>
      </div>
    );
  }

  const serving = display ? display.serving : [];
  const next = display ? display.next : [];
  const main = serving[0];

  return (
    <div className="tv-page">
      <header className="tv-head">
        <div className="tv-room">{display ? display.room.name : "…"}</div>
        <div className="tv-clock">{formatClock(now)}</div>
        <div className="tv-head-actions">
          <div className={`tv-conn ${connected ? "on" : "off"}`}>{connected ? "Trực tiếp" : "Mất kết nối – tự tải lại"}</div>
          <Link className="tv-switch-btn" to="/tv?chon=1">Đổi phòng</Link>
          <button type="button" className="tv-switch-btn" onClick={handleLogout}>Đăng xuất</button>
        </div>
      </header>

      {error && <div className="tv-error">{error}</div>}

      <main className="tv-main">
        <section className={`tv-serving ${flash && main && flash === main.displayNo ? "flash" : ""}`}>
          <div className="tv-label">MỜI SỐ</div>
          <div className="tv-number">{main ? main.displayNo : "—"}</div>
          <div className="tv-sub">{main ? (main.status === "IN_PROGRESS" ? "Đang khám" : `Vào gặp bác sĩ ${main.doctorName}`) : "Chưa có số được gọi"}</div>
          {serving.length > 1 && (
            <div className="tv-others">Đang khám/gọi thêm: {serving.slice(1).map((s) => s.displayNo).join(", ")}</div>
          )}
        </section>

        <aside className="tv-next">
          <div className="tv-label">SỐ KẾ TIẾP</div>
          {next.length === 0 && <div className="tv-empty">Không có người chờ</div>}
          <ol>
            {next.map((n) => <li key={n.ticketId}>{n.displayNo}</li>)}
          </ol>
        </aside>
      </main>

      <footer className="tv-foot">
        {!audioOn ? (
          <button className="tv-audio-btn" onClick={enableAudio}>🔊 Kích hoạt loa gọi số (bấm 1 lần)</button>
        ) : (
          <span className="tv-audio-on">
            Loa đã bật{voiceOk ? "" : " – máy này không có giọng tiếng Việt, chỉ phát chuông và hiển thị số"}
          </span>
        )}
      </footer>
    </div>
  );
}
