import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { Modal } from "react-bootstrap";
import { toast } from "react-toastify";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import { LANGUAGE } from "../../../utils";
import "./SupportPage.scss";

const CalendarIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <rect
      x="3"
      y="4.5"
      width="18"
      height="16.5"
      rx="2.5"
      stroke="#0f766e"
      strokeWidth="1.8"
    />
    <path
      d="M8 2.8V6M16 2.8V6M3.5 9.5H20.5"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <path
      d="M8.5 14H12.5M8.5 17H15.5"
      stroke="#0f766e"
      strokeWidth="1.6"
      strokeLinecap="round"
    />
  </svg>
);

const CardIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <rect
      x="2.8"
      y="5"
      width="18.4"
      height="14"
      rx="2.5"
      stroke="#0f766e"
      strokeWidth="1.8"
    />
    <path d="M3 9.8H21" stroke="#0f766e" strokeWidth="1.8" />
    <path
      d="M6.8 14.8H11"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const UserIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="8" r="3.6" stroke="#0f766e" strokeWidth="1.8" />
    <path
      d="M5 19.5C5 16.2 8.1 14 12 14C15.9 14 19 16.2 19 19.5"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const PinIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <path
      d="M12 20.5C12 20.5 18 14.8 18 10C18 6.7 15.3 4 12 4C8.7 4 6 6.7 6 10C6 14.8 12 20.5 12 20.5Z"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinejoin="round"
    />
    <circle cx="12" cy="10" r="2.3" stroke="#0f766e" strokeWidth="1.8" />
  </svg>
);

const HeadsetIcon = () => (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none">
    <path
      d="M4.5 13V12C4.5 7.9 7.9 4.5 12 4.5C16.1 4.5 19.5 7.9 19.5 12V13"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <rect
      x="3.2"
      y="12.5"
      width="3.6"
      height="6"
      rx="1.6"
      stroke="#0f766e"
      strokeWidth="1.8"
    />
    <rect
      x="17.2"
      y="12.5"
      width="3.6"
      height="6"
      rx="1.6"
      stroke="#0f766e"
      strokeWidth="1.8"
    />
    <path
      d="M19 18.5C19 20 17.5 20.8 15.5 20.8H13.5"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
  </svg>
);

const QuestionCircleIcon = () => (
  <svg width="26" height="26" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="9.5" stroke="#0f766e" strokeWidth="1.8" />
    <path
      d="M9.6 9.4C9.9 8.2 10.9 7.5 12.1 7.5C13.5 7.5 14.5 8.4 14.5 9.6C14.5 10.8 13.4 11.4 12.6 12C12.1 12.4 12 12.8 12 13.5"
      stroke="#0f766e"
      strokeWidth="1.8"
      strokeLinecap="round"
    />
    <circle cx="12" cy="16.5" r="1" fill="#0f766e" />
  </svg>
);

const SUPPORT_CATEGORIES = [
  {
    key: "SCHEDULE",
    icon: <CalendarIcon />,
    titleVi: "Quản lý lịch hẹn",
    descVi: "Đổi lịch, hủy lịch, xem lịch khám",
    titleEn: "Appointments",
    descEn: "Reschedule, cancel, view visits",
    contactTopic: "Quản lý lịch hẹn",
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
        desc: "Sign in and open \"Schedule\" in the top bar to review your doctor, time slot, clinic room, and confirmation code.",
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
      icon: "fa-calendar-check-o",
      type: "schedule",
      route: "/lich-hen",
    },
    secondaryAction: {
      labelVi: "Đặt lịch khám mới",
      labelEn: "Book New Appointment",
      icon: "fa-plus-circle",
      type: "route",
      route: "/specialty",
    },
  },
  {
    key: "PAYMENT",
    icon: <CardIcon />,
    titleVi: "Thanh toán",
    descVi: "Hướng dẫn thanh toán và hoàn tiền",
    titleEn: "Payments",
    descEn: "Payment methods & refund policy",
    contactTopic: "Thanh toán & Hoàn tiền",
    tipVi:
      "Life Care áp dụng Bảo hiểm Y tế (BHYT) thông tuyến toàn quốc và hỗ trợ xuất hóa đơn điện tử VAT ngay sau buổi khám.",
    tipEn:
      "Life Care accepts nationwide Health Insurance (BHYT) and issues electronic VAT invoices right after your visit.",
    stepsVi: [
      {
        title: "Chuyển khoản VietQR tự động",
        desc: "Quét mã VietQR khi đặt lịch hoặc tại quầy thu ngân. Hệ thống tự động đối soát và xác nhận thanh toán trong vài giây.",
      },
      {
        title: "Tiền mặt & Thẻ ngân hàng",
        desc: "Thanh toán trực tiếp bằng tiền mặt, thẻ ATM nội địa, Visa/MasterCard tại Quầy thu ngân Tầng 1 hoặc thanh toán tại nhà khi dùng dịch vụ Tại nhà.",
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
        desc: "Pay directly by cash, local ATM card, or Visa/MasterCard at Floor 1 Cashier or during at-home visits.",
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
      labelVi: "Xem chính sách BHYT & Bệnh viện",
      labelEn: "Insurance & Hospital Info",
      icon: "fa-hospital-o",
      type: "route",
      route: "/medical-facility",
    },
    secondaryAction: {
      labelVi: "Gửi yêu cầu hoàn tiền / hóa đơn",
      labelEn: "Request Refund / Invoice",
      icon: "fa-paper-plane-o",
      type: "contact",
    },
  },
  {
    key: "ACCOUNT",
    icon: <UserIcon />,
    titleVi: "Tài khoản",
    descVi: "Đăng nhập, mật khẩu, thông tin cá nhân",
    titleEn: "Account",
    descEn: "Sign in, password, profile info",
    contactTopic: "Tài khoản",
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
      icon: "fa-comments",
      type: "route",
      route: "/chat-patient",
    },
    secondaryAction: {
      labelVi: "Gửi yêu cầu hỗ trợ tài khoản",
      labelEn: "Submit Account Ticket",
      icon: "fa-life-ring",
      type: "contact",
    },
  },
  {
    key: "HOSPITAL",
    icon: <PinIcon />,
    titleVi: "Hướng dẫn tại viện",
    descVi: "Địa chỉ, check-in, giấy tờ cần thiết",
    titleEn: "Hospital Guide",
    descEn: "Address, check-in, required documents",
    contactTopic: "Hướng dẫn tại viện",
    tipVi:
      "Địa chỉ: Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng • Giờ khám: 07:00 – 20:00 (Thứ 2 – CN) • Cấp cứu 24/7 • Hầm gửi xe miễn phí.",
    tipEn:
      "Address: Hoa Hai, Ngu Hanh Son, Da Nang • Hours: 07:00 – 20:00 (Mon–Sun) • 24/7 Emergency • Free parking.",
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
      icon: "fa-map-marker",
      type: "external",
      url: "https://www.google.com/maps/search/?api=1&query=Hoa+Hai+Ngu+Hanh+Son+Da+Nang",
    },
    secondaryAction: {
      labelVi: "Xem sơ đồ & khoa phòng",
      labelEn: "View Hospital Directory",
      icon: "fa-building-o",
      type: "route",
      route: "/medical-facility",
    },
  },
];

const SUPPORT_FAQS = [
  {
    id: 1,
    category: "SCHEDULE",
    featured: true,
    qVi: "Tôi có thể hủy lịch khám trước bao lâu?",
    aVi: "Bạn có thể đổi hoặc hủy lịch khám hoàn toàn miễn phí trước giờ hẹn ít nhất 2 tiếng ngay trong mục Lịch hẹn hoặc gọi tổng đài 1900-2805 để được điều phối hỗ trợ nhanh.",
    qEn: "How far in advance can I cancel an appointment?",
    aEn: "You can reschedule or cancel free of charge at least 2 hours before your slot in My Appointments or via Hotline 1900-2805.",
  },
  {
    id: 2,
    category: "HOSPITAL",
    featured: true,
    qVi: "Tôi cần mang theo giấy tờ gì khi khám?",
    aVi: "Khi đến Bệnh viện Đa khoa Quốc tế Life Care (Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng), bạn vui lòng mang theo CCCD gắn chip (hoặc VNeID), thẻ BHYT (nếu khám BHYT), mã Check-in FastTrack và các hồ sơ/đơn thuốc cũ gần nhất nếu có.",
    qEn: "What documents should I bring to my appointment?",
    aEn: "Please bring your ID card (or VNeID), health insurance card (if applicable), your FastTrack check-in code, and any recent prescriptions or lab reports.",
  },
  {
    id: 3,
    category: "SCHEDULE",
    featured: true,
    qVi: "Làm sao để xem lại lịch sử khám bệnh?",
    aVi: "Sau khi đăng nhập tài khoản bệnh nhân, bạn bấm vào mục \"Lịch hẹn\" trên thanh điều hướng để xem toàn bộ lịch hẹn sắp tới, kết quả khám, chẩn đoán của bác sĩ và đơn thuốc điện tử đã lưu.",
    qEn: "How do I view my medical appointment history?",
    aEn: "Sign in and open \"Schedule\" in the top bar to view upcoming bookings, doctor diagnoses, and saved digital prescriptions.",
  },
  {
    id: 4,
    category: "PAYMENT",
    featured: false,
    qVi: "Life Care hỗ trợ những hình thức thanh toán nào?",
    aVi: "Life Care hỗ trợ thanh toán linh hoạt bằng Chuyển khoản VietQR tự động xác nhận ngay, Tiền mặt tại quầy thu ngân/tại nhà, thẻ ngân hàng và khấu trừ trực tiếp Bảo hiểm Y tế (BHYT) thông tuyến toàn quốc.",
    qEn: "Which payment methods does Life Care accept?",
    aEn: "We accept instant VietQR bank transfers, cash at cashier/home, bank cards, and nationwide health insurance deductions.",
  },
  {
    id: 5,
    category: "PAYMENT",
    featured: false,
    qVi: "Chính sách hoàn tiền khi hủy lịch đã thanh toán trước?",
    aVi: "Nếu bạn đã chuyển khoản trước qua VietQR và hủy lịch hợp lệ trước 2 tiếng, Life Care sẽ hoàn 100% chi phí về tài khoản ngân hàng của bạn trong vòng 1–3 ngày làm việc.",
    qEn: "What is the refund policy for prepaid cancellations?",
    aEn: "Valid cancellations made at least 2 hours in advance receive a 100% refund back to your bank account within 1–3 business days.",
  },
  {
    id: 6,
    category: "ACCOUNT",
    featured: false,
    qVi: "Tôi quên mật khẩu hoặc muốn cập nhật số điện thoại, địa chỉ thì làm thế nào?",
    aVi: "Bạn có thể nhấn \"Liên hệ hỗ trợ\" bên dưới hoặc nhắn trực tiếp vào mục Chat để bộ phận CSKH Life Care xác minh thông tin và cấp lại quyền truy cập nhanh chóng trong vài phút.",
    qEn: "How can I reset my password or update personal details?",
    aEn: "Click \"Contact Support\" below or reach out via Chat so our team can verify your account and update your details promptly.",
  },
  {
    id: 7,
    category: "HOSPITAL",
    featured: false,
    qVi: "Địa chỉ Bệnh viện Life Care ở đâu và quy trình Check-in FastTrack như thế nào?",
    aVi: "Bệnh viện tọa lạc tại Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng (có hầm đỗ xe ô tô/xe máy miễn phí). Khi đến viện, bạn chỉ cần đến Quầy Lễ tân Tầng 1 quét mã lịch hẹn để nhận số ưu tiên và vào thẳng phòng khám mà không cần xếp hàng bốc số giấy.",
    qEn: "Where is Life Care Hospital located and how does FastTrack check-in work?",
    aEn: "We are located in Hoa Hai, Ngu Hanh Son, Da Nang with free parking. Scan your booking code at Floor 1 Reception to receive priority room access without paper queues.",
  },
];

class SupportPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      searchTerm: "",
      activeTopicKey: null, // opens detailed Topic Guide Modal
      modalFaqId: null,
      expandedFaqId: null,
      showAllFaqs: false,

      // Contact support modal
      showContactModal: false,
      contactName: "",
      contactPhone: "",
      contactTopic: "Quản lý lịch hẹn",
      contactMessage: "",
      isSubmitting: false,
      submittedTicket: null,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    if (this.props.patientInfo) {
      const fullName = `${this.props.patientInfo.firstName || ""} ${
        this.props.patientInfo.lastName || ""
      }`.trim();
      this.setState({
        contactName: fullName || this.props.patientInfo.name || "",
        contactPhone: this.props.patientInfo.phoneNumber || "",
      });
    }
  }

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
        contactTopic: topicObj ? topicObj.contactTopic : "Quản lý lịch hẹn",
      });
      return;
    }

    if (action.type === "schedule") {
      if (!this.props.patientInfo) {
        toast.info(
          isVi
            ? "Vui lòng nhấn Đăng nhập ở góc phải màn hình để xem Lịch hẹn của bạn!"
            : "Please sign in at the top-right corner to view your appointments!"
        );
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

  toggleFaq = (id) => {
    this.setState((prev) => ({
      expandedFaqId: prev.expandedFaqId === id ? null : id,
    }));
  };

  handleContactSubmit = (e) => {
    e.preventDefault();
    const { contactName, contactPhone, contactMessage } = this.state;
    if (!contactName.trim() || !contactPhone.trim() || !contactMessage.trim()) {
      toast.warning("Vui lòng điền đầy đủ họ tên, số điện thoại và nội dung cần hỗ trợ!");
      return;
    }

    this.setState({ isSubmitting: true });
    setTimeout(() => {
      const code = "SUP-" + Math.floor(100000 + Math.random() * 900000);
      this.setState({
        isSubmitting: false,
        submittedTicket: {
          code,
          name: contactName,
          phone: contactPhone,
          topic: this.state.contactTopic,
        },
        contactMessage: "",
      });
      toast.success("Đã gửi yêu cầu hỗ trợ thành công! Đội ngũ Life Care sẽ liên hệ sớm nhất.");
    }, 500);
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      searchTerm,
      activeTopicKey,
      modalFaqId,
      expandedFaqId,
      showAllFaqs,
      showContactModal,
      contactName,
      contactPhone,
      contactTopic,
      contactMessage,
      isSubmitting,
      submittedTicket,
    } = this.state;

    const term = searchTerm.trim().toLowerCase();

    const filteredFaqs = SUPPORT_FAQS.filter((faq) => {
      const q = (isVi ? faq.qVi : faq.qEn).toLowerCase();
      const a = (isVi ? faq.aVi : faq.aEn).toLowerCase();
      return !term || q.includes(term) || a.includes(term);
    });

    const displayedFaqs =
      term || showAllFaqs
        ? filteredFaqs
        : filteredFaqs.filter((f) => f.featured);

    const activeTopicObj = SUPPORT_CATEGORIES.find(
      (c) => c.key === activeTopicKey
    );
    const activeTopicFaqs = activeTopicObj
      ? SUPPORT_FAQS.filter((f) => f.category === activeTopicObj.key)
      : [];

    return (
      <div className="support-page-wrapper">
        <HomeHeader isShowBanner={false} />

        <main className="support-page-main">
          <div className="support-center-card">
            {/* Top Header */}
            <div className="support-card-header">
              <div>
                <h1>{isVi ? "Trung tâm hỗ trợ" : "Help Center"}</h1>
                <p>
                  {isVi
                    ? "Life Care luôn sẵn sàng hỗ trợ bạn"
                    : "Life Care is always ready to help you"}
                </p>
              </div>
              <div className="header-q-icon" aria-hidden="true">
                <QuestionCircleIcon />
              </div>
            </div>

            {/* Search Input */}
            <div className="support-search-box">
              <i className="fa fa-search search-icon"></i>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => this.setState({ searchTerm: e.target.value })}
                placeholder={
                  isVi
                    ? "Tìm kiếm câu hỏi hoặc vấn đề..."
                    : "Search questions or topics..."
                }
              />
              {searchTerm && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() => this.setState({ searchTerm: "" })}
                  aria-label="Clear search"
                >
                  <i className="fa fa-times"></i>
                </button>
              )}
            </div>

            {/* 4 Categories Grid */}
            <section className="support-topics-section">
              <div className="topics-heading-row">
                <h2>
                  {isVi
                    ? "Bạn cần hỗ trợ vấn đề gì?"
                    : "What can we help you with?"}
                </h2>
              </div>

              <div className="topics-grid-2x2">
                {SUPPORT_CATEGORIES.map((cat) => {
                  const isSelected = activeTopicKey === cat.key;
                  return (
                    <button
                      type="button"
                      key={cat.key}
                      className={`topic-tile ${isSelected ? "active" : ""}`}
                      onClick={() => this.handleSelectCategory(cat.key)}
                    >
                      <div className="tile-top-row">
                        <div className="tile-icon">{cat.icon}</div>
                        <i
                          className="fa fa-chevron-right tile-chevron"
                          aria-hidden="true"
                        ></i>
                      </div>
                      <div className="tile-title">
                        {isVi ? cat.titleVi : cat.titleEn}
                      </div>
                      <div className="tile-desc">
                        {isVi ? cat.descVi : cat.descEn}
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            <hr className="support-divider" />

            {/* Frequently Asked Questions */}
            <section className="support-faq-section">
              <div className="faq-head-row">
                <h2>
                  {isVi ? "Câu hỏi thường gặp" : "Frequently Asked Questions"}
                </h2>
                {!term && (
                  <button
                    type="button"
                    className="btn-toggle-all"
                    onClick={() =>
                      this.setState((prev) => ({
                        showAllFaqs: !prev.showAllFaqs,
                      }))
                    }
                  >
                    {showAllFaqs
                      ? isVi
                        ? "Thu gọn"
                        : "Show less"
                      : isVi
                      ? `Xem thêm (${SUPPORT_FAQS.length})`
                      : `View all (${SUPPORT_FAQS.length})`}
                  </button>
                )}
              </div>

              {displayedFaqs.length > 0 ? (
                <div className="faq-list">
                  {displayedFaqs.map((faq) => {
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
                          <i className="fa fa-chevron-right faq-arrow"></i>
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
                  {isVi
                    ? "Không tìm thấy câu hỏi phù hợp. Bạn có thể bấm \"Liên hệ hỗ trợ\" bên dưới để được giải đáp trực tiếp."
                    : "No matching questions found. Please click Contact Support below."}
                </div>
              )}
            </section>

            {/* Bottom Still Need Help Box */}
            <section className="support-contact-footer">
              <div className="contact-title-row">
                <HeadsetIcon />
                <h3>
                  {isVi ? "Bạn vẫn cần trợ giúp?" : "Still need assistance?"}
                </h3>
              </div>
              <p className="contact-sub">
                {isVi
                  ? "Liên hệ đội ngũ hỗ trợ của Life Care để được giải đáp."
                  : "Reach out to the Life Care support team for direct assistance."}
              </p>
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
                {isVi ? "Liên hệ hỗ trợ" : "Contact Support"}
              </button>
            </section>
          </div>
        </main>

        {/* Topic Detailed Guide Modal (Kiểu 1) */}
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
                    {activeTopicObj.icon}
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
                  <i className="fa fa-times"></i>
                </button>
              </div>

              <div className="topic-modal-body">
                {/* Step-by-step guide */}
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

                {/* Highlight Tip */}
                <div className="guide-tip-box">
                  <i className="fa fa-info-circle" aria-hidden="true"></i>
                  <span>
                    {isVi ? activeTopicObj.tipVi : activeTopicObj.tipEn}
                  </span>
                </div>

                {/* Related FAQs inside Modal */}
                {activeTopicFaqs.length > 0 && (
                  <div className="modal-related-faqs">
                    <div className="guide-section-label">
                      {isVi
                        ? "Câu hỏi liên quan"
                        : "Related questions"}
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
                              <i className="fa fa-chevron-right"></i>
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

                {/* Quick Action Buttons */}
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
                    <i
                      className={`fa ${activeTopicObj.primaryAction.icon}`}
                      aria-hidden="true"
                    ></i>
                    {isVi
                      ? activeTopicObj.primaryAction.labelVi
                      : activeTopicObj.primaryAction.labelEn}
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
                    <i
                      className={`fa ${activeTopicObj.secondaryAction.icon}`}
                      aria-hidden="true"
                    ></i>
                    {isVi
                      ? activeTopicObj.secondaryAction.labelVi
                      : activeTopicObj.secondaryAction.labelEn}
                  </button>
                </div>
              </div>
            </>
          )}
        </Modal>

        {/* Contact Support Modal */}
        <Modal
          show={showContactModal}
          onHide={() => this.setState({ showContactModal: false })}
          centered
          className="support-contact-modal"
        >
          <div className="contact-modal-header">
            <div>
              <h3>{isVi ? "Liên hệ hỗ trợ Life Care" : "Contact Life Care"}</h3>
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
            >
              <i className="fa fa-times"></i>
            </button>
          </div>

          <div className="contact-modal-body">
            {submittedTicket ? (
              <div className="ticket-success">
                <div className="ok-circle">
                  <i className="fa fa-check"></i>
                </div>
                <h4>Đã tiếp nhận yêu cầu hỗ trợ!</h4>
                <p>
                  Mã yêu cầu của bạn là <strong>{submittedTicket.code}</strong>.
                  Nhân viên CSKH Life Care sẽ liên hệ số{" "}
                  <strong>{submittedTicket.phone}</strong> trong ít phút.
                </p>
                <button
                  type="button"
                  className="btn-close-ok"
                  onClick={() => this.setState({ showContactModal: false })}
                >
                  Đóng
                </button>
              </div>
            ) : (
              <>
                <div className="quick-channels">
                  <a href="tel:19002805" className="channel-chip">
                    <i className="fa fa-phone"></i> Gọi 1900-2805
                  </a>
                  <button
                    type="button"
                    className="channel-chip"
                    onClick={() => {
                      this.setState({ showContactModal: false });
                      this.props.history.push("/chat-patient");
                    }}
                  >
                    <i className="fa fa-comments"></i> Chat trực tuyến
                  </button>
                  <a href="mailto:support@lifecare.vn" className="channel-chip">
                    <i className="fa fa-envelope"></i> support@lifecare.vn
                  </a>
                </div>

                <form
                  onSubmit={this.handleContactSubmit}
                  className="support-form"
                >
                  <div className="form-row-2">
                    <div className="f-group">
                      <label>Họ và tên *</label>
                      <input
                        type="text"
                        placeholder="Nhập họ tên của bạn"
                        value={contactName}
                        onChange={(e) =>
                          this.setState({ contactName: e.target.value })
                        }
                        required
                      />
                    </div>
                    <div className="f-group">
                      <label>Số điện thoại *</label>
                      <input
                        type="tel"
                        placeholder="Nhập SĐT liên hệ"
                        value={contactPhone}
                        onChange={(e) =>
                          this.setState({ contactPhone: e.target.value })
                        }
                        required
                      />
                    </div>
                  </div>

                  <div className="f-group">
                    <label>Chủ đề cần hỗ trợ</label>
                    <select
                      value={contactTopic}
                      onChange={(e) =>
                        this.setState({ contactTopic: e.target.value })
                      }
                    >
                      <option value="Quản lý lịch hẹn">Quản lý lịch hẹn</option>
                      <option value="Thanh toán & Hoàn tiền">
                        Thanh toán &amp; Hoàn tiền
                      </option>
                      <option value="Tài khoản">Tài khoản</option>
                      <option value="Hướng dẫn tại viện">
                        Hướng dẫn tại viện
                      </option>
                      <option value="Khác">Vấn đề khác</option>
                    </select>
                  </div>

                  <div className="f-group">
                    <label>Nội dung chi tiết *</label>
                    <textarea
                      rows="3"
                      placeholder="Mô tả vấn đề bạn đang gặp phải để Life Care hỗ trợ nhanh nhất..."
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
                    {isSubmitting ? "Đang gửi..." : "Gửi yêu cầu hỗ trợ"}
                  </button>
                </form>
              </>
            )}
          </div>
        </Modal>

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  patientInfo: state.patient.patientInfo,
});

export default withRouter(connect(mapStateToProps)(SupportPage));
