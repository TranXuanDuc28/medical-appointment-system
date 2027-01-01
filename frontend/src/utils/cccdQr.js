/**
 * Mã QR trên CCCD gắn chip: "soCCCD|soCMND|Họ tên|ddmmyyyy|Giới tính|Địa chỉ|ngàyCấp".
 * Trả null nếu không đúng định dạng.
 */
export function parseCccdQr(text) {
  const parts = String(text || "").trim().split("|");
  if (parts.length < 6 || !/^\d{12}$/.test(parts[0])) return null;
  const [citizenId, , fullName, dob, gender, address] = parts.map((p) => p.trim());
  const m = /^(\d{2})(\d{2})(\d{4})$/.exec(dob);
  const g = gender.toLowerCase();
  return {
    citizenId,
    fullName,
    dateOfBirth: m ? `${m[3]}-${m[2]}-${m[1]}` : "",
    gender: g === "nam" ? "M" : g === "nữ" || g === "nu" ? "F" : "",
    address,
  };
}
