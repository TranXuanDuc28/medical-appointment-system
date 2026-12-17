import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { FormattedMessage } from "react-intl";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Play,
  Star,
  Volume2,
  VolumeX,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";

const PATIENT_REVIEWS = [
  {
    initials: "MN",
    tone: "mint",
    name: "Nguyễn Minh Nhật",
    dateVi: "12/2026",
    dateEn: "Dec 2026",
    serviceVi: "Tim mạch • Tại viện",
    serviceEn: "Cardiology • In-Hospital",
    commentVi:
      "Đặt lịch trên web rất nhanh, đến quầy quét mã FastTrack chưa tới 1 phút là vào thẳng phòng khám. Bác sĩ tư vấn kỹ, thanh toán VietQR cực tiện.",
    commentEn:
      "Fast online booking—FastTrack QR check-in took under a minute. The cardiologist was thorough and VietQR checkout was seamless.",
  },
  {
    initials: "TH",
    tone: "sky",
    name: "Lê Thị Thu Hương",
    dateVi: "12/2026",
    dateEn: "Dec 2026",
    serviceVi: "Nhi khoa • Xét nghiệm",
    serviceEn: "Pediatrics • Lab Test",
    commentVi:
      "Bé nhà mình sốt nên đặt khám Nhi tại Life Care. Điều dưỡng lấy mẫu nhẹ nhàng, bé không khóc và có kết quả online ngay trong buổi chiều.",
    commentEn:
      "Booked a Life Care pediatric visit when my child had a fever. Gentle nurse, calm atmosphere, and lab results ready online the same afternoon.",
  },
  {
    initials: "ĐK",
    tone: "amber",
    name: "Trần Đăng Khoa",
    dateVi: "11/2026",
    dateEn: "Nov 2026",
    serviceVi: "Gói Khám Tổng quát",
    serviceEn: "General Check-Up",
    commentVi:
      "Bệnh viện sạch đẹp, trang thiết bị hiện đại và hướng dẫn từng khu rất rõ ràng. Đơn thuốc và kết quả đều lưu trên tài khoản nên rất dễ theo dõi.",
    commentEn:
      "Spotless modern hospital with clear guidance across departments. All prescriptions and reports stay neatly saved in my account.",
  },
  {
    initials: "PL",
    tone: "indigo",
    name: "Phạm Ngọc Lan",
    dateVi: "11/2026",
    dateEn: "Nov 2026",
    serviceVi: "Sản & Phụ khoa",
    serviceEn: "OB-GYN Care",
    commentVi:
      "Mình khám thai định kỳ ở đây suốt 9 tháng, bác sĩ rất tâm lý và giải thích từng chỉ số siêu âm rõ ràng. Không gian yên tĩnh, không bị đông đúc.",
    commentEn:
      "Attended prenatal check-ups here throughout my pregnancy. Doctors explained every ultrasound clearly in a calm, uncrowded environment.",
  },
  {
    initials: "VH",
    tone: "mint",
    name: "Võ Quốc Hưng",
    dateVi: "11/2026",
    dateEn: "Nov 2026",
    serviceVi: "Cơ xương khớp & Cột sống",
    serviceEn: "Orthopedics & Spine",
    commentVi:
      "Bị thoát vị đĩa đệm đi chụp MRI 3.0T xong có phim đọc ngay trong buổi sáng. Giáo sư tư vấn phác đồ tập phục hồi rất dễ hiểu, không vẽ bệnh.",
    commentEn:
      "Had a 3.0T MRI for my herniated disc with same-morning specialist review. Clear, honest recovery plan without unnecessary tests.",
  },
  {
    initials: "MT",
    tone: "sky",
    name: "Huỳnh Mỹ Tiên",
    dateVi: "10/2026",
    dateEn: "Oct 2026",
    serviceVi: "Tiêu hóa & Nội soi",
    serviceEn: "Gastroenterology",
    commentVi:
      "Nội soi dạ dày không đau cực kỳ nhẹ nhàng, tỉnh dậy không mệt. Mọi thủ tục bảo lãnh BHYT được quầy lễ tân hỗ trợ nhanh gọn trong vài phút.",
    commentEn:
      "Painless gastroscopy was remarkably smooth with quick recovery. Reception handled my health insurance paperwork within minutes.",
  },
  {
    initials: "QT",
    tone: "amber",
    name: "Đặng Quang Trung",
    dateVi: "10/2026",
    dateEn: "Oct 2026",
    serviceVi: "Tai Mũi Họng",
    serviceEn: "ENT Specialist",
    commentVi:
      "Thích nhất là xem được khung giờ trống thật của bác sĩ trước khi đặt. Tới đúng giờ là khám ngay, tiết kiệm cả buổi sáng đi làm.",
    commentEn:
      "Seeing real-time available slots before booking saved my whole morning—arrived on time and stepped straight into the consultation.",
  },
  {
    initials: "NA",
    tone: "indigo",
    name: "Bùi Ngọc Ánh",
    dateVi: "10/2026",
    dateEn: "Oct 2026",
    serviceVi: "Mắt & Khúc xạ",
    serviceEn: "Ophthalmology",
    commentVi:
      "Đưa mẹ đi khám mắt và tầm soát đục thủy tinh thể. Nhân viên điều dưỡng hỗ trợ tận tình từ cửa vào tới lúc lấy thuốc, rất đáng tin cậy.",
    commentEn:
      "Brought my mother for a cataract screening. Nurses guided us kindly from the entrance all the way to the pharmacy—truly trustworthy care.",
  },
];

const REVIEWS_PER_PAGE = 4;

const VIDEO_CHAPTERS = [
  {
    id: 0,
    time: 0,
    labelVi: "0:00 Giới thiệu",
    labelEn: "0:00 Intro",
    scriptVi:
      "Chào mừng bạn đến với Life Care, nền tảng chăm sóc sức khỏe và đặt lịch khám toàn diện.",
    scriptEn:
      "Welcome to Life Care, your comprehensive medical and healthcare booking platform.",
  },
  {
    id: 1,
    time: 5.5,
    labelVi: "0:05 Tổng quan",
    labelEn: "0:05 Overview",
    scriptVi:
      "Life Care quy tụ hơn 50 bác sĩ chuyên khoa đầu ngành và 12 chuyên khoa mũi nhọn với đánh giá hài lòng 4.9 trên 5 sao.",
    scriptEn:
      "Life Care connects you with over 50 top specialists across 12 medical departments with a 4.9 star patient rating.",
  },
  {
    id: 2,
    time: 12.0,
    labelVi: "0:12 Dịch vụ",
    labelEn: "0:12 Services",
    scriptVi:
      "Dễ dàng lựa chọn khám tại viện chuẩn quốc tế có bảo hiểm y tế, cùng trợ lý y tế AI hỗ trợ 24 trên 7.",
    scriptEn:
      "Choose between international-standard hospital visits with insurance support, plus a 24/7 AI health assistant.",
  },
  {
    id: 3,
    time: 18.0,
    labelVi: "0:18 Đặt lịch 3 bước",
    labelEn: "0:18 3-Step Booking",
    scriptVi:
      "Đặt lịch khám nhanh chỉ trong 30 giây với 3 bước: chọn chuyên khoa hoặc bác sĩ, chọn ngày giờ phù hợp, và xác nhận nhận mã tiếp đón ưu tiên FastTrack không cần xếp hàng.",
    scriptEn:
      "Book in 30 seconds in 3 simple steps: choose your specialty or doctor, pick a convenient time slot, and receive your FastTrack priority check-in code.",
  },
  {
    id: 4,
    time: 27.5,
    labelVi: "0:28 Bắt đầu ngay",
    labelEn: "0:28 Get Started",
    scriptVi:
      "Chăm sóc sức khỏe chủ động ngay hôm nay cùng Life Care. Tổng đài hỗ trợ 1900 2805.",
    scriptEn:
      "Take charge of your health today with Life Care. Hotline 1900 2805.",
  },
];

class About extends Component {
  constructor(props) {
    super(props);
    this.videoRef = React.createRef();
    this.lastSpokenChapter = -1;
    this.state = {
      isPlaying: false,
      activeChapter: 0,
      narrationEnabled: false,
      reviewPage: 0,
    };
  }

  componentWillUnmount() {
    this.stopSpeech();
  }

  stopSpeech = () => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
  };

  speakChapter = (chapterIdx) => {
    if (
      !this.state.narrationEnabled ||
      typeof window === "undefined" ||
      !window.speechSynthesis
    ) {
      return;
    }
    const chapter = VIDEO_CHAPTERS[chapterIdx];
    if (!chapter) return;

    const isVi = this.props.language !== LANGUAGE.EN;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(
      isVi ? chapter.scriptVi : chapter.scriptEn
    );
    utter.lang = isVi ? "vi-VN" : "en-US";
    utter.rate = 1.02;

    const voices = window.speechSynthesis.getVoices();
    const matched = voices.find((v) =>
      isVi
        ? v.lang.toLowerCase().startsWith("vi")
        : v.lang.toLowerCase().startsWith("en")
    );
    if (matched) utter.voice = matched;
    window.speechSynthesis.speak(utter);
  };

  handlePlayClick = () => {
    const vid = this.videoRef.current;
    if (!vid) return;
    if (vid.paused) {
      vid.play().catch(() => {});
    } else {
      vid.pause();
    }
  };

  handleTimeUpdate = () => {
    const vid = this.videoRef.current;
    if (!vid) return;
    const t = vid.currentTime;
    let chIdx = 0;
    for (let i = VIDEO_CHAPTERS.length - 1; i >= 0; i--) {
      if (t >= VIDEO_CHAPTERS[i].time) {
        chIdx = i;
        break;
      }
    }
    if (chIdx !== this.state.activeChapter) {
      this.setState({ activeChapter: chIdx });
    }
    if (this.state.isPlaying && chIdx !== this.lastSpokenChapter) {
      this.lastSpokenChapter = chIdx;
      this.speakChapter(chIdx);
    }
  };

  handleJumpChapter = (chapter) => {
    const vid = this.videoRef.current;
    if (!vid) return;
    vid.currentTime = chapter.time + 0.05;
    this.lastSpokenChapter = chapter.id;
    this.setState({ activeChapter: chapter.id });
    if (vid.paused) {
      vid.play().catch(() => {});
    }
    this.speakChapter(chapter.id);
  };

  toggleNarration = () => {
    this.setState(
      (prev) => ({ narrationEnabled: !prev.narrationEnabled }),
      () => {
        if (!this.state.narrationEnabled) {
          this.stopSpeech();
        } else if (this.state.isPlaying) {
          this.speakChapter(this.state.activeChapter);
        }
      }
    );
  };

  handleChangeReviewPage = (delta) => {
    const totalPages = Math.ceil(PATIENT_REVIEWS.length / REVIEWS_PER_PAGE);
    this.setState((prev) => ({
      reviewPage: (prev.reviewPage + delta + totalPages) % totalPages,
    }));
  };

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { isPlaying, activeChapter, narrationEnabled, reviewPage } =
      this.state;
    const totalPages = Math.ceil(PATIENT_REVIEWS.length / REVIEWS_PER_PAGE);
    const visibleReviews = PATIENT_REVIEWS.slice(
      reviewPage * REVIEWS_PER_PAGE,
      reviewPage * REVIEWS_PER_PAGE + REVIEWS_PER_PAGE
    );

    return (
      <div className="section-share section-about section-background">
        <div className="section-about-content">
          <div className="section-header-about">
            <span className="about-script-eyebrow">
              {isVi ? "Lắng nghe từ người bệnh" : "Voices of our patients"}
            </span>
            <h2 className="section-header">
              <FormattedMessage id="homepage.about" />
            </h2>
          </div>

          <div className="section-body">
            {/* Left: Life Care Official Intro & Quick-Booking Guide Video */}
            <div className="content-left">
              <div className="lifecare-video-box">
                <div className="video-stage">
                  <video
                    ref={this.videoRef}
                    className="lifecare-video-el"
                    controls
                    playsInline
                    preload="metadata"
                    poster={`${process.env.PUBLIC_URL || ""}/videos/lifecare-poster.jpg`}
                    onPlay={() => {
                      this.setState({ isPlaying: true });
                      if (this.lastSpokenChapter !== this.state.activeChapter) {
                        this.lastSpokenChapter = this.state.activeChapter;
                        this.speakChapter(this.state.activeChapter);
                      }
                    }}
                    onPause={() => {
                      this.setState({ isPlaying: false });
                      this.stopSpeech();
                    }}
                    onEnded={() => {
                      this.setState({ isPlaying: false });
                      this.lastSpokenChapter = -1;
                      this.stopSpeech();
                    }}
                    onTimeUpdate={this.handleTimeUpdate}
                  >
                    <source
                      src={`${process.env.PUBLIC_URL || ""}/videos/lifecare-intro.webm`}
                      type="video/webm"
                    />
                  </video>

                  {!isPlaying && (
                    <button
                      type="button"
                      className="video-play-overlay"
                      onClick={this.handlePlayClick}
                      aria-label="Play Life Care video"
                    >
                      <span className="play-circle">
                        <Play size={26} fill="#ffffff" strokeWidth={1.8} />
                      </span>
                      <span className="play-label">
                        {isVi
                          ? "Xem video giới thiệu & đặt lịch nhanh Life Care"
                          : "Watch Life Care overview & quick booking guide"}
                      </span>
                    </button>
                  )}
                </div>

                {/* Chapter Navigation + Optional Voice Narration */}
                <div className="video-controls-bar">
                  <div className="chapter-pills">
                    {VIDEO_CHAPTERS.slice(0, 4).map((ch) => (
                      <button
                        key={ch.id}
                        type="button"
                        className={`chapter-pill ${
                          activeChapter === ch.id ? "active" : ""
                        }`}
                        onClick={() => this.handleJumpChapter(ch)}
                      >
                        {isVi ? ch.labelVi : ch.labelEn}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    className={`narration-toggle ${
                      narrationEnabled ? "active" : ""
                    }`}
                    onClick={this.toggleNarration}
                    title={
                      isVi
                        ? "Bật/tắt giọng đọc thuyết minh"
                        : "Toggle voice narration"
                    }
                  >
                    {narrationEnabled ? (
                      <Volume2 size={14} />
                    ) : (
                      <VolumeX size={14} />
                    )}
                    <span>{isVi ? "Thuyết minh" : "Voice"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Unified Tight Horizontal Reviews Feed (4 items/page, 8 total) */}
            <div className="content-right patient-reviews-col">
              <div className="reviews-panel">
                <div className="reviews-summary-bar">
                  <div className="summary-left">
                    <div className="summary-score-pill">
                      <Star size={15} fill="#f59e0b" color="#f59e0b" />
                      <strong>4.9</strong>
                      <span>/ 5.0</span>
                    </div>
                    <div className="summary-copy">
                      <span className="summary-title">
                        {isVi
                          ? "1.280+ đánh giá xác thực tại Life Care"
                          : "1,280+ verified reviews at Life Care"}
                      </span>
                      <span className="summary-sub">
                        {isVi
                          ? "98% hài lòng bác sĩ • 99% đánh giá cao FastTrack"
                          : "98% doctor satisfaction • 99% recommend FastTrack"}
                      </span>
                    </div>
                  </div>

                  <div className="reviews-pager">
                    <span className="pager-count">
                      {reviewPage + 1}/{totalPages}
                    </span>
                    <button
                      type="button"
                      className="pager-btn"
                      onClick={() => this.handleChangeReviewPage(-1)}
                      aria-label={isVi ? "Đánh giá trước" : "Previous reviews"}
                    >
                      <ChevronLeft size={15} />
                    </button>
                    <button
                      type="button"
                      className="pager-btn"
                      onClick={() => this.handleChangeReviewPage(1)}
                      aria-label={isVi ? "Đánh giá tiếp" : "Next reviews"}
                    >
                      <ChevronRight size={15} />
                    </button>
                  </div>
                </div>

                <div className="reviews-feed-list">
                  {visibleReviews.map((rev, idx) => (
                    <article
                      className="review-row-item"
                      key={`${reviewPage}-${idx}`}
                    >
                      <div className={`review-avatar tone-${rev.tone}`}>
                        {rev.initials}
                      </div>
                      <div className="review-row-body">
                        <div className="review-row-head">
                          <div className="review-author-inline">
                            <span className="author-name">{rev.name}</span>
                            <span className="author-dot" aria-hidden="true">
                              •
                            </span>
                            <span className="author-service">
                              <CheckCircle2 size={12} />
                              <span>{isVi ? rev.serviceVi : rev.serviceEn}</span>
                            </span>
                          </div>
                          <div className="review-meta-right">
                            <div className="review-stars" aria-label="5 stars">
                              {[0, 1, 2, 3, 4].map((starIdx) => (
                                <Star
                                  key={starIdx}
                                  size={12}
                                  fill="#f59e0b"
                                  color="#f59e0b"
                                />
                              ))}
                            </div>
                            <span className="review-date">
                              {isVi ? rev.dateVi : rev.dateEn}
                            </span>
                          </div>
                        </div>
                        <p className="review-quote">
                          “{isVi ? rev.commentVi : rev.commentEn}”
                        </p>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedIn: state.user.isLoggedIn,
  language: state.app.language,
});

export default withRouter(connect(mapStateToProps)(About));
