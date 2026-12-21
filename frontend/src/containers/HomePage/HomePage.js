import React, { Component } from "react";
import { connect } from "react-redux";
import HomeHeader from "./HomeHeader";
import WhyChooseLifeCare from "./Section/WhyChooseLifeCare";
import ComprehensiveService from "./Section/ComprehensiveService";
import SmartBookingProcess from "./Section/SmartBookingProcess";
import HandBook from "./Section/HandBook";
import About from "./Section/About";
import HomeFooter from "./HomeFooter";
import "./HomePage.scss";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";

class HomePage extends Component {
  constructor(props) {
    super(props);
    this.observer = null;
  }

  componentDidMount() {
    this.initScrollReveal();
  }

  componentWillUnmount() {
    if (this.observer) {
      this.observer.disconnect();
      this.observer = null;
    }
  }

  initScrollReveal = () => {
    const items = document.querySelectorAll(".scroll-reveal-item");
    if (!items || items.length === 0) return;

    if (!("IntersectionObserver" in window)) {
      items.forEach((el) => el.classList.add("reveal-visible"));
      return;
    }

    if (this.observer) this.observer.disconnect();

    this.observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("reveal-visible");
            if (this.observer) {
              this.observer.unobserve(entry.target);
            }
          }
        });
      },
      {
        root: null,
        rootMargin: "0px 0px -40px 0px",
        threshold: 0.05,
      }
    );

    const windowHeight =
      window.innerHeight || document.documentElement.clientHeight;
    items.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top <= windowHeight - 40 && rect.bottom >= 0) {
        el.classList.add("reveal-visible");
      } else {
        this.observer.observe(el);
      }
    });
  };

  render() {
    let settings = {
      infinite: false,
      speed: 500,
      slidesToShow: 4,
      slidesToScroll: 1,
      responsive: [
        {
          breakpoint: 1200, // Dưới 1200px
          settings: {
            slidesToShow: 3,
            slidesToScroll: 1,
          },
        },
        {
          breakpoint: 992, // Dưới 992px
          settings: {
            slidesToShow: 2,
            slidesToScroll: 1,
          },
        },
        {
          breakpoint: 768, // Dưới 768px
          settings: {
            slidesToShow: 2,
            slidesToScroll: 1,
          },
        },
        {
          breakpoint: 576, // Dưới 576px
          settings: {
            slidesToShow: 1,
            slidesToScroll: 1,
          },
        },
      ],
    };

    return (
      <div className="homepage-container">
        <HomeHeader isShowBanner={true} />

        <div className="scroll-reveal-item">
          <WhyChooseLifeCare />
        </div>

        <div className="scroll-reveal-item">
          <ComprehensiveService />
        </div>

        <div className="scroll-reveal-item">
          <SmartBookingProcess />
        </div>

        <div className="scroll-reveal-item">
          <HandBook settings={settings} />
        </div>

        <div className="scroll-reveal-item">
          <About />
        </div>

        <div className="scroll-reveal-item">
          <HomeFooter />
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {};
};

export default connect(mapStateToProps, mapDispatchToProps)(HomePage);
