// Câu liều dùng gợi ý theo dạng thuốc. Nội dung in trên đơn cho bệnh nhân nên giữ tiếng Việt.
const PRESETS = {
  tablet: [
    "1 viên x 2 lần/ngày (sáng, tối sau ăn)",
    "1 viên x 3 lần/ngày (sau ăn)",
    "1 viên x 1 lần/ngày (buổi sáng)",
    "2 viên x 2 lần/ngày (sau ăn)",
    "1 viên khi đau hoặc sốt ≥ 38.5°C (cách 4-6h)",
    "1 viên/ngày, trước ăn 30 phút",
  ],
  sachet: ["1 gói x 2 lần/ngày (pha nước ấm)", "1 gói x 3 lần/ngày (sau ăn)", "1 gói khi cần (pha nước ấm)"],
  skin: ["Bôi vùng tổn thương 2 lần/ngày", "Bôi vùng đau 2-3 lần/ngày", "Bôi 1 lần/ngày trước khi ngủ"],
  eye: ["Nhỏ mắt mỗi bên 1 giọt x 3 lần/ngày", "Nhỏ mắt mỗi bên 1 giọt x 2 lần/ngày"],
  nose: ["Xịt mỗi bên mũi 1 nhát x 2 lần/ngày", "Rửa mũi 2-3 lần/ngày"],
  inhaler: ["Hít 1 nhát x 2 lần/ngày, súc miệng sau hít", "Xịt 1-2 nhát khi khó thở"],
  nebule: ["Khí dung 1 ống x 2 lần/ngày"],
  syrup: ["Uống theo cân nặng: ... ml x 3 lần/ngày (sau ăn)"],
  ampoule: ["Uống 1 ống x 2 lần/ngày"],
};

const plain = (s) => String(s || "").normalize("NFC").toLowerCase();

/** Dạng thuốc suy từ đơn vị và tên; không chắc (thuốc tiêm...) thì trả null để bác sĩ tự ghi. */
export const dosageForm = ({ unit, name } = {}) => {
  const u = plain(unit);
  const n = plain(name);
  if (n.includes("insulin") || u === "bút") return null;
  if (u === "viên") return n.includes("viên đặt") ? null : "tablet";
  if (u === "gói") return "sachet";
  if (u === "tuýp") return "skin";
  if (u === "bình xịt") return "inhaler";
  if (u === "ống") return n.includes("khí dung") ? "nebule" : "ampoule";
  if (u === "lọ" || u === "chai") {
    if (n.includes("mũi") && !n.includes("mắt")) return "nose";
    if (n.includes("xịt mũi")) return "nose";
    if (n.includes("mắt")) return "eye";
    if (n.includes("hỗn dịch") || n.includes("siro")) return "syrup";
    if (n.includes("sát khuẩn") || n.includes("povidon")) return "skin";
  }
  return null;
};

export const dosagePresets = (med) => PRESETS[dosageForm(med || {})] || [];

/** Dòng nhận gợi ý: dòng bác sĩ đang chọn; chưa chọn thì dòng đầu còn trống. Không có thì -1 (không ghi đè). */
export const dosageTarget = (prescription, activeIndex) => {
  const list = prescription || [];
  if (Number.isInteger(activeIndex) && list[activeIndex]) return activeIndex;
  return list.findIndex((m) => !String(m.dosage || "").trim());
};
