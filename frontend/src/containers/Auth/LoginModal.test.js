import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import fs from "fs";
import path from "path";
import actionTypes from "../../store/actions/actionTypes";
import {
  handlePatientChatLogin,
  handleLoginGoogleApi,
  handleLoginFacebookApi,
} from "../../services/userServices";
import { reconnectSocket } from "../../socket";
import LoginModal from "./LoginModal";

// Giả lập nút xã hội để test tập trung vào việc LoginModal nối dây đúng; lấy props qua mockSocial
let mockSocial;
jest.mock("./SocialLoginButtons", () => (props) => {
  mockSocial = props;
  return <div className="slb-mock" />;
});
// store/actions kéo theo src/axios.js (axios bản ESM mà Jest không biên dịch): giả lập để chỉ test phần đăng nhập
jest.mock("../../axios", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock("./RegisterModal", () => () => null);
jest.mock("../../services/userServices", () => ({
  handlePatientChatLogin: jest.fn(),
  handleLoginGoogleApi: jest.fn(),
  handleLoginFacebookApi: jest.fn(),
}));
jest.mock("../../socket", () => ({
  reconnectSocket: jest.fn(),
  getSocket: jest.fn(),
  disconnectSocket: jest.fn(),
}));

let box;
let dispatched;
let store;
beforeEach(() => {
  jest.clearAllMocks();
  mockSocial = null;
  dispatched = [];
  store = createStore((s = { app: { language: "vi" } }, a) => {
    dispatched.push(a);
    return s;
  });
  box = document.createElement("div");
  document.body.appendChild(box);
});
afterEach(() => {
  ReactDOM.unmountComponentAtNode(box);
  box.remove();
});

const mount = async () => {
  const onClose = jest.fn();
  const onLoginSuccess = jest.fn();
  await act(async () => {
    ReactDOM.render(
      <Provider store={store}>
        <LoginModal onClose={onClose} onLoginSuccess={onLoginSuccess} />
      </Provider>,
      box
    );
  });
  return { onClose, onLoginSuccess };
};
const patientLogins = () => dispatched.filter((a) => a.type === actionTypes.PATIENT_LOGIN_SUCCESS);
const errText = () => {
  const e = box.querySelector(".error-message");
  return e ? e.textContent : null;
};
const USER = { id: 12, email: "an@example.com", roleId: "R3", firstName: "An", lastName: "Nguyen", avatar: "https://x/a.png" };

test("Google thành công: gửi access token lên server, lưu phiên vào kho BỆNH NHÂN, nối lại socket, đóng modal", async () => {
  handleLoginGoogleApi.mockResolvedValue({ errCode: 0, users: USER });
  const m = await mount();
  await act(async () => {
    await mockSocial.onGoogle("G-TOKEN");
  });
  expect(handleLoginGoogleApi).toHaveBeenCalledTimes(1);
  expect(handleLoginGoogleApi).toHaveBeenCalledWith("G-TOKEN");
  expect(patientLogins()).toHaveLength(1);
  expect(patientLogins()[0].patientInfo).toEqual(USER);
  expect(dispatched.some((a) => a.type === actionTypes.USER_LOGIN_SUCCESS)).toBe(false); // không đụng kho nhân viên
  expect(reconnectSocket).toHaveBeenCalledTimes(1);
  expect(m.onLoginSuccess).toHaveBeenCalledTimes(1);
  expect(errText()).toBeNull();
});

test("Facebook thành công: cùng luồng nhưng gọi API Facebook", async () => {
  handleLoginFacebookApi.mockResolvedValue({ errCode: 0, users: USER });
  const m = await mount();
  await act(async () => {
    await mockSocial.onFacebook("F-TOKEN");
  });
  expect(handleLoginFacebookApi).toHaveBeenCalledWith("F-TOKEN");
  expect(handleLoginGoogleApi).not.toHaveBeenCalled();
  expect(patientLogins()[0].patientInfo).toEqual(USER);
  expect(m.onLoginSuccess).toHaveBeenCalledTimes(1);
});

test("server từ chối (vd tài khoản nhân viên): hiện thông báo, KHÔNG lưu phiên, KHÔNG đóng modal", async () => {
  handleLoginGoogleApi.mockResolvedValue({
    errCode: 6,
    errMessage: "Tài khoản nhân viên vui lòng đăng nhập bằng tên đăng nhập và mật khẩu.",
  });
  const m = await mount();
  await act(async () => {
    await mockSocial.onGoogle("tok");
  });
  expect(errText()).toBe("Tài khoản nhân viên vui lòng đăng nhập bằng tên đăng nhập và mật khẩu.");
  expect(patientLogins()).toHaveLength(0);
  expect(reconnectSocket).not.toHaveBeenCalled();
  expect(m.onLoginSuccess).not.toHaveBeenCalled();
});

test("lỗi mạng: dùng thông điệp của server nếu có, nếu không thì thông điệp chung", async () => {
  handleLoginGoogleApi.mockRejectedValueOnce({ response: { data: { errMessage: "Quá nhiều lần thử, vui lòng thử lại sau 15 phút" } } });
  await mount();
  await act(async () => {
    await mockSocial.onGoogle("tok");
  });
  expect(errText()).toBe("Quá nhiều lần thử, vui lòng thử lại sau 15 phút");
  handleLoginFacebookApi.mockRejectedValueOnce(new Error("Network Error"));
  await act(async () => {
    await mockSocial.onFacebook("tok");
  });
  expect(errText()).toBe("Không thể đăng nhập, vui lòng thử lại");
  expect(patientLogins()).toHaveLength(0);
});

test("đang xử lý thì khoá nút xã hội (chống bấm hai lần), xong thì mở lại", async () => {
  let finish;
  handleLoginGoogleApi.mockReturnValue(new Promise((r) => { finish = r; }));
  await mount();
  expect(mockSocial.disabled).toBe(false);
  let pending;
  await act(async () => {
    pending = mockSocial.onGoogle("tok");
  });
  expect(mockSocial.disabled).toBe(true);
  await act(async () => {
    finish({ errCode: 0, users: USER });
    await pending;
  });
  expect(mockSocial.disabled).toBe(false);
});

test("lỗi từ nút xã hội (chưa cấu hình, đóng cửa sổ...) được hiển thị trong modal", async () => {
  await mount();
  await act(async () => {
    mockSocial.onError("Đăng nhập Google chưa được cấu hình (thiếu REACT_APP_GOOGLE_CLIENT_ID).");
  });
  expect(errText()).toContain("REACT_APP_GOOGLE_CLIENT_ID");
});

test("đăng nhập bằng mật khẩu vẫn hoạt động (không hồi quy)", async () => {
  handlePatientChatLogin.mockResolvedValue({ errCode: 0, users: USER });
  const m = await mount();
  const inputs = box.querySelectorAll("input.form-control");
  await act(async () => {
    Simulate.change(inputs[0], { target: { value: "an@example.com" } });
    Simulate.change(inputs[1], { target: { value: "matkhau123" } });
  });
  await act(async () => {
    Simulate.click(box.querySelector("button.btn-login"));
  });
  expect(handlePatientChatLogin).toHaveBeenCalledWith("an@example.com", "matkhau123");
  expect(patientLogins()[0].patientInfo).toEqual(USER);
  expect(m.onLoginSuccess).toHaveBeenCalledTimes(1);
});

test("không còn tin dữ liệu do trình duyệt tự giải mã (không dùng jwt-decode / hồ sơ tự dựng)", () => {
  const src = fs.readFileSync(path.join(__dirname, "LoginModal.js"), "utf8");
  for (const bad of ["jwtDecode", "jwt-decode", "isGoogle", "isFacebook", "onProfileSuccess", "Date.now()"]) {
    expect(src).not.toContain(bad);
  }
});
