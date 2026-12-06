import React, { Component } from "react";
import { connect } from "react-redux";
import { Redirect, Switch } from "react-router-dom";
import ManageSchedule from "../containers/System/Doctor/ManageSchedule";
import ManagePatient from "../containers/System/Doctor/ManagePatient";
import Header from "../containers/Header/Header";
import Chat from "../containers/Chat/index";
import DoctorQueue from "../containers/Queue/DoctorQueue";
import {
  getHomePathByRole,
  RoleRoute,
  ROUTE_ROLES,
} from "../utils/roleAccess";

class Doctor extends Component {
  render() {
    const { isLoggedIn, userInfo } = this.props;
    const fallbackPath = getHomePathByRole(userInfo && userInfo.roleId);

    return (
      <React.Fragment>
        {isLoggedIn && <Header />}
        <div className="system-container">
          <div className="system-list">
            <Switch>
              <RoleRoute
                path="/doctor/queue"
                component={DoctorQueue}
                allowedRoles={ROUTE_ROLES.DOCTOR_CLINICAL}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/doctor/manage-patient"
                component={ManagePatient}
                allowedRoles={ROUTE_ROLES.DOCTOR_CLINICAL}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/doctor/manage-schedule"
                component={ManageSchedule}
                allowedRoles={ROUTE_ROLES.DOCTOR_SCHEDULE}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/doctor/chat"
                component={Chat}
                allowedRoles={ROUTE_ROLES.STAFF_CHAT}
                userInfo={userInfo}
              />
              <Redirect to={fallbackPath} />
            </Switch>
          </div>
        </div>
      </React.Fragment>
    );
  }
}

const mapStateToProps = (state) => ({
  isLoggedIn: state.user.isLoggedIn,
  userInfo: state.user.userInfo,
});

export default connect(mapStateToProps)(Doctor);
