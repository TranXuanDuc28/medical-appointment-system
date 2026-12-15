import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import {
  ArrowRight,
  Baby,
  Bone,
  BookOpen,
  Calculator,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Droplets,
  Eye,
  HeartPulse,
  LayoutGrid,
  Leaf,
  Moon,
  PlayCircle,
  Search,
  ShieldCheck,
  Smile,
  Sparkles,
  Star,
  Stethoscope,
  Utensils,
  X,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import { getAllHandBook } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import "./HandBookPage.scss";

const DEFAULT_HANDBOOK_IMAGE =
  "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=800&q=80";

const TOPIC_FILTERS = [
  {
    key: "ALL",
    labelVi: "Tất cả bài viết",
    labelEn: "All Articles",
    icon: LayoutGrid,
    keywords: [],
  },
  {
    key: "DERMA",
    labelVi: "Da liễu & Thẩm mỹ",
    labelEn: "Dermatology & Aesthetics",
    icon: Sparkles,
    keywords: ["nám", "da", "nâng cơ", "mặt", "melasma", "face", "skin", "derma"],
  },
  {
    key: "PEDIATRIC",
    labelVi: "Nhi khoa & Tiêm chủng",
    labelEn: "Pediatrics & Vaccination",
    icon: Baby,
    keywords: ["trẻ em", "tiêm chủng", "children", "vaccination", "nhi", "pediatric"],
  },
  {
    key: "SPINE",
    labelVi: "Cơ xương khớp & Cột sống",
    labelEn: "Orthopedics & Spine",
    icon: Bone,
    keywords: ["cột sống", "cong vẹo", "xương khớp", "scoliosis", "spine", "joint"],
  },
];

const WELLNESS_PILLARS = [
  {
    theme: "teal",
    icon: Utensils,
    titleVi: "Dinh dưỡng cân bằng",
    titleEn: "Balanced Nutrition",
    subtitleVi: "Ăn sạch • Đủ chất • Giảm đường muối",
    subtitleEn: "Clean Eating • Balanced Macros • Low Sugar & Sodium",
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
    theme: "blue",
    icon: HeartPulse,
    titleVi: "Vận động & Giấc ngủ",
    titleEn: "Exercise & Sleep",
    subtitleVi: "30 phút mỗi ngày • Ngủ sâu 7–8 giờ",
    subtitleEn: "30 Mins Daily • 7–8 Hours of Deep Sleep",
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
    theme: "indigo",
    icon: ShieldCheck,
    titleVi: "Tầm soát phòng bệnh sớm",
    titleEn: "Early Preventive Screening",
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
    route: "/medical-facility?tab=packages",
  },
  {
    theme: "rose",
    icon: Smile,
    titleVi: "Chăm sóc tinh thần",
    titleEn: "Mental Well-Being",
    subtitleVi: "Giảm stress • Cân bằng cảm xúc",
    subtitleEn: "Stress Relief • Emotional Balance",
    tipsVi: [
      "Thực hành hít thở sâu 4-7-8 khi căng thẳng, mệt mỏi",
      "Dành thời gian trò chuyện, kết nối cùng gia đình & bạn bè",
      "Chủ động trao đổi bác sĩ tâm lý khi mất ngủ kéo dài",
    ],
    tipsEn: [
      "Practice 4-7-8 deep breathing whenever stressed or fatigued",
      "Make time to connect with family and close friends",
      "Reach out to a specialist if insomnia or anxiety persists",
    ],
    ctaVi: "Tư vấn bác sĩ trực tuyến",
    ctaEn: "Online Doctor Consultation",
    route: "/chat-patient?doctorId=17&topic=mental",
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

      // Máy tính BMI tương tác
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
    const text = `${title} ${excerpt}`.toLowerCase();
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

      const res = await getAllHandBook({ lang }).catch(() => ({ errCode: -1 }));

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

          let excerpt = markdownContent
            .replace(/[#*`_[\]()>-]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 150);
          if (excerpt.length >= 150) excerpt += "...";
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

          return {
            id: item.id,
            title,
            image: img || DEFAULT_HANDBOOK_IMAGE,
            excerpt,
            views: item.views || 0,
            published: item.published || "",
            author: authorName,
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
    const term = searchTerm.toLowerCase().trim();
    const topicObj = TOPIC_FILTERS.find((t) => t.key === topicKey);

    const filtered = handbooks.filter((item) => {
      const haystack = `${item.title} ${item.excerpt}`.toLowerCase();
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

    const featuredArticle =
      filteredHandbooks.length > 0 ? filteredHandbooks[0] : null;
    const remainingArticles =
      filteredHandbooks.length > 1 ? filteredHandbooks.slice(1) : [];
    const bmiInfo = this.computeBmi(isVi);

    return (
      <div className="healthy-living-page">
        <HomeHeader isShowBanner={false} />

        {/* 1. HERO BANNER SỐNG KHỎE LIFE CARE */}
        <section className="healthy-hero">
          <div className="hero-inner">
            <div className="hero-badge">
              <Leaf size={15} />
              <span>
                {isVi
                  ? "SỐNG KHỎE CÙNG LIFE CARE • KIẾN THỨC Y KHOA CHÍNH THỐNG"
                  : "HEALTHY LIVING • VERIFIED MEDICAL KNOWLEDGE"}
              </span>
            </div>
            <h1 className="hero-title">
              {isVi ? (
                <>
                  Sống Khỏe Mỗi Ngày — <span>Chủ Động Phòng Bệnh Từ Sớm</span>
                </>
              ) : (
                <>
                  Live Healthy Every Day —{" "}
                  <span>Proactive Preventive Care</span>
                </>
              )}
            </h1>
            <p className="hero-subtitle">
              {isVi
                ? "Cẩm nang y khoa được biên soạn và kiểm duyệt bởi đội ngũ bác sĩ Life Care, kết hợp công cụ theo dõi BMI và bài kiểm tra sức khỏe trực tuyến miễn phí."
                : "Doctor-reviewed wellness articles combined with an interactive BMI calculator and free online health self-assessments."}
            </p>

            {/* Quick Search inside Hero */}
            <div className="hero-search-wrap">
              <div className="hero-search-bar">
                <Search size={18} className="search-icon" />
                <input
                  type="text"
                  placeholder={
                    isVi
                      ? "Tìm bài viết: nám da, tiêm chủng trẻ em, cột sống, nâng cơ..."
                      : "Search articles: skincare, vaccination, scoliosis..."
                  }
                  value={searchTerm}
                  onChange={this.handleSearchChange}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="clear-btn"
                    onClick={() => this.handleFilter("", selectedTopic)}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>
            </div>

            {/* Hero Trust Strip */}
            <div className="hero-highlights">
              <div className="hl-pill">
                <CheckCircle2 size={15} />
                <span>
                  {isVi
                    ? "100% Bác sĩ kiểm duyệt nội dung"
                    : "100% Doctor-reviewed content"}
                </span>
              </div>
              <div className="hl-pill">
                <Calculator size={15} />
                <span>
                  {isVi
                    ? "Công cụ tính BMI chuẩn WHO"
                    : "WHO-standard BMI calculator"}
                </span>
              </div>
              <div className="hl-pill">
                <ClipboardCheck size={15} />
                <span>
                  {isVi
                    ? "Bài test sức khỏe miễn phí"
                    : "Free online health self-tests"}
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. STICKY TOPIC FILTER BAR */}
        <div className="healthy-filter-sticky">
          <div className="filter-inner">
            {TOPIC_FILTERS.map((topic) => {
              const TopicIcon = topic.icon;
              return (
                <button
                  key={topic.key}
                  type="button"
                  className={`topic-pill ${
                    selectedTopic === topic.key ? "active" : ""
                  }`}
                  onClick={() => this.handleTopicChip(topic.key)}
                >
                  <TopicIcon size={15} />
                  <span>{isVi ? topic.labelVi : topic.labelEn}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="healthy-main-container">
          {/* 3. CÔNG CỤ SỐNG KHỎE TƯƠNG TÁC (BMI + BÀI TEST SỨC KHỎE) */}
          <section className="wellness-tools-section">
            <div className="tools-grid">
              {/* Tool 1: Interactive BMI Calculator */}
              <div className="tool-card bmi-card">
                <div className="tool-header">
                  <div className="tool-icon bg-teal">
                    <Calculator size={22} />
                  </div>
                  <div>
                    <span className="tool-tag">
                      {isVi ? "CÔNG CỤ TƯƠNG TÁC" : "INTERACTIVE TOOL"}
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
                  <div className="tool-icon bg-blue">
                    <Stethoscope size={22} />
                  </div>
                  <div>
                    <span className="tool-tag">
                      {isVi ? "TẦM SOÁT TRỰC TUYẾN" : "ONLINE SCREENING"}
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
                    ? "Thực hiện nhanh các bộ câu hỏi sàng lọc khoa học giúp nhận diện sớm nguy cơ căng thẳng, rối loạn giấc ngủ và tình trạng sức khỏe tổng thể chỉ trong 2 phút."
                    : "Complete quick evidence-based screening quizzes to spot early signs of stress, sleep issues, and overall wellness risks in just 2 minutes."}
                </p>

                <div className="quick-habits">
                  <div className="habit-item">
                    <Droplets size={16} />
                    <span>
                      {isVi
                        ? "Uống đủ 2L nước mỗi ngày"
                        : "Drink 2L of water daily"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <Moon size={16} />
                    <span>
                      {isVi
                        ? "Ngủ trước 23:00 (7–8 giờ)"
                        : "Sleep before 11 PM (7–8 hrs)"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <HeartPulse size={16} />
                    <span>
                      {isVi
                        ? "Vận động nhẹ 30 phút/ngày"
                        : "30 mins of light exercise/day"}
                    </span>
                  </div>
                  <div className="habit-item">
                    <CalendarCheck size={16} />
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
                    <PlayCircle size={17} />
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

          {/* 4. CẨM NANG Y KHOA TỪ BÁC SĨ LIFE CARE */}
          <section className="handbook-articles-section">
            <div className="section-head-row">
              <div>
                <h2 className="section-heading">
                  {isVi
                    ? "Cẩm Nang Y Khoa Nổi Bật"
                    : "Featured Medical Handbook"}
                </h2>
                <p className="section-sub">
                  {isVi
                    ? "Kiến thức điều trị, phòng bệnh và chăm sóc sức khỏe được kiểm duyệt chuyên môn"
                    : "Clinically reviewed guides on treatment, prevention, and everyday healthcare"}
                </p>
              </div>
              <span className="count-pill">
                {isVi
                  ? `${filteredHandbooks.length} bài viết`
                  : `${filteredHandbooks.length} ${
                      filteredHandbooks.length === 1 ? "article" : "articles"
                    }`}
              </span>
            </div>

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
                {/* Featured Article */}
                {featuredArticle && !searchTerm && selectedTopic === "ALL" && (
                  <div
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
                      <span className="media-tag">
                        {this.getTopicLabel(featuredArticle.topicKey, isVi)}
                      </span>
                    </div>
                    <div className="featured-info">
                      <span className="hot-badge">
                        <Star size={13} />{" "}
                        {isVi ? "BÀI VIẾT NỔI BẬT" : "FEATURED ARTICLE"}
                      </span>
                      <h3>{featuredArticle.title}</h3>
                      <p>{featuredArticle.excerpt}</p>
                      <div className="featured-meta">
                        <span className="d-inline-flex align-items-center gap-1">
                          <Stethoscope size={14} /> {featuredArticle.author}
                        </span>
                        <span className="d-inline-flex align-items-center gap-1">
                          <Eye size={14} /> {featuredArticle.views}{" "}
                          {isVi ? "lượt xem" : "views"}
                        </span>
                        <span className="d-inline-flex align-items-center gap-1">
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
                  </div>
                )}

                {/* Articles Grid */}
                <div className="articles-grid">
                  {(searchTerm || selectedTopic !== "ALL"
                    ? filteredHandbooks
                    : remainingArticles
                  ).map((article) => (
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
                        <span className="card-topic-badge">
                          {this.getTopicLabel(article.topicKey, isVi)}
                        </span>
                      </div>
                      <div className="card-content">
                        <h3 className="card-title" title={article.title}>
                          {article.title}
                        </h3>
                        <p className="card-excerpt">{article.excerpt}</p>
                        <div className="card-footer">
                          <div className="meta-left">
                            <span className="d-inline-flex align-items-center gap-1">
                              <Eye size={13} /> {article.views}
                            </span>
                            <span className="d-inline-flex align-items-center gap-1">
                              <Clock size={13} />{" "}
                              {isVi ? "4 phút" : "4 min"}
                            </span>
                          </div>
                          <span className="read-link d-inline-flex align-items-center gap-1">
                            {isVi ? "Đọc tiếp" : "Read more"}{" "}
                            <ArrowRight size={14} />
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-box">
                <BookOpen size={42} />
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

          {/* 5. 4 TRỤ CỘT SỐNG KHỎE CHỦ ĐỘNG */}
          <section className="wellness-pillars-section">
            <div className="pillars-header">
              <span className="sub-pill">
                {isVi ? "NGUYÊN TẮC VÀNG MỖI NGÀY" : "DAILY GOLDEN HABITS"}
              </span>
              <h2>
                {isVi
                  ? "4 Trụ Cột Giúp Bạn Sống Khỏe Bền Vững"
                  : "4 Pillars of Sustainable Healthy Living"}
              </h2>
              <p>
                {isVi
                  ? "Khuyến nghị thực hành hằng ngày từ các chuyên gia Nội khoa & Dinh dưỡng Bệnh viện Life Care"
                  : "Everyday health practices recommended by Life Care's Internal Medicine & Nutrition specialists"}
              </p>
            </div>

            <div className="pillars-grid">
              {WELLNESS_PILLARS.map((item, idx) => {
                const PillarIcon = item.icon;
                return (
                  <div key={idx} className={`pillar-box theme-${item.theme}`}>
                    <div className={`pillar-badge icon-${item.theme}`}>
                      <PillarIcon size={22} />
                    </div>
                    <h3>{isVi ? item.titleVi : item.titleEn}</h3>
                    <div className="pillar-sub">
                      {isVi ? item.subtitleVi : item.subtitleEn}
                    </div>
                    <ul>
                      {(isVi ? item.tipsVi : item.tipsEn).map((tip, tIdx) => (
                        <li key={tIdx}>
                          <CheckCircle2 size={15} />
                          <span>{tip}</span>
                        </li>
                      ))}
                    </ul>
                    <button
                      type="button"
                      className="pillar-cta"
                      onClick={() => this.props.navigate(item.route)}
                    >
                      <span>{isVi ? item.ctaVi : item.ctaEn}</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        </div>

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
