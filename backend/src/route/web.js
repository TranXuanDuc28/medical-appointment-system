// import
import express from "express";
import homeController from "../controllers/homeController";
import userController from "../controllers/userController";
import doctorController from "../controllers/doctorControllers";
import patientController from "../controllers/patientController";
import specialtyController from "../controllers/specialtyController";
import hospitalController from "../controllers/hospitalController";
import medicineController from "../controllers/medicineController";
import catalogController from "../controllers/catalogController";
import chatController from "../controllers/chatController";
import packageController from "../controllers/packageController";
import facilityController from "../controllers/facilityController";
import handbookController from "../controllers/handbookController";
import questionController from "../controllers/questionController";
import { cacheMiddleware, invalidateCache } from "../utils/redis";
import rbacController from "../controllers/rbacController";
import settingsController from "../controllers/settingsController";
import notifyChannel from "../controllers/notifyChannelController";
import queueController from "../controllers/queueController";
import feedbackController from "../controllers/feedbackController";
import aiController from "../controllers/aiController";
import chatbotController from "../controllers/chatbotController";
import notificationController from "../controllers/notificationController";
import { selfOrPermission, doctorSelf } from "../middleware/ownership";
import { medicalRecordPolicy, appointmentReadPolicy } from "../middleware/policies";
import { P } from "../config/permissions";
import { authLimiter, bookingLimiter, aiLimiter } from "../middleware/rateLimit";
const multer = require("multer");
const path = require("path");
const slugify = require("slugify");

// Cấu hình lưu file upload
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, path.join(__dirname, "../public/uploads"));
  },
  filename: function (req, file, cb) {
    const uniqueSuffix = Date.now() + "-" + Math.round(Math.random() * 1e9);
    // Tiền tố u<id>-: ghi nhận người tải lên để họ luôn xem lại được file của mình (xem middleware/uploadAccess.js)
    const owner = req.user && req.user.id ? `u${req.user.id}-` : "";
    // Loại bỏ ký tự đặc biệt khỏi tên file khi lưu
    const safeName = slugify(file.originalname, {
      lower: false,
      strict: true,
      locale: "vi",
    });
    cb(null, owner + uniqueSuffix + "-" + safeName);
  },
});
const ALLOWED_UPLOAD_TYPES = [
  "image/jpeg",
  "image/png",
  "image/gif",
  "image/webp",
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "video/mp4",
];
const upload = multer({
  storage: storage,
  limits: { fileSize: 20 * 1024 * 1024, files: 1 }, // tối đa 20MB / 1 file
  fileFilter: (req, file, cb) => {
    if (ALLOWED_UPLOAD_TYPES.includes(file.mimetype)) return cb(null, true);
    cb(new Error("Định dạng file không được hỗ trợ"));
  },
});

// khoi tao router
let router = express.Router();

// tao ham initWebRoutes
let initWebRoutes = (app) => {
  // CRUD demo (EJS) - tạo/xoá user không cần đăng nhập => chỉ bật khi chạy development
  router.get("/", homeController.getHomePage);
  router.get("/about", homeController.getAboutPage);
  if (process.env.NODE_ENV === "development") {
    router.get("/crud", homeController.getCRUD);
    router.post("/post_crud", homeController.postCRUD);
    router.get("/get_crud", homeController.displayGetCRUD);
    router.get("/edit_crud", homeController.getEditCRUD);
    router.post("/put_crud", homeController.putCRUD);
    router.get("/delete_crud", homeController.getdeleteCRUD);
  }
  // API routes (quyền truy cập được áp dụng tập trung bởi middleware accessControl
  // dựa trên config/accessRules.js; ở đây chỉ thêm kiểm tra sở hữu dữ liệu)
  // AI: gợi ý chuyên khoa (công khai, có giới hạn tần suất) + giám sát/đối sánh (ai-metrics:read)
  router.post("/api/ai/triage", aiLimiter, aiController.triage);
  router.get("/api/ai/status", aiController.status);
  router.get("/api/ai/metrics", aiController.metrics);
  // Smart AI Token Pool (Admin) & Life Care AI Copilot
  router.get("/api/admin/ai-keys", chatbotController.listAiKeys);
  router.post("/api/admin/ai-keys", chatbotController.createAiKey);
  router.post("/api/admin/ai-keys/bulk", chatbotController.bulkCreateAiKeys);
  router.put("/api/admin/ai-keys/:id", chatbotController.updateAiKey);
  router.delete("/api/admin/ai-keys/:id", chatbotController.deleteAiKey);
  router.post("/api/admin/ai-keys/:id/test", chatbotController.testAiKey);
  router.post("/api/admin/ai-keys/:id/reset", chatbotController.resetAiKey);
  router.get("/api/admin/chatbot/feedback-stats", chatbotController.feedbackStats);
  router.post("/api/chatbot/message", aiLimiter, chatbotController.chatMessage);
  router.post("/api/chatbot/analyze-image", aiLimiter, chatbotController.analyzeImage);
  router.post("/api/chatbot/soap-summary", aiLimiter, chatbotController.soapSummary);
  router.post("/api/chatbot/quick-book", bookingLimiter, chatbotController.quickBook);
  router.get("/api/chatbot/booking-status", chatbotController.bookingStatus);
  router.post("/api/chatbot/feedback", chatbotController.submitFeedback);
  // Thông báo của chính người dùng (nhắc hẹn, sắp đến lượt...)
  router.get("/api/notifications", notificationController.list);
  // Kênh đẩy ra ngoài ứng dụng (Firebase, Zalo)
  router.get("/api/notifications/channels", notifyChannel.myChannels);
  router.put("/api/notifications/preferences", notifyChannel.savePrefs);
  router.post("/api/notifications/device", notifyChannel.addDevice);
  router.post("/api/notifications/device/remove", notifyChannel.removeDevice);
  router.get("/api/admin/notify-channels", notifyChannel.get);
  router.put("/api/admin/notify-channels", notifyChannel.update);
  router.post("/api/admin/notify-channels/zalo/qr", notifyChannel.zaloQr);
  router.get("/api/admin/notify-channels/zalo/status", notifyChannel.zaloStatus);
  router.post("/api/admin/notify-channels/zalo/logout", notifyChannel.zaloLogout);
  router.post("/api/admin/notify-channels/zalo/connect-code", notifyChannel.zaloCode);
  router.post("/api/admin/notify-channels/test", notifyChannel.test);
  router.get("/api/admin/notify-channels/deliveries", notifyChannel.deliveries);
  router.post("/api/all-platform/zalo/auth/import-session", bookingLimiter, notifyChannel.importSession);
  router.get("/api/notifications/unread-count", notificationController.unreadCount);
  router.post("/api/notifications/read-all", notificationController.markAllRead);
  router.post("/api/notifications/:id/read", notificationController.markRead);
  // Hàng đợi khám bệnh (quyền kiểm bởi accessControl theo accessRules + kiểm tra chủ vé/bác sĩ trong queueService)
  router.post("/api/queue/check-in", queueController.checkIn);
  router.get("/api/queue/today-bookings", queueController.todayBookings);
  router.post("/api/queue/bookings/:id/no-show", queueController.bookingNoShow);
  router.get("/api/queue/today-tickets", queueController.todayTickets);
  router.get("/api/queue/long-waits", queueController.longWaits);
  router.get("/api/queue/event-log", queueController.eventLog);
  router.post("/api/queue/walk-in", queueController.walkIn);
  router.get("/api/queue/walk-in/suggest", queueController.suggestWalkIn);
  router.get("/api/queue/heatmap", queueController.heatmap);
  router.get("/api/queue/triage", queueController.triageList);
  router.get("/api/queue/patients/search", queueController.searchPatients);
  router.get("/api/queue/patients/:id/identity", queueController.patientIdentity);
  router.put("/api/queue/patients/:id/identity", queueController.updatePatientIdentity);
  router.get("/api/patient/identity", queueController.myIdentity);
  router.put("/api/patient/identity", queueController.updateMyIdentity);
  router.get("/api/queue/billing/walk-in", queueController.walkInBills);
  router.get("/api/billing/invoices", queueController.invoices);
  router.post("/api/billing/invoices/:id/pay", queueController.payInvoice);
  router.get("/api/queue/stats", queueController.stats);
  router.get("/api/queue/eta-accuracy", queueController.etaAccuracyReport);
  router.post("/api/feedback", feedbackController.submit);
  router.get("/api/feedback/pending", feedbackController.pending);
  router.get("/api/feedback/summary", feedbackController.summary);
  router.post("/api/queue/doctor/call-next", queueController.callNext);
  router.get("/api/queue/doctor/board", queueController.doctorBoard);
  router.post("/api/queue/tickets/:id/call", queueController.call);
  router.post("/api/queue/tickets/:id/start", queueController.start);
  router.post("/api/queue/tickets/:id/finish", queueController.finish);
  router.post("/api/queue/tickets/:id/no-show", queueController.noShow);
  router.post("/api/queue/tickets/:id/transfer", queueController.transfer);
  router.post("/api/queue/tickets/:id/postpone", queueController.postpone);
  router.post("/api/queue/tickets/:id/emergency", queueController.emergency);
  router.post("/api/queue/tickets/:id/bill", queueController.billWalkIn);
  router.post("/api/queue/tickets/:id/cancel", queueController.cancel);
  router.get("/api/queue/my-tickets", queueController.myTickets);
  router.get("/api/queue/checkin-rules", queueController.checkInRules);
  router.get("/api/queue/checkin-qr", queueController.checkInQr);
  router.post("/api/queue/site-pass", queueController.sitePass);
  router.get("/api/queue/rooms/:roomId/display", queueController.roomDisplay);
  router.get("/api/queue/tts", queueController.tts);
  router.get("/api/queue/rooms", queueController.listRooms);
  router.post("/api/queue/rooms", queueController.createRoom);
  router.put("/api/queue/rooms/:id", queueController.updateRoom);
  router.put("/api/queue/assign-room", queueController.assignRoom);
  // RBAC & audit (quyền kiểm bởi accessControl theo accessRules)
  router.get("/api/settings", settingsController.list);
  router.put("/api/settings", settingsController.update);
  router.get("/api/rbac/me", rbacController.me);
  router.get("/api/rbac/roles", rbacController.listRoles);
  router.post("/api/rbac/roles", rbacController.createRole);
  router.get("/api/rbac/permissions", rbacController.listPermissions);
  router.put("/api/rbac/roles/:code/permissions", rbacController.setRolePermissions);
  router.delete("/api/rbac/roles/:code", rbacController.deleteRole);
  router.put("/api/rbac/users/:id/role", rbacController.assignRole);
  router.put("/api/rbac/users/:id/active", rbacController.setActive);
  router.get("/api/rbac/audit-logs", rbacController.auditLogs);
  router.post("/api/register", authLimiter, userController.handleRegister);
  router.post("/api/claim-account", authLimiter, userController.handleClaimAccount);
  router.post("/api/login", authLimiter, userController.handleLogin);
  router.post("/api/login-google", authLimiter, userController.handleLoginGoogle);
  router.post("/api/login-facebook", authLimiter, userController.handleLoginFacebook);
  router.post("/api/logout", userController.handleLogout);
  router.post("/api/refresh-token", authLimiter, userController.handleRefreshToken);
  router.post(
    "/api/save-fcm-token",
    selfOrPermission((req) => req.body && req.body.userId, P.USER_UPDATE),
    userController.saveFCMToken
  );
  router.get(
    "/api/get_all_users",
    selfOrPermission((req) => req.query.id, P.USER_READ_ANY),
    userController.handleGetAllUsers
  );
  router.post("/api/create_new_users", rbacController.guardRoleChange, userController.handleCreateNewUsers);
  router.delete("/api/delete_users", userController.handleDeleteUsers);
  router.put("/api/edit_users", rbacController.guardRoleChange, userController.handleEditUsers);
  router.get("/api/allcode", userController.getAllCode);
  router.get("/api/top-doctor-home", cacheMiddleware(300), doctorController.getTopDoctorHome);
  router.get("/api/get_all_doctor", cacheMiddleware(300), doctorController.getAllDoctor);
  router.post("/api/save_detail_doctor", doctorSelf((req) => req.body && req.body.doctorId), (req, res, next) => {
    invalidateCache(["/api/top-doctor-home", "/api/get_all_doctor", "/api/get_detail_doctor_by_id", "/api/get-extra-doctor-by-id", "/api/get-profile-doctor-by-id"]);
    next();
  }, doctorController.postInforDoctor);
  router.get(
    "/api/get_detail_doctor_by_id",
    cacheMiddleware(300),
    doctorController.getDetailDoctorById
  );
  router.post(
    "/api/bulk_create_schedule",
    doctorSelf((req) => req.body && req.body.doctorId),
    (req, res, next) => {
      invalidateCache(["/api/get_schedule_doctor_by_date"]);
      next();
    },
    doctorController.getBulkCreateSchedule
  );
  router.get(
    "/api/get_schedule_doctor_by_date",
    cacheMiddleware(60),
    doctorController.getScheduleDoctorByDate
  );
  router.get(
    "/api/get-extra-doctor-by-id",
    cacheMiddleware(300),
    doctorController.getExtraDoctorInforById
  );
  router.get(
    "/api/get-profile-doctor-by-id",
    cacheMiddleware(300),
    doctorController.getProfileDoctorById
  );
  router.post(
    "/api/patient-book-appointment",
    bookingLimiter,
    patientController.postBookAppointment
  );
  router.post(
    "/api/verify-book-appointment",
    bookingLimiter,
    patientController.postVerifyBookAppointment
  );
  router.post("/api/cancel-appointment", patientController.postCancelAppointment);
  router.post("/api/reschedule-appointment", patientController.postRescheduleAppointment);
  // HandBook routes
  router.post("/api/create-new-handbook", (req, res, next) => {
    invalidateCache(["/api/get-handbook", "/api/get-detail-handbook-by-id", "/api/get-related-handbooks"]);
    next();
  }, handbookController.createHandBook);
  router.get("/api/get-handbook", cacheMiddleware(600), handbookController.getAllHandBook);
  router.get(
    "/api/get-detail-handbook-by-id",
    cacheMiddleware(600),
    handbookController.getDetailHandBookById
  );
  router.get(
    "/api/get-related-handbooks",
    cacheMiddleware(600),
    handbookController.getRelatedHandBooks
  );
  // Specialty routes
  router.post("/api/create-new-specialty", (req, res, next) => {
    invalidateCache(["/api/get-specialty", "/api/get-detail-specialty-by-id", "/api/hospital/portal"]);
    next();
  }, specialtyController.createSpecialty);
  router.get("/api/get-specialty", cacheMiddleware(600), specialtyController.getAllSpecialty);
  router.get(
    "/api/get-detail-specialty-by-id",
    cacheMiddleware(600),
    specialtyController.getDetailSpecialtyById
  );
  // Bệnh viện (một cơ sở duy nhất; v3 pha 6b thay cho danh sách phòng khám)
  router.get("/api/hospital", cacheMiddleware(600), hospitalController.getHospital);
  router.get("/api/hospital/portal", cacheMiddleware(300), hospitalController.getHospitalPortal);
  router.put("/api/hospital", (req, res, next) => {
    invalidateCache(["/api/hospital", "/api/hospital/portal"]);
    next();
  }, hospitalController.saveHospital);
  // Patient routes
  router.get(
    "/api/get-list-patient-for-doctor",
    doctorController.getListPatientForDoctor
  );
  router.get("/api/visit-record", doctorSelf((req) => req.query && req.query.doctorId), doctorController.getVisitRecord);
  router.post(
    "/api/send-remedy",
    doctorSelf((req) => req.body && req.body.doctorId),
    doctorController.sendRemedy
  );
  router.post(
    "/api/update-medical-appointment-status",
    doctorSelf((req) => req.body && req.body.doctorId),
    doctorController.postMedicalAppointmentStatus
  );
  // Add the Casso payment transaction API endpoint
  router.get("/api/check-paid", doctorController.getListGDPR);
  // Medicine routes
  router.get("/api/get-medicines", medicineController.getAllMedicine);
  router.get("/api/icd10", catalogController.activeCodes);
  router.get("/api/admin/medicines", catalogController.listMedicines);
  router.post("/api/admin/medicines", catalogController.createMedicine);
  router.put("/api/admin/medicines/:id", catalogController.updateMedicine);
  router.get("/api/admin/icd10", catalogController.listCodes);
  router.post("/api/admin/icd10", catalogController.createCode);
  router.put("/api/admin/icd10/:code", catalogController.updateCode);

  // PayOS & Casso webhook: cập nhật trạng thái booking khi nhận được giao dịch thanh toán
  router.post("/api/payos/webhook", doctorController.handlePayOSWebhook);
  router.post("/api/payos/create-payment-link", doctorController.createPayOSPaymentLink);
  router.post("/api/casso/webhook", doctorController.postConfirmPayment);
  router.post("/api/send-payment", doctorController.sendPayment);
  // router.post("/api/save-msg", chatController.saveMsg);
  router.get("/api/chat/contacts", chatController.getContacts);
  router.get("/api/chat/unread", chatController.getUnread);
  router.post("/api/chat/read/:peerId", chatController.markRead);
  router.get("/api/get-msg/:receiverId", chatController.getMsg);
  router.post("/api/del-msg/:id", chatController.delMsg);

  // API upload file (đã đăng nhập; lỗi multer -> 400 thay vì 500 có stack trace)
  const uploadSingle = (req, res, next) =>
    upload.single("file")(req, res, (err) => {
      if (err) {
        return res.status(400).json({ errCode: 1, errMessage: err.message });
      }
      next();
    });
  router.post("/api/upload-file", uploadSingle, (req, res) => {
    if (!req.file) {
      return res
        .status(400)
        .json({ errCode: 1, errMessage: "No file uploaded" });
    }
    const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${
      req.file.filename
    }`;
    // Chuyển encoding tên file về UTF-8
    const originalName = Buffer.from(req.file.originalname, "latin1").toString(
      "utf8"
    );
    res.status(200).json({
      errCode: 0,
      file_url: fileUrl,
      file_type: req.file.mimetype,
      file_name: originalName, // dùng tên đã chuyển encoding
    });
  });

  router.post("/api/login-patient-chat", authLimiter, userController.handlePatientChatLogin);

  // Package routes
  router.get("/api/packages/all", cacheMiddleware(300), packageController.getAllPackages);
  router.get("/api/packages/featured", cacheMiddleware(300), packageController.getFeaturedPackages);
  router.get(
    "/api/packages/filter-options",
    cacheMiddleware(600),
    packageController.getFilterOptions
  );
  router.get("/api/packages/search", cacheMiddleware(60), packageController.searchPackages);
  router.get("/api/packages/booking-slots", packageController.getPackageBookingSlots);
  router.get("/api/packages/:id", cacheMiddleware(300), packageController.getPackageById);
  router.post("/api/packages/create", (req, res, next) => {
    invalidateCache(["/api/packages/all", "/api/packages/featured", "/api/packages/filter-options", "/api/hospital/portal"]);
    next();
  }, packageController.createPackage);
  router.put("/api/packages/update/:id", (req, res, next) => {
    invalidateCache(["/api/packages/all", "/api/packages/featured", `/api/packages/${req.params.id}`, "/api/hospital/portal"]);
    next();
  }, packageController.updatePackage);
  router.delete("/api/packages/delete/:id", (req, res, next) => {
    invalidateCache(["/api/packages/all", "/api/packages/featured", `/api/packages/${req.params.id}`, "/api/hospital/portal"]);
    next();
  }, packageController.deletePackage);

  // Facility routes
  router.get("/api/facilities/all", cacheMiddleware(300), facilityController.getAllFacilities);
  router.get(
    "/api/facilities/featured",
    cacheMiddleware(300),
    facilityController.getFeaturedFacilities
  );
  router.get(
    "/api/facilities/filter-options",
    cacheMiddleware(600),
    facilityController.getFilterOptions
  );
  router.get("/api/facilities/search", cacheMiddleware(60), facilityController.searchFacilities);
  router.get("/api/facilities/:id", cacheMiddleware(300), facilityController.getFacilityById);
  router.post("/api/facilities/create", (req, res, next) => {
    invalidateCache(["/api/facilities/all", "/api/facilities/featured", "/api/facilities/filter-options"]);
    next();
  }, facilityController.createFacility);
  router.put("/api/facilities/update/:id", (req, res, next) => {
    invalidateCache(["/api/facilities/all", "/api/facilities/featured", `/api/facilities/${req.params.id}`]);
    next();
  }, facilityController.updateFacility);
  router.delete(
    "/api/facilities/delete/:id",
    (req, res, next) => {
      invalidateCache(["/api/facilities/all", "/api/facilities/featured", `/api/facilities/${req.params.id}`]);
      next();
    },
    facilityController.deleteFacility
  );
  // Appointment history routes
  router.get(
    "/api/get-patient-appointments",
    appointmentReadPolicy((req) => req.query.patientId),
    patientController.getPatientAppointments
  );
  router.get(
    "/api/get-patient-history",
    medicalRecordPolicy((req) => req.query.patientId),
    patientController.getPatientHistory
  );

  // Health assessment routes
  router.get("/api/get_all_questions", questionController.getAllQuestions);
  router.post("/api/submit-assessment", questionController.submitAssessment);
  router.get(
    "/api/assessment-detail-by-id/:id",
    questionController.getAssessmentDetailById
  );
  router.get(
    "/api/assessment-history-by-userid/:userId",
    medicalRecordPolicy((req) => req.params.userId),
    questionController.getAssessmentHistoryByUserId
  );
  router.post("/api/create-new-question", questionController.createNewQuestion);
  router.put("/api/edit-question", questionController.editQuestion);
  router.get("/api/questions/:id", questionController.getQuestionById);

  // Thêm các route mới cho category_question và quản lý câu hỏi theo category
  router.get(
    "/api/category-questions",
    questionController.getAllCategoryQuestions
  );
  router.post(
    "/api/category-questions",
    questionController.createNewCategoryQuestion
  );
  router.get(
    "/api/category-questions/:categoryId/questions",
    questionController.getQuestionsByCategory
  );
  router.delete("/api/questions/:id", questionController.deleteQuestion);

  return app.use("/", router);
};

//exports vao module
module.exports = initWebRoutes;
