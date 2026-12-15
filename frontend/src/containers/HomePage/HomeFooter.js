import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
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
import { LANGUAGE } from "../../utils";
import "./HomeFooter.scss";

class HomeFooter extends Component {
  handleNavigate = (path) => {
    if (this.props.history) {
      this.props.history.push(path);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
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
                <div className="contact-item">
                  <MapPin size={16} />
                  <span>Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng</span>
                </div>
                <div className="contact-item">
                  <Phone size={16} />
                  <span>Hotline 24/7: <strong>1900-2805</strong></span>
                </div>
                <div className="contact-item">
                  <Mail size={16} />
                  <span>support@lifecare.vn</span>
                </div>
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
                <li onClick={() => this.handleNavigate("/lich-hen")}>
                  {isVi ? "Tra cứu lịch hẹn" : "Appointment history"}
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
                <span className="social-btn" title="Facebook">
                  <Facebook size={17} />
                </span>
                <span className="social-btn" title="YouTube">
                  <Youtube size={17} />
                </span>
                <span className="social-btn" title="Hotline">
                  <Phone size={16} />
                </span>
                <span className="social-btn" title="Email">
                  <Mail size={16} />
                </span>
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
      </footer>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    language: state.app.language,
  };
};

export default withRouter(connect(mapStateToProps)(HomeFooter));
