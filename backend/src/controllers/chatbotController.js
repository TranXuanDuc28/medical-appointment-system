"use strict";

const crypto = require("crypto");
const db = require("../models");
const { STATUS, TREATING } = require("../utils/appointmentStatus");
const logger = require("../utils/logger");
const aiKeyPool = require("../services/ai/aiKeyPoolService");
const copilot = require("../services/ai/lifecareCopilotService");
const patientServices = require("../services/patientServices");
const audit = require("../services/auditService");

// ---- Admin Smart API Token Pool Management ----

const listAiKeys = async (req, res) => {
  try {
    const data = await aiKeyPool.listKeys({ provider: req.query.provider });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Admin AiKeys list]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi từ server!" });
  }
};

const createAiKey = async (req, res) => {
  try {
    const { label, apiKey, provider, modelName, priority } = req.body || {};
    const item = await aiKeyPool.createKey({
      label,
      apiKey,
      provider,
      modelName,
      priority,
      createdBy: req.user && req.user.id,
    });
    await audit.log(req, {
      action: "AI_KEY_CREATE",
      resource: "ai_api_keys",
      resourceId: item.id,
      status: "SUCCESS",
      detail: { label: item.label, provider: item.provider, keyMasked: item.keyMasked },
    });
    return res.status(201).json({ errCode: 0, errMessage: "OK", data: item });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

const bulkCreateAiKeys = async (req, res) => {
  try {
    const { keys, provider, modelName } = req.body || {};
    const items = await aiKeyPool.bulkCreateKeys({
      keys,
      provider,
      modelName,
      createdBy: req.user && req.user.id,
    });
    await audit.log(req, {
      action: "AI_KEY_BULK_CREATE",
      resource: "ai_api_keys",
      status: "SUCCESS",
      detail: { count: items.length, provider: provider || "GEMINI" },
    });
    return res.status(201).json({ errCode: 0, errMessage: "OK", data: items });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

const updateAiKey = async (req, res) => {
  try {
    const item = await aiKeyPool.updateKey(req.params.id, req.body || {});
    await audit.log(req, {
      action: "AI_KEY_UPDATE",
      resource: "ai_api_keys",
      resourceId: item.id,
      status: "SUCCESS",
      detail: { label: item.label, status: item.status, priority: item.priority },
    });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data: item });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

const deleteAiKey = async (req, res) => {
  try {
    const result = await aiKeyPool.deleteKey(req.params.id);
    await audit.log(req, {
      action: "AI_KEY_DELETE",
      resource: "ai_api_keys",
      resourceId: req.params.id,
      status: "SUCCESS",
    });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data: result });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

const testAiKey = async (req, res) => {
  try {
    const result = await aiKeyPool.testKey(req.params.id);
    return res.status(200).json({ errCode: 0, errMessage: "OK", data: result });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

const resetAiKey = async (req, res) => {
  try {
    const item = await aiKeyPool.resetKey(req.params.id);
    return res.status(200).json({ errCode: 0, errMessage: "OK", data: item });
  } catch (e) {
    const status = e.statusCode || 500;
    return res.status(status).json({ errCode: status === 500 ? -1 : 1, errMessage: e.message });
  }
};

// ---- Life Care Smart Copilot Endpoints (Public / Optional Auth) ----

const chatMessage = async (req, res) => {
  try {
    const { message, history, lang } = req.body || {};
    if (typeof message !== "string" || !message.trim() || message.length > 2000) {
      return res.status(400).json({ errCode: 1, errMessage: "Tin nhắn phải dài 1–2000 ký tự" });
    }
    const userId = req.user && req.user.id ? Number(req.user.id) : null;
    const data = await copilot.chat({ message, history, userId, lang: lang || "vi" });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Chatbot chatMessage]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi xử lý trợ lý AI!" });
  }
};

const analyzeImage = async (req, res) => {
  try {
    const { imageBase64, mimeType, question } = req.body || {};
    if (!imageBase64 || String(imageBase64).length > 10 * 1024 * 1024) {
      return res.status(400).json({ errCode: 1, errMessage: "Ảnh không hợp lệ hoặc vượt quá 7MB" });
    }
    const data = await copilot.analyzeMedicalImage({ imageBase64, mimeType, question });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Chatbot analyzeImage]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi phân tích ảnh y khoa!" });
  }
};

const soapSummary = async (req, res) => {
  try {
    const { history } = req.body || {};
    const data = await copilot.generateSoapSummary({ history });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Chatbot soapSummary]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi tạo phiếu tóm tắt tiền khám!" });
  }
};

// Khoá chỉ để HỎI trạng thái đúng một lịch (khách chưa đăng nhập cũng dùng được), không xác nhận/huỷ được gì
const statusKeyOf = (bookingId) =>
  crypto.createHmac("sha256", String(process.env.JWT_SECRET)).update(`booking-status:${bookingId}`).digest("hex");

const bookingStatus = async (req, res) => {
  try {
    const bookingId = Number(req.query.bookingId);
    const given = Buffer.from(String(req.query.key || ""));
    const wanted = Buffer.from(statusKeyOf(bookingId));
    if (!bookingId || given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
      return res.status(403).json({ errCode: 403, errMessage: "Không có quyền xem lịch hẹn này!" });
    }
    const b = await db.Appointment.findOne({ where: { id: bookingId }, attributes: ["status", "holdExpiresAt"], raw: true });
    let state = "cancelled";
    if (b && TREATING.includes(b.status)) state = "confirmed";
    else if (b && b.status === STATUS.HELD && new Date(b.holdExpiresAt) > new Date()) state = "pending";
    return res.status(200).json({ errCode: 0, errMessage: "OK", state });
  } catch (e) {
    logger.error("[Chatbot bookingStatus]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Không kiểm tra được lịch hẹn!" });
  }
};

const quickBook = async (req, res) => {
  try {
    const payload = req.body || {};
    const result = await patientServices.postBookAppointmentServices({
      ...payload,
      language: payload.language || "vi",
    });
    return res.status(200).json(
      result.errCode === 0 ? { ...result, statusKey: statusKeyOf(result.bookingId) } : result
    );
  } catch (e) {
    logger.error("[Chatbot quickBook]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Không thể tạo lịch hẹn lúc này!" });
  }
};

const submitFeedback = async (req, res) => {
  try {
    const { sessionId, rating, userMessage, botMessage, comment, modelUsed } = req.body || {};
    const userId = req.user && req.user.id ? Number(req.user.id) : null;
    const data = await copilot.saveFeedback({
      sessionId,
      userId,
      rating,
      userMessage,
      botMessage,
      comment,
      modelUsed,
    });
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Chatbot submitFeedback]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi lưu đánh giá!" });
  }
};

const feedbackStats = async (req, res) => {
  try {
    const data = await copilot.getFeedbackStats();
    return res.status(200).json({ errCode: 0, errMessage: "OK", data });
  } catch (e) {
    logger.error("[Admin Chatbot feedbackStats]", e);
    return res.status(500).json({ errCode: -1, errMessage: "Lỗi tải thống kê chatbot!" });
  }
};

module.exports = {
  listAiKeys,
  createAiKey,
  bulkCreateAiKeys,
  updateAiKey,
  deleteAiKey,
  testAiKey,
  resetAiKey,
  chatMessage,
  analyzeImage,
  soapSummary,
  quickBook,
  bookingStatus,
  submitFeedback,
  feedbackStats,
};
