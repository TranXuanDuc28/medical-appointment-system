import { io } from "socket.io-client";
const PATH = process.env.REACT_APP_BACKEND_URL || "http://localhost:8080";
let socket;

export function getSocket() {
  if (!socket) {
    // withCredentials: gửi cookie httpOnly `jwt` khi handshake để server xác thực socket
    socket = io(PATH, { autoConnect: false, withCredentials: true });
  }
  return socket;
}

/**
 * Kết nối lại socket để handshake mang cookie `jwt` mới nhất
 * (sau khi đăng nhập mới hoặc vừa gọi /api/refresh-token).
 */
export function reconnectSocket() {
  const s = getSocket();
  s.__authedAs = null;
  if (s.connected) {
    s.disconnect();
  }
  s.connect();
}

/** Ngắt kết nối và xóa danh tính socket khi đăng xuất hoặc hết phiên. */
export function disconnectSocket() {
  if (!socket) return;
  socket.__authedAs = null;
  if (socket.connected) {
    socket.disconnect();
  }
}
