import React, { useMemo } from "react";
import { Award, FileText, Image as ImageIcon, Mail, MapPin, Phone, X } from "lucide-react";
import { LANGUAGE } from "../../../utils";
import ChatAvatar from "./ChatAvatar";
import { getDisplayName } from "./chatUtils";

export default function ChatInfoPanel({
  currentUser,
  selectedPeer,
  isPeerOnline,
  isConnected,
  messages,
  onPreviewImage,
  partnerAction = null,
  selfAction = null,
  isDrawerOpen = false,
  onCloseDrawer = null,
  language,
  t,
}) {
  const sharedMedia = useMemo(
    () => (messages || []).filter((m) => Boolean(m.file_url)),
    [messages]
  );

  if (selectedPeer) {
    const peerRoleLabel =
      selectedPeer.roleId && t.roleLabels[selectedPeer.roleId]
        ? t.roleLabels[selectedPeer.roleId]
        : t.roleLabels.R3;
    const pos =
      language === LANGUAGE.EN
        ? selectedPeer.positionData?.valueEn
        : selectedPeer.positionData?.valueVi;

    return (
      <aside className={`cw-info-panel ${isDrawerOpen ? "is-drawer-open" : ""}`}>
        {isDrawerOpen && onCloseDrawer && (
          <div className="cw-drawer-top">
            <span>{t.partnerInfoTitle}</span>
            <button
              type="button"
              className="cw-drawer-close"
              onClick={onCloseDrawer}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        )}
        <div className="cw-info-card">
          <div className="cw-info-section-title">{t.partnerInfoTitle}</div>
          <div className="cw-profile-hero">
            <ChatAvatar user={selectedPeer} size="lg" isOnline={isPeerOnline} />
            <div className="cw-profile-name">{getDisplayName(selectedPeer)}</div>
            <div className="cw-profile-badges">
              <span className="cw-role-pill">{peerRoleLabel}</span>
              <span className={`cw-live-pill ${isPeerOnline ? "is-on" : "is-off"}`}>
                {isPeerOnline ? t.onlineNow : t.offline}
              </span>
            </div>
          </div>

          <div className="cw-detail-list">
            {pos && pos !== "None" && pos !== "Không" && (
              <div className="cw-detail-row">
                <Award size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblPosition}</div>
                  <div className="cw-detail-val">{pos}</div>
                </div>
              </div>
            )}
            <div className="cw-detail-row">
              <Mail size={14} />
              <div>
                <div className="cw-detail-lbl">{t.lblEmail}</div>
                <div className="cw-detail-val">
                  {selectedPeer.email || t.notUpdated}
                </div>
              </div>
            </div>
            {selectedPeer.phoneNumber && (
              <div className="cw-detail-row">
                <Phone size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblPhone}</div>
                  <div className="cw-detail-val">{selectedPeer.phoneNumber}</div>
                </div>
              </div>
            )}
            {selectedPeer.address && (
              <div className="cw-detail-row">
                <MapPin size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblAddress}</div>
                  <div className="cw-detail-val">{selectedPeer.address}</div>
                </div>
              </div>
            )}
          </div>

          {partnerAction}
        </div>

        <div className="cw-info-card">
          <div className="cw-info-section-title">
            <ImageIcon size={14} />
            <span>
              {t.sharedMediaTitle} ({sharedMedia.length})
            </span>
          </div>
          {sharedMedia.length > 0 ? (
            <div className="cw-media-grid">
              {sharedMedia.map((m, i) => {
                const isImg = m.file_type && m.file_type.startsWith("image");
                return isImg ? (
                  <button
                    type="button"
                    key={m.id || i}
                    className="cw-media-thumb"
                    onClick={() => onPreviewImage && onPreviewImage(m.file_url)}
                    title={m.file_name || t.clickToZoom}
                  >
                    <img src={m.file_url} alt={m.file_name || "media"} />
                  </button>
                ) : (
                  <a
                    key={m.id || i}
                    href={m.file_url}
                    download={m.file_name || true}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="cw-media-file"
                    title={m.file_name}
                  >
                    <FileText size={16} />
                    <span>{m.file_name || t.downloadFile}</span>
                  </a>
                );
              })}
            </div>
          ) : (
            <div className="cw-media-empty">{t.noSharedMedia}</div>
          )}
        </div>
      </aside>
    );
  }

  // Idle state: show logged-in account card
  if (!currentUser) return <aside className="cw-info-panel" />;

  const myRoleLabel = t.roleLabels[currentUser.roleId] || t.roleLabels.R3;
  return (
    <aside className="cw-info-panel">
      <div className="cw-info-card">
        <div className="cw-info-section-title">{t.myProfileTitle}</div>
        <div className="cw-profile-hero">
          <ChatAvatar user={currentUser} size="lg" isOnline={isConnected} />
          <div className="cw-profile-name">{getDisplayName(currentUser)}</div>
          <div className="cw-profile-badges">
            {myRoleLabel && <span className="cw-role-pill">{myRoleLabel}</span>}
            <span className={`cw-live-pill ${isConnected ? "is-on" : "is-off"}`}>
              {isConnected ? t.connected : t.reconnecting}
            </span>
          </div>
        </div>

        <div className="cw-detail-list">
          <div className="cw-detail-row">
            <Mail size={14} />
            <div>
              <div className="cw-detail-lbl">{t.lblEmail}</div>
              <div className="cw-detail-val">{currentUser.email || "—"}</div>
            </div>
          </div>
        </div>

        {selfAction}
      </div>
    </aside>
  );
}
