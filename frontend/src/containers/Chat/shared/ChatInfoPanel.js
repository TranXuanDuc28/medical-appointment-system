import React, { useMemo } from "react";
import {
  Award,
  Building2,
  Clock,
  FileText,
  Image as ImageIcon,
  Mail,
  MapPin,
  Phone,
  Stethoscope,
  X,
} from "lucide-react";
import { LANGUAGE } from "../../../utils";
import ChatAvatar from "./ChatAvatar";
import { getDisplayName } from "./chatUtils";

const isDemoEmail = (email) =>
  !email || /\.local$/i.test(String(email).trim());

const isPlaceholderPhone = (phone) =>
  !phone || /^0\d{2,3}0{5,}$/.test(String(phone).replace(/\s+/g, ""));

export default function ChatInfoPanel({
  currentUser,
  selectedPeer,
  isPeerOnline,
  offlineText,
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
    const isDoctorPeer = selectedPeer.roleId === "R2";
    const specialtyName = selectedPeer.specialtyData
      ? language === LANGUAGE.EN
        ? selectedPeer.specialtyData.nameEn || selectedPeer.specialtyData.nameVi
        : selectedPeer.specialtyData.nameVi || selectedPeer.specialtyData.nameEn
      : "";
    const roomText = selectedPeer.roomCode
      ? selectedPeer.roomFloor
        ? `${selectedPeer.roomCode} (${t.floorLabel(selectedPeer.roomFloor)})`
        : selectedPeer.roomCode
      : "";
    const showEmail =
      Boolean(selectedPeer.email) &&
      (!isDoctorPeer || !isDemoEmail(selectedPeer.email));
    const showPhone =
      Boolean(selectedPeer.phoneNumber) &&
      (!isDoctorPeer || !isPlaceholderPhone(selectedPeer.phoneNumber));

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
              <span className="cw-role-pill">
                {specialtyName || peerRoleLabel}
              </span>
              <span className={`cw-live-pill ${isPeerOnline ? "is-on" : "is-off"}`}>
                {isPeerOnline ? t.onlineNow : offlineText || t.offline}
              </span>
            </div>
          </div>

          <div className="cw-detail-list">
            {specialtyName && (
              <div className="cw-detail-row">
                <Stethoscope size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblSpecialty}</div>
                  <div className="cw-detail-val">{specialtyName}</div>
                </div>
              </div>
            )}
            {pos && pos !== "None" && pos !== "Không" && (
              <div className="cw-detail-row">
                <Award size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblPosition}</div>
                  <div className="cw-detail-val">{pos}</div>
                </div>
              </div>
            )}
            {Number(selectedPeer.yearsOfExperience) > 0 && (
              <div className="cw-detail-row">
                <Clock size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblExperience}</div>
                  <div className="cw-detail-val">
                    {t.yearsExp(selectedPeer.yearsOfExperience)}
                  </div>
                </div>
              </div>
            )}
            {roomText && (
              <div className="cw-detail-row">
                <Building2 size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblRoom}</div>
                  <div className="cw-detail-val">{roomText}</div>
                </div>
              </div>
            )}
            {showEmail && (
              <div className="cw-detail-row">
                <Mail size={14} />
                <div>
                  <div className="cw-detail-lbl">{t.lblEmail}</div>
                  <div className="cw-detail-val">{selectedPeer.email}</div>
                </div>
              </div>
            )}
            {showPhone && (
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
