const T = {
  vi: {
    heroTitle: "Phân loại & Sàng lọc khẩn cấp",
    heroSub: "Theo dõi toàn bộ bệnh nhân đang chờ theo phòng khám và ưu tiên xử lý ngay các ca có dấu hiệu nguy hiểm",
    needLogin: "Cần đăng nhập.",
    refresh: "Làm mới",
    checkinLink: "Quầy Check-in",
    updatedAt: (hm) => `Cập nhật ${hm} · tự động mỗi 10s`,
    auditBanner: "Chỉ nâng khẩn cấp khi bệnh nhân có dấu hiệu cần khám ngay. Mọi thao tác đều bắt buộc nhập lý do và được ghi vào nhật ký kiểm toán.",

    // KPIs
    kpiTotal: "Tổng đang chờ",
    kpiEmergency: "Ca khẩn cấp",
    kpiPriority: "Ca ưu tiên",
    kpiLongWait: "Chờ lâu (> 30p)",

    // Filters
    searchPh: "Tìm theo số phiếu, tên bệnh nhân, SĐT, bác sĩ hoặc triệu chứng…",
    allRooms: "Tất cả phòng",
    filterAll: "Tất cả",
    filterEmergency: "Khẩn cấp",
    filterPriority: "Ưu tiên",
    filterLongWait: "Chờ > 30p",

    // Empty
    emptyMatch: "Không có bệnh nhân khớp điều kiện lọc.",
    emptyWaiting: "Hiện không có bệnh nhân nào đang chờ.",

    // Room & table
    waitingBadge: (n) => `${n} đang chờ`,
    emergencyBadge: (n) => `${n} khẩn cấp`,
    floorPrefix: "Tầng",
    colNo: "Số",
    colPatient: "Bệnh nhân & Lâm sàng",
    colDoctorSource: "Bác sĩ / Nguồn",
    colWaited: "Đã chờ",
    colEstCall: "Dự kiến gọi",
    colAction: "Thao tác",
    ageYears: (n) => `${n} tuổi`,
    gender: { M: "Nam", F: "Nữ", O: "Khác" },
    source: { APPOINTMENT: "Đã đặt lịch", BOOKED: "Đã đặt lịch", ONLINE: "Đã đặt lịch", BOOKING: "Đã đặt lịch", WALK_IN: "Vãng lai" },
    priority: { NORMAL: "Thường", PRIORITY: "Ưu tiên", EMERGENCY: "Khẩn cấp" },
    reasonLabel: {
      ELDERLY: "Người cao tuổi (≥ 65 tuổi)",
      CHILD: "Trẻ nhỏ (≤ 6 tuổi)",
      PREGNANT: "Phụ nữ có thai",
      DISABLED: "Người khuyết tật",
      OTHER_PRIORITY: "Ưu tiên khác",
      CRITICAL: "Cấp cứu / nguy kịch",
    },
    notePrefix: "Ghi chú",
    emgNotePrefix: "Lý do khẩn cấp",
    alreadyEmergency: "Đã khẩn cấp",
    escalateBtn: "Nâng khẩn cấp",
    formatWait: (m) => {
      if (m === null || m === undefined) return "—";
      if (m < 60) return `${m} phút`;
      const h = Math.floor(m / 60);
      const rem = m % 60;
      return rem ? `${h}g ${rem}p` : `${h} giờ`;
    },
    estWaitShort: (m) => (m === null || m === undefined ? "—" : `~${Math.round(m)} phút`),

    // Modal
    modalTitle: (no) => `Nâng khẩn cấp ${no}`,
    modalDesc: "sẽ được đưa lên đầu hàng của phòng khám ngay lập tức. Lý do khẩn cấp là bắt buộc và được lưu vào nhật ký.",
    modalRoom: "Phòng",
    modalDoctor: "Bác sĩ",
    modalQuickLabel: "Chọn nhanh dấu hiệu cấp cứu:",
    modalReasonLabel: "Lý do khẩn cấp (bắt buộc)",
    modalPlaceholder: "Ví dụ: đau ngực cấp, khó thở, sốt cao co giật…",
    cancelBtn: "Huỷ",
    confirmBtn: "Xác nhận khẩn cấp",
    confirming: "Đang xử lý…",
    warnReason: "Cần nhập lý do khẩn cấp",
    escalatedOk: (no) => `Đã đưa ${no} lên đầu hàng`,
    presets: [
      "Đau ngực cấp",
      "Khó thở / tím tái",
      "Sốt cao co giật",
      "Chảy máu nhiều",
      "Choáng / tụt huyết áp",
      "Chấn thương nặng",
      "Dấu hiệu sản khoa cấp",
    ],
  },

  en: {
    heroTitle: "Emergency Triage & Screening",
    heroSub: "Monitor all waiting patients across clinic rooms and escalate urgent cases immediately",
    needLogin: "Please sign in.",
    refresh: "Refresh",
    checkinLink: "Check-in Desk",
    updatedAt: (hm) => `Updated ${hm} · auto every 10s`,
    auditBanner: "Only escalate when a patient shows urgent clinical signs. A reason is mandatory and recorded in the audit log.",

    kpiTotal: "Total Waiting",
    kpiEmergency: "Emergency",
    kpiPriority: "Priority",
    kpiLongWait: "Long Wait (> 30m)",

    searchPh: "Search ticket no, patient name, phone, doctor, or note…",
    allRooms: "All Rooms",
    filterAll: "All",
    filterEmergency: "Emergency",
    filterPriority: "Priority",
    filterLongWait: "Wait > 30m",

    emptyMatch: "No patients match the current filters.",
    emptyWaiting: "No patients are currently waiting.",

    waitingBadge: (n) => `${n} waiting`,
    emergencyBadge: (n) => `${n} emergency`,
    floorPrefix: "Floor",
    colNo: "No.",
    colPatient: "Patient & Clinical Info",
    colDoctorSource: "Doctor / Source",
    colWaited: "Waited",
    colEstCall: "Est. Call",
    colAction: "Action",
    ageYears: (n) => `${n} yrs`,
    gender: { M: "Male", F: "Female", O: "Other" },
    source: { APPOINTMENT: "Booked", BOOKED: "Booked", ONLINE: "Booked", BOOKING: "Booked", WALK_IN: "Walk-in" },
    priority: { NORMAL: "Normal", PRIORITY: "Priority", EMERGENCY: "Emergency" },
    reasonLabel: {
      ELDERLY: "Senior (65+ yrs)",
      CHILD: "Young child (≤ 6 yrs)",
      PREGNANT: "Pregnant",
      DISABLED: "Disabled",
      OTHER_PRIORITY: "Other priority",
      CRITICAL: "Critical / Emergency",
    },
    notePrefix: "Note",
    emgNotePrefix: "Emergency reason",
    alreadyEmergency: "Escalated",
    escalateBtn: "Escalate",
    formatWait: (m) => {
      if (m === null || m === undefined) return "—";
      if (m < 60) return `${m} min`;
      const h = Math.floor(m / 60);
      const rem = m % 60;
      return rem ? `${h}h ${rem}m` : `${h}h`;
    },
    estWaitShort: (m) => (m === null || m === undefined ? "—" : `~${Math.round(m)} min`),

    modalTitle: (no) => `Escalate ${no}`,
    modalDesc: "will be moved immediately to the front of the room queue. A clinical reason is required and audited.",
    modalRoom: "Room",
    modalDoctor: "Doctor",
    modalQuickLabel: "Quick emergency presets:",
    modalReasonLabel: "Emergency reason (required)",
    modalPlaceholder: "E.g. acute chest pain, dyspnea, high fever with seizure…",
    cancelBtn: "Cancel",
    confirmBtn: "Confirm Emergency",
    confirming: "Processing…",
    warnReason: "Please enter an emergency reason",
    escalatedOk: (no) => `Moved ${no} to the top of the queue`,
    presets: [
      "Acute chest pain",
      "Dyspnea / cyanosis",
      "High fever / seizure",
      "Severe bleeding",
      "Dizziness / hypotension",
      "Major trauma",
      "Obstetric emergency",
    ],
  },
};

export const getTriageText = (lang) => (lang === "en" ? T.en : T.vi);
export default T;
