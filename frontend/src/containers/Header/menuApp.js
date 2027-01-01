export const adminMenu = [
  {
    // Hệ thống: tài khoản, phân quyền, cấu hình vận hành
    name: "menu.admin.group-system",
    menus: [
      {
        name: "menu.admin.crud-redux",
        link: "/system/user-redux",
      },
      {
        name: "menu.admin.rbac",
        link: "/system/rbac",
      },
      {
        name: "menu.admin.settings",
        link: "/system/settings",
      },
      {
        name: "menu.admin.ai-tokens",
        link: "/system/ai-tokens",
      },
    ],
  },
  {
    // Chuyên môn: bác sĩ, chuyên khoa, lịch khám
    name: "menu.admin.group-clinical",
    menus: [
      {
        name: "menu.admin.manage-doctor",
        link: "/system/manage-doctor",
      },
      {
        name: "menu.admin.manage-specialty",
        link: "/system/manage-specialty",
      },
      {
        name: "menu.admin.manage-catalog",
        link: "/system/manage-catalog",
      },
      {
        name: "menu.doctor.manage-schedule",
        link: "/doctor/manage-schedule",
      },
    ],
  },
  {
    // Vận hành: thông tin bệnh viện, điều phối hàng đợi, tin nhắn
    name: "menu.admin.group-operations",
    menus: [
      {
        name: "menu.admin.manage-hospital",
        link: "/system/manage-hospital",
      },
      {
        name: "menu.admin.manage-notifications",
        link: "/system/notifications",
      },
      {
        name: "menu.coordinator.heatmap",
        link: "/coordinator",
      },
      {
        name: "menu.doctor.chat-patient",
        link: "/doctor/chat",
      },
    ],
  },
  {
    // Nội dung: cẩm nang sống khỏe, bộ câu hỏi trắc nghiệm
    name: "menu.admin.group-content",
    menus: [
      {
        name: "menu.admin.manage-handbook",
        link: "/system/manage-handbook",
      },
      {
        name: "menu.admin.manage-question",
        link: "/system/manage-question",
      },
    ],
  },
];
export const doctorMenu = [
  {
    name: "menu.doctor.doctor-menu",
    menus: [
      {
        name: "menu.doctor.queue",
        link: "/doctor/queue",
      },
      {
        name: "menu.doctor.manage-patient",
        link: "/doctor/manage-patient",
      },
      {
        name: "menu.doctor.manage-schedule",
        link: "/doctor/manage-schedule",
      },
      {
        name: "menu.doctor.chat-patient",
        link: "/doctor/chat",
      },
    ],
  },
];
export const coordinatorMenu = [
  {
    name: "menu.coordinator.menu",
    menus: [
      {
        name: "menu.coordinator.heatmap",
        link: "/coordinator",
      },
    ],
  },
];
export const receptionMenu = [
  {
    name: "menu.reception.menu",
    menus: [
      {
        name: "menu.reception.desk",
        link: "/reception",
      },
    ],
  },
];
/** Điều dưỡng: phân loại khẩn cấp + hỗ trợ check-in lịch hẹn. */
export const nurseMenu = [
  {
    name: "menu.nurse.menu",
    menus: [
      { name: "menu.nurse.triage", link: "/triage" },
      { name: "menu.nurse.checkin", link: "/reception" },
    ],
  },
];
export const cashierMenu = [
  {
    name: "menu.cashier.cashier-menu",
    menus: [
      {
        name: "menu.cashier.manage-payment",
        link: "/system/manage-payment",
      },
      {
        name: "menu.cashier.walk-in-billing",
        link: "/system/walk-in-billing",
      },
      {
        name: "menu.doctor.chat-patient",
        link: "/doctor/chat",
      },
    ],
  },
];
