import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { toast } from "react-toastify";
import {
  Building2,
  CalendarCheck,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  HelpCircle,
  LogOut,
  Menu,
  MessageCircle,
  Search,
  ShieldCheck,
  Star,
  Ticket,
  IdCard,
  User,
  X,
} from "lucide-react";
import "./HomeHeader.scss";
import { FormattedMessage } from "react-intl";
import { LANGUAGE } from "../../utils";
import { changeLanguage } from "../../store/actions/appActions";
import LoginModal from "../../containers/Auth/LoginModal";
import * as actions from "../../store/actions";
import { postLogout } from "../../services/userServices";
import { disconnectSocket } from "../../socket";
import ChatBadge from "../Chat/ChatBadge";
import NotificationBell from "../../components/notify/NotificationBell";
import { forgetDevice } from "../../components/notify/pushClient";
import lifeCareLogo from "../../assets/images/lifecare-logo.svg";
import heroHospitalExterior from "../../assets/images/banner/lifecare-hospital-exterior.jpg";
import heroReceptionLobby from "../../assets/images/banner/lifecare-reception-lobby.jpg";
import heroConsultationReal from "../../assets/images/banner/lifecare-consultation-real.jpg";
import heroDoctorsTeamReal from "../../assets/images/banner/lifecare-doctors-team-real.jpg";

const getAccountInitials = (firstName = "", lastName = "", name = "") => {
  const full = `${firstName} ${lastName}`.trim() || String(name || "").trim();
  const parts = full.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "LC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

class HomeHeader extends Component {
  constructor(props) {
    super(props);
    this.accountRef = React.createRef();
  }

  state = {
    showLoginModal: false,
    pendingRoute: null,
    showLogoutMenu: false,
    searchQuery: "",
    mobileMenuOpen: false,
    activeBannerIndex: 0,
    isScrolled: false,
    metricDoctors: 1,
    metricVisits: 1,
    metricRating: 1.0,
  };

  startMetricsCountUp = () => {
    const duration = 1800; // 1.8 giây chạy mượt
    const startTime = performance.now();

    const step = (now) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutQuart: chạy nhanh lúc đầu, chậm dần êm ái khi gần đích
      const eased = 1 - Math.pow(1 - progress, 4);

      const metricDoctors = Math.max(1, Math.round(1 + (50 - 1) * eased));
      const metricVisits = Math.max(1, Math.round(1 + (15000 - 1) * eased));
      const metricRating = Number((1.0 + (4.9 - 1.0) * eased).toFixed(1));

      this.setState({ metricDoctors, metricVisits, metricRating });

      if (progress < 1) {
        this.metricsRafId = requestAnimationFrame(step);
      }
    };

    this.metricsRafId = requestAnimationFrame(step);
  };

  componentDidMount() {
    if (this.props.isShowBanner) {
      this.startMetricsCountUp();
      this.bannerTimer = setInterval(() => {
        this.setState((prev) => ({
          activeBannerIndex: (prev.activeBannerIndex + 1) % 4,
        }));
      }, 4500);
    }

    this.handleHeaderScroll = () => {
      const scrollTop =
        window.scrollY ||
        document.documentElement.scrollTop ||
        document.body.scrollTop ||
        0;
      const scrolled = scrollTop > 24;
      if (scrolled !== this.state.isScrolled) {
        this.setState({ isScrolled: scrolled });
      }
    };

    window.addEventListener("scroll", this.handleHeaderScroll, {
      passive: true,
    });
    this.handleHeaderScroll();

    this.handleOutsideClick = (event) => {
      if (
        this.state.showLogoutMenu &&
        this.accountRef.current &&
        !this.accountRef.current.contains(event.target)
      ) {
        this.setState({ showLogoutMenu: false });
      }
    };
    this.handleKeyDown = (event) => {
      if (event.key === "Escape" && this.state.showLogoutMenu) {
        this.setState({ showLogoutMenu: false });
      }
    };
    document.addEventListener("mousedown", this.handleOutsideClick);
    document.addEventListener("keydown", this.handleKeyDown);
  }

  componentWillUnmount() {
    if (this.bannerTimer) {
      clearInterval(this.bannerTimer);
    }
    if (this.metricsRafId) {
      cancelAnimationFrame(this.metricsRafId);
    }
    if (this.handleHeaderScroll) {
      window.removeEventListener("scroll", this.handleHeaderScroll);
    }
    if (this.handleOutsideClick) {
      document.removeEventListener("mousedown", this.handleOutsideClick);
    }
    if (this.handleKeyDown) {
      document.removeEventListener("keydown", this.handleKeyDown);
    }
  }

  handleOpenLogin = () => {
    this.setState({ showLoginModal: true, pendingRoute: null });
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

  handleChangeLanguage = (language) => {
    this.props.changeLanguageRedux(language);
  };

  handleLichHenClick = () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (this.props.isLoggedInPatient && this.props.patientInfo) {
      this.handleQuickNavigate("/lich-hen");
    } else {
      toast.info(
        isVi
          ? "Vui lòng đăng nhập để xem lịch hẹn của bạn."
          : "Please sign in to view your appointments."
      );
      this.setState({ showLoginModal: true, pendingRoute: "/lich-hen" });
    }
  };

  handleSupportClick = () => {
    this.handleQuickNavigate("/support");
  };

  handleAvatarClick = () => {
    const { patientInfo } = this.props;
    if (!patientInfo) {
      this.setState({ showLoginModal: true });
    } else {
      this.setState((prev) => ({ showLogoutMenu: !prev.showLogoutMenu }));
    }
  };

  handleLogout = async () => {
    await forgetDevice(); // khi còn phiên đăng nhập
    try {
      await postLogout();
    } catch (e) {
      // vẫn tiếp tục dọn phiên phía client
    }
    disconnectSocket();
    if (this.props.patientLogout) this.props.patientLogout();
    this.setState({ showLogoutMenu: false });
    this.props.history.push("/home");
  };

  handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const raw = (this.state.searchQuery || "").trim();
    const q = raw.toLowerCase();
    this.setState({ mobileMenuOpen: false });

    if (!raw) {
      this.handleQuickNavigate("/doctors");
      return;
    }

    const encoded = encodeURIComponent(raw);
    const genericSpecialtyQueries = [
      "chuyên khoa",
      "khám chuyên khoa",
      "specialty",
      "specialties",
    ];
    if (genericSpecialtyQueries.includes(q)) {
      this.handleQuickNavigate("/specialty");
      return;
    }

    const genericDoctorQueries = [
      "bác sĩ",
      "đội ngũ bác sĩ",
      "doctor",
      "doctors",
    ];
    if (genericDoctorQueries.includes(q)) {
      this.handleQuickNavigate("/doctors");
      return;
    }

    if (
      q.includes("gói khám") ||
      q.includes("khám tổng quát") ||
      q.includes("tầm soát") ||
      q.includes("package") ||
      q.includes("screening") ||
      q.includes("check-up") ||
      q.includes("checkup")
    ) {
      const genericPackageQueries = [
        "gói khám",
        "gói khám tổng quát",
        "khám tổng quát",
        "tầm soát",
        "package",
        "packages",
        "screening",
        "check-up",
        "checkup",
        "general check-up",
      ];
      this.handleQuickNavigate(
        genericPackageQueries.includes(q)
          ? "/general-exam"
          : `/general-exam?q=${encoded}`
      );
      return;
    }

    if (
      q.includes("bảo hiểm") ||
      q.includes("bhyt") ||
      q.includes("viện phí") ||
      q.includes("vietqr") ||
      q.includes("insurance")
    ) {
      this.handleQuickNavigate("/medical-facility?tab=insurance");
      return;
    }

    if (
      q.includes("quy trình") ||
      q.includes("fasttrack") ||
      q.includes("check-in") ||
      q.includes("process")
    ) {
      this.handleQuickNavigate("/medical-facility?tab=process");
      return;
    }

    if (
      q.includes("sơ đồ") ||
      q.includes("chỉ đường") ||
      q.includes("bản đồ") ||
      q.includes("tầng") ||
      q.includes("floor") ||
      q.includes("direction")
    ) {
      this.handleQuickNavigate("/medical-facility?tab=floors");
      return;
    }

    if (
      q.includes("hỗ trợ") ||
      q.includes("câu hỏi") ||
      q.includes("faq") ||
      q.includes("hotline") ||
      q.includes("support") ||
      q.includes("help")
    ) {
      this.handleQuickNavigate("/support");
      return;
    }

    if (
      q.includes("chat") ||
      q.includes("tư vấn trực tuyến") ||
      q.includes("nhắn tin")
    ) {
      this.handleQuickNavigate("/chat-patient");
      return;
    }

    if (
      q.includes("test") ||
      q.includes("kiểm tra sức khỏe") ||
      q.includes("đánh giá sức khỏe") ||
      q.includes("phq") ||
      q.includes("gad")
    ) {
      this.handleQuickNavigate("/health-test");
      return;
    }

    const genericHandbookQueries = [
      "cẩm nang",
      "cẩm nang sống khỏe",
      "bài viết",
      "sống khỏe",
      "handbook",
      "article",
      "articles",
    ];
    if (genericHandbookQueries.includes(q)) {
      this.handleQuickNavigate("/handbook");
      return;
    }

    if (
      q.includes("cẩm nang") ||
      q.includes("bài viết") ||
      q.includes("sống khỏe") ||
      q.includes("nám") ||
      q.includes("tiêm chủng") ||
      q.includes("loãng xương") ||
      q.includes("cột sống") ||
      q.includes("thoát vị") ||
      q.includes("huyết áp") ||
      q.includes("đột quỵ") ||
      q.includes("handbook") ||
      q.includes("article")
    ) {
      this.handleQuickNavigate(`/handbook?q=${encoded}`);
      return;
    }

    // Mặc định tìm trên trang Đội ngũ bác sĩ (hỗ trợ tìm tên, chuyên khoa, học hàm, mô tả, mã phòng)
    this.handleQuickNavigate(`/doctors?q=${encoded}`);
  };

  handleQuickNavigate = (route) => {
    this.setState({ mobileMenuOpen: false });
    this.props.history.push(route);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  render() {
    let language = this.props.language;
    const isVi = language !== LANGUAGE.EN;
    const { patientInfo } = this.props;
    const {
      showLogoutMenu,
      searchQuery,
      mobileMenuOpen,
      activeBannerIndex,
      isScrolled,
      metricDoctors,
      metricVisits,
      metricRating,
    } = this.state;

    const banners = [
      {
        img: heroHospitalExterior,
        alt: "Bệnh viện Đa khoa Quốc tế Life Care — Toàn cảnh khuôn viên bệnh viện",
        tag: isVi ? "Life Care • Toàn Cảnh Bệnh Viện" : "Life Care • Hospital Campus",
        title: isVi
          ? "Bệnh viện Đa khoa Quốc tế Life Care — Không gian y tế xanh chuẩn quốc tế"
          : "Life Care International Hospital — Modern green medical campus",
        route: "/hospital",
        objectPosition: "center 38%",
      },
      {
        img: heroReceptionLobby,
        alt: "Life Care — Đại sảnh lễ tân & khu vực tiếp đón",
        tag: isVi ? "Life Care • Sảnh Lễ Tân" : "Life Care • Reception Lobby",
        title: isVi
          ? "Khu vực tiếp đón hiện đại, check-in QR nhanh chóng không cần chờ đợi"
          : "Welcoming reception lobby with 5-second QR check-in",
        route: "/medical-facility?tab=process",
        objectPosition: "center 52%",
      },
      {
        img: heroConsultationReal,
        alt: "Life Care — Bác sĩ chuyên khoa tư vấn trực tiếp cùng người bệnh",
        tag: isVi ? "Life Care • Khám Chuyên Khoa" : "Life Care • Specialists",
        title: isVi
          ? "Thăm khám tận tâm cùng đội ngũ bác sĩ chuyên khoa giàu kinh nghiệm"
          : "Compassionate consultation with experienced specialist doctors",
        route: "/specialty",
        objectPosition: "center 22%",
      },
      {
        img: heroDoctorsTeamReal,
        alt: "Life Care — Đội ngũ bác sĩ chuyên khoa tại Bệnh viện Đa khoa Quốc tế Life Care",
        tag: isVi ? "Life Care • Đội Ngũ Y Bác Sĩ" : "Life Care • Medical Team",
        title: isVi
          ? "Hội chẩn đa chuyên khoa & đồng hành chăm sóc sức khỏe toàn diện"
          : "Multidisciplinary medical specialists dedicated to your care",
        route: "/doctors",
        objectPosition: "center 24%",
      },
    ];

    const currentPath =
      (this.props.location && this.props.location.pathname) || "";
    const isHome = currentPath === "/" || currentPath === "/home";
    const isAtHospital =
      currentPath === "/medical-facility" ||
      currentPath === "/specialty" ||
      currentPath === "/general-exam" ||
      currentPath === "/hospital" ||
      currentPath.startsWith("/detail-specialty");
    const isDoctors =
      currentPath === "/doctors" || currentPath.startsWith("/detail-doctor");
    const isHealthyLiving =
      currentPath.startsWith("/handbook") || currentPath === "/health-test";
    const isSupport = currentPath === "/support";
    const isSchedule =
      currentPath === "/lich-hen" || currentPath === "/ve-kham";
    const isChat = currentPath === "/chat-patient";

    const accountName = patientInfo
      ? `${patientInfo.firstName || ""} ${patientInfo.lastName || ""}`.trim() ||
        patientInfo.name ||
        (isVi ? "Tài khoản" : "Account")
      : "";
    const accountInitials = patientInfo
      ? getAccountInitials(
          patientInfo.firstName,
          patientInfo.lastName,
          patientInfo.name
        )
      : "LC";
    const accountAvatarUrl =
      patientInfo?.avatar &&
      (patientInfo.avatar.startsWith("http") ||
        patientInfo.avatar.startsWith("data:"))
        ? patientInfo.avatar
        : null;

    return (
      <React.Fragment>
        <header className="home-header-container">
          <div
            className={`home-header-navbar ${isScrolled ? "is-scrolled" : ""}`}
          >
            <div className="home-header-content">
              {/* Left: Brand Logo */}
              <div className="left-content">
                <button
                  type="button"
                  className="mobile-menu-toggle"
                  onClick={() =>
                    this.setState((prev) => ({
                      mobileMenuOpen: !prev.mobileMenuOpen,
                    }))
                  }
                  aria-label="Toggle menu"
                >
                  {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
                </button>
                <div
                  className="header-logo"
                  onClick={() => this.handleQuickNavigate("/home")}
                  title="Life Care"
                >
                  <img
                    src={lifeCareLogo}
                    alt="Life Care"
                    className="lifecare-brand-img"
                  />
                </div>
              </div>

              {/* Center: Clean 4-item Navigation + Live Search */}
              <div
                className={`center-content ${
                  mobileMenuOpen ? "mobile-open" : ""
                }`}
              >
                <nav className="primary-nav" aria-label="Primary navigation">
                  <button
                    type="button"
                    className={`nav-link-item ${isHome ? "is-active" : ""}`}
                    onClick={() => this.handleQuickNavigate("/home")}
                  >
                    {isVi ? "Trang chủ" : "Home"}
                  </button>
                  <button
                    type="button"
                    className={`nav-link-item ${isAtHospital ? "is-active" : ""}`}
                    onClick={() =>
                      this.handleQuickNavigate("/medical-facility")
                    }
                  >
                    <FormattedMessage id="homeheader.at-hospital" />
                  </button>
                  <button
                    type="button"
                    className={`nav-link-item ${isDoctors ? "is-active" : ""}`}
                    onClick={() => this.handleQuickNavigate("/doctors")}
                  >
                    {isVi ? "Bác sĩ" : "Doctors"}
                  </button>
                  <button
                    type="button"
                    className={`nav-link-item ${
                      isHealthyLiving ? "is-active" : ""
                    }`}
                    onClick={() => this.handleQuickNavigate("/handbook")}
                  >
                    <FormattedMessage id="homeheader.healthy-living" />
                  </button>
                </nav>

                <div className="mobile-drawer-quick">
                  <button
                    type="button"
                    className={`mobile-quick-pill ${isSchedule ? "is-active" : ""}`}
                    onClick={this.handleLichHenClick}
                  >
                    <CalendarCheck size={15} />
                    <span>
                      <FormattedMessage id="homeheader.schedule" />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`mobile-quick-pill ${isChat ? "is-active" : ""}`}
                    onClick={() => this.handleQuickNavigate("/chat-patient")}
                  >
                    <MessageCircle size={15} />
                    <span>
                      <FormattedMessage id="homeheader.chat" />
                      <ChatBadge userId={this.props.isLoggedInPatient ? this.props.patientInfo?.id : null} />
                    </span>
                  </button>
                  <button
                    type="button"
                    className={`mobile-quick-pill ${isSupport ? "is-active" : ""}`}
                    onClick={this.handleSupportClick}
                  >
                    <HelpCircle size={15} />
                    <span>
                      <FormattedMessage id="homeheader.support" />
                    </span>
                  </button>
                </div>

                <div className="header-search-wrap">
                  <form
                    className="search-input"
                    onSubmit={this.handleSearchSubmit}
                  >
                    <Search size={15} className="search-ic" />
                    <input
                      className="placeHolderSearch"
                      type="text"
                      value={searchQuery}
                      onChange={(e) =>
                        this.setState({ searchQuery: e.target.value })
                      }
                      placeholder={
                        isVi
                          ? "Tìm bác sĩ, chuyên khoa, bài viết..."
                          : "Search doctors, specialties, guides..."
                      }
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        className="clear-q-btn"
                        onClick={() => this.setState({ searchQuery: "" })}
                        aria-label={isVi ? "Xóa từ khóa" : "Clear search"}
                      >
                        <X size={13} />
                      </button>
                    )}
                  </form>
                </div>
              </div>

              {/* Right: Quick Actions + Language + Account */}
              <div className="right-content">
                <div className="quick-actions-group">
                  <button
                    type="button"
                    className={`nav-action-item schedule ${
                      isSchedule ? "is-active" : ""
                    }`}
                    onClick={this.handleLichHenClick}
                    title={isVi ? "Lịch hẹn của tôi" : "My Appointments"}
                  >
                    <CalendarCheck size={16} />
                    <span className="action-lbl">
                      <FormattedMessage id="homeheader.schedule" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`nav-action-item chat ${
                      isChat ? "is-active" : ""
                    }`}
                    onClick={() => this.handleQuickNavigate("/chat-patient")}
                    title={isVi ? "Chat với bác sĩ" : "Doctor Chat"}
                  >
                    <MessageCircle size={16} />
                    <span className="action-lbl">
                      <FormattedMessage id="homeheader.chat" />
                      <ChatBadge userId={this.props.isLoggedInPatient ? this.props.patientInfo?.id : null} />
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`nav-action-item support ${
                      isSupport ? "is-active" : ""
                    }`}
                    onClick={this.handleSupportClick}
                    title={isVi ? "Trung tâm hỗ trợ" : "Support Center"}
                  >
                    <HelpCircle size={16} />
                    <span className="action-lbl">
                      <FormattedMessage id="homeheader.support" />
                    </span>
                  </button>
                </div>

                <span className="header-divider" aria-hidden="true" />

                <div className="language" role="group" aria-label="Language">
                  <button
                    type="button"
                    className={`lang-btn ${
                      language === LANGUAGE.VI ? "active" : ""
                    }`}
                    onClick={() => this.handleChangeLanguage(LANGUAGE.VI)}
                  >
                    VI
                  </button>
                  <button
                    type="button"
                    className={`lang-btn ${
                      language === LANGUAGE.EN ? "active" : ""
                    }`}
                    onClick={() => this.handleChangeLanguage(LANGUAGE.EN)}
                  >
                    EN
                  </button>
                </div>

                {patientInfo && <NotificationBell key={patientInfo.id} />}

                {patientInfo ? (
                  <div
                    className={`account-pill ${showLogoutMenu ? "is-open" : ""}`}
                    ref={this.accountRef}
                    onClick={this.handleAvatarClick}
                  >
                    {accountAvatarUrl ? (
                      <img
                        src={accountAvatarUrl}
                        alt={accountName}
                        className="account-avatar"
                      />
                    ) : (
                      <span className="account-avatar-initials">
                        {accountInitials}
                      </span>
                    )}
                    <div className="name-account">
                      <span className="account-name-text">{accountName}</span>
                    </div>
                    <ChevronDown size={14} className="account-caret" />

                    {showLogoutMenu && (
                      <div
                        className="account-dropdown"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <div className="dropdown-user-header">
                          <strong>{accountName}</strong>
                          {patientInfo.email && (
                            <span>{patientInfo.email}</span>
                          )}
                        </div>
                        <button
                          type="button"
                          className="dropdown-item-btn"
                          onClick={() => {
                            this.setState({ showLogoutMenu: false });
                            this.handleQuickNavigate("/lich-hen");
                          }}
                        >
                          <CalendarCheck size={15} />
                          <span>
                            {isVi ? "Lịch hẹn của tôi" : "My appointments"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="dropdown-item-btn"
                          onClick={() => {
                            this.setState({ showLogoutMenu: false });
                            this.handleQuickNavigate("/ve-kham");
                          }}
                        >
                          <Ticket size={15} />
                          <span>
                            {isVi ? "Vé khám & Hàng chờ" : "Queue Ticket"}
                          </span>
                        </button>
                        <button
                          type="button"
                          className="dropdown-item-btn"
                          onClick={() => {
                            this.setState({ showLogoutMenu: false });
                            this.handleQuickNavigate("/ho-so");
                          }}
                        >
                          <IdCard size={15} />
                          <span>{isVi ? "Giấy tờ khám bệnh" : "Medical documents"}</span>
                        </button>
                        <div className="dropdown-sep" />
                        <button
                          type="button"
                          className="dropdown-item-btn danger"
                          onClick={this.handleLogout}
                        >
                          <LogOut size={15} />
                          <span>
                            <FormattedMessage id="homeheader.logout" />
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="login-pill-btn"
                    onClick={this.handleOpenLogin}
                  >
                    <User size={15} />
                    <span>{isVi ? "Đăng nhập" : "Sign in"}</span>
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="home-header-spacer" />

          {/* MODERN LIFE CARE HERO SECTION */}
          {this.props.isShowBanner === true && (
            <section className="lifecare-hero-section">
              <div className="hero-bg-orb orb-1"></div>
              <div className="hero-bg-orb orb-2"></div>

              <div className="lifecare-hero-inner">
                {/* Left Column: Value Prop + Search + CTA */}
                <div className="hero-left">
                  <div className="hero-script-wrap">
                    <span className="hero-script-tagline">
                      {isVi
                        ? "Chăm sóc tận tâm, đặt lịch nhẹ nhàng"
                        : "Compassionate care, effortless booking"}
                    </span>
                  </div>

                  <h1 className="hero-headline">
                    {isVi ? (
                      <>
                        Chăm sóc sức khỏe toàn diện cùng{" "}
                        <span className="brand-highlight">Life Care</span>
                      </>
                    ) : (
                      <>
                        Comprehensive Healthcare with{" "}
                        <span className="brand-highlight">Life Care</span>
                      </>
                    )}
                  </h1>

                  <p className="hero-description">
                    {isVi
                      ? "Đặt lịch khám nhanh chóng với đội ngũ Giáo sư, Bác sĩ chuyên khoa đầu ngành. Kết nối dịch vụ khám tại viện chuẩn quốc tế và trợ lý y tế AI 24/7."
                      : "Book appointments effortlessly with top specialists. Seamless hospital visits and 24/7 AI health assistance."}
                  </p>

                  {/* Hero Search Form */}
                  <form
                    className="hero-search-box"
                    onSubmit={this.handleSearchSubmit}
                  >
                    <Search size={18} className="hero-search-icon" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) =>
                        this.setState({ searchQuery: e.target.value })
                      }
                      placeholder={
                        isVi
                          ? "Tìm chuyên khoa, bác sĩ, gói khám tổng quát..."
                          : "Search specialties, doctors, check-up packages..."
                      }
                    />
                    <button type="submit" className="hero-search-btn">
                      {isVi ? "Tìm kiếm" : "Search"}
                    </button>
                  </form>

                  {/* Quick Filter Chips */}
                  <div className="hero-quick-tags">
                    <span className="tags-label">
                      {isVi ? "Phổ biến:" : "Popular:"}
                    </span>
                    <button
                      type="button"
                      onClick={() => this.handleQuickNavigate("/specialty")}
                    >
                      {isVi ? "Khám chuyên khoa" : "Specialties"}
                    </button>
                    <button
                      type="button"
                      onClick={() => this.handleQuickNavigate("/general-exam")}
                    >
                      {isVi ? "Khám tổng quát" : "General check-up"}
                    </button>
                    <button
                      type="button"
                      onClick={() => this.handleQuickNavigate("/doctors")}
                    >
                      {isVi ? "Bác sĩ nổi bật" : "Top doctors"}
                    </button>
                  </div>

                  {/* Primary & Secondary CTAs */}
                  <div className="hero-cta-row">
                    <button
                      type="button"
                      className="btn-hero-primary"
                      onClick={() => this.handleQuickNavigate("/doctors")}
                    >
                      <CalendarCheck size={17} />
                      <span>
                        {isVi ? "Đặt lịch khám ngay" : "Book Appointment"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-hero-outline"
                      onClick={() =>
                        this.handleQuickNavigate("/medical-facility")
                      }
                    >
                      <Building2 size={17} />
                      <span>
                        {isVi ? "Khám chữa bệnh tại viện" : "Hospital Care"}
                      </span>
                    </button>
                  </div>

                  {/* Trust Metrics */}
                  <div className="hero-metrics">
                    <div className="metric-item">
                      <strong>{metricDoctors}+</strong>
                      <span>{isVi ? "Bác sĩ chuyên khoa" : "Specialists"}</span>
                    </div>
                    <div className="metric-sep"></div>
                    <div className="metric-item">
                      <strong>{metricVisits.toLocaleString("vi-VN")}+</strong>
                      <span>
                        {isVi ? "Lượt khám tin chọn" : "Trusted visits"}
                      </span>
                    </div>
                    <div className="metric-sep"></div>
                    <div className="metric-item">
                      <strong className="metric-rating-row">
                        <span>{metricRating.toFixed(1)}</span>
                        <Star
                          size={15}
                          fill="#f59e0b"
                          color="#f59e0b"
                          strokeWidth={1.8}
                        />
                      </strong>
                      <span>{isVi ? "Đánh giá hài lòng" : "Patient rating"}</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Visual Banner Showcase */}
                <div className="hero-right">
                  <div className="hero-slider-card">
                    <div className="floating-badge top-badge">
                      <ShieldCheck size={15} strokeWidth={2.2} />
                      <span>
                        {isVi
                          ? "100% Bác sĩ có CCHN"
                          : "100% Certified Doctors"}
                      </span>
                    </div>

                    <div className="home-banner-slider">
                      {banners.map((banner, index) => (
                        <div
                          key={index}
                          className={`banner-slide-item ${
                            index === activeBannerIndex ? "active" : ""
                          }`}
                          onClick={() => this.handleQuickNavigate(banner.route)}
                        >
                          <img
                            src={banner.img}
                            alt={banner.alt}
                            className="banner-img"
                            style={{
                              objectPosition:
                                banner.objectPosition || "center 30%",
                            }}
                          />
                          <div className="banner-caption-overlay">
                            <span className="caption-tag">{banner.tag}</span>
                            <div className="caption-title">{banner.title}</div>
                          </div>
                        </div>
                      ))}

                      <button
                        type="button"
                        className="banner-nav-btn prev"
                        aria-label="Previous slide"
                        onClick={() =>
                          this.setState((prev) => ({
                            activeBannerIndex:
                              (prev.activeBannerIndex - 1 + banners.length) %
                              banners.length,
                          }))
                        }
                      >
                        <ChevronLeft size={16} />
                      </button>

                      <button
                        type="button"
                        className="banner-nav-btn next"
                        aria-label="Next slide"
                        onClick={() =>
                          this.setState((prev) => ({
                            activeBannerIndex:
                              (prev.activeBannerIndex + 1) % banners.length,
                          }))
                        }
                      >
                        <ChevronRight size={16} />
                      </button>

                      <div className="banner-dots">
                        {banners.map((_, idx) => (
                          <button
                            key={idx}
                            type="button"
                            aria-label={`Banner ${idx + 1}`}
                            className={`banner-dot ${
                              idx === activeBannerIndex ? "active" : ""
                            }`}
                            onClick={() =>
                              this.setState({ activeBannerIndex: idx })
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <div className="floating-badge bottom-badge">
                      <div className="badge-icon-wrap">
                        <HeartPulse size={18} strokeWidth={2.1} />
                      </div>
                      <div className="badge-text-wrap">
                        <strong>
                          {isVi
                            ? "Tiếp đón ưu tiên"
                            : "Priority Check-in"}
                        </strong>
                        <span>
                          {isVi
                            ? "Không chờ đợi • Xác nhận tức thì 24/7"
                            : "Zero waiting • Instant 24/7 confirmation"}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}
        </header>

        {this.state.showLoginModal && (
          <LoginModal
            onClose={this.handleCloseLogin}
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </React.Fragment>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    isLoggedInPatient: state.patient.isLoggedInPatient,
    language: state.app.language,
    patientInfo: state.patient.patientInfo,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    changeLanguageRedux: (language) => dispatch(changeLanguage(language)),
    patientLogout: () => dispatch(actions.patientLogout()),
  };
};

export default withRouter(
  connect(mapStateToProps, mapDispatchToProps)(HomeHeader)
);
