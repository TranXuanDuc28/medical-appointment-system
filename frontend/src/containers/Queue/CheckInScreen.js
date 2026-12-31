import React, { useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { queueApi } from "../../services/queueServices";
import "./CheckInScreen.scss";

/** Màn hình đặt ở sảnh: mã QR đổi mỗi phút để bệnh nhân quét và tự check-in. */
export default function CheckInScreen() {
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
      <h1>Quét mã để check-in</h1>
      <p>Mở camera điện thoại, quét mã bên dưới rồi bấm <b>Check-in</b>.</p>
      <div className="checkin-screen-qr">
        {url ? <QRCodeSVG value={url} size={320} /> : <span>{error ? "Không lấy được mã, đang thử lại..." : "Đang tải mã..."}</span>}
      </div>
      <p className="checkin-screen-note">Mã tự đổi mỗi phút. Không quét được, vui lòng đến quầy lễ tân.</p>
      {isLocal && url && (
        // chỉ khi chạy thử trên máy: điện thoại không mở được localhost
        <a href={url} target="_blank" rel="noreferrer">Mở thử trên máy này</a>
      )}
    </div>
  );
}
