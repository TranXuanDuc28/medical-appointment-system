"use strict";
/**
 * Lịch đã xác nhận nhưng bệnh nhân không đến (chưa hề check-in):
 *  - Trong ngày: khung giờ đã qua => lễ tân thấy "Quá giờ", gọi hỏi rồi đánh vắng mặt bằng tay. KHÔNG tự đánh vì đến trễ vẫn được khám.
 *  - Sang ngày sau: hệ thống tự chuyển NO_SHOW.
 */
const logger = require("../utils/logger");
const { Op } = require("sequelize");
const db = require("../models/index");
const { todayDate, msToDate } = require("../utils/dateKey");
const { QueueError } = require("./queue/queueRules");

const SWEEP_EVERY_MS = 60 * 60 * 1000;

const slotEndAt = (workDate, endTime) => (endTime ? new Date(`${workDate}T${String(endTime).slice(0, 5)}:00+07:00`) : null);
const isOverdue = (workDate, endTime, now = new Date()) => {
  const end = slotEndAt(workDate, endTime);
  return !!end && now.getTime() > end.getTime();
};

/** Báo cho người đặt lịch (thông báo + email); lỗi gửi không ảnh hưởng việc đã ghi nhận. */
const tellPatient = async (booking) => {
  try {
    if (!booking.bookedByUserId) return;
    const body = `Lịch khám ngày ${booking.workDate} (mã ${booking.code}) được ghi nhận vắng mặt. Bạn có thể đặt lịch mới trên web.`;
    await require("./notificationService").notify({
      userId: booking.bookedByUserId, type: "APPT_NO_SHOW", title: "Lịch khám được ghi nhận vắng mặt", body,
      payload: { bookingId: Number(booking.id) }, dedupeKey: `noshow:${booking.id}`,
    });
    const user = await db.User.findOne({ where: { id: booking.bookedByUserId }, attributes: ["email", "firstName", "lastName"], raw: true });
    if (!user || !user.email || /(\.local|@example\.com)$/i.test(user.email)) return;
    await require("./emailServices").sendAbsentEmail({
      reciverEmail: user.email, patientName: `${user.firstName || ""} ${user.lastName || ""}`.trim() || "bạn",
      body, redirectLink: `${process.env.URL_REACT}/doctors`,
    });
  } catch (e) {
    logger.error("[NoShow] báo bệnh nhân lỗi:", e.message);
  }
};

const cancelAsAbsent = async (booking) => {
  const r = await require("./bookingService").cancelBookingById(booking.id, { force: true, reason: "NO_SHOW" });
  return r.errCode === 0;
};

/** Lễ tân đánh vắng mặt sau khi khung giờ đã qua. */
const markAbsent = async ({ bookingId, actor, now = new Date() }) => {
  if (!(actor && actor.permissions && actor.permissions.has("queue:checkin"))) throw new QueueError("FORBIDDEN", "Bạn không có quyền thực hiện thao tác này", 403);
  const booking = await db.Appointment.findOne({ where: { id: bookingId }, raw: true });
  if (!booking) throw new QueueError("NOT_FOUND", "Không tìm thấy lịch hẹn", 404);
  if (booking.status !== "CONFIRMED") throw new QueueError("INVALID_TRANSITION", "Chỉ đánh vắng mặt được lịch đã xác nhận", 409);
  if (await db.Visit.count({ where: { bookingId: booking.id } })) throw new QueueError("NOT_ALLOWED", "Bệnh nhân đã check-in, không đánh vắng mặt được", 409);
  const slot = await db.TimeSlot.findOne({ where: { code: booking.timeType }, attributes: ["endTime"], raw: true });
  if (booking.workDate > todayDate() || (booking.workDate === todayDate() && !isOverdue(booking.workDate, slot && slot.endTime, now))) {
    throw new QueueError("TOO_EARLY", "Chỉ đánh vắng mặt được sau khi hết khung giờ hẹn", 409);
  }
  if (!(await cancelAsAbsent(booking))) throw new QueueError("INVALID_TRANSITION", "Không đánh vắng mặt được lịch này", 409);
  tellPatient(booking);
  return { bookingId: Number(booking.id), status: "NO_SHOW" };
};

/** Lịch của những ngày đã qua mà chưa hề check-in => NO_SHOW. Chỉ báo bệnh nhân cho lịch hôm qua (không dội thư về lịch cũ). */
const sweepAbsent = async ({ now = new Date(), limit = 500 } = {}) => {
  const today = todayDate();
  const yesterday = msToDate(now.getTime() - 24 * 3600 * 1000);
  const rows = await db.Appointment.findAll({
    where: {
      status: "CONFIRMED", workDate: { [Op.lt]: today },
      id: { [Op.notIn]: db.sequelize.literal("(SELECT appointment_id FROM visits WHERE appointment_id IS NOT NULL)") },
    },
    order: [["id", "ASC"]], limit, raw: true,
  });
  let marked = 0;
  for (const booking of rows) {
    try {
      if (!(await cancelAsAbsent(booking))) continue;
      marked += 1;
      if (booking.workDate >= yesterday) await tellPatient(booking);
    } catch (e) {
      logger.error(`[NoShow] lịch ${booking.id} lỗi:`, e.message);
    }
  }
  if (marked) logger.info(`[NoShow] đã chuyển ${marked} lịch quá ngày sang vắng mặt`);
  return marked;
};

const startNoShowSweeper = () => {
  const run = () => sweepAbsent().catch((e) => logger.error("[NoShow] sweeper error:", e.message));
  setTimeout(run, 30 * 1000).unref();
  setInterval(run, SWEEP_EVERY_MS).unref();
};

module.exports = { isOverdue, markAbsent, sweepAbsent, startNoShowSweeper };
