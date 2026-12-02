import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import { FormattedMessage } from "react-intl";
import { LANGUAGE } from "../../../utils";
import anh1 from "../../../assets/images/about/images.png";
import anh2 from "../../../assets/images/about/images (1).png";
import anh3 from "../../../assets/images/about/vietnam-television-vtv8-logo-png_seeklogo-554877.png";
import anh4 from "../../../assets/images/about/vtv-cn-th-logo-png_seeklogo-503391.png";
import anh5 from "../../../assets/images/about/xem-tivi-vtv6-2.png";
import anh6 from "../../../assets/images/about/vtv2-logo.jpg";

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
      "Dễ dàng lựa chọn khám tại viện chuẩn quốc tế có bảo hiểm y tế, hoặc dịch vụ bác sĩ và xét nghiệm tận nhà 24 trên 7.",
    scriptEn:
      "Choose between international-standard hospital visits with insurance support, or 24/7 at-home doctors and testing.",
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

  render() {
    const isVi = this.props.language !== LANGUAGE.EN;
    const { isPlaying, activeChapter, narrationEnabled } = this.state;

    return (
      <div className="section-share section-about section-background">
        <div className="section-about-content">
          <div className="section-header">
            <FormattedMessage id="homepage.about" />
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
                        <i className="fa fa-play"></i>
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
                    <i
                      className={`fa ${
                        narrationEnabled ? "fa-volume-up" : "fa-volume-off"
                      }`}
                    ></i>
                    <span>{isVi ? "Thuyết minh" : "Voice"}</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Right: Media Press Logos */}
            <div className="content-right">
              {[anh1, anh2, anh3, anh4, anh5, anh6].map((img, idx) => (
                <div className="image-container" key={idx}>
                  <div
                    className="image-about"
                    style={{
                      backgroundImage: `url(${img})`,
                    }}
                  ></div>
                </div>
              ))}
            </div>
          </div>
        </div>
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

export default withRouter(connect(mapStateToProps)(About));
