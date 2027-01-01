import React, { useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { QRCodeSVG } from "qrcode.react";
import { queueApi } from "../../services/queueServices";
import "./CheckInScreen.scss";
import { tr } from "../../utils/tr";

/** Màn hình đặt ở sảnh: mã QR đổi mỗi phút để bệnh nhân quét và tự check-in. */
export default function CheckInScreen() {
  useSelector((state) => state.app.language); // vẽ lại khi đổi VI/EN
  const [code, setCode] = useState("");
  const [error, setError] = useState(false);

  useEffect(() => {
    let timer;
    let alive = true;
    const load = async () => {
      const res = await queueApi.checkInQr();
      if (!alive) return;
      const data = res.ok ? res.data : null;
      setError(!data);
      setCode(data ? data.code : "");
      // tải mã mới ngay khi mã hiện tại hết phút; lỗi thì thử lại sau 5 giây
      timer = setTimeout(load, data ? (data.expiresInSec + 1) * 1000 : 5000);
    };
    load();
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, []);

  const url = code ? `${window.location.origin}/ve-kham?site=${code}` : "";
  const isLocal = window.location.hostname === "localhost";

  return (
    <div className="checkin-screen">
      <h1>{tr("Quét mã để check-in", "Scan to check in")}</h1>
      <p>{tr("Mở camera điện thoại, quét mã bên dưới rồi bấm", "Open your phone camera, scan the code below and press")}{" "}<b>Check-in</b>.</p>
      <div className="checkin-screen-qr">
        {url ? <QRCodeSVG value={url} size={320} /> : <span>{error ? tr("Không lấy được mã, đang thử lại...", "Cannot get a code, retrying...") : tr("Đang tải mã...", "Loading code...")}</span>}
      </div>
      <p className="checkin-screen-note">{tr("Mã tự đổi mỗi phút. Không quét được, vui lòng đến quầy lễ tân.", "The code changes every minute. If you cannot scan it, please go to the reception desk.")}</p>
      {isLocal && url && (
        // chỉ khi chạy thử trên máy: điện thoại không mở được localhost
        <a href={url} target="_blank" rel="noreferrer">{tr("Mở thử trên máy này", "Open on this device to test")}</a>
      )}
    </div>
  );
}
