import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { queueApi } from "../../services/queueServices";
import { saveSitePass } from "../../utils/sitePass";
import { tr } from "../../utils/tr";

/** Mở từ mã QR ở sảnh (?site=...): đổi mã lấy giấy thông hành ngay, trước cả khi đăng nhập. */
export default function SitePassCapture() {
  const { search } = useLocation();
  const code = new URLSearchParams(search).get("site");
  useEffect(() => {
    if (!code) return;
    queueApi.sitePass(code).then((res) => {
      if (res.ok && res.data) {
        saveSitePass(res.data.pass, res.data.expiresInSec);
        toast.success(tr("Đã xác nhận bạn đang ở bệnh viện. Bạn có thể check-in.", "You are confirmed to be at the hospital. You can check in."), { toastId: "site-pass" });
      } else {
        toast.error(tr("Mã QR đã hết hạn, vui lòng quét lại mã đang hiện trên màn hình.", "The QR code has expired, please scan the code now shown on the screen."), { toastId: "site-pass" });
      }
    });
  }, [code]);
  return null;
}
