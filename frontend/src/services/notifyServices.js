import axios from "../axios";

const data = async (request) => {
  const res = await request;
  if (res && res.errCode === 0) return res.data;
  throw new Error((res && res.errMessage) || "Có lỗi xảy ra");
};
/** Lỗi HTTP cũng mang theo lời giải thích của máy chủ. */
const call = (request) =>
  data(request).catch((e) => {
    throw new Error((e.response && e.response.data && e.response.data.errMessage) || e.message);
  });

export const notifyApi = {
  list: () => call(axios.get("/api/notifications", { params: { limit: 20 } })),
  unread: () => call(axios.get("/api/notifications/unread-count")),
  read: (id) => call(axios.post(`/api/notifications/${id}/read`)),
  readAll: () => call(axios.post("/api/notifications/read-all")),
  channels: () => call(axios.get("/api/notifications/channels")),
  savePrefs: (prefs) => call(axios.put("/api/notifications/preferences", prefs)),
  addDevice: (token) => call(axios.post("/api/notifications/device", { token })),
  removeDevice: (token) => call(axios.post("/api/notifications/device/remove", { token })),
};

const ADMIN = "/api/admin/notify-channels";
export const notifyAdminApi = {
  get: () => call(axios.get(ADMIN)),
  save: (body) => call(axios.put(ADMIN, body)),
  zaloQr: () => call(axios.post(`${ADMIN}/zalo/qr`)),
  zaloStatus: () => call(axios.get(`${ADMIN}/zalo/status`)),
  zaloLogout: () => call(axios.post(`${ADMIN}/zalo/logout`)),
  deliveries: () => call(axios.get(`${ADMIN}/deliveries`, { params: { limit: 30 } })),
  zaloCode: () => call(axios.post(`${ADMIN}/zalo/connect-code`)),
  test: (channel, phone) => call(axios.post(`${ADMIN}/test`, { channel, phone })),
};
