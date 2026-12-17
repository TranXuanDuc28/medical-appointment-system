import React, { useState } from "react";
import { toast } from "react-toastify";
import {
  Eye,
  EyeOff,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  User,
  X,
} from "lucide-react";
import { registerUser } from "../../services/userServices";
import { LANGUAGE } from "../../utils/constant";
import logo from "../../assets/images/lifecare-logo.svg";
import heroImg from "../../assets/images/banner/lifecare-hero-1.jpg";
import "./RegisterModal.scss";

const RegisterModal = ({
  lang,
  onClose,
  onRegisterSuccess,
  onSwitchToLogin,
}) => {
  const isVi = lang !== LANGUAGE.EN;
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    phoneNumber: "",
  });
  const [isShowPassword, setIsShowPassword] = useState(false);
  const [errMessage, setErrMessage] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (field, value) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleRegister = async () => {
    if (
      isLoading ||
      !formData.email ||
      !formData.password ||
      !formData.firstName ||
      !formData.lastName ||
      !formData.phoneNumber
    ) {
      return;
    }
    setErrMessage("");
    setIsLoading(true);
    try {
      const res = await registerUser(formData);
      if (res.errCode === 0) {
        onRegisterSuccess();
        toast.success(res.errMessage);
      } else {
        setErrMessage(res.errMessage);
      }
    } catch (error) {
      setErrMessage(
        isVi
          ? "Có lỗi xảy ra khi đăng ký"
          : "An error occurred while creating your account"
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      handleRegister();
    }
  };

  return (
    <div className="register-modal-overlay" onClick={onClose}>
      <div className="register-modal" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          className="close-btn"
          onClick={onClose}
          aria-label={isVi ? "Đóng" : "Close"}
        >
          <X size={18} />
        </button>

        <div className="register-modal-split">
          <aside
            className="register-aside"
            style={{ backgroundImage: `url(${heroImg})` }}
          >
            <div className="register-aside-overlay" />
            <div className="register-aside-text">
              <div className="aside-script">
                {isVi ? "Đồng hành cùng gia đình bạn" : "Care for your family"}
              </div>
              <h2>
                {isVi ? (
                  <>
                    Tạo hồ sơ số,
                    <br />
                    khám bệnh nhanh hơn
                  </>
                ) : (
                  <>
                    Create your digital
                    <br />
                    patient record
                  </>
                )}
              </h2>
              <p>
                {isVi
                  ? "Lưu trữ lịch sử khám, đơn thuốc điện tử và nhận mã check-in ưu tiên FastTrack ngay tại quầy."
                  : "Store visit history, digital prescriptions, and receive FastTrack priority check-in passes."}
              </p>
            </div>
          </aside>

          <div className="register-modal-panel">
            <div className="modal-brand-head">
              <img src={logo} alt="Life Care" className="brand-logo" />
              <h3>
                {isVi ? "Đăng ký tài khoản mới" : "Create your account"}
              </h3>
              <p className="brand-sub">
                {isVi
                  ? "Điền thông tin cơ bản để đặt lịch khám và tư vấn trực tuyến."
                  : "Fill in your basic details to book appointments and consult online."}
              </p>
            </div>

            <div className="modal-body" onKeyDown={handleKeyDown}>
              <div className="name-row">
                <div className="form-group">
                  <label>{isVi ? "Họ" : "First name"}</label>
                  <div className="input-with-icon">
                    <User size={15} className="field-icon" />
                    <input
                      className="form-control"
                      type="text"
                      placeholder={isVi ? "Nhập họ..." : "First name..."}
                      value={formData.firstName}
                      onChange={(e) =>
                        handleInputChange("firstName", e.target.value)
                      }
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>{isVi ? "Tên" : "Last name"}</label>
                  <div className="input-with-icon">
                    <User size={15} className="field-icon" />
                    <input
                      className="form-control"
                      type="text"
                      placeholder={isVi ? "Nhập tên..." : "Last name..."}
                      value={formData.lastName}
                      onChange={(e) =>
                        handleInputChange("lastName", e.target.value)
                      }
                    />
                  </div>
                </div>
              </div>

              <div className="form-group">
                <label>{isVi ? "Email" : "Email"}</label>
                <div className="input-with-icon">
                  <Mail size={15} className="field-icon" />
                  <input
                    className="form-control"
                    type="email"
                    placeholder={isVi ? "Nhập email..." : "Enter email..."}
                    value={formData.email}
                    onChange={(e) => handleInputChange("email", e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>{isVi ? "Mật khẩu" : "Password"}</label>
                <div className="password-input input-with-icon">
                  <Lock size={15} className="field-icon" />
                  <input
                    className="form-control"
                    type={isShowPassword ? "text" : "password"}
                    placeholder={
                      isVi ? "Nhập mật khẩu..." : "Create a password..."
                    }
                    value={formData.password}
                    onChange={(e) =>
                      handleInputChange("password", e.target.value)
                    }
                  />
                  <button
                    type="button"
                    className="password-toggle"
                    onClick={() => setIsShowPassword(!isShowPassword)}
                    aria-label={
                      isShowPassword ? "Hide password" : "Show password"
                    }
                  >
                    {isShowPassword ? <Eye size={15} /> : <EyeOff size={15} />}
                  </button>
                </div>
              </div>

              <div className="form-group">
                <label>
                  {isVi ? "Số điện thoại liên hệ" : "Phone number"}
                </label>
                <div className="input-with-icon">
                  <Phone size={15} className="field-icon" />
                  <input
                    className="form-control"
                    type="text"
                    placeholder={
                      isVi ? "Nhập số điện thoại..." : "Enter phone number..."
                    }
                    value={formData.phoneNumber}
                    onChange={(e) =>
                      handleInputChange("phoneNumber", e.target.value)
                    }
                  />
                </div>
              </div>

              {errMessage && <div className="error-message">{errMessage}</div>}

              <button
                type="button"
                className="btn-register"
                onClick={handleRegister}
                disabled={
                  isLoading ||
                  !formData.email ||
                  !formData.password ||
                  !formData.firstName ||
                  !formData.lastName ||
                  !formData.phoneNumber
                }
              >
                {isLoading
                  ? isVi
                    ? "Đang đăng ký..."
                    : "Creating account..."
                  : isVi
                  ? "Đăng ký tài khoản"
                  : "Create account"}
              </button>

              <div className="modal-footer">
                <p>
                  {isVi ? "Đã có tài khoản?" : "Already have an account?"}{" "}
                  <button
                    type="button"
                    className="switch-auth-link"
                    onClick={onSwitchToLogin}
                  >
                    {isVi ? "Đăng nhập ngay" : "Sign in"}
                  </button>
                </p>
                <div className="privacy-badge">
                  <ShieldCheck size={13} />
                  <span>
                    {isVi
                      ? "Thông tin cá nhân được bảo mật tại Life Care"
                      : "Your data is protected by Life Care"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RegisterModal;
