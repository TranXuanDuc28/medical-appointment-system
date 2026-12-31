import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import { queueApi } from "../../services/queueServices";
import { saveSitePass } from "../../utils/sitePass";

/** Mở từ mã QR ở sảnh (?site=...): đổi mã lấy giấy thông hành ngay, trước cả khi đăng nhập. */
export default function SitePassCapture() {
  const { search } = useLocation();
  const code = new URLSearchParams(search).get("site");
  useEffect(() => {
    if (!code) return;
    queueApi.sitePass(code).then((res) => {
      if (res.ok && res.data) {
        saveSitePass(res.data.pass, res.data.expiresInSec);
        toast.success("Đã xác nhận bạn đang ở bệnh viện. Bạn có thể check-in.", { toastId: "site-pass" });
      } else {
        toast.error("Mã QR đã hết hạn, vui lòng quét lại mã đang hiện trên màn hình.", { toastId: "site-pass" });
      }
    });
  }, [code]);
  return null;
}
