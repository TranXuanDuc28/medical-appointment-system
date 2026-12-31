import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import WaitReminder from "./WaitReminder";
import { formatHm } from "../Queue/queueUtils";

const render = (waitedMin, aheadCount) => {
  const node = document.createElement("div");
  const dueAt = new Date(Date.now() - waitedMin * 60000).toISOString();
  act(() => { ReactDOM.render(<WaitReminder isVi ticket={{ status: "WAITING", dueAt, aheadCount, room: { floor: 2 } }} />, node); });
  const text = node.textContent;
  act(() => { ReactDOM.unmountComponentAtNode(node); });
  return { text, dueAt };
};

test("nhắc kèm mốc giờ cụ thể; quá 30 phút thì bảo báo quầy ngay", () => {
  expect(render(5, 0).text).toBe("");
  expect(render(15, 3).text).toBe("");
  const early = render(15, 0);
  expect(early.text).toContain(`Nếu đến ${formatHm(new Date(new Date(early.dueAt).getTime() + 30 * 60000))} bạn vẫn chưa được gọi`);
  expect(render(115, 2).text).toContain("Bạn đã chờ 1 giờ 55 phút,");
  expect(render(60, 2).text).toContain("Bạn đã chờ 1 giờ,");
  expect(render(45, 2).text).toBe("Bạn đã chờ 45 phút, vui lòng báo quầy tiếp đón tại Tầng 2 để được hỗ trợ.");
});
