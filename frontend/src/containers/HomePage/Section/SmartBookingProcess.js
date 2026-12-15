import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import {
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  CreditCard,
  QrCode,
  Stethoscope,
  Ticket,
  Zap,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import "./SmartBookingProcess.scss";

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
        tone: "teal",
        Icon: CalendarCheck,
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
        tone: "blue",
        Icon: Ticket,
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
        tone: "indigo",
        Icon: QrCode,
        title: isVi
          ? "Check-in QR & Hàng đợi thông minh"
          : "QR Check-in & Live Queue",
        desc: isVi
          ? "Đến quầy tiếp đón quét mã trong 5 giây, không bốc số giấy. Theo dõi số thứ tự và phòng khám trực tiếp theo thời gian thực."
          : "Scan your check-in code at reception in 5 seconds—no paper tickets. Track your live queue number and room.",
        highlight: isVi
          ? "Vào thẳng phòng khám • Không xếp hàng"
          : "Direct room access • Skip the line",
        ctaLabel: isVi ? "Xem quy trình tại viện" : "View hospital process",
        route: "/medical-facility?tab=process",
      },
      {
        num: "04",
        tone: "emerald",
        Icon: CreditCard,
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
        route: "/medical-facility?tab=packages",
      },
    ];

    const linePercent = (activeStep / (steps.length - 1)) * 100;

    return (
      <section className="smart-process-section">
        <div className="smart-process-inner">
          {/* Header */}
          <div className="process-header">
            <span className="process-eyebrow">
              <Zap size={13} />
              <span>
                {isVi
                  ? "QUY TRÌNH KHÁM THÔNG MINH • FASTTRACK"
                  : "SMART CARE WORKFLOW • FASTTRACK"}
              </span>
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

          {/* 4 Step Cards */}
          <div className="process-steps-grid">
            {steps.map((step, idx) => {
              const isActive = idx === activeStep;
              const StepIcon = step.Icon;
              return (
                <div
                  key={step.num}
                  className={`process-step-card ${isActive ? "is-active" : ""}`}
                  onMouseEnter={() => this.setState({ activeStep: idx })}
                  onClick={() => this.setState({ activeStep: idx })}
                >
                  <div className="step-card-top">
                    <div className={`step-icon-badge icon-${step.tone}`}>
                      <StepIcon
                        size={24}
                        color="#ffffff"
                        fill="rgba(255, 255, 255, 0.22)"
                        strokeWidth={1.9}
                      />
                    </div>
                    <span className="step-watermark">{step.num}</span>
                  </div>

                  <h3 className="step-title">{step.title}</h3>
                  <p className="step-desc">{step.desc}</p>

                  <div className="step-highlight-chip">
                    <CheckCircle2 size={14} />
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
                    <ArrowRight size={14} />
                  </button>
                </div>
              );
            })}
          </div>

          {/* Brand Medical Teal CTA Strip with Crisp White Primary Button */}
          <div className="process-bottom-cta">
            <div className="cta-highlights">
              <div className="hl-item">
                <strong>-70%</strong>
                <span>{isVi ? "Thời gian chờ đợi" : "Waiting time"}</span>
              </div>
              <div className="hl-sep" aria-hidden="true"></div>
              <div className="hl-item">
                <strong>{isVi ? "~5 giây" : "~5 sec"}</strong>
                <span>{isVi ? "Check-in tại quầy" : "Counter check-in"}</span>
              </div>
              <div className="hl-sep" aria-hidden="true"></div>
              <div className="hl-item">
                <strong>24/7</strong>
                <span>{isVi ? "Đặt lịch & Hỗ trợ" : "Booking & Support"}</span>
              </div>
            </div>

            <div className="cta-actions">
              <button
                type="button"
                className="btn-start-booking"
                onClick={() => this.handleNavigate("/doctors")}
              >
                <CalendarCheck size={16} />
                <span>
                  {isVi ? "Bắt đầu đặt lịch ngay" : "Start Booking Now"}
                </span>
                <ArrowRight size={15} />
              </button>
              <button
                type="button"
                className="btn-explore-specialty"
                onClick={() =>
                  this.handleNavigate("/medical-facility?tab=departments")
                }
              >
                <Stethoscope size={15} />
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
