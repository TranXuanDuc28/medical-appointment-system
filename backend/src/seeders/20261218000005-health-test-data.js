"use strict";

/**
 * Seed 4 bộ bài test sàng lọc sức khỏe song ngữ (vi / en) vào DB:
 *   1. PHQ_9       — Sàng lọc Trầm cảm (9 câu, chuẩn y khoa)
 *   2. GAD_7       — Đánh giá Rối loạn Lo âu & Căng thẳng (7 câu, chuẩn y khoa)
 *   3. SLEEP_ISI   — Chỉ số Mất ngủ & Chất lượng Giấc ngủ ISI (7 câu, chuẩn y khoa)
 *   4. CARDIO_RISK — Đánh giá Nguy cơ Tim mạch & Lối sống (8 câu)
 * Idempotent: kiểm tra theo description (testKey) trước khi chèn.
 */

const FREQ_4_OPTS = [
  { vi: "Không bao giờ (0 ngày)", en: "Not at all (0 days)", score: 0 },
  { vi: "Vài ngày trong 2 tuần qua", en: "Several days", score: 1 },
  { vi: "Hơn một nửa số ngày", en: "More than half the days", score: 2 },
  { vi: "Gần như mỗi ngày", en: "Nearly every day", score: 3 },
];

const ISI_SEVERITY_OPTS = [
  { vi: "Không hề gặp phải", en: "None", score: 0 },
  { vi: "Mức độ nhẹ", en: "Mild", score: 1 },
  { vi: "Mức độ trung bình", en: "Moderate", score: 2 },
  { vi: "Mức độ nặng", en: "Severe", score: 3 },
  { vi: "Rất nặng", en: "Very severe", score: 4 },
];

const TESTS = [
  {
    testKey: "PHQ_9",
    icon: "brain",
    recommendedSpecialtyVi: "Thần kinh & Đột quỵ",
    titleVi: "Sàng Lọc Trầm Cảm (PHQ-9)",
    titleEn: "Depression Screening (PHQ-9)",
    summaryVi:
      "Thang đo PHQ-9 gồm 9 câu hỏi chuẩn quốc tế giúp đánh giá mức độ suy giảm khí sắc và dấu hiệu trầm cảm trong 2 tuần gần đây.",
    summaryEn:
      "The clinically validated 9-item PHQ-9 questionnaire evaluates mood changes and depressive symptoms over the past 2 weeks.",
    questions: [
      {
        vi: "Ít hứng thú hoặc không còn thấy vui khi làm các hoạt động thường ngày?",
        en: "Little interest or pleasure in doing things you normally enjoy?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cảm thấy buồn bã, chán nản hoặc tuyệt vọng?",
        en: "Feeling down, depressed, or hopeless?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Khó vào giấc ngủ, ngủ không sâu giấc hoặc ngủ quá nhiều?",
        en: "Trouble falling or staying asleep, or sleeping too much?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cảm thấy mệt mỏi kéo dài hoặc thiếu năng lượng ngay cả khi nghỉ ngơi?",
        en: "Feeling tired or having little energy even after resting?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Ăn uống kém ngon miệng hoặc ăn quá nhiều bất thường?",
        en: "Poor appetite or overeating?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cảm thấy tồi tệ về bản thân, tự trách mình là người thất bại?",
        en: "Feeling bad about yourself — or feeling like a failure?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Khó tập trung vào công việc, học tập hoặc khi đọc sách, xem tivi?",
        en: "Trouble concentrating on tasks, reading, or work?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Đi lại, nói chuyện chậm chạp bất thường hoặc ngược lại bồn chồn, đứng ngồi không yên?",
        en: "Moving or speaking noticeably slowly — or feeling unusually restless and fidgety?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cảm thấy bế tắc kéo dài hoặc có suy nghĩ tiêu cực muốn buông xuôi?",
        en: "Persistent feelings of overwhelm or negative thoughts about giving up?",
        options: FREQ_4_OPTS,
      },
    ],
  },
  {
    testKey: "GAD_7",
    icon: "activity",
    recommendedSpecialtyVi: "Thần kinh & Đột quỵ",
    titleVi: "Đánh Giá Lo Âu & Căng Thẳng (GAD-7)",
    titleEn: "Anxiety & Stress Screening (GAD-7)",
    summaryVi:
      "Bộ câu hỏi GAD-7 gồm 7 câu đánh giá nhanh mức độ căng thẳng thần kinh, lo âu kéo dài và khả năng thư giãn tinh thần.",
    summaryEn:
      "The 7-item GAD-7 scale quickly screens for generalized anxiety, persistent tension, and difficulty relaxing.",
    questions: [
      {
        vi: "Cảm thấy bồn chồn, lo lắng hoặc căng thẳng thần kinh?",
        en: "Feeling nervous, anxious, or on edge?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Không thể dừng lại hoặc kiểm soát được những suy nghĩ lo âu?",
        en: "Not being able to stop or control worrying?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Lo lắng quá mức về nhiều vấn đề khác nhau trong cuộc sống?",
        en: "Worrying too much about different things?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Khó thư giãn hoặc thả lỏng cơ thể sau giờ làm việc?",
        en: "Having trouble relaxing after work or daily activities?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bồn chồn đến mức khó ngồi yên một chỗ?",
        en: "Being so restless that it is hard to sit still?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Trở nên dễ bực bội, cáu gắt hoặc mất kiên nhẫn hơn bình thường?",
        en: "Becoming easily annoyed or irritable?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cảm thấy bất an như thể sắp có điều không hay xảy ra?",
        en: "Feeling afraid as if something awful might happen?",
        options: FREQ_4_OPTS,
      },
    ],
  },
  {
    testKey: "SLEEP_ISI",
    icon: "moon",
    recommendedSpecialtyVi: "Thần kinh & Đột quỵ",
    titleVi: "Đánh Giá Chất Lượng Giấc Ngủ (ISI)",
    titleEn: "Insomnia & Sleep Quality Index (ISI)",
    summaryVi:
      "Chỉ số ISI 7 câu đo lường mức độ khó ngủ, thức giấc giữa đêm và ảnh hưởng của rối loạn giấc ngủ tới sinh hoạt ban ngày.",
    summaryEn:
      "The 7-item Insomnia Severity Index (ISI) measures sleep onset difficulty, night awakenings, and daytime fatigue.",
    questions: [
      {
        vi: "Bạn có gặp khó khăn khi bắt đầu đi vào giấc ngủ vào buổi tối không?",
        en: "Difficulty falling asleep at night?",
        options: ISI_SEVERITY_OPTS,
      },
      {
        vi: "Bạn có thường xuyên tỉnh giấc giữa đêm và khó ngủ lại không?",
        en: "Difficulty staying asleep through the night?",
        options: ISI_SEVERITY_OPTS,
      },
      {
        vi: "Bạn có bị thức dậy quá sớm vào sáng sớm dù vẫn còn buồn ngủ không?",
        en: "Problems waking up too early in the morning?",
        options: ISI_SEVERITY_OPTS,
      },
      {
        vi: "Mức độ không hài lòng của bạn với chất lượng giấc ngủ hiện tại?",
        en: "How dissatisfied are you with your current sleep pattern?",
        options: [
          { vi: "Rất hài lòng", en: "Very satisfied", score: 0 },
          { vi: "Hài lòng", en: "Satisfied", score: 1 },
          { vi: "Bình thường", en: "Moderately satisfied", score: 2 },
          { vi: "Không hài lòng", en: "Dissatisfied", score: 3 },
          { vi: "Rất không hài lòng", en: "Very dissatisfied", score: 4 },
        ],
      },
      {
        vi: "Vấn đề giấc ngủ có ảnh hưởng tới hiệu suất làm việc, trí nhớ hoặc tâm trạng ban ngày không?",
        en: "To what extent does your sleep problem interfere with daily functioning?",
        options: [
          { vi: "Không ảnh hưởng", en: "Not at all interfering", score: 0 },
          { vi: "Ảnh hưởng rất ít", en: "A little", score: 1 },
          { vi: "Ảnh hưởng vừa phải", en: "Somewhat", score: 2 },
          { vi: "Ảnh hưởng nhiều", en: "Much", score: 3 },
          { vi: "Ảnh hưởng rất nghiêm trọng", en: "Very much interfering", score: 4 },
        ],
      },
      {
        vi: "Người xung quanh có nhận thấy bạn mệt mỏi, thiếu ngủ làm giảm chất lượng cuộc sống không?",
        en: "How noticeable to others do you think your sleep problem is?",
        options: [
          { vi: "Không hề nhận thấy", en: "Not at all noticeable", score: 0 },
          { vi: "Hơi nhận thấy", en: "A little", score: 1 },
          { vi: "Nhận thấy khá rõ", en: "Somewhat", score: 2 },
          { vi: "Rất rõ ràng", en: "Much", score: 3 },
          { vi: "Cực kỳ rõ ràng", en: "Very much noticeable", score: 4 },
        ],
      },
      {
        vi: "Bạn cảm thấy lo lắng hoặc khó chịu đến mức nào về tình trạng giấc ngủ hiện tại?",
        en: "How worried or distressed are you about your current sleep problem?",
        options: [
          { vi: "Không lo lắng", en: "Not at all worried", score: 0 },
          { vi: "Hơi lo lắng", en: "A little", score: 1 },
          { vi: "Lo lắng vừa phải", en: "Somewhat", score: 2 },
          { vi: "Khá lo lắng", en: "Much", score: 3 },
          { vi: "Rất lo lắng", en: "Very much worried", score: 4 },
        ],
      },
    ],
  },
  {
    testKey: "CARDIO_RISK",
    icon: "heart-pulse",
    recommendedSpecialtyVi: "Tim mạch",
    titleVi: "Đánh Giá Nguy Cơ Tim Mạch & Lối Sống",
    titleEn: "Cardiovascular & Lifestyle Risk Check",
    summaryVi:
      "8 câu hỏi tầm soát thói quen vận động, huyết áp, dinh dưỡng và yếu tố nguy cơ tim mạch – chuyển hóa thường gặp.",
    summaryEn:
      "An 8-question lifestyle and cardiovascular risk assessment covering blood pressure, exercise, diet, and family history.",
    questions: [
      {
        vi: "Tần suất vận động thể lực ít nhất 30 phút (đi bộ nhanh, chạy bộ, bơi, đạp xe) mỗi tuần của bạn?",
        en: "How often do you do at least 30 minutes of moderate exercise per week?",
        options: [
          { vi: "Từ 5 buổi/tuần trở lên", en: "5 or more days per week", score: 0 },
          { vi: "3 – 4 buổi/tuần", en: "3–4 days per week", score: 1 },
          { vi: "1 – 2 buổi/tuần", en: "1–2 days per week", score: 2 },
          { vi: "Hầu như không vận động", en: "Rarely or never exercise", score: 3 },
        ],
      },
      {
        vi: "Tình trạng huyết áp gần đây nhất của bạn như thế nào?",
        en: "What was your most recent blood pressure reading?",
        options: [
          { vi: "Bình thường (< 120/80 mmHg)", en: "Normal (< 120/80 mmHg)", score: 0 },
          { vi: "Hơi cao (120–139 / 80–89 mmHg)", en: "Elevated (120–139 / 80–89 mmHg)", score: 1 },
          { vi: "Không đo trong hơn 1 năm qua", en: "Not checked in over a year", score: 2 },
          { vi: "Cao (≥ 140/90 mmHg) hoặc đang dùng thuốc huyết áp", en: "High (≥ 140/90 mmHg) or on BP medication", score: 3 },
        ],
      },
      {
        vi: "Thói quen sử dụng thuốc lá hoặc tiếp xúc khói thuốc lá của bạn?",
        en: "Do you smoke or experience regular secondhand smoke exposure?",
        options: [
          { vi: "Không hút thuốc và không tiếp xúc khói thuốc", en: "Never smoked, no exposure", score: 0 },
          { vi: "Đã bỏ thuốc trên 1 năm", en: "Quit more than 1 year ago", score: 1 },
          { vi: "Thỉnh thoảng hút hoặc thường xuyên hít khói thuốc thụ động", en: "Occasional or secondhand exposure", score: 2 },
          { vi: "Hút thuốc lá hằng ngày", en: "Daily smoker", score: 3 },
        ],
      },
      {
        vi: "Chế độ ăn hằng ngày của bạn có nhiều đồ chiên rán, thức ăn nhanh hoặc ăn mặn không?",
        en: "How often do you consume fried, processed, or high-sodium foods?",
        options: [
          { vi: "Rất ít, ưu tiên rau xanh, cá và ăn nhạt", en: "Rarely — mostly vegetables, fish, low salt", score: 0 },
          { vi: "Thỉnh thoảng 1–2 bữa/tuần", en: "1–2 meals per week", score: 1 },
          { vi: "Khá thường xuyên (3–5 bữa/tuần)", en: "3–5 meals per week", score: 2 },
          { vi: "Hầu như hằng ngày", en: "Almost every day", score: 3 },
        ],
      },
      {
        vi: "Bạn có thường xuyên bị tức ngực nhẹ, hụt hơi hoặc tim đập nhanh khi gắng sức nhẹ không?",
        en: "Do you experience chest tightness, shortness of breath, or palpitations on light exertion?",
        options: [
          { vi: "Không bao giờ", en: "Never", score: 0 },
          { vi: "Hiếm khi (chỉ khi rất mệt)", en: "Rarely (only when exhausted)", score: 1 },
          { vi: "Thỉnh thoảng vài lần mỗi tháng", en: "A few times a month", score: 2 },
          { vi: "Thường xuyên hằng tuần", en: "Frequently every week", score: 3 },
        ],
      },
      {
        vi: "Chỉ số mỡ máu hoặc đường huyết gần đây của bạn có bất thường không?",
        en: "Have you had elevated cholesterol or blood glucose in recent lab tests?",
        options: [
          { vi: "Hoàn toàn bình thường", en: "Completely normal", score: 0 },
          { vi: "Chưa kiểm tra trong hơn 1 năm", en: "Not tested in over a year", score: 1 },
          { vi: "Hơi cao ở mức ranh giới", en: "Borderline elevated", score: 2 },
          { vi: "Đã được chẩn đoán rối loạn mỡ máu hoặc đái tháo đường", en: "Diagnosed dyslipidemia or diabetes", score: 3 },
        ],
      },
      {
        vi: "Gia đình bạn (bố mẹ, anh chị em ruột) có ai bị bệnh tim mạch hoặc đột quỵ sớm không?",
        en: "Does anyone in your immediate family have a history of heart disease or early stroke?",
        options: [
          { vi: "Không có", en: "No family history", score: 0 },
          { vi: "Không rõ", en: "Not sure", score: 1 },
          { vi: "Có người thân bị ở tuổi trên 65", en: "Yes, after age 65", score: 2 },
          { vi: "Có người thân bị sớm trước 60 tuổi", en: "Yes, before age 60", score: 3 },
        ],
      },
      {
        vi: "Mức độ căng thẳng công việc và thói quen thức khuya của bạn trong 3 tháng gần đây?",
        en: "How would you rate your work stress and late-night habits over the past 3 months?",
        options: [
          { vi: "Cân bằng tốt, ngủ trước 23h", en: "Well balanced, asleep before 11 PM", score: 0 },
          { vi: "Đôi khi bận rộn và thức khuya", en: "Occasionally busy and up late", score: 1 },
          { vi: "Thường xuyên căng thẳng, ngủ dưới 6 giờ/đêm", en: "Frequently stressed, under 6 hrs sleep", score: 2 },
          { vi: "Căng thẳng kéo dài kèm mệt mỏi triền miên", en: "Chronic high stress and exhaustion", score: 3 },
        ],
      },
    ],
  },
  {
    testKey: "DIABETES_RISK",
    icon: "droplets",
    recommendedSpecialtyVi: "Nội tổng quát",
    titleVi: "Sàng Lọc Nguy Cơ Đái Tháo Đường Tuýp 2",
    titleEn: "Type 2 Diabetes Risk Screening (FINDRISC)",
    summaryVi:
      "8 câu hỏi theo mô hình FINDRISC đánh giá nguy cơ rối loạn đường huyết và đái tháo đường dựa trên cân nặng, dinh dưỡng, vận động và tiền sử.",
    summaryEn:
      "An 8-question FINDRISC-based screening estimating Type 2 diabetes risk from weight, diet, physical activity, and family history.",
    questions: [
      {
        vi: "Độ tuổi hiện tại của bạn nằm trong nhóm nào?",
        en: "Which age group are you currently in?",
        options: [
          { vi: "Dưới 35 tuổi", en: "Under 35 years", score: 0 },
          { vi: "Từ 35 – 44 tuổi", en: "35–44 years", score: 1 },
          { vi: "Từ 45 – 54 tuổi", en: "45–54 years", score: 2 },
          { vi: "Từ 55 tuổi trở lên", en: "55 years or older", score: 3 },
        ],
      },
      {
        vi: "Chỉ số BMI hoặc tình trạng cân nặng của bạn hiện nay?",
        en: "How would you describe your current BMI or body weight?",
        options: [
          { vi: "Cân đối (BMI < 23)", en: "Normal (BMI < 23)", score: 0 },
          { vi: "Hơi thừa cân (BMI 23 – 24.9)", en: "Slightly overweight (BMI 23–24.9)", score: 1 },
          { vi: "Thừa cân rõ / Béo bụng (BMI 25 – 29.9)", en: "Overweight / Abdominal fat (BMI 25–29.9)", score: 2 },
          { vi: "Béo phì (BMI ≥ 30)", en: "Obese (BMI ≥ 30)", score: 3 },
        ],
      },
      {
        vi: "Tần suất bạn ăn rau xanh và trái cây tươi mỗi tuần?",
        en: "How often do you eat fresh vegetables and fruits?",
        options: [
          { vi: "Hằng ngày trong hầu hết các bữa ăn", en: "Every day with most meals", score: 0 },
          { vi: "4 – 5 ngày/tuần", en: "4–5 days per week", score: 1 },
          { vi: "2 – 3 ngày/tuần", en: "2–3 days per week", score: 2 },
          { vi: "Rất ít hoặc hầu như không ăn", en: "Rarely or almost never", score: 3 },
        ],
      },
      {
        vi: "Bạn có thường xuyên uống trà sữa, nước ngọt có gas hoặc ăn đồ ngọt không?",
        en: "How often do you consume sugary drinks, milk tea, or sweets?",
        options: [
          { vi: "Hầu như không dùng", en: "Almost never", score: 0 },
          { vi: "1 – 2 lần/tuần", en: "1–2 times per week", score: 1 },
          { vi: "3 – 5 lần/tuần", en: "3–5 times per week", score: 2 },
          { vi: "Gần như mỗi ngày", en: "Nearly every day", score: 3 },
        ],
      },
      {
        vi: "Bạn có từng được phát hiện đường huyết cao khi khám định kỳ hoặc mang thai không?",
        en: "Have you ever been told your blood sugar was high during a check-up or pregnancy?",
        options: [
          { vi: "Chưa bao giờ", en: "Never", score: 0 },
          { vi: "Chưa từng xét nghiệm đường huyết", en: "Never had a blood glucose test", score: 1 },
          { vi: "Có một lần ở mức ranh giới", en: "Once at borderline level", score: 2 },
          { vi: "Có, đã từng được bác sĩ cảnh báo đường huyết cao", en: "Yes, previously flagged as high", score: 3 },
        ],
      },
      {
        vi: "Bạn có hay gặp tình trạng khát nước nhiều, tiểu đêm nhiều lần hoặc nhanh đói bất thường?",
        en: "Do you notice frequent thirst, nighttime urination, or unusual hunger?",
        options: [
          { vi: "Không hề có", en: "Not at all", score: 0 },
          { vi: "Rất hiếm khi", en: "Very rarely", score: 1 },
          { vi: "Thỉnh thoảng vài lần mỗi tuần", en: "A few times a week", score: 2 },
          { vi: "Thường xuyên hằng ngày", en: "Almost daily", score: 3 },
        ],
      },
      {
        vi: "Mức độ vận động thể chất ít nhất 30 phút mỗi ngày của bạn?",
        en: "How regularly do you get at least 30 minutes of physical activity?",
        options: [
          { vi: "Hầu như mỗi ngày", en: "Almost every day", score: 0 },
          { vi: "3 – 4 ngày/tuần", en: "3–4 days per week", score: 1 },
          { vi: "1 – 2 ngày/tuần", en: "1–2 days per week", score: 2 },
          { vi: "Ngồi nhiều, hầu như không tập luyện", en: "Mostly sedentary, rarely exercise", score: 3 },
        ],
      },
      {
        vi: "Trong gia đình bạn có ai mắc bệnh đái tháo đường không?",
        en: "Does anyone in your family have diabetes?",
        options: [
          { vi: "Không có ai", en: "No family history", score: 0 },
          { vi: "Không rõ", en: "Not sure", score: 1 },
          { vi: "Có họ hàng (ông bà, cô chú, bác)", en: "Yes — extended relatives", score: 2 },
          { vi: "Có bố mẹ hoặc anh chị em ruột", en: "Yes — parent or sibling", score: 3 },
        ],
      },
    ],
  },
  {
    testKey: "DIGESTIVE_GERD",
    icon: "pill",
    recommendedSpecialtyVi: "Tiêu hóa & Gan mật",
    titleVi: "Đánh Giá Trào Ngược Dạ Dày & Tiêu Hóa",
    titleEn: "Acid Reflux & Digestive Health Check (GerdQ)",
    summaryVi:
      "7 câu hỏi tầm soát trào ngược dạ dày thực quản (GERD), viêm loét dạ dày và rối loạn tiêu hóa ảnh hưởng đến bữa ăn và giấc ngủ.",
    summaryEn:
      "A 7-question screening for acid reflux (GERD), gastritis, and digestive symptoms affecting your meals and sleep.",
    questions: [
      {
        vi: "Trong 2 tuần qua, bạn có bị cảm giác nóng rát sau xương ức (ợ nóng) không?",
        en: "Over the past 2 weeks, how often have you had a burning feeling behind your breastbone (heartburn)?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có bị ợ chua, ợ trớ thức ăn hoặc dịch vị lên cổ họng sau khi ăn không?",
        en: "Have you experienced sour acid regurgitation or stomach contents rising into your throat?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có bị đau âm ỉ hoặc cồn cào vùng thượng vị (trên rốn) khi đói hoặc sau ăn không?",
        en: "Do you feel dull pain or gnawing discomfort in your upper abdomen when hungry or after eating?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có thường xuyên bị đầy bụng, chướng hơi hoặc ăn nhanh no không?",
        en: "Do you frequently feel bloated, gassy, or overly full after normal meals?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Các triệu chứng ợ nóng, đau dạ dày có làm bạn khó ngủ hoặc thức giấc ban đêm không?",
        en: "Do heartburn or stomach symptoms disturb your sleep at night?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có cảm giác buồn nôn, đắng miệng buổi sáng hoặc vướng họng kéo dài không?",
        en: "Do you experience morning bitter taste, nausea, or a persistent lump-in-throat sensation?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Tần suất bạn phải dùng thuốc giảm acid dạ dày (thuốc chữ P, omeprazole...) để dễ chịu hơn?",
        en: "How often have you taken over-the-counter antacids or acid reducers for relief?",
        options: FREQ_4_OPTS,
      },
    ],
  },
  {
    testKey: "SPINE_POSTURE",
    icon: "bone",
    recommendedSpecialtyVi: "Cơ xương khớp & Cột sống",
    titleVi: "Đánh Giá Cột Sống & Cơ Xương Khớp",
    titleEn: "Spine, Neck & Joint Health Assessment",
    summaryVi:
      "8 câu hỏi nhận diện sớm hội chứng đau cổ vai gáy, thoái hóa khớp gối, đau thắt lưng và nguy cơ chèn ép rễ thần kinh tọa.",
    summaryEn:
      "8 screening questions to identify neck-shoulder strain, knee osteoarthritis, lower back pain, and sciatica risk early.",
    questions: [
      {
        vi: "Bạn có thường xuyên bị đau mỏi cổ, vai gáy sau khi làm việc với máy tính hoặc điện thoại không?",
        en: "Do you regularly experience neck or shoulder stiffness after working on screens?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có bị đau vùng thắt lưng khi ngồi lâu, đứng lâu hoặc khi cúi nâng vật nặng không?",
        en: "Do you have lower back pain when sitting/standing for long periods or bending?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Cơn đau lưng hoặc đau cổ có lan xuống cánh tay, mông hoặc dọc theo chân kèm tê bì không?",
        en: "Does neck or back pain radiate down your arm, buttock, or leg with numbness or tingling?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có cảm giác cứng khớp buổi sáng (khó cử động linh hoạt trong 15–30 phút đầu sau khi thức dậy)?",
        en: "Do you experience morning joint stiffness lasting 15–30 minutes after waking up?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Khớp gối hoặc các khớp lớn có phát ra tiếng lục cục hoặc đau nhức khi leo cầu thang, đứng lên ngồi xuống?",
        en: "Do your knees or major joints ache or crack when climbing stairs or squatting?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Thời gian trung bình mỗi ngày bạn phải ngồi liên tục làm việc hoặc lái xe?",
        en: "How many hours per day do you spend sitting continuously for work or driving?",
        options: [
          { vi: "Dưới 4 giờ/ngày", en: "Under 4 hours/day", score: 0 },
          { vi: "4 – 6 giờ/ngày", en: "4–6 hours/day", score: 1 },
          { vi: "6 – 8 giờ/ngày", en: "6–8 hours/day", score: 2 },
          { vi: "Trên 8 giờ/ngày", en: "Over 8 hours/day", score: 3 },
        ],
      },
      {
        vi: "Đau nhức xương khớp có làm gián đoạn giấc ngủ hoặc hạn chế sinh hoạt hằng ngày của bạn không?",
        en: "Does joint or spine pain interrupt your sleep or limit everyday tasks?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có từng bị chấn thương thể thao, tai nạn hoặc được chẩn đoán thoái hóa / thoát vị đĩa đệm trước đây?",
        en: "Have you had prior sports injuries, accidents, or a diagnosis of disc herniation / arthritis?",
        options: [
          { vi: "Chưa từng", en: "Never", score: 0 },
          { vi: "Chỉ đau cơ nhẹ thoáng qua", en: "Minor temporary muscle strain only", score: 1 },
          { vi: "Từng chấn thương khớp / cột sống nhẹ", en: "Previous mild joint or spine injury", score: 2 },
          { vi: "Đã từng chẩn đoán thoái hóa / thoát vị đĩa đệm", en: "Previously diagnosed arthritis or disc herniation", score: 3 },
        ],
      },
    ],
  },
  {
    testKey: "RESPIRATORY_CHECK",
    icon: "wind",
    recommendedSpecialtyVi: "Hô hấp & Bệnh phổi",
    titleVi: "Sàng Lọc Sức Khỏe Hô Hấp & Phổi",
    titleEn: "Respiratory & Lung Health Screening",
    summaryVi:
      "7 câu hỏi tầm soát ho kéo dài, khó thở gắng sức, dấu hiệu hen phế quản, viêm phế quản mạn và ảnh hưởng của bụi mịn – khói thuốc.",
    summaryEn:
      "A 7-question screening for persistent cough, exertional breathlessness, asthma/COPD signs, and air-quality sensitivity.",
    questions: [
      {
        vi: "Bạn có thường xuyên bị ho khan hoặc ho có đờm kéo dài trên 2 tuần không?",
        en: "Have you had a dry or productive cough lasting more than 2 weeks?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có cảm thấy hụt hơi, khó thở khi đi bộ nhanh hoặc leo 1–2 tầng cầu thang so với người cùng tuổi?",
        en: "Do you feel short of breath when walking briskly or climbing 1–2 flights of stairs?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có từng nghe tiếng thở khò khè, rít ngực đặc biệt vào ban đêm hoặc khi thay đổi thời tiết?",
        en: "Do you notice wheezing or chest whistling, especially at night or during weather changes?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Bạn có cảm giác nặng ngực hoặc tức ngực khi hít thở sâu hay tiếp xúc bụi mịn, phấn hoa?",
        en: "Do you feel chest tightness when taking a deep breath or exposed to dust/pollen?",
        options: FREQ_4_OPTS,
      },
      {
        vi: "Tần suất bạn bị cảm cúm, viêm họng hoặc viêm phế quản tái đi tái lại trong 1 năm qua?",
        en: "How often have you had recurring bronchitis or respiratory infections in the past year?",
        options: [
          { vi: "Không lần nào hoặc 1 lần nhẹ", en: "None or 1 mild episode", score: 0 },
          { vi: "2 lần/năm", en: "2 times per year", score: 1 },
          { vi: "3 – 4 lần/năm", en: "3–4 times per year", score: 2 },
          { vi: "Trên 4 lần/năm hoặc kéo dài dai dẳng", en: "Over 4 times/year or persistent", score: 3 },
        ],
      },
      {
        vi: "Mức độ tiếp xúc của bạn với khói thuốc lá, khói bếp, hóa chất hoặc môi trường nhiều bụi mịn?",
        en: "How frequently are you exposed to cigarette smoke, fumes, chemicals, or heavy dust?",
        options: [
          { vi: "Hầu như không tiếp xúc", en: "Almost no exposure", score: 0 },
          { vi: "Thỉnh thoảng ngoài đường", en: "Occasional outdoor exposure", score: 1 },
          { vi: "Khá thường xuyên tại nhà hoặc nơi làm việc", en: "Regular exposure at home or work", score: 2 },
          { vi: "Hằng ngày (hoặc đang hút thuốc lâu năm)", en: "Daily exposure or long-term smoker", score: 3 },
        ],
      },
      {
        vi: "Triệu chứng ho hoặc khó thở có làm giảm khả năng vận động, làm việc hay gây tỉnh giấc ban đêm?",
        en: "Do cough or breathing issues limit your daily activity or wake you up at night?",
        options: FREQ_4_OPTS,
      },
    ],
  },
];

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });

    const [allSp] = await q(
      "SELECT specialty_id, name FROM specialty_translations WHERE lang = 'vi'"
    );
    const spByName = new Map(allSp.map((r) => [r.name, Number(r.specialty_id)]));

    for (const test of TESTS) {
      const recSpId = spByName.get(test.recommendedSpecialtyVi) || null;
      const [existing] = await q(
        "SELECT id FROM category_questions WHERE description = ? LIMIT 1",
        [test.testKey]
      );
      let catId;
      if (existing.length) {
        catId = Number(existing[0].id);
        await q(
          `UPDATE category_questions
           SET title = ?, title_en = ?, summary_vi = ?, summary_en = ?, icon = ?, recommended_specialty_id = ?, is_active = 1
           WHERE id = ?`,
          [
            test.titleVi,
            test.titleEn,
            test.summaryVi,
            test.summaryEn,
            test.icon,
            recSpId,
            catId,
          ]
        );
      } else {
        const [insCat] = await q(
          `INSERT INTO category_questions
            (title, title_en, description, summary_vi, summary_en, icon, recommended_specialty_id, is_active)
           VALUES (?, ?, ?, ?, ?, ?, ?, 1)`,
          [
            test.titleVi,
            test.titleEn,
            test.testKey,
            test.summaryVi,
            test.summaryEn,
            test.icon,
            recSpId,
          ]
        );
        catId = typeof insCat === "number" ? insCat : Number(insCat.insertId);
      }

      // Kiểm tra xem bộ câu hỏi đã seed chưa (nếu đã có đủ câu thì chỉ cập nhật bản dịch)
      const [existingQs] = await q(
        "SELECT id, sort_order FROM questions WHERE category_question_id = ? ORDER BY sort_order ASC, id ASC",
        [catId]
      );

      if (existingQs.length >= test.questions.length) {
        for (let idx = 0; idx < test.questions.length; idx++) {
          const qDef = test.questions[idx];
          const qId = Number(existingQs[idx].id);
          await q(
            "UPDATE questions SET question_text = ?, question_text_en = ?, sort_order = ?, is_active = 1 WHERE id = ?",
            [qDef.vi, qDef.en, idx + 1, qId]
          );
          const [existingOpts] = await q(
            "SELECT id FROM question_options WHERE question_id = ? ORDER BY sort_order ASC, id ASC",
            [qId]
          );
          for (let oi = 0; oi < qDef.options.length && oi < existingOpts.length; oi++) {
            const opt = qDef.options[oi];
            await q(
              "UPDATE question_options SET option_text = ?, option_text_en = ?, score = ?, sort_order = ? WHERE id = ?",
              [opt.vi, opt.en, opt.score, oi + 1, Number(existingOpts[oi].id)]
            );
          }
        }
      } else {
        // Xóa bản dở dang nếu có, rồi chèn sạch cả bộ câu hỏi + đáp án theo lô
        if (existingQs.length > 0) {
          await q("DELETE FROM questions WHERE category_question_id = ?", [catId]);
        }
        for (let idx = 0; idx < test.questions.length; idx++) {
          const qDef = test.questions[idx];
          const [insQ] = await q(
            `INSERT INTO questions (question_text, question_text_en, category_question_id, sort_order, is_active)
             VALUES (?, ?, ?, ?, 1)`,
            [qDef.vi, qDef.en, catId, idx + 1]
          );
          const qId = typeof insQ === "number" ? insQ : Number(insQ.insertId);

          const optValues = [];
          const optParams = [];
          qDef.options.forEach((opt, oi) => {
            optValues.push("(?, ?, ?, ?, ?)");
            optParams.push(qId, opt.vi, opt.en, opt.score, oi + 1);
          });
          await q(
            `INSERT INTO question_options (question_id, option_text, option_text_en, score, sort_order)
             VALUES ${optValues.join(", ")}`,
            optParams
          );
        }
      }
    }
  },

  down: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });
    const keys = TESTS.map((t) => t.testKey);
    if (keys.length) {
      await q(
        `DELETE FROM category_questions WHERE description IN (${keys.map(() => "?").join(",")})`,
        keys
      );
    }
  },
};
