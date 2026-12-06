import { LANGUAGE } from "../../../utils";

export const computeExactAge = (dob) => {
  if (!dob) return null;
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const mDiff = now.getMonth() - birth.getMonth();
  if (mDiff < 0 || (mDiff === 0 && now.getDate() < birth.getDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
};

export const toDateInputValue = (dob) => {
  if (!dob) return "";
  if (/^\d{4}-\d{2}-\d{2}$/.test(String(dob))) return String(dob);
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

export const MANAGE_PATIENT_COPY = {
  vi: {
    // Page Hero
    pageTitle: "Quản lý bệnh nhân đặt lịch",
    pageSubtitle: "Theo dõi lịch hẹn theo ngày, trạng thái check-in, kê đơn điện tử chuẩn ICD-10 và tóm tắt bệnh án AI",
    goQueue: "Hàng đợi khám",
    refresh: "Làm mới",
    updatedAt: "Cập nhật",

    // KPI Cards
    kpiTotal: "Tổng lịch hẹn",
    kpiReady: "Đang khám / Chờ vào",
    kpiNotCheckedIn: "Chưa check-in",
    kpiCompleted: "Đã hoàn thành",

    // Toolbar
    selectDate: "Ngày khám",
    yesterday: "Hôm qua",
    today: "Hôm nay",
    tomorrow: "Ngày mai",
    searchPlaceholder: "Tìm theo tên bệnh nhân, SĐT, địa chỉ, khung giờ hoặc số phiếu...",
    filterAll: "Tất cả",
    filterActive: "Đang khám",
    filterWaiting: "Chờ khám",
    filterNotArrived: "Chưa check-in",
    filterDone: "Đã xong",

    // Table headers
    colIndex: "STT",
    colTime: "Khung giờ",
    colPatient: "Bệnh nhân",
    colContact: "Liên hệ & Địa chỉ",
    colStatus: "Trạng thái lượt khám",
    colAction: "Thao tác",

    // Row details
    yearsOld: "tuổi",
    ticketLabel: "Số phiếu",
    notCheckedIn: "Chưa check-in",
    statusWaiting: "Đang chờ gọi",
    statusCalled: "Đang gọi vào phòng",
    statusInProgress: "Đang khám",
    statusCompleted: "Đã hoàn thành",
    statusNoShow: "Vắng mặt",
    statusCancelled: "Đã hủy",
    invoicePaid: "Đã thanh toán",
    invoiceUnpaid: "Chưa thanh toán",
    invoiceVoid: "Hoá đơn hủy",
    emergencyBadge: "Khẩn cấp",
    priorityBadge: "Ưu tiên",
    recordedDiagnosis: "Chẩn đoán",
    noAddress: "Chưa cập nhật địa chỉ",
    noPhone: "Chưa có SĐT",

    // Actions
    btnExamPrescribe: "Khám & Kê đơn",
    btnEditRemedy: "Cập nhật đơn",
    btnGoQueueStart: "Gọi ở hàng đợi",
    btnWaitCheckin: "Chờ check-in",
    btnAiSummary: "Tóm tắt AI",
    processing: "Đang xử lý...",
    paidDoneLabel: "Đã hoàn tất",

    // Empty & loading
    loadingList: "Đang tải danh sách bệnh nhân...",
    emptyDay: "Không có lịch hẹn nào trong ngày đã chọn",
    emptyFilter: "Không có bệnh nhân nào khớp bộ lọc hiện tại",
    clearFilter: "Xóa bộ lọc",

    // Toasts
    toastSendSuccess: "Lưu bệnh án & gửi hóa đơn điện tử thành công!",
    toastSendFail: "Gửi đơn thuốc & hóa đơn thất bại!",
    toastSendError: "Đã có lỗi xảy ra khi gửi đơn thuốc!",
    toastLoadError: "Không thể tải danh sách bệnh nhân.",

    // RemedyModal
    remedyTitle: "Kê khai khám bệnh & Toa thuốc điện tử",
    remedyEditTitle: "Cập nhật bệnh án & Toa thuốc điện tử",
    remedySubtitle: "Ghi nhận chẩn đoán chuẩn ICD-10, đơn thuốc và tự động xuất hóa đơn viện phí",
    remedyAiSummaryBtn: "Xem tóm tắt AI",
    remedyLoading: "Đang chuẩn bị danh mục thuốc và dữ liệu khám...",
    remedyNotReadyTitle: "Bệnh nhân chưa ở trạng thái Đang khám",
    remedyNotReadyNotCheckedIn: "Bệnh nhân chưa check-in tại quầy lễ tân nên chưa có lượt khám để lưu đơn thuốc.",
    remedyNotReadyWaiting: "Cần bấm 'Bắt đầu khám' bên Hàng đợi khám bệnh trước khi gửi đơn thuốc.",
    remedyOpenQueue: "Mở hàng đợi",
    remedyEditingBanner: "Đang chỉnh sửa đơn thuốc cho ca khám đã hoàn thành (hóa đơn chưa thanh toán). Dữ liệu đã kê trước đó được nạp sẵn.",

    secPatient: "Thông tin hành chính bệnh nhân",
    expandExtraInfo: "Mở rộng thông tin bổ sung (Cân nặng, Chiều cao, Nghề nghiệp, BHYT)",
    collapseExtraInfo: "Thu gọn thông tin bổ sung",
    lblFullName: "Họ và tên",
    phFullName: "Nhập họ và tên",
    lblDob: "Ngày sinh",
    lblAge: "Tuổi",
    phAge: "Tuổi",
    lblGender: "Giới tính",
    genderMale: "Nam",
    genderFemale: "Nữ",
    genderOther: "Khác",
    lblPhone: "Số điện thoại",
    phPhone: "Số điện thoại",
    lblEmail: "Email nhận đơn thuốc",
    phEmail: "email@example.com",
    lblAddress: "Địa chỉ cư trú",
    phAddress: "Số nhà, tên đường, phường/xã",
    lblCity: "Tỉnh / Thành phố",
    phCity: "Tỉnh/Thành phố",
    lblWeight: "Cân nặng (kg)",
    lblHeight: "Chiều cao (cm)",
    lblOccupation: "Nghề nghiệp",
    phOccupation: "Nghề nghiệp",
    lblNote: "Ghi chú hành chính / BHYT",
    phNote: "Mã thẻ BHYT hoặc thông tin đặc biệt",

    secExam: "Khám lâm sàng & Chẩn đoán bệnh",
    lblClinicalExam: "Khám lâm sàng chung",
    phClinicalExam: "VD: Mạch 75 l/p, HA: 120/80 mmHg, tim đều, phổi trong, bụng mềm...",
    lblDetailExam: "Khám chuyên khoa chi tiết",
    phDetailExam: "VD: Niêm mạc họng hồng, không giả mạc, amidan không sưng mủ...",
    lblDiagnosis: "Chẩn đoán xác định (ICD-10)",
    phDiagnosis: "Tìm mã ICD-10 hoặc tự nhập chẩn đoán bệnh...",
    createDiagnosisPrefix: "Tạo chẩn đoán mới",
    noDiagnosisOption: "Gõ để tạo chẩn đoán mới...",
    lblAllergy: "Tiền sử dị ứng thuốc",
    phAllergy: "VD: Không có hoặc Penicillin, Aspirin...",
    allergyWarnTitle: "CẢNH BÁO AN TOÀN THUỐC",
    allergyWarnMsg: (meds, allergy) =>
      `Phát hiện thuốc "${meds}" có thể liên quan đến tiền sử dị ứng (${allergy}) của bệnh nhân!`,
    lblAdvice: "Lời dặn của bác sĩ",
    phAdvice: "VD: Nghỉ ngơi, uống nhiều nước, tái khám sau 3-5 ngày...",
    lblConclusion: "Kết luận & Hướng điều trị",
    phConclusion: "VD: Điều trị ngoại trú theo đơn thuốc, theo dõi nhiệt độ...",

    secSearchMed: "Tìm kiếm & Thêm thuốc vào toa",
    phSearchMed: "Nhập tên thuốc hoặc công dụng (hỗ trợ tiếng Việt không dấu, VD: ha sot, khang sinh)...",
    noMedOption: "Không tìm thấy thuốc phù hợp trong danh mục",
    loadingMed: "Đang tìm kiếm...",

    secPrescription: "Danh mục thuốc chỉ định điều trị",
    prescriptionOptionalHint: "Có thể gửi kết luận không kê thuốc nếu bệnh nhân chỉ khám tư vấn",
    quickDosageLabel: "Gợi ý liều dùng nhanh:",
    quickDosageTitle: "Bấm để áp dụng nhanh liều dùng này",
    medColIndex: "STT",
    medColName: "Tên thuốc & Quy cách",
    medColUnit: "ĐVT",
    medColQty: "SL",
    medColDosage: "Liều dùng & Cách dùng *",
    medColNote: "Ghi chú",
    medColPrice: "Đơn giá",
    medColTotal: "Thành tiền",
    medColRemove: "Xóa",
    phDosage: "VD: 1 viên x 2 lần/ngày (sau ăn)",
    phMedNote: "VD: Sau ăn",
    defaultUnit: "viên",
    unitPrefix: "Đơn vị",
    emptyPrescription: "Chưa kê đơn thuốc. Bạn có thể tìm và chọn thuốc ở ô bên trên hoặc gửi hóa đơn chỉ tính phí khám.",
    feeExam: "Phí khám bệnh chuyên khoa",
    feeMedicine: "Tiền thuốc điều trị theo đơn",
    feeTotal: "TỔNG VIỆN PHÍ (Phí khám + Tiền thuốc)",
    btnSendRemedy: "Gửi đơn thuốc & Hóa đơn viện phí",
    btnUpdateRemedy: "Cập nhật đơn & Gửi lại hóa đơn",
    btnSendingRemedy: "Đang xử lý & gửi đơn...",
    btnCancel: "Hủy bỏ",

    valNameRequired: "Vui lòng nhập họ và tên bệnh nhân!",
    valEmailRequired: "Vui lòng nhập email bệnh nhân để gửi toa thuốc!",
    valEmailInvalid: "Định dạng email bệnh nhân không hợp lệ (ví dụ: ten@example.com)!",
    valDiagnosisRequired: "Vui lòng chọn hoặc nhập chẩn đoán bệnh (ICD-10)!",
    valDosageRequired: (name) =>
      `Thuốc "${name}" chưa có liều dùng/cách dùng. Vui lòng nhập hướng dẫn trước khi gửi!`,
    toastMedExists: (name) => `Thuốc "${name}" đã có trong toa thuốc!`,
    toastPickMedFirst: "Vui lòng chọn thuốc vào toa trước khi chọn liều dùng gợi ý!",
    toastAppliedDosage: (name) => `Đã áp dụng liều dùng cho thuốc: ${name}`,

    // MedicalSummaryModal
    summaryTitle: "Tóm tắt bệnh án thông minh (AI)",
    summarySubtitle: "Tổng hợp tự động lịch sử khám, chẩn đoán và toa thuốc của bệnh nhân",
    summaryPatientLabel: "Bệnh nhân",
    summaryVisitCount: (n) => `${n} lần khám trước`,
    summaryTabAi: "Tóm tắt AI",
    summaryTabTimeline: "Lịch sử chi tiết",
    summaryRegenerate: "Tạo lại tóm tắt",
    summaryCopy: "Sao chép",
    summaryCopied: "Đã sao chép",
    summaryLoadingAi: "AI đang phân tích hồ sơ và tạo tóm tắt...",
    summaryLoadingHistory: "Đang tải lịch sử khám bệnh...",
    summaryNoHistory: "Bệnh nhân chưa có lịch sử khám bệnh trước đó trong hệ thống.",
    summaryAiUnavailable: "Không thể kết nối dịch vụ AI lúc này. Bạn có thể xem chi tiết các lần khám ở tab Lịch sử chi tiết.",
    summaryCopySuccess: "Đã sao chép tóm tắt vào bộ nhớ tạm!",
    summaryCopyFail: "Không thể sao chép văn bản.",
    summaryDoctor: "Bác sĩ",
    summaryDiagnosis: "Chẩn đoán",
    summaryClinical: "Khám lâm sàng",
    summaryTreatment: "Hướng điều trị",
    summaryAdvice: "Lời dặn",
    summaryAllergy: "Dị ứng",
    summaryMeds: "Đơn thuốc đã kê",
    summaryNoMeds: "Không kê thuốc",
    summaryClose: "Đóng",
  },
  en: {
    // Page Hero
    pageTitle: "Scheduled Patients Management",
    pageSubtitle: "Track daily appointments, check-in status, ICD-10 e-prescriptions, and AI medical summaries",
    goQueue: "Exam Queue",
    refresh: "Refresh",
    updatedAt: "Updated",

    // KPI Cards
    kpiTotal: "Total Appointments",
    kpiReady: "In Progress / Waiting",
    kpiNotCheckedIn: "Not Checked In",
    kpiCompleted: "Completed",

    // Toolbar
    selectDate: "Appointment Date",
    yesterday: "Yesterday",
    today: "Today",
    tomorrow: "Tomorrow",
    searchPlaceholder: "Search by patient name, phone, address, time slot, or ticket no...",
    filterAll: "All",
    filterActive: "In Exam",
    filterWaiting: "Waiting",
    filterNotArrived: "Not Checked In",
    filterDone: "Completed",

    // Table headers
    colIndex: "#",
    colTime: "Time Slot",
    colPatient: "Patient",
    colContact: "Contact & Address",
    colStatus: "Visit Status",
    colAction: "Actions",

    // Row details
    yearsOld: "yrs",
    ticketLabel: "Ticket",
    notCheckedIn: "Not checked in",
    statusWaiting: "Waiting in queue",
    statusCalled: "Called to room",
    statusInProgress: "In progress",
    statusCompleted: "Completed",
    statusNoShow: "No-show",
    statusCancelled: "Cancelled",
    invoicePaid: "Paid",
    invoiceUnpaid: "Unpaid",
    invoiceVoid: "Void",
    emergencyBadge: "Emergency",
    priorityBadge: "Priority",
    recordedDiagnosis: "Diagnosis",
    noAddress: "No address provided",
    noPhone: "No phone",

    // Actions
    btnExamPrescribe: "Examine & Prescribe",
    btnEditRemedy: "Update Prescription",
    btnGoQueueStart: "Call in Queue",
    btnWaitCheckin: "Awaiting Check-in",
    btnAiSummary: "AI Summary",
    processing: "Processing...",
    paidDoneLabel: "Finalized",

    // Empty & loading
    loadingList: "Loading patient list...",
    emptyDay: "No scheduled appointments for the selected date",
    emptyFilter: "No patients match the current filter",
    clearFilter: "Clear filters",

    // Toasts
    toastSendSuccess: "Medical record saved & e-invoice sent successfully!",
    toastSendFail: "Failed to send prescription & invoice!",
    toastSendError: "An error occurred while sending the prescription!",
    toastLoadError: "Unable to load patient list.",

    // RemedyModal
    remedyTitle: "Clinical Examination & E-Prescription",
    remedyEditTitle: "Update Medical Record & E-Prescription",
    remedySubtitle: "Record ICD-10 diagnosis, prescribe medication, and automatically generate the hospital invoice",
    remedyAiSummaryBtn: "AI Medical Summary",
    remedyLoading: "Preparing medication catalog and encounter data...",
    remedyNotReadyTitle: "Patient is not in 'In Progress' state",
    remedyNotReadyNotCheckedIn: "This patient has not checked in at reception yet, so no active visit exists.",
    remedyNotReadyWaiting: "Please click 'Start Exam' in the Doctor Queue before submitting a prescription.",
    remedyOpenQueue: "Open Queue",
    remedyEditingBanner: "Updating prescription for a completed visit (invoice still unpaid). Previous data has been preloaded.",

    secPatient: "Patient Administrative Info",
    expandExtraInfo: "Show extra details (Weight, Height, Occupation, Insurance)",
    collapseExtraInfo: "Hide extra details",
    lblFullName: "Full Name",
    phFullName: "Enter full name",
    lblDob: "Date of Birth",
    lblAge: "Age",
    phAge: "Age",
    lblGender: "Gender",
    genderMale: "Male",
    genderFemale: "Female",
    genderOther: "Other",
    lblPhone: "Phone Number",
    phPhone: "Phone number",
    lblEmail: "Patient Email (for receipt)",
    phEmail: "email@example.com",
    lblAddress: "Address",
    phAddress: "Street, ward, district",
    lblCity: "City / Province",
    phCity: "City/Province",
    lblWeight: "Weight (kg)",
    lblHeight: "Height (cm)",
    lblOccupation: "Occupation",
    phOccupation: "Occupation",
    lblNote: "Admin / Insurance Note",
    phNote: "Health insurance ID or special notes",

    secExam: "Clinical Examination & Diagnosis",
    lblClinicalExam: "General Clinical Exam",
    phClinicalExam: "e.g., HR 75 bpm, BP 120/80 mmHg, clear lungs, soft abdomen...",
    lblDetailExam: "Detailed Specialty Exam",
    phDetailExam: "e.g., Normal pharynx, no exudate...",
    lblDiagnosis: "Confirmed Diagnosis (ICD-10)",
    phDiagnosis: "Search ICD-10 code or enter custom diagnosis...",
    createDiagnosisPrefix: "Create diagnosis",
    noDiagnosisOption: "Type to create a new diagnosis...",
    lblAllergy: "Drug Allergy History",
    phAllergy: "e.g., None or Penicillin, Aspirin...",
    allergyWarnTitle: "MEDICATION SAFETY ALERT",
    allergyWarnMsg: (meds, allergy) =>
      `Medication "${meds}" may conflict with patient's allergy history (${allergy})!`,
    lblAdvice: "Doctor's Advice",
    phAdvice: "e.g., Rest, drink plenty of water, follow up in 3-5 days...",
    lblConclusion: "Conclusion & Treatment Plan",
    phConclusion: "e.g., Outpatient treatment as prescribed...",

    secSearchMed: "Search & Add Medication",
    phSearchMed: "Enter medicine name or indication (supports non-accented search)...",
    noMedOption: "No matching medicine found in catalog",
    loadingMed: "Searching...",

    secPrescription: "Prescribed Medications",
    prescriptionOptionalHint: "You may submit consultation conclusions without medication",
    quickDosageLabel: "Quick dosage presets:",
    quickDosageTitle: "Click to apply this dosage preset",
    medColIndex: "#",
    medColName: "Medicine & Details",
    medColUnit: "Unit",
    medColQty: "Qty",
    medColDosage: "Dosage & Instructions *",
    medColNote: "Note",
    medColPrice: "Unit Price",
    medColTotal: "Subtotal",
    medColRemove: "Del",
    phDosage: "e.g., 1 tablet x 2/day (after meal)",
    phMedNote: "e.g., After meal",
    defaultUnit: "tab",
    unitPrefix: "Unit",
    emptyPrescription: "No medications added yet. Search and select a medicine above, or submit consultation fee only.",
    feeExam: "Specialist Consultation Fee",
    feeMedicine: "Prescribed Medication Subtotal",
    feeTotal: "TOTAL HOSPITAL FEE (Consultation + Medication)",
    btnSendRemedy: "Submit Prescription & Invoice",
    btnUpdateRemedy: "Update Prescription & Resend Invoice",
    btnSendingRemedy: "Processing & sending...",
    btnCancel: "Cancel",

    valNameRequired: "Please enter the patient's full name!",
    valEmailRequired: "Please enter the patient's email to send the prescription!",
    valEmailInvalid: "Invalid email format (e.g., name@example.com)!",
    valDiagnosisRequired: "Please select or enter a confirmed diagnosis (ICD-10)!",
    valDosageRequired: (name) =>
      `Medicine "${name}" is missing dosage instructions. Please fill it in before submitting!`,
    toastMedExists: (name) => `"${name}" is already in the prescription!`,
    toastPickMedFirst: "Please add at least one medication before selecting a quick dosage!",
    toastAppliedDosage: (name) => `Applied dosage to: ${name}`,

    // MedicalSummaryModal
    summaryTitle: "Smart Medical Record Summary (AI)",
    summarySubtitle: "Automated synthesis of past visits, diagnoses, and prescriptions",
    summaryPatientLabel: "Patient",
    summaryVisitCount: (n) => `${n} previous visits`,
    summaryTabAi: "AI Summary",
    summaryTabTimeline: "Detailed History",
    summaryRegenerate: "Regenerate",
    summaryCopy: "Copy",
    summaryCopied: "Copied",
    summaryLoadingAi: "AI is analyzing medical records and generating summary...",
    summaryLoadingHistory: "Loading medical history...",
    summaryNoHistory: "This patient has no prior medical history recorded in the system.",
    summaryAiUnavailable: "AI summary service is currently unavailable. You can inspect full past records in the Detailed History tab.",
    summaryCopySuccess: "Summary copied to clipboard!",
    summaryCopyFail: "Failed to copy text.",
    summaryDoctor: "Doctor",
    summaryDiagnosis: "Diagnosis",
    summaryClinical: "Clinical Exam",
    summaryTreatment: "Treatment Plan",
    summaryAdvice: "Advice",
    summaryAllergy: "Allergies",
    summaryMeds: "Prescribed Medications",
    summaryNoMeds: "No medications prescribed",
    summaryClose: "Close",
  },
};

export const getManagePatientCopy = (language) =>
  language === LANGUAGE.EN ? MANAGE_PATIENT_COPY.en : MANAGE_PATIENT_COPY.vi;
