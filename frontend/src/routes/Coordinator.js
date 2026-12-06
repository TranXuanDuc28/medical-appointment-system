import React from "react";
import { useSelector } from "react-redux";
import { Redirect, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Coordinator from "../containers/Queue/Coordinator";
import { getHomePathByRole, RoleRoute, ROUTE_ROLES } from "../utils/roleAccess";

/** Khu vực điều phối hàng đợi (điều phối viên, quản trị viên): /coordinator */
export default function CoordinatorRoute() {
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
              path="/coordinator"
              component={Coordinator}
              allowedRoles={ROUTE_ROLES.COORDINATOR}
              userInfo={userInfo}
            />
            <Redirect to={fallbackPath} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
