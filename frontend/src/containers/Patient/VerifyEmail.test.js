import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import VerifyEmail from "./VerifyEmail";

jest.mock("../HomePage/HomeHeader", () => () => null);
jest.mock("../HomePage/HomeFooter", () => () => null);
jest.mock("../Auth/LoginModal", () => () => <div id="login-modal" />);
jest.mock("../../services/userServices", () => ({
  postVerifyBookAppointment: () => Promise.resolve({ errCode: 0 }),
}));

test("mở link xác nhận không tự bật khung đăng nhập", async () => {
  const store = createStore(() => ({ app: { language: "vi" }, user: { isLoggedInPatient: true, patientInfo: {} } }));
  const node = document.createElement("div");
  const location = { search: "?token=abc&doctorId=2" };
  await act(async () => {
    ReactDOM.render(
      <Provider store={store}>
        <MemoryRouter>
          <VerifyEmail location={location} />
        </MemoryRouter>
      </Provider>,
      node
    );
  });
  expect(node.textContent).toContain("Xác nhận lịch hẹn thành công!");
  expect(node.querySelector("#login-modal")).toBeNull();
  ReactDOM.unmountComponentAtNode(node);
});
