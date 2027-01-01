import { recallWaitSec } from "./queueUtils";

test("khoá gọi lại 30 giây sau mỗi lần gọi", () => {
  const now = Date.parse("2027-01-01T08:00:30Z");
  expect(recallWaitSec("2027-01-01T08:00:20Z", now)).toBe(20);
  expect(recallWaitSec("2027-01-01T08:00:00Z", now)).toBe(0);
  expect(recallWaitSec(null, now)).toBe(0);
  expect(recallWaitSec("2027-01-01T08:05:00Z", now)).toBe(30);
});
