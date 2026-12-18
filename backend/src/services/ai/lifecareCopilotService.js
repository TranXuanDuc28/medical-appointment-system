"use strict";

const db = require("../../models/index");
const logger = require("../../utils/logger");
const triageService = require("./triageService");
const aiKeyPool = require("./aiKeyPoolService");

const CACHE_TTL_MS = 5 * 60 * 1000;
const semanticCache = new Map();

const RED_FLAG_PATTERNS = [
  {
    re: /đau thắt ngực|đau ngực dữ dội|bóp nghẹt ngực|đau ngực lan(?:\s+ra)?\s*(?:tay|vai|cánh tay|hàm)|(?:đau|tức)\s*ngực.{0,30}khó thở|khó thở.{0,30}(?:đau|tức)\s*ngực|chest pain.{0,30}(?:shortness of breath|left arm)/i,
    label: "Đau ngực cấp nghi tim mạch",
  },
  { re: /khó thở dữ dội|thở dốc không nói được|tím tái|ngạt thở|severe shortness of breath/i, label: "Suy hô hấp cấp" },
  { re: /yếu liệt nửa người|méo miệng|nói ngọng đột ngột|đột quỵ|tai biến|stroke/i, label: "Dấu hiệu nghi đột quỵ (FAST)" },
  { re: /ngất xỉu|bất tỉnh|hôn mê|co giật liên tục|unconscious|seizure/i, label: "Rối loạn ý thức / Co giật" },
  { re: /chảy máu ồ ạt|nôn ra máu|đi ngoài phân đen nhiều|ho ra máu nhiều|coughing up blood|vomiting blood/i, label: "Xuất huyết cấp" },
  { re: /tự tử|muốn chết|làm hại bản thân|suicidal/i, label: "Khủng hoảng tâm lý khẩn cấp" },
];

const VAGUE_SYMPTOM_RE = /^(em |tôi |mình |con |bé )?(bị )?(đau bụng|đau đầu|sốt|ho|mệt|chóng mặt|đau lưng|khó ngủ|ngứa|đau họng|đau ngực)[\s?.!]*$/i;

const LIFE_CARE_SYSTEM_PROMPT = `Bạn là Trợ lý Y tế Thông minh của **Bệnh viện Quốc tế Life Care** (địa chỉ duy nhất: Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng; Hotline: 1900-2805; Email: support@lifecare.vn; Giờ khám: Sáng 08:00–12:00 [T1–T4], Chiều 13:00–17:00 [T5–T8]).

NGUYÊN TẮC BẮT BUỘC:
1. Chỉ sử dụng thông tin thực tế được cung cấp trong phần NGỮ CẢNH HỆ THỐNG (bác sĩ, chuyên khoa, khung giờ trống, thời gian chờ, gói khám, cẩm nang, lịch hẹn cá nhân). KHÔNG bịa tên bác sĩ, KHÔNG bịa giá khám, KHÔNG nhắc địa chỉ Hà Nội/TP.HCM.
2. Trả lời bằng tiếng Việt tự nhiên, ấm áp, súc tích (tối đa 180–220 từ), chia gạch đầu dòng dễ đọc.
3. KHÔNG chẩn đoán xác định bệnh và KHÔNG kê đơn thuốc cụ thể; luôn khuyên thăm khám trực tiếp với bác sĩ chuyên khoa.
4. Nếu người bệnh mô tả triệu chứng còn quá ngắn hoặc mơ hồ (thiếu vị trí, thời gian kéo dài, mức độ), hãy hỏi lại tối đa 2 câu ngắn theo chuẩn OPQRST để sàng lọc chính xác hơn.
5. Nếu có dữ liệu khung giờ trống hoặc thời gian chờ thực tế trong ngữ cảnh, hãy nêu cụ thể để người bệnh dễ đặt lịch ngay.`;

function normalizeVi(str = "") {
  return String(str || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .trim();
}

function detectRedFlag(text = "") {
  const s = String(text || "");
  for (const item of RED_FLAG_PATTERNS) {
    if (item.re.test(s)) return item.label;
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

async function fetchLiveDoctorsAndSlots({ specialtyHint = "", queryNorm = "", limit = 3 } = {}) {
  try {
    const doctors = await db.sequelize.query(
      `SELECT u.id, u.first_name AS firstName, u.last_name AS lastName,
              dp.specialty_id AS specialtyId,
              COALESCE(st.name, 'Nội tổng quát') AS specialtyName,
              COALESCE(pr.numeric_value, 300000) AS priceVal,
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
                s.time_code AS timeCode,
                COALESCE(CONCAT(LEFT(ts.start_time, 5), ' - ', LEFT(ts.end_time, 5)), s.time_code) AS timeLabel
         FROM appointment_slots s
         LEFT JOIN time_slots ts ON ts.code = s.time_code
         WHERE s.work_date IN (?, ?)
         ORDER BY s.work_date ASC, s.time_code ASC`,
        { replacements: [todayStr, tomorrowStr], type: db.Sequelize.QueryTypes.SELECT }
      )
      .catch(() => []);

    const slotMap = new Map();
    for (const sc of slotsRows) {
      const docId = Number(sc.doctorId);
      const list = slotMap.get(docId) || [];
      const isToday = sc.workDate === todayStr;
      list.push({
        dateMs: dateStrToMs(sc.workDate),
        dateLabel: isToday ? "Hôm nay" : "Ngày mai",
        timeType: sc.timeCode,
        timeLabel: sc.timeLabel,
      });
      slotMap.set(docId, list);
    }

    const hintNorm = normalizeVi(specialtyHint);
    const scored = doctors.map((d) => {
      const fullName = `${d.firstName || ""} ${d.lastName || ""}`.trim();
      const specName = d.specialtyName || "Nội tổng quát";
      const nameNorm = normalizeVi(fullName);
      const specNorm = normalizeVi(specName);

      let score = 0;
      if (hintNorm && (specNorm.includes(hintNorm) || hintNorm.includes(specNorm))) score += 10;
      if (queryNorm && nameNorm && queryNorm.includes(nameNorm)) score += 15;
      if (queryNorm && specNorm && queryNorm.includes(specNorm)) score += 8;

      return {
        score,
        id: Number(d.id),
        name: fullName,
        position: d.positionVi || "Bác sĩ",
        specialtyId: d.specialtyId ? Number(d.specialtyId) : null,
        specialty: specName,
        price: Number(d.priceVal) || 300000,
        slots: (slotMap.get(Number(d.id)) || []).slice(0, 4),
      };
    });

    scored.sort((a, b) => b.score - a.score || b.slots.length - a.slots.length || a.id - b.id);
    const matched = scored.filter((d) => d.score > 0);
    const selected = matched.length > 0 ? matched.slice(0, limit) : scored.slice(0, limit);
    return selected.map(({ score, ...rest }) => rest);
  } catch (e) {
    logger.warn(`[Copilot] fetchLiveDoctorsAndSlots error: ${e.message}`);
    return [];
  }
}

async function fetchLiveWaitSummary() {
  try {
    const todayStr = vnDateStr(0);
    const rows = await db.sequelize.query(
      `SELECT r.id AS roomId, r.code, r.name, r.floor,
              SUM(CASE WHEN v.status = 'WAITING' THEN 1 ELSE 0 END) AS waiting,
              SUM(CASE WHEN v.status IN ('CALLED', 'IN_PROGRESS') THEN 1 ELSE 0 END) AS serving
       FROM rooms r
       LEFT JOIN visits v ON v.room_id = r.id AND v.visit_date = ? AND v.status IN ('WAITING', 'CALLED', 'IN_PROGRESS')
       WHERE r.is_active = 1
       GROUP BY r.id, r.code, r.name, r.floor
       ORDER BY r.floor ASC, r.code ASC`,
      { replacements: [todayStr], type: db.Sequelize.QueryTypes.SELECT }
    );

    return rows.map((r) => {
      const waiting = Number(r.waiting) || 0;
      const serving = Number(r.serving) || 0;
      const estWaitMin = waiting * 12;
      const level = estWaitMin >= 30 ? "BUSY" : estWaitMin >= 15 ? "MODERATE" : "LOW";
      return {
        roomId: Number(r.roomId),
        code: r.code,
        name: r.name,
        floor: r.floor,
        waiting,
        serving,
        estWaitMin,
        level,
      };
    });
  } catch (e) {
    logger.warn(`[Copilot] fetchLiveWaitSummary error: ${e.message}`);
    return [];
  }
}

const CITATION_STOPWORDS = new Set([
  "toi", "ban", "minh", "anh", "chi", "cua", "cho", "voi", "nay", "nao", "nen",
  "kham", "benh", "vien", "chuyen", "khoa", "bac", "con", "lich", "khong", "vai",
  "ngay", "dau", "som", "phong", "ngua", "nguoi", "lon", "tre", "cach", "huong",
  "dan", "trieu", "chung", "giup", "xem", "bao", "nhieu", "gia", "goi", "hien",
  "tai", "dong", "muc", "biet", "them", "the", "duoc", "mot", "hai", "nhung",
  "cac", "trong", "ngoai", "tren", "duoi", "sau", "truoc", "can", "phai", "khi",
  "nhu", "hay", "hoac", "rat", "hoi", "nhe", "nang", "kem", "van", "dang", "life",
  "care", "tong", "quat", "suc", "khoe", "dinh", "ky",
]);

async function fetchGroundedCitations(queryNorm, specialtyHint = "") {
  try {
    const handbooks = await db.sequelize.query(
      `SELECT h.id, h.category, ht.title
       FROM handbooks h
       JOIN handbook_translations ht ON ht.handbook_id = h.id AND ht.lang = 'vi'
       ORDER BY h.id DESC
       LIMIT 30`,
      { type: db.Sequelize.QueryTypes.SELECT }
    );
    const cleanText = normalizeVi(`${queryNorm} ${specialtyHint}`).replace(/[^a-z0-9\s]/g, " ");
    const words = cleanText.split(/\s+/).filter(Boolean);
    if (!words.length) return [];

    const hintNorm = normalizeVi(specialtyHint).replace(/[^a-z0-9\s]/g, " ").trim();
    const bigrams = new Set();
    for (let i = 0; i < words.length - 1; i++) {
      const a = words[i];
      const b = words[i + 1];
      if (a.length < 2 || b.length < 2) continue;
      if (CITATION_STOPWORDS.has(a) && CITATION_STOPWORDS.has(b)) continue;
      bigrams.add(`${a} ${b}`);
    }
    const unigrams = new Set(words.filter((w) => w.length >= 4 && !CITATION_STOPWORDS.has(w)));

    const ranked = handbooks
      .map((h) => {
        const hay = ` ${normalizeVi(`${h.title || ""} ${h.category || ""}`).replace(/[^a-z0-9\s]/g, " ")} `;
        let score = 0;
        if (hintNorm && hintNorm.length >= 4 && hay.includes(` ${hintNorm} `)) {
          score += 6;
        }
        for (const bg of bigrams) {
          if (hay.includes(` ${bg} `)) score += 4;
        }
        for (const ug of unigrams) {
          if (hay.includes(` ${ug} `)) score += 1;
        }
        return { id: Number(h.id), title: h.title, category: h.category, score };
      })
      .filter((x) => x.score >= 3)
      .sort((a, b) => b.score - a.score)
      .slice(0, 2);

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
        `SELECT v.display_no AS displayNo, v.status
         FROM visits v
         JOIN account_patients ap ON ap.patient_id = v.patient_id
         WHERE ap.user_id = ? AND v.visit_date = ? AND v.status IN ('WAITING', 'CALLED', 'IN_PROGRESS')
         ORDER BY v.id DESC
         LIMIT 1`,
        { replacements: [userId, todayStr], type: db.Sequelize.QueryTypes.SELECT }
      )
      .catch(() => []);
    const activeTicket = activeTicketRows[0] || null;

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
            estimatedWaitMin: 12,
          }
        : null,
    };
  } catch (e) {
    logger.warn(`[Copilot] fetchPatientPersonalStatus error: ${e.message}`);
    return null;
  }
}

function buildQuickReplies({ isVague, wantsWait, doctors, isEmergency }) {
  if (isEmergency) {
    return ["Gọi cấp cứu 115", "Hotline Life Care 1900-2805"];
  }
  if (isVague) {
    return [
      "Triệu chứng mới bị 1–2 ngày, mức độ nhẹ",
      "Kéo dài hơn 1 tuần, mức độ vừa",
      "Đau nhiều, kèm sốt hoặc khó chịu rõ",
    ];
  }
  const chips = [];
  if (doctors && doctors[0]) {
    chips.push(`Xem lịch trống của BS ${doctors[0].name}`);
  }
  if (!wantsWait) {
    chips.push("Phòng khám hiện có đông không?");
  }
  chips.push("Chi phí gói khám tổng quát bao nhiêu?");
  chips.push("Chuyển tôi gặp bác sĩ tư vấn trực tiếp");
  return chips.slice(0, 4);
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
  if (redFlag) {
    return {
      reply:
        `⚠️ **CẢNH BÁO DẤU HIỆU KHẨN CẤP (${redFlag})**\n\n` +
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
  const isPersonalQuery = /lich hen cua toi|ve cua toi|ve kham|toi co lich|luot cua toi|bao lau toi luot/i.test(queryNorm);
  const wantsWait = /dong khong|cho bao lau|hang doi|thoi gian cho|tai phong|phong nao nhanh/i.test(queryNorm);
  const wantsPackages = /goi kham|tong quat|tam soat|bang gia|chi phi kham tong quat/i.test(queryNorm);
  const isVague = VAGUE_SYMPTOM_RE.test(rawText);

  // Semantic cache chỉ áp dụng cho câu hỏi chung (không cá nhân hoá, không hỏi tải live)
  const cacheKey = !userId && !isPersonalQuery && !wantsWait ? getCacheKey(rawText, lang) : null;
  if (cacheKey) {
    const cached = readCache(cacheKey);
    if (cached) {
      return { ...cached, cached: true };
    }
  }

  // 2. Chạy song song các Tool thực tế: AI Service NLP Triage + DB Live + Citations
  const [triageRes, waitRooms, packages, personalStatus] = await Promise.all([
    rawText.length >= 3 ? triageService.triage(rawText).catch(() => null) : Promise.resolve(null),
    wantsWait ? fetchLiveWaitSummary() : Promise.resolve([]),
    wantsPackages ? fetchPackagesSummary(4) : Promise.resolve([]),
    userId ? fetchPatientPersonalStatus(userId) : Promise.resolve(null),
  ]);

  const topPred =
    triageRes && triageRes.available && Array.isArray(triageRes.predictions) && triageRes.predictions[0]
      ? triageRes.predictions[0]
      : null;
  const specialtyHint = topPred ? topPred.specialty_vi || "" : "";

  const [doctors, citations] = await Promise.all([
    fetchLiveDoctorsAndSlots({ specialtyHint, queryNorm, limit: 3 }),
    fetchGroundedCitations(queryNorm, specialtyHint),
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

  // 3. Xây dựng ngữ cảnh thời gian thực cho Gemini (Tool-Augmented Context)
  const contextParts = [];
  if (personalStatus && personalStatus.user) {
    contextParts.push(
      `BỆNH NHÂN ĐANG ĐĂNG NHẬP: ${personalStatus.user.name}. ` +
        `Lịch hẹn sắp tới: ${
          personalStatus.upcomingBookings.length
            ? personalStatus.upcomingBookings.map((b) => `#${b.id} (${b.timeLabel}, ${b.status})`).join("; ")
            : "Chưa có"
        }. ` +
        `Vé khám đang chờ hôm nay: ${
          personalStatus.activeTicket
            ? `Số ${personalStatus.activeTicket.displayNo} (${personalStatus.activeTicket.status}, chờ ~${personalStatus.activeTicket.estimatedWaitMin || 0} phút)`
            : "Không có"
        }.`
    );
  }
  if (triageRes && triageRes.available) {
    const predsText = (triageRes.predictions || [])
      .map((p) => `${p.specialty_vi} (${Math.round((p.probability || 0) * 100)}%)`)
      .join(", ");
    contextParts.push(
      `KẾT QUẢ SÀNG LỌC NLP NỘI BỘ: Mức độ ${triageRes.urgency}. Chuyên khoa gợi ý: ${predsText}. Khuyến nghị: ${triageRes.advice}`
    );
  }
  if (doctors.length) {
    contextParts.push(
      `BÁC SĨ & LỊCH TRỐNG THỰC TẾ TẠI LIFE CARE:\n` +
        doctors
          .map(
            (d) =>
              `- ${d.position} ${d.name} (${d.specialty}, giá ${d.price.toLocaleString("vi-VN")} đ): ` +
              (d.slots.length
                ? d.slots.map((s) => `${s.dateLabel} ${s.timeLabel}`).join(", ")
                : "Đặt lịch trực tiếp trên trang bác sĩ")
          )
          .join("\n")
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
    ? `${LIFE_CARE_SYSTEM_PROMPT}\n6. IMPORTANT: The patient is communicating in English. Reply completely in clear, warm, natural English (max 180-220 words).`
    : LIFE_CARE_SYSTEM_PROMPT;

  const userPrompt =
    `NGỮ CẢNH HỆ THỐNG THỜI GIAN THỰC:\n${contextParts.join("\n\n")}\n\n` +
    (isVague
      ? `LƯU Ý: Câu hỏi triệu chứng còn rất ngắn/mơ hồ -> hãy hỏi lại tối đa 2 câu ngắn theo chuẩn OPQRST (vị trí, thời gian, mức độ) trước khi kết luận.\n\n`
      : "") +
    `CÂU HỎI BỆNH NHÂN: ${rawText}`;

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
          `🎫 Vé khám hôm nay của bạn là **${personalStatus.activeTicket.displayNo}** (trạng thái: ${personalStatus.activeTicket.status}, chờ dự kiến ~${personalStatus.activeTicket.estimatedWaitMin || 0} phút).`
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
    } else if (isVague) {
      lines.push(
        `Để gợi ý đúng chuyên khoa cho triệu chứng **"${rawText}"**, bạn cho mình biết thêm 2 thông tin ngắn nhé:\n` +
          `- Triệu chứng xuất hiện **từ khi nào** và ở **vị trí cụ thể nào**?\n` +
          `- Mức độ hiện tại là **Nhẹ, Vừa hay Nặng**, có kèm sốt hoặc dấu hiệu bất thường khác không?`
      );
    } else if (topPred) {
      lines.push(
        `🩺 Dựa trên mô hình sàng lọc triệu chứng NLP của **Life Care**, bạn nên ưu tiên khám chuyên khoa **${topPred.specialty_vi}** (độ phù hợp ~${Math.round((topPred.probability || 0) * 100)}%).`
      );
      if (doctors.length) {
        lines.push(`Bên dưới là các bác sĩ phù hợp kèm khung giờ khám gần nhất — bạn có thể bấm **Đặt lịch ngay** trực tiếp trong khung chat.`);
      }
    } else {
      lines.push(
        `Xin chào! **Bệnh viện Quốc tế Life Care (Đà Nẵng)** hiện có 10 chuyên khoa lâm sàng và 6 gói khám tổng quát. Bạn có thể chọn bác sĩ bên dưới hoặc mô tả cụ thể triệu chứng để tôi hỗ trợ ngay.`
      );
    }
    lines.push("\n*Lưu ý: Thông tin chỉ mang tính gợi ý ban đầu, không thay thế chẩn đoán của bác sĩ.*");
    replyText = lines.join("\n");
  }

  const result = {
    reply: replyText,
    cards: {
      triage:
        triageRes && triageRes.available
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
    quickReplies: buildQuickReplies({ isVague, wantsWait, doctors, isEmergency: false }),
    escalationDoctorId: (doctors[0] && doctors[0].id) || 1,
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
              `- Lý do khám / Triệu chứng chính:\n- Thời gian & Mức độ:\n- Triệu chứng kèm theo / Tiền sử:\n- Chuyên khoa gợi ý:\n\n` +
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
    summaryText: llmRes.ok ? llmRes.text : fallbackText,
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
  detectRedFlag,
  clearSemanticCache,
  chat,
  analyzeMedicalImage,
  generateSoapSummary,
  saveFeedback,
  getFeedbackStats,
};
