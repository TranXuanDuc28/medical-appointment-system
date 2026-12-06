import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";

const URL = process.env.REACT_APP_BACKEND_URL || "http://localhost:8080";

/**
 * Kết nối socket RIÊNG cho màn hình hàng đợi (không dùng chung socket của chat/đặt lịch).
 * Server xác thực bằng cookie `jwt` ở bước handshake, nên mỗi trang mở một kết nối mới sau khi đã đăng nhập,
 * và đóng khi rời trang.
 *
 * @param {Object}   opts
 * @param {number=}  opts.roomId     vào room phòng (TV / lễ tân)
 * @param {number=}  opts.doctorId   vào room bác sĩ
 * @param {Object}   opts.handlers   { TÊN_SỰ_KIỆN: (payload) => void }; luôn gọi bản mới nhất, không cần memo
 * @returns {{connected:boolean}}
 */
export default function useQueueSocket({ roomId, doctorId, enabled, handlers }) {
  const [connected, setConnected] = useState(false);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;

  useEffect(() => {
    // `enabled`: chỉ cần room cá nhân `user:<id>` (server tự cho vào khi handshake) – dùng cho bệnh nhân
    if (!roomId && !doctorId && !enabled) return undefined;
    const socket = io(URL, { withCredentials: true });

    const join = () => {
      if (roomId) socket.emit("QUEUE_JOIN_ROOM", { roomId: Number(roomId) }, (ack) => {
        if (ack && ack.errCode === 0 && ack.data && handlersRef.current.QUEUE_UPDATED) handlersRef.current.QUEUE_UPDATED(ack.data);
      });
      if (doctorId) socket.emit("QUEUE_JOIN_DOCTOR", { doctorId: Number(doctorId) });
    };

    socket.on("connect", () => { setConnected(true); join(); });
    socket.on("disconnect", () => setConnected(false));
    socket.on("connect_error", () => setConnected(false));

    const names = ["QUEUE_UPDATED", "TICKET_CALLED", "DOCTOR_QUEUE_UPDATED", "QUEUE_TICKET_UPDATED", "ERROR"];
    names.forEach((n) => socket.on(n, (p) => { const h = handlersRef.current[n]; if (h) h(p); }));

    return () => { socket.removeAllListeners(); socket.disconnect(); setConnected(false); };
  }, [roomId, doctorId, enabled]);

  return { connected };
}
