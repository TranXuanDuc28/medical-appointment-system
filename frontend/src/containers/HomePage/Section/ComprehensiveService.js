import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import { toast } from "react-toastify";
import {
  Award,
  BookOpen,
  Building2,
  Check,
  ClipboardList,
  Clock,
  Heart,
  HeartPulse,
  MessageCircle,
  Plus,
  Shield,
  Sparkles,
  Stethoscope,
  Ticket,
  UserRound,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import LoginModal from "../../Auth/LoginModal";

const SERVICE_ITEMS = [
  {
    key: "SPECIALTY",
    route: "/specialty",
    Icon: Stethoscope,
    BadgeIcon: Plus,
    titleVi: "Khám chuyên khoa",
    titleEn: "Specialist Care",
    subVi: "10 chuyên khoa & phòng khám",
    subEn: "10 specialties & clinic rooms",
  },
  {
    key: "REMOTE",
    route: "/chat-patient",
    Icon: MessageCircle,
    BadgeIcon: Plus,
    titleVi: "Tư vấn trực tuyến",
    titleEn: "Online Consultation",
    subVi: "Nhắn tin trực tiếp với bác sĩ",
    subEn: "Message doctors directly",
  },
  {
    key: "GENERAL",
    route: "/general-exam",
    Icon: ClipboardList,
    BadgeIcon: Check,
    titleVi: "Gói khám tổng quát",
    titleEn: "General Check-Up",
    subVi: "8 gói tầm soát trọn gói",
    subEn: "8 all-inclusive packages",
  },
  {
    key: "DOCTORS",
    route: "/doctors",
    Icon: UserRound,
    BadgeIcon: Award,
    titleVi: "Đội ngũ bác sĩ",
    titleEn: "Medical Specialists",
    subVi: "Giáo sư, Tiến sĩ đầu ngành",
    subEn: "Leading professors & doctors",
  },
  {
    key: "FACILITY",
    route: "/medical-facility?tab=process",
    Icon: Building2,
    BadgeIcon: Shield,
    titleVi: "Quy trình & BHYT",
    titleEn: "Hospital & Insurance",
    subVi: "5 bước khám & bảo lãnh viện phí",
    subEn: "5-step guide & insurance",
  },
  {
    key: "HANDBOOK",
    route: "/handbook",
    Icon: BookOpen,
    BadgeIcon: Heart,
    titleVi: "Cẩm nang sống khỏe",
    titleEn: "Health Handbook",
    subVi: "Kiến thức y khoa từ bác sĩ",
    subEn: "Doctor-reviewed articles",
  },
  {
    key: "QUEUE",
    route: "/ve-kham",
    requiresAuth: true,
    Icon: Ticket,
    BadgeIcon: Clock,
    titleVi: "Vé khám & Hàng đợi số",
    titleEn: "Smart Ticket & Queue",
    subVi: "Theo dõi số thứ tự realtime",
    subEn: "Live FastTrack queue tracking",
  },
  {
    key: "HEALTH_TEST",
    route: "/health-test",
    Icon: HeartPulse,
    BadgeIcon: Sparkles,
    titleVi: "Bài test sức khỏe",
    titleEn: "Health Assessments",
    subVi: "8 bài sàng lọc chuẩn y khoa",
    subEn: "8 clinical self-screenings",
  },
];

class ComprehensiveService extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showLoginModal: false,
      pendingRoute: null,
    };
  }

  handleServiceClick = (item) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (
      item.requiresAuth &&
      !(this.props.isLoggedInPatient && this.props.patientInfo)
    ) {
      toast.info(
        isVi
          ? "Vui lòng đăng nhập để xem vé khám và số thứ tự hàng đợi realtime."
          : "Please sign in to view your smart ticket and live queue status."
      );
      this.setState({
        showLoginModal: true,
        pendingRoute: item.route,
      });
      return;
    }
    this.props.navigate(item.route);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  handleCloseLogin = () => {
    this.setState({ showLoginModal: false, pendingRoute: null });
  };

  handleLoginSuccess = () => {
    const target = this.state.pendingRoute;
    this.setState({ showLoginModal: false, pendingRoute: null }, () => {
      if (target) {
        this.props.navigate(target);
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    });
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;

    return (
      <section className="home-body1-container">
        <div className="home-body1-inner">
          <div className="subs-title-row">
            <h2 className="subs-title">
              {isVi ? "Dịch vụ toàn diện" : "Comprehensive Services"}
            </h2>
          </div>

          <div className="home-body1-content">
            {SERVICE_ITEMS.map((item) => {
              const Icon = item.Icon;
              const BadgeIcon = item.BadgeIcon;
              return (
                <button
                  key={item.key}
                  type="button"
                  className="child-content"
                  onClick={() => this.handleServiceClick(item)}
                >
                  <span className="service-med-badge">
                    <Icon
                      size={26}
                      className="med-main-icon"
                      strokeWidth={1.9}
                    />
                    <span className="med-accent-dot">
                      <BadgeIcon size={10} strokeWidth={2.6} />
                    </span>
                  </span>
                  <span className="service-text-wrap">
                    <span className="child-subs-title">
                      {isVi ? item.titleVi : item.titleEn}
                    </span>
                    <span className="child-subs-desc">
                      {isVi ? item.subVi : item.subEn}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {this.state.showLoginModal && (
          <LoginModal
            onClose={this.handleCloseLogin}
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </section>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    isLoggedInPatient: state.patient.isLoggedInPatient,
    patientInfo: state.patient.patientInfo,
    language: state.app.language,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    navigate: (path) => dispatch(push(path)),
  };
};

export default connect(
  mapStateToProps,
  mapDispatchToProps
)(ComprehensiveService);
