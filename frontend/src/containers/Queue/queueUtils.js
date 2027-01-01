import { tr } from "../../utils/tr";
/** Thông báo tiếng Việt cho các mã lỗi nghiệp vụ của hàng đợi (backend trả `reason`). */
const REASONS = {
  get DOCTOR_BUSY() { return tr("Bác sĩ đang có ca đang gọi/đang khám. Hãy hoàn thành hoặc đánh vắng mặt ca đó trước.", "The doctor already has a patient being called or examined. Finish or mark that visit absent first."); },
  get NOT_ENOUGH_CALLS() { return tr("Chưa gọi đủ 3 lần nên chưa thể đánh vắng mặt.", "Call the patient 3 times before marking them absent."); },
  get NOT_TODAY() { return tr("Chỉ thao tác được với lịch của hôm nay.", "Only today's appointments can be handled."); },
  get NO_ROOM() { return tr("Bác sĩ chưa được gán phòng khám. Hãy nhờ quản trị viên gán phòng.", "The doctor has no room assigned. Ask an administrator to assign one."); },
  get NO_DOCTOR_AVAILABLE() { return tr("Hiện không có bác sĩ nào đang trực.", "No doctor is on duty right now."); },
  get QUEUE_EMPTY() { return tr("Không còn bệnh nhân đang chờ.", "No patient is waiting."); },
  get NOT_ALLOWED() { return tr("Bạn không có quyền thực hiện thao tác này.", "You are not allowed to do this."); },
  get FORBIDDEN() { return tr("Bạn không có quyền thực hiện thao tác này.", "You are not allowed to do this."); },
  get INVALID_TRANSITION() { return tr("Trạng thái vé không cho phép thao tác này (có thể vừa được người khác xử lý).", "The ticket status does not allow this (someone else may have just handled it)."); },
  get MAX_CALLS() { return tr("Đã gọi tối đa số lần cho phép.", "The maximum number of calls has been reached."); },
  get MAX_POSTPONE() { return tr("Đã dời lượt tối đa số lần cho phép.", "The maximum number of postponements has been reached."); },
  get ALREADY() { return tr("Bệnh nhân đã check-in rồi.", "The patient has already checked in."); },
  get BOOKING_NOT_CONFIRMED() { return tr("Lịch hẹn chưa được xác nhận nên chưa check-in được.", "The appointment is not confirmed yet, so check-in is not possible."); },
  get NO_SCHEDULE() { return tr("Bác sĩ không có lịch trực phù hợp.", "The doctor has no matching shift."); },
  get TICKET_CLOSED() { return tr("Vé đã kết thúc.", "The ticket is closed."); },
  get NOT_FOUND() { return tr("Không tìm thấy vé.", "Ticket not found."); },
  get NETWORK() { return tr("Không kết nối được máy chủ.", "Cannot reach the server."); },
};

export const reasonText = (r) => (r && REASONS[r]) || null;

/** Ưu tiên: thông báo theo mã lỗi, rồi thông báo của server. */
export const errorText = (res) => reasonText(res && res.reason) || (res && res.message) || tr("Có lỗi xảy ra", "Something went wrong");

export const PRIORITY_LABEL = { get NORMAL() { return tr("Thường", "Normal"); }, get PRIORITY() { return tr("Ưu tiên", "Priority"); }, get EMERGENCY() { return tr("Khẩn cấp", "Emergency"); } };
/** Lý do ưu tiên (priority_reasons ở backend). */
export const REASON_LABEL = {
  get ELDERLY() { return tr("Người cao tuổi (từ 65 tuổi)", "Elderly (65 and over)"); }, get CHILD() { return tr("Trẻ nhỏ (từ 6 tuổi trở xuống)", "Young child (6 and under)"); }, get PREGNANT() { return tr("Phụ nữ có thai", "Pregnant"); }, get DISABLED() { return tr("Người khuyết tật", "Person with disability"); },
  get OTHER_PRIORITY() { return tr("Lý do ưu tiên khác", "Other priority reason"); }, get CRITICAL() { return tr("Cấp cứu / nguy kịch", "Emergency / critical"); },
};
export const SOURCE_LABEL = { get APPOINTMENT() { return tr("Đã đặt lịch", "Booked"); }, get BOOKED() { return tr("Đã đặt lịch", "Booked"); }, get ONLINE() { return tr("Đã đặt lịch", "Booked"); }, get BOOKING() { return tr("Đã đặt lịch", "Booked"); }, get WALK_IN() { return tr("Vãng lai", "Walk-in"); } };
export const ETA_BASIS_LABEL = { get ml() { return tr("AI dự đoán", "AI prediction"); }, get history() { return tr("Theo lịch sử bác sĩ", "Doctor's history"); }, get default() { return tr("Ước lượng mặc định", "Default estimate"); } };
export const STATUS_LABEL = {
  get WAITING() { return tr("Đang chờ", "Waiting"); },
  get CALLED() { return tr("Đang gọi", "Called"); },
  get IN_PROGRESS() { return tr("Đang khám", "In progress"); },
  get COMPLETED() { return tr("Đã khám xong", "Completed"); },
  get NO_SHOW() { return tr("Vắng mặt", "Absent"); },
  get CANCELLED() { return tr("Đã huỷ", "Cancelled"); },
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
export const minutesText = (m) => (m === null || m === undefined ? "—" : durationText(m, tr(true, false)));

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
