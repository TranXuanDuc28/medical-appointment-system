import { bookingText, cardTitle, isPending } from "./bookingMessage";

const ticket = { bookingId: 7, doctorName: "BS A", specialty: "Nội", timeLabel: "14:00", email: "a@x.vn", holdMinutes: 15 };

test("đổi nội dung theo trạng thái lịch hẹn", () => {
  expect(bookingText({ ...ticket, state: "pending" }, "vi")).toMatch(/Đã giữ chỗ[\s\S]*15 phút/);
  const done = bookingText({ ...ticket, state: "confirmed" }, "vi");
  expect(done).toMatch(/đã được xác nhận/);
  expect(done).not.toMatch(/15 phút/);
  expect(cardTitle({ state: "cancelled" }, "vi")).toMatch(/hết hạn/);
});

test("chỉ hỏi lại lịch còn đang chờ", () => {
  expect(isPending({ cards: { bookedTicket: ticket } })).toBe(true);
  expect(isPending({ cards: { bookedTicket: { ...ticket, state: "confirmed" } } })).toBe(false);
  expect(isPending({ cards: {} })).toBe(false);
});
