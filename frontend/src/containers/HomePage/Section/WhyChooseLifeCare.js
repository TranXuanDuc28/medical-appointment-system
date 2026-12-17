import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { LANGUAGE } from "../../../utils";
import doctorPortrait from "../../../assets/images/lifecare-why-portrait.png";
import clinicBackdrop from "../../../assets/images/banner/lifecare-reception-lobby.jpg";
import doctorsTeamReal from "../../../assets/images/banner/lifecare-doctors-team-real.jpg";
import hospitalExteriorReal from "../../../assets/images/banner/lifecare-hospital-exterior.jpg";
import modernTechReal from "../../../assets/images/banner/why-modern-tech-real.jpg";
import consultationReal from "../../../assets/images/banner/lifecare-consultation-real.jpg";
import "./WhyChooseLifeCare.scss";

class WhyChooseLifeCare extends Component {
  handleCardNavigate = (route) => {
    if (route && this.props.history) {
      this.props.history.push(route);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;

    const reasons = [
      {
        image: doctorsTeamReal,
        objectPosition: "center 22%",
        route: "/doctors",
        title: isVi
          ? "Chuyên gia giàu kinh nghiệm"
          : "Experienced Specialists",
        desc: isVi
          ? "Đội ngũ bác sĩ đầu ngành, nhiều năm kinh nghiệm thăm khám chuyên sâu, luôn tận tâm lắng nghe và đặt người bệnh làm trung tâm."
          : "Senior specialists and physicians dedicated to evidence-based diagnosis and compassionate, patient-first care.",
      },
      {
        image: hospitalExteriorReal,
        objectPosition: "center 42%",
        route: "/medical-facility",
        title: isVi ? "Chất lượng chuẩn quốc tế" : "International Quality",
        desc: isVi
          ? "Hệ thống y tế Life Care vận hành theo quy trình chuẩn quốc tế, cơ sở khang trang và kiểm soát nhiễm khuẩn nghiêm ngặt."
          : "Operated under strict clinical governance, modern hospital infrastructure, and international safety protocols.",
      },
      {
        image: modernTechReal,
        objectPosition: "center 35%",
        route: "/medical-facility?tab=process",
        title: isVi ? "Công nghệ hiện đại" : "Advanced Medical Tech",
        desc: isVi
          ? "Trang bị đồng bộ MRI 3.0 Tesla, CT 128 lát, xét nghiệm tự động hóa ISO 15189 cùng quy trình đặt lịch FastTrack 5 giây."
          : "Equipped with 3.0T MRI, 128-slice CT, ISO 15189 automated labs, and seamless 5-second FastTrack check-in.",
      },
      {
        image: consultationReal,
        objectPosition: "center 22%",
        route: "/medical-facility?tab=insurance",
        title: isVi ? "Chăm sóc tận tâm" : "Dedicated Hospital Care",
        desc: isVi
          ? "Luôn đồng hành trước, trong và sau khám; hỗ trợ BHYT thông tuyến minh bạch và hồ sơ sức khỏe số trọn đời."
          : "Seamless end-to-end support before and after your visit, with transparent insurance coverage and digital records.",
      },
    ];

    return (
      <section className="why-choose-lifecare-section">
        <div
          className="why-bg-corridor"
          style={{ backgroundImage: `url(${clinicBackdrop})` }}
          aria-hidden="true"
        />
        <div className="why-bg-overlay" aria-hidden="true" />

        <div className="why-inner">
          <div className="why-grid">
            {/* Left Showcase: Doctor Portrait + Handwritten Script & Display Title */}
            <div className="why-left-showcase">
              <div className="why-portrait-col">
                <div className="portrait-shape" aria-hidden="true" />
                <img
                  src={doctorPortrait}
                  alt={
                    isVi ? "Đội ngũ y bác sĩ Life Care" : "Life Care Medical Team"
                  }
                  className="portrait-img"
                />
              </div>

              <div className="why-intro-col">
                <div className="why-script-wrap">
                  <span className="why-script-tagline">
                    {isVi ? "Vì sao nên chọn" : "Why patients choose"}
                  </span>
                </div>
                <h2 className="why-brand-heading">
                  Life <span>Care?</span>
                </h2>
                <p className="why-subtitle">
                  {isVi
                    ? "Chúng tôi luôn nỗ lực mang đến trải nghiệm y tế chuẩn mực, nhẹ nhàng và an tâm nhất cho bạn và gia đình."
                    : "We strive every day to deliver safe, thoughtful, and reassuring hospital care for you and your family."}
                </p>
              </div>
            </div>

            {/* Right: 2x2 Real Photography Trust Cards */}
            <div className="why-pillars-col">
              {reasons.map((item, idx) => (
                <button
                  key={idx}
                  type="button"
                  className="pillar-card"
                  onClick={() => this.handleCardNavigate(item.route)}
                >
                  <div className="pillar-photo-wrap">
                    <img
                      src={item.image}
                      alt={item.title}
                      className="pillar-photo-img"
                      style={{ objectPosition: item.objectPosition }}
                      loading="lazy"
                    />
                  </div>
                  <div className="pillar-body">
                    <h3 className="pillar-title">{item.title}</h3>
                    <p className="pillar-desc">{item.desc}</p>
                    <span className="pillar-arrow" aria-hidden="true">
                      <ArrowRight size={15} strokeWidth={2.2} />
                    </span>
                  </div>
                </button>
              ))}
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

export default withRouter(connect(mapStateToProps)(WhyChooseLifeCare));
