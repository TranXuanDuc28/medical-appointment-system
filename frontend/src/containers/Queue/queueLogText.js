// Chữ và cách diễn giải một dòng nhật ký hàng đợi.
const TYPES = {
  CHECK_IN: ["Check-in", "Check-in"], WALK_IN: ["Đăng ký vãng lai", "Walk-in registered"], CALL: ["Gọi số", "Called"],
  START: ["Bắt đầu khám", "Visit started"], FINISH: ["Khám xong", "Visit finished"], NO_SHOW: ["Vắng mặt", "Absent"],
  NO_SHOW_REQUEUE: ["Vắng, xếp lại cuối hàng", "Absent, moved to the end"], POSTPONE: ["Dời lượt", "Postponed"],
  EMERGENCY: ["Nâng khẩn cấp", "Escalated to emergency"], CANCEL: ["Huỷ vé", "Ticket cancelled"], REVIVE: ["Vào lại hàng", "Re-joined"],
  TRANSFER: ["Chuyển phòng / bác sĩ", "Moved to another doctor"],
};
const FLAGGED = ["EMERGENCY", "CANCEL", "TRANSFER", "NO_SHOW", "NO_SHOW_REQUEUE"];
const ROLES = { R1: ["Quản trị", "Admin"], R2: ["BS.", "Dr."], R3: ["Bệnh nhân", "Patient"] };

const pick = (pair, lang) => pair[lang === "en" ? 1 : 0];

export const isFlagged = (e) => e.outOfOrder || FLAGGED.includes(e.type);

export const actionText = (e, lang) => {
  if (e.type === "CALL" && e.outOfOrder) return lang === "en" ? "Called out of order" : "Gọi vượt hàng";
  return TYPES[e.type] ? pick(TYPES[e.type], lang) : e.type;
};

export const actorText = (e, lang) => {
  if (!e.actor) return lang === "en" ? "System" : "Hệ thống";
  const role = ROLES[e.actor.roleId];
  if (e.actor.roleId === "R3") return pick(role, lang);
  return role ? `${pick(role, lang)} ${e.actor.name}` : e.actor.name;
};

export const noteText = (e, lang) => {
  const notes = [];
  if (e.fromDisplayNo) notes.push(`${e.fromDisplayNo} → ${e.displayNo}`);
  if (e.patientConsent) notes.push(lang === "en" ? "patient agreed" : "bệnh nhân đồng ý");
  if (e.reason) notes.push(e.reason);
  return notes.join(" · ");
};
