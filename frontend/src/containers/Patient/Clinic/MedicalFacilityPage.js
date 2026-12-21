import React, { Component } from "react";
import { connect } from "react-redux";
import { Link, withRouter } from "react-router-dom";
import { Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import {
  Activity,
  Ambulance,
  ArrowUpRight,
  Baby,
  BedDouble,
  Building2,
  CalendarCheck,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronRight,
  Cpu,
  CreditCard,
  FileText,
  FlaskConical,
  Home,
  IdCard,
  Info,
  ListChecks,
  Loader2,
  Map as MapIcon,
  MapPin,
  Pill,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import hospitalHeroBg from "../../../assets/images/banner/hospital-hero-consultation.jpg";
import { getHospitalPortal } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import {
  getDepartmentPhoto,
  getSpecialty3DIcon,
} from "../../../utils/specialtyIcons";
import "./MedicalFacilityPage.scss";

// Ánh xạ mã icon lưu trong DB sang component icon từ lucide-react
const DB_ICON_MAP = {
  "fa-id-card-o": IdCard,
  "id-card": IdCard,
  "fa-user-md": Stethoscope,
  "fa-stethoscope": Stethoscope,
  stethoscope: Stethoscope,
  "fa-flask": FlaskConical,
  flask: FlaskConical,
  "fa-file-text-o": FileText,
  "file-text": FileText,
  "fa-medkit": Pill,
  pill: Pill,
  "fa-shield": ShieldCheck,
  "shield-check": ShieldCheck,
  "fa-credit-card": CreditCard,
  "credit-card": CreditCard,
  "fa-ambulance": Ambulance,
  ambulance: Ambulance,
  "fa-microchip": Cpu,
  cpu: Cpu,
  "fa-child": Baby,
  "fa-baby": Baby,
  baby: Baby,
  "fa-heartbeat": Activity,
  "fa-procedures": Activity,
  activity: Activity,
  "fa-bed": BedDouble,
  bed: BedDouble,
  "fa-map-marker": MapPin,
  "map-pin": MapPin,
  "fa-building-o": Building2,
  building: Building2,
};

const renderDbIcon = (iconKey, props = {}, Fallback = ShieldCheck) => {
  const IconComp = (iconKey && DB_ICON_MAP[iconKey]) || Fallback;
  return <IconComp {...props} />;
};

class MedicalFacilityPage extends Component {
  constructor(props) {
    super(props);
    this.tabsRef = React.createRef();
    this.shouldScrollToTabs = false;
    this.state = {
      activeTab: "DEPARTMENTS", // DEPARTMENTS | PACKAGES | PROCESS | INSURANCE | FLOORS
      loading: true,
      loadError: false,
      searchTerm: "",

      // Toàn bộ dữ liệu lấy từ DB qua GET /api/hospital/portal
      hospital: null,
      stats: {
        departmentsCount: 0,
        doctorsCount: 0,
        roomsCount: 0,
        packagesCount: 0,
      },
      departments: [],
      packages: [],
      processSteps: [],
      insurancePolicies: [],
      pricingItems: [],
      floors: [],
      directions: null,
      timeSlots: [],

      // Modal đăng ký tiếp đón nhanh (FastTrack)
      isOpenBookingModal: false,
      selectedDepartmentId: null,
      selectedPackageId: null,
      patientName: "",
      patientPhone: "",
      patientGender: "M",
      patientBirthYear: "1992",
      patientAddress: "",
      patientInsuranceCode: "",
      examType: "SERVICE",
      bookingDate: this.getDefaultDate(),
      bookingSlot: "",
      symptoms: "",

      bookingSuccess: false,
      receiptData: null,
      isSubmitting: false,
    };
  }

  scrollToTabsBar = () => {
    if (!this.tabsRef || !this.tabsRef.current) return;
    const rect = this.tabsRef.current.getBoundingClientRect();
    const top = Math.max(0, window.pageYOffset + rect.top - 78);
    window.scrollTo({ top, behavior: "smooth" });
  };

  syncTabFromQuery = () => {
    const rawSearch =
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    const params = new URLSearchParams(rawSearch);
    const tabParam = (params.get("tab") || "").trim().toUpperCase();
    const qParam = (params.get("q") || "").trim();
    const VALID_TABS = [
      "DEPARTMENTS",
      "PACKAGES",
      "PROCESS",
      "INSURANCE",
      "FLOORS",
    ];
    const hasValidTab = VALID_TABS.includes(tabParam);
    const nextState = {};
    if (hasValidTab && this.state.activeTab !== tabParam) {
      nextState.activeTab = tabParam;
    }
    if (qParam && this.state.searchTerm !== qParam) {
      nextState.searchTerm = qParam;
    }
    if (hasValidTab) {
      this.shouldScrollToTabs = true;
    }
    if (Object.keys(nextState).length > 0) {
      this.setState(nextState, () => {
        if (hasValidTab && !this.state.loading) {
          this.shouldScrollToTabs = false;
          this.scrollToTabsBar();
        }
      });
    } else if (hasValidTab && !this.state.loading) {
      this.shouldScrollToTabs = false;
      this.scrollToTabsBar();
    }
  };

  componentDidMount() {
    const rawSearch =
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    const hasTabQuery = Boolean(new URLSearchParams(rawSearch).get("tab"));
    if (!hasTabQuery) {
      window.scrollTo(0, 0);
    }
    this.syncTabFromQuery();
    this.fetchHospitalPortal();
    if (this.props.patientInfo) {
      this.setState({
        patientName:
          `${this.props.patientInfo.firstName || ""} ${
            this.props.patientInfo.lastName || ""
          }`.trim() ||
          this.props.patientInfo.name ||
          "",
        patientPhone: this.props.patientInfo.phoneNumber || "",
        patientAddress: this.props.patientInfo.address || "",
      });
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchHospitalPortal();
    }
    const prevSearch = prevProps.location ? prevProps.location.search : "";
    const curSearch = this.props.location ? this.props.location.search : "";
    if (prevSearch !== curSearch) {
      this.syncTabFromQuery();
    }
  }

  componentWillUnmount() {
    if (this.scrollTimer) {
      clearTimeout(this.scrollTimer);
      this.scrollTimer = null;
    }
  }

  getDefaultDate = () => {
    const today = new Date();
    const yyyy = today.getFullYear();
    const mm = String(today.getMonth() + 1).padStart(2, "0");
    const dd = String(today.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  };

  fetchHospitalPortal = async () => {
    try {
      this.setState({ loading: true, loadError: false });
      const lang = this.props.language === LANGUAGE.EN ? "en" : "vi";
      const res = await getHospitalPortal(lang);
      if (res && res.errCode === 0 && res.data) {
        const d = res.data;
        const slots = Array.isArray(d.timeSlots) ? d.timeSlots : [];
        this.setState(
          (prev) => ({
            hospital: d.hospital || null,
            stats: d.stats || prev.stats,
            departments: Array.isArray(d.departments) ? d.departments : [],
            packages: Array.isArray(d.packages) ? d.packages : [],
            processSteps: Array.isArray(d.processSteps) ? d.processSteps : [],
            insurancePolicies: Array.isArray(d.insurancePolicies)
              ? d.insurancePolicies
              : [],
            pricingItems: Array.isArray(d.pricingItems) ? d.pricingItems : [],
            floors: Array.isArray(d.floors) ? d.floors : [],
            directions: d.directions || null,
            timeSlots: slots,
            bookingSlot:
              prev.bookingSlot && slots.some((s) => s.key === prev.bookingSlot)
                ? prev.bookingSlot
                : slots[0]
                ? slots[0].key
                : "",
            loading: false,
          }),
          () => {
            if (this.shouldScrollToTabs) {
              this.shouldScrollToTabs = false;
              if (this.scrollTimer) clearTimeout(this.scrollTimer);
              this.scrollTimer = setTimeout(() => {
                this.scrollTimer = null;
                this.scrollToTabsBar();
              }, 60);
            }
          }
        );
      } else {
        this.setState({ loading: false, loadError: true });
      }
    } catch (e) {
      console.error("Error loading hospital portal:", e);
      this.setState({ loading: false, loadError: true });
    }
  };

  formatDeptRooms = (rooms, isVi) => {
    if (!Array.isArray(rooms) || !rooms.length) {
      return isVi ? "Khu Khám Bệnh Ngoại Trú" : "Outpatient Clinic Area";
    }
    return rooms
      .map((r) => {
        const floorText = r.floor
          ? isVi
            ? ` (Tầng ${r.floor})`
            : ` (Floor ${r.floor})`
          : "";
        return `${r.code}${floorText}`;
      })
      .join(", ");
  };

  handleOpenBooking = (item, type = "DEPARTMENT") => {
    if (!item) return;
    if (type === "DEPARTMENT") {
      this.setState({
        selectedDepartmentId: item.id,
        selectedPackageId: null,
        isOpenBookingModal: true,
        bookingSuccess: false,
      });
    } else {
      this.setState({
        selectedPackageId: item.id,
        selectedDepartmentId: null,
        isOpenBookingModal: true,
        bookingSuccess: false,
      });
    }
  };

  handleGoToSpecialtyBooking = (specialtyId) => {
    if (this.props.history && specialtyId) {
      this.props.history.push(`/detail-specialty/${specialtyId}`);
    }
  };

  handleCloseBooking = () => {
    this.setState({
      isOpenBookingModal: false,
      bookingSuccess: false,
    });
  };

  handleInputChange = (field, value) => {
    this.setState({ [field]: value });
  };

  handleFormSubmit = (e) => {
    e.preventDefault();
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      patientName,
      patientPhone,
      bookingDate,
      bookingSlot,
      selectedDepartmentId,
      selectedPackageId,
      departments,
      packages,
      timeSlots,
      examType,
    } = this.state;

    if (!patientName.trim()) {
      toast.warning(
        isVi
          ? "Vui lòng nhập họ và tên người khám!"
          : "Please enter the patient's full name!"
      );
      return;
    }
    if (!patientPhone.trim() || patientPhone.trim().length < 9) {
      toast.warning(
        isVi
          ? "Vui lòng nhập số điện thoại hợp lệ!"
          : "Please enter a valid phone number!"
      );
      return;
    }

    const selectedDept = departments.find((d) => d.id === selectedDepartmentId);
    const selectedPkg = packages.find((p) => p.id === selectedPackageId);
    const slotObj =
      timeSlots.find((s) => s.key === bookingSlot) || timeSlots[0] || null;

    this.setState({ isSubmitting: true });

    setTimeout(() => {
      const orderNumber = Math.floor(100 + Math.random() * 900);
      const bookingCode = "BV-" + orderNumber;

      const receipt = {
        bookingCode,
        orderNumber,
        selectedDepartmentId,
        selectedPackageId,
        fallbackName: selectedDept
          ? selectedDept.name
          : selectedPkg
          ? selectedPkg.name
          : "",
        examType,
        patientName,
        patientPhone,
        bookingDate,
        slotLabel: slotObj ? slotObj.label : "",
        patientInsuranceCode: this.state.patientInsuranceCode,
      };

      this.setState({
        isSubmitting: false,
        bookingSuccess: true,
        receiptData: receipt,
      });

      const currentIsVi = this.props.language !== LANGUAGE.EN;
      toast.success(
        currentIsVi
          ? "Đăng ký khám tại bệnh viện thành công! Vui lòng lưu lại Phiếu Khám Tiếp Đón."
          : "Hospital registration successful! Please save your FastTrack Reception Pass."
      );
    }, 500);
  };

  formatCurrency = (num, isVi) => {
    if (!num) return isVi ? "0 đ" : "0 VND";
    if (!isVi) {
      return `${new Intl.NumberFormat("en-US").format(num)} VND`;
    }
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(num);
  };

  renderHeroTitle = (rawTitle, isVi) => {
    const title =
      rawTitle ||
      (isVi
        ? "Trung tâm khám chữa bệnh kỹ thuật cao chuẩn quốc tế"
        : "International-Standard High-Tech Medical Center");
    const highlights = isVi
      ? ["chuẩn quốc tế", "kỹ thuật cao"]
      : ["international standard", "international-standard"];
    const lower = title.toLowerCase();
    for (const phrase of highlights) {
      const idx = lower.indexOf(phrase);
      if (idx !== -1) {
        const before = title.slice(0, idx);
        const match = title.slice(idx, idx + phrase.length);
        const after = title.slice(idx + phrase.length);
        return (
          <>
            {before}
            <span>{match}</span>
            {after}
          </>
        );
      }
    }
    return title;
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      activeTab,
      loading,
      loadError,
      searchTerm,
      hospital,
      stats,
      departments,
      packages,
      processSteps,
      insurancePolicies,
      pricingItems,
      floors,
      directions,
      timeSlots,
      isOpenBookingModal,
      selectedDepartmentId,
      selectedPackageId,
      patientName,
      patientPhone,
      patientGender,
      patientBirthYear,
      patientAddress,
      patientInsuranceCode,
      examType,
      bookingDate,
      bookingSlot,
      symptoms,
      bookingSuccess,
      receiptData,
      isSubmitting,
    } = this.state;

    const filteredDepartments = departments.filter((d) => {
      if (!searchTerm.trim()) return true;
      const term = searchTerm.toLowerCase();
      const roomStr = this.formatDeptRooms(d.rooms, isVi).toLowerCase();
      return (
        (d.name || "").toLowerCase().includes(term) ||
        (d.description || "").toLowerCase().includes(term) ||
        (d.headDoctor || "").toLowerCase().includes(term) ||
        roomStr.includes(term)
      );
    });

    const selectedDepartment = departments.find(
      (d) => d.id === selectedDepartmentId
    );
    const selectedPackage = packages.find((p) => p.id === selectedPackageId);

    const selectedTitle = selectedDepartment
      ? selectedDepartment.name
      : selectedPackage
      ? selectedPackage.name
      : "";

    const selectedLocation = selectedDepartment
      ? this.formatDeptRooms(selectedDepartment.rooms, isVi)
      : isVi
      ? "Khu Khám Bệnh Tổng Quát"
      : "General Examination Area";

    const receiptDept =
      receiptData && receiptData.selectedDepartmentId
        ? departments.find((d) => d.id === receiptData.selectedDepartmentId)
        : null;
    const receiptPkg =
      receiptData && receiptData.selectedPackageId
        ? packages.find((p) => p.id === receiptData.selectedPackageId)
        : null;
    const receiptServiceName = receiptDept
      ? receiptDept.name
      : receiptPkg
      ? receiptPkg.name
      : receiptData
      ? receiptData.fallbackName
      : "";
    const receiptRoomLocation = receiptDept
      ? this.formatDeptRooms(receiptDept.rooms, isVi)
      : isVi
      ? "Khu Khám Bệnh Tổng Quát"
      : "General Examination Area";

    return (
      <div className="hospital-facility-page">
        <HomeHeader isShowBanner={false} />

        {/* EDITORIAL HERO BỆNH VIỆN PHONG CÁCH LIFE CARE AGENCY */}
        <section className="hospital-hero">
          <div className="hospital-hero-accent" aria-hidden="true" />
          <div className="hospital-hero-photo-stage" aria-hidden="true">
            <img
              src={hospitalHeroBg}
              alt=""
              className="hospital-hero-photo-img"
            />
          </div>
          <div className="hospital-hero-overlay" aria-hidden="true" />
          <div className="hero-inner-container">
            <nav className="mf-hero-breadcrumb" aria-label="Breadcrumb">
              <Link to="/home">
                <Home size={13} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </Link>
              <ChevronRight size={13} className="sep" />
              <span className="current">
                {isVi ? "Tại viện & Chuyên khoa" : "Hospital & Departments"}
              </span>
            </nav>
            <div className="hero-script-wrap">
              <span className="hero-script-tagline">
                {isVi
                  ? "Vì sức khỏe của bạn và gia đình"
                  : "For the health of you and your family"}
              </span>
            </div>
            <h1 className="hero-main-title">
              {this.renderHeroTitle(
                hospital && hospital.description ? hospital.description : "",
                isVi
              )}
            </h1>
            <p className="hero-subtitle">
              {hospital && hospital.address && (
                <>
                  {isVi ? "Địa chỉ: " : "Address: "}
                  <strong>{hospital.address}</strong>
                </>
              )}
              {hospital && hospital.address && hospital.phoneNumber && " • "}
              {hospital && hospital.phoneNumber && (
                <>
                  {isVi
                    ? "Hotline cấp cứu & đặt khám: "
                    : "Emergency & Booking Hotline: "}
                  <strong className="text-warning">
                    {hospital.phoneNumber}
                  </strong>
                </>
              )}
            </p>

            <div className="hero-action-buttons">
              <button
                className="btn-hero-primary"
                disabled={!departments.length && !packages.length}
                onClick={() => {
                  if (departments.length) {
                    this.handleOpenBooking(departments[0], "DEPARTMENT");
                  } else if (packages.length) {
                    this.handleOpenBooking(packages[0], "PACKAGE");
                  }
                }}
              >
                <CalendarCheck size={17} />
                <span>
                  {isVi
                    ? "Đặt lịch khám nhanh (FastTrack)"
                    : "Book Priority Check-In (FastTrack)"}
                </span>
              </button>
              <button
                className="btn-hero-secondary"
                onClick={() => this.setState({ activeTab: "FLOORS" })}
              >
                <MapIcon size={17} />
                <span>
                  {isVi
                    ? "Xem sơ đồ khoa phòng"
                    : "View Hospital Floor Map"}
                </span>
              </button>
            </div>

            {/* Thanh thống kê nổi thực tế từ DB */}
            <div className="hospital-stats-bar">
              <div className="stat-box">
                <span className="stat-icon">
                  <Building2 size={20} strokeWidth={1.9} />
                </span>
                <div className="stat-text">
                  <span className="num">{stats.departmentsCount}</span>
                  <span className="label">
                    {isVi ? "Khoa chuyên môn trọng điểm" : "Specialty departments"}
                  </span>
                </div>
              </div>
              <div className="divider"></div>
              <div className="stat-box">
                <span className="stat-icon">
                  <Stethoscope size={20} strokeWidth={1.9} />
                </span>
                <div className="stat-text">
                  <span className="num">{stats.doctorsCount}</span>
                  <span className="label">
                    {isVi ? "Bác sĩ chuyên khoa đầu ngành" : "Specialist physicians"}
                  </span>
                </div>
              </div>
              <div className="divider"></div>
              <div className="stat-box">
                <span className="stat-icon">
                  <BedDouble size={20} strokeWidth={1.9} />
                </span>
                <div className="stat-text">
                  <span className="num">{stats.roomsCount}</span>
                  <span className="label">
                    {isVi ? "Phòng khám hiện đại" : "Modern clinic rooms"}
                  </span>
                </div>
              </div>
              <div className="divider"></div>
              <div className="stat-box">
                <span className="stat-icon">
                  <ShieldCheck size={20} strokeWidth={1.9} />
                </span>
                <div className="stat-text">
                  <span className="num">{stats.packagesCount}</span>
                  <span className="label">
                    {isVi ? "Gói khám & tầm soát" : "Check-up packages"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* TABS ĐIỀU HƯỚNG NỘI BỘ BỆNH VIỆN (GỌN SẠCH, KHÔNG DƯ ICON) */}
        <div className="hospital-nav-tabs-wrapper" ref={this.tabsRef}>
          <div className="tabs-container">
            <button
              className={`tab-btn ${activeTab === "DEPARTMENTS" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "DEPARTMENTS" })}
            >
              <span>
                {isVi ? "Các Khoa Chuyên Môn" : "Specialty Departments"}
              </span>
            </button>
            <button
              className={`tab-btn ${activeTab === "PACKAGES" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "PACKAGES" })}
            >
              <span>
                {isVi ? "Gói Khám & Tầm Soát" : "Check-Up & Screening Packages"}
              </span>
            </button>
            <button
              className={`tab-btn ${activeTab === "PROCESS" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "PROCESS" })}
            >
              <span>
                {isVi ? "Quy Trình Khám 5 Bước" : "5-Step Care Process"}
              </span>
            </button>
            <button
              className={`tab-btn ${activeTab === "INSURANCE" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "INSURANCE" })}
            >
              <span>
                {isVi ? "Chính Sách BHYT & Viện Phí" : "Insurance & Fees"}
              </span>
            </button>
            <button
              className={`tab-btn ${activeTab === "FLOORS" ? "active" : ""}`}
              onClick={() => this.setState({ activeTab: "FLOORS" })}
            >
              <span>
                {isVi ? "Sơ Đồ Tầng & Chỉ Dẫn" : "Floor Map & Directions"}
              </span>
            </button>
          </div>
        </div>

        {/* NỘI DUNG CHÍNH THEO TABS */}
        <div className="hospital-main-content">
          {loading && (
            <div className="text-center py-5 text-muted">
              <Loader2 size={28} className="lucide-spin mb-2" />
              <p>
                {isVi
                  ? "Đang tải dữ liệu từ hệ thống..."
                  : "Loading hospital data..."}
              </p>
            </div>
          )}

          {!loading && loadError && (
            <div className="text-center py-5 text-danger">
              <p>
                {isVi
                  ? "Không tải được dữ liệu bệnh viện. Vui lòng thử lại."
                  : "Failed to load hospital data. Please try again."}
              </p>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={this.fetchHospitalPortal}
              >
                {isVi ? "Tải lại" : "Retry"}
              </button>
            </div>
          )}

          {/* TAB 1: KHOA CHUYÊN MÔN CỦA BỆNH VIỆN */}
          {!loading && !loadError && activeTab === "DEPARTMENTS" && (
            <section className="departments-section">
              <div className="section-header-row">
                <div className="header-titles">
                  <h2>
                    {isVi
                      ? "Các Khoa Lâm Sàng & Cận Lâm Sàng Của Bệnh Viện"
                      : "Clinical & Paraclinical Departments"}
                  </h2>
                  <p>
                    {isVi
                      ? "Danh sách chuyên khoa, phòng khám và đội ngũ bác sĩ đang trực tiếp hoạt động tại bệnh viện."
                      : "Live directory of active specialty departments, clinic rooms, and physicians."}
                  </p>
                </div>
                <div className="search-dept-box">
                  <Search size={16} />
                  <input
                    type="text"
                    placeholder={
                      isVi
                        ? "Tìm khoa khám, phòng, bác sĩ..."
                        : "Search department, room, or doctor..."
                    }
                    value={searchTerm}
                    onChange={(e) =>
                      this.setState({ searchTerm: e.target.value })
                    }
                  />
                  {searchTerm && (
                    <button
                      className="clear-btn"
                      onClick={() => this.setState({ searchTerm: "" })}
                    >
                      <X size={15} />
                    </button>
                  )}
                </div>
              </div>

              {filteredDepartments.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  {isVi
                    ? "Không tìm thấy chuyên khoa phù hợp."
                    : "No matching departments found."}
                </div>
              ) : (
                <div className="departments-grid">
                  {filteredDepartments.map((dept) => {
                    const iconSrc = getSpecialty3DIcon(dept.name);
                    const coverPhoto = getDepartmentPhoto(dept.name);
                    const leadDoctorId =
                      dept.headDoctorId ||
                      (Array.isArray(dept.doctors) && dept.doctors.length
                        ? dept.doctors[0].id
                        : null);
                    return (
                      <article key={dept.id} className="dept-card">
                        <div className="dept-photo-cover">
                          <img
                            src={coverPhoto}
                            alt={dept.name}
                            className="dept-cover-img"
                            loading="lazy"
                          />
                        </div>

                        <div className="card-body">
                          <div className="dept-title-row">
                            <div className="dept-icon-tile">
                              <img
                                src={iconSrc}
                                alt=""
                                className="dept-3d-icon-img"
                              />
                            </div>
                            <h3 className="dept-title">{dept.name}</h3>
                          </div>

                          {dept.headDoctor && (
                            <div className="doctor-in-charge">
                              <Stethoscope size={14} />
                              <span className="lead-label">
                                {isVi ? "Phụ trách:" : "Lead:"}
                              </span>
                              {leadDoctorId ? (
                                <Link
                                  to={`/detail-doctor/${leadDoctorId}`}
                                  className="lead-doctor-link"
                                  title={
                                    isVi
                                      ? "Xem hồ sơ & lịch khám của bác sĩ"
                                      : "View doctor profile & booking slots"
                                  }
                                >
                                  <span>{dept.headDoctor}</span>
                                  <ArrowUpRight
                                    size={13}
                                    className="lead-doctor-arrow"
                                  />
                                </Link>
                              ) : (
                                <strong>{dept.headDoctor}</strong>
                              )}
                            </div>
                          )}
                          <p className="dept-desc">{dept.description}</p>

                          <div className="dept-meta">
                            <span className="meta-stat">
                              <Users size={13} />
                              <span>
                                {isVi
                                  ? `${dept.doctorCount} bác sĩ đang trực khám`
                                  : `${dept.doctorCount} active ${
                                      dept.doctorCount === 1
                                        ? "doctor"
                                        : "doctors"
                                    }`}
                              </span>
                            </span>
                          </div>

                          <div className="card-actions">
                            <button
                              type="button"
                              className="btn-book-dept"
                              onClick={() =>
                                this.handleGoToSpecialtyBooking(dept.id)
                              }
                            >
                              <CalendarPlus size={15} />
                              <span>
                                {isVi
                                  ? "Đặt khám Tại Khoa Này"
                                  : "Book at This Department"}
                              </span>
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* TAB 2: GÓI KHÁM SỨC KHỎE TẠI BỆNH VIỆN */}
          {!loading && !loadError && activeTab === "PACKAGES" && (
            <section className="packages-section">
              <div className="section-title-center">
                <span className="tag">
                  {isVi ? "DỊCH VỤ TRỌN GÓI" : "ALL-INCLUSIVE PACKAGES"}
                </span>
                <h2>
                  {isVi
                    ? "Các Gói Khám Sức Khỏe & Tầm Soát Tại Bệnh Viện"
                    : "Hospital Health Check-Up & Screening Packages"}
                </h2>
                <p>
                  {isVi
                    ? "Khám tổng quát định kỳ, tầm soát bệnh lý sớm với chi phí minh bạch và quy trình khép kín."
                    : "Routine check-ups and early disease screening with transparent pricing and a streamlined end-to-end process."}
                </p>
              </div>

              {packages.length === 0 ? (
                <div className="text-center py-5 text-muted">
                  {isVi
                    ? "Hiện chưa có gói khám nào được kích hoạt."
                    : "No active check-up packages available yet."}
                </div>
              ) : (
                <div className="packages-grid">
                  {packages.map((pkg) => (
                    <div key={pkg.id} className="package-card">
                      <div className="pkg-header">
                        {pkg.badge && (
                          <span
                            className="pkg-badge"
                            style={{ background: pkg.badgeColor }}
                          >
                            {pkg.badge}
                          </span>
                        )}
                        <h3>{pkg.name}</h3>
                        <div className="pkg-price-wrap">
                          <span className="price">
                            {this.formatCurrency(pkg.price, isVi)}
                          </span>
                          {pkg.originalPrice && (
                            <span className="old-price">
                              {this.formatCurrency(pkg.originalPrice, isVi)}
                            </span>
                          )}
                        </div>
                        {pkg.itemsSummary && (
                          <span className="items-count d-inline-flex align-items-center gap-1">
                            <ListChecks size={14} /> {pkg.itemsSummary}
                          </span>
                        )}
                      </div>

                      <div className="pkg-body">
                        <h4>
                          {isVi
                            ? "Danh mục nổi bật trong gói:"
                            : "Key highlights included:"}
                        </h4>
                        <ul className="pkg-features">
                          {(pkg.features || []).map((feat, idx) => (
                            <li key={idx}>
                              <CheckCircle2
                                size={15}
                                className="text-success"
                              />
                              <span>{feat}</span>
                            </li>
                          ))}
                        </ul>

                        <button
                          className="btn-choose-package"
                          onClick={() => this.handleOpenBooking(pkg, "PACKAGE")}
                        >
                          <CalendarCheck size={15} />
                          <span>
                            {isVi
                              ? "Đăng Ký Gói Khám Này"
                              : "Book This Package"}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* TAB 3: QUY TRÌNH KHÁM 5 BƯỚC TẠI VIỆN */}
          {!loading && !loadError && activeTab === "PROCESS" && (
            <section className="process-section">
              <div className="section-title-center">
                <span className="tag">
                  {isVi ? "TIẾP ĐÓN NHANH CHÓNG" : "PRIORITY RECEPTION"}
                </span>
                <h2>
                  {isVi
                    ? "Quy Trình Khám Chữa Bệnh Tại Bệnh Viện"
                    : "In-Hospital Care Journey"}
                </h2>
                <p>
                  {isVi
                    ? "Bệnh nhân đặt trước qua website được ưu tiên tiếp đón qua luồng FastTrack không phải chờ đợi."
                    : "Patients who book online receive priority FastTrack check-in with minimal waiting time."}
                </p>
              </div>

              <div className="process-timeline">
                {processSteps.map((step) => (
                  <div key={step.key} className="timeline-step">
                    <div className="step-badge">{step.badge}</div>
                    <div className="step-content">
                      <div className="icon-box">
                        {renderDbIcon(step.icon, { size: 18 }, CheckCircle2)}
                      </div>
                      <h3>{step.title}</h3>
                      <p>{step.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* TAB 4: CHÍNH SÁCH BHYT & BẢNG GIÁ */}
          {!loading && !loadError && activeTab === "INSURANCE" && (
            <section className="insurance-section">
              <div className="section-title-center">
                <span className="tag">
                  {isVi ? "TIẾT KIỆM & MINH BẠCH" : "SAVINGS & TRANSPARENCY"}
                </span>
                <h2>
                  {isVi
                    ? "Chính Sách Bảo Hiểm Y Tế & Bảo Lãnh Viện Phí"
                    : "Health Insurance & Direct Billing Policy"}
                </h2>
                <p>
                  {isVi
                    ? "Bệnh viện áp dụng đầy đủ quyền lợi BHYT nhà nước và liên kết trực tiếp với các hãng bảo hiểm tư nhân."
                    : "We accept National Health Insurance benefits and offer direct billing with partner private insurers."}
                </p>
              </div>

              <div className="insurance-cards-grid">
                {insurancePolicies.map((pol) => (
                  <div key={pol.key} className="ins-card">
                    <div className={`ins-icon ${pol.color}`}>
                      {renderDbIcon(pol.icon, { size: 24 }, ShieldCheck)}
                    </div>
                    <h3>{pol.title}</h3>
                    <ul>
                      {(pol.bullets || []).map((b, i) => (
                        <li key={i}>{b}</li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>

              {pricingItems.length > 0 && (
                <div className="pricing-table-container">
                  <h3>
                    {isVi
                      ? "Bảng Giá Một Số Dịch Vụ Khám Chữa Bệnh Niêm Yết Tại Bệnh Viện"
                      : "Standard Hospital Service Fee Schedule"}
                  </h3>
                  <div className="table-responsive">
                    <table className="table-pricing">
                      <thead>
                        <tr>
                          <th>
                            {isVi ? "Tên Dịch Vụ Y Tế" : "Medical Service"}
                          </th>
                          <th>
                            {isVi
                              ? "Giá Có BHYT (Ước tính)"
                              : "NHI Rate (Estimated)"}
                          </th>
                          <th>
                            {isVi
                              ? "Giá Khám Dịch Vụ Theo Yêu Cầu"
                              : "On-Demand Service Rate"}
                          </th>
                          <th>{isVi ? "Ghi Chú" : "Notes"}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {pricingItems.map((row) => (
                          <tr key={row.key}>
                            <td className="col-service">
                              <strong>{row.service}</strong>
                            </td>
                            <td
                              className="col-bhyt"
                              data-label={
                                isVi ? "Giá có BHYT" : "NHI Rate"
                              }
                            >
                              {row.bhytRate}
                            </td>
                            <td
                              className="col-service-rate"
                              data-label={
                                isVi ? "Giá dịch vụ" : "Service Rate"
                              }
                            >
                              {row.serviceRate}
                            </td>
                            <td
                              className="col-note"
                              data-label={isVi ? "Ghi chú" : "Notes"}
                            >
                              {row.note}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* TAB 5: SƠ ĐỒ CÁC TẦNG & CHỈ DẪN */}
          {!loading && !loadError && activeTab === "FLOORS" && (
            <section className="floors-section">
              <div className="section-title-center">
                <span className="tag">
                  {isVi ? "SƠ ĐỒ KHOA PHÒNG" : "HOSPITAL DIRECTORY"}
                </span>
                <h2>
                  {isVi
                    ? "Sơ Đồ Tầng & Chỉ Dẫn Bệnh Viện"
                    : "Hospital Floor Map & Wayfinding"}
                </h2>
                <p>
                  {isVi
                    ? "Giúp người bệnh và thân nhân dễ dàng tìm kiếm phòng khám, khu cận lâm sàng và khu điều trị nội trú."
                    : "Easily locate outpatient clinics, diagnostic centers, and inpatient wards across our campus."}
                </p>
              </div>

              <div className="floors-list">
                {floors.map((f) => (
                  <div key={f.key} className="floor-card">
                    <div
                      className="floor-badge"
                      style={{ backgroundColor: f.color }}
                    >
                      {f.badge}
                    </div>
                    <div className="floor-info">
                      <div className="floor-name">
                        {renderDbIcon(
                          f.icon,
                          { size: 18, style: { color: f.color, flexShrink: 0 } },
                          Building2
                        )}
                        <h3>{f.name}</h3>
                      </div>
                      <p>{f.description}</p>
                      {Array.isArray(f.rooms) && f.rooms.length > 0 && (
                        <p className="mt-1 mb-0 small text-primary">
                          <strong>
                            {isVi ? "Phòng đang hoạt động: " : "Active rooms: "}
                          </strong>
                          {f.rooms
                            .map((r) => `${r.code} (${r.name})`)
                            .join(" • ")}
                        </p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {directions && (
                <div className="directions-box">
                  <div className="dir-left">
                    <h3 className="d-flex align-items-center gap-2">
                      <MapPin size={20} className="text-danger" />
                      <span>{directions.title}</span>
                    </h3>
                    {directions.address && (
                      <p>
                        <strong>{isVi ? "Địa chỉ:" : "Address:"}</strong>{" "}
                        {directions.address}
                      </p>
                    )}
                    {directions.parking && (
                      <p>
                        <strong>{isVi ? "Bãi đỗ xe:" : "Parking:"}</strong>{" "}
                        {directions.parking}
                      </p>
                    )}
                    {directions.busRoutes && (
                      <p>
                        <strong>
                          {isVi ? "Tuyến xe buýt đi qua:" : "Bus routes:"}
                        </strong>{" "}
                        {directions.busRoutes}
                      </p>
                    )}
                  </div>
                  <div className="dir-right">
                    <div className="callout-card">
                      <h4>{directions.calloutTitle}</h4>
                      <p>{directions.calloutDesc}</p>
                      {directions.hotline && (
                        <div className="tel-highlight">
                          Hotline: {directions.hotline}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}
        </div>

        {/* MODAL ĐẶT LỊCH KHÁM TIẾP ĐÓN NHANH TẠI VIỆN */}
        {(selectedDepartment || selectedPackage) && (
          <Modal
            show={isOpenBookingModal}
            onHide={this.handleCloseBooking}
            centered
            size="lg"
            className="hospital-booking-modal"
          >
            <div className="modal-header-hospital">
              <div className="header-text">
                <span className="badge-fasttrack">
                  {isVi
                    ? "PHIẾU ĐĂNG KÝ TIẾP ĐÓN NHANH (FASTTRACK)"
                    : "FASTTRACK PRIORITY CHECK-IN REGISTRATION"}
                </span>
                <h2>{selectedTitle}</h2>
              </div>
              <button
                className="btn-close-modal"
                onClick={this.handleCloseBooking}
              >
                <X size={18} />
              </button>
            </div>

            <div className="modal-body-hospital">
              {bookingSuccess && receiptData ? (
                <div className="booking-receipt-screen">
                  <div className="success-icon-badge">
                    <Check size={28} />
                  </div>
                  <h3>
                    {isVi
                      ? "ĐĂNG KÝ TIẾP ĐÓN TẠI BỆNH VIỆN THÀNH CÔNG!"
                      : "HOSPITAL REGISTRATION CONFIRMED!"}
                  </h3>
                  <p className="sub-txt">
                    {isVi ? (
                      <>
                        Vui lòng chụp ảnh màn hình hoặc lưu lại mã số tiếp đón
                        để xuất trình tại <strong>Quầy Lễ Tân Tầng 1</strong>{" "}
                        khi đến viện.
                      </>
                    ) : (
                      <>
                        Please take a screenshot or save your reception code to
                        present at the <strong>Floor 1 Reception Desk</strong>{" "}
                        upon arrival.
                      </>
                    )}
                  </p>

                  <div className="ticket-card">
                    <div className="ticket-header">
                      <span className="t-label">
                        {isVi
                          ? "SỐ THỨ TỰ TIẾP ĐÓN ƯU TIÊN"
                          : "PRIORITY RECEPTION CODE"}
                      </span>
                      <div className="ticket-code">
                        {receiptData.bookingCode}
                      </div>
                    </div>

                    <div className="ticket-body">
                      <div className="t-row">
                        <span>
                          {isVi
                            ? "Khoa / Dịch vụ khám:"
                            : "Department / Package:"}
                        </span>
                        <strong>{receiptServiceName}</strong>
                      </div>
                      <div className="t-row">
                        <span>
                          {isVi ? "Vị trí phòng khám:" : "Clinic Location:"}
                        </span>
                        <strong>{receiptRoomLocation}</strong>
                      </div>
                      <div className="t-row">
                        <span>{isVi ? "Hình thức khám:" : "Visit Type:"}</span>
                        <strong className="text-primary">
                          {receiptData.examType === "SERVICE"
                            ? isVi
                              ? "Khám theo yêu cầu (Dịch vụ)"
                              : "On-Demand Service Visit"
                            : isVi
                            ? "Khám có thẻ BHYT"
                            : "Health Insurance Visit (NHI)"}
                        </strong>
                      </div>
                      <div className="t-row">
                        <span>{isVi ? "Bệnh nhân:" : "Patient:"}</span>
                        <strong>{receiptData.patientName}</strong>
                      </div>
                      <div className="t-row">
                        <span>{isVi ? "Số điện thoại:" : "Phone Number:"}</span>
                        <strong>{receiptData.patientPhone}</strong>
                      </div>
                      {receiptData.patientInsuranceCode && (
                        <div className="t-row">
                          <span>
                            {isVi ? "Mã thẻ BHYT:" : "Health Insurance ID:"}
                          </span>
                          <strong>{receiptData.patientInsuranceCode}</strong>
                        </div>
                      )}
                      <div className="t-row time-highlight">
                        <span>
                          {isVi ? "Thời gian tiếp đón:" : "Check-In Time:"}
                        </span>
                        <strong className="text-success">
                          {receiptData.slotLabel} — {isVi ? "Ngày " : "Date "}
                          {receiptData.bookingDate}
                        </strong>
                      </div>
                    </div>

                    <div className="ticket-footer-note d-flex align-items-center gap-2">
                      <Info size={16} style={{ flexShrink: 0 }} />
                      <span>
                        {isVi
                          ? "Quý khách vui lòng đến trước giờ hẹn 10 - 15 phút để hoàn tất thủ tục kiểm tra huyết áp và sinh hiệu ban đầu."
                          : "Please arrive 10–15 minutes before your scheduled slot for initial blood pressure and vital signs check."}
                      </span>
                    </div>
                  </div>

                  <div className="receipt-actions">
                    <button
                      className="btn-done-ticket d-inline-flex align-items-center gap-2"
                      onClick={this.handleCloseBooking}
                    >
                      <Check size={16} />
                      <span>{isVi ? "Hoàn Tất" : "Done"}</span>
                    </button>
                  </div>
                </div>
              ) : (
                <form
                  onSubmit={this.handleFormSubmit}
                  className="hospital-form"
                >
                  <div className="selected-item-bar">
                    <div className="item-title">
                      <Building2 size={16} className="text-primary" />
                      <span>{selectedTitle}</span>
                    </div>
                    <div className="item-location">
                      <MapPin size={16} className="text-danger" />
                      <span>{selectedLocation}</span>
                    </div>
                  </div>

                  <div className="form-group-box">
                    <label className="section-label">
                      {isVi
                        ? "Hình thức khám tại Bệnh viện"
                        : "Hospital Visit Type"}
                    </label>
                    <div className="exam-type-toggle">
                      <label
                        className={`type-card ${
                          examType === "SERVICE" ? "active" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="examType"
                          value="SERVICE"
                          checked={examType === "SERVICE"}
                          onChange={() =>
                            this.setState({ examType: "SERVICE" })
                          }
                        />
                        <div className="type-icon">
                          <Star size={18} className="text-warning" />
                        </div>
                        <div>
                          <strong>
                            {isVi
                              ? "Khám Dịch Vụ Theo Yêu Cầu"
                              : "On-Demand Service Visit"}
                          </strong>
                          <span>
                            {isVi
                              ? "Tự chọn Bác sĩ, ưu tiên khám nhanh, không mất thời gian chờ đợi"
                              : "Choose your doctor, priority consultation, minimal wait time"}
                          </span>
                        </div>
                      </label>

                      <label
                        className={`type-card ${
                          examType === "BHYT" ? "active" : ""
                        }`}
                      >
                        <input
                          type="radio"
                          name="examType"
                          value="BHYT"
                          checked={examType === "BHYT"}
                          onChange={() => this.setState({ examType: "BHYT" })}
                        />
                        <div className="type-icon">
                          <ShieldCheck size={18} className="text-success" />
                        </div>
                        <div>
                          <strong>
                            {isVi
                              ? "Khám Hưởng Bảo Hiểm Y Tế (BHYT)"
                              : "Health Insurance Visit (NHI)"}
                          </strong>
                          <span>
                            {isVi
                              ? "Hưởng đầy đủ quyền lợi thanh toán BHYT nhà nước theo quy định"
                              : "Receive full statutory National Health Insurance benefits"}
                          </span>
                        </div>
                      </label>
                    </div>
                  </div>

                  <div className="form-group-box">
                    <label className="section-label">
                      {isVi
                        ? "Thông Tin Bệnh Nhân Tiếp Đón"
                        : "Patient Information"}
                    </label>
                    <div className="form-grid-2">
                      <div className="input-field">
                        <label>
                          {isVi
                            ? "Họ và tên bệnh nhân"
                            : "Patient's full name"}{" "}
                          <span className="req">*</span>
                        </label>
                        <input
                          type="text"
                          placeholder={
                            isVi ? "Ví dụ: Nguyễn Văn A" : "e.g., Nguyen Van A"
                          }
                          value={patientName}
                          onChange={(e) =>
                            this.handleInputChange(
                              "patientName",
                              e.target.value
                            )
                          }
                          required
                        />
                      </div>

                      <div className="input-field">
                        <label>
                          {isVi
                            ? "Số điện thoại liên hệ"
                            : "Contact phone number"}{" "}
                          <span className="req">*</span>
                        </label>
                        <input
                          type="tel"
                          placeholder={
                            isVi ? "Ví dụ: 0912345678" : "e.g., 0912345678"
                          }
                          value={patientPhone}
                          onChange={(e) =>
                            this.handleInputChange(
                              "patientPhone",
                              e.target.value
                            )
                          }
                          required
                        />
                      </div>
                    </div>

                    <div className="form-grid-3">
                      <div className="input-field">
                        <label>{isVi ? "Giới tính" : "Gender"}</label>
                        <select
                          value={patientGender}
                          onChange={(e) =>
                            this.handleInputChange(
                              "patientGender",
                              e.target.value
                            )
                          }
                        >
                          <option value="M">{isVi ? "Nam" : "Male"}</option>
                          <option value="F">{isVi ? "Nữ" : "Female"}</option>
                        </select>
                      </div>

                      <div className="input-field">
                        <label>
                          {isVi ? "Năm sinh / Tuổi" : "Birth year / Age"}
                        </label>
                        <input
                          type="number"
                          placeholder={isVi ? "Ví dụ: 1990" : "e.g., 1990"}
                          value={patientBirthYear}
                          onChange={(e) =>
                            this.handleInputChange(
                              "patientBirthYear",
                              e.target.value
                            )
                          }
                        />
                      </div>

                      <div className="input-field">
                        <label>
                          {isVi
                            ? "Mã thẻ BHYT (Nếu có)"
                            : "Health Insurance ID (Optional)"}
                        </label>
                        <input
                          type="text"
                          placeholder={
                            isVi ? "Ví dụ: DN401..." : "e.g., DN401..."
                          }
                          value={patientInsuranceCode}
                          onChange={(e) =>
                            this.handleInputChange(
                              "patientInsuranceCode",
                              e.target.value
                            )
                          }
                        />
                      </div>
                    </div>

                    <div className="input-field full">
                      <label>
                        {isVi ? "Địa chỉ thường trú" : "Residential address"}
                      </label>
                      <input
                        type="text"
                        placeholder={
                          isVi
                            ? "Số nhà, đường, Phường/Xã, Quận/Huyện..."
                            : "Street, Ward, District, City..."
                        }
                        value={patientAddress}
                        onChange={(e) =>
                          this.handleInputChange(
                            "patientAddress",
                            e.target.value
                          )
                        }
                      />
                    </div>
                  </div>

                  <div className="form-group-box">
                    <label className="section-label">
                      {isVi
                        ? "Chọn Ngày & Khung Giờ Khám Tại Viện"
                        : "Select Visit Date & Time Slot"}
                    </label>
                    <div className="form-grid-2">
                      <div className="input-field">
                        <label>
                          {isVi ? "Ngày khám tại viện" : "Visit date"}{" "}
                          <span className="req">*</span>
                        </label>
                        <input
                          type="date"
                          min={this.getDefaultDate()}
                          value={bookingDate}
                          onChange={(e) =>
                            this.handleInputChange(
                              "bookingDate",
                              e.target.value
                            )
                          }
                          required
                        />
                      </div>

                      <div className="input-field">
                        <label>
                          {isVi ? "Khung giờ tiếp đón" : "Check-in time slot"}{" "}
                          <span className="req">*</span>
                        </label>
                        <div className="slots-grid-hosp">
                          {timeSlots.map((s) => (
                            <button
                              type="button"
                              key={s.key}
                              className={`slot-btn ${
                                bookingSlot === s.key ? "active" : ""
                              }`}
                              onClick={() =>
                                this.handleInputChange("bookingSlot", s.key)
                              }
                            >
                              <span>{s.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="input-field full">
                      <label>
                        {isVi
                          ? "Triệu chứng hoặc lý do khám"
                          : "Symptoms or reason for visit"}
                      </label>
                      <textarea
                        rows="2"
                        placeholder={
                          isVi
                            ? "Mô tả triệu chứng bệnh, tiền sử bệnh hoặc nhu cầu khám cụ thể..."
                            : "Describe your symptoms, medical history, or specific consultation needs..."
                        }
                        value={symptoms}
                        onChange={(e) =>
                          this.handleInputChange("symptoms", e.target.value)
                        }
                      ></textarea>
                    </div>
                  </div>

                  <div className="form-footer-buttons">
                    <button
                      type="button"
                      className="btn-cancel-modal"
                      onClick={this.handleCloseBooking}
                    >
                      {isVi ? "Hủy bỏ" : "Cancel"}
                    </button>
                    <button
                      type="submit"
                      className="btn-submit-hospital"
                      disabled={isSubmitting}
                    >
                      {isSubmitting ? (
                        <span className="d-inline-flex align-items-center gap-2">
                          <Loader2 size={16} className="lucide-spin" />
                          <span>
                            {isVi ? "Đang đăng ký..." : "Registering..."}
                          </span>
                        </span>
                      ) : (
                        <span className="d-inline-flex align-items-center gap-2">
                          <CheckCircle2 size={16} />
                          <span>
                            {isVi
                              ? "Xác Nhận Đăng Ký Khám Tiếp Đón Nhanh"
                              : "Confirm FastTrack Registration"}
                          </span>
                        </span>
                      )}
                    </button>
                  </div>
                </form>
              )}
            </div>
          </Modal>
        )}

        <HomeFooter />
      </div>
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

export default withRouter(connect(mapStateToProps)(MedicalFacilityPage));
