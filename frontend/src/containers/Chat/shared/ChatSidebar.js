import React, { useMemo, useState } from "react";
import {
  Loader2,
  LogIn,
  MessageCircle,
  RefreshCw,
  Search,
  Users,
  Wifi,
  WifiOff,
  X,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import ChatAvatar from "./ChatAvatar";
import { formatListTime, getDisplayName, normalizeSearch } from "./chatUtils";

export default function ChatSidebar({
  title,
  searchPlaceholder,
  contactsTabLabel,
  emptyConversationsHint,
  defaultTab = "conversations",
  isGuest = false,
  onLoginClick = null,
  isConnected,
  onlineIdSet,
  onlinePeerCount,
  conversations,
  contacts,
  isLoadingContacts,
  selectedPeer,
  onSelectPeer,
  unreadMap,
  totalUnread,
  onRefresh,
  language,
  t,
}) {
  const [activeTab, setActiveTab] = useState(defaultTab);
  const [searchQuery, setSearchQuery] = useState("");

  const filteredList = useMemo(() => {
    const source = activeTab === "conversations" ? conversations : contacts;
    const q = normalizeSearch(searchQuery);
    if (!q) return source;
    return source.filter((item) => {
      const pos =
        language === LANGUAGE.EN
          ? item.positionData?.valueEn
          : item.positionData?.valueVi;
      const specName = item.specialtyData
        ? `${item.specialtyData.nameVi || ""} ${item.specialtyData.nameEn || ""}`
        : "";
      const hay = normalizeSearch(
        [
          getDisplayName(item),
          specName,
          pos,
          item.roomCode,
          item.email,
          item.phoneNumber,
        ].join(" ")
      );
      return hay.includes(q);
    });
  }, [activeTab, conversations, contacts, searchQuery, language]);

  const renderSubtitle = (item) => {
    if (item.lastMessage || item.lastFileName) {
      const prefix = item.isLastMine ? t.youPrefix : "";
      if (item.lastMessage) return `${prefix}${item.lastMessage}`;
      const label = item.lastFileType?.startsWith("image")
        ? t.imageLabel
        : `${t.attachmentLabel}: ${item.lastFileName}`;
      return `${prefix}${label}`;
    }
    const spec = item.specialtyData
      ? language === LANGUAGE.EN
        ? item.specialtyData.nameEn || item.specialtyData.nameVi
        : item.specialtyData.nameVi || item.specialtyData.nameEn
      : "";
    const pos =
      language === LANGUAGE.EN
        ? item.positionData?.valueEn
        : item.positionData?.valueVi;
    const cleanPos = pos && pos !== "None" && pos !== "Không" ? pos : "";
    if (spec && cleanPos) return `${spec} · ${cleanPos}`;
    if (spec) return spec;
    if (cleanPos) return cleanPos;
    return item.email || item.phoneNumber || "";
  };

  return (
    <aside className="cw-sidebar">
      <div className="cw-side-head">
        <div className="cw-side-title-row">
          <div className="cw-side-title">
            <MessageCircle size={19} className="text-primary" />
            <span>{title}</span>
          </div>
          <div className="cw-side-head-btns">
            {isGuest && onLoginClick ? (
              <button
                type="button"
                className="cw-login-pill"
                onClick={onLoginClick}
              >
                <LogIn size={13} />
                <span>{t.loginBtn}</span>
              </button>
            ) : (
              <button
                type="button"
                className="cw-icon-btn"
                onClick={onRefresh}
                title={t.refreshContacts}
                disabled={isLoadingContacts}
              >
                <RefreshCw
                  size={15}
                  className={isLoadingContacts ? "cw-spin" : ""}
                />
              </button>
            )}
          </div>
        </div>

        <div className="cw-conn-bar">
          <span
            className={`cw-conn-pill ${
              isGuest ? "is-muted" : isConnected ? "is-on" : "is-off"
            }`}
          >
            {isGuest ? (
              <WifiOff size={12} />
            ) : isConnected ? (
              <Wifi size={12} />
            ) : (
              <WifiOff size={12} />
            )}
            <span>
              {isGuest
                ? t.guestMode
                : isConnected
                ? t.connected
                : t.reconnecting}
            </span>
          </span>
          <span className="cw-online-summary">
            {t.onlineCount(onlinePeerCount)}
          </span>
        </div>

        <div className="cw-search-box">
          <Search size={15} className="cw-search-icon" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder={searchPlaceholder}
          />
          {searchQuery && (
            <button
              type="button"
              className="cw-search-clear"
              onClick={() => setSearchQuery("")}
              aria-label="Clear"
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className="cw-tabs">
          <button
            type="button"
            className={`cw-tab ${
              activeTab === "conversations" ? "is-active" : ""
            }`}
            onClick={() => setActiveTab("conversations")}
          >
            <MessageCircle size={14} />
            <span>{t.tabConversations}</span>
            {totalUnread > 0 && (
              <span className="cw-tab-badge">{totalUnread}</span>
            )}
          </button>
          <button
            type="button"
            className={`cw-tab ${activeTab === "contacts" ? "is-active" : ""}`}
            onClick={() => setActiveTab("contacts")}
          >
            <Users size={14} />
            <span>{contactsTabLabel}</span>
            <span className="cw-tab-count">{contacts.length}</span>
          </button>
        </div>
      </div>

      <div className="cw-list">
        {isLoadingContacts && filteredList.length === 0 ? (
          <div className="cw-list-empty">
            <Loader2 size={22} className="cw-spin text-primary" />
          </div>
        ) : filteredList.length > 0 ? (
          filteredList.map((item) => {
            const isSelected =
              selectedPeer && Number(selectedPeer.id) === Number(item.id);
            const isOnline = onlineIdSet.has(Number(item.id));
            const unread = unreadMap[Number(item.id)] || 0;

            return (
              <button
                type="button"
                key={item.id}
                className={`cw-contact-item ${isSelected ? "is-selected" : ""}`}
                onClick={() => onSelectPeer(item)}
              >
                <ChatAvatar user={item} size="md" isOnline={isOnline} />
                <div className="cw-contact-body">
                  <div className="cw-contact-top">
                    <span className="cw-contact-name">
                      {getDisplayName(item)}
                    </span>
                    {item.lastMessageAt && (
                      <span className="cw-contact-time">
                        {formatListTime(item.lastMessageAt, t)}
                      </span>
                    )}
                  </div>
                  <div className="cw-contact-bottom">
                    <span
                      className={`cw-contact-preview ${
                        unread > 0 ? "is-unread" : ""
                      }`}
                    >
                      {renderSubtitle(item)}
                    </span>
                    {unread > 0 && (
                      <span className="cw-unread-pill">{unread}</span>
                    )}
                  </div>
                </div>
              </button>
            );
          })
        ) : (
          <div className="cw-list-empty">
            <MessageCircle size={28} className="opacity-40" />
            <div className="cw-empty-title">
              {searchQuery
                ? t.noSearchMatch
                : activeTab === "conversations"
                ? t.noConversations
                : t.noContacts}
            </div>
            {!searchQuery && activeTab === "conversations" && (
              <div className="cw-empty-sub">{emptyConversationsHint}</div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}
