import ReactDOM from "react-dom";
import { act, Simulate } from "react-dom/test-utils";

// Thư viện bên thứ ba được giả lập: test không mở cửa sổ Google/Facebook thật.
jest.mock("@react-oauth/google", () => ({ useGoogleLogin: jest.fn() }));
jest.mock("@greatsumini/react-facebook-login", () => ({ __esModule: true, default: jest.fn() }));

const KEYS = ["REACT_APP_GOOGLE_CLIENT_ID", "REACT_APP_FACEBOOK_APP_ID"];
const saved = {};
let box;

beforeEach(() => {
  for (const k of KEYS) saved[k] = process.env[k];
  box = document.createElement("div");
  document.body.appendChild(box);
});
afterEach(() => {
  ReactDOM.unmountComponentAtNode(box);
  box.remove();
  for (const k of KEYS) {
    if (saved[k] === undefined) delete process.env[k];
    else process.env[k] = saved[k];
  }
});

/**
 * Component đọc process.env ngay khi nạp module, nên mỗi kịch bản nạp lại module với biến môi trường tương ứng.
 * Trả về các hàm giả lập để test kích hoạt callback như thư viện thật sẽ làm.
 */
const mount = async ({ googleId, facebookId, disabled } = {}) => {
  if (googleId) process.env.REACT_APP_GOOGLE_CLIENT_ID = googleId;
  else delete process.env.REACT_APP_GOOGLE_CLIENT_ID;
  if (facebookId) process.env.REACT_APP_FACEBOOK_APP_ID = facebookId;
  else delete process.env.REACT_APP_FACEBOOK_APP_ID;
  jest.resetModules();

  const { useGoogleLogin } = require("@react-oauth/google");
  const FacebookLogin = require("@greatsumini/react-facebook-login").default;
  const SocialLoginButtons = require("./SocialLoginButtons").default;

  const ctx = { googleCfg: null, googleStart: jest.fn(), fbProps: null, fbClick: jest.fn() };
  useGoogleLogin.mockImplementation((cfg) => {
    ctx.googleCfg = cfg;
    return ctx.googleStart;
  });
  FacebookLogin.mockImplementation((props) => {
    ctx.fbProps = props;
    return props.render({ onClick: ctx.fbClick });
  });

  const handlers = { onGoogle: jest.fn(), onFacebook: jest.fn(), onError: jest.fn() };
  await act(async () => {
    ReactDOM.render(<SocialLoginButtons {...handlers} disabled={disabled} />, box);
  });
  return { ...ctx, ...handlers, useGoogleLogin, FacebookLogin };
};
const icon = (name) => box.querySelector(`button.slb-${name}`);
const click = (name) => act(async () => Simulate.click(icon(name)));

test("chưa cấu hình: bấm Google/Facebook báo rõ biến còn thiếu, không gọi thư viện", async () => {
  const m = await mount();
  await click("google");
  expect(m.onError).toHaveBeenLastCalledWith(expect.stringContaining("REACT_APP_GOOGLE_CLIENT_ID"));
  await click("facebook");
  expect(m.onError).toHaveBeenLastCalledWith(expect.stringContaining("REACT_APP_FACEBOOK_APP_ID"));
  expect(m.onError).toHaveBeenCalledTimes(2);
  expect(m.useGoogleLogin).not.toHaveBeenCalled();
  expect(m.FacebookLogin).not.toHaveBeenCalled();
  expect(m.onGoogle).not.toHaveBeenCalled();
  expect(m.onFacebook).not.toHaveBeenCalled();
});

test("luôn hiện cả hai nút (cấu hình hay chưa)", async () => {
  await mount();
  expect(icon("google")).not.toBeNull();
  expect(icon("facebook")).not.toBeNull();
  ReactDOM.unmountComponentAtNode(box);
  await mount({ googleId: "g-id", facebookId: "f-id" });
  expect(icon("google")).not.toBeNull();
  expect(icon("facebook")).not.toBeNull();
});

test("Google đã cấu hình: bấm nút mở luồng đăng nhập, thành công thì chuyển access token lên", async () => {
  const m = await mount({ googleId: "g-id" });
  await click("google");
  expect(m.googleStart).toHaveBeenCalledTimes(1);
  expect(m.onError).not.toHaveBeenCalled();
  m.googleCfg.onSuccess({ access_token: "G-TOKEN" });
  expect(m.onGoogle).toHaveBeenCalledWith("G-TOKEN");
});

test("Google: lỗi và đóng cửa sổ có thông báo riêng", async () => {
  const m = await mount({ googleId: "g-id" });
  m.googleCfg.onError();
  expect(m.onError).toHaveBeenLastCalledWith("Đăng nhập Google thất bại");
  m.googleCfg.onNonOAuthError();
  expect(m.onError).toHaveBeenLastCalledWith("Bạn đã đóng cửa sổ đăng nhập Google");
  expect(m.onGoogle).not.toHaveBeenCalled();
});

test("Facebook đã cấu hình: dùng đúng appId, không tự đăng nhập, thành công thì chuyển access token lên", async () => {
  const m = await mount({ facebookId: "f-id" });
  expect(m.fbProps.appId).toBe("f-id");
  expect(m.fbProps.autoLoad).toBe(false);
  await click("facebook");
  expect(m.fbClick).toHaveBeenCalledTimes(1);
  expect(m.onError).not.toHaveBeenCalled();
  m.fbProps.onSuccess({ accessToken: "F-TOKEN" });
  expect(m.onFacebook).toHaveBeenCalledWith("F-TOKEN");
});

test("Facebook: thất bại báo lỗi, không gọi onFacebook", async () => {
  const m = await mount({ facebookId: "f-id" });
  m.fbProps.onFail();
  expect(m.onError).toHaveBeenLastCalledWith("Đăng nhập Facebook thất bại");
  expect(m.onFacebook).not.toHaveBeenCalled();
});

test("chỉ cấu hình một nhà cung cấp: nhà còn lại vẫn báo thiếu cấu hình", async () => {
  const m = await mount({ googleId: "g-id" });
  await click("facebook");
  expect(m.onError).toHaveBeenLastCalledWith(expect.stringContaining("REACT_APP_FACEBOOK_APP_ID"));
  expect(m.FacebookLogin).not.toHaveBeenCalled();
  ReactDOM.unmountComponentAtNode(box);
  const m2 = await mount({ facebookId: "f-id" });
  await click("google");
  expect(m2.onError).toHaveBeenLastCalledWith(expect.stringContaining("REACT_APP_GOOGLE_CLIENT_ID"));
  expect(m2.useGoogleLogin).not.toHaveBeenCalled();
});

test("disabled: khoá cả hai nút, bấm không gọi gì", async () => {
  const m = await mount({ googleId: "g-id", facebookId: "f-id", disabled: true });
  expect(icon("google").disabled).toBe(true);
  expect(icon("facebook").disabled).toBe(true);
  await click("google");
  await click("facebook");
  expect(m.googleStart).not.toHaveBeenCalled();
  expect(m.fbClick).not.toHaveBeenCalled();
  expect(m.onError).not.toHaveBeenCalled();
});

test("nút có chữ rõ ràng cho người dùng", async () => {
  await mount();
  expect(icon("google").textContent).toBe("Đăng nhập bằng Google");
  expect(icon("facebook").textContent).toBe("Đăng nhập bằng Facebook");
});
