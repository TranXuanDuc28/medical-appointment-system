import { showConfirm } from "../../../components/dialog/dialog";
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

const MODEL_OPTIONS = [
  "gemini-3.5-flash-lite",
  "gemini-3.1-flash-lite",
  "gemini-2.5-flash-lite",
  "gemini-2.5-flash",
];

const STATUS_META = {
  ACTIVE: { label: "Hoạt động", cls: "is-active" },
  COOLDOWN: { label: "Tạm nghỉ (429)", cls: "is-cooldown" },
  EXHAUSTED: { label: "Hết quota ngày", cls: "is-exhausted" },
  INVALID: { label: "Hết hạn / Lỗi key", cls: "is-invalid" },
  DISABLED: { label: "Đã tắt", cls: "is-disabled" },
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
      toast.error("Không tải được danh sách API token");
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
      toast.warn("Vui lòng nhập Gemini API key hợp lệ");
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
        toast.success("Đã thêm API token vào kho xoay vòng (đã mã hóa AES-256)");
        setLabel("");
        setApiKey("");
        loadKeys();
      } else {
        toast.error((res && res.errMessage) || "Thêm token thất bại");
      }
    } catch (err) {
      toast.error("Không thể thêm API token");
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
      toast.warn("Hãy dán ít nhất 1 API key (mỗi key một dòng)");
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
        toast.success(`Đã nhập ${count} API token vào kho xoay vòng tự động!`);
        setBulkText("");
        loadKeys();
      } else {
        toast.error((res && res.errMessage) || "Nhập hàng loạt thất bại");
      }
    } catch (_) {
      toast.error("Lỗi khi nhập danh sách token");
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
          toast.success(`Key "${item.label}" hoạt động tốt (${res.data.latencyMs}ms)`);
        } else {
          toast.error(`Key "${item.label}" lỗi: ${res.data.error || "Không hợp lệ"}`);
        }
        loadKeys();
      }
    } catch (_) {
      toast.error("Không kiểm tra được key lúc này");
    } finally {
      setTestingId(null);
    }
  };

  const handleResetKey = async (item) => {
    try {
      const res = await axios.post(`/api/admin/ai-keys/${item.id}/reset`);
      if (res && res.errCode === 0) {
        toast.success(`Đã khôi phục trạng thái ACTIVE cho "${item.label}"`);
        loadKeys();
      }
    } catch (_) {
      toast.error("Khôi phục key thất bại");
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
            ? `Đã bật lại "${item.label}"`
            : `Đã tạm tắt "${item.label}"`
        );
        loadKeys();
      }
    } catch (_) {
      toast.error("Cập nhật trạng thái thất bại");
    }
  };

  const handleDeleteKey = async (item) => {
    if (!(await showConfirm(`Xác nhận xóa API token "${item.label}" (${item.keyMasked})?`, { danger: true }))) {
      return;
    }
    try {
      const res = await axios.delete(`/api/admin/ai-keys/${item.id}`);
      if (res && res.errCode === 0) {
        toast.success("Đã xóa API token");
        loadKeys();
      }
    } catch (_) {
      toast.error("Xóa token thất bại");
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
            <h2>Quản lý AI Token & Xoay vòng tự động</h2>
            <p>
              Lưu trữ nhiều Gemini API Key mã hóa AES-256-GCM; tự động xoay sang key khỏe khi gặp lỗi 429 hoặc hết hạn mà không gián đoạn người bệnh.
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
              Đánh giá Chatbot ({feedbackStats ? feedbackStats.total : 0})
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
            <span>Làm mới</span>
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
                <div className="ait-kpi-label">Tổng API Token trong kho</div>
                <div className="ait-kpi-val">{summary.total}</div>
              </div>
            </div>

            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-green">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">Đang sẵn sàng xoay vòng</div>
                <div className="ait-kpi-val is-green">{summary.active}</div>
              </div>
            </div>

            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-amber">
                <Clock size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">Tạm nghỉ (429 / Hết quota ngày)</div>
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
                <div className="ait-kpi-label">Lỗi / Hết hạn / Đã tắt</div>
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
                <h3>Thêm API Token vào kho</h3>
                <div className="ait-mode-switch">
                  <button
                    type="button"
                    className={addMode === "single" ? "active" : ""}
                    onClick={() => setAddMode("single")}
                  >
                    Thêm từng key
                  </button>
                  <button
                    type="button"
                    className={addMode === "bulk" ? "active" : ""}
                    onClick={() => setAddMode("bulk")}
                  >
                    Nhập hàng loạt
                  </button>
                </div>
              </div>

              {addMode === "single" ? (
                <form onSubmit={handleAddSingle} className="ait-form">
                  <label>
                    <span>Tên gợi nhớ</span>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="VD: Gemini Key #1 (Gmail chính)"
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
                      <span>Model mặc định</span>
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
                      <span>Độ ưu tiên (nhỏ chạy trước)</span>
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
                    <span>{saving ? "Đang mã hóa & lưu..." : "Thêm vào kho xoay vòng"}</span>
                  </button>
                </form>
              ) : (
                <form onSubmit={handleAddBulk} className="ait-form">
                  <label>
                    <span>Model áp dụng chung</span>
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
                    <span>Danh sách API Key (mỗi key 1 dòng, hỗ trợ dạng Tên | Key)</span>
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
                    <span>{saving ? "Đang nhập hàng loạt..." : "Nhập tất cả vào kho"}</span>
                  </button>
                </form>
              )}

              <div className="ait-security-note">
                <ShieldCheck size={16} />
                <span>
                  Key được mã hóa <b>AES-256-GCM</b> trên server, không bao giờ gửi lại dạng thô về trình duyệt.
                  {summary.envFallbackConfigured
                    ? " Đã có thêm GEMINI_API_KEY dự phòng trong .env."
                    : " Nếu kho hết key, Chatbot tự động chuyển sang tầng dự phòng NLP + DB nội bộ."}
                </span>
              </div>
            </div>

            {/* Right: Token Pool Table */}
            <div className="ait-table-card">
              <div className="ait-card-head">
                <h3>Danh sách Token đang xoay vòng</h3>
                <span className="ait-rot-hint">
                  Thứ tự xoay: Ưu tiên thấp → ít dùng gần nhất (LRU)
                </span>
              </div>

              {keys.length === 0 ? (
                <div className="ait-empty">
                  <KeyRound size={28} />
                  <h4>Chưa có API Token nào trong kho</h4>
                  <p>
                    Hãy nhập sẵn nhiều Gemini API Key ở cột bên trái để hệ thống tự động xoay vòng khi hết hạn mức 429.
                  </p>
                </div>
              ) : (
                <div className="table-responsive">
                  <table className="ait-table">
                    <thead>
                      <tr>
                        <th>Tên & Key (đã ẩn)</th>
                        <th>Model / Ưu tiên</th>
                        <th>Trạng thái</th>
                        <th>Thống kê</th>
                        <th style={{ textAlign: "right" }}>Thao tác</th>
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
                              <div className="ait-sub">Ưu tiên: {k.priority}</div>
                            </td>
                            <td>
                              <span className={`ait-status-pill ${meta.cls}`}>
                                {meta.label}
                              </span>
                              {k.cooldownUntil && (
                                <div className="ait-sub">
                                  Mở lại: {fmtTime(k.cooldownUntil)}
                                </div>
                              )}
                            </td>
                            <td>
                              <div className="ait-stat-line">
                                <b>{k.successCount}</b> OK / <span>{k.errorCount}</span> lỗi
                              </div>
                              <div className="ait-sub">
                                Dùng cuối: {fmtTime(k.lastUsedAt)}
                              </div>
                            </td>
                            <td style={{ textAlign: "right", whiteSpace: "nowrap" }}>
                              <button
                                type="button"
                                className="ait-icon-btn is-teal"
                                title="Kiểm tra kết nối key"
                                disabled={testingId === k.id}
                                onClick={() => handleTestKey(k)}
                              >
                                <Zap size={14} />
                              </button>
                              {k.status !== "ACTIVE" && k.status !== "DISABLED" && (
                                <button
                                  type="button"
                                  className="ait-icon-btn"
                                  title="Khôi phục trạng thái ACTIVE"
                                  onClick={() => handleResetKey(k)}
                                >
                                  <RotateCcw size={14} />
                                </button>
                              )}
                              <button
                                type="button"
                                className="ait-icon-btn"
                                title={k.status === "DISABLED" ? "Bật lại" : "Tạm tắt"}
                                onClick={() => handleToggleDisable(k)}
                              >
                                <Power size={14} />
                              </button>
                              <button
                                type="button"
                                className="ait-icon-btn is-danger"
                                title="Xóa token"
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
                <div className="ait-kpi-label">Tổng lượt đánh giá Chatbot</div>
                <div className="ait-kpi-val">{feedbackStats ? feedbackStats.total : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-green">
                <ThumbsUp size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">Hài lòng (👍)</div>
                <div className="ait-kpi-val is-green">{feedbackStats ? feedbackStats.likes : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-red">
                <ThumbsDown size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">Chưa hài lòng (👎)</div>
                <div className="ait-kpi-val is-red">{feedbackStats ? feedbackStats.dislikes : 0}</div>
              </div>
            </div>
            <div className="ait-kpi-card">
              <div className="ait-kpi-ico is-teal">
                <CheckCircle2 size={20} />
              </div>
              <div>
                <div className="ait-kpi-label">Tỉ lệ hài lòng</div>
                <div className="ait-kpi-val is-green">
                  {feedbackStats ? `${feedbackStats.satisfactionPct}%` : "100%"}
                </div>
              </div>
            </div>
          </div>

          <div className="ait-table-card">
            <div className="ait-card-head">
              <h3>Phản hồi gần đây của bệnh nhân</h3>
            </div>
            {!feedbackStats || !feedbackStats.recent || feedbackStats.recent.length === 0 ? (
              <div className="ait-empty">
                <MessageSquareHeart size={28} />
                <h4>Chưa có phản hồi nào</h4>
                <p>Khi bệnh nhân bấm 👍 hoặc 👎 trong Trợ lý AI Life Care, dữ liệu sẽ hiển thị tại đây.</p>
              </div>
            ) : (
              <div className="table-responsive">
                <table className="ait-table">
                  <thead>
                    <tr>
                      <th style={{ width: "110px" }}>Đánh giá</th>
                      <th>Câu hỏi bệnh nhân</th>
                      <th>Phản hồi AI</th>
                      <th style={{ width: "150px" }}>Model / Thời gian</th>
                    </tr>
                  </thead>
                  <tbody>
                    {feedbackStats.recent.map((fb) => (
                      <tr key={fb.id}>
                        <td>
                          <span className={`ait-status-pill ${Number(fb.rating) >= 1 ? "is-active" : "is-invalid"}`}>
                            {Number(fb.rating) >= 1 ? "Hài lòng" : "Chưa đạt"}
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
