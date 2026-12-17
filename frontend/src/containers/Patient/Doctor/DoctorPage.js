import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import {
  ArrowRight,
  Award,
  Building2,
  Home,
  Loader2,
  Search,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import doctorsHeroPhoto from "../../../assets/images/banner/doctors-hero-real.jpg";
import { getTopDoctorServices } from "../../../services/doctorServices";
import { getAllSpecialty } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import "./DoctorPage.scss";

const getInitials = (firstName = "", lastName = "") => {
  const parts = `${firstName} ${lastName}`.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

class DoctorPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      doctors: [],
      specialties: [],
      selectedSpecialty: "ALL",
      recommendedSpecialtyIds: [],
      contextInfo: null,
      selectedPosition: "ALL",
      sortBy: "experience", // experience | priceAsc | priceDesc | name
      searchTerm: "",
      loading: true,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    this.syncFiltersFromQuery();
    this.fetchData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchData();
    }
    const prevSearch =
      prevProps.routerSearch ||
      (prevProps.location && prevProps.location.search) ||
      "";
    const curSearch =
      this.props.routerSearch ||
      (this.props.location && this.props.location.search) ||
      "";
    if (prevSearch !== curSearch) {
      if (!curSearch && this.skipNextEmptyQueryReset) {
        this.skipNextEmptyQueryReset = false;
        return;
      }
      this.syncFiltersFromQuery();
    }
  }

  syncFiltersFromQuery = () => {
    const rawSearch =
      this.props.routerSearch ||
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    const params = new URLSearchParams(rawSearch);
    const singleSpec = params.get("specialty");
    const multiSpec = params.get("specialties");
    const qParam = params.get("q") || "";
    const from = params.get("from") || "";
    const bmi = params.get("bmi") || "";
    const status = params.get("status") || "";
    const topic = params.get("topic") || "";

    if (singleSpec) {
      this.setState({
        selectedSpecialty: String(singleSpec),
        recommendedSpecialtyIds: [String(singleSpec)],
        contextInfo: from ? { from, bmi, status, topic } : null,
        searchTerm: qParam,
      });
      return;
    }

    if (multiSpec) {
      const ids = multiSpec
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      if (ids.length > 0) {
        this.setState({
          selectedSpecialty: "CONTEXT",
          recommendedSpecialtyIds: ids,
          contextInfo: { from: from || "recommendation", bmi, status, topic },
          searchTerm: qParam,
        });
        return;
      }
    }

    this.setState({
      selectedSpecialty: "ALL",
      recommendedSpecialtyIds: [],
      contextInfo: null,
      searchTerm: qParam,
    });
  };

  fetchData = async () => {
    try {
      this.setState({ loading: true });
      const isVi = this.props.language !== LANGUAGE.EN;
      const lang = isVi ? "vi" : "en";

      const [doctorRes, specialtyRes] = await Promise.all([
        getTopDoctorServices(100, lang).catch(() => ({ errCode: -1 })),
        getAllSpecialty({ lang }).catch(() => ({ errCode: -1 })),
      ]);

      let formattedDoctors = [];
      if (doctorRes && doctorRes.errCode === 0 && Array.isArray(doctorRes.data)) {
        formattedDoctors = doctorRes.data.map((doc) => {
          const fullName = `${doc.firstName || ""} ${doc.lastName || ""}`.trim();
          const positionLabel = doc.positionData
            ? isVi
              ? doc.positionData.valueVi
              : doc.positionData.valueEn
            : "";

          const specialtyObj = doc.Doctor_Infor?.doctorSpecialty;
          const specialtyId = doc.Doctor_Infor?.specialtyId || specialtyObj?.id || null;
          const specialtyName =
            specialtyObj?.specialtyData?.[0]?.name ||
            (isVi ? "Đa khoa" : "General Medicine");

          const priceVnd = doc.Doctor_Infor?.priceTypeData?.valueVi
            ? Number(doc.Doctor_Infor.priceTypeData.valueVi)
            : 200000;

          const rooms = Array.isArray(doc.Doctor_Infor?.rooms)
            ? doc.Doctor_Infor.rooms
            : [];

          let avatarUrl = null;
          if (
            doc.image &&
            (doc.image.startsWith("data:") || doc.image.startsWith("http"))
          ) {
            avatarUrl = doc.image;
          }

          return {
            id: doc.id,
            fullName,
            initials: getInitials(doc.firstName, doc.lastName),
            positionCode: doc.positionId || "",
            position: positionLabel,
            specialtyId,
            specialty: specialtyName,
            clinicName:
              doc.Doctor_Infor?.nameClinic ||
              (isVi
                ? "Bệnh viện Đa khoa Quốc tế Life Care"
                : "Life Care International General Hospital"),
            clinicAddress:
              doc.Doctor_Infor?.addressClinic ||
              (isVi
                ? "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
                : "Hoa Hai, Ngu Hanh Son, Da Nang City"),
            yearsOfExperience: Number(doc.Doctor_Infor?.yearsOfExperience) || 0,
            description:
              doc.Doctor_Infor?.description || doc.Doctor_Infor?.note || "",
            rooms,
            priceVnd,
            avatar: avatarUrl,
          };
        });
      }

      let specialtyList = [];
      if (
        specialtyRes &&
        specialtyRes.errCode === 0 &&
        Array.isArray(specialtyRes.data)
      ) {
        specialtyList = specialtyRes.data
          .map((s) => ({ id: s.id, name: s.name }))
          .filter((s) => s.name);
      }

      this.setState({
        doctors: formattedDoctors,
        specialties: specialtyList,
        loading: false,
      });
    } catch (e) {
      console.error("Error fetching doctor page data:", e);
      this.setState({ loading: false });
    }
  };

  formatPrice = (amount, isVi) => {
    if (!amount) return isVi ? "Liên hệ" : "Contact";
    if (!isVi) {
      return `${new Intl.NumberFormat("en-US").format(amount)} VND`;
    }
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(amount);
  };

  handleDoctorClick = (doc) => {
    this.props.navigate(`/detail-doctor/${doc.id}`);
  };

  handleResetFilters = () => {
    this.setState({
      searchTerm: "",
      selectedSpecialty: "ALL",
      recommendedSpecialtyIds: [],
      contextInfo: null,
      selectedPosition: "ALL",
      sortBy: "experience",
    });
    const curSearch =
      this.props.routerSearch ||
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    if (curSearch) {
      this.props.navigate("/doctors");
    }
  };

  handleSelectSpecialtyChip = (specValue) => {
    this.setState({
      selectedSpecialty: specValue,
      recommendedSpecialtyIds: [],
      contextInfo: null,
    });
    const curSearch =
      this.props.routerSearch ||
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    if (curSearch) {
      if (specValue !== "ALL") {
        this.skipNextEmptyQueryReset = true;
      }
      this.props.navigate("/doctors");
    }
  };

  getContextBannerCopy = (isVi) => {
    const { contextInfo, recommendedSpecialtyIds, specialties } = this.state;
    if (!contextInfo || recommendedSpecialtyIds.length === 0) return null;

    const matchedNames = specialties
      .filter((s) => recommendedSpecialtyIds.includes(String(s.id)))
      .map((s) => s.name);
    const specListText =
      matchedNames.length > 0
        ? matchedNames.join(isVi ? " và " : " & ")
        : isVi
        ? "các chuyên khoa phù hợp"
        : "recommended specialties";

    if (contextInfo.from === "handbook-screening") {
      return {
        title: isVi
          ? "Gợi ý bác sĩ từ mục Tầm Soát Sức Khỏe"
          : "Recommended Specialists from Health Screening",
        desc: isVi
          ? `Đang lọc sẵn bác sĩ thuộc ${specListText} — phù hợp để tư vấn căng thẳng, rối loạn giấc ngủ và sức khỏe tổng thể.`
          : `Showing ${specListText} specialists — ideal for stress, sleep concerns, and overall health consultations.`,
      };
    }

    if (contextInfo.from === "handbook-article") {
      return {
        title: isVi
          ? "Gợi ý bác sĩ theo bài viết bạn vừa đọc"
          : "Specialists Matching Your Article",
        desc: isVi
          ? `Đang hiển thị bác sĩ chuyên khoa ${specListText} liên quan trực tiếp đến nội dung cẩm nang sức khỏe.`
          : `Showing ${specListText} specialists directly related to the health article you were reading.`,
      };
    }

    if (contextInfo.from === "handbook-topic") {
      return {
        title: isVi
          ? "Gợi ý bác sĩ theo chủ đề bạn đang xem"
          : "Specialists Matching Your Reading Topic",
        desc: isVi
          ? `Đang hiển thị bác sĩ chuyên khoa ${specListText} tương ứng với chuyên mục cẩm nang bạn vừa chọn.`
          : `Showing ${specListText} specialists matching the handbook topic you were browsing.`,
      };
    }

    if (contextInfo.from === "bmi") {
      const bmiLabel = contextInfo.bmi ? `BMI ${contextInfo.bmi}` : "BMI";
      if (contextInfo.status === "underweight") {
        return {
          title: isVi
            ? `Gợi ý tư vấn theo chỉ số ${bmiLabel} (Thiếu cân)`
            : `Specialist Suggestions for ${bmiLabel} (Underweight)`,
          desc: isVi
            ? `Đang lọc sẵn bác sĩ ${specListText} giúp đánh giá hấp thu, dinh dưỡng và lên kế hoạch cải thiện cân nặng an toàn.`
            : `Showing ${specListText} specialists to evaluate nutrition, digestion, and build a safe weight-gain plan.`,
        };
      }
      return {
        title: isVi
          ? `Gợi ý tư vấn theo chỉ số ${bmiLabel}`
          : `Specialist Suggestions for ${bmiLabel}`,
        desc: isVi
          ? `Đang lọc sẵn bác sĩ ${specListText} giúp tư vấn kiểm soát cân nặng, chuyển hóa và tầm soát nguy cơ tim mạch.`
          : `Showing ${specListText} specialists for weight management, metabolic screening, and cardiovascular care.`,
      };
    }

    if (contextInfo.from === "nutrition") {
      return {
        title: isVi
          ? "Gợi ý bác sĩ cho Dinh dưỡng & Tiêu hóa"
          : "Specialists for Nutrition & Digestion",
        desc: isVi
          ? `Đang lọc sẵn bác sĩ thuộc ${specListText} để tư vấn chế độ ăn uống cân bằng, tiêu hóa và kiểm soát chuyển hóa.`
          : `Showing ${specListText} specialists for balanced nutrition, digestive health, and metabolic care.`,
      };
    }

    if (contextInfo.from === "sleep-exercise") {
      return {
        title: isVi
          ? "Gợi ý bác sĩ cho Vận động & Giấc ngủ"
          : "Specialists for Exercise & Sleep Health",
        desc: isVi
          ? `Đang hiển thị bác sĩ thuộc ${specListText} để tư vấn phục hồi cơ xương khớp và cải thiện chất lượng giấc ngủ.`
          : `Showing ${specListText} specialists for musculoskeletal care and better sleep quality.`,
      };
    }

    return {
      title: isVi
        ? "Gợi ý bác sĩ phù hợp với nhu cầu của bạn"
        : "Recommended Specialists for Your Needs",
      desc: isVi
        ? `Đang lọc sẵn các bác sĩ thuộc ${specListText}.`
        : `Filtered to ${specListText} specialists.`,
    };
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      doctors,
      specialties,
      selectedSpecialty,
      recommendedSpecialtyIds,
      selectedPosition,
      sortBy,
      searchTerm,
      loading,
    } = this.state;
    const contextBanner = this.getContextBannerCopy(isVi);

    // Danh sách học hàm có trong DB (dùng positionCode để giữ filter khi đổi VI/EN)
    const positionOptions = [];
    const seenPos = new Set();
    doctors.forEach((d) => {
      const code = d.positionCode || d.position;
      if (d.position && code && !seenPos.has(code)) {
        seenPos.add(code);
        positionOptions.push({ code, label: d.position });
      }
    });

    const term = searchTerm.toLowerCase().trim();
    const filteredDoctors = doctors
      .filter((doc) => {
        const matchSearch =
          !term ||
          doc.fullName.toLowerCase().includes(term) ||
          doc.position.toLowerCase().includes(term) ||
          doc.specialty.toLowerCase().includes(term) ||
          doc.description.toLowerCase().includes(term) ||
          doc.rooms.some((r) => r.code.toLowerCase().includes(term));

        const matchSpecialty =
          selectedSpecialty === "ALL" ||
          (selectedSpecialty === "CONTEXT"
            ? recommendedSpecialtyIds.includes(String(doc.specialtyId))
            : String(doc.specialtyId) === String(selectedSpecialty));

        const matchPosition =
          selectedPosition === "ALL" ||
          (doc.positionCode || doc.position) === selectedPosition;

        return matchSearch && matchSpecialty && matchPosition;
      })
      .sort((a, b) => {
        if (sortBy === "experience") {
          return b.yearsOfExperience - a.yearsOfExperience || a.id - b.id;
        }
        if (sortBy === "priceAsc") {
          return a.priceVnd - b.priceVnd || a.id - b.id;
        }
        if (sortBy === "priceDesc") {
          return b.priceVnd - a.priceVnd || a.id - b.id;
        }
        return a.fullName.localeCompare(b.fullName, isVi ? "vi" : "en");
      });

    const hasActiveFilter =
      Boolean(term) ||
      selectedSpecialty !== "ALL" ||
      selectedPosition !== "ALL";

    return (
      <div className="doctor-page-container">
        <HomeHeader isShowBanner={false} />

        {/* COMPACT FINDER MASTHEAD HERO (KIỂU A) — CHUẨN LIFE CARE AGENCY */}
        <section className="doctor-hero-banner">
          <div className="hero-inner">
            <div className="hero-copy-col">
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
                  {isVi ? "Đội ngũ bác sĩ" : "Our Doctors"}
                </span>
              </div>

              <h1 className="hero-title">
                {isVi ? (
                  <>
                    Đội Ngũ <span>Bác Sĩ Chuyên Khoa</span> Giàu Kinh Nghiệm
                  </>
                ) : (
                  <>
                    Experienced <span>Medical Specialists</span> You Can Trust
                  </>
                )}
              </h1>

              <p className="hero-desc">
                {isVi
                  ? "Tra cứu chuyên khoa, xem lịch trống thực tế và đặt khám trực tiếp với Giáo sư, Phó Giáo sư, Tiến sĩ và Bác sĩ tại Life Care Đà Nẵng."
                  : "Browse specialists, check real-time slot availability, and book directly with professors, PhDs, and board-certified doctors at Life Care Da Nang."}
              </p>

              {/* Thẻ KPI gọn 1 hàng trên nền masthead trắng */}
              <div className="doctor-hero-stats-bar">
                <div className="stat-box">
                  <span className="stat-icon">
                    <Users size={18} strokeWidth={1.9} />
                  </span>
                  <div className="stat-text">
                    <span className="num">{doctors.length}</span>
                    <span className="label">
                      {isVi ? "Bác sĩ đang trực khám" : "Active physicians"}
                    </span>
                  </div>
                </div>
                <div className="divider"></div>
                <div className="stat-box">
                  <span className="stat-icon">
                    <Stethoscope size={18} strokeWidth={1.9} />
                  </span>
                  <div className="stat-text">
                    <span className="num">{specialties.length}</span>
                    <span className="label">
                      {isVi ? "Chuyên khoa lâm sàng" : "Clinical specialties"}
                    </span>
                  </div>
                </div>
                <div className="divider"></div>
                <div className="stat-box">
                  <span className="stat-icon">
                    <ShieldCheck size={18} strokeWidth={1.9} />
                  </span>
                  <div className="stat-text">
                    <span className="num">100%</span>
                    <span className="label">
                      {isVi
                        ? "Đặt lịch trực tiếp • Xác nhận tức thì"
                        : "Direct online booking • Instant slots"}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <div className="hero-photo-col">
              <div className="hero-photo-frame">
                <img
                  src={doctorsHeroPhoto}
                  alt={
                    isVi
                      ? "Đội ngũ bác sĩ chuyên khoa Bệnh viện Life Care Đà Nẵng"
                      : "Life Care Da Nang medical specialist team"
                  }
                  className="doctor-hero-photo-img"
                />
                <div className="hero-photo-pill">
                  <span className="status-dot" aria-hidden="true" />
                  <span>
                    {isVi
                      ? `${doctors.length} bác sĩ • ${specialties.length} chuyên khoa • Xác nhận tức thì`
                      : `${doctors.length} doctors • ${specialties.length} specialties • Instant booking`}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <main className="doctor-main-wrapper">
          {/* BỘ LỌC & TÌM KIẾM */}
          <div className="doctor-filter-card">
            <div className="filter-top-row">
              <div className="search-input-wrap">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  className="search-input"
                  placeholder={
                    isVi
                      ? "Tìm bác sĩ theo họ tên, chuyên khoa, học hàm, mã phòng..."
                      : "Search by doctor name, specialty, title, or room code..."
                  }
                  value={searchTerm}
                  onChange={(e) =>
                    this.setState({ searchTerm: e.target.value })
                  }
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="clear-search-btn"
                    onClick={() => this.setState({ searchTerm: "" })}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <div className="filter-selects">
                <div className="select-box">
                  <Award size={15} />
                  <select
                    value={selectedPosition}
                    onChange={(e) =>
                      this.setState({ selectedPosition: e.target.value })
                    }
                    aria-label={isVi ? "Lọc theo học hàm" : "Filter by title"}
                  >
                    <option value="ALL">
                      {isVi ? "Tất cả học hàm" : "All titles"}
                    </option>
                    {positionOptions.map((pos) => (
                      <option key={pos.code} value={pos.code}>
                        {pos.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="select-box">
                  <SlidersHorizontal size={15} />
                  <select
                    value={sortBy}
                    onChange={(e) => this.setState({ sortBy: e.target.value })}
                    aria-label={isVi ? "Sắp xếp" : "Sort doctors"}
                  >
                    <option value="experience">
                      {isVi ? "Kinh nghiệm cao nhất" : "Most experienced"}
                    </option>
                    <option value="priceAsc">
                      {isVi ? "Giá khám: Thấp → Cao" : "Fee: Low to High"}
                    </option>
                    <option value="priceDesc">
                      {isVi ? "Giá khám: Cao → Thấp" : "Fee: High to Low"}
                    </option>
                    <option value="name">
                      {isVi ? "Tên bác sĩ: A → Z" : "Name: A → Z"}
                    </option>
                  </select>
                </div>
              </div>
            </div>

            {specialties.length > 0 && (
              <div className="specialty-chips-wrap">
                <button
                  type="button"
                  className={`chip-btn ${
                    selectedSpecialty === "ALL" ? "active" : ""
                  }`}
                  onClick={() => this.handleSelectSpecialtyChip("ALL")}
                >
                  {isVi ? "Tất cả chuyên khoa" : "All Specialties"}
                </button>
                {specialties.map((spec) => {
                  const isActiveSingle =
                    String(selectedSpecialty) === String(spec.id);
                  const isRecommended =
                    selectedSpecialty === "CONTEXT" &&
                    recommendedSpecialtyIds.includes(String(spec.id));
                  return (
                    <button
                      key={spec.id}
                      type="button"
                      className={`chip-btn ${
                        isActiveSingle
                          ? "active"
                          : isRecommended
                          ? "recommended"
                          : ""
                      }`}
                      onClick={() => this.handleSelectSpecialtyChip(spec.id)}
                    >
                      {spec.name}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* BANNER NGỮ CẢNH KHI ĐI TỪ SỐNG KHỎE / BMI / TẦM SOÁT */}
          {contextBanner && (
            <div className="context-recommendation-banner">
              <div className="ctx-left">
                <div className="ctx-icon">
                  <Sparkles size={18} />
                </div>
                <div className="ctx-text">
                  <strong>{contextBanner.title}</strong>
                  <p>{contextBanner.desc}</p>
                </div>
              </div>
              <button
                type="button"
                className="btn-show-all-ctx"
                onClick={this.handleResetFilters}
              >
                {isVi
                  ? `Xem tất cả ${doctors.length} bác sĩ`
                  : `View all ${doctors.length} doctors`}
              </button>
            </div>
          )}

          {/* TIÊU ĐỀ DANH SÁCH */}
          <div className="list-header-bar">
            <h2>
              {isVi ? "Danh Sách Bác Sĩ" : "Specialist Directory"}
            </h2>
            <div className="header-right">
              <span className="count-pill">
                {isVi
                  ? `${filteredDoctors.length} bác sĩ`
                  : `${filteredDoctors.length} ${
                      filteredDoctors.length === 1 ? "doctor" : "doctors"
                    }`}
              </span>
              {hasActiveFilter && (
                <button
                  type="button"
                  className="btn-clear-all"
                  onClick={this.handleResetFilters}
                >
                  {isVi ? "Xóa bộ lọc" : "Clear filters"}
                </button>
              )}
            </div>
          </div>

          {/* DANH SÁCH THẺ BÁC SĨ */}
          {loading ? (
            <div className="doctor-loading-box">
              <Loader2 size={28} className="doc-spin mb-2" />
              <p>
                {isVi
                  ? "Đang tải danh sách bác sĩ..."
                  : "Loading specialists..."}
              </p>
            </div>
          ) : filteredDoctors.length > 0 ? (
            <div className="doctors-grid">
              {filteredDoctors.map((doc) => {
                return (
                  <article
                    key={doc.id}
                    className="doctor-card"
                    onClick={() => this.handleDoctorClick(doc)}
                  >
                    {/* Header: Avatar + Học hàm + Họ tên + Chuyên khoa */}
                    <div className="card-top">
                      <div className="avatar-box">
                        {doc.avatar ? (
                          <img src={doc.avatar} alt={doc.fullName} />
                        ) : (
                          <div className="avatar-initials">
                            {doc.initials}
                          </div>
                        )}
                        <span
                          className="online-dot"
                          title={
                            isVi ? "Đang nhận lịch khám" : "Accepting bookings"
                          }
                        ></span>
                      </div>

                      <div className="identity-col">
                        {doc.position && (
                          <span className="position-badge">
                            {doc.position}
                          </span>
                        )}
                        <h3 className="doctor-name">{doc.fullName}</h3>
                        <span className="specialty-tag">{doc.specialty}</span>
                      </div>
                    </div>

                    {/* Mô tả chuyên môn từ DB */}
                    {doc.description && (
                      <p className="doctor-bio">{doc.description}</p>
                    )}

                    {/* Thông tin cốt lõi thực tế từ DB (bỏ lặp địa chỉ & số phòng) */}
                    <div className="doctor-meta-list">
                      {doc.yearsOfExperience > 0 && (
                        <div className="meta-row">
                          <Award size={14} />
                          <span>
                            {isVi
                              ? `${doc.yearsOfExperience}+ năm kinh nghiệm lâm sàng`
                              : `${doc.yearsOfExperience}+ years experience`}
                          </span>
                        </div>
                      )}
                      <div className="meta-row">
                        <Building2 size={14} />
                        <span>{doc.clinicName}</span>
                      </div>
                    </div>

                    {/* Footer: Giá thật từ DB + Nút pill Đặt khám */}
                    <div className="card-footer-row">
                      <div className="price-col">
                        <span className="price-label">
                          {isVi ? "Giá khám" : "Consultation fee"}
                        </span>
                        <span className="price-val">
                          {this.formatPrice(doc.priceVnd, isVi)}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-book-doctor"
                        onClick={(e) => {
                          e.stopPropagation();
                          this.handleDoctorClick(doc);
                        }}
                      >
                        <span>{isVi ? "Đặt khám" : "Book"}</span>
                        <ArrowRight size={14} />
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="doctor-empty-box">
              <Users size={40} />
              <h3>
                {isVi
                  ? "Không tìm thấy bác sĩ phù hợp"
                  : "No matching specialists found"}
              </h3>
              <p>
                {isVi
                  ? "Hãy thử thay đổi từ khóa tìm kiếm hoặc chọn lại chuyên khoa khác."
                  : "Try adjusting your search keywords or selecting another specialty."}
              </p>
              <button
                type="button"
                className="btn-reset-empty"
                onClick={this.handleResetFilters}
              >
                {isVi ? "Hiển thị tất cả bác sĩ" : "Show All Specialists"}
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
  language: state.app.language,
  routerSearch: state.router?.location?.search || "",
});

const mapDispatchToProps = (dispatch) => ({
  navigate: (path) => dispatch(push(path)),
});

export default connect(mapStateToProps, mapDispatchToProps)(DoctorPage);
