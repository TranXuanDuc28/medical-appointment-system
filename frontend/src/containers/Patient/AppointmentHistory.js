import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter, Redirect, Link } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Calendar,
  CalendarCheck,
  ChevronRight,
  Clock,
  Home,
  Loader2,
  Stethoscope,
  Ticket,
} from "lucide-react";
import moment from "moment";
import { toast } from "react-toastify";
import HomeHeader from "../HomePage/HomeHeader";
import HomeFooter from "../HomePage/HomeFooter";
import { getPatientAppointments } from "../../services/userServices";
import queueApi from "../../services/queueServices";
import { LANGUAGE } from "../../utils/constant";
import RescheduleModal from "./RescheduleModal";
import "./AppointmentHistory.scss";

/** Vì sao lịch này không huỷ/dời được (mã do backend trả: cancelBlockedReason / rescheduleBlockedReason). */
export const BLOCKED_TEXT = {
  CHECKED_IN:
    "Đã check-in: nếu không khám nữa, hãy huỷ vé tại “Vé khám của tôi”.",
  TOO_LATE: "Sát giờ khám nên không dời được. Có thể huỷ và đặt lại.",
  LIMIT_REACHED: "Đã dời đủ số lần cho phép.",
  NOT_CONFIRMED: "Cần xác nhận email trước khi dời lịch.",
};

const getStatusTone = (statusCode = "", statusText = "") => {
  const code = String(statusCode || "").toUpperCase();
  const txt = String(statusText || "").toLowerCase();
  if (code === "CONFIRMED" || code === "S2" || txt.includes("xác nhận")) {
    return "is-confirmed";
  }
  if (code === "DONE" || code === "S3" || txt.includes("hoàn thành") || txt.includes("đã khám")) {
    return "is-done";
  }
  if (code === "CANCELLED" || code === "S4" || txt.includes("huỷ") || txt.includes("hủy")) {
    return "is-cancelled";
  }
  return "is-pending";
};

class AppointmentHistory extends Component {
  state = {
    appointments: [],
    loading: true,
    error: "",
    rescheduling: null, // lịch đang được dời (mở hộp thoại)
    busyId: null,
  };

  componentDidMount() {
    window.scrollTo(0, 0);
    this.load();
  }

  cancel = async (item) => {
    if (this.state.busyId) return;
    const isVi = this.props.language !== LANGUAGE.EN;
    if (
      !window.confirm(
        isVi
          ? `Huỷ lịch hẹn ${item.code || item.id} với BS ${item.doctorName}? Khung giờ sẽ được nhả cho người khác.`
          : `Cancel appointment ${item.code || item.id} with Dr. ${item.doctorName}? The time slot will be released.`
      )
    ) {
      return;
    }
    this.setState({ busyId: item.id });
    const res = await queueApi.cancelBooking(item.id);
    this.setState({ busyId: null });
    if (res.ok) {
      toast.success(isVi ? "Đã huỷ lịch hẹn" : "Appointment cancelled");
    } else {
      toast.error(
        res.message ||
          (isVi ? "Không huỷ được lịch hẹn" : "Unable to cancel appointment")
      );
    }
    this.load();
  };

  async load() {
    const { patientInfo } = this.props;
    const isVi = this.props.language !== LANGUAGE.EN;
    if (!patientInfo) return;
    try {
      const res = await getPatientAppointments(patientInfo.id);
      if (res && res.errCode === 0) {
        this.setState({ appointments: res.data || [], loading: false });
      } else {
        this.setState({
          error:
            (res && res.errMessage) ||
            (isVi ? "Không lấy được dữ liệu" : "Failed to load appointments"),
          loading: false,
        });
      }
    } catch (e) {
      this.setState({
        error: isVi ? "Có lỗi xảy ra" : "An unexpected error occurred",
        loading: false,
      });
    }
  }

  render() {
    const { isLoggedInPatient, patientInfo, language } = this.props;
    const { appointments, loading, error, rescheduling, busyId } = this.state;
    const isVi = language !== LANGUAGE.EN;

    if (!isLoggedInPatient || !patientInfo) {
      return <Redirect to="/home" />;
    }

    const totalCount = appointments.length;
    const activeCount = appointments.filter(
      (a) => a.canCancel || a.canReschedule || getStatusTone(a.statusCode, a.status) === "is-confirmed"
    ).length;
    const doneCount = appointments.filter(
      (a) => getStatusTone(a.statusCode, a.status) === "is-done"
    ).length;

    return (
      <div className="appointment-history-page">
        <HomeHeader isShowBanner={false} />

        {/* Breadcrumb Strip */}
        <div className="ah-breadcrumb-strip">
          <div className="ah-container">
            <nav aria-label="Breadcrumb" className="ah-breadcrumb">
              <Link to="/home">
                <Home size={13} />
                <span>{isVi ? "Trang chủ" : "Home"}</span>
              </Link>
              <ChevronRight size={13} className="sep" />
              <span className="current">
                {isVi ? "Lịch hẹn của tôi" : "My Appointments"}
              </span>
            </nav>
          </div>
        </div>

        {/* Calm Sage Mist Editorial Masthead */}
        <section className="ah-hero">
          <div className="ah-container ah-hero-grid">
            <div className="ah-hero-left">
              <span className="ah-script-tagline">
                {isVi ? "Quản lý lịch khám Life Care" : "Life Care Visit Manager"}
              </span>
              <h1>
                {isVi ? "Lịch sử lịch hẹn của bạn" : "Your Appointment History"}
              </h1>
              <p>
                {isVi
                  ? "Theo dõi trạng thái xác nhận, chủ động dời lịch cùng bác sĩ hoặc chuyển sang vé khám điện tử FastTrack trong ngày."
                  : "Track confirmation status, reschedule with your doctor, or open today's FastTrack digital queue pass."}
              </p>
              <div className="ah-hero-actions">
                <Link to="/ve-kham" className="btn-ah-primary">
                  <Ticket size={15} />
                  <span>
                    {isVi
                      ? "Xem vé khám và hàng đợi hôm nay"
                      : "Today's Ticket & Live Queue"}
                  </span>
                  <ArrowRight size={14} />
                </Link>
                <Link to="/doctors" className="btn-ah-outline">
                  <CalendarCheck size={15} />
                  <span>{isVi ? "Đặt lịch khám mới" : "Book New Visit"}</span>
                </Link>
              </div>
            </div>

            <div className="ah-hero-summary">
              <div className="summary-label">
                {isVi ? "TỔNG QUAN HỒ SƠ LỊCH HẸN" : "APPOINTMENT OVERVIEW"}
              </div>
              <div className="summary-stats">
                <div className="stat-item">
                  <strong>{totalCount}</strong>
                  <span>{isVi ? "Tổng lịch hẹn" : "Total"}</span>
                </div>
                <div className="stat-sep" aria-hidden="true" />
                <div className="stat-item">
                  <strong>{activeCount}</strong>
                  <span>{isVi ? "Đang hoạt động" : "Active"}</span>
                </div>
                <div className="stat-sep" aria-hidden="true" />
                <div className="stat-item">
                  <strong>{doneCount}</strong>
                  <span>{isVi ? "Đã hoàn thành" : "Completed"}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Main Content */}
        <main className="ah-container ah-main">
          {loading && (
            <div className="ah-loading-card">
              <Loader2 size={24} className="ah-spin" />
              <span>{isVi ? "Đang tải..." : "Loading..."}</span>
            </div>
          )}

          {error && (
            <div className="ah-error-banner">
              <AlertCircle size={18} />
              <span>{error}</span>
            </div>
          )}

          {!loading && !error && appointments.length === 0 && (
            <div className="ah-empty-card">
              <div className="empty-icon-wrap">
                <Calendar size={26} />
              </div>
              <h3>
                {isVi ? "Bạn chưa có lịch hẹn nào." : "You have no appointments yet."}
              </h3>
              <p>
                {isVi
                  ? "Đặt lịch khám trực tuyến chỉ trong 30 giây để chọn khung giờ phù hợp và nhận mã check-in ưu tiên FastTrack."
                  : "Book online in 30 seconds to reserve your preferred time slot and receive an instant FastTrack check-in code."}
              </p>
              <Link to="/doctors" className="btn-ah-primary">
                <Stethoscope size={16} />
                <span>{isVi ? "Chọn bác sĩ & đặt lịch" : "Find a Doctor"}</span>
              </Link>
            </div>
          )}

          {!loading && !error && appointments.length > 0 && (
            <div className="ah-table-card">
              <div className="ah-table-head">
                <div className="head-left">
                  <h2>
                    {isVi ? "Danh sách lịch khám" : "Booked Appointments"}
                  </h2>
                  <span className="count-pill">{appointments.length}</span>
                </div>
                <span className="head-note">
                  {isVi
                    ? "Hỗ trợ dời lịch trực tiếp sang khung giờ trống của cùng bác sĩ"
                    : "Reschedule directly to another open slot with the same doctor"}
                </span>
              </div>

              <div className="table-responsive">
                <table className="ah-table">
                  <thead>
                    <tr>
                      <th>{isVi ? "STT" : "#"}</th>
                      <th>{isVi ? "Bác sĩ" : "Doctor"}</th>
                      <th>{isVi ? "Chuyên khoa" : "Specialty"}</th>
                      <th>{isVi ? "Ngày khám" : "Date"}</th>
                      <th>{isVi ? "Khung giờ" : "Time Slot"}</th>
                      <th>{isVi ? "Trạng thái" : "Status"}</th>
                      <th>{isVi ? "Thao tác" : "Actions"}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {appointments.map((item, idx) => {
                      const tone = getStatusTone(item.statusCode, item.status);
                      return (
                        <tr key={item.id}>
                          <td className="col-idx">{idx + 1}</td>
                          <td className="col-doctor">
                            {item.doctorId ? (
                              <Link
                                to={`/detail-doctor/${item.doctorId}`}
                                className="doctor-link"
                              >
                                {item.doctorName}
                              </Link>
                            ) : (
                              <strong>{item.doctorName}</strong>
                            )}
                            {item.code && (
                              <span className="booking-code-sub">
                                {isVi ? "Mã:" : "Code:"} {item.code}
                              </span>
                            )}
                          </td>
                          <td>
                            <span className="spec-pill">{item.specialty}</span>
                          </td>
                          <td className="col-date">
                            <span className="date-cell">
                              <Calendar size={14} />
                              <span>
                                {moment
                                  .unix(+item.time / 1000)
                                  .format("DD/MM/YYYY")}
                              </span>
                            </span>
                          </td>
                          <td className="col-time">
                            <span className="time-cell">
                              <Clock size={14} />
                              <span>{item.timeType}</span>
                            </span>
                          </td>
                          <td>
                            <span className={`status-pill ${tone}`}>
                              {item.status}
                            </span>
                            {item.rescheduleCount > 0 && (
                              <small className="reschedule-meta">
                                {isVi
                                  ? `Đã dời ${item.rescheduleCount}/${item.maxReschedules} lần`
                                  : `Rescheduled ${item.rescheduleCount}/${item.maxReschedules}`}
                              </small>
                            )}
                          </td>
                          <td className="col-actions">
                            <div className="action-btn-group">
                              {item.canReschedule && (
                                <button
                                  type="button"
                                  className="btn-row-reschedule"
                                  disabled={!!busyId}
                                  onClick={() =>
                                    this.setState({ rescheduling: item })
                                  }
                                >
                                  {isVi ? "Dời lịch" : "Reschedule"}
                                </button>
                              )}
                              {item.canCancel && (
                                <button
                                  type="button"
                                  className="btn-row-cancel"
                                  disabled={busyId === item.id}
                                  onClick={() => this.cancel(item)}
                                >
                                  {isVi ? "Huỷ lịch" : "Cancel"}
                                </button>
                              )}
                            </div>
                            {!item.canCancel &&
                              !item.canReschedule &&
                              BLOCKED_TEXT[item.cancelBlockedReason] && (
                                <small className="blocked-note">
                                  {BLOCKED_TEXT[item.cancelBlockedReason]}
                                </small>
                              )}
                            {item.canCancel &&
                              !item.canReschedule &&
                              BLOCKED_TEXT[item.rescheduleBlockedReason] && (
                                <small className="blocked-note">
                                  {BLOCKED_TEXT[item.rescheduleBlockedReason]}
                                </small>
                              )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </main>

        <HomeFooter />

        {rescheduling && (
          <RescheduleModal
            booking={rescheduling}
            onClose={() => this.setState({ rescheduling: null })}
            onDone={() => {
              this.setState({ rescheduling: null });
              this.load();
            }}
          />
        )}
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedInPatient: state.patient?.isLoggedInPatient,
  patientInfo: state.patient?.patientInfo,
  language: state.app?.language || "vi",
});

export default withRouter(connect(mapStateToProps)(AppointmentHistory));
