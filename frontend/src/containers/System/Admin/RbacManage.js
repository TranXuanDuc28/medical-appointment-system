import { showConfirm } from "../../../components/dialog/dialog";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import rbacApi from "../../../services/rbacServices";
import "./RbacManage.scss";

/** Quyền bắt buộc của ADMIN (R1): server từ chối nếu gỡ; khoá sẵn ở giao diện cho đỡ nhầm (đồng bộ với ADMIN_LOCKED_PERMS ở backend). */
const ADMIN_ROLE = "R1";
const ADMIN_LOCKED = ["role:manage", "role:assign", "user:read:any", "user:update", "audit:read"];

const GROUP_LABEL = {
  user: "Người dùng", role: "Vai trò & phân quyền", schedule: "Lịch khám", "doctor-data": "Dữ liệu bác sĩ", "doctor-profile": "Hồ sơ bác sĩ",
  booking: "Lịch hẹn", "patient-record": "Bệnh án", prescription: "Đơn thuốc", "patient-list": "Danh sách bệnh nhân", medicine: "Thuốc",
  payment: "Viện phí", content: "Nội dung", analytics: "Thống kê", "ai-metrics": "Chỉ số AI", audit: "Nhật ký truy cập", queue: "Hàng đợi", room: "Phòng khám", settings: "Cấu hình vận hành",
};

const RESULT_LABEL = { ALLOWED: "Cho phép", DENIED: "Từ chối", FAILED: "Thất bại" };

/** Backend lọc nhật ký theo hành động KHỚP CHÍNH XÁC, nên dùng danh sách chọn thay vì ô gõ tự do. */
const ACTION_LABEL = {
  LOGIN: "Đăng nhập", LOGIN_FAILED: "Đăng nhập thất bại",
  ROLE_CREATE: "Tạo vai trò", ROLE_DELETE: "Xoá vai trò", ROLE_PERMISSIONS_CHANGE: "Đổi quyền của vai trò", ROLE_ASSIGN: "Gán vai trò cho người dùng",
  USER_ACTIVATE: "Mở khoá tài khoản", USER_DEACTIVATE: "Khoá tài khoản",
  QUEUE_WALK_IN: "Đăng ký vãng lai", QUEUE_EMERGENCY: "Nâng khẩn cấp", QUEUE_TRANSFER: "Chuyển phòng",
  APPOINTMENT_READ: "Xem lịch hẹn", RECORD_READ: "Xem bệnh án", SETTINGS_UPDATE: "Sửa cấu hình vận hành",
};
const PAGE = 25;

const fmtTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN", { hour12: false });
};

/** Quản trị vai trò và quyền (RBAC) + nhật ký thao tác: /system/rbac (cần role:manage, audit:read). */
export default function RbacManage() {
  const [tab, setTab] = useState("roles");

  return (
    <div className="rb-page">
      <h2>Phân quyền và nhật ký</h2>
      <div className="rb-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "roles"} className={tab === "roles" ? "on" : ""} onClick={() => setTab("roles")}>Vai trò và quyền</button>
        <button role="tab" aria-selected={tab === "audit"} className={tab === "audit" ? "on" : ""} onClick={() => setTab("audit")}>Nhật ký thao tác</button>
      </div>
      {tab === "roles" ? <RolesTab /> : <AuditTab />}
    </div>
  );
}

function RolesTab() {
  const [roles, setRoles] = useState([]);
  const [perms, setPerms] = useState([]);
  const [selected, setSelected] = useState(null); // mã vai trò đang chọn
  const [draft, setDraft] = useState(new Set());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [creating, setCreating] = useState(false);
  const [form, setForm] = useState({ code: "", name: "", description: "" });
  const [confirmDelete, setConfirmDelete] = useState(false);

  const load = useCallback(async (keep) => {
    const [r, p] = await Promise.all([rbacApi.listRoles(), rbacApi.listPermissions()]);
    if (!r.ok || !p.ok) { setError((!r.ok ? r : p).message); return; }
    setError("");
    setRoles(r.roles);
    setPerms(p.permissions);
    const code = keep && r.roles.some((x) => x.code === keep) ? keep : (r.roles[0] && r.roles[0].code) || null;
    setSelected(code);
    const role = r.roles.find((x) => x.code === code);
    setDraft(new Set(role ? role.permissions : []));
  }, []);

  useEffect(() => { load(null); }, [load]);

  const role = roles.find((r) => r.code === selected) || null;
  const saved = useMemo(() => new Set(role ? role.permissions : []), [role]);
  const added = [...draft].filter((c) => !saved.has(c));
  const removed = [...saved].filter((c) => !draft.has(c));
  const dirty = added.length + removed.length > 0;

  const groups = useMemo(() => {
    const m = new Map();
    for (const p of perms) { if (!m.has(p.group)) m.set(p.group, []); m.get(p.group).push(p); }
    return [...m.entries()];
  }, [perms]);

  const pick = async (code) => {
    if (dirty && !(await showConfirm("Có thay đổi chưa lưu. Bỏ thay đổi và chuyển vai trò?"))) return;
    setSelected(code);
    const r = roles.find((x) => x.code === code);
    setDraft(new Set(r ? r.permissions : []));
  };

  const toggle = (code) => {
    if (role && role.code === ADMIN_ROLE && ADMIN_LOCKED.includes(code)) return;
    setDraft((prev) => { const n = new Set(prev); if (n.has(code)) n.delete(code); else n.add(code); return n; });
  };

  const toggleGroup = (items, on) => {
    setDraft((prev) => {
      const n = new Set(prev);
      for (const p of items) {
        if (role && role.code === ADMIN_ROLE && ADMIN_LOCKED.includes(p.code)) continue;
        if (on) n.add(p.code); else n.delete(p.code);
      }
      return n;
    });
  };

  const save = async () => {
    if (busy || !role) return;
    setBusy(true);
    const res = await rbacApi.setRolePermissions(role.code, [...draft]);
    setBusy(false);
    if (res.ok) { toast.success(`Đã lưu quyền cho vai trò ${role.name}`); await load(role.code); } else toast.error(res.message);
  };

  const create = async () => {
    if (busy) return;
    const body = { code: form.code.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim() };
    if (!body.code || !body.name) { toast.warn("Cần nhập mã và tên vai trò"); return; }
    setBusy(true);
    const res = await rbacApi.createRole(body);
    setBusy(false);
    if (res.ok) { toast.success(`Đã tạo vai trò ${body.name}`); setCreating(false); setForm({ code: "", name: "", description: "" }); await load(body.code); } else toast.error(res.message);
  };

  const remove = async () => {
    setConfirmDelete(false);
    if (busy || !role) return;
    setBusy(true);
    const res = await rbacApi.deleteRole(role.code);
    setBusy(false);
    if (res.ok) { toast.success(`Đã xoá vai trò ${role.name}`); await load(null); } else toast.error(res.message);
  };

  const locked = role && role.code === ADMIN_ROLE;

  return (
    <div className="rb-roles">
      {error && <div className="rb-error">{error}</div>}
      <aside className="rb-list">
        <ul>
          {roles.map((r) => (
            <li key={r.code}>
              <button className={r.code === selected ? "on" : ""} onClick={() => pick(r.code)}>
                <b>{r.name}</b>
                <span className="rb-code">{r.code}{r.isSystem ? " · hệ thống" : ""}</span>
                <span className="rb-n">{r.userCount} người · {r.permissions.length} quyền</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="btn btn-outline-primary btn-sm rb-new" onClick={() => setCreating(true)}>+ Thêm vai trò</button>
      </aside>

      <section className="rb-detail">
        {!role ? <p className="rb-empty">Chưa có vai trò nào.</p> : (
          <>
            <div className="rb-head">
              <div className="rb-head-info">
                <h3>{role.name} <small>({role.code})</small></h3>
                <p>{role.description || "Chưa có mô tả"}</p>
              </div>
              <div className="rb-head-actions">
                <span className={`rb-dirty-badge ${dirty ? "is-dirty" : ""}`}>
                  {dirty ? <>Thay đổi: <b className="add">+{added.length}</b> / <b className="del">−{removed.length}</b></> : "Chưa có thay đổi"}
                </span>
                <button className="btn btn-outline-secondary btn-sm" disabled={!dirty || busy} onClick={() => setDraft(new Set(saved))}>Hoàn tác</button>
                <button className="btn btn-primary btn-sm" disabled={!dirty || busy} onClick={save}>Lưu quyền</button>
                {!role.isSystem && <button className="btn btn-outline-danger btn-sm" disabled={busy} onClick={() => setConfirmDelete(true)}>Xoá vai trò</button>}
              </div>
            </div>
            {locked && <p className="rb-note">Vai trò ADMIN luôn giữ 5 quyền quản trị (tô xám), để không ai tự khoá mình khỏi hệ thống.</p>}

            <div className="rb-groups-grid">
            {groups.map(([group, items]) => {
              const on = items.filter((p) => draft.has(p.code)).length;
              return (
                <fieldset key={group} className="rb-group">
                  <legend>
                    {GROUP_LABEL[group] || group} <small>{on}/{items.length}</small>
                    <button type="button" className="rb-link" onClick={() => toggleGroup(items, on !== items.length)}>{on === items.length ? "Bỏ hết" : "Chọn hết"}</button>
                  </legend>
                  {items.map((p) => {
                    const lockedHere = locked && ADMIN_LOCKED.includes(p.code);
                    return (
                      <label key={p.code} className={`rb-perm ${lockedHere ? "locked" : ""} ${draft.has(p.code) !== saved.has(p.code) ? "changed" : ""}`}>
                        <input type="checkbox" checked={draft.has(p.code)} disabled={lockedHere} onChange={() => toggle(p.code)} />
                        <span>{p.description}</span>
                        <code>{p.code}</code>
                      </label>
                    );
                  })}
                </fieldset>
              );
            })}
            </div>

            <p className="rb-hint">Quyền có hiệu lực trong vài chục giây (bộ nhớ đệm phía server). Việc gán vai trò cho từng người dùng làm ở mục Quản lý người dùng.</p>
          </>
        )}
      </section>

      <Modal show={creating} onHide={() => setCreating(false)} centered>
        <Modal.Header closeButton><Modal.Title>Thêm vai trò</Modal.Title></Modal.Header>
        <Modal.Body>
          <label className="rb-field">Mã (chữ HOA, số, gạch dưới; 2–31 ký tự)
            <input className="form-control" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="VD: LAB_TECH" autoFocus />
          </label>
          <label className="rb-field">Tên
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="VD: Kỹ thuật viên xét nghiệm" />
          </label>
          <label className="rb-field">Mô tả
            <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <p className="rb-hint">Vai trò mới chưa có quyền nào; chọn quyền sau khi tạo.</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setCreating(false)}>Huỷ</Button>
          <Button variant="primary" disabled={busy} onClick={create}>Tạo vai trò</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={confirmDelete} onHide={() => setConfirmDelete(false)} centered>
        <Modal.Header closeButton><Modal.Title>Xoá vai trò {role ? role.name : ""}?</Modal.Title></Modal.Header>
        <Modal.Body>Chỉ xoá được khi không còn người dùng nào giữ vai trò này. Không hoàn tác.</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>Huỷ</Button>
          <Button variant="danger" onClick={remove}>Xoá</Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
}

function AuditTab() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [action, setAction] = useState("");
  const [result, setResult] = useState("");
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    const res = await rbacApi.auditLogs({ limit: PAGE, offset, ...(action ? { action } : {}), ...(result ? { result } : {}) });
    if (res.ok) { setItems(res.items); setTotal(res.total); setError(""); } else setError(res.message);
  }, [offset, action, result]);

  useEffect(() => { load(); }, [load]);

  const meta = (m) => { if (!m) return ""; try { const o = typeof m === "string" ? JSON.parse(m) : m; return Object.entries(o).map(([k, v]) => `${k}: ${typeof v === "object" ? JSON.stringify(v) : v}`).join(" · "); } catch (e) { return String(m); } };

  return (
    <div className="rb-audit">
      <div className="rb-filters">
        <select className="form-control rb-action" value={action} onChange={(e) => { setOffset(0); setAction(e.target.value); }}>
          <option value="">Mọi hành động</option>
          {Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="form-control" value={result} onChange={(e) => { setOffset(0); setResult(e.target.value); }}>
          <option value="">Mọi kết quả</option>
          {Object.entries(RESULT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-outline-secondary" onClick={load}>Làm mới</button>
      </div>
      {error && <div className="rb-error">{error}</div>}
      <table className="rb-table">
        <thead><tr><th>Thời gian</th><th>Người thực hiện</th><th>Hành động</th><th>Đối tượng</th><th>Kết quả</th><th>Chi tiết</th></tr></thead>
        <tbody>
          {items.map((l) => (
            <tr key={l.id} className={l.result !== "ALLOWED" ? "bad" : ""}>
              <td>{fmtTime(l.createdAt)}</td>
              <td>{l.userId ? `#${l.userId}` : "—"} {l.roleCode ? <span className="rb-chip">{l.roleCode}</span> : null}</td>
              <td><code>{l.action}</code>{ACTION_LABEL[l.action] ? <div className="rb-sub">{ACTION_LABEL[l.action]}</div> : null}</td>
              <td>{l.resource || "—"}{l.resourceId ? ` ${l.resourceId}` : ""}</td>
              <td>{RESULT_LABEL[l.result] || l.result}</td>
              <td className="rb-meta">{meta(l.meta)}</td>
            </tr>
          ))}
          {items.length === 0 && <tr><td colSpan={6} className="rb-empty">Không có bản ghi.</td></tr>}
        </tbody>
      </table>
      <div className="rb-pager">
        <span>{total === 0 ? "0" : `${offset + 1}–${Math.min(offset + PAGE, total)}`} / {total}</span>
        <button className="btn btn-sm btn-outline-secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>Trước</button>
        <button className="btn btn-sm btn-outline-secondary" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>Sau</button>
      </div>
    </div>
  );
}
