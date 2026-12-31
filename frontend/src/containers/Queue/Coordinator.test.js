import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import queueApi from "../../services/queueServices";
import Coordinator from "./Coordinator";

jest.mock("../../services/queueServices", () => ({
  __esModule: true,
  default: {
    heatmap: jest.fn(), stats: jest.fn(), roomDisplay: jest.fn(), transfer: jest.fn(), longWaits: jest.fn(() => Promise.resolve({ ok: true, data: { thresholdMin: 30, items: [] } })),
    etaAccuracy: jest.fn(), feedbackSummary: jest.fn(),
  },
}));

const HEAT = { ok: true, data: { date: "2026-12-06", live: true, thresholds: { yellow: 10, red: 20 }, summary: { GREEN: 1, YELLOW: 0, RED: 1, IDLE: 0 }, rooms: [
  { roomId: 1, code: "P1", name: "Phòng 1", floor: "1", specialtyId: 1, level: "GREEN", waitMin: 3, waitBasis: "eta", doctors: [{ doctorId: 9, name: "BS A", waitMin: 3, waiting: 1 }], waiting: 1, inService: 0, done: 2, noShow: 0, cancelled: 0, total: 3, walkIn: 0, emergency: 0, avgWaitMin: 4, avgExamMin: 9 },
  { roomId: 2, code: "P2", name: "Phòng 2", floor: "1", specialtyId: 1, level: "RED", waitMin: 45, waitBasis: "eta", doctors: [], waiting: 4, inService: 1, done: 0, noShow: 0, cancelled: 0, total: 5, walkIn: 1, emergency: 0, avgWaitMin: null, avgExamMin: null },
] } };
const EMPTY_STATS = { ok: true, data: { from: "2026-11-30", to: "2026-12-06", days: 7, totals: { total: 0, done: 0, noShow: 0, cancelled: 0, booked: 0, walkIn: 0, emergency: 0, elderly: 0, noShowRate: null, avgWaitMin: null, avgExamMin: null }, byDay: [], byDoctor: [] } };

const store = (roleId) => createStore(() => ({ user: { userInfo: { id: 1, roleId } } }));
let box;
beforeEach(() => {
  jest.clearAllMocks();
  box = document.createElement("div"); document.body.appendChild(box);
  queueApi.heatmap.mockResolvedValue(HEAT);
  queueApi.stats.mockResolvedValue(EMPTY_STATS);
  queueApi.etaAccuracy.mockResolvedValue({ ok: false, message: "eta-demo" });
  queueApi.feedbackSummary.mockResolvedValue({ ok: false, message: "fb-demo" });
});
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });
const mount = (roleId = "R7") => act(async () => { ReactDOM.render(<Provider store={store(roleId)}><Coordinator /></Provider>, box); });
const tabBtn = (label) => [...box.querySelectorAll(".co-tabs button")].find((b) => b.textContent === label);

test("mặc định hiện bản đồ nhiệt: mỗi phòng một thẻ, có màu theo mức", async () => {
  await mount();
  expect(queueApi.heatmap).toHaveBeenCalled();
  expect(box.textContent).toContain("Phòng 1");
  expect(box.textContent).toContain("Phòng 2");
  expect(box.querySelectorAll(".co-tabs button").length).toBe(4);
  expect(tabBtn("Bản đồ nhiệt phòng khám").className).toBe("on");
});

test("chuyển tab Thống kê / Độ chính xác ETA / Đánh giá gọi đúng API", async () => {
  await mount();
  await act(async () => { Simulate.click(tabBtn("Thống kê")); });
  expect(queueApi.stats).toHaveBeenCalled();
  expect(tabBtn("Thống kê").className).toBe("on");
  await act(async () => { Simulate.click(tabBtn("Độ chính xác ETA")); });
  expect(queueApi.etaAccuracy).toHaveBeenCalled();
  expect(box.textContent).toContain("eta-demo");
  await act(async () => { Simulate.click(tabBtn("Đánh giá")); });
  expect(queueApi.feedbackSummary).toHaveBeenCalled();
  expect(box.textContent).toContain("fb-demo");
});

test("quản trị viên (R1) chỉ xem; điều phối viên (R7) mới có nút chuyển vé trong chi tiết phòng", async () => {
  queueApi.roomDisplay.mockResolvedValue({ ok: true, data: { next: [] } });
  for (const [role, expected] of [["R7", true], ["R1", false]]) {
    ReactDOM.unmountComponentAtNode(box);
    await mount(role);
    const card = box.querySelector(".co-room");
    await act(async () => { Simulate.click(card); });
    const hasTransfer = /Chuyển bệnh nhân sang phòng khác/.test(box.textContent);
    expect(/do điều phối viên thực hiện/.test(box.textContent)).toBe(!expected);
    expect(hasTransfer).toBe(expected);
  }
});
