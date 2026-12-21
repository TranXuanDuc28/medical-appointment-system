import React, { Component } from "react";
import { withRouter } from "react-router-dom";
import { connect } from "react-redux";
import "slick-carousel/slick/slick.css";
import Slider from "react-slick";
import { ArrowRight, Eye } from "lucide-react";
import { NextArrow, PrevArrow } from "../CustomArrows";
import { getAllHandBook } from "../../../services/userServices";
import { FormattedMessage } from "react-intl";
import { LANGUAGE } from "../../../utils";
import defaultHandbookImg from "../../../assets/images/HandBook/144434-dia-chi-kham-chua-benh-cong-veo-cot-song-tre-em.png";

class HandBook extends Component {
  state = {
    handbooks: [],
    loading: true,
    isMobile: typeof window !== "undefined" ? window.innerWidth <= 768 : false,
  };

  async componentDidMount() {
    this.getAllHandBook();
    if (typeof window !== "undefined" && window.matchMedia) {
      this._mql = window.matchMedia("(max-width: 768px)");
      this._handleMedia = (e) => this.setState({ isMobile: e.matches });
      this.setState({ isMobile: this._mql.matches });
      if (this._mql.addEventListener) {
        this._mql.addEventListener("change", this._handleMedia);
      } else if (this._mql.addListener) {
        this._mql.addListener(this._handleMedia);
      }
    }
  }

  componentWillUnmount() {
    if (this._mql && this._handleMedia) {
      if (this._mql.removeEventListener) {
        this._mql.removeEventListener("change", this._handleMedia);
      } else if (this._mql.removeListener) {
        this._mql.removeListener(this._handleMedia);
      }
    }
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      this.getAllHandBook();
    }
  }

  getAllHandBook = async () => {
    try {
      const res = await getAllHandBook({ lang: this.props.language });
      this.setState({ handbooks: (res && res.data) || [], loading: false });
    } catch (e) {
      this.setState({ loading: false });
    }
  };

  handleClickHandBook = (id) => {
    this.props.history.push(`/handbook/${id}`);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  render() {
    const { handbooks, loading, isMobile } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;

    const renderCards = () =>
      handbooks.map((item) => {
        const title =
          item.handbookData && item.handbookData.length > 0
            ? item.handbookData[0].title
            : item.title || (isVi ? "Cẩm nang sức khỏe" : "Health Handbook");
        const rawImg = item.image;
        const cardImg =
          rawImg && (rawImg.startsWith("http") || rawImg.startsWith("data:"))
            ? rawImg
            : defaultHandbookImg;

        let authorName = "Life Care";
        try {
          const parsed =
            typeof item.authors === "string"
              ? JSON.parse(item.authors)
              : item.authors;
          if (Array.isArray(parsed) && parsed.length > 0) {
            authorName = parsed[0];
          }
        } catch (e) {
          // keep default
        }

        return (
          <div
            className="section-customize customize-handbook-card"
            key={item.id}
            onClick={() => this.handleClickHandBook(item.id)}
          >
            <div className="hb-thumb-wrap">
              <img
                src={cardImg}
                alt={title}
                className="hb-thumb-img"
                loading="lazy"
              />
            </div>
            <div className="hb-card-content">
              <h3 className="hb-card-title">{title}</h3>
              <div className="hb-card-footer">
                <span className="hb-author-meta">
                  <span>{authorName}</span>
                  {Number(item.views) > 0 && (
                    <span className="hb-views-chip">
                      <Eye size={13} />
                      {item.views}
                    </span>
                  )}
                </span>
                <span className="hb-read-cue">
                  <span>{isVi ? "Đọc tiếp" : "Read"}</span>
                  <ArrowRight size={13} />
                </span>
              </div>
            </div>
          </div>
        );
      });

    return (
      <section className="section-share section-handlebook">
        <div className="section-content">
          <div className="section-header-editorial">
            <div className="header-left-stack">
              <span className="section-script-eyebrow">
                {isVi ? "Kiến thức y khoa chính thống" : "Medical insights"}
              </span>
              <div className="title-section">
                <FormattedMessage id="homepage.handbook" />
              </div>
            </div>
            <div>
              <button
                type="button"
                className="btn-section"
                onClick={() => {
                  this.props.history.push("/handbook");
                  window.scrollTo({ top: 0, behavior: "smooth" });
                }}
              >
                <span>
                  <FormattedMessage id="homepage.more-infor" />
                </span>
                <ArrowRight size={15} />
              </button>
            </div>
          </div>

          <div className="section-body">
            {loading ? (
              <div className="hb-loading-state">
                {isVi ? "Đang tải cẩm nang sức khỏe..." : "Loading articles..."}
              </div>
            ) : isMobile ? (
              <div className="hb-mobile-rail">{renderCards()}</div>
            ) : (
              <Slider
                {...this.props.settings}
                nextArrow={<NextArrow />}
                prevArrow={<PrevArrow />}
              >
                {renderCards()}
              </Slider>
            )}
          </div>
        </div>
      </section>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default withRouter(connect(mapStateToProps)(HandBook));
