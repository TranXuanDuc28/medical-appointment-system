/** Thông báo tiếng Việt cho các mã lỗi nghiệp vụ của hàng đợi (backend trả `reason`). */
const REASONS = {
  DOCTOR_BUSY: "Bác sĩ đang có ca đang gọi/đang khám. Hãy hoàn thành hoặc đánh vắng mặt ca đó trước.",
  NOT_ENOUGH_CALLS: "Chưa gọi đủ 3 lần nên chưa thể đánh vắng mặt.",
  NOT_TODAY: "Chỉ thao tác được với lịch của hôm nay.",
  NO_ROOM: "Bác sĩ chưa được gán phòng khám. Hãy nhờ quản trị viên gán phòng.",
  NO_DOCTOR_AVAILABLE: "Hiện không có bác sĩ nào đang trực.",
  QUEUE_EMPTY: "Không còn bệnh nhân đang chờ.",
  NOT_ALLOWED: "Bạn không có quyền thực hiện thao tác này.",
  FORBIDDEN: "Bạn không có quyền thực hiện thao tác này.",
  INVALID_TRANSITION: "Trạng thái vé không cho phép thao tác này (có thể vừa được người khác xử lý).",
  MAX_CALLS: "Đã gọi tối đa số lần cho phép.",
  MAX_POSTPONE: "Đã dời lượt tối đa số lần cho phép.",
  ALREADY: "Bệnh nhân đã check-in rồi.",
  BOOKING_NOT_CONFIRMED: "Lịch hẹn chưa được xác nhận nên chưa check-in được.",
  NO_SCHEDULE: "Bác sĩ không có lịch trực phù hợp.",
  TICKET_CLOSED: "Vé đã kết thúc.",
  NOT_FOUND: "Không tìm thấy vé.",
  NETWORK: "Không kết nối được máy chủ.",
};

export const reasonText = (r) => (r && REASONS[r]) || null;

/** Ưu tiên: thông báo theo mã lỗi, rồi thông báo của server. */
export const errorText = (res) => reasonText(res && res.reason) || (res && res.message) || "Có lỗi xảy ra";

export const PRIORITY_LABEL = { NORMAL: "Thường", PRIORITY: "Ưu tiên", EMERGENCY: "Khẩn cấp" };
/** Lý do ưu tiên (priority_reasons ở backend). */
export const REASON_LABEL = {
  ELDERLY: "Người cao tuổi (từ 65 tuổi)", CHILD: "Trẻ nhỏ (từ 6 tuổi trở xuống)", PREGNANT: "Phụ nữ có thai", DISABLED: "Người khuyết tật",
  OTHER_PRIORITY: "Lý do ưu tiên khác", CRITICAL: "Cấp cứu / nguy kịch",
};
export const SOURCE_LABEL = { APPOINTMENT: "Đã đặt lịch", BOOKED: "Đã đặt lịch", ONLINE: "Đã đặt lịch", BOOKING: "Đã đặt lịch", WALK_IN: "Vãng lai" };
export const ETA_BASIS_LABEL = { ml: "AI dự đoán", history: "Theo lịch sử bác sĩ", default: "Ước lượng mặc định" };
export const STATUS_LABEL = {
  WAITING: "Đang chờ",
  CALLED: "Đang gọi",
  IN_PROGRESS: "Đang khám",
  COMPLETED: "Đã khám xong",
  NO_SHOW: "Vắng mặt",
  CANCELLED: "Đã huỷ",
};

export const pad2 = (n) => String(n).padStart(2, "0");

export const formatClock = (d) => `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;

export const formatHm = (iso) => {
  if (!iso) return "--:--";
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "--:--" : `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
};

/** Số giây -> "mm:ss". */
export const formatElapsed = (sec) => {
  const s = Math.max(0, Math.floor(sec));
  return `${pad2(Math.floor(s / 60))}:${pad2(s % 60)}`;
};

/** Số giây còn phải chờ trước khi được gọi lại (cho bệnh nhân kịp đi tới phòng). */
export const RECALL_WAIT_SEC = 30;
export const recallWaitSec = (calledAt, now = Date.now()) => {
  const since = calledAt ? (now - new Date(calledAt).getTime()) / 1000 : Infinity;
  // đồng hồ máy lệch với máy chủ cũng không khoá quá 30 giây
  return Math.max(0, Math.min(RECALL_WAIT_SEC, Math.ceil(RECALL_WAIT_SEC - since)));
};

/** 45 -> "45 phút", 115 -> "1 giờ 55 phút": bệnh nhân không phải tự đổi phút ra giờ. */
export const durationText = (m, isVi = true) => {
  const total = Math.round(m);
  const h = Math.floor(total / 60);
  const rest = total % 60;
  if (!h) return `${total} ${isVi ? "phút" : "min"}`;
  const hours = `${h} ${isVi ? "giờ" : "hr"}`;
  return rest ? `${hours} ${rest} ${isVi ? "phút" : "min"}` : hours;
};
export const minutesText = (m) => (m === null || m === undefined ? "—" : durationText(m));

/**
 * Phân tích nội dung máy quét QR (gõ như bàn phím) hoặc nhập tay thành tham số check-in:
 *  - "MAS:CHECKIN:123" hoặc chỉ số (tối đa 7 chữ số) -> { bookingId: 123 }
 *  - mã vé 8 ký tự in trên lịch hẹn/email (chữ-số, không phân biệt hoa/thường), ví dụ "a3f09c12" -> { code: "A3F09C12" }
 * Chuỗi toàn số dài từ 8 chữ số trở lên được coi là mã vé (không phải id), vì mã vé sinh ngẫu nhiên có thể toàn chữ số.
 */
export const parseCheckIn = (raw) => {
  const s = String(raw || "").trim();
  const qr = s.match(/^MAS:CHECKIN:(\d+)$/i);
  if (qr) return { bookingId: Number(qr[1]) };
  if (/^\d{1,7}$/.test(s)) return { bookingId: Number(s) };
  if (/^[A-Za-z0-9]{6,16}$/.test(s)) return { code: s.toUpperCase() };
  return null;
};
