"use strict";
/**
 * Bộ dữ liệu vận hành thực tế Bệnh viện Quốc tế Life Care (Đà Nẵng) giai đoạn 01/12/2026 – 19/12/2026.
 * Idempotent: chỉ chạy 1 lần khi chưa có lịch hẹn mã `LC2612%` (không tạo trùng).
 * Dùng cho cả môi trường Local lẫn Production VPS khi khởi động container API.
 */
require("dotenv").config({ quiet: true });
const bcrypt = require("bcryptjs");
const db = require("../src/models");

const START_DATE = "2026-12-01";
const END_HIST_DATE = "2026-12-18";
const LIVE_DATE = "2026-12-19";
const SEED = 20261219;

// Deterministic PRNG (reproducible across local & production)
let _s = SEED >>> 0;
const rnd = () => {
  _s = (_s + 0x6d2b79f5) >>> 0;
  let t = _s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];
const between = (lo, hi) => lo + rnd() * (hi - lo);
const gauss = () =>
  Math.sqrt(-2 * Math.log(Math.max(1e-7, 1 - rnd()))) * Math.cos(2 * Math.PI * rnd());
const chance = (p) => rnd() < p;
const pickW = (pairs) => {
  let x = rnd() * pairs.reduce((s, [, w]) => s + w, 0);
  for (const [v, w] of pairs) {
    if ((x -= w) < 0) return v;
  }
  return pairs[0][0];
};

const at = (dateStr, minutes) =>
  new Date(new Date(`${dateStr}T00:00:00+07:00`).getTime() + minutes * 60000);
const dow = (dateStr) => new Date(`${dateStr}T12:00:00+07:00`).getUTCDay();

const LAST = ["Nguyễn", "Trần", "Lê", "Phạm", "Hoàng", "Huỳnh", "Phan", "Vũ", "Võ", "Đặng", "Bùi", "Đỗ", "Hồ", "Ngô", "Dương", "Trương"];
const MID_M = ["Văn", "Minh", "Quốc", "Đức", "Hữu", "Thanh", "Gia", "Anh"];
const MID_F = ["Thị", "Ngọc", "Thu", "Mỹ", "Bích", "Hồng", "Khánh", "Phương"];
const FIRST_M = ["An", "Bình", "Cường", "Dũng", "Hải", "Hùng", "Khoa", "Long", "Nam", "Phúc", "Quân", "Sơn", "Tài", "Việt", "Khang", "Tuấn"];
const FIRST_F = ["Anh", "Chi", "Dung", "Hà", "Hạnh", "Hoa", "Lan", "Linh", "Mai", "Ngân", "Phương", "Thảo", "Trang", "Yến", "Nhi", "Vy"];

const DANANG_ADDRESSES = [
  "124 Nguyễn Văn Linh, Hải Châu, Đà Nẵng",
  "58 Lê Duẩn, Hải Châu, Đà Nẵng",
  "210 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
  "45 Lê Văn Hiến, Ngũ Hành Sơn, Đà Nẵng",
  "89 Điện Biên Phủ, Thanh Khê, Đà Nẵng",
  "312 Tôn Đức Thắng, Liên Chiểu, Đà Nẵng",
  "176 Cách Mạng Tháng 8, Cẩm Lệ, Đà Nẵng",
  "32 Trần Phú, Hải Châu, Đà Nẵng",
  "94 Ngô Quyền, Sơn Trà, Đà Nẵng",
  "118 Hoàng Diệu, Hải Châu, Đà Nẵng",
  "67 Châu Thị Vĩnh Tế, Ngũ Hành Sơn, Đà Nẵng",
  "205 Nguyễn Hữu Thọ, Cẩm Lệ, Đà Nẵng",
  "142 Hàm Nghi, Thanh Khê, Đà Nẵng",
  "81 Mai Đăng Chơn, Ngũ Hành Sơn, Đà Nẵng",
];

const PHONE_PREFIXES = ["0905", "0914", "0935", "0983", "0972", "0386", "0702", "0898"];

// Clinical catalog matched by specialty keywords
const SPECIALTY_CLINICAL = [
  {
    keys: ["tim mach", "cardio"],
    symptoms: ["Đau tức ngực nhẹ khi gắng sức", "Hồi hộp, tim đập nhanh buổi tối", "Tăng huyết áp cần tái khám điều chỉnh thuốc"],
    diagnoses: [
      ["Tăng huyết áp vô căn độ 1", "Huyết áp 148/92 mmHg, nhịp tim đều 78 l/p.", "Giảm muối dưới 5g/ngày, đo huyết áp sáng tối, tái khám sau 2 tuần."],
      ["Rối loạn nhịp xoang nhẹ", "ECG nhịp xoang 96 l/p, không thiếu máu cơ tim cấp.", "Hạn chế cà phê, ngủ đủ giấc, tập đi bộ nhẹ 30 phút/ngày."],
    ],
    drugs: [["Amlodipine 5mg", 2200], ["Bisoprolol 2.5mg", 3200], ["Aspirin 81mg", 1500]],
    emergencyNote: "Bệnh nhân đau thắt ngực trái kèm vã mồ hôi — ưu tiên khám Tim mạch ngay",
  },
  {
    keys: ["nhi", "pediatric"],
    symptoms: ["Bé sốt 38.5°C, ho đờm nhẹ 2 ngày", "Trẻ sổ mũi, quấy khóc, ăn kém", "Bé nổi mẩn đỏ sau sốt 3 ngày"],
    diagnoses: [
      ["Viêm đường hô hấp trên cấp ở trẻ em", "Họng đỏ nhẹ, phổi thông khí đều hai bên, không ran.", "Vệ sinh mũi bằng nước muối sinh lý, uống đủ nước, theo dõi thân nhiệt."],
      ["Rối loạn tiêu hóa trẻ nhỏ", "Bụng mềm, không dấu mất nước nặng.", "Bù điện giải Oresol, chia nhỏ bữa ăn dễ tiêu, tái khám nếu sốt cao."],
    ],
    drugs: [["Hapacol 250mg gói", 2500], ["Oresol cam gói", 3000], ["Men vi sinh Enterogermina", 9500]],
    emergencyNote: "Trẻ sốt cao 39.7°C kèm lừ đừ — ưu tiên khám Nhi khoa khẩn cấp",
  },
  {
    keys: ["tieu hoa", "gan mat", "gastro"],
    symptoms: ["Đau âm ỉ thượng vị, ợ chua sau ăn", "Đầy bụng khó tiêu kéo dài 1 tuần", "Kiểm tra men gan định kỳ"],
    diagnoses: [
      ["Trào ngược dạ dày thực quản (GERD)", "Ấn tức nhẹ vùng thượng vị, bụng mềm.", "Không nằm ngay sau ăn 2 giờ, tránh đồ cay chua cà phê, tái khám sau 14 ngày."],
      ["Viêm dạ dày mạn tính", "Nội soi/lâm sàng ổn định, chưa có dấu hiệu xuất huyết.", "Ăn đúng bữa, tuân thủ phác đồ PPI, hạn chế rượu bia."],
    ],
    drugs: [["Esomeprazole 40mg", 6500], ["Gaviscon gói", 8000], ["Domperidone 10mg", 2000]],
    emergencyNote: "Đau bụng dữ dội vùng thượng vị kèm nôn nhiều — ưu tiên Tiêu hóa",
  },
  {
    keys: ["co xuong", "cot song", "ortho"],
    symptoms: ["Đau mỏi thắt lưng lan xuống mông", "Cứng khớp gối buổi sáng, đi cầu thang đau", "Đau vai gáy kéo dài do ngồi máy tính"],
    diagnoses: [
      ["Thoái hóa cột sống thắt lưng", "Co cứng cơ cạnh sống L4–L5, Lasègue âm tính.", "Chườm ấm, tránh bê vác nặng, tập vật lý trị liệu cột sống."],
      ["Viêm quanh khớp vai", "Hạn chế nhẹ động tác giơ tay quá đầu.", "Tập phục hồi chức năng khớp vai, tái khám đánh giá sau 2 tuần."],
    ],
    drugs: [["Celecoxib 200mg", 5500], ["Myonal 50mg", 4500], ["Vitamin 3B", 1800]],
    emergencyNote: "Chấn thương khớp sưng nề nhiều, không đi lại được — ưu tiên khám ngay",
  },
  {
    keys: ["tai mui hong", "ent"],
    symptoms: ["Đau rát họng, nuốt vướng 3 ngày", "Nghẹt mũi, nhức vùng trán khi thay đổi thời tiết", "Ù tai nhẹ bên phải"],
    diagnoses: [
      ["Viêm xoang cấp", "Niêm mạc mũi phù nề, dịch nhầy khe giữa.", "Rửa mũi nước muối sinh lý 2 lần/ngày, giữ ấm vùng cổ họng."],
      ["Viêm họng cấp", "Thành sau họng xung huyết, amidan không mủ.", "Súc họng nước muối ấm, uống nhiều nước, tránh nước đá."],
    ],
    drugs: [["Cetirizine 10mg", 2000], ["Xịt mũi Natri Clorid 0.9%", 18000], ["Alpha Choay", 3200]],
    emergencyNote: "Khó thở nhẹ kèm phù nề họng — ưu tiên Tai Mũi Họng ngay",
  },
  {
    keys: ["mat", "khuc xa", "ophthalm"],
    symptoms: ["Mờ mắt nhìn xa, mỏi mắt khi làm việc máy tính", "Cộm rát mắt, đỏ mắt nhẹ 2 ngày", "Đo khúc xạ kiểm tra độ cận"],
    diagnoses: [
      ["Hội chứng khô mắt do thiết bị điện tử", "Giác mạc trong, phim nước mắt giảm nhẹ.", "Áp dụng quy tắc 20-20-20, nhỏ nước mắt nhân tạo đều đặn."],
      ["Cận thị tiến triển nhẹ", "Thị lực hai mắt cải thiện hoàn toàn với kính chỉnh.", "Đeo kính đúng độ, khám mắt định kỳ mỗi 6 tháng."],
    ],
    drugs: [["Nước mắt nhân tạo Systane", 85000], ["TobraDex nhỏ mắt", 45000]],
    emergencyNote: "Đau nhức mắt đột ngột kèm nhìn mờ — ưu tiên Mắt khẩn cấp",
  },
  {
    keys: ["than kinh", "dot quy", "neuro"],
    symptoms: ["Đau nửa đầu kèm sợ ánh sáng", "Mất ngủ kéo dài, hay hoa mắt chóng mặt", "Tê bì nhẹ đầu ngón tay"],
    diagnoses: [
      ["Đau đầu vận mạch (Migraine)", "Khám thần kinh khu trú bình thường, không dấu màng não.", "Ngủ đúng giờ, tránh stress, ghi nhật ký cơn đau đầu."],
      ["Rối loạn tiền đình ngoại biên", "Nghiệm pháp Romberg hơi chao đảo, huyết áp ổn định.", "Thay đổi tư thế chậm rãi, nghỉ ngơi nơi yên tĩnh, tái khám sau 10 ngày."],
    ],
    drugs: [["Betaserc 16mg", 7500], ["Magne B6", 3500], ["Paracetamol 500mg", 1500]],
    emergencyNote: "Chóng mặt dữ dội kèm tê yếu tay — ưu tiên sàng lọc Thần kinh ngay",
  },
  {
    keys: ["ho hap", "phoi", "pulmo"],
    symptoms: ["Ho kéo dài hơn 1 tuần, tức ngực nhẹ", "Khò khè về đêm, khó thở nhẹ khi trở lạnh", "Khám kiểm tra sau viêm phế quản"],
    diagnoses: [
      ["Viêm phế quản cấp", "Phổi có ít ran ngáy rải rác, SpO2 98%.", "Giữ ấm ngực cổ, uống nhiều nước ấm, tránh khói thuốc."],
      ["Hen phế quản kiểm soát một phần", "Thở êm lúc nghỉ, cần duy trì thuốc dự phòng.", "Mang theo thuốc cắt cơn, tránh phấn hoa/bụi mịn, tái khám sau 3 tuần."],
    ],
    drugs: [["Acetylcysteine 200mg", 2800], ["Montelukast 10mg", 6200], ["Vitamin C 500mg", 1800]],
    emergencyNote: "Khó thở tăng, thở khò khè rõ — ưu tiên Hô hấp khẩn cấp",
  },
  {
    keys: ["san", "phu khoa", "obgyn"],
    symptoms: ["Khám thai định kỳ theo hẹn", "Tầm soát sức khỏe phụ khoa định kỳ", "Rối loạn chu kỳ kinh nguyệt 2 tháng gần đây"],
    diagnoses: [
      ["Khám thai định kỳ — thai phát triển bình thường", "Tim thai đều, chỉ số mẹ và bé ổn định.", "Bổ sung sắt, axit folic và canxi theo hướng dẫn, tái khám sau 4 tuần."],
      ["Tầm soát phụ khoa định kỳ ổn định", "Lâm sàng bình thường, không dấu viêm cấp.", "Duy trì vệ sinh đúng cách, kiểm tra định kỳ mỗi 6–12 tháng."],
    ],
    drugs: [["Sắt hữu cơ Ferrovit", 4500], ["Canxi D3", 3800]],
    emergencyNote: "Thai phụ đau bụng dưới — ưu tiên khám Sản Phụ khoa ngay",
  },
  {
    keys: ["noi tong quat", "general"],
    symptoms: ["Khám sức khỏe tổng quát định kỳ", "Sốt nhẹ, mệt mỏi đau nhức toàn thân 2 ngày", "Kiểm tra chỉ số đường huyết và mỡ máu"],
    diagnoses: [
      ["Cảm cúm / Nhiễm siêu vi đường hô hấp", "Sinh hiệu ổn định, họng đỏ nhẹ, phổi trong.", "Nghỉ ngơi, bổ sung nước và vitamin, tái khám nếu sốt kéo dài quá 3 ngày."],
      ["Khám sức khỏe tổng quát — chỉ số cơ bản ổn định", "BMI bình thường, huyết áp 120/78 mmHg.", "Duy trì chế độ ăn cân bằng và vận động 150 phút/tuần."],
    ],
    drugs: [["Paracetamol 500mg", 1500], ["Vitamin C 1000mg", 2500], ["Oresol gói", 3000]],
    emergencyNote: "Sốt cao 39.5°C kèm rét run — ưu tiên Nội tổng quát ngay",
  },
];

const FEEDBACK_COMMENTS_HIGH = [
  "Bác sĩ tư vấn cực kỳ tận tâm và giải thích dễ hiểu. Đặt lịch QR check-in mất chưa đầy 1 phút!",
  "Bệnh viện Life Care sạch sẽ, hiện đại. Màn hình TV báo số gọi và thời gian chờ rất sát thực tế.",
  "Quy trình khám nhanh gọn, không phải chen lấn bốc số như trước. Rất hài lòng!",
  "Bác sĩ khám kỹ, nhẹ nhàng, có kê đơn điện tử gửi thẳng về tài khoản rất tiện xem lại.",
  "Nhân viên lễ tân và thu ngân hỗ trợ nhiệt tình, thanh toán VietQR nhanh chóng.",
  "Đưa mẹ mình 70 tuổi đi khám được hệ thống tự động xếp ưu tiên, gia đình rất cảm kích.",
  "Theo dõi số thứ tự trên điện thoại rồi mới ra sảnh nên đỡ mệt hẳn, trải nghiệm 5 sao.",
  "Bác sĩ giải đáp cặn kẽ từng chỉ số xét nghiệm, dặn dò chế độ ăn uống rất rõ ràng.",
];

const FEEDBACK_COMMENTS_MID = [
  "Bác sĩ khám rất tốt, tuy nhiên sáng đầu tuần khoa hơi đông nên chờ khoảng 25 phút.",
  "Dịch vụ ổn, bác sĩ thân thiện; mong bệnh viện mở thêm khung giờ sớm hơn vào thứ 7.",
  "Khám kỹ và chuyên nghiệp, khâu thu ngân giờ cao điểm hơi đông một chút nhưng vẫn nhanh.",
];

const CHAT_FEEDBACK_SAMPLES = [
  [1, "Tôi bị đau đầu kéo dài 3 ngày, khó ngủ nên khám khoa nào?", "Dựa trên mô hình sàng lọc NLP, bạn nên khám chuyên khoa Thần kinh & Đột quỵ (BS Trần Thị Thu Hà).", "gemini-2.5-flash"],
  [1, "Phòng khám Nội tổng quát hôm nay có đông không?", "Phòng P101 Nội tổng quát hiện thông thoáng, thời gian chờ dự kiến khoảng 10 phút.", "gemini-2.5-flash"],
  [1, "Đặt giúp tôi BS Lê Minh Khoa sáng mai lúc 9h", "Đã hiển thị thẻ xác nhận đặt lịch nhanh với BS Lê Minh Khoa khung 09:00–10:00 ngày mai.", "gemini-2.5-flash"],
  [1, "Giá gói khám sức khỏe tổng quát tại Life Care bao nhiêu?", "Bệnh viện Quốc tế Life Care Đà Nẵng hiện có 6 gói khám tổng quát từ 1.200.000 đ đến 6.500.000 đ.", "gemini-2.5-flash"],
  [1, "Bé nhà mình 4 tuổi sốt 38.5 độ và ho nhẹ", "Bạn nên đưa bé khám Nhi khoa (BS Võ Quốc Bảo - P103). Trẻ dưới 6 tuổi được tự động ưu tiên hàng đợi.", "gemini-2.5-flash"],
  [1, "Phân tích giúp tôi ảnh phiếu xét nghiệm máu này", "Chỉ số cholesterol toàn phần hơi cao nhẹ (5.8 mmol/L); bạn nên khám Nội tổng quát hoặc Tim mạch để bác sĩ tư vấn trực tiếp.", "gemini-2.5-flash"],
  [-1, "Tôi muốn hỏi thuốc đặc trị đau dạ dày nào tốt nhất?", "Trợ lý AI không kê đơn thuốc cụ thể, bạn vui lòng đặt lịch khám Tiêu hóa & Gan mật.", "gemini-2.5-flash"],
  [1, "Bệnh viện Life Care làm việc đến mấy giờ?", "Bệnh viện làm việc Sáng 08:00–12:00 (T1–T4) và Chiều 13:00–17:00 (T5–T8) tại Hòa Hải, Ngũ Hành Sơn, Đà Nẵng.", "gemini-2.5-flash"],
  [1, "Tôi bị đau thắt ngực dữ dội lan tay trái", "CẢNH BÁO KHẨN CẤP: Vui lòng gọi 115 hoặc đến cấp cứu ngay lập tức, hotline Life Care 1900-2805.", "safety-rule"],
  [1, "Cần nhịn ăn trước khi khám tổng quát không?", "Bạn nên nhịn ăn 8–10 tiếng (chỉ uống nước lọc) trước khi lấy máu xét nghiệm đường huyết và mỡ máu.", "gemini-2.5-flash"],
  [1, "Tôi hay bị ợ chua, đau thượng vị sau ăn", "Triệu chứng gợi ý chuyên khoa Tiêu hóa & Gan mật (P201 - BS Hà Văn Quyết).", "gemini-2.5-flash"],
  [1, "Xem lịch khám của BS Phạm Thu Hà ngày mai", "BS Phạm Thu Hà (Tim mạch - P102) còn trống khung 08:00–09:00, 09:00–10:00 và 14:00–15:00 ngày mai.", "gemini-2.5-flash"],
  [-1, "Thời gian chờ phòng Mắt hiện tại bao lâu?", "Hệ thống đang cập nhật hàng đợi, bạn vui lòng kiểm tra lại sau ít phút.", "offline-clinical-fallback"],
  [1, "Có thanh toán bằng chuyển khoản QR không?", "Có! Bệnh viện hỗ trợ thanh toán tiền mặt và VietQR PayOS xác nhận tự động trong 5 giây.", "gemini-2.5-flash"],
  [1, "Mẹ mình 72 tuổi đi khám khớp có được ưu tiên không?", "Có, người cao tuổi từ 65 tuổi trở lên được hệ thống tự động xếp diện Ưu tiên khi đăng ký khám.", "gemini-2.5-flash"],
  [1, "Gửi tóm tắt triệu chứng cho bác sĩ trước khi khám được không?", "Được! Khi bấm đặt lịch nhanh hoặc chuyển gặp bác sĩ, AI sẽ tự động đính kèm phiếu tóm tắt SOAP.", "gemini-2.5-flash"],
];

const normalize = (s = "") =>
  String(s || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d");

const clinicalForSpecialty = (specName) => {
  const norm = normalize(specName);
  return (
    SPECIALTY_CLINICAL.find((c) => c.keys.some((k) => norm.includes(k))) ||
    SPECIALTY_CLINICAL[SPECIALTY_CLINICAL.length - 1]
  );
};

const countOf = async (sql, rep = {}) =>
  Number(
    Object.values(
      (await db.sequelize.query(sql, { replacements: rep, type: db.Sequelize.QueryTypes.SELECT }))[0]
    )[0]
  );
const rowsOf = (sql, rep, t) =>
  db.sequelize.query(sql, { replacements: rep, type: db.Sequelize.QueryTypes.SELECT, transaction: t });
const run = (sql, rep, t) => db.sequelize.query(sql, { replacements: rep, transaction: t });
const insert = async (sql, rep, t) => {
  const [id] = await db.sequelize.query(sql, { replacements: rep, transaction: t });
  return Number(id);
};

function buildDateRange(startStr, endStr) {
  const out = [];
  const cur = new Date(`${startStr}T12:00:00+07:00`);
  const end = new Date(`${endStr}T12:00:00+07:00`);
  while (cur <= end) {
    const ds = cur.toISOString().slice(0, 10);
    if (dow(ds) !== 0) out.push(ds); // nghỉ Chủ nhật
    cur.setUTCDate(cur.getUTCDate() + 1);
  }
  return out;
}

const main = async () => {
  console.log(`[seed-dec] CSDL: ${process.env.DB_DATABASE_NAME} @ ${process.env.DB_HOST}:${process.env.DB_PORT}`);
  const already = await countOf("SELECT COUNT(*) FROM appointments WHERE code LIKE 'LC2612%'");
  if (already > 0) {
    console.log(`[seed-dec] Đã có bộ dữ liệu tháng 12 (${already} lịch hẹn LC2612%). Bỏ qua để không tạo trùng.`);
    return;
  }

  const timeSlots = await rowsOf("SELECT code, start_time AS s, end_time AS e, shift FROM time_slots ORDER BY code");
  if (!timeSlots.length) {
    console.log("[seed-dec] Chưa có time_slots, bỏ qua.");
    return;
  }
  const slotMin = timeSlots.map((x) => ({
    code: x.code,
    shift: x.shift,
    s: Number(x.s.slice(0, 2)) * 60 + Number(x.s.slice(3, 5)),
    e: Number(x.e.slice(0, 2)) * 60 + Number(x.e.slice(3, 5)),
  }));

  const doctors = await rowsOf(`
    SELECT d.doctor_id AS id, d.specialty_id AS sp,
      COALESCE(st.name, 'Nội tổng quát') AS spName,
      COALESCE(c.numeric_value, 300000) AS fee,
      (SELECT r.id FROM rooms r WHERE r.is_active = 1 ORDER BY (r.specialty_id = d.specialty_id) DESC, r.id LIMIT 1) AS room
    FROM doctor_profiles d
    LEFT JOIN specialty_translations st ON st.specialty_id = d.specialty_id AND st.lang = 'vi'
    LEFT JOIN reference_codes c ON c.code = d.price_code
  `);
  const rooms = new Map((await rowsOf("SELECT id, code FROM rooms")).map((r) => [Number(r.id), r.code]));
  const usable = doctors.filter((d) => d.room);
  if (!usable.length) {
    console.log("[seed-dec] Chưa có bác sĩ/phòng khám hoạt động, bỏ qua.");
    return;
  }

  const priorityCodes = {
    PRIORITY: await rowsOf("SELECT code, auto_by_age AS a FROM priority_reasons WHERE kind = 'PRIORITY'"),
    EMERGENCY: await rowsOf("SELECT code FROM priority_reasons WHERE kind = 'EMERGENCY'"),
  };
  const staff = Object.fromEntries(
    (
      await rowsOf(
        "SELECT id, email FROM users WHERE email IN ('letan@demo.local','yta@demo.local','thungan@demo.local')"
      )
    ).map((u) => [u.email.split("@")[0], Number(u.id)])
  );
  const demoSelf = await rowsOf(`
    SELECT a.user_id AS uid, a.patient_id AS pid, u.email
    FROM account_patients a JOIN users u ON u.id = a.user_id
    WHERE a.relationship = 'SELF' AND u.email IN ('benhnhan1@demo.local','benhnhan2@demo.local')
  `);

  const histDates = buildDateRange(START_DATE, END_HIST_DATE);

  // 45 bệnh nhân Việt Nam tại Đà Nẵng phân bố đa dạng độ tuổi
  const patients = [];
  for (let i = 0; i < 45; i++) {
    const g = chance(0.5) ? "M" : "F";
    const band = i < 7 ? "child" : i < 18 ? "old" : "adult";
    const age = band === "child" ? Math.round(between(2, 6)) : band === "old" ? Math.round(between(65, 81)) : Math.round(between(22, 58));
    const birthYear = 2026 - age;
    const birthMonth = String(1 + Math.floor(rnd() * 12)).padStart(2, "0");
    const birthDay = String(1 + Math.floor(rnd() * 28)).padStart(2, "0");
    patients.push({
      name: `${pick(LAST)} ${pick(g === "M" ? MID_M : MID_F)} ${pick(g === "M" ? FIRST_M : FIRST_F)}`,
      dob: `${birthYear}-${birthMonth}-${birthDay}`,
      gender: g,
      age,
      phone: `${pick(PHONE_PREFIXES)}${String(Math.floor(100000 + rnd() * 899999))}`,
      address: pick(DANANG_ADDRESSES),
    });
  }

  const pwdHash = bcrypt.hashSync("LifeCare@2026!", 8);
  let apptNo = 0;
  let totalVisits = 0;
  let totalFeedbacks = 0;

  await db.sequelize.transaction(async (t) => {
    // 1. Tạo 20 tài khoản bệnh nhân thực tế
    const userIds = [];
    for (let i = 1; i <= 20; i++) {
      const p = patients[i - 1];
      const parts = p.name.split(" ");
      const firstName = parts[parts.length - 1];
      const lastName = parts.slice(0, -1).join(" ");
      const email = `bn.danang${String(i).padStart(2, "0")}@lifecare.vn`;
      const existing = await rowsOf("SELECT id FROM users WHERE email = ?", [email], t);
      if (existing.length) {
        userIds.push(Number(existing[0].id));
      } else {
        const u = await db.User.create(
          {
            email,
            password: pwdHash,
            firstName,
            lastName,
            roleId: "R3",
            isActive: true,
            tokenVersion: 0,
            phoneNumber: p.phone,
            address: p.address,
          },
          { transaction: t }
        );
        userIds.push(Number(u.id));
      }
    }

    for (let i = 0; i < patients.length; i++) {
      const p = patients[i];
      const row = await db.Patient.create(
        {
          fullName: p.name,
          dateOfBirth: p.dob,
          gender: p.gender,
          phoneNumber: p.phone,
          address: p.address,
        },
        { transaction: t }
      );
      p.id = Number(row.id);
      p.userId = userIds[i % userIds.length];
      await run(
        "INSERT IGNORE INTO account_patients (user_id, patient_id, relationship) VALUES (?, ?, ?)",
        [p.userId, p.id, i < userIds.length ? "SELF" : "OTHER"],
        t
      );
    }

    // 2. Sinh lịch sử 01/12/2026 -> 18/12/2026
    const usedBooking = new Set();
    const groups = new Map();
    const plans = [];

    for (const date of histDates) {
      const isSat = dow(date) === 6;
      const isMonday = dow(date) === 1;
      for (const d of usable) {
        const clin = clinicalForSpecialty(d.spName);
        const durMean = 10 + (Number(d.id) % 4) * 3;
        for (const shift of ["MORNING", "AFTERNOON"]) {
          if (isSat && shift === "AFTERNOON") continue;
          const n = shift === "MORNING" ? (isMonday ? 2 : 1) + (chance(0.45) ? 1 : 0) : (chance(0.65) ? 1 : 0);
          if (n <= 0) continue;
          const [lo, hi] = shift === "MORNING" ? [480, 690] : [780, 990];
          const arrivals = Array.from({ length: n }, () => Math.round(between(lo, hi))).sort((a, b) => a - b);
          let freeAt = 0;
          for (const arr of arrivals) {
            const isAppt = chance(0.64);
            const fate = pickW([["COMPLETED", 88], ["NO_SHOW", 7], ["CANCELLED", 5]]);
            const useDemo = isAppt && demoSelf.length > 0 && chance(0.05);
            const pat = useDemo ? { ...pick(demoSelf), fixed: true } : pick(patients);
            let priority = "NORMAL";
            let reason = null;
            if (!useDemo) {
              if (chance(0.02)) {
                priority = "EMERGENCY";
                reason = priorityCodes.EMERGENCY[0] && priorityCodes.EMERGENCY[0].code;
              } else if (pat.age >= 65 || pat.age <= 6 || chance(0.07)) {
                priority = "PRIORITY";
                const byAge = pat.age >= 65 ? "ELDERLY" : pat.age <= 6 ? "CHILD" : null;
                const manualList = priorityCodes.PRIORITY.filter((x) => !Number(x.a));
                reason = byAge || (manualList[0] && manualList[0].code) || null;
              }
            }
            const plan = { date, shift, doc: d, clin, pat, isAppt, fate, priority, reason, arrive: arr };
            if (isAppt) {
              const sched = arr + Math.round(between(5, 20));
              const s =
                slotMin.find((x) => sched >= x.s && sched < x.e) ||
                slotMin.filter((x) => x.shift === shift)[0];
              plan.slot = s.code;
              plan.checkIn = Math.max(lo - 15, s.s - Math.round(between(0, 18)));
            } else {
              plan.checkIn = arr;
            }
            if (fate === "CANCELLED" && isAppt) {
              plan.noVisit = true;
              plans.push(plan);
              continue;
            }
            if (fate === "COMPLETED") {
              const dur = Math.max(6, Math.round(durMean * Math.exp(0.28 * gauss())));
              const start = Math.max(plan.checkIn + 3, freeAt + 2);
              plan.called = Math.max(plan.checkIn + 1, start - 2);
              plan.start = start;
              plan.finish = start + dur;
              plan.callCount = chance(0.1) ? 2 : 1;
              freeAt = plan.finish;
            } else if (fate === "NO_SHOW") {
              plan.called = Math.max(plan.checkIn + 10, freeAt);
              plan.callCount = 2;
            } else {
              plan.called = null;
              plan.callCount = 0;
            }
            plans.push(plan);
          }
        }
      }
    }

    // Đánh số thứ tự theo (phòng, ngày, ca)
    for (const p of plans.filter((x) => !x.noVisit)) {
      const key = `${p.doc.room}|${p.date}|${p.shift}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(p);
    }
    for (const [key, list] of groups) {
      list.sort((a, b) => a.checkIn - b.checkIn);
      let seq = 0;
      for (const p of list) {
        seq += 1;
        p.seq = seq;
        p.display = `${rooms.get(Number(p.doc.room))}-${String(seq).padStart(3, "0")}`;
      }
      groups.set(key, { list, last: seq });
    }

    for (const p of plans) {
      const pid = p.pat.fixed ? Number(p.pat.pid) : p.pat.id;
      let booker = p.pat.fixed ? Number(p.pat.uid) : p.pat.userId;
      const roomId = Number(p.doc.room);
      let apptId = null;

      if (p.isAppt) {
        const holds = p.fate !== "CANCELLED";
        let bk = booker;
        if (holds) {
          for (let tries = 0; usedBooking.has(`${bk}|${p.date}|${p.slot}`) && tries < 30; tries++) {
            bk = pick(userIds);
          }
          usedBooking.add(`${bk}|${p.date}|${p.slot}`);
        }
        await run(
          "INSERT IGNORE INTO appointment_slots (doctor_id, work_date, time_code, capacity, room_id) VALUES (?, ?, ?, 10, ?)",
          [p.doc.id, p.date, p.slot, roomId],
          t
        );
        const status = p.fate === "COMPLETED" ? "FULFILLED" : p.fate === "NO_SHOW" ? "NO_SHOW" : "CANCELLED";
        apptNo += 1;
        const code = `LC2612${String(apptNo).padStart(5, "0")}`;
        const created = at(p.date, Math.max(0, p.checkIn - 1440 * Math.round(between(1, 4))));
        apptId = await insert(
          `INSERT INTO appointments (code, doctor_id, work_date, time_code, booked_by_user_id, patient_id, status, source, symptoms, confirmed_at, cancelled_at, cancel_reason, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, 'ONLINE', ?, ?, ?, ?, ?, ?)`,
          [
            code,
            p.doc.id,
            p.date,
            p.slot,
            bk,
            pid,
            status,
            pick(p.clin.symptoms),
            created,
            status === "CANCELLED" ? at(p.date, 420) : null,
            status === "CANCELLED" ? "Bệnh nhân bận việc đột xuất" : null,
            created,
            at(p.date, p.finish || p.checkIn),
          ],
          t
        );
        if (!p.pat.fixed) booker = bk;
      }
      if (p.noVisit) continue;

      const checkIn = at(p.date, p.checkIn);
      const triaged = p.priority === "EMERGENCY";
      const visitId = await insert(
        `INSERT INTO visits (appointment_id, room_id, doctor_id, patient_id, visit_date, shift, seq, display_no, source, priority, priority_reason_code,
           triaged_by, triaged_at, triage_note, status, check_in_at, checked_in_by, called_at, call_count, started_at, finished_at, postponed_count, sort_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?)`,
        [
          apptId,
          roomId,
          p.doc.id,
          pid,
          p.date,
          p.shift,
          p.seq,
          p.display,
          p.isAppt ? "APPOINTMENT" : "WALK_IN",
          p.priority,
          p.reason,
          triaged ? staff.yta || null : null,
          triaged ? checkIn : null,
          triaged ? p.clin.emergencyNote : null,
          p.fate,
          checkIn,
          staff.letan || null,
          p.called != null ? at(p.date, p.called) : null,
          p.callCount,
          p.start != null ? at(p.date, p.start) : null,
          p.finish != null ? at(p.date, p.finish) : null,
          checkIn,
          checkIn,
          at(p.date, p.finish || p.called || p.checkIn),
        ],
        t
      );
      totalVisits += 1;

      const ev = async (type, minute, actor, payload) =>
        run(
          "INSERT INTO queue_events (visit_id, event_type, actor_user_id, payload, created_at) VALUES (?, ?, ?, ?, ?)",
          [visitId, type, actor, payload ? JSON.stringify(payload) : null, at(p.date, minute)],
          t
        );
      await ev(p.isAppt ? "CHECK_IN" : "WALK_IN", p.checkIn, staff.letan || null, { displayNo: p.display });
      for (let c = 0; c < p.callCount; c++) {
        const cm = p.called != null ? p.called - (p.callCount - 1 - c) * 2 : p.checkIn;
        await run(
          "INSERT INTO visit_calls (visit_id, called_at, called_by, channel) VALUES (?, ?, ?, 'DOCTOR')",
          [visitId, at(p.date, cm), p.doc.id],
          t
        );
        await ev("CALL", cm, p.doc.id, { n: c + 1 });
      }
      if (p.fate === "NO_SHOW") {
        await ev("NO_SHOW", p.called + 5, p.doc.id, { final: true });
        continue;
      }
      if (p.fate === "CANCELLED") {
        await ev("CANCEL", p.checkIn + 15, staff.letan || null, {});
        continue;
      }
      await ev("START", p.start, p.doc.id, {});
      await ev("FINISH", p.finish, p.doc.id, {});

      // Bệnh án + đơn thuốc khớp đúng chuyên khoa
      const [diag, exam, advice] = pick(p.clin.diagnoses);
      const finishAt = at(p.date, p.finish);
      const encId = await insert(
        "INSERT INTO encounters (visit_id, doctor_id, diagnosis, clinical_exam, conclusion, advice, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [visitId, p.doc.id, diag, exam, diag, advice, finishAt, finishAt],
        t
      );
      const meds = chance(0.75) ? p.clin.drugs.slice(0, 1 + Math.floor(rnd() * p.clin.drugs.length)) : [];
      const lines = meds.map(([name, price]) => ({ name, price, qty: 10 + Math.floor(rnd() * 14) }));
      for (let idx = 0; idx < lines.length; idx++) {
        const l = lines[idx];
        await run(
          "INSERT INTO prescription_items (encounter_id, name, quantity, unit_price, dosage, sort_order) VALUES (?, ?, ?, ?, ?, ?)",
          [encId, l.name, l.qty, l.price, idx === 0 ? "Ngày 2 lần, sau ăn sáng & tối" : "Ngày 1 lần, sau ăn sáng", idx],
          t
        );
      }

      // Hoá đơn + thanh toán
      const examFee = Number(p.doc.fee);
      const total = examFee + lines.reduce((s, l) => s + l.price * l.qty, 0);
      const isRecent = p.date >= "2026-12-17";
      const paid = chance(isRecent ? 0.8 : 0.96);
      const invId = await insert(
        "INSERT INTO invoices (visit_id, status, total, issued_at, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)",
        [visitId, paid ? "PAID" : "UNPAID", total, finishAt, finishAt, finishAt],
        t
      );
      await run(
        "INSERT INTO invoice_items (invoice_id, kind, description, quantity, unit_price) VALUES (?, 'EXAM', 'Phí khám chuyên khoa', 1, ?)",
        [invId, examFee],
        t
      );
      for (const l of lines) {
        await run(
          "INSERT INTO invoice_items (invoice_id, kind, description, quantity, unit_price) VALUES (?, 'MEDICINE', ?, ?, ?)",
          [invId, l.name, l.qty, l.price],
          t
        );
      }
      if (paid) {
        const paidAt = at(p.date, p.finish + Math.round(between(4, 18)));
        const method = pickW([["CASH", 52], ["TRANSFER_QR", 30], ["TRANSFER", 12], ["CARD", 6]]);
        await run(
          "INSERT INTO payments (invoice_id, method, amount, paid_at, cashier_name, cashier_id, gateway_ref, note) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [
            invId,
            method,
            total,
            paidAt,
            "Thu ngân Life Care",
            staff.thungan || null,
            method === "CASH" ? null : `LCQR-${visitId}`,
            method === "CASH" ? "Thanh toán tiền mặt tại quầy" : "Thanh toán chuyển khoản VietQR",
          ],
          t
        );
      }

      // Đánh giá sau khám (~35% ca hoàn thành có lịch hẹn)
      if (p.isAppt && chance(0.35)) {
        const waited = p.start - p.checkIn;
        const highRating = waited <= 22;
        const rating = highRating ? (chance(0.72) ? 5 : 4) : (chance(0.5) ? 4 : 3);
        const waitRating = waited <= 15 ? 5 : waited <= 28 ? 4 : 3;
        const docRating = chance(0.8) ? 5 : 4;
        const comment = highRating ? pick(FEEDBACK_COMMENTS_HIGH) : pick(FEEDBACK_COMMENTS_MID);
        await run(
          "INSERT IGNORE INTO visit_feedback (visit_id, user_id, doctor_id, rating, wait_rating, doctor_rating, comment, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)",
          [visitId, booker, p.doc.id, rating, waitRating, docRating, comment, at(p.date, p.finish + 45), at(p.date, p.finish + 45)],
          t
        );
        totalFeedbacks += 1;
      }
    }

    for (const [key, g] of groups) {
      const [room, date, shift] = key.split("|");
      await run(
        "INSERT INTO queue_counters (room_id, visit_date, shift, last_seq) VALUES (?, ?, ?, ?) ON DUPLICATE KEY UPDATE last_seq = GREATEST(last_seq, VALUES(last_seq))",
        [room, date, shift, g.last],
        t
      );
    }

    // 3. Kịch bản sống động cho ngày 19/12/2026 (Lễ tân, Triage, Bác sĩ, TV, Thu ngân vãng lai)
    const liveDoctors = usable.slice(0, Math.min(6, usable.length));
    for (let i = 0; i < liveDoctors.length; i++) {
      const d = liveDoctors[i];
      const clin = clinicalForSpecialty(d.spName);
      const roomId = Number(d.room);
      const slotCode = i % 2 === 0 ? "T2" : "T3";
      await run(
        "INSERT IGNORE INTO appointment_slots (doctor_id, work_date, time_code, capacity, room_id) VALUES (?, ?, ?, 10, ?)",
        [d.id, LIVE_DATE, slotCode, roomId],
        t
      );
      const pat = patients[(30 + i) % patients.length];
      apptNo += 1;
      await run(
        `INSERT IGNORE INTO appointments (code, doctor_id, work_date, time_code, booked_by_user_id, patient_id, status, source, symptoms, confirmed_at, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 'CONFIRMED', 'ONLINE', ?, ?, ?, ?)`,
        [
          `LC2612${String(apptNo).padStart(5, "0")}`,
          d.id,
          LIVE_DATE,
          slotCode,
          userIds[(10 + i) % userIds.length],
          pat.id,
          pick(clin.symptoms),
          at(END_HIST_DATE, 900),
          at(END_HIST_DATE, 880),
          at(END_HIST_DATE, 900),
        ],
        t
      );
    }

    // Thêm vài ca vãng lai khám xong chưa thu tiền ngày 19/12 cho /system/walk-in-billing
    for (let i = 0; i < Math.min(3, usable.length); i++) {
      const d = usable[i];
      const clin = clinicalForSpecialty(d.spName);
      const roomId = Number(d.room);
      const pat = patients[(38 + i) % patients.length];
      const maxRow = await rowsOf(
        "SELECT COALESCE(MAX(seq), 0) AS m FROM visits WHERE room_id = ? AND visit_date = ? AND shift = 'MORNING'",
        [roomId, LIVE_DATE],
        t
      );
      const seq = Number(maxRow[0].m) + 1;
      const display = `${rooms.get(roomId)}-${String(seq).padStart(3, "0")}`;
      const checkIn = at(LIVE_DATE, 490 + i * 10);
      const start = at(LIVE_DATE, 500 + i * 10);
      const finish = at(LIVE_DATE, 514 + i * 10);
      const visitId = await insert(
        `INSERT INTO visits (appointment_id, room_id, doctor_id, patient_id, visit_date, shift, seq, display_no, source, priority, status, check_in_at, checked_in_by, called_at, call_count, started_at, finished_at, postponed_count, sort_at, created_at, updated_at)
         VALUES (NULL, ?, ?, ?, ?, 'MORNING', ?, ?, 'WALK_IN', 'NORMAL', 'COMPLETED', ?, ?, ?, 1, ?, ?, 0, ?, ?, ?)`,
        [roomId, d.id, pat.id, LIVE_DATE, seq, display, checkIn, staff.letan || null, start, start, finish, checkIn, checkIn, finish],
        t
      );
      const [diag, exam, advice] = clin.diagnoses[0];
      await run(
        "INSERT INTO encounters (visit_id, doctor_id, diagnosis, clinical_exam, conclusion, advice, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
        [visitId, d.id, diag, exam, diag, advice, finish, finish],
        t
      );
      await run(
        "INSERT INTO queue_counters (room_id, visit_date, shift, last_seq) VALUES (?, ?, 'MORNING', ?) ON DUPLICATE KEY UPDATE last_seq = GREATEST(last_seq, VALUES(last_seq))",
        [roomId, LIVE_DATE, seq],
        t
      );
    }

    // 4. Đánh giá Chatbot mẫu cho Admin /system/ai-tokens
    const existingChatFb = await countOf("SELECT COUNT(*) FROM chat_feedbacks").catch(() => 0);
    if (existingChatFb === 0) {
      for (let i = 0; i < CHAT_FEEDBACK_SAMPLES.length; i++) {
        const [rating, uMsg, bMsg, model] = CHAT_FEEDBACK_SAMPLES[i];
        const dt = at(histDates[i % histDates.length], 540 + i * 25);
        await run(
          "INSERT INTO chat_feedbacks (session_id, user_id, rating, user_message, bot_message, model_used, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
          [`lc_dec_${i + 1}`, userIds[i % userIds.length], rating, uMsg, bMsg, model, dt, dt],
          t
        );
      }
    }
  });

  console.log(
    `✅ [seed-dec] Đã nạp bộ dữ liệu vận hành 01/12–19/12/2026: ${totalVisits} lượt khám, ${totalFeedbacks} đánh giá bệnh nhân, ${CHAT_FEEDBACK_SAMPLES.length} đánh giá Chatbot.`
  );
};

main()
  .catch((e) => {
    console.error("❌ [seed-dec] Lỗi:", e.message, (e.original && e.original.sqlMessage) || "");
    process.exitCode = 1;
  })
  .finally(() => db.sequelize.close());
