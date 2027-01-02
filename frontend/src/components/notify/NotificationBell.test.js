import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import NotificationBell from "./NotificationBell";
import { enablePush } from "./pushClient";

jest.mock("react-router-dom", () => ({ useHistory: () => ({ push: jest.fn() }) }));
jest.mock("react-toastify", () => ({ toast: { info: jest.fn(), warn: jest.fn(), error: jest.fn() } }));
jest.mock("../../socket", () => ({ getSocket: () => ({ connected: true, on: jest.fn(), off: jest.fn() }) }));
jest.mock("./pushClient", () => ({ pushPermission: () => "default", pushFailureText: () => "x", forgetDevice: jest.fn(), enablePush: jest.fn() }));
jest.mock("../../services/notifyServices", () => ({
  notifyApi: {
    list: () => Promise.resolve({ items: [], unreadCount: 0 }),
    channels: () => Promise.resolve({ prefs: { push: true, zalo: false }, push: { available: true, config: {} }, zalo: { available: false } }),
  },
}));

it("tích ngay khi bấm, báo đang bật, và bỏ tích nếu đăng ký thất bại", async () => {
  let finish;
  enablePush.mockImplementation(() => new Promise((resolve) => { finish = resolve; }));
  const node = document.createElement("div");
  await act(async () => { ReactDOM.render(<NotificationBell />, node); });
  await act(async () => { Simulate.click(node.querySelector(".noti-btn")); });
  const box = () => node.querySelector(".noti-prefs input");

  await act(async () => { Simulate.change(box(), { target: { checked: true } }); });
  expect(box().checked).toBe(true);
  expect(node.querySelector(".noti-pending")).not.toBeNull();

  await act(async () => { finish(false); });
  expect(box().checked).toBe(false);
  expect(node.querySelector(".noti-pending")).toBeNull();
  ReactDOM.unmountComponentAtNode(node);
});
