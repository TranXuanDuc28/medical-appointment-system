import React, { Component } from "react";
import { withRouter } from "react-router-dom";
import { connect } from "react-redux";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  CalendarCheck,
  ClipboardList,
  Clock,
  Eye,
  Facebook,
  FileText,
  Home,
  Info,
  Link2,
  Linkedin,
  List,
  MessageSquare,
  ShieldCheck,
  Stethoscope,
  Twitter,
  UserCheck,
} from "lucide-react";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import {
  getAllDetailHandBookById,
  getRelatedHandBooks,
} from "../../../services/userServices";
import LoadingSpinner from "../../../components/LoadingSpinner";
import { LANGUAGE } from "../../../utils";
import "./HandBookDetail.scss";

const DEFAULT_COVER_IMAGE =
  "https://images.unsplash.com/photo-1505751172876-fa1923c5c528?auto=format&fit=crop&w=1000&q=80";

const CATEGORY_EN_MAP = {
  "tim mạch & phòng bệnh": "Cardiology & Prevention",
  "da liễu & thẩm mỹ": "Dermatology & Aesthetics",
  "nhi khoa & tiêm chủng": "Pediatrics & Vaccination",
  "cơ xương khớp & cột sống": "Orthopedics & Spine",
  "tiêu hóa & gan mật": "Gastroenterology & Liver",
  "hô hấp & bệnh phổi": "Pulmonology & Respiratory",
  "thần kinh & đột quỵ": "Neurology & Stroke",
  "sản phụ khoa": "Obstetrics & Gynecology",
  "cẩm nang": "Health Guide",
};

const localizeCategory = (rawCategory, isVi) => {
  if (!rawCategory) return isVi ? "Cẩm nang y tế" : "Health Guide";
  if (isVi) return rawCategory;
  const key = String(rawCategory).trim().toLowerCase();
  return CATEGORY_EN_MAP[key] || rawCategory;
};

const resolveArticleContext = (category = "", title = "") => {
  const text = `${category} ${title}`.toLowerCase();
  if (
    text.includes("tim mạch") ||
    text.includes("huyết áp") ||
    text.includes("đột quỵ") ||
    text.includes("cardio") ||
    text.includes("blood pressure") ||
    text.includes("stroke")
  ) {
    return {
      specialtyId: 2,
      doctorId: 2,
      labelVi: "Tim mạch",
      labelEn: "Cardiology",
    };
  }
  if (
    text.includes("nhi khoa") ||
    text.includes("trẻ em") ||
    text.includes("tiêm chủng") ||
    text.includes("pediatric") ||
    text.includes("children") ||
    text.includes("vaccination")
  ) {
    return {
      specialtyId: 3,
      doctorId: 3,
      labelVi: "Nhi khoa",
      labelEn: "Pediatrics",
    };
  }
  if (
    text.includes("xương khớp") ||
    text.includes("cột sống") ||
    text.includes("đĩa đệm") ||
    text.includes("loãng xương") ||
    text.includes("scoliosis") ||
    text.includes("spine") ||
    text.includes("osteoporosis") ||
    text.includes("orthopedic")
  ) {
    return {
      specialtyId: 5,
      doctorId: 14,
      labelVi: "Cơ xương khớp & Cột sống",
      labelEn: "Orthopedics & Spine",
    };
  }
  if (
    text.includes("tiêu hóa") ||
    text.includes("dạ dày") ||
    text.includes("gan") ||
    text.includes("gastro") ||
    text.includes("digest")
  ) {
    return {
      specialtyId: 4,
      doctorId: 13,
      labelVi: "Tiêu hóa & Gan mật",
      labelEn: "Gastroenterology",
    };
  }
  if (
    text.includes("hô hấp") ||
    text.includes("phổi") ||
    text.includes("pulmo") ||
    text.includes("respiratory")
  ) {
    return {
      specialtyId: 9,
      doctorId: 18,
      labelVi: "Hô hấp & Bệnh phổi",
      labelEn: "Pulmonology",
    };
  }
  if (
    text.includes("thần kinh") ||
    text.includes("giấc ngủ") ||
    text.includes("neuro") ||
    text.includes("sleep")
  ) {
    return {
      specialtyId: 8,
      doctorId: 17,
      labelVi: "Thần kinh & Đột quỵ",
      labelEn: "Neurology",
    };
  }
  return {
    specialtyId: 1,
    doctorId: 1,
    labelVi: "Nội tổng quát",
    labelEn: "General Medicine",
  };
};

const estimateReadMinutes = (html = "") => {
  const plain = String(html)
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!plain) return 2;
  const words = plain.split(" ").filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180));
};

class HandBookDetail extends Component {
  constructor(props) {
    super(props);
    this.state = {
      data: null,
      relatedArticles: [],
      loading: true,
      error: null,
      headings: [],
      activeHeadingId: "",
      readMinutes: 3,
    };
    this.observer = null;
  }

  componentDidMount() {
    this.loadData();
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.match.params.id !== this.props.match.params.id ||
      prevProps.language !== this.props.language
    ) {
      this.loadData();
    }
  }

  componentWillUnmount() {
    if (this.observer) {
      this.observer.disconnect();
    }
  }

  loadData = async () => {
    const id = this.props.match.params.id;
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
    this.setState({
      loading: true,
      error: null,
      data: null,
      relatedArticles: [],
      headings: [],
      activeHeadingId: "",
    });

    const isVi = this.props.language !== LANGUAGE.EN;
    if (!id) {
      this.setState({
        loading: false,
        error: isVi ? "Không tìm thấy ID bài viết" : "Article ID not found",
      });
      return;
    }

    try {
      const res = await getAllDetailHandBookById({
        id,
        lang: this.props.language,
      });
      if (this.props.match.params.id !== id) return;

      if (res && res.data) {
        const rawHtml = res.data?.handbookMarkdown?.contentHTML || "";
        const processed = this.processContentWithAnchors(rawHtml);
        const readMinutes = estimateReadMinutes(rawHtml);

        this.setState(
          {
            data: {
              ...res.data,
              contentHTML: processed.html,
            },
            headings: processed.headings,
            activeHeadingId: processed.headings[0]?.id || "",
            readMinutes,
            loading: false,
          },
          () => {
            setTimeout(() => {
              this.observeHeadings();
            }, 120);
          }
        );

        try {
          const relatedRes = await getRelatedHandBooks({
            id,
            limit: 4,
            lang: this.props.language,
          });
          if (relatedRes && Array.isArray(relatedRes.data)) {
            this.setState({ relatedArticles: relatedRes.data });
          }
        } catch (relatedError) {
          console.error("Error fetching related articles:", relatedError);
        }
      } else {
        this.setState({
          loading: false,
          error: isVi ? "Không tìm thấy bài viết" : "Article not found",
        });
      }
    } catch (e) {
      console.error("Error fetching handbook:", e);
      this.setState({
        loading: false,
        error: isVi
          ? "Có lỗi xảy ra khi tải bài viết"
          : "An error occurred while loading the article",
      });
    }
  };

  generateSlug = (text) => {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/đ/g, "d")
      .replace(/\s+/g, "-")
      .replace(/[^a-z0-9-]/g, "")
      .replace(/-+/g, "-")
      .replace(/^-|-$/g, "");
  };

  processContentWithAnchors = (contentHTML) => {
    if (!contentHTML) return { html: "", headings: [] };

    const parser = new DOMParser();
    const doc = parser.parseFromString(contentHTML, "text/html");

    const headingsData = [];
    const usedIds = new Set();
    const headings = doc.querySelectorAll("h1, h2, h3, h4");

    headings.forEach((h, index) => {
      const text = h.textContent.trim();
      if (!text) return;

      let id = this.generateSlug(text) || `section-${index}`;
      if (usedIds.has(id)) {
        id = `${id}-${index}`;
      }
      usedIds.add(id);

      h.setAttribute("id", id);
      h.className = `${h.className || ""} content-section`.trim();

      headingsData.push({
        id,
        text,
        level: parseInt(h.tagName.charAt(1), 10),
      });
    });

    return {
      html: doc.body.innerHTML,
      headings: headingsData,
    };
  };

  observeHeadings = () => {
    if (this.observer) this.observer.disconnect();
    if (!this.state.headings.length) return;

    const options = {
      root: null,
      rootMargin: "-90px 0px -55% 0px",
      threshold: 0.1,
    };

    this.observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          this.setState({ activeHeadingId: entry.target.id });
        }
      });
    }, options);

    this.state.headings.forEach((h) => {
      const el = document.getElementById(h.id);
      if (el) this.observer.observe(el);
    });
  };

  scrollToSection = (sectionId) => {
    const element = document.getElementById(sectionId);
    if (!element) return;

    element.scrollIntoView({
      behavior: "smooth",
      block: "start",
    });
    this.setState({ activeHeadingId: sectionId });
    this.highlightSection(sectionId);
  };

  highlightSection = (sectionId) => {
    document.querySelectorAll(".content-section").forEach((section) => {
      section.classList.remove("highlighted");
    });

    const target = document.getElementById(sectionId);
    if (target) {
      target.classList.add("highlighted");
      setTimeout(() => {
        target.classList.remove("highlighted");
      }, 2400);
    }
  };

  handleShare = (platform) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const url = window.location.href;
    const title =
      this.state.data?.handbookData?.title ||
      this.state.data?.title ||
      (isVi ? "Cẩm nang y tế Life Care" : "Life Care Medical Guide");

    if (platform === "copy") {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(url)
          .then(() => {
            toast.success(
              isVi
                ? "Đã sao chép liên kết bài viết!"
                : "Article link copied to clipboard!"
            );
          })
          .catch(() => {
            toast.info(url);
          });
      } else {
        toast.info(url);
      }
      return;
    }

    let shareUrl = "";
    if (platform === "facebook") {
      shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(
        url
      )}`;
    } else if (platform === "twitter") {
      shareUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(
        url
      )}&text=${encodeURIComponent(title)}`;
    } else if (platform === "linkedin") {
      shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(
        url
      )}`;
    }

    if (shareUrl) {
      window.open(shareUrl, "_blank", "width=600,height=450");
    }
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const {
      data,
      relatedArticles,
      loading,
      error,
      headings,
      activeHeadingId,
      readMinutes,
    } = this.state;

    if (loading) {
      return (
        <div className="handbook-detail-page">
          <HomeHeader isShowBanner={false} />
          <div className="loading-container">
            <LoadingSpinner
              size="large"
              text={isVi ? "Đang tải bài viết..." : "Loading article..."}
            />
          </div>
          <HomeFooter />
        </div>
      );
    }

    if (error || !data || !data.handbookData) {
      return (
        <div className="handbook-detail-page">
          <HomeHeader isShowBanner={false} />
          <div className="error-container">
            <div className="error-card">
              <div className="error-icon">
                {error ? <AlertTriangle size={34} /> : <FileText size={34} />}
              </div>
              <h3>
                {error
                  ? isVi
                    ? "Không thể tải bài viết"
                    : "Unable to Load Article"
                  : isVi
                  ? "Không tìm thấy bài viết"
                  : "Article Not Found"}
              </h3>
              <p>
                {error ||
                  (isVi
                    ? "Bài viết bạn đang tìm kiếm có thể đã bị xóa hoặc tạm thời không khả dụng."
                    : "The article you are looking for does not exist or is currently unavailable.")}
              </p>
              <button
                type="button"
                className="btn-back-handbook"
                onClick={() => this.props.history.push("/handbook")}
              >
                <ArrowLeft size={16} />
                <span>
                  {isVi ? "Quay lại Cẩm nang sống khỏe" : "Back to Healthy Living"}
                </span>
              </button>
            </div>
          </div>
          <HomeFooter />
        </div>
      );
    }

    const articleTitle = data.handbookData.title || "";
    const categoryLabel = localizeCategory(data.category, isVi);
    const articleCtx = resolveArticleContext(data.category, articleTitle);
    const ctxSpecLabel = isVi ? articleCtx.labelVi : articleCtx.labelEn;
    const coverImage =
      data.image && (data.image.startsWith("http") || data.image.startsWith("data:"))
        ? data.image
        : DEFAULT_COVER_IMAGE;
    const renderedHtml =
      data.contentHTML || data.handbookMarkdown?.contentHTML || "";

    return (
      <div className="handbook-detail-page">
        <HomeHeader isShowBanner={false} />

        {/* Breadcrumb */}
        <div className="breadcrumb-strip">
          <div className="hb-detail-container">
            <nav className="hb-breadcrumb" aria-label="breadcrumb">
              <button
                type="button"
                onClick={() => this.props.history.push("/home")}
              >
                <Home size={14} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </button>
              <span className="sep">/</span>
              <button
                type="button"
                onClick={() => this.props.history.push("/handbook")}
              >
                <span>{isVi ? "Sống khỏe" : "Healthy Living"}</span>
              </button>
              <span className="sep">/</span>
              <span className="current" title={articleTitle}>
                {articleTitle}
              </span>
            </nav>
          </div>
        </div>

        {/* Hero Banner */}
        <section className="handbook-banner">
          <div
            className="banner-bg"
            style={{ backgroundImage: `url(${coverImage})` }}
          ></div>
          <div className="banner-overlay"></div>
          <div className="hb-detail-container banner-inner">
            <div className="banner-grid">
              <div className="banner-text">
                <span className="banner-category">{categoryLabel}</span>
                <h1 className="banner-title">{articleTitle}</h1>
                <div className="banner-meta">
                  <span className="meta-item">
                    <Calendar size={15} />
                    <span>
                      {data.published ||
                        (isVi ? "Chưa cập nhật" : "Not published")}
                    </span>
                  </span>
                  <span className="meta-item">
                    <Clock size={15} />
                    <span>
                      {isVi
                        ? `${readMinutes} phút đọc`
                        : `${readMinutes} min read`}
                    </span>
                  </span>
                  <span className="meta-item">
                    <Eye size={15} />
                    <span>
                      {data.views || 0} {isVi ? "lượt xem" : "views"}
                    </span>
                  </span>
                </div>
              </div>
              <div className="banner-cover-wrap">
                <div
                  className="banner-cover"
                  style={{ backgroundImage: `url(${coverImage})` }}
                  role="img"
                  aria-label={articleTitle}
                ></div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Body */}
        <main className="hb-detail-container hb-main-grid">
          {/* Left: Nội dung bài viết */}
          <article className="article-column">
            <div className="content-wrapper">
              {/* Khối Tác giả & Kiểm duyệt y khoa */}
              <div className="article-meta-bar">
                <div className="meta-people">
                  <div className="meta-chip">
                    <UserCheck size={16} />
                    <div>
                      <span className="lbl">
                        {isVi ? "Tác giả biên soạn" : "Written by"}
                      </span>
                      <strong>
                        {data.authors?.length > 0
                          ? data.authors.join(", ")
                          : "Life Care Team"}
                      </strong>
                    </div>
                  </div>
                  {data.reviewers?.length > 0 && (
                    <div className="meta-chip is-reviewed">
                      <ShieldCheck size={16} />
                      <div>
                        <span className="lbl">
                          {isVi ? "Kiểm duyệt chuyên môn" : "Medically reviewed by"}
                        </span>
                        <strong>{data.reviewers.join(", ")}</strong>
                      </div>
                    </div>
                  )}
                </div>
                <div className="meta-updated">
                  <span className="verified-badge">
                    <ShieldCheck size={13} />
                    {isVi ? "Kiến thức chuẩn y khoa" : "Clinically Verified"}
                  </span>
                  <span className="updated-date">
                    {isVi ? "Cập nhật:" : "Updated:"}{" "}
                    {data.updated || data.published || "—"}
                  </span>
                </div>
              </div>

              {/* Nội dung HTML có sẵn anchor ID cho Mục lục */}
              <div className="article-content">
                {renderedHtml ? (
                  <div
                    className="content-html"
                    dangerouslySetInnerHTML={{ __html: renderedHtml }}
                  ></div>
                ) : null}
              </div>

              {/* Khuyến cáo miễn trừ y khoa */}
              <div className="medical-disclaimer">
                <Info size={18} />
                <p>
                  {isVi
                    ? "Lưu ý y khoa: Nội dung bài viết được biên soạn nhằm mục đích cung cấp kiến thức tham khảo sức khỏe, không thay thế cho việc thăm khám, chẩn đoán hoặc phác đồ điều trị trực tiếp của bác sĩ chuyên khoa."
                    : "Medical Disclaimer: This article is provided for educational purposes only and does not replace direct clinical examination, diagnosis, or personalized medical advice from a qualified physician."}
                </p>
              </div>

              {/* Chia sẻ bài viết */}
              <div className="social-sharing">
                <span className="share-title">
                  {isVi ? "Chia sẻ bài viết này:" : "Share this article:"}
                </span>
                <div className="share-buttons">
                  <button
                    type="button"
                    className="share-btn is-fb"
                    onClick={() => this.handleShare("facebook")}
                  >
                    <Facebook size={15} />
                    <span>Facebook</span>
                  </button>
                  <button
                    type="button"
                    className="share-btn is-tw"
                    onClick={() => this.handleShare("twitter")}
                  >
                    <Twitter size={15} />
                    <span>Twitter</span>
                  </button>
                  <button
                    type="button"
                    className="share-btn is-li"
                    onClick={() => this.handleShare("linkedin")}
                  >
                    <Linkedin size={15} />
                    <span>LinkedIn</span>
                  </button>
                  <button
                    type="button"
                    className="share-btn is-copy"
                    onClick={() => this.handleShare("copy")}
                  >
                    <Link2 size={15} />
                    <span>{isVi ? "Sao chép link" : "Copy link"}</span>
                  </button>
                </div>
              </div>
            </div>
          </article>

          {/* Right: Sidebar Sticky */}
          <aside className="sidebar-column">
            <div className="sidebar-sticky">
              {/* 1. Mục lục bài viết (TOC) */}
              {headings.length > 0 && (
                <div className="sidebar-card toc-card">
                  <div className="card-head">
                    <List size={17} />
                    <h5>{isVi ? "Nội dung chính" : "Table of Contents"}</h5>
                  </div>
                  <ul className="toc-list">
                    {headings.map((item) => (
                      <li
                        key={item.id}
                        className={`toc-item toc-level-${item.level}`}
                      >
                        <button
                          type="button"
                          className={`toc-link ${
                            activeHeadingId === item.id ? "active" : ""
                          }`}
                          onClick={() => this.scrollToSection(item.id)}
                          title={
                            isVi
                              ? `Cuộn đến: ${item.text}`
                              : `Jump to: ${item.text}`
                          }
                        >
                          {item.text}
                        </button>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* 2. Đặt lịch khám đúng chuyên khoa của bài viết */}
              <div className="sidebar-card cta-card accent-teal">
                <div className="cta-icon-box teal">
                  <CalendarCheck size={22} />
                </div>
                <h5>
                  {isVi
                    ? `Đặt khám khoa ${ctxSpecLabel}`
                    : `Book ${ctxSpecLabel} Visit`}
                </h5>
                <p>
                  {isVi
                    ? `Kết nối trực tiếp với bác sĩ chuyên khoa ${ctxSpecLabel} đang thăm khám tại Life Care Đà Nẵng.`
                    : `Consult directly with board-certified ${ctxSpecLabel} specialists practicing at Life Care Da Nang.`}
                </p>
                <button
                  type="button"
                  className="btn-cta-primary"
                  onClick={() =>
                    this.props.history.push(
                      `/doctors?specialty=${articleCtx.specialtyId}&from=handbook-article`
                    )
                  }
                >
                  <Stethoscope size={16} />
                  <span>
                    {isVi ? "Đặt lịch bác sĩ ngay" : "Book a Specialist"}
                  </span>
                  <ArrowRight size={15} />
                </button>
              </div>

              {/* 3. Tư vấn trực tuyến với Bác sĩ & Bài test tầm soát */}
              <div className="sidebar-card cta-card accent-sky">
                <div className="cta-icon-box sky">
                  <MessageSquare size={22} />
                </div>
                <h5>
                  {isVi ? "Tư vấn & Tầm soát nhanh" : "Consult & Self-Screen"}
                </h5>
                <p>
                  {isVi
                    ? "Còn băn khoăn về triệu chứng? Nhắn trực tiếp bác sĩ chuyên khoa hoặc làm bài kiểm tra sức khỏe miễn phí."
                    : "Have questions about symptoms? Message a specialist directly or try a quick free health screening."}
                </p>
                <div className="cta-stack">
                  <button
                    type="button"
                    className="btn-cta-sky"
                    onClick={() =>
                      this.props.history.push(
                        `/chat-patient?doctorId=${articleCtx.doctorId}`
                      )
                    }
                  >
                    <MessageSquare size={15} />
                    <span>
                      {isVi ? "Chat với bác sĩ chuyên khoa" : "Chat with Specialist"}
                    </span>
                  </button>
                  <button
                    type="button"
                    className="btn-cta-ghost"
                    onClick={() => this.props.history.push("/health-test")}
                  >
                    <ClipboardList size={15} />
                    <span>
                      {isVi
                        ? "Làm bài test sức khỏe miễn phí"
                        : "Take a Free Health Test"}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </aside>
        </main>

        {/* Bài viết liên quan */}
        {relatedArticles.length > 0 && (
          <section className="related-articles-section">
            <div className="hb-detail-container">
              <div className="related-head">
                <h2>{isVi ? "Bài viết liên quan" : "Related Articles"}</h2>
                <button
                  type="button"
                  className="btn-view-all-hb"
                  onClick={() => this.props.history.push("/handbook")}
                >
                  <span>
                    {isVi ? "Xem tất cả cẩm nang" : "View All Articles"}
                  </span>
                  <ArrowRight size={15} />
                </button>
              </div>

              <div className="related-grid">
                {relatedArticles.map((item, idx) => {
                  const relTitle = item.handbookData?.title || "";
                  const relImg =
                    item.image &&
                    (item.image.startsWith("http") ||
                      item.image.startsWith("data:"))
                      ? item.image
                      : DEFAULT_COVER_IMAGE;
                  return (
                    <article
                      className="related-card"
                      key={item.id || idx}
                      onClick={() =>
                        this.props.history.push(`/handbook/${item.id}`)
                      }
                    >
                      <div className="related-thumb">
                        <img
                          src={relImg}
                          alt={relTitle}
                          onError={(e) => {
                            e.target.src = DEFAULT_COVER_IMAGE;
                          }}
                        />
                      </div>
                      <div className="related-body">
                        <span className="related-cat">
                          {localizeCategory(item.category, isVi)}
                        </span>
                        <h5 className="related-title">{relTitle}</h5>
                        <div className="related-meta">
                          <Calendar size={13} />
                          <span>
                            {item.published || (isVi ? "Gần đây" : "Recent")}
                          </span>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        <HomeFooter />
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default withRouter(connect(mapStateToProps)(HandBookDetail));
