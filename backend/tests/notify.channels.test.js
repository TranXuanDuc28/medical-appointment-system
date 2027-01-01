const test = require("node:test");
const assert = require("node:assert");
const { toVnPhone } = require("../src/services/notify/phone");
const store = require("../src/services/notify/secretStore");
const personal = require("../src/services/notify/zaloPersonal");

test("số điện thoại về dạng 84...", () => {
  assert.strictEqual(toVnPhone("0912 345 678"), "84912345678");
  assert.strictEqual(toVnPhone("+84912345678"), "84912345678");
  assert.strictEqual(toVnPhone("12345"), null);
});

test("cấu hình mã hoá: đọc lại được, không lộ chữ gốc, sửa một byte là từ chối", () => {
  process.env.INTEGRATION_SECRET = process.env.INTEGRATION_SECRET || "test-secret";
  const sealed = store.seal({ refreshToken: "bi-mat" });
  assert.ok(!Buffer.from(sealed, "base64").toString("utf8").includes("bi-mat"));
  assert.deepStrictEqual(store.open(sealed), { refreshToken: "bi-mat" });
  const raw = Buffer.from(sealed, "base64");
  raw[raw.length - 1] ^= 1;
  assert.throws(() => store.open(raw.toString("base64")));
});

test("mã kết nối tiện ích chỉ dùng được một lần", () => {
  const { code } = personal.issueCode();
  assert.strictEqual(personal.consumeCode("sai"), false);
  assert.strictEqual(personal.consumeCode(code), true);
  assert.strictEqual(personal.consumeCode(code), false);
});

const enabled = process.env.RUN_DB_TESTS === "1";
test.after(async () => {
  if (enabled) await require("../src/models/index").sequelize.close();
});

test("thông báo việc gấp: Zalo cá nhân chỉ gửi khi quản trị bật và người bệnh tự đồng ý", { skip: !enabled }, async () => {
  const db = require("../src/models/index");
  const channels = require("../src/services/notify/channels");
  const prefs = require("../src/services/notify/prefs");
  const notifications = require("../src/services/notificationService");
  const messages = [];
  class Zalo {
    async login() {
      return {
        getOwnId: async () => "1",
        findUser: async (phone) => ({ uid: `uid-${phone}` }),
        sendMessage: async (m, uid) => messages.push({ uid, text: m.msg }),
      };
    }
  }
  personal.useLibrary(() => ({ Zalo, ThreadType: { User: 0 } }));
  const user = await db.User.create({ email: `qtest-noti-${Date.now()}@example.com`, firstName: "Q", lastName: "noti", phoneNumber: "0912345678", roleId: "R3", isActive: true, tokenVersion: 0 });
  const [before] = await db.sequelize.query("SELECT value FROM app_settings WHERE `key` IN ('NOTIFY_CHANNELS','NOTIFY_ZALO_PERSONAL')");
  assert.strictEqual(before.length, 0, "test chỉ chạy trên CSDL chưa cấu hình kênh");
  const settle = () => new Promise((r) => setTimeout(r, 400));
  const ping = (type) => notifications.notify({ userId: user.id, type, title: "Đến lượt bạn", body: "Số 1", push: true });
  try {
    await personal.loginWithCookies({ cookie: [{ key: "zpsid", value: "x" }] });
    await channels.update({ zaloMode: "personal" });
    await ping("QUEUE_CALLED");
    await settle();
    assert.strictEqual(messages.length, 0, "chưa đồng ý thì không gửi");
    await prefs.save(user.id, { zalo: true });
    await ping("FEEDBACK_INVITE");
    await ping("QUEUE_CALLED");
    await settle();
    assert.strictEqual(messages.length, 1, "chỉ việc gấp");
    assert.strictEqual(messages[0].uid, "uid-0912345678");
    assert.match(messages[0].text, /my-queue/);
    const log = (await require("../src/services/notify/deliveryLog").recent(20)).filter((r) => r.userName === "noti Q");
    assert.ok(log.some((r) => r.channel === "ZALO_PERSONAL" && r.status === "SENT"), "ghi nhật ký tin Zalo");
    assert.ok(log.some((r) => r.channel === "PUSH" && r.status === "SKIPPED"), "chưa có thiết bị thì ghi bỏ qua");
  } finally {
    await personal.logout();
    await db.sequelize.query("DELETE FROM app_settings WHERE `key` = 'NOTIFY_CHANNELS'");
    await db.sequelize.query("DELETE FROM notification_prefs WHERE user_id = ?", { replacements: [user.id] });
    await db.sequelize.query("DELETE FROM notification_deliveries WHERE user_id = ?", { replacements: [user.id] });
    await db.Notification.destroy({ where: { userId: user.id } });
    await db.User.destroy({ where: { id: user.id }, force: true });
  }
});
