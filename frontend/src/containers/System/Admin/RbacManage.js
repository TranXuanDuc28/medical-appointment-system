import { showConfirm } from "../../../components/dialog/dialog";
import { useSelector } from "react-redux";
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "react-toastify";
import { Modal, Button } from "react-bootstrap";
import rbacApi from "../../../services/rbacServices";
import "./RbacManage.scss";
import { tr } from "../../../utils/tr";
import { PERMISSION_EN, ROLE_EN } from "./rbacEnglish";

/** Quyền bắt buộc của ADMIN (R1): server từ chối nếu gỡ; khoá sẵn ở giao diện cho đỡ nhầm (đồng bộ với ADMIN_LOCKED_PERMS ở backend). */
const ADMIN_ROLE = "R1";
const ADMIN_LOCKED = ["role:manage", "role:assign", "user:read:any", "user:update", "audit:read"];

const GROUP_LABEL = {
  get user() { return tr("Người dùng", "Users"); }, get role() { return tr("Vai trò & phân quyền", "Roles & permissions"); }, get schedule() { return tr("Lịch khám", "Doctor schedules"); }, get "doctor-data"() { return tr("Dữ liệu bác sĩ", "Doctor data"); }, get "doctor-profile"() { return tr("Hồ sơ bác sĩ", "Doctor profiles"); },
  get booking() { return tr("Lịch hẹn", "Appointments"); }, get "patient-record"() { return tr("Bệnh án", "Medical records"); }, get prescription() { return tr("Đơn thuốc", "Prescriptions"); }, get "patient-list"() { return tr("Danh sách bệnh nhân", "Patient list"); }, get medicine() { return tr("Thuốc", "Medicines"); },
  get payment() { return tr("Viện phí", "Hospital fees"); }, get content() { return tr("Nội dung", "Content"); }, get analytics() { return tr("Thống kê", "Statistics"); }, get "ai-metrics"() { return tr("Chỉ số AI", "AI metrics"); }, get audit() { return tr("Nhật ký truy cập", "Access log"); }, get queue() { return tr("Hàng đợi", "Queue"); }, get room() { return tr("Phòng khám", "Rooms"); }, get settings() { return tr("Cấu hình vận hành", "Operation settings"); },
};

const RESULT_LABEL = { get ALLOWED() { return tr("Cho phép", "Allowed"); }, get DENIED() { return tr("Từ chối", "Denied"); }, get FAILED() { return tr("Thất bại", "Failed"); } };

/** Backend lọc nhật ký theo hành động KHỚP CHÍNH XÁC, nên dùng danh sách chọn thay vì ô gõ tự do. */
const ACTION_LABEL = {
  get LOGIN() { return tr("Đăng nhập", "Sign in"); }, get LOGIN_FAILED() { return tr("Đăng nhập thất bại", "Failed sign in"); },
  get ROLE_CREATE() { return tr("Tạo vai trò", "Create role"); }, get ROLE_DELETE() { return tr("Xoá vai trò", "Delete role"); }, get ROLE_PERMISSIONS_CHANGE() { return tr("Đổi quyền của vai trò", "Change role permissions"); }, get ROLE_ASSIGN() { return tr("Gán vai trò cho người dùng", "Assign role to user"); },
  get USER_ACTIVATE() { return tr("Mở khoá tài khoản", "Unlock account"); }, get USER_DEACTIVATE() { return tr("Khoá tài khoản", "Lock account"); },
  get QUEUE_WALK_IN() { return tr("Đăng ký vãng lai", "Walk-in registration"); }, get QUEUE_EMERGENCY() { return tr("Nâng khẩn cấp", "Raise to emergency"); }, get QUEUE_TRANSFER() { return tr("Chuyển phòng", "Transfer room"); },
  get APPOINTMENT_READ() { return tr("Xem lịch hẹn", "View appointments"); }, get RECORD_READ() { return tr("Xem bệnh án", "View medical record"); }, get SETTINGS_UPDATE() { return tr("Sửa cấu hình vận hành", "Change operation settings"); },
};
const PAGE = 25;

const fmtTime = (iso) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString("vi-VN", { hour12: false });
};

/** Quản trị vai trò và quyền (RBAC) + nhật ký thao tác: /system/rbac (cần role:manage, audit:read). */
export default function RbacManage() {
  useSelector((state) => state.app.language); // vẽ lại khi đổi VI/EN
  const [tab, setTab] = useState("roles");

  return (
    <div className="rb-page">
      <h2>{tr("Phân quyền và nhật ký", "Permissions and logs")}</h2>
      <div className="rb-tabs" role="tablist">
        <button role="tab" aria-selected={tab === "roles"} className={tab === "roles" ? "on" : ""} onClick={() => setTab("roles")}>{tr("Vai trò và quyền", "Roles and permissions")}</button>
        <button role="tab" aria-selected={tab === "audit"} className={tab === "audit" ? "on" : ""} onClick={() => setTab("audit")}>{tr("Nhật ký thao tác", "Activity log")}</button>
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
    if (dirty && !(await showConfirm(tr("Có thay đổi chưa lưu. Bỏ thay đổi và chuyển vai trò?", "You have unsaved changes. Discard them and switch role?")))) return;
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
    if (res.ok) { toast.success(tr(`Đã lưu quyền cho vai trò ${role.name}`, `Permissions saved for role ${role.name}`)); await load(role.code); } else toast.error(res.message);
  };

  const create = async () => {
    if (busy) return;
    const body = { code: form.code.trim().toUpperCase(), name: form.name.trim(), description: form.description.trim() };
    if (!body.code || !body.name) { toast.warn(tr("Cần nhập mã và tên vai trò", "Enter the role code and name")); return; }
    setBusy(true);
    const res = await rbacApi.createRole(body);
    setBusy(false);
    if (res.ok) { toast.success(tr(`Đã tạo vai trò ${body.name}`, `Role ${body.name} created`)); setCreating(false); setForm({ code: "", name: "", description: "" }); await load(body.code); } else toast.error(res.message);
  };

  const remove = async () => {
    setConfirmDelete(false);
    if (busy || !role) return;
    setBusy(true);
    const res = await rbacApi.deleteRole(role.code);
    setBusy(false);
    if (res.ok) { toast.success(tr(`Đã xoá vai trò ${role.name}`, `Role ${role.name} deleted`)); await load(null); } else toast.error(res.message);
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
                <span className="rb-code">{r.code}{r.isSystem ? tr(" · hệ thống", " · system") : ""}</span>
                <span className="rb-n">{r.userCount}{" "}{tr("người ·", "users ·")}{" "}{r.permissions.length}{" "}{tr("quyền", "permissions")}</span>
              </button>
            </li>
          ))}
        </ul>
        <button className="btn btn-outline-primary btn-sm rb-new" onClick={() => setCreating(true)}>{tr("+ Thêm vai trò", "+ Add role")}</button>
      </aside>

      <section className="rb-detail">
        {!role ? <p className="rb-empty">{tr("Chưa có vai trò nào.", "No roles yet.")}</p> : (
          <>
            <div className="rb-head">
              <div className="rb-head-info">
                <h3>{role.name} <small>({role.code})</small></h3>
                <p>{(role.isSystem && tr(role.description, ROLE_EN[role.name])) || role.description || tr("Chưa có mô tả", "No description")}</p>
              </div>
              <div className="rb-head-actions">
                <span className={`rb-dirty-badge ${dirty ? "is-dirty" : ""}`}>
                  {dirty ? <>{tr("Thay đổi:", "Changes:")}{" "}<b className="add">+{added.length}</b> / <b className="del">−{removed.length}</b></> : tr("Chưa có thay đổi", "No changes")}
                </span>
                <button className="btn btn-outline-secondary btn-sm" disabled={!dirty || busy} onClick={() => setDraft(new Set(saved))}>{tr("Hoàn tác", "Discard")}</button>
                <button className="btn btn-primary btn-sm" disabled={!dirty || busy} onClick={save}>{tr("Lưu quyền", "Save permissions")}</button>
                {!role.isSystem && <button className="btn btn-outline-danger btn-sm" disabled={busy} onClick={() => setConfirmDelete(true)}>{tr("Xoá vai trò", "Delete role")}</button>}
              </div>
            </div>
            {locked && <p className="rb-note">{tr("Vai trò ADMIN luôn giữ 5 quyền quản trị (tô xám), để không ai tự khoá mình khỏi hệ thống.", "The ADMIN role always keeps 5 administration permissions (greyed out) so that nobody locks themselves out of the system.")}</p>}

            <div className="rb-groups-grid">
            {groups.map(([group, items]) => {
              const on = items.filter((p) => draft.has(p.code)).length;
              return (
                <fieldset key={group} className="rb-group">
                  <legend>
                    {GROUP_LABEL[group] || group} <small>{on}/{items.length}</small>
                    <button type="button" className="rb-link" onClick={() => toggleGroup(items, on !== items.length)}>{on === items.length ? tr("Bỏ hết", "Clear all") : tr("Chọn hết", "Select all")}</button>
                  </legend>
                  {items.map((p) => {
                    const lockedHere = locked && ADMIN_LOCKED.includes(p.code);
                    return (
                      <label key={p.code} className={`rb-perm ${lockedHere ? "locked" : ""} ${draft.has(p.code) !== saved.has(p.code) ? "changed" : ""}`}>
                        <input type="checkbox" checked={draft.has(p.code)} disabled={lockedHere} onChange={() => toggle(p.code)} />
                        <span>{tr(p.description, PERMISSION_EN[p.code] || p.description)}</span>
                        <code>{p.code}</code>
                      </label>
                    );
                  })}
                </fieldset>
              );
            })}
            </div>

            <p className="rb-hint">{tr("Quyền có hiệu lực trong vài chục giây (bộ nhớ đệm phía server). Việc gán vai trò cho từng người dùng làm ở mục Quản lý người dùng.", "Permissions take effect within a few seconds (server cache). Roles are assigned to individual users under User management.")}</p>
          </>
        )}
      </section>

      <Modal show={creating} onHide={() => setCreating(false)} centered>
        <Modal.Header closeButton><Modal.Title>{tr("Thêm vai trò", "Add role")}</Modal.Title></Modal.Header>
        <Modal.Body>
          <label className="rb-field">{tr("Mã (chữ HOA, số, gạch dưới; 2–31 ký tự)", "Code (UPPERCASE, digits, underscore; 2–31 characters)")}
            <input className="form-control" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="VD: LAB_TECH" autoFocus />
          </label>
          <label className="rb-field">{tr("Tên", "Name")}
            <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder={tr("VD: Kỹ thuật viên xét nghiệm", "e.g. Lab technician")} />
          </label>
          <label className="rb-field">{tr("Mô tả", "Description")}
            <input className="form-control" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          </label>
          <p className="rb-hint">{tr("Vai trò mới chưa có quyền nào; chọn quyền sau khi tạo.", "A new role has no permissions; choose them after creating it.")}</p>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setCreating(false)}>{tr("Huỷ", "Cancel")}</Button>
          <Button variant="primary" disabled={busy} onClick={create}>{tr("Tạo vai trò", "Create role")}</Button>
        </Modal.Footer>
      </Modal>

      <Modal show={confirmDelete} onHide={() => setConfirmDelete(false)} centered>
        <Modal.Header closeButton><Modal.Title>{tr("Xoá vai trò", "Delete role")}{" "}{role ? role.name : ""}?</Modal.Title></Modal.Header>
        <Modal.Body>{tr("Chỉ xoá được khi không còn người dùng nào giữ vai trò này. Không hoàn tác.", "A role can only be deleted when no user holds it. This cannot be undone.")}</Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setConfirmDelete(false)}>{tr("Huỷ", "Cancel")}</Button>
          <Button variant="danger" onClick={remove}>{tr("Xoá", "Delete")}</Button>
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
          <option value="">{tr("Mọi hành động", "All actions")}</option>
          {Object.entries(ACTION_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="form-control" value={result} onChange={(e) => { setOffset(0); setResult(e.target.value); }}>
          <option value="">{tr("Mọi kết quả", "All results")}</option>
          {Object.entries(RESULT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <button className="btn btn-outline-secondary" onClick={load}>{tr("Làm mới", "Refresh")}</button>
      </div>
      {error && <div className="rb-error">{error}</div>}
      <table className="rb-table">
        <thead><tr><th>{tr("Thời gian", "Time")}</th><th>{tr("Người thực hiện", "User")}</th><th>{tr("Hành động", "Action")}</th><th>{tr("Đối tượng", "Target")}</th><th>{tr("Kết quả", "Result")}</th><th>{tr("Chi tiết", "Details")}</th></tr></thead>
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
          {items.length === 0 && <tr><td colSpan={6} className="rb-empty">{tr("Không có bản ghi.", "No records.")}</td></tr>}
        </tbody>
      </table>
      <div className="rb-pager">
        <span>{total === 0 ? "0" : `${offset + 1}–${Math.min(offset + PAGE, total)}`} / {total}</span>
        <button className="btn btn-sm btn-outline-secondary" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - PAGE))}>{tr("Trước", "Previous")}</button>
        <button className="btn btn-sm btn-outline-secondary" disabled={offset + PAGE >= total} onClick={() => setOffset(offset + PAGE)}>Sau</button>
      </div>
    </div>
  );
}
