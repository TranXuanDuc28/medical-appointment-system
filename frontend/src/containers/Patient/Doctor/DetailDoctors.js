import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter } from "react-router-dom";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Bookmark,
  Building2,
  CheckCircle2,
  ChevronRight,
  FileText,
  Home,
  MessageCircle,
  Share2,
  Stethoscope,
} from "lucide-react";
import { FormattedMessage } from "react-intl";
import { toast } from "react-toastify";
import HomeHeader from "../../HomePage/HomeHeader";
import HomeFooter from "../../HomePage/HomeFooter";
import DoctorSchedule from "./DoctorSchedule";
import DoctorExtraInfor from "./DoctorExtraInfor";
import PatientChatBox from "../../Chat/PatientChatBox";
import * as actions from "../../../store/actions";
import { LANGUAGE } from "../../../utils";
import "./DetailDoctors.scss";
import "./DoctorSchedule.scss";

const getInitials = (firstName = "", lastName = "") => {
  const parts = `${firstName} ${lastName}`.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "BS";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
};

class DetailDoctors extends Component {
  constructor(props) {
    super(props);
    this.state = {
      detailDoctorbyId: {},
      currentDoctorId: "-1",
      showChatBox: false,
      isSaved: false,
    };
  }

  componentDidMount() {
    window.scrollTo(0, 0);
    const id = this.props.match?.params?.id;
    if (id) {
      this.loadDoctor(id);
    }
  }

  componentDidUpdate(prevProps) {
    const prevId = prevProps.match?.params?.id;
    const curId = this.props.match?.params?.id;
    if (curId && prevId !== curId) {
      window.scrollTo(0, 0);
      this.loadDoctor(curId);
      return;
    }
    if (
      prevProps.language !== this.props.language &&
      this.state.currentDoctorId !== "-1"
    ) {
      this.props.getDetailDoctorById(
        this.state.currentDoctorId,
        this.props.language
      );
    }
    if (prevProps.detailDoctorRedux !== this.props.detailDoctorRedux) {
      this.setState({
        detailDoctorbyId: this.props.detailDoctorRedux || {},
      });
    }
  }

  loadDoctor = (id) => {
    this.props.getDetailDoctorById(id, this.props.language);
    let savedDocs = [];
    try {
      savedDocs = JSON.parse(localStorage.getItem("saved_doctors") || "[]");
    } catch (e) {
      savedDocs = [];
    }
    this.setState({
      currentDoctorId: String(id),
      isSaved: Array.isArray(savedDocs) && savedDocs.includes(String(id)),
    });
  };

  handleCopyLink = () => {
    const isVi = this.props.language !== LANGUAGE.EN;
    const url = window.location.href;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(url)
        .then(() => {
          toast.success(
            isVi
              ? "Đã sao chép liên kết hồ sơ bác sĩ!"
              : "Doctor profile link copied!"
          );
        })
        .catch(() => toast.info(url));
    } else {
      toast.info(url);
    }
  };

  handleToggleSave = () => {
    const { currentDoctorId, isSaved } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;
    let savedDocs = [];
    try {
      savedDocs = JSON.parse(localStorage.getItem("saved_doctors") || "[]");
    } catch (e) {
      savedDocs = [];
    }

    if (isSaved) {
      savedDocs = savedDocs.filter((id) => String(id) !== String(currentDoctorId));
      this.setState({ isSaved: false });
      toast.info(
        isVi
          ? "Đã bỏ lưu hồ sơ bác sĩ"
          : "Doctor removed from saved list"
      );
    } else {
      savedDocs.push(String(currentDoctorId));
      this.setState({ isSaved: true });
      toast.success(
        isVi
          ? "Đã lưu hồ sơ bác sĩ vào danh sách quan tâm!"
          : "Doctor saved to your favorites!"
      );
    }
    localStorage.setItem("saved_doctors", JSON.stringify(savedDocs));
  };

  handleGoBack = () => {
    if (this.props.history && this.props.history.length > 1) {
      this.props.history.goBack();
    } else {
      this.props.history.push("/doctors");
    }
  };

  render() {
    const { detailDoctorbyId, isSaved, currentDoctorId } = this.state;
    const isVi = this.props.language !== LANGUAGE.EN;

    const fullName =
      detailDoctorbyId && detailDoctorbyId.id
        ? `${detailDoctorbyId.firstName || ""} ${
            detailDoctorbyId.lastName || ""
          }`.trim()
        : "";
    const posLabel = detailDoctorbyId?.positionData
      ? isVi
        ? detailDoctorbyId.positionData.valueVi
        : detailDoctorbyId.positionData.valueEn
      : "";
    const displayName =
      posLabel && posLabel !== "None" && posLabel !== "Không"
        ? `${posLabel} ${fullName}`.trim()
        : fullName;

    const specialtyName =
      detailDoctorbyId?.Doctor_Infor?.specialtyName ||
      detailDoctorbyId?.Doctor_Infor?.specialtyData?.name ||
      "";
    const yearsExp = Number(detailDoctorbyId?.Doctor_Infor?.yearsOfExperience) || 0;
    const assignedRoom = detailDoctorbyId?.assignedRoom || null;
    const roomLabel = assignedRoom?.code
      ? assignedRoom.floor
        ? isVi
          ? `${assignedRoom.code} (Tầng ${assignedRoom.floor})`
          : `${assignedRoom.code} (Floor ${assignedRoom.floor})`
        : assignedRoom.code
      : "";

    const avatarUrl =
      detailDoctorbyId?.image &&
      (detailDoctorbyId.image.startsWith("http") ||
        detailDoctorbyId.image.startsWith("data:"))
        ? detailDoctorbyId.image
        : null;
    const initials = getInitials(
      detailDoctorbyId?.firstName,
      detailDoctorbyId?.lastName
    );
    const bioHtml = detailDoctorbyId?.Markdown?.contentHTML || "";
    const shortDesc = detailDoctorbyId?.Markdown?.description || "";

    return (
      <React.Fragment>
        <HomeHeader isShowBanner={false} />

        <div className="detail-doctor-page">
          {/* Breadcrumb Bar */}
          <div className="breadcrumb-wrapper">
            <div className="breadcrumb-inner">
              <div className="breadcrumb-content">
                <button
                  type="button"
                  className="crumb-item"
                  onClick={() => this.props.history.push("/home")}
                >
                  <Home size={14} />
                  <span>
                    <FormattedMessage id="patient.detail-doctor.home" />
                  </span>
                </button>
                <ChevronRight size={14} className="crumb-divider" />
                <button
                  type="button"
                  className="crumb-item"
                  onClick={() => this.props.history.push("/doctors")}
                >
                  <FormattedMessage id="patient.detail-doctor.doctor" />
                </button>
                <ChevronRight size={14} className="crumb-divider" />
                <span className="crumb-active">{displayName}</span>
              </div>

              <button
                type="button"
                className="btn-back-nav"
                onClick={this.handleGoBack}
              >
                <ArrowLeft size={14} />
                <span>
                  <FormattedMessage id="patient.detail-doctor.back" />
                </span>
              </button>
            </div>
          </div>

          <div className="detail-doctor-container">
            {/* 1. Hồ sơ tổng quan bác sĩ */}
            <section className="intro-doctor-card">
              <div className="avatar-wrapper">
                {avatarUrl ? (
                  <div
                    className="doctor-avatar"
                    style={{ backgroundImage: `url(${avatarUrl})` }}
                    role="img"
                    aria-label={displayName}
                  ></div>
                ) : (
                  <div className="doctor-avatar-monogram" aria-label={displayName}>
                    <span>{initials}</span>
                  </div>
                )}
                <div className="verified-pill">
                  <CheckCircle2 size={13} />
                  <span>
                    <FormattedMessage id="patient.detail-doctor.verified-doctor" />
                  </span>
                </div>
              </div>

              <div className="intro-info">
                <h1 className="doctor-name">{displayName}</h1>

                <div className="doctor-meta-tags">
                  {specialtyName && (
                    <span className="meta-tag specialty">
                      <Stethoscope size={14} />
                      <span>{specialtyName}</span>
                    </span>
                  )}
                  {yearsExp > 0 && (
                    <span className="meta-tag experience">
                      <Award size={14} />
                      <span>
                        {isVi
                          ? `${yearsExp} năm kinh nghiệm`
                          : `${yearsExp} years experience`}
                      </span>
                    </span>
                  )}
                  {roomLabel && (
                    <span className="meta-tag room">
                      <Building2 size={14} />
                      <span>{roomLabel}</span>
                    </span>
                  )}
                </div>

                {shortDesc && (
                  <div className="doctor-desc">
                    <p>{shortDesc}</p>
                  </div>
                )}

                <div className="doctor-action-toolbar">
                  <button
                    type="button"
                    className="btn-chat-doctor"
                    onClick={() =>
                      this.props.history.push(
                        `/chat-patient?doctorId=${currentDoctorId}`
                      )
                    }
                  >
                    <MessageCircle size={16} />
                    <span>
                      <FormattedMessage id="patient.detail-doctor.contact" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className="btn-action-tool"
                    onClick={this.handleCopyLink}
                    title={
                      isVi
                        ? "Sao chép liên kết hồ sơ bác sĩ"
                        : "Copy doctor profile link"
                    }
                  >
                    <Share2 size={15} />
                    <span>
                      <FormattedMessage id="patient.detail-doctor.share" />
                    </span>
                  </button>

                  <button
                    type="button"
                    className={`btn-action-tool ${isSaved ? "saved-active" : ""}`}
                    onClick={this.handleToggleSave}
                    title={
                      isVi
                        ? "Lưu vào danh sách bác sĩ quan tâm"
                        : "Save to favorites"
                    }
                  >
                    <Bookmark
                      size={15}
                      fill={isSaved ? "currentColor" : "none"}
                    />
                    <span>
                      <FormattedMessage
                        id={
                          isSaved
                            ? "patient.detail-doctor.saved"
                            : "patient.detail-doctor.save"
                        }
                      />
                    </span>
                  </button>
                </div>
              </div>
            </section>

            {/* 2. Lịch khám & Địa chỉ / Chi phí */}
            <section className="schedule-section-card">
              <div className="schedule-col-left">
                <DoctorSchedule doctorIdFromParent={currentDoctorId} />
              </div>
              <div className="schedule-divider-vertical"></div>
              <div className="schedule-col-right">
                <DoctorExtraInfor doctorIdFromParent={currentDoctorId} />
              </div>
            </section>

            {/* 3. Thông tin chi tiết & Quá trình công tác (từ DB) */}
            <section className="detail-infor-card">
              <div className="card-header-styled">
                <div className="head-icon">
                  <FileText size={18} />
                </div>
                <h2>
                  {isVi
                    ? "Thông tin chi tiết & Quá trình công tác"
                    : "Clinical Biography & Qualifications"}
                </h2>
              </div>

              {bioHtml ? (
                <div
                  className="markdown-formatted-content"
                  dangerouslySetInnerHTML={{ __html: bioHtml }}
                ></div>
              ) : (
                <p className="bio-fallback">
                  {shortDesc ||
                    (isVi
                      ? "Thông tin chuyên môn của bác sĩ đang được cập nhật."
                      : "Doctor biography details are being updated.")}
                </p>
              )}
            </section>

            {/* 4. Khối hỗ trợ tư vấn trực tuyến với bác sĩ */}
            <section className="consult-cta-card">
              <div className="consult-cta-left">
                <div className="consult-icon">
                  <MessageCircle size={22} />
                </div>
                <div>
                  <h3>
                    {isVi
                      ? "Cần trao đổi thêm trước khi đặt lịch khám?"
                      : "Have questions before booking your visit?"}
                  </h3>
                  <p>
                    {isVi
                      ? `Bạn có thể gửi câu hỏi, ảnh đơn thuốc hoặc kết quả xét nghiệm trực tiếp cho ${
                          displayName || "bác sĩ"
                        } qua kênh tư vấn trực tuyến Life Care.`
                      : `Send your questions, prescriptions, or lab results directly to ${
                          displayName || "the doctor"
                        } via Life Care online messaging.`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="btn-open-consult"
                onClick={() =>
                  this.props.history.push(
                    `/chat-patient?doctorId=${currentDoctorId}`
                  )
                }
              >
                <span>
                  {isVi ? "Nhắn tin với bác sĩ" : "Message Specialist"}
                </span>
                <ArrowRight size={15} />
              </button>
            </section>
          </div>
        </div>

        <HomeFooter />

        {this.state.showChatBox && (
          <PatientChatBox
            doctor={detailDoctorbyId}
            onClose={() => this.setState({ showChatBox: false })}
          />
        )}
      </React.Fragment>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  detailDoctorRedux: state.admin.inforDoctorById,
});

const mapDispatchToProps = (dispatch) => ({
  getDetailDoctorById: (id, lang) =>
    dispatch(actions.getDetailDoctorById(id, lang)),
});

export default withRouter(
  connect(mapStateToProps, mapDispatchToProps)(DetailDoctors)
);
