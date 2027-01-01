import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import PushPrompt from "./PushPrompt";
import { notifyApi } from "../../services/notifyServices";

jest.mock("../../services/notifyServices", () => ({ notifyApi: { channels: jest.fn(), savePrefs: jest.fn() } }));
jest.mock("./pushClient", () => ({ pushPermission: () => "default", enablePush: jest.fn() }));

const mount = async () => {
  const node = document.createElement("div");
  document.body.appendChild(node);
  await act(async () => { ReactDOM.render(<PushPrompt />, node); });
  return node;
};
const reply = (available) => notifyApi.channels.mockResolvedValue({ push: { available, config: {} }, prefs: { push: true } });

beforeEach(() => {
  window.localStorage.clear();
  document.body.innerHTML = "";
  notifyApi.channels.mockReset();
});

test("hiện lời nhắc, bấm Để sau thì ẩn và không hỏi lại", async () => {
  reply(true);
  const first = await mount();
  expect(first.textContent).toContain("Bật ngay");
  act(() => { first.querySelector(".pp-later").dispatchEvent(new MouseEvent("click", { bubbles: true })); });
  expect(first.textContent).toBe("");
  notifyApi.channels.mockClear();
  const second = await mount();
  expect(notifyApi.channels).not.toHaveBeenCalled();
  expect(second.textContent).toBe("");
});

test("không hiện khi quản trị chưa bật đẩy thông báo", async () => {
  reply(false);
  const node = await mount();
  expect(notifyApi.channels).toHaveBeenCalled();
  expect(node.textContent).toBe("");
});
