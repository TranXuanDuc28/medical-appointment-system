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
  Plus,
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
import { LANGUAGE } from "../../../utils/constant";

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

const AUDIENCE_TABS = [
  { key: "all", vi: "Tất cả gói", en: "All Packages" },
  { key: "male", vi: "Nam giới", en: "Men" },
  { key: "female", vi: "Phụ nữ", en: "Women" },
  { key: "child", vi: "Trẻ em", en: "Children" },
  { key: "screening", vi: "Tầm soát chuyên sâu", en: "Specialized Screening" },
];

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

const isBestSellerPackage = (pkg) => {
  if (!pkg) return false;
  const hay = normalizeText(`${pkg.badge || ""} ${pkg.category || ""} ${pkg.name || ""}`);
  return (
    hay.includes("ban chay") ||
    hay.includes("best seller") ||
    hay.includes("tam soat ung thu") ||
    hay.includes("cancer screening")
  );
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
        audience: "all", // all | male | female | child | screening
        sortBy: "featured", // featured | price_asc | price_desc | duration_asc
      },

      // Compare Packages State (up to 3)
      compareIds: [],
      isOpenCompareModal: false,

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

  handleAudienceChange = (audience) => {
    this.setState((prev) => ({
      filters: {
        ...prev.filters,
        audience,
        category: "",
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
        audience: "all",
        sortBy: "featured",
      },
    });
  };

  handleToggleCompare = (pkg, e) => {
    if (e) e.stopPropagation();
    const isVi = this.props.language !== LANGUAGE.EN;
    this.setState((prev) => {
      const exists = prev.compareIds.includes(pkg.id);
      if (exists) {
        return {
          compareIds: prev.compareIds.filter((id) => id !== pkg.id),
        };
      }
      if (prev.compareIds.length >= 3) {
        toast.info(
          isVi
            ? "Bạn có thể so sánh tối đa 3 gói khám cùng lúc."
            : "You can compare up to 3 packages at a time."
        );
        return null;
      }
      return {
        compareIds: [...prev.compareIds, pkg.id],
      };
    });
  };

  handleClearCompare = () => {
    this.setState({ compareIds: [], isOpenCompareModal: false });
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
        isOpenCompareModal: false,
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

  getDiscountInfo = (pkg) => {
    const hasDiscount =
      pkg?.originalPrice && Number(pkg.originalPrice) > Number(pkg.price);
    const discountPct = hasDiscount
      ? Math.round(
          ((Number(pkg.originalPrice) - Number(pkg.price)) /
            Number(pkg.originalPrice)) *
            100
        )
      : 0;
    const savedAmount = hasDiscount
      ? Number(pkg.originalPrice) - Number(pkg.price)
      : 0;
    return { hasDiscount, discountPct, savedAmount };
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

  matchesAudience = (pkg, audience) => {
    if (!audience || audience === "all") return true;
    const hay = normalizeText(`${pkg.category || ""} ${pkg.name || ""}`);
    if (audience === "male") {
      return pkg.gender === "male" || pkg.gender === "both";
    }
    if (audience === "female") {
      return pkg.gender === "female" || pkg.gender === "both";
    }
    if (audience === "child") {
      return hay.includes("nhi") || hay.includes("tre em") || hay.includes("pediatric");
    }
    if (audience === "screening") {
      return (
        hay.includes("tam soat") ||
        hay.includes("ung thu") ||
        hay.includes("tim mach") ||
        hay.includes("tieu hoa") ||
        hay.includes("xuong") ||
        hay.includes("screening")
      );
    }
    return true;
  };

  getFilteredPackages = () => {
    const { packages, filters } = this.state;
    const kw = normalizeText(filters.keyword);

    const filtered = packages.filter((pkg) => {
      if (filters.category && pkg.category !== filters.category) {
        return false;
      }
      if (!this.matchesAudience(pkg, filters.audience)) {
        return false;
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

  getHeroSpotlightPackage = () => {
    const { packages } = this.state;
    if (!packages.length) return null;
    return (
      packages.find((p) => isBestSellerPackage(p)) ||
      [...packages].sort((a, b) => Number(b.price || 0) - Number(a.price || 0))[0]
    );
  };

  splitFeaturedAndOtherPackages = (list) => {
    if (list.length < 3) {
      return { featuredTiers: [], otherPackages: list };
    }

    const bestSeller =
      list.find((p) => isBestSellerPackage(p)) || list[0];
    const basicPkg =
      list.find(
        (p) =>
          p.id !== bestSeller.id &&
          (normalizeText(p.category || "") === "tong quat" ||
            normalizeText(p.badge || "").includes("tiet kiem") ||
            normalizeText(p.name || "").includes("co ban"))
      ) ||
      list.find((p) => p.id !== bestSeller.id && p.gender === "both") ||
      list.find((p) => p.id !== bestSeller.id);

    const popularSpecialty =
      list.find(
        (p) =>
          p.id !== bestSeller.id &&
          p.id !== basicPkg?.id &&
          (normalizeText(`${p.badge || ""} ${p.category || ""}`).includes("nhieu nguoi") ||
            normalizeText(`${p.category || ""}`).includes("tim mach") ||
            normalizeText(`${p.category || ""}`).includes("tieu hoa"))
      ) ||
      list.find((p) => p.id !== bestSeller.id && p.id !== basicPkg?.id);

    // Order: [Basic (Left), Best Seller (Center - Highlighted), Specialized (Right)]
    const featuredTiers = [basicPkg, bestSeller, popularSpecialty].filter(Boolean);
    const featuredIds = new Set(featuredTiers.map((p) => p.id));
    const otherPackages = list.filter((p) => !featuredIds.has(p.id));

    return { featuredTiers, otherPackages };
  };

  renderPricingTierCard = (pkg, isFeaturedCenter = false) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const services = this.parseJsonArray(pkg.includedServices);
    const previewServices = services.slice(0, 4);
    const remainingCount = Math.max(0, services.length - previewServices.length);
    const { hasDiscount, discountPct } = this.getDiscountInfo(pkg);
    const isComparing = this.state.compareIds.includes(pkg.id);

    return (
      <article
        key={pkg.id}
        className={`ge-tier-card ${isFeaturedCenter ? "is-featured" : ""} ${
          isComparing ? "is-selected-compare" : ""
        }`}
        onClick={() => this.handlePackageClick(pkg, "detail")}
      >
        {isFeaturedCenter && (
          <div className="tier-ribbon">
            <Star size={12} fill="#ffffff" color="#ffffff" />
            <span>
              {pkg.badge || (isVi ? "Phổ biến nhất" : "Most Popular")}
            </span>
          </div>
        )}

        <div className="tier-head">
          <div className="tier-head-top">
            <span className="tier-category">
              {this.getCategoryLabel(pkg.category)}
            </span>
            <div className="tier-badges">
              {!isFeaturedCenter && pkg.badge && (
                <span className="tier-badge">{pkg.badge}</span>
              )}
              {(!pkg.badge ||
                isFeaturedCenter ||
                normalizeText(pkg.badge) !==
                  normalizeText(this.getGenderLabel(pkg.gender))) && (
                <span className="tier-gender">
                  {this.getGenderLabel(pkg.gender)}
                </span>
              )}
            </div>
          </div>

          <h3 className="tier-name" title={pkg.name}>
            {pkg.name}
          </h3>
          {pkg.description && <p className="tier-desc">{pkg.description}</p>}

          <div className="tier-price-block">
            <div className="tier-price-row">
              <span className="tier-price">{this.formatPrice(pkg.price)}</span>
              {discountPct > 0 && (
                <span className="tier-discount">-{discountPct}%</span>
              )}
            </div>
            <div className="tier-price-sub">
              {hasDiscount ? (
                <span className="tier-original">
                  {this.formatPrice(pkg.originalPrice)}
                </span>
              ) : null}
              <span className="tier-unit">
                {isVi ? "Trọn gói · Không phát sinh" : "All-inclusive"}
              </span>
            </div>
          </div>

          <div className="tier-meta-row">
            {pkg.duration && (
              <span>
                <Clock size={13} />
                {pkg.duration} {isVi ? "phút" : "min"}
              </span>
            )}
            {pkg.ageRange && (
              <span>
                <Users size={13} />
                {pkg.ageRange} {isVi ? "tuổi" : "yrs"}
              </span>
            )}
            {(pkg.itemsSummary || services.length > 0) && (
              <span className="is-accent">
                <ClipboardList size={13} />
                {pkg.itemsSummary ||
                  (isVi
                    ? `${services.length} hạng mục`
                    : `${services.length} items`)}
              </span>
            )}
          </div>
        </div>

        <div className="tier-body">
          <div className="tier-checklist-title">
            {isVi ? "Hạng mục nổi bật bao gồm:" : "Key included checks:"}
          </div>
          {previewServices.length > 0 ? (
            <ul className="tier-checklist">
              {previewServices.map((item, idx) => (
                <li key={idx}>
                  <Check size={15} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tier-empty-items">
              {isVi
                ? "Bao gồm khám lâm sàng và xét nghiệm chuyên sâu theo phác đồ Life Care."
                : "Includes clinical exam and diagnostic lab tests per Life Care protocol."}
            </p>
          )}
          {remainingCount > 0 && (
            <button
              type="button"
              className="tier-more-link"
              onClick={(e) => {
                e.stopPropagation();
                this.handlePackageClick(pkg, "detail");
              }}
            >
              {isVi
                ? `+ Xem thêm ${remainingCount} hạng mục chi tiết`
                : `+ View ${remainingCount} more items`}
            </button>
          )}
        </div>

        <div className="tier-actions">
          <button
            type="button"
            className={`btn-tier-primary ${isFeaturedCenter ? "is-solid" : ""}`}
            onClick={(e) => {
              e.stopPropagation();
              this.handlePackageClick(pkg, "booking");
            }}
          >
            <span>{isVi ? "Đặt lịch gói này" : "Book This Package"}</span>
            <ArrowRight size={15} />
          </button>

          <div className="tier-secondary-row">
            <button
              type="button"
              className="btn-tier-detail"
              onClick={(e) => {
                e.stopPropagation();
                this.handlePackageClick(pkg, "detail");
              }}
            >
              {isVi ? "Xem chi tiết" : "Details"}
            </button>

            <button
              type="button"
              className={`btn-compare-toggle ${isComparing ? "is-active" : ""}`}
              onClick={(e) => this.handleToggleCompare(pkg, e)}
            >
              {isComparing ? <Check size={13} /> : <Plus size={13} />}
              <span>
                {isComparing
                  ? isVi
                    ? "Đang so sánh"
                    : "Comparing"
                  : isVi
                  ? "So sánh"
                  : "Compare"}
              </span>
            </button>
          </div>
        </div>
      </article>
    );
  };

  renderCompactPackageCard = (pkg) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const services = this.parseJsonArray(pkg.includedServices);
    const previewServices = services.slice(0, 2);
    const { hasDiscount, discountPct } = this.getDiscountInfo(pkg);
    const isComparing = this.state.compareIds.includes(pkg.id);
    const isBest = isBestSellerPackage(pkg);

    return (
      <article
        key={pkg.id}
        className={`ge-compact-card ${isBest ? "is-best" : ""} ${
          isComparing ? "is-selected-compare" : ""
        }`}
        onClick={() => this.handlePackageClick(pkg, "detail")}
      >
        <div className="compact-top">
          <span className="compact-category">
            {this.getCategoryLabel(pkg.category)}
          </span>
          <div className="compact-badges">
            {pkg.badge && (
              <span className={`compact-badge ${isBest ? "is-best" : ""}`}>
                {pkg.badge}
              </span>
            )}
            {(!pkg.badge ||
              normalizeText(pkg.badge) !==
                normalizeText(this.getGenderLabel(pkg.gender))) && (
              <span className="compact-gender">
                {this.getGenderLabel(pkg.gender)}
              </span>
            )}
          </div>
        </div>

        <h3 className="compact-name" title={pkg.name}>
          {pkg.name}
        </h3>

        {pkg.description && <p className="compact-desc">{pkg.description}</p>}

        {previewServices.length > 0 && (
          <ul className="compact-checklist">
            {previewServices.map((item, idx) => (
              <li key={idx}>
                <Check size={14} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        )}

        <div className="compact-meta">
          {pkg.duration && (
            <span>
              <Clock size={13} />
              {pkg.duration} {isVi ? "phút" : "min"}
            </span>
          )}
          {pkg.ageRange && (
            <span>
              <Users size={13} />
              {pkg.ageRange} {isVi ? "tuổi" : "yrs"}
            </span>
          )}
          {(pkg.itemsSummary || services.length > 0) && (
            <span className="is-accent">
              <ClipboardList size={13} />
              {pkg.itemsSummary ||
                (isVi
                  ? `${services.length} hạng mục`
                  : `${services.length} items`)}
            </span>
          )}
        </div>

        <div className="compact-footer">
          <div className="compact-price-wrap">
            <div className="price-row">
              <span className="price-main">{this.formatPrice(pkg.price)}</span>
              {discountPct > 0 && (
                <span className="discount-tag">-{discountPct}%</span>
              )}
            </div>
            {hasDiscount && (
              <span className="price-orig">
                {this.formatPrice(pkg.originalPrice)}
              </span>
            )}
          </div>

          <div className="compact-btns">
            <button
              type="button"
              className={`btn-compare-toggle ${isComparing ? "is-active" : ""}`}
              onClick={(e) => this.handleToggleCompare(pkg, e)}
            >
              {isComparing ? <Check size={13} /> : <Plus size={13} />}
              <span>
                {isComparing
                  ? isVi
                    ? "Đã chọn"
                    : "Added"
                  : isVi
                  ? "So sánh"
                  : "Compare"}
              </span>
            </button>

            <button
              type="button"
              className="btn-book-pill"
              onClick={(e) => {
                e.stopPropagation();
                this.handlePackageClick(pkg, "detail");
              }}
            >
              <span>{isVi ? "Đặt lịch" : "Book"}</span>
              <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </article>
    );
  };

  renderCompareBar = () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { compareIds, packages } = this.state;
    if (compareIds.length === 0) return null;

    const selectedPkgs = compareIds
      .map((id) => packages.find((p) => p.id === id))
      .filter(Boolean);

    return (
      <div className="ge-compare-bar" role="region" aria-label="Package comparison">
        <div className="compare-bar-inner">
          <div className="compare-bar-items">
            <span className="compare-bar-label">
              {isVi
                ? `So sánh (${selectedPkgs.length}/3):`
                : `Compare (${selectedPkgs.length}/3):`}
            </span>
            {selectedPkgs.map((pkg) => (
              <div key={pkg.id} className="compare-chip">
                <span className="chip-name" title={pkg.name}>
                  {pkg.name}
                </span>
                <button
                  type="button"
                  aria-label="Remove from comparison"
                  onClick={() => this.handleToggleCompare(pkg)}
                >
                  <X size={13} />
                </button>
              </div>
            ))}
            {selectedPkgs.length < 2 && (
              <span className="compare-hint">
                {isVi
                  ? "Chọn thêm ít nhất 1 gói để so sánh"
                  : "Select at least 1 more package"}
              </span>
            )}
          </div>

          <div className="compare-bar-actions">
            <button
              type="button"
              className="btn-compare-clear"
              onClick={this.handleClearCompare}
            >
              {isVi ? "Xóa tất cả" : "Clear"}
            </button>
            <button
              type="button"
              className="btn-compare-open"
              disabled={selectedPkgs.length < 2}
              onClick={() => this.setState({ isOpenCompareModal: true })}
            >
              <span>
                {isVi
                  ? `So sánh ngay (${selectedPkgs.length})`
                  : `Compare Now (${selectedPkgs.length})`}
              </span>
              <ArrowRight size={15} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  renderCompareModal = () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { isOpenCompareModal, compareIds, packages } = this.state;
    const selectedPkgs = compareIds
      .map((id) => packages.find((p) => p.id === id))
      .filter(Boolean);

    if (!isOpenCompareModal || selectedPkgs.length < 2) return null;

    return (
      <Modal
        show={isOpenCompareModal}
        onHide={() => this.setState({ isOpenCompareModal: false })}
        className="ge-compare-modal"
        centered
        size="xl"
      >
        <div className="compare-modal-header">
          <div>
            <span className="compare-eyebrow">
              {isVi ? "ĐỐI CHIẾU CHI TIẾT" : "SIDE-BY-SIDE COMPARISON"}
            </span>
            <h3>
              {isVi
                ? `So sánh ${selectedPkgs.length} gói khám sức khỏe`
                : `Comparing ${selectedPkgs.length} Check-Up Packages`}
            </h3>
          </div>
          <button
            type="button"
            className="close-btn"
            aria-label="Close"
            onClick={() => this.setState({ isOpenCompareModal: false })}
          >
            <X size={18} />
          </button>
        </div>

        <div className="compare-modal-body">
          <div className="compare-table-wrap">
            <table className="compare-table">
              <thead>
                <tr>
                  <th className="col-label">
                    {isVi ? "Tiêu chí so sánh" : "Criteria"}
                  </th>
                  {selectedPkgs.map((pkg) => {
                    const { hasDiscount, discountPct } = this.getDiscountInfo(pkg);
                    return (
                      <th key={pkg.id} className="col-pkg">
                        <div className="cmp-pkg-head">
                          <div className="cmp-pkg-top">
                            <span className="cmp-cat">
                              {this.getCategoryLabel(pkg.category)}
                            </span>
                            <button
                              type="button"
                              className="cmp-remove"
                              title={isVi ? "Bỏ khỏi so sánh" : "Remove"}
                              onClick={() => {
                                this.handleToggleCompare(pkg);
                                if (selectedPkgs.length <= 2) {
                                  this.setState({ isOpenCompareModal: false });
                                }
                              }}
                            >
                              <X size={14} />
                            </button>
                          </div>
                          <h4>{pkg.name}</h4>
                          <div className="cmp-price-row">
                            <span className="cmp-price">
                              {this.formatPrice(pkg.price)}
                            </span>
                            {discountPct > 0 && (
                              <span className="cmp-discount">-{discountPct}%</span>
                            )}
                          </div>
                          {hasDiscount && (
                            <div className="cmp-orig">
                              {this.formatPrice(pkg.originalPrice)}
                            </div>
                          )}
                          <button
                            type="button"
                            className="btn-cmp-book"
                            onClick={() => this.handlePackageClick(pkg, "booking")}
                          >
                            <span>{isVi ? "Đặt lịch ngay" : "Book Now"}</span>
                            <ArrowRight size={14} />
                          </button>
                        </div>
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td className="row-label">
                    {isVi ? "Đối tượng phù hợp" : "Target Audience"}
                  </td>
                  {selectedPkgs.map((pkg) => (
                    <td key={pkg.id}>
                      <strong>{this.getGenderLabel(pkg.gender)}</strong>
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="row-label">
                    {isVi ? "Độ tuổi khuyến nghị" : "Recommended Age"}
                  </td>
                  {selectedPkgs.map((pkg) => (
                    <td key={pkg.id}>
                      {pkg.ageRange
                        ? `${pkg.ageRange} ${isVi ? "tuổi" : "yrs"}`
                        : isVi
                        ? "Mọi độ tuổi"
                        : "All ages"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="row-label">
                    {isVi ? "Thời gian khám dự kiến" : "Estimated Duration"}
                  </td>
                  {selectedPkgs.map((pkg) => (
                    <td key={pkg.id}>
                      {pkg.duration
                        ? `${pkg.duration} ${isVi ? "phút" : "min"}`
                        : "—"}
                    </td>
                  ))}
                </tr>
                <tr>
                  <td className="row-label">
                    {isVi ? "Số lượng hạng mục" : "Included Scope"}
                  </td>
                  {selectedPkgs.map((pkg) => {
                    const items = this.parseJsonArray(pkg.includedServices);
                    return (
                      <td key={pkg.id}>
                        <span className="cmp-scope-pill">
                          {pkg.itemsSummary ||
                            (isVi
                              ? `${items.length} hạng mục`
                              : `${items.length} items`)}
                        </span>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="row-label">
                    {isVi ? "Danh mục khám & xét nghiệm" : "Included Services"}
                  </td>
                  {selectedPkgs.map((pkg) => {
                    const items = this.parseJsonArray(pkg.includedServices);
                    return (
                      <td key={pkg.id} className="cell-services">
                        <ul>
                          {items.map((srv, idx) => (
                            <li key={idx}>
                              <Check size={14} />
                              <span>{srv}</span>
                            </li>
                          ))}
                        </ul>
                      </td>
                    );
                  })}
                </tr>
                <tr>
                  <td className="row-label">
                    {isVi ? "Lưu ý chuẩn bị" : "Preparation Notes"}
                  </td>
                  {selectedPkgs.map((pkg) => (
                    <td key={pkg.id} className="cell-notes">
                      {pkg.requirements ||
                        pkg.notes ||
                        (isVi
                          ? "Nhịn ăn 8 tiếng trước khi lấy máu buổi sáng."
                          : "Fast for 8 hours before morning blood draws.")}
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </Modal>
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
                        {doc.specialty ? ` — ${doc.specialty}` : ""}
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
    const { packages, hospitalInfo, loading, error, filters, compareIds } =
      this.state;

    const displayedPackages = this.getFilteredPackages();
    const categories = Array.from(
      new Set(packages.map((p) => p.category).filter(Boolean))
    );
    const hasActiveFilter = Boolean(
      filters.keyword ||
        filters.category ||
        filters.audience !== "all" ||
        filters.sortBy !== "featured"
    );

    const showTierShowcase = !hasActiveFilter && displayedPackages.length >= 3;
    const { featuredTiers, otherPackages } = showTierShowcase
      ? this.splitFeaturedAndOtherPackages(displayedPackages)
      : { featuredTiers: [], otherPackages: displayedPackages };

    const spotlightPkg = this.getHeroSpotlightPackage();
    const spotlightServices = spotlightPkg
      ? this.parseJsonArray(spotlightPkg.includedServices).slice(0, 3)
      : [];
    const spotlightDiscount = spotlightPkg
      ? this.getDiscountInfo(spotlightPkg)
      : { hasDiscount: false, discountPct: 0 };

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
      <div
        className={`general-exam-page ${
          compareIds.length > 0 ? "has-compare-bar" : ""
        }`}
      >
        <HomeHeader isShowBanner={false} />

        {/* 1. PRICING-FIRST 2-COLUMN HERO (KHÁC HẲN /doctors & /specialty) */}
        <section className="ge-hero-banner">
          <div className="ge-hero-inner">
            <div className="ge-hero-grid">
              <div className="ge-hero-left">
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

                <span className="ge-hero-script-tagline">
                  {isVi
                    ? "Chủ động tầm soát, an tâm mỗi ngày"
                    : "Proactive screening, everyday peace of mind"}
                </span>

                <h1 className="ge-hero-title">
                  {isVi ? (
                    <>
                      Bảng Giá Gói Khám <span>Trọn Gói &amp; Minh Bạch</span>
                    </>
                  ) : (
                    <>
                      Transparent <span>Health Check-Up Packages</span>
                    </>
                  )}
                </h1>

                <p className="ge-hero-sub">
                  {isVi
                    ? "Quy trình khép kín trong 1 buổi tại Life Care Đà Nẵng — bác sĩ chuyên khoa trực tiếp đọc kết quả, niêm yết trọn gói không phát sinh và hỗ trợ so sánh nhanh giữa các gói."
                    : "Single-visit streamlined screening at Life Care Da Nang — specialist physicians review every result with transparent pricing and side-by-side package comparison."}
                </p>

                {/* Audience Segmented Selector (Text-only pills — zero icon clutter) */}
                <div className="ge-audience-wrap">
                  <span className="audience-label">
                    {isVi ? "Chọn đối tượng khám:" : "Select audience:"}
                  </span>
                  <div
                    className="ge-audience-segmented"
                    role="tablist"
                    aria-label={isVi ? "Chọn đối tượng" : "Select audience"}
                  >
                    {AUDIENCE_TABS.map((tab) => {
                      const isActive = filters.audience === tab.key;
                      return (
                        <button
                          key={tab.key}
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`aud-btn ${isActive ? "active" : ""}`}
                          onClick={() => this.handleAudienceChange(tab.key)}
                        >
                          {isVi ? tab.vi : tab.en}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Right: Elevated Best-Seller Spotlight Card */}
              {spotlightPkg && (
                <div className="ge-hero-spotlight">
                  <div className="spotlight-top">
                    <span className="spotlight-pill">
                      <Star size={12} fill="#0f766e" color="#0f766e" />
                      <span>
                        {isVi ? "Được chọn nhiều nhất" : "Most Chosen Package"}
                      </span>
                    </span>
                    {spotlightDiscount.discountPct > 0 && (
                      <span className="spotlight-save">
                        {isVi
                          ? `Tiết kiệm ${spotlightDiscount.discountPct}%`
                          : `Save ${spotlightDiscount.discountPct}%`}
                      </span>
                    )}
                  </div>

                  <h2 className="spotlight-name">{spotlightPkg.name}</h2>

                  <div className="spotlight-price-row">
                    <span className="spotlight-price">
                      {this.formatPrice(spotlightPkg.price)}
                    </span>
                    {spotlightDiscount.hasDiscount && (
                      <span className="spotlight-orig">
                        {this.formatPrice(spotlightPkg.originalPrice)}
                      </span>
                    )}
                  </div>

                  {spotlightServices.length > 0 && (
                    <ul className="spotlight-list">
                      {spotlightServices.map((srv, idx) => (
                        <li key={idx}>
                          <Check size={14} />
                          <span>{srv}</span>
                        </li>
                      ))}
                    </ul>
                  )}

                  <div className="spotlight-actions">
                    <button
                      type="button"
                      className="btn-spotlight-primary"
                      onClick={() =>
                        this.handlePackageClick(spotlightPkg, "booking")
                      }
                    >
                      <span>{isVi ? "Đặt lịch ngay" : "Book Now"}</span>
                      <ArrowRight size={15} />
                    </button>
                    <button
                      type="button"
                      className="btn-spotlight-ghost"
                      onClick={() =>
                        this.handlePackageClick(spotlightPkg, "detail")
                      }
                    >
                      {isVi
                        ? `Xem ${
                            spotlightPkg.itemsSummary || "chi tiết gói"
                          }`
                        : "View full scope"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 2. MAIN CONTENT (1480px) */}
        <main className="ge-main">
          {/* Sleek Single-Row Search & Category Toolbar */}
          <section className="ge-toolbar">
            <div className="ge-toolbar-top">
              <div className="ge-search-box">
                <Search size={16} className="search-icon" />
                <input
                  type="text"
                  placeholder={
                    isVi
                      ? "Tìm tên gói, xét nghiệm máu, nội soi, tầm soát ung thư..."
                      : "Search packages, blood panel, endoscopy, cancer screening..."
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
                    <X size={14} />
                  </button>
                )}
              </div>

              <div className="ge-toolbar-right">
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
                    {isVi ? "Thời gian nhanh nhất" : "Shortest Duration"}
                  </option>
                </select>

                {hasActiveFilter && (
                  <button
                    type="button"
                    className="ge-reset-btn"
                    onClick={this.handleResetFilters}
                  >
                    <RotateCcw size={14} />
                    <span>{isVi ? "Đặt lại" : "Reset"}</span>
                  </button>
                )}
              </div>
            </div>

            {categories.length > 0 && (
              <div className="ge-category-strip">
                <div className="ge-category-chips">
                  <button
                    type="button"
                    className={`cat-chip ${
                      filters.category === "" ? "active" : ""
                    }`}
                    onClick={() => this.handleCategoryChipClick("")}
                  >
                    {isVi
                      ? `Tất cả (${packages.length})`
                      : `All (${packages.length})`}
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
                <span className="ge-compare-tip">
                  {isVi
                    ? "Mẹo: Tích \"So sánh\" để đối chiếu 2–3 gói cạnh nhau"
                    : "Tip: Click \"Compare\" to review 2–3 packages side by side"}
                </span>
              </div>
            )}
          </section>

          {/* States / Pricing Tiers / Remaining Packages */}
          {loading ? (
            <div className="ge-state-box">
              <Loader2 size={32} className="ge-spin" />
              <p>
                {isVi
                  ? "Đang tải bảng giá gói khám sức khỏe..."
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
            <>
              {showTierShowcase && (
                <section className="ge-tiers-section">
                  <div className="ge-section-head">
                    <div>
                      <span className="section-eyebrow">
                        {isVi ? "GÓI KHÁM TIÊU BIỂU" : "FEATURED TIERS"}
                      </span>
                      <h2>
                        {isVi
                          ? "3 gói khám được đặt nhiều nhất tại Life Care"
                          : "Top 3 Most-Booked Check-Up Tiers"}
                      </h2>
                    </div>
                    <span className="ge-count-pill">
                      {isVi
                        ? "Niêm yết trọn gói · Đặt lịch 0đ"
                        : "All-inclusive · Free booking"}
                    </span>
                  </div>

                  <div className="ge-tiers-grid">
                    {featuredTiers.map((pkg, idx) =>
                      this.renderPricingTierCard(pkg, idx === 1)
                    )}
                  </div>
                </section>
              )}

              {otherPackages.length > 0 && (
                <section className="ge-other-section">
                  <div className="ge-section-head">
                    <div>
                      <span className="section-eyebrow">
                        {hasActiveFilter
                          ? isVi
                            ? "KẾT QUẢ LỌC GÓI KHÁM"
                            : "FILTERED RESULTS"
                          : isVi
                          ? "CHUYÊN BIỆT THEO ĐỘ TUỔI & NHU CẦU"
                          : "SPECIALIZED BY NEED"}
                      </span>
                      <h2>
                        {hasActiveFilter
                          ? isVi
                            ? "Các gói khám phù hợp"
                            : "Matching Check-Up Packages"
                          : isVi
                          ? "Các gói khám chuyên sâu khác"
                          : "Additional Specialized Packages"}
                      </h2>
                    </div>
                    <span className="ge-count-pill">
                      {isVi
                        ? `Hiển thị ${displayedPackages.length} / ${packages.length} gói`
                        : `Showing ${displayedPackages.length} of ${packages.length} packages`}
                    </span>
                  </div>

                  <div className="ge-compact-grid">
                    {otherPackages.map((pkg) =>
                      this.renderCompactPackageCard(pkg)
                    )}
                  </div>
                </section>
              )}
            </>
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
                  ? "Hãy thử từ khóa khác hoặc đặt lại bộ lọc để xem toàn bộ các gói khám tại Life Care."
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
                      {isVi
                        ? "Mang CCCD / BHYT & hồ sơ cũ"
                        : "Bring ID & prior records"}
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
                      {isVi
                        ? "Khép kín 1 buổi · Đọc kết quả trực tiếp"
                        : "Single-visit review"}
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

        {/* Sticky Bottom Compare Bar */}
        {this.renderCompareBar()}

        {/* Side-by-Side Comparison Modal */}
        {this.renderCompareModal()}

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
