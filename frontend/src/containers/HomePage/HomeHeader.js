import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import "./HomeHeader.scss";
import { FormattedMessage } from "react-intl";
import { LANGUAGE } from "../../utils";
import { changeLanguage } from "../../store/actions/appActions";
import LoginModal from "../../containers/Auth/LoginModal";
import * as actions from "../../store/actions";
import { postLogout } from "../../services/userServices";
import { disconnectSocket } from "../../socket";
import lifeCareLogo from "../../assets/images/lifecare-logo.svg";
import heroBanner1 from "../../assets/images/banner/lifecare-hero-1.jpg";
import heroBanner2 from "../../assets/images/banner/lifecare-hero-2.jpg";
import heroBanner3 from "../../assets/images/banner/lifecare-hero-3.jpg";

class HomeHeader extends Component {
  state = {
    showLoginModal: false,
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
          activeBannerIndex: (prev.activeBannerIndex + 1) % 3,
        }));
      }, 4500);
    }

    this.scrollTargets = [];
    this.handleHeaderScroll = (e) => {
      const target = e && e.target;
      const scrollTop =
        (target && typeof target.scrollTop === "number"
          ? target.scrollTop
          : 0) ||
        window.scrollY ||
        document.documentElement.scrollTop ||
        0;
      const scrolled = scrollTop > 20;
      if (scrolled !== this.state.isScrolled) {
        this.setState({ isScrolled: scrolled });
      }
    };

    window.addEventListener("scroll", this.handleHeaderScroll, {
      passive: true,
    });
    const scrollContainers = document.querySelectorAll(
      ".content-container, .content-container > div, .content-container > div > div"
    );
    scrollContainers.forEach((el) => {
      el.addEventListener("scroll", this.handleHeaderScroll, { passive: true });
      this.scrollTargets.push(el);
    });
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
      if (this.scrollTargets && this.scrollTargets.length > 0) {
        this.scrollTargets.forEach((el) => {
          el.removeEventListener("scroll", this.handleHeaderScroll);
        });
      }
    }
  }

  handleOpenLogin = () => {
    this.setState({ showLoginModal: true });
  };

  handleCloseLogin = () => {
    this.setState({ showLoginModal: false });
  };

  handleLoginSuccess = () => {
    this.setState({ showLoginModal: false });
  };

  handleChangeLanguage = (language) => {
    this.props.changeLanguageRedux(language);
  };

  handleLichHenClick = () => {
    const user = this.props.patientInfo;
    if (user) {
      this.props.history.push("/lich-hen");
    } else {
      this.handleOpenLogin();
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
    const q = (this.state.searchQuery || "").trim().toLowerCase();
    if (!q) {
      this.props.history.push("/general-exam");
      return;
    }
    if (q.includes("tại nhà") || q.includes("xét nghiệm") || q.includes("lấy máu")) {
      this.props.history.push("/at-home");
    } else if (q.includes("bác sĩ") || q.includes("bs") || q.includes("doctor")) {
      this.props.history.push("/doctors");
    } else if (q.includes("tổng quát") || q.includes("gói khám")) {
      this.props.history.push("/general-exam");
    } else {
      this.props.history.push("/specialty");
    }
  };

  handleQuickNavigate = (route) => {
    this.setState({ mobileMenuOpen: false });
    this.props.history.push(route);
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
        img: heroBanner1,
        alt: "Life Care — Khám chuyên khoa cùng bác sĩ tận tâm",
        tag: isVi ? "Life Care • Khám Chuyên Khoa" : "Life Care • Specialists",
        title: isVi
          ? "Thăm khám tận tâm cùng đội ngũ bác sĩ đầu ngành"
          : "Compassionate care with top specialist doctors",
        route: "/doctors",
      },
      {
        img: heroBanner2,
        alt: "Life Care — Chăm sóc sức khỏe tại nhà",
        tag: isVi ? "Life Care • Tại Nhà 24/7" : "Life Care • At-Home 24/7",
        title: isVi
          ? "Bác sĩ & điều dưỡng chăm sóc tận nơi cho gia đình bạn"
          : "Doctors & nurses caring for your family at home",
        route: "/at-home",
      },
      {
        img: heroBanner3,
        alt: "Life Care — Trung tâm chẩn đoán công nghệ cao",
        tag: isVi ? "Life Care • Công Nghệ Cao" : "Life Care • High-Tech Care",
        title: isVi
          ? "Hệ thống MRI 3.0T & chẩn đoán hiện đại chuẩn quốc tế"
          : "Modern 3.0T MRI & international-standard diagnostics",
        route: "/medical-facility",
      },
    ];

    const currentPath =
      (this.props.location && this.props.location.pathname) || "";
    const isAtHome = currentPath === "/at-home";
    const isAtHospital =
      currentPath === "/medical-facility" ||
      currentPath === "/specialty" ||
      currentPath === "/general-exam";
    const isHealthyLiving = currentPath.startsWith("/handbook");
    const isSupport = currentPath === "/support";
    const isSchedule = currentPath === "/lich-hen";
    const isChat = currentPath === "/chat-patient";
    const isAll =
      !isAtHome &&
      !isAtHospital &&
      !isHealthyLiving &&
      !isSupport &&
      !isSchedule &&
      !isChat;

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
                  <i
                    className={`fa ${mobileMenuOpen ? "fa-times" : "fa-bars"}`}
                    aria-hidden="true"
                  ></i>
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

              {/* Center: Navigation Pills + Compact Search */}
              <div
                className={`center-content ${
                  mobileMenuOpen ? "mobile-open" : ""
                }`}
              >
                <nav className="left-child-content">
                  <div
                    className={`subs-title1 ${
                      isAll ? "subs-title1-active" : ""
                    }`}
                    onClick={() => this.handleQuickNavigate("/home")}
                  >
                    <FormattedMessage id="homeheader.all" />
                  </div>
                  <div
                    className={`subs-title1 ${
                      isAtHome ? "subs-title1-active" : ""
                    }`}
                    onClick={() => this.handleQuickNavigate("/at-home")}
                  >
                    <FormattedMessage id="homeheader.at-home" />
                  </div>
                  <div
                    className={`subs-title1 ${
                      isAtHospital ? "subs-title1-active" : ""
                    }`}
                    onClick={() =>
                      this.handleQuickNavigate("/medical-facility")
                    }
                  >
                    <FormattedMessage id="homeheader.at-hospital" />
                  </div>
                  <div
                    className={`subs-title1 ${
                      isHealthyLiving ? "subs-title1-active" : ""
                    }`}
                    onClick={() => this.handleQuickNavigate("/handbook")}
                  >
                    <FormattedMessage id="homeheader.healthy-living" />
                  </div>
                </nav>

                <div className="right-child-content">
                  <form
                    className="search-input"
                    onSubmit={this.handleSearchSubmit}
                  >
                    <i className="fa fa-search" aria-hidden="true"></i>
                    <FormattedMessage id="homeheader.search-package">
                      {(placeholder) => (
                        <input
                          className="placeHolderSearch"
                          type="text"
                          value={searchQuery}
                          onChange={(e) =>
                            this.setState({ searchQuery: e.target.value })
                          }
                          placeholder={placeholder}
                        />
                      )}
                    </FormattedMessage>
                  </form>
                </div>
              </div>

              {/* Right: Actions, Language & Account */}
              <div className="right-content">
                <div
                  className={`nav-action-item schedule ${
                    isSchedule ? "is-active" : ""
                  }`}
                  onClick={this.handleLichHenClick}
                >
                  <i className="fa fa-calendar" aria-hidden="true"></i>
                  <div className="subs-title2">
                    <FormattedMessage id="homeheader.schedule" />
                  </div>
                </div>

                <div
                  className={`nav-action-item chat ${
                    isChat ? "is-active" : ""
                  }`}
                  onClick={() => this.handleQuickNavigate("/chat-patient")}
                >
                  <i className="fa fa-comments" aria-hidden="true"></i>
                  <div className="subs-title2">
                    <FormattedMessage id="homeheader.chat" />
                  </div>
                </div>

                <div
                  className={`nav-action-item support ${
                    isSupport ? "is-active" : ""
                  }`}
                  onClick={this.handleSupportClick}
                >
                  <i className="fa fa-question-circle" aria-hidden="true"></i>
                  <div className="subs-title2">
                    <FormattedMessage id="homeheader.support" />
                  </div>
                </div>

                <div className="language">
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

                {patientInfo ? (
                  <div className="account-pill" onClick={this.handleAvatarClick}>
                    <img
                      src={
                        patientInfo?.avatar
                          ? patientInfo.avatar
                          : "https://res.cloudinary.com/dehvr55kl/image/upload/v1754732538/360_F_549983970_bRCkYfk0P6PP5fKbMhZMIb07mCJ6esXL_tyysti.jpg"
                      }
                      alt="avatar"
                      className="account-avatar"
                    />
                    <div className="name-account">
                      <span className="account-name-text">
                        {`${patientInfo.firstName || ""} ${
                          patientInfo.lastName || ""
                        }`.trim()}
                      </span>
                    </div>
                    <i className="fa fa-chevron-down account-caret"></i>

                    {showLogoutMenu && (
                      <div
                        className="account-dropdown"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          className="dropdown-item-btn"
                          onClick={() => {
                            this.setState({ showLogoutMenu: false });
                            this.props.history.push("/lich-hen");
                          }}
                        >
                          <i className="fa fa-calendar-check-o"></i>{" "}
                          {isVi ? "Lịch hẹn của tôi" : "My appointments"}
                        </button>
                        <button
                          type="button"
                          className="dropdown-item-btn danger"
                          onClick={this.handleLogout}
                        >
                          <i className="fa fa-sign-out"></i>{" "}
                          <FormattedMessage id="homeheader.logout" />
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
                    <i className="fa fa-user-circle-o"></i>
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
                  <div className="hero-eyebrow">
                    <span className="pulse-dot"></span>
                    <span>
                      {isVi
                        ? "Hệ thống Y tế Thông minh • Life Care"
                        : "Smart Healthcare Platform • Life Care"}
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
                      ? "Đặt lịch khám nhanh chóng với đội ngũ Giáo sư, Bác sĩ chuyên khoa đầu ngành. Kết nối dịch vụ khám tại viện chuẩn quốc tế, chăm sóc tận nhà và trợ lý y tế AI 24/7."
                      : "Book appointments effortlessly with top specialists. Seamless hospital visits, professional at-home care, and 24/7 AI health assistance."}
                  </p>

                  {/* Hero Search Form */}
                  <form
                    className="hero-search-box"
                    onSubmit={this.handleSearchSubmit}
                  >
                    <i className="fa fa-search hero-search-icon"></i>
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
                      onClick={() => this.handleQuickNavigate("/at-home")}
                    >
                      {isVi ? "Xét nghiệm tại nhà" : "Home testing"}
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
                      <i className="fa fa-calendar-check-o"></i>
                      <span>
                        {isVi ? "Đặt lịch khám ngay" : "Book Appointment"}
                      </span>
                    </button>
                    <button
                      type="button"
                      className="btn-hero-outline"
                      onClick={() => this.handleQuickNavigate("/at-home")}
                    >
                      <i className="fa fa-home"></i>
                      <span>
                        {isVi ? "Khám & Xét nghiệm tại nhà" : "At-Home Care"}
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
                      <strong>
                        {metricRating.toFixed(1)} <i className="fa fa-star"></i>
                      </strong>
                      <span>{isVi ? "Đánh giá hài lòng" : "Patient rating"}</span>
                    </div>
                  </div>
                </div>

                {/* Right Column: Visual Banner Showcase */}
                <div className="hero-right">
                  <div className="hero-slider-card">
                    <div className="floating-badge top-badge">
                      <i className="fa fa-check-circle"></i>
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
                        <i className="fa fa-chevron-left"></i>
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
                        <i className="fa fa-chevron-right"></i>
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
                        <i className="fa fa-heartbeat"></i>
                      </div>
                      <div className="badge-text-wrap">
                        <strong>
                          {isVi
                            ? "Tiếp đón ưu tiên FastTrack"
                            : "FastTrack Priority Check-in"}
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
