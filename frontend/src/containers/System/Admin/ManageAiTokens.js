import { showConfirm } from "../../../components/dialog/dialog";
import { useSelector } from "react-redux";
import React, { useCallback, useEffect, useState } from "react";
import { toast } from "react-toastify";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  KeyRound,
  Layers,
  MessageSquareHeart,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  ThumbsDown,
  ThumbsUp,
  Trash2,
  Zap,
} from "lucide-react";
import axios from "../../../axios";
import "./ManageAiTokens.scss";
import { tr } from "../../../utils/tr";

const MODEL_OPTIONS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
];

const STATUS_META = {
  ACTIVE: { get label() { return tr("Hoạt động", "Active"); }, cls: "is-active" },
  COOLDOWN: { get label() { return tr("Tạm nghỉ (429)", "Paused (429)"); }, cls: "is-cooldown" },
  EXHAUSTED: { get label() { return tr("Hết quota ngày", "Daily quota used up"); }, cls: "is-exhausted" },
  INVALID: { get label() { return tr("Hết hạn / Lỗi key", "Expired / key error"); }, cls: "is-invalid" },
  DISABLED: { get label() { return tr("Đã tắt", "Disabled"); }, cls: "is-disabled" },
};

const fmtTime = (iso) => {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString("vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    day: "2-digit",
    month: "2-digit",
  });
};

export default function ManageAiTokens() {
  useSelector((state) => state.app.language); // vẽ lại khi đổi VI/EN
  const [activeTab, setActiveTab] = useState("keys"); // keys | feedback
  const [keys, setKeys] = useState([]);
  const [summary, setSummary] = useState({
    total: 0,
    active: 0,
    cooldown: 0,
    exhausted: 0,
    invalid: 0,
    disabled: 0,
    envFallbackConfigured: false,
  });
  const [feedbackStats, setFeedbackStats] = useState(null);
  const [loading, setLoading] = useState(false);
  const [testingId, setTestingId] = useState(null);

  // Add mode: single | bulk
  const [addMode, setAddMode] = useState("single");
  const [label, setLabel] = useState("");
  const [apiKey, setApiKey] = useState("");
  const [modelName, setModelName] = useState("gemini-3.5-flash-lite");
  const [priority, setPriority] = useState(100);
  const [bulkText, setBulkText] = useState("");
  const [saving, setSaving] = useState(false);

  const loadKeys = useCallback(async () => {
    setLoading(true);
    try {
      const res = await axios.get("/api/admin/ai-keys");
      if (res && res.errCode === 0 && res.data) {
        setKeys(res.data.items || []);
        if (res.data.summary) setSummary(res.data.summary);
      }
    } catch (e) {
      toast.error(tr("Không tải được danh sách API token", "Could not load the API token list"));
    } finally {
      setLoading(false);
    }
  }, []);

  const loadFeedback = useCallback(async () => {
    try {
      const res = await axios.get("/api/admin/chatbot/feedback-stats");
      if (res && res.errCode === 0 && res.data) {
        setFeedbackStats(res.data);
      }
    } catch (_) {
      // ignore
    }
  }, []);

  useEffect(() => {
    loadKeys();
    loadFeedback();
  }, [loadKeys, loadFeedback]);

  const handleAddSingle = async (e) => {
    e.preventDefault();
    if (!apiKey.trim() || apiKey.trim().length < 10) {
      toast.warn(tr("Vui lòng nhập Gemini API key hợp lệ", "Please enter a valid Gemini API key"));
      return;
    }
    setSaving(true);
    try {
      const res = await axios.post("/api/admin/ai-keys", {
        label: label.trim() || undefined,
        apiKey: apiKey.trim(),
        provider: "GEMINI",
        modelName,
        priority: Number(priority) || 100,
      });
      if (res && res.errCode === 0) {
        toast.success(tr("Đã thêm API token vào kho xoay vòng (đã mã hóa AES-256)", "API token added to the rotation pool (encrypted with AES-256)"));
        setLabel("");
        setApiKey("");
        loadKeys();
      } else {
        toast.error((res && res.errMessage) || tr("Thêm token thất bại", "Could not add the token"));
      }
    } catch (err) {
      toast.error(tr("Không thể thêm API token", "Could not add the API token"));
    } finally {
      setSaving(false);
    }
  };

  const handleAddBulk = async (e) => {
    e.preventDefault();
    const lines = bulkText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter((l) => l.length >= 10);
    if (!lines.length) {
      toast.warn(tr("Hãy dán ít nhất 1 API key (mỗi key một dòng)", "Paste at least 1 API key (one per line)"));
      return;
    }
    setSaving(true);
    try {
      const parsed = lines.map((line, idx) => {
        if (line.includes("|")) {
          const [lbl, k] = line.split("|").map((s) => s.trim());
          return { label: lbl, apiKey: k, priority: 100 + idx * 10 };
        }
        return { apiKey: line, priority: 100 + idx * 10 };
      });
      const res = await axios.post("/api/admin/ai-keys/bulk", {
        keys: parsed,
        provider: "GEMINI",
        modelName,
      });
      if (res && res.errCode === 0) {
        const count = Array.isArray(res.data) ? res.data.length : lines.length;
        toast.success(tr(`Đã nhập ${count} API token vào kho xoay vòng tự động!`, `Imported ${count} API tokens into the rotation pool!`));
        setBulkText("");
        loadKeys();
      } else {
        toast.error((res && res.errMessage) || tr("Nhập hàng loạt thất bại", "Bulk import failed"));
      }
    } catch (_) {
      toast.error(tr("Lỗi khi nhập danh sách token", "Error while importing the token list"));
    } finally {
      setSaving(false);
    }
  };

  const handleTestKey = async (item) => {
    setTestingId(item.id);
    try {
      const res = await axios.post(`/api/admin/ai-keys/${item.id}/test`);
      if (res && res.errCode === 0 && res.data) {
        if (res.data.ok) {
          toast.success(tr(`Key "${item.label}" hoạt động tốt (${res.data.latencyMs}ms)`, `Key "${item.label}" works (${res.data.latencyMs}ms)`));
        } else {
          toast.error(tr(`Key "${item.label}" lỗi: ${res.data.error || "Không hợp lệ"}`, `Key "${item.label}" failed: ${res.data.error || "Invalid"}`));
        }
        loadKeys();
      }
    } catch (_) {
      toast.error(tr("Không kiểm tra được key lúc này", "Cannot test the key right now"));
    } finally {
      setTestingId(null);
    }
  };

  const handleResetKey = async (item) => {
    try {
      const res = await axios.post(`/api/admin/ai-keys/${item.id}/reset`);
      if (res && res.errCode === 0) {
        toast.success(tr(`Đã khôi phục trạng thái ACTIVE cho "${item.label}"`, `"${item.label}" set back to ACTIVE`));
        loadKeys();
      }
    } catch (_) {
      toast.error(tr("Khôi phục key thất bại", "Could not restore the key"));
    }
  };

  const handleToggleDisable = async (item) => {
    const nextStatus = item.status === "DISABLED" ? "ACTIVE" : "DISABLED";
    try {
      const res = await axios.put(`/api/admin/ai-keys/${item.id}`, {
        status: nextStatus,
      });
      if (res && res.errCode === 0) {
        toast.info(
          nextStatus === "ACTIVE"
            ? tr(`Đã bật lại "${item.label}"`, `"${item.label}" enabled again`)
            : tr(`Đã tạm tắt "${item.label}"`, `"${item.label}" temporarily disabled`)
        );
        loadKeys();
      }
    } catch (_) {
      toast.error(tr("Cập nhật trạng thái thất bại", "Could not update the status"));
    }
  };

  const handleDeleteKey = async (item) => {
    if (!(await showConfirm(tr(`Xác nhận xóa API token "${item.label}" (${item.keyMasked})?`, `Delete API token "${item.label}" (${item.keyMasked})?`), { danger: true }))) {
      return;
    }
    try {
      const res = await axios.delete(`/api/admin/ai-keys/${item.id}`);
      if (res && res.errCode === 0) {
        toast.success(tr("Đã xóa API token", "API token deleted"));
        loadKeys();
      }
    } catch (_) {
      toast.error(tr("Xóa token thất bại", "Could not delete the token"));
    }
  };

  return (
    <div className="ait-page">
      {/* Header Card */}
      <div className="ait-head-card">
        <div className="ait-head-left">
          <div className="ait-head-icon">
            <KeyRound size={22} strokeWidth={2} />
          </div>
          <div>
            <h2>{tr("Quản lý AI Token & Xoay vòng tự động", "AI tokens & automatic rotation")}</h2>
            <p>
              {tr("Lưu trữ nhiều Gemini API Key mã hóa AES-256-GCM; tự động xoay sang key khỏe khi gặp lỗi 429 hoặc hết hạn mà không gián đoạn người bệnh.", "Stores several Gemini API keys encrypted with AES-256-GCM; switches to a healthy key on a 429 or expiry without interrupting patients.")}
            </p>
          </div>
        </div>

        <div className="ait-head-right">
          <div className="ait-tabs">
            <button
              type="button"
              className={activeTab === "keys" ? "active" : ""}
              onClick={() => setActiveTab("keys")}
            >
              Kho API Token ({summary.total})
            </button>
            <button
              type="button"
              className={activeTab === "feedback" ? "active" : ""}
              onClick={() => setActiveTab("feedback")}
            >
              {tr("Đánh giá Chatbot (", "Chatbot ratings (")}{feedbackStats ? feedbackStats.total : 0})
            </button>
          </div>
          <button
            type="button"
            className="ait-refresh-btn"
            onClick={() => {
              loadKeys();
              loadFeedback();
            }}
            disabled={loading}
          >
            <RefreshCw size={15} className={loading ? "ait-spin" : ""} />
            <span>{tr("Làm mới", "Refresh")}</span>
          </button>
        </div>
      </div>

      {activeTab === "keys" ? (
        <>
          {/* 4 KPI Cards */}
          <div className="ait-kpi-grid">
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-teal">
                <Layers size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Tổng API Token trong kho", "API tokens in the pool")}</div>
                <div className="ait-kpi-val">{summary.total}</div>
              </div>
            </div>

            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-green">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Đang sẵn sàng xoay vòng", "Ready to rotate")}</div>
                <div className="ait-kpi-val is-green">{summary.active}</div>
              </div>
            </div>

            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-amber">
                <Clock size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Tạm nghỉ (429 / Hết quota ngày)", "Paused (429 / daily quota)")}</div>
                <div className="ait-kpi-val is-amber">
                  {summary.cooldown + summary.exhausted}
                </div>
              </div>
            </div>

            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-red">
                <AlertTriangle size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Lỗi / Hết hạn / Đã tắt", "Errors / expired / disabled")}</div>
                <div className="ait-kpi-val is-red">
                  {summary.invalid + summary.disabled}
                </div>
              </div>
            </div>
          </div>

          <div className="ait-workspace">
            {/* Left: Add Token Form */}
            <div className="ait-form-card">
              <div className="ait-card-head">
                <h3>{tr("Thêm API Token vào kho", "Add an API token to the pool")}</h3>
                <div className="ait-mode-switch">
                  <button
                    type="button"
                    className={addMode === "single" ? "active" : ""}
                    onClick={() => setAddMode("single")}
                  >
                    {tr("Thêm từng key", "Add one key")}
                  </button>
                  <button
                    type="button"
                    className={addMode === "bulk" ? "active" : ""}
                    onClick={() => setAddMode("bulk")}
                  >
                    {tr("Nhập hàng loạt", "Bulk import")}
                  </button>
                </div>
              </div>

              {addMode === "single" ? (
                <form onSubmit={handleAddSingle} className="ait-form">
                  <label>
                    <span>{tr("Tên gợi nhớ", "Friendly name")}</span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder={tr("VD: Gemini Key #1 (Gmail chính)", "e.g. Gemini Key #1 (main Gmail)")}
                      value={label}
                      onChange={(e) => setLabel(e.target.value)}
                    />
                  </label>
                  <label>
                    <span>API Key *</span>
                    <input
                      type="password"
                      className="form-control"
                      placeholder="AIzaSy..."
                      value={apiKey}
                      onChange={(e) => setApiKey(e.target.value)}
                      autoComplete="off"
                    />
                  </label>
                  <div className="ait-form-row-2">
                    <label>
                      <span>{tr("Model mặc định", "Default model")}</span>
                      <select
                        className="form-control"
                        value={modelName}
                        onChange={(e) => setModelName(e.target.value)}
                      >
                        {MODEL_OPTIONS.map((m) => (
                          <option key={m} value={m}>
                            {m}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      <span>{tr("Độ ưu tiên (nhỏ chạy trước)", "Priority (lower runs first)")}</span>
                      <input
                        type="number"
                        className="form-control"
                        value={priority}
                        onChange={(e) => setPriority(e.target.value)}
                      />
                    </label>
                  </div>
                  <button type="submit" className="btn btn-primary ait-submit" disabled={saving}>
                    <Plus size={16} />
                    <span>{saving ? tr("Đang mã hóa & lưu...", "Encrypting & saving...") : tr("Thêm vào kho xoay vòng", "Add to the rotation pool")}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddBulk} className="ait-form">
                  <label>
                    <span>{tr("Model áp dụng chung", "Model for all keys")}</span>
                    <select
                      className="form-control"
                      value={modelName}
                      onChange={(e) => setModelName(e.target.value)}
                    >
                      {MODEL_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>{tr("Danh sách API Key (mỗi key 1 dòng, hỗ trợ dạng Tên | Key)", "API key list (one per line, Name | Key also supported)")}</span>
                    <textarea
                      className="form-control ait-bulk-area"
                      rows={6}
                      placeholder={"Key Gmail 1 | AIzaSy...\nKey Gmail 2 | AIzaSy...\nAIzaSy..."}
                      value={bulkText}
                      onChange={(e) => setBulkText(e.target.value)}
                    />
                  </label>
                  <button type="submit" className="btn btn-primary ait-submit" disabled={saving}>
                    <Plus size={16} />
                    <span>{saving ? tr("Đang nhập hàng loạt...", "Importing...") : tr("Nhập tất cả vào kho", "Import all into the pool")}</span>
                  </button>
                </form>
              )}

              <div className="ait-security-note">
                <ShieldCheck size={16} />
                <span>
                  {tr("Key được mã hóa", "Keys are encrypted with")}{" "}<b>AES-256-GCM</b>{" "}{tr("trên server, không bao giờ gửi lại dạng thô về trình duyệt.", "on the server and never sent back to the browser in plain form.")}
                  {summary.envFallbackConfigured
                    ? tr(" Đã có thêm GEMINI_API_KEY dự phòng trong .env.", " A fallback GEMINI_API_KEY is also set in .env.")
                    : tr(" Nếu kho hết key, Chatbot tự động chuyển sang tầng dự phòng NLP + DB nội bộ.", " If the pool runs out of keys, the chatbot falls back to the internal NLP + database layer.")}
                </span>
              </div>
            </div>

            {/* Right: Token Pool Table */}
            <div className="ait-table-card">
              <div className="ait-card-head">
                <h3>{tr("Danh sách Token đang xoay vòng", "Tokens in rotation")}</h3>
                <span className="ait-rot-hint">
                  {tr("Thứ tự xoay: Ưu tiên thấp → ít dùng gần nhất (LRU)", "Rotation order: lowest priority → least recently used (LRU)")}
                </span>
              </div>

              {keys.length === 0 ? (
                <div className="ait-empty">
                  <KeyRound size={28} />
                  <h4>{tr("Chưa có API Token nào trong kho", "No API token in the pool")}</h4>
                  <p>
                    {tr("Hãy nhập sẵn nhiều Gemini API Key ở cột bên trái để hệ thống tự động xoay vòng khi hết hạn mức 429.", "Add several Gemini API keys on the left so the system can rotate when one hits the 429 limit.")}
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="ait-table">
                    <thead>
                      <tr>
                        <th>{tr("Tên & Key (đã ẩn)", "Name & key (hidden)")}</th>
                        <th>{tr("Model / Ưu tiên", "Model / priority")}</th>
                        <th>{tr("Trạng thái", "Status")}</th>
                        <th>{tr("Thống kê", "Statistics")}</th>
                        <th style={{ textAlign: "right" }}>{tr("Thao tác", "Actions")}</th>
                      </tr>
                    </thead>
                    <tbody>
                      {keys.map((k) => {
                        const meta = STATUS_META[k.status] || STATUS_META.ACTIVE;
                        return (
                          <tr key={k.id}>
                            <td>
                              <div className="ait-key-label">{k.label}</div>
                              <code className="ait-key-mask">{k.keyMasked}</code>
                              {k.lastError && (
                                <div className="ait-key-err" title={k.lastError}>
                                  {k.lastError}
                                </div>
                              )}
                            </td>
                            <td>
                              <div className="ait-model-tag">{k.modelName}</div>
                              <div className="ait-sub">{tr("Ưu tiên:", "Priority:")}{" "}{k.priority}</div>
                            </td>
                            <td>
                              <span className={`ait-status-pill ${meta.cls}`}>
                                {meta.label}
                              </span>
                              {k.cooldownUntil && (
                                <div className="ait-sub">
                                  {tr("Mở lại:", "Reopens:")}{" "}{fmtTime(k.cooldownUntil)}
                                </div>
                              )}
                            </td>
                            <td>
                              <div className="ait-stat-line">
                                <b>{k.successCount}</b> OK / <span>{k.errorCount}</span>{" "}{tr("lỗi", "errors")}
                              </div>
                              <div className="ait-sub">
                                {tr("Dùng cuối:", "Last used:")}{" "}{fmtTime(k.lastUsedAt)}
                              </div>
                            </td>
                            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                              <button
                                type="button"
                                className="ait-icon-btn is-teal"
                                title={tr("Kiểm tra kết nối key", "Test the key")}
                                disabled={testingId === k.id}
                                onClick={() => handleTestKey(k)}
                              >
                                <Zap size={14} />
                              </button>
                              {k.status !== "ACTIVE" && k.status !== "DISABLED" && (
                                <button
                                  type="button"
                                  className="ait-icon-btn"
                                  title={tr("Khôi phục trạng thái ACTIVE", "Restore ACTIVE status")}
                                  onClick={() => handleResetKey(k)}
                                >
                                  <RotateCcw size={14} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="ait-icon-btn"
                                title={k.status === "DISABLED" ? tr("Bật lại", "Enable") : tr("Tạm tắt", "Pause")}
                                onClick={() => handleToggleDisable(k)}
                              >
                                <Power size={14} />
                              </button>
                              <button
                                type="button"
                                className="ait-icon-btn is-danger"
                                title={tr("Xóa token", "Delete token")}
                                onClick={() => handleDeleteKey(k)}
                              >
                                <Trash2 size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="ait-feedback-panel">
          <div className="ait-kpi-grid">
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-teal">
                <MessageSquareHeart size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Tổng lượt đánh giá Chatbot", "Total chatbot ratings")}</div>
                <div className="ait-kpi-val">{feedbackStats ? feedbackStats.total : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-green">
                <ThumbsUp size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Hài lòng (👍)", "Helpful (👍)")}</div>
                <div className="ait-kpi-val is-green">{feedbackStats ? feedbackStats.likes : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-red">
                <ThumbsDown size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Chưa hài lòng (👎)", "Not helpful (👎)")}</div>
                <div className="ait-kpi-val is-red">{feedbackStats ? feedbackStats.dislikes : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-teal">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">{tr("Tỉ lệ hài lòng", "Satisfaction rate")}</div>
                <div className="ait-kpi-val is-green">
                  {feedbackStats ? `${feedbackStats.satisfactionPct}%` : "100%"}
                </div>
              </div>
            </div>
          </div>

          <div className="ait-table-card">
            <div className="ait-card-head">
              <h3>{tr("Phản hồi gần đây của bệnh nhân", "Recent patient feedback")}</h3>
            </div>
            {!feedbackStats || !feedbackStats.recent || feedbackStats.recent.length === 0 ? (
              <div className="ait-empty">
                <MessageSquareHeart size={28} />
                <h4>{tr("Chưa có phản hồi nào", "No feedback yet")}</h4>
                <p>{tr("Khi bệnh nhân bấm 👍 hoặc 👎 trong Trợ lý AI Life Care, dữ liệu sẽ hiển thị tại đây.", "When patients press 👍 or 👎 in the Life Care AI assistant, the data appears here.")}</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="ait-table">
                  <thead>
                    <tr>
                      <th style={{ width: "110px" }}>{tr("Đánh giá", "Rating")}</th>
                      <th>{tr("Câu hỏi bệnh nhân", "Patient question")}</th>
                      <th>{tr("Phản hồi AI", "AI reply")}</th>
                      <th style={{ width: "150px" }}>{tr("Model / Thời gian", "Model / time")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackStats.recent.map((fb) => (
                      <tr key={fb.id}>
                        <td>
                          <span className={`ait-status-pill ${Number(fb.rating) >= 1 ? "is-active" : "is-invalid"}`}>
                            {Number(fb.rating) >= 1 ? tr("Hài lòng", "Helpful") : tr("Chưa đạt", "Not helpful")}
                          </span>
                        </td>
                        <td>{fb.userMessage || "—"}</td>
                        <td className="ait-fb-bot">{(fb.botMessage || "").slice(0, 160)}</td>
                        <td>
                          <div className="ait-model-tag">{fb.modelUsed || "—"}</div>
                          <div className="ait-sub">{fmtTime(fb.createdAt)}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
