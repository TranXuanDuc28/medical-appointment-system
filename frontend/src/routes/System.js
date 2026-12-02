import React, { Component } from "react";
import { connect } from "react-redux";
import { Redirect, Route, Switch } from "react-router-dom";
import UserManage from "../containers/System/UserManage";
import UserRedux from "../containers/System/Admin/UserRedux";
import ManageDoctor from "../containers/System/Admin/ManageDoctor";
//import ManageSchedule from "../containers/System/Doctor/ManageSchedule";
import ManageSpecialty from "../containers/System/Specialty/ManageSpecialty";
import Header from "../containers/Header/Header";
import ManageHospital from "../containers/System/Hospital/ManageHospital";
import ManagePaymentPatient from "../containers/System/Cashier/ManagePaymentPatient";
import WalkInBilling from "../containers/System/Cashier/WalkInBilling";
import ManageHandbook from "../containers/System/HandBook/ManageHandbook";
import ManageQuestion from "../containers/System/Question/ManageQuestion";
import RbacManage from "../containers/System/Admin/RbacManage";
import SettingsManage from "../containers/System/Admin/SettingsManage";
class System extends Component {
  render() {
    const { systemMenuPath, isLoggedIn } = this.props;
    return (
      <React.Fragment>
        {isLoggedIn && <Header />}
        <div className="system-container">
          <div className="system-list">
            <Switch>
              {/* <Route path="/system/user-manage" component={UserManage} /> */}
              <Route path="/system/user-redux" component={UserRedux} />
              <Route path="/system/manage-doctor" component={ManageDoctor} />
              <Route
                path="/system/manage-specialty"
                component={ManageSpecialty}
              />
              <Route path="/system/manage-hospital" component={ManageHospital} />
              <Route path="/system/rbac" component={RbacManage} />
              <Route path="/system/settings" component={SettingsManage} />
              <Route
                path="/system/manage-handbook"
                component={ManageHandbook}
              />
              <Route
                path="/system/manage-payment"
                component={ManagePaymentPatient}
              />
              <Route path="/system/walk-in-billing" component={WalkInBilling} />

              <Route
                path="/system/manage-question"
                component={ManageQuestion}
              />

              <Route
                component={() => {
                  return <Redirect to={systemMenuPath} />;
                }}
              />
            </Switch>
          </div>
        </div>
      </React.Fragment>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    systemMenuPath: state.app.systemMenuPath,
    isLoggedIn: state.user.isLoggedIn,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {};
};

export default connect(mapStateToProps, mapDispatchToProps)(System);
