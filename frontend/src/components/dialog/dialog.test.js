import React from "react";
import ReactDOM from "react-dom";
import { act } from "react-dom/test-utils";
import { closeDialog, showAlert, showConfirm, subscribe } from "./dialog";
import { DialogView } from "./DialogHost";

test("hỏi xác nhận trả đúng lựa chọn, nhiều yêu cầu thì hiện lần lượt", async () => {
  let current = null;
  const off = subscribe((d) => {
    current = d;
  });
  const first = showConfirm("Xoá?", { danger: true });
  const second = showAlert("Xong");
  expect(current.message).toBe("Xoá?");
  closeDialog(false);
  expect(await first).toBe(false);
  expect(current.message).toBe("Xong");
  closeDialog(true);
  expect(await second).toBe(true);
  expect(current).toBe(null);
  off();
});

test("hộp thoại hiện nội dung và hai nút tiếng Việt", () => {
  const box = document.createElement("div");
  document.body.appendChild(box);
  act(() => {
    ReactDOM.render(<DialogView dialog={{ kind: "confirm", message: "Huỷ vé?" }} language="vi" />, box);
  });
  expect(box.textContent).toContain("Huỷ vé?");
  expect([...box.querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Quay lại", "Đồng ý"]);
  ReactDOM.unmountComponentAtNode(box);
  box.remove();
});
