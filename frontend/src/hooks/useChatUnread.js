import { useCallback, useEffect, useState } from "react";
import axios from "../axios";
import { getSocket } from "../socket";

/** Tổng số tin nhắn chưa đọc của người đang đăng nhập, cập nhật khi có tin mới hoặc vừa đọc. */
export default function useChatUnread(userId) {
  const [total, setTotal] = useState(0);

  const load = useCallback(() => {
    if (!userId) return setTotal(0);
    Promise.resolve(axios.get("/api/chat/unread"))
      .then((res) => res && res.errCode === 0 && setTotal(res.data.total || 0))
      .catch(() => {});
  }, [userId]);

  useEffect(() => {
    load();
    const socket = getSocket();
    // chờ một nhịp để trang chat (nếu đang mở đúng người) kịp đánh dấu đã đọc
    const onMsg = () => setTimeout(load, 400);
    socket.on("RECEIVED_MSG", onMsg);
    window.addEventListener("chat:read", load);
    return () => {
      socket.off("RECEIVED_MSG", onMsg);
      window.removeEventListener("chat:read", load);
    };
  }, [load]);

  return total;
}
