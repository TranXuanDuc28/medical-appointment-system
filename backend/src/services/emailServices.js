const logger = require("../utils/logger");
require("dotenv").config();
import nodemailer from "nodemailer";
const { sender } = require("../utils/emailLayout");
const templates = require("../utils/emailTemplates");
const { buildRescheduleEmail, emailEnabled } = require("../utils/rescheduleEmail");

/** Nơi DUY NHẤT gửi thư: mọi email đều mang tên bệnh viện. relaxedTls giữ cấu hình cũ của thư đặt lịch/hoá đơn. */
const deliver = async ({ to, subject, html, attachments }, { relaxedTls = false } = {}) => {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 587,
    secure: false,
    auth: { user: process.env.EMAIL_APP, pass: process.env.EMAIL_APP_PASSWORD },
    connectionTimeout: 15000,
    socketTimeout: 20000,
    ...(relaxedTls ? { tls: { rejectUnauthorized: false } } : {}),
  });
  try {
    const info = await transporter.sendMail({ from: sender(process.env.EMAIL_APP), to, subject, html, attachments });
    logger.info(`✅ Đã gửi email "${subject}":`, info.messageId);
  } catch (error) {
    logger.error(`❌ Gửi email "${subject}" thất bại:`, error);
    throw error;
  }
};

const LEGACY = { relaxedTls: true };

let sendSimpleEmailDirect = (dataSend) =>
  deliver({ to: dataSend.reciverEmail, ...templates.bookingConfirm(dataSend) }, LEGACY);

// Gửi email kèm đơn thuốc
let sendAttachmentDirect = async (dataSend) => {
  const isPdf = dataSend.imgBase64 && dataSend.imgBase64.startsWith("data:application/pdf");
  await deliver(
    {
      to: dataSend.patientInfo.email,
      ...templates.remedy(dataSend),
      attachments: [
        {
          filename: isPdf ? "don-thuoc.pdf" : "don-thuoc.png",
          content: dataSend.imgBase64 ? dataSend.imgBase64.split("base64,")[1] : "",
          encoding: "base64",
        },
      ],
    },
    LEGACY
  );
  return { errCode: 0, errMessage: "Send remedy success!" };
};

let sendEmailPaymentSuccessDirect = (dataSend) =>
  deliver({ to: dataSend.reciverEmail, ...templates.paymentSuccess(dataSend) }, LEGACY);

let sendRescheduleEmailDirect = (dataSend) =>
  deliver({ to: dataSend.reciverEmail, ...buildRescheduleEmail(dataSend) }, LEGACY);

// Gửi thẳng (không qua hàng đợi): người dùng cần biết ngay email có đi được không
const direct = (template) => (dataSend) => deliver({ to: dataSend.reciverEmail, ...template(dataSend) });
const sendCheckInReminderEmail = direct(templates.checkInReminder);
const sendAccountClaimEmail = direct(templates.accountClaim);
const sendDoctorChangedEmail = direct(templates.doctorChanged);
const sendAbsentEmail = direct(templates.absent);

// ---------------- WRAPPERS GỬI QUA TASK QUEUE ----------------

let sendSimpleEmail = async (dataSend) => {
  const { addEmailJob } = require("../utils/queue");
  await addEmailJob("sendSimpleEmail", dataSend);
};

let sendAttachment = async (dataSend) => {
  const { addEmailJob } = require("../utils/queue");
  await addEmailJob("sendAttachment", dataSend);
  return {
    errCode: 0,
    errMessage: "Remedy job has been added to queue!",
  };
};

let sendRescheduleEmail = async (dataSend) => {
  if (!emailEnabled()) return { sent: false, reason: "EMAIL_DISABLED" };
  const { addEmailJob } = require("../utils/queue");
  await addEmailJob("sendRescheduleEmail", dataSend);
  return { sent: true };
};

let sendEmailPaymentSuccess = async (dataSend) => {
  const { addEmailJob } = require("../utils/queue");
  await addEmailJob("sendEmailPaymentSuccess", dataSend);
};

module.exports = {
  sendCheckInReminderEmail, sendDoctorChangedEmail, sendAbsentEmail,
  sendAccountClaimEmail,
  sendSimpleEmail: sendSimpleEmail,
  sendAttachment: sendAttachment,
  sendEmailPaymentSuccess: sendEmailPaymentSuccess,
  sendRescheduleEmail: sendRescheduleEmail,
  
  // Export direct methods for BullMQ Worker
  sendSimpleEmailDirect: sendSimpleEmailDirect,
  sendAttachmentDirect: sendAttachmentDirect,
  sendEmailPaymentSuccessDirect: sendEmailPaymentSuccessDirect,
  sendRescheduleEmailDirect: sendRescheduleEmailDirect,
};
