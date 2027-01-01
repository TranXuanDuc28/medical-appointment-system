import { requestForToken } from "../../firebase";
import { notifyApi } from "../../services/notifyServices";
import { tr } from "../../utils/tr";

const KEY = "lc_push_token";

export const pushSupported = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
export const pushPermission = () => (pushSupported() ? window.Notification.permission : "unsupported");

/** Vì sao vừa rồi không bật được: mỗi trường hợp người dùng phải làm một việc khác nhau. */
export const pushFailureText = () => {
  if (pushPermission() === "unsupported") return tr("Trình duyệt này không hỗ trợ thông báo đẩy.", "This browser does not support push notifications.");
  if (pushPermission() === "denied") {
    return tr("Trình duyệt đang chặn thông báo. Bấm biểu tượng bên trái địa chỉ web, cho phép Thông báo rồi tải lại trang.",
      "Notifications are blocked. Click the icon left of the address, allow Notifications, then reload.");
  }
  if (pushPermission() === "default") return tr("Bạn chưa chọn Cho phép khi trình duyệt hỏi. Hãy bấm bật lại.", "You did not choose Allow. Please try again.");
  return tr("Đã cho phép nhưng trình duyệt không cấp được mã thiết bị. Tải lại trang rồi thử lại, hoặc dùng Chrome/Edge ở cửa sổ thường.",
    "Permission granted but no device token was issued. Reload and retry, or use a normal Chrome/Edge window.");
};

/** Lấy mã thiết bị và gắn vào tài khoản đang đăng nhập. Trả false nếu người dùng từ chối hoặc máy chủ chưa cấu hình. */
export const enablePush = async (config) => {
  if (!pushSupported()) return false;
  const token = await requestForToken(config);
  if (!token) return false;
  await notifyApi.addDevice(token);
  window.localStorage.setItem(KEY, token);
  return true;
};

/** Gọi khi đăng xuất: điện thoại dùng chung không được nhận thông báo của người trước. */
export const forgetDevice = async () => {
  const token = window.localStorage.getItem(KEY);
  if (!token) return;
  window.localStorage.removeItem(KEY);
  try {
    await notifyApi.removeDevice(token);
  } catch (e) {
    // không chặn đăng xuất
  }
};
