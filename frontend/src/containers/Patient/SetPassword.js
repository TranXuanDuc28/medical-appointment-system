import React, { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { claimAccount } from "../../services/userServices";
import HomeHeader from "../HomePage/HomeHeader";
import HomeFooter from "../HomePage/HomeFooter";
import "./VerifyEmail.scss";

const SetPassword = () => {
  const token = new URLSearchParams(useLocation().search).get("token");
  const [password, setPassword] = useState("");
  const [again, setAgain] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (password.length < 8) return setMessage("Mật khẩu cần ít nhất 8 ký tự.");
    if (password !== again) return setMessage("Hai mật khẩu chưa giống nhau.");
    setBusy(true);
    setMessage("");
    try {
      const res = await claimAccount({ token, password });
      if (res && res.errCode === 0) setDone(true);
      else setMessage((res && res.errMessage) || "Không đặt được mật khẩu.");
    } catch (_) {
      setMessage("Không kết nối được máy chủ, vui lòng thử lại.");
    }
    setBusy(false);
  };

  return (
    <div className="verify-email-page">
      <HomeHeader isShowBanner={false} />
      <main className="verify-email-main">
        <div className="verify-card">
          <div className="verify-banner is-success">
            <h1>{done ? "Đã đặt mật khẩu!" : "Đặt mật khẩu tài khoản"}</h1>
          </div>
          <div className="verify-body">
            {done ? (
              <>
                <p className="verify-desc">
                  Bạn đăng nhập bằng email đã đặt lịch và mật khẩu vừa tạo để xem lịch hẹn, vé khám.
                </p>
                <div className="verify-actions">
                  <Link to="/login" className="btn-verify-primary">
                    Đăng nhập
                  </Link>
                </div>
              </>
            ) : (
              <form onSubmit={submit}>
                <input
                  type="password"
                  className="form-control mb-2"
                  placeholder="Mật khẩu mới (ít nhất 8 ký tự)"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <input
                  type="password"
                  className="form-control mb-2"
                  placeholder="Nhập lại mật khẩu"
                  autoComplete="new-password"
                  value={again}
                  onChange={(e) => setAgain(e.target.value)}
                />
                {message && <p className="text-danger">{message}</p>}
                <div className="verify-actions">
                  <button type="submit" className="btn-verify-primary" disabled={busy || !token}>
                    {busy ? "Đang lưu..." : "Lưu mật khẩu"}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </main>
      <HomeFooter />
    </div>
  );
};

export default SetPassword;
