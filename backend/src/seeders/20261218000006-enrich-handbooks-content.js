"use strict";

/**
 * Làm giàu nội dung chuyên sâu (4 mục H2 chuẩn y khoa, song ngữ VI/EN) cho 7 bài cẩm nang sống khỏe hiện có.
 * Idempotent: đối chiếu theo tiêu đề tiếng Việt, chỉ cập nhật content_markdown + content_html + description, giữ nguyên ID bài viết.
 */

const ENRICHED_ARTICLES = [
  {
    matchViTitle: "Kiểm Soát Huyết Áp & Phòng Ngừa Đột Quỵ Sớm Cho Người Sau 35 Tuổi",
    vi: {
      description:
        "Hướng dẫn nhận biết dấu hiệu tăng huyết áp thầm lặng, nguyên tắc dinh dưỡng DASH, cách đo huyết áp chuẩn tại nhà và lịch tầm soát tim mạch định kỳ từ bác sĩ Life Care.",
      contentMarkdown: `## 1. Vì sao tăng huyết áp được gọi là "kẻ giết người thầm lặng"?
Tăng huyết áp giai đoạn sớm thường không gây đau đầu, chóng mặt hay đỏ bừng mặt rõ ràng. Tuy nhiên, áp lực máu cao kéo dài sẽ âm thầm làm tổn thương lớp nội mạc mạch máu, thúc đẩy xơ vữa động mạch, suy thận mạn và làm tăng gấp 3–4 lần nguy cơ đột quỵ não hoặc nhồi máu cơ tim.

Theo khuyến cáo của Hội Tim mạch học Việt Nam, chỉ số huyết áp bình thường ở người trưởng thành là dưới 120/80 mmHg. Khi huyết áp đo đúng kỹ thuật từ 140/90 mmHg trở lên ở hai lần khám khác nhau, bạn cần được bác sĩ đánh giá phác đồ kiểm soát kịp thời.

## 2. 4 nguyên tắc vàng giúp ổn định huyết áp tại nhà
- **Chế độ ăn giảm muối (DASH):** Giữ lượng muối dưới 5g/ngày (khoảng 1 thìa cà phê nhỏ), hạn chế đồ muối chua, mì gói, thịt nguội và nước chấm mặn; tăng rau xanh, trái cây giàu kali (chuối, bơ, cam).
- **Vận động đều đặn:** Duy trì tối thiểu 150 phút/tuần với các bài tập aerobic mức trung bình như đi bộ nhanh, đạp xe hoặc bơi lội.
- **Theo dõi huyết áp đúng chuẩn:** Đo vào buổi sáng trước khi uống thuốc và buổi tối sau khi nghỉ ngơi 5 phút; ngồi tựa lưng, đặt vòng bít ngang tim và ghi nhật ký mang theo khi tái khám.
- **Quản lý giấc ngủ & căng thẳng:** Ngủ đủ 7–8 giờ mỗi đêm, hạn chế rượu bia, thuốc lá và thực hành hít thở chậm 4-7-8 khi áp lực công việc tăng cao.

## 3. Dấu hiệu cảnh báo cơn tăng huyết áp cấp cứu & đột quỵ (F.A.S.T)
Hãy đến cơ sở y tế ngay lập tức nếu xuất hiện bất kỳ dấu hiệu nào sau đây:
- **F (Face – Mặt):** Méo miệng hoặc xệ một bên mặt khi cười.
- **A (Arm – Tay):** Tê bì, yếu liệt một bên tay hoặc chân, không thể nâng đều hai tay.
- **S (Speech – Lời nói):** Nói ngọng, nói đớ hoặc đột ngột không hiểu lời người khác.
- **T (Time – Thời gian):** Huyết áp tăng vọt trên 180/120 mmHg kèm đau ngực, khó thở hoặc đau đầu dữ dội.

## 4. Lịch tầm soát tim mạch định kỳ tại Life Care
Người sau 35 tuổi, người thừa cân, đái tháo đường hoặc có tiền sử gia đình bị đột quỵ nên tầm soát tim mạch định kỳ **6 tháng/lần**. Tại Khoa Tim mạch Life Care, quy trình bao gồm đo điện tâm đồ ECG 12 chuyển đạo, siêu âm Doppler tim – mạch cảnh và xét nghiệm bộ mỡ máu toàn phần để phân tầng nguy cơ chính xác.`,
      contentHtml: `<h2>1. Vì sao tăng huyết áp được gọi là "kẻ giết người thầm lặng"?</h2>
<p>Tăng huyết áp giai đoạn sớm thường không gây đau đầu, chóng mặt hay đỏ bừng mặt rõ ràng. Tuy nhiên, áp lực máu cao kéo dài sẽ âm thầm làm tổn thương lớp nội mạc mạch máu, thúc đẩy xơ vữa động mạch, suy thận mạn và làm tăng gấp 3–4 lần nguy cơ đột quỵ não hoặc nhồi máu cơ tim.</p>
<p>Theo khuyến cáo của Hội Tim mạch học Việt Nam, chỉ số huyết áp bình thường ở người trưởng thành là dưới <strong>120/80 mmHg</strong>. Khi huyết áp đo đúng kỹ thuật từ <strong>140/90 mmHg</strong> trở lên ở hai lần khám khác nhau, bạn cần được bác sĩ đánh giá phác đồ kiểm soát kịp thời.</p>
<h2>2. 4 nguyên tắc vàng giúp ổn định huyết áp tại nhà</h2>
<ul>
<li><strong>Chế độ ăn giảm muối (DASH):</strong> Giữ lượng muối dưới 5g/ngày (khoảng 1 thìa cà phê nhỏ), hạn chế đồ muối chua, mì gói, thịt nguội và nước chấm mặn; tăng rau xanh, trái cây giàu kali (chuối, bơ, cam).</li>
<li><strong>Vận động đều đặn:</strong> Duy trì tối thiểu 150 phút/tuần với các bài tập aerobic mức trung bình như đi bộ nhanh, đạp xe hoặc bơi lội.</li>
<li><strong>Theo dõi huyết áp đúng chuẩn:</strong> Đo vào buổi sáng trước khi uống thuốc và buổi tối sau khi nghỉ ngơi 5 phút; ngồi tựa lưng, đặt vòng bít ngang tim và ghi nhật ký mang theo khi tái khám.</li>
<li><strong>Quản lý giấc ngủ &amp; căng thẳng:</strong> Ngủ đủ 7–8 giờ mỗi đêm, hạn chế rượu bia, thuốc lá và thực hành hít thở chậm 4-7-8 khi áp lực công việc tăng cao.</li>
</ul>
<h2>3. Dấu hiệu cảnh báo cơn tăng huyết áp cấp cứu &amp; đột quỵ (F.A.S.T)</h2>
<p>Hãy đến cơ sở y tế ngay lập tức nếu xuất hiện bất kỳ dấu hiệu nào sau đây:</p>
<ul>
<li><strong>F (Face – Mặt):</strong> Méo miệng hoặc xệ một bên mặt khi cười.</li>
<li><strong>A (Arm – Tay):</strong> Tê bì, yếu liệt một bên tay hoặc chân, không thể nâng đều hai tay.</li>
<li><strong>S (Speech – Lời nói):</strong> Nói ngọng, nói đớ hoặc đột ngột không hiểu lời người khác.</li>
<li><strong>T (Time – Thời gian):</strong> Huyết áp tăng vọt trên 180/120 mmHg kèm đau ngực, khó thở hoặc đau đầu dữ dội.</li>
</ul>
<h2>4. Lịch tầm soát tim mạch định kỳ tại Life Care</h2>
<p>Người sau 35 tuổi, người thừa cân, đái tháo đường hoặc có tiền sử gia đình bị đột quỵ nên tầm soát tim mạch định kỳ <strong>6 tháng/lần</strong>. Tại Khoa Tim mạch Life Care, quy trình bao gồm đo điện tâm đồ ECG 12 chuyển đạo, siêu âm Doppler tim – mạch cảnh và xét nghiệm bộ mỡ máu toàn phần để phân tầng nguy cơ chính xác.</p>`,
    },
    en: {
      description:
        "Learn how to detect silent hypertension early, apply DASH nutrition principles, measure blood pressure accurately at home, and plan routine cardiovascular screenings.",
      contentMarkdown: `## 1. Why is hypertension called the "silent killer"?
Early-stage high blood pressure rarely produces clear headaches or dizziness. Over time, however, sustained arterial pressure damages vessel linings, accelerates atherosclerosis, strains the kidneys, and increases stroke and heart-attack risk three- to four-fold.

Normal adult blood pressure is below 120/80 mmHg. Readings consistently at or above 140/90 mmHg across separate visits warrant a structured physician review and management plan.

## 2. 4 daily habits to stabilize blood pressure at home
- **DASH low-sodium diet:** Keep salt below 5g/day, limit processed foods and salty sauces, and add potassium-rich produce (leafy greens, bananas, citrus).
- **Consistent aerobic movement:** Aim for at least 150 minutes/week of moderate activity such as brisk walking, cycling, or swimming.
- **Accurate home monitoring:** Measure in the morning before medication and in the evening after 5 minutes of quiet seated rest, with the cuff at heart level.
- **Sleep and stress control:** Sleep 7–8 hours nightly, avoid tobacco, limit alcohol, and practice slow 4-7-8 breathing during high-stress periods.

## 3. Emergency warning signs & stroke recognition (F.A.S.T)
Seek emergency care immediately if you notice:
- **Face:** Drooping or unevenness on one side when smiling.
- **Arms:** Sudden numbness or weakness in one arm or leg.
- **Speech:** Slurred words or sudden difficulty understanding speech.
- **Time:** Blood pressure exceeding 180/120 mmHg accompanied by chest pain, shortness of breath, or severe headache.

## 4. Preventive cardiovascular screening at Life Care
Adults over 35—especially those with excess weight, diabetes, or a family history of stroke—should schedule cardiovascular screening every **6 months**, including a 12-lead ECG, carotid/cardiac Doppler ultrasound, and full lipid panel.`,
      contentHtml: `<h2>1. Why is hypertension called the "silent killer"?</h2>
<p>Early-stage high blood pressure rarely produces clear headaches or dizziness. Over time, however, sustained arterial pressure damages vessel linings, accelerates atherosclerosis, strains the kidneys, and increases stroke and heart-attack risk three- to four-fold.</p>
<p>Normal adult blood pressure is below <strong>120/80 mmHg</strong>. Readings consistently at or above <strong>140/90 mmHg</strong> across separate visits warrant a structured physician review and management plan.</p>
<h2>2. 4 daily habits to stabilize blood pressure at home</h2>
<ul>
<li><strong>DASH low-sodium diet:</strong> Keep salt below 5g/day, limit processed foods and salty sauces, and add potassium-rich produce (leafy greens, bananas, citrus).</li>
<li><strong>Consistent aerobic movement:</strong> Aim for at least 150 minutes/week of moderate activity such as brisk walking, cycling, or swimming.</li>
<li><strong>Accurate home monitoring:</strong> Measure in the morning before medication and in the evening after 5 minutes of quiet seated rest, with the cuff at heart level.</li>
<li><strong>Sleep and stress control:</strong> Sleep 7–8 hours nightly, avoid tobacco, limit alcohol, and practice slow 4-7-8 breathing during high-stress periods.</li>
</ul>
<h2>3. Emergency warning signs &amp; stroke recognition (F.A.S.T)</h2>
<p>Seek emergency care immediately if you notice:</p>
<ul>
<li><strong>Face:</strong> Drooping or unevenness on one side when smiling.</li>
<li><strong>Arms:</strong> Sudden numbness or weakness in one arm or leg.</li>
<li><strong>Speech:</strong> Slurred words or sudden difficulty understanding speech.</li>
<li><strong>Time:</strong> Blood pressure exceeding 180/120 mmHg accompanied by chest pain, shortness of breath, or severe headache.</li>
</ul>
<h2>4. Preventive cardiovascular screening at Life Care</h2>
<p>Adults over 35—especially those with excess weight, diabetes, or a family history of stroke—should schedule cardiovascular screening every <strong>6 months</strong>, including a 12-lead ECG, carotid/cardiac Doppler ultrasound, and full lipid panel.</p>`,
    },
  },
  {
    matchViTitle: "Điều Trị Nám Da Chuẩn Y Khoa: Nguyên Nhân Và Phác Đồ An Toàn",
    vi: {
      description:
        "Phân biệt nám mảng, nám chân sâu và hướng dẫn chống nắng, kết hợp hoạt chất điều trị nám da chuẩn y khoa giúp mờ sắc tố bền vững mà không bào mòn da.",
      contentMarkdown: `## 1. Nguyên nhân chính gây nám da và phân loại thường gặp
Nám da xảy ra khi tế bào sắc tố (melanocyte) sản sinh melanin quá mức dưới tác động của tia UVA/UVB, ánh sáng xanh, rối loạn nội tiết tố (mang thai, sau sinh, tiền mãn kinh) hoặc lạm dụng mỹ phẩm bào mòn không rõ nguồn gốc.

Trên lâm sàng, nám thường chia thành 3 nhóm: **nám mảng** (nông ở thượng bì, dễ đáp ứng điều trị), **nám chân sâu** (sắc tố lắng đọng ở trung bì, màu xám xanh) và **nám hỗn hợp**. Phân loại đúng tầng sắc tố bằng máy soi da là bước quyết định hiệu quả phác đồ.

## 2. Chống nắng đúng cách — nền tảng bắt buộc của mọi phác đồ
- Chọn kem chống nắng phổ rộng **SPF 50+, PA++++**, ưu tiên dòng có màng lọc chống ánh sáng xanh (Iron Oxide) đối với da đang bị nám.
- Dùng đủ định lượng khoảng 2 đốt ngón tay cho toàn mặt và thoa lại sau mỗi 3 giờ khi làm việc ngoài trời hoặc gần cửa sổ nắng gắt.
- Kết hợp che chắn cơ học bằng mũ rộng vành, khẩu trang vải tối màu và kính râm trong khung giờ 10h–15h.

## 3. Các hoạt chất chuẩn y khoa & lưu ý an toàn
- **Nhóm ức chế sắc tố an toàn:** Azelaic Acid, Tranexamic Acid, Niacinamide, Vitamin C hoặc Arbutin giúp làm sáng đều màu mà ít gây kích ứng.
- **Nhóm cần bác sĩ kê đơn:** Hydroquinone, Tretinoin hoặc peel hóa học nồng độ y khoa chỉ dùng theo chu kỳ ngắn có giám sát để tránh kích ứng và tăng sắc tố sau viêm (PIH).
- **Tuyệt đối tránh kem trộn chứa Corticoid:** Dù làm trắng nhanh trong 1–2 tuần đầu nhưng sẽ gây giãn mao mạch, mỏng da và nám tái phát sậm màu hơn.

## 4. Khi nào nên thăm khám chuyên khoa tại Life Care?
Nếu mảng nám lan nhanh, đậm màu bất thường hoặc da từng bị kích ứng do mỹ phẩm trước đó, bạn nên đặt lịch soi da phân tích sắc tố với bác sĩ để được xây dựng phác đồ cá nhân hóa kết hợp thuốc bôi, viên uống chống oxy hóa và công nghệ laser phù hợp.`,
      contentHtml: `<h2>1. Nguyên nhân chính gây nám da và phân loại thường gặp</h2>
<p>Nám da xảy ra khi tế bào sắc tố (melanocyte) sản sinh melanin quá mức dưới tác động của tia UVA/UVB, ánh sáng xanh, rối loạn nội tiết tố (mang thai, sau sinh, tiền mãn kinh) hoặc lạm dụng mỹ phẩm bào mòn không rõ nguồn gốc.</p>
<p>Trên lâm sàng, nám thường chia thành 3 nhóm: <strong>nám mảng</strong> (nông ở thượng bì, dễ đáp ứng điều trị), <strong>nám chân sâu</strong> (sắc tố lắng đọng ở trung bì, màu xám xanh) và <strong>nám hỗn hợp</strong>. Phân loại đúng tầng sắc tố bằng máy soi da là bước quyết định hiệu quả phác đồ.</p>
<h2>2. Chống nắng đúng cách — nền tảng bắt buộc của mọi phác đồ</h2>
<ul>
<li>Chọn kem chống nắng phổ rộng <strong>SPF 50+, PA++++</strong>, ưu tiên dòng có màng lọc chống ánh sáng xanh (Iron Oxide) đối với da đang bị nám.</li>
<li>Dùng đủ định lượng khoảng 2 đốt ngón tay cho toàn mặt và thoa lại sau mỗi 3 giờ khi làm việc ngoài trời hoặc gần cửa sổ nắng gắt.</li>
<li>Kết hợp che chắn cơ học bằng mũ rộng vành, khẩu trang vải tối màu và kính râm trong khung giờ 10h–15h.</li>
</ul>
<h2>3. Các hoạt chất chuẩn y khoa &amp; lưu ý an toàn</h2>
<ul>
<li><strong>Nhóm ức chế sắc tố an toàn:</strong> Azelaic Acid, Tranexamic Acid, Niacinamide, Vitamin C hoặc Arbutin giúp làm sáng đều màu mà ít gây kích ứng.</li>
<li><strong>Nhóm cần bác sĩ kê đơn:</strong> Hydroquinone, Tretinoin hoặc peel hóa học nồng độ y khoa chỉ dùng theo chu kỳ ngắn có giám sát để tránh kích ứng và tăng sắc tố sau viêm (PIH).</li>
<li><strong>Tuyệt đối tránh kem trộn chứa Corticoid:</strong> Dù làm trắng nhanh trong 1–2 tuần đầu nhưng sẽ gây giãn mao mạch, mỏng da và nám tái phát sậm màu hơn.</li>
</ul>
<h2>4. Khi nào nên thăm khám chuyên khoa tại Life Care?</h2>
<p>Nếu mảng nám lan nhanh, đậm màu bất thường hoặc da từng bị kích ứng do mỹ phẩm trước đó, bạn nên đặt lịch soi da phân tích sắc tố với bác sĩ để được xây dựng phác đồ cá nhân hóa kết hợp thuốc bôi, viên uống chống oxy hóa và công nghệ laser phù hợp.</p>`,
    },
    en: {
      description:
        "How to differentiate epidermal vs. dermal melasma, apply broad-spectrum sunscreen effectively, and follow safe evidence-based skincare protocols.",
      contentMarkdown: `## 1. Root causes and common types of melasma
Melasma develops when melanocytes overproduce pigment in response to UVA/UVB rays, visible blue light, hormonal shifts (pregnancy, postpartum, perimenopause), or harsh unverified cosmetics.

Clinically, melasma is categorized into **epidermal** (superficial, responds fastest), **dermal** (deeper gray-brown patches), and **mixed**. Identifying pigment depth with clinical skin imaging is key to selecting the right plan.

## 2. Broad-spectrum sun protection — the non-negotiable foundation
- Choose a broad-spectrum **SPF 50+, PA++++** sunscreen; tinted formulas with iron oxides offer extra protection against visible light.
- Apply two finger-lengths for the full face and reapply every 3 hours when outdoors or seated near bright windows.
- Combine sunscreen with wide-brimmed hats and UV-blocking sunglasses between 10 AM and 3 PM.

## 3. Evidence-based actives & safety precautions
- **Gentle daily brighteners:** Azelaic Acid, Tranexamic Acid, Niacinamide, Vitamin C, and Alpha Arbutin fade uneven tone with low irritation risk.
- **Prescription-guided agents:** Hydroquinone, Tretinoin, and medical peels should only be used under physician oversight to prevent rebound hyperpigmentation (PIH).
- **Avoid unverified steroid creams:** They may lighten skin temporarily but cause skin thinning, broken capillaries, and darker rebound patches.

## 4. When to consult a Life Care specialist
If dark patches spread rapidly, change borders, or follow cosmetic irritation, schedule a dermatology evaluation to map pigment depth and build a safe combination protocol.`,
      contentHtml: `<h2>1. Root causes and common types of melasma</h2>
<p>Melasma develops when melanocytes overproduce pigment in response to UVA/UVB rays, visible blue light, hormonal shifts (pregnancy, postpartum, perimenopause), or harsh unverified cosmetics.</p>
<p>Clinically, melasma is categorized into <strong>epidermal</strong> (superficial, responds fastest), <strong>dermal</strong> (deeper gray-brown patches), and <strong>mixed</strong>. Identifying pigment depth with clinical skin imaging is key to selecting the right plan.</p>
<h2>2. Broad-spectrum sun protection — the non-negotiable foundation</h2>
<ul>
<li>Choose a broad-spectrum <strong>SPF 50+, PA++++</strong> sunscreen; tinted formulas with iron oxides offer extra protection against visible light.</li>
<li>Apply two finger-lengths for the full face and reapply every 3 hours when outdoors or seated near bright windows.</li>
<li>Combine sunscreen with wide-brimmed hats and UV-blocking sunglasses between 10 AM and 3 PM.</li>
</ul>
<h2>3. Evidence-based actives &amp; safety precautions</h2>
<ul>
<li><strong>Gentle daily brighteners:</strong> Azelaic Acid, Tranexamic Acid, Niacinamide, Vitamin C, and Alpha Arbutin fade uneven tone with low irritation risk.</li>
<li><strong>Prescription-guided agents:</strong> Hydroquinone, Tretinoin, and medical peels should only be used under physician oversight to prevent rebound hyperpigmentation (PIH).</li>
<li><strong>Avoid unverified steroid creams:</strong> They may lighten skin temporarily but cause skin thinning, broken capillaries, and darker rebound patches.</li>
</ul>
<h2>4. When to consult a Life Care specialist</h2>
<p>If dark patches spread rapidly, change borders, or follow cosmetic irritation, schedule a dermatology evaluation to map pigment depth and build a safe combination protocol.</p>`,
    },
  },
  {
    matchViTitle: "Lịch Tiêm Chủng Đầy Đủ Cho Trẻ Em Dưới 5 Tuổi Cha Mẹ Cần Nhớ",
    vi: {
      description:
        "Tổng hợp các mốc vắc xin quan trọng cho trẻ sơ sinh và trẻ dưới 5 tuổi, hướng dẫn chuẩn bị trước tiêm, theo dõi phản ứng sau tiêm và dấu hiệu cảnh báo sớm.",
      contentMarkdown: `## 1. Vì sao tiêm chủng đúng lịch là "lá chắn" quan trọng nhất cho trẻ?
Trong 5 năm đầu đời, hệ miễn dịch của trẻ đang hoàn thiện nên rất dễ gặp biến chứng nặng khi nhiễm vi khuẩn, virus. Tiêm phòng đầy đủ và đúng mốc giúp cơ thể trẻ tạo kháng thể chủ động trước các bệnh nguy hiểm như viêm gan B, lao, bạch hầu – ho gà – uốn ván, phế cầu, sởi – quai bị – rubella và cúm mùa.

## 2. Các mốc vắc xin trọng yếu cha mẹ cần ghi nhớ
- **Sơ sinh (trong 24 giờ – 1 tháng đầu):** Vắc xin Viêm gan B liều sơ sinh và Lao (BCG).
- **2 – 4 tháng tuổi:** Mũi 6 trong 1 (hoặc 5 trong 1), uống vắc xin phòng tiêu chảy do Rotavirus và tiêm phế cầu khuẩn (PCV).
- **6 – 9 tháng tuổi:** Cúm mùa (từ 6 tháng tuổi), Sởi đơn (9 tháng) và Não mô cầu theo tư vấn bác sĩ.
- **12 – 24 tháng & nhắc lại 4–6 tuổi:** Sởi – Quai bị – Rubella (MMR), Thủy đậu, Viêm não Nhật Bản và các mũi nhắc lại giúp duy trì miễn dịch bền vững.

## 3. Quy trình chuẩn bị & chăm sóc bé sau tiêm an toàn
- Mang theo sổ tiêm chủng, thông báo cho bác sĩ Nhi khoa tiền sử dị ứng, cân nặng và tình trạng sức khỏe của bé trong 7 ngày gần nhất.
- Ở lại khu vực theo dõi của bệnh viện **tối thiểu 30 phút** sau tiêm và tiếp tục quan sát sát sao 24–48 giờ tại nhà.
- Cho bé bú mẹ nhiều hơn hoặc uống đủ nước, mặc đồ rộng thoáng; chườm mát nhẹ vùng tiêm nếu sưng đỏ nhẹ (không đắp lá, khoai tây hay chanh lên vết tiêm).

## 4. Dấu hiệu bất thường cần đưa bé đến cơ sở y tế ngay
Đưa trẻ đi khám khẩn cấp nếu có sốt cao trên 39°C không đáp ứng thuốc hạ sốt, nổi mề đay lan rộng, thở nhanh rút lõm lồng ngực, bỏ bú, li bì hoặc quấy khóc thét kéo dài.`,
      contentHtml: `<h2>1. Vì sao tiêm chủng đúng lịch là "lá chắn" quan trọng nhất cho trẻ?</h2>
<p>Trong 5 năm đầu đời, hệ miễn dịch của trẻ đang hoàn thiện nên rất dễ gặp biến chứng nặng khi nhiễm vi khuẩn, virus. Tiêm phòng đầy đủ và đúng mốc giúp cơ thể trẻ tạo kháng thể chủ động trước các bệnh nguy hiểm như viêm gan B, lao, bạch hầu – ho gà – uốn ván, phế cầu, sởi – quai bị – rubella và cúm mùa.</p>
<h2>2. Các mốc vắc xin trọng yếu cha mẹ cần ghi nhớ</h2>
<ul>
<li><strong>Sơ sinh (trong 24 giờ – 1 tháng đầu):</strong> Vắc xin Viêm gan B liều sơ sinh và Lao (BCG).</li>
<li><strong>2 – 4 tháng tuổi:</strong> Mũi 6 trong 1 (hoặc 5 trong 1), uống vắc xin phòng tiêu chảy do Rotavirus và tiêm phế cầu khuẩn (PCV).</li>
<li><strong>6 – 9 tháng tuổi:</strong> Cúm mùa (từ 6 tháng tuổi), Sởi đơn (9 tháng) và Não mô cầu theo tư vấn bác sĩ.</li>
<li><strong>12 – 24 tháng &amp; nhắc lại 4–6 tuổi:</strong> Sởi – Quai bị – Rubella (MMR), Thủy đậu, Viêm não Nhật Bản và các mũi nhắc lại giúp duy trì miễn dịch bền vững.</li>
</ul>
<h2>3. Quy trình chuẩn bị &amp; chăm sóc bé sau tiêm an toàn</h2>
<ul>
<li>Mang theo sổ tiêm chủng, thông báo cho bác sĩ Nhi khoa tiền sử dị ứng, cân nặng và tình trạng sức khỏe của bé trong 7 ngày gần nhất.</li>
<li>Ở lại khu vực theo dõi của bệnh viện <strong>tối thiểu 30 phút</strong> sau tiêm và tiếp tục quan sát sát sao 24–48 giờ tại nhà.</li>
<li>Cho bé bú mẹ nhiều hơn hoặc uống đủ nước, mặc đồ rộng thoáng; chườm mát nhẹ vùng tiêm nếu sưng đỏ nhẹ (không đắp lá, khoai tây hay chanh lên vết tiêm).</li>
</ul>
<h2>4. Dấu hiệu bất thường cần đưa bé đến cơ sở y tế ngay</h2>
<p>Đưa trẻ đi khám khẩn cấp nếu có sốt cao trên 39°C không đáp ứng thuốc hạ sốt, nổi mề đay lan rộng, thở nhanh rút lõm lồng ngực, bỏ bú, li bì hoặc quấy khóc thét kéo dài.</p>`,
    },
    en: {
      description:
        "Key childhood immunization milestones from birth to age 5, pre-visit preparation, safe post-vaccination monitoring, and warning signs requiring prompt pediatric care.",
      contentMarkdown: `## 1. Why on-time vaccination is your child's strongest shield
During the first five years of life, a child's immune system is still maturing. Completing vaccines on schedule builds lasting protection against severe infections including Hepatitis B, tuberculosis, diphtheria–pertussis–tetanus, pneumococcal disease, measles, and seasonal influenza.

## 2. Core vaccination milestones to keep on your calendar
- **Newborn (first 24 hours – 1 month):** Birth-dose Hepatitis B and BCG.
- **2 – 4 months:** 6-in-1 (or 5-in-1) combination shots, oral Rotavirus vaccine, and Pneumococcal conjugate vaccine (PCV).
- **6 – 9 months:** Annual seasonal influenza (from 6 months), initial Measles dose (9 months), and Meningococcal coverage as advised.
- **12 – 24 months & 4–6 year boosters:** MMR, Varicella (chickenpox), Japanese Encephalitis, and scheduled boosters.

## 3. Preparing for the visit & caring for your child afterward
- Bring your immunization record and share any allergy history or recent illness with your pediatrician during pre-shot screening.
- Stay in the clinic observation lounge for **at least 30 minutes** after injection and continue observing your child for 24–48 hours at home.
- Offer extra breastfeeds or fluids and dress your child lightly; apply a clean cool compress for mild redness—never place herbs or folk remedies on the injection site.

## 4. Warning signs requiring immediate medical attention
Seek urgent pediatric care if your child develops fever above 39°C that does not improve, widespread hives, rapid or labored breathing, refusal to feed, unusual drowsiness, or persistent inconsolable crying.`,
      contentHtml: `<h2>1. Why on-time vaccination is your child's strongest shield</h2>
<p>During the first five years of life, a child's immune system is still maturing. Completing vaccines on schedule builds lasting protection against severe infections including Hepatitis B, tuberculosis, diphtheria–pertussis–tetanus, pneumococcal disease, measles, and seasonal influenza.</p>
<h2>2. Core vaccination milestones to keep on your calendar</h2>
<ul>
<li><strong>Newborn (first 24 hours – 1 month):</strong> Birth-dose Hepatitis B and BCG.</li>
<li><strong>2 – 4 months:</strong> 6-in-1 (or 5-in-1) combination shots, oral Rotavirus vaccine, and Pneumococcal conjugate vaccine (PCV).</li>
<li><strong>6 – 9 months:</strong> Annual seasonal influenza (from 6 months), initial Measles dose (9 months), and Meningococcal coverage as advised.</li>
<li><strong>12 – 24 months &amp; 4–6 year boosters:</strong> MMR, Varicella (chickenpox), Japanese Encephalitis, and scheduled boosters.</li>
</ul>
<h2>3. Preparing for the visit &amp; caring for your child afterward</h2>
<ul>
<li>Bring your immunization record and share any allergy history or recent illness with your pediatrician during pre-shot screening.</li>
<li>Stay in the clinic observation lounge for <strong>at least 30 minutes</strong> after injection and continue observing your child for 24–48 hours at home.</li>
<li>Offer extra breastfeeds or fluids and dress your child lightly; apply a clean cool compress for mild redness—never place herbs or folk remedies on the injection site.</li>
</ul>
<h2>4. Warning signs requiring immediate medical attention</h2>
<p>Seek urgent pediatric care if your child develops fever above 39°C that does not improve, widespread hives, rapid or labored breathing, refusal to feed, unusual drowsiness, or persistent inconsolable crying.</p>`,
    },
  },
  {
    matchViTitle: "Phòng Ngừa Thoát Vị Đĩa Đệm & Đau Cột Sống Cho Dân Văn Phòng",
    vi: {
      description:
        "Cách thiết lập bàn làm việc công thái học, bài tập giãn cơ cổ vai gáy 5 phút giữa giờ và nhận biết sớm dấu hiệu chèn ép rễ thần kinh cần thăm khám Cơ xương khớp.",
      contentMarkdown: `## 1. Tư thế ngồi sai gây áp lực lên đĩa đệm cột sống như thế nào?
Khi bạn cúi đầu về trước 30–45 độ để nhìn màn hình laptop hoặc điện thoại, áp lực lên đốt sống cổ có thể tăng từ 5kg lên tới 18–22kg. Tương tự, ngồi khom lưng nhiều giờ liên tục làm đĩa đệm thắt lưng bị chèn ép kéo dài, giảm trao đổi dinh dưỡng, dẫn đến thoái hóa sớm và thoát vị đĩa đệm.

## 2. Thiết lập góc làm việc công thái học chuẩn y khoa
- **Màn hình ngang tầm mắt:** Nâng mép trên màn hình ngang với tầm nhìn thẳng, giữ khoảng cách 50–70cm để tránh rướn cổ.
- **Tựa lưng thắt lưng đúng điểm:** Dùng ghế có đệm nâng đỡ đường cong sinh lý vùng thắt lưng, giữ góc hông và đầu gối khoảng 90–100 độ, bàn chân đặt phẳng trên sàn.
- **Quy tắc 50–5:** Sau mỗi 50 phút ngồi tập trung, đứng dậy đi lại, xoay khớp vai và vươn giãn cột sống ít nhất 5 phút.

## 3. 3 bài tập giãn cơ nhanh ngay tại văn phòng
- **Thu cằm (Chin Tuck):** Ngồi thẳng, nhẹ nhàng kéo cằm lùi thẳng ra sau giữ 5 giây, lặp lại 10 lần giúp giảm căng nhóm cơ sau gáy.
- **Mở ngực tại ghế:** Đan hai tay sau lưng, đẩy nhẹ vai ra sau và mở rộng lồng ngực 15–20 giây để giải phóng tư thế gù vai.
- **Tăng cường cơ lõi ngoài giờ:** Duy trì bơi lội, đạp xe hoặc các bài tập plank, bird-dog 3 buổi/tuần giúp cơ lưng – bụng nâng đỡ cột sống bền vững.

## 4. Dấu hiệu chèn ép thần kinh cần khám Cơ xương khớp ngay
Đừng chủ quan tự xoa bóp hay bẻ khớp nếu bạn có cơn đau cổ lan xuống vai – cánh tay, đau thắt lưng lan dọc mông xuống chân (đau thần kinh tọa), tê bì đầu ngón tay/chân, yếu cơ hoặc đau tăng rõ khi ho, hắt hơi. Bác sĩ Khoa Cơ xương khớp Life Care sẽ khám vận động và chỉ định chụp X-quang/MRI khi cần thiết.`,
      contentHtml: `<h2>1. Tư thế ngồi sai gây áp lực lên đĩa đệm cột sống như thế nào?</h2>
<p>Khi bạn cúi đầu về trước 30–45 độ để nhìn màn hình laptop hoặc điện thoại, áp lực lên đốt sống cổ có thể tăng từ 5kg lên tới 18–22kg. Tương tự, ngồi khom lưng nhiều giờ liên tục làm đĩa đệm thắt lưng bị chèn ép kéo dài, giảm trao đổi dinh dưỡng, dẫn đến thoái hóa sớm và thoát vị đĩa đệm.</p>
<h2>2. Thiết lập góc làm việc công thái học chuẩn y khoa</h2>
<ul>
<li><strong>Màn hình ngang tầm mắt:</strong> Nâng mép trên màn hình ngang với tầm nhìn thẳng, giữ khoảng cách 50–70cm để tránh rướn cổ.</li>
<li><strong>Tựa lưng thắt lưng đúng điểm:</strong> Dùng ghế có đệm nâng đỡ đường cong sinh lý vùng thắt lưng, giữ góc hông và đầu gối khoảng 90–100 độ, bàn chân đặt phẳng trên sàn.</li>
<li><strong>Quy tắc 50–5:</strong> Sau mỗi 50 phút ngồi tập trung, đứng dậy đi lại, xoay khớp vai và vươn giãn cột sống ít nhất 5 phút.</li>
</ul>
<h2>3. 3 bài tập giãn cơ nhanh ngay tại văn phòng</h2>
<ul>
<li><strong>Thu cằm (Chin Tuck):</strong> Ngồi thẳng, nhẹ nhàng kéo cằm lùi thẳng ra sau giữ 5 giây, lặp lại 10 lần giúp giảm căng nhóm cơ sau gáy.</li>
<li><strong>Mở ngực tại ghế:</strong> Đan hai tay sau lưng, đẩy nhẹ vai ra sau và mở rộng lồng ngực 15–20 giây để giải phóng tư thế gù vai.</li>
<li><strong>Tăng cường cơ lõi ngoài giờ:</strong> Duy trì bơi lội, đạp xe hoặc các bài tập plank, bird-dog 3 buổi/tuần giúp cơ lưng – bụng nâng đỡ cột sống bền vững.</li>
</ul>
<h2>4. Dấu hiệu chèn ép thần kinh cần khám Cơ xương khớp ngay</h2>
<p>Đừng chủ quan tự xoa bóp hay bẻ khớp nếu bạn có cơn đau cổ lan xuống vai – cánh tay, đau thắt lưng lan dọc mông xuống chân (đau thần kinh tọa), tê bì đầu ngón tay/chân, yếu cơ hoặc đau tăng rõ khi ho, hắt hơi. Bác sĩ Khoa Cơ xương khớp Life Care sẽ khám vận động và chỉ định chụp X-quang/MRI khi cần thiết.</p>`,
    },
    en: {
      description:
        "Ergonomic desk setup guidelines, 5-minute office stretches for neck and lower back relief, and nerve-compression symptoms that require orthopedic care.",
      contentMarkdown: `## 1. How poor sitting posture overloads spinal discs
Tilting your head forward 30–45 degrees over a laptop or phone multiplies load on the cervical spine from 5 kg up to 18–22 kg. Prolonged slouching similarly compresses lumbar discs, accelerating degeneration and herniation.

## 2. Setting up a spine-friendly ergonomic workstation
- **Eye-level monitor:** Position the top edge of your screen at eye level and 50–70 cm away so your neck stays neutral.
- **Lumbar support:** Use a chair supporting the natural lower-back curve, keep hips and knees at 90–100 degrees, and rest both feet flat on the floor.
- **The 50–5 rule:** Stand up, walk around, and stretch your shoulders and back for 5 minutes after every 50 minutes of desk work.

## 3. 3 quick mobility drills you can do at work
- **Chin Tucks:** Sit tall and gently glide your chin straight back for 5 seconds (10 reps) to relieve upper-neck tension.
- **Seated Chest Opener:** Clasp your hands behind your back and draw shoulder blades together for 15–20 seconds to counter rounded shoulders.
- **Core Conditioning:** Swim, cycle, or practice gentle planks and bird-dog exercises 3 times weekly to stabilize your spine.

## 4. Nerve-compression warning signs needing an orthopedic visit
Avoid forceful self-cracking and consult an Orthopedics & Spine specialist promptly if pain radiates into your arms or down your leg (sciatica), or if you feel numbness, tingling, muscle weakness, or pain worsening when coughing.`,
      contentHtml: `<h2>1. How poor sitting posture overloads spinal discs</h2>
<p>Tilting your head forward 30–45 degrees over a laptop or phone multiplies load on the cervical spine from 5 kg up to 18–22 kg. Prolonged slouching similarly compresses lumbar discs, accelerating degeneration and herniation.</p>
<h2>2. Setting up a spine-friendly ergonomic workstation</h2>
<ul>
<li><strong>Eye-level monitor:</strong> Position the top edge of your screen at eye level and 50–70 cm away so your neck stays neutral.</li>
<li><strong>Lumbar support:</strong> Use a chair supporting the natural lower-back curve, keep hips and knees at 90–100 degrees, and rest both feet flat on the floor.</li>
<li><strong>The 50–5 rule:</strong> Stand up, walk around, and stretch your shoulders and back for 5 minutes after every 50 minutes of desk work.</li>
</ul>
<h2>3. 3 quick mobility drills you can do at work</h2>
<ul>
<li><strong>Chin Tucks:</strong> Sit tall and gently glide your chin straight back for 5 seconds (10 reps) to relieve upper-neck tension.</li>
<li><strong>Seated Chest Opener:</strong> Clasp your hands behind your back and draw shoulder blades together for 15–20 seconds to counter rounded shoulders.</li>
<li><strong>Core Conditioning:</strong> Swim, cycle, or practice gentle planks and bird-dog exercises 3 times weekly to stabilize your spine.</li>
</ul>
<h2>4. Nerve-compression warning signs needing an orthopedic visit</h2>
<p>Avoid forceful self-cracking and consult an Orthopedics &amp; Spine specialist promptly if pain radiates into your arms or down your leg (sciatica), or if you feel numbness, tingling, muscle weakness, or pain worsening when coughing.</p>`,
    },
  },
  {
    matchViTitle: "Chăm Sóc Hàng Rào Bảo Vệ Da & Ngăn Ngừa Lão Hóa Sớm Từ Tuổi 25",
    vi: {
      description:
        "Hiểu đúng vai trò của hàng rào lipid tự nhiên, quy trình chăm sóc da tối giản sáng – tối và các dấu hiệu cảnh báo hàng rào da đang bị tổn thương.",
      contentMarkdown: `## 1. Hàng rào bảo vệ da quan trọng như thế nào?
Hàng rào bảo vệ da (skin barrier) được ví như "bức tường gạch" gồm tế bào sừng và lớp lipid tự nhiên (Ceramide, Cholesterol, Axit béo). Khi lớp màng này khỏe mạnh, da giữ được độ ẩm mịn, đàn hồi và ngăn chặn hiệu quả bụi mịn, vi khuẩn cũng như các chất gây kích ứng.

Từ sau tuổi 25, tốc độ tổng hợp collagen tự nhiên giảm khoảng 1% mỗi năm. Nếu cộng thêm thói quen rửa mặt nước quá nóng, lạm dụng tẩy da chết hóa học hoặc thức khuya, da sẽ nhanh chóng xuất hiện nếp nhăn li ti và xỉn màu.

## 2. Dấu hiệu nhận biết hàng rào da đang bị suy yếu
- Da thường xuyên căng rát sau khi rửa mặt, dễ đỏ bừng khi thay đổi nhiệt độ.
- Bề mặt bong tróc nhẹ nhưng vùng chữ T lại tiết nhiều dầu bù trừ.
- Bôi các sản phẩm dưỡng thông thường trước đây vẫn hợp nhưng nay có cảm giác châm chích.

## 3. Quy trình chăm sóc da tối giản 3 bước chuẩn khoa học
- **Bước 1 – Làm sạch dịu nhẹ:** Chọn sữa rửa mặt độ pH cân bằng (~5.5), không chứa cồn khô hay hạt scrub lớn gây xước vi mô.
- **Bước 2 – Phục hồi & khóa ẩm:** Ưu tiên kem dưỡng chứa Ceramide, Panthenol (B5), Hyaluronic Acid hoặc Niacinamide 2–5% vào cả sáng và tối.
- **Bước 3 – Bảo vệ ban ngày & tái tạo ban đêm:** Chống nắng phổ rộng SPF 30–50+ mỗi sáng; buổi tối có thể làm quen dần với Retinol nồng độ thấp (0.1–0.3%) 2 tối/tuần khi nền da đã khỏe.

## 4. Lối sống hỗ trợ làn da khỏe mạnh từ bên trong
Uống đủ 1,5–2 lít nước mỗi ngày, hạn chế đường tinh luyện (giảm quá trình đường hóa collagen), ngủ trước 23h và bổ sung thực phẩm giàu Omega-3, Vitamin C, E sẽ giúp làn da duy trì độ săn chắc lâu dài.`,
      contentHtml: `<h2>1. Hàng rào bảo vệ da quan trọng như thế nào?</h2>
<p>Hàng rào bảo vệ da (skin barrier) được ví như "bức tường gạch" gồm tế bào sừng và lớp lipid tự nhiên (Ceramide, Cholesterol, Axit béo). Khi lớp màng này khỏe mạnh, da giữ được độ ẩm mịn, đàn hồi và ngăn chặn hiệu quả bụi mịn, vi khuẩn cũng như các chất gây kích ứng.</p>
<p>Từ sau tuổi 25, tốc độ tổng hợp collagen tự nhiên giảm khoảng 1% mỗi năm. Nếu cộng thêm thói quen rửa mặt nước quá nóng, lạm dụng tẩy da chết hóa học hoặc thức khuya, da sẽ nhanh chóng xuất hiện nếp nhăn li ti và xỉn màu.</p>
<h2>2. Dấu hiệu nhận biết hàng rào da đang bị suy yếu</h2>
<ul>
<li>Da thường xuyên căng rát sau khi rửa mặt, dễ đỏ bừng khi thay đổi nhiệt độ.</li>
<li>Bề mặt bong tróc nhẹ nhưng vùng chữ T lại tiết nhiều dầu bù trừ.</li>
<li>Bôi các sản phẩm dưỡng thông thường trước đây vẫn hợp nhưng nay có cảm giác châm chích.</li>
</ul>
<h2>3. Quy trình chăm sóc da tối giản 3 bước chuẩn khoa học</h2>
<ul>
<li><strong>Bước 1 – Làm sạch dịu nhẹ:</strong> Chọn sữa rửa mặt độ pH cân bằng (~5.5), không chứa cồn khô hay hạt scrub lớn gây xước vi mô.</li>
<li><strong>Bước 2 – Phục hồi &amp; khóa ẩm:</strong> Ưu tiên kem dưỡng chứa Ceramide, Panthenol (B5), Hyaluronic Acid hoặc Niacinamide 2–5% vào cả sáng và tối.</li>
<li><strong>Bước 3 – Bảo vệ ban ngày &amp; tái tạo ban đêm:</strong> Chống nắng phổ rộng SPF 30–50+ mỗi sáng; buổi tối có thể làm quen dần với Retinol nồng độ thấp (0.1–0.3%) 2 tối/tuần khi nền da đã khỏe.</li>
</ul>
<h2>4. Lối sống hỗ trợ làn da khỏe mạnh từ bên trong</h2>
<p>Uống đủ 1,5–2 lít nước mỗi ngày, hạn chế đường tinh luyện (giảm quá trình đường hóa collagen), ngủ trước 23h và bổ sung thực phẩm giàu Omega-3, Vitamin C, E sẽ giúp làn da duy trì độ săn chắc lâu dài.</p>`,
    },
    en: {
      description:
        "Understand how your lipid skin barrier works, recognize signs of barrier damage, and follow a dermatologist-approved 3-step anti-aging routine from age 25.",
      contentMarkdown: `## 1. Why your skin barrier matters so much
Your skin barrier functions like a protective brick-and-mortar wall made of skin cells and natural lipids (Ceramides, Cholesterol, and Fatty Acids). When intact, it locks in hydration and blocks pollutants, bacteria, and irritants.

After age 25, natural collagen production declines by roughly 1% per year. Washing with hot water, over-exfoliating, or chronic sleep deprivation accelerates fine lines and dullness.

## 2. Early signs of a compromised skin barrier
- Tightness or stinging right after cleansing, plus easy flushing with temperature shifts.
- Flaky dry patches paired with sudden rebound oiliness across the T-zone.
- Mild burning when applying gentle moisturizers you previously tolerated well.

## 3. A dermatologist-approved 3-step routine
- **Step 1 – Gentle Cleansing:** Use a pH-balanced (~5.5), fragrance-free cleanser without harsh physical scrubs.
- **Step 2 – Barrier Repair:** Moisturize morning and night with Ceramides, Panthenol (B5), Hyaluronic Acid, or 2–5% Niacinamide.
- **Step 3 – Daytime Protection & Night Renewal:** Apply broad-spectrum SPF 30–50+ every morning; introduce low-strength Retinol (0.1–0.3%) twice weekly at night once your barrier feels calm.

## 4. Everyday habits that nourish skin from within
Hydrate with 1.5–2 liters of water daily, reduce refined sugar intake to protect collagen fibers, sleep before 11 PM, and include Omega-3 and antioxidant-rich foods in your meals.`,
      contentHtml: `<h2>1. Why your skin barrier matters so much</h2>
<p>Your skin barrier functions like a protective brick-and-mortar wall made of skin cells and natural lipids (Ceramides, Cholesterol, and Fatty Acids). When intact, it locks in hydration and blocks pollutants, bacteria, and irritants.</p>
<p>After age 25, natural collagen production declines by roughly 1% per year. Washing with hot water, over-exfoliating, or chronic sleep deprivation accelerates fine lines and dullness.</p>
<h2>2. Early signs of a compromised skin barrier</h2>
<ul>
<li>Tightness or stinging right after cleansing, plus easy flushing with temperature shifts.</li>
<li>Flaky dry patches paired with sudden rebound oiliness across the T-zone.</li>
<li>Mild burning when applying gentle moisturizers you previously tolerated well.</li>
</ul>
<h2>3. A dermatologist-approved 3-step routine</h2>
<ul>
<li><strong>Step 1 – Gentle Cleansing:</strong> Use a pH-balanced (~5.5), fragrance-free cleanser without harsh physical scrubs.</li>
<li><strong>Step 2 – Barrier Repair:</strong> Moisturize morning and night with Ceramides, Panthenol (B5), Hyaluronic Acid, or 2–5% Niacinamide.</li>
<li><strong>Step 3 – Daytime Protection &amp; Night Renewal:</strong> Apply broad-spectrum SPF 30–50+ every morning; introduce low-strength Retinol (0.1–0.3%) twice weekly at night once your barrier feels calm.</li>
</ul>
<h2>4. Everyday habits that nourish skin from within</h2>
<p>Hydrate with 1.5–2 liters of water daily, reduce refined sugar intake to protect collagen fibers, sleep before 11 PM, and include Omega-3 and antioxidant-rich foods in your meals.</p>`,
    },
  },
  {
    matchViTitle: "Chăm Sóc Trẻ Em Bị Sốt & Viêm Đường Hô Hấp Tại Nhà An Toàn",
    vi: {
      description:
        "Hướng dẫn đo nhiệt độ đúng chuẩn, dùng thuốc hạ sốt an toàn theo cân nặng, chăm sóc mũi họng cho bé và các dấu hiệu cảnh báo đỏ cần đưa trẻ đi khám Nhi khoa ngay.",
      contentMarkdown: `## 1. Hiểu đúng về sốt & xử trí ban đầu cho trẻ nhỏ
Sốt không phải là bệnh mà là phản ứng miễn dịch có lợi giúp cơ thể trẻ ức chế virus và vi khuẩn. Khi nhiệt độ nách của trẻ từ **38,5°C trở lên** hoặc bé tỏ ra mệt mỏi, quấy khóc nhiều, cha mẹ có thể dùng thuốc hạ sốt **Paracetamol đúng liều 10–15 mg/kg cân nặng/lần**, cách nhau tối thiểu 4–6 giờ (không quá 5 lần/ngày).

Giữ phòng thoáng khí (26–28°C), cho bé mặc quần áo cotton mỏng thoáng, không ủ chăn kín và không chườm nước đá hay cồn vì dễ gây co mạch nguy hiểm.

## 2. Hỗ trợ đường thở & bù nước điện giải tại nhà
- **Vệ sinh mũi nhẹ nhàng:** Nhỏ hoặc xịt nước muối sinh lý 0,9% ấm trước khi ăn và trước khi ngủ giúp thông thoáng đường thở, giảm ho do dịch mũi chảy xuống họng.
- **Bù đủ nước:** Cho bé bú mẹ thường xuyên hơn, uống từng ngụm nước lọc nhỏ, nước trái cây loãng hoặc dung dịch Oresol pha đúng tỷ lệ ghi trên gói.
- **Dinh dưỡng mềm dễ tiêu:** Chia thành nhiều bữa nhỏ với cháo loãng, súp ấm; không ép bé ăn quá no dễ gây nôn trớ.

## 3. Vì sao tuyệt đối không tự ý dùng kháng sinh?
Hơn 80% trường hợp viêm đường hô hấp trên (cảm lạnh, viêm mũi họng cấp) ở trẻ em là do virus gây ra — kháng sinh hoàn toàn không có tác dụng với virus mà còn gây tiêu chảy, loạn khuẩn đường ruột và gia tăng nguy cơ kháng thuốc về sau. Chỉ dùng kháng sinh khi bác sĩ Nhi khoa thăm khám xác định có bội nhiễm vi khuẩn.

## 4. Dấu hiệu "cờ đỏ" cần đưa trẻ đến bệnh viện ngay
- Trẻ dưới 3 tháng tuổi sốt từ 38°C trở lên.
- Sốt cao kéo dài trên 48 giờ hoặc trên 39,5°C khó hạ.
- Thở nhanh, rút lõm lồng ngực, cánh mũi phập phồng hoặc môi tím tái.
- Nôn ói liên tục, bỏ bú/không uống được nước, co giật, ngủ li bì khó đánh thức hoặc phát ban xuất huyết.`,
      contentHtml: `<h2>1. Hiểu đúng về sốt &amp; xử trí ban đầu cho trẻ nhỏ</h2>
<p>Sốt không phải là bệnh mà là phản ứng miễn dịch có lợi giúp cơ thể trẻ ức chế virus và vi khuẩn. Khi nhiệt độ nách của trẻ từ <strong>38,5°C trở lên</strong> hoặc bé tỏ ra mệt mỏi, quấy khóc nhiều, cha mẹ có thể dùng thuốc hạ sốt <strong>Paracetamol đúng liều 10–15 mg/kg cân nặng/lần</strong>, cách nhau tối thiểu 4–6 giờ (không quá 5 lần/ngày).</p>
<p>Giữ phòng thoáng khí (26–28°C), cho bé mặc quần áo cotton mỏng thoáng, không ủ chăn kín và không chườm nước đá hay cồn vì dễ gây co mạch nguy hiểm.</p>
<h2>2. Hỗ trợ đường thở &amp; bù nước điện giải tại nhà</h2>
<ul>
<li><strong>Vệ sinh mũi nhẹ nhàng:</strong> Nhỏ hoặc xịt nước muối sinh lý 0,9% ấm trước khi ăn và trước khi ngủ giúp thông thoáng đường thở, giảm ho do dịch mũi chảy xuống họng.</li>
<li><strong>Bù đủ nước:</strong> Cho bé bú mẹ thường xuyên hơn, uống từng ngụm nước lọc nhỏ, nước trái cây loãng hoặc dung dịch Oresol pha đúng tỷ lệ ghi trên gói.</li>
<li><strong>Dinh dưỡng mềm dễ tiêu:</strong> Chia thành nhiều bữa nhỏ với cháo loãng, súp ấm; không ép bé ăn quá no dễ gây nôn trớ.</li>
</ul>
<h2>3. Vì sao tuyệt đối không tự ý dùng kháng sinh?</h2>
<p>Hơn 80% trường hợp viêm đường hô hấp trên (cảm lạnh, viêm mũi họng cấp) ở trẻ em là do virus gây ra — kháng sinh hoàn toàn không có tác dụng với virus mà còn gây tiêu chảy, loạn khuẩn đường ruột và gia tăng nguy cơ kháng thuốc về sau. Chỉ dùng kháng sinh khi bác sĩ Nhi khoa thăm khám xác định có bội nhiễm vi khuẩn.</p>
<h2>4. Dấu hiệu "cờ đỏ" cần đưa trẻ đến bệnh viện ngay</h2>
<ul>
<li>Trẻ dưới 3 tháng tuổi sốt từ 38°C trở lên.</li>
<li>Sốt cao kéo dài trên 48 giờ hoặc trên 39,5°C khó hạ.</li>
<li>Thở nhanh, rút lõm lồng ngực, cánh mũi phập phồng hoặc môi tím tái.</li>
<li>Nôn ói liên tục, bỏ bú/không uống được nước, co giật, ngủ li bì khó đánh thức hoặc phát ban xuất huyết.</li>
</ul>`,
    },
    en: {
      description:
        "Weight-based fever care, safe nasal hygiene and hydration tips for children, why antibiotics should not be self-prescribed, and red-flag symptoms needing urgent pediatric evaluation.",
      contentMarkdown: `## 1. Understanding fever & safe first-line care
Fever is a natural immune defense rather than a disease itself. When axillary temperature reaches **38.5°C or higher**—or your child looks uncomfortable—use weight-based **Paracetamol (10–15 mg/kg per dose)** spaced at least 4–6 hours apart (maximum 5 doses in 24 hours).

Keep the room comfortable (26–28°C), dress your child in light breathable cotton, and avoid cold-water baths, ice packs, or alcohol rubs.

## 2. Supporting comfortable breathing & hydration at home
- **Gentle nasal care:** Use warm 0.9% saline drops or spray before meals and bedtime to clear mucus and ease post-nasal cough.
- **Consistent fluids:** Offer frequent breastfeeds, small sips of water, diluted broth, or properly mixed oral rehydration solution.
- **Light meals:** Serve small portions of soft porridge or warm soup; avoid forcing food when appetite is low.

## 3. Why you should never self-prescribe antibiotics
Over 80% of childhood upper respiratory infections are viral. Antibiotics do not treat viruses and can trigger diarrhea, gut flora disruption, and antibiotic resistance. Only give antibiotics when prescribed after a pediatric examination.

## 4. Red-flag symptoms requiring immediate medical care
- Any infant under 3 months with a temperature ≥ 38°C.
- Fever lasting more than 48 hours or spiking above 39.5°C despite medication.
- Rapid breathing, chest retractions, flared nostrils, or bluish lips.
- Persistent vomiting, inability to drink, seizures, extreme lethargy, or non-blanching rash.`,
      contentHtml: `<h2>1. Understanding fever &amp; safe first-line care</h2>
<p>Fever is a natural immune defense rather than a disease itself. When axillary temperature reaches <strong>38.5°C or higher</strong>—or your child looks uncomfortable—use weight-based <strong>Paracetamol (10–15 mg/kg per dose)</strong> spaced at least 4–6 hours apart (maximum 5 doses in 24 hours).</p>
<p>Keep the room comfortable (26–28°C), dress your child in light breathable cotton, and avoid cold-water baths, ice packs, or alcohol rubs.</p>
<h2>2. Supporting comfortable breathing &amp; hydration at home</h2>
<ul>
<li><strong>Gentle nasal care:</strong> Use warm 0.9% saline drops or spray before meals and bedtime to clear mucus and ease post-nasal cough.</li>
<li><strong>Consistent fluids:</strong> Offer frequent breastfeeds, small sips of water, diluted broth, or properly mixed oral rehydration solution.</li>
<li><strong>Light meals:</strong> Serve small portions of soft porridge or warm soup; avoid forcing food when appetite is low.</li>
</ul>
<h2>3. Why you should never self-prescribe antibiotics</h2>
<p>Over 80% of childhood upper respiratory infections are viral. Antibiotics do not treat viruses and can trigger diarrhea, gut flora disruption, and antibiotic resistance. Only give antibiotics when prescribed after a pediatric examination.</p>
<h2>4. Red-flag symptoms requiring immediate medical care</h2>
<ul>
<li>Any infant under 3 months with a temperature ≥ 38°C.</li>
<li>Fever lasting more than 48 hours or spiking above 39.5°C despite medication.</li>
<li>Rapid breathing, chest retractions, flared nostrils, or bluish lips.</li>
<li>Persistent vomiting, inability to drink, seizures, extreme lethargy, or non-blanching rash.</li>
</ul>`,
    },
  },
  {
    matchViTitle: "Dấu Hiệu Sớm Cong Vẹo Cột Sống Học Đường & Loãng Xương Ở Người Lớn",
    vi: {
      description:
        "Cách cha mẹ tự kiểm tra lệch vai và nghiệm pháp cúi người Adams cho học sinh, kết hợp hướng dẫn dinh dưỡng, tập luyện và đo mật độ xương DEXA phòng ngừa loãng xương.",
      contentMarkdown: `## 1. Nhận diện sớm cong vẹo cột sống ở lứa tuổi học đường
Cong vẹo cột sống thường khởi phát âm thầm trong giai đoạn trẻ tăng trưởng nhanh (từ 8–15 tuổi), đặc biệt khi trẻ đeo cặp sách quá nặng lệch một vai hoặc ngồi học sai tư thế kéo dài. Phát hiện sớm giúp điều chỉnh hiệu quả bằng vật lý trị liệu và áo nẹp mà không cần phẫu thuật.

Cha mẹ có thể tự quan sát tại nhà theo **nghiệm pháp Adams** (cho trẻ đứng thẳng rồi cúi gập người về phía trước, hai tay thả lỏng):
- Hai bên vai không đều nhau, một bên cao một bên thấp rõ rệt.
- Một bên xương bả vai hoặc vùng lưng nhô cao hơn khi trẻ cúi người.
- Đường eo hai bên mất cân xứng, gấu áo hoặc gấu quần luôn bị lệch sang một bên.

## 2. Thói quen học tập & vận động giúp bảo vệ cột sống trẻ
- Chọn bàn ghế có chiều cao phù hợp vóc dáng trẻ; giữ khoảng cách mắt tới vở từ 30–35cm và đủ ánh sáng.
- Đeo ba lô hai quai bản rộng ôm sát lưng, tổng trọng lượng cặp sách không vượt quá **10% cân nặng** của trẻ.
- Khuyến khích trẻ tham gia bơi lội, bóng rổ, đu xà nhẹ hoặc các hoạt động ngoài trời ít nhất 45–60 phút mỗi ngày.

## 3. Phòng ngừa loãng xương và thoái hóa khớp ở người trưởng thành
Loãng xương được ví là bệnh lý "thầm lặng của khung xương" vì thường chỉ phát hiện sau một cú ngã gây gãy cổ xương đùi hoặc lún xẹp đốt sống. Để duy trì mật độ xương chắc khỏe:
- **Dinh dưỡng giàu Canxi & Vitamin D3:** Bổ sung sữa, sữa chua, phô mai, cá nhỏ ăn cả xương, đậu phụ và rau lá xanh đậm; tắm nắng sáng sớm 15–20 phút giúp tổng hợp Vitamin D3 tự nhiên.
- **Vận động chịu tải nhẹ:** Đi bộ nhanh, leo cầu thang vừa sức, thái cực quyền hoặc tập kháng lực nhẹ 3–4 buổi/tuần giúp kích thích tạo xương mới.
- **Tránh yếu tố làm mất xương:** Hạn chế thuốc lá, rượu bia, cà phê quá đậm và tuyệt đối không tự ý dùng thuốc giảm đau chứa corticoid kéo dài.

## 4. Khi nào nên khám chuyên khoa & đo mật độ xương DEXA tại Life Care?
- **Trẻ em và thanh thiếu niên:** Nên khám sàng lọc cột sống định kỳ mỗi năm học hoặc ngay khi thấy dấu hiệu lệch vai, đau mỏi lưng kéo dài.
- **Phụ nữ sau mãn kinh và người trên 50 tuổi:** Nên đo mật độ khoáng xương bằng máy **DEXA** mỗi 1–2 năm/lần tại Khoa Cơ xương khớp & Cột sống Life Care để phát hiện sớm thiếu xương và điều trị dự phòng kịp thời.`,
      contentHtml: `<h2>1. Nhận diện sớm cong vẹo cột sống ở lứa tuổi học đường</h2>
<p>Cong vẹo cột sống thường khởi phát âm thầm trong giai đoạn trẻ tăng trưởng nhanh (từ 8–15 tuổi), đặc biệt khi trẻ đeo cặp sách quá nặng lệch một vai hoặc ngồi học sai tư thế kéo dài. Phát hiện sớm giúp điều chỉnh hiệu quả bằng vật lý trị liệu và áo nẹp mà không cần phẫu thuật.</p>
<p>Cha mẹ có thể tự quan sát tại nhà theo <strong>nghiệm pháp Adams</strong> (cho trẻ đứng thẳng rồi cúi gập người về phía trước, hai tay thả lỏng):</p>
<ul>
<li>Hai bên vai không đều nhau, một bên cao một bên thấp rõ rệt.</li>
<li>Một bên xương bả vai hoặc vùng lưng nhô cao hơn khi trẻ cúi người.</li>
<li>Đường eo hai bên mất cân xứng, gấu áo hoặc gấu quần luôn bị lệch sang một bên.</li>
</ul>
<h2>2. Thói quen học tập &amp; vận động giúp bảo vệ cột sống trẻ</h2>
<ul>
<li>Chọn bàn ghế có chiều cao phù hợp vóc dáng trẻ; giữ khoảng cách mắt tới vở từ 30–35cm và đủ ánh sáng.</li>
<li>Đeo ba lô hai quai bản rộng ôm sát lưng, tổng trọng lượng cặp sách không vượt quá <strong>10% cân nặng</strong> của trẻ.</li>
<li>Khuyến khích trẻ tham gia bơi lội, bóng rổ, đu xà nhẹ hoặc các hoạt động ngoài trời ít nhất 45–60 phút mỗi ngày.</li>
</ul>
<h2>3. Phòng ngừa loãng xương và thoái hóa khớp ở người trưởng thành</h2>
<p>Loãng xương được ví là bệnh lý "thầm lặng của khung xương" vì thường chỉ phát hiện sau một cú ngã gây gãy cổ xương đùi hoặc lún xẹp đốt sống. Để duy trì mật độ xương chắc khỏe:</p>
<ul>
<li><strong>Dinh dưỡng giàu Canxi &amp; Vitamin D3:</strong> Bổ sung sữa, sữa chua, phô mai, cá nhỏ ăn cả xương, đậu phụ và rau lá xanh đậm; tắm nắng sáng sớm 15–20 phút giúp tổng hợp Vitamin D3 tự nhiên.</li>
<li><strong>Vận động chịu tải nhẹ:</strong> Đi bộ nhanh, leo cầu thang vừa sức, thái cực quyền hoặc tập kháng lực nhẹ 3–4 buổi/tuần giúp kích thích tạo xương mới.</li>
<li><strong>Tránh yếu tố làm mất xương:</strong> Hạn chế thuốc lá, rượu bia, cà phê quá đậm và tuyệt đối không tự ý dùng thuốc giảm đau chứa corticoid kéo dài.</li>
</ul>
<h2>4. Khi nào nên khám chuyên khoa &amp; đo mật độ xương DEXA tại Life Care?</h2>
<ul>
<li><strong>Trẻ em và thanh thiếu niên:</strong> Nên khám sàng lọc cột sống định kỳ mỗi năm học hoặc ngay khi thấy dấu hiệu lệch vai, đau mỏi lưng kéo dài.</li>
<li><strong>Phụ nữ sau mãn kinh và người trên 50 tuổi:</strong> Nên đo mật độ khoáng xương bằng máy <strong>DEXA</strong> mỗi 1–2 năm/lần tại Khoa Cơ xương khớp &amp; Cột sống Life Care để phát hiện sớm thiếu xương và điều trị dự phòng kịp thời.</li>
</ul>`,
    },
    en: {
      description:
        "How parents can perform a simple Adams forward-bend check for school-age scoliosis, plus nutrition, weight-bearing exercise, and DEXA scan guidelines for adult bone health.",
      contentMarkdown: `## 1. Spotting scoliosis early in school-age children
Scoliosis often develops quietly during rapid growth spurts (ages 8–15), especially alongside heavy one-shoulder backpacks or prolonged slouching. Early detection allows effective conservative management with targeted physical therapy or bracing.

Parents can screen posture at home using the **Adams forward-bend check** (child stands straight, then bends forward with arms relaxed):
- Noticeably uneven shoulder heights when standing tall.
- One shoulder blade or side of the rib cage appearing higher during the forward bend.
- An asymmetrical waistline or hem lines that consistently tilt to one side.

## 2. Healthy study & movement habits for growing spines
- Match desk and chair height to your child's stature with good lighting and a 30–35 cm reading distance.
- Use a wide-strap two-shoulder backpack kept under **10% of the child's body weight**.
- Encourage 45–60 minutes of daily active play such as swimming, basketball, or outdoor movement.

## 3. Protecting bone density and joint strength in adulthood
Osteoporosis weakens bones silently until a minor fall causes a hip or vertebral fracture. Build and preserve bone mass by:
- **Calcium & Vitamin D3:** Include dairy, fortified foods, tofu, small bony fish, and leafy greens alongside 15–20 minutes of gentle morning sunlight.
- **Weight-bearing exercise:** Practice brisk walking, tai chi, or light resistance training 3–4 days per week to stimulate bone remodeling.
- **Avoid bone-depleting habits:** Limit alcohol and smoking, and never take prolonged unprescribed steroid painkillers.

## 4. When to book an orthopedic screening & DEXA scan at Life Care
- **Children & teens:** Schedule an annual posture check or visit promptly if you observe uneven shoulders or recurring back fatigue.
- **Post-menopausal women & adults over 50:** Book a **DEXA bone mineral density scan** every 1–2 years at Life Care's Orthopedics & Spine Department for early osteopenia detection and prevention.`,
      contentHtml: `<h2>1. Spotting scoliosis early in school-age children</h2>
<p>Scoliosis often develops quietly during rapid growth spurts (ages 8–15), especially alongside heavy one-shoulder backpacks or prolonged slouching. Early detection allows effective conservative management with targeted physical therapy or bracing.</p>
<p>Parents can screen posture at home using the <strong>Adams forward-bend check</strong> (child stands straight, then bends forward with arms relaxed):</p>
<ul>
<li>Noticeably uneven shoulder heights when standing tall.</li>
<li>One shoulder blade or side of the rib cage appearing higher during the forward bend.</li>
<li>An asymmetrical waistline or hem lines that consistently tilt to one side.</li>
</ul>
<h2>2. Healthy study &amp; movement habits for growing spines</h2>
<ul>
<li>Match desk and chair height to your child's stature with good lighting and a 30–35 cm reading distance.</li>
<li>Use a wide-strap two-shoulder backpack kept under <strong>10% of the child's body weight</strong>.</li>
<li>Encourage 45–60 minutes of daily active play such as swimming, basketball, or outdoor movement.</li>
</ul>
<h2>3. Protecting bone density and joint strength in adulthood</h2>
<p>Osteoporosis weakens bones silently until a minor fall causes a hip or vertebral fracture. Build and preserve bone mass by:</p>
<ul>
<li><strong>Calcium &amp; Vitamin D3:</strong> Include dairy, fortified foods, tofu, small bony fish, and leafy greens alongside 15–20 minutes of gentle morning sunlight.</li>
<li><strong>Weight-bearing exercise:</strong> Practice brisk walking, tai chi, or light resistance training 3–4 days per week to stimulate bone remodeling.</li>
<li><strong>Avoid bone-depleting habits:</strong> Limit alcohol and smoking, and never take prolonged unprescribed steroid painkillers.</li>
</ul>
<h2>4. When to book an orthopedic screening &amp; DEXA scan at Life Care</h2>
<ul>
<li><strong>Children &amp; teens:</strong> Schedule an annual posture check or visit promptly if you observe uneven shoulders or recurring back fatigue.</li>
<li><strong>Post-menopausal women &amp; adults over 50:</strong> Book a <strong>DEXA bone mineral density scan</strong> every 1–2 years at Life Care's Orthopedics &amp; Spine Department for early osteopenia detection and prevention.</li>
</ul>`,
    },
  },
];

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) =>
      queryInterface.sequelize.query(sql, { replacements });

    for (const item of ENRICHED_ARTICLES) {
      const [rows] = await q(
        "SELECT handbook_id FROM handbook_translations WHERE lang = 'vi' AND title = ? LIMIT 1",
        [item.matchViTitle]
      );
      if (!rows.length) continue;
      const handbookId = Number(rows[0].handbook_id);

      for (const lang of ["vi", "en"]) {
        const tr = item[lang];
        await q(
          `UPDATE handbook_translations
             SET description = ?, content_markdown = ?, content_html = ?, updated_at = NOW()
           WHERE handbook_id = ? AND lang = ?`,
          [tr.description, tr.contentMarkdown, tr.contentHtml, handbookId, lang]
        );
      }
    }
  },

  down: async () => {
    // Nội dung bài viết chỉ cập nhật văn bản phong phú hơn, không xóa dữ liệu bài viết.
  },
};
