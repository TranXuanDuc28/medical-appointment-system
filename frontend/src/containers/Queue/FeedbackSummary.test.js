import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import queueApi from "../../services/queueServices";
import FeedbackSummary from "./FeedbackSummary";

jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { feedbackSummary: jest.fn() } }));

const DATA = {
  from: "2026-11-07", to: "2026-12-06", days: 30, n: 45, eligible: 100, responseRatePct: 45,
  avgRating: 4.2, avgWaitRating: 3.8, avgDoctorRating: 4.6, satisfiedPct: 84.4, unsatisfiedPct: 6.7,
  distribution: [{ score: 1, count: 1 }, { score: 2, count: 2 }, { score: 3, count: 4 }, { score: 4, count: 18 }, { score: 5, count: 20 }],
  byDay: [{ date: "2026-12-01", n: 20, avgRating: 4.1 }, { date: "2026-12-02", n: 25, avgRating: 4.3 }],
  byWait: [{ key: "<=10", label: "Chờ ≤ 10'", n: 10, avgRating: 4.8, avgWaitRating: 4.9 }, { key: ">40", label: "Chờ > 40'", n: 0, avgRating: null, avgWaitRating: null }],
  byDoctor: [{ doctorId: 1, name: "BS Một", n: 30, avgRating: 4.5, avgDoctorRating: 4.7, avgWaitRating: 4, reliable: true }, { doctorId: 2, name: "BS Hai", n: 2, avgRating: 2, avgDoctorRating: null, avgWaitRating: null, reliable: false }],
  comments: [{ id: 9, date: "2026-12-02", doctorName: "BS Một", rating: 2, comment: "Chờ quá lâu" }],
  note: "ghi chú",
};
let box;
beforeEach(() => { box = document.createElement("div"); document.body.appendChild(box); });
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });
const mount = () => act(async () => { ReactDOM.render(<FeedbackSummary />, box); });

test("hiển thị điểm, phân bố, theo bác sĩ (đánh dấu ít mẫu) và góp ý", async () => {
  queueApi.feedbackSummary.mockResolvedValue({ ok: true, data: DATA });
  await mount();
  expect(box.textContent).toContain("4.2");
  expect(box.textContent).toContain("84.4%");
  expect(box.textContent).toContain("45/100");
  expect(box.textContent).toContain("BS Một");
  expect(box.textContent).toContain("ít mẫu");
  expect(box.textContent).toContain("Chờ quá lâu");
  expect(box.textContent).not.toContain("quá ít để kết luận");
  expect(box.querySelectorAll("svg").length).toBe(1);
});

test("có đánh giá mô phỏng => cảnh báo rõ; không có thì không cảnh báo", async () => {
  queueApi.feedbackSummary.mockResolvedValue({ ok: true, data: { ...DATA, simulated: 20 } });
  await mount();
  expect(box.querySelector(".fs-sim").textContent).toContain("20/45");
  ReactDOM.unmountComponentAtNode(box);
  queueApi.feedbackSummary.mockResolvedValue({ ok: true, data: { ...DATA, simulated: 0 } });
  await mount();
  expect(box.querySelector(".fs-sim")).toBeNull();
});

test("không có đánh giá => thông báo rỗng", async () => {
  queueApi.feedbackSummary.mockResolvedValue({ ok: true, data: { ...DATA, n: 0 } });
  await mount();
  expect(box.textContent).toContain("Chưa có đánh giá nào");
});

test("dưới 30 đánh giá => cảnh báo chưa đủ kết luận", async () => {
  queueApi.feedbackSummary.mockResolvedValue({ ok: true, data: { ...DATA, n: 5 } });
  await mount();
  expect(box.textContent).toContain("quá ít để kết luận");
});

test("lỗi server => hiển thị lỗi", async () => {
  queueApi.feedbackSummary.mockResolvedValue({ ok: false, message: "Không có quyền" });
  await mount();
  expect(box.textContent).toContain("Không có quyền");
});
