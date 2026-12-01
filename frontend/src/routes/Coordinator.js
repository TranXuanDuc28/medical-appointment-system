import React from "react";
import { useSelector } from "react-redux";
import { Route, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Coordinator from "../containers/Queue/Coordinator";

/** Khu vực điều phối hàng đợi (điều phối viên, quản trị viên): /coordinator */
export default function CoordinatorRoute() {
  const isLoggedIn = useSelector((s) => s.user.isLoggedIn);
  return (
    <React.Fragment>
      {isLoggedIn && <Header />}
      <div className="system-container">
        <div className="system-list">
          <Switch>
            <Route path="/coordinator" component={Coordinator} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
