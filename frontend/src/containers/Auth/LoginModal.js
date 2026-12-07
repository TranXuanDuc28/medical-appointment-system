import React, { useState } from "react";
import { connect } from "react-redux";
import * as actions from "../../store/actions";
import {
  handlePatientChatLogin,
  handleLoginGoogleApi,
  handleLoginFacebookApi,
} from "../../services/userServices";
import { reconnectSocket } from "../../socket";
import SocialLoginButtons from "./SocialLoginButtons";
import "./LoginModal.scss";
import RegisterModal from "./RegisterModal"; // Thêm dòng này

const LoginModal = ({ onClose, onLoginSuccess, patientLoginSuccess }) => {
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
        setErrMessage("Có lỗi xảy ra khi đăng nhập");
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

  // Đăng nhập Google/Facebook: gửi access token lên server, server tự xác thực với nhà cung cấp rồi cấp cookie phiên
  // (không còn tin dữ liệu do trình duyệt tự giải mã). Kết quả lưu vào kho bệnh nhân như đăng nhập bằng mật khẩu.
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
        setErrMessage((data && data.errMessage) || "Đăng nhập thất bại");
      }
    } catch (error) {
      setErrMessage(
        (error.response && error.response.data && error.response.data.errMessage) ||
          "Không thể đăng nhập, vui lòng thử lại"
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
            <div className="modal-header">
              <h3>Đăng nhập để tiếp tục</h3>
              <button className="close-btn" onClick={onClose}>
                ×
              </button>
            </div>

            <div className="modal-body">
              <div className="form-group">
                <label>Email</label>
                <input
                  className="form-control"
                  type="text"
                  placeholder="Nhập email của bạn..."
                  value={formData.username}
                  onChange={(e) =>
                    handleInputChange("username", e.target.value)
                  }
                  onKeyDown={handleKeyDown}
                />
              </div>

              <div className="form-group">
                <label>Mật khẩu</label>
                <div className="password-input">
                  <input
                    className="form-control"
                    type={isShowPassword ? "text" : "password"}
                    placeholder="Nhập mật khẩu..."
                    value={formData.password}
                    onChange={(e) =>
                      handleInputChange("password", e.target.value)
                    }
                    onKeyDown={handleKeyDown}
                  />
                  <span
                    className="password-toggle"
                    onClick={() => setIsShowPassword(!isShowPassword)}
                  >
                    <i
                      className={
                        isShowPassword ? "fas fa-eye" : "fas fa-eye-slash"
                      }
                    ></i>
                  </span>
                </div>
              </div>

              {errMessage && <div className="error-message">{errMessage}</div>}

              <button
                className="btn-login"
                onClick={handleLogin}
                disabled={isLoading || !formData.username || !formData.password}
              >
                {isLoading ? "Đang đăng nhập..." : "Đăng nhập"}
              </button>

              <div className="login-divider">
                <span>Hoặc đăng nhập bằng</span>
              </div>

              <SocialLoginButtons
                disabled={isLoading}
                onGoogle={(t) => handleSocialLogin(handleLoginGoogleApi, t)}
                onFacebook={(t) => handleSocialLogin(handleLoginFacebookApi, t)}
                onError={setErrMessage}
              />

              <div className="modal-footer">
                <p>
                  Chưa có tài khoản?{" "}
                  <span
                    style={{ color: "#007bff", cursor: "pointer" }}
                    onClick={() => setShowRegister(true)}
                  >
                    Đăng ký ngay
                  </span>
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
      {showRegister && (
        <RegisterModal
          onClose={() => setShowRegister(false)}
          onRegisterSuccess={() => {
            setShowRegister(false);
            // Có thể tự động mở lại LoginModal hoặc thông báo đăng ký thành công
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
