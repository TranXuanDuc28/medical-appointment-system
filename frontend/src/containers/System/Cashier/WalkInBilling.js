import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import {
  Banknote,
  CheckCircle2,
  Clock,
  CreditCard,
  Inbox,
  Phone,
  Receipt,
  RefreshCw,
  Search,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import queueApi from "../../../services/queueServices";
import { errorText, formatHm } from "../../Queue/queueUtils";
import "./WalkInBilling.scss";

const POLL_MS = 15000;
const METHODS = { CASH: "Tiền mặt", TRANSFER: "Chuyển khoản", CARD: "Thẻ" };
const money = (n) =>
  n === null || n === undefined
    ? "—"
    : `${Number(n).toLocaleString("vi-VN")} đ`;
const todayStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(
    2,
    "0"
  )}-${String(d.getDate()).padStart(2, "0")}`;
};

/** Thu tiền bệnh nhân vãng lai đã khám xong (không có lịch hẹn nên không nằm ở màn hình viện phí theo lịch hẹn): /system/walk-in-billing */
export default function WalkInBilling() {
  const [date, setDate] = useState(todayStr());
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState("");
  const [statusFilter, setStatusFilter] = useState("ALL"); // ALL | UNPAID | PAID
  const [target, setTarget] = useState(null); // vé đang thu tiền
  const [amount, setAmount] = useState("");
  const [method, setMethod] = useState("CASH");
  const loadingRef = useRef(false);

  const load = useCallback(
    async (manual = false) => {
      if (loadingRef.current) return;
      loadingRef.current = true;
      if (manual) setRefreshing(true);
      const res = await queueApi.walkInBills(date);
      loadingRef.current = false;
      if (manual) setRefreshing(false);
      if (res.ok) {
        setData(res.data);
        setError("");
      } else {
        setError(errorText(res));
      }
    },
    [date]
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    const t = setInterval(() => load(false), POLL_MS);
    return () => clearInterval(t);
  }, [load]);

  const open = (t) => {
    setTarget(t);
    setAmount(t.suggestedAmount ? String(t.suggestedAmount) : "");
    setMethod("CASH");
  };

  const submit = async () => {
    if (busy || !target) return;
    const value = Number(String(amount).replace(/[^\d]/g, ""));
    if (!value) {
      toast.warn("Cần nhập số tiền (số nguyên dương)");
      return;
    }
    setBusy(true);
    const res = await queueApi.billWalkIn(target.ticketId, {
      amount: value,
      method,
    });
    setBusy(false);
    if (res.ok) {
      toast.success(`Đã thu ${money(value)} – ${target.displayNo}`);
      setTarget(null);
    } else {
      toast.error(errorText(res));
    }
    load();
  };

  const items = useMemo(() => (data && Array.isArray(data.items) ? data.items : []), [data]);

  const stats = useMemo(() => {
    const total = items.length;
    const unpaid = data ? Number(data.unpaid || 0) : items.filter((t) => !t.paid).length;
    const paid = items.filter((t) => t.paid).length;
    const revenue = items
      .filter((t) => t.paid)
      .reduce((sum, t) => sum + (Number(t.amount) || 0), 0);
    return { total, unpaid, paid, revenue };
  }, [data, items]);

  const filteredItems = useMemo(() => {
    const q = searchKeyword.trim().toLowerCase();
    return items.filter((t) => {
      if (statusFilter === "UNPAID" && t.paid) return false;
      if (statusFilter === "PAID" && !t.paid) return false;
      if (!q) return true;
      return (
        String(t.displayNo || "").toLowerCase().includes(q) ||
        String(t.patientName || "").toLowerCase().includes(q) ||
        String(t.phone || "").toLowerCase().includes(q) ||
        String(t.doctorName || "").toLowerCase().includes(q) ||
        String(t.room?.name || "").toLowerCase().includes(q)
      );
    });
  }, [items, searchKeyword, statusFilter]);

  return (
    <div className="wb-page">
      {/* Header Card */}
      <div className="wb-head-card">
        <div className="wb-head-left">
          <div className="wb-head-icon">
            <Receipt size={22} strokeWidth={2} />
          </div>
          <div>
            <h2>Thu tiền bệnh nhân vãng lai</h2>
            <p className="wb-hint">
              Chỉ thu sau khi bác sĩ đã hoàn thành ca khám; mỗi bệnh nhân vãng lai một hóa đơn.
              Bệnh nhân có đặt lịch trước vẫn thu tại mục Quản lý viện phí.
            </p>
          </div>
        </div>

        <div className="wb-head-right">
          <input
            type="date"
            className="form-control wb-date"
            value={date}
            max={todayStr()}
            onChange={(e) => setDate(e.target.value || todayStr())}
          />
          <button
            type="button"
            className="wb-refresh-btn"
            onClick={() => load(true)}
            disabled={refreshing}
            title="Làm mới danh sách"
          >
            <RefreshCw size={15} className={refreshing ? "is-spin" : ""} />
            <span>Làm mới</span>
          </button>
          <span className="wb-live-pill">
            <span className="wb-live-dot" />
            Trực tiếp 15s
          </span>
        </div>
      </div>

      {error && <div className="wb-error">{error}</div>}

      {/* 4 KPI Cards */}
      <div className="wb-stats-grid">
        <button
          type="button"
          className={`wb-stat-card ${statusFilter === "ALL" ? "is-active" : ""}`}
          onClick={() => setStatusFilter("ALL")}
        >
          <div className="wb-stat-icon is-teal">
            <Users size={22} />
          </div>
          <div className="wb-stat-body">
            <div className="wb-stat-label">Tổng vãng lai đã khám</div>
            <div className="wb-stat-value">{stats.total} ca</div>
          </div>
        </button>

        <button
          type="button"
          className={`wb-stat-card ${statusFilter === "UNPAID" ? "is-active" : ""}`}
          onClick={() => setStatusFilter("UNPAID")}
        >
          <div className="wb-stat-icon is-amber">
            <Clock size={22} />
          </div>
          <div className="wb-stat-body">
            <div className="wb-stat-label">Chưa thu tiền</div>
            <div className="wb-stat-value is-amber">{stats.unpaid} ca</div>
          </div>
        </button>

        <button
          type="button"
          className={`wb-stat-card ${statusFilter === "PAID" ? "is-active" : ""}`}
          onClick={() => setStatusFilter("PAID")}
        >
          <div className="wb-stat-icon is-green">
            <CheckCircle2 size={22} />
          </div>
          <div className="wb-stat-body">
            <div className="wb-stat-label">Đã hoàn tất thu</div>
            <div className="wb-stat-value is-green">{stats.paid} ca</div>
          </div>
        </button>

        <div className="wb-stat-card is-static">
          <div className="wb-stat-icon is-teal">
            <Banknote size={22} />
          </div>
          <div className="wb-stat-body">
            <div className="wb-stat-label">Tổng thực thu vãng lai</div>
            <div className="wb-stat-value is-teal">{money(stats.revenue)}</div>
          </div>
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="wb-toolbar">
        <div className="wb-search-wrap">
          <Search size={15} className="wb-search-icon" />
          <input
            type="text"
            className="wb-search-input"
            placeholder="Tìm theo số vé, tên bệnh nhân, SĐT, bác sĩ..."
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
          />
          {searchKeyword && (
            <button
              type="button"
              className="wb-clear-btn"
              onClick={() => setSearchKeyword("")}
              aria-label="Xóa tìm kiếm"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="wb-status-tabs">
          <button
            type="button"
            className={`wb-tab-btn ${statusFilter === "ALL" ? "active" : ""}`}
            onClick={() => setStatusFilter("ALL")}
          >
            Tất cả ({stats.total})
          </button>
          <button
            type="button"
            className={`wb-tab-btn warning ${statusFilter === "UNPAID" ? "active" : ""}`}
            onClick={() => setStatusFilter("UNPAID")}
          >
            Chưa thu ({stats.unpaid})
          </button>
          <button
            type="button"
            className={`wb-tab-btn success ${statusFilter === "PAID" ? "active" : ""}`}
            onClick={() => setStatusFilter("PAID")}
          >
            Đã thu ({stats.paid})
          </button>
        </div>
      </div>

      {/* Table / Empty Card */}
      <div className="wb-table-card">
        {filteredItems.length === 0 ? (
          <div className="wb-empty-state">
            <div className="wb-empty-icon">
              <Inbox size={28} strokeWidth={1.7} />
            </div>
            <div className="wb-empty-title">
              {items.length === 0
                ? "Chưa có bệnh nhân vãng lai nào khám xong trong ngày"
                : "Không tìm thấy hồ sơ phù hợp với bộ lọc"}
            </div>
            <div className="wb-empty-desc">
              {items.length === 0
                ? "Danh sách tự động cập nhật mỗi 15 giây ngay khi bác sĩ bấm hoàn thành ca khám."
                : "Hãy thử xóa từ khóa tìm kiếm hoặc chuyển sang tab Tất cả."}
            </div>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="wb-table">
              <thead>
                <tr>
                  <th style={{ width: "110px" }}>Số vé</th>
                  <th>Bệnh nhân</th>
                  <th>Bác sĩ & Phòng khám</th>
                  <th style={{ width: "120px" }}>Khám xong</th>
                  <th style={{ width: "220px" }}>Thanh toán</th>
                  <th style={{ width: "140px", textAlign: "right" }}>Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {filteredItems.map((t) => (
                  <tr key={t.ticketId} className={t.paid ? "paid" : ""}>
                    <td>
                      <span className="wb-no-badge">{t.displayNo}</span>
                    </td>
                    <td>
                      <div className="wb-patient-name">{t.patientName || "—"}</div>
                      {t.phone && (
                        <div className="wb-sub">
                          <Phone size={12} /> {t.phone}
                        </div>
                      )}
                    </td>
                    <td>
                      <div className="wb-doctor-name">
                        <Stethoscope size={13} /> {t.doctorName || "—"}
                      </div>
                      {t.room && t.room.name && (
                        <div className="wb-sub">{t.room.name}</div>
                      )}
                    </td>
                    <td className="wb-time">{formatHm(t.finishedAt)}</td>
                    <td>
                      {t.paid ? (
                        <div>
                          <span className="wb-status-pill paid">
                            <CheckCircle2 size={13} /> Đã thu {money(t.amount)}
                          </span>
                          <div className="wb-sub mt-1">
                            {METHODS[t.paymentMethod] || t.paymentMethod}
                            {t.cashier ? ` · ${t.cashier}` : ""}
                          </div>
                        </div>
                      ) : (
                        <div>
                          <span className="wb-status-pill unpaid">
                            <Clock size={13} /> Chưa thu
                          </span>
                          {t.suggestedAmount ? (
                            <div className="wb-sub mt-1">
                              Giá khám gợi ý: {money(t.suggestedAmount)}
                            </div>
                          ) : null}
                        </div>
                      )}
                    </td>
                    <td style={{ textAlign: "right" }}>
                      {!t.paid ? (
                        <button
                          type="button"
                          className="wb-pay-btn"
                          onClick={() => open(t)}
                        >
                          <CreditCard size={14} /> Thu tiền
                        </button>
                      ) : (
                        <span className="wb-done-text">Hoàn tất</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal show={!!target} onHide={() => setTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            Thu tiền vãng lai {target ? `– ${target.displayNo}` : ""}
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <p className="mb-3">
            {target && target.patientName ? <b>{target.patientName}</b> : null}
            {target && target.doctorName ? ` – ${target.doctorName}` : ""}
          </p>
          <label className="wb-field">
            <span>Số tiền (VNĐ)</span>
            <input
              className="form-control wb-amount"
              inputMode="numeric"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              autoFocus
            />
          </label>
          <label className="wb-field">
            <span>Hình thức thanh toán</span>
            <select
              className="form-control"
              value={method}
              onChange={(e) => setMethod(e.target.value)}
            >
              {Object.entries(METHODS).map(([k, v]) => (
                <option key={k} value={k}>
                  {v}
                </option>
              ))}
            </select>
          </label>
          <p className="wb-modal-note">
            Ghi nhận đã thanh toán ngay và không thể tự sửa; nếu thu nhầm vui lòng báo quản trị viên.
          </p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="outline-secondary" onClick={() => setTarget(null)}>
            Hủy
          </Button>
          <Button variant="primary" disabled={busy} onClick={submit}>
            {busy ? "Đang lưu..." : "Xác nhận đã thu"}
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}
