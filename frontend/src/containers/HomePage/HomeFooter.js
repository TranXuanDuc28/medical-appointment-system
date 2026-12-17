import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CheckCircle2,
  Facebook,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Youtube,
} from "lucide-react";
import lifeCareLogoLight from "../../assets/images/lifecare-logo-light.svg";
import { LANGUAGE } from "../../utils/constant";
import LoginModal from "../Auth/LoginModal";
import "./HomeFooter.scss";

class HomeFooter extends Component {
  state = {
    showLoginModal: false,
    pendingRoute: null,
  };

  handleNavigate = (path, requiresAuth = false) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (
      requiresAuth &&
      !(this.props.isLoggedInPatient && this.props.patientInfo)
    ) {
      toast.info(
        isVi
          ? "Vui lòng đăng nhập để tra cứu lịch hẹn của bạn."
          : "Please sign in to view your appointment history."
      );
      this.setState({ showLoginModal: true, pendingRoute: path });
      return;
    }
    if (this.props.history) {
      this.props.history.push(path);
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

    return (
      <footer className="section-footer">
        <div className="footer-inner">
          <div className="footer-grid">
            {/* Brand Column */}
            <div className="footer-col brand-col">
              <div
                className="footer-logo-wrap"
                onClick={() => this.handleNavigate("/home")}
              >
                <img
                  src={lifeCareLogoLight}
                  alt="Life Care"
                  className="footer-logo-img"
                />
              </div>
              <p className="footer-desc">
                {isVi
                  ? "Life Care — Nền tảng chăm sóc sức khỏe toàn diện, kết nối bệnh nhân với đội ngũ bác sĩ chuyên khoa uy tín và dịch vụ khám tại viện chuẩn quốc tế."
                  : "Life Care — Comprehensive healthcare platform connecting patients with trusted specialists and hospital care."}
              </p>
              <div className="footer-contact-list">
                <button
                  type="button"
                  className="contact-item contact-link"
                  onClick={() =>
                    this.handleNavigate("/medical-facility?tab=floors")
                  }
                >
                  <MapPin size={16} />
                  <span>Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng</span>
                </button>
                <a href="tel:19002805" className="contact-item contact-link">
                  <Phone size={16} />
                  <span>
                    Hotline 24/7: <strong>1900-2805</strong>
                  </span>
                </a>
                <a
                  href="mailto:support@lifecare.vn"
                  className="contact-item contact-link"
                >
                  <Mail size={16} />
                  <span>support@lifecare.vn</span>
                </a>
              </div>
            </div>

            {/* Services Links */}
            <div className="footer-col">
              <h4 className="footer-heading">
                {isVi ? "Dịch vụ nổi bật" : "Featured Services"}
              </h4>
              <ul className="footer-links">
                <li onClick={() => this.handleNavigate("/specialty")}>
                  {isVi ? "Khám chuyên khoa" : "Specialty examination"}
                </li>
                <li onClick={() => this.handleNavigate("/hospital")}>
                  {isVi ? "Giới thiệu bệnh viện" : "About Life Care Hospital"}
                </li>
                <li onClick={() => this.handleNavigate("/medical-facility")}>
                  {isVi ? "Khám chữa bệnh tại viện" : "Hospital care"}
                </li>
                <li onClick={() => this.handleNavigate("/general-exam")}>
                  {isVi ? "Gói khám tổng quát" : "General check-up"}
                </li>
                <li onClick={() => this.handleNavigate("/doctors")}>
                  {isVi ? "Đội ngũ bác sĩ" : "Our doctors"}
                </li>
              </ul>
            </div>

            {/* Support Links */}
            <div className="footer-col">
              <h4 className="footer-heading">
                {isVi ? "Hỗ trợ bệnh nhân" : "Patient Support"}
              </h4>
              <ul className="footer-links">
                <li onClick={() => this.handleNavigate("/handbook")}>
                  {isVi ? "Cẩm nang sống khỏe" : "Healthy living handbook"}
                </li>
                <li onClick={() => this.handleNavigate("/health-test")}>
                  {isVi ? "Bài kiểm tra sức khỏe" : "Health assessment test"}
                </li>
                <li onClick={() => this.handleNavigate("/chat-patient")}>
                  {isVi ? "Tư vấn trực tuyến" : "Online consultation"}
                </li>
                <li onClick={() => this.handleNavigate("/lich-hen", true)}>
                  {isVi ? "Tra cứu lịch hẹn" : "Appointment history"}
                </li>
                <li onClick={() => this.handleNavigate("/support")}>
                  {isVi ? "Trung tâm hỗ trợ" : "Support center"}
                </li>
              </ul>
            </div>

            {/* Working hours & Social */}
            <div className="footer-col">
              <h4 className="footer-heading">
                {isVi ? "Giờ làm việc" : "Working Hours"}
              </h4>
              <div className="working-hours-card">
                <div className="wh-row">
                  <span>{isVi ? "Thứ 2 - Thứ 7" : "Mon - Sat"}</span>
                  <strong>07:00 - 20:00</strong>
                </div>
                <div className="wh-row">
                  <span>{isVi ? "Chủ nhật" : "Sunday"}</span>
                  <strong>07:30 - 17:00</strong>
                </div>
                <div className="wh-row emergency">
                  <span>{isVi ? "Cấp cứu & Hỗ trợ" : "Emergency"}</span>
                  <strong>24 / 7</strong>
                </div>
              </div>
              <div className="footer-socials">
                <a
                  className="social-btn"
                  href="https://www.facebook.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Facebook"
                  title="Facebook"
                >
                  <Facebook size={17} />
                </a>
                <a
                  className="social-btn"
                  href="https://www.youtube.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="YouTube"
                  title="YouTube"
                >
                  <Youtube size={17} />
                </a>
                <a
                  className="social-btn"
                  href="tel:19002805"
                  aria-label="Hotline 1900-2805"
                  title="Hotline 1900-2805"
                >
                  <Phone size={16} />
                </a>
                <a
                  className="social-btn"
                  href="mailto:support@lifecare.vn"
                  aria-label="Email support@lifecare.vn"
                  title="support@lifecare.vn"
                >
                  <Mail size={16} />
                </a>
              </div>
            </div>
          </div>

          <div className="footer-bottom">
            <div className="copyright-text">
              © {new Date().getFullYear()} <strong>Life Care</strong>.{" "}
              {isVi
                ? "Hệ thống chăm sóc sức khỏe toàn diện. Bảo lưu mọi quyền."
                : "Comprehensive Healthcare Platform. All rights reserved."}
            </div>
            <div className="footer-badges">
              <span>
                <ShieldCheck size={15} />
                {isVi ? "Bảo mật chuẩn y khoa" : "Medical-grade security"}
              </span>
              <span>
                <CheckCircle2 size={15} />
                {isVi ? "Hỗ trợ 24/7" : "24/7 Support"}
              </span>
            </div>
          </div>
        </div>
        {this.state.showLoginModal && (
          <LoginModal
            onClose={this.handleCloseLogin}
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </footer>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user?.isLoggedIn,
    isLoggedInPatient: state.patient?.isLoggedInPatient,
    patientInfo: state.patient?.patientInfo,
    language: state.app?.language,
  };
};

export default withRouter(connect(mapStateToProps)(HomeFooter));
