import { dosageForm, dosagePresets, dosageTarget } from "./dosagePresets";

test("gợi ý theo dạng thuốc, thuốc tiêm thì không gợi ý", () => {
  expect(dosageForm({ unit: "viên", name: "Meloxicam 7.5mg" })).toBe("tablet");
  expect(dosageForm({ unit: "tuýp", name: "Diclofenac gel 1%" })).toBe("skin");
  expect(dosageForm({ unit: "lọ", name: "Timolol 0.5% (nhỏ mắt)" })).toBe("eye");
  expect(dosageForm({ unit: "lọ", name: "Xylometazoline 0.05% (xịt mũi)" })).toBe("nose");
  expect(dosagePresets({ unit: "lọ", name: "Insulin người tác dụng trung gian (NPH) 100 IU/ml" })).toEqual([]);
  expect(dosagePresets({ unit: "viên", name: "Clotrimazole 500mg (viên đặt)" })).toEqual([]);
});

test("điền đúng dòng đang chọn; chưa chọn thì dòng trống; không ghi đè dòng cuối", () => {
  const rx = [{ dosage: "a" }, { dosage: "" }, { dosage: "c" }];
  expect(dosageTarget(rx, 2)).toBe(2);
  expect(dosageTarget(rx, null)).toBe(1);
  expect(dosageTarget([{ dosage: "a" }], null)).toBe(-1);
});
