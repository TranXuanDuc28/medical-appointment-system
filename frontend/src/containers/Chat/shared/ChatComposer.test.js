import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import ChatComposer from "./ChatComposer";

jest.mock("emoji-picker-react", () => () => null);

test("ô chat nhiều dòng: giữ xuống dòng, Shift+Enter không gửi, Enter gửi", async () => {
  const onSend = jest.fn().mockResolvedValue(true);
  const node = document.createElement("div");
  await act(async () => {
    ReactDOM.render(<ChatComposer onSend={onSend} t={{}} />, node);
  });
  const box = node.querySelector("textarea");
  await act(async () => { Simulate.change(box, { target: { value: "Đau gối\n2 ngày nay" } }); });

  await act(async () => { Simulate.keyDown(box, { key: "Enter", shiftKey: true }); });
  expect(onSend).not.toHaveBeenCalled();

  await act(async () => { Simulate.keyDown(box, { key: "Enter" }); });
  expect(onSend).toHaveBeenCalledWith("Đau gối\n2 ngày nay", []);
  expect(box.value).toBe("");
  ReactDOM.unmountComponentAtNode(node);
});

test("phiếu triệu chứng: đính kèm sau câu hỏi, không gửi khi chưa viết câu hỏi", async () => {
  const onSend = jest.fn().mockResolvedValue(true);
  const onClear = jest.fn();
  const node = document.createElement("div");
  await act(async () => {
    ReactDOM.render(<ChatComposer onSend={onSend} attachment="Đau gối" onClearAttachment={onClear} t={{ attachmentHeading: "--- Phiếu ---" }} />, node);
  });
  const box = node.querySelector("textarea");
  await act(async () => { Simulate.keyDown(box, { key: "Enter" }); });
  expect(onSend).not.toHaveBeenCalled();

  await act(async () => { Simulate.change(box, { target: { value: "Em cần nhịn ăn không?" } }); });
  await act(async () => { Simulate.keyDown(box, { key: "Enter" }); });
  expect(onSend).toHaveBeenCalledWith("Em cần nhịn ăn không?\n\n--- Phiếu ---\nĐau gối", []);
  expect(onClear).toHaveBeenCalled();
  ReactDOM.unmountComponentAtNode(node);
});
