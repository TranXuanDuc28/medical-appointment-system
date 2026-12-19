import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Redirect, useHistory, useLocation, useParams } from "react-router-dom";
import { ArrowLeftRight, HeartPulse, LogOut, Monitor, Users, Volume2 } from "lucide-react";
import queueApi from "../../services/queueServices";
import { postLogout } from "../../services/userServices";
import { changeLanguage, processLogout } from "../../store/actions";
import useQueueSocket from "../../hooks/useQueueSocket";
import { formatClock } from "./queueUtils";
import "./TvDisplay.scss";

const TV_TEXT = {
  vi: {
    brandName: "Bệnh viện Quốc tế Life Care",
    brandSub: "Hệ thống hiển thị hàng đợi phòng chờ",
    pickTitle: "Chọn phòng khám cho màn hình TV",
    floor: (f) => `Tầng ${f}`,
    emptyRooms: "Chưa có phòng nào. Quản trị viên cần tạo phòng khám trước.",
    enterRoomId: "Hoặc nhập ID phòng:",
    roomIdPh: "VD: 1",
    openScreen: "Mở màn hình",
    pickHint: "Phòng đã mở sẽ được nhớ cho lần sau; muốn đổi phòng, mở /tv?chon=1.",
    logout: "Đăng xuất",
    switchRoom: "Đổi phòng",
    live: "Trực tiếp",
    offline: "Mất kết nối – tự tải lại",
    connErr: "Lỗi kết nối",
    callingLabel: "MỜI SỐ THỨ TỰ",
    inProgress: "Đang khám trong phòng",
    inviteDoc: (doc) => `Xin mời vào gặp bác sĩ ${doc}`,
    noCalled: "Chưa có số được gọi",
    idleGuide: "Quý khách vui lòng chú ý theo dõi màn hình và lắng nghe loa thông báo khi đến lượt",
    othersServing: (list) => `Đang khám/gọi thêm: ${list}`,
    nextLabel: "SỐ KẾ TIẾP",
    waitingCount: (n) => `${n} chờ`,
    emptyNext: "Không có người chờ",
    emptyNextSub: "Danh sách tự cập nhật khi có bệnh nhân mới",
    footInfo: "Bệnh viện Quốc tế Life Care · Vui lòng chuẩn bị phiếu số thứ tự khi đến lượt · Hotline: 1900-2805",
    enableAudio: "Kích hoạt loa gọi số (bấm 1 lần)",
    voiceServer: "Loa tiếng Việt đã bật",
    voiceBrowser: "Loa tiếng Việt đã bật (giọng trình duyệt)",
    voiceChime: "Loa đã bật – không kết nối được giọng tiếng Việt, chỉ phát chuông",
    speaking: "Đang đọc…",
    repeatNo: "Đọc lại số",
    testAudio: "Thử loa",
  },
  en: {
    brandName: "Life Care International Hospital",
    brandSub: "Waiting Room Queue Display System",
    pickTitle: "Select Clinic Room for Lobby TV",
    floor: (f) => `Floor ${f}`,
    emptyRooms: "No active rooms yet. An administrator must create clinic rooms first.",
    enterRoomId: "Or enter Room ID:",
    roomIdPh: "e.g., 1",
    openScreen: "Open Display",
    pickHint: "The selected room is remembered automatically; open /tv?chon=1 to switch rooms.",
    logout: "Logout",
    switchRoom: "Switch Room",
    live: "Live",
    offline: "Disconnected – auto-retrying",
    connErr: "Connection error",
    callingLabel: "CALLING TICKET NUMBER",
    inProgress: "Examination in progress",
    inviteDoc: (doc) => `Please proceed to Dr. ${doc}`,
    noCalled: "No ticket called yet",
    idleGuide: "Please watch the display and listen for the voice announcement when your number is called",
    othersServing: (list) => `Also serving/calling: ${list}`,
    nextLabel: "NEXT IN QUEUE",
    waitingCount: (n) => `${n} waiting`,
    emptyNext: "No patients waiting",
    emptyNextSub: "The queue updates automatically as patients check in",
    footInfo: "Life Care International Hospital · Please have your queue ticket ready when called · Hotline: 1900-2805",
    enableAudio: "Enable Voice Announcement (click once)",
    voiceServer: "Voice announcement active",
    voiceBrowser: "Voice announcement active (browser voice)",
    voiceChime: "Audio active – chime-only fallback mode",
    speaking: "Announcing…",
    repeatNo: "Repeat Call",
    testAudio: "Test Audio",
  },
};

const formatTvDate = (d, lang) => {
  try {
    const raw = d.toLocaleDateString(lang === "en" ? "en-US" : "vi-VN", {
      weekday: "long",
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
    return raw.charAt(0).toUpperCase() + raw.slice(1);
  } catch (e) {
    return "";
  }
};

/**
 * Màn hình TV sảnh: /tv/:roomId
 *  - Hiển thị số đang gọi + 5 số kế tiếp (KHÔNG có tên bệnh nhân).
 *  - Chuông + đọc loa tiếng Việt khi nhận TICKET_CALLED: ưu tiên âm thanh TTS tiếng Việt từ server
 *    (chạy trên mọi trình duyệt Windows/Chrome không cần cài gói giọng), tự dự phòng sang Web Speech API.
 *  - Mất socket thì tự tải lại định kỳ (dự phòng).
 */

const POLL_MS = 15000;
const SPEAK_REPEAT = 2;
const LAST_ROOM_KEY = "tv.lastRoomId";

// Ghi nhớ phòng đã mở để lần sau thiết bị TV tự vào đúng phòng.
const readLastRoom = () => { try { return window.localStorage.getItem(LAST_ROOM_KEY); } catch (e) { return null; } };
const saveLastRoom = (id) => { try { window.localStorage.setItem(LAST_ROOM_KEY, String(id)); } catch (e) { /* bỏ qua */ } };

const formatSpokenText = (raw) =>
  String(raw || "")
    .trim()
    .replace(/\b([A-Za-z]+)(\d+)-(\d+)\b/g, (_, p, a, b) => `${p} ${a.split("").join(" ")}, ${b.split("").join(" ")}`)
    .replace(/\b([A-Za-z]+)-(\d+)\b/g, (_, p, b) => `${p}, ${b.split("").join(" ")}`);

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
  const language = useSelector((s) => (s.app && s.app.language) || "vi");
  const lang = language === "en" ? "en" : "vi";
  const txt = TV_TEXT[lang];

  const [typedRoom, setTypedRoom] = useState("");
  const [display, setDisplay] = useState(null);
  const [error, setError] = useState("");
  const [now, setNow] = useState(new Date());
  const [audioOn, setAudioOn] = useState(false);
  const [voiceMode, setVoiceMode] = useState("server"); // server | browser | chime
  const [speaking, setSpeaking] = useState(false);
  const [flash, setFlash] = useState(null); // displayNo vừa được gọi (nhấp nháy)
  const [rooms, setRooms] = useState([]);

  const audioOnRef = useRef(false);
  const audioElRef = useRef(null);
  const queueRef = useRef([]);
  const playingRef = useRef(false);
  const seenRef = useRef(new Set());

  const handleLogout = async () => {
    try { await postLogout(); } catch (e) { /* bỏ qua */ }
    dispatch(processLogout());
  };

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

  /* ---- phát giọng nói tiếng Việt (ưu tiên server TTS, dự phòng trình duyệt) ---- */
  const speakViaServer = useCallback(async (text) => {
    try {
      const blob = await queueApi.ttsBlob(text);
      if (!(blob instanceof Blob) || blob.size === 0) return false;
      const url = URL.createObjectURL(blob);
      if (!audioElRef.current) audioElRef.current = new Audio();
      const el = audioElRef.current;
      return await new Promise((resolve) => {
        let settled = false;
        const finish = (ok) => {
          if (settled) return;
          settled = true;
          el.onended = null;
          el.onerror = null;
          URL.revokeObjectURL(url);
          resolve(ok);
        };
        const safety = setTimeout(() => finish(true), 15000);
        el.onended = () => { clearTimeout(safety); finish(true); };
        el.onerror = () => { clearTimeout(safety); finish(false); };
        el.src = url;
        const p = el.play();
        if (p && typeof p.catch === "function") {
          p.catch(() => { clearTimeout(safety); finish(false); });
        }
      });
    } catch (e) {
      return false;
    }
  }, []);

  const speakViaBrowser = useCallback((text) => new Promise((resolve) => {
    const voice = pickVietnameseVoice();
    if (!window.speechSynthesis || !voice) return resolve(false);
    const u = new SpeechSynthesisUtterance(formatSpokenText(text));
    u.lang = "vi-VN";
    u.voice = voice;
    u.rate = 0.92;
    u.onend = () => resolve(true);
    u.onerror = () => resolve(false);
    window.speechSynthesis.speak(u);
  }), []);

  const speakOnce = useCallback(async (text) => {
    const okServer = await speakViaServer(text);
    if (okServer) { setVoiceMode("server"); return true; }
    const okBrowser = await speakViaBrowser(text);
    if (okBrowser) { setVoiceMode("browser"); return true; }
    setVoiceMode("chime");
    return false;
  }, [speakViaServer, speakViaBrowser]);

  const drain = useCallback(async () => {
    if (playingRef.current) return;
    playingRef.current = true;
    setSpeaking(true);
    while (queueRef.current.length && audioOnRef.current) {
      const item = queueRef.current.shift();
      const repeat = item.repeat || SPEAK_REPEAT;
      await chime();
      for (let i = 0; i < repeat; i += 1) {
        await speakOnce(item.announce);
        if (i < repeat - 1) await new Promise((r) => setTimeout(r, 650));
      }
    }
    playingRef.current = false;
    setSpeaking(false);
  }, [speakOnce]);

  const onCalled = useCallback((p) => {
    if (!p) return;
    setFlash(p.displayNo);
    setTimeout(() => setFlash((f) => (f === p.displayNo ? null : f)), 8000);
    // Chống phát trùng khi nhận cùng lần gọi hai lần (ví dụ kết nối lại)
    const key = `${p.displayNo}#${p.callCount}`;
    if (seenRef.current.has(key)) return;
    seenRef.current.add(key);
    queueRef.current.push({ announce: p.announce, repeat: SPEAK_REPEAT });
    drain();
  }, [drain]);

  const { connected } = useQueueSocket({
    roomId,
    handlers: {
      QUEUE_UPDATED: (snap) => { setDisplay(snap); setError(""); },
      TICKET_CALLED: onCalled,
      ERROR: (e) => setError((e && e.message) || txt.connErr),
    },
  });

  const enableAudio = async () => {
    audioOnRef.current = true;
    setAudioOn(true);
    if (!audioElRef.current) audioElRef.current = new Audio();
    await chime(); // mở khoá AudioContext bằng thao tác của người dùng
    await speakOnce("Đã bật loa gọi số tiếng Việt");
  };

  const testVoice = () => {
    if (!audioOnRef.current) return;
    const cur = display && display.serving && display.serving[0];
    const roomName = (display && display.room && display.room.name) || "phòng khám";
    const text = cur
      ? `Xin mời bệnh nhân có số thứ tự ${cur.displayNo} vào ${roomName}${cur.doctorName ? ` gặp bác sĩ ${cur.doctorName}` : ""}.`
      : `Hệ thống loa gọi số ${roomName} đã sẵn sàng.`;
    queueRef.current.push({ announce: text, repeat: 1 });
    drain();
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
        <div className="tv-picker-brand">
          <span className="tv-brand-badge">
            <HeartPulse size={22} strokeWidth={2.2} />
          </span>
          <div>
            <div className="tv-picker-brand-name">{txt.brandName}</div>
            <div className="tv-picker-brand-sub">{txt.brandSub}</div>
          </div>
        </div>
        <h1><Monitor size={28} strokeWidth={2} /> {txt.pickTitle}</h1>
        {error && <p className="tv-error">{error}</p>}
        {activeRooms.length > 0 && (
          <ul className="tv-room-list">
            {activeRooms.map((r) => (
              <li key={r.id}>
                <Link to={`/tv/${r.id}`}>
                  <span className="tv-room-pick-code">{r.code || `P${r.id}`}</span>
                  <span className="tv-room-pick-name">{r.name}</span>
                  {r.floor !== null && r.floor !== undefined && (
                    <span className="tv-room-pick-floor">{txt.floor(r.floor)}</span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!error && activeRooms.length === 0 && <p className="tv-picker-empty">{txt.emptyRooms}</p>}
        <form onSubmit={go} className="tv-picker-form">
          <div className="tv-picker-input-row">
            <label>{txt.enterRoomId} <input value={typedRoom} onChange={(e) => setTypedRoom(e.target.value)} inputMode="numeric" placeholder={txt.roomIdPh} /></label>
            <button type="submit">{txt.openScreen}</button>
          </div>
          <small>{txt.pickHint}</small>
        </form>
        <button type="button" className="tv-switch-btn tv-picker-logout" onClick={handleLogout}>
          <LogOut size={16} strokeWidth={2} /> {txt.logout}
        </button>
      </div>
    );
  }

  const serving = display ? display.serving : [];
  const next = display ? display.next : [];
  const main = serving[0];
  const roomMeta = display && display.room
    ? [
        display.room.code ? display.room.code : null,
        display.room.floor !== null && display.room.floor !== undefined
          ? txt.floor(display.room.floor)
          : null,
      ].filter(Boolean).join(" · ")
    : "";

  const voiceStatusText =
    voiceMode === "server"
      ? txt.voiceServer
      : voiceMode === "browser"
        ? txt.voiceBrowser
        : txt.voiceChime;

  return (
    <div className="tv-page">
      <header className="tv-head">
        <div className="tv-head-brand">
          <div className="tv-brand-badge" aria-hidden="true">
            <HeartPulse size={24} strokeWidth={2.2} />
          </div>
          <div className="tv-room-wrap">
            <div className="tv-hospital-tag">
              LIFE CARE HOSPITAL{roomMeta ? ` · ${roomMeta}` : ""}
            </div>
            <div className="tv-room">{display ? display.room.name : "…"}</div>
          </div>
        </div>

        <div className="tv-clock-wrap">
          <div className="tv-clock">{formatClock(now)}</div>
          <div className="tv-date">{formatTvDate(now, lang)}</div>
        </div>

        <div className="tv-head-actions">
          <div className={`tv-conn ${connected ? "on" : "off"}`}>
            <span className="tv-conn-dot" />
            {connected ? txt.live : txt.offline}
          </div>
          <button
            type="button"
            className="tv-switch-btn"
            onClick={() => dispatch(changeLanguage(lang === "en" ? "vi" : "en"))}
          >
            {lang === "en" ? "VI" : "EN"}
          </button>
          <Link className="tv-switch-btn" to="/tv?chon=1">
            <ArrowLeftRight size={15} strokeWidth={2} /> {txt.switchRoom}
          </Link>
          <button type="button" className="tv-switch-btn" onClick={handleLogout}>
            <LogOut size={15} strokeWidth={2} /> {txt.logout}
          </button>
        </div>
      </header>

      {error && <div className="tv-error">{error}</div>}

      <main className="tv-main">
        <section className={`tv-serving ${flash && main && flash === main.displayNo ? "flash" : ""} ${!main ? "is-idle" : ""}`}>
          <div className="tv-label">{txt.callingLabel}</div>
          <div className={`tv-number ${!main ? "is-empty" : ""}`}>{main ? main.displayNo : "— —"}</div>
          <div className="tv-sub">
            {main
              ? (main.status === "IN_PROGRESS" ? txt.inProgress : txt.inviteDoc(main.doctorName))
              : txt.noCalled}
          </div>
          {!main && (
            <div className="tv-idle-guide">
              {txt.idleGuide}
            </div>
          )}
          {serving.length > 1 && (
            <div className="tv-others">{txt.othersServing(serving.slice(1).map((s) => s.displayNo).join(", "))}</div>
          )}
        </section>

        <aside className="tv-next">
          <div className="tv-next-head">
            <div className="tv-label">{txt.nextLabel}</div>
            {next.length > 0 && <span className="tv-next-count">{txt.waitingCount(next.length)}</span>}
          </div>
          {next.length === 0 ? (
            <div className="tv-empty-wrap">
              <div className="tv-empty-icon">
                <Users size={30} strokeWidth={1.6} />
              </div>
              <div className="tv-empty">{txt.emptyNext}</div>
              <div className="tv-empty-sub">{txt.emptyNextSub}</div>
            </div>
          ) : (
            <ol>
              {next.map((n, idx) => (
                <li key={n.ticketId} className={idx === 0 ? "is-first" : ""}>
                  <span className="tv-next-idx">#{idx + 1}</span>
                  <span className="tv-next-no">{n.displayNo}</span>
                </li>
              ))}
            </ol>
          )}
        </aside>
      </main>

      <footer className="tv-foot">
        <div className="tv-foot-info">
          {txt.footInfo}
        </div>
        <div className="tv-foot-audio">
          {!audioOn ? (
            <button type="button" className="tv-audio-btn" onClick={enableAudio}>
              <Volume2 size={20} strokeWidth={2.2} /> {txt.enableAudio}
            </button>
          ) : (
            <div className="tv-audio-bar">
              <span className="tv-audio-on">
                <Volume2 size={17} strokeWidth={2} /> {voiceStatusText}
              </span>
              <button type="button" className="tv-test-btn" disabled={speaking} onClick={testVoice}>
                {speaking ? txt.speaking : main ? txt.repeatNo : txt.testAudio}
              </button>
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
