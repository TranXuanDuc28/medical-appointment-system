import React, { Component } from "react";
import { connect } from "react-redux";
import { Link } from "react-router-dom";
import { push } from "connected-react-router";
import {
  AlertTriangle,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  ClipboardList,
  Clock,
  Home,
  Info,
  Loader2,
  MessageCircle,
  Search,
  Sparkles,
  UserRound,
  X,
} from "lucide-react";
import axios from "../../../axios";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import {
  getAllSpecialty,
  getHospitalPortal,
} from "../../../services/userServices";
import { LANGUAGE } from "../../../utils/constant";
import { getSpecialty3DIcon } from "../../../utils/specialtyIcons";
import heroLobbyBg from "../../../assets/images/banner/lifecare-reception-lobby.jpg";
import "./SpecialtyPage.scss";

const QUICK_SYMPTOM_CHIPS = [
  {
    labelVi: "Đau ngực / Huyết áp",
    labelEn: "Chest pain / BP",
    textVi: "Đau tức ngực, hồi hộp, tim đập nhanh và huyết áp cao",
    textEn: "Chest tightness, palpitations, and high blood pressure",
  },
  {
    labelVi: "Đau đầu / Mất ngủ",
    labelEn: "Headache / Sleep",
    textVi: "Đau đầu kéo dài, hoa mắt chóng mặt, khó ngủ nhiều ngày",
    textEn: "Persistent headache, dizziness, and insomnia",
  },
  {
    labelVi: "Ho kéo dài / Khó thở",
    labelEn: "Cough / Breathing",
    textVi: "Ho có đờm kéo dài hơn 1 tuần, khò khè và khó thở nhẹ",
    textEn: "Persistent cough with phlegm and mild shortness of breath",
  },
  {
    labelVi: "Đau dạ dày / Tiêu hóa",
    labelEn: "Stomach / GI",
    textVi: "Đau thượng vị, ợ chua, đầy bụng khó tiêu sau ăn",
    textEn: "Upper stomach pain, acid reflux, and bloating after meals",
  },
  {
    labelVi: "Đau khớp / Cột sống",
    labelEn: "Joints / Spine",
    textVi: "Đau mỏi thắt lưng lan xuống chân, cứng khớp buổi sáng",
    textEn: "Lower back pain radiating to legs and morning joint stiffness",
  },
];

const AI_KEY_KEYWORDS = {
  cardiology: ["tim mach", "cardio"],
  neurology: ["than kinh", "dot quy", "neuro"],
  respiratory: ["ho hap", "phoi", "pulmo", "respiratory"],
  digestive: ["tieu hoa", "gan mat", "gastro"],
  musculoskeletal: ["co xuong khop", "xuong khop", "orthopedic", "musculoskeletal"],
  spine: ["cot song", "xuong khop", "spine", "orthopedic"],
  ent: ["tai mui hong", "ent"],
  pediatrics: ["nhi khoa", "pediatric"],
  obgyn: ["san phu khoa", "obstetric", "gynecol"],
  ophthalmology: ["mat", "khuc xa", "ophthalm"],
  general: ["noi tong quat", "general"],
};

const normalizeText = (value = "") =>
  String(value || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();

const DISEASE_GROUPS = [
  {
    key: "ALL",
    labelVi: "Tất cả chuyên khoa",
    labelEn: "All Specialties",
    keywords: [],
  },
  {
    key: "INTERNAL_CARDIO",
    labelVi: "Nội khoa & Tim mạch",
    labelEn: "Internal & Cardiology",
    keywords: ["noi tong quat", "tim mach", "general", "cardio"],
  },
  {
    key: "GI_RESPIRATORY",
    labelVi: "Tiêu hóa & Hô hấp",
    labelEn: "GI & Respiratory",
    keywords: ["tieu hoa", "gan mat", "ho hap", "phoi", "gastro", "pulmo", "respiratory"],
  },
  {
    key: "NEURO_ORTHO",
    labelVi: "Thần kinh & Xương khớp",
    labelEn: "Neuro & Orthopedics",
    keywords: ["than kinh", "dot quy", "xuong", "cot song", "neuro", "orthopedic", "spine"],
  },
  {
    key: "PED_OBGYN",
    labelVi: "Nhi khoa & Sản phụ khoa",
    labelEn: "Pediatrics & OB-GYN",
    keywords: ["nhi", "san", "phu khoa", "pediatric", "obstetric", "gynecol"],
  },
  {
    key: "EYE_ENT",
    labelVi: "Mắt & Tai Mũi Họng",
    labelEn: "Eye & ENT",
    keywords: ["mat & khuc xa", "nhan khoa", "tai mui hong", "ophthalm", "ent"],
  },
];

const matchesGroup = (specialty, groupKey) => {
  if (groupKey === "ALL") return true;
  const group = DISEASE_GROUPS.find((g) => g.key === groupKey);
  if (!group) return true;
  const hay = normalizeText(specialty.name || "");
  return group.keywords.some((kw) => hay.includes(kw));
};

class SpecialtyPage extends Component {
  constructor(props) {
    super(props);
    this.state = {
      specialties: [],
      searchTerm: "",
      activeGroup: "ALL",
      loading: true,
      aiLoading: false,
      aiResult: null,
      aiError: "",
      aiQueryText: "",
    };
    this.resultsRef = React.createRef();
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

      const res = await getAllSpecialty({ lang }).catch(() => null);
      if (res && res.errCode === 0 && Array.isArray(res.data)) {
        const list = res.data.map((item) => ({
          id: item.id,
          name: item.name,
          description: item.description || "",
          headDoctor: null,
          headDoctorId: null,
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

  resolveSpecialtyForPrediction = (pred) => {
    const { specialties } = this.state;
    if (!pred || !Array.isArray(specialties) || specialties.length === 0) {
      return null;
    }
    if (pred.specialtyId) {
      const byId = specialties.find(
        (s) => Number(s.id) === Number(pred.specialtyId)
      );
      if (byId) return byId;
    }
    const keyWords = AI_KEY_KEYWORDS[pred.specialty_key] || [];
    const viNorm = normalizeText(pred.specialty_vi || "");
    const found = specialties.find((s) => {
      const nameNorm = normalizeText(s.name || "");
      if (viNorm && (nameNorm.includes(viNorm) || viNorm.includes(nameNorm))) {
        return true;
      }
      return keyWords.some((kw) => nameNorm.includes(kw));
    });
    return found || null;
  };

  runAiTriage = async (rawText) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const text = String(rawText || "").trim();
    if (text.length < 3) {
      this.setState({
        aiResult: null,
        aiError: isVi
          ? "Vui lòng mô tả triệu chứng từ 3 ký tự trở lên để AI phân tích."
          : "Please enter at least 3 characters describing your symptoms.",
      });
      return;
    }

    this.setState({
      aiLoading: true,
      aiError: "",
      aiQueryText: text,
      activeGroup: "ALL",
    });

    try {
      const res = await axios.post("/api/ai/triage", { text });
      if (res && res.errCode === 0 && res.data) {
        this.setState({ aiResult: res.data, aiLoading: false, aiError: "" }, () => {
          if (this.resultsRef && this.resultsRef.current) {
            this.resultsRef.current.scrollIntoView({
              behavior: "smooth",
              block: "start",
            });
          }
        });
      } else {
        this.setState({
          aiResult: null,
          aiLoading: false,
          aiError:
            (res && res.errMessage) ||
            (isVi
              ? "Không thể phân tích triệu chứng lúc này."
              : "Could not analyze symptoms right now."),
        });
      }
    } catch (e) {
      this.setState({
        aiResult: null,
        aiLoading: false,
        aiError: isVi
          ? "Dịch vụ AI tạm thời gián đoạn. Bạn vẫn có thể chọn chuyên khoa trực tiếp bên dưới."
          : "AI triage service is temporarily unavailable. You can still browse specialties below.",
      });
    }
  };

  handleSearchSubmit = (e) => {
    if (e) e.preventDefault();
    const text = (this.state.searchTerm || "").trim();
    if (text.length >= 3) {
      this.runAiTriage(text);
    }
  };

  clearAiTriage = () => {
    this.setState({
      aiResult: null,
      aiError: "",
      aiQueryText: "",
      aiLoading: false,
    });
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      specialties,
      searchTerm,
      activeGroup,
      loading,
      aiLoading,
      aiResult,
      aiError,
      aiQueryText,
    } = this.state;

    const term = normalizeText(searchTerm);
    const hasAiPanel = aiLoading || Boolean(aiResult) || Boolean(aiError);
    const filteredSpecialties = specialties.filter((item) => {
      if (!matchesGroup(item, activeGroup)) return false;
      if (!term || hasAiPanel) return true;
      const hay = normalizeText(
        `${item.name || ""} ${item.description || ""} ${item.headDoctor || ""}`
      );
      return hay.includes(term);
    });

    const groupItems = DISEASE_GROUPS.map((g) => ({
      ...g,
      count: specialties.filter((s) => matchesGroup(s, g.key)).length,
    })).filter((g) => g.key === "ALL" || g.count > 0);

    return (
      <div className="specialty-page-container">
        <HomeHeader isShowBanner={false} />

        {/* Breadcrumb Strip */}
        <div className="sp-breadcrumb-strip">
          <div className="sp-container">
            <nav className="hero-breadcrumb" aria-label="Breadcrumb">
              <button
                type="button"
                onClick={() => this.props.navigate("/home")}
              >
                <Home size={13} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <span className="sep">/</span>
              <span className="current">
                {isVi ? "Khám Chuyên khoa" : "Clinical Specialties"}
              </span>
            </nav>
          </div>
        </div>

        {/* 1. COMPACT SYMPTOM-FIRST HERO (SAGE MIST + SOFT LOBBY BACKDROP) */}
        <section className="specialty-hero-banner">
          <div
            className="hero-photo-backdrop"
            style={{ backgroundImage: `url(${heroLobbyBg})` }}
            aria-hidden="true"
          />
          <div className="hero-scrim" aria-hidden="true" />
          <div className="hero-inner">
            <span className="hero-script-tagline">
              {isVi
                ? "Bạn đang gặp vấn đề gì?"
                : "What symptoms are you experiencing?"}
            </span>

            <h1 className="hero-title">
              {isVi
                ? "Tìm đúng chuyên khoa theo triệu chứng"
                : "Find the Right Specialty for Your Symptoms"}
            </h1>

            <form
              className="hero-pill-search"
              onSubmit={this.handleSearchSubmit}
            >
              <Search size={18} className="search-icon" />
              <input
                type="text"
                className="search-input"
                placeholder={
                  isVi
                    ? "Nhập triệu chứng hoặc chuyên khoa: đau ngực, đau đầu, ho kéo dài..."
                    : "Type a symptom or specialty: chest pain, headache, cough..."
                }
                value={searchTerm}
                onChange={(e) => this.setState({ searchTerm: e.target.value })}
              />
              {searchTerm && (
                <button
                  type="button"
                  className="clear-search-btn"
                  onClick={() =>
                    this.setState({
                      searchTerm: "",
                      aiResult: null,
                      aiError: "",
                      aiQueryText: "",
                    })
                  }
                  aria-label={isVi ? "Xóa tìm kiếm" : "Clear search"}
                >
                  <X size={15} />
                </button>
              )}
              <button
                type="submit"
                className="btn-hero-search"
                disabled={aiLoading}
              >
                {aiLoading ? (
                  <Loader2 size={15} className="sp-spin" />
                ) : (
                  <Sparkles size={15} />
                )}
                <span>{isVi ? "Gợi ý AI" : "AI Suggest"}</span>
              </button>
            </form>

            <div className="symptom-chips-row">
              {QUICK_SYMPTOM_CHIPS.map((chip, idx) => {
                const sampleText = isVi ? chip.textVi : chip.textEn;
                const isActive =
                  normalizeText(aiQueryText) === normalizeText(sampleText);
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`symptom-chip ${isActive ? "is-active" : ""}`}
                    onClick={() => {
                      if (isActive) {
                        this.setState({
                          searchTerm: "",
                          aiResult: null,
                          aiError: "",
                          aiQueryText: "",
                        });
                      } else {
                        this.setState({ searchTerm: sampleText }, () => {
                          this.runAiTriage(sampleText);
                        });
                      }
                    }}
                  >
                    {isVi ? chip.labelVi : chip.labelEn}
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 2. TWO-COLUMN SYMPTOM FINDER WORKSPACE (1480px) */}
        <main className="sp-container specialty-main-wrapper">
          <div className="sp-two-col">
            {/* LEFT: Sticky Filter Rail (Text + Counts only, zero icons) */}
            <aside className="sp-filter-rail">
              <div className="rail-card">
                <h2 className="rail-title">
                  {isVi ? "Nhóm bệnh" : "Health Groups"}
                </h2>
                <ul className="rail-list" role="tablist">
                  {groupItems.map((group) => {
                    const isActive = activeGroup === group.key;
                    return (
                      <li key={group.key}>
                        <button
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          className={`rail-item ${isActive ? "is-active" : ""}`}
                          onClick={() =>
                            this.setState({ activeGroup: group.key })
                          }
                        >
                          <span className="rail-label">
                            {isVi ? group.labelVi : group.labelEn}
                          </span>
                          <span className="rail-count">{group.count}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>

              <div className="rail-help-card">
                <span className="help-eyebrow">
                  {isVi ? "CHƯA RÕ CHỌN KHOA NÀO?" : "NOT SURE WHICH ONE?"}
                </span>
                <h3>
                  {isVi
                    ? "Gợi ý chuyên khoa trong 2 phút"
                    : "2-Minute Specialty Guidance"}
                </h3>
                <p>
                  {isVi
                    ? "Làm bài kiểm tra sức khỏe miễn phí hoặc nhắn bác sĩ Nội tổng quát để được định hướng."
                    : "Take a free self-screening test or message our General Medicine physician."}
                </p>
                <div className="rail-help-actions">
                  <button
                    type="button"
                    className="btn-rail-primary"
                    onClick={() => this.props.navigate("/health-test")}
                  >
                    <ClipboardList size={14} />
                    <span>{isVi ? "Làm bài test" : "Health Test"}</span>
                  </button>
                  <button
                    type="button"
                    className="btn-rail-outline"
                    onClick={() =>
                      this.props.navigate("/chat-patient?doctorId=1")
                    }
                  >
                    <MessageCircle size={14} />
                    <span>{isVi ? "Hỏi bác sĩ" : "Ask Doctor"}</span>
                  </button>
                </div>
              </div>
            </aside>

            {/* RIGHT: AI Triage Result + Wide Horizontal Specialty Cards */}
            <section className="sp-results-col" ref={this.resultsRef}>
              {hasAiPanel && (
                <div className="sp-ai-triage-card">
                  <div className="ai-card-head">
                    <div className="ai-card-title-wrap">
                      <div className="ai-icon-badge">
                        <Sparkles size={18} />
                      </div>
                      <div>
                        <h3>
                          {isVi
                            ? "Gợi ý chuyên khoa từ AI Sàng lọc triệu chứng"
                            : "AI Symptom Triage Recommendations"}
                        </h3>
                        {aiQueryText && (
                          <p className="ai-query-echo">
                            {isVi ? "Triệu chứng: " : "Symptoms: "}
                            <span>“{aiQueryText}”</span>
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="ai-card-head-right">
                      {aiResult && aiResult.model_version && (
                        <span className="ai-model-pill">
                          NLP · {aiResult.model_version}
                        </span>
                      )}
                      <button
                        type="button"
                        className="ai-close-btn"
                        onClick={this.clearAiTriage}
                        aria-label={isVi ? "Đóng gợi ý AI" : "Close AI results"}
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>

                  {aiLoading && (
                    <div className="ai-loading-row">
                      <Loader2 size={20} className="sp-spin" />
                      <span>
                        {isVi
                          ? "Mô hình NLP đang phân tích triệu chứng và đánh giá mức độ ưu tiên..."
                          : "NLP model is analyzing symptoms and urgency level..."}
                      </span>
                    </div>
                  )}

                  {!aiLoading && aiError && (
                    <div className="ai-notice-bar is-warn">
                      <Info size={16} />
                      <span>{aiError}</span>
                    </div>
                  )}

                  {!aiLoading && aiResult && !aiResult.available && (
                    <div className="ai-notice-bar is-warn">
                      <Info size={16} />
                      <span>
                        {aiResult.reason ||
                          (isVi
                            ? "Dịch vụ AI tạm thời không khả dụng, vui lòng chọn chuyên khoa thủ công bên dưới."
                            : "AI triage service is currently unavailable. Please choose a specialty manually below.")}
                      </span>
                    </div>
                  )}

                  {!aiLoading && aiResult && aiResult.available && (
                    <div className="ai-result-body">
                      <div
                        className={`ai-urgency-banner is-${String(
                          aiResult.urgency || "ROUTINE"
                        ).toLowerCase()}`}
                      >
                        {aiResult.urgency === "EMERGENCY" ? (
                          <AlertTriangle size={18} />
                        ) : aiResult.urgency === "URGENT" ? (
                          <Clock size={18} />
                        ) : (
                          <CheckCircle2 size={18} />
                        )}
                        <div className="ai-urgency-text">
                          <strong>
                            {aiResult.urgency === "EMERGENCY"
                              ? isVi
                                ? "Cảnh báo dấu hiệu khẩn cấp"
                                : "Emergency Warning"
                              : aiResult.urgency === "URGENT"
                              ? isVi
                                ? "Khuyến nghị khám sớm trong ngày"
                                : "Same-day Consultation Recommended"
                              : isVi
                              ? "Mức độ thường — có thể đặt lịch khám"
                              : "Routine — Ready to Book"}
                          </strong>
                          <span>{aiResult.advice}</span>
                        </div>
                      </div>

                      {Array.isArray(aiResult.predictions) &&
                        aiResult.predictions.length > 0 && (
                          <div className="ai-pred-grid">
                            {aiResult.predictions.map((pred, idx) => {
                              const matched =
                                this.resolveSpecialtyForPrediction(pred);
                              const pct = Math.round(
                                (Number(pred.probability) || 0) * 100
                              );
                              const displayName =
                                (matched && matched.name) ||
                                pred.specialty_vi ||
                                pred.specialty_key;
                              return (
                                <div
                                  key={`${pred.specialty_key}-${idx}`}
                                  className={`ai-pred-card ${
                                    idx === 0 ? "is-top" : ""
                                  }`}
                                >
                                  <div className="ai-pred-top">
                                    <span className="ai-pred-rank">
                                      #{idx + 1}
                                    </span>
                                    <span className="ai-pred-pct">{pct}%</span>
                                  </div>
                                  <div className="ai-pred-name">
                                    {displayName}
                                  </div>
                                  <div className="ai-pred-bar">
                                    <div
                                      className="ai-pred-fill"
                                      style={{ width: `${Math.max(8, pct)}%` }}
                                    />
                                  </div>
                                  {matched ? (
                                    <Link
                                      to={`/detail-specialty/${matched.id}`}
                                      className="ai-pred-link"
                                    >
                                      <span>
                                        {isVi
                                          ? "Xem khoa & đặt lịch"
                                          : "View & Book"}
                                      </span>
                                      <ArrowRight size={14} />
                                    </Link>
                                  ) : (
                                    <button
                                      type="button"
                                      className="ai-pred-link"
                                      onClick={() =>
                                        this.setState({
                                          searchTerm: pred.specialty_vi || "",
                                          aiResult: null,
                                        })
                                      }
                                    >
                                      <span>
                                        {isVi ? "Lọc danh sách" : "Filter list"}
                                      </span>
                                      <ArrowRight size={14} />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}

                      {aiResult.uncertain && aiResult.uncertain_hint && (
                        <div className="ai-notice-bar is-info">
                          <Info size={15} />
                          <span>{aiResult.uncertain_hint}</span>
                        </div>
                      )}

                      {aiResult.disclaimer && (
                        <p className="ai-disclaimer">{aiResult.disclaimer}</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              <div className="list-header-bar">
                <h2>
                  {isVi ? "Danh sách chuyên khoa" : "Clinical Specialties"}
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
                  {(term || activeGroup !== "ALL") && (
                    <button
                      type="button"
                      className="btn-clear-all"
                      onClick={() =>
                        this.setState({ searchTerm: "", activeGroup: "ALL" })
                      }
                    >
                      {isVi ? "Xem tất cả" : "Show all"}
                    </button>
                  )}
                </div>
              </div>

              {loading ? (
                <div className="specialty-loading-box">
                  <Loader2 size={28} className="sp-spin" />
                  <p>
                    {isVi
                      ? "Đang tải danh sách chuyên khoa..."
                      : "Loading specialties..."}
                  </p>
                </div>
              ) : filteredSpecialties.length > 0 ? (
                <div className="sp-horizontal-list">
                  {filteredSpecialties.map((specialty) => {
                    const icon3DSrc = getSpecialty3DIcon(specialty.name);
                    const desc =
                      specialty.description ||
                      (isVi
                        ? "Thăm khám, chẩn đoán và điều trị chuyên sâu cùng đội ngũ bác sĩ giàu kinh nghiệm tại Life Care."
                        : "Specialized diagnosis and treatment with experienced Life Care physicians.");

                    return (
                      <article
                        key={specialty.id}
                        className="sp-row-card"
                        onClick={() => this.handleSpecialtyClick(specialty)}
                      >
                        <div className="sp-row-icon-stage">
                          <img
                            src={icon3DSrc}
                            alt={specialty.name}
                            className="sp-row-3d-img"
                            loading="lazy"
                          />
                        </div>

                        <div className="sp-row-body">
                          <h3 className="specialty-name">{specialty.name}</h3>
                          <p className="specialty-desc">{desc}</p>

                          <div className="sp-row-meta">
                            {specialty.headDoctor && (
                              <div className="head-doctor-row">
                                <UserRound size={14} />
                                <span>
                                  {isVi ? "Phụ trách: " : "Lead: "}
                                  {specialty.headDoctorId ? (
                                    <Link
                                      to={`/detail-doctor/${specialty.headDoctorId}`}
                                      className="lead-doctor-link"
                                      onClick={(e) => e.stopPropagation()}
                                      title={
                                        isVi
                                          ? "Xem hồ sơ & lịch khám của bác sĩ"
                                          : "View doctor profile"
                                      }
                                    >
                                      <span>{specialty.headDoctor}</span>
                                      <ArrowUpRight
                                        size={13}
                                        className="lead-arrow"
                                      />
                                    </Link>
                                  ) : (
                                    <strong>{specialty.headDoctor}</strong>
                                  )}
                                </span>
                              </div>
                            )}

                            <span className="doc-count-pill">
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
                          </div>
                        </div>

                        <div className="sp-row-cta">
                          <span className="btn-explore-pill">
                            <span>
                              {isVi ? "Xem lịch khám" : "View schedule"}
                            </span>
                            <ArrowRight size={15} />
                          </span>
                        </div>
                      </article>
                    );
                  })}
                </div>
              ) : (
                <div className="no-specialty-found">
                  <Search size={34} />
                  <h3>
                    {isVi
                      ? "Không tìm thấy chuyên khoa phù hợp"
                      : "No matching specialties found"}
                  </h3>
                  <p>
                    {isVi
                      ? `Không có chuyên khoa nào khớp với bộ lọc hiện tại. Hãy thử từ khóa khác hoặc xem toàn bộ chuyên khoa.`
                      : `No specialty matched your current filter. Try another keyword or view all departments.`}
                  </p>
                  <button
                    type="button"
                    className="btn-reset-empty"
                    onClick={() =>
                      this.setState({ searchTerm: "", activeGroup: "ALL" })
                    }
                  >
                    {isVi ? "Hiển thị tất cả chuyên khoa" : "Show All Specialties"}
                  </button>
                </div>
              )}
            </section>
          </div>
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
