import React from "react";
import { useGoogleLogin } from "@react-oauth/google";
import FacebookLogin from "@greatsumini/react-facebook-login";

const GOOGLE_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID;
const FACEBOOK_ID = process.env.REACT_APP_FACEBOOK_APP_ID;

// Nút Google: chỉ mount khi đã có Client ID (useGoogleLogin cần GoogleOAuthProvider có clientId)
const GoogleButton = ({ onToken, onError }) => {
  const login = useGoogleLogin({
    onSuccess: (res) => onToken(res.access_token),
    onError: () => onError("Đăng nhập Google thất bại"),
    onNonOAuthError: () => onError("Bạn đã đóng cửa sổ đăng nhập Google"),
  });
  return (
    <i
      className="fab fa-google-plus-g google"
      role="button"
      title="Đăng nhập bằng Google"
      onClick={() => login()}
    ></i>
  );
};

/**
 * Props: onGoogle(accessToken), onFacebook(accessToken), onError(message)
 * Chưa cấu hình Client ID/App ID thì nút vẫn hiện nhưng báo rõ lý do khi bấm.
 */
const SocialLoginButtons = ({ onGoogle, onFacebook, onError }) => (
  <div className="social-login">
    {GOOGLE_ID ? (
      <GoogleButton onToken={onGoogle} onError={onError} />
    ) : (
      <i
        className="fab fa-google-plus-g google"
        role="button"
        title="Đăng nhập bằng Google"
        onClick={() =>
          onError("Đăng nhập Google chưa được cấu hình (thiếu REACT_APP_GOOGLE_CLIENT_ID).")
        }
      ></i>
    )}
    {FACEBOOK_ID ? (
      <FacebookLogin
        appId={FACEBOOK_ID}
        autoLoad={false}
        onSuccess={(res) => onFacebook(res.accessToken)}
        onFail={() => onError("Đăng nhập Facebook thất bại")}
        render={({ onClick }) => (
          <i
            className="fab fa-facebook-f facebook"
            role="button"
            title="Đăng nhập bằng Facebook"
            onClick={onClick}
          ></i>
        )}
      />
    ) : (
      <i
        className="fab fa-facebook-f facebook"
        role="button"
        title="Đăng nhập bằng Facebook"
        onClick={() =>
          onError("Đăng nhập Facebook chưa được cấu hình (thiếu REACT_APP_FACEBOOK_APP_ID).")
        }
      ></i>
    )}
  </div>
);

export default SocialLoginButtons;
