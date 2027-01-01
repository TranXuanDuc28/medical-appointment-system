import { parseCccdQr } from "./cccdQr";

test("đọc mã QR CCCD", () => {
  expect(parseCccdQr("048203001234|201234567|Nguyễn Văn An|05032003|Nam|12 Lê Lợi, Đà Nẵng|10052021")).toEqual({
    citizenId: "048203001234", fullName: "Nguyễn Văn An", dateOfBirth: "2003-03-05", gender: "M", address: "12 Lê Lợi, Đà Nẵng",
  });
  expect(parseCccdQr("048303001234||Trần Thị Bé|01012010|Nữ|Huế|").gender).toBe("F");
});

test("mã khác (vé khám, chuỗi thường) thì bỏ qua", () => {
  expect(parseCccdQr("7F004ACB")).toBeNull();
  expect(parseCccdQr("a|b|c|d|e|f")).toBeNull();
});
