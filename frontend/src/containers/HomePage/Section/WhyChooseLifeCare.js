import React, { Component } from "react";
import { connect } from "react-redux";
import { LANGUAGE } from "../../../utils";
import doctorPortrait from "../../../assets/images/lifecare-why-portrait.png";
import "./WhyChooseLifeCare.scss";

/* 4 Icon hiện đại phong cách Life Care (Duotone trắng + kính mờ trên nền gradient) */
const ExpertDoctorIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="7.5" r="3.5" fill="#ffffff" fillOpacity="0.95" />
    <path
      d="M5 19.5C5 16.2 8.1 13.8 12 13.8C15.9 13.8 19 16.2 19 19.5"
      stroke="#ffffff"
      strokeWidth="2.2"
      strokeLinecap="round"
    />
    <path
      d="M12 15.2V19.2M10 17.2H14"
      stroke="#ccfbf1"
      strokeWidth="2"
      strokeLinecap="round"
    />
    <path
      d="M17.8 4.2L18.4 5.5L19.8 5.7L18.8 6.7L19 8.1L17.8 7.4L16.6 8.1L16.8 6.7L15.8 5.7L17.2 5.5L17.8 4.2Z"
      fill="#fef08a"
    />
  </svg>
);

const QualityAwardIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 2.5L19.5 5.6V11.6C19.5 16.5 16.3 20.4 12 22C7.7 20.4 4.5 16.5 4.5 11.6V5.6L12 2.5Z"
      fill="#ffffff"
      fillOpacity="0.24"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M8.8 12.2L11 14.4L15.6 9.6"
      stroke="#ffffff"
      strokeWidth="2.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

const SmartTechIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
    <rect
      x="6"
      y="6"
      width="12"
      height="12"
      rx="3.5"
      fill="#ffffff"
      fillOpacity="0.22"
      stroke="#ffffff"
      strokeWidth="2"
    />
    <path
      d="M8.5 12H10.3L11.4 9.5L12.8 14.5L13.9 12H15.5"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    <path
      d="M9.5 2.8V5.5M14.5 2.8V5.5M9.5 18.5V21.2M14.5 18.5V21.2M2.8 9.5H5.5M2.8 14.5H5.5M18.5 9.5H21.2M18.5 14.5H21.2"
      stroke="#e0f2fe"
      strokeWidth="1.9"
      strokeLinecap="round"
    />
  </svg>
);

const FlexibleCareIcon = () => (
  <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 20.2C11.6 20.2 11.2 20 10.9 19.7C6.1 15.5 3 12.6 3 8.8C3 5.9 5.2 3.8 8 3.8C9.7 3.8 11.2 4.6 12 6C12.8 4.6 14.3 3.8 16 3.8C18.8 3.8 21 5.9 21 8.8C21 12.6 17.9 15.5 13.1 19.7C12.8 20 12.4 20.2 12 20.2Z"
      fill="#ffffff"
      fillOpacity="0.24"
      stroke="#ffffff"
      strokeWidth="2"
      strokeLinejoin="round"
    />
    <path
      d="M12 8.5V14.5M9 11.5H15"
      stroke="#ffffff"
      strokeWidth="2.3"
      strokeLinecap="round"
    />
  </svg>
);

class WhyChooseLifeCare extends Component {
  render() {
    const isVi = this.props.language !== LANGUAGE.EN;

    const reasons = [
      {
        theme: "teal",
        icon: <ExpertDoctorIcon />,
        title: isVi ? "Chuyên gia giàu kinh nghiệm" : "Experienced Specialists",
        desc: isVi
          ? "Life Care quy tụ đội ngũ chuyên gia, bác sĩ, dược sĩ và điều dưỡng có trình độ chuyên môn cao, tay nghề giỏi, tận tâm và chuyên nghiệp. Luôn đặt người bệnh làm trung tâm, Life Care cam kết đem đến dịch vụ chăm sóc sức khỏe tốt nhất cho khách hàng."
          : "Life Care brings together highly qualified specialists, physicians, pharmacists, and nurses dedicated to patient-centered care with compassion and professionalism.",
      },
      {
        theme: "blue",
        icon: <QualityAwardIcon />,
        title: isVi ? "Chất lượng chuẩn quốc tế" : "International Quality",
        desc: isVi
          ? "Hệ thống Y tế Life Care được quản lý và vận hành theo quy trình chuẩn y khoa, cùng sự hỗ trợ của trang thiết bị kỹ thuật hiện đại, đảm bảo mang lại dịch vụ khám chữa bệnh an toàn, toàn diện và hiệu quả."
          : "Managed and operated under strict clinical standards with modern facilities, Life Care guarantees safe, accurate, and comprehensive medical outcomes.",
      },
      {
        theme: "indigo",
        icon: <SmartTechIcon />,
        title: isVi ? "Công nghệ y khoa tiên tiến" : "Advanced Medical Tech",
        desc: isVi
          ? "Trang bị đồng bộ hệ thống MRI 3.0 Tesla, CT 128 lát, phòng xét nghiệm ISO 15189 kết hợp nền tảng đặt lịch thông minh FastTrack không chờ đợi và Trợ lý AI y tế hỗ trợ 24/7."
          : "Equipped with 3.0T MRI, 128-slice CT, ISO 15189 labs, FastTrack priority booking without queues, and 24/7 AI health guidance.",
      },
      {
        theme: "rose",
        icon: <FlexibleCareIcon />,
        title: isVi
          ? "Chăm sóc linh hoạt Tại viện & Tại nhà"
          : "Hospital & At-Home Care",
        desc: isVi
          ? "Đáp ứng trọn vẹn mọi nhu cầu từ khám chuyên khoa tại viện áp dụng thông tuyến BHYT đến bác sĩ, điều dưỡng thăm khám và lấy mẫu xét nghiệm tận nhà nhanh chóng, chu đáo."
          : "Complete care options ranging from insured hospital specialist visits to convenient 24/7 at-home doctor consultations, nursing, and lab testing.",
      },
    ];

    return (
      <section className="why-choose-lifecare-section">
        <div className="why-inner">
          <div className="why-header">
            <h2>
              {isVi ? "Tại sao nên chọn Life Care?" : "Why choose Life Care?"}
            </h2>
            <div className="why-underline"></div>
          </div>

          <div className="why-grid">
            {/* Left: Friendly Medical Portrait */}
            <div className="why-portrait-col">
              <div className="portrait-wrap">
                <div className="portrait-glow"></div>
                <img
                  src={doctorPortrait}
                  alt={
                    isVi ? "Đội ngũ y bác sĩ Life Care" : "Life Care Medical Team"
                  }
                  className="portrait-img"
                />
              </div>
            </div>

            {/* Right: 2x2 Trust Pillars */}
            <div className="why-pillars-col">
              {reasons.map((item, idx) => (
                <div className={`pillar-card theme-${item.theme}`} key={idx}>
                  <div className={`pillar-icon icon-${item.theme}`}>
                    {item.icon}
                  </div>
                  <h3 className="pillar-title">{item.title}</h3>
                  <p className="pillar-desc">{item.desc}</p>
                </div>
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

export default connect(mapStateToProps)(WhyChooseLifeCare);
