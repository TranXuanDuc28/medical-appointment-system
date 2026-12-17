import React, { Component } from "react";
import { connect } from "react-redux";
import { FormattedMessage } from "react-intl";
import { NumericFormat } from "react-number-format";
import {
  Banknote,
  Building2,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Info,
  MapPin,
  QrCode,
  ShieldCheck,
  Stethoscope,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import { getExtraDoctorInforByIdServices } from "../../../services/doctorServices";
import "./DoctorExtraInfor.scss";

class DoctorExtraInfor extends Component {
  constructor(props) {
    super(props);
    this.state = {
      showDoctorExtraInfor: false,
      extraInfor: {},
    };
  }

  componentDidMount() {
    this.fetchExtraInfor();
  }

  componentDidUpdate(prevProps) {
    if (
      prevProps.language !== this.props.language ||
      prevProps.doctorIdFromParent !== this.props.doctorIdFromParent
    ) {
      this.fetchExtraInfor();
    }
  }

  fetchExtraInfor = async () => {
    const { doctorIdFromParent, language } = this.props;
    if (!doctorIdFromParent || String(doctorIdFromParent) === "-1") return;
    try {
      const res = await getExtraDoctorInforByIdServices(
        doctorIdFromParent,
        language
      );
      if (res && res.errCode === 0) {
        this.setState({ extraInfor: res.data || {} });
      }
    } catch (e) {
      console.error("Failed to fetch doctor extra info:", e);
    }
  };

  showDoctorExtraInfor = (status) => {
    this.setState({ showDoctorExtraInfor: status });
  };

  renderPrice = () => {
    const { extraInfor } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;
    if (!extraInfor || !extraInfor.priceTypeData) return "—";
    if (isVi) {
      return (
        <NumericFormat
          value={extraInfor.priceTypeData.valueVi}
          displayType="text"
          thousandSeparator="."
          decimalSeparator=","
          suffix=" VNĐ"
        />
      );
    }
    return (
      <NumericFormat
        value={extraInfor.priceTypeData.valueEn}
        displayType="text"
        thousandSeparator=","
        prefix="$"
      />
    );
  };

  render() {
    const { showDoctorExtraInfor, extraInfor } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;

    const clinicName =
      extraInfor?.nameClinic ||
      (isVi
        ? "Bệnh viện Đa khoa Quốc tế Life Care"
        : "Life Care International General Hospital");
    const clinicAddress =
      extraInfor?.addressClinic ||
      (isVi
        ? "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng"
        : "Hoa Hai, Ngu Hanh Son, Da Nang City");
    const room = extraInfor?.room || null;
    const roomDisplay = room?.code
      ? room.floor
        ? isVi
          ? `${room.code} (Tầng ${room.floor})${
              room.name ? ` — ${room.name}` : ""
            }`
          : `${room.code} (Floor ${room.floor})`
        : room.code
      : "";

    return (
      <div className="doctor-extra-infor-container">
        <div className="content-up">
          <div className="text-address d-inline-flex align-items-center gap-2">
            <MapPin size={14} className="text-icon" />
            <span>
              <FormattedMessage id="patient.extra-infor-doctor.text-address" />
            </span>
          </div>
          <div className="name-clinic d-flex align-items-center gap-2">
            <Building2 size={15} className="clinic-icon flex-shrink-0" />
            <span>{clinicName}</span>
          </div>
          {roomDisplay && (
            <div className="detail-address d-flex align-items-center gap-2">
              <Stethoscope size={14} className="address-icon flex-shrink-0" />
              <span>{roomDisplay}</span>
            </div>
          )}
          <div className="detail-address d-flex align-items-center gap-2">
            <MapPin size={14} className="address-icon flex-shrink-0" />
            <span>{clinicAddress}</span>
          </div>
        </div>

        <div className="content-down">
          {!showDoctorExtraInfor ? (
            <div className="short-price-box">
              <span className="price-title">
                <FormattedMessage id="patient.extra-infor-doctor.price" />
              </span>
              <span className="price-amount">{this.renderPrice()}</span>
              <button
                type="button"
                className="btn-toggle-price d-inline-flex align-items-center gap-1"
                onClick={() => this.showDoctorExtraInfor(true)}
              >
                <span>
                  <FormattedMessage id="patient.extra-infor-doctor.detail" />
                </span>
                <ChevronDown size={15} />
              </button>
            </div>
          ) : (
            <div className="expanded-price-box">
              <div className="price-header">
                <span className="title-price d-inline-flex align-items-center gap-2">
                  <CreditCard size={15} className="extra-icon-teal" />
                  <FormattedMessage id="patient.extra-infor-doctor.price" />
                </span>
                <button
                  type="button"
                  className="btn-hide-price d-inline-flex align-items-center gap-1"
                  onClick={() => this.showDoctorExtraInfor(false)}
                >
                  <span>
                    <FormattedMessage id="patient.extra-infor-doctor.hide-price" />
                  </span>
                  <ChevronUp size={15} />
                </button>
              </div>

              <div className="detail-price-card">
                <div className="price-row">
                  <span className="left-label">
                    <FormattedMessage id="patient.extra-infor-doctor.price" />
                  </span>
                  <span className="right-value">{this.renderPrice()}</span>
                </div>
                {extraInfor && extraInfor.note && (
                  <div className="price-note d-flex align-items-start gap-2">
                    <Info size={14} className="extra-icon-muted flex-shrink-0 mt-1" />
                    <span>{extraInfor.note}</span>
                  </div>
                )}
              </div>

              <div className="insurance-box">
                <div className="insurance-title d-flex align-items-center gap-2">
                  <ShieldCheck size={15} className="extra-icon-teal" />
                  <FormattedMessage id="patient.extra-infor-doctor.insurance-title" />
                </div>
                <div className="insurance-desc">
                  <FormattedMessage id="patient.extra-infor-doctor.insurance-desc" />
                </div>
              </div>

              <div className="payment-box">
                <div className="payment-title d-flex align-items-center gap-2">
                  <CreditCard size={15} className="extra-icon-teal" />
                  <FormattedMessage id="patient.extra-infor-doctor.payment" />
                </div>
                <div className="payment-methods">
                  {extraInfor.paymentTypeData && (
                    <span className="payment-badge d-inline-flex align-items-center gap-1">
                      <Banknote size={14} className="extra-icon-teal" />
                      <span>
                        {isVi
                          ? extraInfor.paymentTypeData.valueVi
                          : extraInfor.paymentTypeData.valueEn}
                      </span>
                    </span>
                  )}
                  <span className="payment-badge d-inline-flex align-items-center gap-1">
                    <QrCode size={14} className="extra-icon-teal" />
                    <span>
                      {isVi ? "Chuyển khoản QR (PayOS)" : "QR Bank Transfer"}
                    </span>
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
});

export default connect(mapStateToProps)(DoctorExtraInfor);
