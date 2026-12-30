"use strict";

/**
 * Luật hội thoại của Trợ lý AI (hàm thuần, không đụng CSDL/LLM).
 * Triệu chứng còn thiếu thông tin được tư vấn theo hai bước: (1) hỏi thêm 2 ý, chưa gợi ý bác sĩ; (2) gợi ý khoa + thẻ bác sĩ.
 */
const CLARIFY_MARK = { vi: "cho mình hỏi thêm 2 ý", en: "two quick questions" };

const L = "(?<![\\p{L}])";
const R = "(?![\\p{L}])";
const words = (list) => new RegExp(`${L}(?:${list})${R}`, "iu");

const SYMPTOM_ACCENTED = words(
  "đau|nhức|sốt|ho|mệt|chóng mặt|choáng|ngứa|sưng|buồn nôn|nôn|tiêu chảy|táo bón|khó thở|mất ngủ|khó ngủ|tê|nghẹt|sổ mũi|rát|mỏi|nổi mẩn|mụn|ù tai|mờ mắt|chảy máu|hồi hộp|đầy bụng|ợ|khó chịu"
);
const SYMPTOM_PLAIN = words(
  "dau(?! tien)|nhuc|bi sot|bi ho|met moi|chong mat|ngua|sung|buon non|tieu chay|tao bon|kho tho|mat ngu|kho ngu|te bi|nghet mui|so mui|met|kho chiu"
);
const SYMPTOM_EN = words("pain|ache|hurts?|fever|cough|dizzy|dizziness|itch(?:y|ing)?|swollen|swelling|nausea|vomiting|diarrhea|constipation|tired|headache|sore");
const DURATION = /(\d+|một|hai|ba|vài|mấy|cả|nhiều|mot|vai|may)\s*(ngày|hôm|tuần|tháng|năm|giờ|tiếng|ngay|hom|tuan|thang|nam)(?![\p{L}])|từ (hôm|sáng|trưa|chiều|tối|đêm|hồi|lúc)|tu (hom|sang|chieu|toi)|mới bị|kéo dài|lâu nay|since |for (\d+|a|few|several) (day|week|month|hour|year)/iu;

const isSymptomMessage = (text) => {
  const s = String(text || "").normalize("NFC");
  return SYMPTOM_ACCENTED.test(s) || SYMPTOM_PLAIN.test(s) || SYMPTOM_EN.test(s);
};

const lastOf = (history, isBot) => [...(Array.isArray(history) ? history : [])].reverse().find((m) => m && Boolean(m.isBot) === isBot) || null;

/** Lượt này có phải đang trả lời câu hỏi thêm của trợ lý không. */
const isAnsweringClarify = (history) => {
  const bot = lastOf(history, true);
  const t = String((bot && bot.text) || "").toLowerCase();
  return t.includes(CLARIFY_MARK.vi) || t.includes(CLARIFY_MARK.en);
};

/** Cần hỏi thêm: là triệu chứng, chưa nói bị bao lâu, và chưa vừa được hỏi. */
const needsClarification = (text, history) => isSymptomMessage(text) && !DURATION.test(String(text).normalize("NFC")) && !isAnsweringClarify(history);

/** Mô tả đầy đủ để phân loại: câu triệu chứng ban đầu + câu trả lời bổ sung. */
const symptomText = (text, history) => {
  if (!isAnsweringClarify(history)) return text;
  const prev = lastOf(history, false);
  return prev && prev.text ? `${String(prev.text).slice(0, 600)}. ${text}` : text;
};

// Triệu chứng toàn thân (mệt, sốt, chóng mặt, mất ngủ): hỏi "vị trí, sưng" là vô nghĩa nên dùng mẫu hỏi khác
const SYSTEMIC = words("mệt|sốt|chóng mặt|choáng|mất ngủ|khó ngủ|khó chịu|kho chiu|met moi|bi sot|chong mat|mat ngu|kho ngu|met|tired|fever|dizzy|dizziness|insomnia");
const LOCAL = words("đau|nhức|sưng|rát|tê|ngứa|dau|nhuc|sung|ngua|pain|ache|hurts?|swollen|swelling|itch(?:y|ing)?|sore");

const isSystemicOnly = (text) => {
  const s = String(text || "").normalize("NFC");
  return SYSTEMIC.test(s) && !LOCAL.test(s);
};

const clarifyReply = (lang = "vi", text = "") => {
  if (isSystemicOnly(text)) {
    return lang === "en"
      ? `I understand this is uncomfortable. So I can point you to the right department, ${CLARIFY_MARK.en}:\n- How long have you felt this way, and does it affect your daily life?\n- Anything else with it, such as fever, pain somewhere, weight loss or shortness of breath?`
      : `Mình hiểu bạn đang khó chịu. Để gợi ý đúng khoa, ${CLARIFY_MARK.vi}:\n- Bạn bị từ khi nào, và có ảnh hưởng nhiều đến sinh hoạt không?\n- Có kèm sốt, đau ở đâu, sụt cân, khó thở hoặc dấu hiệu nào khác không?`;
  }
  return lang === "en"
    ? `I understand this is uncomfortable. So I can point you to the right department, ${CLARIFY_MARK.en}:\n- When did it start, and where exactly is it?\n- Is it mild, moderate or severe? Any swelling, fever, or trouble moving?`
    : `Mình hiểu bạn đang khó chịu. Để gợi ý đúng khoa, ${CLARIFY_MARK.vi}:\n- Bạn bị từ khi nào, và ở vị trí nào?\n- Mức độ nhẹ, vừa hay nặng? Có kèm sưng, sốt hoặc khó đi lại, sinh hoạt không?`;
};

// Khoa mà mô hình phân loại (8 khoa, chỉ tiếng Việt) không biết hoặc hay nhầm: nhận diện bằng luật
const CHILD = /(?<!\p{L})(con (em|tôi|mình|gái|trai)|em bé|bé (nhà|\d+)|cháu \d+|trẻ (em|nhỏ|sơ sinh))(?!\p{L})/u;
const RULES = [
  ["Sản Phụ khoa", /trễ kinh|chậm kinh|rong kinh|bụng kinh|kinh nguyệt|mang thai|có thai|có bầu|thử thai|khí hư|phụ khoa|tre kinh|cham kinh|missed period|pregnan/u],
  ["Mắt & Khúc xạ", /(?<!\p{L})mắt( (em|tôi|mình|bị|cứ|hay|trái|phải)){0,3} (mờ|đỏ|đau|ngứa|nhức|cộm|khô)|mờ mắt|đau mắt|nhìn mờ|cận thị|mo mat|dau mat|blurry|eye (pain|hurts)/u],
  ["Da liễu", /nổi mẩn|mẩn đỏ|mề đay|phát ban|nổi mụn|mụn trứng cá|vảy nến|nấm da|noi man|me day|rash|acne/u],
  ["Tai Mũi Họng", /sore throat|ear ?ache|ear pain|stuffy nose|runny nose/u],
  ["Tiêu hóa", /stomach|abdominal|diarrh|constipation/u],
  ["Thần kinh", /headache|migraine|insomnia/u],
  ["Tim mạch", /palpitation|heart/u],
  ["Cơ xương khớp", /knee|joint pain/u],
];

/** Trả về tên khoa theo luật (rỗng nếu luật không áp dụng). Trẻ em luôn về Nhi khoa. */
const ruleSpecialties = (text) => {
  const s = String(text || "").normalize("NFC").toLowerCase();
  const age = s.match(/(\d+)\s*tuổi/);
  if (CHILD.test(s) && !(age && Number(age[1]) >= 16)) return isSymptomMessage(s) ? ["Nhi khoa"] : [];
  const hit = RULES.filter(([, re]) => re.test(s)).map(([name]) => name);
  if (/(đau|nhức) (nửa )?đầu(?! gối)/u.test(s) && /mất ngủ|khó ngủ/u.test(s)) hit.push("Thần kinh");
  return [...new Set(hit)].slice(0, 2);
};

const isEnglishText = (text) => SYMPTOM_EN.test(String(text || "")) && !/[^ -~\s’]/.test(String(text || ""));

module.exports = { ruleSpecialties, isEnglishText,  CLARIFY_MARK, isSymptomMessage, isAnsweringClarify, needsClarification, symptomText, clarifyReply };
