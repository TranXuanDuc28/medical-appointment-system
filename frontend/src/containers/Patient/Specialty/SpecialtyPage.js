import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardList,
  Home,
  Loader2,
  MessageCircle,
  Search,
  Stethoscope,
  UserRound,
  Users,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import {
  getAllSpecialty,
  getHospitalPortal,
} from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import { getSpecialty3DIcon } from "../../../utils/specialtyIcons";
import "./SpecialtyPage.scss";

const QUICK_SYMPTOM_CHIPS = [
  { labelVi: "Tim mạch / Huyết áp", labelEn: "Heart / Blood pressure", qVi: "tim", qEn: "cardio" },
  { labelVi: "Cột sống / Xương khớp", labelEn: "Spine / Joints", qVi: "xương khớp", qEn: "spine" },
  { labelVi: "Đau đầu / Giấc ngủ", labelEn: "Headache / Sleep", qVi: "thần kinh", qEn: "neuro" },
  { labelVi: "Dạ dày / Tiêu hóa", labelEn: "Stomach / GI", qVi: "tiêu hóa", qEn: "gastro" },
  { labelVi: "Trẻ em / Nhi khoa", labelEn: "Children / Pediatrics", qVi: "nhi", qEn: "pediatric" },
];

class SpecialtyPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      specialties: [],
      searchTerm: "",
      loading: true,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    const q = this.getQueryKeyword();
    if (q) this.setState({ searchTerm: q });
    this.fetchSpecialties();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchSpecialties();
    }
    const prevSearch = prevProps.routerSearch || "";
    const curSearch = this.props.routerSearch || "";
    if (prevSearch !== curSearch) {
      this.setState({ searchTerm: this.getQueryKeyword() });
    }
  }

  getQueryKeyword = () => {
    const raw = this.props.routerSearch || window.location.search || "";
    return (new URLSearchParams(raw).get("q") || "").trim();
  };

  fetchSpecialties = async () => {
    try {
      this.setState({ loading: true });
      const isVi = this.props.language !== LANGUAGE.EN;
      const lang = isVi ? "vi" : "en";

      // Ưu tiên lấy dữ liệu đầy đủ từ portal (có phòng khám, số tầng, bác sĩ phụ trách)
      const portalRes = await getHospitalPortal(lang).catch(() => null);
      if (
        portalRes &&
        portalRes.errCode === 0 &&
        portalRes.data &&
        Array.isArray(portalRes.data.departments) &&
        portalRes.data.departments.length > 0
      ) {
        this.setState({
          specialties: portalRes.data.departments,
          loading: false,
        });
        return;
      }

      // Fallback sang API danh sách chuyên khoa chuẩn
      const res = await getAllSpecialty({ lang }).catch(() => null);
      if (res && res.errCode === 0 && Array.isArray(res.data)) {
        const list = res.data.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description || "",
          rooms: [],
          headDoctor: null,
          doctorCount: 0,
        }));
        this.setState({ specialties: list, loading: false });
        return;
      }

      this.setState({ specialties: [], loading: false });
    } catch (e) {
      console.error("Error fetching specialties:", e);
      this.setState({ loading: false });
    }
  };

  handleSpecialtyClick = (specialty) => {
    this.props.navigate(`/detail-specialty/${specialty.id}`);
  };

  formatRoomBadge = (rooms, isVi) => {
    if (!Array.isArray(rooms) || rooms.length === 0) return "";
    const first = rooms[0];
    if (!first.code) return "";
    const fl = first.floor
      ? isVi
        ? ` (Tầng ${first.floor})`
        : ` (Floor ${first.floor})`
      : "";
    return `${first.code}${fl}`;
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { specialties, searchTerm, loading } = this.state;

    const term = searchTerm.toLowerCase().trim();
    const filteredSpecialties = specialties.filter((item) => {
      if (!term) return true;
      const roomCodes = Array.isArray(item.rooms)
        ? item.rooms.map((r) => r.code).join(" ")
        : "";
      const hay = `${item.name || ""} ${item.description || ""} ${
        item.headDoctor || ""
      } ${roomCodes}`.toLowerCase();
      return hay.includes(term);
    });

    const totalDoctors = specialties.reduce(
      (sum, s) => sum + (Number(s.doctorCount) || 0),
      0
    );

    return (
      <div className="specialty-page-container">
        <HomeHeader isShowBanner={false} />

        {/* HERO BANNER ĐỒNG BỘ LIFE CARE */}
        <section className="specialty-hero-banner">
          <div className="hero-inner">
            <div className="hero-breadcrumb">
              <button
                type="button"
                onClick={() => this.props.navigate("/home")}
              >
                <Home size={14} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <span className="sep">/</span>
              <span className="current">
                {isVi ? "Khám Chuyên khoa" : "Clinical Specialties"}
              </span>
            </div>

            <div className="hero-badge">
              <Stethoscope size={15} />
              <span>
                {isVi
                  ? "CHUYÊN KHOA LÂM SÀNG • BỆNH VIỆN ĐA KHOA QUỐC TẾ LIFE CARE"
                  : "CLINICAL DEPARTMENTS • LIFE CARE INTERNATIONAL GENERAL HOSPITAL"}
              </span>
            </div>

            <h1 className="hero-title">
              {isVi ? (
                <>
                  Khám <span>Chuyên Khoa</span> Chuẩn Y Khoa
                </>
              ) : (
                <>
                  Explore Our <span>Clinical Specialties</span>
                </>
              )}
            </h1>

            <p className="hero-desc">
              {isVi
                ? "Tìm đúng chuyên khoa theo tình trạng sức khỏe của bạn — xem bác sĩ phụ trách, vị trí phòng khám và đặt lịch khám trực tiếp không cần xếp hàng."
                : "Find the right specialty for your symptoms — view lead physicians, clinic room locations, and book directly online."}
            </p>

            <div className="hero-stats">
              <span className="stat-pill">
                <Stethoscope size={15} />
                {isVi
                  ? `${specialties.length} chuyên khoa đang hoạt động`
                  : `${specialties.length} active specialties`}
              </span>
              {totalDoctors > 0 && (
                <span className="stat-pill">
                  <Users size={15} />
                  {isVi
                    ? `${totalDoctors} bác sĩ chuyên khoa trực khám`
                    : `${totalDoctors} specialists on duty`}
                </span>
              )}
              <span className="stat-pill">
                <CheckCircle2 size={15} />
                {isVi
                  ? "Hỗ trợ BHYT & Đặt lịch 0đ phí"
                  : "Insurance accepted • Free booking"}
              </span>
            </div>
          </div>
        </section>

        <main className="specialty-main-wrapper">
          {/* THANH TÌM KIẾM & GỢI Ý TRIỆU CHỨNG */}
          <div className="specialty-search-card">
            <div className="search-input-wrap">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder={
                  isVi
                    ? "Tìm theo tên chuyên khoa, triệu chứng, bác sĩ hoặc mã phòng (VD: tim mạch, huyết áp, P101)..."
                    : "Search by specialty, symptoms, doctor, or room code (e.g. cardiology, spine, P101)..."
                }
                value={searchTerm}
                onChange={(e) => this.setState({ searchTerm: e.target.value })}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => this.setState({ searchTerm: "" })}
                  aria-label={isVi ? "Xóa tìm kiếm" : "Clear search"}
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="symptom-chips-row">
              <span className="chips-lbl">
                {isVi ? "Gợi ý nhanh:" : "Quick search:"}
              </span>
              {QUICK_SYMPTOM_CHIPS.map((chip, idx) => {
                const targetQ = isVi ? chip.qVi : chip.qEn;
                const isActive =
                  term === targetQ.toLowerCase();
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`symptom-chip ${isActive ? "is-active" : ""}`}
                    onClick={() =>
                      this.setState({ searchTerm: isActive ? "" : targetQ })
                    }
                  >
                    {isVi ? chip.labelVi : chip.labelEn}
                  </button>
                );
              })}
            </div>
          </div>

          {/* HEADER DANH SÁCH */}
          <div className="list-header-bar">
            <h2>
              {isVi ? "Danh Sách Chuyên Khoa" : "All Clinical Specialties"}
            </h2>
            <div className="header-right">
              <span className="count-pill">
                {isVi
                  ? `${filteredSpecialties.length} chuyên khoa`
                  : `${filteredSpecialties.length} ${
                      filteredSpecialties.length === 1
                        ? "specialty"
                        : "specialties"
                    }`}
              </span>
              {term && (
                <button
                  type="button"
                  className="btn-clear-all"
                  onClick={() => this.setState({ searchTerm: "" })}
                >
                  {isVi ? "Xem tất cả" : "Show all"}
                </button>
              )}
            </div>
          </div>

          {/* LƯỚI CHUYÊN KHOA */}
          {loading ? (
            <div className="specialty-loading-box">
              <Loader2 size={28} className="sp-spin mb-2" />
              <p>
                {isVi
                  ? "Đang tải danh sách chuyên khoa..."
                  : "Loading specialties..."}
              </p>
            </div>
          ) : filteredSpecialties.length > 0 ? (
            <div className="specialties-grid">
              {filteredSpecialties.map((specialty) => {
                const iconSrc = getSpecialty3DIcon(specialty.name);
                const roomBadge = this.formatRoomBadge(specialty.rooms, isVi);
                const desc =
                  specialty.description ||
                  (isVi
                    ? "Thăm khám, chẩn đoán và điều trị chuyên sâu cùng đội ngũ bác sĩ giàu kinh nghiệm tại Life Care."
                    : "Specialized diagnosis and treatment with experienced Life Care physicians.");

                return (
                  <article
                    key={specialty.id}
                    className="specialty-card"
                    onClick={() => this.handleSpecialtyClick(specialty)}
                  >
                    <div className="card-top-row">
                      <div className="sp-icon-badge">
                        <img
                          src={iconSrc}
                          alt={specialty.name}
                          className="sp-3d-icon-img"
                        />
                      </div>
                      {roomBadge && (
                        <span className="room-pill">
                          <Building2 size={12} />
                          <span>{roomBadge}</span>
                        </span>
                      )}
                    </div>

                    <h3 className="specialty-name">{specialty.name}</h3>

                    {specialty.headDoctor && (
                      <div className="head-doctor-row">
                        <UserRound size={14} />
                        <span>
                          {isVi ? "Phụ trách: " : "Lead: "}
                          <strong>{specialty.headDoctor}</strong>
                        </span>
                      </div>
                    )}

                    <p className="specialty-desc">{desc}</p>

                    <div className="card-footer-row">
                      <span className="doc-count-meta">
                        <Users size={14} />
                        <span>
                          {specialty.doctorCount > 0
                            ? isVi
                              ? `${specialty.doctorCount} bác sĩ trực khám`
                              : `${specialty.doctorCount} ${
                                  specialty.doctorCount === 1
                                    ? "specialist"
                                    : "specialists"
                                }`
                            : isVi
                            ? "Đặt lịch trực tuyến"
                            : "Online booking"}
                        </span>
                      </span>

                      <span className="explore-link">
                        <span>{isVi ? "Xem lịch khám" : "View schedule"}</span>
                        <ArrowRight size={14} />
                      </span>
                    </div>
                  </article>
                );
              })}

              {/* Thẻ trợ giúp định hướng chuyên khoa — lấp cân đối 2 ô trống hàng cuối */}
              {!term && filteredSpecialties.length % 4 === 2 && (
                <div className="specialty-help-card">
                  <div className="help-top">
                    <div className="help-icon-box">
                      <ClipboardList size={22} />
                    </div>
                    <span className="help-eyebrow">
                      {isVi ? "HỖ TRỢ CHỌN KHOA" : "CARE GUIDANCE"}
                    </span>
                  </div>
                  <h3>
                    {isVi
                      ? "Chưa rõ triệu chứng của bạn thuộc chuyên khoa nào?"
                      : "Not sure which specialty matches your symptoms?"}
                  </h3>
                  <p>
                    {isVi
                      ? "Thực hiện nhanh bài đánh giá sức khỏe miễn phí trong 2 phút để nhận gợi ý chuyên khoa phù hợp, hoặc nhắn trực tiếp với bác sĩ Nội tổng quát Life Care."
                      : "Take a quick 2-minute free health assessment for a tailored specialty suggestion, or message a Life Care General Medicine physician directly."}
                  </p>
                  <div className="help-actions">
                    <button
                      type="button"
                      className="btn-help-primary"
                      onClick={() => this.props.navigate("/health-test")}
                    >
                      <ClipboardList size={15} />
                      <span>
                        {isVi ? "Làm bài test sức khỏe" : "Take Health Test"}
                      </span>
                      <ArrowRight size={14} />
                    </button>
                    <button
                      type="button"
                      className="btn-help-secondary"
                      onClick={() =>
                        this.props.navigate("/chat-patient?doctorId=1")
                      }
                    >
                      <MessageCircle size={15} />
                      <span>
                        {isVi
                          ? "Chat bác sĩ Nội tổng quát"
                          : "Chat with General Doctor"}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="no-specialty-found">
              <Search size={36} />
              <h3>
                {isVi
                  ? "Không tìm thấy chuyên khoa phù hợp"
                  : "No matching specialties found"}
              </h3>
              <p>
                {isVi
                  ? `Không có chuyên khoa nào khớp với từ khóa "${searchTerm}". Hãy thử từ khóa khác hoặc xem toàn bộ chuyên khoa.`
                  : `No specialty matched "${searchTerm}". Try another keyword or view all departments.`}
              </p>
              <button
                type="button"
                className="btn-reset-empty"
                onClick={() => this.setState({ searchTerm: "" })}
              >
                {isVi ? "Hiển thị tất cả chuyên khoa" : "Show All Specialties"}
              </button>
            </div>
          )}
        </main>

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedIn: state.user.isLoggedIn,
  language: state.app.language,
  routerSearch: state.router?.location?.search || "",
});

const mapDispatchToProps = (dispatch) => ({
  navigate: (path) => dispatch(push(path)),
});

export default connect(mapStateToProps, mapDispatchToProps)(SpecialtyPage);
