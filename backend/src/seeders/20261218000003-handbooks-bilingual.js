"use strict";

/**
 * Seed 7 bài viết cẩm nang sống khỏe song ngữ (vi / en) vào bảng handbooks + handbook_translations.
 * Phủ đủ 3 chủ đề lọc (Da liễu & Thẩm mỹ, Nhi khoa & Tiêm chủng, Cơ xương khớp & Cột sống) + 1 bài nổi bật Tổng quát/Tim mạch.
 * Idempotent: kiểm tra theo tiêu đề tiếng Việt trước khi chèn.
 */

const HANDBOOKS = [
  {
    category: "Tim mạch & Phòng bệnh",
    image: "https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=1000&q=80",
    authors: ["Bác sĩ Phạm Thu Hà"],
    reviewers: ["Bác sĩ Lê Minh Khoa"],
    publishedOn: "2026-12-10",
    lastReviewedOn: "2026-12-15",
    views: 1280,
    vi: {
      title: "Kiểm Soát Huyết Áp & Phòng Ngừa Đột Quỵ Sớm Cho Người Sau 35 Tuổi",
      description:
        "Hướng dẫn nhận biết dấu hiệu tăng huyết áp thầm lặng, nguyên tắc dinh dưỡng DASH và lịch tầm soát tim mạch định kỳ từ bác sĩ Life Care.",
      contentMarkdown: `## Vì sao tăng huyết áp được gọi là "kẻ giết người thầm lặng"?
Tăng huyết áp giai đoạn sớm thường không gây đau đầu hay chóng mặt rõ ràng, nhưng lại âm thầm làm tổn thương thành mạch máu, thận và tim trong nhiều năm.

## 4 nguyên tắc vàng giúp ổn định huyết áp tại nhà
- Giảm lượng muối ăn xuống dưới 5g/ngày, hạn chế thực phẩm chế biến sẵn và nước chấm mặn.
- Duy trì vận động thể lực mức trung bình 30 phút mỗi ngày (đi bộ nhanh, đạp xe, bơi lội).
- Đo huyết áp vào cùng một khung giờ buổi sáng và ghi nhật ký theo dõi trước mỗi kỳ tái khám.
- Ngủ đủ 7–8 giờ và kiểm soát căng thẳng bằng bài tập thở chậm.

## Khi nào cần tầm soát tim mạch chuyên sâu?
Người trên 35 tuổi, người có tiền sử gia đình bị đột quỵ hoặc mỡ máu cao nên khám định kỳ 6 tháng/lần với điện tâm đồ ECG và siêu âm Doppler mạch cảnh.`,
      contentHtml: `<h2>Vì sao tăng huyết áp được gọi là "kẻ giết người thầm lặng"?</h2>
<p>Tăng huyết áp giai đoạn sớm thường không gây đau đầu hay chóng mặt rõ ràng, nhưng lại âm thầm làm tổn thương thành mạch máu, thận và tim trong nhiều năm.</p>
<h2>4 nguyên tắc vàng giúp ổn định huyết áp tại nhà</h2>
<ul>
<li>Giảm lượng muối ăn xuống dưới 5g/ngày, hạn chế thực phẩm chế biến sẵn và nước chấm mặn.</li>
<li>Duy trì vận động thể lực mức trung bình 30 phút mỗi ngày (đi bộ nhanh, đạp xe, bơi lội).</li>
<li>Đo huyết áp vào cùng một khung giờ buổi sáng và ghi nhật ký theo dõi trước mỗi kỳ tái khám.</li>
<li>Ngủ đủ 7–8 giờ và kiểm soát căng thẳng bằng bài tập thở chậm.</li>
</ul>
<h2>Khi nào cần tầm soát tim mạch chuyên sâu?</h2>
<p>Người trên 35 tuổi, người có tiền sử gia đình bị đột quỵ hoặc mỡ máu cao nên khám định kỳ 6 tháng/lần với điện tâm đồ ECG và siêu âm Doppler mạch cảnh.</p>`,
    },
    en: {
      title: "Blood Pressure Control & Early Stroke Prevention After Age 35",
      description:
        "How to spot silent hypertension, follow the DASH nutrition principles, and schedule preventive cardiovascular check-ups with Life Care specialists.",
      contentMarkdown: `## Why is hypertension called the "silent killer"?
Early-stage high blood pressure rarely causes noticeable headaches or dizziness, yet it quietly damages blood vessel walls, kidneys, and the heart over many years.

## 4 daily habits to stabilize blood pressure
- Keep sodium intake below 5g of salt per day and limit processed or salty foods.
- Aim for 30 minutes of moderate aerobic activity daily (brisk walking, cycling, or swimming).
- Measure your blood pressure at the same morning hour and keep a log for your physician.
- Sleep 7–8 hours nightly and practice slow breathing to lower stress hormones.

## When should you book a cardiovascular screening?
Adults over 35, or anyone with a family history of stroke or high cholesterol, should schedule a check-up every 6 months including ECG and carotid Doppler ultrasound.`,
      contentHtml: `<h2>Why is hypertension called the "silent killer"?</h2>
<p>Early-stage high blood pressure rarely causes noticeable headaches or dizziness, yet it quietly damages blood vessel walls, kidneys, and the heart over many years.</p>
<h2>4 daily habits to stabilize blood pressure</h2>
<ul>
<li>Keep sodium intake below 5g of salt per day and limit processed or salty foods.</li>
<li>Aim for 30 minutes of moderate aerobic activity daily (brisk walking, cycling, or swimming).</li>
<li>Measure your blood pressure at the same morning hour and keep a log for your physician.</li>
<li>Sleep 7–8 hours nightly and practice slow breathing to lower stress hormones.</li>
</ul>
<h2>When should you book a cardiovascular screening?</h2>
<p>Adults over 35, or anyone with a family history of stroke or high cholesterol, should schedule a check-up every 6 months including ECG and carotid Doppler ultrasound.</p>`,
    },
  },
  {
    category: "Da liễu & Thẩm mỹ",
    image: "https://images.unsplash.com/photo-1556228578-0d85b1a4d571?auto=format&fit=crop&w=1000&q=80",
    authors: ["ThS.BS Ngô Thị Mỹ Lành"],
    reviewers: ["Bác sĩ Lê Minh Khoa"],
    publishedOn: "2026-12-08",
    lastReviewedOn: "2026-12-14",
    views: 940,
    vi: {
      title: "Điều Trị Nám Da Chuẩn Y Khoa: Nguyên Nhân Và Phác Đồ An Toàn",
      description:
        "Phân biệt nám mảng, nám chân sâu và hướng dẫn chống nắng, kết hợp hoạt chất điều trị nám da an toàn tránh tăng sắc tố sau viêm.",
      contentMarkdown: `## Nguyên nhân chính gây nám da ở phụ nữ
Nám da hình thành do sự tăng sinh quá mức sắc tố melanin dưới tác động của tia UVA/UVB, thay đổi nội tiết tố sau sinh hoặc sử dụng mỹ phẩm không rõ nguồn gốc.

## Chống nắng đúng cách — bước quan trọng nhất
- Chọn kem chống nắng phổ rộng SPF 50+, PA++++ và thoa lại sau mỗi 3 giờ khi ở ngoài trời.
- Che chắn cơ học bằng mũ rộng vành và kính râm khi ra nắng từ 10h đến 15h.

## Lưu ý khi điều trị nám da tại bệnh viện
Tránh tự ý dùng kem trộn chứa corticoid làm mỏng da; hãy thăm khám bác sĩ da liễu để soi da phân tích tầng sắc tố trước khi phối hợp thuốc bôi hoặc laser.`,
      contentHtml: `<h2>Nguyên nhân chính gây nám da ở phụ nữ</h2>
<p>Nám da hình thành do sự tăng sinh quá mức sắc tố melanin dưới tác động của tia UVA/UVB, thay đổi nội tiết tố sau sinh hoặc sử dụng mỹ phẩm không rõ nguồn gốc.</p>
<h2>Chống nắng đúng cách — bước quan trọng nhất</h2>
<ul>
<li>Chọn kem chống nắng phổ rộng SPF 50+, PA++++ và thoa lại sau mỗi 3 giờ khi ở ngoài trời.</li>
<li>Che chắn cơ học bằng mũ rộng vành và kính râm khi ra nắng từ 10h đến 15h.</li>
</ul>
<h2>Lưu ý khi điều trị nám da tại bệnh viện</h2>
<p>Tránh tự ý dùng kem trộn chứa corticoid làm mỏng da; hãy thăm khám bác sĩ da liễu để soi da phân tích tầng sắc tố trước khi phối hợp thuốc bôi hoặc laser.</p>`,
    },
    en: {
      title: "Medical-Grade Melasma & Skin Care: Causes and Safe Protocols",
      description:
        "How to distinguish superficial from dermal melasma, apply broad-spectrum sunscreen properly, and avoid rebound hyperpigmentation.",
      contentMarkdown: `## Primary causes of facial melasma
Melasma develops from excess melanin production triggered by UVA/UVB exposure, hormonal shifts during or after pregnancy, or unverified skincare products.

## Proper sun protection — the essential first step
- Use broad-spectrum SPF 50+ PA++++ sunscreen and reapply every 3 hours outdoors.
- Pair sunscreen with wide-brimmed hats and UV-blocking sunglasses between 10 AM and 3 PM.

## Clinical guidance for treating melasma
Avoid unprescribed corticosteroid creams that thin the skin; consult a dermatologist for skin imaging to assess pigment depth before combining topicals or laser therapy.`,
      contentHtml: `<h2>Primary causes of facial melasma</h2>
<p>Melasma develops from excess melanin production triggered by UVA/UVB exposure, hormonal shifts during or after pregnancy, or unverified skincare products.</p>
<h2>Proper sun protection — the essential first step</h2>
<ul>
<li>Use broad-spectrum SPF 50+ PA++++ sunscreen and reapply every 3 hours outdoors.</li>
<li>Pair sunscreen with wide-brimmed hats and UV-blocking sunglasses between 10 AM and 3 PM.</li>
</ul>
<h2>Clinical guidance for treating melasma</h2>
<p>Avoid unprescribed corticosteroid creams that thin the skin; consult a dermatologist for skin imaging to assess pigment depth before combining topicals or laser therapy.</p>`,
    },
  },
  {
    category: "Nhi khoa & Tiêm chủng",
    image: "https://images.unsplash.com/photo-1584515933487-779824d29309?auto=format&fit=crop&w=1000&q=80",
    authors: ["Bác sĩ Võ Quốc Bảo"],
    reviewers: ["Bác sĩ Lê Minh Khoa"],
    publishedOn: "2026-12-07",
    lastReviewedOn: "2026-12-13",
    views: 1120,
    vi: {
      title: "Lịch Tiêm Chủng Đầy Đủ Cho Trẻ Em Dưới 5 Tuổi Cha Mẹ Cần Nhớ",
      description:
        "Tổng hợp các mũi vắc xin quan trọng cho trẻ sơ sinh và trẻ nhỏ, cách theo dõi phản ứng sau tiêm và dấu hiệu cần đưa bé đi khám ngay.",
      contentMarkdown: `## Vì sao cần tiêm chủng đúng lịch cho trẻ em?
Hệ miễn dịch của trẻ dưới 5 tuổi còn non yếu; tiêm phòng đầy đủ và đúng mốc thời gian giúp bảo vệ bé trước các bệnh truyền nhiễm nguy hiểm như phế cầu, sởi, bạch hầu và cúm mùa.

## Những lưu ý trước và sau khi đưa bé đi tiêm chủng
- Mang theo sổ tiêm chủng để bác sĩ Nhi khoa đối chiếu và khám sàng lọc kỹ trước tiêm.
- Theo dõi trẻ tại phòng khám ít nhất 30 phút sau tiêm và tiếp tục quan sát 24–48 giờ tại nhà.
- Cho bé bú nhiều hơn hoặc uống đủ nước, mặc quần áo thoáng mát nếu trẻ sốt nhẹ sau tiêm.

## Dấu hiệu cần đưa bé đến cơ sở y tế ngay
Sốt cao trên 39°C không hạ, phát ban toàn thân, thở nhanh hoặc quấy khóc kéo dài không dứt.`,
      contentHtml: `<h2>Vì sao cần tiêm chủng đúng lịch cho trẻ em?</h2>
<p>Hệ miễn dịch của trẻ dưới 5 tuổi còn non yếu; tiêm phòng đầy đủ và đúng mốc thời gian giúp bảo vệ bé trước các bệnh truyền nhiễm nguy hiểm như phế cầu, sởi, bạch hầu và cúm mùa.</p>
<h2>Những lưu ý trước và sau khi đưa bé đi tiêm chủng</h2>
<ul>
<li>Mang theo sổ tiêm chủng để bác sĩ Nhi khoa đối chiếu và khám sàng lọc kỹ trước tiêm.</li>
<li>Theo dõi trẻ tại phòng khám ít nhất 30 phút sau tiêm và tiếp tục quan sát 24–48 giờ tại nhà.</li>
<li>Cho bé bú nhiều hơn hoặc uống đủ nước, mặc quần áo thoáng mát nếu trẻ sốt nhẹ sau tiêm.</li>
</ul>
<h2>Dấu hiệu cần đưa bé đến cơ sở y tế ngay</h2>
<p>Sốt cao trên 39°C không hạ, phát ban toàn thân, thở nhanh hoặc quấy khóc kéo dài không dứt.</p>`,
    },
    en: {
      title: "Essential Pediatric Vaccination Schedule for Children Under 5",
      description:
        "Key immunizations for infants and toddlers, how to monitor post-vaccination reactions safely, and warning signs requiring prompt pediatric care.",
      contentMarkdown: `## Why on-time childhood vaccination matters
Children under 5 have developing immune systems. Timely vaccination shields little ones against serious infections including pneumococcal disease, measles, diphtheria, and seasonal influenza.

## Before and after your child's vaccination visit
- Bring your child's immunization record so our pediatrician can complete a thorough pre-shot screening.
- Stay at the clinic for at least 30 minutes after injection and continue observing your child for 24–48 hours at home.
- Offer extra fluids or breastfeeding and dress your child lightly if a mild fever occurs.

## Warning signs requiring immediate medical attention
Seek care promptly if your child develops a fever above 39°C that does not subside, widespread rash, rapid breathing, or inconsolable crying.`,
      contentHtml: `<h2>Why on-time childhood vaccination matters</h2>
<p>Children under 5 have developing immune systems. Timely vaccination shields little ones against serious infections including pneumococcal disease, measles, diphtheria, and seasonal influenza.</p>
<h2>Before and after your child's vaccination visit</h2>
<ul>
<li>Bring your child's immunization record so our pediatrician can complete a thorough pre-shot screening.</li>
<li>Stay at the clinic for at least 30 minutes after injection and continue observing your child for 24–48 hours at home.</li>
<li>Offer extra fluids or breastfeeding and dress your child lightly if a mild fever occurs.</li>
</ul>
<h2>Warning signs requiring immediate medical attention</h2>
<p>Seek care promptly if your child develops a fever above 39°C that does not subside, widespread rash, rapid breathing, or inconsolable crying.</p>`,
    },
  },
  {
    category: "Cơ xương khớp & Cột sống",
    image: "https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=1000&q=80",
    authors: ["Giáo sư Vũ Văn Hòe"],
    reviewers: ["Bác sĩ Lê Minh Khoa"],
    publishedOn: "2026-12-06",
    lastReviewedOn: "2026-12-12",
    views: 875,
    vi: {
      title: "Phòng Ngừa Thoát Vị Đĩa Đệm & Đau Cột Sống Cho Dân Văn Phòng",
      description:
        "Cách chỉnh tư thế ngồi làm việc chuẩn công thái học, bài tập giãn cơ cổ vai gáy 5 phút và dấu hiệu chèn ép rễ thần kinh cần chụp MRI.",
      contentMarkdown: `## Tư thế ngồi sai gây áp lực lên cột sống như thế nào?
Ngồi cúi đầu nhìn màn hình nhiều giờ liên tục làm tăng gấp 3 lần tải trọng lên đĩa đệm cột sống cổ và thắt lưng, dễ dẫn đến thoái hóa sớm và thoát vị đĩa đệm.

## 3 thay đổi nhỏ bảo vệ cột sống mỗi ngày
- Đặt mép trên màn hình ngang tầm mắt, giữ lưng thẳng tựa vào ghế và bàn chân đặt phẳng trên sàn.
- Đứng dậy đi lại, xoay vai và giãn cơ thắt lưng 5 phút sau mỗi 50–60 phút làm việc.
- Tăng cường nhóm cơ lõi (core) bằng bơi lội, plank nhẹ hoặc yoga phục hồi.

## Khi nào cần khám chuyên khoa Cơ xương khớp?
Nếu đau lưng lan xuống mông – chân kèm tê bì, yếu cơ hoặc đau tăng khi ho hắt hơi, hãy khám bác sĩ chuyên khoa để được đánh giá và chụp cộng hưởng từ khi cần thiết.`,
      contentHtml: `<h2>Tư thế ngồi sai gây áp lực lên cột sống như thế nào?</h2>
<p>Ngồi cúi đầu nhìn màn hình nhiều giờ liên tục làm tăng gấp 3 lần tải trọng lên đĩa đệm cột sống cổ và thắt lưng, dễ dẫn đến thoái hóa sớm và thoát vị đĩa đệm.</p>
<h2>3 thay đổi nhỏ bảo vệ cột sống mỗi ngày</h2>
<ul>
<li>Đặt mép trên màn hình ngang tầm mắt, giữ lưng thẳng tựa vào ghế và bàn chân đặt phẳng trên sàn.</li>
<li>Đứng dậy đi lại, xoay vai và giãn cơ thắt lưng 5 phút sau mỗi 50–60 phút làm việc.</li>
<li>Tăng cường nhóm cơ lõi (core) bằng bơi lội, plank nhẹ hoặc yoga phục hồi.</li>
</ul>
<h2>Khi nào cần khám chuyên khoa Cơ xương khớp?</h2>
<p>Nếu đau lưng lan xuống mông – chân kèm tê bì, yếu cơ hoặc đau tăng khi ho hắt hơi, hãy khám bác sĩ chuyên khoa để được đánh giá và chụp cộng hưởng từ khi cần thiết.</p>`,
    },
    en: {
      title: "Preventing Herniated Discs & Spine Pain for Desk Workers",
      description:
        "Ergonomic workstation setup, 5-minute neck and spine stretches, and nerve-compression symptoms that call for an orthopedic evaluation.",
      contentMarkdown: `## How poor posture stresses your spine
Hunching over a screen for hours triples mechanical load on cervical and lumbar spinal discs, accelerating degeneration and disc herniation.

## 3 daily adjustments to protect your spine and joints
- Align the top edge of your monitor with eye level, support your lower back, and keep both feet flat on the floor.
- Stand up, roll your shoulders, and stretch your lower back for 5 minutes every hour.
- Strengthen your core muscles through swimming, gentle planks, or restorative yoga.

## When to see an Orthopedics & Spine specialist
If back pain radiates into the buttocks or legs with numbness, tingling, or muscle weakness, book a specialist consultation for clinical testing and MRI if indicated.`,
      contentHtml: `<h2>How poor posture stresses your spine</h2>
<p>Hunching over a screen for hours triples mechanical load on cervical and lumbar spinal discs, accelerating degeneration and disc herniation.</p>
<h2>3 daily adjustments to protect your spine and joints</h2>
<ul>
<li>Align the top edge of your monitor with eye level, support your lower back, and keep both feet flat on the floor.</li>
<li>Stand up, roll your shoulders, and stretch your lower back for 5 minutes every hour.</li>
<li>Strengthen your core muscles through swimming, gentle planks, or restorative yoga.</li>
</ul>
<h2>When to see an Orthopedics & Spine specialist</h2>
<p>If back pain radiates into the buttocks or legs with numbness, tingling, or muscle weakness, book a specialist consultation for clinical testing and MRI if indicated.</p>`,
    },
  },
  {
    category: "Da liễu & Thẩm mỹ",
    image: "https://images.unsplash.com/photo-1512290923902-8a9f81dc236c?auto=format&fit=crop&w=1000&q=80",
    authors: ["ThS.BS Ngô Thị Mỹ Lành"],
    reviewers: ["Bác sĩ Phạm Thu Hà"],
    publishedOn: "2026-12-05",
    lastReviewedOn: "2026-12-11",
    views: 760,
    vi: {
      title: "Chăm Sóc Hàng Rào Bảo Vệ Da & Ngăn Ngừa Lão Hóa Sớm Từ Tuổi 25",
      description:
        "Quy trình chăm sóc da tối giản buổi sáng – tối giúp phục hồi độ ẩm, giảm nếp nhăn li ti và giữ làn da khỏe mạnh bền vững.",
      contentMarkdown: `## Hàng rào bảo vệ da quan trọng như thế nào?
Lớp màng ẩm tự nhiên giúp khóa nước và ngăn vi khuẩn, bụi mịn xâm nhập. Lạm dụng tẩy tế bào chết mạnh dễ khiến da đỏ rát, bong tróc và nhanh lão hóa.

## Chu trình chăm sóc da chuẩn khoa học
- Làm sạch dịu nhẹ với sữa rửa mặt có độ pH 5.5, không gây căng kít.
- Dưỡng ẩm đều đặn bằng Ceramide, Hyaluronic Acid hoặc Niacinamide nồng độ phù hợp.
- Chống nắng mỗi sáng kể cả khi trời râm hoặc làm việc gần cửa sổ.`,
      contentHtml: `<h2>Hàng rào bảo vệ da quan trọng như thế nào?</h2>
<p>Lớp màng ẩm tự nhiên giúp khóa nước và ngăn vi khuẩn, bụi mịn xâm nhập. Lạm dụng tẩy tế bào chết mạnh dễ khiến da đỏ rát, bong tróc và nhanh lão hóa.</p>
<h2>Chu trình chăm sóc da chuẩn khoa học</h2>
<ul>
<li>Làm sạch dịu nhẹ với sữa rửa mặt có độ pH 5.5, không gây căng kít.</li>
<li>Dưỡng ẩm đều đặn bằng Ceramide, Hyaluronic Acid hoặc Niacinamide nồng độ phù hợp.</li>
<li>Chống nắng mỗi sáng kể cả khi trời râm hoặc làm việc gần cửa sổ.</li>
</ul>`,
    },
    en: {
      title: "Skin Barrier Care & Early Anti-Aging Routine From Age 25",
      description:
        "A minimalist morning-to-night dermatology routine to restore moisture, soften fine lines, and keep your facial skin resilient.",
      contentMarkdown: `## Why your skin barrier matters
Your skin's natural lipid barrier locks in hydration and blocks pollutants. Over-exfoliating strips this barrier, leading to redness, irritation, and premature aging.

## A dermatologist-approved minimalist routine
- Cleanse gently with a pH-balanced (~5.5) non-stripping facial cleanser.
- Moisturize daily with Ceramides, Hyaluronic Acid, or moderate-strength Niacinamide.
- Apply broad-spectrum sunscreen every morning, even on cloudy days or indoors near windows.`,
      contentHtml: `<h2>Why your skin barrier matters</h2>
<p>Your skin's natural lipid barrier locks in hydration and blocks pollutants. Over-exfoliating strips this barrier, leading to redness, irritation, and premature aging.</p>
<h2>A dermatologist-approved minimalist routine</h2>
<ul>
<li>Cleanse gently with a pH-balanced (~5.5) non-stripping facial cleanser.</li>
<li>Moisturize daily with Ceramides, Hyaluronic Acid, or moderate-strength Niacinamide.</li>
<li>Apply broad-spectrum sunscreen every morning, even on cloudy days or indoors near windows.</li>
</ul>`,
    },
  },
  {
    category: "Nhi khoa & Tiêm chủng",
    image: "https://images.unsplash.com/photo-1516627145497-ae6968895b74?auto=format&fit=crop&w=1000&q=80",
    authors: ["Bác sĩ Võ Quốc Bảo"],
    reviewers: ["Phó giáo sư Lê Thị Tuyết Lan"],
    publishedOn: "2026-12-04",
    lastReviewedOn: "2026-12-10",
    views: 830,
    vi: {
      title: "Chăm Sóc Trẻ Em Bị Sốt & Viêm Đường Hô Hấp Tại Nhà An Toàn",
      description:
        "Hướng dẫn đo nhiệt độ chính xác, bù nước điện giải, vệ sinh mũi họng cho trẻ nhỏ và các mốc cảnh báo cần nhập viện sớm.",
      contentMarkdown: `## Xử trí đúng khi trẻ em bị sốt
Sốt là phản ứng miễn dịch tự nhiên giúp cơ thể trẻ chống lại virus và vi khuẩn. Cha mẹ cần giữ phòng thoáng mát, mặc quần áo mỏng và dùng thuốc hạ sốt đúng liều theo cân nặng khi trẻ sốt từ 38,5°C.

## Cách hỗ trợ hô hấp và dinh dưỡng cho bé
- Rửa mũi bằng nước muối sinh lý ấm trước bữa ăn và trước khi đi ngủ giúp bé dễ thở.
- Chia nhỏ bữa ăn mềm, dễ tiêu và bổ sung đủ nước hoặc dung dịch Oresol pha đúng tỷ lệ.

## Tuyệt đối không tự ý dùng kháng sinh
Phần lớn viêm hô hấp trên ở trẻ nhỏ do virus gây ra; hãy đưa bé khám Nhi khoa để bác sĩ chẩn đoán chính xác nguyên nhân.`,
      contentHtml: `<h2>Xử trí đúng khi trẻ em bị sốt</h2>
<p>Sốt là phản ứng miễn dịch tự nhiên giúp cơ thể trẻ chống lại virus và vi khuẩn. Cha mẹ cần giữ phòng thoáng mát, mặc quần áo mỏng và dùng thuốc hạ sốt đúng liều theo cân nặng khi trẻ sốt từ 38,5°C.</p>
<h2>Cách hỗ trợ hô hấp và dinh dưỡng cho bé</h2>
<ul>
<li>Rửa mũi bằng nước muối sinh lý ấm trước bữa ăn và trước khi đi ngủ giúp bé dễ thở.</li>
<li>Chia nhỏ bữa ăn mềm, dễ tiêu và bổ sung đủ nước hoặc dung dịch Oresol pha đúng tỷ lệ.</li>
</ul>
<h2>Tuyệt đối không tự ý dùng kháng sinh</h2>
<p>Phần lớn viêm hô hấp trên ở trẻ nhỏ do virus gây ra; hãy đưa bé khám Nhi khoa để bác sĩ chẩn đoán chính xác nguyên nhân.</p>`,
    },
    en: {
      title: "Safe Home Care for Children With Fever & Respiratory Infections",
      description:
        "Accurate fever monitoring, hydration tips, gentle nasal care for kids, and red-flag symptoms that require a pediatric visit.",
      contentMarkdown: `## Managing childhood fever safely
Fever is a natural immune response helping children fight off viruses and bacteria. Keep the room ventilated, dress your child lightly, and use weight-based fever reducers only when needed (typically ≥ 38.5°C).

## Breathing comfort and hydration
- Use gentle warm saline nasal drops before meals and bedtime to clear congestion.
- Offer frequent small soft meals and plenty of water or properly mixed oral rehydration solution.

## Avoid self-prescribing antibiotics
Most upper respiratory infections in children are viral; always consult a pediatrician for an accurate diagnosis before starting antibiotics.`,
      contentHtml: `<h2>Managing childhood fever safely</h2>
<p>Fever is a natural immune response helping children fight off viruses and bacteria. Keep the room ventilated, dress your child lightly, and use weight-based fever reducers only when needed (typically ≥ 38.5°C).</p>
<h2>Breathing comfort and hydration</h2>
<ul>
<li>Use gentle warm saline nasal drops before meals and bedtime to clear congestion.</li>
<li>Offer frequent small soft meals and plenty of water or properly mixed oral rehydration solution.</li>
</ul>
<h2>Avoid self-prescribing antibiotics</h2>
<p>Most upper respiratory infections in children are viral; always consult a pediatrician for an accurate diagnosis before starting antibiotics.</p>`,
    },
  },
  {
    category: "Cơ xương khớp & Cột sống",
    image: "https://images.unsplash.com/photo-1518611012118-696072aa579a?auto=format&fit=crop&w=1000&q=80",
    authors: ["Giáo sư Vũ Văn Hòe"],
    reviewers: ["Bác sĩ Lê Minh Khoa"],
    publishedOn: "2026-12-03",
    lastReviewedOn: "2026-12-09",
    views: 695,
    vi: {
      title: "Dấu Hiệu Sớm Cong Vẹo Cột Sống Học Đường & Loãng Xương Ở Người Lớn",
      description:
        "Cách tự kiểm tra lệch vai ở học sinh và hướng dẫn đo mật độ xương DEXA giúp phát hiện sớm bệnh lý xương khớp.",
      contentMarkdown: `## Nhận diện sớm cong vẹo cột sống ở lứa tuổi học đường
Cha mẹ có thể quan sát khi trẻ đứng thẳng: hai vai không đều nhau, một bên xương bả vai nhô cao hoặc đường eo lệch sang một bên là dấu hiệu cần khám sàng lọc cột sống sớm.

## Phòng ngừa loãng xương và thoái hóa khớp ở người trưởng thành
- Bổ sung canxi từ sữa, cá nhỏ, rau lá xanh đậm kết hợp tắm nắng sáng sớm tổng hợp Vitamin D3.
- Duy trì các bài tập chịu tải nhẹ như đi bộ, tập kháng lực giúp duy trì mật độ xương.
- Thực hiện đo mật độ loãng xương DEXA định kỳ với phụ nữ sau mãn kinh và người trên 50 tuổi.`,
      contentHtml: `<h2>Nhận diện sớm cong vẹo cột sống ở lứa tuổi học đường</h2>
<p>Cha mẹ có thể quan sát khi trẻ đứng thẳng: hai vai không đều nhau, một bên xương bả vai nhô cao hoặc đường eo lệch sang một bên là dấu hiệu cần khám sàng lọc cột sống sớm.</p>
<h2>Phòng ngừa loãng xương và thoái hóa khớp ở người trưởng thành</h2>
<ul>
<li>Bổ sung canxi từ sữa, cá nhỏ, rau lá xanh đậm kết hợp tắm nắng sáng sớm tổng hợp Vitamin D3.</li>
<li>Duy trì các bài tập chịu tải nhẹ như đi bộ, tập kháng lực giúp duy trì mật độ xương.</li>
<li>Thực hiện đo mật độ loãng xương DEXA định kỳ với phụ nữ sau mãn kinh và người trên 50 tuổi.</li>
</ul>`,
    },
    en: {
      title: "Early Signs of School-Age Scoliosis & Adult Osteoporosis Prevention",
      description:
        "How parents can spot uneven shoulders early and when adults should schedule a DEXA bone density scan for spine and joint health.",
      contentMarkdown: `## Spotting scoliosis early in school-age children
Check posture while standing straight: uneven shoulders, one prominent shoulder blade, or an asymmetrical waistline are early signs warranting a spine screening.

## Protecting bone and joint strength in adulthood
- Include calcium-rich foods (dairy, leafy greens, fortified foods) paired with morning sunlight for Vitamin D3.
- Stay active with weight-bearing walking and light resistance training to maintain bone mass.
- Schedule routine DEXA bone mineral density scans for post-menopausal women and adults over 50.`,
      contentHtml: `<h2>Spotting scoliosis early in school-age children</h2>
<p>Check posture while standing straight: uneven shoulders, one prominent shoulder blade, or an asymmetrical waistline are early signs warranting a spine screening.</p>
<h2>Protecting bone and joint strength in adulthood</h2>
<ul>
<li>Include calcium-rich foods (dairy, leafy greens, fortified foods) paired with morning sunlight for Vitamin D3.</li>
<li>Stay active with weight-bearing walking and light resistance training to maintain bone mass.</li>
<li>Schedule routine DEXA bone mineral density scans for post-menopausal women and adults over 50.</li>
</ul>`,
    },
  },
];

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });

    for (const h of HANDBOOKS) {
      const [existing] = await q(
        "SELECT handbook_id FROM handbook_translations WHERE lang = 'vi' AND title = ? LIMIT 1",
        [h.vi.title]
      );
      let handbookId;
      if (existing.length) {
        handbookId = Number(existing[0].handbook_id);
      } else {
        const [ins] = await q(
          `INSERT INTO handbooks (image, category, authors, reviewers, published_on, last_reviewed_on, views)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            h.image,
            h.category,
            JSON.stringify(h.authors),
            JSON.stringify(h.reviewers),
            h.publishedOn,
            h.lastReviewedOn,
            h.views,
          ]
        );
        handbookId = typeof ins === "number" ? ins : Number(ins.insertId);
      }

      for (const lang of ["vi", "en"]) {
        const tr = h[lang];
        await q(
          `INSERT INTO handbook_translations (handbook_id, lang, title, description, content_markdown, content_html)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            title = VALUES(title),
            description = VALUES(description),
            content_markdown = VALUES(content_markdown),
            content_html = VALUES(content_html)`,
          [handbookId, lang, tr.title, tr.description, tr.contentMarkdown, tr.contentHtml]
        );
      }
    }
  },

  down: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });
    const titles = HANDBOOKS.map((h) => h.vi.title);
    if (titles.length) {
      await q(
        `DELETE FROM handbooks WHERE id IN (
          SELECT handbook_id FROM (
            SELECT handbook_id FROM handbook_translations WHERE lang = 'vi' AND title IN (${titles.map(() => "?").join(",")})
          ) t
        )`,
        titles
      );
    }
  },
};
