import React, { useCallback, useEffect, useRef, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import { CalendarPlus, User } from "lucide-react";
import axios from "../../axios";
import useRealtimeChat from "../../hooks/useRealtimeChat";
import { setSelectedDoctor } from "../../store/actions/chatActions";
import HomeHeader from "../HomePage/HomeHeader";
import LoginModal from "../Auth/LoginModal";
import ChatNotification from "./ChatNotification";
import ChatWorkspace from "./shared/ChatWorkspace";
import { getChatCopy } from "./chatI18n";

export default function PatientChat() {
  const dispatch = useDispatch();
  const location = useLocation();
  const appliedQueryDoctorRef = useRef(null);
  const patient = useSelector((state) => state.patient.patientInfo);
  const isLoggedInPatient = useSelector(
    (state) => state.patient.isLoggedInPatient
  );
  const selectedDoctorFromRedux = useSelector(
    (state) => state.chat.selectedDoctor
  );
  const language = useSelector((state) => state.app.language);
  const t = getChatCopy(language);

  const [publicDoctors, setPublicDoctors] = useState([]);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotification, setShowNotification] = useState(false);

  // Phiếu tóm tắt tiền khám từ trợ lý AI (nút "Gặp bác sĩ")
  const [handoffDraft, setHandoffDraft] = useState(() => {
    const soap = sessionStorage.getItem("lc_handoff_soap") || "";
    // ô nhập là một dòng nên gộp các dòng lại
    return soap.replace(/[*#]/g, "").replace(/\s*\n+\s*/g, " · ").slice(0, 900);
  });
  const clearHandoff = useCallback(() => {
    sessionStorage.removeItem("lc_handoff_soap");
    setHandoffDraft("");
  }, []);

  // Tải danh sách bác sĩ công khai làm fallback cho khách chưa đăng nhập
  useEffect(() => {
    axios
      .get("/api/get_all_doctor")
      .then((res) => {
        if (res && res.errCode === 0 && Array.isArray(res.data)) {
          setPublicDoctors(
            res.data.map((d) => ({
              ...d,
              roleId: "R2",
            }))
          );
        }
      })
      .catch(() => setPublicDoctors([]));
  }, []);

  const chat = useRealtimeChat({
    user: isLoggedInPatient ? patient : null,
    mode: "patient",
    initialPeer: selectedDoctorFromRedux,
    fallbackContacts: publicDoctors,
    onRequireAuth: () => setShowNotification(true),
    messagesCopy: t,
  });

  // Đồng bộ lựa chọn bác sĩ vào Redux để giữ nguyên khi chuyển trang
  const handleSelectPeer = (peer) => {
    dispatch(setSelectedDoctor(peer));
    chat.selectPeer(peer);
  };

  // Tự động chọn sẵn bác sĩ nếu đi từ liên kết ngữ cảnh (?doctorId=...)
  useEffect(() => {
    const params = new URLSearchParams(location.search || "");
    const targetDoctorId = params.get("doctorId");
    if (!targetDoctorId || appliedQueryDoctorRef.current === targetDoctorId) {
      return;
    }
    const pool = Array.isArray(chat.contacts) && chat.contacts.length > 0
      ? chat.contacts
      : publicDoctors;
    const matched = pool.find((d) => String(d.id) === String(targetDoctorId));
    if (matched) {
      appliedQueryDoctorRef.current = targetDoctorId;
      dispatch(setSelectedDoctor(matched));
      chat.selectPeer(matched);
    }
  }, [location.search, chat.contacts, publicDoctors, dispatch, chat]);

  const selectedPeer = chat.selectedPeer;

  return (
    <div className="cw-patient-root">
      <HomeHeader isShowBanner={false} />

      <ChatWorkspace
        chat={{ ...chat, selectPeer: handleSelectPeer }}
        currentUser={isLoggedInPatient ? patient : null}
        language={language}
        t={t}
        sidebarTitle={t.patientTitle}
        searchPlaceholder={t.patientSearchPh}
        contactsTabLabel={t.tabPatientDoctors}
        emptyConversationsHint={t.noConversationsPatientHint}
        defaultTab="contacts"
        welcomeTitle={t.selectPromptPatientTitle}
        welcomeSub={t.selectPromptPatientSub}
        statContactsLabel={t.statPatientContacts}
        quickReplies={t.patientQuickReplies}
        initialDraft={handoffDraft}
        onDraftUsed={clearHandoff}
        showOfflineNotice={true}
        isGuest={!isLoggedInPatient}
        onLoginClick={() => setShowLoginModal(true)}
        heightClass="is-patient-page"
        fileInputId="pc-file-input"
        headerAction={
          selectedPeer ? (
            <Link
              to={`/detail-doctor/${selectedPeer.id}`}
              className="cw-header-chip is-subtle"
            >
              <User size={14} />
              <span>{t.btnViewProfile}</span>
            </Link>
          ) : null
        }
        partnerAction={
          selectedPeer ? (
            <Link
              to={`/detail-doctor/${selectedPeer.id}`}
              className="cw-action-btn is-primary"
            >
              <CalendarPlus size={15} />
              <span>{t.btnBookDoctor}</span>
            </Link>
          ) : null
        }
      />

      {showLoginModal && (
        <LoginModal
          onClose={() => setShowLoginModal(false)}
          onLoginSuccess={() => setShowLoginModal(false)}
        />
      )}

      {showNotification && (
        <ChatNotification
          onLoginClick={() => {
            setShowNotification(false);
            setShowLoginModal(true);
          }}
          onClose={() => setShowNotification(false)}
        />
      )}
    </div>
  );
}
