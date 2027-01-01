/**
 * Khung email chung của bệnh viện (hàm thuần): tên người gửi, đầu thư, bảng thông tin, nút bấm, chân thư.
 * Bố cục dùng table + style nội dòng vì nhiều ứng dụng mail bỏ qua CSS trong <style>.
 */
const HOSPITAL = Object.freeze({
  name: "Bệnh viện Quốc tế Life Care",
  nameEn: "Life Care International Hospital",
  address: "Hòa Hải, Ngũ Hành Sơn, TP. Đà Nẵng",
  hotline: "1900-2805",
  support: "support@lifecare.vn",
});

const BRAND = "#0F766E";

const escapeHtml = (v) => String(v === undefined || v === null ? "" : v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

const sender = (address) => ({ name: HOSPITAL.name, address });

const infoTable = (rows) => {
  const body = rows
    .filter((r) => r && (r[1] || r[2]))
    .map(([label, value, html]) => `<tr>
<td style="padding:8px 14px;color:#64748b;font-size:14px;white-space:nowrap;vertical-align:top;">${escapeHtml(label)}</td>
<td style="padding:8px 14px;color:#0f172a;font-size:14px;">${html || `<b>${escapeHtml(value)}</b>`}</td>
</tr>`)
    .join("");
  return body ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;background:#f0fdfa;border:1px solid #ccfbf1;border-radius:10px;">${body}</table>` : "";
};

const button = (label, url) =>
  `<div style="margin:22px 0;text-align:center;"><a href="${escapeHtml(url)}" target="_blank" style="display:inline-block;background:${BRAND};color:#ffffff;text-decoration:none;font-weight:bold;font-size:15px;padding:13px 30px;border-radius:999px;">${escapeHtml(label)}</a></div>
<p style="margin:0 0 14px;color:#94a3b8;font-size:12px;word-break:break-all;">${escapeHtml(url)}</p>`;

const paragraph = (text) => `<p style="margin:0 0 12px;color:#334155;font-size:15px;line-height:1.6;">${escapeHtml(text)}</p>`;

/**
 * Mọi chuỗi truyền vào đều được escape; chỉ `rows[i][2]` và `extraHtml` là HTML do mã nguồn tự dựng.
 * rows: [[nhãn, giá trị, html?]]; action: { label, url }; notes: các dòng chữ nhỏ cuối thư.
 */
const renderEmail = ({ language, title, patientName, intro = [], rows = [], extraHtml = "", action, notes = [] }) => {
  const en = language === "en";
  const hello = en ? `Dear ${patientName || "Patient"},` : `Xin chào ${patientName || "Quý khách"},`;
  return `<div style="margin:0;padding:24px 12px;background:#f1f5f9;font-family:Arial,Helvetica,sans-serif;">
<table role="presentation" align="center" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px;margin:0 auto;background:#ffffff;border-radius:14px;overflow:hidden;border:1px solid #e2e8f0;">
<tr><td style="background:${BRAND};padding:22px 28px;">
<div style="color:#ffffff;font-size:22px;font-weight:bold;">&#10010; Life Care</div>
<div style="color:#ccfbf1;font-size:13px;margin-top:2px;">${en ? HOSPITAL.nameEn : HOSPITAL.name}</div>
</td></tr>
<tr><td style="padding:28px;">
<h1 style="margin:0 0 16px;color:#0f172a;font-size:20px;">${escapeHtml(title)}</h1>
${paragraph(hello)}
${intro.map(paragraph).join("\n")}
${infoTable(rows)}
${extraHtml}
${action && action.url ? button(action.label, action.url) : ""}
${notes.map((n) => `<p style="margin:0 0 8px;color:#64748b;font-size:13px;line-height:1.5;">${escapeHtml(n)}</p>`).join("\n")}
<p style="margin:18px 0 0;color:#334155;font-size:15px;">${en ? "Kind regards," : "Trân trọng,"}<br><b>${en ? HOSPITAL.nameEn : HOSPITAL.name}</b></p>
</td></tr>
<tr><td style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:18px 28px;color:#64748b;font-size:12px;line-height:1.7;">
${HOSPITAL.address}<br>
${en ? "Hotline 24/7" : "Tổng đài 24/7"}: <b style="color:${BRAND};">${HOSPITAL.hotline}</b> &middot; ${HOSPITAL.support}<br>
${en ? "In an emergency, call 115." : "Trường hợp cấp cứu, vui lòng gọi 115."}
</td></tr>
</table>
</div>`;
};

module.exports = { HOSPITAL, renderEmail, button, sender, escapeHtml };
