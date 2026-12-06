/**
 * Thư viện dùng chung cho các bài kiểm thử E2E (chạy trên stack thật: docker compose up -d).
 * Cấu hình qua biến môi trường: WEB_URL, API_URL, DEMO_PASSWORD, CHROME_PATH.
 */
const { io } = require("socket.io-client");

const WEB = process.env.WEB_URL || "http://localhost:3000";
const API = process.env.API_URL || "http://localhost:6969";
const PW = process.env.DEMO_PASSWORD || "Demo@12345";
const DOCTORS = ["bacsi1@demo.local", "bacsi2@demo.local", "bacsi3@demo.local"];

const state = { pass: 0, fail: 0, skip: 0 };
const ok = (c, msg, extra) => {
  if (c) { state.pass++; console.log("  ✓", msg); } else {
    state.fail++;
    console.log("  ✗", msg, extra !== undefined ? (typeof extra === "string" ? extra : JSON.stringify(extra)).slice(0, 300) : "");
  }
};
const skip = (msg) => { state.skip++; console.log("  ○ BỎ QUA:", msg); };
const section = (t) => console.log(`\n${t}`);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** In kết quả và thoát với mã 0/1. */
const finish = (extra) => {
  if (extra) extra();
  console.log(`\nKẾT QUẢ: ${state.pass} đạt, ${state.fail} lỗi, ${state.skip} bỏ qua`);
  process.exit(state.fail ? 1 : 0);
};

const loginCache = new Map();
/** Đăng nhập có nhớ theo email trong cùng tiến trình (giảm số lần đăng nhập vì API giới hạn 30 lần/15 phút/IP). */
const login = (email) => {
  if (!loginCache.has(email)) loginCache.set(email, doLogin(email).catch((e) => { loginCache.delete(email); throw e; }));
  return loginCache.get(email);
};
const doLogin = async (email) => {
  const res = await fetch(`${API}/api/login`, { method: "POST", headers: { "Content-Type": "application/json", Origin: WEB }, body: JSON.stringify({ email, password: PW }) });
  if (res.status === 429) throw new Error("Bị giới hạn đăng nhập (429: 30 lần/15 phút/IP). Chờ rồi chạy lại.");
  const body = await res.json();
  const cookie = (res.headers.getSetCookie ? res.headers.getSetCookie() : []).map((c) => c.split(";")[0]).join("; ");
  return { body, cookie, user: body.users, acao: res.headers.get("access-control-allow-origin"), acac: res.headers.get("access-control-allow-credentials") };
};

/** Trả về hàm gọi API kèm cookie: (method, path, data) => {status, json}. */
const http = (cookie) => async (method, path, data) => {
  const res = await fetch(`${API}${path}`, { method, headers: { "Content-Type": "application/json", Origin: WEB, Cookie: cookie }, body: data ? JSON.stringify(data) : undefined });
  let json = null; try { json = await res.json(); } catch (e) { /* không phải JSON */ }
  return { status: res.status, json };
};

const sock = (cookie) => new Promise((resolve, reject) => {
  const s = io(API, { extraHeaders: { Cookie: cookie, Origin: WEB }, transports: ["websocket"] });
  s.events = [];
  ["QUEUE_UPDATED", "TICKET_CALLED", "DOCTOR_QUEUE_UPDATED", "QUEUE_TICKET_UPDATED", "ERROR"].forEach((n) => s.on(n, (p) => s.events.push({ n, p, t: Date.now() })));
  s.on("connect", () => resolve(s));
  s.on("connect_error", reject);
  setTimeout(() => reject(new Error("socket timeout")), 8000);
});

const waitEvent = async (s, name, since, ms = 5000) => {
  const end = Date.now() + ms;
  while (Date.now() < end) { const e = s.events.find((x) => x.n === name && x.t >= since); if (e) return e; await sleep(50); }
  return null;
};

/** Dọn hàng đợi hôm nay: hoàn thành ca đang xử lý, huỷ các vé đang chờ (để mỗi lần chạy bắt đầu từ hàng trống). */
const cleanQueue = async () => {
  const lt = await login("letan@demo.local");
  const H = http(lt.cookie);
  for (const e of DOCTORS) {
    const d = await login(e);
    const HD = http(d.cookie);
    const bd = (await HD("GET", "/api/queue/doctor/board")).json;
    if (!bd || !bd.data) continue;
    for (const t of bd.data.current) {
      if (t.status === "CALLED") await HD("POST", `/api/queue/tickets/${t.id}/start`);
      await HD("POST", `/api/queue/tickets/${t.id}/finish`);
    }
    for (const t of bd.data.waiting) await H("POST", `/api/queue/tickets/${t.id}/cancel`);
  }
};

/** Đăng ký 1 vé vãng lai (không phụ thuộc lịch hẹn nên chạy lại được nhiều lần). Thử lần lượt các chuyên khoa. */
const createWalkIn = async (H, name = "Khach Kiem Thu") => {
  const sp = await H("GET", "/api/get-specialty?lang=vi");
  for (const s of (sp.json && sp.json.data) || []) {
    const r = await H("POST", "/api/queue/walk-in", { fullName: name, phone: "0900000000", specialtyId: s.id, priority: "NORMAL" });
    if (r.json && r.json.errCode === 0) return r.json.data;
  }
  return null;
};

/** Lịch hẹn hôm nay của bệnh nhân CHƯA có vé (còn check-in được). null nếu không còn. */
const findUncheckedBooking = async (email) => {
  const p = await login(email);
  const H = http(p.cookie);
  const ap = await H("GET", `/api/get-patient-appointments?patientId=${p.user.id}`);
  const today = new Date().toDateString();
  const mine = ((ap.json && ap.json.data) || []).filter((b) => new Date(+b.time).toDateString() === today);
  const tickets = ((await H("GET", "/api/queue/my-tickets")).json || {}).data || [];
  const free = mine.find((b) => !tickets.some((t) => t.booking && Number(t.booking.id) === Number(b.id)));
  return free ? { booking: free, patient: p } : null;
};

module.exports = { WEB, API, PW, DOCTORS, state, ok, skip, section, sleep, finish, login, http, sock, waitEvent, cleanQueue, createWalkIn, findUncheckedBooking };
