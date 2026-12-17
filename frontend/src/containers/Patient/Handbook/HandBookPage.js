import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { push } from "connected-react-router";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  Eye,
  HeartPulse,
  Home,
  Moon,
  PlayCircle,
  Search,
  ShieldCheck,
  Smile,
  Stethoscope,
  Utensils,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import defaultHandbookImg from "../../../assets/images/HandBook/144434-dia-chi-kham-chua-benh-cong-veo-cot-song-tre-em.png";
import pillarScreeningImg from "../../../assets/images/wellness/pillar-screening.jpg";
import pillarMentalImg from "../../../assets/images/wellness/pillar-mental.jpg";
import { getTopDoctorServices } from "../../../services/doctorServices";
import { getAllHandBook } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import "./HandBookPage.scss";

// Ảnh Dinh dưỡng / Vận động: để null cho tới khi có ảnh đúng chủ đề (thẻ sẽ hiện dải màu + icon lớn)
const pillarNutritionImg = null;
const pillarMovementImg = null;

const DEFAULT_HANDBOOK_IMAGE = defaultHandbookImg;

const normalizeText = (value = "") =>
  String(value)
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const stripDoctorTitle = (value = "") =>
  normalizeText(value)
    .replace(
      /\b(giao su|pho giao su|pgs\.?\s*ts\.?|tien si|thac si|ths\.?|bac si|bs\.?\s*ckii|bs\.?\s*cki|bs\.?|prof\.?|assoc\.?\s*prof\.?|dr\.?|md|phd)\b/g,
      " "
    )
    .replace(/[.,·/-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

const TOPIC_FILTERS = [
  {
    key: "ALL",
    labelVi: "Tất cả bài viết",
    labelEn: "All Articles",
    keywords: [],
  },
  {
    key: "CARDIO",
    labelVi: "Tim mạch & Nội khoa",
    labelEn: "Cardiology & Internal",
    keywords: [
      "huyet ap",
      "tim mach",
      "dot quy",
      "mo mau",
      "tieu duong",
      "dai thao duong",
      "hypertension",
      "blood pressure",
      "cardio",
      "heart",
      "stroke",
      "diabetes",
    ],
  },
  {
    key: "SPINE",
    labelVi: "Cơ xương khớp & Cột sống",
    labelEn: "Orthopedics & Spine",
    keywords: [
      "cot song",
      "cong veo",
      "loang xuong",
      "xuong khop",
      "thoat vi",
      "scoliosis",
      "osteoporosis",
      "spine",
      "joint",
      "orthopedic",
    ],
  },
  {
    key: "PEDIATRIC",
    labelVi: "Nhi khoa & Tiêm chủng",
    labelEn: "Pediatrics & Vaccination",
    keywords: [
      "tre em",
      "tiem chung",
      "vac xin",
      "tre nho",
      "nhi khoa",
      "children",
      "vaccination",
      "vaccine",
      "pediatric",
    ],
  },
  {
    key: "DERMA",
    labelVi: "Da liễu & Thẩm mỹ",
    labelEn: "Dermatology & Aesthetics",
    keywords: [
      "nam da",
      "cham soc da",
      "da lieu",
      "nang co",
      "tre hoa",
      "tham my",
      "chong nang",
      "melasma",
      "skincare",
      "skin care",
      "dermatology",
      "lifting",
      "aesthetics",
    ],
  },
];

const WELLNESS_PILLARS = [
  {
    theme: "sage",
    photo: pillarNutritionImg,
    photoPos: "center 22%",
    icon: Utensils,
    titleVi: "Dinh dưỡng cân bằng",
    titleEn: "Balanced Nutrition",
    subtitleVi: "Ăn sạch · Đủ chất · Giảm đường muối",
    subtitleEn: "Clean Eating · Balanced Macros · Low Sodium",
    tipsVi: [
      "Tăng cường rau xanh, trái cây tươi tối thiểu 400g/ngày",
      "Uống đủ 1,5 – 2 lít nước lọc chia đều trong ngày",
      "Hạn chế đồ chiên rán, nước ngọt có gas và ăn mặn",
    ],
    tipsEn: [
      "Eat at least 400g of fresh vegetables and fruits daily",
      "Drink 1.5–2 liters of water spread evenly throughout the day",
      "Limit deep-fried foods, sugary sodas, and excess sodium",
    ],
    ctaVi: "Tư vấn Nội khoa & Tiêu hóa",
    ctaEn: "Internal Medicine & GI Consult",
    route: "/doctors?specialties=1,4&from=nutrition",
  },
  {
    theme: "slate",
    photo: pillarMovementImg,
    photoPos: "center 24%",
    icon: HeartPulse,
    titleVi: "Vận động & Giấc ngủ",
    titleEn: "Exercise & Sleep",
    subtitleVi: "30 phút mỗi ngày · Ngủ sâu 7–8 giờ",
    subtitleEn: "30 Mins Daily · 7–8 Hours of Sleep",
    tipsVi: [
      "Duy trì đi bộ nhanh, đạp xe hoặc yoga ít nhất 150 phút/tuần",
      "Hạn chế màn hình điện thoại 45 phút trước khi đi ngủ",
      "Giãn cơ cổ vai gáy 5 phút sau mỗi 1 giờ ngồi làm việc",
    ],
    tipsEn: [
      "Keep up brisk walking, cycling, or yoga for at least 150 mins/week",
      "Avoid screens for 45 minutes before bedtime",
      "Stretch neck and shoulders for 5 minutes after every hour of desk work",
    ],
    ctaVi: "Đặt lịch tư vấn",
    ctaEn: "Book a Consultation",
    route: "/doctors?specialties=5,8&from=sleep-exercise",
  },
  {
    theme: "amber",
    photo: pillarScreeningImg,
    photoPos: "center 30%",
    icon: ShieldCheck,
    titleVi: "Tầm soát phòng bệnh sớm",
    titleEn: "Preventive Screening",
    subtitleVi: "Khám định kỳ 6 tháng / lần",
    subtitleEn: "Routine Check-Up Every 6 Months",
    tipsVi: [
      "Xét nghiệm máu tổng quát, đường huyết, mỡ máu định kỳ",
      "Đo huyết áp thường xuyên với người trên 35 tuổi",
      "Tiêm phòng đầy đủ vắc xin theo khuyến cáo Bộ Y tế",
    ],
    tipsEn: [
      "Schedule routine blood panels, glucose, and lipid screenings",
      "Monitor blood pressure regularly if you are over 35",
      "Stay up to date with recommended vaccinations",
    ],
    ctaVi: "Xem gói khám & tầm soát",
    ctaEn: "View Screening Packages",
    route: "/general-exam",
  },
  {
    theme: "rose",
    photo: pillarMentalImg,
    photoPos: "center 22%",
    icon: Smile,
    titleVi: "Chăm sóc tinh thần",
    titleEn: "Mental Well-Being",
    subtitleVi: "Giảm stress · Cân bằng cảm xúc",
    subtitleEn: "Stress Relief · Emotional Balance",
    tipsVi: [
      "Thực hành hít thở sâu 4-7-8 khi căng thẳng, mệt mỏi",
      "Dành thời gian trò chuyện, kết nối cùng gia đình & bạn bè",
      "Chủ động trao đổi bác sĩ chuyên khoa khi mất ngủ kéo dài",
    ],
    tipsEn: [
      "Practice 4-7-8 deep breathing whenever stressed or fatigued",
      "Make time to connect with family and close friends",
      "Reach out to a specialist if insomnia or anxiety persists",
    ],
    ctaVi: "Tư vấn bác sĩ trực tuyến",
    ctaEn: "Online Doctor Consultation",
    route: "/chat-patient?doctorId=8&topic=mental",
  },
];

class HandBookPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      handbooks: [],
      filteredHandbooks: [],
      searchTerm: "",
      selectedTopic: "ALL",
      loading: true,
      bmiHeight: "165",
      bmiWeight: "58",
    };
  }

  getQueryKeyword = () => {
    const rawSearch =
      this.props.routerSearch ||
      (this.props.location && this.props.location.search) ||
      window.location.search ||
      "";
    return (new URLSearchParams(rawSearch).get("q") || "").trim();
  };

  componentDidMount() {
    window.scrollTo(0, 0);
    const initialQ = this.getQueryKeyword();
    if (initialQ) {
      this.setState({ searchTerm: initialQ });
    }
    this.fetchData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchData();
    }
    const prevSearch = prevProps.routerSearch || "";
    const curSearch = this.props.routerSearch || "";
    if (prevSearch !== curSearch) {
      const nextQ = this.getQueryKeyword();
      this.handleFilter(nextQ, "ALL");
    }
  }

  detectTopicKey = (title = "", excerpt = "") => {
    const text = normalizeText(`${title} ${excerpt}`);
    for (const f of TOPIC_FILTERS) {
      if (f.key === "ALL") continue;
      if (f.keywords.some((kw) => text.includes(kw))) {
        return f.key;
      }
    }
    return "GENERAL";
  };

  getTopicLabel = (topicKey, isVi) => {
    const found = TOPIC_FILTERS.find((f) => f.key === topicKey);
    if (found) return isVi ? found.labelVi : found.labelEn;
    return isVi ? "Cẩm nang y tế" : "Health Guide";
  };

  fetchData = async () => {
    try {
      this.setState({ loading: true });
      const isVi = this.props.language !== LANGUAGE.EN;
      const lang = isVi ? "vi" : "en";

      const [res, doctorRes] = await Promise.all([
        getAllHandBook({ lang }).catch(() => ({ errCode: -1 })),
        getTopDoctorServices({ limit: 30, lang }).catch(() => ({ errCode: -1 })),
      ]);

      const doctorMap = new Map();
      if (
        doctorRes &&
        doctorRes.errCode === 0 &&
        Array.isArray(doctorRes.data)
      ) {
        doctorRes.data.forEach((doc) => {
          const nameKey = stripDoctorTitle(
            `${doc.firstName || ""} ${doc.lastName || ""}`
          );
          const revKey = stripDoctorTitle(
            `${doc.lastName || ""} ${doc.firstName || ""}`
          );
          if (nameKey && doc.id) doctorMap.set(nameKey, doc.id);
          if (revKey && doc.id) doctorMap.set(revKey, doc.id);
        });
      }

      let formatted = [];
      if (res && res.errCode === 0 && Array.isArray(res.data)) {
        formatted = res.data.map((item) => {
          let title =
            item.handbookData && item.handbookData.length > 0
              ? item.handbookData[0].title
              : item.title || (isVi ? "Cẩm nang sức khỏe" : "Health Handbook");

          let markdownContent =
            item.handbookMarkdown && item.handbookMarkdown.length > 0
              ? item.handbookMarkdown[0].contentMarkdown || ""
              : "";

          // Loại bỏ các dòng tiêu đề markdown (#, ##, ###) để đoạn tóm tắt bắt đầu từ câu văn mở đầu tự nhiên
          let bodyWithoutHeadings = markdownContent
            .replace(/^\s*#{1,6}\s+.*$/gm, " ")
            .replace(/^\s*[-*•]\s+/gm, " ");

          let excerpt = bodyWithoutHeadings
            .replace(/[#*`_[\]()>-]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 165);
          if (excerpt.length >= 165) excerpt += "...";
          if (!excerpt) {
            excerpt = isVi
              ? "Kiến thức y khoa chính thống, kinh nghiệm thăm khám và hướng dẫn chăm sóc sức khỏe được kiểm duyệt bởi đội ngũ bác sĩ Life Care."
              : "Evidence-based medical insights, clinical tips, and wellness guides reviewed by Life Care physicians.";
          }

          let img = item.image;
          if (img && !img.startsWith("http") && !img.startsWith("data:")) {
            img = DEFAULT_HANDBOOK_IMAGE;
          }

          let authorName = "Life Care Team";
          try {
            const parsed =
              typeof item.authors === "string"
                ? JSON.parse(item.authors)
                : item.authors;
            if (Array.isArray(parsed) && parsed.length > 0) {
              authorName = parsed[0];
            }
          } catch (e) {
            // fallback
          }

          const strippedAuthor = stripDoctorTitle(authorName);
          const authorDoctorId = strippedAuthor
            ? doctorMap.get(strippedAuthor) || null
            : null;

          return {
            id: item.id,
            title,
            image: img || DEFAULT_HANDBOOK_IMAGE,
            excerpt,
            views: item.views || 0,
            published: item.published || "",
            author: authorName,
            authorDoctorId,
            topicKey: this.detectTopicKey(title, excerpt),
          };
        });
      }

      this.setState(
        {
          handbooks: formatted,
          filteredHandbooks: formatted,
          loading: false,
        },
        () => {
          const activeQ = this.state.searchTerm || this.getQueryKeyword();
          if (activeQ || this.state.selectedTopic !== "ALL") {
            this.handleFilter(activeQ, this.state.selectedTopic);
          }
        }
      );
    } catch (e) {
      console.error("Error fetching handbook page data:", e);
      this.setState({ loading: false });
    }
  };

  handleFilter = (searchTerm, topicKey) => {
    const { handbooks } = this.state;
    const term = normalizeText(searchTerm);
    const topicObj = TOPIC_FILTERS.find((t) => t.key === topicKey);

    const filtered = handbooks.filter((item) => {
      const haystack = normalizeText(`${item.title} ${item.excerpt}`);
      const matchSearch = !term || haystack.includes(term);
      const matchTopic =
        topicKey === "ALL" ||
        !topicObj ||
        topicObj.keywords.some((kw) => haystack.includes(kw));
      return matchSearch && matchTopic;
    });

    this.setState({
      searchTerm,
      selectedTopic: topicKey,
      filteredHandbooks: filtered,
    });
  };

  handleSearchChange = (e) => {
    this.handleFilter(e.target.value, this.state.selectedTopic);
  };

  handleTopicChip = (topicKey) => {
    this.handleFilter(this.state.searchTerm, topicKey);
  };

  handleArticleClick = (article) => {
    this.props.navigate(`/handbook/${article.id}`);
  };

  computeBmi = (isVi) => {
    const h = parseFloat(this.state.bmiHeight);
    const w = parseFloat(this.state.bmiWeight);
    if (!h || !w || h < 50 || h > 250 || w < 10 || w > 300) {
      return null;
    }
    const hm = h / 100;
    const bmi = Number((w / (hm * hm)).toFixed(1));

    if (bmi < 18.5) {
      return {
        code: "underweight",
        value: bmi,
        status: isVi ? "Thiếu cân" : "Underweight",
        color: "#0284c7",
        bg: "#e0f2fe",
        percent: Math.max(8, (bmi / 35) * 100),
        advice: isVi
          ? "Bạn nên bổ sung thêm đạm chất lượng cao, tinh bột lành mạnh và chia thành 5 bữa nhỏ mỗi ngày."
          : "Consider adding quality protein and healthy carbs, and try eating 5 smaller nutrient-rich meals per day.",
        consultRoute: `/doctors?specialties=1,4&from=bmi&bmi=${bmi}&status=underweight`,
        consultLabel: isVi
          ? "Tư vấn bác sĩ Nội tổng quát & Tiêu hóa"
          : "Consult General Medicine & GI Specialists",
      };
    }
    if (bmi < 23) {
      return {
        code: "normal",
        value: bmi,
        status: isVi ? "Cân đối lý tưởng" : "Ideal Weight",
        color: "#059669",
        bg: "#dcfce7",
        percent: Math.min(92, (bmi / 35) * 100),
        advice: isVi
          ? "Chỉ số cơ thể rất đẹp theo chuẩn châu Á! Hãy tiếp tục duy trì chế độ ăn cân bằng và vận động 30 phút/ngày."
          : "Great body mass index by Asian standards! Keep up your balanced diet and 30 minutes of daily exercise.",
        consultRoute: null,
        consultLabel: "",
      };
    }
    if (bmi < 25) {
      return {
        code: "overweight",
        value: bmi,
        status: isVi ? "Thừa cân nhẹ" : "Slightly Overweight",
        color: "#d97706",
        bg: "#fef3c7",
        percent: Math.min(92, (bmi / 35) * 100),
        advice: isVi
          ? "Nên giảm bớt tinh bột tinh chế, đồ ngọt và tăng cường cardio nhẹ 4–5 buổi/tuần kết hợp kiểm tra mỡ máu."
          : "Cut back on refined carbs and sweets, aim for 4–5 light cardio sessions/week, and consider a lipid check.",
        consultRoute: `/doctors?specialties=1,2&from=bmi&bmi=${bmi}&status=overweight`,
        consultLabel: isVi
          ? "Tư vấn bác sĩ Nội tổng quát & Tim mạch"
          : "Consult General Medicine & Cardiology",
      };
    }
    return {
      code: "obese",
      value: bmi,
      status: isVi ? "Cần kiểm soát cân nặng" : "Weight Management Needed",
      color: "#dc2626",
      bg: "#fee2e2",
      percent: Math.min(96, (bmi / 35) * 100),
      advice: isVi
        ? "Bạn nên đặt lịch khám tổng quát và tư vấn lộ trình dinh dưỡng – chuyển hóa cùng bác sĩ Life Care."
        : "We recommend booking a general check-up and a personalized nutrition & metabolic plan with a Life Care doctor.",
      consultRoute: `/doctors?specialties=1,2&from=bmi&bmi=${bmi}&status=obese`,
      consultLabel: isVi
        ? "Tư vấn bác sĩ Nội tổng quát & Tim mạch"
        : "Consult General Medicine & Cardiology",
    };
  };

  handleBookConsultFromScreening = () => {
    const { selectedTopic } = this.state;
    if (selectedTopic === "PEDIATRIC") {
      this.props.navigate(
        "/doctors?specialty=3&from=handbook-topic&topic=PEDIATRIC"
      );
      return;
    }
    if (selectedTopic === "SPINE") {
      this.props.navigate(
        "/doctors?specialty=5&from=handbook-topic&topic=SPINE"
      );
      return;
    }
    this.props.navigate("/doctors?specialties=1,8&from=handbook-screening");
  };

  render() {
    const {
      filteredHandbooks,
      searchTerm,
      selectedTopic,
      loading,
      bmiHeight,
      bmiWeight,
    } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;

    const showFeatured =
      filteredHandbooks.length > 0 && !searchTerm && selectedTopic === "ALL";
    const featuredArticle = showFeatured ? filteredHandbooks[0] : null;
    const listArticles = showFeatured
      ? filteredHandbooks.slice(1)
      : filteredHandbooks;
    const bmiInfo = this.computeBmi(isVi);

    return (
      <div className="healthy-living-page">
        <HomeHeader isShowBanner={false} />

        {/* 1. EDITORIAL JOURNAL MASTHEAD — BIẾN THỂ HERO RIÊNG CHO CẨM NANG */}
        <header className="editorial-masthead">
          <div className="masthead-inner">
            <nav className="masthead-breadcrumb" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={() => this.props.navigate("/home")}
              >
                <Home size={13} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <ChevronRight size={13} className="sep" />
              <span className="current">
                {isVi ? "Cẩm nang Sống khỏe" : "Health Handbook"}
              </span>
            </nav>

            <div className="masthead-top-row">
              <div className="masthead-heading">
                <div className="masthead-script-wrap">
                  <span className="masthead-script-tagline">
                    {isVi
                      ? "Sống khỏe chủ động mỗi ngày"
                      : "Proactive daily wellness with physicians"}
                  </span>
                </div>
                <h1>
                  {isVi ? (
                    <>
                      Cẩm Nang <span>Sống Khỏe</span> Y Khoa
                    </>
                  ) : (
                    <>
                      Medical <span>Wellness</span> Handbook
                    </>
                  )}
                </h1>
                <p>
                  {isVi
                    ? "Kiến thức phòng bệnh chuẩn y khoa, công cụ theo dõi BMI và sàng lọc nhanh được kiểm duyệt trực tiếp bởi đội ngũ bác sĩ Bệnh viện Life Care."
                    : "Doctor-reviewed preventive health guides, BMI tracking, and clinical self-screening curated by Life Care Hospital specialists."}
                </p>
              </div>

              <div className="masthead-utility-col">
                <div className="masthead-search-bar">
                  <Search size={17} className="search-icon" />
                  <input
                    type="text"
                    placeholder={
                      isVi
                        ? "Tìm bài viết: nám da, tiêm chủng, cột sống..."
                        : "Search articles: skincare, vaccination, spine..."
                    }
                    value={searchTerm}
                    onChange={this.handleSearchChange}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      className="clear-btn"
                      onClick={() => this.handleFilter("", selectedTopic)}
                      aria-label={isVi ? "Xóa từ khóa" : "Clear search"}
                    >
                      <X size={14} />
                    </button>
                  )}
                </div>
                <div className="masthead-edition-note">
                  <span>
                    {isVi
                      ? `${this.state.handbooks.length || 7} chuyên đề kiểm duyệt • 8 bài test miễn phí • BMI chuẩn châu Á`
                      : `${this.state.handbooks.length || 7} doctor-reviewed guides • 8 free tests • Asian BMI`}
                  </span>
                </div>
              </div>
            </div>

            {/* Clean Pill Topic Tabs (Không gắn icon thừa lên tab lọc) */}
            <div className="masthead-tabs-bar">
              <div className="tabs-scroll">
                {TOPIC_FILTERS.map((topic) => (
                  <button
                    key={topic.key}
                    type="button"
                    className={`editorial-tab ${
                      selectedTopic === topic.key ? "active" : ""
                    }`}
                    onClick={() => this.handleTopicChip(topic.key)}
                  >
                    {isVi ? topic.labelVi : topic.labelEn}
                  </button>
                ))}
              </div>
              <span className="masthead-count">
                {isVi
                  ? `${filteredHandbooks.length} bài viết`
                  : `${filteredHandbooks.length} ${
                      filteredHandbooks.length === 1 ? "article" : "articles"
                    }`}
              </span>
            </div>
          </div>
        </header>

        <main className="healthy-main-container">
          {/* 2. CẨM NANG Y KHOA — LÊN NGAY TẦM MẮT ĐẦU TIÊN */}
          <section className="handbook-articles-section">
            {loading ? (
              <div className="loading-wrap">
                <div className="spinner-border text-primary" role="status" />
                <p>
                  {isVi
                    ? "Đang tải danh sách bài viết sống khỏe..."
                    : "Loading wellness articles..."}
                </p>
              </div>
            ) : filteredHandbooks.length > 0 ? (
              <>
                {/* Featured Lead Story */}
                {featuredArticle && (
                  <article
                    className="featured-article-banner"
                    onClick={() => this.handleArticleClick(featuredArticle)}
                  >
                    <div className="featured-media">
                      <img
                        src={featuredArticle.image}
                        alt={featuredArticle.title}
                        onError={(e) => {
                          e.target.src = DEFAULT_HANDBOOK_IMAGE;
                        }}
                      />
                    </div>
                    <div className="featured-info">
                      <div className="featured-kicker">
                        <span className="kicker-pill">
                          {this.getTopicLabel(featuredArticle.topicKey, isVi)}
                        </span>
                        <span className="kicker-muted">
                          {isVi ? "Bài viết nổi bật" : "Featured Story"}
                        </span>
                      </div>
                      <h2>{featuredArticle.title}</h2>
                      <p>{featuredArticle.excerpt}</p>
                      <div className="featured-meta">
                        {featuredArticle.authorDoctorId ? (
                          <Link
                            to={`/detail-doctor/${featuredArticle.authorDoctorId}`}
                            className="featured-author-link"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <Stethoscope size={14} />
                            <span>{featuredArticle.author}</span>
                            <ArrowUpRight size={13} className="author-arrow" />
                          </Link>
                        ) : (
                          <span>
                            <Stethoscope size={14} /> {featuredArticle.author}
                          </span>
                        )}
                        <span>
                          <Eye size={14} /> {featuredArticle.views}{" "}
                          {isVi ? "lượt xem" : "views"}
                        </span>
                        <span>
                          <Clock size={14} />{" "}
                          {isVi ? "5 phút đọc" : "5 min read"}
                        </span>
                      </div>
                      <button
                        type="button"
                        className="btn-read-featured"
                        onClick={(e) => {
                          e.stopPropagation();
                          this.handleArticleClick(featuredArticle);
                        }}
                      >
                        <span>
                          {isVi
                            ? "Đọc bài viết chi tiết"
                            : "Read Full Article"}
                        </span>
                        <ArrowRight size={15} />
                      </button>
                    </div>
                  </article>
                )}

                {/* Articles Grid */}
                {listArticles.length > 0 && (
                  <div className="articles-grid">
                    {listArticles.map((article) => (
                      <article
                        key={article.id}
                        className="article-card"
                        onClick={() => this.handleArticleClick(article)}
                      >
                        <div className="card-thumb">
                          <img
                            src={article.image}
                            alt={article.title}
                            onError={(e) => {
                              e.target.src = DEFAULT_HANDBOOK_IMAGE;
                            }}
                          />
                        </div>
                        <div className="card-content">
                          <span className="card-topic-text">
                            {this.getTopicLabel(article.topicKey, isVi)}
                          </span>
                          <h3 className="card-title" title={article.title}>
                            {article.title}
                          </h3>
                          <p className="card-excerpt">{article.excerpt}</p>
                          <div className="card-footer">
                            <div className="meta-left">
                              <span>
                                <Eye size={13} /> {article.views}
                              </span>
                              <span>
                                <Clock size={13} />{" "}
                                {isVi ? "4 phút" : "4 min"}
                              </span>
                            </div>
                            <span className="read-link">
                              {isVi ? "Đọc tiếp" : "Read more"}
                              <ArrowRight size={14} />
                            </span>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="empty-box">
                <BookOpen size={40} />
                <h4>
                  {isVi
                    ? "Không tìm thấy bài viết phù hợp"
                    : "No matching articles found"}
                </h4>
                <p>
                  {isVi
                    ? "Thử nhập từ khóa khác hoặc quay lại danh sách tất cả bài viết."
                    : "Try a different keyword or view all available articles."}
                </p>
                <button
                  type="button"
                  className="btn-reset-filter"
                  onClick={() => this.handleFilter("", "ALL")}
                >
                  {isVi ? "Xem tất cả bài viết" : "View All Articles"}
                </button>
              </div>
            )}
          </section>

          {/* 3. CÔNG CỤ THEO DÕI SỨC KHỎE (BMI + BÀI TEST) */}
          <section className="wellness-tools-section">
            <div className="editorial-section-head">
              <h2>
                {isVi
                  ? "Công cụ theo dõi & đánh giá sức khỏe"
                  : "Health Tracking & Screening Tools"}
              </h2>
              <p>
                {isVi
                  ? "Tự kiểm tra chỉ số cơ thể theo chuẩn WHO châu Á hoặc làm bài sàng lọc nhanh miễn phí"
                  : "Check your Asian-standard BMI or take a quick free clinical self-assessment"}
              </p>
            </div>

            <div className="tools-grid">
              {/* Tool 1: Interactive BMI Calculator */}
              <div className="tool-card bmi-card">
                <div className="tool-header">
                  <div className="tool-icon bg-teal">
                    <Calculator size={20} />
                  </div>
                  <div>
                    <span className="tool-tag">
                      {isVi ? "TÍNH CHỈ SỐ CƠ THỂ" : "BODY MASS INDEX"}
                    </span>
                    <h3>
                      {isVi
                        ? "Kiểm tra nhanh chỉ số BMI (Chuẩn châu Á)"
                        : "Quick BMI Check (Asian Standard)"}
                    </h3>
                  </div>
                </div>

                <div className="bmi-inputs-row">
                  <div className="bmi-field">
                    <label>{isVi ? "Chiều cao (cm)" : "Height (cm)"}</label>
                    <input
                      type="number"
                      min="80"
                      max="230"
                      value={bmiHeight}
                      onChange={(e) =>
                        this.setState({ bmiHeight: e.target.value })
                      }
                    />
                  </div>
                  <div className="bmi-field">
                    <label>{isVi ? "Cân nặng (kg)" : "Weight (kg)"}</label>
                    <input
                      type="number"
                      min="15"
                      max="250"
                      value={bmiWeight}
                      onChange={(e) =>
                        this.setState({ bmiWeight: e.target.value })
                      }
                    />
                  </div>
                </div>

                {bmiInfo ? (
                  <div className="bmi-result-box">
                    <div className="bmi-score-row">
                      <div>
                        <span className="score-lbl">
                          {isVi ? "Chỉ số BMI của bạn" : "Your BMI Score"}
                        </span>
                        <div
                          className="score-num"
                          style={{ color: bmiInfo.color }}
                        >
                          {bmiInfo.value}
                        </div>
                      </div>
                      <span
                        className="status-badge"
                        style={{
                          color: bmiInfo.color,
                          backgroundColor: bmiInfo.bg,
                        }}
                      >
                        {bmiInfo.status}
                      </span>
                    </div>

                    <div className="bmi-scale-bar">
                      <div className="scale-track">
                        <div
                          className="scale-marker"
                          style={{ left: `${bmiInfo.percent}%` }}
                        ></div>
                      </div>
                      <div className="scale-labels">
                        <span>{isVi ? "Thiếu cân" : "Underweight"}</span>
                        <span>{isVi ? "Bình thường" : "Normal"}</span>
                        <span>{isVi ? "Thừa cân" : "Overweight"}</span>
                        <span>{isVi ? "Béo phì" : "Obese"}</span>
                      </div>
                    </div>

                    <p className="bmi-advice">{bmiInfo.advice}</p>

                    {bmiInfo.consultRoute && (
                      <button
                        type="button"
                        className="btn-bmi-consult"
                        onClick={() =>
                          this.props.navigate(bmiInfo.consultRoute)
                        }
                      >
                        <Stethoscope size={14} />
                        <span>{bmiInfo.consultLabel}</span>
                        <ArrowRight size={14} />
                      </button>
                    )}
                  </div>
                ) : (
                  <div className="bmi-empty">
                    {isVi
                      ? "Nhập chiều cao và cân nặng hợp lệ để xem đánh giá ngay."
                      : "Enter a valid height and weight to see your instant assessment."}
                  </div>
                )}
              </div>

              {/* Tool 2: Self Health Test + Daily Healthy Checklist */}
              <div className="tool-card test-card">
                <div className="tool-header">
                  <div className="tool-icon bg-teal">
                    <Stethoscope size={20} />
                  </div>
                  <div>
                    <span className="tool-tag">
                      {isVi ? "SÀNG LỌC TRỰC TUYẾN" : "ONLINE SCREENING"}
                    </span>
                    <h3>
                      {isVi
                        ? "Bài Test Đánh Giá Sức Khỏe Miễn Phí"
                        : "Free Health Self-Assessment Quiz"}
                    </h3>
                  </div>
                </div>

                <p className="test-desc">
                  {isVi
                    ? "Thực hiện nhanh 8 bộ câu hỏi sàng lọc khoa học (PHQ-9, GAD-7, Tim mạch, Giấc ngủ...) giúp nhận diện sớm nguy cơ sức khỏe chỉ trong 2 phút."
                    : "Complete 8 evidence-based screening quizzes (PHQ-9, GAD-7, Heart, Sleep...) to spot early health risks in just 2 minutes."}
                </p>

                <div className="quick-habits">
                  <div className="habit-item">
                    <Droplets size={15} />
                    <span>
                      {isVi
                        ? "Uống đủ 2L nước mỗi ngày"
                        : "Drink 2L of water daily"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <Moon size={15} />
                    <span>
                      {isVi
                        ? "Ngủ trước 23:00 (7–8 giờ)"
                        : "Sleep before 11 PM (7–8 hrs)"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <HeartPulse size={15} />
                    <span>
                      {isVi
                        ? "Vận động nhẹ 30 phút/ngày"
                        : "30 mins of light exercise/day"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <CalendarCheck size={15} />
                    <span>
                      {isVi
                        ? "Khám định kỳ 6 tháng/lần"
                        : "Check-up every 6 months"}
                    </span>
                  </div>
                </div>

                <div className="test-actions">
                  <button
                    type="button"
                    className="btn-start-test"
                    onClick={() => this.props.navigate("/health-test")}
                  >
                    <PlayCircle size={16} />
                    <span>
                      {isVi
                        ? "Làm bài test sức khỏe ngay"
                        : "Start Health Test Now"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-book-consult"
                    onClick={this.handleBookConsultFromScreening}
                  >
                    {isVi ? "Đặt bác sĩ tư vấn" : "Book a Doctor"}
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 4. 4 TRỤ CỘT SỐNG KHỎE CHỦ ĐỘNG — KẾT HỢP BENTO + ẢNH THẬT + MÀU Y TẾ TRẦM */}
          <section className="wellness-pillars-section">
            <div className="pillars-bento-layout">
              <aside className="pillars-lead-panel">
                <div className="lead-top">
                  <span className="lead-kicker">
                    {isVi
                      ? "Hội đồng chuyên môn Life Care"
                      : "Life Care Medical Council"}
                  </span>
                  <div className="lead-script">
                    {isVi
                      ? "Chủ động chăm sóc mỗi ngày"
                      : "Proactive daily care"}
                  </div>
                  <h2>
                    {isVi
                      ? "4 nguyên tắc sống khỏe bền vững"
                      : "4 Pillars of Sustainable Healthy Living"}
                  </h2>
                  <p>
                    {isVi
                      ? "Khuyến nghị thực hành hằng ngày từ đội ngũ chuyên gia Nội khoa, Dinh dưỡng và Y học dự phòng Bệnh viện Life Care Đà Nẵng."
                      : "Everyday preventive practices recommended by Life Care Da Nang's Internal Medicine, Nutrition, and Preventive Care specialists."}
                  </p>
                </div>

                <div className="lead-metrics">
                  <div className="lead-metric-item">
                    <strong>{isVi ? "30 phút/ngày" : "30 mins/day"}</strong>
                    <span>
                      {isVi
                        ? "Vận động & cân bằng thể chất"
                        : "Daily movement & vitality"}
                    </span>
                  </div>
                  <div className="lead-metric-item">
                    <strong>{isVi ? "6 tháng/lần" : "Every 6 months"}</strong>
                    <span>
                      {isVi
                        ? "Tầm soát sức khỏe định kỳ"
                        : "Routine preventive check-up"}
                    </span>
                  </div>
                </div>

                <div className="lead-actions">
                  <button
                    type="button"
                    className="btn-lead-primary"
                    onClick={() => this.props.navigate("/general-exam")}
                  >
                    <span>
                      {isVi
                        ? "Khám tổng quát định kỳ"
                        : "Explore Check-Up Packages"}
                    </span>
                    <ArrowRight size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn-lead-secondary"
                    onClick={() => this.props.navigate("/doctors")}
                  >
                    <span>
                      {isVi ? "Chọn bác sĩ tư vấn" : "Browse Specialists"}
                    </span>
                  </button>
                </div>
              </aside>

              <div className="pillars-grid">
                {WELLNESS_PILLARS.map((item, idx) => {
                  const PillarIcon = item.icon;
                  const stepNum = String(idx + 1).padStart(2, "0");
                  return (
                    <article
                      key={idx}
                      className={`pillar-box theme-${item.theme}`}
                    >
                      <div
                        className={`pillar-media ${item.photo ? "" : "no-photo"}`}
                      >
                        {item.photo ? (
                          <img
                            src={item.photo}
                            alt={isVi ? item.titleVi : item.titleEn}
                            style={{ objectPosition: item.photoPos }}
                          />
                        ) : (
                          <PillarIcon
                            size={54}
                            strokeWidth={1.4}
                            className="pillar-media-icon"
                          />
                        )}
                        <span className="pillar-index-pill">{stepNum}</span>
                      </div>

                      <div className="pillar-body">
                        <div className="pillar-title-row">
                          <div className="pillar-badge">
                            <PillarIcon size={17} strokeWidth={2} />
                          </div>
                          <div>
                            <h3>{isVi ? item.titleVi : item.titleEn}</h3>
                            <div className="pillar-sub">
                              {isVi ? item.subtitleVi : item.subtitleEn}
                            </div>
                          </div>
                        </div>

                        <ul>
                          {(isVi ? item.tipsVi : item.tipsEn).map(
                            (tip, tIdx) => (
                              <li key={tIdx}>
                                <CheckCircle2 size={14} />
                                <span>{tip}</span>
                              </li>
                            )
                          )}
                        </ul>

                        <button
                          type="button"
                          className="pillar-cta"
                          onClick={() => this.props.navigate(item.route)}
                        >
                          <span>{isVi ? item.ctaVi : item.ctaEn}</span>
                          <ArrowRight size={14} />
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        </main>

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    language: state.app.language,
    routerSearch: state.router?.location?.search || "",
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    navigate: (path) => dispatch(push(path)),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(HandBookPage);
