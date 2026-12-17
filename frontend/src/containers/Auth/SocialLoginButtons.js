import React from "react";
import { useGoogleLogin } from "@react-oauth/google";
import FacebookLogin from "@greatsumini/react-facebook-login";
import "./SocialLoginButtons.scss";

const GOOGLE_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
const FACEBOOK_ID = process.env.REACT_APP_FACEBOOK_APP_ID;

const Btn = ({ kind, label, onClick, disabled }) => (
  <button
    type="button"
    className={`slb-btn slb-${kind}`}
    onClick={onClick}
    disabled={disabled}
  >
    <span className="slb-icon">
      <i className={kind === "google" ? "fab fa-google" : "fab fa-facebook-f"}></i>
    </span>
    <span className="slb-text">{label}</span>
  </button>
);

// Nút Google: chỉ mount khi đã có Client ID (useGoogleLogin cần GoogleOAuthProvider có clientId)
const GoogleButton = ({ onToken, onError, disabled }) => {
  const login = useGoogleLogin({
    onSuccess: (res) => onToken(res.access_token),
    onError: () => onError("Đăng nhập Google thất bại"),
    onNonOAuthError: () => onError("Bạn đã đóng cửa sổ đăng nhập Google"),
  });
  return (
    <Btn kind="google" label="Đăng nhập bằng Google" onClick={() => login()} disabled={disabled} />
  );
};

/**
 * Nút đăng nhập Google/Facebook cho cổng bệnh nhân. Chỉ lấy access token của nhà cung cấp;
 * server tự xác thực token rồi cấp phiên (xem backend/src/services/socialAuthService.js).
 * Props: onGoogle(accessToken), onFacebook(accessToken), onError(message), disabled.
 * Chưa cấu hình Client ID/App ID thì nút vẫn hiện nhưng báo rõ lý do khi bấm.
 */
const SocialLoginButtons = ({ onGoogle, onFacebook, onError, disabled }) => (
  <div className="slb">
    {GOOGLE_ID ? (
      <GoogleButton onToken={onGoogle} onError={onError} disabled={disabled} />
    ) : (
      <Btn
        kind="google"
        label="Đăng nhập bằng Google"
        disabled={disabled}
        onClick={() =>
          onError("Đăng nhập Google chưa được cấu hình (thiếu REACT_APP_GOOGLE_CLIENT_ID).")
        }
      />
    )}
    {FACEBOOK_ID ? (
      <FacebookLogin
        appId={FACEBOOK_ID}
        autoLoad={false}
        onSuccess={(res) => onFacebook(res.accessToken)}
        onFail={() => onError("Đăng nhập Facebook thất bại")}
        render={({ onClick }) => (
          <Btn kind="facebook" label="Đăng nhập bằng Facebook" onClick={onClick} disabled={disabled} />
        )}
      />
    ) : (
      <Btn
        kind="facebook"
        label="Đăng nhập bằng Facebook"
        disabled={disabled}
        onClick={() =>
          onError("Đăng nhập Facebook chưa được cấu hình (thiếu REACT_APP_FACEBOOK_APP_ID).")
        }
      />
    )}
  </div>
);

export default SocialLoginButtons;
