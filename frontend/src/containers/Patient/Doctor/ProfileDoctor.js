import React, { Component } from "react";
import { connect } from "react-redux";
import { FormattedMessage } from "react-intl";
import { NumericFormat } from "react-number-format";
import { Link } from "react-router-dom";
import { ArrowUpRight, CalendarClock, CheckCircle2, Wallet } from "lucide-react";
import moment from "moment";
import _ from "lodash";
import { getProfileDoctorById } from "../../../services/doctorServices";
import { LANGUAGE } from "../../../utils/constant";
import "./ProfileDoctor.scss";

const getInitials = (firstName = "", lastName = "") => {
  const parts = `${firstName} ${lastName}`.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

class DoctorInfo extends Component {
  constructor(props) {
    super(props);
    this.state = {
      dataProfile: {},
    };
  }

  async componentDidMount() {
    if (this.props.doctorId) {
      const data = await this.getDoctorInforById(this.props.doctorId);
      this.setState({ dataProfile: data });
    }
  }

  async componentDidUpdate(prevProps) {
    if (
      prevProps.language !== this.props.language ||
      prevProps.doctorId !== this.props.doctorId
    ) {
      const data = await this.getDoctorInforById(this.props.doctorId);
      this.setState({ dataProfile: data });
    }
  }

  getDoctorInforById = async (doctorId) => {
    let results = {};
    if (doctorId) {
      try {
        const res = await getProfileDoctorById(doctorId, this.props.language);
        if (res && res.errCode === 0) {
          results = res.data || {};
        }
      } catch (e) {
        // keep empty profile fallback
      }
    }
    return results;
  };

  renderTimeBooking = (dataTime) => {
    const { language } = this.props;
    const isVi = language !== LANGUAGE.EN;

    if (dataTime && !_.isEmpty(dataTime)) {
      const time = isVi
        ? dataTime.timeTypeData?.valueVi || dataTime.timeType || ""
        : dataTime.timeTypeData?.valueEn || dataTime.timeType || "";
      const date = isVi
        ? moment.unix(+dataTime.date / 1000).format("DD/MM/YYYY")
        : moment
            .unix(+dataTime.date / 1000)
            .locale("en")
            .format("MM/DD/YYYY");

      return (
        <div className="booking-time-summary">
          <span className="time-chip">
            <CalendarClock size={14} />
            <span>
              {time} • {date}
            </span>
          </span>
          <span className="free-chip">
            <CheckCircle2 size={13} />
            <span>
              <FormattedMessage id="patient.booking-modal.priceBooking" />
            </span>
          </span>
        </div>
      );
    }
    return null;
  };

  renderPriceValue = (dataProfile, isVi) => {
    const priceData = dataProfile?.Doctor_Infor?.priceTypeData;
    if (!priceData) return "—";
    if (isVi) {
      return (
        <NumericFormat
          value={priceData.valueVi}
          className="currency"
          displayType="text"
          thousandSeparator="."
          decimalSeparator=","
          suffix=" VNĐ"
        />
      );
    }
    return (
      <NumericFormat
        value={priceData.valueEn}
        className="currency"
        displayType="text"
        thousandSeparator=","
        prefix="$"
      />
    );
  };

  render() {
    const { dataProfile } = this.state;
    const {
      language,
      isShowDescriptionDoctor,
      dataTime,
      isShowPrice,
      isShowLinkDetail,
      doctorId,
    } = this.props;
    const isVi = language !== LANGUAGE.EN;

    const fullName =
      dataProfile && (dataProfile.firstName || dataProfile.lastName)
        ? `${dataProfile.firstName || ""} ${dataProfile.lastName || ""}`.trim()
        : "";
    const posLabel = dataProfile?.positionData
      ? isVi
        ? dataProfile.positionData.valueVi
        : dataProfile.positionData.valueEn
      : "";
    const displayName =
      posLabel && posLabel !== "None" && posLabel !== "Không"
        ? `${posLabel} ${fullName}`.trim()
        : fullName;

    const avatarUrl =
      dataProfile?.image &&
      (dataProfile.image.startsWith("http") ||
        dataProfile.image.startsWith("data:"))
        ? dataProfile.image
        : null;
    const initials = getInitials(dataProfile?.firstName, dataProfile?.lastName);
    const description = dataProfile?.Markdown?.description || "";
    const hasPrice = Boolean(dataProfile?.Doctor_Infor?.priceTypeData);

    return (
      <div className="doctor-infor-container">
        <div className="intro-doctor">
          <div className="content-left">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={displayName}
                className="profile-doctor-avatar"
              />
            ) : (
              <div className="profile-doctor-monogram" aria-label={displayName}>
                {initials}
              </div>
            )}
          </div>

          <div className="content-right">
            <div className="up">{displayName || "—"}</div>

            <div className="down">
              {isShowDescriptionDoctor === true ? (
                description ? (
                  <p className="doctor-short-desc">{description}</p>
                ) : null
              ) : (
                this.renderTimeBooking(dataTime)
              )}
            </div>

            {isShowPrice === true && hasPrice && (
              <div className="price-inline-bar">
                <span className="price-label">
                  <Wallet size={14} />
                  <span>
                    <FormattedMessage id="patient.booking-modal.price" />
                  </span>
                </span>
                <span className="price-val">
                  {this.renderPriceValue(dataProfile, isVi)}
                </span>
              </div>
            )}

            {isShowLinkDetail === true && (
              <div className="view-detail-doctor">
                <Link to={`/detail-doctor/${doctorId}`}>
                  <span>
                    <FormattedMessage id="homepage.more-infor" />
                  </span>
                  <ArrowUpRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(DoctorInfo);
