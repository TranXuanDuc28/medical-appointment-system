import React, { Component } from "react";
import { Redirect } from "react-router-dom";
import { connect } from "react-redux";

class Home extends Component {
  render() {
    const { isLoggedIn, userInfo } = this.props;
    let linkToRedirect = isLoggedIn ? "/system/user-manage" : "/home";
    // Nhân viên quầy / thiết bị TV không dùng khu quản trị: đưa thẳng tới màn hình của họ
    const role = userInfo && userInfo.roleId;
    if (isLoggedIn && role === "R5") linkToRedirect = "/reception";
    else if (isLoggedIn && role === "R6") linkToRedirect = "/triage";
    if (isLoggedIn && role === "R7") linkToRedirect = "/coordinator";
    if (isLoggedIn && role === "R8") linkToRedirect = "/tv";

    return <Redirect to={linkToRedirect} />;
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    userInfo: state.user.userInfo,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {};
};

export default connect(mapStateToProps, mapDispatchToProps)(Home);
