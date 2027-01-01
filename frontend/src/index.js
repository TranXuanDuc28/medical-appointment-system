import React from "react";
import ReactDOM from "react-dom";
import "react-toastify/dist/ReactToastify.css";
import "./styles/styles.scss";
import "bootstrap/dist/css/bootstrap.min.css";

import App from "./containers/App";
import IntlProviderWrapper from "./hoc/IntlProviderWrapper";

import { Provider } from "react-redux";
import reduxStore, { persistor } from "./redux";
import { setOnTokenRefreshed, setOnUnauthorized } from "./axios";
import { disconnectSocket, reconnectSocket } from "./socket";
import actionTypes from "./store/actions/actionTypes";
import { GoogleOAuthProvider } from "@react-oauth/google";

// Khi Access Token được làm mới qua /api/refresh-token -> nối lại Socket.IO mang cookie `jwt` mới
setOnTokenRefreshed(() => {
  reconnectSocket();
});

// Khi cookie/refresh token bị xoá hoặc hết hạn -> xoá trạng thái đăng nhập lưu ở Redux/localStorage & ngắt socket
setOnUnauthorized(() => {
  disconnectSocket();
  const state = reduxStore.getState();
  if (state.user && state.user.isLoggedIn) {
    reduxStore.dispatch({ type: actionTypes.PROCESS_LOGOUT });
  }
  if (state.patient && state.patient.isLoggedInPatient) {
    reduxStore.dispatch({ type: actionTypes.PATIENT_LOGOUT });
  }
});

const renderApp = () => {
  ReactDOM.render(
    <Provider store={reduxStore}>
      <GoogleOAuthProvider clientId={process.env.REACT_APP_GOOGLE_CLIENT_ID}>
        <IntlProviderWrapper>
          <App persistor={persistor} />
        </IntlProviderWrapper>
      </GoogleOAuthProvider>
    </Provider>,
    document.getElementById("root")
  );
};

renderApp();
// Chỉ gỡ service worker lưu đệm của CRA (nếu máy nào còn). KHÔNG gỡ firebase-messaging-sw.js:
// gỡ nó thì thiết bị mất đăng ký nhận thông báo đẩy ngay sau mỗi lần tải trang.
if ("serviceWorker" in navigator) {
  navigator.serviceWorker.getRegistrations().then((registrations) =>
    registrations
      .filter((r) => /\/service-worker\.js$/.test((r.active || r.waiting || r.installing || {}).scriptURL || ""))
      .forEach((r) => r.unregister())
  );
}
// Trigger dev rebuild for socket config updates

