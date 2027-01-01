"use strict";

const db = require("../../models/index");
const logger = require("../../utils/logger");
const triageService = require("./triageService");
const aiKeyPool = require("./aiKeyPoolService");
const bookingService = require("../bookingService");
const dialog = require("./copilotDialog");

const CACHE_TTL_MS = 5 * 60 * 1000;
const semanticCache = new Map();

const RED_FLAG_PATTERNS = [
  {
    re: /đau thắt ngực|đau ngực dữ dội|bóp nghẹt ngực|đau ngực lan(?:\s+ra)?\s*(?:tay|vai|cánh tay|hàm)|(?:đau|tức)\s*ngực.{0,30}khó thở|khó thở.{0,30}(?:đau|tức)\s*ngực|chest pain.{0,30}(?:shortness of breath|left arm)/i,
    label: "Đau ngực cấp nghi tim mạch",
  },
  {
    // "đau tức ngực dữ dội lan ra tay trái", kể cả khi gõ không dấu (so trên văn bản đã bỏ dấu)
    plain: true,
    re: /(?:dau|tuc|that|bop|nang)(?: (?:tuc|nhoi|that|o|vung|giua|nguc trai)){0,3} nguc.{0,50}(?:du doi|lan (?:ra|len|xuong|sang)|va mo hoi|kho tho)|nguc.{0,15}(?:dau|tuc|that).{0,20}du doi/,
    label: "Đau ngực cấp nghi tim mạch",
  },
  { re: /khó thở dữ dội|thở dốc không nói được|tím tái|ngạt thở|severe shortness of breath/i, label: "Suy hô hấp cấp" },
  { re: /yếu liệt nửa người|méo miệng|nói ngọng đột ngột|đột quỵ|tai biến|stroke/i, label: "Dấu hiệu nghi đột quỵ (FAST)" },
  { re: /ngất xỉu|bất tỉnh|hôn mê|co giật liên tục|unconscious|seizure/i, label: "Rối loạn ý thức / Co giật" },
  { re: /chảy máu ồ ạt|nôn ra máu|đi ngoài phân đen nhiều|ho ra máu nhiều|coughing up blood|vomiting blood/i, label: "Xuất huyết cấp" },
  { re: /tự tử|không muốn sống|muốn chết|làm hại bản thân|suicidal/i, label: "Khủng hoảng tâm lý khẩn cấp" },
];

const CRISIS_LABEL = "Khủng hoảng tâm lý khẩn cấp";

const LIFE_CARE_SYSTEM_PROMPT = `Bạn là Trợ lý Y tế Thông minh của **Bệnh viện Quốc tế Life Care** (địa chỉ duy nhất: Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng; Hotline: 1900-2805; Email: support@lifecare.vn; Giờ làm việc: thứ Hai–thứ Bảy 07:00–20:00, Chủ nhật 07:30–17:00, cấp cứu 24/7; khung giờ đặt lịch bác sĩ: 08:00–12:00 và 13:00–17:00).
Bảo hiểm: áp dụng quyền lợi BHYT nhà nước và liên kết với các hãng bảo hiểm tư nhân.

NGUYÊN TẮC BẮT BUỘC:
1. Chỉ sử dụng thông tin thực tế được cung cấp trong phần NGỮ CẢNH HỆ THỐNG (bác sĩ, chuyên khoa, khung giờ trống, thời gian chờ, gói khám, cẩm nang, lịch hẹn cá nhân). KHÔNG bịa tên bác sĩ, KHÔNG bịa giá khám, KHÔNG nhắc địa chỉ Hà Nội/TP.HCM.
2. Nói như nhân viên tiếp đón bệnh viện người Việt đang trò chuyện trực tiếp: lễ phép, gần gũi, câu ngắn, từ đời thường (tối đa 120 từ). Mở đầu bằng "Dạ" khi hợp. Xưng "mình", gọi người bệnh là "bạn", không đoán giới tính.
   KHÔNG dùng lối dịch từ tiếng Anh hoặc văn mẫu: "chia sẻ với", "mình rất tiếc khi nghe", "cảm giác ... khó chịu của bạn", "tình trạng ... thật", "hãy đảm bảo", "để được bác sĩ đánh giá chính xác". Không bắt buộc câu an ủi; nếu có thì ngắn, đúng với điều người bệnh vừa kể (không nói "đau" khi họ không đau). Nhắc lại tuổi, thời gian thì giữ đúng con số họ nói. Không tự đặt lời dặn chuẩn bị (nhịn ăn, nhịn tiểu) khi không có trong NGỮ CẢNH.
3. KHÔNG chẩn đoán xác định bệnh và KHÔNG kê đơn thuốc cụ thể; luôn khuyên thăm khám trực tiếp với bác sĩ chuyên khoa.
4. Giao diện đã hiển thị thẻ bác sĩ (tên, chuyên khoa, giá, khung giờ) ngay dưới câu trả lời, nên KHÔNG liệt kê lại các thông tin đó.
5. Chỉ nói về chuyên khoa đúng như NGỮ CẢNH đưa ra; không gán cho bác sĩ chuyên khoa khác. Không tự hỏi thêm trừ khi NGỮ CẢNH yêu cầu.
6. Thông tin không có ở đây hoặc trong NGỮ CẢNH (ví dụ thời tiết, chuyện ngoài y tế) thì nói mình không có thông tin đó và chỉ hỗ trợ về sức khỏe, khám bệnh. Không đoán.`;

/** Hướng dẫn thao tác trên web: trả câu soạn sẵn để không bị AI bịa bước. */
function howToReply(queryNorm, en) {
  // Hai câu có trong ô gợi ý: trả lời soạn sẵn để AI không tự thêm lời dặn (nhịn ăn, ngưng thuốc...)
  if (/(di )?kham (can )?chuan bi (gi|nhung gi)|what should i (bring|prepare)/.test(queryNorm)) {
    return en
      ? "Please bring: your ID, health insurance card if any, previous results or films, and the list of medicines you are taking. Arrive a little early to check in."
      : "Dạ, khi đi khám bạn mang theo: giấy tờ tùy thân, thẻ BHYT (nếu có), kết quả hoặc phim chụp cũ, và danh sách thuốc đang dùng. Bạn nhớ đến sớm một chút để check-in nhé.";
  }
  if (/khi nao (can|nen) (di )?kham (gap|ngay)|when should i (see|go).*(urgent|immediately)/.test(queryNorm)) {
    return en
      ? "Go right away or call **115** for: chest pain, difficulty breathing, fainting or seizure, sudden weakness or slurred speech, heavy bleeding. See a doctor soon for high fever, quickly worsening pain or swelling, or if you cannot move normally."
      : "Bạn gọi **115** hoặc đến Cấp cứu ngay khi: đau ngực, khó thở, ngất hoặc co giật, đột ngột yếu liệt hay nói khó, chảy máu nhiều. Nên đi khám sớm nếu sốt cao, đau hoặc sưng tăng nhanh, hay không đi lại, sinh hoạt bình thường được.";
  }
  if (!/lam the nao|lam sao|nhu the nao|cach |how (do|to|can)/.test(queryNorm)) return null;
  if (/\b(huy|doi) (lich|hen)|cancel|reschedule/.test(queryNorm)) {
    return en
      ? "To cancel: sign in, open **Appointments**, pick the upcoming booking and press **Cancel**. To reschedule, cancel it and book a new slot, at least 2 hours before the visit. Help: **1900-2805**."
      : "Để hủy lịch: bạn đăng nhập, mở mục **Lịch hẹn**, chọn lịch sắp tới và bấm **Huỷ lịch**. Muốn đổi giờ thì hủy lịch cũ rồi đặt khung giờ mới, nên làm trước giờ khám ít nhất 2 tiếng. Cần hỗ trợ: **1900-2805**.";
  }
  if (/dat lich|dat hen|book/.test(queryNorm)) {
    return en
      ? "To book: open **Doctors** or a specialty, pick a doctor and a free time slot, fill in the patient details, then confirm through the email we send you."
      : "Để đặt lịch: bạn vào mục **Bác sĩ** hoặc chọn chuyên khoa, chọn bác sĩ và khung giờ còn trống, điền thông tin người khám, rồi bấm xác nhận trong email được gửi đến bạn.";
  }
  return null;
}

function normalizeVi(str = "") {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function detectRedFlag(text = "") {
  const s = String(text || "").normalize("NFC");
  const plain = normalizeVi(s);
  for (const item of RED_FLAG_PATTERNS) {
    if (item.re.test(item.plain ? plain : s)) return item.label;
  }
  return null;
}

function getCacheKey(text, lang = "vi") {
  return `${lang}:${normalizeVi(text).replace(/\s+/g, " ")}`;
}

function readCache(key) {
  const hit = semanticCache.get(key);
  if (!hit) return null;
  if (Date.now() > hit.expiresAt) {
    semanticCache.delete(key);
    return null;
  }
  return hit.value;
}

function writeCache(key, value) {
  if (semanticCache.size > 200) {
    const oldest = semanticCache.keys().next().value;
    if (oldest) semanticCache.delete(oldest);
  }
  semanticCache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

function clearSemanticCache() {
  semanticCache.clear();
}

function vnDateStr(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return d.toLocaleDateString("en-CA", { timeZone: "Asia/Ho_Chi_Minh" });
}

function dateStrToMs(dateStr) {
  return String(new Date(`${dateStr}T00:00:00+07:00`).getTime());
}

/** Bỏ khung giờ đã qua hoặc đã hết chỗ (khung đã đóng được lọc ngay trong truy vấn). */
async function openSlots(doctorId, rows, max = 4) {
  const occupancy = new Map();
  const out = [];
  for (const s of rows) {
    if (out.length >= max) break;
    const start = s.startTime ? new Date(`${s.workDate}T${String(s.startTime).slice(0, 5)}:00+07:00`).getTime() : null;
    if (start !== null && start <= Date.now()) continue;
    if (!occupancy.has(s.workDate)) occupancy.set(s.workDate, await bookingService.occupancyOfDay(doctorId, s.workDate));
    if ((occupancy.get(s.workDate).get(s.timeCode) || 0) >= (Number(s.capacity) || 1)) continue;
    out.push({
      dateMs: dateStrToMs(s.workDate),
      dateLabel: s.workDate === vnDateStr(0) ? "Hôm nay" : "Ngày mai",
      timeType: s.timeCode,
      timeLabel: s.timeLabel,
    });
  }
  return out;
}

/**
 * onlyMatched: chỉ trả bác sĩ đúng chuyên khoa gợi ý / được nhắc tên. Không có thì trả [], KHÔNG lấy người khoa khác thế vào.
 */
async function fetchLiveDoctorsAndSlots({ specialtyHints = [], queryNorm = "", limit = 3, onlyMatched = false } = {}) {
  try {
    const doctors = await db.sequelize.query(
      `SELECT u.id, u.first_name AS firstName, u.last_name AS lastName,
              dp.specialty_id AS specialtyId,
              COALESCE(st.name, 'Nội tổng quát') AS specialtyName,
              pr.numeric_value AS priceVal,
              COALESCE(pos.label_vi, 'Bác sĩ') AS positionVi
       FROM users u
       JOIN doctor_profiles dp ON dp.doctor_id = u.id
       LEFT JOIN specialty_translations st ON st.specialty_id = dp.specialty_id AND st.lang = 'vi'
       LEFT JOIN reference_codes pr ON pr.code = dp.price_code
       LEFT JOIN reference_codes pos ON pos.code = u.position_code
       WHERE u.is_active = 1
       ORDER BY u.id ASC
       LIMIT 30`,
      { type: db.Sequelize.QueryTypes.SELECT }
    );

    const todayStr = vnDateStr(0);
    const tomorrowStr = vnDateStr(1);
    const slotsRows = await db.sequelize
      .query(
        `SELECT s.doctor_id AS doctorId, DATE_FORMAT(s.work_date, '%Y-%m-%d') AS workDate,
                s.time_code AS timeCode, s.capacity, ts.start_time AS startTime,
                COALESCE(CONCAT(LEFT(ts.start_time, 5), ' - ', LEFT(ts.end_time, 5)), s.time_code) AS timeLabel
         FROM appointment_slots s
         LEFT JOIN time_slots ts ON ts.code = s.time_code
         WHERE s.work_date IN (?, ?) AND s.is_closed = 0
         ORDER BY s.work_date ASC, ts.start_time ASC`,
        { replacements: [todayStr, tomorrowStr], type: db.Sequelize.QueryTypes.SELECT }
      )
      .catch(() => []);

    const slotMap = new Map();
    for (const sc of slotsRows) {
      const docId = Number(sc.doctorId);
      if (!slotMap.has(docId)) slotMap.set(docId, []);
      slotMap.get(docId).push(sc);
    }

    const hints = specialtyHints.map(normalizeVi).filter(Boolean);
    const scored = doctors.map((d) => {
      const fullName = `${d.firstName || ""} ${d.lastName || ""}`.trim();
      const specName = d.specialtyName || "Nội tổng quát";
      const nameNorm = normalizeVi(fullName);
      const specNorm = normalizeVi(specName);
      const specHead = specNorm.split("&")[0].trim();

      let score = 0;
      const rank = hints.findIndex((h) => specNorm.includes(h) || h.includes(specNorm));
      if (rank >= 0) score += 10 - rank;
      if (queryNorm && nameNorm && queryNorm.includes(nameNorm)) score += 15;
      if (queryNorm && specHead && queryNorm.includes(specHead)) score += 8;

      return {
        score,
        id: Number(d.id),
        name: fullName,
        position: d.positionVi || "Bác sĩ",
        specialtyId: d.specialtyId ? Number(d.specialtyId) : null,
        specialty: specName,
        price: d.priceVal ? Number(d.priceVal) : null,
        slots: slotMap.get(Number(d.id)) || [],
      };
    });

    scored.sort((a, b) => b.score - a.score || b.slots.length - a.slots.length || a.id - b.id);
    const matched = scored.filter((d) => d.score > 0);
    const named = scored.filter((d) => d.name && queryNorm.includes(normalizeVi(d.name)));
    const selected = (named.length ? named : matched.length > 0 || onlyMatched ? matched : scored).slice(0, limit);
    return Promise.all(selected.map(async ({ score, slots, ...rest }) => ({ ...rest, slots: await openSlots(rest.id, slots) })));
  } catch (e) {
    logger.warn(`[Copilot] fetchLiveDoctorsAndSlots error: ${e.message}`);
    return [];
  }
}

async function fetchLiveWaitSummary() {
  try {
    const { getHeatmap } = require("../queue/queueAnalytics");
    const { rooms } = await getHeatmap();
    return rooms
      .filter((r) => r.waitMin !== null)
      .map((r) => ({
        roomId: r.roomId,
        code: r.code,
        name: r.name,
        floor: r.floor,
        waiting: r.waiting,
        serving: r.inService,
        estWaitMin: Math.round(r.waitMin),
        level: r.waitMin >= 30 ? "BUSY" : r.waitMin >= 15 ? "MODERATE" : "LOW",
      }));
  } catch (e) {
    logger.warn(`[Copilot] fetchLiveWaitSummary error: ${e.message}`);
    return [];
  }
}

/**
 * Chỉ trích bài có TIÊU ĐỀ trùng một cụm triệu chứng/bộ phận người bệnh nói (vd. "khớp gối", "đau lưng").
 * Không khớp theo chuyên khoa: đau đầu gối mà đưa bài vẹo cột sống thì thà không đưa.
 */
const CITATION_FILLER = new Set(
  "toi minh em ban bi roi khong het thinh thoang no thi lam sao a nam ngay tuan thang nay qua hay co kham benh bac si di duoc nen gi the nao mot hai vai lau hom nhe lan dang".split(" ")
);
function rankCitations(handbooks, text) {
  const clean = (s) => normalizeVi(s).replace(/dau goi/g, "khop goi").replace(/[^a-z0-9\s]/g, " ");
  const words = clean(text).split(/\s+/).filter(Boolean);
  const phrases = new Set();
  for (let i = 0; i < words.length - 1; i++) {
    const [a, b] = [words[i], words[i + 1]];
    if (a.length < 2 || b.length < 2 || CITATION_FILLER.has(a) || CITATION_FILLER.has(b)) continue;
    phrases.add(`${a} ${b}`);
  }
  return handbooks
    .map((h) => {
      const title = ` ${clean(h.title || "")} `;
      return { id: Number(h.id), title: h.title, category: h.category, score: [...phrases].filter((p) => title.includes(` ${p} `)).length };
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);
}

async function fetchGroundedCitations(queryNorm) {
  try {
    const handbooks = await db.sequelize.query(
      `SELECT h.id, h.category, ht.title
       FROM handbooks h
       JOIN handbook_translations ht ON ht.handbook_id = h.id AND ht.lang = 'vi'
       ORDER BY h.id DESC
       LIMIT 30`,
      { type: db.Sequelize.QueryTypes.SELECT }
    );
    const ranked = rankCitations(handbooks, queryNorm);

    return ranked.map(({ id, title, category }) => ({
      id,
      title,
      category,
      url: `/handbook/${id}`,
    }));
  } catch (e) {
    logger.warn(`[Copilot] fetchGroundedCitations error: ${e.message}`);
    return [];
  }
}

async function fetchPackagesSummary(limit = 3) {
  try {
    const pkgs = await db.Package.findAll({
      attributes: ["id", "name", "price", "category"],
      order: [["isFeatured", "DESC"], ["id", "ASC"]],
      limit,
      raw: true,
    });
    return pkgs.map((p) => ({
      id: Number(p.id),
      name: p.name,
      price: Number(p.price) || 0,
      category: p.category || "Gói khám tổng quát",
      url: "/general-exam",
    }));
  } catch (e) {
    return [];
  }
}

async function fetchPatientPersonalStatus(userId) {
  if (!userId) return null;
  try {
    const user = await db.User.findByPk(userId, {
      attributes: ["id", "firstName", "lastName", "phoneNumber", "email"],
      raw: true,
    });
    const todayStr = vnDateStr(0);
    const bookings = await db.sequelize
      .query(
        `SELECT a.id, DATE_FORMAT(a.work_date, '%Y-%m-%d') AS workDate,
                COALESCE(CONCAT(LEFT(ts.start_time, 5), ' - ', LEFT(ts.end_time, 5)), a.time_code) AS timeLabel, a.status
         FROM appointments a
         LEFT JOIN time_slots ts ON ts.code = a.time_code
         WHERE a.booked_by_user_id = ? AND a.work_date >= ? AND a.status IN ('HELD', 'CONFIRMED')
         ORDER BY a.work_date ASC, a.time_code ASC
         LIMIT 3`,
        { replacements: [userId, todayStr], type: db.Sequelize.QueryTypes.SELECT }
      )
      .catch(() => []);

    const activeTicketRows = await db.sequelize
      .query(
        `SELECT v.id, v.display_no AS displayNo, v.status
         FROM visits v
         JOIN account_patients ap ON ap.patient_id = v.patient_id
         WHERE ap.user_id = ? AND v.visit_date = ? AND v.status IN ('WAITING', 'CALLED', 'IN_PROGRESS')
         ORDER BY v.id DESC
         LIMIT 1`,
        { replacements: [userId, todayStr], type: db.Sequelize.QueryTypes.SELECT }
      )
      .catch(() => []);
    const activeTicket = activeTicketRows[0] || null;
    // Thời gian chờ lấy từ bộ ước tính của hàng đợi (cùng số với trang Vé khám); không tính được thì để trống
    let waitMin = null;
    if (activeTicket) {
      const eta = await require("../queue/queueService").etaDetail(activeTicket.id).catch(() => null);
      if (eta && Number.isFinite(eta.waitMinutes)) waitMin = eta.waitMinutes;
    }

    return {
      user: user
        ? {
            id: Number(user.id),
            name: `${user.firstName || ""} ${user.lastName || ""}`.trim(),
            phone: user.phoneNumber || "",
            email: user.email || "",
          }
        : null,
      upcomingBookings: bookings.map((b) => ({
        id: Number(b.id),
        dateMs: dateStrToMs(b.workDate),
        timeLabel: `${b.timeLabel} (${b.workDate})`,
        status: b.status,
      })),
      activeTicket: activeTicket
        ? {
            displayNo: activeTicket.displayNo,
            status: activeTicket.status,
            estimatedWaitMin: waitMin,
          }
        : null,
    };
  } catch (e) {
    logger.warn(`[Copilot] fetchPatientPersonalStatus error: ${e.message}`);
    return null;
  }
}

/** Gợi ý câu hỏi tiếp theo, bám theo điều bệnh nhân vừa hỏi. topic: doctor | info | personal | general. */
const FOLLOW_UPS = {
  vi: {
    doctor: ["Đi khám cần chuẩn bị gì?", "Khám có dùng BHYT được không?", "Khi nào cần đi khám gấp?"],
    info: ["Đặt lịch như thế nào?", "Giờ làm việc của phòng khám?", "Khám có dùng BHYT được không?"],
    personal: ["Bao lâu tới lượt tôi?", "Cách hủy hoặc dời lịch?"],
    general: ["Đặt lịch như thế nào?", "Phòng khám hiện có đông không?", "Khám có dùng BHYT được không?"],
  },
  en: {
    doctor: ["What should I prepare?", "Can I use health insurance?", "When should I see a doctor urgently?"],
    info: ["How to book an appointment?", "What are the opening hours?", "Can I use health insurance?"],
    personal: ["How long until my turn?", "How to cancel or reschedule?"],
    general: ["How to book an appointment?", "Are the clinics busy now?", "Can I use health insurance?"],
  },
};

function buildQuickReplies({ isVague, isEmergency, lang, topic = "general", asked = "" }) {
  const en = String(lang || "").toLowerCase().startsWith("en");
  if (isEmergency) return ["Gọi cấp cứu 115", "Hotline Life Care 1900-2805"];
  if (isVague) {
    return en
      ? ["Started 1-2 days ago, mild", "More than a week, moderate", "Severe, with fever or swelling"]
      : ["Triệu chứng mới bị 1–2 ngày, mức độ nhẹ", "Kéo dài hơn 1 tuần, mức độ vừa", "Đau nhiều, kèm sốt hoặc khó chịu rõ"];
  }
  // không gợi lại đúng câu vừa hỏi
  const same = (s) => normalizeVi(s).replace(/[^a-z0-9]/g, "");
  return FOLLOW_UPS[en ? "en" : "vi"][topic].filter((q) => same(q) !== same(asked)).slice(0, 3);
}

/**
 * Xử lý 1 lượt hội thoại đầy đủ 11 tính năng cho Trợ lý AI Life Care.
 */
async function chat({
  message,
  history = [],
  userId = null,
  lang = "vi",
  fetchImpl = global.fetch,
}) {
  const rawText = String(message || "").trim();
  if (!rawText) {
    return {
      reply: "Xin chào! Bạn hãy mô tả triệu chứng hoặc nhu cầu đặt lịch để Trợ lý AI Life Care hỗ trợ nhé.",
      cards: {},
      quickReplies: [
        "Tôi bị đau đầu, khó ngủ nên khám khoa nào?",
        "Phòng khám hôm nay có đông không?",
        "Xem các gói khám tổng quát",
      ],
      modelUsed: "system",
      cached: false,
    };
  }

  // 1. Luật an toàn cấp cứu chạy TRƯỚC mọi mô hình (0ms)
  const redFlag = detectRedFlag(rawText);
  if (redFlag === CRISIS_LABEL && !String(lang).toLowerCase().startsWith("en")) {
    return {
      reply:
        "Mình rất tiếc vì bạn đang phải chịu đựng điều này. Bạn không phải một mình, và nói ra được là điều rất đáng quý.\n\n" +
        "- Nếu bạn đang có ý định làm hại bản thân, hãy gọi **115** hoặc đến khoa Cấp cứu gần nhất ngay.\n" +
        "- Hãy nhắn hoặc gọi cho một người bạn tin tưởng để họ ở bên bạn lúc này.\n" +
        "- Life Care: **1900-2805** để được hỗ trợ gặp bác sĩ.",
      cards: { emergency: { label: redFlag, hotline: "1900-2805", emergencyPhone: "115", address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng" } },
      quickReplies: buildQuickReplies({ isEmergency: true }),
      modelUsed: "safety-rule",
      cached: false,
    };
  }
  if (redFlag) {
    return {
      reply: String(lang).toLowerCase().startsWith("en")
        ? "⚠️ **This may be an emergency. Do NOT wait for an online booking.**\n- Call **115** or go to the nearest emergency room now.\n- Life Care hotline: **1900-2805** (Hoa Hai, Ngu Hanh Son, Da Nang)."
        : `⚠️ **CẢNH BÁO DẤU HIỆU KHẨN CẤP (${redFlag})**\n\n` +
        `Triệu chứng bạn mô tả có thể là tình trạng cấp cứu y khoa nguy hiểm. **Vui lòng KHÔNG chờ đặt lịch trực tuyến:**\n` +
        `- Gọi ngay **115** hoặc đến khoa Cấp cứu gần nhất lập tức.\n` +
        `- Liên hệ đường dây nóng hỗ trợ khẩn Bệnh viện Quốc tế Life Care: **1900-2805** (Hòa Hải, Ngũ Hành Sơn, Đà Nẵng).`,
      cards: {
        emergency: {
          label: redFlag,
          hotline: "1900-2805",
          emergencyPhone: "115",
          address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
        },
      },
      quickReplies: buildQuickReplies({ isEmergency: true }),
      modelUsed: "safety-rule",
      cached: false,
    };
  }

  const queryNorm = normalizeVi(rawText);
  const howTo = howToReply(queryNorm, String(lang || "").toLowerCase().startsWith("en"));
  if (howTo) {
    return { reply: howTo, cards: {}, quickReplies: buildQuickReplies({ lang, topic: "info", asked: rawText }), escalationDoctorId: null, modelUsed: "dialog-howto", cached: false };
  }
  const isPersonalQuery = /lich hen cua toi|ve cua toi|ve kham|toi co lich|luot cua toi|bao lau toi luot/i.test(queryNorm);
  const wantsWait = /dong khong|cho bao lau|hang doi|thoi gian cho|tai phong|phong nao nhanh/i.test(queryNorm);
  const wantsPackages = /goi kham|tong quat|tam soat|bang gia|chi phi kham tong quat/i.test(queryNorm);
  const wantsDoctors = /bac si|dat lich|lich trong|kham (khoa|o dau)|khoa nao|doctor|appointment|department/i.test(queryNorm.replace(/\b(thua|chao|da|hoi) bac si\b|\bbac si (oi|a|ah|nhe)\b/g, ""));
  const isEn = String(lang || "").toLowerCase().startsWith("en");
  const otherIntent = isPersonalQuery || wantsWait || wantsPackages;
  const described = dialog.symptomText(rawText, history);
  const consulting =
    !otherIntent && (dialog.isSymptomMessage(rawText) || dialog.isAnsweringClarify(history) || dialog.ruleSpecialties(rawText).length > 0);
  const triageInput = consulting ? described : rawText;

  // Semantic cache chỉ áp dụng cho câu hỏi chung (không cá nhân hoá, không hỏi tải live)
  const cacheKey = !userId && !isPersonalQuery && !wantsWait && !(history && history.length) ? getCacheKey(rawText, lang) : null;
  if (cacheKey) {
    const cached = readCache(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  // 2. Chạy song song các Tool thực tế: AI Service NLP Triage + DB Live + Citations
  const [triageRes, waitRooms, packages, personalStatus] = await Promise.all([
    triageInput.length >= 3 ? triageService.triage(triageInput.slice(0, 1000)).catch(() => null) : Promise.resolve(null),
    wantsWait ? fetchLiveWaitSummary() : Promise.resolve([]),
    wantsPackages ? fetchPackagesSummary(4) : Promise.resolve([]),
    userId ? fetchPatientPersonalStatus(userId) : Promise.resolve(null),
  ]);

  // Nếu NLP Triage phát hiện EMERGENCY từ luật an toàn bên ai-service
  if (triageRes && triageRes.available && triageRes.urgency === "EMERGENCY") {
    return {
      reply:
        `⚠️ **Cảnh báo dấu hiệu nguy hiểm**\n\n${triageRes.advice}\n\n` +
        `Hotline Bệnh viện Quốc tế Life Care: **1900-2805** · Cấp cứu quốc gia: **115**.`,
      cards: {
        emergency: {
          label: (triageRes.urgency_reasons && triageRes.urgency_reasons[0]) || "Dấu hiệu khẩn cấp",
          hotline: "1900-2805",
          emergencyPhone: "115",
          address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
        },
      },
      quickReplies: buildQuickReplies({ isEmergency: true }),
      modelUsed: `ai-triage:${triageRes.model_version || "rule"}`,
      cached: false,
    };
  }

  // Bước 1: triệu chứng còn thiếu thông tin -> hỏi lại, chưa gợi ý khoa/bác sĩ
  // Mức KHẨN (đau ngực, khó thở...) thì không hỏi thêm, gợi ý khám ngay
  const urgent = Boolean(triageRes && triageRes.available && triageRes.urgency === "URGENT");
  if (!otherIntent && !wantsDoctors && !urgent && dialog.needsClarification(rawText, history)) {
    return {
      // Xin đơn thuốc: nói rõ là không kê đơn rồi mới hỏi thêm
      reply:
        (/ke (cho (toi|em|minh) )?don|don thuoc|uong thuoc gi|prescri/.test(queryNorm)
          ? isEn
            ? "I can't prescribe medicine; a doctor needs to examine you first.\n\n"
            : "Mình không kê đơn thuốc được, bạn cần bác sĩ khám trước nhé.\n\n"
          : "") + dialog.clarifyReply(isEn ? "en" : "vi", rawText),
      cards: {},
      quickReplies: buildQuickReplies({ isVague: true, lang }),
      escalationDoctorId: null,
      modelUsed: "dialog-clarify",
      cached: false,
    };
  }

  // Bước 2: chọn chuyên khoa. Mô hình không chắc chắn thì đưa 2 khả năng thay vì chốt 1
  const predictions = (triageRes && triageRes.available && triageRes.predictions) || [];
  const wanted = consulting || wantsDoctors ? predictions.slice(0, triageRes && triageRes.uncertain ? 2 : 1) : [];
  // Luật thắng mô hình; câu tiếng Anh không có luật thì bỏ kết quả mô hình (mô hình chỉ học tiếng Việt)
  const ruled = consulting ? dialog.ruleSpecialties(triageInput) : [];
  const hints = ruled.length ? ruled : consulting && dialog.isEnglishText(triageInput) ? [] : wanted.map((p) => p.specialty_vi).filter(Boolean);
  const [doctors, citations] = await Promise.all([
    consulting || wantsDoctors
      ? fetchLiveDoctorsAndSlots({ specialtyHints: hints, queryNorm, limit: 3, onlyMatched: consulting })
      : Promise.resolve([]),
    consulting ? fetchGroundedCitations(described) : Promise.resolve([]),
  ]);

  // Đã biết khoa nhưng chưa có bác sĩ khoa đó: nói rõ, mời khám Nội tổng quát trước (ghi đúng là Nội tổng quát)
  if (consulting && ruled.length && !doctors.length) {
    const general = await fetchLiveDoctorsAndSlots({ specialtyHints: ["Nội tổng quát"], limit: 1, onlyMatched: true });
    const name = ruled.join(" / ");
    return {
      reply: isEn
        ? `This sounds like a matter for **${name}**. No doctor in that department takes online bookings yet, so please call **1900-2805**.${general.length ? " A general internist (below) can also give a first check." : ""}`
        : `Dạ, trường hợp này bạn nên khám **${name}**. Hiện khoa này chưa có bác sĩ nhận lịch trên web, bạn gọi **1900-2805** để được hỗ trợ nhé.${general.length ? " Bạn cũng có thể khám **Nội tổng quát** trước (thẻ bên dưới)." : ""}`,
      cards: { doctors: general },
      quickReplies: buildQuickReplies({ lang, topic: "doctor" }),
      escalationDoctorId: (general[0] && general[0].id) || null,
      modelUsed: "dialog-no-specialty",
      cached: false,
    };
  }

  // Không phân loại được (AI Service lỗi/tắt): nói đúng như vậy. Không để LLM tự đoán khoa hay báo "bệnh viện chưa có bác sĩ".
  if (consulting && !hints.length && !doctors.length) {
    return {
      reply: isEn
        ? "I could not determine the right department just now. Please pick a specialty on the booking page, or call **1900-2805** for help."
        : "Hiện mình chưa xác định được chuyên khoa phù hợp cho triệu chứng này. Bạn vui lòng chọn chuyên khoa trên trang đặt lịch, hoặc gọi **1900-2805** để được hỗ trợ.",
      cards: {},
      quickReplies: buildQuickReplies({ lang, topic: "info" }),
      escalationDoctorId: null,
      modelUsed: "dialog-no-specialty",
      cached: false,
    };
  }

  // 3. Xây dựng ngữ cảnh thời gian thực cho Gemini (Tool-Augmented Context)
  const contextParts = [];
  if (wantsWait) {
    const now = new Date(Date.now() + 7 * 3600000);
    const minutes = now.getUTCHours() * 60 + now.getUTCMinutes();
    const [from, to] = now.getUTCDay() === 0 ? [450, 1020] : [420, 1200];
    contextParts.push(
      `BÂY GIỜ LÀ ${now.toISOString().slice(11, 16)}. ` +
        (minutes >= from && minutes < to ? "Đang trong giờ làm việc." : "NGOÀI GIỜ LÀM VIỆC: không mời đến ngay, chỉ nêu giờ mở cửa.")
    );
  }
  if (personalStatus && personalStatus.user) {
    contextParts.push(
      `BỆNH NHÂN ĐÃ ĐĂNG NHẬP. ` +
        `Lịch hẹn sắp tới: ${
          personalStatus.upcomingBookings.length
            ? personalStatus.upcomingBookings.map((b) => `#${b.id} (${b.timeLabel}, ${b.status})`).join("; ")
            : "Chưa có"
        }. ` +
        `Vé khám đang chờ hôm nay: ${
          personalStatus.activeTicket
            ? `Số ${personalStatus.activeTicket.displayNo} (${personalStatus.activeTicket.status}, chờ ${personalStatus.activeTicket.estimatedWaitMin === null ? "chưa ước tính được" : `~${personalStatus.activeTicket.estimatedWaitMin} phút`})`
            : "Không có"
        }.`
    );
  }
  if (hints.length) {
    contextParts.push(
      (hints.length > 1
        ? `CHUYÊN KHOA CÓ THỂ PHÙ HỢP (chưa chắc chắn, nêu cả hai): ${hints.join(" hoặc ")}.`
        : `CHUYÊN KHOA GỢI Ý: ${hints[0]}.`) + (triageRes && triageRes.advice ? ` Khuyến nghị: ${triageRes.advice}` : "")
    );
  }
  if (consulting || wantsDoctors) {
    contextParts.push(
      doctors.length
        ? `THẺ BÁC SĨ ĐANG HIỂN THỊ DƯỚI CÂU TRẢ LỜI: ${doctors
            .map((d) => `${d.name} (${d.specialty}, ${d.slots.length ? "thẻ có khung giờ trống hôm nay/ngày mai để bấm đặt" : "hôm nay và ngày mai không còn khung giờ trống"})`)
            .join("; ")}. Nếu được hỏi còn lịch không, trả lời đúng theo ghi chú này.`
        : `HỆ THỐNG CHƯA CÓ BÁC SĨ ĐÚNG CHUYÊN KHOA NÀY NHẬN LỊCH. Nói rõ điều đó và hướng dẫn gọi 1900-2805; không giới thiệu bác sĩ khoa khác.`
    );
  }
  if (waitRooms.length) {
    contextParts.push(
      `TẢI PHÒNG KHÁM THỜI GIAN THỰC HÔM NAY:\n` +
        waitRooms
          .slice(0, 6)
          .map((r) => `- ${r.code} ${r.name} (Tầng ${r.floor}): ${r.waiting} người chờ (~${r.estWaitMin} phút)`)
          .join("\n")
    );
  }
  if (packages.length) {
    contextParts.push(
      `GÓI KHÁM TỔNG QUÁT LIFE CARE:\n` +
        packages.map((p) => `- ${p.name}: ${p.price.toLocaleString("vi-VN")} đ`).join("\n")
    );
  }
  if (citations.length) {
    contextParts.push(
      `BÀI VIẾT CẨM NANG LIÊN QUAN:\n` + citations.map((c) => `- ${c.title} (${c.url})`).join("\n")
    );
  }

  const rawHistory = (Array.isArray(history) ? history : []).slice(-6);
  // Tránh lặp 2 lượt user liên tiếp nếu client gửi kèm tin nhắn hiện tại trong history
  if (rawHistory.length) {
    const last = rawHistory[rawHistory.length - 1];
    if (last && !last.isBot && String(last.text || "").trim() === rawText) {
      rawHistory.pop();
    }
  }
  const recentTurns = rawHistory.map((m) => ({
    role: m.isBot ? "model" : "user",
    parts: [{ text: String(m.text || "").slice(0, 600) }],
  }));

  const wantsEnglish =
    String(lang || "").toLowerCase().startsWith("en") ||
    (!/[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđ]/i.test(rawText) &&
      /\b(i have|symptom|doctor|hospital|appointment|fever|cough|pain|which department|price|package|hours)\b/i.test(rawText));

  const systemInstruction = wantsEnglish
    ? `${LIFE_CARE_SYSTEM_PROMPT}\n7. IMPORTANT: The patient is communicating in English. Reply completely in clear, warm, natural English (max 180-220 words).`
    : LIFE_CARE_SYSTEM_PROMPT;

  const userPrompt =
    `NGỮ CẢNH HỆ THỐNG THỜI GIAN THỰC:\n${contextParts.join("\n\n")}\n\n` +
    (consulting
      ? `YÊU CẦU: tối đa 80 từ, nói chuyên khoa nên khám và lý do ngắn, kèm một lời dặn đơn giản trước khi đến khám. Viết như đang nói chuyện. Không hỏi thêm.\n\n`
      : "") +
    `CÂU HỎI BỆNH NHÂN: ${consulting ? triageInput : rawText}`;

  const contents = [...recentTurns, { role: "user", parts: [{ text: userPrompt }] }];

  // 4. Gọi Gemini qua Smart Key Pool (tự xoay token khi 429 / hết hạn) + Fallback tầng 3
  const llmRes = await aiKeyPool.callGeminiWithRotation({
    contents,
    systemInstruction,
    fetchImpl,
  });

  let replyText = "";
  let modelUsed = "offline-clinical-fallback";
  let rotatedCount = 0;

  if (llmRes.ok) {
    replyText = llmRes.text;
    modelUsed = llmRes.modelUsed;
    rotatedCount = llmRes.rotatedCount || 0;
  } else {
    // Tier-3 Offline Clinical Fallback: luôn trả lời hữu ích từ NLP Triage + DB thật, KHÔNG BAO GIỜ SẬP!
    const lines = [];
    if (personalStatus && isPersonalQuery) {
      if (personalStatus.activeTicket) {
        lines.push(
          `🎫 Vé khám hôm nay của bạn là **${personalStatus.activeTicket.displayNo}** (trạng thái: ${personalStatus.activeTicket.status}, ${personalStatus.activeTicket.estimatedWaitMin === null ? "chưa ước tính được giờ chờ" : `chờ dự kiến ~${personalStatus.activeTicket.estimatedWaitMin} phút`}).`
        );
      }
      if (personalStatus.upcomingBookings.length) {
        lines.push(
          `📅 Bạn đang có **${personalStatus.upcomingBookings.length} lịch hẹn sắp tới**: ` +
            personalStatus.upcomingBookings.map((b) => `#${b.id} (${b.timeLabel})`).join(", ") +
            "."
        );
      } else {
        lines.push("📅 Hiện tại bạn chưa có lịch hẹn sắp tới nào trên hệ thống.");
      }
    } else if (wantsWait && waitRooms.length) {
      const lightest = [...waitRooms].sort((a, b) => a.waiting - b.waiting).slice(0, 4);
      lines.push("🏥 **Tình trạng hàng đợi trực tiếp tại Bệnh viện Life Care:**");
      lightest.forEach((r) => {
        lines.push(`- **${r.code} ${r.name}** (Tầng ${r.floor}): ${r.waiting} người chờ (~${r.estWaitMin} phút).`);
      });
    } else if (wantsPackages && packages.length) {
      lines.push("🩺 **Các gói khám tổng quát nổi bật tại Bệnh viện Life Care Đà Nẵng:**");
      packages.forEach((p) => lines.push(`- **${p.name}**: ${p.price.toLocaleString("vi-VN")} đ`));
    } else if (consulting || wantsDoctors) {
      if (hints.length) {
        lines.push(`🩺 Bạn nên khám chuyên khoa **${hints.join("** hoặc **")}**.`);
      } else {
        lines.push("Mình chưa xác định được chuyên khoa phù hợp, bạn mô tả thêm hoặc chọn chuyên khoa trên trang đặt lịch nhé.");
      }
      lines.push(
        doctors.length
          ? "Bác sĩ và khung giờ còn trống ở ngay bên dưới."
          : "Hiện chưa có bác sĩ đúng chuyên khoa nhận lịch trên hệ thống, bạn gọi **1900-2805** để được hỗ trợ."
      );
    } else {
      lines.push("Xin chào! Bạn mô tả triệu chứng, hỏi lịch khám hoặc thời gian chờ để mình hỗ trợ nhé.");
    }
    lines.push("\n*Lưu ý: Thông tin chỉ mang tính gợi ý ban đầu, không thay thế chẩn đoán của bác sĩ.*");
    replyText = lines.join("\n");
  }

  const result = {
    reply: replyText,
    cards: {
      triage:
        consulting && triageRes && triageRes.available
          ? {
              urgency: triageRes.urgency,
              advice: triageRes.advice,
              predictions: (triageRes.predictions || []).slice(0, 3),
            }
          : null,
      doctors: doctors.length ? doctors : [],
      liveWait: waitRooms.length ? waitRooms.slice(0, 6) : [],
      packages: packages.length ? packages : [],
      citations: citations.length ? citations : [],
      personal: isPersonalQuery ? personalStatus : null,
    },
    quickReplies: buildQuickReplies({
      lang,
      asked: rawText,
      topic: isPersonalQuery ? "personal" : doctors.length ? "doctor" : wantsWait || wantsPackages ? "info" : "general",
    }),
    escalationDoctorId: (doctors[0] && doctors[0].id) || null,
    modelUsed,
    rotatedCount,
    cached: false,
  };

  if (cacheKey && llmRes.ok) {
    writeCache(cacheKey, result);
  }
  return result;
}

/**
 * Multimodal Vision: phân tích ảnh đơn thuốc / phiếu xét nghiệm bằng Gemini Vision (có tự xoay token).
 */
async function analyzeMedicalImage({
  imageBase64,
  mimeType = "image/jpeg",
  question = "",
  fetchImpl = global.fetch,
}) {
  const cleanBase64 = String(imageBase64 || "").replace(/^data:[^;]+;base64,/, "").trim();
  if (!cleanBase64) {
    const err = new Error("Thiếu dữ liệu ảnh");
    err.statusCode = 400;
    throw err;
  }

  const prompt =
    `Bạn là Trợ lý Y tế của Bệnh viện Quốc tế Life Care (Đà Nẵng). Người bệnh vừa tải lên một ảnh y khoa (có thể là phiếu kết quả xét nghiệm, đơn thuốc, hoặc tài liệu khám bệnh).\n` +
    (question ? `Câu hỏi kèm theo: "${question}"\n` : "") +
    `Hãy:\n` +
    `1. Tóm tắt ngắn gọn các thông tin/chỉ số chính nhìn thấy được trên ảnh.\n` +
    `2. Nêu rõ chỉ số nào đáng lưu ý (nếu có) bằng tiếng Việt dễ hiểu.\n` +
    `3. Gợi ý 1 chuyên khoa phù hợp tại Life Care để bác sĩ tư vấn trực tiếp.\n` +
    `4. Kết thúc bằng lưu ý: đây chỉ là phân tích hỗ trợ đọc hiểu, không thay thế chẩn đoán của bác sĩ.`;

  const llmRes = await aiKeyPool.callGeminiWithRotation({
    contents: [
      {
        role: "user",
        parts: [
          { text: prompt },
          {
            inline_data: {
              mime_type: mimeType,
              data: cleanBase64,
            },
          },
        ],
      },
    ],
    systemInstruction: LIFE_CARE_SYSTEM_PROMPT,
    fetchImpl,
  });

  if (!llmRes.ok) {
    return {
      ok: false,
      reply:
        "Hiện tại dịch vụ đọc ảnh AI đang tạm bận (hết hạn mức API key trong kho). Bạn vui lòng gửi ảnh này trực tiếp cho bác sĩ trong mục **Chat bác sĩ** hoặc mang theo khi đến khám tại Life Care nhé!",
      modelUsed: "offline-fallback",
    };
  }

  const doctors = await fetchLiveDoctorsAndSlots({
    queryNorm: normalizeVi(llmRes.text),
    limit: 2,
    onlyMatched: true,
  });

  return {
    ok: true,
    reply: llmRes.text,
    modelUsed: llmRes.modelUsed,
    cards: { doctors },
    quickReplies: [
      "Tôi cần đặt lịch bác sĩ tư vấn kết quả này",
      "Chuyển tôi gặp bác sĩ tư vấn trực tiếp",
    ],
  };
}

/**
 * Tạo Phiếu tóm tắt tiền khám chuẩn SOAP từ lịch sử hội thoại để đính vào lịch hẹn / chuyển cho Bác sĩ.
 */
async function generateSoapSummary({ history = [], fetchImpl = global.fetch }) {
  const userMsgs = (Array.isArray(history) ? history : [])
    .filter((m) => !m.isBot && m.text)
    .map((m) => String(m.text).trim())
    .filter(Boolean);

  if (!userMsgs.length) {
    return {
      summaryText: "Bệnh nhân cần tư vấn khám bệnh tại Bệnh viện Life Care.",
      structured: {
        chiefComplaint: "Chưa cung cấp triệu chứng cụ thể",
        details: "",
      },
      modelUsed: "fallback",
    };
  }

  const transcript = (Array.isArray(history) ? history : [])
    .slice(-10)
    .map((m) => `${m.isBot ? "AI" : "Bệnh nhân"}: ${String(m.text || "").slice(0, 400)}`)
    .join("\n");

  const llmRes = await aiKeyPool.callGeminiWithRotation({
    contents: [
      {
        role: "user",
        parts: [
          {
            text:
              `Hãy nén cuộc hội thoại tiền khám sau thành **Phiếu tóm tắt tiền khám (SOAP ngắn)** tối đa 5 dòng để Bác sĩ đọc trong 5 giây:\n` +
              `Chỉ viết chữ thuần, không dùng Markdown.\n- Lý do khám / Triệu chứng chính:\n- Thời gian & Mức độ:\n- Triệu chứng kèm theo / Tiền sử:\n- Chuyên khoa gợi ý:\n\n` +
              `HỘI THOẠI:\n${transcript}`,
          },
        ],
      },
    ],
    generationConfig: { temperature: 0.2, maxOutputTokens: 400 },
    fetchImpl,
  });

  const fallbackText =
    `[Tóm tắt tiền khám từ AI Life Care]\n` +
    `- Nội dung bệnh nhân mô tả: ${userMsgs.slice(-3).join(" | ").slice(0, 350)}`;

  return {
    // Phiếu hiện trong ô nhập và gửi bác sĩ dạng chữ thuần, nên bỏ ký hiệu Markdown
    summaryText: llmRes.ok ? llmRes.text.replace(/\*\*|__|`/g, "").replace(/^[ \t]*(?:#{1,6}|\*)[ \t]+/gm, "") : fallbackText,
    modelUsed: llmRes.ok ? llmRes.modelUsed : "rule-summary",
  };
}

async function saveFeedback({ sessionId, userId, rating, userMessage, botMessage, comment, modelUsed }) {
  const val = Number(rating) >= 1 ? 1 : -1;
  const row = await db.ChatFeedback.create({
    sessionId: String(sessionId || "anon").slice(0, 100),
    userId: userId || null,
    rating: val,
    userMessage: userMessage ? String(userMessage).slice(0, 2000) : null,
    botMessage: botMessage ? String(botMessage).slice(0, 2000) : null,
    comment: comment ? String(comment).slice(0, 500) : null,
    modelUsed: modelUsed ? String(modelUsed).slice(0, 80) : null,
  });
  return { id: Number(row.id), rating: val };
}

async function getFeedbackStats() {
  const rows = await db.ChatFeedback.findAll({
    order: [["id", "DESC"]],
    limit: 100,
    raw: true,
  });
  const total = rows.length;
  const likes = rows.filter((r) => Number(r.rating) === 1).length;
  const dislikes = total - likes;
  const satisfactionPct = total ? Math.round((likes / total) * 100) : 100;
  return {
    total,
    likes,
    dislikes,
    satisfactionPct,
    recent: rows.slice(0, 20),
  };
}

module.exports = {
  buildQuickReplies,
  rankCitations,
  howToReply,
  detectRedFlag,
  clearSemanticCache,
  chat,
  analyzeMedicalImage,
  generateSoapSummary,
  saveFeedback,
  getFeedbackStats,
};
