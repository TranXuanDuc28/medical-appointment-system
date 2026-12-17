import React, { useState } from "react";
import { connect } from "react-redux";
import { Eye, EyeOff, Lock, Mail, ShieldCheck, X } from "lucide-react";
import * as actions from "../../store/actions";
import {
  handlePatientChatLogin,
  handleLoginGoogleApi,
  handleLoginFacebookApi,
} from "../../services/userServices";
import { reconnectSocket } from "../../socket";
import { LANGUAGE } from "../../utils/constant";
import logo from "../../assets/images/lifecare-logo.svg";
import heroImg from "../../assets/images/banner/lifecare-hero-1.jpg";
import SocialLoginButtons from "./SocialLoginButtons";
import RegisterModal from "./RegisterModal";
import "./LoginModal.scss";

const LoginModal = ({ lang, onClose, onLoginSuccess, patientLoginSuccess }) => {
  const isVi = lang !== LANGUAGE.EN;
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });
  const [isShowPassword, setIsShowPassword] = useState(false);
  const [errMessage, setErrMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showRegister, setShowRegister] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleLogin = async () => {
    if (!formData.username || !formData.password || isLoading) return;
    setErrMessage("");
    setIsLoading(true);

    try {
      const data = await handlePatientChatLogin(
        formData.username,
        formData.password
      );

      if (data && data.errCode !== 0) {
        setErrMessage(data.errMessage);
      } else if (data && data.errCode === 0) {
        patientLoginSuccess(data.users);
        reconnectSocket();
        onLoginSuccess();
      }
    } catch (error) {
      if (error.response && error.response.data) {
        setErrMessage(error.response.data.errMessage);
      } else {
        setErrMessage(
          isVi
            ? "Có lỗi xảy ra khi đăng nhập"
            : "An error occurred while signing in"
        );
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleLogin();
    }
  };

  // Đăng nhập Google/Facebook: gửi access token lên server, server tự xác thực rồi cấp cookie phiên.
  const handleSocialLogin = async (apiCall, accessToken) => {
    setErrMessage("");
    setIsLoading(true);
    try {
      const data = await apiCall(accessToken);
      if (data && data.errCode === 0) {
        patientLoginSuccess(data.users);
        reconnectSocket();
        onLoginSuccess();
      } else {
        setErrMessage(
          (data && data.errMessage) ||
            (isVi ? "Đăng nhập thất bại" : "Sign-in failed")
        );
      }
    } catch (error) {
      setErrMessage(
        (error.response &&
          error.response.data &&
          error.response.data.errMessage) ||
          (isVi
            ? "Không thể đăng nhập, vui lòng thử lại"
            : "Unable to sign in, please try again")
      );
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <>
      {!showRegister && (
        <div className="login-modal-overlay" onClick={onClose}>
          <div className="login-modal" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              className="close-btn"
              onClick={onClose}
              aria-label={isVi ? "Đóng" : "Close"}
            >
              <X size={18} />
            </button>

            <div className="login-modal-split">
              <aside
                className="login-aside"
                style={{ backgroundImage: `url(${heroImg})` }}
              >
                <div className="login-aside-overlay" />
                <div className="login-aside-text">
                  <div className="aside-script">
                    {isVi ? "Đơn giản hơn, nhanh hơn" : "Simpler & faster care"}
                  </div>
                  <h2>
                    {isVi ? (
                      <>
                        Chăm sóc sức khỏe,
                        <br />
                        đặt lịch dễ dàng
                      </>
                    ) : (
                      <>
                        Healthcare made
                        <br />
                        simple & trusted
                      </>
                    )}
                  </h2>
                  <p>
                    {isVi
                      ? "Đặt lịch khám, theo dõi vé khám thời gian thực và trao đổi trực tiếp với bác sĩ Life Care tại một nơi."
                      : "Book visits, track live queue tickets, and consult directly with Life Care physicians in one place."}
                  </p>
                </div>
              </aside>

              <div className="login-modal-panel">
                <div className="modal-brand-head">
                  <img src={logo} alt="Life Care" className="brand-logo" />
                  <h3>
                    {isVi ? "Đăng nhập để tiếp tục" : "Sign in to continue"}
                  </h3>
                  <p className="brand-sub">
                    {isVi
                      ? "Chào mừng bạn quay lại. Nhập tài khoản bệnh nhân của bạn."
                      : "Welcome back. Enter your patient account details."}
                  </p>
                </div>

                <div className="modal-body">
                  <div className="form-group">
                    <label>{isVi ? "Email / Tài khoản" : "Email"}</label>
                    <div className="input-with-icon">
                      <Mail size={16} className="field-icon" />
                      <input
                        className="form-control"
                        type="text"
                        autoComplete="username"
                        placeholder={
                          isVi ? "Nhập email của bạn..." : "Enter your email..."
                        }
                        value={formData.username}
                        onChange={(e) =>
                          handleInputChange("username", e.target.value)
                        }
                        onKeyDown={handleKeyDown}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>{isVi ? "Mật khẩu" : "Password"}</label>
                    <div className="password-input input-with-icon">
                      <Lock size={16} className="field-icon" />
                      <input
                        className="form-control"
                        type={isShowPassword ? "text" : "password"}
                        autoComplete="current-password"
                        placeholder={
                          isVi ? "Nhập mật khẩu..." : "Enter your password..."
                        }
                        value={formData.password}
                        onChange={(e) =>
                          handleInputChange("password", e.target.value)
                        }
                        onKeyDown={handleKeyDown}
                      />
                      <button
                        type="button"
                        className="password-toggle"
                        onClick={() => setIsShowPassword(!isShowPassword)}
                        aria-label={
                          isShowPassword ? "Hide password" : "Show password"
                        }
                      >
                        {isShowPassword ? (
                          <Eye size={16} />
                        ) : (
                          <EyeOff size={16} />
                        )}
                      </button>
                    </div>
                  </div>

                  {errMessage && (
                    <div className="error-message">{errMessage}</div>
                  )}

                  <button
                    type="button"
                    className="btn-login"
                    onClick={handleLogin}
                    disabled={
                      isLoading || !formData.username || !formData.password
                    }
                  >
                    {isLoading
                      ? isVi
                        ? "Đang đăng nhập..."
                        : "Signing in..."
                      : isVi
                      ? "Đăng nhập"
                      : "Sign in"}
                  </button>

                  <div className="login-divider">
                    <span>
                      {isVi ? "Hoặc tiếp tục với" : "Or continue with"}
                    </span>
                  </div>

                  <SocialLoginButtons
                    disabled={isLoading}
                    onGoogle={(tok) =>
                      handleSocialLogin(handleLoginGoogleApi, tok)
                    }
                    onFacebook={(tok) =>
                      handleSocialLogin(handleLoginFacebookApi, tok)
                    }
                    onError={setErrMessage}
                  />

                  <div className="modal-footer">
                    <p>
                      {isVi ? "Chưa có tài khoản?" : "New to Life Care?"}{" "}
                      <button
                        type="button"
                        className="switch-auth-link"
                        onClick={() => setShowRegister(true)}
                      >
                        {isVi ? "Đăng ký ngay" : "Create account"}
                      </button>
                    </p>
                    <div className="privacy-badge">
                      <ShieldCheck size={13} />
                      <span>
                        {isVi
                          ? "Bảo mật hồ sơ sức khỏe Life Care"
                          : "Secured by Life Care Patient Portal"}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      {showRegister && (
        <RegisterModal
          lang={lang}
          onClose={onClose}
          onRegisterSuccess={() => {
            setShowRegister(false);
          }}
          onSwitchToLogin={() => setShowRegister(false)}
        />
      )}
    </>
  );
};

const mapStateToProps = (state) => {
  return {
    lang: state.app.language,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    patientLoginSuccess: (patientInfo) =>
      dispatch(actions.patientLoginSuccess(patientInfo)),
    patientLoginFail: () => dispatch(actions.patientLoginFail()),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(LoginModal);
