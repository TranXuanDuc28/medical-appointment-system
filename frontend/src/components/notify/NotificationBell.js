import React, { useCallback, useEffect, useRef, useState } from "react";
import { useHistory } from "react-router-dom";
import { toast } from "react-toastify";
import { Bell } from "lucide-react";
import moment from "moment";
import { getSocket } from "../../socket";
import { notifyApi } from "../../services/notifyServices";
import { tr } from "../../utils/tr";
import { enablePush, forgetDevice, pushFailureText, pushPermission } from "./pushClient";
import "./NotificationBell.scss";

const targetOf = (n) => (/^(QUEUE_|APPT_)/.test(n.type) ? "/ve-kham" : n.type === "FEEDBACK_INVITE" ? "/lich-hen" : null);

/** Chuông thông báo của bệnh nhân: xem lại, đánh dấu đã đọc, và chọn nhận qua điện thoại / Zalo. */
export default function NotificationBell() {
  const history = useHistory();
  const box = useRef(null);
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [channels, setChannels] = useState(null);
  const [permission, setPermission] = useState(pushPermission());
  const [busy, setBusy] = useState(false);
  const [pendingPush, setPendingPush] = useState(null); // ý người dùng trong lúc đang đăng ký thiết bị

  const load = useCallback(async () => {
    try {
      const data = await notifyApi.list();
      setItems(data.items || []);
      setUnread(data.unreadCount || 0);
    } catch (e) {
      // giữ danh sách đang có
    }
  }, []);

  useEffect(() => {
    load();
    notifyApi.channels().then((c) => {
      setChannels(c);
      // đã cho phép từ trước: lấy lại mã thiết bị (mã có thể đổi)
      if (c.prefs.push && c.push.available && pushPermission() === "granted") enablePush(c.push.config).catch(() => {});
    }).catch(() => {});
    const socket = getSocket();
    if (!socket.connected) socket.connect();
    const onNew = ({ notification }) => {
      toast.info(<div><strong>{notification.title}</strong><div>{notification.body}</div></div>);
      load();
    };
    socket.on("NOTIFICATION_NEW", onNew);
    return () => socket.off("NOTIFICATION_NEW", onNew);
  }, [load]);

  useEffect(() => {
    if (!open) return undefined;
    const outside = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, [open]);

  const openItem = async (n) => {
    if (!n.readAt) notifyApi.read(n.id).then(load).catch(() => {});
    const to = targetOf(n);
    if (to) { setOpen(false); history.push(to); }
  };

  const setPref = async (key, value) => {
    setBusy(true);
    // Đăng ký với Firebase mất vài giây (lần đầu trên iPhone): tích ngay, thất bại thì trả lại.
    if (key === "push") setPendingPush(value);
    try {
      if (key === "push" && value) {
        const ok = await enablePush(channels.push.config);
        setPermission(pushPermission());
        if (!ok) {
          toast.warn(pushFailureText());
          return;
        }
      }
      if (key === "push" && !value) await forgetDevice();
      const prefs = await notifyApi.savePrefs({ [key]: value });
      setChannels((c) => ({ ...c, prefs }));
    } catch (e) {
      toast.error(e.message);
    } finally {
      setPendingPush(null);
      setBusy(false);
    }
  };

  const pushOn = !!channels && channels.prefs.push && permission === "granted";

  return (
    <div className="noti" ref={box}>
      <button type="button" className="noti-btn" aria-label={tr("Thông báo", "Notifications")} onClick={() => { setOpen(!open); if (!open) load(); }}>
        <Bell size={19} />
        {unread > 0 && <span className="noti-count">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <div className="noti-panel">
          <div className="noti-head">
            <strong>{tr("Thông báo", "Notifications")}</strong>
            {unread > 0 && (
              <button type="button" onClick={() => notifyApi.readAll().then(load).catch(() => {})}>{tr("Đọc tất cả", "Mark all read")}</button>
            )}
          </div>
          {channels && (channels.push.available || channels.zalo.available) && (
            <div className="noti-prefs">
              {channels.push.available && (
                <label>
                  <input type="checkbox" checked={pendingPush === null ? pushOn : pendingPush} disabled={busy} onChange={(e) => setPref("push", e.target.checked)} />
                  {tr("Báo về điện thoại này khi sắp tới lượt", "Alert this device when my turn is near")}
                </label>
              )}
              {pendingPush === true && (
                <small className="noti-pending" role="status">{tr("Đang bật trên thiết bị này…", "Turning on for this device…")}</small>
              )}
              {channels.zalo.available && (
                <label>
                  <input type="checkbox" checked={channels.prefs.zalo} disabled={busy} onChange={(e) => setPref("zalo", e.target.checked)} />
                  {tr("Nhắc qua Zalo (số điện thoại tài khoản)", "Remind me on Zalo (account phone number)")}
                </label>
              )}
            </div>
          )}
          <ul className="noti-list">
            {!items.length && <li className="noti-empty">{tr("Chưa có thông báo nào", "No notifications yet")}</li>}
            {items.map((n) => (
              <li key={n.id} className={n.readAt ? "" : "is-unread"}>
                <button type="button" onClick={() => openItem(n)}>
                  <strong>{n.title}</strong>
                  <span>{n.body}</span>
                  <time>{moment(n.createdAt).format("HH:mm DD/MM")}</time>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
