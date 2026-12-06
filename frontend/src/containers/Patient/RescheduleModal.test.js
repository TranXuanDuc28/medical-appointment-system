import React from "react";
import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";
import moment from "moment";
import { toast } from "react-toastify";
import queueApi from "../../services/queueServices";
import { getScheduleDoctorByDate } from "../../services/doctorServices";
import RescheduleModal, { slotStartMinutes, isSlotPast } from "./RescheduleModal";

jest.mock("react-toastify", () => ({ toast: { success: jest.fn(), error: jest.fn(), warn: jest.fn(), info: jest.fn() } }));
jest.mock("../../services/queueServices", () => ({ __esModule: true, default: { rescheduleBooking: jest.fn() } }));
jest.mock("../../services/doctorServices", () => ({ getScheduleDoctorByDate: jest.fn() }));

const slot = (timeType, label, status = "available", cur = 0, max = 3) => ({ timeType, status, currentNumber: cur, maxNumber: max, timeTypeData: { valueVi: label } });
const DAY = moment().add(10, "days");
const BOOKING = { id: 5, doctorId: 2, doctorName: "Nguyễn A", time: String(DAY.clone().startOf("day").valueOf()), timeCode: "T1", timeType: "08:00 - 09:00", rescheduleCount: 0, maxReschedules: 2 };
const SLOTS = [slot("T1", "08:00 - 09:00"), slot("T2", "09:00 - 10:00"), slot("T3", "10:00 - 11:00", "booked", 3), slot("T4", "11:00 - 12:00", "closed")];

let box;
beforeEach(() => { jest.clearAllMocks(); box = document.createElement("div"); document.body.appendChild(box); getScheduleDoctorByDate.mockResolvedValue({ errCode: 0, data: SLOTS }); });
afterEach(() => { ReactDOM.unmountComponentAtNode(box); box.remove(); });
const mount = (props = {}) => act(async () => { ReactDOM.render(<RescheduleModal booking={BOOKING} onClose={jest.fn()} onDone={jest.fn()} {...props} />, box); });
const slotBtn = (i) => box.querySelectorAll(".rs-slot")[i];

test("slotStartMinutes đọc giờ từ nhãn; isSlotPast chỉ áp dụng cho hôm nay", () => {
  expect(slotStartMinutes(slot("T1", "08:30 - 09:00"))).toBe(510);
  expect(slotStartMinutes({ timeTypeData: {} })).toBeNull();
  const noon = moment("2031-06-10 12:00");
  expect(isSlotPast(slot("T1", "08:00 - 09:00"), "2031-06-10", noon)).toBe(true);
  expect(isSlotPast(slot("T6", "14:00 - 15:00"), "2031-06-10", noon)).toBe(false);
  expect(isSlotPast(slot("T1", "08:00 - 09:00"), "2031-06-11", noon)).toBe(false);
});

test("tải khung giờ của đúng bác sĩ/ngày; chặn lịch hiện tại, kín lịch, đã đóng", async () => {
  await mount();
  expect(getScheduleDoctorByDate).toHaveBeenCalledWith(2, +BOOKING.time);
  expect(box.querySelectorAll(".rs-slot").length).toBe(4);
  expect(slotBtn(0).disabled).toBe(true); // chính lịch hiện tại
  expect(slotBtn(1).disabled).toBe(false);
  expect(slotBtn(2).disabled).toBe(true); // kín
  expect(slotBtn(3).disabled).toBe(true); // đóng
  expect(slotBtn(0).textContent).toContain("Lịch hiện tại");
  expect(slotBtn(2).textContent).toContain("Kín lịch");
  expect(box.querySelector(".rs-ok").disabled).toBe(true); // chưa chọn
});

test("chọn khung giờ rồi xác nhận gửi đúng dữ liệu và báo onDone", async () => {
  queueApi.rescheduleBooking.mockResolvedValue({ ok: true, data: null });
  const onDone = jest.fn();
  await mount({ onDone });
  await act(async () => { Simulate.click(slotBtn(1)); });
  expect(box.querySelector(".rs-ok").disabled).toBe(false);
  await act(async () => { Simulate.click(box.querySelector(".rs-ok")); });
  expect(queueApi.rescheduleBooking).toHaveBeenCalledWith({ bookingId: 5, date: +BOOKING.time, timeType: "T2" });
  expect(onDone).toHaveBeenCalled();
  expect(toast.success).toHaveBeenCalled();
});

test("server từ chối (vd. vừa đầy) => hiện lỗi, không đóng, tải lại khung giờ", async () => {
  queueApi.rescheduleBooking.mockResolvedValue({ ok: false, message: "Khung giờ mới đã hết chỗ, vui lòng chọn giờ khác!" });
  const onDone = jest.fn();
  await mount({ onDone });
  await act(async () => { Simulate.click(slotBtn(1)); });
  await act(async () => { Simulate.click(box.querySelector(".rs-ok")); });
  expect(onDone).not.toHaveBeenCalled();
  expect(toast.error).toHaveBeenCalledWith("Khung giờ mới đã hết chỗ, vui lòng chọn giờ khác!");
  expect(getScheduleDoctorByDate).toHaveBeenCalledTimes(2);
});

test("ngày bác sĩ không có lịch / lỗi tải => thông báo rõ ràng", async () => {
  getScheduleDoctorByDate.mockResolvedValueOnce({ errCode: 0, data: [] });
  await mount();
  expect(box.textContent).toContain("chưa có lịch khám");
  ReactDOM.unmountComponentAtNode(box);
  getScheduleDoctorByDate.mockResolvedValueOnce({ errCode: 1, errMessage: "Lỗi tải" });
  await mount();
  expect(box.textContent).toContain("Lỗi tải");
});
