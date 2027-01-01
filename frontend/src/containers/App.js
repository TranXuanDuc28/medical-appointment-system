import { PersistGate } from "redux-persist/integration/react";
import ChatAlerts from "./Chat/ChatAlerts";
import SitePassCapture from "./Queue/SitePassCapture";
import CheckInScreen from "./Queue/CheckInScreen";
import React, { Component, Fragment } from "react";
import { connect, useDispatch } from "react-redux";
import { Redirect, Route, Switch, useLocation } from "react-router-dom";
import { ConnectedRouter as Router } from "connected-react-router";
import { history } from "../redux";
import { ToastContainer, toast } from "react-toastify";
import DialogHost from "../components/dialog/DialogHost";
import { requestForToken, onMessageListener } from "../firebase";
import { saveFCMTokenService } from "../services/userServices";
import axios from "../axios";

import {
  userIsAuthenticated,
  userIsNotAuthenticated,
} from "../hoc/authentication";

import actionTypes from "../store/actions/actionTypes";
import { path } from "../utils";
import {
  canAccessRoles,
  getHomePathByRole,
  ROUTE_ROLES,
} from "../utils/roleAccess";

import Home from "../routes/Home";
import HomePage from "../containers/HomePage/HomePage";
// import Login from '../routes/Login';
import Login from "./Auth/Login";
import System from "../routes/System";
import DetailDoctors from "./Patient/Doctor/DetailDoctors";
import Doctor from "../routes/Doctor";
import VerifyEmail from "./Patient/VerifyEmail";
import SetPassword from "./Patient/SetPassword";
import DetailSpecialty from "./Patient/Specialty/DetailSpecialty";
import HospitalPage from "./Patient/Hospital/HospitalPage";
import PatientChat from "./Chat/PatientChat";
import SpecialtyPage from "./Patient/Specialty/SpecialtyPage";
import GeneralExamPage from "./Patient/GeneralExam/GeneralExamPage";
import MedicalFacilityPage from "./Patient/Clinic/MedicalFacilityPage";
import DoctorPage from "./Patient/Doctor/DoctorPage";
import HandBookPage from "./Patient/Handbook/HandBookPage";
import SupportPage from "./Patient/Support/SupportPage";
import { useSelector } from "react-redux";
import { getSocket } from "../socket";
import { setOnlineDoctors } from "../store/actions/onlineDoctorsActions";
import useChatMessages from "../hooks/useChatMessages";
import HandBookDetail from "./Patient/Handbook/HandBookDetail";
import AppointmentHistory from "./Patient/AppointmentHistory";
import AppQuestion from "./Patient/HealthTest";
import AIAssistant from "./HomePage/AIAssistant";
import MobileBottomNav from "./HomePage/MobileBottomNav";
import TvDisplay from "./Queue/TvDisplay";
import MyQueue from "./Patient/MyQueue";
import MyDocuments from "./Patient/MyDocuments";
import Reception from "../routes/Reception";
import Triage from "../routes/Triage";
import Coordinator from "../routes/Coordinator";

// Hook emit ADD_USER khi patient login thành công
function useRegisterPatientSocket() {
  const patient = useSelector((state) => state.patient.patientInfo);
  React.useEffect(() => {
    const socket = getSocket();
    // Server xác thực socket bằng cookie jwt ở bước handshake => khi trạng thái đăng nhập
    // thay đổi phải kết nối lại để socket mang đúng danh tính.
    const authedId = patient ? patient.id : null;
    if (socket.__authedAs !== authedId) {
      socket.__authedAs = authedId;
      if (socket.connected) socket.disconnect();
    }
    if (!socket.connected) socket.connect();

    // Fix: Nếu socket đã được kết nối sẵn, ta phải gửi sự kiện ngay lập tức
    if (socket.connected && patient) {
      socket.emit("ADD_USER", patient);
    }

    const handleConnect = () => {
      if (patient) {
        socket.emit("ADD_USER", patient);
      }
    };
    socket.on("connect", handleConnect);
    return () => {
      socket.off("connect", handleConnect);
    };
  }, [patient]);
}

// Hook lắng nghe USER_ADDED và cập nhật redux onlineDoctors
function useListenOnlineDoctors() {
  const dispatch = useDispatch();
  React.useEffect(() => {
    const socket = getSocket();
    const handleUserAdded = (users) => {
      dispatch(setOnlineDoctors(users.filter((u) => u.roleId === "R2")));
    };
    socket.on("USER_ADDED", handleUserAdded);
    return () => {
      socket.off("USER_ADDED", handleUserAdded);
    };
  }, [dispatch]);
}

// Hook lắng nghe và quản lý chat socket toàn cục
function useGlobalChatSocket() {
  const patient = useSelector((state) => state.patient.patientInfo);
  const selectedDoctor = useSelector((state) => state.chat.selectedDoctor);
  useChatMessages({ user: patient, receiver: selectedDoctor });
}

// Hook tích hợp thông báo đẩy Firebase Cloud Messaging
function useFirebasePushNotifications() {
  const patient = useSelector((state) => state.patient.patientInfo);

  // Đăng ký FCM token khi người dùng đăng nhập
  React.useEffect(() => {
    if (patient && patient.id) {
      const initFCM = async () => {
        const token = await requestForToken();
        if (token) {
          try {
            await saveFCMTokenService({
              userId: patient.id,
              fcmToken: token,
            });
            console.log("FCM Token saved successfully for user:", patient.id);
          } catch (e) {
            console.error("Failed to save FCM Token to server:", e);
          }
        }
      };
      initFCM();
    }
  }, [patient]);

  // Lắng nghe sự kiện đẩy ở chế độ nổi (Foreground)
  React.useEffect(() => {
    const unsubscribe = onMessageListener((payload) => {
      if (payload && payload.notification) {
        toast.info(
          <div>
            <strong>{payload.notification.title}</strong>
            <div>{payload.notification.body}</div>
          </div>
        );
      }
    });
    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, []);
}

// Hook lắng nghe thông báo thanh toán qua Socket.IO (Chế độ dự phòng khi không cài đặt hoặc thiếu FCM)
function useSocketPaymentNotification() {
  const patient = useSelector((state) => state.patient.patientInfo);

  React.useEffect(() => {
    const socket = getSocket();
    if (!socket.connected) socket.connect();

    const handlePaymentConfirmed = (data) => {
      console.log("Received PAYMENT_CONFIRMED socket event:", data);
      toast.success(
        <div>
          <strong>Thanh toán thành công! 💳</strong>
          <div>Lịch hẹn khám của bạn (Mã: BOOKING{data.bookingId}) đã được thanh toán thành công số tiền {Number(data.amount).toLocaleString('vi-VN')} VNĐ.</div>
        </div>
      );
    };

    socket.on("PAYMENT_CONFIRMED", handlePaymentConfirmed);
    return () => {
      socket.off("PAYMENT_CONFIRMED", handlePaymentConfirmed);
    };
  }, [patient]);
}

// Chỉ hiển thị trợ lý AI và thanh điều hướng đáy mobile trên khu vực bệnh nhân/công khai
const STAFF_OR_AUTH_PATH = /^\/(reception|checkin-screen|tv|doctor|triage|coordinator|system|login|chat-patient)(\/|$)/i;
function PatientOnlyAIAssistant() {
  const { pathname } = useLocation();
  if (STAFF_OR_AUTH_PATH.test(pathname || "")) return null;
  return (
    <>
      <AIAssistant />
      <MobileBottomNav />
    </>
  );
}

// Dọn sạch trạng thái khóa cuộn (nếu có modal Bootstrap còn sót) mỗi khi đổi trang
function ScrollUnlockOnRoute() {
  const { pathname } = useLocation();
  React.useEffect(() => {
    document.body.classList.remove("modal-open");
    document.body.style.overflow = "";
    document.body.style.paddingRight = "";
    document.documentElement.style.overflow = "";
  }, [pathname]);
  return null;
}

function TvGuarded(props) {
  const userInfo = useSelector((s) => s.user.userInfo);
  if (!canAccessRoles(userInfo, ROUTE_ROLES.TV_DISPLAY)) {
    return <Redirect to={getHomePathByRole(userInfo && userInfo.roleId)} />;
  }
  return <TvDisplay {...props} />;
}
const GuardedTvDisplay = userIsAuthenticated(TvGuarded);

function CheckInScreenGuarded() {
  const userInfo = useSelector((s) => s.user.userInfo);
  if (!canAccessRoles(userInfo, ROUTE_ROLES.TV_DISPLAY)) {
    return <Redirect to={getHomePathByRole(userInfo && userInfo.roleId)} />;
  }
  return <CheckInScreen />;
}
const GuardedCheckInScreen = userIsAuthenticated(CheckInScreenGuarded);

// Kiểm tra phiên thực tế với server khi Redux vẫn lưu trạng thái đăng nhập (tránh lệch cookie / kẹt sau khi xoá cookie)
function useVerifySession() {
  const dispatch = useDispatch();
  const isLoggedIn = useSelector((state) => state.user.isLoggedIn);
  const userInfo = useSelector((state) => state.user.userInfo);
  const isLoggedInPatient = useSelector((state) => state.patient.isLoggedInPatient);
  const patientInfo = useSelector((state) => state.patient.patientInfo);

  React.useEffect(() => {
    if (!isLoggedIn && !isLoggedInPatient) return;
    axios
      .get("/api/rbac/me")
      .then((res) => {
        const authedId = res && res.user ? Number(res.user.id) : null;
        if (!authedId) return;
        if (isLoggedIn && userInfo?.id && Number(userInfo.id) !== authedId) {
          dispatch({ type: actionTypes.PROCESS_LOGOUT });
        }
        if (
          isLoggedInPatient &&
          patientInfo?.id &&
          Number(patientInfo.id) !== authedId
        ) {
          dispatch({ type: actionTypes.PATIENT_LOGOUT });
        }
      })
      .catch(() => {});
  }, [isLoggedIn, userInfo?.id, isLoggedInPatient, patientInfo?.id, dispatch]);
}

// Bọc App class bằng function component để dùng hook
function AppWithSocket(props) {
  useVerifySession();
  useRegisterPatientSocket();
  useListenOnlineDoctors();
  useGlobalChatSocket(); // chỉ mount 1 lần duy nhất
  useFirebasePushNotifications(); // đăng ký thông báo đẩy
  useSocketPaymentNotification(); // thông báo realtime qua socket dự phòng
  return <App {...props} />;
}

class App extends Component {
  handlePersistorState = () => {
    const { persistor } = this.props;
    let { bootstrapped } = persistor.getState();
    if (bootstrapped) {
      if (this.props.onBeforeLift) {
        Promise.resolve(this.props.onBeforeLift())
          .then(() => this.setState({ bootstrapped: true }))
          .catch(() => this.setState({ bootstrapped: true }));
      } else {
        this.setState({ bootstrapped: true });
      }
    }
  };

  componentDidMount() {
    this.handlePersistorState();
  }

  render() {
    return (
      <Fragment>
        {/* Đợi khôi phục phiên đăng nhập rồi mới dựng route, nếu không gõ thẳng địa chỉ trang nhân viên sẽ bị đá về /login */}
        <PersistGate persistor={this.props.persistor} loading={null}>
          <Router history={history}>
            <div className="main-container">
              <div className="content-container">
                <Switch>
                  <Route path={path.HOME} exact component={Home} />
                  <Route
                    path={path.LOGIN}
                    component={userIsNotAuthenticated(Login)}
                  />
                  <Route
                    path={path.SYSTEM}
                    component={userIsAuthenticated(System)}
                  />
                  <Route
                    path={"/doctor/"}
                    component={userIsAuthenticated(Doctor)}
                  />
                  <Route
                    path="/coordinator"
                    component={userIsAuthenticated(Coordinator)}
                  />
                  <Route
                    path="/reception"
                    component={userIsAuthenticated(Reception)}
                  />
                  <Route
                    path="/triage"
                    component={userIsAuthenticated(Triage)}
                  />
                  <Route path="/checkin-screen" component={GuardedCheckInScreen} />
                  <Route
                    path="/tv/:roomId?"
                    component={GuardedTvDisplay}
                  />
                  <Route path={path.HOMEPAGE} component={HomePage} />
                  <Route path={path.SPECIALTY_PAGE} component={SpecialtyPage} />
                  <Route
                    path={path.GENERAL_EXAM_PAGE}
                    component={GeneralExamPage}
                  />
                  <Route
                    path={path.MEDICAL_FACILITY_PAGE}
                    component={MedicalFacilityPage}
                  />
                  <Route path={path.DOCTOR_PAGE} component={DoctorPage} />
                  <Route path={path.DETAIL_DOCTOR} component={DetailDoctors} />
                  <Route
                    path={path.DETAIL_SPECIALTY}
                    component={DetailSpecialty}
                  />
                  <Route path={path.HOSPITAL} component={HospitalPage} />
                  <Redirect from="/detail-clinic/:id" to={path.HOSPITAL} />
                  <Route
                    path={path.VERIFY_EMAIL_BOOKING}
                    component={VerifyEmail}
                  />
                  <Route path={path.SET_PASSWORD} component={SetPassword} />
                  <Route path={path.CHAT_PATIENT} component={PatientChat} />
                  <Route
                    path={path.HANDBOOK_PAGE}
                    exact
                    component={HandBookPage}
                  />
                  <Route path="/handbook/:id" component={HandBookDetail} />
                  <Route path="/lich-hen" component={AppointmentHistory} />
                  <Route path="/ve-kham" component={MyQueue} />
                  <Route path="/ho-so" component={MyDocuments} />
                  <Route path={path.SUPPORT_PAGE} component={SupportPage} />

                  <Route path="/health-test" component={AppQuestion} />
                </Switch>
              </div>
              <ScrollUnlockOnRoute />
              <ChatAlerts />
              <SitePassCapture />
              <PatientOnlyAIAssistant />

              {/* <ToastContainer
                              className="toast-container" toastClassName="toast-item" bodyClassName="toast-item-body"
                              autoClose={false} hideProgressBar={true} pauseOnHover={false}
                              pauseOnFocusLoss={true} closeOnClick={false} draggable={false}
                              closeButton={<CustomToastCloseButton />}
                          /> */}
              <DialogHost />
              <ToastContainer
                position="bottom-right"
                autoClose={5000}
                hideProgressBar={false}
                newestOnTop={false}
                closeOnClick
                rtl={false}
                pauseOnFocusLoss
                draggable
                pauseOnHover
              />
            </div>
          </Router>
        </PersistGate>
      </Fragment>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    started: state.app.started,
    isLoggedIn: state.user.isLoggedIn,
    isLoggedInPatient: state.patient.isLoggedInPatient,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {};
};

export default connect(mapStateToProps, mapDispatchToProps)(AppWithSocket);
