import React, { useCallback, useEffect, useState } from "react";
import { useSelector } from "react-redux";
import { toast } from "react-toastify";
import { Button } from "react-bootstrap";
import { RotateCcw, Save, SlidersHorizontal } from "lucide-react";
import axios from "../../../axios";
import "./SettingsManage.scss";
import { tr } from "../../../utils/tr";
import { SETTING_EN, UNIT_EN } from "./settingsEnglish";

/** Gọi API cấu hình và chuẩn hoá kết quả (backend trả HTTP 4xx kèm errMessage nên axios reject). */
const call = async (request) => {
  try {
    const res = await request();
    if (res && res.errCode === 0) return { ok: true, data: res.data };
    return { ok: false, message: (res && res.errMessage) || tr("Có lỗi xảy ra", "Something went wrong") };
  } catch (e) {
    const body = e && e.response && e.response.data;
    return {
      ok: false,
      message: (body && body.errMessage) || tr("Không kết nối được máy chủ", "Cannot reach the server"),
    };
  }
};

const labelOf = (s) => tr(s.label, (SETTING_EN[s.key] || [s.label])[0]);
const helpOf = (s) => tr(s.help, (SETTING_EN[s.key] || [s.label, s.help])[1]);
const unitOf = (s) => tr(s.unit, UNIT_EN[s.unit] || s.unit);

/** Cấu hình vận hành hàng đợi: /system/settings (cần quyền settings:manage). */
export default function SettingsManage() {
  useSelector((state) => state.app.language); // vẽ lại khi đổi VI/EN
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
        toast.warn(tr(`${labelOf(s)}: phải là số nguyên`, `${labelOf(s)}: must be a whole number`));
        return;
      }
      if (n < s.min || n > s.max) {
        toast.warn(tr(`${labelOf(s)}: phải từ ${s.min} đến ${s.max} ${unitOf(s)}`, `${labelOf(s)}: must be between ${s.min} and ${s.max} ${unitOf(s)}`));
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
    toast.success(tr("Đã lưu cấu hình, có hiệu lực ngay", "Settings saved and applied immediately"));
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
    toast.success(tr(`Đã đưa "${labelOf(s)}" về mặc định`, `"${labelOf(s)}" restored to default`));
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
            <h2>{tr("Cấu hình vận hành hàng đợi", "Queue operation settings")}</h2>
            <p className="st-note">
              {tr("Thay đổi có hiệu lực ngay cho các ca mới và được ghi vào nhật ký thao tác. Giá trị lệch mặc định được đánh dấu nổi bật.", "Changes apply immediately to new visits and are recorded in the activity log. Values that differ from the default are highlighted.")}
            </p>
          </div>
        </div>

        <div className="st-header-actions">
          <span className={`st-status-pill ${changed.length ? "is-dirty" : ""}`}>
            {changed.length
              ? tr(`${changed.length} thay đổi chưa lưu`, `${changed.length} unsaved change(s)`)
              : tr("Đã đồng bộ", "Up to date")}
          </span>
          <Button
            variant="outline-secondary"
            disabled={busy || !changed.length}
            onClick={resetDraft}
          >
            <RotateCcw size={14} />
            <span>{tr("Hoàn tác nhập", "Discard edits")}</span>
          </Button>
          <Button
            variant="primary"
            disabled={busy || !changed.length}
            onClick={save}
          >
            <Save size={14} />
            <span>
              {tr("Lưu thay đổi", "Save changes")}{changed.length ? ` (${changed.length})` : ""}
            </span>
          </Button>
        </div>
      </div>

      {error && (
        <div className="st-error" role="alert">
          {error}
        </div>
      )}

      {!items && !error && <div className="st-loading">{tr("Đang tải cấu hình…", "Loading settings…")}</div>}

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
                    <b>{labelOf(s)}</b>
                    {s.overridden && (
                      <span className="st-over-badge">{tr("Đã tùy chỉnh", "Customised")}</span>
                    )}
                  </div>
                  <div className="st-help">{helpOf(s)}</div>
                  <div className="st-meta-row">
                    <span>
                      {tr("Khoảng cho phép:", "Allowed range:")}{" "}<strong>{s.min} – {s.max}</strong>
                    </span>
                    <span className="dot">•</span>
                    <span>
                      {tr("Mặc định:", "Default:")}{" "}<strong>{s.default} {unitOf(s)}</strong>
                    </span>
                  </div>
                </div>

                <div className="st-item-control">
                  <div className="st-val">
                    <input
                      className="form-control"
                      inputMode="numeric"
                      aria-label={labelOf(s)}
                      value={draft[s.key] ?? ""}
                      onChange={(e) =>
                        setDraft((d) => ({
                          ...d,
                          [s.key]: e.target.value.replace(/[^0-9]/g, ""),
                        }))
                      }
                    />
                    <span className="st-unit">{unitOf(s)}</span>
                  </div>
                  {s.overridden && (
                    <Button
                      size="sm"
                      variant="outline-secondary"
                      disabled={busy}
                      onClick={() => resetOne(s)}
                    >
                      {tr("Về mặc định", "Restore default")}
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
