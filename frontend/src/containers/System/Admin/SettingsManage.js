import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "react-bootstrap";
import axios from "../../../axios";
import "./SettingsManage.scss";

/** Gọi API cấu hình và chuẩn hoá kết quả (backend trả HTTP 4xx kèm errMessage nên axios reject). */
const call = async (request) => {
  try {
    const res = await request();
    if (res && res.errCode === 0) return { ok: true, data: res.data };
    return { ok: false, message: (res && res.errMessage) || "Có lỗi xảy ra" };
  } catch (e) {
    const body = e && e.response && e.response.data;
    return { ok: false, message: (body && body.errMessage) || "Không kết nối được máy chủ" };
  }
};

/** Cấu hình vận hành hàng đợi: /system/settings (cần quyền settings:manage). Ô trống/mặc định = dùng giá trị mặc định của hệ thống. */
export default function SettingsManage() {
  const [items, setItems] = useState(null);
  const [draft, setDraft] = useState({}); // key -> chuỗi đang nhập
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await call(() => axios.get("/api/settings"));
    if (!r.ok) { setError(r.message); return; }
    setError("");
    setItems(r.data.settings);
    setDraft(Object.fromEntries(r.data.settings.map((s) => [s.key, String(s.value)])));
  }, []);
  useEffect(() => { load(); }, [load]);

  const changed = items ? items.filter((s) => draft[s.key] !== String(s.value)) : [];

  const save = async () => {
    if (!changed.length || busy) return;
    const changes = {};
    for (const s of changed) {
      const n = Number(draft[s.key]);
      if (draft[s.key].trim() === "" || !Number.isInteger(n)) { toast.warn(`${s.label}: phải là số nguyên`); return; }
      if (n < s.min || n > s.max) { toast.warn(`${s.label}: phải từ ${s.min} đến ${s.max} ${s.unit}`); return; }
      changes[s.key] = n;
    }
    setBusy(true);
    const r = await call(() => axios.put("/api/settings", { changes }));
    setBusy(false);
    if (!r.ok) { toast.error(r.message); return; }
    toast.success("Đã lưu cấu hình, có hiệu lực ngay");
    load();
  };

  const resetOne = async (s) => {
    if (busy) return;
    setBusy(true);
    const r = await call(() => axios.put("/api/settings", { changes: { [s.key]: null } }));
    setBusy(false);
    if (!r.ok) { toast.error(r.message); return; }
    toast.success(`Đã đưa "${s.label}" về mặc định`);
    load();
  };

  return (
    <div className="st-page">
      <h2>Cấu hình vận hành hàng đợi</h2>
      <p className="st-note">Thay đổi có hiệu lực ngay cho các ca mới và được ghi vào nhật ký thao tác. Giá trị lệch mặc định được đánh dấu.</p>
      {error && <div className="st-error" role="alert">{error}</div>}
      {!items && !error && <div>Đang tải…</div>}
      {items && (
        <>
          <table className="st-table">
            <thead><tr><th>Tham số</th><th>Giá trị</th><th>Khoảng cho phép</th><th>Mặc định</th><th /></tr></thead>
            <tbody>
              {items.map((s) => (
                <tr key={s.key} className={s.overridden ? "st-over" : ""} data-key={s.key}>
                  <td><b>{s.label}</b><div className="st-help">{s.help}</div></td>
                  <td className="st-val">
                    <input className="form-control" inputMode="numeric" aria-label={s.label} value={draft[s.key] ?? ""}
                      onChange={(e) => setDraft((d) => ({ ...d, [s.key]: e.target.value.replace(/[^0-9]/g, "") }))} />
                    <span>{s.unit}</span>
                  </td>
                  <td>{s.min} – {s.max}</td>
                  <td>{s.default}</td>
                  <td>{s.overridden && <Button size="sm" variant="outline-secondary" disabled={busy} onClick={() => resetOne(s)}>Về mặc định</Button>}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <div className="st-actions">
            <Button variant="primary" disabled={busy || !changed.length} onClick={save}>Lưu thay đổi{changed.length ? ` (${changed.length})` : ""}</Button>
            <Button variant="outline-secondary" disabled={busy || !changed.length} onClick={() => setDraft(Object.fromEntries(items.map((s) => [s.key, String(s.value)])))}>Hoàn tác nhập</Button>
          </div>
        </>
      )}
    </div>
  );
}
