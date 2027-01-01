/**
 * Email báo đã dời lịch hẹn: phần thuần (dựng nội dung + điều kiện được phép gửi), tách khỏi emailServices (ESM + nodemailer) để test được.
 */
const { renderEmail, escapeHtml } = require("./emailLayout");

/** Nội dung email báo đã dời lịch (hàm thuần; mọi giá trị đều được escape vì tên người dùng nhập tự do). */
const buildRescheduleEmail = ({ patientName, doctorName, code, oldTime, newTime, language }) => {
  const en = language === "en";
  const title = en ? "Your appointment has been rescheduled" : "Lịch khám của bạn đã được dời";
  return {
    subject: title,
    html: renderEmail({
      language: en ? "en" : "vi",
      title,
      patientName,
      rows: [
        [en ? "Booking code" : "Mã lịch hẹn", code],
        [en ? "Doctor" : "Bác sĩ", doctorName],
        [en ? "Previous time" : "Thời gian cũ", "", `<s>${escapeHtml(oldTime)}</s>`],
        [en ? "New time" : "Thời gian mới", newTime],
      ],
      notes: [en ? "If you did not request this change, please contact the hospital." : "Nếu bạn không yêu cầu thay đổi này, vui lòng liên hệ bệnh viện."],
    }),
  };
};

/** Chỉ gửi khi đã cấu hình tài khoản gửi thư; không gửi khi chạy test (node --test) hoặc EMAIL_DISABLED=true để khỏi gửi nhầm ra ngoài. */
const emailEnabled = (env = process.env) =>
  !!(env.EMAIL_APP && env.EMAIL_APP_PASSWORD) && !env.NODE_TEST_CONTEXT && String(env.EMAIL_DISABLED).toLowerCase() !== "true";

module.exports = { buildRescheduleEmail, emailEnabled, escapeHtml };
