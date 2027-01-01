// Tin nhắn đặt lịch trong khung chat, viết lại theo trạng thái thật của lịch hẹn.
const HEAD = {
  pending: ["⏳ Đã giữ chỗ – còn một bước nữa", "⏳ Slot held – one more step"],
  confirmed: ["✅ Lịch hẹn đã được xác nhận", "✅ Appointment confirmed"],
  cancelled: ["❌ Lịch hẹn không còn hiệu lực", "❌ This booking is no longer active"],
};

const CARD = {
  pending: ["Đang chờ bạn xác nhận qua email", "Waiting for your email confirmation"],
  confirmed: ["Đã xác nhận", "Confirmed"],
  cancelled: ["Đã hủy hoặc hết hạn giữ chỗ", "Cancelled or expired"],
};

export const cardTitle = (ticket, lang) => CARD[ticket.state || "pending"][lang === "en" ? 1 : 0];

export const bookingText = (ticket, lang) => {
  const en = lang === "en";
  const state = ticket.state || "pending";
  const next = {
    pending: en
      ? `Open the email at **${ticket.email}** and confirm within **${ticket.holdMinutes} minutes**, otherwise the booking is cancelled.`
      : `Bạn mở email **${ticket.email}** và bấm xác nhận trong **${ticket.holdMinutes} phút**, quá hạn lịch sẽ tự hủy.`,
    confirmed: en
      ? "On the day, check in at the hospital from 1 hour before your slot."
      : "Đến ngày khám, bạn check-in tại bệnh viện từ 1 giờ trước hẹn.",
    cancelled: en ? "Please choose another time slot to book again." : "Bạn chọn lại khung giờ khác để đặt lịch mới.",
  };
  return [
    `**${HEAD[state][en ? 1 : 0]}**`,
    "",
    `- **${en ? "Doctor" : "Bác sĩ"}:** ${ticket.doctorName} (${ticket.specialty})`,
    `- **${en ? "Time" : "Thời gian"}:** ${ticket.timeLabel}`,
    en ? "- Your symptom note is attached for the doctor." : "- Phiếu triệu chứng đã được đính kèm cho bác sĩ.",
    `- ${next[state]}`,
  ].join("\n");
};

export const isPending = (msg) => {
  const t = msg.cards && msg.cards.bookedTicket;
  return !!(t && t.bookingId && (t.state || "pending") === "pending");
};
