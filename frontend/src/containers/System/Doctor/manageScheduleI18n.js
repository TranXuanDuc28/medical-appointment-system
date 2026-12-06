import { LANGUAGE } from "../../../utils";

export const MANAGE_SCHEDULE_COPY = {
  vi: {
    badgeDoctor: "Bác sĩ tự chủ động cài đặt lịch tiếp nhận",
    badgeAdmin: "Quản trị cài đặt lịch tiếp nhận cho bác sĩ",
    titleDoctor: "Cài đặt lịch tiếp nhận khám bệnh của tôi",
    titleAdmin: "Quản lý kế hoạch khám bệnh của bác sĩ",
    subtitle: "Chủ động phân bổ thời gian mở ca khám để bệnh nhân đặt lịch trực tiếp theo thời gian thực trên Life Care.",
    btnCopyLastWeek: "Sao chép từ tuần trước",
    btnRepeat4Weeks: "Lặp lại 4 tuần tới",
    btnGoQueue: "Hàng đợi khám",

    statusReady: "Đang sẵn sàng mở ca",
    defaultRolePrefix: "Bác sĩ",
    defaultDoctorLabel: "Bác sĩ phụ trách",
    defaultClinic: "Bệnh viện Đa khoa Life Care",
    defaultSpecialty: "Đa khoa",
    roomPrefix: "Phòng",
    floorPrefix: "Tầng",
    selectDoctorPh: "Chọn bác sĩ quản lý ca...",

    dateLabel: "Chọn ngày khám tiếp nhận",
    todayHint: "Hôm nay",
    quickToday: "Hôm nay",
    quickTomorrow: "Ngày mai",
    quickWeek: "Áp dụng cả tuần này",
    weekModeBanner: (count) =>
      `Chế độ cả tuần: Khi bấm lưu, khung giờ đã chọn sẽ áp dụng cho ${count} ngày làm việc còn lại trong tuần này (T2–T6).`,
    weekModeCancel: "Chỉ lưu 1 ngày",

    paramDurationTitle: "Thời lượng dự kiến / lượt",
    paramDurationSub: "Chuẩn thời gian khám trung bình",
    paramDurationVal: (min) => `${min} phút / lượt`,
    paramCapTitle: "Giới hạn tiếp nhận / ca",
    paramCapSub: "Tự động khóa khung giờ khi đủ số lượng",
    paramCapUnit: "BN / khung",

    slotsTitle: "Khung giờ nhận khám của Bác sĩ",
    slotsDesc: "Nhấp để bật/tắt nhận ca khám. Ca đã có bệnh nhân đặt được bảo vệ không thể tắt nhầm.",
    legendOpen: "Đang mở nhận khám",
    legendOff: "Đang tắt (Khóa ca)",
    legendBooked: "Đã có người đặt (Bảo vệ)",

    morningTitle: "CA SÁNG (08:00 - 12:00)",
    afternoonTitle: "CA CHIỀU (13:00 - 17:00)",
    toggleAllMorning: "Bật/Tắt tất cả ca sáng",
    toggleAllAfternoon: "Bật/Tắt tất cả ca chiều",

    slotOpen: "Mở tiếp nhận",
    slotOff: "Đang tắt",
    slotBookedCount: (cur, max) => `Đã đặt ${cur}/${max} BN`,
    slotMaxOnly: (max) => `Tối đa ${max} BN`,
    slotClickToOpen: "Nhấp để mở ca",
    slotProtectedHint: "Không thể tắt ca đã có lịch hẹn",

    summarySelected: "Đã chọn",
    summarySlots: "khung giờ",
    summaryCapacity: "Sức chứa tối đa",
    summaryPatients: "bệnh nhân",
    summaryBookedToday: "Đã có lịch hẹn",
    btnRevert: "Khôi phục đã lưu",
    btnSaveDay: (n) => (n > 0 ? `Lưu lịch (${n} ca)` : "Đóng tất cả ca trống"),
    btnSaveWeek: (n, days) => `Áp dụng ${n} ca cho ${days} ngày tuần này`,
    btnSaving: "Đang lưu...",

    previewTitle: "Xem trước hiển thị (App Bệnh nhân)",
    previewBadge: "Live Preview",
    previewDesc: "Giao diện người bệnh thấy khi đặt khám với bác sĩ trên Life Care:",
    previewFee: "Giá khám",
    previewSlotsTitle: (d) => `Khung giờ còn trống ngày ${d}:`,
    previewEmpty: "Chưa mở ca khám nào trong ngày này. Hãy bật ca ở bên trái.",
    previewFooter: "Đặt lịch miễn phí • Xác nhận tức thì",

    weeklyTitle: "Tóm tắt tuần làm việc thực tế",
    weeklyRefresh: "Làm mới tuần",
    weeklyLoading: "Đang tải lịch tuần...",
    weeklyTodayTag: "(Hôm nay)",
    weeklySelectedTag: "Đang xem",
    weeklyOff: "Chưa mở ca",
    weeklyStatus: (slots, booked, cap) =>
      booked > 0 ? `${slots} ca · ${booked}/${cap} BN` : `${slots} ca (tối đa ${cap} BN)`,
    weeklyTip: "Bấm vào từng ngày trong tuần để xem hoặc chỉnh sửa nhanh khung giờ tiếp nhận.",

    // Toasts & confirms
    toastSelectDoctor: "Vui lòng chọn bác sĩ!",
    toastSelectDate: "Vui lòng chọn ngày tiếp nhận khám!",
    toastProtectedSlot: (label, count) =>
      `Khung giờ ${label} đã có ${count} bệnh nhân đặt, không thể tắt!`,
    toastSavedDay: (n) =>
      n > 0
        ? `Đã cập nhật lịch khám (${n} ca mở tiếp nhận)!`
        : "Đã đóng toàn bộ ca trống của ngày này.",
    toastSavedWeek: (slots, days) =>
      `Đã áp dụng ${slots} ca khám cho ${days} ngày làm việc trong tuần!`,
    toastSavedRepeat: (slots, weeks) =>
      `Đã lặp lại ${slots} ca khám cho ${weeks} tuần tiếp theo!`,
    toastLockedNotice: (n) =>
      `Có ${n} khung giờ đã có bệnh nhân đặt nên hệ thống giữ nguyên trạng thái mở.`,
    toastSaveFail: "Lưu lịch tiếp nhận thất bại!",
    toastSaveError: "Có lỗi xảy ra khi lưu lịch khám!",
    toastCopySuccess: (n) => `Đã sao chép ${n} khung giờ từ cùng ngày tuần trước (chưa lưu, hãy bấm Lưu lịch).`,
    toastCopyEmpty: "Không tìm thấy lịch khám của ngày này ở tuần trước.",
    toastCopyFail: "Sao chép lịch tuần trước thất bại!",
    toastReverted: "Đã khôi phục về lịch đang lưu trên hệ thống.",
    toastRepeatNeedSlot: "Hãy chọn ít nhất 1 khung giờ trước khi lặp lại cho 4 tuần tới.",
    confirmRepeat4Weeks: (n, dayName) =>
      `Áp dụng ${n} khung giờ đang chọn cho tất cả các ngày ${dayName} trong 4 tuần tiếp theo?`,
    daysShort: ["CN", "T2", "T3", "T4", "T5", "T6", "T7"],
  },
  en: {
    badgeDoctor: "Doctor self-managed availability",
    badgeAdmin: "Admin doctor schedule management",
    titleDoctor: "My Consultation Schedule Setup",
    titleAdmin: "Manage Doctor Consultation Schedule",
    subtitle: "Configure open appointment slots so patients can book in real time on Life Care.",
    btnCopyLastWeek: "Copy from last week",
    btnRepeat4Weeks: "Repeat for next 4 weeks",
    btnGoQueue: "Exam Queue",

    statusReady: "Ready to open slots",
    defaultRolePrefix: "Dr.",
    defaultDoctorLabel: "Attending Doctor",
    defaultClinic: "Life Care General Hospital",
    defaultSpecialty: "General Medicine",
    roomPrefix: "Room",
    floorPrefix: "Floor",
    selectDoctorPh: "Select doctor to manage...",

    dateLabel: "Select appointment date",
    todayHint: "Today",
    quickToday: "Today",
    quickTomorrow: "Tomorrow",
    quickWeek: "Apply to full week",
    weekModeBanner: (count) =>
      `Full-week mode: Saving will apply the selected slots to ${count} remaining workdays this week (Mon–Fri).`,
    weekModeCancel: "Single day only",

    paramDurationTitle: "Avg. consultation duration",
    paramDurationSub: "Standard appointment length",
    paramDurationVal: (min) => `${min} min / visit`,
    paramCapTitle: "Max patients / slot",
    paramCapSub: "Auto-locks slot once capacity is reached",
    paramCapUnit: "pts / slot",

    slotsTitle: "Doctor Availability Slots",
    slotsDesc: "Click to enable/disable slots. Slots with existing bookings are protected from accidental removal.",
    legendOpen: "Open for booking",
    legendOff: "Disabled (Closed)",
    legendBooked: "Has bookings (Protected)",

    morningTitle: "MORNING SHIFT (08:00 - 12:00)",
    afternoonTitle: "AFTERNOON SHIFT (13:00 - 17:00)",
    toggleAllMorning: "Toggle all morning",
    toggleAllAfternoon: "Toggle all afternoon",

    slotOpen: "Open",
    slotOff: "Closed",
    slotBookedCount: (cur, max) => `${cur}/${max} booked`,
    slotMaxOnly: (max) => `Max ${max} patients`,
    slotClickToOpen: "Click to open",
    slotProtectedHint: "Cannot close a slot with active bookings",

    summarySelected: "Selected",
    summarySlots: "slots",
    summaryCapacity: "Max capacity",
    summaryPatients: "patients",
    summaryBookedToday: "Booked",
    btnRevert: "Revert changes",
    btnSaveDay: (n) => (n > 0 ? `Save Schedule (${n} slots)` : "Close all empty slots"),
    btnSaveWeek: (n, days) => `Apply ${n} slots to ${days} days`,
    btnSaving: "Saving...",

    previewTitle: "Patient App Preview",
    previewBadge: "Live Preview",
    previewDesc: "How patients see your available slots when booking on Life Care:",
    previewFee: "Consultation fee",
    previewSlotsTitle: (d) => `Available slots on ${d}:`,
    previewEmpty: "No slots opened for this day yet. Enable slots on the left.",
    previewFooter: "Free booking • Instant confirmation",

    weeklyTitle: "Actual Weekly Schedule",
    weeklyRefresh: "Refresh week",
    weeklyLoading: "Loading weekly schedule...",
    weeklyTodayTag: "(Today)",
    weeklySelectedTag: "Viewing",
    weeklyOff: "No open slots",
    weeklyStatus: (slots, booked, cap) =>
      booked > 0 ? `${slots} slots · ${booked}/${cap} pts` : `${slots} slots (max ${cap})`,
    weeklyTip: "Click any day in the week to jump directly to its schedule.",

    toastSelectDoctor: "Please select a doctor!",
    toastSelectDate: "Please select a consultation date!",
    toastProtectedSlot: (label, count) =>
      `Slot ${label} already has ${count} booked patient(s) and cannot be disabled!`,
    toastSavedDay: (n) =>
      n > 0
        ? `Schedule updated (${n} open slots)!`
        : "Closed all empty slots for this date.",
    toastSavedWeek: (slots, days) =>
      `Applied ${slots} slots across ${days} workdays this week!`,
    toastSavedRepeat: (slots, weeks) =>
      `Repeated ${slots} slots for the next ${weeks} weeks!`,
    toastLockedNotice: (n) =>
      `${n} slot(s) with existing bookings were kept open automatically.`,
    toastSaveFail: "Failed to save schedule!",
    toastSaveError: "An error occurred while saving the schedule!",
    toastCopySuccess: (n) => `Copied ${n} slots from last week (click Save to apply).`,
    toastCopyEmpty: "No schedule found for the same day last week.",
    toastCopyFail: "Failed to copy last week's schedule!",
    toastReverted: "Reverted to the saved schedule.",
    toastRepeatNeedSlot: "Select at least 1 slot before repeating for the next 4 weeks.",
    confirmRepeat4Weeks: (n, dayName) =>
      `Apply the ${n} selected slot(s) to every ${dayName} for the next 4 weeks?`,
    daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
  },
};

export const getManageScheduleCopy = (language) =>
  language === LANGUAGE.EN ? MANAGE_SCHEDULE_COPY.en : MANAGE_SCHEDULE_COPY.vi;
