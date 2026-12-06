import dayjs from "dayjs";

export const normalizeSearch = (str) =>
  String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

export const getDisplayName = (u) => {
  if (!u) return "";
  const full = `${u.firstName || ""} ${u.lastName || ""}`.trim();
  return full || u.name || u.email || "—";
};

export const getInitials = (u) => {
  const name = getDisplayName(u);
  const parts = name.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "U";
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (
    parts[parts.length - 2].charAt(0) + parts[parts.length - 1].charAt(0)
  ).toUpperCase();
};

export const formatListTime = (dateVal, t) => {
  if (!dateVal) return "";
  const d = dayjs(dateVal);
  if (!d.isValid()) return "";
  const now = dayjs();
  if (d.isSame(now, "day")) return d.format("HH:mm");
  if (d.isSame(now.subtract(1, "day"), "day")) return t.yesterday;
  return d.format("DD/MM");
};

export const formatDateGroup = (dateVal, t) => {
  if (!dateVal) return "";
  const d = dayjs(dateVal);
  if (!d.isValid()) return "";
  const now = dayjs();
  if (d.isSame(now, "day")) return t.today;
  if (d.isSame(now.subtract(1, "day"), "day")) return t.yesterday;
  return d.format("DD/MM/YYYY");
};

export const getSafeImageSrc = (img) => {
  if (!img || typeof img !== "string") return null;
  const trimmed = img.trim();
  if (!trimmed || trimmed === "null" || trimmed === "undefined") return null;
  return trimmed;
};
