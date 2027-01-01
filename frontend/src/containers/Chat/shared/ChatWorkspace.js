import React, { useEffect, useState } from "react";
import { ArrowLeft, Info, MessageCircle, X } from "lucide-react";
import { LANGUAGE } from "../../../utils";
import ChatAvatar from "./ChatAvatar";
import ChatSidebar from "./ChatSidebar";
import ChatMessageList from "./ChatMessageList";
import ChatComposer from "./ChatComposer";
import ChatInfoPanel from "./ChatInfoPanel";
import { formatLastSeen, getDisplayName } from "./chatUtils";
import "./ChatWorkspace.scss";

/**
 * Khung giao diện Chat 3 cột dùng chung chuẩn Life Care (responsive Desktop / Tablet / Mobile)
 * cho cả Bác sĩ (/doctor/chat) và Bệnh nhân (/chat-patient).
 */
export default function ChatWorkspace({
  chat,
  currentUser,
  language,
  t,
  sidebarTitle,
  searchPlaceholder,
  contactsTabLabel,
  emptyConversationsHint,
  defaultTab = "conversations",
  welcomeTitle,
  welcomeSub,
  statContactsLabel,
  quickReplies = [],
  attachment = "",
  onClearAttachment,
  headerAction = null,
  partnerAction = null,
  selfAction = null,
  showOfflineNotice = false,
  isGuest = false,
  onLoginClick = null,
  heightClass = "",
  fileInputId = "cw-file-input",
}) {
  const [previewImg, setPreviewImg] = useState(null);
  const [mobileShowChat, setMobileShowChat] = useState(Boolean(chat.selectedPeer));
  const [isInfoDrawerOpen, setIsInfoDrawerOpen] = useState(false);

  const selectedPeer = chat.selectedPeer;
  // Vẽ lại mỗi phút để "X phút trước" tự tăng
  const [, setTick] = React.useState(0);
  React.useEffect(() => {
    const timer = setInterval(() => setTick((n) => n + 1), 60000);
    return () => clearInterval(timer);
  }, []);
  const lastSeenText =
    (selectedPeer && formatLastSeen(chat.lastSeenMap?.[Number(selectedPeer.id)], language)) || t.offline;
  const isPeerOnline =
    selectedPeer && chat.onlineIdSet.has(Number(selectedPeer.id));

  // Khi có peer được chọn sẵn (VD chuyển từ trang chi tiết bác sĩ), mở khung chat trên mobile
  useEffect(() => {
    if (selectedPeer?.id) {
      setMobileShowChat(true);
    }
  }, [selectedPeer?.id]);

  const handleSelectPeer = (peer) => {
    chat.selectPeer(peer);
    setMobileShowChat(true);
    setIsInfoDrawerOpen(false);
  };

  const handleBackToList = () => {
    setMobileShowChat(false);
    setIsInfoDrawerOpen(false);
  };

  const peerSubMeta = () => {
    if (!selectedPeer) return "";
    const spec = selectedPeer.specialtyData
      ? language === LANGUAGE.EN
        ? selectedPeer.specialtyData.nameEn || selectedPeer.specialtyData.nameVi
        : selectedPeer.specialtyData.nameVi || selectedPeer.specialtyData.nameEn
      : "";
    const pos =
      language === LANGUAGE.EN
        ? selectedPeer.positionData?.valueEn
        : selectedPeer.positionData?.valueVi;
    const cleanPos = pos && pos !== "None" && pos !== "Không" ? pos : "";
    if (spec && cleanPos) return `${spec} · ${cleanPos}`;
    if (spec) return spec;
    if (cleanPos) return cleanPos;
    return selectedPeer.email || "";
  };

  return (
    <div
      className={`cw-page ${heightClass} ${
        mobileShowChat && selectedPeer ? "is-mobile-chat" : "is-mobile-list"
      }`}
    >
      <div className="cw-shell">
        <ChatSidebar
          title={sidebarTitle}
          searchPlaceholder={searchPlaceholder}
          contactsTabLabel={contactsTabLabel}
          emptyConversationsHint={emptyConversationsHint}
          defaultTab={defaultTab}
          isGuest={isGuest}
          onLoginClick={onLoginClick}
          isConnected={chat.isConnected}
          onlineIdSet={chat.onlineIdSet}
          onlinePeerCount={chat.onlinePeerCount}
          conversations={chat.conversations}
          contacts={chat.contacts}
          isLoadingContacts={chat.isLoadingContacts}
          selectedPeer={selectedPeer}
          onSelectPeer={handleSelectPeer}
          unreadMap={chat.unreadMap}
          totalUnread={chat.totalUnread}
          onRefresh={chat.refreshContacts}
          language={language}
          t={t}
        />

        <section className="cw-main">
          {selectedPeer ? (
            <>
              <div className="cw-chat-head">
                <div className="cw-chat-peer">
                  <button
                    type="button"
                    className="cw-mobile-back"
                    onClick={handleBackToList}
                    title={t.btnBackToList}
                    aria-label={t.btnBackToList}
                  >
                    <ArrowLeft size={19} />
                  </button>
                  <ChatAvatar
                    user={selectedPeer}
                    size="md"
                    isOnline={isPeerOnline}
                  />
                  <div className="cw-peer-text">
                    <div className="cw-peer-name">
                      {getDisplayName(selectedPeer)}
                    </div>
                    <div className="cw-peer-meta">
                      <span
                        className={`cw-status-text ${
                          isPeerOnline ? "is-on" : "is-off"
                        }`}
                      >
                        {isPeerOnline ? t.onlineNow : lastSeenText}
                      </span>
                      {peerSubMeta() && (
                        <>
                          <span className="cw-meta-sep">·</span>
                          <span className="cw-meta-sub">{peerSubMeta()}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="cw-chat-head-actions">
                  {headerAction && (
                    <div className="cw-head-extra">{headerAction}</div>
                  )}
                  <button
                    type="button"
                    className="cw-info-toggle-btn"
                    onClick={() => setIsInfoDrawerOpen(true)}
                    title={t.btnToggleInfo}
                    aria-label={t.btnToggleInfo}
                  >
                    <Info size={18} />
                  </button>
                </div>
              </div>

              <ChatMessageList
                messages={chat.messages}
                currentUserId={currentUser?.id}
                selectedPeer={selectedPeer}
                peerMeta={peerSubMeta()}
                isPeerOnline={isPeerOnline}
                isGuest={isGuest}
                onLoginClick={onLoginClick}
                isLoadingMsgs={chat.isLoadingMsgs}
                isLoadingMore={chat.isLoadingMore}
                hasMore={chat.hasMore}
                shouldScrollBottomRef={chat.shouldScrollBottomRef}
                onLoadMore={chat.loadMore}
                onDeleteMessage={chat.deleteMessage}
                onPreviewImage={setPreviewImg}
                quickReplies={quickReplies}
                onQuickSend={(text) => chat.sendMessage(text, [])}
                offlineNotice={
                  showOfflineNotice && !isPeerOnline ? t.offlineNotice : null
                }
                t={t}
              />

              <ChatComposer
                onSend={chat.sendMessage}
                attachment={attachment}
                onClearAttachment={onClearAttachment}
                isUploading={chat.isUploading}
                quickReplies={quickReplies}
                placeholder={
                  isGuest ? t.inputLoginPlaceholder : t.inputPlaceholder
                }
                inputId={fileInputId}
                t={t}
              />
            </>
          ) : (
            <div className="cw-welcome">
              <div className="cw-welcome-icon">
                <MessageCircle size={34} />
              </div>
              <h3>{welcomeTitle}</h3>
              <p>{welcomeSub}</p>

              <div className="cw-welcome-stats">
                <div className="cw-w-stat">
                  <div className="cw-w-val">{chat.conversations.length}</div>
                  <div className="cw-w-lbl">{t.statConversations}</div>
                </div>
                <div className="cw-w-stat">
                  <div className="cw-w-val">{chat.contacts.length}</div>
                  <div className="cw-w-lbl">{statContactsLabel}</div>
                </div>
                <div className="cw-w-stat is-green">
                  <div className="cw-w-val">{chat.onlinePeerCount}</div>
                  <div className="cw-w-lbl">{t.statOnline}</div>
                </div>
              </div>
            </div>
          )}
        </section>

        {isInfoDrawerOpen && (
          <div
            className="cw-drawer-backdrop"
            onClick={() => setIsInfoDrawerOpen(false)}
          />
        )}

        <ChatInfoPanel
          currentUser={currentUser}
          selectedPeer={selectedPeer}
          isPeerOnline={isPeerOnline}
          offlineText={lastSeenText}
          isConnected={chat.isConnected}
          messages={chat.messages}
          onPreviewImage={(url) => {
            setIsInfoDrawerOpen(false);
            setPreviewImg(url);
          }}
          partnerAction={partnerAction}
          selfAction={selfAction}
          isDrawerOpen={isInfoDrawerOpen}
          onCloseDrawer={() => setIsInfoDrawerOpen(false)}
          language={language}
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
    </div>
  );
}
