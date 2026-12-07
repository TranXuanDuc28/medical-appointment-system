import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import actionTypes from "../../store/actions/actionTypes";
import { handleLoginApi } from "../../services/userServices";
import { reconnectSocket } from "../../socket";
import Login from "./Login";

// store/actions kéo theo src/axios.js (axios bản ESM mà Jest không biên dịch): giả lập để chỉ test phần đăng nhập
jest.mock("../../axios", () => ({
  __esModule: true,
  default: { get: jest.fn(), post: jest.fn(), put: jest.fn(), delete: jest.fn() },
}));
jest.mock("../../services/userServices", () => ({ handleLoginApi: jest.fn() }));
jest.mock("../../socket", () => ({ reconnectSocket: jest.fn(), getSocket: jest.fn(), disconnectSocket: jest.fn() }));
jest.mock("connected-react-router", () => ({ push: jest.fn(() => ({ type: "NOOP" })) }));

let box;
let dispatched;
beforeEach(() => {
  jest.clearAllMocks();
  dispatched = [];
  box = document.createElement("div");
  document.body.appendChild(box);
});
afterEach(() => {
  ReactDOM.unmountComponentAtNode(box);
  box.remove();
});

const mount = async () => {
  const store = createStore((s = { app: { language: "vi" } }, a) => {
    dispatched.push(a);
    return s;
  });
  await act(async () => {
    ReactDOM.render(
      <Provider store={store}>
        <Login />
      </Provider>,
      box
    );
  });
};
const type = async (user, pass) => {
  await act(async () => {
    Simulate.change(box.querySelector("input[name=username]"), { target: { value: user } });
    Simulate.change(box.querySelector("input[name=password]"), { target: { value: pass } });
  });
};
const logins = () => dispatched.filter((a) => a.type === actionTypes.USER_LOGIN_SUCCESS);

test("trang đăng nhập NHÂN VIÊN không có nút Google/Facebook (đăng nhập xã hội chỉ ở cổng bệnh nhân)", async () => {
  await mount();
  expect(box.querySelector(".slb, .slb-btn, .social-login, .login-divider")).toBeNull();
  expect(box.textContent).not.toMatch(/Google|Facebook|Hoặc đăng nhập với/);
});

test("đăng nhập thành công: lưu vào kho nhân viên và nối lại socket", async () => {
  handleLoginApi.mockResolvedValue({ errCode: 0, users: { id: 4, email: "admin@demo.local", roleId: "R1" } });
  await mount();
  await type("admin@demo.local", "mat-khau");
  await act(async () => {
    Simulate.click(box.querySelector("button.btn-login"));
  });
  expect(handleLoginApi).toHaveBeenCalledWith("admin@demo.local", "mat-khau");
  expect(logins()).toHaveLength(1);
  expect(logins()[0].userInfo.roleId).toBe("R1");
  expect(reconnectSocket).toHaveBeenCalledTimes(1);
});

test("sai mật khẩu: hiện thông báo của server, không lưu phiên", async () => {
  handleLoginApi.mockResolvedValue({ errCode: 3, errMessage: "Sai mật khẩu!" });
  await mount();
  await type("admin@demo.local", "sai");
  await act(async () => {
    Simulate.click(box.querySelector("button.btn-login"));
  });
  expect(box.querySelector(".login-error").textContent).toBe("Sai mật khẩu!");
  expect(logins()).toHaveLength(0);
  expect(reconnectSocket).not.toHaveBeenCalled();
});

test("nhấn Enter trong form cũng đăng nhập", async () => {
  handleLoginApi.mockResolvedValue({ errCode: 0, users: { id: 4, roleId: "R1" } });
  await mount();
  await type("admin@demo.local", "mat-khau");
  await act(async () => {
    Simulate.keyDown(box.querySelector(".login-content"), { key: "Enter" });
  });
  expect(handleLoginApi).toHaveBeenCalledTimes(1);
  expect(logins()).toHaveLength(1);
});
