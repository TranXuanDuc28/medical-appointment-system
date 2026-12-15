"use strict";

/**
 * Bổ sung hồ sơ chuyên môn chi tiết song ngữ (VI / EN) cho toàn bộ 10 bác sĩ
 * trong doctor_profile_translations và đảm bảo đủ 14 ngày lịch khám (T1..T8)
 * trong appointment_slots cho cả 10 bác sĩ. Idempotent, an toàn chạy lại nhiều lần.
 */

const PROFILES = [
  {
    email: "bacsi1@demo.local",
    vi: {
      description:
        "Bác sĩ chuyên khoa Nội tổng quát với hơn 10 năm kinh nghiệm khám tầm soát, điều trị bệnh lý mạn tính (tăng huyết áp, đái tháo đường, rối loạn mỡ máu) và chăm sóc sức khỏe toàn diện.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Khám tổng quát định kỳ, phân tích chuyên sâu chỉ số xét nghiệm máu, chức năng gan – thận và chuyển hóa.</li>
<li>Quản lý điều trị dài hạn các bệnh lý nội khoa mạn tính: tăng huyết áp, đái tháo đường type 2, rối loạn lipid máu, gout.</li>
<li>Tư vấn lộ trình dinh dưỡng, kiểm soát cân nặng và phòng ngừa sớm biến chứng tim mạch – chuyển hóa.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Tốt nghiệp Bác sĩ Đa khoa – Trường Đại học Y Dược Huế; hoàn thành chứng chỉ chuyên khoa Nội tổng quát.</li>
<li>Hơn 10 năm trực tiếp khám ngoại trú và quản lý hồ sơ sức khỏe gia đình tại Đà Nẵng.</li>
<li>Hiện là Bác sĩ phụ trách Khoa Nội tổng quát (Phòng P101 – Tầng 1), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Internal Medicine specialist with 10+ years of experience in preventive check-ups, chronic disease care (hypertension, diabetes, dyslipidemia), and holistic primary health management.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Comprehensive periodic check-ups with thorough interpretation of blood panels, liver/kidney function, and metabolic markers.</li>
<li>Long-term management of chronic internal conditions including hypertension, type 2 diabetes, hyperlipidemia, and gout.</li>
<li>Personalized nutrition, weight management, and early cardiometabolic risk prevention.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Doctor of Medicine (MD), Hue University of Medicine and Pharmacy; certified in General Internal Medicine.</li>
<li>Over 10 years of outpatient internal medicine and family health management in Da Nang.</li>
<li>Currently Lead Physician, General Medicine Department (Room P101 – Floor 1), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi2@demo.local",
    vi: {
      description:
        "Bác sĩ chuyên khoa Tim mạch chuyên sâu chẩn đoán và điều trị tăng huyết áp, bệnh mạch vành, rối loạn nhịp tim và siêu âm Doppler tim – mạch máu.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Khám, chẩn đoán và điều trị tăng huyết áp kháng trị, suy tim, bệnh động mạch vành và rối loạn nhịp tim.</li>
<li>Thực hiện và đọc chuyên sâu Điện tâm đồ ECG 12 chuyển đạo, Holter huyết áp/nhịp tim và Siêu âm Doppler tim – mạch cảnh.</li>
<li>Tư vấn tầm soát dự phòng nhồi máu cơ tim và đột quỵ cho người sau 35 tuổi và nhóm nguy cơ cao.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Tốt nghiệp Bác sĩ Đa khoa &amp; chuyên khoa Tim mạch học lâm sàng; thành viên Hội Tim mạch học Việt Nam.</li>
<li>Hơn 10 năm kinh nghiệm thăm khám và theo dõi bệnh nhân tim mạch ngoại trú – nội trú.</li>
<li>Hiện công tác tại Khoa Tim mạch (Phòng P102 – Tầng 1), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Cardiology specialist focusing on hypertension, coronary artery disease, arrhythmias, and non-invasive cardiac & carotid Doppler ultrasound.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Diagnosis and management of hypertension, heart failure, coronary artery disease, and cardiac arrhythmias.</li>
<li>Advanced interpretation of 12-lead ECG, ambulatory Holter monitoring, and cardiac/carotid Doppler ultrasound.</li>
<li>Preventive cardiovascular risk stratification for adults over 35 and high-risk individuals.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Doctor of Medicine with postgraduate Cardiology specialization; member of the Vietnam National Heart Association.</li>
<li>Over 10 years of clinical cardiology experience across inpatient and outpatient care.</li>
<li>Currently practicing at the Cardiology Department (Room P102 – Floor 1), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi3@demo.local",
    vi: {
      description:
        "Bác sĩ chuyên khoa Nhi với hơn 10 năm kinh nghiệm khám chữa bệnh hô hấp, tiêu hóa, dinh dưỡng trẻ nhỏ và tư vấn tiêm chủng an toàn chuẩn Bộ Y tế.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Khám và điều trị các bệnh lý hô hấp thường gặp ở trẻ em: viêm mũi họng, viêm tiểu phế quản, hen phế quản nhi, sốt siêu vi.</li>
<li>Tư vấn dinh dưỡng cho trẻ biếng ăn, chậm tăng cân, rối loạn tiêu hóa và theo dõi phát triển thể chất định kỳ.</li>
<li>Khám sàng lọc trước tiêm và xây dựng lịch tiêm chủng đầy đủ, an toàn cho trẻ từ 0 đến 12 tuổi.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Tốt nghiệp Bác sĩ Đa khoa và chuyên khoa Nhi – Đại học Y Dược Huế.</li>
<li>Hơn 10 năm kinh nghiệm khám Nhi tổng quát và chăm sóc sức khỏe trẻ sơ sinh – trẻ nhỏ.</li>
<li>Hiện phụ trách Khoa Nhi (Phòng P103 – Tầng 1), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Pediatrician with 10+ years of experience treating childhood respiratory and digestive illnesses, pediatric nutrition, and safe immunization guidance.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Care for pediatric respiratory conditions including viral fevers, upper respiratory infections, bronchiolitis, and childhood asthma.</li>
<li>Pediatric nutrition counseling for picky eaters, growth monitoring, and digestive health support.</li>
<li>Pre-vaccination screening and personalized immunization schedules for children aged 0–12.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>MD &amp; Pediatrics Specialization, Hue University of Medicine and Pharmacy.</li>
<li>Over 10 years of dedicated general pediatric and newborn clinical care.</li>
<li>Currently Lead Pediatrician (Room P103 – Floor 1), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi4@demo.local",
    vi: {
      description:
        "Giáo sư, chuyên gia đầu ngành với hơn 22 năm kinh nghiệm chẩn đoán và nội soi điều trị các bệnh lý tiêu hóa, dạ dày – đại tràng và gan mật.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Chẩn đoán và điều trị viêm loét dạ dày – tá tràng, trào ngược dạ dày thực quản (GERD), hội chứng ruột kích thích (IBS) và nhiễm khuẩn HP kháng thuốc.</li>
<li>Nội soi tiêu hóa không đau công nghệ dải tần ánh sáng hẹp (NBI), tầm soát sớm polyp và ung thư đường tiêu hóa.</li>
<li>Theo dõi và điều trị viêm gan siêu vi B, C, gan nhiễm mỡ không do rượu và bệnh lý túi mật.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Giáo sư, Tiến sĩ Y học chuyên ngành Tiêu hóa – Gan mật; nguyên trưởng khoa Tiêu hóa tại bệnh viện tuyến trung ương.</li>
<li>Hơn 22 năm kinh nghiệm lâm sàng, giảng dạy và nghiên cứu khoa học chuyên ngành Nội tiêu hóa.</li>
<li>Hiện là chuyên gia đầu ngành Khoa Tiêu hóa &amp; Gan mật (Phòng P201 – Tầng 2), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Senior Professor with 22+ years of expertise in gastroenterology, hepatobiliary medicine, and painless high-definition NBI digestive endoscopy.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Diagnosis and management of gastritis, peptic ulcers, GERD, irritable bowel syndrome (IBS), and resistant H. pylori infection.</li>
<li>Painless narrow-band imaging (NBI) upper GI endoscopy and colonoscopy for early polyp and cancer screening.</li>
<li>Management of viral hepatitis B &amp; C, fatty liver disease, and biliary disorders.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Professor &amp; PhD in Gastroenterology and Hepatology; former Department Chair at a national referral hospital.</li>
<li>Over 22 years of clinical practice, academic teaching, and endoscopic intervention.</li>
<li>Currently Senior Specialist, Gastroenterology &amp; Hepatobiliary Department (Room P201 – Floor 2), Life Care Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi5@demo.local",
    vi: {
      description:
        "Giáo sư chuyên ngành Cơ xương khớp & Cột sống với 20 năm kinh nghiệm điều trị thoát vị đĩa đệm, thoái hóa khớp, loãng xương và phục hồi vận động.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Chẩn đoán và điều trị bảo tồn thoát vị đĩa đệm cột sống cổ – thắt lưng, đau thần kinh tọa và cong vẹo cột sống học đường.</li>
<li>Điều trị thoái hóa khớp gối, viêm khớp dạng thấp, viêm quanh khớp vai và loãng xương bằng phác đồ đa mô thức.</li>
<li>Phối hợp đọc phim MRI cột sống, đo mật độ xương DEXA và xây dựng bài tập phục hồi chức năng cá nhân hóa.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Giáo sư, Tiến sĩ Y học chuyên ngành Chấn thương Chỉnh hình &amp; Cơ xương khớp.</li>
<li>20 năm kinh nghiệm thăm khám, hội chẩn các ca bệnh lý cột sống và khớp phức tạp.</li>
<li>Hiện phụ trách Khoa Cơ xương khớp &amp; Cột sống (Phòng P202 – Tầng 2), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Professor of Orthopedics & Spine with 20 years of experience managing herniated discs, osteoarthritis, osteoporosis, and functional rehabilitation.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Conservative management of cervical/lumbar herniated discs, sciatica, and adolescent scoliosis screening.</li>
<li>Multimodal care for knee osteoarthritis, rheumatoid arthritis, frozen shoulder, and osteoporosis.</li>
<li>Spine MRI evaluation, DEXA bone density interpretation, and tailored rehabilitation protocols.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Professor &amp; PhD in Orthopedics, Spine, and Musculoskeletal Medicine.</li>
<li>20 years of clinical consultation and leadership in complex spine and joint care.</li>
<li>Currently Head of Orthopedics &amp; Spine (Room P202 – Floor 2), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi6@demo.local",
    vi: {
      description:
        "Thạc sĩ, Bác sĩ chuyên khoa Tai Mũi Họng với 14 năm kinh nghiệm nội soi chẩn đoán không đau, điều trị viêm xoang mạn, viêm amidan và rối loạn giấc ngủ ngáy.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Nội soi Tai Mũi Họng ống mềm độ phân giải cao chẩn đoán viêm xoang, polyp mũi, viêm thanh quản và tầm soát sớm u vòm họng.</li>
<li>Điều trị viêm mũi dị ứng, viêm xoang tái phát, viêm tai giữa và viêm amidan ở cả người lớn lẫn trẻ em.</li>
<li>Tư vấn đánh giá ngủ ngáy, ngưng thở khi ngủ và bảo vệ thính lực.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Thạc sĩ Y học chuyên ngành Tai Mũi Họng; hoàn thành nhiều khóa đào tạo nội soi mũi xoang nâng cao.</li>
<li>14 năm kinh nghiệm khám chữa bệnh chuyên khoa Tai Mũi Họng tại các bệnh viện lớn khu vực miền Trung.</li>
<li>Hiện công tác tại Khoa Tai Mũi Họng (Phòng P203 – Tầng 2), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Master of Medicine in ENT with 14 years of experience in painless flexible endoscopy, chronic sinusitis, tonsillitis, and snoring evaluation.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>High-definition flexible ENT endoscopy for sinusitis, nasal polyps, laryngitis, and early nasopharyngeal screening.</li>
<li>Treatment of allergic rhinitis, recurrent sinus infections, otitis media, and tonsillitis in adults and children.</li>
<li>Evaluation of snoring, sleep-disordered breathing, and hearing conservation.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Master of Medicine (MSc) in Otorhinolaryngology with advanced endoscopic sinus training.</li>
<li>14 years of ENT clinical practice across major medical centers in Central Vietnam.</li>
<li>Currently practicing at the ENT Department (Room P203 – Floor 2), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi7@demo.local",
    vi: {
      description:
        "Tiến sĩ, Bác sĩ Nhãn khoa với 15 năm kinh nghiệm đo khúc xạ chuyên sâu, kiểm soát cận thị học đường, điều trị đục thủy tinh thể và bệnh lý võng mạc.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Khám và đo khúc xạ chuẩn xác, tư vấn kiểm soát tiến triển cận thị ở học sinh và hội chứng khô mắt văn phòng.</li>
<li>Chẩn đoán sớm và theo dõi đục thủy tinh thể (Phaco), tăng nhãn áp (Glaucoma) và bệnh võng mạc đái tháo đường.</li>
<li>Chụp cắt lớp võng mạc OCT và tư vấn chăm sóc thị lực toàn diện cho người lớn tuổi.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Tiến sĩ Y học chuyên ngành Nhãn khoa; tu nghiệp chuyên sâu về khúc xạ và dịch kính võng mạc.</li>
<li>15 năm kinh nghiệm khám chữa bệnh và phẫu thuật nhãn khoa.</li>
<li>Hiện phụ trách Khoa Mắt &amp; Khúc xạ (Phòng P204 – Tầng 2), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "PhD Ophthalmologist with 15 years of expertise in comprehensive refraction, pediatric myopia control, cataract evaluation, and retinal disease care.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Precision refraction exams, school-age myopia progression control, and digital dry-eye management.</li>
<li>Early screening and management of cataracts (Phaco), glaucoma, and diabetic retinopathy.</li>
<li>Retinal OCT imaging interpretation and preventive vision care for seniors.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>PhD in Ophthalmology with fellowship training in refraction and vitreoretinal care.</li>
<li>15 years of clinical and surgical ophthalmology experience.</li>
<li>Currently Lead Ophthalmologist (Room P204 – Floor 2), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi8@demo.local",
    vi: {
      description:
        "Tiến sĩ chuyên ngành Thần kinh học với 16 năm kinh nghiệm tầm soát đột quỵ, điều trị đau nửa đầu, mất ngủ mạn tính, rối loạn lo âu và tiền đình.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Chẩn đoán và điều trị đau đầu kéo dài, đau nửa đầu (Migraine), chóng mặt do rối loạn tiền đình và suy giảm trí nhớ.</li>
<li>Điều trị mất ngủ mạn tính, rối loạn giấc ngủ và căng thẳng thần kinh theo phác đồ cá nhân hóa an toàn.</li>
<li>Tầm soát dự phòng đột quỵ não, đọc phim MRI sọ não và điện não đồ (EEG).</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Tiến sĩ Y học chuyên ngành Nội Thần kinh; thành viên Hội Thần kinh học Việt Nam.</li>
<li>16 năm kinh nghiệm điều trị bệnh lý thần kinh – giấc ngủ và phục hồi sau tai biến.</li>
<li>Hiện phụ trách Khoa Thần kinh &amp; Đột quỵ (Phòng P301 – Tầng 3), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "PhD Neurologist with 16 years of experience in stroke prevention, migraine care, chronic insomnia, anxiety-related sleep disorders, and vertigo.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Diagnosis and management of chronic headaches, migraines, vestibular vertigo, and memory concerns.</li>
<li>Evidence-based care for chronic insomnia, sleep disorders, and stress-related neurological symptoms.</li>
<li>Stroke risk prevention, brain MRI evaluation, and electroencephalography (EEG) interpretation.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>PhD in Neurology; member of the Vietnam Neurological Association.</li>
<li>16 years of clinical experience in neurology, sleep medicine, and post-stroke care.</li>
<li>Currently Head of Neurology &amp; Stroke (Room P301 – Floor 3), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi9@demo.local",
    vi: {
      description:
        "Phó Giáo sư chuyên ngành Hô hấp với 19 năm kinh nghiệm quản lý hen phế quản, COPD, ho kéo dài, đo chức năng hô hấp và tầm soát sức khỏe phổi.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Quản lý lâu dài hen phế quản, bệnh phổi tắc nghẽn mạn tính (COPD), viêm phế quản mạn và ho kéo dài không rõ nguyên nhân.</li>
<li>Thực hiện và phân tích đo chức năng hô hấp (Spirometry), tầm soát tổn thương phổi hậu nhiễm trùng và nốt phổi bằng CT liều thấp.</li>
<li>Tư vấn cai thuốc lá, phục hồi chức năng hô hấp và tiêm phòng vắc xin hô hấp cho người cao tuổi.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Phó Giáo sư, Tiến sĩ Y học chuyên ngành Nội Hô hấp; hội viên Hội Hô hấp Việt Nam.</li>
<li>19 năm kinh nghiệm lâm sàng, giảng dạy và xây dựng phác đồ kiểm soát bệnh phổi mạn tính.</li>
<li>Hiện phụ trách Khoa Hô hấp &amp; Bệnh phổi (Phòng P302 – Tầng 3), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Associate Professor of Pulmonology with 19 years of expertise in asthma, COPD, chronic cough, spirometry testing, and low-dose lung screening.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Long-term management of asthma, COPD, chronic bronchitis, and persistent unexplained cough.</li>
<li>Pulmonary function testing (spirometry), post-infection lung recovery, and low-dose CT lung nodule screening.</li>
<li>Smoking cessation counseling, pulmonary rehabilitation, and respiratory vaccination planning.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Associate Professor &amp; PhD in Pulmonary Medicine; member of the Vietnam Respiratory Society.</li>
<li>19 years of clinical care, academic leadership, and chronic lung disease management.</li>
<li>Currently Head of Pulmonology &amp; Respiratory (Room P302 – Floor 3), Life Care International General Hospital.</li>
</ul>`,
    },
  },
  {
    email: "bacsi10@demo.local",
    vi: {
      description:
        "Thạc sĩ, Bác sĩ Sản Phụ khoa với 12 năm kinh nghiệm quản lý thai kỳ trọn gói, siêu âm sản khoa 4D, khám phụ khoa định kỳ và tầm soát sức khỏe phụ nữ.",
      contentHtml: `<h3>Thế mạnh chuyên môn</h3>
<ul>
<li>Quản lý thai kỳ an toàn từ những tuần đầu, sàng lọc dị tật thai nhi, siêu âm thai 4D và tư vấn dinh dưỡng mẹ bầu.</li>
<li>Khám và điều trị các bệnh lý phụ khoa, rối loạn nội tiết, tiền mãn kinh và tư vấn kế hoạch hóa gia đình.</li>
<li>Tầm soát sớm ung thư cổ tử cung (Pap smear / HPV) và tuyến vú định kỳ cho phụ nữ.</li>
</ul>
<h3>Quá trình đào tạo &amp; công tác</h3>
<ul>
<li>Thạc sĩ Y học chuyên ngành Sản Phụ khoa – Trường Đại học Y Dược.</li>
<li>12 năm kinh nghiệm trực tiếp theo dõi thai sản và chăm sóc sức khỏe sinh sản nữ giới.</li>
<li>Hiện công tác tại Khoa Sản Phụ khoa (Phòng P401 – Tầng 4), Bệnh viện Đa khoa Quốc tế Life Care.</li>
</ul>`,
    },
    en: {
      description:
        "Master of Medicine in OB/GYN with 12 years of experience in prenatal care, 4D obstetric ultrasound, routine gynecology, and women's preventive screening.",
      contentHtml: `<h3>Clinical Expertise</h3>
<ul>
<li>Comprehensive prenatal monitoring, fetal screening, 4D obstetric ultrasound, and maternal nutrition guidance.</li>
<li>Gynecological care, hormonal and perimenopause management, and reproductive health counseling.</li>
<li>Preventive cervical cancer screening (Pap smear / HPV) and routine breast health checks.</li>
</ul>
<h3>Education &amp; Experience</h3>
<ul>
<li>Master of Medicine (MSc) in Obstetrics and Gynecology.</li>
<li>12 years of hands-on obstetric monitoring and women's clinical healthcare.</li>
<li>Currently practicing at the OB/GYN Department (Room P401 – Floor 4), Life Care International General Hospital.</li>
</ul>`,
    },
  },
];

const TIME_CODES = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8"];

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) =>
      queryInterface.sequelize.query(sql, { replacements });

    // 1. Cập nhật hồ sơ chuyên môn song ngữ cho cả 10 bác sĩ
    for (const item of PROFILES) {
      const [uRows] = await q("SELECT id FROM users WHERE email = ? LIMIT 1", [
        item.email,
      ]);
      if (!uRows.length) continue;
      const doctorId = Number(uRows[0].id);

      for (const lang of ["vi", "en"]) {
        const tr = item[lang];
        await q(
          `INSERT INTO doctor_profile_translations (doctor_id, lang, description, content_html, content_markdown)
           VALUES (?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
             description = VALUES(description),
             content_html = VALUES(content_html),
             content_markdown = VALUES(content_markdown),
             updated_at = NOW()`,
          [doctorId, lang, tr.description, tr.contentHtml, tr.description]
        );
      }
    }

    // 2. Tạo sẵn 14 ngày lịch khám (từ hôm nay +13 ngày, T1..T8) cho TẤT CẢ bác sĩ đang có trong doctor_profiles
    const [docRooms] = await q(`
      SELECT dp.doctor_id, MIN(r.id) AS room_id
      FROM doctor_profiles dp
      LEFT JOIN rooms r ON r.specialty_id = dp.specialty_id AND r.is_active = 1
      GROUP BY dp.doctor_id
    `);

    const today = new Date();
    const dates = [];
    for (let offset = 0; offset < 14; offset += 1) {
      const d = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + offset
      );
      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, "0");
      const dd = String(d.getDate()).padStart(2, "0");
      dates.push(`${yyyy}-${mm}-${dd}`);
    }

    const values = [];
    const placeholders = [];
    for (const dr of docRooms) {
      for (const workDate of dates) {
        for (const tc of TIME_CODES) {
          placeholders.push("(?, ?, ?, 5, 0, ?)");
          values.push(Number(dr.doctor_id), workDate, tc, dr.room_id || null);
        }
      }
    }

    // Chèn theo từng lô 200 dòng để chạy rất nhanh qua SSH tunnel
    const CHUNK = 200;
    for (let i = 0; i < placeholders.length; i += CHUNK) {
      const pSlice = placeholders.slice(i, i + CHUNK);
      const vSlice = values.slice(i * 4, (i + CHUNK) * 4);
      await q(
        `INSERT IGNORE INTO appointment_slots (doctor_id, work_date, time_code, capacity, is_closed, room_id)
         VALUES ${pSlice.join(", ")}`,
        vSlice
      );
    }
  },

  down: async () => {
    // Chỉ cập nhật văn bản hồ sơ & bổ sung slot khám, không xóa dữ liệu thật.
  },
};
