import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  AlertCircle,
  CalendarCheck,
  CheckCircle2,
  Home,
  HelpCircle,
  Loader2,
  Ticket,
} from "lucide-react";
import { postVerifyBookAppointment } from "../../services/userServices";
import HomeHeader from "../HomePage/HomeHeader";
import HomeFooter from "../HomePage/HomeFooter";
import LoginModal from "../Auth/LoginModal";
import { LANGUAGE } from "../../utils/constant";
import "./VerifyEmail.scss";

class VerifyEmail extends Component {
  constructor(props) {
    super(props);
    this.state = {
      statusVerify: false,
      errCode: -1,
      showLoginModal: false,
      pendingRoute: null,
    };
  }

  handleAuthLink = (targetRoute) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (this.props.isLoggedInPatient && this.props.patientInfo) {
      if (this.props.history) {
        this.props.history.push(targetRoute);
      }
      return;
    }
    toast.info(
      isVi
        ? "Vui lòng đăng nhập tài khoản bệnh nhân để xem lịch hẹn và vé khám của bạn."
        : "Please sign in to your patient account to view your appointments and ticket."
    );
    this.setState({ showLoginModal: true, pendingRoute: targetRoute });
  };

  handleLoginSuccess = () => {
    const target = this.state.pendingRoute;
    this.setState({ showLoginModal: false, pendingRoute: null }, () => {
      if (target && this.props.history) {
        this.props.history.push(target);
      }
    });
  };

  async componentDidMount() {
    window.scrollTo(0, 0);
    if (this.props.location && this.props.location.search) {
      const urlParams = new URLSearchParams(this.props.location.search);
      const token = urlParams.get("token");
      const doctorId = urlParams.get("doctorId");
      if (!token || !doctorId) {
        this.setState({ statusVerify: true, errCode: -1 });
        return;
      }
      try {
        const res = await postVerifyBookAppointment({
          token,
          doctorId,
        });
        if (res && Number(res.errCode) === 0) {
          this.setState({
            statusVerify: true,
            errCode: 0,
          });
        } else {
          this.setState({
            statusVerify: true,
            errCode: res && res.errCode ? Number(res.errCode) : -1,
          });
        }
      } catch (e) {
        this.setState({ statusVerify: true, errCode: -1 });
      }
    } else {
      this.setState({ statusVerify: true, errCode: -1 });
    }
  }

  render() {
    const { statusVerify, errCode } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;
    const isSuccess = Number(errCode) === 0;

    return (
      <div className="verify-email-page">
        <HomeHeader isShowBanner={false} />

        <main className="verify-email-main">
          <div className="verify-card">
            {!statusVerify ? (
              <div className="verify-loading">
                <Loader2 size={32} className="verify-spin" />
                <h2>
                  {isVi
                    ? "Đang xác nhận lịch hẹn của bạn..."
                    : "Confirming your appointment..."}
                </h2>
                <p>
                  {isVi
                    ? "Vui lòng chờ trong giây lát để hệ thống cập nhật trạng thái đặt khám."
                    : "Please wait a moment while we verify your booking confirmation link."}
                </p>
              </div>
            ) : isSuccess ? (
              <>
                <div className="verify-banner is-success">
                  <div className="verify-icon-badge is-success">
                    <CheckCircle2 size={34} />
                  </div>
                  <span className="verify-script-tagline">
                    {isVi
                      ? "Cảm ơn bạn đã tin chọn Life Care"
                      : "Thank you for choosing Life Care"}
                  </span>
                  <h1>
                    {isVi
                      ? "Xác nhận lịch hẹn thành công!"
                      : "Appointment Confirmed!"}
                  </h1>
                </div>

                <div className="verify-body">
                  <p className="verify-desc">
                    {isVi
                      ? "Lịch khám của bạn đã được ghi nhận trên hệ thống Bệnh viện Đa khoa Quốc tế Life Care. Trong ngày khám, bạn đến bệnh viện và quét mã QR tại sảnh để check-in (từ 1 giờ trước hẹn), hoặc đưa mã lịch hẹn cho lễ tân."
                      : "Your appointment is confirmed at Life Care International General Hospital. On your visit day, you can self check-in from 1 hour before your slot or scan your QR code at reception."}
                  </p>

                  {!this.props.isLoggedInPatient && (
                    <p className="verify-desc">
                      {isVi
                        ? "Chưa có mật khẩu? Chọn Đăng ký bằng đúng email đã đặt lịch, chúng tôi sẽ gửi link đặt mật khẩu."
                        : "No password yet? Register with the email you booked with and we will send you a link to set one."}
                    </p>
                  )}

                  <div className="verify-actions">
                    <button
                      type="button"
                      className="btn-verify-primary"
                      onClick={() => this.handleAuthLink("/lich-hen")}
                    >
                      <CalendarCheck size={16} />
                      <span>
                        {isVi ? "Xem lịch hẹn của tôi" : "My Appointments"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-verify-soft"
                      onClick={() => this.handleAuthLink("/ve-kham")}
                    >
                      <Ticket size={16} />
                      <span>
                        {isVi ? "Vé khám & Hàng đợi" : "Queue Ticket"}
                      </span>
                    </button>
                    <Link to="/home" className="btn-verify-outline">
                      <Home size={15} />
                      <span>{isVi ? "Về trang chủ" : "Back to Home"}</span>
                    </Link>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="verify-banner is-error">
                  <div className="verify-icon-badge is-error">
                    <AlertCircle size={34} />
                  </div>
                  <span className="verify-script-tagline">
                    {isVi ? "Thông báo xác nhận" : "Confirmation Notice"}
                  </span>
                  <h1>
                    {isVi
                      ? "Lịch hẹn không tồn tại hoặc đã xác nhận!"
                      : "Booking Not Found or Already Confirmed"}
                  </h1>
                </div>

                <div className="verify-body">
                  <p className="verify-desc">
                    {isVi
                      ? "Liên kết xác nhận này có thể đã được sử dụng trước đó hoặc không còn hiệu lực. Bạn có thể kiểm tra trực tiếp trong mục Lịch hẹn của tôi hoặc liên hệ tổng đài 1900-2805."
                      : "This verification link may have already been used or expired. You can check your status in My Appointments or contact our 24/7 hotline at 1900-2805."}
                  </p>

                  <div className="verify-actions">
                    <button
                      type="button"
                      className="btn-verify-primary"
                      onClick={() => this.handleAuthLink("/lich-hen")}
                    >
                      <CalendarCheck size={16} />
                      <span>
                        {isVi ? "Kiểm tra lịch hẹn" : "Check Appointments"}
                      </span>
                    </button>
                    <Link to="/doctors" className="btn-verify-soft">
                      <span>{isVi ? "Đặt lịch khám mới" : "Book Again"}</span>
                    </Link>
                    <Link to="/support" className="btn-verify-outline">
                      <HelpCircle size={15} />
                      <span>{isVi ? "Trung tâm hỗ trợ" : "Support"}</span>
                    </Link>
                  </div>
                </div>
              </>
            )}
          </div>
        </main>

        <HomeFooter />
        {this.state.showLoginModal && (
          <LoginModal
            onClose={() =>
              this.setState({ showLoginModal: false, pendingRoute: null })
            }
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app?.language || "vi",
  isLoggedInPatient: state.patient?.isLoggedInPatient,
  patientInfo: state.patient?.patientInfo,
});

export default connect(mapStateToProps)(VerifyEmail);
