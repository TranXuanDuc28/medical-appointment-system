export const adminMenu = [
  {
    //Quan li nguoi dung
    name: "menu.admin.manage-user",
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
        name: "menu.admin.manage-doctor",
        link: "/system/manage-doctor",
      },
      {
        name: "menu.admin.manage-specialty",
        link: "/system/manage-specialty",
      },
      {
        //quản lý kế hoạch khám bệnh của bác sĩ
        name: "menu.doctor.manage-schedule",
        link: "/doctor/manage-schedule",
      },
      {
        name: "menu.doctor.chat-patient",
        link: "/doctor/chat",
      },
    ],
  },
  {
    //quản lý phòng khám
    name: "menu.admin.hospital",
    menus: [
      {
        name: "menu.admin.manage-hospital",
        link: "/system/manage-hospital",
      },
      {
        name: "menu.coordinator.heatmap",
        link: "/coordinator",
      },
    ],
  },
  {
    //quản lý chuyên khoa
    name: "menu.admin.specialty",
    menus: [
      {
        name: "menu.admin.manage-specialty",
        link: "/system/manage-specialty",
      },
    ],
  },
  {
    //quản lý cẩm nang
    name: "menu.admin.handbook",
    menus: [
      {
        name: "menu.admin.manage-handbook",
        link: "/system/manage-handbook",
      },
    ],
  },
  {
    //quản lý câu hỏi sức khỏe
    name: "menu.admin.manage-question",
    menus: [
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
/** Điều dưỡng: phân loại khẩn cấp + quầy tiếp đón (check-in). */
export const nurseMenu = [
  {
    name: "menu.nurse.menu",
    menus: [
      { name: "menu.nurse.triage", link: "/triage" },
      { name: "menu.reception.desk", link: "/reception" },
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
