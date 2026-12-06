import React from "react";
import { useSelector } from "react-redux";
import { Redirect, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Reception from "../containers/Queue/Reception";
import { getHomePathByRole, RoleRoute, ROUTE_ROLES } from "../utils/roleAccess";

/** Khu vực nhân viên quầy (lễ tân, điều dưỡng, quản trị): /reception */
export default function ReceptionRoute() {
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
              path="/reception"
              component={Reception}
              allowedRoles={ROUTE_ROLES.RECEPTION}
              userInfo={userInfo}
            />
            <Redirect to={fallbackPath} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
