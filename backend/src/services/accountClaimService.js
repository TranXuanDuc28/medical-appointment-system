const logger = require("../utils/logger");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
import db from "../models/index";
import emailService from "./emailServices";

/**
 * Khách đặt lịch có tài khoản chưa có mật khẩu. Muốn dùng tài khoản đó phải chứng minh sở hữu email:
 * gửi link, chủ email tự đặt mật khẩu trên trang mở ra. Mật khẩu nhập lúc đăng ký KHÔNG được dùng.
 */
const MIN_PASSWORD = 8;
// Khoá riêng để token này không bao giờ được nhận như access token
const secret = () => {
  if (!process.env.JWT_SECRET) throw new Error("Thiếu biến môi trường JWT_SECRET");
  return `${process.env.JWT_SECRET}:claim-account`;
};

const isClaimable = (user) => Boolean(user && user.roleId === "R3" && !user.password && user.isActive !== false && !user.deletedAt);

const findGuest = async (where) => {
  const user = await db.User.findOne({ where, raw: true, paranoid: false });
  return isClaimable(user) ? user : null;
};

/** Trả về null nếu email không phải tài khoản khách (để luồng đăng ký thường xử lý). */
const requestClaim = async (email) => {
  const user = await findGuest({ email });
  if (!user) return null;
  const token = jwt.sign({ uid: user.id }, secret(), { expiresIn: "30m" });
  try {
    await emailService.sendAccountClaimEmail({
      reciverEmail: user.email,
      patientName: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
      redirectLink: `${process.env.URL_REACT}/set-password?token=${token}`,
    });
  } catch (e) {
    logger.error("[ClaimAccount] không gửi được email:", e.message);
    return { errCode: 8, errMessage: "Không gửi được email đặt mật khẩu, vui lòng thử lại sau!" };
  }
  return {
    errCode: 0,
    errMessage: "Email này đã từng đặt lịch. Chúng tôi vừa gửi link đặt mật khẩu, bạn mở hộp thư để hoàn tất.",
  };
};

const claim = async ({ token, password } = {}) => {
  if (!token || typeof password !== "string" || password.length < MIN_PASSWORD) {
    return { errCode: 1, errMessage: `Mật khẩu cần ít nhất ${MIN_PASSWORD} ký tự!` };
  }
  let payload = null;
  try {
    payload = jwt.verify(token, secret());
  } catch (e) {
    return { errCode: 2, errMessage: "Liên kết không hợp lệ hoặc đã hết hạn!" };
  }
  const user = await findGuest({ id: payload.uid });
  // Đã có mật khẩu -> link chỉ dùng được một lần
  if (!user) return { errCode: 2, errMessage: "Liên kết đã được sử dụng hoặc không còn hiệu lực!" };
  await db.User.update({ password: bcrypt.hashSync(password, 10) }, { where: { id: user.id, password: null } });
  return { errCode: 0, errMessage: "Đặt mật khẩu thành công!", email: user.email };
};

module.exports = { requestClaim, claim, MIN_PASSWORD };
