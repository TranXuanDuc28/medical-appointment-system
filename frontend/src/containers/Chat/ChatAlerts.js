import { useEffect } from "react";
import { useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { getSocket } from "../../socket";

/** Báo tin nhắn mới khi người nhận đang ở trang khác trang chat. */
export default function ChatAlerts() {
  const staff = useSelector((s) => (s.user.isLoggedIn ? s.user.userInfo : null));
  const patient = useSelector((s) => (s.patient.isLoggedInPatient ? s.patient.patientInfo : null));
  const language = useSelector((s) => s.app.language);
  const history = useHistory();
  const { pathname } = useLocation();
  const meId = Number((patient || staff)?.id) || 0;
  const chatPath = patient ? "/chat-patient" : "/doctor/chat";

  useEffect(() => {
    if (!meId || pathname === chatPath) return undefined;
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const onMsg = (payload) => {
      const msg = payload && payload.data ? payload.data : payload;
      if (!msg || Number(msg.receiver?.id) !== meId) return;
      const from = msg.sender?.name || (language === "en" ? "Someone" : "Người dùng");
      toast.info(
        language === "en" ? `New message from ${from}` : `Tin nhắn mới từ ${from}`,
        // một thông báo cho mỗi người gửi, tránh chồng chất
        { toastId: `chat-${msg.sender?.id}`, onClick: () => history.push(chatPath) }
      );
    };
    socket.on("RECEIVED_MSG", onMsg);
    return () => socket.off("RECEIVED_MSG", onMsg);
  }, [meId, pathname, chatPath, language, history]);

  return null;
}
