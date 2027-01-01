import React, { Component } from "react";
import { connect } from "react-redux";
import { Link, withRouter } from "react-router-dom";
import { FormattedMessage } from "react-intl";
import { LogOut } from "lucide-react";
import { LANGUAGE, USER_ROLE } from "../../utils";
import { getHomePathByRole } from "../../utils/roleAccess";
import * as actions from "../../store/actions";
import Navigator from "../../components/Navigator";
import {
  adminMenu,
  doctorMenu,
  cashierMenu,
  receptionMenu,
  nurseMenu,
  coordinatorMenu,
} from "./menuApp";
import { postLogout } from "../../services/userServices";
import { disconnectSocket } from "../../socket";
import ChatBadge from "../Chat/ChatBadge";
import lifecareLogo from "../../assets/images/lifecare-logo.svg";
import _ from "lodash";
import "./Header.scss";

const ROLE_BADGE = {
  R1: { vi: "Quản trị", en: "Admin" },
  R2: { vi: "Bác sĩ", en: "Doctor" },
  R4: { vi: "Thu ngân", en: "Cashier" },
  R5: { vi: "Lễ tân", en: "Reception" },
  R6: { vi: "Điều dưỡng", en: "Nurse" },
  R7: { vi: "Điều phối", en: "Coordinator" },
};

const resolveMenuByRole = (userInfo) => {
  if (!userInfo || _.isEmpty(userInfo)) return [];
  const role = userInfo.roleId;
  if (role === USER_ROLE.ADMIN) return adminMenu;
  if (role === USER_ROLE.DOCTOR) return doctorMenu;
  if (role === USER_ROLE.CASHIER) return cashierMenu;
  if (role === USER_ROLE.RECEPTIONIST) return receptionMenu;
  if (role === USER_ROLE.NURSE) return nurseMenu;
  if (role === USER_ROLE.COORDINATOR) return coordinatorMenu;
  return [];
};

class Header extends Component {
  constructor(props) {
    super(props);
    this.state = {
      menuApp: resolveMenuByRole(props.userInfo),
    };
  }

  handleChangeLanguage = (language) => {
    this.props.changeLanguageRedux(language);
  };

  componentDidMount() {
    this.setState({ menuApp: resolveMenuByRole(this.props.userInfo) });
  }

  componentDidUpdate(prevProps) {
    if (prevProps.userInfo?.roleId !== this.props.userInfo?.roleId) {
      this.setState({ menuApp: resolveMenuByRole(this.props.userInfo) });
    }
  }

  render() {
    const { processLogout, language, userInfo, location } = this.props;
    const { menuApp } = this.state;
    const currentPath = (location && location.pathname) || "";
    const fullName =
      userInfo && userInfo.firstName
        ? `${userInfo.firstName} ${userInfo.lastName || ""}`.trim()
        : "";
    const initials = fullName
      ? fullName
          .split(/\s+/)
          .slice(-2)
          .map((w) => w[0])
          .join("")
          .toUpperCase()
      : "NV";
    const roleMeta = userInfo && ROLE_BADGE[userInfo.roleId];
    const roleLabel = roleMeta
      ? language === LANGUAGE.EN
        ? roleMeta.en
        : roleMeta.vi
      : "";

    const isFlatSingleGroup =
      Array.isArray(menuApp) &&
      menuApp.length === 1 &&
      Array.isArray(menuApp[0]?.menus) &&
      menuApp[0].menus.length > 0;

    return (
      <header className="header-container">
        <div className="header-left">
          <Link
            to={getHomePathByRole(userInfo && userInfo.roleId)}
            className="header-brand"
          >
            <img
              src={lifecareLogo}
              alt="Life Care"
              className="header-brand-logo"
            />
          </Link>
          <div className="header-divider" />
          <div className="header-tabs-container">
            {isFlatSingleGroup ? (
              <nav className="header-flat-nav" aria-label="Workspace navigation">
                {menuApp[0].menus.map((item) => {
                  const isActive =
                    currentPath === item.link ||
                    currentPath.startsWith(`${item.link}/`);
                  return (
                    <Link
                      key={item.link}
                      to={item.link}
                      className={`flat-nav-tab ${isActive ? "is-active" : ""}`}
                    >
                      <FormattedMessage id={item.name} />
                      {item.link === "/doctor/chat" && <ChatBadge userId={userInfo?.id} />}
                    </Link>
                  );
                })}
              </nav>
            ) : (
              <Navigator menus={menuApp} />
            )}
          </div>
        </div>

        <div className="header-content-right">
          {fullName && (
            <div
              className="header-user"
              title={`${fullName}${roleLabel ? ` (${roleLabel})` : ""}`}
            >
              <span className="header-avatar">{initials}</span>
              <div className="header-user-meta">
                <span className="nameuser">{fullName}</span>
                {roleLabel && <span className="header-role">{roleLabel}</span>}
              </div>
            </div>
          )}

          <div className="language" role="group" aria-label={language === "en" ? "Language" : "Ngôn ngữ"}>
            <button
              type="button"
              className={`lang-btn ${
                language === LANGUAGE.VI ? "active active-vi" : ""
              }`}
              onClick={() => this.handleChangeLanguage(LANGUAGE.VI)}
            >
              VI
            </button>
            <button
              type="button"
              className={`lang-btn ${
                language === LANGUAGE.EN ? "active active-en" : ""
              }`}
              onClick={() => this.handleChangeLanguage(LANGUAGE.EN)}
            >
              EN
            </button>
          </div>

          <button
            type="button"
            className="btn btn-logout"
            onClick={processLogout}
            title={language === LANGUAGE.EN ? "Logout" : "Đăng xuất"}
          >
            <LogOut size={15} strokeWidth={2} />
            <span>{language === LANGUAGE.EN ? "Logout" : "Đăng xuất"}</span>
          </button>
        </div>
      </header>
    );
  }
}

const mapStateToProps = (state) => {
  return {
    isLoggedIn: state.user.isLoggedIn,
    userInfo: state.user.userInfo,
    language: state.app.language,
  };
};

const mapDispatchToProps = (dispatch) => {
  return {
    processLogout: async () => {
      try {
        await postLogout();
      } catch (e) {
        console.log(e);
      }
      disconnectSocket();
      dispatch(actions.processLogout());
    },
    changeLanguageRedux: (language) =>
      dispatch(actions.changeLanguage(language)),
  };
};

export default withRouter(
  connect(mapStateToProps, mapDispatchToProps)(Header)
);
