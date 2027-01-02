/** Số di động Việt Nam về dạng 84xxxxxxxxx; trả null nếu không hợp lệ. */
const toVnPhone = (raw) => {
  const d = String(raw || "").replace(/[\s.\-()]/g, "").replace(/^\+/, "");
  const m = /^(?:84|0)([35789]\d{8})$/.exec(d);
  return m ? `84${m[1]}` : null;
};
module.exports = { toVnPhone };
