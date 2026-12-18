import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "react-bootstrap";
import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";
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
    return {
      ok: false,
      message: (body && body.errMessage) || "Không kết nối được máy chủ",
    };
  }
};

/** Cấu hình vận hành hàng đợi: /system/settings (cần quyền settings:manage). */
export default function SettingsManage() {
  const [items, setItems] = useState(null);
  const [draft, setDraft] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const r = await call(() => axios.get("/api/settings"));
    if (!r.ok) {
      setError(r.message);
      return;
    }
    setError("");
    setItems(r.data.settings);
    setDraft(
      Object.fromEntries(r.data.settings.map((s) => [s.key, String(s.value)]))
    );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const changed = items
    ? items.filter((s) => draft[s.key] !== String(s.value))
    : [];

  const save = async () => {
    if (!changed.length || busy) return;
    const changes = {};
    for (const s of changed) {
      const n = Number(draft[s.key]);
      if (draft[s.key].trim() === "" || !Number.isInteger(n)) {
        toast.warn(`${s.label}: phải là số nguyên`);
        return;
      }
      if (n < s.min || n > s.max) {
        toast.warn(`${s.label}: phải từ ${s.min} đến ${s.max} ${s.unit}`);
        return;
      }
      changes[s.key] = n;
    }
    setBusy(true);
    const r = await call(() => axios.put("/api/settings", { changes }));
    setBusy(false);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    toast.success("Đã lưu cấu hình, có hiệu lực ngay");
    load();
  };

  const resetOne = async (s) => {
    if (busy) return;
    setBusy(true);
    const r = await call(() =>
      axios.put("/api/settings", { changes: { [s.key]: null } })
    );
    setBusy(false);
    if (!r.ok) {
      toast.error(r.message);
      return;
    }
    toast.success(`Đã đưa "${s.label}" về mặc định`);
    load();
  };

  const resetDraft = () => {
    if (!items) return;
    setDraft(Object.fromEntries(items.map((s) => [s.key, String(s.value)])));
  };

  return (
    <div className="st-page">
      <div className="st-header-card">
        <div className="st-header-left">
          <div className="st-header-icon">
            <SlidersHorizontal size={22} />
          </div>
          <div>
            <h2>Cấu hình vận hành hàng đợi</h2>
            <p className="st-note">
              Thay đổi có hiệu lực ngay cho các ca mới và được ghi vào nhật ký
              thao tác. Giá trị lệch mặc định được đánh dấu nổi bật.
            </p>
          </div>
        </div>

        <div className="st-header-actions">
          <span className={`st-status-pill ${changed.length ? "is-dirty" : ""}`}>
            {changed.length
              ? `${changed.length} thay đổi chưa lưu`
              : "Đã đồng bộ"}
          </span>
          <Button
            variant="outline-secondary"
            disabled={busy || !changed.length}
            onClick={resetDraft}
          >
            <RotateCcw size={14} />
            <span>Hoàn tác nhập</span>
          </Button>
          <Button
            variant="primary"
            disabled={busy || !changed.length}
            onClick={save}
          >
            <Save size={14} />
            <span>
              Lưu thay đổi{changed.length ? ` (${changed.length})` : ""}
            </span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="st-error" role="alert">
          {error}
        </div>
      )}

      {!items && !error && <div className="st-loading">Đang tải cấu hình…</div>}

      {items && (
        <div className="st-grid">
          {items.map((s) => {
            const isEdited = draft[s.key] !== String(s.value);
            return (
              <div
                key={s.key}
                data-key={s.key}
                className={`st-item-card ${s.overridden ? "st-over" : ""} ${
                  isEdited ? "st-edited" : ""
                }`}
              >
                <div className="st-item-main">
                  <div className="st-item-title-row">
                    <b>{s.label}</b>
                    {s.overridden && (
                      <span className="st-over-badge">Đã tùy chỉnh</span>
                    )}
                  </div>
                  <div className="st-help">{s.help}</div>
                  <div className="st-meta-row">
                    <span>
                      Khoảng cho phép: <strong>{s.min} – {s.max}</strong>
                    </span>
                    <span className="dot">•</span>
                    <span>
                      Mặc định: <strong>{s.default} {s.unit}</strong>
                    </span>
                  </div>
                </div>

                <div className="st-item-control">
                  <div className="st-val">
                    <input
                      className="form-control"
                      inputMode="numeric"
                      aria-label={s.label}
                      value={draft[s.key] ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          [s.key]: e.target.value.replace(/[^0-9]/g, ""),
                        }))
                      }
                    />
                    <span className="st-unit">{s.unit}</span>
                  </div>
                  {s.overridden && (
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={busy}
                      onClick={() => resetOne(s)}
                    >
                      Về mặc định
                    </Button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
