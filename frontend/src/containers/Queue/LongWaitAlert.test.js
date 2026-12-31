import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import LongWaitAlert from "./LongWaitAlert";
import queueApi from "../../services/queueServices";

jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { longWaits: jest.fn(), transfer: jest.fn() } }));
jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), error: jest.fn() } }));

const item = (id, booked) => ({ id, displayNo: `P1-00${id}`, patientName: "An", doctor: { name: "B" }, room: { name: "P1" }, waitedMin: 45, booked });

test("điều phối chỉ chuyển được vé vãng lai; không ai chờ lâu thì không hiện gì", async () => {
  const node = document.createElement("div");
  const store = createStore(() => ({ app: { language: "vi" } }));
  const render = () => act(async () => { ReactDOM.render(<Provider store={store}><LongWaitAlert canTransfer /></Provider>, node); });

  queueApi.longWaits.mockResolvedValue({ ok: true, data: { thresholdMin: 30, items: [] } });
  await render();
  expect(node.innerHTML).toBe("");
  act(() => { ReactDOM.unmountComponentAtNode(node); });

  queueApi.longWaits.mockResolvedValue({ ok: true, data: { thresholdMin: 30, items: [item(1, false), item(2, true)] } });
  await render();
  expect(node.textContent).toContain("2 bệnh nhân chờ quá 30 phút");
  expect(node.textContent).toContain("lâu nhất 45 phút");
  expect(node.querySelectorAll("li")).toHaveLength(0); // thu gọn sẵn
  act(() => { node.querySelector(".lw-toggle").click(); });
  const labels = [...node.querySelectorAll("li button")].map((b) => b.textContent);
  expect(labels).toEqual(["Chuyển phòng vắng hơn", "Đổi bác sĩ (cần bệnh nhân đồng ý)"]);
  act(() => { ReactDOM.unmountComponentAtNode(node); });
});
