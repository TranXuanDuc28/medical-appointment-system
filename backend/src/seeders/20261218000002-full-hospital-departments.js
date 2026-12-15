"use strict";

/**
 * Bổ sung đầy đủ 7 chuyên khoa còn lại (nâng tổng lên 10 khoa lâm sàng) kèm phòng khám theo tầng,
 * bác sĩ phụ trách (song ngữ vi/en) và lịch khám 7 ngày (T1–T8) để đặt lịch thật được ngay.
 * Idempotent: không trùng lặp khi chạy lại, không sửa/xóa 3 khoa/bác sĩ hiện có.
 */
const bcrypt = require("bcryptjs");

const EXTRA_DEPARTMENTS = [
  {
    sortOrder: 4,
    vi: {
      name: "Tiêu hóa & Gan mật",
      description:
        "Nội soi tiêu hóa không đau độ nét cao (NBI), tầm soát ung thư dạ dày - đại tràng, điều trị viêm loét, trào ngược và viêm gan virus.",
    },
    en: {
      name: "Gastroenterology & Hepatobiliary",
      description:
        "Painless high-definition NBI endoscopy, gastric and colorectal cancer screening, and treatment of ulcers, GERD, and viral hepatitis.",
    },
    room: { code: "P201", name: "Phòng khám Tiêu hóa & Gan mật", floor: "2" },
    doctor: {
      email: "bacsi4@demo.local",
      firstName: "Hà Văn",
      lastName: "Quyết",
      gender: "M",
      positionCode: "P4",
      priceCode: "PRI5",
      yearsOfExperience: 22,
      vi: {
        note: "Chuyên gia đầu ngành Tiêu hóa - Gan mật",
        description: "Hơn 20 năm kinh nghiệm chẩn đoán và nội soi điều trị các bệnh lý tiêu hóa, gan mật.",
      },
      en: {
        note: "Senior Gastroenterology & Hepatobiliary Specialist",
        description: "Over 20 years of experience in digestive endoscopy and hepatobiliary care.",
      },
    },
  },
  {
    sortOrder: 5,
    vi: {
      name: "Cơ xương khớp & Cột sống",
      description:
        "Khám và điều trị thoái hóa khớp, thoát vị đĩa đệm, đau dây thần kinh tọa, viêm khớp dạng thấp và tiêm huyết tương giàu tiểu cầu (PRP).",
    },
    en: {
      name: "Orthopedics & Spine",
      description:
        "Diagnosis and treatment of osteoarthritis, herniated discs, sciatica, rheumatoid arthritis, and platelet-rich plasma (PRP) therapy.",
    },
    room: { code: "P202", name: "Phòng khám Cơ xương khớp", floor: "2" },
    doctor: {
      email: "bacsi5@demo.local",
      firstName: "Vũ Văn",
      lastName: "Hòe",
      gender: "M",
      positionCode: "P4",
      priceCode: "PRI5",
      yearsOfExperience: 20,
      vi: {
        note: "Chuyên gia Cơ xương khớp & Phẫu thuật Cột sống",
        description: "Chuyên sâu điều trị thoát vị đĩa đệm, thoái hóa khớp và phục hồi vận động.",
      },
      en: {
        note: "Orthopedics & Spine Specialist",
        description: "Specialized in herniated discs, degenerative joint disease, and mobility rehabilitation.",
      },
    },
  },
  {
    sortOrder: 6,
    vi: {
      name: "Tai Mũi Họng",
      description:
        "Nội soi Tai Mũi Họng ống mềm không đau, điều trị viêm xoang, viêm amidan, ngủ ngáy và phẫu thuật nạo VA Plasma thế hệ mới.",
    },
    en: {
      name: "Ear, Nose & Throat (ENT)",
      description:
        "Painless flexible ENT endoscopy, treatment of sinusitis, tonsillitis, and snoring, plus next-generation Plasma adenoidectomy.",
    },
    room: { code: "P203", name: "Phòng khám Tai Mũi Họng", floor: "2" },
    doctor: {
      email: "bacsi6@demo.local",
      firstName: "Lê Tuấn",
      lastName: "Vũ",
      gender: "M",
      positionCode: "P1",
      priceCode: "PRI2",
      yearsOfExperience: 14,
      vi: {
        note: "Bác sĩ chuyên khoa Tai Mũi Họng",
        description: "Kinh nghiệm nội soi chẩn đoán và điều trị viêm xoang mạn tính, bệnh lý thanh quản.",
      },
      en: {
        note: "ENT Specialist Physician",
        description: "Experienced in diagnostic ENT endoscopy, chronic sinusitis, and laryngeal care.",
      },
    },
  },
  {
    sortOrder: 7,
    vi: {
      name: "Mắt & Khúc xạ",
      description:
        "Đo khám khúc xạ chuyên sâu, phát hiện tật cận - viễn - loạn thị, điều trị đục thủy tinh thể (Phaco) và bệnh lý võng mạc tiểu đường.",
    },
    en: {
      name: "Ophthalmology & Refraction",
      description:
        "Comprehensive refraction testing for myopia, hyperopia, and astigmatism, Phaco cataract surgery, and diabetic retinopathy care.",
    },
    room: { code: "P204", name: "Phòng khám Mắt & Khúc xạ", floor: "2" },
    doctor: {
      email: "bacsi7@demo.local",
      firstName: "Hoàng Minh",
      lastName: "Đạt",
      gender: "M",
      positionCode: "P2",
      priceCode: "PRI3",
      yearsOfExperience: 15,
      vi: {
        note: "Tiến sĩ Nhãn khoa & Khúc xạ",
        description: "Chuyên khám khúc xạ, điều trị đục thủy tinh thể và tầm soát bệnh lý đáy mắt.",
      },
      en: {
        note: "PhD Ophthalmology & Refraction Specialist",
        description: "Specialized in refraction exams, cataract management, and retinal screening.",
      },
    },
  },
  {
    sortOrder: 8,
    vi: {
      name: "Thần kinh & Đột quỵ",
      description:
        "Tầm soát nguy cơ đột quỵ, điều trị đau đầu mạn tính, mất ngủ kéo dài, rối loạn tiền đình, bệnh Parkinson và động kinh.",
    },
    en: {
      name: "Neurology & Stroke",
      description:
        "Stroke risk screening and treatment of chronic headaches, persistent insomnia, vestibular disorders, Parkinson's disease, and epilepsy.",
    },
    room: { code: "P301", name: "Phòng khám Thần kinh & Đột quỵ", floor: "3" },
    doctor: {
      email: "bacsi8@demo.local",
      firstName: "Trần Thị Thu",
      lastName: "Hà",
      gender: "F",
      positionCode: "P2",
      priceCode: "PRI3",
      yearsOfExperience: 16,
      vi: {
        note: "Tiến sĩ Thần kinh học",
        description: "Chuyên sâu tầm soát đột quỵ, điều trị đau nửa đầu, rối loạn giấc ngủ và tiền đình.",
      },
      en: {
        note: "PhD Neurology Specialist",
        description: "Focused on stroke prevention, migraines, sleep disorders, and vestibular conditions.",
      },
    },
  },
  {
    sortOrder: 9,
    vi: {
      name: "Hô hấp & Bệnh phổi",
      description:
        "Đo chức năng thông khí phổi, tầm soát và điều trị hen phế quản, viêm phổi, bệnh phổi tắc nghẽn mạn tính (COPD) và hậu COVID-19.",
    },
    en: {
      name: "Pulmonology & Respiratory",
      description:
        "Pulmonary function testing, screening and treatment of bronchial asthma, pneumonia, COPD, and post-COVID-19 respiratory recovery.",
    },
    room: { code: "P302", name: "Phòng khám Hô hấp & Bệnh phổi", floor: "3" },
    doctor: {
      email: "bacsi9@demo.local",
      firstName: "Lê Thị Tuyết",
      lastName: "Lan",
      gender: "F",
      positionCode: "P3",
      priceCode: "PRI4",
      yearsOfExperience: 19,
      vi: {
        note: "Phó Giáo sư chuyên ngành Hô hấp",
        description: "Chuyên gia quản lý hen phế quản, COPD và đo chức năng hô hấp chuyên sâu.",
      },
      en: {
        note: "Associate Professor of Pulmonology",
        description: "Expert in asthma management, COPD care, and advanced pulmonary function testing.",
      },
    },
  },
  {
    sortOrder: 10,
    vi: {
      name: "Sản Phụ khoa",
      description:
        "Quản lý thai kỳ trọn gói, siêu âm 5D phát hiện dị tật sớm, tầm soát ung thư cổ tử cung (HPV/Pap smear) và điều trị phụ khoa.",
    },
    en: {
      name: "Obstetrics & Gynecology",
      description:
        "Comprehensive maternity care, 5D fetal ultrasound screening, cervical cancer screening (HPV/Pap smear), and gynecological care.",
    },
    room: { code: "P401", name: "Phòng khám Sản Phụ khoa", floor: "4" },
    doctor: {
      email: "bacsi10@demo.local",
      firstName: "Ngô Thị Mỹ",
      lastName: "Lành",
      gender: "F",
      positionCode: "P1",
      priceCode: "PRI2",
      yearsOfExperience: 12,
      vi: {
        note: "Thạc sĩ, Bác sĩ Sản Phụ khoa",
        description: "Tư vấn quản lý thai kỳ, siêu âm sản khoa và chăm sóc sức khỏe phụ nữ toàn diện.",
      },
      en: {
        note: "MSc, MD Obstetrics & Gynecology",
        description: "Dedicated to prenatal care, obstetric ultrasound, and comprehensive women's health.",
      },
    },
  },
];

const SLOTS = ["T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8"];

const EXTRA_PACKAGES = [
  {
    specialtyNameVi: "Sản Phụ khoa",
    price: 2400000,
    originalPrice: 2900000,
    category: "Phụ nữ",
    badgeColor: "#0f766e",
    gender: "female",
    ageRange: "18-45",
    duration: 120,
    isFeatured: true,
    vi: {
      name: "Gói Khám Sức Khỏe Phụ Nữ & Tiền Hôn Nhân",
      badge: "Dành cho nữ",
      description: "Đánh giá toàn diện sức khỏe sinh sản, nội tiết và tầm soát bệnh lý phụ khoa sớm.",
      itemsSummary: "18 danh mục chuyên biệt Nữ giới",
      includedServices: [
        "Khám Sản Phụ khoa & tư vấn sức khỏe sinh sản trực tiếp cùng bác sĩ chuyên khoa",
        "Siêu âm tử cung - phần phụ và siêu âm tuyến vú màu 4D",
        "Tầm soát ung thư cổ tử cung (ThinPrep Pap smear & xét nghiệm HPV)",
        "Xét nghiệm công thức máu, đường huyết, nhóm máu ABO/Rh",
        "Định lượng hormone sinh sản (AMH, FSH, LH, Estradiol, Prolactin)",
        "Tầm soát các bệnh lý lây truyền (Viêm gan B, C, HIV, Rubella)",
      ],
      notes: "Nên khám sau sạch kinh 3–5 ngày để kết quả xét nghiệm tế bào chính xác nhất.",
    },
    en: {
      name: "Women's Health & Pre-Marital Check-Up Package",
      badge: "For Women",
      description: "Comprehensive reproductive, endocrine, and early gynecological screening for women.",
      itemsSummary: "18 women's health screening items",
      includedServices: [
        "Direct OB-GYN consultation and reproductive health counseling",
        "4D color pelvic (uterus & adnexa) and breast ultrasound",
        "Cervical cancer screening (ThinPrep Pap smear & HPV test)",
        "Complete blood count, glucose, and ABO/Rh blood typing",
        "Reproductive hormone panel (AMH, FSH, LH, Estradiol, Prolactin)",
        "Infectious disease screening (Hepatitis B, C, HIV, Rubella)",
      ],
      notes: "Best scheduled 3–5 days after menstruation ends for optimal cytology accuracy.",
    },
  },
  {
    specialtyNameVi: "Nội tổng quát",
    price: 2300000,
    originalPrice: 2800000,
    category: "Nam giới",
    badgeColor: "#0284c7",
    gender: "male",
    ageRange: "20-65",
    duration: 110,
    isFeatured: true,
    vi: {
      name: "Gói Khám Tổng Quát & Tầm Soát Nam Giới",
      badge: "Dành cho nam",
      description: "Kiểm tra chức năng gan thận, chuyển hóa, tim mạch và tầm soát tuyến tiền liệt cho nam giới.",
      itemsSummary: "18 danh mục chuyên biệt Nam giới",
      includedServices: [
        "Khám Nội tổng quát, đánh giá chỉ số chuyển hóa và nguy cơ gout",
        "Xét nghiệm chức năng gan (AST, ALT, GGT), thận và acid uric máu",
        "Bộ mỡ máu toàn phần, đường huyết lúc đói và HbA1c",
        "Định lượng PSA toàn phần tầm soát sớm bệnh lý tuyến tiền liệt",
        "Siêu âm ổ bụng tổng quát & siêu âm tuyến tiền liệt",
        "Chụp X-quang tim phổi thẳng và điện tâm đồ ECG 12 chuyển đạo",
      ],
      notes: "Hạn chế rượu bia 24 giờ và nhịn ăn 8 tiếng trước khi lấy máu xét nghiệm.",
    },
    en: {
      name: "Men's Comprehensive Health & Screening Package",
      badge: "For Men",
      description: "Evaluates liver, kidney, metabolic, cardiovascular, and prostate health for men.",
      itemsSummary: "18 men's health screening items",
      includedServices: [
        "General internal medicine exam, metabolic & gout risk assessment",
        "Liver panel (AST, ALT, GGT), kidney function, and serum uric acid",
        "Full lipid profile, fasting blood glucose, and HbA1c",
        "Total PSA test for early prostate screening",
        "General abdominal and prostate ultrasound",
        "Digital chest X-ray and 12-lead resting ECG",
      ],
      notes: "Avoid alcohol for 24 hours and fast for 8 hours before blood sampling.",
    },
  },
  {
    specialtyNameVi: "Nhi khoa",
    price: 1350000,
    originalPrice: 1700000,
    category: "Nhi khoa",
    badgeColor: "#0d9488",
    gender: "both",
    ageRange: "0-15",
    duration: 75,
    isFeatured: true,
    vi: {
      name: "Gói Khám Tổng Quát & Dinh Dưỡng Nhi Khoa",
      badge: "Cho trẻ em",
      description: "Theo dõi phát triển thể chất, vi chất dinh dưỡng và sức đề kháng toàn diện cho trẻ 0–15 tuổi.",
      itemsSummary: "12 danh mục Nhi khoa & Dinh dưỡng",
      includedServices: [
        "Khám Nhi tổng quát: đánh giá chiều cao, cân nặng, phát triển vận động",
        "Khám chuyên khoa Tai Mũi Họng, Mắt và Răng Hàm Mặt cho bé",
        "Tổng phân tích tế bào máu ngoại vi phát hiện thiếu máu sớm",
        "Định lượng vi chất: Sắt, Ferritin, Kẽm, Canxi và Vitamin D3",
        "Siêu âm ổ bụng tổng quát nhẹ nhàng, không gây khó chịu",
        "Bác sĩ Nhi lập thực đơn dinh dưỡng và lịch tiêm chủng nhắc lại",
      ],
      notes: "Phụ huynh mang theo sổ tiêm chủng của bé để bác sĩ đối chiếu.",
    },
    en: {
      name: "Pediatric General Health & Nutrition Package",
      badge: "For Kids",
      description: "Tracks physical growth, micronutrients, and immunity for children aged 0–15.",
      itemsSummary: "12 pediatric & nutrition items",
      includedServices: [
        "General pediatric exam: height, weight, and motor development check",
        "Pediatric ENT, vision screening, and dental check-up",
        "Complete blood count for early anemia detection",
        "Micronutrient panel: Iron, Ferritin, Zinc, Calcium, and Vitamin D3",
        "Gentle child-friendly general abdominal ultrasound",
        "Personalized nutrition plan and immunization review with a pediatrician",
      ],
      notes: "Please bring your child's vaccination record for review.",
    },
  },
  {
    specialtyNameVi: "Cơ xương khớp & Cột sống",
    price: 2900000,
    originalPrice: 3500000,
    category: "Cơ xương khớp",
    badgeColor: "#0369a1",
    gender: "both",
    ageRange: "35+",
    duration: 120,
    isFeatured: true,
    vi: {
      name: "Gói Tầm Soát Cơ Xương Khớp & Cột Sống",
      badge: "Chuyên khoa",
      description: "Phát hiện sớm loãng xương, thoái hóa khớp, thoát vị đĩa đệm và bệnh lý viêm khớp mạn tính.",
      itemsSummary: "15 danh mục Cơ Xương Khớp",
      includedServices: [
        "Khám chuyên sâu cùng Bác sĩ Cơ Xương Khớp & Cột sống",
        "Đo mật độ loãng xương DEXA tại cột sống thắt lưng và cổ xương đùi",
        "Chụp X-quang cột sống cổ / thắt lưng hoặc khớp gối kỹ thuật số",
        "Xét nghiệm viêm khớp: Acid Uric, RF, CRP định lượng và Canxi máu",
        "Định lượng Vitamin D toàn phần đánh giá nguy cơ loãng xương",
        "Tư vấn phác đồ vật lý trị liệu và bài tập bảo vệ cột sống",
      ],
      notes: "Phù hợp cho người đau mỏi vai gáy, đau lưng mạn tính và người trên 35 tuổi.",
    },
    en: {
      name: "Orthopedic, Joint & Spine Screening Package",
      badge: "Specialized",
      description: "Early screening for osteoporosis, osteoarthritis, disc herniation, and chronic arthritis.",
      itemsSummary: "15 orthopedic & spine items",
      includedServices: [
        "In-depth consultation with an Orthopedics & Spine Specialist",
        "DEXA bone mineral density scan (lumbar spine & femoral neck)",
        "Digital X-ray of cervical/lumbar spine or knee joints",
        "Arthritis panel: Uric Acid, Rheumatoid Factor (RF), quantitative CRP, Calcium",
        "Total Vitamin D test for osteoporosis risk assessment",
        "Tailored physiotherapy plan and spine-protection exercise guidance",
      ],
      notes: "Ideal for chronic neck/back pain, joint stiffness, and adults aged 35+.",
    },
  },
];
const dayStr = (offset) =>
  new Date(Date.now() + offset * 86400000).toLocaleDateString("en-CA", {
    timeZone: "Asia/Ho_Chi_Minh",
  });

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });
    const passwordHash = bcrypt.hashSync(process.env.DEMO_PASSWORD || "Demo@12345", 10);

    let giSpecialtyId = null;

    for (const dept of EXTRA_DEPARTMENTS) {
      // 1) Chuyên khoa + bản dịch vi/en
      const [existingTr] = await q(
        "SELECT specialty_id FROM specialty_translations WHERE lang = 'vi' AND name = ? LIMIT 1",
        [dept.vi.name]
      );
      let specialtyId;
      if (existingTr.length) {
        specialtyId = Number(existingTr[0].specialty_id);
      } else {
        const [insSp] = await q(
          "INSERT INTO specialties (sort_order, is_active) VALUES (?, 1)",
          [dept.sortOrder]
        );
        specialtyId = typeof insSp === "number" ? insSp : Number(insSp.insertId);
      }

      if (dept.vi.name === "Tiêu hóa & Gan mật") {
        giSpecialtyId = specialtyId;
      }

      for (const lang of ["vi", "en"]) {
        const tr = dept[lang];
        const html = `<p>${tr.description}</p>`;
        await q(
          `INSERT INTO specialty_translations (specialty_id, lang, name, description, content_markdown, content_html)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            name = VALUES(name),
            description = VALUES(description)`,
          [specialtyId, lang, tr.name, tr.description, tr.description, html]
        );
      }

      // 2) Phòng khám theo tầng
      const [roomRows] = await q("SELECT id FROM rooms WHERE code = ? LIMIT 1", [dept.room.code]);
      let roomId;
      if (roomRows.length) {
        roomId = Number(roomRows[0].id);
      } else {
        const [insRm] = await q(
          "INSERT INTO rooms (specialty_id, code, name, floor, is_active) VALUES (?, ?, ?, ?, 1)",
          [specialtyId, dept.room.code, dept.room.name, dept.room.floor]
        );
        roomId = typeof insRm === "number" ? insRm : Number(insRm.insertId);
      }

      // 3) Tài khoản bác sĩ + hồ sơ + bản dịch vi/en
      const doc = dept.doctor;
      const [userRows] = await q("SELECT id FROM users WHERE email = ? LIMIT 1", [doc.email]);
      let doctorId;
      if (userRows.length) {
        doctorId = Number(userRows[0].id);
      } else {
        const [insUser] = await q(
          `INSERT INTO users
            (email, password, first_name, last_name, phone_number, address, gender_code, position_code, role_code, is_active, token_version)
           VALUES (?, ?, ?, ?, '0905000000', 'Hòa Hải, Ngũ Hành Sơn, Đà Nẵng', ?, ?, 'R2', 1, 0)`,
          [doc.email, passwordHash, doc.firstName, doc.lastName, doc.gender, doc.positionCode]
        );
        doctorId = typeof insUser === "number" ? insUser : Number(insUser.insertId);
      }

      const [profRows] = await q("SELECT doctor_id FROM doctor_profiles WHERE doctor_id = ? LIMIT 1", [
        doctorId,
      ]);
      if (!profRows.length) {
        await q(
          `INSERT INTO doctor_profiles
            (doctor_id, specialty_id, price_code, province_code, payment_code, years_of_experience, booking_count)
           VALUES (?, ?, ?, 'PRO3', 'PAY3', ?, 0)`,
          [doctorId, specialtyId, doc.priceCode, doc.yearsOfExperience]
        );
      }

      for (const lang of ["vi", "en"]) {
        const dtr = doc[lang];
        await q(
          `INSERT INTO doctor_profile_translations (doctor_id, lang, note, description, content_markdown, content_html)
           VALUES (?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            note = VALUES(note),
            description = VALUES(description)`,
          [doctorId, lang, dtr.note, dtr.description, dtr.description, `<p>${dtr.description}</p>`]
        );
      }

      // 4) Lịch khám 7 ngày tới (T1..T8) — chèn theo lô cho nhanh
      const slotValues = [];
      const slotParams = [];
      for (let d = 0; d < 7; d++) {
        const workDate = dayStr(d);
        for (const tc of SLOTS) {
          slotValues.push("(?, ?, ?, 10, 0, ?)");
          slotParams.push(doctorId, workDate, tc, roomId);
        }
      }
      if (slotValues.length) {
        await q(
          `INSERT IGNORE INTO appointment_slots (doctor_id, work_date, time_code, capacity, is_closed, room_id)
           VALUES ${slotValues.join(", ")}`,
          slotParams
        );
      }
    }

    // Gắn gói khám Tiêu hóa (PK-04) về đúng chuyên khoa Tiêu hóa & Gan mật
    if (giSpecialtyId) {
      await q(
        "UPDATE packages SET specialty_id = ? WHERE name = ?",
        [giSpecialtyId, "Gói Tầm Soát Tiêu Hóa & Nội Soi Tiền Mê Không Đau"]
      );
    }

    // 5) Seed thêm 4 gói khám bổ trợ (nâng tổng lên 8 gói = 2 hàng x 4 cột)
    const [facRows] = await q(
      "SELECT id FROM facilities ORDER BY id ASC LIMIT 1"
    );
    if (facRows.length) {
      const facilityId = Number(facRows[0].id);
      const [allSp] = await q(
        "SELECT specialty_id, name FROM specialty_translations WHERE lang = 'vi'"
      );
      const spByName = new Map(allSp.map((r) => [r.name, Number(r.specialty_id)]));
      const fallbackSpId = allSp.length ? Number(allSp[0].specialty_id) : null;

      for (const p of EXTRA_PACKAGES) {
        const specialtyId = spByName.get(p.specialtyNameVi) || fallbackSpId;
        const [pkgRows] = await q("SELECT id FROM packages WHERE name = ? LIMIT 1", [p.vi.name]);
        let packageId;
        if (pkgRows.length) {
          packageId = Number(pkgRows[0].id);
          await q(
            "UPDATE packages SET specialty_id = ?, original_price = COALESCE(original_price, ?), badge_color = COALESCE(badge_color, ?) WHERE id = ?",
            [specialtyId, p.originalPrice, p.badgeColor, packageId]
          );
        } else {
          const [ins] = await q(
            `INSERT INTO packages
              (facility_id, specialty_id, name, description, price, original_price, category, badge_color, gender, age_range, duration, is_active, is_featured, included_services, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?, ?)`,
            [
              facilityId,
              specialtyId,
              p.vi.name,
              p.vi.description,
              p.price,
              p.originalPrice,
              p.category,
              p.badgeColor,
              p.gender,
              p.ageRange,
              p.duration,
              p.isFeatured ? 1 : 0,
              JSON.stringify(p.vi.includedServices),
              p.vi.notes,
            ]
          );
          packageId = typeof ins === "number" ? ins : Number(ins.insertId);
        }

        for (const lang of ["vi", "en"]) {
          const tr = p[lang];
          await q(
            `INSERT INTO package_translations
              (package_id, lang, name, badge, description, items_summary, included_services, notes)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
              name = VALUES(name),
              badge = VALUES(badge),
              description = VALUES(description),
              items_summary = VALUES(items_summary),
              included_services = VALUES(included_services),
              notes = VALUES(notes)`,
            [
              packageId,
              lang,
              tr.name,
              tr.badge,
              tr.description,
              tr.itemsSummary,
              JSON.stringify(tr.includedServices),
              tr.notes,
            ]
          );
        }
      }
    }
  },

  down: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });
    const pkgNames = EXTRA_PACKAGES.map((p) => p.vi.name);
    if (pkgNames.length) {
      await q(`DELETE FROM packages WHERE name IN (${pkgNames.map(() => "?").join(",")})`, pkgNames);
    }
    const emails = EXTRA_DEPARTMENTS.map((d) => d.doctor.email);
    const roomCodes = EXTRA_DEPARTMENTS.map((d) => d.room.code);
    const spNames = EXTRA_DEPARTMENTS.map((d) => d.vi.name);

    await q(`DELETE FROM appointment_slots WHERE doctor_id IN (SELECT id FROM users WHERE email IN (${emails.map(() => "?").join(",")}))`, emails);
    await q(`DELETE FROM doctor_profile_translations WHERE doctor_id IN (SELECT id FROM users WHERE email IN (${emails.map(() => "?").join(",")}))`, emails);
    await q(`DELETE FROM doctor_profiles WHERE doctor_id IN (SELECT id FROM users WHERE email IN (${emails.map(() => "?").join(",")}))`, emails);
    await q(`DELETE FROM users WHERE email IN (${emails.map(() => "?").join(",")})`, emails);
    await q(`DELETE FROM rooms WHERE code IN (${roomCodes.map(() => "?").join(",")})`, roomCodes);
    await q(`DELETE FROM specialties WHERE id IN (SELECT specialty_id FROM (SELECT specialty_id FROM specialty_translations WHERE lang = 'vi' AND name IN (${spNames.map(() => "?").join(",")})) t)`, spNames);
  },
};
