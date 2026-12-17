import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import {
  ArrowRight,
  Building2,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronRight,
  Clock,
  CreditCard,
  ExternalLink,
  Headphones,
  HelpCircle,
  Home,
  Info,
  LifeBuoy,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  PlusCircle,
  Search,
  Send,
  UserCog,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import LoginModal from "../../Auth/LoginModal";
import { LANGUAGE } from "../../../utils";
import "./SupportPage.scss";

const normalizeText = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const SUPPORT_CATEGORIES = [
  {
    key: "SCHEDULE",
    Icon: CalendarCheck,
    titleVi: "Quản lý lịch hẹn",
    descVi: "Đổi lịch, hủy lịch, xem lịch khám & mã FastTrack",
    titleEn: "Appointments",
    descEn: "Reschedule, cancel, view visits & FastTrack codes",
    contactTopicKey: "SCHEDULE",
    tipVi:
      "Mẹo nhanh: Đổi hoặc hủy lịch hoàn toàn miễn phí trước giờ khám ít nhất 2 tiếng. Cần xử lý gấp, gọi ngay 1900-2805.",
    tipEn:
      "Quick tip: Reschedule or cancel free at least 2 hours before your visit. For urgent help, call 1900-2805.",
    stepsVi: [
      {
        title: "Xem lịch hẹn & mã Check-in FastTrack",
        desc: "Đăng nhập tài khoản bệnh nhân, chọn mục \"Lịch hẹn\" trên thanh điều hướng để kiểm tra bác sĩ, khung giờ, phòng khám và mã xác nhận.",
      },
      {
        title: "Đổi khung giờ hoặc chuyển bác sĩ",
        desc: "Hủy lịch cũ (trước 2 tiếng) và đặt lại khung giờ mong muốn, hoặc nhắn trực tiếp vào mục Chat để điều phối viên hỗ trợ giữ suất khám.",
      },
      {
        title: "Hủy lịch khám không mất phí",
        desc: "Mở chi tiết lịch hẹn sắp tới và nhấn \"Hủy lịch\". Hệ thống tự động gửi thông báo xác nhận và cập nhật trạng thái ngay lập tức.",
      },
    ],
    stepsEn: [
      {
        title: "View bookings & FastTrack check-in code",
        desc: "Sign in and open \"Appointments\" in the top bar to review your doctor, time slot, clinic room, and confirmation code.",
      },
      {
        title: "Reschedule or change doctor",
        desc: "Cancel at least 2 hours prior and pick a new slot, or message our Care Coordinator via Chat for quick assistance.",
      },
      {
        title: "Free appointment cancellation",
        desc: "Open your upcoming visit details and click Cancel. You will receive an instant confirmation.",
      },
    ],
    primaryAction: {
      labelVi: "Mở Lịch hẹn của tôi",
      labelEn: "Open My Appointments",
      Icon: CalendarCheck,
      type: "schedule",
      route: "/lich-hen",
    },
    secondaryAction: {
      labelVi: "Đặt lịch khám mới",
      labelEn: "Book New Appointment",
      Icon: PlusCircle,
      type: "route",
      route: "/specialty",
    },
  },
  {
    key: "PAYMENT",
    Icon: CreditCard,
    titleVi: "Thanh toán & BHYT",
    descVi: "VietQR, bảo lãnh viện phí, xuất hóa đơn & hoàn tiền",
    titleEn: "Payments & Insurance",
    descEn: "VietQR, health insurance, e-invoices & refunds",
    contactTopicKey: "PAYMENT",
    tipVi:
      "Life Care áp dụng Bảo hiểm Y tế (BHYT) thông tuyến toàn quốc và hỗ trợ xuất hóa đơn điện tử VAT ngay sau buổi khám.",
    tipEn:
      "Life Care accepts nationwide Health Insurance and issues electronic VAT invoices right after your visit.",
    stepsVi: [
      {
        title: "Chuyển khoản VietQR tự động",
        desc: "Quét mã VietQR khi đặt lịch hoặc tại quầy thu ngân. Hệ thống tự động đối soát và xác nhận thanh toán trong vài giây.",
      },
      {
        title: "Tiền mặt & Thẻ ngân hàng",
        desc: "Thanh toán trực tiếp bằng tiền mặt, thẻ ATM nội địa, Visa/MasterCard tại Quầy thu ngân Tầng 1.",
      },
      {
        title: "Khấu trừ BHYT & Bảo lãnh viện phí",
        desc: "Xuất trình thẻ BHYT (hoặc VNeID) cùng CCCD tại quầy tiếp đón để được tính mức hưởng và khấu trừ trực tiếp vào hóa đơn.",
      },
      {
        title: "Chính sách hoàn tiền 100%",
        desc: "Lịch đã thanh toán trước qua VietQR khi hủy hợp lệ trước giờ hẹn 2 tiếng sẽ được hoàn 100% về tài khoản ngân hàng trong 1–3 ngày làm việc.",
      },
    ],
    stepsEn: [
      {
        title: "Instant VietQR bank transfer",
        desc: "Scan the VietQR code online or at reception for automatic real-time payment confirmation.",
      },
      {
        title: "Cash & Bank cards",
        desc: "Pay directly by cash, local ATM card, or Visa/MasterCard at the Floor 1 Cashier.",
      },
      {
        title: "Health Insurance & Direct Billing",
        desc: "Present your insurance card (or VNeID) with ID at reception for direct fee deduction.",
      },
      {
        title: "100% Refund Guarantee",
        desc: "Prepaid bookings cancelled at least 2 hours ahead are refunded 100% within 1–3 business days.",
      },
    ],
    primaryAction: {
      labelVi: "Xem chính sách BHYT & viện phí",
      labelEn: "Insurance & Billing Policy",
      Icon: Building2,
      type: "route",
      route: "/medical-facility?tab=insurance",
    },
    secondaryAction: {
      labelVi: "Gửi yêu cầu hoàn tiền / hóa đơn",
      labelEn: "Request Refund / Invoice",
      Icon: Send,
      type: "contact",
    },
  },
  {
    key: "ACCOUNT",
    Icon: UserCog,
    titleVi: "Tài khoản & Hồ sơ số",
    descVi: "Đăng nhập, khôi phục mật khẩu, bảo mật hồ sơ khám",
    titleEn: "Account & Digital Records",
    descEn: "Sign in, password recovery & profile privacy",
    contactTopicKey: "ACCOUNT",
    tipVi:
      "Mọi thông tin hồ sơ bệnh án và đơn thuốc điện tử của bạn được mã hóa và bảo mật theo tiêu chuẩn y tế.",
    tipEn:
      "All your medical records and digital prescriptions are encrypted and strictly protected.",
    stepsVi: [
      {
        title: "Đăng ký & Đăng nhập tài khoản",
        desc: "Bấm nút \"Đăng nhập\" ở góc phải trên cùng, nhập email và mật khẩu để đồng bộ lịch hẹn, kết quả xét nghiệm và đơn thuốc điện tử.",
      },
      {
        title: "Cập nhật số điện thoại & thông tin cá nhân",
        desc: "Đảm bảo số điện thoại và email chính xác để nhận thông báo nhắc lịch khám và mã Check-in FastTrack kịp thời.",
      },
      {
        title: "Quên mật khẩu hoặc lỗi đăng nhập",
        desc: "Nhắn trực tiếp cho CSKH qua khung Chat hoặc gửi yêu cầu hỗ trợ để được xác minh danh tính và khôi phục quyền truy cập trong vài phút.",
      },
    ],
    stepsEn: [
      {
        title: "Sign up & Sign in",
        desc: "Click \"Sign In\" at the top-right corner with your email and password to sync appointments and prescriptions.",
      },
      {
        title: "Keep contact details updated",
        desc: "Ensure your phone number and email are accurate so you never miss appointment reminders.",
      },
      {
        title: "Forgot password or login issues",
        desc: "Message our support desk via Live Chat or submit a ticket to verify and restore access within minutes.",
      },
    ],
    primaryAction: {
      labelVi: "Chat trực tuyến với CSKH",
      labelEn: "Chat with Support",
      Icon: MessageCircle,
      type: "route",
      route: "/chat-patient",
    },
    secondaryAction: {
      labelVi: "Gửi yêu cầu hỗ trợ tài khoản",
      labelEn: "Submit Account Ticket",
      Icon: LifeBuoy,
      type: "contact",
    },
  },
  {
    key: "HOSPITAL",
    Icon: MapPin,
    titleVi: "Hướng dẫn tại viện",
    descVi: "Địa chỉ, check-in FastTrack & giấy tờ cần mang",
    titleEn: "Hospital Visit Guide",
    descEn: "Directions, FastTrack check-in & required IDs",
    contactTopicKey: "HOSPITAL",
    tipVi:
      "Địa chỉ: Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng • Giờ khám: 07:00 – 20:00 (Thứ 2 – Thứ 7) • Chủ nhật: 07:30 – 17:00 • Cấp cứu 24/7.",
    tipEn:
      "Address: Hoa Hai, Ngu Hanh Son, Da Nang • Mon–Sat: 07:00 – 20:00 • Sun: 07:30 – 17:00 • 24/7 Emergency.",
    stepsVi: [
      {
        title: "Chuẩn bị giấy tờ trước khi đến",
        desc: "Mang theo CCCD gắn chip (hoặc ứng dụng VNeID), thẻ BHYT (nếu có), mã Check-in đặt lịch online và hồ sơ/đơn thuốc cũ gần nhất.",
      },
      {
        title: "Check-in FastTrack tại Quầy Lễ tân Tầng 1",
        desc: "Đến viện trước giờ hẹn 10–15 phút, đọc số điện thoại hoặc quét mã lịch hẹn để nhận số thứ tự ưu tiên — không cần xếp hàng bốc số giấy.",
      },
      {
        title: "Di chuyển vào phòng khám chuyên khoa",
        desc: "Điều dưỡng hướng dẫn bạn lên đúng tầng chuyên khoa. Kết quả khám và đơn thuốc sau khi khám xong sẽ tự động lưu trên tài khoản Life Care.",
      },
    ],
    stepsEn: [
      {
        title: "Prepare required documents",
        desc: "Bring your ID card (or VNeID), health insurance card (if applicable), online booking code, and recent medical reports.",
      },
      {
        title: "FastTrack check-in at Floor 1 Reception",
        desc: "Arrive 10–15 minutes early and scan your booking code or share your phone number for priority access.",
      },
      {
        title: "Visit your specialist room",
        desc: "Our nurses guide you directly to your specialist room. Your diagnosis and prescription sync automatically online.",
      },
    ],
    primaryAction: {
      labelVi: "Xem chỉ đường Google Maps",
      labelEn: "Open Google Maps",
      Icon: ExternalLink,
      type: "external",
      url: "https://www.google.com/maps/search/?api=1&query=Hoa+Hai+Ngu+Hanh+Son+Da+Nang",
    },
    secondaryAction: {
      labelVi: "Xem sơ đồ & khoa phòng",
      labelEn: "View Departments & Floors",
      Icon: Building2,
      type: "route",
      route: "/medical-facility?tab=departments",
    },
  },
];

const SUPPORT_FAQS = [
  {
    id: 1,
    category: "SCHEDULE",
    qVi: "Tôi có thể hủy hoặc đổi lịch khám trước bao lâu?",
    aVi: "Bạn có thể đổi hoặc hủy lịch khám hoàn toàn miễn phí trước giờ hẹn ít nhất 2 tiếng ngay trong mục Lịch hẹn hoặc gọi tổng đài 1900-2805 để được điều phối hỗ trợ nhanh.",
    qEn: "How far in advance can I cancel or reschedule an appointment?",
    aEn: "You can reschedule or cancel free of charge at least 2 hours before your slot in My Appointments or via Hotline 1900-2805.",
  },
  {
    id: 2,
    category: "HOSPITAL",
    qVi: "Tôi cần mang theo giấy tờ gì khi đến khám tại Bệnh viện Life Care?",
    aVi: "Khi đến Bệnh viện Đa khoa Quốc tế Life Care (Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng), bạn vui lòng mang theo CCCD gắn chip (hoặc VNeID), thẻ BHYT (nếu khám BHYT), mã Check-in FastTrack và các hồ sơ/đơn thuốc cũ gần nhất nếu có.",
    qEn: "What documents should I bring to my appointment?",
    aEn: "Please bring your ID card (or VNeID), health insurance card (if applicable), your FastTrack check-in code, and any recent prescriptions or lab reports.",
  },
  {
    id: 3,
    category: "SCHEDULE",
    qVi: "Làm sao để xem lại lịch sử khám bệnh và đơn thuốc điện tử?",
    aVi: "Sau khi đăng nhập tài khoản bệnh nhân, bạn bấm vào mục \"Lịch hẹn\" trên thanh điều hướng để xem toàn bộ lịch hẹn sắp tới, kết quả khám, chẩn đoán của bác sĩ và đơn thuốc điện tử đã lưu.",
    qEn: "How do I view my medical appointment history and prescriptions?",
    aEn: "Sign in and open \"Appointments\" in the top bar to view upcoming bookings, doctor diagnoses, and saved digital prescriptions.",
  },
  {
    id: 4,
    category: "PAYMENT",
    qVi: "Life Care hỗ trợ những hình thức thanh toán nào?",
    aVi: "Life Care hỗ trợ thanh toán linh hoạt bằng Chuyển khoản VietQR tự động xác nhận ngay, Tiền mặt tại quầy thu ngân, thẻ ngân hàng và khấu trừ trực tiếp Bảo hiểm Y tế (BHYT) thông tuyến toàn quốc.",
    qEn: "Which payment methods does Life Care accept?",
    aEn: "We accept instant VietQR bank transfers, cash at the cashier, bank cards, and nationwide health insurance deductions.",
  },
  {
    id: 5,
    category: "PAYMENT",
    qVi: "Chính sách hoàn tiền khi hủy lịch đã thanh toán trước như thế nào?",
    aVi: "Nếu bạn đã chuyển khoản trước qua VietQR và hủy lịch hợp lệ trước 2 tiếng, Life Care sẽ hoàn 100% chi phí về tài khoản ngân hàng của bạn trong vòng 1–3 ngày làm việc.",
    qEn: "What is the refund policy for prepaid cancellations?",
    aEn: "Valid cancellations made at least 2 hours in advance receive a 100% refund back to your bank account within 1–3 business days.",
  },
  {
    id: 6,
    category: "ACCOUNT",
    qVi: "Tôi quên mật khẩu hoặc muốn cập nhật số điện thoại, địa chỉ thì làm thế nào?",
    aVi: "Bạn có thể nhấn \"Gửi yêu cầu hỗ trợ\" bên phải hoặc nhắn trực tiếp vào mục Chat để bộ phận CSKH Life Care xác minh thông tin và cấp lại quyền truy cập nhanh chóng trong vài phút.",
    qEn: "How can I reset my password or update personal details?",
    aEn: "Click \"Submit Support Request\" on the right or reach out via Live Chat so our team can verify your account and update your details promptly.",
  },
  {
    id: 7,
    category: "HOSPITAL",
    qVi: "Quy trình Check-in FastTrack và theo dõi hàng đợi số diễn ra ra sao?",
    aVi: "Khi đến Quầy Lễ tân Tầng 1, bạn chỉ cần xuất trình mã QR trong mục Vé khám hoặc đọc số điện thoại đặt lịch để nhận số thứ tự ưu tiên. Bạn có thể theo dõi số người chờ phía trước và thời gian dự kiến vào phòng trực tiếp trên mục Vé khám.",
    qEn: "How does FastTrack check-in and live queue tracking work?",
    aEn: "Present your QR ticket or phone number at Floor 1 Reception to enter the priority queue. You can track the number of patients ahead and estimated wait time live on the Smart Ticket page.",
  },
];

const QUICK_SEARCH_CHIPS = [
  { vi: "Hủy lịch khám", en: "Cancel appointment" },
  { vi: "BHYT", en: "Insurance" },
  { vi: "VietQR", en: "VietQR" },
  { vi: "FastTrack", en: "FastTrack" },
  { vi: "Lịch sử khám", en: "History" },
];

const TOPIC_OPTIONS = [
  { key: "SCHEDULE", vi: "Quản lý lịch hẹn", en: "Appointments" },
  { key: "PAYMENT", vi: "Thanh toán & Hoàn tiền", en: "Payments & Refunds" },
  { key: "ACCOUNT", vi: "Tài khoản & Hồ sơ số", en: "Account & Records" },
  { key: "HOSPITAL", vi: "Hướng dẫn tại viện", en: "Hospital Visit Guide" },
  { key: "OTHER", vi: "Vấn đề khác", en: "Other inquiry" },
];

class SupportPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchTerm: "",
      faqFilterCat: "ALL",
      activeTopicKey: null,
      modalFaqId: null,
      expandedFaqId: 1,

      // Login modal for protected quick actions
      showLoginModal: false,
      pendingRoute: null,

      // Contact support modal
      showContactModal: false,
      contactName: "",
      contactPhone: "",
      contactTopicKey: "SCHEDULE",
      contactMessage: "",
      isSubmitting: false,
      submittedTicket: null,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    this.prefillContactFromPatient();
  }

  componentDidUpdate(prevProps) {
    if (!prevProps.patientInfo && this.props.patientInfo) {
      this.prefillContactFromPatient();
    }
  }

  prefillContactFromPatient = () => {
    const { patientInfo } = this.props;
    if (patientInfo) {
      const fullName = `${patientInfo.lastName || ""} ${
        patientInfo.firstName || ""
      }`.trim();
      this.setState({
        contactName: fullName || patientInfo.name || "",
        contactPhone: patientInfo.phoneNumber || "",
      });
    }
  };

  handleSelectCategory = (catKey) => {
    this.setState({
      activeTopicKey: catKey,
      modalFaqId: null,
    });
  };

  handleTopicAction = (action, topicObj) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (!action) return;

    if (action.type === "external" && action.url) {
      window.open(action.url, "_blank", "noopener,noreferrer");
      return;
    }

    if (action.type === "contact") {
      this.setState({
        activeTopicKey: null,
        showContactModal: true,
        submittedTicket: null,
        contactTopicKey: topicObj ? topicObj.contactTopicKey : "SCHEDULE",
      });
      return;
    }

    if (action.type === "schedule") {
      if (!(this.props.isLoggedInPatient && this.props.patientInfo)) {
        toast.info(
          isVi
            ? "Vui lòng đăng nhập để xem danh sách lịch hẹn của bạn."
            : "Please sign in to view your appointments."
        );
        this.setState({
          activeTopicKey: null,
          showLoginModal: true,
          pendingRoute: action.route,
        });
        return;
      }
      this.setState({ activeTopicKey: null });
      this.props.history.push(action.route);
      return;
    }

    if (action.route) {
      this.setState({ activeTopicKey: null });
      this.props.history.push(action.route);
    }
  };

  handleLoginSuccess = () => {
    const target = this.state.pendingRoute;
    this.setState({ showLoginModal: false, pendingRoute: null }, () => {
      if (target && this.props.history) {
        this.props.history.push(target);
      }
    });
  };

  toggleFaq = (id) => {
    this.setState((prev) => ({
      expandedFaqId: prev.expandedFaqId === id ? null : id,
    }));
  };

  handleContactSubmit = (e) => {
    e.preventDefault();
    const isVi = this.props.language !== LANGUAGE.EN;
    const { contactName, contactPhone, contactMessage, contactTopicKey } =
      this.state;

    if (!contactName.trim() || !contactPhone.trim() || !contactMessage.trim()) {
      toast.warning(
        isVi
          ? "Vui lòng điền đầy đủ họ tên, số điện thoại và nội dung cần hỗ trợ!"
          : "Please enter your full name, phone number, and inquiry details!"
      );
      return;
    }

    const topicOption =
      TOPIC_OPTIONS.find((t) => t.key === contactTopicKey) || TOPIC_OPTIONS[0];

    this.setState({ isSubmitting: true });
    setTimeout(() => {
      const code = "SUP-" + Math.floor(100000 + Math.random() * 900000);
      this.setState({
        isSubmitting: false,
        submittedTicket: {
          code,
          name: contactName.trim(),
          phone: contactPhone.trim(),
          topic: isVi ? topicOption.vi : topicOption.en,
        },
        contactMessage: "",
      });
      toast.success(
        isVi
          ? "Đã gửi yêu cầu hỗ trợ thành công! Đội ngũ Life Care sẽ liên hệ sớm nhất."
          : "Support request submitted! Our Life Care team will contact you shortly."
      );
    }, 450);
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      searchTerm,
      faqFilterCat,
      activeTopicKey,
      modalFaqId,
      expandedFaqId,
      showLoginModal,
      showContactModal,
      contactName,
      contactPhone,
      contactTopicKey,
      contactMessage,
      isSubmitting,
      submittedTicket,
    } = this.state;

    const normTerm = normalizeText(searchTerm);

    const filteredFaqs = SUPPORT_FAQS.filter((faq) => {
      if (faqFilterCat !== "ALL" && faq.category !== faqFilterCat) {
        return false;
      }
      if (!normTerm) return true;
      const hay = normalizeText(
        `${faq.qVi} ${faq.aVi} ${faq.qEn} ${faq.aEn}`
      );
      return hay.includes(normTerm);
    });

    const activeTopicObj = SUPPORT_CATEGORIES.find(
      (c) => c.key === activeTopicKey
    );
    const activeTopicFaqs = activeTopicObj
      ? SUPPORT_FAQS.filter((f) => f.category === activeTopicObj.key)
      : [];

    return (
      <div className="support-page-wrapper">
        <HomeHeader isShowBanner={false} />

        {/* 1. HERO BANNER ĐỒNG BỘ LIFE CARE */}
        <section className="sp-hero-banner">
          <div className="sp-hero-inner">
            <nav className="sp-breadcrumb" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={() => this.props.history.push("/home")}
              >
                <Home size={14} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <ChevronRight size={14} className="sep" />
              <span className="current">
                {isVi ? "Trung tâm hỗ trợ" : "Help Center"}
              </span>
            </nav>

            <div className="sp-hero-badge">
              <HelpCircle size={14} />
              <span>
                {isVi
                  ? "TRUNG TÂM HỖ TRỢ BỆNH NHÂN · LIFE CARE"
                  : "PATIENT HELP CENTER · LIFE CARE"}
              </span>
            </div>

            <h1 className="sp-hero-title">
              {isVi ? (
                <>
                  Chúng tôi có thể <span>hỗ trợ gì cho bạn?</span>
                </>
              ) : (
                <>
                  How can we <span>help you today?</span>
                </>
              )}
            </h1>

            <p className="sp-hero-sub">
              {isVi
                ? "Tra cứu nhanh hướng dẫn đặt lịch, thanh toán VietQR, chính sách BHYT, check-in FastTrack hoặc kết nối trực tiếp với đội ngũ chăm sóc bệnh nhân 24/7."
                : "Find quick guides on appointments, VietQR payments, health insurance, FastTrack check-in, or connect directly with our 24/7 patient support desk."}
            </p>
          </div>
        </section>

        {/* 2. MAIN CONTENT 1480px */}
        <main className="support-page-main">
          {/* Floating Search Bar */}
          <section className="sp-search-card">
            <div className="sp-search-input-wrap">
              <Search size={18} className="search-icon" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => this.setState({ searchTerm: e.target.value })}
                placeholder={
                  isVi
                    ? "Nhập từ khóa cần tìm (VD: hủy lịch, BHYT, hoàn tiền, VietQR, giấy tờ đi khám)..."
                    : "Search keywords (e.g., cancel, insurance, refund, VietQR, documents)..."
                }
              />
              {searchTerm && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => this.setState({ searchTerm: "" })}
                  aria-label="Clear search"
                >
                  <X size={15} />
                </button>
              )}
            </div>

            <div className="sp-quick-chips">
              <span className="chips-label">
                {isVi ? "Tìm nhanh:" : "Popular:"}
              </span>
              {QUICK_SEARCH_CHIPS.map((chip) => {
                const label = isVi ? chip.vi : chip.en;
                const isActive =
                  normalizeText(searchTerm) === normalizeText(label);
                return (
                  <button
                    key={chip.vi}
                    type="button"
                    className={`quick-chip ${isActive ? "active" : ""}`}
                    onClick={() =>
                      this.setState({ searchTerm: isActive ? "" : label })
                    }
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* 2-COLUMN WORKSPACE */}
          <div className="sp-two-col-layout">
            {/* LEFT COLUMN: 4 Topics + FAQ */}
            <div className="sp-left-col">
              {/* 4 Categories Grid */}
              <section className="sp-section-block">
                <div className="sp-section-head">
                  <div>
                    <span className="eyebrow">
                      {isVi ? "HƯỚNG DẪN THEO CHỦ ĐỀ" : "BROWSE BY TOPIC"}
                    </span>
                    <h2>
                      {isVi
                        ? "Bạn cần hỗ trợ vấn đề gì?"
                        : "What can we help you with?"}
                    </h2>
                  </div>
                </div>

                <div className="topics-grid-2x2">
                  {SUPPORT_CATEGORIES.map((cat) => {
                    const Icon = cat.Icon;
                    const stepsCount = (isVi ? cat.stepsVi : cat.stepsEn).length;
                    return (
                      <button
                        type="button"
                        key={cat.key}
                        className="topic-tile"
                        onClick={() => this.handleSelectCategory(cat.key)}
                      >
                        <div className="tile-top-row">
                          <span className="tile-icon-box">
                            <Icon size={22} strokeWidth={1.85} />
                          </span>
                          <span className="tile-step-pill">
                            {isVi
                              ? `${stepsCount} hướng dẫn`
                              : `${stepsCount} guides`}
                          </span>
                        </div>
                        <div className="tile-title">
                          {isVi ? cat.titleVi : cat.titleEn}
                        </div>
                        <div className="tile-desc">
                          {isVi ? cat.descVi : cat.descEn}
                        </div>
                        <span className="tile-read-more">
                          <span>
                            {isVi ? "Xem hướng dẫn chi tiết" : "View guide"}
                          </span>
                          <ArrowRight size={14} />
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* FAQ Accordion Section */}
              <section className="sp-section-block sp-faq-card">
                <div className="sp-faq-top">
                  <div>
                    <span className="eyebrow">
                      {isVi ? "GIẢI ĐÁP NHANH" : "QUICK ANSWERS"}
                    </span>
                    <h2>
                      {isVi
                        ? "Câu hỏi thường gặp"
                        : "Frequently Asked Questions"}
                    </h2>
                  </div>
                  <span className="faq-count-pill">
                    {isVi
                      ? `${filteredFaqs.length} câu hỏi`
                      : `${filteredFaqs.length} items`}
                  </span>
                </div>

                {/* FAQ Category Tabs */}
                <div className="sp-faq-tabs">
                  <button
                    type="button"
                    className={`faq-tab ${
                      faqFilterCat === "ALL" ? "active" : ""
                    }`}
                    onClick={() => this.setState({ faqFilterCat: "ALL" })}
                  >
                    {isVi ? "Tất cả" : "All"}
                  </button>
                  {SUPPORT_CATEGORIES.map((cat) => (
                    <button
                      key={cat.key}
                      type="button"
                      className={`faq-tab ${
                        faqFilterCat === cat.key ? "active" : ""
                      }`}
                      onClick={() => this.setState({ faqFilterCat: cat.key })}
                    >
                      {isVi ? cat.titleVi : cat.titleEn}
                    </button>
                  ))}
                </div>

                {filteredFaqs.length > 0 ? (
                  <div className="faq-list">
                    {filteredFaqs.map((faq) => {
                      const isOpen = expandedFaqId === faq.id;
                      return (
                        <div
                          key={faq.id}
                          className={`faq-row ${isOpen ? "open" : ""}`}
                        >
                          <button
                            type="button"
                            className="faq-trigger"
                            onClick={() => this.toggleFaq(faq.id)}
                          >
                            <span>{isVi ? faq.qVi : faq.qEn}</span>
                            <ChevronDown size={17} className="faq-arrow" />
                          </button>
                          {isOpen && (
                            <div className="faq-content">
                              <p>{isVi ? faq.aVi : faq.aEn}</p>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="faq-empty">
                    <Search size={28} />
                    <p>
                      {isVi
                        ? "Không tìm thấy câu hỏi phù hợp. Bạn có thể gửi yêu cầu trực tiếp để đội ngũ Life Care hỗ trợ ngay."
                        : "No matching questions found. You can submit a request directly for prompt assistance."}
                    </p>
                    <button
                      type="button"
                      className="btn-reset-faq"
                      onClick={() =>
                        this.setState({ searchTerm: "", faqFilterCat: "ALL" })
                      }
                    >
                      {isVi ? "Xem tất cả câu hỏi" : "Show all questions"}
                    </button>
                  </div>
                )}
              </section>
            </div>

            {/* RIGHT STICKY SIDEBAR: Direct Support Channels & Hospital Info */}
            <aside className="sp-right-col">
              <div className="sp-sidebar-card is-highlight">
                <div className="side-head">
                  <span className="side-icon-badge">
                    <Headphones size={20} />
                  </span>
                  <div>
                    <h3>
                      {isVi
                        ? "Kênh hỗ trợ trực tiếp 24/7"
                        : "24/7 Direct Support"}
                    </h3>
                    <p>
                      {isVi
                        ? "Đội ngũ CSKH Life Care luôn sẵn sàng đồng hành"
                        : "Our patient care team is ready to assist you"}
                    </p>
                  </div>
                </div>

                <div className="side-channel-list">
                  <a href="tel:19002805" className="side-channel-item">
                    <span className="ch-icon">
                      <Phone size={17} />
                    </span>
                    <span className="ch-text">
                      <small>{isVi ? "Tổng đài 24/7" : "24/7 Hotline"}</small>
                      <strong>1900-2805</strong>
                    </span>
                    <ChevronRight size={15} className="ch-arrow" />
                  </a>

                  <button
                    type="button"
                    className="side-channel-item"
                    onClick={() => this.props.history.push("/chat-patient")}
                  >
                    <span className="ch-icon">
                      <MessageCircle size={17} />
                    </span>
                    <span className="ch-text">
                      <small>
                        {isVi ? "Tư vấn trực tuyến" : "Live Messaging"}
                      </small>
                      <strong>
                        {isVi ? "Chat cùng bác sĩ & CSKH" : "Live Chat Support"}
                      </strong>
                    </span>
                    <ChevronRight size={15} className="ch-arrow" />
                  </button>

                  <a
                    href="mailto:support@lifecare.vn"
                    className="side-channel-item"
                  >
                    <span className="ch-icon">
                      <Mail size={17} />
                    </span>
                    <span className="ch-text">
                      <small>{isVi ? "Email hỗ trợ" : "Support Email"}</small>
                      <strong>support@lifecare.vn</strong>
                    </span>
                    <ChevronRight size={15} className="ch-arrow" />
                  </a>
                </div>

                <button
                  type="button"
                  className="btn-contact-support-main"
                  onClick={() =>
                    this.setState({
                      showContactModal: true,
                      submittedTicket: null,
                    })
                  }
                >
                  <Send size={15} />
                  <span>
                    {isVi ? "Gửi yêu cầu hỗ trợ" : "Submit Support Request"}
                  </span>
                </button>
              </div>

              <div className="sp-sidebar-card">
                <h4 className="info-card-title">
                  {isVi
                    ? "Tiếp đón tại Bệnh viện Life Care"
                    : "Life Care Hospital Reception"}
                </h4>

                <div className="hospital-info-rows">
                  <div className="h-info-row">
                    <MapPin size={16} />
                    <span>
                      {isVi
                        ? "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
                        : "Hoa Hai, Ngu Hanh Son, Da Nang"}
                    </span>
                  </div>
                  <div className="h-info-row">
                    <Clock size={16} />
                    <div>
                      <div>
                        {isVi
                          ? "Thứ 2 – Thứ 7: 07:00 – 20:00"
                          : "Mon – Sat: 07:00 – 20:00"}
                      </div>
                      <div>
                        {isVi
                          ? "Chủ nhật: 07:30 – 17:00 · Cấp cứu 24/7"
                          : "Sunday: 07:30 – 17:00 · 24/7 ER"}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="hospital-info-actions">
                  <a
                    href="https://www.google.com/maps/search/?api=1&query=Hoa+Hai+Ngu+Hanh+Son+Da+Nang"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-side-outline"
                  >
                    <ExternalLink size={14} />
                    <span>{isVi ? "Mở bản đồ" : "Google Maps"}</span>
                  </a>
                  <button
                    type="button"
                    className="btn-side-outline"
                    onClick={() =>
                      this.props.history.push("/medical-facility?tab=process")
                    }
                  >
                    <Building2 size={14} />
                    <span>{isVi ? "Quy trình tại viện" : "Visit Guide"}</span>
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </main>

        {/* Topic Detailed Guide Modal */}
        <Modal
          show={Boolean(activeTopicObj)}
          onHide={() => this.setState({ activeTopicKey: null })}
          centered
          size="lg"
          className="support-topic-modal"
        >
          {activeTopicObj && (
            <>
              <div className="topic-modal-header">
                <div className="topic-modal-title-wrap">
                  <div className="topic-modal-icon-badge">
                    <activeTopicObj.Icon size={22} />
                  </div>
                  <div>
                    <h3>
                      {isVi ? activeTopicObj.titleVi : activeTopicObj.titleEn}
                    </h3>
                    <p>
                      {isVi ? activeTopicObj.descVi : activeTopicObj.descEn}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className="btn-close-x"
                  onClick={() => this.setState({ activeTopicKey: null })}
                  aria-label="Close"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="topic-modal-body">
                <div className="guide-section-label">
                  {isVi ? "Hướng dẫn chi tiết" : "Step-by-step guide"}
                </div>
                <div className="guide-steps-list">
                  {(isVi ? activeTopicObj.stepsVi : activeTopicObj.stepsEn).map(
                    (step, idx) => (
                      <div className="guide-step-item" key={idx}>
                        <div className="step-num">{idx + 1}</div>
                        <div className="step-text">
                          <div className="step-title">{step.title}</div>
                          <div className="step-desc">{step.desc}</div>
                        </div>
                      </div>
                    )
                  )}
                </div>

                <div className="guide-tip-box">
                  <Info size={17} />
                  <span>
                    {isVi ? activeTopicObj.tipVi : activeTopicObj.tipEn}
                  </span>
                </div>

                {activeTopicFaqs.length > 0 && (
                  <div className="modal-related-faqs">
                    <div className="guide-section-label">
                      {isVi ? "Câu hỏi liên quan" : "Related questions"}
                    </div>
                    <div className="modal-faq-list">
                      {activeTopicFaqs.map((faq) => {
                        const isOpen = modalFaqId === faq.id;
                        return (
                          <div
                            key={faq.id}
                            className={`modal-faq-item ${isOpen ? "open" : ""}`}
                          >
                            <button
                              type="button"
                              className="modal-faq-trigger"
                              onClick={() =>
                                this.setState((prev) => ({
                                  modalFaqId:
                                    prev.modalFaqId === faq.id ? null : faq.id,
                                }))
                              }
                            >
                              <span>{isVi ? faq.qVi : faq.qEn}</span>
                              <ChevronDown size={16} />
                            </button>
                            {isOpen && (
                              <div className="modal-faq-answer">
                                {isVi ? faq.aVi : faq.aEn}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="topic-modal-actions">
                  <button
                    type="button"
                    className="btn-topic-primary"
                    onClick={() =>
                      this.handleTopicAction(
                        activeTopicObj.primaryAction,
                        activeTopicObj
                      )
                    }
                  >
                    <activeTopicObj.primaryAction.Icon size={16} />
                    <span>
                      {isVi
                        ? activeTopicObj.primaryAction.labelVi
                        : activeTopicObj.primaryAction.labelEn}
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-topic-secondary"
                    onClick={() =>
                      this.handleTopicAction(
                        activeTopicObj.secondaryAction,
                        activeTopicObj
                      )
                    }
                  >
                    <activeTopicObj.secondaryAction.Icon size={16} />
                    <span>
                      {isVi
                        ? activeTopicObj.secondaryAction.labelVi
                        : activeTopicObj.secondaryAction.labelEn}
                    </span>
                  </button>
                </div>
              </div>
            </>
          )}
        </Modal>

        {/* Contact Support Modal (100% VI/EN) */}
        <Modal
          show={showContactModal}
          onHide={() => this.setState({ showContactModal: false })}
          centered
          className="support-contact-modal"
        >
          <div className="contact-modal-header">
            <div>
              <h3>
                {isVi ? "Liên hệ hỗ trợ Life Care" : "Contact Life Care Support"}
              </h3>
              <p>
                {isVi
                  ? "Hotline 24/7: 1900-2805 • Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
                  : "24/7 Hotline: 1900-2805 • Hoa Hai, Ngu Hanh Son, Da Nang"}
              </p>
            </div>
            <button
              type="button"
              className="btn-close-x"
              onClick={() => this.setState({ showContactModal: false })}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>

          <div className="contact-modal-body">
            {submittedTicket ? (
              <div className="ticket-success">
                <div className="ok-circle">
                  <Check size={28} />
                </div>
                <h4>
                  {isVi
                    ? "Đã tiếp nhận yêu cầu hỗ trợ!"
                    : "Support Request Received!"}
                </h4>
                <p>
                  {isVi ? (
                    <>
                      Mã yêu cầu của bạn là{" "}
                      <strong>{submittedTicket.code}</strong>. Nhân viên CSKH
                      Life Care sẽ liên hệ số{" "}
                      <strong>{submittedTicket.phone}</strong> trong ít phút.
                    </>
                  ) : (
                    <>
                      Your reference ticket is{" "}
                      <strong>{submittedTicket.code}</strong>. Our Life Care
                      support team will call{" "}
                      <strong>{submittedTicket.phone}</strong> shortly.
                    </>
                  )}
                </p>
                <button
                  type="button"
                  className="btn-close-ok"
                  onClick={() => this.setState({ showContactModal: false })}
                >
                  {isVi ? "Đóng" : "Close"}
                </button>
              </div>
            ) : (
              <>
                <div className="quick-channels">
                  <a href="tel:19002805" className="channel-chip">
                    <Phone size={14} />
                    <span>{isVi ? "Gọi 1900-2805" : "Call 1900-2805"}</span>
                  </a>
                  <button
                    type="button"
                    className="channel-chip"
                    onClick={() => {
                      this.setState({ showContactModal: false });
                      this.props.history.push("/chat-patient");
                    }}
                  >
                    <MessageCircle size={14} />
                    <span>{isVi ? "Chat trực tuyến" : "Live Chat"}</span>
                  </button>
                  <a href="mailto:support@lifecare.vn" className="channel-chip">
                    <Mail size={14} />
                    <span>support@lifecare.vn</span>
                  </a>
                </div>

                <form
                  onSubmit={this.handleContactSubmit}
                  className="support-form"
                >
                  <div className="form-row-2">
                    <div className="f-group">
                      <label>{isVi ? "Họ và tên *" : "Full Name *"}</label>
                      <input
                        type="text"
                        placeholder={
                          isVi ? "Nhập họ tên của bạn" : "Enter your full name"
                        }
                        value={contactName}
                        onChange={(e) =>
                          this.setState({ contactName: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="f-group">
                      <label>
                        {isVi ? "Số điện thoại *" : "Phone Number *"}
                      </label>
                      <input
                        type="tel"
                        placeholder={
                          isVi ? "Nhập SĐT liên hệ" : "Enter contact phone"
                        }
                        value={contactPhone}
                        onChange={(e) =>
                          this.setState({ contactPhone: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="f-group">
                    <label>
                      {isVi ? "Chủ đề cần hỗ trợ" : "Support Topic"}
                    </label>
                    <select
                      value={contactTopicKey}
                      onChange={(e) =>
                        this.setState({ contactTopicKey: e.target.value })
                      }
                    >
                      {TOPIC_OPTIONS.map((opt) => (
                        <option key={opt.key} value={opt.key}>
                          {isVi ? opt.vi : opt.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="f-group">
                    <label>
                      {isVi ? "Nội dung chi tiết *" : "Details *"}
                    </label>
                    <textarea
                      rows="3"
                      placeholder={
                        isVi
                          ? "Mô tả vấn đề bạn đang gặp phải để Life Care hỗ trợ nhanh nhất..."
                          : "Describe your issue so our team can assist you promptly..."
                      }
                      value={contactMessage}
                      onChange={(e) =>
                        this.setState({ contactMessage: e.target.value })
                      }
                      required
                    />
                  </div>

                  <button
                    type="submit"
                    className="btn-submit-req"
                    disabled={isSubmitting}
                  >
                    <Send size={15} />
                    <span>
                      {isSubmitting
                        ? isVi
                          ? "Đang gửi..."
                          : "Submitting..."
                        : isVi
                        ? "Gửi yêu cầu hỗ trợ"
                        : "Submit Request"}
                    </span>
                  </button>
                </form>
              </>
            )}
          </div>
        </Modal>

        {showLoginModal && (
          <LoginModal
            onClose={() =>
              this.setState({ showLoginModal: false, pendingRoute: null })
            }
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  isLoggedInPatient: state.patient.isLoggedInPatient,
  patientInfo: state.patient.patientInfo,
});

export default withRouter(connect(mapStateToProps)(SupportPage));
