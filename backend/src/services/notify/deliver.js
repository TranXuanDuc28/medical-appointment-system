/**
 * Đưa một thông báo đã lưu ra ngoài ứng dụng theo cấu hình của quản trị và lựa chọn của người nhận.
 * Chỉ những việc người bệnh cần làm ngay mới gửi Zalo. Lỗi gửi không bao giờ làm hỏng nghiệp vụ.
 */
const db = require("../../models");
const logger = require("../../utils/logger");
const channels = require("./channels");
const prefs = require("./prefs");
const zaloPersonal = require("./zaloPersonal");
const zaloOA = require("./zaloOA");

const URGENT = /^(QUEUE_|APPT_)/;
const linkFor = () => `${(process.env.URL_REACT || "").replace(/\/$/, "")}/my-queue`;

const zalo = async (mode, { userId, title, body }) => {
  const user = await db.User.findOne({ where: { id: userId }, attributes: ["phoneNumber"], raw: true });
  if (!user || !user.phoneNumber) return;
  if (mode === "oa") await zaloOA.send(user.phoneNumber, { title, body });
  else await zaloPersonal.send(user.phoneNumber, `${title}\n${body || ""}\nXem chi tiết: ${linkFor()}`);
};

/** Trả true nếu được phép đẩy Firebase cho người này; Zalo (nếu có) chạy nền. */
const plan = async ({ userId, type, title, body }) => {
  try {
    const [config, choice] = await Promise.all([channels.get(), prefs.get(userId)]);
    if (config.zaloMode !== "off" && choice.zalo && URGENT.test(type)) {
      zalo(config.zaloMode, { userId, title, body }).catch((e) => logger.warn("[Notify] gửi Zalo lỗi:", e.message));
    }
    return config.pushEnabled && choice.push;
  } catch (e) {
    logger.warn("[Notify] đọc cấu hình kênh lỗi:", e.message);
    return true; // chưa chạy migration thì giữ hành vi cũ: vẫn đẩy
  }
};

module.exports = { plan };
