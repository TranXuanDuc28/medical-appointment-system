import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { LANGUAGE } from "../../../utils";
import "./SmartBookingProcess.scss";

const StepIconBooking = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
    <rect
      x="3"
      y="4.5"
      width="18"
      height="16.5"
      rx="3.5"
      fill="#ffffff"
      fillOpacity="0.22"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <path
      d="M8 2.5V6M16 2.5V6M3.5 9.5H20.5"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M9 14.5L11.2 16.6L15.4 12.2"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const StepIconTicket = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
    <path
      d="M4 7.5C4 6.4 4.9 5.5 6 5.5H18C19.1 5.5 20 6.4 20 7.5V10C18.9 10 18 10.9 18 12C18 13.1 18.9 14 20 14V16.5C20 17.6 19.1 18.5 18 18.5H6C4.9 18.5 4 17.6 4 16.5V14C5.1 14 6 13.1 6 12C6 10.9 5.1 10 4 10V7.5Z"
      fill="#ffffff"
      fillOpacity="0.22"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M10 9.5H14M10 14.5H14M12 9.5V14.5"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
    />
  </svg>
);

const StepIconCheckin = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
    <rect
      x="3.5"
      y="3.5"
      width="6.5"
      height="6.5"
      rx="1.5"
      fill="#ffffff"
      fillOpacity="0.25"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <rect
      x="14"
      y="3.5"
      width="6.5"
      height="6.5"
      rx="1.5"
      fill="#ffffff"
      fillOpacity="0.25"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <rect
      x="3.5"
      y="14"
      width="6.5"
      height="6.5"
      rx="1.5"
      fill="#ffffff"
      fillOpacity="0.25"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <path
      d="M14 14H17V17H14V14ZM18.5 14H20.5V16M14 19.5H16.5M18.5 18.5H20.5V20.5H18.5"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const StepIconPayment = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
    <rect
      x="2.8"
      y="5"
      width="18.4"
      height="14"
      rx="3"
      fill="#ffffff"
      fillOpacity="0.22"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <path
      d="M3 10H21"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M7 14.8H11.5M15.5 14.8H17.5"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
  </svg>
);

class SmartBookingProcess extends Component {
  state = {
    activeStep: 0,
  };

  handleNavigate = (route) => {
    if (this.props.history) {
      this.props.history.push(route);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { activeStep } = this.state;

    const steps = [
      {
        num: "01",
        theme: "teal",
        icon: <StepIconBooking />,
        title: isVi ? "Đặt lịch trực tuyến 30 giây" : "30-Second Online Booking",
        desc: isVi
          ? "Chọn chuyên khoa, bác sĩ mong muốn hoặc nhờ Trợ lý AI Life Care gợi ý khoa phù hợp và đặt ngay khung giờ trống thực tế."
          : "Pick a specialty or doctor—or ask Life Care AI Assistant—and book a real-time available slot effortlessly.",
        highlight: isVi
          ? "Lịch trống thời gian thực • 0đ phí đặt"
          : "Real-time slots • Zero booking fee",
        ctaLabel: isVi ? "Chọn bác sĩ ngay" : "Choose a doctor",
        route: "/doctors",
      },
      {
        num: "02",
        theme: "blue",
        icon: <StepIconTicket />,
        title: isVi ? "Nhận mã ưu tiên FastTrack" : "Instant FastTrack Pass",
        desc: isVi
          ? "Hệ thống tự động gửi phiếu hẹn kèm mã Check-in ưu tiên qua Email & mục Lịch hẹn, đồng thời nhắc giờ khám tự động."
          : "Receive an instant confirmation and FastTrack priority check-in code via Email and App with automatic reminders.",
        highlight: isVi
          ? "Xác nhận tức thì • Nhắc lịch tự động"
          : "Instant confirm • Auto reminders",
        ctaLabel: isVi ? "Xem lịch hẹn" : "View appointments",
        route: "/lich-hen",
      },
      {
        num: "03",
        theme: "indigo",
        icon: <StepIconCheckin />,
        title: isVi
          ? "Check-in QR & Hàng đợi thông minh"
          : "QR Check-in & Live Queue",
        desc: isVi
          ? "Đến quầy tiếp đón quét mã trong 5 giây, không bốc số giấy. Theo dõi số thứ tự và phòng khám trực tiếp theo thời gian thực."
          : "Scan your check-in code at reception in 5 seconds—no paper tickets. Track your live queue number and room.",
        highlight: isVi
          ? "Vào thẳng phòng khám • Không xếp hàng"
          : "Direct room access • Skip the line",
        ctaLabel: isVi ? "Xem hướng dẫn tại viện" : "Hospital guide",
        route: "/medical-facility",
      },
      {
        num: "04",
        theme: "emerald",
        icon: <StepIconPayment />,
        title: isVi
          ? "Thanh toán VietQR & Hồ sơ số"
          : "VietQR Pay & Digital Records",
        desc: isVi
          ? "Bác sĩ kết luận bệnh và kê đơn điện tử rõ ràng. Thanh toán viện phí / BHYT nhanh bằng mã VietQR, lưu trọn lịch sử khám online."
          : "Receive digital prescriptions, pay seamlessly via VietQR or health insurance, and keep all medical history online.",
        highlight: isVi
          ? "Quét mã VietQR • Hỗ trợ BHYT 100%"
          : "VietQR supported • Insurance ready",
        ctaLabel: isVi ? "Xem gói khám" : "Check-up packages",
        route: "/general-exam",
      },
    ];

    const progressPercent = ((activeStep + 1) / steps.length) * 100;

    return (
      <section className="smart-process-section">
        <div className="smart-process-inner">
          {/* Header */}
          <div className="process-header">
            <span className="process-eyebrow">
              <i className="fa fa-bolt"></i>{" "}
              {isVi
                ? "QUY TRÌNH KHÁM THÔNG MINH • FASTTRACK"
                : "SMART CARE WORKFLOW • FASTTRACK"}
            </span>
            <h2>
              {isVi ? (
                <>
                  Khám chữa bệnh nhẹ nhàng chỉ với{" "}
                  <span>4 bước đơn giản</span>
                </>
              ) : (
                <>
                  Effortless hospital visits in <span>4 simple steps</span>
                </>
              )}
            </h2>
            <p>
              {isVi
                ? "Ứng dụng đặt lịch thời gian thực, hàng đợi thông minh và thanh toán VietQR giúp bạn tiết kiệm đến 70% thời gian chờ đợi tại Bệnh viện Life Care."
                : "Real-time booking, smart queue tracking, and instant VietQR payment save up to 70% waiting time at Life Care Hospital."}
            </p>
          </div>

          {/* Interactive Stepper Progress Track (Desktop) */}
          <div className="process-track-bar">
            <div
              className="process-track-fill"
              style={{ width: `${progressPercent}%` }}
            ></div>
          </div>

          {/* 4 Step Cards */}
          <div className="process-steps-grid">
            {steps.map((step, idx) => {
              const isActive = idx === activeStep;
              const isCompleted = idx < activeStep;
              return (
                <div
                  key={step.num}
                  className={`process-step-card theme-${step.theme} ${
                    isActive ? "is-active" : ""
                  } ${isCompleted ? "is-completed" : ""}`}
                  onMouseEnter={() => this.setState({ activeStep: idx })}
                  onClick={() => this.setState({ activeStep: idx })}
                >
                  <div className="step-card-top">
                    <div className={`step-icon-badge icon-${step.theme}`}>
                      {step.icon}
                    </div>
                    <span className="step-number-pill">
                      {isVi ? `Bước ${step.num}` : `Step ${step.num}`}
                    </span>
                  </div>

                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-desc">{step.desc}</p>

                  <div className="step-highlight-chip">
                    <i className="fa fa-check-circle"></i>
                    <span>{step.highlight}</span>
                  </div>

                  <button
                    type="button"
                    className="step-action-link"
                    onClick={(e) => {
                      e.stopPropagation();
                      this.handleNavigate(step.route);
                    }}
                  >
                    <span>{step.ctaLabel}</span>
                    <i className="fa fa-arrow-right"></i>
                  </button>
                </div>
              );
            })}
          </div>

          {/* Bottom Summary & Fast CTA Bar */}
          <div className="process-bottom-cta">
            <div className="cta-highlights">
              <div className="hl-item">
                <strong>-70%</strong>
                <span>{isVi ? "Thời gian chờ đợi" : "Waiting time"}</span>
              </div>
              <div className="hl-sep"></div>
              <div className="hl-item">
                <strong>~5 giây</strong>
                <span>{isVi ? "Check-in tại quầy" : "Counter check-in"}</span>
              </div>
              <div className="hl-sep"></div>
              <div className="hl-item">
                <strong>24/7</strong>
                <span>{isVi ? "Đặt lịch & Trợ lý AI" : "Booking & AI Help"}</span>
              </div>
            </div>

            <div className="cta-actions">
              <button
                type="button"
                className="btn-start-booking"
                onClick={() => this.handleNavigate("/doctors")}
              >
                <i className="fa fa-calendar-check-o"></i>
                <span>
                  {isVi ? "Bắt đầu đặt lịch ngay" : "Start Booking Now"}
                </span>
              </button>
              <button
                type="button"
                className="btn-explore-specialty"
                onClick={() => this.handleNavigate("/specialty")}
              >
                <span>{isVi ? "Xem chuyên khoa" : "Browse Specialties"}</span>
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default withRouter(connect(mapStateToProps)(SmartBookingProcess));
