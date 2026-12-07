/**
 * Test đăng nhập Google / Facebook (không cần MySQL, không gọi mạng thật): chạy bằng `npm test`.
 * Giả lập `fetch` (Google/Facebook) và các hàm DB của model User; kiểm tra:
 *  - socialAuthService: cấu hình thiếu, token sai/của ứng dụng khác, email chưa xác minh, tạo mới / đăng nhập lại,
 *    chặn tài khoản nhân viên / bị khoá / đã xoá, Facebook không trả email, lỗi mạng không lộ chi tiết nội bộ.
 *  - controller: kiểm tra đầu vào (400), cookie HttpOnly khi thành công, không cấp cookie khi thất bại.
 *  - định tuyến: hai route nằm trong accessRules (PUBLIC) và có authLimiter.
 */
process.env.JWT_SECRET = "test_access_secret_test_access_secret_1234";
process.env.JWT_REFRESH_SECRET = "test_refresh_secret_test_refresh_secret_567";
process.env.DB_HOST ||= "127.0.0.1";
process.env.DB_PORT ||= "3306";
process.env.DB_USERNAME ||= "ci";
process.env.DB_PASSWORD ||= "ci";
process.env.DB_DIALECT ||= "mysql";
process.env.DB_DATABASE_NAME ||= "ci";

const test = require("node:test");
const { after, beforeEach, afterEach } = test;
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const express = require("express");
const request = require("supertest");
require("@babel/register")({ presets: ["@babel/preset-env"], only: [/[\\/]src[\\/]/], cache: false });

const db = require("../src/models/index");
const social = require("../src/services/socialAuthService");
const tokenService = require("../src/services/tokenService");
const auditService = require("../src/services/auditService");
const userController = require("../src/controllers/userController");
const { findRule } = require("../src/middleware/accessControl");
const { PUBLIC } = require("../src/config/accessRules");

after(() => {
  setTimeout(() => process.exit(process.exitCode || 0), 200).unref();
});

const GOOGLE = "https://oauth2.googleapis.com/tokeninfo";
const GOOGLE_USERINFO = "https://www.googleapis.com/oauth2/v3/userinfo";
const FB_DEBUG = "https://graph.facebook.com/v19.0/debug_token";
const FB_ME = "https://graph.facebook.com/v19.0/me";

const ENV_KEYS = ["GOOGLE_CLIENT_ID", "REACT_APP_GOOGLE_CLIENT_ID", "FACEBOOK_APP_ID", "REACT_APP_FACEBOOK_APP_ID", "FACEBOOK_APP_SECRET"];
const realFetch = global.fetch;
const realDb = { findOne: db.User.findOne, create: db.User.create, update: db.User.update };
const savedEnv = {};
let calls;

beforeEach(() => {
  calls = [];
  for (const k of ENV_KEYS) savedEnv[k] = process.env[k];
  process.env.GOOGLE_CLIENT_ID = "test-google-client";
  delete process.env.REACT_APP_GOOGLE_CLIENT_ID;
  process.env.FACEBOOK_APP_ID = "test-fb-app";
  delete process.env.REACT_APP_FACEBOOK_APP_ID;
  process.env.FACEBOOK_APP_SECRET = "test-fb-secret";
});

afterEach(() => {
  global.fetch = realFetch;
  db.User.findOne = realDb.findOne;
  db.User.create = realDb.create;
  db.User.update = realDb.update;
  for (const k of ENV_KEYS) {
    if (savedEnv[k] === undefined) delete process.env[k];
    else process.env[k] = savedEnv[k];
  }
});

/** Giả lập fetch: routes = [[tiền tố URL, { ok?, status?, body }|Error|hàm]]; URL lạ => lỗi để test không gọi nhầm mạng. */
const mockFetch = (routes) => {
  global.fetch = async (url, opts = {}) => {
    const u = String(url);
    calls.push({ url: u, headers: opts.headers || {} });
    for (const [prefix, h] of routes) {
      if (!u.startsWith(prefix)) continue;
      const r = typeof h === "function" ? h(u) : h;
      if (r instanceof Error) throw r;
      return { ok: r.ok !== false, status: r.status || 200, json: async () => (r.body === undefined ? {} : r.body) };
    }
    throw new Error("URL chưa được giả lập: " + u);
  };
};
const googleOk = (profile = {}, info = {}) => [
  [GOOGLE, { body: { aud: "test-google-client", ...info } }],
  [GOOGLE_USERINFO, { body: { email: "An.Nguyen@Example.com", email_verified: true, given_name: "An", family_name: "Nguyen", ...profile } }],
];
const fbOk = (me = {}, dbg = {}) => [
  [FB_DEBUG, { body: { data: { is_valid: true, app_id: "test-fb-app", ...dbg } } }],
  [FB_ME, { body: { id: "123", name: "Binh Tran", first_name: "Binh", last_name: "Tran", email: "Binh@Example.com", ...me } }],
];

/** Giả lập DB: `existing` = bản ghi user đã có (hoặc null). Trả về bộ đếm để kiểm tra đã gọi gì. */
const mockDb = (existing = null) => {
  const st = { lookups: 0, created: [], updates: [], where: null };
  db.User.findOne = async (q) => {
    if (q && q.paranoid === false) {
      st.lookups++;
      st.where = q.where;
      return existing;
    }
    const b = st.created[0] ? { id: 77, ...st.created[0] } : existing;
    return {
      get: () => ({
        id: b.id,
        email: b.email,
        roleId: b.roleId,
        firstName: b.firstName,
        lastName: b.lastName,
        image: null,
        isActive: b.isActive,
        tokenVersion: 0,
        roleData: { valueEn: "Patient", valueVi: "Bệnh nhân" },
      }),
    };
  };
  db.User.create = async (data) => {
    st.created.push(data);
    return { id: 77, ...data };
  };
  db.User.update = (vals, opts) => {
    st.updates.push({ vals, opts });
    return Promise.resolve([1]);
  };
  return st;
};
const patient = (o = {}) => ({ id: 5, email: "an.nguyen@example.com", roleId: "R3", firstName: "An", lastName: "Nguyen", isActive: true, ...o });

// ---------------- Google ----------------

test("Google: chưa cấu hình GOOGLE_CLIENT_ID => errCode 10, không gọi mạng", async () => {
  delete process.env.GOOGLE_CLIENT_ID;
  mockFetch([]);
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 10);
  assert.match(r.errMessage, /chưa được cấu hình/);
  assert.equal(calls.length, 0);
});

test("Google: token không hợp lệ (tokeninfo trả lỗi) => errCode 11, không tạo user", async () => {
  mockFetch([[GOOGLE, { ok: false, status: 400, body: { error: "invalid_token" } }]]);
  const st = mockDb();
  const r = await social.socialLogin("google", "bad");
  assert.equal(r.errCode, 11);
  assert.equal(st.lookups, 0);
  assert.equal(st.created.length, 0);
});

test("Google: token cấp cho ứng dụng KHÁC bị từ chối và không đọc hồ sơ người dùng", async () => {
  mockFetch([[GOOGLE, { body: { aud: "app-khac", azp: "app-khac" } }], ...googleOk().slice(1)]);
  const st = mockDb();
  const r = await social.socialLogin("google", "tok-cua-app-khac");
  assert.equal(r.errCode, 11);
  assert.match(r.errMessage, /không dành cho ứng dụng này/);
  assert.ok(!calls.some((c) => c.url.startsWith(GOOGLE_USERINFO)), "không được gọi userinfo");
  assert.equal(st.created.length, 0);
});

test("Google: chấp nhận khi `azp` khớp dù `aud` khác", async () => {
  mockFetch(googleOk({}, { aud: "khac", azp: "test-google-client" }));
  mockDb(patient());
  assert.equal((await social.socialLogin("google", "tok")).errCode, 0);
});

test("Google: email chưa xác minh => errCode 12, không tra/ tạo user", async () => {
  mockFetch(googleOk({ email_verified: false }));
  const st = mockDb();
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 12);
  assert.equal(st.lookups, 0);
  assert.equal(st.created.length, 0);
});

test("Google: không có email => errCode 12", async () => {
  mockFetch(googleOk({ email: undefined }));
  mockDb();
  assert.equal((await social.socialLogin("google", "tok")).errCode, 12);
});

test("Google: người dùng mới => tạo tài khoản bệnh nhân R3, email viết thường, tên tách đúng", async () => {
  mockFetch(googleOk());
  const st = mockDb(null);
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 0);
  assert.equal(st.created.length, 1);
  assert.deepEqual(st.created[0], {
    email: "an.nguyen@example.com",
    firstName: "An",
    lastName: "Nguyen",
    roleId: "R3",
    isActive: true,
    tokenVersion: 0,
  });
  assert.equal(st.created[0].password, undefined, "tài khoản xã hội không có mật khẩu");
  assert.equal(r.users.roleId, "R3");
  assert.equal(r.users.email, "an.nguyen@example.com");
  assert.equal(st.where.email, "an.nguyen@example.com", "tra cứu bằng email đã viết thường");
});

test("Google: người dùng R3 đã có => đăng nhập lại, KHÔNG tạo bản ghi thứ hai, cập nhật lastLoginAt", async () => {
  mockFetch(googleOk());
  const st = mockDb(patient());
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 0);
  assert.equal(r.users.id, 5);
  assert.equal(st.created.length, 0);
  assert.equal(st.updates.length, 1);
  assert.ok(st.updates[0].vals.lastLoginAt instanceof Date);
  assert.deepEqual(st.updates[0].opts.where, { id: 5 });
});

test("Google: tài khoản NHÂN VIÊN không đăng nhập được bằng mạng xã hội (errCode 6)", async () => {
  for (const roleId of ["R1", "R2", "R4"]) {
    mockFetch(googleOk());
    const st = mockDb(patient({ roleId }));
    const r = await social.socialLogin("google", "tok");
    assert.equal(r.errCode, 6, `vai trò ${roleId}`);
    assert.equal(r.users, undefined);
    assert.equal(st.created.length, 0);
  }
});

test("Google: tài khoản bị khoá => errCode 5", async () => {
  mockFetch(googleOk());
  mockDb(patient({ isActive: false }));
  assert.equal((await social.socialLogin("google", "tok")).errCode, 5);
});

test("Google: tài khoản đã xoá mềm => errCode 5, không tạo lại", async () => {
  mockFetch(googleOk());
  const st = mockDb(patient({ deletedAt: new Date() }));
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 5);
  assert.match(r.errMessage, /đã bị xoá/);
  assert.equal(st.created.length, 0);
});

test("Google: access token được mã hoá trong URL (ký tự đặc biệt không phá câu truy vấn)", async () => {
  mockFetch(googleOk());
  mockDb(patient());
  await social.socialLogin("google", "a&b=c d");
  const u = calls.find((c) => c.url.startsWith(GOOGLE)).url;
  assert.ok(u.endsWith("access_token=a%26b%3Dc%20d"), u);
  assert.equal(calls.find((c) => c.url.startsWith(GOOGLE_USERINFO)).headers.Authorization, "Bearer a&b=c d");
});

test("tách tên: không có given/family thì lấy từ tên đầy đủ", async () => {
  mockFetch(googleOk({ name: "Nguyễn Văn An", given_name: undefined, family_name: undefined }));
  const st = mockDb(null);
  await social.socialLogin("google", "tok");
  assert.equal(st.created[0].firstName, "Nguyễn Văn");
  assert.equal(st.created[0].lastName, "An");
  mockFetch(googleOk({ name: "An", given_name: undefined, family_name: undefined }));
  const st2 = mockDb(null);
  await social.socialLogin("google", "tok");
  assert.equal(st2.created[0].firstName, "An");
  assert.equal(st2.created[0].lastName, "");
});

// ---------------- Facebook ----------------

test("Facebook: thiếu APP_ID hoặc APP_SECRET => errCode 10, không gọi mạng", async () => {
  mockFetch([]);
  delete process.env.FACEBOOK_APP_SECRET;
  assert.equal((await social.socialLogin("facebook", "tok")).errCode, 10);
  process.env.FACEBOOK_APP_SECRET = "x";
  delete process.env.FACEBOOK_APP_ID;
  assert.equal((await social.socialLogin("facebook", "tok")).errCode, 10);
  assert.equal(calls.length, 0);
});

test("Facebook: token không hợp lệ hoặc của app khác => errCode 11, không đọc hồ sơ", async () => {
  mockFetch(fbOk({}, { is_valid: false }));
  assert.equal((await social.socialLogin("facebook", "tok")).errCode, 11);
  mockFetch(fbOk({}, { app_id: "app-khac" }));
  assert.equal((await social.socialLogin("facebook", "tok")).errCode, 11);
  assert.ok(!calls.some((c) => c.url.startsWith(FB_ME)), "không được gọi /me");
});

test("Facebook: xác thực bằng app token (appId|secret) và có email => tạo R3 với email viết thường", async () => {
  mockFetch(fbOk());
  const st = mockDb(null);
  const r = await social.socialLogin("facebook", "fb-tok");
  assert.equal(r.errCode, 0);
  assert.equal(st.created[0].email, "binh@example.com");
  assert.equal(st.created[0].roleId, "R3");
  const dbg = calls.find((c) => c.url.startsWith(FB_DEBUG)).url;
  assert.ok(dbg.includes("input_token=fb-tok"));
  assert.ok(dbg.includes("access_token=" + encodeURIComponent("test-fb-app|test-fb-secret")));
});

test("Facebook: không trả email => dùng địa chỉ nội bộ fb_<id>@facebook.invalid (ghi nhận hành vi hiện tại)", async () => {
  mockFetch(fbOk({ email: undefined }));
  const st = mockDb(null);
  const r = await social.socialLogin("facebook", "tok");
  assert.equal(r.errCode, 0);
  assert.equal(st.created[0].email, "fb_123@facebook.invalid");
});

test("Facebook: /me không có id => errCode 11", async () => {
  mockFetch(fbOk({ id: undefined }));
  mockDb(null);
  assert.equal((await social.socialLogin("facebook", "tok")).errCode, 11);
});

// ---------------- Ảnh đại diện ----------------

test("Google: trả ảnh đại diện cho trình duyệt nhưng KHÔNG lưu vào DB", async () => {
  mockFetch(googleOk({ picture: "https://lh3.googleusercontent.com/a/avatar" }));
  const st = mockDb(null);
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 0);
  assert.equal(r.users.avatar, "https://lh3.googleusercontent.com/a/avatar");
  assert.equal(st.created[0].avatar, undefined, "không được ghi avatar xuống bản ghi user");
  assert.ok(!("image" in st.created[0]), "không ghi đè cột image");
});

test("Google: không có ảnh => không có trường avatar trong kết quả", async () => {
  mockFetch(googleOk({ picture: undefined }));
  mockDb(patient());
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, 0);
  assert.equal("avatar" in r.users, false);
});

test("Facebook: xin ảnh lớn qua Graph API và trả URL ảnh; không lưu vào DB", async () => {
  mockFetch(fbOk({ picture: { data: { url: "https://platform-lookaside.fbsbx.com/avatar.jpg" } } }));
  const st = mockDb(null);
  const r = await social.socialLogin("facebook", "tok");
  assert.equal(r.errCode, 0);
  assert.equal(r.users.avatar, "https://platform-lookaside.fbsbx.com/avatar.jpg");
  assert.equal(st.created[0].avatar, undefined);
  assert.ok(decodeURIComponent(calls.find((c) => c.url.startsWith(FB_ME)).url).includes("picture.type(large)"));
});

test("Facebook: không có ảnh => không có trường avatar", async () => {
  mockFetch(fbOk({ picture: undefined }));
  mockDb(patient({ email: "binh@example.com" }));
  const r = await social.socialLogin("facebook", "tok");
  assert.equal(r.errCode, 0);
  assert.equal("avatar" in r.users, false);
});

// ---------------- Lỗi hạ tầng ----------------

test("lỗi mạng/ngoại lệ không lộ chi tiết nội bộ cho client (errCode -1)", async () => {
  mockFetch([[GOOGLE, new Error("connect ECONNREFUSED 10.0.0.5:443 secret-internal-detail")]]);
  mockDb(null);
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, -1);
  assert.ok(!/ECONNREFUSED|secret-internal-detail|10\.0\.0\.5/.test(r.errMessage), r.errMessage);
});

test("lỗi DB khi tạo user => errCode -1, không ném ra ngoài", async () => {
  mockFetch(googleOk());
  mockDb(null);
  db.User.create = async () => {
    throw new Error("ER_DUP_ENTRY 'an.nguyen@example.com'");
  };
  const r = await social.socialLogin("google", "tok");
  assert.equal(r.errCode, -1);
  assert.ok(!/ER_DUP_ENTRY/.test(r.errMessage));
});

// ---------------- Controller ----------------

const buildApp = () => {
  const app = express();
  app.use(express.json());
  app.post("/api/login-google", userController.handleLoginGoogle);
  app.post("/api/login-facebook", userController.handleLoginFacebook);
  return app;
};
const stubController = (socialResult) => {
  const orig = { login: social.socialLogin, issue: tokenService.issueTokenPair, log: auditService.log };
  const audit = [];
  social.socialLogin = async (provider, token) => {
    audit.push({ called: provider, token });
    return socialResult;
  };
  tokenService.issueTokenPair = async () => ({ accessToken: "AT", refreshToken: "RT" });
  auditService.log = (e) => audit.push(e);
  return {
    audit,
    restore: () => {
      social.socialLogin = orig.login;
      tokenService.issueTokenPair = orig.issue;
      auditService.log = orig.log;
    },
  };
};

test("controller: thiếu / sai kiểu / quá dài accessToken => 400 và không gọi dịch vụ xác thực", async () => {
  const s = stubController({ errCode: 0, users: {} });
  try {
    const app = buildApp();
    for (const body of [{}, { accessToken: 123 }, { accessToken: "" }, { accessToken: "x".repeat(4097) }]) {
      for (const ep of ["/api/login-google", "/api/login-facebook"]) {
        const res = await request(app).post(ep).send(body);
        assert.equal(res.status, 400, `${ep} ${JSON.stringify(body).slice(0, 30)}`);
        assert.equal(res.body.errCode, 1);
      }
    }
    assert.equal(s.audit.filter((e) => e.called).length, 0);
  } finally {
    s.restore();
  }
});

test("controller: thành công => cookie HttpOnly jwt + refreshToken, không lộ tokenVersion, ghi nhật ký LOGIN", async () => {
  const s = stubController({ errCode: 0, errMessage: "Ok!", users: { id: 9, email: "a@b.c", roleId: "R3", tokenVersion: 4 } });
  try {
    const res = await request(buildApp()).post("/api/login-google").send({ accessToken: "tok" });
    assert.equal(res.status, 200);
    assert.equal(res.body.errCode, 0);
    assert.equal(res.body.token, "AT");
    assert.equal(res.body.users.tokenVersion, undefined);
    const cookies = res.headers["set-cookie"] || [];
    for (const name of ["jwt=AT", "refreshToken=RT"]) {
      const c = cookies.find((x) => x.startsWith(name));
      assert.ok(c, `thiếu cookie ${name}`);
      assert.match(c, /HttpOnly/i);
    }
    const log = s.audit.find((e) => e.action === "LOGIN");
    assert.ok(log);
    assert.equal(log.meta.provider, "google");
  } finally {
    s.restore();
  }
});

test("controller: thất bại => 200 với errCode, KHÔNG cấp cookie, ghi nhật ký LOGIN_FAILED", async () => {
  const s = stubController({ errCode: 12, errMessage: "Email Google chưa được xác minh" });
  try {
    const res = await request(buildApp()).post("/api/login-facebook").send({ accessToken: "tok" });
    assert.equal(res.status, 200);
    assert.equal(res.body.errCode, 12);
    assert.deepEqual(res.body.users, {});
    assert.equal(res.body.token, "");
    assert.equal((res.headers["set-cookie"] || []).length, 0);
    const log = s.audit.find((e) => e.action === "LOGIN_FAILED");
    assert.ok(log);
    assert.equal(log.meta.provider, "facebook");
    assert.equal(s.audit.find((e) => e.called).called, "facebook");
  } finally {
    s.restore();
  }
});

// ---------------- Định tuyến ----------------

test("hai route đăng nhập xã hội: PUBLIC trong accessRules và có authLimiter", () => {
  for (const p of ["/api/login-google", "/api/login-facebook"]) {
    const rule = findRule("POST", p);
    assert.ok(rule, `thiếu luật cho ${p}`);
    assert.equal(rule.access, PUBLIC);
  }
  const web = fs.readFileSync(path.join(__dirname, "../src/route/web.js"), "utf8");
  assert.match(web, /router\.post\("\/api\/login-google",\s*authLimiter,/);
  assert.match(web, /router\.post\("\/api\/login-facebook",\s*authLimiter,/);
});
