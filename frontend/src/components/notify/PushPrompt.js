import React, { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { BellRing } from "lucide-react";
import { notifyApi } from "../../services/notifyServices";
import { tr } from "../../utils/tr";
import { enablePush, pushPermission } from "./pushClient";
import "./PushPrompt.scss";

const DISMISSED = "lc_push_prompt_dismissed";
const QUIET_DAYS = 14;
const recentlyDismissed = () => Date.now() - Number(window.localStorage.getItem(DISMISSED) || 0) < QUIET_DAYS * 86400000;

/**
 * Nhắc bật thông báo đúng lúc người bệnh đang chờ. Chỉ hiện khi trình duyệt còn hỏi được quyền
 * (chưa cho phép, chưa chặn) và họ chưa tự tắt; bấm "Để sau" thì yên 14 ngày.
 */
export default function PushPrompt() {
  const [config, setConfig] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (pushPermission() !== "default" || recentlyDismissed()) return undefined;
    let alive = true;
    notifyApi.channels()
      .then((c) => { if (alive && c.push.available && c.prefs.push) setConfig(c.push.config); })
      .catch(() => {});
    return () => { alive = false; };
  }, []);

  if (!config) return null;

  const later = () => {
    window.localStorage.setItem(DISMISSED, String(Date.now()));
    setConfig(null);
  };

  const enable = async () => {
    setBusy(true);
    try {
      if (await enablePush(config)) {
        await notifyApi.savePrefs({ push: true });
        toast.success(tr("Đã bật. Chúng tôi sẽ báo khi sắp tới lượt bạn.", "Enabled. We will alert you when your turn is near."));
        setConfig(null);
      } else if (pushPermission() === "denied") {
        toast.warn(tr("Trình duyệt đang chặn thông báo. Bạn có thể cho phép lại trong cài đặt trang.", "Notifications are blocked. You can allow them in the site settings."));
        later();
      }
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="push-prompt">
      <BellRing size={20} />
      <div>
        <strong>{tr("Bật thông báo để không lỡ lượt", "Turn on alerts so you do not miss your turn")}</strong>
        <span>{tr("Điện thoại sẽ báo khi sắp tới lượt và khi bác sĩ gọi số.", "Your device will tell you when your turn is near and when you are called.")}</span>
      </div>
      <button type="button" className="pp-on" disabled={busy} onClick={enable}>{tr("Bật ngay", "Turn on")}</button>
      <button type="button" className="pp-later" onClick={later}>{tr("Để sau", "Later")}</button>
    </div>
  );
}
