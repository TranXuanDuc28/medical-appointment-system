import React, { Component } from "react";
import { connect } from "react-redux";
import { toast } from "react-toastify";
import moment from "moment";
import "moment/locale/vi";
import { FormattedMessage } from "react-intl";
import {
  AlertTriangle,
  Calendar,
  CalendarX2,
  Clock,
  Hand,
  History,
  Lock,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import { getScheduleDoctorByDate } from "../../../services/doctorServices";
import BookingModal from "./Modal/BookingModal";
import LoginModal from "../../Auth/LoginModal";
import { getSocket } from "../../../socket";

const socket = getSocket();

const VI_SHORT_DAYS = ["CN", "Th 2", "Th 3", "Th 4", "Th 5", "Th 6", "Th 7"];

class DoctorSchedule extends Component {
  constructor(props) {
    super(props);
    this.state = {
      selectedDay: "",
      allDays: [],
      allAvailableTime: [],
      isOpenModalBooking: false,
      dataTime: {},
      email: "",
      showLoginModal: false,
      pendingTime: null,
    };
    this.timer = null;
  }

  componentDidMount() {
    const { language, patientInfo, doctorIdFromParent } = this.props;
    const allDay = this.getArrays(language);
    // Sau 16:30 hôm nay hầu hết khung giờ trong ngày đã qua -> mặc định mở sẵn ngày mai cho tiện đặt
    const defaultDay =
      moment().hour() >= 17 && allDay[1] ? allDay[1].value : allDay[0].value;

    if (!socket.connected) socket.connect();
    if (patientInfo) {
      socket.emit("ADD_USER", patientInfo);
    }

    this.onSlotsReceived = (data) => {
      if (data && Array.isArray(data.data)) {
        this.setState({ allAvailableTime: data.data });
      }
    };

    this.onSlotUpdated = ({ doctorId, date, timeType, status }) => {
      if (
        +doctorId === +this.props.doctorIdFromParent &&
        +date === +this.state.selectedDay
      ) {
        this.setState((prevState) => ({
          allAvailableTime: prevState.allAvailableTime.map((slot) =>
            slot.timeType === timeType
              ? { ...slot, status: status || "booked" }
              : slot
          ),
        }));
      }
    };

    this.onSocketError = ({ message }) => {
      if (message) toast.error(message);
    };

    this.onSocketConnect = () => {
      if (
        this.props.doctorIdFromParent &&
        String(this.props.doctorIdFromParent) !== "-1" &&
        this.state.selectedDay
      ) {
        socket.emit("GET_SLOTS", {
          doctorId: +this.props.doctorIdFromParent,
          date: String(this.state.selectedDay),
        });
        socket.emit("JOIN_ROOM", {
          doctorId: +this.props.doctorIdFromParent,
          date: String(this.state.selectedDay),
        });
      }
    };

    socket.on("SLOTS_RECEIVED", this.onSlotsReceived);
    socket.on("SLOT_UPDATED", this.onSlotUpdated);
    socket.on("ERROR", this.onSocketError);
    socket.on("connect", this.onSocketConnect);

    this.setState({ allDays: allDay, selectedDay: defaultDay }, () => {
      if (doctorIdFromParent && String(doctorIdFromParent) !== "-1") {
        this.loadSlots(doctorIdFromParent, defaultDay);
      }
    });

    this.timer = setInterval(() => {
      this.forceUpdate();
    }, 60000);
  }

  componentDidUpdate(prevProps) {
    if (prevProps.language !== this.props.language) {
      const allDay = this.getArrays(this.props.language);
      this.setState({ allDays: allDay });
    }
    if (
      prevProps.doctorIdFromParent !== this.props.doctorIdFromParent &&
      this.props.doctorIdFromParent &&
      String(this.props.doctorIdFromParent) !== "-1"
    ) {
      const allDay = this.getArrays(this.props.language);
      const defaultDay =
        moment().hour() >= 17 && allDay[1] ? allDay[1].value : allDay[0].value;
      this.setState({ allDays: allDay, selectedDay: defaultDay }, () => {
        this.loadSlots(this.props.doctorIdFromParent, defaultDay);
      });
    }
  }

  componentWillUnmount() {
    if (this.timer) clearInterval(this.timer);
    if (this.onSlotsReceived)
      socket.off("SLOTS_RECEIVED", this.onSlotsReceived);
    if (this.onSlotUpdated) socket.off("SLOT_UPDATED", this.onSlotUpdated);
    if (this.onSocketError) socket.off("ERROR", this.onSocketError);
    if (this.onSocketConnect) socket.off("connect", this.onSocketConnect);
  }

  loadSlots = async (doctorId, date) => {
    if (!doctorId || String(doctorId) === "-1" || !date) return;

    // 1. Tải nhanh qua REST API để luôn có lịch ngay cả khi socket đang kết nối
    try {
      const res = await getScheduleDoctorByDate(doctorId, date);
      if (
        res &&
        res.errCode === 0 &&
        Array.isArray(res.data) &&
        String(this.props.doctorIdFromParent) === String(doctorId)
      ) {
        this.setState({ allAvailableTime: res.data });
      }
    } catch (e) {
      // Fallback sang socket bên dưới
    }

    // 2. Đăng ký phòng Socket realtime để nhận cập nhật chỗ trống tức thì
    socket.emit("GET_SLOTS", {
      doctorId: +doctorId,
      date: String(date),
    });
    socket.emit("JOIN_ROOM", {
      doctorId: +doctorId,
      date: String(date),
    });
  };

  getArrays = (language) => {
    const allDay = [];
    for (let i = 0; i < 7; i += 1) {
      const m = moment(new Date()).add(i, "days");
      const shortDate = m.format("DD/MM");
      const object = {};

      if (language === LANGUAGE.VI) {
        if (i === 0) {
          object.shortDay = "Hôm nay";
          object.label = `Hôm nay - ${shortDate}`;
        } else {
          object.shortDay = VI_SHORT_DAYS[m.day()];
          object.label = this.capitalizeFirst(
            m.clone().locale("vi").format("dddd - DD/MM")
          );
        }
      } else {
        if (i === 0) {
          object.shortDay = "Today";
          object.label = `Today - ${shortDate}`;
        } else {
          object.shortDay = m.clone().locale("en").format("ddd");
          object.label = m.clone().locale("en").format("ddd - DD/MM");
        }
      }

      object.shortDate = shortDate;
      object.value = m.startOf("days").valueOf();
      allDay.push(object);
    }
    return allDay;
  };

  handleSelectDay = (dateValue) => {
    const doctorId = this.props.doctorIdFromParent;
    if (doctorId && String(doctorId) !== "-1") {
      const date = Number(dateValue);
      if (date === Number(this.state.selectedDay)) return;
      this.setState({ selectedDay: date });
      this.loadSlots(doctorId, date);
    }
  };

  capitalizeFirst(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
  }

  isSlotExpired = (item) => {
    const { selectedDay } = this.state;
    if (!selectedDay) return false;

    const selectedMoment = moment(Number(selectedDay));
    const now = moment();

    if (selectedMoment.isBefore(now, "day")) return true;
    if (!selectedMoment.isSame(now, "day")) return false;

    const TIME_MAP = {
      T1: 8,
      T2: 9,
      T3: 10,
      T4: 11,
      T5: 13,
      T6: 14,
      T7: 15,
      T8: 16,
    };

    let startHour = null;
    let startMin = 0;
    if (item.timeType && TIME_MAP[item.timeType] !== undefined) {
      startHour = TIME_MAP[item.timeType];
    } else if (item.timeTypeData && item.timeTypeData.valueVi) {
      const match = item.timeTypeData.valueVi.match(/^(\d{1,2}):(\d{2})/);
      if (match) {
        startHour = parseInt(match[1], 10);
        startMin = parseInt(match[2], 10);
      }
    }

    if (startHour !== null) {
      const currentHour = now.hour();
      const currentMin = now.minute();
      if (currentHour > startHour) return true;
      if (currentHour === startHour && currentMin >= startMin) return true;
    }
    return false;
  };

  handleClickScheduleTime = (time) => {
    const { isLoggedInPatient, patientInfo, language } = this.props;
    const isVi = language !== LANGUAGE.EN;

    if (this.isSlotExpired(time)) {
      toast.warn(
        isVi
          ? "Khung giờ khám này đã qua. Vui lòng chọn khung giờ khác hoặc ngày tiếp theo!"
          : "This appointment slot has passed. Please select another slot or date!"
      );
      return;
    }

    if (!(isLoggedInPatient && patientInfo)) {
      toast.info(
        isVi
          ? "Vui lòng đăng nhập để tiếp tục đặt lịch khám!"
          : "Please sign in to proceed with booking!"
      );
      this.setState({
        showLoginModal: true,
        pendingTime: time,
      });
      return;
    }

    this.setState({
      isOpenModalBooking: true,
      dataTime: time,
      email: patientInfo.email || "",
    });
  };

  handleCloseLogin = () => {
    this.setState({ showLoginModal: false, pendingTime: null });
  };

  handleLoginSuccess = () => {
    const { pendingTime } = this.state;
    const { patientInfo } = this.props;
    if (patientInfo && socket.connected) {
      socket.emit("ADD_USER", patientInfo);
    }
    this.setState(
      {
        showLoginModal: false,
        pendingTime: null,
      },
      () => {
        if (pendingTime) {
          this.setState({
            isOpenModalBooking: true,
            dataTime: pendingTime,
            email: (this.props.patientInfo && this.props.patientInfo.email) || "",
          });
        }
      }
    );
  };

  closeBookingModal = () => {
    this.setState({ isOpenModalBooking: false });
  };

  render() {
    const {
      allDays,
      selectedDay,
      allAvailableTime,
      dataTime,
      isOpenModalBooking,
      showLoginModal,
    } = this.state;
    const { language } = this.props;
    const isVi = language !== LANGUAGE.EN;

    let hasAvailableSlots = false;

    return (
      <>
        <div className="schedule-container">
          <div className="schedule-header">
            <div className="schedule-day-label">
              {isVi ? "Chọn ngày khám" : "Select appointment date"}
            </div>
            <div
              className="schedule-date-pills"
              role="tablist"
              aria-label={isVi ? "Chọn ngày khám" : "Select appointment date"}
            >
              {allDays.map((item) => {
                const isSelected = Number(selectedDay) === Number(item.value);
                return (
                  <button
                    key={item.value}
                    type="button"
                    role="tab"
                    aria-selected={isSelected}
                    title={item.label}
                    className={`date-pill-btn ${isSelected ? "is-active" : ""}`}
                    onClick={() => this.handleSelectDay(item.value)}
                  >
                    <span className="pill-weekday">{item.shortDay}</span>
                    <span className="pill-date">{item.shortDate}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="all-available-time">
            <div className="text-calendar d-flex align-items-center gap-2">
              <Calendar size={15} className="calendar-ic" />
              <span className="calendar-title">
                <FormattedMessage id="patient.detail-doctor.schedule" />
              </span>
            </div>

            <div className="schedule-guide d-flex align-items-center gap-2">
              <Hand size={14} className="guide-ic" />
              <span>
                <FormattedMessage id="patient.detail-doctor.choose" />
                <FormattedMessage id="patient.detail-doctor.book-free" />
              </span>
            </div>

            <div className="schedule-legend">
              <span className="legend-item available">
                <span className="legend-dot available-dot"></span>
                <FormattedMessage id="patient.detail-doctor.legend-available" />
              </span>
              <span className="legend-item booked">
                <span className="legend-dot booked-dot"></span>
                <FormattedMessage id="patient.detail-doctor.legend-booked" />
              </span>
              <span className="legend-item expired">
                <span className="legend-dot expired-dot"></span>
                <FormattedMessage id="patient.detail-doctor.legend-expired" />
              </span>
            </div>

            <div className="time-content">
              {allAvailableTime && allAvailableTime.length > 0 ? (
                allAvailableTime.map((item, index) => {
                  const timeDisplay = item.timeTypeData
                    ? isVi
                      ? item.timeTypeData.valueVi
                      : item.timeTypeData.valueEn
                    : item.timeType;

                  const isBooked = item.status === "booked";
                  const isExpired = this.isSlotExpired(item);

                  if (!isBooked && !isExpired) {
                    hasAvailableSlots = true;
                  }

                  let buttonClass = "btn-active";
                  let SlotIcon = Clock;
                  let titleTooltip = isVi
                    ? "Bấm để đặt lịch khám"
                    : "Click to book this slot";

                  if (isExpired) {
                    buttonClass = "btn-expired";
                    SlotIcon = History;
                    titleTooltip = isVi
                      ? "Khung giờ này đã qua trong ngày"
                      : "This appointment slot has passed today";
                  } else if (isBooked) {
                    buttonClass = "btn-disabled";
                    SlotIcon = Lock;
                    titleTooltip = isVi
                      ? "Khung giờ này đã kín lịch"
                      : "This slot is booked";
                  }

                  return (
                    <button
                      type="button"
                      key={item.id || index}
                      className={`time-slot-btn ${
                        isVi ? "btn-vie" : "btn-en"
                      } ${buttonClass}`}
                      onClick={() => this.handleClickScheduleTime(item)}
                      disabled={isBooked || isExpired}
                      title={titleTooltip}
                    >
                      <SlotIcon size={13} className="slot-icon" />
                      <span className="slot-text">{timeDisplay}</span>
                    </button>
                  );
                })
              ) : (
                <div className="no-schedule-box d-flex align-items-center gap-2">
                  <CalendarX2 size={18} />
                  <span>
                    <FormattedMessage id="patient.detail-doctor.no-schedule" />
                  </span>
                </div>
              )}
            </div>

            {allAvailableTime &&
              allAvailableTime.length > 0 &&
              !hasAvailableSlots && (
                <div className="all-slots-passed-notice d-flex align-items-center gap-2">
                  <AlertTriangle size={15} />
                  <span>
                    <FormattedMessage id="patient.detail-doctor.all-slots-passed" />
                  </span>
                </div>
              )}
          </div>
        </div>

        <BookingModal
          dataTime={dataTime}
          isOpenModalBooking={isOpenModalBooking}
          closeBookingModal={this.closeBookingModal}
          socket={socket}
        />

        {showLoginModal && (
          <LoginModal
            onClose={this.handleCloseLogin}
            onLoginSuccess={this.handleLoginSuccess}
          />
        )}
      </>
    );
  }
}

const mapStateToProps = (state) => ({
  language: state.app.language,
  isLoggedInPatient: state.patient.isLoggedInPatient,
  patientInfo: state.patient.patientInfo,
});

export default connect(mapStateToProps)(DoctorSchedule);
