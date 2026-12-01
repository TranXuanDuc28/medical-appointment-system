import React from "react";
import { useSelector } from "react-redux";
import { Route, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Reception from "../containers/Queue/Reception";

/** Khu vực nhân viên quầy (lễ tân, điều dưỡng): /reception */
export default function ReceptionRoute() {
  const isLoggedIn = useSelector((s) => s.user.isLoggedIn);
  return (
    <React.Fragment>
      {isLoggedIn && <Header />}
      <div className="system-container">
        <div className="system-list">
          <Switch>
            <Route path="/reception" component={Reception} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
