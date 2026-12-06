import React from "react";
import { useSelector } from "react-redux";
import { Redirect, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Triage from "../containers/Queue/Triage";
import { getHomePathByRole, RoleRoute, ROUTE_ROLES } from "../utils/roleAccess";

/** Khu vực phân loại khẩn cấp (điều dưỡng, quản trị): /triage */
export default function TriageRoute() {
  const isLoggedIn = useSelector((s) => s.user.isLoggedIn);
  const userInfo = useSelector((s) => s.user.userInfo);
  const fallbackPath = getHomePathByRole(userInfo && userInfo.roleId);

  return (
    <React.Fragment>
      {isLoggedIn && <Header />}
      <div className="system-container">
        <div className="system-list">
          <Switch>
            <RoleRoute
              path="/triage"
              component={Triage}
              allowedRoles={ROUTE_ROLES.TRIAGE}
              userInfo={userInfo}
            />
            <Redirect to={fallbackPath} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
