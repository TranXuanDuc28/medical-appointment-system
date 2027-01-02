import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { BellRing } from "lucide-react";
import moment from "moment";
import { notifyAdminApi } from "../../../services/notifyServices";
import { showConfirm } from "../../../components/dialog/dialog";
import { enablePush } from "../../../components/notify/pushClient";
import { tr } from "../../../utils/tr";
import "./ManageNotifications.scss";

const FIREBASE_FIELDS = ["apiKey", "authDomain", "projectId", "storageBucket", "messagingSenderId", "appId", "vapidKey"];
const OA_FIELDS = [
  ["appId", "App ID"],
  ["appSecret", "App Secret"],
  ["refreshToken", "Refresh token"],
  ["templateId", "Template ID (ZNS)"],
];
const QR_TEXT = {
  starting: () => tr("Đang lấy mã QR…", "Getting the QR code…"),
  waiting: () => tr("Mở Zalo trên điện thoại và quét mã này", "Open Zalo on your phone and scan this code"),
  scanned: () => tr("Đã quét, bấm Đồng ý trên điện thoại", "Scanned, approve on your phone"),
  expired: () => tr("Mã hết hạn, bấm lấy mã mới", "Code expired, request a new one"),
  declined: () => tr("Đã từ chối trên điện thoại", "Declined on the phone"),
  error: () => tr("Đăng nhập thất bại", "Sign-in failed"),
  connected: () => tr("Đã kết nối", "Connected"),
};
const CHANNEL_NAMES = {
  PUSH: () => "Firebase",
  ZALO_PERSONAL: () => tr("Zalo cá nhân", "Zalo personal"),
  ZALO_OA: () => "Zalo OA",
};
const STATUS_NAMES = {
  SENT: () => tr("Đã gửi", "Sent"),
  FAILED: () => tr("Lỗi", "Failed"),
  SKIPPED: () => tr("Bỏ qua", "Skipped"),
};

/** Kênh đang thật sự dùng được, và kênh đã bật nhưng còn thiếu gì. */
const summarize = (cfg) => {
  const using = [tr("Chuông trong web", "In-app bell")];
  const missing = [];
  if (cfg.pushEnabled) {
    if (cfg.firebase.webReady && cfg.firebase.serverReady) using.push("Firebase");
    else missing.push(tr("Firebase đã bật nhưng thiếu khoá", "Firebase is on but keys are missing"));
  }
  if (cfg.zaloMode === "personal") {
    if (cfg.zaloPersonal.connected) using.push(CHANNEL_NAMES.ZALO_PERSONAL());
    else missing.push(tr("Zalo cá nhân chưa kết nối", "Zalo personal is not connected"));
  }
  if (cfg.zaloMode === "oa") {
    if (cfg.zaloOA.ready) using.push("Zalo OA");
    else missing.push(tr("Zalo OA chưa đủ cấu hình", "Zalo OA settings are incomplete"));
  }
  return { using, missing };
};

const BACKEND = process.env.REACT_APP_BACKEND_URL || window.location.origin;

/** Nhờ tiện ích trình duyệt lấy phiên Zalo Web đang đăng nhập và gửi về máy chủ kèm mã dùng một lần. */
const askExtension = (type, data, timeoutMs) =>
  new Promise((resolve, reject) => {
    const requestId = `lc-${Date.now()}`;
    let timer = null;
    const onMessage = (event) => {
      const m = event.data;
      if (event.source !== window || !m || m.__zaloExt !== true || m.type !== "RESPONSE" || m.requestId !== requestId) return;
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      if (m.success) resolve(m.data);
      else reject(new Error(m.error));
    };
    timer = setTimeout(() => {
      window.removeEventListener("message", onMessage);
      reject(new Error(tr("Tiện ích không phản hồi. Kiểm tra đã cài và tải lại trang chưa.", "The extension did not respond. Check it is installed and reload.")));
    }, timeoutMs);
    window.addEventListener("message", onMessage);
    window.postMessage({ __zaloExt: true, type, requestId, data }, window.location.origin);
  });

export default function ManageNotifications() {
  useSelector((state) => state.app.language); // vẽ lại khi đổi VI/EN
  const [cfg, setCfg] = useState(null);
  const [web, setWeb] = useState({});
  const [oa, setOa] = useState({});
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState([]);

  const loadLog = useCallback(() => notifyAdminApi.deliveries().then(setLog).catch(() => {}), []);
  useEffect(() => {
    loadLog();
    const timer = setInterval(loadLog, 10000);
    return () => clearInterval(timer);
  }, [loadLog]);

  const apply = useCallback((data) => {
    setCfg(data);
    setWeb(data.firebase.web);
    setOa({ appId: data.zaloOA.appId, templateId: data.zaloOA.templateId, appSecret: "", refreshToken: "" });
  }, []);

  useEffect(() => {
    notifyAdminApi.get().then(apply).catch((e) => toast.error(e.message));
  }, [apply]);

  // Đang chờ quét QR thì hỏi trạng thái liên tục
  const qrStatus = cfg && cfg.zaloPersonal.qr && cfg.zaloPersonal.qr.status;
  useEffect(() => {
    if (!["starting", "waiting", "scanned"].includes(qrStatus)) return undefined;
    const timer = setInterval(() => {
      notifyAdminApi.zaloStatus().then((z) => setCfg((c) => ({ ...c, zaloPersonal: z }))).catch(() => {});
    }, 2000);
    return () => clearInterval(timer);
  }, [qrStatus]);

  const run = async (work, done) => {
    setBusy(true);
    try {
      await work();
      if (done) toast.success(done);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
      loadLog();
    }
  };

  const save = (body) => run(async () => apply(await notifyAdminApi.save(body)), tr("Đã lưu", "Saved"));

  const connectByExtension = () =>
    run(async () => {
      const { code } = await notifyAdminApi.zaloCode();
      await askExtension("IMPORT_ZALO_SESSION", { code, backend_url: BACKEND, login_timeout_ms: 120000 }, 150000);
      apply(await notifyAdminApi.get());
    }, tr("Đã kết nối Zalo", "Zalo connected"));

  const disconnect = async () => {
    const ok = await showConfirm(tr("Ngắt kết nối tài khoản Zalo này?", "Disconnect this Zalo account?"));
    if (ok) run(async () => { const z = await notifyAdminApi.zaloLogout(); setCfg((c) => ({ ...c, zaloPersonal: z })); });
  };

  const testButton = (channel, needsPhone) => (
    <button type="button" className="nf-btn" disabled={busy || (needsPhone && !phone)}
      onClick={() => run(() => notifyAdminApi.test(channel, phone), tr("Đã gửi tin thử", "Test message sent"))}>
      {tr("Gửi thử", "Send test")}
    </button>
  );

  if (!cfg) return <div className="nf-page">{tr("Đang tải…", "Loading…")}</div>;
  const zp = cfg.zaloPersonal;
  const summary = summarize(cfg);

  return (
    <div className="nf-page">
      <div className="nf-card nf-head">
        <div className="nf-icon"><BellRing size={22} /></div>
        <div>
          <h2>{tr("Kênh thông báo cho bệnh nhân", "Patient notification channels")}</h2>
          <p>{tr("Chuông trong web luôn bật. Chọn thêm kênh gửi ra ngoài ứng dụng.", "The in-app bell is always on. Choose extra channels.")}</p>
        </div>
      </div>

      <div className="nf-card nf-summary">
        <span>{tr("Đang dùng", "In use")}:</span>
        {summary.using.map((name) => <b key={name} className="nf-chip">{name}</b>)}
        {summary.missing.map((text) => <b key={text} className="nf-chip warn">{text}</b>)}
      </div>

      <div className="nf-card">
        <h3>{tr("Đẩy thông báo qua Firebase", "Firebase push notifications")}</h3>
        <label className="nf-check">
          <input type="checkbox" checked={cfg.pushEnabled} disabled={busy} onChange={(e) => save({ pushEnabled: e.target.checked })} />
          {tr("Bật đẩy thông báo ra điện thoại và trình duyệt", "Send push notifications to phones and browsers")}
        </label>
        <p className="nf-note">
          {tr("Khoá máy chủ", "Server key")}: <b className={cfg.firebase.serverReady ? "ok" : "no"}>{cfg.firebase.serverReady ? tr("đã có", "set") : tr("thiếu biến FIREBASE_* trong .env", "missing FIREBASE_* in .env")}</b>
          {" · "}
          {tr("Khoá web", "Web key")}: <b className={cfg.firebase.webReady ? "ok" : "no"}>{cfg.firebase.webReady ? tr("đã có", "set") : tr("chưa đủ", "incomplete")}</b>
        </p>
        <div className="nf-grid">
          {FIREBASE_FIELDS.map((f) => (
            <label key={f}>
              <span>{f}</span>
              <input value={web[f] || ""} autoComplete="off" onChange={(e) => setWeb({ ...web, [f]: e.target.value })} />
            </label>
          ))}
        </div>
        <div className="nf-actions">
          <button type="button" className="nf-btn primary" disabled={busy} onClick={() => save({ firebaseWeb: web })}>{tr("Lưu khoá web", "Save web key")}</button>
          <button type="button" className="nf-btn" disabled={busy || !cfg.firebase.webReady}
            onClick={() => run(async () => { if (!(await enablePush(cfg.firebase.web))) throw new Error(tr("Trình duyệt chưa cho phép thông báo", "Notifications are blocked")); }, tr("Đã bật trên máy này", "Enabled on this device"))}>
            {tr("Bật trên máy này", "Enable on this device")}
          </button>
          {testButton("push", false)}
        </div>
      </div>

      <div className="nf-card">
        <h3>Zalo</h3>
        <div className="nf-modes">
          {[
            ["off", tr("Tắt", "Off")],
            ["personal", tr("Tài khoản cá nhân", "Personal account")],
            ["oa", "Official Account"],
          ].map(([mode, label]) => (
            <button type="button" key={mode} className={cfg.zaloMode === mode ? "on" : ""} disabled={busy} onClick={() => save({ zaloMode: mode })}>{label}</button>
          ))}
        </div>
        <p className="nf-note">{tr("Chỉ gửi việc cần làm ngay, và chỉ cho bệnh nhân đã tự bật nhận Zalo.", "Only urgent items, and only to patients who opted in.")}</p>
        <label className="nf-phone">
          <span>{tr("Số điện thoại nhận tin thử", "Phone number for test messages")}</span>
          <input value={phone} inputMode="tel" onChange={(e) => setPhone(e.target.value)} placeholder="09xxxxxxxx" />
        </label>

        <h4>{tr("Tài khoản cá nhân", "Personal account")}</h4>
        <p className="nf-warn">
          {tr("Đây không phải cách chính thức của Zalo: tài khoản có thể bị khoá, và tin nhắn đi từ một số cá nhân. Nên dùng một số riêng của phòng khám.",
            "This is not an official Zalo method: the account can be locked. Use a dedicated clinic number.")}
        </p>
        <p className="nf-note">
          {zp.connected ? <b className="ok">{tr("Đã kết nối", "Connected")}</b> : <b className="no">{tr("Chưa kết nối", "Not connected")}</b>}
          {zp.profile && zp.profile.zaloId ? ` · ID ${zp.profile.zaloId}` : ""}
          {` · ${tr("Hôm nay đã gửi", "Sent today")} ${zp.sentToday}/${zp.dailyCap}`}
        </p>
        {zp.qr && zp.qr.status !== "connected" && (
          <div className="nf-qr">
            {zp.qr.status === "waiting" && zp.qr.image && <img alt="QR Zalo" src={`data:image/png;base64,${zp.qr.image}`} />}
            <span>{(QR_TEXT[zp.qr.status] || (() => zp.qr.status))()}{zp.qr.error ? `: ${zp.qr.error}` : ""}</span>
          </div>
        )}
        <div className="nf-actions">
          <button type="button" className="nf-btn primary" disabled={busy}
            onClick={() => run(async () => { const z = await notifyAdminApi.zaloQr(); setCfg((c) => ({ ...c, zaloPersonal: z })); })}>
            {tr("Quét QR", "Scan QR")}
          </button>
          <button type="button" className="nf-btn" disabled={busy} onClick={connectByExtension}>{tr("Lấy từ tiện ích trình duyệt", "Import via browser extension")}</button>
          {zp.connected && <button type="button" className="nf-btn danger" disabled={busy} onClick={disconnect}>{tr("Ngắt kết nối", "Disconnect")}</button>}
          {testButton("zaloPersonal", true)}
        </div>

        <h4>Official Account (ZNS)</h4>
        <p className="nf-note">
          {tr("Dùng khi bệnh viện đã có OA và mẫu tin được duyệt (hai tham số: title, content). Ô khoá để trống là giữ nguyên.",
            "Use once the hospital has an OA and an approved template (parameters: title, content). Leave secrets blank to keep them.")}
        </p>
        <div className="nf-grid">
          {OA_FIELDS.map(([f, label]) => {
            const saved = (f === "appSecret" && cfg.zaloOA.hasAppSecret) || (f === "refreshToken" && cfg.zaloOA.hasRefreshToken);
            return (
              <label key={f}>
                <span>{label}</span>
                <input type={f === "appSecret" || f === "refreshToken" ? "password" : "text"} autoComplete="new-password" value={oa[f] || ""}
                  placeholder={saved ? tr("đã lưu", "saved") : ""} onChange={(e) => setOa({ ...oa, [f]: e.target.value })} />
              </label>
            );
          })}
        </div>
        <div className="nf-actions">
          <button type="button" className="nf-btn primary" disabled={busy} onClick={() => save({ zaloOA: oa })}>{tr("Lưu cấu hình OA", "Save OA settings")}</button>
          {testButton("zaloOA", true)}
        </div>
      </div>

      <div className="nf-card">
        <h3>{tr("Tin đã gửi gần đây", "Recently sent")}</h3>
        <p className="nf-note">{tr("30 tin mới nhất gửi ra ngoài ứng dụng, tự làm mới mỗi 10 giây.", "Latest 30 messages sent outside the app, refreshed every 10 seconds.")}</p>
        <div className="nf-table">
          <table>
            <thead>
              <tr>
                {[tr("Giờ", "Time"), tr("Người nhận", "Recipient"), tr("Nội dung", "Message"), tr("Kênh", "Channel"), tr("Kết quả", "Result")].map((h) => <th key={h}>{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {!log.length && <tr><td colSpan={5} className="nf-empty">{tr("Chưa có tin nào", "Nothing sent yet")}</td></tr>}
              {log.map((r) => (
                <tr key={r.id}>
                  <td>{moment(r.createdAt).format("HH:mm:ss DD/MM")}</td>
                  <td>{r.userName || r.recipient || "—"}</td>
                  <td>{r.title}</td>
                  <td>{(CHANNEL_NAMES[r.channel] || (() => r.channel))()}</td>
                  <td>
                    <b className={`nf-status ${r.status.toLowerCase()}`}>{STATUS_NAMES[r.status]()}</b>
                    {r.detail && <small>{r.detail}</small>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
