import React, { Component } from "react";
import { Redirect } from "react-router-dom";
import { connect } from "react-redux";
import { getHomePathByRole } from "../utils/roleAccess";

class Home extends Component {
  render() {
    const { isLoggedIn, userInfo } = this.props;
    const linkToRedirect = isLoggedIn
      ? getHomePathByRole(userInfo && userInfo.roleId)
      : "/home";

    return <Redirect to={linkToRedirect} />;
  }
}

const mapStateToProps = (state) => ({
  isLoggedIn: state.user.isLoggedIn,
  userInfo: state.user.userInfo,
});

export default connect(mapStateToProps)(Home);
