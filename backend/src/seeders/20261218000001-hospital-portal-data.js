"use strict";

/**
 * Dữ liệu song ngữ (vi / en) cho trang Tại viện (/medical-facility) và gói khám (packages + package_translations).
 * Idempotent: chạy lại nhiều lần không nhân đôi, chỉ cập nhật các bản ghi placeholder demo.
 */

const PACKAGES = [
  {
    code: "PK-01",
    specialtyNameVi: "Nội tổng quát",
    price: 1800000,
    originalPrice: 2200000,
    category: "Tổng quát",
    badgeColor: "#10b981",
    gender: "both",
    ageRange: "18+",
    duration: 90,
    isFeatured: true,
    vi: {
      name: "Gói Khám Sức Khỏe Tổng Quát Cơ Bản",
      badge: "Tiết kiệm",
      description: "Khám tổng quát định kỳ đánh giá toàn diện các chỉ số sức khỏe nền tảng.",
      itemsSummary: "14 danh mục khám & cận lâm sàng",
      includedServices: [
        "Khám nội tổng quát, tai mũi họng, răng hàm mặt, mắt",
        "Xét nghiệm máu: đường huyết, mỡ máu, chức năng gan thận",
        "Tổng phân tích nước tiểu 10 thông số",
        "Chụp X-quang tim phổi thẳng kỹ thuật số",
        "Siêu âm ổ bụng tổng quát màu 4D",
        "Điện tâm đồ ECG 12 chuyển đạo",
      ],
      notes: "Nhịn ăn 8 tiếng trước khi lấy mẫu máu buổi sáng.",
    },
    en: {
      name: "Basic General Health Check-Up Package",
      badge: "Value",
      description: "Routine comprehensive check-up evaluating all baseline health indicators.",
      itemsSummary: "14 clinical & lab items",
      includedServices: [
        "General internal medicine, ENT, dental, and eye examinations",
        "Blood panel: glucose, lipid profile, liver and kidney function",
        "10-parameter complete urinalysis",
        "Digital chest X-ray (PA view)",
        "4D color general abdominal ultrasound",
        "12-lead resting electrocardiogram (ECG)",
      ],
      notes: "Please fast for 8 hours before morning blood sample collection.",
    },
  },
  {
    code: "PK-02",
    specialtyNameVi: "Nội tổng quát",
    price: 4200000,
    originalPrice: 5300000,
    category: "Tầm soát ung thư",
    badgeColor: "#ef4444",
    gender: "both",
    ageRange: "25+",
    duration: 180,
    isFeatured: true,
    vi: {
      name: "Gói Khám Toàn Diện & Tầm Soát Ung Thư Nâng Cao",
      badge: "Bán chạy nhất",
      description: "Tầm soát sớm các bệnh lý nguy hiểm và ung thư phổ biến bằng thiết bị hiện đại.",
      itemsSummary: "26 danh mục khám chuyên sâu",
      includedServices: [
        "Toàn bộ quyền lợi của gói khám cơ bản",
        "Định lượng dấu ấn ung thư sớm (Gan, Tiêu hóa, Phổi, Tuyến tiền liệt/Vú)",
        "Chụp CT Scanner lồng ngực liều thấp",
        "Nội soi Tai Mũi Họng ống mềm độ phân giải cao",
        "Siêu âm tuyến giáp & Siêu âm mạch máu cảnh",
        "Tư vấn chế độ dinh dưỡng cá nhân hóa cùng Bác sĩ Chuyên khoa II",
      ],
      notes: "Kết quả chi tiết trả trong ngày hoặc qua cổng bệnh nhân.",
    },
    en: {
      name: "Comprehensive Check-Up & Advanced Cancer Screening",
      badge: "Best Seller",
      description: "Early screening for critical conditions and common cancers using advanced imaging.",
      itemsSummary: "26 in-depth screening items",
      includedServices: [
        "All items included in the Basic General Check-Up package",
        "Early tumor marker panel (Liver, GI, Lung, Prostate/Breast)",
        "Low-dose chest CT scan",
        "High-resolution flexible ENT endoscopy",
        "Thyroid ultrasound & carotid Doppler ultrasound",
        "Personalized nutrition consultation with a Level II Specialist",
      ],
      notes: "Detailed results delivered same day or via the patient portal.",
    },
  },
  {
    code: "PK-03",
    specialtyNameVi: "Tim mạch",
    price: 2600000,
    originalPrice: 3200000,
    category: "Tim mạch",
    badgeColor: "#8b5cf6",
    gender: "both",
    ageRange: "30+",
    duration: 120,
    isFeatured: true,
    vi: {
      name: "Gói Tầm Soát Bệnh Lý Tim Mạch & Đột Quỵ",
      badge: "Chuyên sâu",
      description: "Phát hiện sớm nguy cơ xơ vữa mạch, rối loạn nhịp tim và đột quỵ.",
      itemsSummary: "16 danh mục chuyên biệt Tim Mạch",
      includedServices: [
        "Khám trực tiếp bởi Bác sĩ Chuyên khoa Tim mạch giàu kinh nghiệm",
        "Điện tim đồ ECG & Siêu âm tim Doppler màu thành ngực",
        "Siêu âm Doppler động mạch cảnh tầm soát mảng xơ vữa",
        "Bộ mỡ máu toàn phần (Cholesterol, Triglycerid, HDL-C, LDL-C)",
        "Định lượng điện giải đồ và men tim",
        "Đánh giá phân tầng nguy cơ tim mạch và đột quỵ trong 10 năm",
      ],
      notes: "Phù hợp cho người tăng huyết áp, mỡ máu cao hoặc có tiền sử gia đình.",
    },
    en: {
      name: "Cardiovascular & Stroke Screening Package",
      badge: "Specialized",
      description: "Early detection of atherosclerosis, arrhythmias, and stroke risk factors.",
      itemsSummary: "16 specialized cardiology items",
      includedServices: [
        "Direct consultation with an experienced Cardiologist",
        "Resting ECG & transthoracic color Doppler echocardiography",
        "Carotid artery Doppler ultrasound for plaque screening",
        "Full lipid panel (Cholesterol, Triglycerides, HDL-C, LDL-C)",
        "Electrolyte panel and cardiac enzyme testing",
        "10-year cardiovascular and stroke risk stratification assessment",
      ],
      notes: "Recommended for patients with hypertension, dyslipidemia, or family history.",
    },
  },
  {
    code: "PK-04",
    specialtyNameVi: "Nội tổng quát",
    price: 3500000,
    originalPrice: 4200000,
    category: "Tiêu hóa",
    badgeColor: "#0284c7",
    gender: "both",
    ageRange: "20+",
    duration: 150,
    isFeatured: true,
    vi: {
      name: "Gói Tầm Soát Tiêu Hóa & Nội Soi Tiền Mê Không Đau",
      badge: "Nhiều người chọn",
      description: "Nội soi dạ dày - đại tràng công nghệ NBI êm ái, phát hiện sớm polyp và vi khuẩn HP.",
      itemsSummary: "Nội soi Dạ dày + Đại tràng NBI",
      includedServices: [
        "Bác sĩ Gây mê hồi sức kiểm tra trước nội soi an toàn tuyệt đối",
        "Nội soi dạ dày tiền mê công nghệ NBI nhuộm màu ảo phóng đại",
        "Nội soi toàn bộ khung đại tràng tiền mê êm ái, tỉnh ngay sau 15 phút",
        "Tìm và diệt vi khuẩn HP (Helicobacter Pylori) nhanh",
        "Cắt polyp ngay trong quá trình nội soi nếu phát hiện tổn thương nghi ngờ",
        "Chế độ ăn nhẹ dinh dưỡng phục hồi sau nội soi tại viện",
      ],
      notes: "Cần làm sạch đại tràng theo hướng dẫn và đi cùng người thân khi gây mê.",
    },
    en: {
      name: "Digestive Screening & Painless Sedated Endoscopy",
      badge: "Popular Choice",
      description: "Gentle NBI gastroscopy and colonoscopy for early polyp and H. pylori detection.",
      itemsSummary: "NBI Gastroscopy + Colonoscopy",
      includedServices: [
        "Pre-endoscopy safety evaluation by an Anesthesiologist",
        "Sedated upper GI endoscopy with magnifying NBI imaging",
        "Gentle full sedated colonoscopy with recovery within 15 minutes",
        "Rapid Helicobacter pylori (H. pylori) testing & treatment plan",
        "Same-session polypectomy if suspicious lesions are detected",
        "Post-endoscopy light nutritious recovery meal at the hospital",
      ],
      notes: "Bowel prep is required; please bring a companion for post-sedation discharge.",
    },
  },
];

const GUIDE_ITEMS = [
  // ---- Quy trình 5 bước ----
  {
    sectionType: "process",
    itemKey: "process-1",
    sortOrder: 1,
    icon: "fa-id-card-o",
    color: "#0284c7",
    vi: {
      badge: "1",
      title: "Bước 1: Tiếp đón & Quét mã Check-in",
      description:
        "Đến Quầy Lễ Tân (Tầng 1, Tòa A), xuất trình mã số hẹn trên điện thoại để nhận số thứ tự ưu tiên và sổ khám bệnh điện tử ngay lập tức.",
    },
    en: {
      badge: "1",
      title: "Step 1: Reception & FastTrack Check-In",
      description:
        "Visit the Reception Desk (Floor 1, Building A) and present your booking code on your phone to receive a priority queue number and electronic health record immediately.",
    },
  },
  {
    sectionType: "process",
    itemKey: "process-2",
    sortOrder: 2,
    icon: "fa-user-md",
    color: "#0284c7",
    vi: {
      badge: "2",
      title: "Bước 2: Khám lâm sàng chuyên khoa",
      description:
        "Di chuyển đến đúng phòng khám chuyên khoa đã hẹn. Bác sĩ chuyên khoa thăm khám trực tiếp, kiểm tra sinh hiệu và chỉ định các xét nghiệm cần thiết.",
    },
    en: {
      badge: "2",
      title: "Step 2: Specialist Clinical Examination",
      description:
        "Proceed directly to your assigned specialty clinic room. Your specialist conducts an in-person consultation, checks vital signs, and orders any required diagnostic tests.",
    },
  },
  {
    sectionType: "process",
    itemKey: "process-3",
    sortOrder: 3,
    icon: "fa-flask",
    color: "#0284c7",
    vi: {
      badge: "3",
      title: "Bước 3: Thực hiện cận lâm sàng (Nếu có)",
      description:
        "Lấy mẫu máu/nước tiểu tại khu xét nghiệm và chụp chiếu (X-quang, Siêu âm, MRI, CT) theo chỉ dẫn của điều dưỡng phụ trách. Kết quả được số hóa tự động chuyển về máy bác sĩ.",
    },
    en: {
      badge: "3",
      title: "Step 3: Lab Tests & Diagnostic Imaging (If Needed)",
      description:
        "Complete blood/urine sample collection and imaging scans (X-ray, Ultrasound, MRI, CT) guided by our nursing staff. Digital results are automatically sent to your doctor.",
    },
  },
  {
    sectionType: "process",
    itemKey: "process-4",
    sortOrder: 4,
    icon: "fa-file-text-o",
    color: "#0284c7",
    vi: {
      badge: "4",
      title: "Bước 4: Bác sĩ kết luận & Kê đơn thuốc",
      description:
        "Quay lại phòng khám ban đầu. Bác sĩ phân tích kết quả xét nghiệm, chẩn đoán xác định, giải thích kỹ lưỡng tình trạng bệnh và kê đơn thuốc điện tử.",
    },
    en: {
      badge: "4",
      title: "Step 4: Diagnosis & Electronic Prescription",
      description:
        "Return to your consultation room. The doctor reviews your results, confirms the diagnosis, thoroughly explains your treatment plan, and issues an e-prescription.",
    },
  },
  {
    sectionType: "process",
    itemKey: "process-5",
    sortOrder: 5,
    icon: "fa-medkit",
    color: "#0284c7",
    vi: {
      badge: "5",
      title: "Bước 5: Thanh toán & Lĩnh thuốc",
      description:
        "Thanh toán viện phí / khấu trừ BHYT tại Quầy Thu ngân Tầng 1 và nhận thuốc tại Nhà thuốc Bệnh viện đạt chuẩn GPP kèm hướng dẫn sử dụng chi tiết.",
    },
    en: {
      badge: "5",
      title: "Step 5: Billing & Pharmacy Pickup",
      description:
        "Settle fees or apply health insurance deductions at the Floor 1 Cashier and pick up your medication at our GPP-certified Hospital Pharmacy with detailed usage guidance.",
    },
  },

  // ---- Chính sách BHYT & Bảo lãnh ----
  {
    sectionType: "insurance",
    itemKey: "insurance-nhi",
    sortOrder: 1,
    icon: "fa-shield",
    color: "bg-green",
    vi: {
      title: "Khám Chữa Bệnh BHYT Nhà Nước",
      extra: {
        bullets: [
          "Áp dụng thông tuyến BHYT toàn quốc (người bệnh không cần giấy chuyển viện vẫn được hưởng quyền lợi khi cấp cứu hoặc đăng ký ban đầu).",
          "Được trừ trực tiếp chi phí thuốc, vật tư y tế, ngày giường nội trú và các kỹ thuật cận lâm sàng theo danh mục quy định của Bộ Y tế.",
          "Thủ tục quét thẻ BHYT & Căn cước công dân gắn chip (VNeID) diễn ra trong 30 giây.",
        ],
      },
    },
    en: {
      title: "National Health Insurance (NHI)",
      extra: {
        bullets: [
          "Nationwide NHI coverage applies (patients receive full benefits without a referral letter for emergencies or registered primary care).",
          "Direct deductions on medications, medical supplies, inpatient bed fees, and diagnostic services per Ministry of Health guidelines.",
          "Quick 30-second verification via chip-based National ID (VNeID) and health insurance card.",
        ],
      },
    },
  },
  {
    sectionType: "insurance",
    itemKey: "insurance-private",
    sortOrder: 2,
    icon: "fa-credit-card",
    color: "bg-blue",
    vi: {
      title: "Bảo Lãnh Viện Phí Tư Nhân 100%",
      extra: {
        bullets: [
          "Bệnh viện liên kết trực tiếp với các hãng bảo hiểm lớn: Bảo Việt, PVI, Prudential, Manulife, Liberty, Dai-ichi, AIA, Generali...",
          "Bệnh nhân không cần thanh toán trước tiền mặt (trong hạn mức bảo lãnh của thẻ).",
          "Bộ phận bảo lãnh phụ trách làm việc trực tiếp với hãng bảo hiểm, xuất hóa đơn VAT điện tử nhanh chóng.",
        ],
      },
    },
    en: {
      title: "100% Private Insurance Direct Billing",
      extra: {
        bullets: [
          "Direct billing partnerships with major insurers: Bao Viet, PVI, Prudential, Manulife, Liberty, Dai-ichi, AIA, Generali, and more.",
          "No upfront cash payment required within your policy's coverage limit.",
          "Our dedicated insurance desk coordinates directly with your insurer and issues electronic VAT invoices promptly.",
        ],
      },
    },
  },

  // ---- Bảng giá niêm yết ----
  {
    sectionType: "pricing",
    itemKey: "pricing-1",
    sortOrder: 1,
    vi: {
      title: "Khám Bác sĩ Chuyên khoa (Ngoại trú)",
      extra: { bhytRate: "38.700 đ - 50.000 đ", serviceRate: "200.000 đ", note: "Thăm khám lâm sàng chi tiết" },
    },
    en: {
      title: "Specialist Consultation (Outpatient)",
      extra: { bhytRate: "38,700 - 50,000 VND", serviceRate: "200,000 VND", note: "Comprehensive clinical examination" },
    },
  },
  {
    sectionType: "pricing",
    itemKey: "pricing-2",
    sortOrder: 2,
    vi: {
      title: "Khám Giáo sư / Phó Giáo sư / Trưởng khoa",
      extra: { bhytRate: "Được hưởng BHYT phần gốc", serviceRate: "350.000 đ - 500.000 đ", note: "Đặt hẹn đích danh chuyên gia" },
    },
    en: {
      title: "Professor / Assoc. Prof. / Department Head Consultation",
      extra: { bhytRate: "Base fee covered by NHI", serviceRate: "350,000 - 500,000 VND", note: "Direct appointment with senior specialist" },
    },
  },
  {
    sectionType: "pricing",
    itemKey: "pricing-3",
    sortOrder: 3,
    vi: {
      title: "Chụp X-quang Tim phổi Kỹ thuật số",
      extra: { bhytRate: "65.000 đ", serviceRate: "150.000 đ", note: "Máy chụp kỹ thuật số liều tia thấp" },
    },
    en: {
      title: "Digital Chest X-Ray",
      extra: { bhytRate: "65,000 VND", serviceRate: "150,000 VND", note: "Low-dose digital radiography" },
    },
  },
  {
    sectionType: "pricing",
    itemKey: "pricing-4",
    sortOrder: 4,
    vi: {
      title: "Siêu âm Ổ bụng Tổng quát màu 4D",
      extra: { bhytRate: "43.900 đ", serviceRate: "220.000 đ", note: "Đầu dò đa tần sắc nét" },
    },
    en: {
      title: "4D Color General Abdominal Ultrasound",
      extra: { bhytRate: "43,900 VND", serviceRate: "220,000 VND", note: "High-clarity multi-frequency transducer" },
    },
  },
  {
    sectionType: "pricing",
    itemKey: "pricing-5",
    sortOrder: 5,
    vi: {
      title: "Chụp Cộng hưởng từ MRI 3.0 Tesla",
      extra: { bhytRate: "Theo danh mục chỉ định BHYT", serviceRate: "2.200.000 đ - 2.800.000 đ", note: "Công nghệ Silent Scan không ồn" },
    },
    en: {
      title: "3.0 Tesla MRI Scan",
      extra: { bhytRate: "Per NHI clinical coverage schedule", serviceRate: "2,200,000 - 2,800,000 VND", note: "Quiet Silent Scan technology" },
    },
  },
  {
    sectionType: "pricing",
    itemKey: "pricing-6",
    sortOrder: 6,
    vi: {
      title: "Nội soi Dạ dày Tiền mê không đau (NBI)",
      extra: { bhytRate: "Hỗ trợ chi phí vật tư BHYT", serviceRate: "1.500.000 đ - 1.800.000 đ", note: "Êm ái, không buồn nôn, tỉnh ngay" },
    },
    en: {
      title: "Painless Sedated NBI Gastroscopy",
      extra: { bhytRate: "Consumables partially covered by NHI", serviceRate: "1,500,000 - 1,800,000 VND", note: "Gentle, nausea-free, rapid recovery" },
    },
  },

  // ---- Sơ đồ các tầng ----
  {
    sectionType: "floor",
    itemKey: "floor-1",
    sortOrder: 1,
    icon: "fa-ambulance",
    color: "#ef4444",
    vi: {
      badge: "Tầng 1",
      title: "Khu Tiếp Đón, Khám Ngoại Trú, Cấp Cứu & Dược Phẩm",
      description:
        "Khoa Cấp cứu 24/7, Quầy Lễ tân & Đăng ký khám nhanh FastTrack, các phòng khám ngoại trú tầng 1, Quầy Thu ngân BHYT, Nhà thuốc Bệnh viện đạt chuẩn GPP.",
      extra: { floorCode: "1" },
    },
    en: {
      badge: "Floor 1",
      title: "Reception, Outpatient Clinics, Emergency & Pharmacy",
      description:
        "24/7 Emergency Department, Reception & FastTrack Check-in Desk, Floor 1 outpatient rooms, Insurance Cashier, and GPP-certified Hospital Pharmacy.",
      extra: { floorCode: "1" },
    },
  },
  {
    sectionType: "floor",
    itemKey: "floor-2",
    sortOrder: 2,
    icon: "fa-stethoscope",
    color: "#0284c7",
    vi: {
      badge: "Tầng 2",
      title: "Khu Khám Chuyên Khoa Ngoại Trú (Khối Nội & Giác Quan)",
      description:
        "Khoa Tim Mạch, Khoa Tiêu Hóa, Khoa Cơ Xương Khớp, Khoa Tai Mũi Họng, Khoa Mắt, Phòng đo khúc xạ và Phòng đo thính lực.",
      extra: { floorCode: "2" },
    },
    en: {
      badge: "Floor 2",
      title: "Outpatient Specialty Clinics (Internal & Sensory)",
      description:
        "Cardiology, Gastroenterology, Orthopedics, ENT, Ophthalmology, Refraction Testing Room, and Audiometry Room.",
      extra: { floorCode: "2" },
    },
  },
  {
    sectionType: "floor",
    itemKey: "floor-3",
    sortOrder: 3,
    icon: "fa-microchip",
    color: "#8b5cf6",
    vi: {
      badge: "Tầng 3",
      title: "Trung Tâm Chẩn Đoán Hình Ảnh & Thăm Dò Chức Năng",
      description:
        "Phòng chụp Cộng hưởng từ MRI 3.0T, Phòng chụp CT Scanner 128 dãy, X-quang kỹ thuật số, Siêu âm 4D/5D, Nội soi tiêu hóa NBI và Xét nghiệm tự động ISO 15189.",
      extra: { floorCode: "3" },
    },
    en: {
      badge: "Floor 3",
      title: "Diagnostic Imaging & Functional Testing Center",
      description:
        "3.0T MRI Suite, 128-slice CT Scanner, Digital X-ray, 4D/5D Ultrasound Rooms, NBI GI Endoscopy Unit, and ISO 15189 Automated Clinical Laboratory.",
      extra: { floorCode: "3" },
    },
  },
  {
    sectionType: "floor",
    itemKey: "floor-4",
    sortOrder: 4,
    icon: "fa-child",
    color: "#f97316",
    vi: {
      badge: "Tầng 4",
      title: "Khu Khám Sản Phụ Khoa & Nhi Khoa",
      description:
        "Khoa Sản Phụ khoa, Phòng khám Thai định kỳ, Phòng tiêm chủng vắc xin cho trẻ, Khu vui chơi trẻ em thân thiện, Khoa Hô hấp & Thăm dò chức năng phổi.",
      extra: { floorCode: "4" },
    },
    en: {
      badge: "Floor 4",
      title: "Obstetrics, Gynecology & Pediatrics Wing",
      description:
        "OB-GYN Clinics, Antenatal Care, Pediatric Vaccination Center, Kid-Friendly Play Area, and Pulmonology & Lung Function Lab.",
      extra: { floorCode: "4" },
    },
  },
  {
    sectionType: "floor",
    itemKey: "floor-5",
    sortOrder: 5,
    icon: "fa-heartbeat",
    color: "#10b981",
    vi: {
      badge: "Tầng 5",
      title: "Trung Tâm Phẫu Thuật Gây Mê & Hồi Sức Tích Cực (ICU)",
      description:
        "Hệ thống 8 phòng mổ vô khuẩn Hybrid áp lực dương hiện đại, Khu hồi tỉnh theo dõi sát, Đơn vị Hồi sức tích cực (ICU) trang bị máy thở và monitor trung tâm 24/24.",
      extra: { floorCode: "5" },
    },
    en: {
      badge: "Floor 5",
      title: "Surgical Center, Anesthesia & Intensive Care Unit (ICU)",
      description:
        "8 positive-pressure sterile Hybrid operating rooms, closely monitored post-anesthesia recovery bay, and 24/7 ICU with ventilators and central monitoring.",
      extra: { floorCode: "5" },
    },
  },
  {
    sectionType: "floor",
    itemKey: "floor-6",
    sortOrder: 6,
    icon: "fa-bed",
    color: "#0f766e",
    vi: {
      badge: "Tầng 6 - 8",
      title: "Khu Điều Trị Nội Trú Tiêu Chuẩn & Phòng VIP",
      description:
        "Phòng nội trú đơn tiêu chuẩn khách sạn, Phòng VIP đầy đủ tiện nghi (TV, sofa, chuông cấp cứu đầu giường, ban công thoáng mát), chế độ dinh dưỡng bệnh lý phục vụ tận giường.",
      extra: { floorCode: "6-8" },
    },
    en: {
      badge: "Floors 6 - 8",
      title: "Standard Inpatient Wards & VIP Suites",
      description:
        "Hotel-standard single inpatient rooms and full-amenity VIP suites (TV, sofa, bedside nurse call, airy balcony) with tailored clinical nutrition delivered bedside.",
      extra: { floorCode: "6-8" },
    },
  },

  // ---- Chỉ dẫn di chuyển ----
  {
    sectionType: "direction",
    itemKey: "direction-main",
    sortOrder: 1,
    icon: "fa-map-marker",
    color: "#ef4444",
    vi: {
      title: "Thông Tin Tiếp Đón & Chỉ Đường",
      extra: {
        address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
        parking:
          "Bệnh viện có bãi đỗ xe ô tô và xe máy miễn phí rộng rãi dưới tầng hầm B1 & B2 có bảo vệ hướng dẫn 24/24.",
        busRoutes: "Xe buýt số 05, 30, 39, 44, 68 dừng ngay trước cổng bệnh viện.",
        calloutTitle: "Cần Hỗ Trợ Đón Tiếp Người Già / Xe Lăn?",
        calloutDesc:
          "Bệnh viện có đội ngũ Chăm sóc khách hàng túc trực tại sảnh hỗ trợ xe lăn và đón tiếp ưu tiên tận nơi.",
        hotline: "1900-2805",
      },
    },
    en: {
      title: "Visitor Info & Directions",
      extra: {
        address: "Hoa Hai Ward, Ngu Hanh Son District, Da Nang City",
        parking:
          "Spacious complimentary car and motorbike parking on basement levels B1 & B2 with 24/7 security assistance.",
        busRoutes: "Bus routes 05, 30, 39, 44, and 68 stop directly in front of the main hospital gate.",
        calloutTitle: "Need Elderly or Wheelchair Assistance?",
        calloutDesc:
          "Our patient care team is stationed at the main lobby to provide wheelchairs and priority escort assistance.",
        hotline: "1900-2805",
      },
    },
  },
];

const SPECIALTY_DESC_UPGRADES = {
  "Nội tổng quát": {
    vi: "Khám, sàng lọc và điều trị các bệnh lý nội khoa tổng quát, quản lý bệnh mạn tính (tăng huyết áp, đái tháo đường, rối loạn mỡ máu) và tư vấn dự phòng toàn diện.",
    en: "Comprehensive primary care, internal medicine diagnosis, chronic disease management (hypertension, diabetes, dyslipidemia), and preventive health counseling.",
  },
  "Tim mạch": {
    vi: "Chẩn đoán và điều trị bệnh mạch vành, tăng huyết áp, suy tim, rối loạn nhịp tim với hệ thống siêu âm tim Doppler màu và theo dõi tim mạch chuyên sâu.",
    en: "Diagnosis and treatment of coronary artery disease, hypertension, heart failure, and arrhythmias with color Doppler echocardiography and specialized cardiac monitoring.",
  },
  "Nhi khoa": {
    vi: "Khám điều trị bệnh hô hấp, tiêu hóa, dinh dưỡng và tiêm chủng cho trẻ sơ sinh và trẻ nhỏ trong không gian thân thiện giúp bé thoải mái.",
    en: "Pediatric respiratory, digestive, nutrition care, and childhood vaccination in a child-friendly environment designed to keep little ones at ease.",
  },
};

module.exports = {
  up: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });

    // 1) Cập nhật thông tin bệnh viện mặc định nếu chưa có hoặc vẫn là placeholder demo
    const [hpRows] = await q("SELECT id, phone_number FROM hospital_profile WHERE id = 1");
    if (!hpRows.length) {
      await q("INSERT INTO hospital_profile (id, phone_number, is_active) VALUES (1, ?, 1)", ["1900-2805"]);
    } else if (!hpRows[0].phone_number || hpRows[0].phone_number === "0236 000 0000") {
      await q("UPDATE hospital_profile SET phone_number = ? WHERE id = 1", ["1900-2805"]);
    }

    const hospitalDefaults = [
      {
        lang: "vi",
        placeholder: "Bệnh viện Demo",
        name: "Bệnh viện Đa khoa Quốc tế Life Care",
        address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
        description: "Trung tâm khám chữa bệnh kỹ thuật cao chuẩn quốc tế",
      },
      {
        lang: "en",
        placeholder: "Demo Hospital",
        name: "Life Care International General Hospital",
        address: "Hoa Hai, Ngu Hanh Son, Da Nang City",
        description: "International-standard high-tech medical center",
      },
    ];
    for (const h of hospitalDefaults) {
      const [tr] = await q(
        "SELECT id, name FROM hospital_profile_translations WHERE hospital_id = 1 AND lang = ?",
        [h.lang]
      );
      if (!tr.length) {
        await q(
          "INSERT INTO hospital_profile_translations (hospital_id, lang, name, address, description) VALUES (1, ?, ?, ?, ?)",
          [h.lang, h.name, h.address, h.description]
        );
      } else if (tr[0].name === h.placeholder) {
        await q(
          "UPDATE hospital_profile_translations SET name = ?, address = ?, description = ? WHERE id = ?",
          [h.name, h.address, h.description, tr[0].id]
        );
      }
    }

    // 2) Bổ sung mô tả chi tiết cho các chuyên khoa demo nếu đang trùng tên (chưa có mô tả thật)
    for (const [spNameVi, descs] of Object.entries(SPECIALTY_DESC_UPGRADES)) {
      const [found] = await q(
        "SELECT specialty_id FROM specialty_translations WHERE lang = 'vi' AND name = ? LIMIT 1",
        [spNameVi]
      );
      if (!found.length) continue;
      const specialtyId = found[0].specialty_id;
      for (const lang of ["vi", "en"]) {
        await q(
          "UPDATE specialty_translations SET description = ? WHERE specialty_id = ? AND lang = ? AND (description IS NULL OR description = '' OR description = name)",
          [descs[lang], specialtyId, lang]
        );
      }
    }

    // 3) Bảo đảm có 1 cơ sở Life Care trong bảng facilities (FK của packages)
    const facilityName = "Bệnh viện Đa khoa Quốc tế Life Care";
    let [facRows] = await q("SELECT id FROM facilities WHERE name = ? LIMIT 1", [facilityName]);
    let facilityId;
    if (facRows.length) {
      facilityId = facRows[0].id;
    } else {
      const [ins] = await q(
        `INSERT INTO facilities (name, description, address, phone, email, type, level, is_active, is_featured, rating, total_reviews)
         VALUES (?, ?, ?, ?, ?, 'hospital', 'international', 1, 1, 4.90, 128)`,
        [
          facilityName,
          "Trung tâm khám chữa bệnh kỹ thuật cao chuẩn quốc tế tại Đà Nẵng.",
          "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
          "1900-2805",
          "support@lifecare.vn",
        ]
      );
      facilityId = typeof ins === "number" ? ins : ins.insertId;
    }

    // Lấy map specialtyId theo tên tiếng Việt (fallback sang chuyên khoa đầu tiên hoặc NULL)
    const [allSp] = await q("SELECT specialty_id, name FROM specialty_translations WHERE lang = 'vi'");
    const spByName = new Map(allSp.map((r) => [r.name, r.specialty_id]));
    const fallbackSpId = allSp.length ? allSp[0].specialty_id : null;

    // 4) Seed gói khám + bản dịch vi/en (idempotent theo name tiếng Việt)
    for (const p of PACKAGES) {
      const specialtyId = spByName.get(p.specialtyNameVi) || fallbackSpId;
      let [pkgRows] = await q("SELECT id FROM packages WHERE name = ? LIMIT 1", [p.vi.name]);
      let packageId;
      if (pkgRows.length) {
        packageId = pkgRows[0].id;
        await q(
          "UPDATE packages SET original_price = COALESCE(original_price, ?), badge_color = COALESCE(badge_color, ?) WHERE id = ?",
          [p.originalPrice, p.badgeColor, packageId]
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
        packageId = typeof ins === "number" ? ins : ins.insertId;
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

    // 5) Seed nội dung hướng dẫn bệnh viện (quy trình, BHYT, bảng giá, sơ đồ tầng, chỉ dẫn)
    for (const item of GUIDE_ITEMS) {
      await q(
        `INSERT INTO hospital_guide_items (section_type, item_key, sort_order, icon, color, is_active)
         VALUES (?, ?, ?, ?, ?, 1)
         ON DUPLICATE KEY UPDATE
          section_type = VALUES(section_type),
          sort_order = VALUES(sort_order),
          icon = VALUES(icon),
          color = VALUES(color),
          is_active = 1`,
        [item.sectionType, item.itemKey, item.sortOrder, item.icon || null, item.color || null]
      );
      const [rows] = await q("SELECT id FROM hospital_guide_items WHERE item_key = ? LIMIT 1", [
        item.itemKey,
      ]);
      const itemId = rows[0].id;
      for (const lang of ["vi", "en"]) {
        const tr = item[lang];
        await q(
          `INSERT INTO hospital_guide_translations
            (item_id, lang, badge, title, subtitle, description, extra_json)
           VALUES (?, ?, ?, ?, ?, ?, ?)
           ON DUPLICATE KEY UPDATE
            badge = VALUES(badge),
            title = VALUES(title),
            subtitle = VALUES(subtitle),
            description = VALUES(description),
            extra_json = VALUES(extra_json)`,
          [
            itemId,
            lang,
            tr.badge || null,
            tr.title,
            tr.subtitle || null,
            tr.description || null,
            tr.extra ? JSON.stringify(tr.extra) : null,
          ]
        );
      }
    }
  },

  down: async (queryInterface) => {
    const q = (sql, replacements) => queryInterface.sequelize.query(sql, { replacements });
    const keys = GUIDE_ITEMS.map((i) => i.itemKey);
    if (keys.length) {
      await q(`DELETE FROM hospital_guide_items WHERE item_key IN (${keys.map(() => "?").join(",")})`, keys);
    }
    const pkgNames = PACKAGES.map((p) => p.vi.name);
    if (pkgNames.length) {
      await q(`DELETE FROM packages WHERE name IN (${pkgNames.map(() => "?").join(",")})`, pkgNames);
    }
  },
};
