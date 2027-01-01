"use strict";
/** Nhật ký hàng đợi cho điều phối/quản trị: đọc lại queue_events của một ngày. Không trả tên bệnh nhân. */
const db = require("../../models");

const LIMIT = 500;

const fullName = (u) => (u ? `${u.firstName || ""} ${u.lastName || ""}`.trim() : "");

/** Một dòng nhật ký từ sự kiện đã kèm vé + người thao tác (hàm thuần). */
const toLogRow = (e, roomsById = {}) => {
  const p = e.payload || {};
  const room = roomsById[e.ticket.roomId];
  const row = {
    id: Number(e.id),
    at: e.createdAt,
    type: e.eventType,
    // vé đã chuyển phòng thì sự kiện cũ vẫn hiện số hiện tại, trừ chính sự kiện chuyển
    displayNo: p.toDisplayNo || e.ticket.displayNo,
    room: room ? room.code : null,
    actor: e.actor ? { name: fullName(e.actor), roleId: e.actor.roleId } : null,
    outOfOrder: !!p.outOfOrder,
  };
  if (p.reason && (e.eventType === "EMERGENCY" || e.eventType === "TRANSFER")) row.reason = String(p.reason);
  if (e.eventType === "TRANSFER") {
    row.fromDisplayNo = p.fromDisplayNo || null;
    row.patientConsent = !!p.patientConsent;
  }
  return row;
};

const getQueueLog = async ({ date }) => {
  const events = await db.QueueEvent.findAll({
    include: [
      { model: db.Visit, as: "ticket", required: true, where: { ticketDate: date }, attributes: ["id", "displayNo", "roomId"] },
      { model: db.User, as: "actor", required: false, attributes: ["id", "firstName", "lastName", "roleId"], paranoid: false },
    ],
    order: [["id", "DESC"]],
    limit: LIMIT,
    raw: false,
  });
  const rooms = await db.Room.findAll({ attributes: ["id", "code"], raw: true });
  const roomsById = Object.fromEntries(rooms.map((r) => [r.id, r]));
  return { date, limit: LIMIT, events: events.map((e) => toLogRow(e.get({ plain: true }), roomsById)) };
};

module.exports = { getQueueLog, toLogRow };
