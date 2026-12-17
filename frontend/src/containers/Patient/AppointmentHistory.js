import React, { Component } from "react";
import { connect } from "react-redux";
import { withRouter, Redirect, Link } from "react-router-dom";
import { ChevronRight, Home } from "lucide-react";
import HomeHeader from "../HomePage/HomeHeader";
// Giả sử bạn có service lấy lịch hẹn
import { getPatientAppointments } from "../../services/userServices";
import moment from "moment";
import { toast } from "react-toastify";
import queueApi from "../../services/queueServices";
import RescheduleModal from "./RescheduleModal";

/** Vì sao lịch này không huỷ/dời được (mã do backend trả: cancelBlockedReason / rescheduleBlockedReason). */
export const BLOCKED_TEXT = {
  CHECKED_IN: "Đã check-in: nếu không khám nữa, hãy huỷ vé tại “Vé khám của tôi”.",
  TOO_LATE: "Sát giờ khám nên không dời được. Có thể huỷ và đặt lại.",
  LIMIT_REACHED: "Đã dời đủ số lần cho phép.",
  NOT_CONFIRMED: "Cần xác nhận email trước khi dời lịch.",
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
    this.load();
  }

  cancel = async (item) => {
    if (this.state.busyId) return;
    if (!window.confirm(`Huỷ lịch hẹn ${item.code || item.id} với BS ${item.doctorName}? Khung giờ sẽ được nhả cho người khác.`)) return;
    this.setState({ busyId: item.id });
    const res = await queueApi.cancelBooking(item.id);
    this.setState({ busyId: null });
    if (res.ok) toast.success("Đã huỷ lịch hẹn"); else toast.error(res.message || "Không huỷ được lịch hẹn");
    this.load();
  };

  async load() {
    const { patientInfo } = this.props;
    if (!patientInfo) return;
    try {
      const res = await getPatientAppointments(patientInfo.id);
      if (res && res.errCode === 0) {
        this.setState({ appointments: res.data, loading: false });
      } else {
        this.setState({
          error: res.errMessage || "Không lấy được dữ liệu",
          loading: false,
        });
      }
    } catch (e) {
      this.setState({ error: "Có lỗi xảy ra", loading: false });
    }
  }

  render() {
    const { isLoggedInPatient, patientInfo } = this.props;
    const { appointments, loading, error, rescheduling, busyId } = this.state;

    if (!isLoggedInPatient || !patientInfo) {
      // Nếu chưa đăng nhập, chuyển hướng về trang chủ
      return <Redirect to="/home" />;
    }

    return (
      <div>
        <HomeHeader isShowBanner={false} />
        <div className="container py-4">
          <nav
            aria-label="Breadcrumb"
            className="d-flex align-items-center gap-1 mb-3"
            style={{ fontSize: "12.5px", color: "#64748b" }}
          >
            <Link
              to="/home"
              className="d-inline-flex align-items-center gap-1 text-decoration-none fw-semibold"
              style={{ color: "#475569" }}
            >
              <Home size={13} />
              <span>Trang chủ</span>
            </Link>
            <ChevronRight size={13} style={{ color: "#94a3b8" }} />
            <span className="fw-bold" style={{ color: "#0f766e" }}>
              Lịch hẹn của tôi
            </span>
          </nav>
          <h2 className="fw-bold mb-2">Lịch sử lịch hẹn của bạn</h2>
          <p className="mb-4"><Link to="/ve-kham">Xem vé khám và hàng đợi hôm nay →</Link></p>
          {loading && <div>Đang tải...</div>}
          {error && <div className="text-danger">{error}</div>}
          {!loading && !error && appointments.length === 0 && (
            <div>Bạn chưa có lịch hẹn nào.</div>
          )}
          {!loading && !error && appointments.length > 0 && (
            <table className="table table-bordered">
              <thead>
                <tr>
                  <th>STT</th>
                  <th>Bác sĩ</th>
                  <th>Chuyên khoa</th>
                  <th>Ngày khám</th>
                  <th>Khung giờ</th>
                  <th>Trạng thái</th>
                  <th>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item, idx) => (
                  <tr key={item.id}>
                    <td>{idx + 1}</td>
                    <td>{item.doctorName}</td>
                    <td>{item.specialty}</td>
                    <td>
                      {moment.unix(+item.time / 1000).format("DD/MM/YYYY")}
                    </td>
                    <td>{item.timeType}</td>
                    <td>
                      {item.status}
                      {item.rescheduleCount > 0 && <small className="d-block text-muted">Đã dời {item.rescheduleCount}/{item.maxReschedules} lần</small>}
                    </td>
                    <td>
                      {item.canReschedule && (
                        <button className="btn btn-sm btn-outline-primary me-1" disabled={!!busyId} onClick={() => this.setState({ rescheduling: item })}>Dời lịch</button>
                      )}
                      {item.canCancel && (
                        <button className="btn btn-sm btn-outline-danger" disabled={busyId === item.id} onClick={() => this.cancel(item)}>Huỷ lịch</button>
                      )}
                      {!item.canCancel && !item.canReschedule && BLOCKED_TEXT[item.cancelBlockedReason] && (
                        <small className="text-muted">{BLOCKED_TEXT[item.cancelBlockedReason]}</small>
                      )}
                      {item.canCancel && !item.canReschedule && BLOCKED_TEXT[item.rescheduleBlockedReason] && (
                        <small className="d-block text-muted">{BLOCKED_TEXT[item.rescheduleBlockedReason]}</small>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
        {rescheduling && (
          <RescheduleModal
            booking={rescheduling}
            onClose={() => this.setState({ rescheduling: null })}
            onDone={() => { this.setState({ rescheduling: null }); this.load(); }}
          />
        )}
      </div>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedInPatient: state.patient.isLoggedInPatient,
  patientInfo: state.patient.patientInfo,
});

export default withRouter(connect(mapStateToProps)(AppointmentHistory));
