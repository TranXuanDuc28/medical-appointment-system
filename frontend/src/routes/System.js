import React, { Component } from "react";
import { connect } from "react-redux";
import { Redirect, Switch } from "react-router-dom";
import UserRedux from "../containers/System/Admin/UserRedux";
import ManageDoctor from "../containers/System/Admin/ManageDoctor";
import ManageSpecialty from "../containers/System/Specialty/ManageSpecialty";
import Header from "../containers/Header/Header";
import ManageHospital from "../containers/System/Hospital/ManageHospital";
import ManagePaymentPatient from "../containers/System/Cashier/ManagePaymentPatient";
import WalkInBilling from "../containers/System/Cashier/WalkInBilling";
import ManageHandbook from "../containers/System/HandBook/ManageHandbook";
import ManageQuestion from "../containers/System/Question/ManageQuestion";
import RbacManage from "../containers/System/Admin/RbacManage";
import SettingsManage from "../containers/System/Admin/SettingsManage";
import ManageAiTokens from "../containers/System/Admin/ManageAiTokens";
import ManageCatalog from "../containers/System/Admin/ManageCatalog";
import ManageNotifications from "../containers/System/Admin/ManageNotifications";
import {
  getHomePathByRole,
  RoleRoute,
  ROUTE_ROLES,
} from "../utils/roleAccess";

class System extends Component {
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
                path="/system/user-redux"
                component={UserRedux}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-doctor"
                component={ManageDoctor}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/notifications"
                component={ManageNotifications}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-catalog"
                component={ManageCatalog}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-specialty"
                component={ManageSpecialty}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-hospital"
                component={ManageHospital}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/rbac"
                component={RbacManage}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/settings"
                component={SettingsManage}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/ai-tokens"
                component={ManageAiTokens}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-handbook"
                component={ManageHandbook}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-question"
                component={ManageQuestion}
                allowedRoles={ROUTE_ROLES.ADMIN_ONLY}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/manage-payment"
                component={ManagePaymentPatient}
                allowedRoles={ROUTE_ROLES.CASHIER_OR_ADMIN}
                userInfo={userInfo}
              />
              <RoleRoute
                path="/system/walk-in-billing"
                component={WalkInBilling}
                allowedRoles={ROUTE_ROLES.CASHIER_OR_ADMIN}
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

export default connect(mapStateToProps)(System);
