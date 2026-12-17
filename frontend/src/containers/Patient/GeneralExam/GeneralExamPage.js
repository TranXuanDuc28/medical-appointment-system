import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import { Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import moment from "moment";
import "moment/locale/vi";
import {
  Activity,
  AlertCircle,
  ArrowRight,
  Baby,
  Bone,
  Building2,
  Calendar,
  CalendarCheck,
  Check,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  Clock,
  HeartHandshake,
  HeartPulse,
  Home,
  Info,
  Loader2,
  MapPin,
  MessageCircle,
  Phone,
  Pill,
  RotateCcw,
  Search,
  ShieldCheck,
  Star,
  Stethoscope,
  Tag,
  UserCheck,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import DatePicker from "../../../components/Input/DatePicker";
import {
  getFeaturedPackages,
  getAllPackages,
  getPackageBookingSlots,
} from "../../../services/packageService";
import {
  getFeaturedFacilities,
  getAllFacilities,
} from "../../../services/facilityService";
import { postPatientBookAppointment } from "../../../services/doctorServices";
import { LANGUAGE } from "../../../utils";

import "./GeneralExamPage.scss";

const TIME_SLOTS = [
  { key: "T1", label: "08:00 - 09:00" },
  { key: "T2", label: "09:00 - 10:00" },
  { key: "T3", label: "10:00 - 11:00" },
  { key: "T4", label: "11:00 - 12:00" },
  { key: "T5", label: "13:00 - 14:00" },
  { key: "T6", label: "14:00 - 15:00" },
  { key: "T7", label: "15:00 - 16:00" },
  { key: "T8", label: "16:00 - 17:00" },
];

const CATEGORY_EN_MAP = {
  "Tổng quát": "General",
  "Tầm soát ung thư": "Cancer Screening",
  "Tim mạch": "Cardiology",
  "Tiêu hóa": "Digestive",
  "Phụ nữ": "Women's Health",
  "Nam giới": "Men's Health",
  "Nhi khoa": "Pediatrics",
  "Cơ xương khớp": "Orthopedics",
};

const normalizeText = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const getPackageVisual = (category = "", name = "") => {
  const hay = normalizeText(`${category} ${name}`);
  if (hay.includes("ung thu") || hay.includes("cancer") || hay.includes("nang cao")) {
    return { Icon: ShieldCheck, tone: "tone-rose" };
  }
  if (hay.includes("tim mach") || hay.includes("dot quy") || hay.includes("cardio")) {
    return { Icon: HeartPulse, tone: "tone-crimson" };
  }
  if (hay.includes("tieu hoa") || hay.includes("noi soi") || hay.includes("digestive")) {
    return { Icon: Pill, tone: "tone-emerald" };
  }
  if (hay.includes("phu nu") || hay.includes("hon nhan") || hay.includes("women")) {
    return { Icon: HeartHandshake, tone: "tone-pink" };
  }
  if (hay.includes("nam gioi") || hay.includes("men")) {
    return { Icon: Activity, tone: "tone-blue" };
  }
  if (hay.includes("nhi") || hay.includes("tre em") || hay.includes("pediatric")) {
    return { Icon: Baby, tone: "tone-amber" };
  }
  if (hay.includes("xuong") || hay.includes("cot song") || hay.includes("orthopedic")) {
    return { Icon: Bone, tone: "tone-sky" };
  }
  return { Icon: Stethoscope, tone: "tone-teal" };
};

class GeneralExamPage extends Component {
  constructor(props) {
    super(props);
    const isEn = props.language === LANGUAGE.EN;
    moment.locale(isEn ? "en" : "vi");

    const params = new URLSearchParams(window.location.search);
    const initialKeyword = params.get("q") || "";
    const initialCategory = params.get("category") || "";
    const initialPackageId = params.get("packageId") || "";

    this.state = {
      packages: [],
      hospitalInfo: null,
      loading: true,
      error: null,
      pendingPackageId: initialPackageId,

      filters: {
        keyword: initialKeyword,
        category: initialCategory,
        gender: "",
        sortBy: "featured", // featured | price_asc | price_desc | duration_asc
      },

      // Package Detail & Booking Modal
      isOpenPackageModal: false,
      selectedPackage: null,
      modalActiveTab: "detail", // 'detail' | 'booking'

      // Booking Form State
      bookingDate: new Date(Date.now() + 86400000),
      selectedTimeSlot: "T1",
      patientName: "",
      patientPhone: "",
      patientEmail: "",
      patientAddress: "",
      patientGender: "M",
      patientNote: "",
      isSubmittingBooking: false,

      // Real-time Doctor Pool & Capacity Slot Management
      availableDoctors: [],
      selectedDoctorId: "auto",
      slots: [],
      loadingSlots: false,
    };
  }

  componentDidMount() {
    this.fetchData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      moment.locale(this.props.language === LANGUAGE.EN ? "en" : "vi");
      this.fetchData(true);
    }

    const prevSearch = prevProps.location?.search || "";
    const currSearch = this.props.location?.search || "";
    if (prevSearch !== currSearch) {
      const params = new URLSearchParams(currSearch);
      const q = params.get("q") || "";
      const category = params.get("category") || "";
      const pkgId = params.get("packageId") || "";
      this.setState(
        (prev) => ({
          filters: {
            ...prev.filters,
            keyword: q,
            category: category || prev.filters.category,
          },
        }),
        () => {
          if (pkgId) {
            const match = this.state.packages.find(
              (p) => String(p.id) === String(pkgId)
            );
            if (match) this.handlePackageClick(match);
          }
        }
      );
    }
  }

  fetchData = async (silent = false) => {
    const lang = this.props.language === LANGUAGE.EN ? "en" : "vi";
    try {
      if (!silent) {
        this.setState({ loading: true, error: null });
      }

      const [packagesResponse, facilitiesResponse] = await Promise.all([
        getAllPackages(lang).catch(() => getFeaturedPackages(lang)),
        getAllFacilities().catch(() => getFeaturedFacilities()),
      ]);

      const rawPackages = Array.isArray(packagesResponse?.data)
        ? packagesResponse.data
        : [];
      const rawFacilities = Array.isArray(facilitiesResponse?.data)
        ? facilitiesResponse.data
        : [];
      const hospitalInfo = rawFacilities[0] || null;

      this.setState(
        (prev) => {
          const updatedSelected = prev.selectedPackage
            ? rawPackages.find((p) => p.id === prev.selectedPackage.id) ||
              prev.selectedPackage
            : null;
          return {
            packages: rawPackages,
            hospitalInfo,
            selectedPackage: updatedSelected,
            loading: false,
            error: null,
          };
        },
        () => {
          if (this.state.pendingPackageId) {
            const match = rawPackages.find(
              (p) => String(p.id) === String(this.state.pendingPackageId)
            );
            this.setState({ pendingPackageId: "" });
            if (match) {
              this.handlePackageClick(match);
            }
          }
          if (this.state.isOpenPackageModal && this.state.selectedPackage) {
            this.fetchBookingSlots(
              this.state.selectedPackage.facilityId,
              this.state.bookingDate,
              this.state.selectedDoctorId,
              this.state.selectedPackage.specialtyId
            );
          }
        }
      );
    } catch (error) {
      console.error("Error fetching general exam packages:", error);
      this.setState({
        error:
          lang === "en"
            ? "Unable to load health check-up packages right now. Please try again."
            : "Có lỗi xảy ra khi tải danh sách gói khám. Vui lòng thử lại sau.",
        loading: false,
      });
    }
  };

  handleFilterChange = (field, value) => {
    this.setState((prev) => ({
      filters: {
        ...prev.filters,
        [field]: value,
      },
    }));
  };

  handleCategoryChipClick = (category) => {
    this.setState((prev) => ({
      filters: {
        ...prev.filters,
        category: prev.filters.category === category ? "" : category,
      },
    }));
  };

  handleResetFilters = () => {
    this.setState({
      filters: {
        keyword: "",
        category: "",
        gender: "",
        sortBy: "featured",
      },
    });
  };

  fetchBookingSlots = async (facilityId, date, doctorId, specialtyId = null) => {
    const lang = this.props.language === LANGUAGE.EN ? "en" : "vi";
    try {
      this.setState({ loadingSlots: true });
      const dateTimestamp = new Date(date).setHours(0, 0, 0, 0).toString();
      const res = await getPackageBookingSlots(
        facilityId,
        dateTimestamp,
        doctorId || "auto",
        lang,
        specialtyId
      );

      if (res && res.errCode === 0 && res.data) {
        const slots = res.data.slots || [];
        const availableDoctors = res.data.availableDoctors || [];

        let currentSlot = slots.find((s) => s.key === this.state.selectedTimeSlot);
        let nextSelectedSlot = this.state.selectedTimeSlot;
        if (!currentSlot || currentSlot.isFull) {
          const firstAvailable = slots.find((s) => !s.isFull);
          if (firstAvailable) nextSelectedSlot = firstAvailable.key;
        }

        this.setState({
          availableDoctors,
          slots,
          selectedTimeSlot: nextSelectedSlot,
          loadingSlots: false,
        });
      } else {
        this.setState({ loadingSlots: false });
      }
    } catch (e) {
      console.error("Error fetching package booking slots:", e);
      this.setState({ loadingSlots: false });
    }
  };

  handlePackageClick = (pkg, initialTab = "detail") => {
    const { patientInfo, userInfo } = this.props;
    let name = "";
    let phone = "";
    let email = "";
    let address = "";
    let gender = "M";

    if (patientInfo) {
      name =
        `${patientInfo.lastName || ""} ${patientInfo.firstName || ""}`.trim() ||
        patientInfo.fullName ||
        "";
      phone = patientInfo.phoneNumber || "";
      email = patientInfo.email || "";
      address = patientInfo.address || "";
      gender = patientInfo.gender === "F" ? "F" : "M";
    } else if (userInfo) {
      name = `${userInfo.lastName || ""} ${userInfo.firstName || ""}`.trim();
      phone = userInfo.phoneNumber || "";
      email = userInfo.email || "";
      address = userInfo.address || "";
      gender = userInfo.gender === "F" ? "F" : "M";
    }

    const tomorrow = new Date(Date.now() + 86400000);

    this.setState(
      {
        selectedPackage: pkg,
        modalActiveTab: initialTab,
        isOpenPackageModal: true,
        patientName: name,
        patientPhone: phone,
        patientEmail: email,
        patientAddress: address,
        patientGender: gender,
        patientNote: "",
        bookingDate: tomorrow,
        selectedDoctorId: "auto",
        selectedTimeSlot: "T1",
      },
      () => {
        this.fetchBookingSlots(pkg.facilityId, tomorrow, "auto", pkg.specialtyId);
      }
    );
  };

  handleBookingDateChange = (date) => {
    const newDate = date[0] || new Date();
    this.setState({ bookingDate: newDate }, () => {
      if (this.state.selectedPackage) {
        this.fetchBookingSlots(
          this.state.selectedPackage.facilityId,
          newDate,
          this.state.selectedDoctorId,
          this.state.selectedPackage.specialtyId
        );
      }
    });
  };

  handleDoctorSelectChange = (e) => {
    const doctorId = e.target.value;
    this.setState({ selectedDoctorId: doctorId }, () => {
      if (this.state.selectedPackage) {
        this.fetchBookingSlots(
          this.state.selectedPackage.facilityId,
          this.state.bookingDate,
          doctorId,
          this.state.selectedPackage.specialtyId
        );
      }
    });
  };

  handleConfirmBooking = async () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      selectedPackage,
      bookingDate,
      selectedTimeSlot,
      patientName,
      patientPhone,
      patientEmail,
      patientAddress,
      patientGender,
      patientNote,
      slots,
      availableDoctors,
      selectedDoctorId,
    } = this.state;

    if (!patientName.trim()) {
      toast.error(
        isVi
          ? "Vui lòng nhập họ và tên bệnh nhân!"
          : "Please enter the patient's full name!"
      );
      return;
    }
    if (!patientPhone.trim()) {
      toast.error(
        isVi
          ? "Vui lòng nhập số điện thoại liên hệ!"
          : "Please enter a contact phone number!"
      );
      return;
    }
    if (!patientEmail.trim()) {
      toast.error(
        isVi
          ? "Vui lòng nhập email nhận thông tin đặt lịch!"
          : "Please enter an email address for confirmation!"
      );
      return;
    }
    if (!patientAddress.trim()) {
      toast.error(
        isVi
          ? "Vui lòng nhập địa chỉ liên hệ!"
          : "Please enter a contact address!"
      );
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(patientEmail.trim())) {
      toast.error(
        isVi
          ? "Email không hợp lệ. Vui lòng kiểm tra lại!"
          : "Invalid email address. Please check and try again!"
      );
      return;
    }

    const currentSlot = slots.find((s) => s.key === selectedTimeSlot);
    if (currentSlot && currentSlot.isFull) {
      toast.error(
        isVi
          ? "Khung giờ này đã kín chỗ tiếp nhận. Vui lòng chọn khung giờ khác!"
          : "This time slot is full. Please choose another slot!"
      );
      return;
    }

    const doctorToAssign =
      currentSlot?.assignedDoctor ||
      availableDoctors.find((d) => String(d.id) === String(selectedDoctorId)) ||
      availableDoctors[0] || {
        id: 1,
        name: isVi ? "Bác sĩ Lê Minh Khoa" : "Dr. Le Minh Khoa",
      };

    const slotLabel = currentSlot?.label || "08:00 - 09:00";
    const dateObj = bookingDate || new Date();
    const dateTimestamp = new Date(dateObj).setHours(0, 0, 0, 0).toString();
    const formattedDate = moment(dateObj)
      .locale(isVi ? "vi" : "en")
      .format("dddd - DD/MM/YYYY");
    const timeString = `${slotLabel} (${formattedDate})`;

    this.setState({ isSubmittingBooking: true });

    try {
      const res = await postPatientBookAppointment({
        fullName: patientName.trim(),
        phoneNumber: patientPhone.trim(),
        email: patientEmail.trim(),
        address: patientAddress.trim(),
        reason: `[${isVi ? "Gói khám" : "Package"}: ${selectedPackage.name}]${
          patientNote ? ` - ${patientNote.trim()}` : ""
        }`,
        birthday: new Date().getTime(),
        date: dateTimestamp,
        selectedGender: patientGender,
        doctorId: doctorToAssign.id,
        timeType: selectedTimeSlot,
        language: isVi ? "vi" : "en",
        timeString,
        doctorName: `${doctorToAssign.name} - ${selectedPackage.name}`,
        patientId: this.props.patientInfo?.id || this.props.userInfo?.id,
      });

      if (res && res.errCode === 0) {
        toast.success(
          isVi
            ? "Đặt lịch gói khám thành công! Vui lòng kiểm tra email để xác nhận lịch khám."
            : "Package appointment booked successfully! Please check your email for confirmation."
        );
        this.setState({
          isOpenPackageModal: false,
          isSubmittingBooking: false,
        });
      } else {
        toast.error(
          res?.errMessage ||
            (isVi
              ? "Đặt lịch thất bại. Vui lòng thử lại sau!"
              : "Booking failed. Please try again later!")
        );
        this.setState({ isSubmittingBooking: false });
      }
    } catch (error) {
      console.error("Booking error:", error);
      toast.error(
        isVi
          ? "Có lỗi xảy ra khi đặt lịch. Vui lòng thử lại!"
          : "An error occurred while booking. Please try again!"
      );
      this.setState({ isSubmittingBooking: false });
    }
  };

  formatPrice = (price) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (!price || Number(price) === 0) {
      return isVi ? "Liên hệ" : "Contact us";
    }
    return new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(Number(price));
  };

  getCategoryLabel = (rawCat) => {
    if (!rawCat) return "";
    if (this.props.language === LANGUAGE.EN) {
      return CATEGORY_EN_MAP[rawCat] || rawCat;
    }
    return rawCat;
  };

  getGenderLabel = (gender) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (gender === "female") return isVi ? "Dành cho Nữ" : "Women";
    if (gender === "male") return isVi ? "Dành cho Nam" : "Men";
    return isVi ? "Nam & Nữ" : "All genders";
  };

  parseJsonArray = (jsonString) => {
    if (!jsonString) return [];
    if (Array.isArray(jsonString)) return jsonString;
    try {
      const parsed = JSON.parse(jsonString);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [jsonString];
    }
  };

  getFilteredPackages = () => {
    const { packages, filters } = this.state;
    const kw = normalizeText(filters.keyword);

    const filtered = packages.filter((pkg) => {
      if (filters.category && pkg.category !== filters.category) {
        return false;
      }
      if (filters.gender) {
        if (filters.gender === "both") {
          if (pkg.gender !== "both") return false;
        } else if (pkg.gender !== filters.gender && pkg.gender !== "both") {
          return false;
        }
      }
      if (kw) {
        const services = this.parseJsonArray(pkg.includedServices).join(" ");
        const hay = normalizeText(
          `${pkg.name || ""} ${pkg.description || ""} ${pkg.category || ""} ${
            CATEGORY_EN_MAP[pkg.category] || ""
          } ${pkg.itemsSummary || ""} ${pkg.badge || ""} ${services}`
        );
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    const sorted = [...filtered];
    if (filters.sortBy === "price_asc") {
      sorted.sort((a, b) => Number(a.price || 0) - Number(b.price || 0));
    } else if (filters.sortBy === "price_desc") {
      sorted.sort((a, b) => Number(b.price || 0) - Number(a.price || 0));
    } else if (filters.sortBy === "duration_asc") {
      sorted.sort(
        (a, b) => Number(a.duration || 999) - Number(b.duration || 999)
      );
    }
    return sorted;
  };

  renderPackageCard = (pkg) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { Icon, tone } = getPackageVisual(pkg.category, pkg.name);
    const services = this.parseJsonArray(pkg.includedServices);
    const hasDiscount =
      pkg.originalPrice && Number(pkg.originalPrice) > Number(pkg.price);
    const discountPct = hasDiscount
      ? Math.round(
          ((Number(pkg.originalPrice) - Number(pkg.price)) /
            Number(pkg.originalPrice)) *
            100
        )
      : 0;

    return (
      <article
        key={pkg.id}
        className="pkg-card"
        onClick={() => this.handlePackageClick(pkg, "detail")}
      >
        <div className="pkg-card-top">
          <div className={`pkg-icon-tile ${tone}`}>
            <Icon
              size={24}
              color="#ffffff"
              fill="rgba(255, 255, 255, 0.22)"
              strokeWidth={1.9}
            />
          </div>

          <div className="pkg-top-badges">
            {pkg.badge && <span className="pkg-highlight-pill">{pkg.badge}</span>}
            <span className="pkg-gender-pill">{this.getGenderLabel(pkg.gender)}</span>
          </div>
        </div>

        <div className="pkg-category-eyebrow">
          {this.getCategoryLabel(pkg.category)}
        </div>

        <h3 className="pkg-name" title={pkg.name}>
          {pkg.name}
        </h3>

        {pkg.description && <p className="pkg-desc">{pkg.description}</p>}

        <div className="pkg-meta-chips">
          {pkg.duration && (
            <span className="meta-chip">
              <Clock size={13} />
              <span>
                {pkg.duration} {isVi ? "phút" : "min"}
              </span>
            </span>
          )}
          {pkg.ageRange && (
            <span className="meta-chip">
              <Users size={13} />
              <span>
                {pkg.ageRange} {isVi ? "tuổi" : "yrs"}
              </span>
            </span>
          )}
          {(pkg.itemsSummary || services.length > 0) && (
            <span className="meta-chip is-accent">
              <ClipboardList size={13} />
              <span>
                {pkg.itemsSummary ||
                  (isVi
                    ? `${services.length} hạng mục`
                    : `${services.length} items`)}
              </span>
            </span>
          )}
        </div>

        <div className="pkg-card-footer">
          <div className="pkg-price-wrap">
            <div className="price-top-row">
              <span className="price-label">
                {isVi ? "Giá trọn gói" : "All-inclusive"}
              </span>
              {discountPct > 0 && (
                <span className="discount-tag">-{discountPct}%</span>
              )}
            </div>
            <div className="price-values">
              <span className="pkg-price">{this.formatPrice(pkg.price)}</span>
              {hasDiscount && (
                <span className="pkg-original-price">
                  {this.formatPrice(pkg.originalPrice)}
                </span>
              )}
            </div>
          </div>

          <button
            type="button"
            className="btn-book-pkg"
            onClick={(e) => {
              e.stopPropagation();
              this.handlePackageClick(pkg, "detail");
            }}
          >
            <span>{isVi ? "Đặt lịch" : "Book"}</span>
            <ArrowRight size={14} />
          </button>
        </div>
      </article>
    );
  };

  renderPackageModal = () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      isOpenPackageModal,
      selectedPackage,
      modalActiveTab,
      bookingDate,
      selectedTimeSlot,
      patientName,
      patientPhone,
      patientEmail,
      patientAddress,
      patientGender,
      patientNote,
      isSubmittingBooking,
      availableDoctors,
      selectedDoctorId,
      slots,
      loadingSlots,
      hospitalInfo,
    } = this.state;

    if (!selectedPackage) return null;

    const { Icon, tone } = getPackageVisual(
      selectedPackage.category,
      selectedPackage.name
    );
    const includedServices = this.parseJsonArray(
      selectedPackage.includedServices
    );
    const hospitalName =
      selectedPackage.facilityData?.name ||
      hospitalInfo?.name ||
      (isVi
        ? "Bệnh viện Đa khoa Quốc tế Life Care"
        : "Life Care International Hospital");

    let doctorBannerName = "";
    if (selectedDoctorId === "auto") {
      const currentAssignedDoc = slots.find(
        (s) => s.key === selectedTimeSlot
      )?.assignedDoctor;
      if (currentAssignedDoc) {
        doctorBannerName = isVi
          ? `${currentAssignedDoc.name} (Tự động điều phối)`
          : `${currentAssignedDoc.name} (Auto-assigned)`;
      } else if (availableDoctors.length > 0) {
        doctorBannerName = isVi
          ? `Tự động phân công (${availableDoctors.length} bác sĩ trực ca)`
          : `Auto-assigned (${availableDoctors.length} on-duty doctors)`;
      } else {
        doctorBannerName = isVi
          ? "Bác sĩ chuyên khoa trực ca"
          : "On-duty specialist physician";
      }
    } else {
      const chosenDoc = availableDoctors.find(
        (d) => String(d.id) === String(selectedDoctorId)
      );
      doctorBannerName =
        chosenDoc?.name ||
        (isVi ? "Bác sĩ phụ trách" : "Assigned physician");
    }

    const displayedSlots =
      slots && slots.length > 0
        ? slots
        : TIME_SLOTS.map((s) => ({
            ...s,
            availableSeats: 3,
            isFull: false,
          }));

    const hasDiscount =
      selectedPackage.originalPrice &&
      Number(selectedPackage.originalPrice) > Number(selectedPackage.price);

    return (
      <Modal
        show={isOpenPackageModal}
        onHide={() => this.setState({ isOpenPackageModal: false })}
        className="general-modal"
        centered
        size="lg"
      >
        <div className="modal-header">
          <div className="modal-title">
            <Stethoscope size={20} />
            <span>{selectedPackage.name}</span>
          </div>
          <button
            type="button"
            className="close-btn"
            aria-label="Close"
            onClick={() => this.setState({ isOpenPackageModal: false })}
          >
            <X size={18} />
          </button>
        </div>

        <div className="modal-body">
          {/* Tabs */}
          <div className="modal-tabs">
            <button
              type="button"
              className={`tab-btn ${modalActiveTab === "detail" ? "active" : ""}`}
              onClick={() => this.setState({ modalActiveTab: "detail" })}
            >
              <Info size={15} />
              <span>{isVi ? "Thông tin gói khám" : "Package Details"}</span>
            </button>
            <button
              type="button"
              className={`tab-btn ${
                modalActiveTab === "booking" ? "active" : ""
              }`}
              onClick={() => this.setState({ modalActiveTab: "booking" })}
            >
              <CalendarCheck size={15} />
              <span>{isVi ? "Đặt lịch khám ngay" : "Book Now"}</span>
            </button>
          </div>

          {modalActiveTab === "detail" ? (
            <div>
              <div className="package-detail-header">
                <div className={`modal-pkg-visual ${tone}`}>
                  <Icon
                    size={36}
                    color="#ffffff"
                    fill="rgba(255, 255, 255, 0.22)"
                    strokeWidth={1.8}
                  />
                  {selectedPackage.badge && (
                    <span className="visual-badge">{selectedPackage.badge}</span>
                  )}
                </div>

                <div className="modal-pkg-info">
                  <div className="info-facility">
                    <Building2 size={14} />
                    <span>{hospitalName}</span>
                  </div>
                  <h3 className="info-name">{selectedPackage.name}</h3>

                  <div className="info-price-row">
                    <span className="info-price">
                      {this.formatPrice(selectedPackage.price)}
                    </span>
                    {hasDiscount && (
                      <span className="info-original-price">
                        {this.formatPrice(selectedPackage.originalPrice)}
                      </span>
                    )}
                  </div>

                  <div className="info-tags">
                    {selectedPackage.category && (
                      <span className="info-tag">
                        <Tag size={12} />
                        <span>
                          {this.getCategoryLabel(selectedPackage.category)}
                        </span>
                      </span>
                    )}
                    {selectedPackage.duration && (
                      <span className="info-tag">
                        <Clock size={12} />
                        <span>
                          {selectedPackage.duration} {isVi ? "phút" : "min"}
                        </span>
                      </span>
                    )}
                    <span className="info-tag">
                      <Users size={12} />
                      <span>{this.getGenderLabel(selectedPackage.gender)}</span>
                    </span>
                    {selectedPackage.ageRange && (
                      <span className="info-tag">
                        <UserCheck size={12} />
                        <span>
                          {selectedPackage.ageRange} {isVi ? "tuổi" : "yrs"}
                        </span>
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {selectedPackage.description && (
                <div className="modal-section-block">
                  <h5>{isVi ? "Mô tả gói khám" : "Overview"}</h5>
                  <p className="modal-desc-text">
                    {selectedPackage.description}
                  </p>
                </div>
              )}

              {includedServices.length > 0 && (
                <div className="modal-section-block">
                  <h5>
                    {isVi
                      ? `Danh mục dịch vụ bao gồm (${
                          selectedPackage.itemsSummary ||
                          `${includedServices.length} hạng mục`
                        })`
                      : `Included Services (${
                          selectedPackage.itemsSummary ||
                          `${includedServices.length} items`
                        })`}
                  </h5>
                  <ul className="service-list">
                    {includedServices.map((service, idx) => (
                      <li key={idx}>
                        <CheckCircle2 size={16} />
                        <span>{service}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {(selectedPackage.requirements || selectedPackage.notes) && (
                <div className="requirement-box">
                  <div className="req-title">
                    <AlertCircle size={16} />
                    <span>
                      {isVi
                        ? "Lưu ý chuẩn bị trước khi đi khám"
                        : "Preparation Notes Before Your Visit"}
                    </span>
                  </div>
                  {selectedPackage.requirements && (
                    <div>{selectedPackage.requirements}</div>
                  )}
                  {selectedPackage.notes && <div>{selectedPackage.notes}</div>}
                </div>
              )}
            </div>
          ) : (
            <div>
              <div className="booking-summary-banner">
                <div>
                  <div className="banner-title">{selectedPackage.name}</div>
                  <div className="banner-sub">
                    {isVi ? "Bác sĩ: " : "Doctor: "}
                    <strong>{doctorBannerName}</strong> ·{" "}
                    <strong>{hospitalName}</strong>
                  </div>
                </div>
                <div className="banner-price">
                  {this.formatPrice(selectedPackage.price)}
                </div>
              </div>

              {/* Step 1: Doctor, date & slot */}
              <div className="mb-4">
                <div className="form-section-label">
                  <Calendar size={16} />
                  <span>
                    {isVi
                      ? "1. Chọn bác sĩ, ngày và khung giờ khám"
                      : "1. Select Doctor, Date & Time Slot"}
                  </span>
                </div>

                <div className="mb-3">
                  <label className="form-label small fw-bold text-muted">
                    {isVi
                      ? "Bác sĩ tiếp nhận ca khám"
                      : "Attending Physician"}
                  </label>
                  <select
                    className="form-select modal-form-control"
                    value={selectedDoctorId}
                    onChange={this.handleDoctorSelectChange}
                  >
                    <option value="auto">
                      {isVi
                        ? "Bệnh viện tự phân công bác sĩ đúng chuyên khoa (Khuyên dùng - giảm chờ đợi)"
                        : "Auto-assign on-duty specialist (Recommended - shortest wait)"}
                    </option>
                    {availableDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name}
                        {doc.specialty
                          ? isVi
                            ? ` — ${doc.specialty}`
                            : ` — ${doc.specialty}`
                          : ""}
                      </option>
                    ))}
                  </select>
                  <div className="modal-field-hint">
                    <Info size={13} />
                    <span>
                      {selectedDoctorId === "auto"
                        ? isVi
                          ? "Hệ thống tự động chọn bác sĩ còn nhiều chỗ trống nhất trong chuyên khoa tương ứng."
                          : "Automatically assigns the specialist with the best availability for your package."
                        : isVi
                        ? "Khung giờ bên dưới hiển thị đúng số chỗ còn trống của bác sĩ bạn đã chọn."
                        : "Time slots below reflect live availability for your selected physician."}
                    </span>
                  </div>
                </div>

                <div className="row g-3">
                  <div className="col-md-5">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Ngày khám" : "Appointment Date"}
                    </label>
                    <DatePicker
                      onChange={this.handleBookingDateChange}
                      className="form-control modal-form-control"
                      value={bookingDate}
                      minDate={new Date()}
                    />
                  </div>
                  <div className="col-md-7">
                    <div className="d-flex justify-content-between align-items-center mb-1">
                      <label className="form-label small fw-bold text-muted mb-0">
                        {isVi ? "Khung giờ còn chỗ" : "Available Time Slots"}
                      </label>
                      {loadingSlots && (
                        <span className="slot-loading-hint">
                          <Loader2 size={13} className="ge-spin" />
                          <span>
                            {isVi ? "Đang kiểm tra..." : "Checking..."}
                          </span>
                        </span>
                      )}
                    </div>
                    <div className="time-slots-grid">
                      {displayedSlots.map((slot) => {
                        const isSelected = selectedTimeSlot === slot.key;
                        const isFull = slot.isFull;
                        return (
                          <button
                            key={slot.key}
                            type="button"
                            disabled={isFull}
                            className={`time-slot-btn ${
                              isSelected ? "selected" : ""
                            } ${isFull ? "slot-full" : ""}`}
                            onClick={() =>
                              !isFull &&
                              this.setState({ selectedTimeSlot: slot.key })
                            }
                          >
                            <span className="slot-time">{slot.label}</span>
                            {isFull ? (
                              <span className="slot-badge full">
                                {isVi ? "Đã kín chỗ" : "Full"}
                              </span>
                            ) : (
                              <span className="slot-badge available">
                                {isVi
                                  ? `Còn ${
                                      slot.availableSeats != null
                                        ? slot.availableSeats
                                        : 3
                                    } chỗ`
                                  : `${
                                      slot.availableSeats != null
                                        ? slot.availableSeats
                                        : 3
                                    } left`}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              </div>

              {/* Step 2: Patient Info */}
              <div>
                <div className="form-section-label">
                  <UserPlus size={16} />
                  <span>
                    {isVi
                      ? "2. Thông tin bệnh nhân đặt lịch"
                      : "2. Patient Information"}
                  </span>
                </div>
                <div className="row g-3">
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Họ và tên bệnh nhân" : "Full Name"}{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control modal-form-control"
                      placeholder={
                        isVi ? "Ví dụ: Nguyễn Văn An" : "e.g., Nguyen Van An"
                      }
                      value={patientName}
                      onChange={(e) =>
                        this.setState({ patientName: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Số điện thoại" : "Phone Number"}{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control modal-form-control"
                      placeholder={
                        isVi ? "Ví dụ: 0912345678" : "e.g., 0912345678"
                      }
                      value={patientPhone}
                      onChange={(e) =>
                        this.setState({ patientPhone: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Địa chỉ Email" : "Email Address"}{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="email"
                      className="form-control modal-form-control"
                      placeholder={
                        isVi
                          ? "Email nhận mã xác nhận và kết quả"
                          : "Email for booking confirmation & results"
                      }
                      value={patientEmail}
                      onChange={(e) =>
                        this.setState({ patientEmail: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-md-6">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Giới tính" : "Gender"}
                    </label>
                    <select
                      className="form-select modal-form-control"
                      value={patientGender}
                      onChange={(e) =>
                        this.setState({ patientGender: e.target.value })
                      }
                    >
                      <option value="M">{isVi ? "Nam" : "Male"}</option>
                      <option value="F">{isVi ? "Nữ" : "Female"}</option>
                      <option value="O">{isVi ? "Khác" : "Other"}</option>
                    </select>
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-bold text-muted">
                      {isVi ? "Địa chỉ liên hệ" : "Address"}{" "}
                      <span className="text-danger">*</span>
                    </label>
                    <input
                      type="text"
                      className="form-control modal-form-control"
                      placeholder={
                        isVi
                          ? "Quận/Huyện, Tỉnh/Thành phố"
                          : "District, City / Province"
                      }
                      value={patientAddress}
                      onChange={(e) =>
                        this.setState({ patientAddress: e.target.value })
                      }
                    />
                  </div>
                  <div className="col-12">
                    <label className="form-label small fw-bold text-muted">
                      {isVi
                        ? "Lý do khám / Lưu ý thêm (không bắt buộc)"
                        : "Symptoms / Additional Notes (optional)"}
                    </label>
                    <textarea
                      className="form-control modal-form-control"
                      rows="2"
                      placeholder={
                        isVi
                          ? "Mô tả tóm tắt tiền sử bệnh hoặc yêu cầu đặc biệt..."
                          : "Brief medical history or special requests..."
                      }
                      value={patientNote}
                      onChange={(e) =>
                        this.setState({ patientNote: e.target.value })
                      }
                    ></textarea>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn-secondary-custom"
            onClick={() => this.setState({ isOpenPackageModal: false })}
          >
            {isVi ? "Đóng" : "Close"}
          </button>
          {modalActiveTab === "detail" ? (
            <button
              type="button"
              className="btn-primary-custom"
              onClick={() => this.setState({ modalActiveTab: "booking" })}
            >
              <span>
                {isVi ? "Đặt lịch khám gói này" : "Proceed to Booking"}
              </span>
              <ArrowRight size={15} />
            </button>
          ) : (
            <button
              type="button"
              className="btn-primary-custom"
              disabled={isSubmittingBooking}
              onClick={this.handleConfirmBooking}
            >
              {isSubmittingBooking ? (
                <>
                  <Loader2 size={15} className="ge-spin" />
                  <span>{isVi ? "Đang xử lý..." : "Submitting..."}</span>
                </>
              ) : (
                <>
                  <Check size={15} />
                  <span>{isVi ? "Xác nhận đặt lịch" : "Confirm Booking"}</span>
                </>
              )}
            </button>
          )}
        </div>
      </Modal>
    );
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { packages, hospitalInfo, loading, error, filters } = this.state;

    const displayedPackages = this.getFilteredPackages();
    const categories = Array.from(
      new Set(packages.map((p) => p.category).filter(Boolean))
    );
    const hasActiveFilter = Boolean(
      filters.keyword ||
        filters.category ||
        filters.gender ||
        filters.sortBy !== "featured"
    );

    const hospitalName =
      hospitalInfo?.name ||
      (isVi
        ? "Bệnh viện Đa khoa Quốc tế Life Care"
        : "Life Care International Hospital");
    const hospitalAddress =
      hospitalInfo?.address ||
      (isVi
        ? "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
        : "Hoa Hai, Ngu Hanh Son, Da Nang");
    const hospitalPhone = hospitalInfo?.phone || "1900-2805";
    const hospitalRating = hospitalInfo?.rating || "4.9";

    return (
      <div className="general-exam-page">
        <HomeHeader isShowBanner={false} />

        {/* 1. HERO BANNER ĐỒNG BỘ LIFE CARE */}
        <section className="ge-hero-banner">
          <div className="ge-hero-inner">
            <nav className="ge-breadcrumb" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={() => this.props.navigate("/home")}
              >
                <Home size={14} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <ChevronRight size={14} className="sep" />
              <span className="current">
                {isVi ? "Gói khám tổng quát" : "Health Check-Up Packages"}
              </span>
            </nav>

            <div className="ge-hero-badge">
              <ShieldCheck size={14} />
              <span>
                {isVi
                  ? "KHÁM TỔNG QUÁT · BỆNH VIỆN ĐA KHOA QUỐC TẾ LIFE CARE"
                  : "HEALTH SCREENING · LIFE CARE INTERNATIONAL HOSPITAL"}
              </span>
            </div>

            <h1 className="ge-hero-title">
              {isVi ? (
                <>
                  Gói Khám Sức Khỏe <span>Toàn Diện &amp; Minh Bạch</span>
                </>
              ) : (
                <>
                  Comprehensive <span>Health Check-Up Packages</span>
                </>
              )}
            </h1>

            <p className="ge-hero-sub">
              {isVi
                ? "Chủ động tầm soát sức khỏe định kỳ với quy trình khép kín trong 1 buổi tại Life Care — bác sĩ chuyên khoa trực tiếp đọc kết quả và bảng giá trọn gói không phát sinh."
                : "Proactive preventive screening in a single streamlined visit at Life Care — specialist physicians review every result with transparent all-inclusive pricing."}
            </p>

            <div className="ge-hero-metrics">
              <div className="metric-pill">
                <ClipboardList size={15} />
                <span>
                  {isVi
                    ? `${packages.length || 8} gói khám chuẩn y khoa`
                    : `${packages.length || 8} clinical check-up packages`}
                </span>
              </div>
              <div className="metric-pill">
                <Clock size={15} />
                <span>
                  {isVi
                    ? "Khám khép kín · Trả kết quả trong ngày"
                    : "Same-day diagnostic results"}
                </span>
              </div>
              <div className="metric-pill">
                <ShieldCheck size={15} />
                <span>
                  {isVi
                    ? "Đặt lịch 0đ · Hỗ trợ BHYT & bảo lãnh"
                    : "Free booking · Insurance supported"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. MAIN CONTENT (1480px) */}
        <main className="ge-main">
          {/* Floating Filter & Sort Panel */}
          <section className="ge-filter-panel">
            <div className="ge-filter-row">
              <div className="ge-search-box">
                <Search size={17} className="search-icon" />
                <input
                  type="text"
                  placeholder={
                    isVi
                      ? "Tìm tên gói khám, xét nghiệm, nội soi, tầm soát ung thư..."
                      : "Search packages, lab tests, endoscopy, cancer screening..."
                  }
                  value={filters.keyword}
                  onChange={(e) =>
                    this.handleFilterChange("keyword", e.target.value)
                  }
                />
                {filters.keyword && (
                  <button
                    type="button"
                    className="btn-clear-search"
                    aria-label="Clear search"
                    onClick={() => this.handleFilterChange("keyword", "")}
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              <select
                className="ge-select"
                value={filters.gender}
                onChange={(e) =>
                  this.handleFilterChange("gender", e.target.value)
                }
              >
                <option value="">
                  {isVi ? "Tất cả đối tượng" : "All genders"}
                </option>
                <option value="both">
                  {isVi ? "Dùng chung Nam & Nữ" : "Unisex (Men & Women)"}
                </option>
                <option value="female">
                  {isVi ? "Dành cho Nữ" : "Women"}
                </option>
                <option value="male">{isVi ? "Dành cho Nam" : "Men"}</option>
              </select>

              <select
                className="ge-select"
                value={filters.sortBy}
                onChange={(e) =>
                  this.handleFilterChange("sortBy", e.target.value)
                }
              >
                <option value="featured">
                  {isVi ? "Sắp xếp: Nổi bật" : "Sort: Featured"}
                </option>
                <option value="price_asc">
                  {isVi ? "Giá: Thấp đến Cao" : "Price: Low to High"}
                </option>
                <option value="price_desc">
                  {isVi ? "Giá: Cao đến Thấp" : "Price: High to Low"}
                </option>
                <option value="duration_asc">
                  {isVi ? "Thời gian khám nhanh nhất" : "Shortest Duration"}
                </option>
              </select>

              <button
                type="button"
                className={`ge-reset-btn ${hasActiveFilter ? "is-active" : ""}`}
                title={isVi ? "Đặt lại bộ lọc" : "Reset filters"}
                disabled={!hasActiveFilter}
                onClick={this.handleResetFilters}
              >
                <RotateCcw size={15} />
                <span>{isVi ? "Đặt lại" : "Reset"}</span>
              </button>
            </div>

            {categories.length > 0 && (
              <div className="ge-category-chips">
                <span className="chips-label">
                  <Tag size={13} />
                  <span>{isVi ? "Danh mục:" : "Category:"}</span>
                </span>
                <button
                  type="button"
                  className={`cat-chip ${
                    filters.category === "" ? "active" : ""
                  }`}
                  onClick={() => this.handleCategoryChipClick("")}
                >
                  {isVi ? `Tất cả (${packages.length})` : `All (${packages.length})`}
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    className={`cat-chip ${
                      filters.category === cat ? "active" : ""
                    }`}
                    onClick={() => this.handleCategoryChipClick(cat)}
                  >
                    {this.getCategoryLabel(cat)}
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Packages List Header */}
          <div className="ge-section-head">
            <div>
              <span className="section-eyebrow">
                {isVi ? "BẢNG GIÁ NIÊM YẾT TRỌN GÓI" : "TRANSPARENT PRICING"}
              </span>
              <h2>
                {hasActiveFilter
                  ? isVi
                    ? "Gói khám phù hợp với bộ lọc"
                    : "Matching Check-Up Packages"
                  : isVi
                  ? "Danh sách gói khám sức khỏe"
                  : "All Health Check-Up Packages"}
              </h2>
            </div>
            <span className="ge-count-pill">
              {isVi
                ? `Hiển thị ${displayedPackages.length} / ${packages.length} gói khám`
                : `Showing ${displayedPackages.length} of ${packages.length} packages`}
            </span>
          </div>

          {/* Packages Grid / States */}
          {loading ? (
            <div className="ge-state-box">
              <Loader2 size={32} className="ge-spin" />
              <p>
                {isVi
                  ? "Đang tải danh sách gói khám sức khỏe..."
                  : "Loading health check-up packages..."}
              </p>
            </div>
          ) : error ? (
            <div className="ge-state-box is-error">
              <AlertCircle size={32} />
              <h3>{isVi ? "Không thể tải dữ liệu" : "Failed to load data"}</h3>
              <p>{error}</p>
              <button
                type="button"
                className="btn-state-primary"
                onClick={() => this.fetchData()}
              >
                <RotateCcw size={15} />
                <span>{isVi ? "Thử lại" : "Retry"}</span>
              </button>
            </div>
          ) : displayedPackages.length > 0 ? (
            <div className="ge-packages-grid">
              {displayedPackages.map((pkg) => this.renderPackageCard(pkg))}
            </div>
          ) : (
            <div className="ge-state-box">
              <Search size={34} />
              <h3>
                {isVi
                  ? "Không tìm thấy gói khám phù hợp"
                  : "No matching packages found"}
              </h3>
              <p>
                {isVi
                  ? "Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ 8 gói khám tại Life Care."
                  : "Try another keyword or reset your filters to view all Life Care check-up packages."}
              </p>
              <button
                type="button"
                className="btn-state-primary"
                onClick={this.handleResetFilters}
              >
                <RotateCcw size={15} />
                <span>{isVi ? "Xem tất cả gói khám" : "Show all packages"}</span>
              </button>
            </div>
          )}

          {/* 3. TRUNG TÂM KHÁM TỔNG QUÁT LIFE CARE & HƯỚNG DẪN CHUẨN BỊ */}
          <section className="ge-center-card">
            <div className="center-left">
              <div className="center-eyebrow">
                <Building2 size={14} />
                <span>
                  {isVi
                    ? "TRUNG TÂM KHÁM TỔNG QUÁT LIFE CARE"
                    : "LIFE CARE HEALTH SCREENING CENTER"}
                </span>
              </div>

              <h3>{hospitalName}</h3>

              <div className="center-meta-row">
                <span>
                  <MapPin size={14} />
                  {hospitalAddress}
                </span>
                <span>
                  <Phone size={14} />
                  Hotline: <strong>{hospitalPhone}</strong>
                </span>
                <span className="rating-chip">
                  <Star size={13} fill="#f59e0b" color="#f59e0b" />
                  <strong>{hospitalRating}</strong> / 5
                </span>
              </div>

              <div className="prep-steps-grid">
                <div className="prep-step">
                  <span className="step-num">01</span>
                  <div>
                    <strong>
                      {isVi ? "Nhịn ăn 8 tiếng trước khám" : "Fast for 8 hours"}
                    </strong>
                    <p>
                      {isVi
                        ? "Chỉ uống nước lọc trước khi lấy mẫu máu buổi sáng để chỉ số đường huyết và mỡ máu chính xác."
                        : "Drink plain water only before morning blood draws for accurate glucose and lipid panels."}
                    </p>
                  </div>
                </div>

                <div className="prep-step">
                  <span className="step-num">02</span>
                  <div>
                    <strong>
                      {isVi ? "Mang CCCD / BHYT & hồ sơ cũ" : "Bring ID & prior records"}
                    </strong>
                    <p>
                      {isVi
                        ? "Hỗ trợ check-in ưu tiên tại Quầy Lễ tân Tầng 1 và đối chiếu kết quả xét nghiệm cũ nếu có."
                        : "Priority FastTrack check-in at Floor 1 Reception; bring prior lab reports for comparison."}
                    </p>
                  </div>
                </div>

                <div className="prep-step">
                  <span className="step-num">03</span>
                  <div>
                    <strong>
                      {isVi ? "Khép kín 1 buổi · Đọc kết quả trực tiếp" : "Single-visit review"}
                    </strong>
                    <p>
                      {isVi
                        ? "Điều dưỡng hướng dẫn từng trạm xét nghiệm và bác sĩ chuyên khoa tư vấn chi tiết ngay trong ngày."
                        : "Dedicated nursing guidance between stations with same-day specialist consultation."}
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="center-right">
              <div className="guidance-box">
                <span className="guidance-eyebrow">
                  {isVi ? "CHƯA CHỌN ĐƯỢC GÓI?" : "NEED HELP CHOOSING?"}
                </span>
                <h4>
                  {isVi
                    ? "Cần bác sĩ tư vấn chọn gói phù hợp độ tuổi?"
                    : "Not sure which package fits your age & needs?"}
                </h4>
                <p>
                  {isVi
                    ? "Làm bài đánh giá sức khỏe miễn phí trong 2 phút hoặc nhắn trực tiếp với bác sĩ Nội tổng quát Life Care."
                    : "Take a 2-minute free health assessment or message a Life Care General Medicine doctor directly."}
                </p>
                <div className="guidance-actions">
                  <button
                    type="button"
                    className="btn-guide-primary"
                    onClick={() =>
                      this.props.navigate("/chat-patient?doctorId=1")
                    }
                  >
                    <MessageCircle size={15} />
                    <span>
                      {isVi ? "Chat bác sĩ tư vấn" : "Chat with a Doctor"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-guide-outline"
                    onClick={() => this.props.navigate("/health-test")}
                  >
                    <ClipboardList size={15} />
                    <span>
                      {isVi ? "Làm bài test sức khỏe" : "Take Health Test"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-guide-link"
                    onClick={() =>
                      this.props.navigate("/medical-facility?tab=process")
                    }
                  >
                    <span>
                      {isVi
                        ? "Xem quy trình & chính sách BHYT tại viện"
                        : "View Hospital Process & Insurance"}
                    </span>
                    <ArrowRight size={14} />
                  </button>
                </div>
              </div>
            </div>
          </section>
        </main>

        {/* Package Detail & Booking Modal */}
        {this.renderPackageModal()}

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
    userInfo: state.user.userInfo,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    navigate: (path) => dispatch(push(path)),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(GeneralExamPage);
