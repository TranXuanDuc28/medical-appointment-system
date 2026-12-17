import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CalendarCheck,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  MapPin,
  Phone,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import _ from "lodash";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import DoctorSchedule from "../Doctor/DoctorSchedule";
import DoctorExtraInfor from "../Doctor/DoctorExtraInfor";
import ProfileDoctor from "../Doctor/ProfileDoctor";
import { getHospital } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils/constant";
import heroExteriorImg from "../../../assets/images/banner/lifecare-hospital-exterior.jpg";
import receptionLobbyImg from "../../../assets/images/banner/lifecare-reception-lobby.jpg";
import modernTechImg from "../../../assets/images/banner/why-modern-tech-real.jpg";
import consultationImg from "../../../assets/images/banner/lifecare-consultation-real.jpg";
import cardiologyImg from "../../../assets/images/departments/cardiology.jpg";
import pediatricsImg from "../../../assets/images/departments/pediatrics.jpg";
import "./HospitalPage.scss";

/** Trang giới thiệu bệnh viện (/hospital) — Bố cục Editorial Magazine. */
class HospitalPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      arrDoctorId: [],
      dataDetailClinic: {},
      headings: [],
      activeHeadingId: "",
      loading: true,
    };
    this.observer = null;
    this.doctorsRef = React.createRef();
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    this.fetchHospital();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchHospital();
    }
  }

  componentWillUnmount() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  async fetchHospital() {
    try {
      this.setState({ loading: true });
      const res = await getHospital({ lang: this.props.language });

      if (res && res.errCode === 0) {
        const contentHTML = res.data?.contentHTML || "";
        const processed = this.processDescriptionHTML(contentHTML);

        let arrDoctorId = [];
        if (res.data?.doctors?.length > 0) {
          arrDoctorId = res.data.doctors.map((item) => item.doctorId);
        }

        this.setState(
          {
            dataDetailClinic: {
              ...res.data,
              contentHTML: processed.html,
            },
            headings: processed.headings,
            activeHeadingId: processed.headings[0]?.id || "",
            arrDoctorId,
            loading: false,
          },
          () => this.observeHeadings()
        );
      } else {
        this.setState({ loading: false });
      }
    } catch (e) {
      console.error("Failed to load hospital info:", e);
      this.setState({ loading: false });
    }
  }

  generateSlug = (text) => {
    return text
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "");
  };

  processDescriptionHTML = (html) => {
    if (!html) return { html: "", headings: [] };

    const parser = new DOMParser();
    const doc = parser.parseFromString(html, "text/html");

    const headingsData = [];
    const headings = doc.querySelectorAll("h2");

    headings.forEach((h, index) => {
      const text = h.textContent.trim();
      if (!text) return;
      const id = this.generateSlug(text) || `section-${index}`;
      h.setAttribute("id", id);
      headingsData.push({ id, text });
    });

    return {
      html: doc.body.innerHTML,
      headings: headingsData,
    };
  };

  observeHeadings() {
    if (this.observer) this.observer.disconnect();

    const options = {
      root: null,
      rootMargin: "-90px 0px -55% 0px",
      threshold: 0.1,
    };
    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          this.setState({ activeHeadingId: entry.target.id });
        }
      });
    }, options);

    this.state.headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) this.observer.observe(el);
    });
  }

  scrollToHeading = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      this.setState({ activeHeadingId: id });
    }
  };

  scrollToDoctors = () => {
    if (this.doctorsRef.current) {
      this.doctorsRef.current.scrollIntoView({
        behavior: "smooth",
        block: "start",
      });
    }
  };

  render() {
    const {
      arrDoctorId,
      dataDetailClinic,
      headings,
      activeHeadingId,
      loading,
    } = this.state;
    const { language } = this.props;
    const isVi = language !== LANGUAGE.EN;

    const hospitalName =
      dataDetailClinic?.name ||
      (isVi
        ? "Bệnh viện Đa khoa Quốc tế Life Care"
        : "Life Care International Hospital");
    const hospitalAddress =
      dataDetailClinic?.address ||
      (isVi
        ? "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
        : "Hoa Hai, Ngu Hanh Son, Da Nang City");
    const heroPhoto = dataDetailClinic?.image || heroExteriorImg;

    const mosaicPhotos = [
      {
        src: receptionLobbyImg,
        label: isVi
          ? "Sảnh tiếp đón & Check-in FastTrack"
          : "Reception Lobby & FastTrack Check-in",
        sub: isVi ? "Không gian đón tiếp thoáng sáng" : "Bright, welcoming lobby",
      },
      {
        src: modernTechImg,
        label: isVi ? "Chẩn đoán hình ảnh hiện đại" : "Advanced Imaging",
        sub: isVi ? "CT Scanner & MRI thế hệ mới" : "Next-gen CT & MRI",
      },
      {
        src: consultationImg,
        label: isVi ? "Phòng khám chuyên khoa riêng tư" : "Private Consultations",
        sub: isVi ? "Bác sĩ tư vấn 1-1 tận tâm" : "Dedicated 1-on-1 care",
      },
      {
        src: cardiologyImg,
        label: isVi ? "Trung tâm Tim mạch & Nội khoa" : "Cardiology & Internal",
        sub: isVi ? "Siêu âm Doppler màu chuẩn xác" : "Color Doppler diagnostics",
      },
      {
        src: pediatricsImg,
        label: isVi ? "Không gian Nhi khoa thân thiện" : "Child-Friendly Pediatrics",
        sub: isVi ? "Ấm áp, giảm căng thẳng cho bé" : "Warm, reassuring care",
      },
    ];

    const stats = [
      {
        value: "10",
        label: isVi ? "Khoa chuyên môn trọng điểm" : "Key Clinical Departments",
      },
      {
        value: `${arrDoctorId.length || 10}+`,
        label: isVi ? "Bác sĩ & Chuyên gia đầu ngành" : "Specialist Physicians",
      },
      {
        value: "100%",
        label: isVi
          ? "Đặt lịch 0đ · Hỗ trợ BHYT"
          : "Free Booking · Insurance",
      },
      {
        value: "24/7",
        label: isVi
          ? "Trực cấp cứu & Tư vấn trực tuyến"
          : "Emergency & Online Care",
      },
    ];

    return (
      <div className="detail-clinic-container">
        <HomeHeader isShowBanner={false} />

        {/* 1. FULL-BLEED ARCHITECTURAL MAGAZINE HERO */}
        <section className="hp-magazine-hero">
          <div className="hp-hero-media">
            <img src={heroPhoto} alt={hospitalName} />
            <div className="hp-hero-scrim" />
          </div>

          <div className="hp-container hp-hero-overlay">
            <div className="hp-hero-topbar">
              <nav className="hospital-breadcrumb" aria-label="Breadcrumb">
                <Link to="/home">
                  <Home size={13} />
                  <span>{isVi ? "Trang chủ" : "Home"}</span>
                </Link>
                <ChevronRight size={13} className="sep" />
                <span className="current">
                  {isVi ? "Giới thiệu bệnh viện" : "About Hospital"}
                </span>
              </nav>

              <Link to="/medical-facility" className="btn-hp-back">
                <ArrowLeft size={14} />
                <span>
                  {isVi ? "Khám chữa bệnh tại viện" : "Hospital Services"}
                </span>
              </Link>
            </div>

            <div className="hp-hero-headline">
              <span className="hp-script-tagline">
                {isVi
                  ? "Vì sức khỏe của bạn và gia đình"
                  : "For the health of you and your family"}
              </span>
              <h1>{hospitalName}</h1>
              <p>
                {isVi
                  ? "Hệ thống y tế chuẩn quốc tế tại Đà Nẵng — quy tụ đội ngũ chuyên gia đầu ngành, thiết bị chẩn đoán đồng bộ và quy trình chăm sóc tận tâm không chờ đợi."
                  : "An international-standard hospital in Da Nang — uniting leading specialists, modern diagnostics, and seamless patient-first care."}
              </p>
            </div>
          </div>
        </section>

        {/* 2. FLOATING OVERLAPPING HOSPITAL INFO CARD */}
        <div className="hp-container hp-floating-wrap">
          <div className="hp-floating-card">
            <div className="hp-floating-meta">
              <div className="meta-item">
                <MapPin size={17} />
                <div>
                  <span className="meta-label">
                    {isVi ? "Địa chỉ bệnh viện" : "Hospital Address"}
                  </span>
                  <strong>{hospitalAddress}</strong>
                </div>
              </div>

              <a href="tel:19002805" className="meta-item is-link">
                <Phone size={17} />
                <div>
                  <span className="meta-label">
                    {isVi ? "Hotline cấp cứu & đặt khám" : "24/7 Hotline"}
                  </span>
                  <strong>1900-2805</strong>
                </div>
              </a>

              <div className="meta-item">
                <Clock size={17} />
                <div>
                  <span className="meta-label">
                    {isVi ? "Giờ tiếp đón" : "Visiting Hours"}
                  </span>
                  <strong>
                    {isVi ? "07:00 – 20:00 (T2 – T7)" : "07:00 – 20:00 (Mon–Sat)"}
                  </strong>
                </div>
              </div>

              <div className="meta-item">
                <Star size={17} fill="#f59e0b" color="#f59e0b" />
                <div>
                  <span className="meta-label">
                    {isVi ? "Mức độ hài lòng" : "Patient Rating"}
                  </span>
                  <strong>4.9 / 5.0</strong>
                </div>
              </div>
            </div>

            <div className="hp-floating-actions">
              <button
                type="button"
                className="btn-hp-primary"
                onClick={this.scrollToDoctors}
              >
                <CalendarCheck size={15} />
                <span>{isVi ? "Đặt lịch khám" : "Book Appointment"}</span>
              </button>
              <Link to="/medical-facility?tab=floors" className="btn-hp-outline">
                <Building2 size={15} />
                <span>{isVi ? "Sơ đồ khoa phòng" : "Floor Map"}</span>
              </Link>
            </div>
          </div>
        </div>

        {/* 3. MAIN EDITORIAL BODY */}
        <main className="hp-container hp-main">
          {/* 4-Stat Sage Mist Impact Strip */}
          <section className="hp-stats-strip">
            {stats.map((st, idx) => (
              <div className="hp-stat-item" key={idx}>
                <div className="stat-value">{st.value}</div>
                <div className="stat-label">{st.label}</div>
              </div>
            ))}
          </section>

          {/* 5-Photo Real Facility Mosaic */}
          <section className="hp-mosaic-section">
            <div className="hp-section-head">
              <div>
                <span className="hp-section-eyebrow">
                  {isVi
                    ? "CƠ SỞ VẬT CHẤT & KHÔNG GIAN KHÁM"
                    : "FACILITIES & CARE ENVIRONMENT"}
                </span>
                <h2>
                  {isVi
                    ? "Không gian y tế hiện đại, khép kín tại Life Care"
                    : "Modern, Patient-Centered Clinical Spaces"}
                </h2>
              </div>
              <Link to="/medical-facility" className="hp-head-link">
                <span>
                  {isVi ? "Khám phá 10 chuyên khoa" : "Explore 10 Specialties"}
                </span>
                <ArrowRight size={15} />
              </Link>
            </div>

            <div className="hp-mosaic-grid">
              {mosaicPhotos.map((item, idx) => (
                <figure
                  key={idx}
                  className={`mosaic-tile ${idx === 0 ? "is-lead" : ""}`}
                >
                  <img src={item.src} alt={item.label} loading="lazy" />
                  <figcaption>
                    <strong>{item.label}</strong>
                    <span>{item.sub}</span>
                  </figcaption>
                </figure>
              ))}
            </div>
          </section>

          {/* Editorial Hospital Profile & Sticky TOC */}
          {loading ? (
            <div className="hp-state-card">
              <Loader2 size={28} className="hp-spin" />
              <p>
                {isVi
                  ? "Đang tải hồ sơ giới thiệu bệnh viện..."
                  : "Loading hospital overview..."}
              </p>
            </div>
          ) : (
            <>
              {dataDetailClinic &&
                !_.isEmpty(dataDetailClinic) &&
                dataDetailClinic.contentHTML && (
                  <section
                    className={`hp-editorial-layout ${
                      headings.length > 0 ? "has-toc" : ""
                    }`}
                  >
                    {headings.length > 0 && (
                      <aside className="hp-toc-sidebar">
                        <div className="hp-toc-card">
                          <span className="toc-title">
                            {isVi ? "Nội dung giới thiệu" : "On This Page"}
                          </span>
                          <nav className="toc-links" aria-label="Contents">
                            {headings.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                className={`toc-link ${
                                  activeHeadingId === h.id ? "active" : ""
                                }`}
                                onClick={() => this.scrollToHeading(h.id)}
                              >
                                {h.text}
                              </button>
                            ))}
                          </nav>
                        </div>

                        <div className="hp-side-promo">
                          <div className="promo-badge">
                            <ShieldCheck size={14} />
                            <span>
                              {isVi ? "Hỗ trợ người bệnh" : "Patient Care"}
                            </span>
                          </div>
                          <h4>
                            {isVi
                              ? "Khám tổng quát & tầm soát trong 1 buổi"
                              : "Single-visit health check-ups"}
                          </h4>
                          <p>
                            {isVi
                              ? "Xem bảng giá trọn gói minh bạch và so sánh nhanh 8 gói khám tại Life Care."
                              : "Compare 8 all-inclusive check-up packages with transparent pricing."}
                          </p>
                          <Link to="/general-exam" className="btn-promo-link">
                            <span>
                              {isVi ? "Xem gói khám tổng quát" : "View Packages"}
                            </span>
                            <ArrowRight size={14} />
                          </Link>
                        </div>
                      </aside>
                    )}

                    <article className="description-clinic">
                      <div
                        className="description-body"
                        dangerouslySetInnerHTML={{
                          __html: dataDetailClinic.contentHTML,
                        }}
                      />
                    </article>
                  </section>
                )}

              {/* Live Doctors & Booking Schedule Showcase */}
              {arrDoctorId && arrDoctorId.length > 0 && (
                <section className="hp-doctors-section" ref={this.doctorsRef}>
                  <div className="hp-section-head">
                    <div>
                      <span className="hp-section-script">
                        {isVi ? "Đội ngũ chuyên gia" : "Our specialists"}
                      </span>
                      <h2>
                        {isVi
                          ? "Bác sĩ đang trực khám tại Life Care"
                          : "Doctors Practicing at Life Care"}
                      </h2>
                    </div>

                    <div className="hp-head-right">
                      <span className="hp-count-pill">
                        <Users size={14} />
                        <span>
                          {isVi
                            ? `${arrDoctorId.length} bác sĩ`
                            : `${arrDoctorId.length} doctors`}
                        </span>
                      </span>
                      <Link to="/doctors" className="hp-head-link">
                        <span>{isVi ? "Tìm theo chuyên khoa" : "Filter all"}</span>
                        <ArrowRight size={15} />
                      </Link>
                    </div>
                  </div>

                  <div className="hp-doctor-list">
                    {arrDoctorId.map((item) => (
                      <article className="each-doctor" key={item}>
                        <div className="dt-content-left">
                          <div className="profile-doctor">
                            <ProfileDoctor
                              doctorId={item}
                              isShowDescriptionDoctor={true}
                              isShowLinkDetail={true}
                              isShowPrice={true}
                            />
                          </div>
                        </div>
                        <div className="dt-content-right">
                          <div className="doctor-schedule">
                            <DoctorSchedule doctorIdFromParent={item} />
                          </div>
                          <div className="doctor-extra-infor">
                            <DoctorExtraInfor doctorIdFromParent={item} />
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}
        </main>

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(HospitalPage);
