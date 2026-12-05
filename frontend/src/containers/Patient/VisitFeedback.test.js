import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { toast } from "react-toastify";
import queueApi from "../../services/queueServices";
import VisitFeedback from "./VisitFeedback";

jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), error: jest.fn(), warn: jest.fn(), info: jest.fn() } }));
jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { submitFeedback: jest.fn() } }));

const ITEM = { visitId: 7, displayNo: "A012", visitDate: "2026-12-01", doctorName: "Nguyễn Văn A", roomName: "Phòng 3" };
let box;
beforeEach(() => { jest.clearAllMocks(); box = document.createElement("div"); document.body.appendChild(box); });
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });
const mount = (props) => act(async () => { ReactDOM.render(<VisitFeedback {...props} />, box); });
const star = (row, n) => box.querySelectorAll(".vf-row")[row].querySelectorAll("button")[n - 1];
const submitBtn = () => box.querySelector(".vf-submit");

test("không có lượt khám chờ đánh giá => không hiển thị gì", async () => {
  await mount({ pending: [], onDone: jest.fn() });
  expect(box.innerHTML).toBe("");
});

test("nút gửi bị khoá đến khi chọn điểm chung; gửi đủ dữ liệu rồi báo onDone", async () => {
  queueApi.submitFeedback.mockResolvedValue({ ok: true, data: {} });
  const onDone = jest.fn();
  await mount({ pending: [ITEM], onDone });
  expect(box.textContent).toContain("A012");
  expect(submitBtn().disabled).toBe(true);
  await act(async () => { Simulate.click(star(0, 4)); });
  expect(submitBtn().disabled).toBe(false);
  await act(async () => { Simulate.click(star(2, 5)); });
  await act(async () => { Simulate.change(box.querySelector("textarea"), { target: { value: "  Tốt  " } }); });
  await act(async () => { Simulate.click(submitBtn()); });
  expect(queueApi.submitFeedback).toHaveBeenCalledWith({ visitId: 7, rating: 4, doctorRating: 5, comment: "Tốt" });
  expect(onDone).toHaveBeenCalledWith(7);
  expect(toast.success).toHaveBeenCalled();
});

test("mục tuỳ chọn bấm lại để bỏ chọn; mục bắt buộc thì không", async () => {
  await mount({ pending: [ITEM], onDone: jest.fn() });
  await act(async () => { Simulate.click(star(1, 3)); });
  expect(star(1, 3).getAttribute("aria-checked")).toBe("true");
  await act(async () => { Simulate.click(star(1, 3)); });
  expect(star(1, 3).getAttribute("aria-checked")).toBe("false");
  await act(async () => { Simulate.click(star(0, 2)); });
  await act(async () => { Simulate.click(star(0, 2)); });
  expect(star(0, 2).getAttribute("aria-checked")).toBe("true");
});

test("đã đánh giá từ trước (ALREADY) => coi như xong, không báo lỗi", async () => {
  queueApi.submitFeedback.mockResolvedValue({ ok: false, reason: "ALREADY", message: "x" });
  const onDone = jest.fn();
  await mount({ pending: [ITEM], onDone });
  await act(async () => { Simulate.click(star(0, 5)); });
  await act(async () => { Simulate.click(submitBtn()); });
  expect(onDone).toHaveBeenCalledWith(7);
  expect(toast.error).not.toHaveBeenCalled();
});

test("lỗi khác => hiện lỗi và giữ form để thử lại", async () => {
  queueApi.submitFeedback.mockResolvedValue({ ok: false, reason: "NOT_COMPLETED", message: "Chỉ đánh giá được sau khi khám xong" });
  const onDone = jest.fn();
  await mount({ pending: [ITEM], onDone });
  await act(async () => { Simulate.click(star(0, 5)); });
  await act(async () => { Simulate.click(submitBtn()); });
  expect(onDone).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith("Chỉ đánh giá được sau khi khám xong");
  expect(submitBtn().disabled).toBe(false);
});
