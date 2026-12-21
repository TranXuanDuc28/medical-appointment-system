import React, { useState } from "react";
import { useSelector } from "react-redux";
import { useHistory, useLocation } from "react-router-dom";
import { toast } from "react-toastify";
import {
  CalendarCheck,
  Home,
  MessageCircle,
  Stethoscope,
  Ticket,
} from "lucide-react";
import { LANGUAGE } from "../../utils";
import LoginModal from "../Auth/LoginModal";
import "./MobileBottomNav.scss";

function MobileBottomNav() {
  const history = useHistory();
  const location = useLocation();
  const language = useSelector((state) => state.app.language);
  const isLoggedInPatient = useSelector(
    (state) => state.patient.isLoggedInPatient
  );
  const patientInfo = useSelector((state) => state.patient.patientInfo);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [pendingRoute, setPendingRoute] = useState(null);

  const isVi = language !== LANGUAGE.EN;
  const pathname = (location && location.pathname) || "";

  const go = (route, requiresAuth = false) => {
    if (requiresAuth && !(isLoggedInPatient && patientInfo)) {
      toast.info(
        route === "/ve-kham"
          ? isVi
            ? "Vui lòng đăng nhập để xem vé khám và hàng đợi của bạn."
            : "Please sign in to view your queue ticket."
          : isVi
          ? "Vui lòng đăng nhập để xem lịch hẹn của bạn."
          : "Please sign in to view your appointments."
      );
      setPendingRoute(route);
      setShowLoginModal(true);
      return;
    }
    history.push(route);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleLoginSuccess = () => {
    setShowLoginModal(false);
    if (pendingRoute) {
      const target = pendingRoute;
      setPendingRoute(null);
      history.push(target);
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };

  const items = [
    {
      key: "home",
      label: isVi ? "Trang chủ" : "Home",
      icon: Home,
      active: pathname === "/" || pathname === "/home",
      onClick: () => go("/home"),
    },
    {
      key: "doctors",
      label: isVi ? "Bác sĩ" : "Doctors",
      icon: Stethoscope,
      active:
        pathname === "/doctors" || pathname.startsWith("/detail-doctor"),
      onClick: () => go("/doctors"),
    },
    {
      key: "queue",
      label: isVi ? "Vé khám" : "Queue",
      icon: Ticket,
      active: pathname === "/ve-kham",
      onClick: () => go("/ve-kham", true),
    },
    {
      key: "appointments",
      label: isVi ? "Lịch hẹn" : "Bookings",
      icon: CalendarCheck,
      active: pathname === "/lich-hen",
      onClick: () => go("/lich-hen", true),
    },
    {
      key: "chat",
      label: isVi ? "Tư vấn" : "Chat",
      icon: MessageCircle,
      active: pathname === "/chat-patient",
      onClick: () => go("/chat-patient"),
    },
  ];

  return (
    <>
      <nav
        className="lc-mobile-bottom-nav"
        aria-label={isVi ? "Điều hướng nhanh di động" : "Mobile quick navigation"}
      >
        {items.map((item) => {
          const IconComp = item.icon;
          return (
            <button
              key={item.key}
              type="button"
              className={`mbn-item ${item.active ? "is-active" : ""}`}
              onClick={item.onClick}
              aria-current={item.active ? "page" : undefined}
            >
              <span className="mbn-icon-wrap">
                <IconComp size={19} strokeWidth={item.active ? 2.3 : 1.9} />
              </span>
              <span className="mbn-label">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {showLoginModal && (
        <LoginModal
          onClose={() => {
            setShowLoginModal(false);
            setPendingRoute(null);
          }}
          onLoginSuccess={handleLoginSuccess}
        />
      )}
    </>
  );
}

export default MobileBottomNav;
