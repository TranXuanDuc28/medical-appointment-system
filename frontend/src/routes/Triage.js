import React from "react";
import { useSelector } from "react-redux";
import { Route, Switch } from "react-router-dom";
import Header from "../containers/Header/Header";
import Triage from "../containers/Queue/Triage";

/** Khu vực phân loại khẩn cấp (điều dưỡng): /triage */
export default function TriageRoute() {
  const isLoggedIn = useSelector((s) => s.user.isLoggedIn);
  return (
    <React.Fragment>
      {isLoggedIn && <Header />}
      <div className="system-container">
        <div className="system-list">
          <Switch>
            <Route path="/triage" component={Triage} />
          </Switch>
        </div>
      </div>
    </React.Fragment>
  );
}
