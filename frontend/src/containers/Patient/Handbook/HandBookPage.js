import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import { getAllHandBook } from "../../../services/userServices";
import { LANGUAGE } from "../../../utils";
import "./HandBookPage.scss";

const DEFAULT_HANDBOOK_IMAGE =
  "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=800&q=80";

const TOPIC_FILTERS = [
  { key: "ALL", label: "Tất cả bài viết", icon: "fa-th-large", keywords: [] },
  {
    key: "DERMA",
    label: "Da liễu & Thẩm mỹ",
    icon: "fa-sun-o",
    keywords: ["nám", "da", "nâng cơ", "mặt", "melasma", "face"],
  },
  {
    key: "PEDIATRIC",
    label: "Nhi khoa & Tiêm chủng",
    icon: "fa-child",
    keywords: ["trẻ em", "tiêm chủng", "children", "vaccination", "nhi"],
  },
  {
    key: "SPINE",
    label: "Cơ xương khớp & Cột sống",
    icon: "fa-wheelchair",
    keywords: ["cột sống", "cong vẹo", "xương khớp", "scoliosis"],
  },
];

const WELLNESS_PILLARS = [
  {
    theme: "teal",
    icon: "fa-cutlery",
    title: "Dinh dưỡng cân bằng",
    subtitle: "Ăn sạch • Đủ chất • Giảm đường muối",
    tips: [
      "Tăng cường rau xanh, trái cây tươi tối thiểu 400g/ngày",
      "Uống đủ 1,5 – 2 lít nước lọc chia đều trong ngày",
      "Hạn chế đồ chiên rán, nước ngọt có gas và ăn mặn",
    ],
    cta: "Khám tổng quát & dinh dưỡng",
    route: "/general-exam",
  },
  {
    theme: "blue",
    icon: "fa-heartbeat",
    title: "Vận động & Giấc ngủ",
    subtitle: "30 phút mỗi ngày • Ngủ sâu 7–8 giờ",
    tips: [
      "Duy trì đi bộ nhanh, đạp xe hoặc yoga ít nhất 150 phút/tuần",
      "Hạn chế màn hình điện thoại 45 phút trước khi đi ngủ",
      "Giãn cơ cổ vai gáy 5 phút sau mỗi 1 giờ ngồi làm việc",
    ],
    cta: "Vật lý trị liệu tại nhà",
    route: "/at-home",
  },
  {
    theme: "indigo",
    icon: "fa-shield",
    title: "Tầm soát phòng bệnh sớm",
    subtitle: "Khám định kỳ 6 tháng / lần",
    tips: [
      "Xét nghiệm máu tổng quát, đường huyết, mỡ máu định kỳ",
      "Đo huyết áp thường xuyên với người trên 35 tuổi",
      "Tiêm phòng đầy đủ vắc xin theo khuyến cáo Bộ Y tế",
    ],
    cta: "Đặt lịch khám tại viện",
    route: "/medical-facility",
  },
  {
    theme: "rose",
    icon: "fa-smile-o",
    title: "Chăm sóc tinh thần",
    subtitle: "Giảm stress • Cân bằng cảm xúc",
    tips: [
      "Thực hành hít thở sâu 4-7-8 khi căng thẳng, mệt mỏi",
      "Dành thời gian trò chuyện, kết nối cùng gia đình & bạn bè",
      "Chủ động trao đổi bác sĩ tâm lý khi mất ngủ kéo dài",
    ],
    cta: "Tư vấn bác sĩ trực tuyến",
    route: "/chat-patient",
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

  componentDidMount() {
    window.scrollTo(0, 0);
    this.fetchData();
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.fetchData();
    }
  }

  detectTopicTag = (title = "", excerpt = "") => {
    const text = `${title} ${excerpt}`.toLowerCase();
    for (const f of TOPIC_FILTERS) {
      if (f.key === "ALL") continue;
      if (f.keywords.some((kw) => text.includes(kw))) {
        return f.label;
      }
    }
    return "Cẩm nang y tế";
  };

  fetchData = async () => {
    try {
      this.setState({ loading: true });
      const lang = this.props.language || "vi";

      const res = await getAllHandBook({ lang }).catch(() => ({ errCode: -1 }));

      let formatted = [];
      if (res && res.errCode === 0 && Array.isArray(res.data)) {
        formatted = res.data.map((item) => {
          let title =
            item.handbookData && item.handbookData.length > 0
              ? item.handbookData[0].title
              : item.title || "Cẩm nang sức khỏe";

          let markdownContent =
            item.handbookMarkdown && item.handbookMarkdown.length > 0
              ? item.handbookMarkdown[0].contentMarkdown || ""
              : "";

          let excerpt = markdownContent
            .replace(/[#*`_\[\]()>-]/g, " ")
            .replace(/\s+/g, " ")
            .trim()
            .slice(0, 150);
          if (excerpt.length >= 150) excerpt += "...";
          if (!excerpt) {
            excerpt =
              "Kiến thức y khoa chính thống, kinh nghiệm thăm khám và hướng dẫn chăm sóc sức khỏe được kiểm duyệt bởi đội ngũ bác sĩ Life Care.";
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
            topicTag: this.detectTopicTag(title, excerpt),
          };
        });
      }

      this.setState({
        handbooks: formatted,
        filteredHandbooks: formatted,
        loading: false,
      });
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

  computeBmi = () => {
    const h = parseFloat(this.state.bmiHeight);
    const w = parseFloat(this.state.bmiWeight);
    if (!h || !w || h < 50 || h > 250 || w < 10 || w > 300) {
      return null;
    }
    const hm = h / 100;
    const bmi = Number((w / (hm * hm)).toFixed(1));

    if (bmi < 18.5) {
      return {
        value: bmi,
        status: "Thiếu cân",
        color: "#0284c7",
        bg: "#e0f2fe",
        percent: Math.max(8, (bmi / 35) * 100),
        advice:
          "Bạn nên bổ sung thêm đạm chất lượng cao, tinh bột lành mạnh và chia thành 5 bữa nhỏ mỗi ngày.",
      };
    }
    if (bmi < 23) {
      return {
        value: bmi,
        status: "Cân đối lý tưởng",
        color: "#059669",
        bg: "#dcfce7",
        percent: Math.min(92, (bmi / 35) * 100),
        advice:
          "Chỉ số cơ thể rất đẹp theo chuẩn châu Á! Hãy tiếp tục duy trì chế độ ăn cân bằng và vận động 30 phút/ngày.",
      };
    }
    if (bmi < 25) {
      return {
        value: bmi,
        status: "Thừa cân nhẹ",
        color: "#d97706",
        bg: "#fef3c7",
        percent: Math.min(92, (bmi / 35) * 100),
        advice:
          "Nên giảm bớt tinh bột tinh chế, đồ ngọt và tăng cường cardio nhẹ 4–5 buổi/tuần kết hợp kiểm tra mỡ máu.",
      };
    }
    return {
      value: bmi,
      status: "Cần kiểm soát cân nặng",
      color: "#dc2626",
      bg: "#fee2e2",
      percent: Math.min(96, (bmi / 35) * 100),
      advice:
        "Bạn nên đặt lịch khám tổng quát và tư vấn lộ trình dinh dưỡng – chuyển hóa cùng bác sĩ Life Care.",
    };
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
    const bmiInfo = this.computeBmi();

    return (
      <div className="healthy-living-page">
        <HomeHeader isShowBanner={false} />

        {/* 1. HERO BANNER SỐNG KHỎE LIFE CARE */}
        <section className="healthy-hero">
          <div className="hero-inner">
            <div className="hero-badge">
              <i className="fa fa-leaf"></i>{" "}
              {isVi
                ? "SỐNG KHỎE CÙNG LIFE CARE • KIẾN THỨC Y KHOA CHÍNH THỐNG"
                : "HEALTHY LIVING • VERIFIED MEDICAL KNOWLEDGE"}
            </div>
            <h1 className="hero-title">
              {isVi ? (
                <>
                  Sống Khỏe Mỗi Ngày — <span>Chủ Động Phòng Bệnh Từ Sớm</span>
                </>
              ) : (
                <>
                  Live Healthy Every Day — <span>Proactive Preventive Care</span>
                </>
              )}
            </h1>
            <p className="hero-subtitle">
              {isVi
                ? "Cẩm nang y khoa được biên soạn và kiểm duyệt bởi đội ngũ bác sĩ Life Care, kết hợp công cụ theo dõi BMI và bài kiểm tra sức khỏe trực tuyến miễn phí."
                : "Doctor-reviewed wellness articles combined with interactive BMI calculator and free online health self-assessments."}
            </p>

            {/* Quick Search inside Hero */}
            <div className="hero-search-wrap">
              <div className="hero-search-bar">
                <i className="fa fa-search search-icon"></i>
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
                    <i className="fa fa-times"></i>
                  </button>
                )}
              </div>
            </div>

            {/* Hero Trust Strip */}
            <div className="hero-highlights">
              <div className="hl-pill">
                <i className="fa fa-check-circle"></i>
                <span>100% Bác sĩ kiểm duyệt nội dung</span>
              </div>
              <div className="hl-pill">
                <i className="fa fa-calculator"></i>
                <span>Công cụ tính BMI chuẩn WHO</span>
              </div>
              <div className="hl-pill">
                <i className="fa fa-clipboard"></i>
                <span>Bài test sức khỏe miễn phí</span>
              </div>
            </div>
          </div>
        </section>

        {/* 2. STICKY TOPIC FILTER BAR */}
        <div className="healthy-filter-sticky">
          <div className="filter-inner">
            {TOPIC_FILTERS.map((topic) => (
              <button
                key={topic.key}
                type="button"
                className={`topic-pill ${
                  selectedTopic === topic.key ? "active" : ""
                }`}
                onClick={() => this.handleTopicChip(topic.key)}
              >
                <i className={`fa ${topic.icon}`}></i>
                <span>{topic.label}</span>
              </button>
            ))}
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
                    <i className="fa fa-calculator"></i>
                  </div>
                  <div>
                    <span className="tool-tag">CÔNG CỤ TƯƠNG TÁC</span>
                    <h3>Kiểm tra nhanh chỉ số BMI (Chuẩn châu Á)</h3>
                  </div>
                </div>

                <div className="bmi-inputs-row">
                  <div className="bmi-field">
                    <label>Chiều cao (cm)</label>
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
                    <label>Cân nặng (kg)</label>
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
                        <span className="score-lbl">Chỉ số BMI của bạn</span>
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
                        <span>Thiếu cân</span>
                        <span>Bình thường</span>
                        <span>Thừa cân</span>
                        <span>Béo phì</span>
                      </div>
                    </div>

                    <p className="bmi-advice">{bmiInfo.advice}</p>
                  </div>
                ) : (
                  <div className="bmi-empty">
                    Nhập chiều cao và cân nặng hợp lệ để xem đánh giá ngay.
                  </div>
                )}
              </div>

              {/* Tool 2: Self Health Test + Daily Healthy Checklist */}
              <div className="tool-card test-card">
                <div className="tool-header">
                  <div className="tool-icon bg-blue">
                    <i className="fa fa-stethoscope"></i>
                  </div>
                  <div>
                    <span className="tool-tag">TẦM SOÁT TRỰC TUYẾN</span>
                    <h3>Bài Test Đánh Giá Sức Khỏe Miễn Phí</h3>
                  </div>
                </div>

                <p className="test-desc">
                  Thực hiện nhanh các bộ câu hỏi sàng lọc khoa học giúp nhận diện
                  sớm nguy cơ căng thẳng, rối loạn giấc ngủ và tình trạng sức
                  khỏe tổng thể chỉ trong 2 phút.
                </p>

                <div className="quick-habits">
                  <div className="habit-item">
                    <i className="fa fa-tint"></i>
                    <span>Uống đủ 2L nước mỗi ngày</span>
                  </div>
                  <div className="habit-item">
                    <i className="fa fa-moon-o"></i>
                    <span>Ngủ trước 23:00 (7–8 giờ)</span>
                  </div>
                  <div className="habit-item">
                    <i className="fa fa-heartbeat"></i>
                    <span>Vận động nhẹ 30 phút/ngày</span>
                  </div>
                  <div className="habit-item">
                    <i className="fa fa-calendar-check-o"></i>
                    <span>Khám định kỳ 6 tháng/lần</span>
                  </div>
                </div>

                <div className="test-actions">
                  <button
                    type="button"
                    className="btn-start-test"
                    onClick={() => this.props.navigate("/health-test")}
                  >
                    <i className="fa fa-play-circle"></i> Làm bài test sức khỏe
                    ngay
                  </button>
                  <button
                    type="button"
                    className="btn-book-consult"
                    onClick={() => this.props.navigate("/doctors")}
                  >
                    Đặt bác sĩ tư vấn
                  </button>
                </div>
              </div>
            </div>
          </section>

          {/* 4. CẨM NANG Y KHOA TỪ BÁC SĨ LIFE CARE */}
          <section className="handbook-articles-section">
            <div className="section-head-row">
              <div>
                <h2 className="section-heading">Cẩm Nang Y Khoa Nổi Bật</h2>
                <p className="section-sub">
                  Kiến thức điều trị, phòng bệnh và chăm sóc sức khỏe được kiểm
                  duyệt chuyên môn
                </p>
              </div>
              <span className="count-pill">
                {filteredHandbooks.length} bài viết
              </span>
            </div>

            {loading ? (
              <div className="loading-wrap">
                <div className="spinner-border text-primary" role="status" />
                <p>Đang tải danh sách bài viết sống khỏe...</p>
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
                        {featuredArticle.topicTag}
                      </span>
                    </div>
                    <div className="featured-info">
                      <span className="hot-badge">
                        <i className="fa fa-star"></i> BÀI VIẾT NỔI BẬT
                      </span>
                      <h3>{featuredArticle.title}</h3>
                      <p>{featuredArticle.excerpt}</p>
                      <div className="featured-meta">
                        <span>
                          <i className="fa fa-user-md"></i>{" "}
                          {featuredArticle.author}
                        </span>
                        <span>
                          <i className="fa fa-eye"></i> {featuredArticle.views}{" "}
                          lượt xem
                        </span>
                        <span>
                          <i className="fa fa-clock-o"></i> 5 phút đọc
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
                        <span>Đọc bài viết chi tiết</span>
                        <i className="fa fa-arrow-right"></i>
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
                          {article.topicTag}
                        </span>
                      </div>
                      <div className="card-content">
                        <h3 className="card-title" title={article.title}>
                          {article.title}
                        </h3>
                        <p className="card-excerpt">{article.excerpt}</p>
                        <div className="card-footer">
                          <div className="meta-left">
                            <span>
                              <i className="fa fa-eye"></i> {article.views}
                            </span>
                            <span>
                              <i className="fa fa-clock-o"></i> 4 phút
                            </span>
                          </div>
                          <span className="read-link">
                            Đọc tiếp <i className="fa fa-arrow-right"></i>
                          </span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-box">
                <i className="fa fa-book"></i>
                <h4>Không tìm thấy bài viết phù hợp</h4>
                <p>
                  Thử nhập từ khóa khác hoặc quay lại danh sách tất cả bài viết.
                </p>
                <button
                  type="button"
                  className="btn-reset-filter"
                  onClick={() => this.handleFilter("", "ALL")}
                >
                  Xem tất cả bài viết
                </button>
              </div>
            )}
          </section>

          {/* 5. 4 TRỤ CỘT SỐNG KHỎE CHỦ ĐỘNG */}
          <section className="wellness-pillars-section">
            <div className="pillars-header">
              <span className="sub-pill">NGUYÊN TẮC VÀNG MỖI NGÀY</span>
              <h2>4 Trụ Cột Giúp Bạn Sống Khỏe Bền Vững</h2>
              <p>
                Khuyến nghị thực hành hằng ngày từ các chuyên gia Nội khoa &amp;
                Dinh dưỡng Bệnh viện Life Care
              </p>
            </div>

            <div className="pillars-grid">
              {WELLNESS_PILLARS.map((item, idx) => (
                <div key={idx} className={`pillar-box theme-${item.theme}`}>
                  <div className={`pillar-badge icon-${item.theme}`}>
                    <i className={`fa ${item.icon}`}></i>
                  </div>
                  <h3>{item.title}</h3>
                  <div className="pillar-sub">{item.subtitle}</div>
                  <ul>
                    {item.tips.map((tip, tIdx) => (
                      <li key={tIdx}>
                        <i className="fa fa-check-circle"></i>
                        <span>{tip}</span>
                      </li>
                    ))}
                  </ul>
                  <button
                    type="button"
                    className="pillar-cta"
                    onClick={() => this.props.navigate(item.route)}
                  >
                    <span>{item.cta}</span>
                    <i className="fa fa-arrow-right"></i>
                  </button>
                </div>
              ))}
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
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    navigate: (path) => dispatch(push(path)),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(HandBookPage);
