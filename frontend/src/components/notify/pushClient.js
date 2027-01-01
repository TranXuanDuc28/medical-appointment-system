import { requestForToken } from "../../firebase";
import { notifyApi } from "../../services/notifyServices";

const KEY = "lc_push_token";

export const pushSupported = () => typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
export const pushPermission = () => (pushSupported() ? window.Notification.permission : "unsupported");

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
