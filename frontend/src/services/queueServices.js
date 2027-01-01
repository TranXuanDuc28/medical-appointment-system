import axios from "../axios";

/**
 * Gọi API hàng đợi và chuẩn hoá kết quả. Backend trả HTTP 4xx kèm { errCode, errMessage, reason }
 * nên axios sẽ reject; ở đây gom về một dạng duy nhất để giao diện không phải try/catch.
 * @returns {Promise<{ok:boolean, data:any, reason:string|null, message:string}>}
 */
const call = async (request) => {
  try {
    const res = await request();
    if (res && res.errCode === 0) return { ok: true, data: res.data, reason: null, message: "" };
    return { ok: false, data: null, reason: (res && res.reason) || null, message: (res && res.errMessage) || "Có lỗi xảy ra" };
  } catch (e) {
    const body = e && e.response && e.response.data;
    if (body) return { ok: false, data: null, reason: body.reason || null, message: body.errMessage || "Có lỗi xảy ra" };
    return { ok: false, data: null, reason: "NETWORK", message: "Không kết nối được máy chủ" };
  }
};

const post = (url, body) => call(() => axios.post(url, body || {}));
const get = (url, params) => call(() => axios.get(url, { params }));

export const queueApi = {
  roomDisplay: (roomId) => get(`/api/queue/rooms/${roomId}/display`),
  ttsBlob: (text) => axios.get("/api/queue/tts", { params: { text }, responseType: "blob" }),
  listRooms: () => get("/api/queue/rooms"),
  doctorBoard: (date) => get("/api/queue/doctor/board", date ? { date } : undefined),
  medicines: () => get("/api/get-medicines"),
  callNext: () => post("/api/queue/doctor/call-next"),
  call: (id) => post(`/api/queue/tickets/${id}/call`),
  start: (id) => post(`/api/queue/tickets/${id}/start`),
  finish: (id, encounter) => post(`/api/queue/tickets/${id}/finish`, encounter ? { encounter } : undefined),
  noShow: (id) => post(`/api/queue/tickets/${id}/no-show`),
  emergency: (id, reason) => post(`/api/queue/tickets/${id}/emergency`, { reason }),
  postpone: (id) => post(`/api/queue/tickets/${id}/postpone`),
  cancel: (id) => post(`/api/queue/tickets/${id}/cancel`),
  triage: () => get("/api/queue/triage"),
  walkInBills: (date) => get("/api/queue/billing/walk-in", date ? { date } : undefined),
  billWalkIn: (id, { amount, method }) => post(`/api/queue/tickets/${id}/bill`, { amount, method }),
  myTickets: () => get("/api/queue/my-tickets"),
  checkInRules: () => get("/api/queue/checkin-rules"),
  checkInQr: () => get("/api/queue/checkin-qr"),
  sitePass: (code) => post("/api/queue/site-pass", { code }),
  /** `target`: số (bookingId) hoặc { bookingId } / { code } (mã vé 8 ký tự). */
  checkIn: (target) => post("/api/queue/check-in", typeof target === "object" ? target : { bookingId: target }),
  bookingNoShow: (id) => post(`/api/queue/bookings/${id}/no-show`),
  todayBookings: (params) => get("/api/queue/today-bookings", params),
  todayTickets: (params) => get("/api/queue/today-tickets", params),
  cancelBooking: (bookingId) => post("/api/cancel-appointment", { bookingId }),
  /** Dời lịch hẹn sang khung giờ khác của cùng bác sĩ. date = mili-giây 00:00 của ngày mới. */
  rescheduleBooking: ({ bookingId, date, timeType }) => post("/api/reschedule-appointment", { bookingId, date, timeType }),
  walkIn: (payload) => post("/api/queue/walk-in", payload),
  suggestWalkIn: (params) => get("/api/queue/walk-in/suggest", params),
  searchPatients: (q) => get("/api/queue/patients/search", { q }),
  patientIdentity: (id) => get(`/api/queue/patients/${id}/identity`),
  updatePatientIdentity: (id, data) => call(() => axios.put(`/api/queue/patients/${id}/identity`, data)),
  myIdentity: () => get("/api/patient/identity"),
  updateMyIdentity: (data) => call(() => axios.put("/api/patient/identity", data)),
  heatmap: (params) => get("/api/queue/heatmap", params),
  stats: (params) => get("/api/queue/stats", params),
  etaAccuracy: (params) => get("/api/queue/eta-accuracy", params),
  feedbackPending: () => get("/api/feedback/pending"),
  submitFeedback: (body) => post("/api/feedback", body),
  feedbackSummary: (params) => get("/api/feedback/summary", params),
  longWaits: () => get("/api/queue/long-waits"),
  eventLog: (date) => get("/api/queue/event-log", { date }),
  transfer: (id, body) => post(`/api/queue/tickets/${id}/transfer`, body),
};

export default queueApi;
