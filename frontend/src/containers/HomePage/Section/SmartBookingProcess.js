import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { toast } from "react-toastify";
import {
  ArrowRight,
  ChevronRight,
  Clock,
  ShieldCheck,
  Stethoscope,
  Zap,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import LoginModal from "../../Auth/LoginModal";
import patientBookingHero from "../../../assets/images/process/patient-booking-hero.jpg";
import step1BookingImg from "../../../assets/images/process/step1-booking.png";
import step2QrPassImg from "../../../assets/images/process/step2-qr-pass.png";
import step3KioskImg from "../../../assets/images/process/step3-kiosk.png";
import step4VietqrImg from "../../../assets/images/process/step4-vietqr.png";
import "./SmartBookingProcess.scss";

class SmartBookingProcess extends Component {
  state = {
    activeStep: 0,
    showLoginModal: false,
    pendingRoute: null,
  };

  handleNavigate = (route, requiresAuth = false) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (
      requiresAuth &&
      !(this.props.isLoggedInPatient && this.props.patientInfo)
    ) {
      const isTicketRoute = route === "/ve-kham";
      toast.info(
        isTicketRoute
          ? isVi
            ? "Vui lòng đăng nhập để xem vé khám và theo dõi hàng đợi trực tiếp."
            : "Please sign in to view your queue ticket and live queue status."
          : isVi
          ? "Vui lòng đăng nhập để xem lịch hẹn và mã Check-in FastTrack của bạn."
          : "Please sign in to view your appointments and FastTrack check-in code."
      );
      this.setState({ showLoginModal: true, pendingRoute: route });
      return;
    }
    if (this.props.history) {
      this.props.history.push(route);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  handleCloseLogin = () => {
    this.setState({ showLoginModal: false, pendingRoute: null });
  };

  handleLoginSuccess = () => {
    const target = this.state.pendingRoute;
    this.setState({ showLoginModal: false, pendingRoute: null }, () => {
      if (target && this.props.history) {
        this.props.history.push(target);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { activeStep, showLoginModal } = this.state;

    const steps = [
      {
        num: "01",
        image: step1BookingImg,
        title: isVi ? "Đặt lịch trực tuyến 30 giây" : "30-Second Online Booking",
        desc: isVi
          ? "Chọn chuyên khoa, bác sĩ mong muốn hoặc nhờ Trợ lý AI Life Care gợi ý khoa phù hợp và đặt ngay khung giờ trống thực tế."
          : "Pick a specialty or doctor—or ask Life Care AI Assistant—and reserve a live available time slot effortlessly.",
        ctaLabel: isVi ? "Lịch trống thời gian thực" : "Live available slots",
        route: "/doctors",
      },
      {
        num: "02",
        image: step2QrPassImg,
        title: isVi ? "Nhận mã ưu tiên FastTrack" : "Instant FastTrack Pass",
        desc: isVi
          ? "Hệ thống tự động gửi phiếu hẹn kèm mã Check-in ưu tiên qua Email & mục Lịch hẹn, đồng thời nhắc giờ khám tự động."
          : "Receive an instant confirmation and FastTrack QR pass via Email and App with automatic visit reminders.",
        ctaLabel: isVi ? "Xác nhận tức thì" : "View my bookings",
        route: "/lich-hen",
        requiresAuth: true,
      },
      {
        num: "03",
        image: step3KioskImg,
        title: isVi
          ? "Check-in QR & Hàng đợi thông minh"
          : "QR Check-in & Live Queue",
        desc: isVi
          ? "Đến quầy tiếp đón quét mã trong 5 giây, không bốc số giấy. Theo dõi số thứ tự và phòng khám trực tiếp theo thời gian thực."
          : "Scan your QR code at reception in 5 seconds—no paper tickets. Track your live queue number and room.",
        ctaLabel: isVi ? "Theo dõi dễ dàng" : "Track live queue",
        route: "/ve-kham",
        requiresAuth: true,
      },
      {
        num: "04",
        image: step4VietqrImg,
        title: isVi
          ? "Thanh toán VietQR & Hồ sơ số"
          : "VietQR Pay & Digital Records",
        desc: isVi
          ? "Bác sĩ kết luận bệnh và kê đơn điện tử rõ ràng. Thanh toán viện phí / BHYT nhanh bằng mã VietQR, lưu trọn lịch sử khám online."
          : "Receive digital prescriptions, pay smoothly via VietQR or insurance, and store your complete history online.",
        ctaLabel: isVi ? "Quét mã VietQR & BHYT" : "VietQR & Insurance",
        route: "/medical-facility?tab=insurance",
      },
    ];

    const linePercent = (activeStep / (steps.length - 1)) * 100;

    return (
      <section className="smart-process-section">
        {/* Top Editorial Campaign Band with Real Patient Lifestyle Photo */}
        <div className="process-hero-band">
          <div className="process-hero-brand-accent" aria-hidden="true" />
          <div className="process-hero-photo-stage" aria-hidden="true">
            <img
              src={patientBookingHero}
              alt=""
              className="process-hero-photo-img"
            />
          </div>
          <div className="process-hero-overlay" aria-hidden="true" />
          <div className="smart-process-inner process-hero-inner">
            <div className="process-header">
              <div className="process-script-wrap">
                <span className="process-script-tagline">
                  {isVi ? "Đơn giản hơn, nhanh hơn" : "Simpler, faster care"}
                </span>
              </div>
              <h2>
                {isVi ? (
                  <>
                    Khám chữa bệnh nhẹ nhàng
                    <br />
                    chỉ với <span>4 bước</span> đơn giản
                  </>
                ) : (
                  <>
                    Effortless hospital visits
                    <br />
                    in just <span>4 simple steps</span>
                  </>
                )}
              </h2>
              <p>
                {isVi
                  ? "Ứng dụng đặt lịch thời gian thực, hàng đợi thông minh và thanh toán VietQR giúp bạn tiết kiệm đến 70% thời gian chờ đợi tại Bệnh viện Life Care."
                  : "Real-time booking, smart queue tracking, and instant VietQR payment save up to 70% waiting time at Life Care Hospital."}
              </p>
            </div>
          </div>
        </div>

        {/* Stepper + 4 Illustrated Cards + Bottom CTA Strip */}
        <div className="smart-process-inner process-body-inner">
          {/* Connected Stepper 01 — 02 — 03 — 04 (Desktop) */}
          <div className="process-stepper" aria-hidden="true">
            <div className="stepper-line-bg">
              <div
                className="stepper-line-fill"
                style={{ width: `${linePercent}%` }}
              ></div>
            </div>
            <div className="stepper-nodes">
              {steps.map((step, idx) => {
                const isActive = idx === activeStep;
                const isDone = idx < activeStep;
                return (
                  <button
                    key={step.num}
                    type="button"
                    className={`stepper-node ${isActive ? "is-active" : ""} ${
                      isDone ? "is-done" : ""
                    }`}
                    onClick={() => this.setState({ activeStep: idx })}
                    onMouseEnter={() => this.setState({ activeStep: idx })}
                  >
                    <span>{step.num}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4 Illustrated Step Cards */}
          <div className="process-steps-grid">
            {steps.map((step, idx) => {
              const isActive = idx === activeStep;
              return (
                <article
                  key={step.num}
                  className={`process-step-card ${isActive ? "is-active" : ""}`}
                  onMouseEnter={() => this.setState({ activeStep: idx })}
                  onClick={() => this.setState({ activeStep: idx })}
                >
                  <div className="step-card-top">
                    <div className="step-card-head-text">
                      <span className="step-num-pill">{step.num}</span>
                      <h3 className="step-title">{step.title}</h3>
                    </div>
                    <div className="step-3d-visual">
                      <img src={step.image} alt={step.title} />
                    </div>
                  </div>

                  <p className="step-desc">{step.desc}</p>

                  <button
                    type="button"
                    className="step-action-pill"
                    onClick={(e) => {
                      e.stopPropagation();
                      this.handleNavigate(step.route, step.requiresAuth);
                    }}
                  >
                    <ArrowRight size={14} />
                    <span>{step.ctaLabel}</span>
                  </button>
                </article>
              );
            })}
          </div>

          {/* Bottom Deep Medical Teal CTA Strip */}
          <div className="process-bottom-cta">
            <div className="cta-highlights">
              <div className="hl-item">
                <span className="hl-icon">
                  <Zap size={28} strokeWidth={1.75} />
                </span>
                <div className="hl-text">
                  <strong>-70%</strong>
                  <span>{isVi ? "Thời gian chờ đợi" : "Waiting time"}</span>
                </div>
              </div>
              <div className="hl-sep" aria-hidden="true"></div>
              <div className="hl-item">
                <span className="hl-icon">
                  <Clock size={28} strokeWidth={1.75} />
                </span>
                <div className="hl-text">
                  <strong>{isVi ? "~5 giây" : "~5 sec"}</strong>
                  <span>{isVi ? "Check-in tại quầy" : "Counter check-in"}</span>
                </div>
              </div>
              <div className="hl-sep" aria-hidden="true"></div>
              <div className="hl-item">
                <span className="hl-icon">
                  <ShieldCheck size={28} strokeWidth={1.75} />
                </span>
                <div className="hl-text">
                  <strong>24/7</strong>
                  <span>{isVi ? "Đặt lịch & Hỗ trợ" : "Booking & Support"}</span>
                </div>
              </div>
            </div>

            <div className="cta-actions">
              <button
                type="button"
                className="btn-start-booking"
                onClick={() => this.handleNavigate("/doctors")}
              >
                <span>
                  {isVi ? "Bắt đầu đặt lịch ngay" : "Start Booking Now"}
                </span>
                <ChevronRight size={17} />
              </button>
              <button
                type="button"
                className="btn-explore-specialty"
                onClick={() => this.handleNavigate("/specialty")}
              >
                <Stethoscope size={15} />
                <span>{isVi ? "Xem chuyên khoa" : "Browse Specialties"}</span>
              </button>
            </div>
          </div>
        </div>

        {showLoginModal && (
          <LoginModal
            onClose={this.handleCloseLogin}
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </section>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  isLoggedInPatient: state.patient.isLoggedInPatient,
  patientInfo: state.patient.patientInfo,
});

export default withRouter(connect(mapStateToProps)(SmartBookingProcess));
