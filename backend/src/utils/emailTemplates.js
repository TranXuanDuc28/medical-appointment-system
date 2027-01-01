/** Nội dung từng loại email (hàm thuần, trả { subject, html }). */
const { renderEmail, button, escapeHtml } = require("./emailLayout");

const money = (v) => (v === "" || v === undefined || v === null || Number.isNaN(Number(v)) ? v : `${Number(v).toLocaleString("vi-VN")} đ`);

const bookingConfirm = ({ patientName, time, doctorName, redirectLink, holdMinutes, language }) => {
  const en = language === "en";
  const title = en ? "Please confirm your appointment" : "Vui lòng xác nhận lịch khám";
  return {
    subject: `${title} - Life Care`,
    html: renderEmail({
      language,
      title,
      patientName,
      intro: [en ? "We are holding this slot for you. Please check the details and confirm." : "Bệnh viện đang giữ chỗ cho bạn. Vui lòng kiểm tra thông tin và bấm xác nhận."],
      rows: [[en ? "Time" : "Thời gian", time], [en ? "Doctor" : "Bác sĩ", doctorName]],
      action: { label: en ? "Confirm appointment" : "Xác nhận lịch khám", url: redirectLink },
      notes: [
        en
          ? `${holdMinutes ? `Confirm within ${holdMinutes} minutes, otherwise the booking is cancelled. ` : ""}If you did not book this, please ignore this email.`
          : `${holdMinutes ? `Vui lòng xác nhận trong ${holdMinutes} phút, quá hạn lịch sẽ tự hủy. ` : ""}Nếu bạn không đặt lịch này, hãy bỏ qua email.`,
      ],
    }),
  };
};

const remedy = ({ patientInfo, time, doctorName, examinationPrice, medicinePrice, amount, payosUrl, language }) => {
  const en = language === "en";
  const title = en ? "Your visit summary and bill" : "Kết quả khám và viện phí";
  const pay = payosUrl
    ? button(en ? "Pay online (PayOS)" : "Thanh toán trực tuyến (PayOS)", payosUrl)
    : "";
  return {
    subject: `${title} - Life Care`,
    html: renderEmail({
      language,
      title,
      patientName: patientInfo && patientInfo.fullName,
      intro: [en ? "Thank you for visiting Life Care. Your prescription is attached." : "Cảm ơn bạn đã đến khám tại Life Care. Toa thuốc được đính kèm trong email này."],
      rows: [
        [en ? "Visit time" : "Thời gian khám", time],
        [en ? "Doctor" : "Bác sĩ", doctorName],
        [en ? "Consultation fee" : "Phí khám", examinationPrice ? money(examinationPrice) : ""],
        [en ? "Medication" : "Tiền thuốc", money(medicinePrice || 0)],
        [en ? "Total due" : "Tổng cần thanh toán", amount ? money(amount) : ""],
      ],
      extraHtml: pay,
      notes: [
        payosUrl ? "" : en ? "Please pay at the cashier desk." : "Vui lòng thanh toán tại quầy thu ngân.",
        en ? "We wish you a speedy recovery." : "Chúc bạn mau chóng bình phục.",
      ].filter(Boolean),
    }),
  };
};

const paymentSuccess = ({ patientName, time, amount, language }) => {
  const en = language === "en";
  const title = en ? "Payment received" : "Thanh toán thành công";
  const when = /^\d{12,}$/.test(String(time)) ? new Date(Number(time)).toLocaleDateString("vi-VN") : time;
  return {
    subject: `${title} - Life Care`,
    html: renderEmail({
      language,
      title,
      patientName,
      intro: [en ? "We have received your payment for medical services." : "Bệnh viện đã nhận được khoản thanh toán chi phí khám bệnh của bạn."],
      rows: [[en ? "Time" : "Thời gian", when], [en ? "Amount paid" : "Số tiền đã trả", money(amount)]],
    }),
  };
};

const checkInReminder = ({ patientName, when, doctorName, code, redirectLink }) => ({
  subject: "Sắp đến giờ khám – bạn đã có thể check-in",
  html: renderEmail({
    title: "Sắp đến giờ khám",
    patientName,
    intro: ["Khi đến bệnh viện, bạn quét mã QR trên màn hình ở sảnh để check-in, hoặc đưa mã lịch cho lễ tân."],
    rows: [["Giờ khám", when], ["Bác sĩ", doctorName], ["Mã lịch", code]],
    action: { label: "Xem vé khám", url: redirectLink },
  }),
});

const accountClaim = ({ patientName, redirectLink }) => ({
  subject: "Đặt mật khẩu tài khoản Life Care",
  html: renderEmail({
    title: "Đặt mật khẩu tài khoản",
    patientName,
    intro: ["Bạn (hoặc ai đó) vừa đăng ký tài khoản bằng email đã dùng để đặt lịch khám tại Life Care."],
    action: { label: "Đặt mật khẩu", url: redirectLink },
    notes: ["Liên kết hết hạn sau 30 phút. Nếu không phải bạn, hãy bỏ qua email này."],
  }),
});

const doctorChanged = ({ patientName, where, redirectLink }) => ({
  subject: "Lượt khám của bạn đã đổi bác sĩ",
  html: renderEmail({
    title: "Lượt khám đã đổi bác sĩ",
    patientName,
    intro: ["Theo sự đồng ý của bạn, lượt khám hôm nay đã được chuyển."],
    rows: [["Nơi khám mới", "", `<b>${escapeHtml(where)}</b>`]],
    action: { label: "Xem vé khám", url: redirectLink },
  }),
});

const absent = ({ patientName, body, redirectLink }) => ({
  subject: "Lịch khám được ghi nhận vắng mặt",
  html: renderEmail({
    title: "Bạn đã lỡ lịch khám",
    patientName,
    intro: [body],
    action: { label: "Đặt lịch mới", url: redirectLink },
  }),
});

module.exports = { bookingConfirm, remedy, paymentSuccess, checkInReminder, accountClaim, doctorChanged, absent };
