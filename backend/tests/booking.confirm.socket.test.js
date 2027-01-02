"use strict";
/** BOOKING_CONFIRMED: mỗi socket chỉ nhận đúng 1 lần, kể cả người đặt đang ở phòng user:<id> của mình (không cần DB). */
require("@babel/register");
const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");

const stub = (rel, exports) => {
  const p = require.resolve(rel);
  require.cache[p] = { id: p, filename: p, loaded: true, exports };
};
stub("../src/models", { sequelize: {} });
stub("../src/services/chatServices", { saveMsg: async () => {}, delMsg: async () => {}, touchLastSeen: async () => {} });
stub("../src/services/doctorServices", { getScheduleDoctorByDateServices: async () => ({}), sendPayment: async () => ({}) });
stub("../src/services/patientServices", {
  postBookAppointmentServices: async () => ({ errCode: 0, slotKey: { doctorId: 3, date: "1", timeType: "T1" }, bookingId: 1, holdMinutes: 15, doctorId: 3, patientId: 7 }),
});
stub("../src/middleware/accessControl", { resolveToken: async (id) => ({ id: Number(id), permissions: new Set() }) });
stub("../src/socket/queueSocket", { registerQueueBroadcast: () => {}, bindQueueEvents: () => {} });
stub("../src/socket/staffSync", { registerStaffSync: () => {}, joinStaffRoom: () => {} });

const { socketInit } = require("../src/socket");
const ioClient = require("socket.io-client");

test("đặt lịch: người đặt và bác sĩ mỗi bên nhận BOOKING_CONFIRMED đúng 1 lần", async (t) => {
  let io;
  const server = http.createServer();
  socketInit({ set: (_k, v) => { io = v; } }, server);
  await new Promise((r) => server.listen(0, r));
  const url = `http://localhost:${server.address().port}`;
  const clients = [];
  t.after(() => { clients.forEach((c) => c.close()); io.close(); });

  const connect = async (id) => {
    const c = ioClient(url, { transports: ["websocket"], auth: id ? { token: String(id) } : {} });
    clients.push(c);
    c.got = 0;
    c.on("BOOKING_CONFIRMED", () => { c.got++; });
    await new Promise((resolve, reject) => { c.on("connect", resolve); c.on("connect_error", reject); });
    return c;
  };
  const patient = await connect(7);
  const doctor = await connect(3);
  const guest = await connect(null);

  patient.emit("BOOK_SLOT", {});
  guest.emit("BOOK_SLOT", {});
  await new Promise((r) => setTimeout(r, 300));

  assert.equal(patient.got, 2, "lần của chính mình + lần khách đặt hộ hồ sơ này, không bị nhân đôi");
  assert.equal(doctor.got, 2);
  assert.equal(guest.got, 1);
});
