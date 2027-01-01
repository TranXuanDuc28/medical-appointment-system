import { actionText, actorText, isFlagged, noteText } from "./queueLogText";

test("gọi vượt hàng được nêu rõ và đánh dấu", () => {
  const e = { type: "CALL", outOfOrder: true, actor: { name: "Vũ Văn Hòe", roleId: "R2" } };
  expect(actionText(e, "vi")).toBe("Gọi vượt hàng");
  expect(actorText(e, "vi")).toBe("BS. Vũ Văn Hòe");
  expect(isFlagged(e)).toBe(true);
  expect(isFlagged({ type: "CALL" })).toBe(false);
});

test("chuyển phòng ghi số cũ, số mới, sự đồng ý; hệ thống tự làm thì ghi Hệ thống", () => {
  const e = { type: "TRANSFER", fromDisplayNo: "P202-001", displayNo: "P209-001", patientConsent: true, actor: null };
  expect(noteText(e, "vi")).toBe("P202-001 → P209-001 · bệnh nhân đồng ý");
  expect(actorText(e, "vi")).toBe("Hệ thống");
});
