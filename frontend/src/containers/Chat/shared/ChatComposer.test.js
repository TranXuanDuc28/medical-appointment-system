import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import ChatComposer from "./ChatComposer";

jest.mock("emoji-picker-react", () => () => null);

test("ô chat nhiều dòng: giữ xuống dòng, Shift+Enter không gửi, Enter gửi", async () => {
  const onSend = jest.fn().mockResolvedValue(true);
  const node = document.createElement("div");
  await act(async () => {
    ReactDOM.render(<ChatComposer onSend={onSend} initialDraft={"Đau gối\n2 ngày nay"} t={{}} />, node);
  });
  const box = node.querySelector("textarea");
  expect(box.value).toBe("Đau gối\n2 ngày nay");

  await act(async () => { Simulate.keyDown(box, { key: "Enter", shiftKey: true }); });
  expect(onSend).not.toHaveBeenCalled();

  await act(async () => { Simulate.keyDown(box, { key: "Enter" }); });
  expect(onSend).toHaveBeenCalledWith("Đau gối\n2 ngày nay", []);
  expect(box.value).toBe("");
  ReactDOM.unmountComponentAtNode(node);
});
