import { useEffect, useRef } from "react";
import { io } from "socket.io-client";

const URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8080";

// Một kết nối dùng chung cho mọi danh sách đang mở; đóng khi không còn màn nào cần
let socket = null;
let users = 0;

/**
 * Gọi `reload` khi máy chủ báo dữ liệu đổi, khi quay lại tab, và định kỳ (dự phòng mất kết nối).
 * `reload(true)` nghĩa là tải ngầm: không hiện vòng xoay, không báo lỗi.
 * @returns {Function} hàm huỷ theo dõi
 */
export function watchStaffData(reload, intervalMs = 30000) {
  if (!socket) socket = io(URL, { withCredentials: true });
  users += 1;
  const run = () => reload(true);
  const onVisible = () => { if (document.visibilityState === "visible") run(); };
  const current = socket;
  current.on("STAFF_DATA_CHANGED", run);
  current.on("connect", run);
  document.addEventListener("visibilitychange", onVisible);
  const timer = setInterval(run, intervalMs);

  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisible);
    current.off("STAFF_DATA_CHANGED", run);
    current.off("connect", run);
    users -= 1;
    if (!users && socket) { socket.disconnect(); socket = null; }
  };
}

export default function useStaffRefresh(reload, intervalMs) {
  const ref = useRef(reload);
  ref.current = reload;
  useEffect(() => watchStaffData((silent) => ref.current(silent), intervalMs), [intervalMs]);
}
