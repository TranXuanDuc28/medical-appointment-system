const logger = require("../utils/logger");
const db = require("../models");
import fetch from "node-fetch";
import { assessmentOwner } from "../utils/apiHelpers";

const PATH = process.env.API_CHATBOT_URL;

// Ngưỡng đánh giá chuẩn y khoa song ngữ cho từng bộ test (low | mild | moderate | high)
const TESTS_CONFIG = {
  PHQ_9: {
    ranges: [
      { min: 0, max: 4, severity: "low", vi: "Tối thiểu / Không có dấu hiệu trầm cảm", en: "Minimal / No depressive symptoms" },
      { min: 5, max: 9, severity: "mild", vi: "Dấu hiệu trầm cảm mức độ nhẹ", en: "Mild depressive symptoms" },
      { min: 10, max: 14, severity: "moderate", vi: "Dấu hiệu trầm cảm mức độ trung bình", en: "Moderate depressive symptoms" },
      { min: 15, max: 19, severity: "high", vi: "Dấu hiệu trầm cảm trung bình – nặng", en: "Moderately severe depressive symptoms" },
      { min: 20, max: 27, severity: "high", vi: "Dấu hiệu trầm cảm mức độ nặng", en: "Severe depressive symptoms" },
    ],
  },
  GAD_7: {
    ranges: [
      { min: 0, max: 4, severity: "low", vi: "Lo âu ở mức tối thiểu (Ổn định)", en: "Minimal anxiety (Stable)" },
      { min: 5, max: 9, severity: "mild", vi: "Lo âu / Căng thẳng mức độ nhẹ", en: "Mild anxiety & stress" },
      { min: 10, max: 14, severity: "moderate", vi: "Lo âu mức độ trung bình — nên theo dõi", en: "Moderate anxiety — follow-up advised" },
      { min: 15, max: 21, severity: "high", vi: "Lo âu mức độ nặng — nên gặp bác sĩ", en: "Severe anxiety — clinical consultation advised" },
    ],
  },
  SLEEP_ISI: {
    ranges: [
      { min: 0, max: 7, severity: "low", vi: "Giấc ngủ bình thường (Không mất ngủ)", en: "Normal sleep (No clinically significant insomnia)" },
      { min: 8, max: 14, severity: "mild", vi: "Rối loạn giấc ngủ mức dưới ngưỡng (Nhẹ)", en: "Subthreshold (Mild) insomnia" },
      { min: 15, max: 21, severity: "moderate", vi: "Mất ngủ lâm sàng mức độ trung bình", en: "Moderate clinical insomnia" },
      { min: 22, max: 28, severity: "high", vi: "Mất ngủ lâm sàng mức độ nặng", en: "Severe clinical insomnia" },
    ],
  },
  CARDIO_RISK: {
    ranges: [
      { min: 0, max: 6, severity: "low", vi: "Nguy cơ tim mạch thấp (Lối sống lành mạnh)", en: "Low cardiovascular risk (Healthy lifestyle)" },
      { min: 7, max: 12, severity: "mild", vi: "Nguy cơ tim mạch mức nhẹ — cần điều chỉnh thói quen", en: "Mild cardiovascular risk — lifestyle tweaks advised" },
      { min: 13, max: 18, severity: "moderate", vi: "Nguy cơ tim mạch trung bình — nên tầm soát sớm", en: "Moderate cardiovascular risk — screening recommended" },
      { min: 19, max: 24, severity: "high", vi: "Nguy cơ tim mạch cao — cần khám chuyên khoa sớm", en: "Elevated cardiovascular risk — specialist visit advised" },
    ],
  },
  BDI_II: {
    ranges: [
      { min: 0, max: 13, severity: "low", vi: "Tối thiểu / Bình thường", en: "Minimal / Normal" },
      { min: 14, max: 19, severity: "mild", vi: "Trầm cảm mức độ nhẹ", en: "Mild depression" },
      { min: 20, max: 28, severity: "moderate", vi: "Trầm cảm mức độ trung bình", en: "Moderate depression" },
      { min: 29, max: 63, severity: "high", vi: "Trầm cảm mức độ nặng", en: "Severe depression" },
    ],
  },
  DIABETES_RISK: {
    ranges: [
      { min: 0, max: 6, severity: "low", vi: "Nguy cơ đái tháo đường thấp", en: "Low Type 2 diabetes risk" },
      { min: 7, max: 12, severity: "mild", vi: "Nguy cơ mức nhẹ — nên điều chỉnh dinh dưỡng", en: "Mild risk — diet & activity tweaks advised" },
      { min: 13, max: 18, severity: "moderate", vi: "Nguy cơ trung bình — nên xét nghiệm đường huyết", en: "Moderate risk — HbA1c & glucose test advised" },
      { min: 19, max: 24, severity: "high", vi: "Nguy cơ cao — cần tầm soát chuyên khoa sớm", en: "High risk — prompt medical screening advised" },
    ],
  },
  DIGESTIVE_GERD: {
    ranges: [
      { min: 0, max: 4, severity: "low", vi: "Hệ tiêu hóa ổn định (Nguy cơ trào ngược thấp)", en: "Healthy digestion (Low GERD risk)" },
      { min: 5, max: 9, severity: "mild", vi: "Dấu hiệu rối loạn tiêu hóa / trào ngược nhẹ", en: "Mild acid reflux / digestive discomfort" },
      { min: 10, max: 15, severity: "moderate", vi: "Nguy cơ trào ngược dạ dày trung bình — nên khám", en: "Moderate GERD risk — GI consultation advised" },
      { min: 16, max: 21, severity: "high", vi: "Triệu chứng tiêu hóa nặng — nên nội soi tầm soát", en: "High symptom burden — GI endoscopy evaluation advised" },
    ],
  },
  SPINE_POSTURE: {
    ranges: [
      { min: 0, max: 6, severity: "low", vi: "Cột sống & xương khớp đang ổn định", en: "Spine & joints in good shape" },
      { min: 7, max: 12, severity: "mild", vi: "Căng cơ / mỏi cổ vai gáy mức nhẹ", en: "Mild postural strain & stiffness" },
      { min: 13, max: 18, severity: "moderate", vi: "Nguy cơ thoái hóa / chèn ép cột sống trung bình", en: "Moderate spine/joint risk — specialist check advised" },
      { min: 19, max: 24, severity: "high", vi: "Đau xương khớp mức cao — cần khám chuyên khoa sớm", en: "High musculoskeletal strain — prompt orthopedic visit" },
    ],
  },
  RESPIRATORY_CHECK: {
    ranges: [
      { min: 0, max: 4, severity: "low", vi: "Chức năng hô hấp ổn định", en: "Stable respiratory health" },
      { min: 5, max: 9, severity: "mild", vi: "Nhạy cảm đường hô hấp mức nhẹ", en: "Mild respiratory sensitivity" },
      { min: 10, max: 15, severity: "moderate", vi: "Dấu hiệu hô hấp cần kiểm tra chuyên khoa", en: "Moderate respiratory symptoms — lung check advised" },
      { min: 16, max: 21, severity: "high", vi: "Nguy cơ bệnh phổi cao — nên đo chức năng hô hấp sớm", en: "High respiratory risk — prompt pulmonology visit" },
    ],
  },
};

const QUESTION_ORDER = [
  ["sortOrder", "ASC"],
  ["id", "ASC"],
  [{ model: db.QuestionOption, as: "options" }, "sortOrder", "ASC"],
  [{ model: db.QuestionOption, as: "options" }, "id", "ASC"],
];

function calculateScore(answers, questions, testKey, lang = "vi") {
  const isEn = lang === "en";
  let totalScore = 0;
  let maxScore = 0;

  for (const question of questions) {
    const opts = Array.isArray(question.options) ? question.options : [];
    const maxQ = opts.length ? Math.max(...opts.map((o) => Number(o.score) || 0)) : 0;
    maxScore += maxQ;

    const userAnswer = answers.find((a) => Number(a.question_id) === Number(question.id));
    if (!userAnswer) continue;

    let selectedOption = null;
    if (userAnswer.option_id != null) {
      selectedOption = opts.find((o) => Number(o.id) === Number(userAnswer.option_id));
    }
    if (!selectedOption && userAnswer.option_text) {
      selectedOption = opts.find(
        (o) => o.option_text === userAnswer.option_text || o.option_text_en === userAnswer.option_text
      );
    }

    if (selectedOption) {
      totalScore += Number(selectedOption.score) || 0;
    } else if (typeof userAnswer.score === "number" && Number.isFinite(userAnswer.score)) {
      totalScore += userAnswer.score;
    }
  }

  const percentage = maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
  const config = TESTS_CONFIG[testKey] || null;

  let healthLevel = isEn ? "Moderate attention needed" : "Cần theo dõi sức khỏe";
  let severity = "mild";

  if (config) {
    const matched =
      config.ranges.find((r) => totalScore >= r.min && totalScore <= r.max) ||
      config.ranges[config.ranges.length - 1];
    healthLevel = isEn ? matched.en : matched.vi;
    severity = matched.severity;
  } else if (percentage <= 25) {
    severity = "low";
    healthLevel = isEn ? "Good / Low Risk" : "Ổn định / Nguy cơ thấp";
  } else if (percentage <= 50) {
    severity = "mild";
    healthLevel = isEn ? "Mild Risk — Monitor Habits" : "Mức độ nhẹ — Nên theo dõi";
  } else if (percentage <= 75) {
    severity = "moderate";
    healthLevel = isEn ? "Moderate Risk — Check-up Advised" : "Mức độ trung bình — Nên thăm khám";
  } else {
    severity = "high";
    healthLevel = isEn ? "High Risk — Specialist Consultation Advised" : "Mức độ cao — Nên khám chuyên khoa sớm";
  }

  return { totalScore, maxScore, percentage, healthLevel, severity };
}

function buildFallbackAdvice(scoreResult, testKey, lang = "vi") {
  const isEn = lang === "en";
  const { totalScore, maxScore, healthLevel, severity } = scoreResult;

  const byTest = {
    PHQ_9: {
      vi: {
        low: [
          "Tâm trạng và năng lượng tinh thần của bạn đang ở trạng thái ổn định.",
          "• Duy trì nhịp sinh học đều đặn: ngủ đủ 7–8 giờ, vận động nhẹ 30 phút mỗi ngày và kết nối thường xuyên với người thân.",
          "• Chủ động thư giãn khi công việc áp lực và tái đánh giá định kỳ nếu thấy mệt mỏi kéo dài trên 2 tuần.",
        ],
        mild: [
          "Bạn đang có một số dấu hiệu căng thẳng hoặc giảm hứng thú ở mức nhẹ.",
          "• Sắp xếp lại lịch nghỉ ngơi, hạn chế thức khuya và giảm thời gian dùng thiết bị điện tử trước khi ngủ 45 phút.",
          "• Tăng cường vận động ngoài trời buổi sáng và chia sẻ cảm xúc với người đáng tin cậy hoặc trao đổi cùng bác sĩ tư vấn.",
        ],
        moderate: [
          "Kết quả cho thấy dấu hiệu suy giảm khí sắc ở mức trung bình, có thể đang ảnh hưởng đến giấc ngủ và hiệu suất làm việc.",
          "• Bạn nên đặt lịch trao đổi trực tiếp với Bác sĩ chuyên khoa Thần kinh / Tâm lý tại Life Care để được đánh giá toàn diện.",
          "• Tránh tự ý dùng thuốc an thần hoặc chất kích thích (cà phê, rượu bia) để đối phó với căng thẳng.",
        ],
        high: [
          "Điểm sàng lọc ở mức cao cho thấy sức khỏe tinh thần của bạn đang cần được hỗ trợ chuyên môn sớm.",
          "• Hãy đặt lịch khám chuyên khoa Thần kinh / Tâm lý tại Life Care hoặc liên hệ hotline 1900-2805 để được bác sĩ đồng hành kịp thời.",
          "• Đừng giữ áp lực một mình — hãy chia sẻ ngay với gia đình hoặc người thân bên cạnh.",
        ],
      },
      en: {
        low: [
          "Your mood and mental energy appear well-balanced and stable.",
          "• Maintain healthy daily rhythms: 7–8 hours of sleep, 30 minutes of physical activity, and regular social connection.",
          "• Practice stress management during busy periods and re-screen if low mood ever lasts over 2 weeks.",
        ],
        mild: [
          "Your score suggests mild emotional fatigue or reduced enjoyment recently.",
          "• Prioritize consistent rest, limit late nights, and step away from screens 45 minutes before bed.",
          "• Add morning outdoor walks and talk openly with trusted friends, family, or a healthcare advisor.",
        ],
        moderate: [
          "Your results point to moderate depressive symptoms that may be affecting your sleep, focus, or daily energy.",
          "• We recommend booking a consultation with a Life Care Neurology / Mental Health specialist for a thorough evaluation.",
          "• Avoid self-medicating or relying on caffeine/alcohol to cope with stress.",
        ],
        high: [
          "Your elevated screening score indicates that prompt professional support could make a meaningful difference.",
          "• Please schedule a visit with a Life Care specialist or call our 24/7 hotline 1900-2805 for timely medical guidance.",
          "• Reach out to a close family member or trusted friend so you do not carry this alone.",
        ],
      },
    },
    GAD_7: {
      vi: {
        low: [
          "Mức độ lo âu của bạn đang ở ngưỡng an toàn và kiểm soát tốt.",
          "• Tiếp tục giữ thói quen vận động, ngủ đủ giấc và dành 10 phút hít thở sâu mỗi ngày.",
        ],
        mild: [
          "Bạn đang có biểu hiện căng thẳng, lo âu nhẹ trong thời gian gần đây.",
          "• Thực hành bài tập thở 4-7-8, cắt giảm caffeine vào buổi chiều và phân chia công việc thành từng đầu việc nhỏ.",
          "• Theo dõi thêm 2 tuần; nếu lo âu làm khó ngủ hoặc bồn chồn tăng lên, nên trao đổi với bác sĩ.",
        ],
        moderate: [
          "Mức độ lo âu trung bình có thể gây căng cơ cổ vai gáy, tim đập nhanh và khó tập trung.",
          "• Nên đặt lịch khám chuyên khoa Thần kinh tại Life Care để kiểm tra sức khỏe thần kinh thực vật và nhận lộ trình thư giãn phù hợp.",
          "• Hạn chế đọc tin tức căng thẳng trước giờ ngủ và duy trì đi bộ nhẹ 30 phút/ngày.",
        ],
        high: [
          "Lo âu kéo dài ở mức cao cần được bác sĩ chuyên khoa đánh giá và hỗ trợ sớm.",
          "• Khuyến nghị đặt lịch thăm khám trực tiếp tại Khoa Thần kinh Life Care để tìm nguyên nhân và xây dựng kế hoạch phục hồi an toàn.",
        ],
      },
      en: {
        low: [
          "Your anxiety level is minimal and well-managed.",
          "• Keep up your healthy exercise, regular sleep schedule, and brief daily relaxation breaks.",
        ],
        mild: [
          "You are experiencing mild stress or tension lately.",
          "• Try 4-7-8 breathing exercises, reduce afternoon caffeine, and break heavy workloads into smaller steps.",
          "• Monitor for 2 weeks and consider speaking with a clinician if restlessness worsens.",
        ],
        moderate: [
          "Moderate anxiety can contribute to neck tension, palpitations, and poor concentration.",
          "• Consider booking a consultation with a Life Care Neurology specialist for tailored evaluation and guidance.",
          "• Limit late-night screen stress and maintain 30 minutes of daily light cardio.",
        ],
        high: [
          "Persistent high anxiety warrants timely professional evaluation.",
          "• We recommend scheduling an appointment at Life Care's Neurology Department for a safe, personalized care plan.",
        ],
      },
    },
    SLEEP_ISI: {
      vi: {
        low: [
          "Chất lượng giấc ngủ của bạn đang ở mức tốt, giúp cơ thể hồi phục năng lượng hiệu quả.",
          "• Tiếp tục giữ giờ đi ngủ – thức dậy cố định cả cuối tuần và phòng ngủ mát, yên tĩnh.",
        ],
        mild: [
          "Bạn có dấu hiệu rối loạn giấc ngủ nhẹ (khó vào giấc hoặc ngủ chưa sâu).",
          "• Tắt ánh sáng xanh từ điện thoại/máy tính ít nhất 45 phút trước khi ngủ và tránh trà/cà phê sau 14:00.",
          "• Ngâm chân nước ấm hoặc đọc sách giấy 15 phút để cơ thể dễ chuyển sang trạng thái thư giãn.",
        ],
        moderate: [
          "Tình trạng mất ngủ mức trung bình đang ảnh hưởng rõ tới sự tỉnh táo ban ngày.",
          "• Bạn nên thăm khám chuyên khoa Thần kinh để đánh giá chất lượng giấc ngủ và loại trừ các nguyên nhân như rối loạn tiền đình hay thiếu vi chất.",
          "• Không tự ý mua thuốc ngủ khi chưa có chỉ định của bác sĩ.",
        ],
        high: [
          "Mất ngủ kéo dài mức nặng làm tăng nguy cơ tăng huyết áp, suy giảm trí nhớ và kiệt sức.",
          "• Hãy đặt lịch khám sớm tại Khoa Thần kinh Life Care để bác sĩ chẩn đoán nguyên nhân và điều trị bài bản.",
        ],
      },
      en: {
        low: [
          "Your sleep quality looks healthy and restorative.",
          "• Keep consistent sleep and wake times (even on weekends) in a cool, dark bedroom.",
        ],
        mild: [
          "You show mild sleep disturbances such as delayed sleep onset or light sleep.",
          "• Avoid screens for 45 minutes before bed and skip caffeine after 2 PM.",
          "• Wind down with warm foot soaks, light stretching, or quiet reading.",
        ],
        moderate: [
          "Moderate insomnia appears to be impacting your daytime alertness and mood.",
          "• Book a visit with our Neurology clinic to assess underlying triggers and build a structured sleep hygiene plan.",
          "• Avoid over-the-counter sleep medications without medical advice.",
        ],
        high: [
          "Severe ongoing insomnia increases fatigue, memory strain, and cardiovascular load.",
          "• Please schedule a prompt consultation at Life Care's Neurology Department for targeted evaluation.",
        ],
      },
    },
    CARDIO_RISK: {
      vi: {
        low: [
          "Lối sống và các chỉ số tim mạch hiện tại của bạn đang ở nhóm nguy cơ thấp.",
          "• Tiếp tục duy trì chế độ ăn nhiều rau xanh, cá, ít muối và vận động tối thiểu 150 phút/tuần.",
          "• Nên kiểm tra sức khỏe tổng quát định kỳ 6–12 tháng/lần để giữ vững phong độ.",
        ],
        mild: [
          "Bạn có một vài yếu tố nguy cơ tim mạch nhẹ liên quan đến vận động, dinh dưỡng hoặc theo dõi huyết áp.",
          "• Giảm đồ chiên rán, ăn nhạt hơn (< 5g muối/ngày) và tăng cường đi bộ nhanh 30 phút mỗi ngày.",
          "• Nên làm xét nghiệm bộ mỡ máu, đường huyết lúc đói và đo huyết áp trong lần khám định kỳ tới.",
        ],
        moderate: [
          "Kết quả cho thấy nguy cơ tim mạch – chuyển hóa ở mức trung bình.",
          "• Khuyến nghị đặt lịch khám chuyên khoa Tim mạch hoặc đăng ký Gói Tầm Soát Tim Mạch & Đột Quỵ tại Life Care (điện tâm đồ ECG, siêu âm tim Doppler, bộ mỡ máu).",
          "• Kiểm soát nghiêm túc huyết áp, cân nặng và ngủ trước 23:00.",
        ],
        high: [
          "Bạn có nhiều yếu tố nguy cơ tim mạch cần được bác sĩ chuyên khoa đánh giá sớm.",
          "• Hãy đặt lịch khám ngay tại Khoa Tim mạch Life Care để đo ECG, siêu âm tim và kiểm tra mạch máu chuyên sâu.",
          "• Nếu có dấu hiệu đau thắt ngực, khó thở đột ngột hoặc choáng váng, hãy đến Khoa Cấp cứu 24/7 hoặc gọi 1900-2805 ngay lập tức.",
        ],
      },
      en: {
        low: [
          "Your current lifestyle and cardiovascular profile fall in the low-risk range.",
          "• Keep eating plenty of vegetables, fish, and low-sodium meals along with 150+ minutes of weekly exercise.",
          "• Schedule a routine check-up every 6–12 months to stay on track.",
        ],
        mild: [
          "You have a few mild modifiable cardiovascular risk factors.",
          "• Cut back on fried/salty foods (< 5g salt/day) and aim for 30 minutes of brisk walking daily.",
          "• Check your blood pressure, fasting glucose, and lipid panel at your next routine exam.",
        ],
        moderate: [
          "Your screening suggests moderate cardiovascular and metabolic risk.",
          "• We recommend booking a Cardiology visit or our Cardiovascular & Stroke Screening Package (ECG, Doppler echocardiography, full lipid panel).",
          "• Actively manage blood pressure, weight, and sleep before 11 PM.",
        ],
        high: [
          "Multiple cardiovascular risk factors were noted and merit timely specialist attention.",
          "• Please schedule a Cardiology appointment at Life Care for ECG, echocardiography, and comprehensive lab assessment.",
          "• If you ever feel sudden chest tightness, shortness of breath, or dizziness, seek 24/7 emergency care or call 1900-2805 immediately.",
        ],
      },
    },
    DIABETES_RISK: {
      vi: {
        low: [
          "Nguy cơ đái tháo đường tuýp 2 của bạn đang ở mức thấp.",
          "• Tiếp tục giữ cân nặng hợp lý, tăng cường rau xanh và duy trì vận động 30 phút mỗi ngày.",
        ],
        mild: [
          "Bạn có một số yếu tố nguy cơ chuyển hóa mức nhẹ.",
          "• Cắt giảm đồ uống có đường, tinh bột tinh chế và đi bộ nhẹ 15–20 phút sau bữa ăn tối.",
          "• Nên kiểm tra đường huyết lúc đói trong lần khám sức khỏe tổng quát định kỳ tới.",
        ],
        moderate: [
          "Nguy cơ rối loạn dung nạp đường huyết ở mức trung bình.",
          "• Khuyến nghị đặt lịch khám Nội tổng quát tại Life Care để làm xét nghiệm đường huyết lúc đói và chỉ số HbA1c.",
          "• Kết hợp điều chỉnh chế độ ăn ít chỉ số đường huyết (low-GI) và theo dõi vòng eo.",
        ],
        high: [
          "Bạn thuộc nhóm nguy cơ cao cần tầm soát đái tháo đường sớm.",
          "• Hãy đặt lịch khám chuyên khoa Nội tổng quát tại Life Care để xét nghiệm HbA1c, mỡ máu và nhận phác đồ dinh dưỡng cá nhân hóa.",
        ],
      },
      en: {
        low: [
          "Your estimated Type 2 diabetes risk is currently low.",
          "• Maintain a healthy weight, vegetable-rich meals, and 30 minutes of daily activity.",
        ],
        mild: [
          "A few mild metabolic risk factors were identified.",
          "• Cut back on sugary beverages and refined carbs, and try a 15-minute walk after dinner.",
          "• Include fasting blood glucose in your next routine check-up.",
        ],
        moderate: [
          "Your score places you in the moderate risk range for prediabetes or Type 2 diabetes.",
          "• We recommend scheduling a General Medicine visit at Life Care for fasting glucose and HbA1c testing.",
        ],
        high: [
          "Your screening indicates elevated diabetes risk that warrants early lab testing.",
          "• Please book a General Medicine consultation at Life Care for HbA1c, lipid profiling, and a tailored metabolic plan.",
        ],
      },
    },
    DIGESTIVE_GERD: {
      vi: {
        low: [
          "Các dấu hiệu trào ngược và tiêu hóa của bạn đang ở mức ổn định.",
          "• Tiếp tục ăn đúng giờ, nhai kỹ và tránh nằm ngay trong vòng 2–3 giờ sau bữa tối.",
        ],
        mild: [
          "Bạn đang có biểu hiện đầy bụng hoặc trào ngược dạ dày mức nhẹ.",
          "• Hạn chế đồ ăn quá cay, chua, chiên rán, cà phê khi đói và chia thành các bữa nhỏ vừa đủ.",
        ],
        moderate: [
          "Các triệu chứng dạ dày – trào ngược đang lặp lại ở mức trung bình.",
          "• Khuyến nghị đặt lịch khám chuyên khoa Tiêu hóa & Gan mật Life Care để kiểm tra vi khuẩn HP và đánh giá chỉ định nội soi NBI không đau.",
        ],
        high: [
          "Triệu chứng tiêu hóa kéo dài mức cao có thể ảnh hưởng giấc ngủ và niêm mạc dạ dày.",
          "• Hãy đặt lịch thăm khám sớm tại Khoa Tiêu hóa & Gan mật Life Care để bác sĩ kiểm tra chính xác và kê phác đồ điều trị dứt điểm.",
        ],
      },
      en: {
        low: [
          "Your digestive and reflux symptoms are minimal.",
          "• Keep eating on schedule and avoid lying down within 2–3 hours after dinner.",
        ],
        mild: [
          "You have mild acid reflux or bloating symptoms.",
          "• Limit spicy, acidic, and fried foods, avoid coffee on an empty stomach, and opt for smaller meals.",
        ],
        moderate: [
          "Recurring upper GI / reflux symptoms merit a specialist evaluation.",
          "• Consider booking a Gastroenterology visit at Life Care for H. pylori testing and NBI endoscopy guidance.",
        ],
        high: [
          "Frequent digestive discomfort may indicate active GERD or gastritis.",
          "• Please book a prompt consultation with Life Care's Gastroenterology Department for targeted care.",
        ],
      },
    },
    SPINE_POSTURE: {
      vi: {
        low: [
          "Cột sống và hệ cơ xương khớp của bạn đang trong trạng thái tốt.",
          "• Duy trì tư thế ngồi thẳng, giãn cơ 5 phút mỗi giờ và tập tăng sức mạnh cơ lõi đều đặn.",
        ],
        mild: [
          "Bạn có dấu hiệu căng mỏi cơ vùng cổ vai gáy hoặc thắt lưng mức nhẹ.",
          "• Điều chỉnh màn hình ngang tầm mắt, chườm ấm vùng cơ căng và tập các động tác kéo giãn nhẹ mỗi tối.",
        ],
        moderate: [
          "Các triệu chứng đau lưng, cứng khớp ở mức trung bình cần được theo dõi chuyên khoa.",
          "• Nên đặt lịch khám Khoa Cơ xương khớp & Cột sống Life Care để kiểm tra khớp, đo loãng xương DEXA hoặc chụp X-quang khi cần.",
        ],
        high: [
          "Tình trạng đau cột sống/khớp mức cao (đặc biệt nếu có tê lan tay chân) cần được bác sĩ đánh giá sớm.",
          "• Khuyến nghị đặt lịch trực tiếp tại Khoa Cơ xương khớp & Cột sống Life Care để chẩn đoán chính xác và tránh biến chứng chèn ép thần kinh.",
        ],
      },
      en: {
        low: [
          "Your spine and joint health appear strong and well-supported.",
          "• Keep good workstation posture, stretch every hour, and maintain regular core-strengthening exercises.",
        ],
        mild: [
          "Mild neck, shoulder, or lower back strain was noted.",
          "• Raise your monitor to eye level, take brief hourly stretch breaks, and incorporate gentle mobility work.",
        ],
        moderate: [
          "Moderate back or joint discomfort warrants an orthopedic review.",
          "• Book a consultation with Life Care's Orthopedics & Spine team for evaluation, X-ray, or DEXA screening.",
        ],
        high: [
          "Significant spine or joint pain (especially with radiating numbness) deserves prompt specialist evaluation.",
          "• Please schedule an appointment at Life Care's Orthopedics & Spine Department for thorough assessment.",
        ],
      },
    },
    RESPIRATORY_CHECK: {
      vi: {
        low: [
          "Hệ hô hấp của bạn đang hoạt động ổn định, ít dấu hiệu bất thường.",
          "• Đeo khẩu trang lọc bụi mịn khi ra đường, tập hít thở sâu và tiêm vắc xin cúm hằng năm.",
        ],
        mild: [
          "Đường hô hấp của bạn hơi nhạy cảm với thời tiết hoặc môi trường khói bụi.",
          "• Giữ ấm cổ họng, vệ sinh mũi bằng nước muối sinh lý và cải thiện thông thoáng không khí trong nhà.",
        ],
        moderate: [
          "Các dấu hiệu ho, hụt hơi lặp lại ở mức trung bình nên được kiểm tra chức năng phổi.",
          "• Khuyến nghị đặt lịch khám Khoa Hô hấp & Bệnh phổi Life Care để đo chức năng thông khí phổi và chụp X-quang tim phổi.",
        ],
        high: [
          "Triệu chứng hô hấp kéo dài mức cao cần bác sĩ chuyên khoa phổi thăm khám sớm.",
          "• Hãy đặt lịch khám ngay tại Khoa Hô hấp & Bệnh phổi Life Care để tầm soát hen phế quản, COPD hoặc viêm phổi mạn.",
        ],
      },
      en: {
        low: [
          "Your respiratory profile looks stable with minimal symptoms.",
          "• Wear a mask in dusty conditions, practice deep breathing, and stay current on annual flu shots.",
        ],
        mild: [
          "Your airways appear mildly sensitive to dust or weather changes.",
          "• Use gentle saline nasal rinses, keep indoor air clean, and avoid smoke exposure.",
        ],
        moderate: [
          "Recurring cough or shortness of breath merits a lung function check.",
          "• Consider booking a Pulmonology consultation at Life Care for spirometry and chest imaging.",
        ],
        high: [
          "Persistent high respiratory symptoms require timely specialist evaluation.",
          "• Please schedule a visit with Life Care's Pulmonology Department to screen for asthma, COPD, or chronic bronchitis.",
        ],
      },
    },
  };

  const specific = byTest[testKey]?.[isEn ? "en" : "vi"]?.[severity];
  const header = isEn
    ? `Assessment summary (${totalScore}/${maxScore} pts — ${healthLevel}):`
    : `Tóm tắt kết quả (${totalScore}/${maxScore} điểm — ${healthLevel}):`;
  const defaultBody = isEn
    ? [
        "Thank you for completing this health self-assessment.",
        "• Maintain balanced nutrition, regular physical activity, and 7–8 hours of sleep.",
        "• Share these results with a Life Care physician for personalized medical advice.",
      ]
    : [
        "Cảm ơn bạn đã hoàn thành bài đánh giá sức khỏe.",
        "• Duy trì dinh dưỡng cân bằng, vận động đều đặn và ngủ đủ 7–8 giờ mỗi ngày.",
        "• Trao đổi trực tiếp kết quả này với bác sĩ Life Care để được tư vấn cá nhân hóa.",
      ];
  const disclaimer = isEn
    ? "Note: This self-assessment is for screening and educational purposes only and does not replace a clinical diagnosis by a licensed physician."
    : "Lưu ý: Kết quả khảo sát chỉ mang tính sàng lọc tham khảo, không thay thế chẩn đoán y khoa trực tiếp từ bác sĩ.";

  return [header, ...(specific || defaultBody), disclaimer].join("\n\n");
}

async function getHealthAdvice(answers, scoreResult, questions, testKey, lang = "vi") {
  if (!PATH) {
    return buildFallbackAdvice(scoreResult, testKey, lang);
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const answerDetails = answers
      .map((answer, index) => {
        const question = questions.find((q) => Number(q.id) === Number(answer.question_id));
        const qText = question
          ? lang === "en"
            ? question.question_text_en || question.question_text
            : question.question_text
          : `#${index + 1}`;
        return `${qText} → ${answer.option_text || ""}`;
      })
      .join("\n");

    const prompt =
      lang === "en"
        ? `Provide concise, empathetic wellness guidance in English based on this health screening:\n- Score: ${scoreResult.totalScore}/${scoreResult.maxScore} (${scoreResult.percentage}%)\n- Level: ${scoreResult.healthLevel}\nDetails:\n${answerDetails}`
        : `Hãy nhận xét tổng điểm, tỷ lệ, mức độ sức khỏe bên dưới và đưa ra lời khuyên hữu ích, ngắn gọn bằng tiếng Việt:\n- Tổng điểm: ${scoreResult.totalScore}/${scoreResult.maxScore} (${scoreResult.percentage}%)\n- Mức độ: ${scoreResult.healthLevel}\nChi tiết:\n${answerDetails}`;

    const aiResponse = await fetch(`${PATH}/generate_stream_question`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
      signal: controller.signal,
    });
    if (!aiResponse.ok) {
      return buildFallbackAdvice(scoreResult, testKey, lang);
    }
    const aiText = (await aiResponse.text()).trim();
    return aiText || buildFallbackAdvice(scoreResult, testKey, lang);
  } catch (error) {
    logger.warn("Fallback health advice used:", error.message);
    return buildFallbackAdvice(scoreResult, testKey, lang);
  } finally {
    clearTimeout(timer);
  }
}

const getSpecialtyNameMap = async (lang = "vi") => {
  const rows = await db.Specialty_Translation.findAll({
    attributes: ["specialtyId", "lang", "name"],
  });
  const byId = new Map();
  for (const r of rows) {
    const key = String(r.specialtyId);
    if (!byId.has(key)) byId.set(key, {});
    byId.get(key)[r.lang] = r.name;
  }
  const out = new Map();
  for (const [k, v] of byId.entries()) {
    out.set(k, v[lang] || v.vi || v.en || "");
  }
  return out;
};

const localizeQuestion = (qRaw, lang = "vi") => {
  const q = typeof qRaw.get === "function" ? qRaw.get({ plain: true }) : qRaw;
  const isEn = lang === "en";
  return {
    ...q,
    question_text: isEn && q.question_text_en ? q.question_text_en : q.question_text,
    question_text_vi: q.question_text,
    question_text_en: q.question_text_en || null,
    options: (q.options || []).map((opt) => ({
      ...opt,
      option_text: isEn && opt.option_text_en ? opt.option_text_en : opt.option_text,
      option_text_vi: opt.option_text,
      option_text_en: opt.option_text_en || null,
    })),
  };
};

const submitAssessment = async (data) => {
  const { userId, category_question_id, testKey, answers, lang = "vi" } = data;
  if (!userId || !category_question_id || !Array.isArray(answers) || !answers.length) {
    return { errCode: 1, errMessage: "Missing parameter" };
  }

  const [category, questions] = await Promise.all([
    db.Category_Question.findByPk(category_question_id),
    db.Question.findAll({
      where: { category_question_id, is_active: true },
      include: [{ model: db.QuestionOption, as: "options" }],
      order: QUESTION_ORDER,
      raw: false,
      nest: true,
    }),
  ]);

  const effectiveTestKey = testKey || (category ? category.description : "");
  const questionsForScore = questions.map((qRaw) => {
    const q = qRaw.get({ plain: true });
    return {
      id: q.id,
      question_text: q.question_text,
      question_text_en: q.question_text_en,
      options: (q.options || []).map((opt) => ({
        id: opt.id,
        option_text: opt.option_text,
        option_text_en: opt.option_text_en,
        score: opt.score,
      })),
      category_question_id,
    };
  });

  const scoreResult = calculateScore(answers, questionsForScore, effectiveTestKey, lang);
  const aiAdvice = await getHealthAdvice(answers, scoreResult, questionsForScore, effectiveTestKey, lang);

  let assessment = null;
  if (db.HealthAssessment) {
    const owner = await assessmentOwner(userId);
    assessment = await db.HealthAssessment.create({
      ...owner,
      total_score: scoreResult.totalScore,
      max_score: scoreResult.maxScore,
      percentage: scoreResult.percentage,
      health_level: scoreResult.healthLevel,
      answers,
      ai_advice: aiAdvice,
      completed_at: new Date(),
    });
  }

  let recommendedSpecialty = null;
  if (category && category.recommended_specialty_id) {
    const spMap = await getSpecialtyNameMap(lang);
    recommendedSpecialty = {
      id: Number(category.recommended_specialty_id),
      name: spMap.get(String(category.recommended_specialty_id)) || "",
    };
  }

  return {
    errCode: 0,
    errMessage: "ok",
    assessmentId: assessment ? assessment.id : null,
    score: scoreResult,
    advice: aiAdvice,
    recommendedSpecialty,
  };
};

const getAllCategoryQuestions = async (lang = "vi") => {
  const isEn = lang === "en";
  const [rows, spMap] = await Promise.all([
    db.Category_Question.findAll({
      where: { is_active: true },
      include: [
        {
          model: db.Question,
          as: "questions",
          where: { is_active: true },
          required: false,
          include: [{ model: db.QuestionOption, as: "options" }],
        },
      ],
      order: [
        ["id", "ASC"],
        [{ model: db.Question, as: "questions" }, "sortOrder", "ASC"],
        [{ model: db.Question, as: "questions" }, "id", "ASC"],
        [{ model: db.Question, as: "questions" }, { model: db.QuestionOption, as: "options" }, "sortOrder", "ASC"],
        [{ model: db.Question, as: "questions" }, { model: db.QuestionOption, as: "options" }, "id", "ASC"],
      ],
      raw: false,
      nest: true,
    }),
    getSpecialtyNameMap(lang),
  ]);

  const data = rows.map((catRaw) => {
    const cat = catRaw.get({ plain: true });
    const recId = cat.recommended_specialty_id ? Number(cat.recommended_specialty_id) : null;
    return {
      ...cat,
      title: isEn && cat.title_en ? cat.title_en : cat.title,
      title_vi: cat.title,
      title_en: cat.title_en || null,
      summary: isEn ? cat.summary_en || cat.summary_vi || "" : cat.summary_vi || "",
      recommendedSpecialty: recId
        ? { id: recId, name: spMap.get(String(recId)) || "" }
        : null,
      questions: (cat.questions || []).map((q) => localizeQuestion(q, lang)),
    };
  });

  return { errMessage: "ok", errCode: 0, data };
};

const getQuestionsByCategory = async (category_question_id, lang = "vi") => {
  if (!category_question_id) {
    return { errCode: 1, errMessage: "Missing parameter" };
  }
  const isEn = lang === "en";
  const [category, rows, spMap] = await Promise.all([
    db.Category_Question.findByPk(category_question_id),
    db.Question.findAll({
      where: { category_question_id, is_active: true },
      include: [{ model: db.QuestionOption, as: "options" }],
      order: QUESTION_ORDER,
      raw: false,
      nest: true,
    }),
    getSpecialtyNameMap(lang),
  ]);

  const recId = category && category.recommended_specialty_id ? Number(category.recommended_specialty_id) : null;
  const meta = category
    ? {
        id: category.id,
        title: isEn && category.title_en ? category.title_en : category.title,
        testKey: category.description || "",
        summary: isEn ? category.summary_en || category.summary_vi || "" : category.summary_vi || "",
        icon: category.icon || "heart-pulse",
        recommendedSpecialty: recId ? { id: recId, name: spMap.get(String(recId)) || "" } : null,
      }
    : null;

  return {
    errMessage: "ok",
    errCode: 0,
    meta,
    data: rows.map((q) => localizeQuestion(q, lang)),
  };
};

const createNewCategoryQuestion = async (data) => {
  if (!data.title) return { errCode: 1, errMessage: "Missing parameter" };
  const [category] = await db.Category_Question.findOrCreate({
    where: { title: data.title },
    defaults: {
      title: data.title,
      title_en: data.title_en || null,
      description: data.description || "",
      summary_vi: data.summary_vi || null,
      summary_en: data.summary_en || null,
      icon: data.icon || null,
      recommended_specialty_id: data.recommended_specialty_id || null,
    },
  });
  return { errCode: 0, errMessage: "ok", data: category };
};

const createNewQuestion = async (data) => {
  if (!data.question_text || !data.category_question_id || !data.options) {
    return { errCode: 1, errMessage: "Missing parameter" };
  }
  const questionId = await db.sequelize.transaction(async (transaction) => {
    const last = await db.Question.max("sortOrder", {
      where: { category_question_id: data.category_question_id },
      transaction,
    });
    const newQuestion = await db.Question.create(
      {
        question_text: data.question_text,
        question_text_en: data.question_text_en || null,
        category_question_id: data.category_question_id,
        sortOrder: (Number(last) || 0) + 1,
        is_active: data.is_active !== undefined ? data.is_active : true,
      },
      { transaction }
    );
    if (data.options && data.options.length > 0) {
      const optionsToCreate = data.options.map((opt, idx) => ({
        question_id: newQuestion.id,
        option_text: opt.option_text,
        option_text_en: opt.option_text_en || null,
        score: opt.score,
        sortOrder: idx + 1,
      }));
      await db.QuestionOption.bulkCreate(optionsToCreate, { transaction });
    }
    return newQuestion.id;
  });
  return { errCode: 0, errMessage: "ok", questionId };
};

const editQuestion = async (data) => {
  if (!data.id || !data.question_text || !data.category_question_id) {
    return { errCode: 1, errMessage: "Missing parameter" };
  }
  await db.sequelize.transaction(async (transaction) => {
    await db.Question.update(
      {
        question_text: data.question_text,
        question_text_en: data.question_text_en !== undefined ? data.question_text_en : undefined,
        category_question_id: data.category_question_id,
        is_active: data.is_active,
      },
      { where: { id: data.id }, transaction }
    );
    await db.QuestionOption.destroy({ where: { question_id: data.id }, transaction });
    if (data.options && data.options.length > 0) {
      const optionsToCreate = data.options.map((opt, idx) => ({
        question_id: data.id,
        option_text: opt.option_text,
        option_text_en: opt.option_text_en || null,
        score: opt.score,
        sortOrder: idx + 1,
      }));
      await db.QuestionOption.bulkCreate(optionsToCreate, { transaction });
    }
  });
  return { errCode: 0, errMessage: "ok" };
};

const getQuestionById = async (id) => {
  if (!id) return { errCode: 1, errMessage: "Missing parameter" };
  const data = await db.Question.findOne({
    where: { id },
    include: [{ model: db.QuestionOption, as: "options" }],
    order: QUESTION_ORDER,
    raw: false,
    nest: true,
  });
  return { errMessage: "ok", errCode: 0, data };
};

const deleteQuestion = async (id) => {
  if (!id) return { errCode: 1, errMessage: "Missing parameter" };
  await db.sequelize.transaction(async (transaction) => {
    await db.QuestionOption.destroy({ where: { question_id: id }, transaction });
    await db.Question.destroy({ where: { id }, transaction });
  });
  return { errCode: 0, errMessage: "ok" };
};

const getAllQuestions = async () => {
  const data = await db.Question.findAll({
    include: [{ model: db.QuestionOption, as: "options" }],
    order: [["category_question_id", "ASC"], ...QUESTION_ORDER],
    raw: false,
    nest: true,
  });
  return { errMessage: "ok", errCode: 0, data };
};

const assessmentOf = (row) => ({
  id: row.id,
  user_id: row.user_id !== null && row.user_id !== undefined ? String(row.user_id) : row.guest_key,
  total_score: row.total_score,
  max_score: row.max_score,
  percentage: Number(row.percentage),
  health_level: row.health_level,
  answers: row.answers,
  ai_advice: row.ai_advice,
  completed_at: row.completed_at,
  createdAt: row.createdAt,
  updatedAt: row.updatedAt,
});

const getAssessmentHistoryById = async (userId, limit) => {
  if (!userId) return { errCode: 1, errMessage: "Missing parameter" };
  const owner = await assessmentOwner(userId);
  const where = owner.user_id !== null ? { user_id: owner.user_id } : { guest_key: owner.guest_key };
  const lim = parseInt(limit, 10);
  const rows = await db.HealthAssessment.findAll({
    where,
    order: [
      ["createdAt", "DESC"],
      ["id", "DESC"],
    ],
    ...(lim > 0 ? { limit: lim } : {}),
  });
  return { errMessage: "ok", errCode: 0, data: rows.map(assessmentOf) };
};

const getAssessmentDetailById = async (id) => {
  if (!id) return { errCode: 1, errMessage: "Missing parameter" };
  const row = await db.HealthAssessment.findOne({ where: { id } });
  if (!row) return { errCode: 2, errMessage: "Assessment not found" };
  return { errMessage: "ok", errCode: 0, data: assessmentOf(row) };
};

module.exports = {
  submitAssessment,
  getAllQuestions,
  getAllCategoryQuestions,
  getQuestionsByCategory,
  createNewCategoryQuestion,
  createNewQuestion,
  editQuestion,
  getQuestionById,
  deleteQuestion,
  getAssessmentHistoryById,
  getAssessmentDetailById,
};
