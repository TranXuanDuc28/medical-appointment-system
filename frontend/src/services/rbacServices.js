import axios from "../axios";

/**
 * API phân quyền (RBAC). Khác API hàng đợi: thành công trả { errCode: 0, ...trường dữ liệu ở cấp trên },
 * lỗi trả HTTP 4xx kèm { errCode, errMessage }. Gom về { ok, message, ...dữ liệu } để giao diện không phải try/catch.
 */
const call = async (request) => {
  try {
    const res = await request();
    if (res && res.errCode === 0) return { ok: true, message: "", ...res };
    return { ok: false, message: (res && res.errMessage) || "Có lỗi xảy ra" };
  } catch (e) {
    const body = e && e.response && e.response.data;
    if (body) return { ok: false, status: e.response.status, message: body.errMessage || "Có lỗi xảy ra" };
    return { ok: false, message: "Không kết nối được máy chủ" };
  }
};

export const rbacApi = {
  listRoles: () => call(() => axios.get("/api/rbac/roles")),
  listPermissions: () => call(() => axios.get("/api/rbac/permissions")),
  createRole: (role) => call(() => axios.post("/api/rbac/roles", role)),
  setRolePermissions: (code, permissions) => call(() => axios.put(`/api/rbac/roles/${encodeURIComponent(code)}/permissions`, { permissions })),
  deleteRole: (code) => call(() => axios.delete(`/api/rbac/roles/${encodeURIComponent(code)}`)),
  auditLogs: (params) => call(() => axios.get("/api/rbac/audit-logs", { params })),
};

export default rbacApi;
