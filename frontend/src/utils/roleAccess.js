import React from "react";
import { Redirect, Route } from "react-router-dom";
import { USER_ROLE } from "./constant";

const {
  ADMIN,
  DOCTOR,
  PATIENT,
  CASHIER,
  RECEPTIONIST,
  NURSE,
  COORDINATOR,
  DISPLAY_DEVICE,
} = USER_ROLE;

/**
 * Trang chủ mặc định sau khi đăng nhập cho từng vai trò.
 * Đảm bảo mỗi vai trò đi thẳng vào đúng không gian làm việc của mình.
 */
export const getHomePathByRole = (roleId) => {
  switch (roleId) {
    case ADMIN:
      return "/system/user-redux";
    case DOCTOR:
      return "/doctor/queue";
    case CASHIER:
      return "/system/manage-payment";
    case RECEPTIONIST:
      return "/reception";
    case NURSE:
      return "/triage";
    case COORDINATOR:
      return "/coordinator";
    case DISPLAY_DEVICE:
      return "/tv";
    case PATIENT:
    default:
      return "/home";
  }
};

/**
 * Ma trận phân quyền route phía frontend — đồng bộ với backend/src/config/permissions.js & accessRules.js.
 */
export const ROUTE_ROLES = {
  // Khu quản trị hệ thống (/system/*)
  ADMIN_ONLY: [ADMIN],
  CASHIER_OR_ADMIN: [ADMIN, CASHIER],

  // Khu bác sĩ (/doctor/*)
  DOCTOR_CLINICAL: [DOCTOR],
  DOCTOR_SCHEDULE: [ADMIN, DOCTOR],
  STAFF_CHAT: [ADMIN, DOCTOR, CASHIER],

  // Khu vận hành hàng đợi
  RECEPTION: [ADMIN, RECEPTIONIST, NURSE],
  TRIAGE: [ADMIN, NURSE],
  COORDINATOR: [ADMIN, COORDINATOR],
  TV_DISPLAY: [ADMIN, DOCTOR, RECEPTIONIST, NURSE, COORDINATOR, DISPLAY_DEVICE],
};

export const canAccessRoles = (userInfo, allowedRoles = []) => {
  const role = userInfo && userInfo.roleId;
  if (!role) return false;
  return allowedRoles.includes(role);
};

/**
 * Route có kiểm tra vai trò: nếu vai trò không thuộc allowedRoles thì tự động chuyển
 * về đúng màn hình mặc định của vai trò đó (thay vì hiển thị trang trống/lỗi 403).
 */
export function RoleRoute({ component: Component, allowedRoles, userInfo, ...rest }) {
  return (
    <Route
      {...rest}
      render={(routeProps) => {
        if (canAccessRoles(userInfo, allowedRoles)) {
          return <Component {...routeProps} />;
        }
        return <Redirect to={getHomePathByRole(userInfo && userInfo.roleId)} />;
      }}
    />
  );
}
