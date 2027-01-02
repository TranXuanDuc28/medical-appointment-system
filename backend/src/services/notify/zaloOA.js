/**
 * Zalo Official Account: gửi tin theo mẫu ZNS đã được Zalo duyệt (kênh chính thức, tính phí theo tin).
 * Access token sống ngắn, refresh token ĐỔI sau mỗi lần dùng nên phải lưu lại ngay.
 * LƯU Ý: viết theo tài liệu công khai của Zalo, chưa chạy được với OA thật.
 */
const store = require("./secretStore");
const { toVnPhone } = require("./phone");

const CONFIG = "NOTIFY_ZALO_OA";
const TOKEN_URL = "https://oauth.zaloapp.com/v4/oa/access_token";
const SEND_URL = "https://business.openapi.zalo.me/message/template";
const FIELDS = ["appId", "appSecret", "refreshToken", "templateId"];
const SECRETS = ["appSecret", "refreshToken"];

let http = (...args) => fetch(...args);
const useHttp = (fn) => { http = fn; };

const getConfig = () => store.read(CONFIG, {});

/** Trả cho giao diện: không lộ khoá, chỉ báo đã nhập hay chưa. */
const describe = async () => {
  const c = await getConfig();
  return {
    appId: c.appId || "", templateId: c.templateId || "",
    hasAppSecret: !!c.appSecret, hasRefreshToken: !!c.refreshToken,
    ready: FIELDS.every((f) => !!c[f]),
  };
};

const saveConfig = async (input = {}) => {
  const next = await getConfig();
  for (const f of FIELDS) {
    if (input[f] === undefined || (SECRETS.includes(f) && !input[f])) continue; // ô khoá để trống = giữ nguyên
    next[f] = String(input[f]).trim();
  }
  if (input.appSecret || input.refreshToken || input.appId !== undefined) { delete next.accessToken; delete next.expiresAt; }
  await store.write(CONFIG, next);
  return describe();
};

const accessToken = async () => {
  const c = await getConfig();
  if (!FIELDS.every((f) => !!c[f])) throw new Error("Chưa nhập đủ cấu hình Zalo OA");
  if (c.accessToken && c.expiresAt > Date.now() + 60000) return { token: c.accessToken, config: c };
  const res = await http(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", secret_key: c.appSecret },
    body: new URLSearchParams({ app_id: c.appId, refresh_token: c.refreshToken, grant_type: "refresh_token" }).toString(),
  });
  const data = await res.json();
  if (!data.access_token) throw new Error(`Zalo OA từ chối cấp token: ${data.error_description || data.error_name || data.error}`);
  const next = { ...c, accessToken: data.access_token, refreshToken: data.refresh_token || c.refreshToken, expiresAt: Date.now() + Number(data.expires_in || 3600) * 1000 };
  await store.write(CONFIG, next);
  return { token: next.accessToken, config: next };
};

/** Mẫu ZNS dùng hai tham số: title và content. */
const send = async (rawPhone, { title, body }) => {
  const phone = toVnPhone(rawPhone);
  if (!phone) throw new Error("Số điện thoại không hợp lệ");
  const { token, config } = await accessToken();
  const res = await http(SEND_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", access_token: token },
    body: JSON.stringify({ phone, template_id: config.templateId, template_data: { title, content: body }, tracking_id: `lc-${Date.now()}` }),
  });
  const data = await res.json();
  if (data.error !== 0) throw new Error(`Zalo OA báo lỗi ${data.error}: ${data.message}`);
};

module.exports = { describe, saveConfig, send, useHttp };
