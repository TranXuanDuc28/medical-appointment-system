// "Giấy thông hành" có được sau khi quét mã QR tại sảnh; sống 10 phút, chỉ giữ trong tab hiện tại.
const KEY = "lc_site_pass";
export const SITE_PASS_EVENT = "sitepass";

export const saveSitePass = (pass, expiresInSec) => {
  sessionStorage.setItem(KEY, JSON.stringify({ pass, until: Date.now() + expiresInSec * 1000 }));
  window.dispatchEvent(new Event(SITE_PASS_EVENT));
};

export const getSitePass = () => {
  try {
    const v = JSON.parse(sessionStorage.getItem(KEY) || "null");
    return v && v.until > Date.now() ? v.pass : null;
  } catch (e) {
    return null;
  }
};
