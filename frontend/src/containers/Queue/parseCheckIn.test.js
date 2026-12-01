import { parseCheckIn } from "./queueUtils";

describe("parseCheckIn (nội dung máy quét / nhập tay ở quầy lễ tân)", () => {
  test("QR của hệ thống -> bookingId", () => {
    expect(parseCheckIn("MAS:CHECKIN:123")).toEqual({ bookingId: 123 });
    expect(parseCheckIn("  mas:checkin:7  ")).toEqual({ bookingId: 7 });
  });

  test("chỉ số ngắn -> bookingId", () => {
    expect(parseCheckIn("42")).toEqual({ bookingId: 42 });
    expect(parseCheckIn("1234567")).toEqual({ bookingId: 1234567 });
  });

  test("mã vé 8 ký tự -> code viết HOA (kể cả toàn chữ số hoặc nhập thường)", () => {
    expect(parseCheckIn("A3F09C12")).toEqual({ code: "A3F09C12" });
    expect(parseCheckIn(" a3f09c12 ")).toEqual({ code: "A3F09C12" });
    expect(parseCheckIn("12345678")).toEqual({ code: "12345678" });
  });

  test("không hợp lệ -> null", () => {
    expect(parseCheckIn("")).toBeNull();
    expect(parseCheckIn(null)).toBeNull();
    expect(parseCheckIn("abc")).toBeNull();
    expect(parseCheckIn("MAS:CHECKIN:abc")).toBeNull();
    expect(parseCheckIn("A3F0-9C12")).toBeNull();
    expect(parseCheckIn("x".repeat(17))).toBeNull();
  });
});
