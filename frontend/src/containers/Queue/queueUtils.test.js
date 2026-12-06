import { pad2, formatClock, formatHm, formatElapsed, minutesText, reasonText, errorText, STATUS_LABEL, ETA_BASIS_LABEL } from "./queueUtils";

describe("định dạng thời gian", () => {
  test("pad2 / formatClock", () => {
    expect(pad2(5)).toBe("05");
    expect(pad2(12)).toBe("12");
    expect(formatClock(new Date(2031, 5, 10, 7, 4, 9))).toBe("07:04:09");
  });

  test("formatHm: giờ:phút; rỗng hoặc sai => --:--", () => {
    expect(formatHm(new Date(2031, 5, 10, 14, 5).toISOString())).toBe("14:05");
    expect(formatHm(null)).toBe("--:--");
    expect(formatHm("không phải ngày")).toBe("--:--");
  });

  test("formatElapsed: giây -> mm:ss, không âm", () => {
    expect(formatElapsed(0)).toBe("00:00");
    expect(formatElapsed(65.9)).toBe("01:05");
    expect(formatElapsed(3600)).toBe("60:00");
    expect(formatElapsed(-5)).toBe("00:00");
  });

  test("minutesText làm tròn; thiếu dữ liệu => —", () => {
    expect(minutesText(12.4)).toBe("12 phút");
    expect(minutesText(0)).toBe("0 phút");
    expect(minutesText(null)).toBe("—");
    expect(minutesText(undefined)).toBe("—");
  });
});

describe("thông báo lỗi", () => {
  test("reasonText: có mã => câu tiếng Việt; không có => null", () => {
    expect(reasonText("DOCTOR_BUSY")).toMatch(/Bác sĩ đang có ca/);
    expect(reasonText("MA_LA")).toBeNull();
    expect(reasonText(null)).toBeNull();
  });

  test("errorText ưu tiên thông báo theo mã, rồi thông báo của server, rồi mặc định", () => {
    expect(errorText({ reason: "QUEUE_EMPTY", message: "x" })).toMatch(/Không còn bệnh nhân/);
    expect(errorText({ reason: "LA", message: "Thông báo server" })).toBe("Thông báo server");
    expect(errorText({})).toBe("Có lỗi xảy ra");
    expect(errorText(null)).toBe("Có lỗi xảy ra");
  });
});

describe("nhãn hiển thị", () => {
  test("đủ nhãn cho mọi trạng thái vé và nguồn ETA", () => {
    for (const s of ["WAITING", "CALLED", "IN_PROGRESS", "COMPLETED", "NO_SHOW", "CANCELLED"]) expect(STATUS_LABEL[s]).toBeTruthy();
    for (const b of ["ml", "history", "default"]) expect(ETA_BASIS_LABEL[b]).toBeTruthy();
  });
});
