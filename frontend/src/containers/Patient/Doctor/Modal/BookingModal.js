import React, { Component } from "react";
import { connect } from "react-redux";
import { FormattedMessage } from "react-intl";
import { Modal } from "react-bootstrap";
import Select from "react-select";
import { toast } from "react-toastify";
import moment from "moment";
import _ from "lodash";
import {
  CalendarCheck,
  Loader2,
  ShieldCheck,
  UserRound,
  X,
} from "lucide-react";
import ProfileDoctor from "../ProfileDoctor";
import DatePicker from "../../../../components/Input/DatePicker";
import * as actions from "../../../../store/actions";
import { LANGUAGE } from "../../../../utils/constant";
import "./BookingModal.scss";
import DraftNotice from "../../../../components/draft/DraftNotice";
import { FormDraft, pickFields } from "../../../../utils/formDraft";

const SELECT_STYLES = {
  control: (base, state) => ({
    ...base,
    minHeight: "42px",
    borderRadius: "10px",
    borderColor: state.isFocused ? "#0f766e" : "#d5e4e0",
    boxShadow: state.isFocused ? "0 0 0 3px rgba(15, 118, 110, 0.12)" : "none",
    backgroundColor: "#ffffff",
    fontSize: "14px",
    "&:hover": {
      borderColor: state.isFocused ? "#0f766e" : "#99c9be",
    },
  }),
  option: (base, state) => ({
    ...base,
    fontSize: "14px",
    backgroundColor: state.isSelected
      ? "#0f766e"
      : state.isFocused
      ? "#e8f7f3"
      : "#ffffff",
    color: state.isSelected ? "#ffffff" : "#0f172a",
    cursor: "pointer",
  }),
  placeholder: (base) => ({
    ...base,
    color: "#94a3b8",
  }),
  menuPortal: (base) => ({
    ...base,
    zIndex: 9999,
  }),
};

const DRAFT_FIELDS = ["fullName", "phoneNumber", "email", "address", "reason", "birthday", "selectedGender"];

class BookingModal extends Component {
  constructor(props) {
    super(props);
    this.draft = new FormDraft("booking");
    this.state = {
      fullName: "",
      phoneNumber: "",
      email: "",
      address: "",
      reason: "",
      birthday: "",
      selectedGender: null,
      doctorId: "",
      genders: [],
      timeType: "",
      isSubmitting: false,
    };
  }

  openDraft = () => {
    const restored = this.draft.start("form", pickFields(this.state, DRAFT_FIELDS));
    if (!restored) return;
    const { birthday } = restored.data;
    this.setState({ ...restored.data, birthday: birthday ? new Date(birthday) : "", draftAt: restored.at });
  };

  discardDraft = () => this.setState({ ...this.draft.discard(), draftAt: null });

  componentDidMount() {
    this.props.getGenders();
    this.syncPatientFields(this.props.patientInfo);

    if (this.props.genders && this.props.genders.length > 0) {
      this.setState({ genders: this.buildDataGender(this.props.genders) });
    }

    this.onBookingConfirmed = () => {
      const isVi = this.props.language !== LANGUAGE.EN;
      this.draft.clear();
      this.setState({ isSubmitting: false, reason: "", draftAt: null });
      toast.success(
        isVi
          ? "Đặt lịch thành công! Vui lòng kiểm tra email để xác nhận."
          : "Appointment booked! Please check your email to confirm."
      );
      this.props.closeBookingModal();
    };

    this.onSocketError = () => {
      if (this.state.isSubmitting) {
        this.setState({ isSubmitting: false });
      }
    };

    if (this.props.socket) {
      this.props.socket.on("BOOKING_CONFIRMED", this.onBookingConfirmed);
      this.props.socket.on("ERROR", this.onSocketError);
    }
  }

  componentWillUnmount() {
    if (this.props.socket) {
      if (this.onBookingConfirmed) {
        this.props.socket.off("BOOKING_CONFIRMED", this.onBookingConfirmed);
      }
      if (this.onSocketError) {
        this.props.socket.off("ERROR", this.onSocketError);
      }
    }
  }

  syncPatientFields = (patientInfo) => {
    if (!patientInfo) return;
    const fullName =
      `${patientInfo.firstName || ""} ${patientInfo.lastName || ""}`.trim() ||
      patientInfo.name ||
      "";
    this.setState((prev) => ({
      email: patientInfo.email || prev.email || "",
      fullName: fullName || prev.fullName || "",
      phoneNumber: patientInfo.phoneNumber || prev.phoneNumber || "",
      address: patientInfo.address || prev.address || "",
    }));
  };

  buildDataGender = (data) => {
    const result = [];
    const isVi = this.props.language !== LANGUAGE.EN;
    if (Array.isArray(data) && data.length > 0) {
      data.forEach((item) => {
        result.push({
          label: isVi ? item.valueVi : item.valueEn,
          value: item.keyMap,
        });
      });
    }
    return result;
  };

  componentDidUpdate(prevProps) {
    // Bắt đầu nháp ở lần mở form đầu tiên (hoặc lần mở lại sau khi đã đặt xong)
    if (this.props.isOpenModalBooking && !this.draft.key) this.openDraft();
    else this.draft.keep(pickFields(this.state, DRAFT_FIELDS));

    if (
      this.props.language !== prevProps.language ||
      this.props.genders !== prevProps.genders
    ) {
      const genders = this.buildDataGender(this.props.genders);
      this.setState((prev) => {
        const matched = prev.selectedGender
          ? genders.find((g) => g.value === prev.selectedGender.value) || null
          : null;
        return { genders, selectedGender: matched };
      });
    }

    if (this.props.dataTime !== prevProps.dataTime) {
      if (this.props.dataTime && !_.isEmpty(this.props.dataTime)) {
        this.setState({
          doctorId: this.props.dataTime.doctorId,
          timeType: this.props.dataTime.timeType,
          isSubmitting: false,
        });
      }
    }

    if (this.props.patientInfo !== prevProps.patientInfo) {
      this.syncPatientFields(this.props.patientInfo);
    }

    if (
      !this.props.isOpenModalBooking &&
      prevProps.isOpenModalBooking &&
      this.state.isSubmitting
    ) {
      this.setState({ isSubmitting: false });
    }
  }

  handleOnchangeInput = (event, id) => {
    this.setState({ [id]: event.target.value });
  };

  handleOnchangeDatePicker = (date) => {
    this.setState({ birthday: date[0] });
  };

  handleChangeSelect = (selectedOption) => {
    this.setState({ selectedGender: selectedOption });
  };

  buildTimeBooking = (dataTime) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (dataTime && !_.isEmpty(dataTime)) {
      const time = isVi
        ? dataTime.timeTypeData?.valueVi || ""
        : dataTime.timeTypeData?.valueEn || "";
      const date = isVi
        ? moment
            .unix(+dataTime.date / 1000)
            .locale("vi")
            .format("dddd - DD/MM/YYYY")
        : moment
            .unix(+dataTime.date / 1000)
            .locale("en")
            .format("ddd - MM/DD/YYYY");
      return `${time} ${date}`.trim();
    }
    return "";
  };

  buildDoctorName = (dataTime) => {
    const isVi = this.props.language !== LANGUAGE.EN;
    if (dataTime && !_.isEmpty(dataTime) && dataTime.doctorData) {
      return isVi
        ? `${dataTime.doctorData.firstName || ""} ${
            dataTime.doctorData.lastName || ""
          }`.trim()
        : `${dataTime.doctorData.lastName || ""} ${
            dataTime.doctorData.firstName || ""
          }`.trim();
    }
    return "";
  };

  handleConfirmBooking = () => {
    const {
      fullName,
      phoneNumber,
      email,
      address,
      reason,
      birthday,
      selectedGender,
      doctorId,
      timeType,
      isSubmitting,
    } = this.state;
    const { patientInfo, dataTime, language, socket } = this.props;
    const isVi = language !== LANGUAGE.EN;

    if (isSubmitting) return;

    if (!fullName.trim()) {
      toast.warn(
        isVi
          ? "Vui lòng nhập họ và tên người khám."
          : "Please enter the patient's full name."
      );
      return;
    }

    if (!phoneNumber.trim()) {
      toast.warn(
        isVi
          ? "Vui lòng nhập số điện thoại liên hệ."
          : "Please enter a contact phone number."
      );
      return;
    }

    if (!email.trim()) {
      toast.warn(
        isVi
          ? "Vui lòng nhập địa chỉ email để nhận xác nhận lịch hẹn."
          : "Please enter an email address for appointment confirmation."
      );
      return;
    }

    if (!selectedGender || !selectedGender.value) {
      toast.warn(
        isVi ? "Vui lòng chọn giới tính." : "Please select a gender."
      );
      return;
    }

    const parsedBirthday = birthday ? new Date(birthday).getTime() : null;
    const validBirthday =
      parsedBirthday && Number.isFinite(parsedBirthday) ? parsedBirthday : null;

    const bookingData = {
      fullName: fullName.trim(),
      phoneNumber: phoneNumber.trim(),
      email: email.trim(),
      address: address.trim(),
      reason: reason.trim(),
      birthday: validBirthday,
      date: dataTime?.date,
      selectedGender: selectedGender.value,
      doctorId,
      timeType,
      language,
      timeString: this.buildTimeBooking(dataTime),
      doctorName: this.buildDoctorName(dataTime),
      patientId: patientInfo?.id,
    };

    this.setState({ isSubmitting: true });
    if (socket) {
      socket.emit("BOOK_SLOT", bookingData);
    }
  };

  render() {
    const { isOpenModalBooking, closeBookingModal, dataTime, language } =
      this.props;
    const {
      fullName,
      phoneNumber,
      email,
      address,
      reason,
      birthday,
      selectedGender,
      genders,
      isSubmitting,
    } = this.state;
    const isVi = language !== LANGUAGE.EN;
    const doctorId =
      dataTime && !_.isEmpty(dataTime) ? dataTime.doctorId : "";

    return (
      <Modal
        show={isOpenModalBooking}
        onHide={closeBookingModal}
        className="modal-booking-container"
        size="lg"
        centered
      >
        <div className="modal-booking-content">
          {/* Calm Sage Mist Editorial Header */}
          <div className="modal-booking-header">
            <div className="header-title-stack">
              <span className="header-script-tag">
                {isVi
                  ? "Đặt lịch ưu tiên Life Care"
                  : "Life Care Priority Booking"}
              </span>
              <h3 className="header-main-title">
                {isVi
                  ? "Thông tin đặt lịch khám bệnh"
                  : "Appointment Booking Details"}
              </h3>
            </div>
            <button
              type="button"
              className="btn-close-booking"
              onClick={closeBookingModal}
              aria-label={isVi ? "Đóng" : "Close"}
            >
              <X size={18} />
            </button>
          </div>

          <div className="modal-booking-body">
            <DraftNotice at={this.state.draftAt} onDiscard={this.discardDraft} en={language === "en"} />
            {/* Doctor & Appointment Slot Summary Card */}
            <div className="doctor-summary-card">
              <ProfileDoctor
                doctorId={doctorId}
                dataTime={dataTime}
                isShowDescriptionDoctor={false}
                isShowLinkDetail={false}
                isShowPrice={true}
              />
            </div>

            {/* Patient Information Form */}
            <div className="booking-form-section">
              <div className="form-section-heading">
                <UserRound size={15} />
                <span>
                  {isVi ? "Thông tin người bệnh" : "Patient Information"}
                </span>
              </div>

              <div className="booking-form-grid">
                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.fullName" />
                    <span className="req-mark">*</span>
                  </label>
                  <input
                    type="text"
                    className="lc-input"
                    value={fullName}
                    placeholder={
                      isVi ? "Nhập họ và tên người khám" : "Enter full name"
                    }
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "fullName")
                    }
                  />
                </div>

                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.phoneNumber" />
                    <span className="req-mark">*</span>
                  </label>
                  <input
                    type="tel"
                    className="lc-input"
                    value={phoneNumber}
                    placeholder={
                      isVi ? "VD: 0905 123 456" : "e.g. 0905 123 456"
                    }
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "phoneNumber")
                    }
                  />
                </div>

                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.email" />
                    <span className="req-mark">*</span>
                  </label>
                  <input
                    type="email"
                    className="lc-input"
                    value={email}
                    placeholder={
                      isVi
                        ? "Email nhận phiếu hẹn & mã QR"
                        : "Email for confirmation & QR pass"
                    }
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "email")
                    }
                  />
                </div>

                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.address" />
                  </label>
                  <input
                    type="text"
                    className="lc-input"
                    value={address}
                    placeholder={
                      isVi
                        ? "Địa chỉ liên hệ (không bắt buộc)"
                        : "Contact address (optional)"
                    }
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "address")
                    }
                  />
                </div>

                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.birthday" />
                  </label>
                  <DatePicker
                    onChange={this.handleOnchangeDatePicker}
                    className="lc-input"
                    value={birthday}
                    placeholder={isVi ? "Chọn ngày sinh" : "Select date of birth"}
                  />
                </div>

                <div className="booking-field">
                  <label>
                    <FormattedMessage id="patient.booking-modal.gender" />
                    <span className="req-mark">*</span>
                  </label>
                  <Select
                    value={selectedGender}
                    onChange={this.handleChangeSelect}
                    options={genders}
                    styles={SELECT_STYLES}
                    placeholder={isVi ? "Chọn giới tính..." : "Select gender..."}
                    menuPortalTarget={
                      typeof document !== "undefined" ? document.body : null
                    }
                  />
                </div>

                <div className="booking-field field-full">
                  <label>
                    <FormattedMessage id="patient.booking-modal.reason" />
                  </label>
                  <textarea
                    className="lc-textarea"
                    rows={2}
                    value={reason}
                    placeholder={
                      isVi
                        ? "Mô tả ngắn triệu chứng, nhu cầu thăm khám hoặc ghi chú cho bác sĩ..."
                        : "Briefly describe your symptoms or notes for the doctor..."
                    }
                    onChange={(event) =>
                      this.handleOnchangeInput(event, "reason")
                    }
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Clean Footer with Security Note & Pill Buttons */}
          <div className="modal-booking-footer">
            <div className="footer-trust-note">
              <ShieldCheck size={15} />
              <span>
                {isVi
                  ? "Bảo mật thông tin y khoa • Gửi mã check-in qua email"
                  : "Medical-grade privacy • Check-in code by email"}
              </span>
            </div>

            <div className="footer-actions">
              <button
                type="button"
                className="btn-booking-cancel"
                onClick={closeBookingModal}
                disabled={isSubmitting}
              >
                <FormattedMessage id="patient.booking-modal.btnCancel" />
              </button>
              <button
                type="button"
                className="btn-booking-confirm"
                onClick={this.handleConfirmBooking}
                disabled={isSubmitting}
              >
                {isSubmitting ? (
                  <Loader2 size={16} className="spin-ic" />
                ) : (
                  <CalendarCheck size={16} />
                )}
                <span>
                  <FormattedMessage id="patient.booking-modal.btnConfirm" />
                </span>
              </button>
            </div>
          </div>
        </div>
      </Modal>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  genders: state.admin.genders,
  patientInfo: state.patient.patientInfo,
});

const mapDispatchToProps = (dispatch) => ({
  getGenders: () => dispatch(actions.fetchGenderStart()),
});

export default connect(mapStateToProps, mapDispatchToProps)(BookingModal);
