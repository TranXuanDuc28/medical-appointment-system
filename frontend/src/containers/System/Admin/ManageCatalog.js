import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Pill, Plus, Search } from "lucide-react";
import { listAdminIcd10, listAdminMedicines, saveAdminIcd10, saveAdminMedicine } from "../../../services/userServices";
import { showConfirm } from "../../../components/dialog/dialog";
import "./ManageCatalog.scss";

const plain = (s) => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/đ/gi, "d").toLowerCase();

const TABS = {
  medicine: {
    label: "Thuốc",
    list: listAdminMedicines,
    save: saveAdminMedicine,
    idOf: (r) => r.id,
    empty: { name: "", unit: "viên", price: "", description: "" },
    addLabel: "Thêm thuốc",
    fields: [
      { key: "name", label: "Tên thuốc và hàm lượng", wide: true },
      { key: "unit", label: "Đơn vị" },
      { key: "price", label: "Đơn giá (đ)", digits: true },
      { key: "description", label: "Công dụng", wide: true },
    ],
    columns: [
      ["Tên thuốc", (r) => r.name],
      ["Đơn vị", (r) => r.unit],
      ["Đơn giá", (r) => `${Number(r.price).toLocaleString("vi-VN")} đ`],
      ["Công dụng", (r) => r.description],
    ],
    searchIn: (r) => `${r.name} ${r.description}`,
  },
  icd10: {
    label: "Mã bệnh ICD-10",
    list: listAdminIcd10,
    save: saveAdminIcd10,
    idOf: (r) => r.code,
    empty: { code: "", name: "", groupName: "" },
    addLabel: "Thêm mã bệnh",
    fields: [
      { key: "code", label: "Mã", createOnly: true },
      { key: "name", label: "Tên bệnh", wide: true },
      { key: "groupName", label: "Nhóm", wide: true },
    ],
    columns: [
      ["Mã", (r) => r.code],
      ["Tên bệnh", (r) => r.name],
      ["Nhóm", (r) => r.groupName],
    ],
    searchIn: (r) => `${r.code} ${r.name} ${r.groupName}`,
  },
};

/** Quản trị danh mục dùng khi khám. Không xoá hẳn: ngừng dùng thì bác sĩ không chọn được nữa, đơn và bệnh án cũ giữ nguyên. */
export default function ManageCatalog() {
  const [tab, setTab] = useState("medicine");
  const [rows, setRows] = useState([]);
  const [term, setTerm] = useState("");
  const [editing, setEditing] = useState(null); // { id: null khi thêm mới, values }
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const cfg = TABS[tab];

  const load = useCallback(async () => {
    const res = await TABS[tab].list().catch(() => null);
    if (res && res.errCode === 0) setRows(res.data);
    else toast.error((res && res.errMessage) || "Không tải được danh mục");
  }, [tab]);

  useEffect(() => { load(); }, [load]);

  const switchTab = (key) => {
    if (key === tab) return;
    setRows([]);
    setTerm("");
    setPage(1);
    setEditing(null);
    setTab(key);
  };

  const shown = useMemo(() => {
    const q = plain(term.trim());
    return q ? rows.filter((r) => plain(cfg.searchIn(r)).includes(q)) : rows;
  }, [rows, term, cfg]);

  const totalPages = Math.max(1, Math.ceil(shown.length / pageSize));
  const current = Math.min(page, totalPages); // danh sách co lại (lọc, ngừng dùng) thì không đứng ở trang trống
  const pageRows = shown.slice((current - 1) * pageSize, current * pageSize);
  const pageNumbers = [];
  for (let n = Math.max(1, current - 2); n <= Math.min(totalPages, current + 2); n++) pageNumbers.push(n);

  const persist = async (id, values, done) => {
    if (busy) return;
    setBusy(true);
    const res = await cfg.save(id, values).catch(() => null);
    setBusy(false);
    if (res && res.errCode === 0) {
      toast.success(done);
      setEditing(null);
      load();
    } else toast.error((res && res.errMessage) || "Chưa lưu được");
  };

  const submit = (e) => {
    e.preventDefault();
    persist(editing.id, editing.values, editing.id ? "Đã lưu thay đổi" : "Đã thêm vào danh mục");
  };

  const toggle = async (row) => {
    if (row.isActive && !(await showConfirm(`Ngừng sử dụng "${row.name}"? Bác sĩ sẽ không chọn được nữa.`, { title: "Ngừng sử dụng", confirmText: "Ngừng dùng" }))) return;
    persist(cfg.idOf(row), { isActive: !row.isActive }, row.isActive ? "Đã ngừng sử dụng" : "Đã dùng lại");
  };

  return (
    <div className="mc-page">
      <div className="mc-head">
        <div className="mc-title">
          <div className="mc-icon"><Pill size={22} /></div>
          <div>
            <h2>Quản lý thuốc &amp; mã bệnh</h2>
            <p>Danh mục bác sĩ chọn khi khám và kê đơn. Ngừng dùng không làm thay đổi đơn thuốc và bệnh án cũ.</p>
          </div>
        </div>
        <div className="mc-head-actions">
          <div className="mc-tabs" role="tablist">
            {Object.entries(TABS).map(([key, t]) => (
              <button key={key} type="button" role="tab" aria-selected={tab === key} className={tab === key ? "on" : ""} onClick={() => switchTab(key)}>
                {t.label}
              </button>
            ))}
          </div>
          <button type="button" className="mc-add" onClick={() => setEditing({ id: null, values: { ...cfg.empty } })}>
            <Plus size={15} /> {cfg.addLabel}
          </button>
        </div>
      </div>

      {editing && (
        <form className="mc-form" onSubmit={submit}>
          {cfg.fields.filter((f) => !(f.createOnly && editing.id)).map((f) => (
            <label key={f.key} className={f.wide ? "wide" : ""}>
              <span>{f.label}</span>
              <input
                className="form-control"
                value={editing.values[f.key]}
                inputMode={f.digits ? "numeric" : undefined}
                onChange={(e) => {
                  const value = f.digits ? e.target.value.replace(/[^0-9]/g, "") : e.target.value;
                  setEditing((cur) => ({ ...cur, values: { ...cur.values, [f.key]: value } }));
                }}
              />
            </label>
          ))}
          <div className="mc-form-actions">
            <button type="button" className="btn btn-outline-secondary" onClick={() => setEditing(null)}>Huỷ</button>
            <button type="submit" className="btn btn-primary" disabled={busy}>Lưu</button>
          </div>
        </form>
      )}

      <div className="mc-table-wrap">
        <div className="mc-list-head">
          <h3>Danh sách {cfg.label.charAt(0).toLowerCase() + cfg.label.slice(1)} <span>({shown.length})</span></h3>
          <label className="mc-search">
            <Search size={15} />
            <input value={term} onChange={(e) => { setTerm(e.target.value); setPage(1); }} placeholder="Tìm theo tên, mã, công dụng..." />
          </label>
        </div>
        <table className="mc-table">
          <thead>
            <tr>
              {cfg.columns.map(([title]) => <th key={title}>{title}</th>)}
              <th>Trạng thái</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {pageRows.map((row) => (
              <tr key={cfg.idOf(row)} className={row.isActive ? "" : "off"}>
                {cfg.columns.map(([title, value]) => <td key={title}>{value(row)}</td>)}
                <td><span className={`mc-state ${row.isActive ? "on" : ""}`}>{row.isActive ? "Đang dùng" : "Ngừng dùng"}</span></td>
                <td className="mc-actions">
                  <button type="button" onClick={() => setEditing({ id: cfg.idOf(row), values: { ...cfg.empty, ...row } })}>Sửa</button>
                  <button type="button" disabled={busy} onClick={() => toggle(row)}>{row.isActive ? "Ngừng dùng" : "Dùng lại"}</button>
                </td>
              </tr>
            ))}
            {!shown.length && (
              <tr><td colSpan={cfg.columns.length + 2} className="mc-empty">Không có mục nào.</td></tr>
            )}
          </tbody>
        </table>
        {shown.length > 0 && (
          <div className="mc-pager">
            <span>
              Trang <strong>{current}</strong> / <strong>{totalPages}</strong>
            </span>
            <label>
              Mỗi trang
              <select value={pageSize} onChange={(e) => { setPageSize(Number(e.target.value)); setPage(1); }}>
                {[10, 20, 50].map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </label>
            <div className="mc-pages">
              <button type="button" aria-label="Trang đầu" disabled={current === 1} onClick={() => setPage(1)}>«</button>
              <button type="button" aria-label="Trang trước" disabled={current === 1} onClick={() => setPage(current - 1)}>‹</button>
              {pageNumbers.map((n) => (
                <button key={n} type="button" className={n === current ? "on" : ""} onClick={() => setPage(n)}>{n}</button>
              ))}
              <button type="button" aria-label="Trang sau" disabled={current === totalPages} onClick={() => setPage(current + 1)}>›</button>
              <button type="button" aria-label="Trang cuối" disabled={current === totalPages} onClick={() => setPage(totalPages)}>»</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
