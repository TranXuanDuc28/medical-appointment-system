import React, { Component } from "react";
import { connect } from "react-redux";
import { push } from "connected-react-router";

import * as actions from "../../store/actions";
import "./Login.scss";
import {
  handleLoginApi,
  handleLoginGoogleApi,
  handleLoginFacebookApi,
} from "../../services/userServices";
import SocialLoginButtons from "./SocialLoginButtons";
import { reconnectSocket } from "../../socket";
import logo from "../../assets/images/lifecare-logo.svg";
import heroImg from "../../assets/images/banner/lifecare-hero-1.jpg";
class Login extends Component {
  constructor(props) {
    super(props);
    this.state = {
      username: "",
      password: "",
      isShowPassword: false,
      errMessage: "",
    };
  }
  handleOnChangeUsername = (event) => {
    this.setState({
      username: event.target.value,
    });
  };
  handleOnChangePassword = (event) => {
    this.setState({
      password: event.target.value,
    });
  };
  handleButtonLogin = async () => {
    this.setState({
      errMessage: "",
    });
    try {
      let data = await handleLoginApi(this.state.username, this.state.password);
      if (data && data.errCode !== 0) {
        this.setState({
          errMessage: data.errMessage,
        });
      }
      if (data && data.errCode === 0) {
        this.props.userLoginSuccess(data.users);
        reconnectSocket();
      }
    } catch (error) {
      if (error.response) {
        if (error.response.data) {
          this.setState({
            errMessage: error.response.data.errMessage,
          });
        }
      }
    }
  };
  // Đăng nhập Google/Facebook: server xác thực token rồi cấp phiên như đăng nhập thường
  handleSocialLogin = async (apiCall, token) => {
    this.setState({ errMessage: "" });
    try {
      const data = await apiCall(token);
      if (data && data.errCode === 0) {
        this.props.userLoginSuccess(data.users);
        reconnectSocket();
      } else {
        this.setState({
          errMessage: (data && data.errMessage) || "Đăng nhập thất bại",
        });
      }
    } catch (error) {
      this.setState({
        errMessage:
          (error.response &&
            error.response.data &&
            error.response.data.errMessage) ||
          "Không thể đăng nhập, vui lòng thử lại",
      });
    }
  };
  isShowHidePassword = () => {
    this.setState({
      isShowPassword: !this.state.isShowPassword,
    });
  };
  handleKeyDown = (event) => {
    if (event.key === "Enter") this.handleButtonLogin();
  };
  render() {
    return (
      <div className="login-background">
        <div className="login-container">
          <div
            className="login-aside"
            style={{ backgroundImage: `url(${heroImg})` }}
          >
            <div className="login-aside-overlay"></div>
            <div className="login-aside-text">
              <h2>Chăm sóc sức khỏe,<br />đặt lịch dễ dàng</h2>
              <p>
                Đặt lịch khám, theo dõi hàng đợi thời gian thực và quản lý hồ
                sơ sức khỏe của bạn tại một nơi.
              </p>
            </div>
          </div>
          <div className="login-content" onKeyDown={this.handleKeyDown}>
            <a className="login-logo" href="/home">
              <img src={logo} alt="Life Care" />
            </a>
            <div className="text-login">Đăng nhập</div>
            <div className="text-login-sub">
              Chào mừng bạn quay lại. Vui lòng nhập thông tin tài khoản.
            </div>
            <div className="form-group login-input">
              <label>Tên đăng nhập</label>
              <input
                className="form-control"
                name="username"
                autoComplete="username"
                placeholder="Nhập tên đăng nhập hoặc email"
                onChange={(event) => this.handleOnChangeUsername(event)}
              />
            </div>
            <div className="form-group login-input">
              <label>Mật khẩu</label>
              <div className="custom-input-password">
                <input
                  className="form-control"
                  name="password"
                  autoComplete="current-password"
                  placeholder="Nhập mật khẩu"
                  type={this.state.isShowPassword ? "text" : "password"}
                  onChange={(event) => this.handleOnChangePassword(event)}
                />
                <span
                  onClick={() => {
                    this.isShowHidePassword();
                  }}
                >
                  <i
                    className={
                      this.state.isShowPassword
                        ? "fas fa-eye"
                        : "fas fa-eye-slash"
                    }
                  ></i>
                </span>
              </div>
            </div>
            {this.state.errMessage && (
              <div className="login-error">{this.state.errMessage}</div>
            )}
            <button
              className="btn-login"
              onClick={() => this.handleButtonLogin()}
            >
              Đăng nhập
            </button>
            <div className="forget-password">
              <span>Bạn quên mật khẩu?</span>
            </div>
            <div className="login-divider">
              <span>Hoặc đăng nhập với</span>
            </div>
            <SocialLoginButtons
              onGoogle={(t) => this.handleSocialLogin(handleLoginGoogleApi, t)}
              onFacebook={(t) =>
                this.handleSocialLogin(handleLoginFacebookApi, t)
              }
              onError={(msg) => this.setState({ errMessage: msg })}
            />
          </div>
        </div>
      </div>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    lang: state.app.language,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    navigate: (path) => dispatch(push(path)),
    userLoginSuccess: (userInfo) =>
      dispatch(actions.userLoginSuccess(userInfo)),
    userLoginFail: () => dispatch(actions.userLoginFail()),
  };
};

export default connect(mapStateToProps, mapDispatchToProps)(Login);
