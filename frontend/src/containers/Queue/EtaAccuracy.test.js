import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import queueApi from "../../services/queueServices";
import EtaAccuracy from "./EtaAccuracy";

jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { etaAccuracy: jest.fn() } }));

const m = (mae, bias = 0) => ({ mae, bias, within5Pct: 80, within10Pct: 95 });
const DATA = {
  from: "2026-11-23", to: "2026-12-06", days: 14,
  overall: { n: 42, eta: m(3.2, 1.1), baseline: m(5.1, 2), const15: m(9.8, 6), improvementVsBaselinePct: 37.3, improvementVsConst15Pct: 67.3 },
  byDay: [
    { date: "2026-12-01", n: 20, etaMae: 3, baselineMae: 5, const15Mae: 10 },
    { date: "2026-12-02", n: 22, etaMae: 3.4, baselineMae: 5.2, const15Mae: 9.6 },
  ],
  byBasis: [{ basis: "ml", n: 42, etaMae: 3.2, bias: 1.1, baselineMae: 5.1, const15Mae: 9.8 }],
  byAhead: [{ band: "0", n: 10, etaMae: 0.2, bias: 0, baselineMae: 0.2, const15Mae: 0.2, avgActualWaitMin: 1 }, { band: "3-5", n: 20, etaMae: 4, bias: 1, baselineMae: 6, const15Mae: 11, avgActualWaitMin: 40 }],
  byDoctor: [{ doctorId: 5, name: "BS Test", n: 42, etaMae: 3.2, bias: 1.1, within5Pct: 80, baselineMae: 5.1, const15Mae: 9.8 }],
  histogram: [{ key: "-2..2", label: "Sai lệch ≤ 2'", count: 30 }, { key: "gt10", label: "Báo lâu hơn > 10'", count: 2 }],
  samples: [{ eta: 10, actual: 12, ahead: 1 }, { eta: 30, actual: 25, ahead: 3 }],
  note: "ghi chú",
};

let box;
beforeEach(() => { box = document.createElement("div"); document.body.appendChild(box); });
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });

const mount = async () => { await act(async () => { ReactDOM.render(<EtaAccuracy />, box); }); };

test("hiển thị số liệu và biểu đồ khi có dữ liệu", async () => {
  queueApi.etaAccuracy.mockResolvedValue({ ok: true, data: DATA });
  await mount();
  expect(box.textContent).toContain("42");
  expect(box.textContent).toContain("3.2'");
  expect(box.textContent).toContain("67.3%");
  expect(box.textContent).toContain("BS Test");
  expect(box.querySelectorAll("svg").length).toBe(2);
});

test("có ca mô phỏng => cảnh báo rõ; không có thì không cảnh báo", async () => {
  queueApi.etaAccuracy.mockResolvedValue({ ok: true, data: { ...DATA, simulated: 30 } });
  await mount();
  expect(box.querySelector(".eta-sim").textContent).toContain("30/42");
  expect(box.querySelector(".eta-sim").textContent).toContain("Dữ liệu mô phỏng");
  ReactDOM.unmountComponentAtNode(box);
  queueApi.etaAccuracy.mockResolvedValue({ ok: true, data: { ...DATA, simulated: 0 } });
  await mount();
  expect(box.querySelector(".eta-sim")).toBeNull();
});

test("không có ca nào => thông báo rỗng, không biểu đồ", async () => {
  queueApi.etaAccuracy.mockResolvedValue({ ok: true, data: { ...DATA, overall: { ...DATA.overall, n: 0 } } });
  await mount();
  expect(box.textContent).toContain("Chưa có ca nào");
  expect(box.querySelectorAll("svg").length).toBe(0);
});

test("ít hơn 30 ca => cảnh báo chưa đủ để kết luận", async () => {
  queueApi.etaAccuracy.mockResolvedValue({ ok: true, data: { ...DATA, overall: { ...DATA.overall, n: 5 } } });
  await mount();
  expect(box.textContent).toContain("quá ít để kết luận");
});

test("lỗi từ server => hiển thị lỗi", async () => {
  queueApi.etaAccuracy.mockResolvedValue({ ok: false, message: "Không có quyền" });
  await mount();
  expect(box.textContent).toContain("Không có quyền");
});
