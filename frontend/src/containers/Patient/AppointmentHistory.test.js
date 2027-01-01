import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import { Provider } from "react-redux";
import { createStore } from "redux";
import { MemoryRouter } from "react-router-dom";
import { toast } from "react-toastify";
import queueApi from "../../services/queueServices";
import { getPatientAppointments } from "../../services/userServices";
import AppointmentHistory, { BLOCKED_TEXT } from "./AppointmentHistory";

jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), error: jest.fn(), warn: jest.fn(), info: jest.fn() } }));
jest.mock("../HomePage/HomeHeader", () => () => null);
jest.mock("../HomePage/HomeFooter", () => () => null);
jest.mock("./RescheduleModal", () => ({ __esModule: true, default: ({ booking, onClose }) => <div className="rs-mock">dời {booking.id}<button className="rs-mock-close" onClick={onClose}>x</button></div> }));
jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { cancelBooking: jest.fn() } }));
jest.mock("../../services/userServices", () => ({ getPatientAppointments: jest.fn() }));

const A = (o) => ({ id: 1, code: "AB12CD34", doctorName: "BS Một", specialty: "Nội", time: String(Date.UTC(2031, 5, 10)), timeType: "08:00 - 09:00", status: "Đã xác nhận", statusCode: "CONFIRMED", doctorId: 2, timeCode: "T1", rescheduleCount: 0, maxReschedules: 2, canCancel: true, cancelBlockedReason: null, canReschedule: true, rescheduleBlockedReason: null, ...o });
const store = createStore(() => ({ patient: { isLoggedInPatient: true, patientInfo: { id: 7 } } }));
let box;
jest.mock("../../components/dialog/dialog", () => ({ showConfirm: jest.fn(), showAlert: jest.fn() }));
const { showConfirm } = require("../../components/dialog/dialog");

beforeEach(() => { jest.clearAllMocks(); box = document.createElement("div"); document.body.appendChild(box); showConfirm.mockResolvedValue(true); });
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });
const mount = async (rows) => {
  getPatientAppointments.mockResolvedValue({ errCode: 0, data: rows });
  await act(async () => { ReactDOM.render(<Provider store={store}><MemoryRouter><AppointmentHistory /></MemoryRouter></Provider>, box); });
};
const btn = (text) => [...box.querySelectorAll("button")].find((b) => b.textContent === text);

test("lịch còn huỷ/dời được => hiện cả hai nút; tiêu đề cột đúng", async () => {
  await mount([A()]);
  expect(btn("Dời lịch")).toBeTruthy();
  expect(btn("Huỷ lịch")).toBeTruthy();
  const heads = [...box.querySelectorAll("th")].map((t) => t.textContent);
  expect(heads).toEqual(expect.arrayContaining(["Ngày khám", "Khung giờ", "Thao tác"]));
});

test("đã check-in => không có nút, hiện lý do; hết lượt dời => chỉ còn nút huỷ kèm lý do", async () => {
  await mount([
    A({ id: 1, canCancel: false, cancelBlockedReason: "CHECKED_IN", canReschedule: false, rescheduleBlockedReason: "CHECKED_IN" }),
    A({ id: 2, canReschedule: false, rescheduleBlockedReason: "LIMIT_REACHED", rescheduleCount: 2 }),
  ]);
  const rows = box.querySelectorAll("tbody tr");
  expect(rows[0].querySelectorAll("button").length).toBe(0);
  expect(rows[0].textContent).toContain(BLOCKED_TEXT.CHECKED_IN);
  expect([...rows[1].querySelectorAll("button")].map((b) => b.textContent)).toEqual(["Huỷ lịch"]);
  expect(rows[1].textContent).toContain(BLOCKED_TEXT.LIMIT_REACHED);
  expect(rows[1].textContent).toContain("Đã dời 2/2 lần");
});

test("huỷ lịch: hỏi xác nhận, gọi API, tải lại danh sách", async () => {
  queueApi.cancelBooking.mockResolvedValue({ ok: true, data: null });
  await mount([A({ id: 5 })]);
  await act(async () => { Simulate.click(btn("Huỷ lịch")); });
  expect(showConfirm).toHaveBeenCalled();
  expect(queueApi.cancelBooking).toHaveBeenCalledWith(5);
  expect(toast.success).toHaveBeenCalled();
  expect(getPatientAppointments).toHaveBeenCalledTimes(2); // lần đầu + sau khi huỷ
});

test("không xác nhận thì không huỷ; server từ chối thì báo lỗi", async () => {
  await mount([A({ id: 5 })]);
  showConfirm.mockResolvedValue(false);
  await act(async () => { Simulate.click(btn("Huỷ lịch")); });
  expect(queueApi.cancelBooking).not.toHaveBeenCalled();
  showConfirm.mockResolvedValue(true);
  queueApi.cancelBooking.mockResolvedValue({ ok: false, message: "Bạn đã check-in và đang trong hàng đợi." });
  await act(async () => { Simulate.click(btn("Huỷ lịch")); });
  expect(toast.error).toHaveBeenCalledWith("Bạn đã check-in và đang trong hàng đợi.");
});

test("bấm Dời lịch mở hộp thoại dời và đóng lại được", async () => {
  await mount([A({ id: 9 })]);
  await act(async () => { Simulate.click(btn("Dời lịch")); });
  expect(box.querySelector(".rs-mock").textContent).toContain("dời 9");
  await act(async () => { Simulate.click(box.querySelector(".rs-mock-close")); });
  expect(box.querySelector(".rs-mock")).toBeNull();
});
