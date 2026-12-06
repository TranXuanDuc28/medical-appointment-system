import React, { useState } from "react";
import { useSelector } from "react-redux";
import { X } from "lucide-react";
import { LANGUAGE } from "../../utils";
import useRealtimeChat from "../../hooks/useRealtimeChat";
import LoginModal from "../Auth/LoginModal";
import ChatNotification from "./ChatNotification";
import ChatAvatar from "./shared/ChatAvatar";
import ChatMessageList from "./shared/ChatMessageList";
import ChatComposer from "./shared/ChatComposer";
import { getDisplayName } from "./shared/chatUtils";
import { getChatCopy } from "./chatI18n";
import "./shared/ChatWorkspace.scss";

export default function PatientChatBox({ doctor, onClose }) {
  const patient = useSelector((state) => state.patient.patientInfo);
  const isLoggedInPatient = useSelector(
    (state) => state.patient.isLoggedInPatient
  );
  const language = useSelector((state) => state.app.language);
  const t = getChatCopy(language);

  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showNotification, setShowNotification] = useState(false);
  const [previewImg, setPreviewImg] = useState(null);

  const chat = useRealtimeChat({
    user: isLoggedInPatient ? patient : null,
    mode: "patient",
    initialPeer: doctor ? { ...doctor, roleId: "R2" } : null,
    onRequireAuth: () => setShowNotification(true),
    messagesCopy: t,
  });

  const isOnline = doctor && chat.onlineIdSet.has(Number(doctor.id));
  const pos =
    language === LANGUAGE.EN
      ? doctor?.positionData?.valueEn
      : doctor?.positionData?.valueVi;

  return (
    <>
      <div className="cw-floating-box">
        <div className="cw-floating-head">
          <div className="cw-floating-peer">
            <ChatAvatar user={doctor} size="md" isOnline={isOnline} />
            <div style={{ minWidth: 0 }}>
              <div className="cw-floating-name">{getDisplayName(doctor)}</div>
              <div className="cw-floating-sub">
                {pos && pos !== "None" && pos !== "Không"
                  ? `${pos} · `
                  : ""}
                {isOnline ? t.onlineNow : t.offline}
              </div>
            </div>
          </div>
          <button
            type="button"
            className="cw-floating-close"
            onClick={onClose}
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        <ChatMessageList
          messages={chat.messages}
          currentUserId={isLoggedInPatient ? patient?.id : null}
          isLoadingMsgs={chat.isLoadingMsgs}
          isLoadingMore={chat.isLoadingMore}
          hasMore={chat.hasMore}
          shouldScrollBottomRef={chat.shouldScrollBottomRef}
          onLoadMore={chat.loadMore}
          onDeleteMessage={chat.deleteMessage}
          onPreviewImage={setPreviewImg}
          offlineNotice={!isOnline ? t.offlineNotice : null}
          compact={true}
          t={t}
        />

        <ChatComposer
          onSend={chat.sendMessage}
          isUploading={chat.isUploading}
          quickReplies={t.patientQuickReplies}
          placeholder={
            !isLoggedInPatient ? t.inputLoginPlaceholder : t.inputPlaceholder
          }
          compact={true}
          inputId={`pcb-file-input-${doctor?.id || "mini"}`}
          t={t}
        />
      </div>

      {previewImg && (
        <div className="cw-lightbox" onClick={() => setPreviewImg(null)}>
          <button
            type="button"
            className="cw-lightbox-close"
            onClick={() => setPreviewImg(null)}
            aria-label="Close"
          >
            <X size={22} />
          </button>
          <img
            src={previewImg}
            alt="preview"
            onClick={(e) => e.stopPropagation()}
          />
        </div>
      )}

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
    </>
  );
}
