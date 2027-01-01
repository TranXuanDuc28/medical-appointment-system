import { showConfirm } from "../../../components/dialog/dialog";
import React, { useEffect, useRef } from "react";
import dayjs from "dayjs";
import {
  ChevronUp,
  Download,
  FileText,
  Info,
  Loader2,
  LogIn,
  MessageCircle,
  Send,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import ChatAvatar from "./ChatAvatar";
import { formatDateGroup, getDisplayName } from "./chatUtils";

export default function ChatMessageList({
  messages,
  currentUserId,
  selectedPeer = null,
  peerMeta = "",
  isPeerOnline = false,
  isGuest = false,
  onLoginClick = null,
  isLoadingMsgs,
  isLoadingMore,
  hasMore,
  shouldScrollBottomRef,
  onLoadMore,
  onDeleteMessage,
  onPreviewImage,
  quickReplies = [],
  onQuickSend = null,
  offlineNotice = null,
  compact = false,
  t,
}) {
  const containerRef = useRef(null);

  useEffect(() => {
    if (shouldScrollBottomRef?.current && containerRef.current) {
      containerRef.current.scrollTop = containerRef.current.scrollHeight;
    }
  }, [messages, shouldScrollBottomRef]);

  const handleDeleteClick = async (msgId) => {
    if (!onDeleteMessage) return;
    if (!(await showConfirm(t.deleteMsgConfirm, { danger: true }))) return;
    onDeleteMessage(msgId);
  };

  return (
    <div
      className={`cw-messages ${compact ? "is-compact" : ""}`}
      ref={containerRef}
    >
      {offlineNotice && (
        <div className="cw-offline-banner">
          <Info size={14} />
          <span>{offlineNotice}</span>
        </div>
      )}

      {hasMore && (
        <div className="cw-load-more-wrap">
          <button
            type="button"
            className="cw-load-more-btn"
            onClick={() => onLoadMore && onLoadMore(containerRef.current)}
            disabled={isLoadingMore}
          >
            {isLoadingMore ? (
              <Loader2 size={14} className="cw-spin" />
            ) : (
              <ChevronUp size={14} />
            )}
            <span>{t.loadMore}</span>
          </button>
        </div>
      )}

      {isLoadingMsgs ? (
        <div className="cw-msgs-empty">
          <Loader2 size={26} className="cw-spin text-primary" />
        </div>
      ) : messages.length === 0 ? (
        <div className="cw-msgs-empty">
          {!compact && selectedPeer ? (
            <div
              key={selectedPeer.id || selectedPeer.email || "peer"}
              className="cw-empty-card"
            >
              <div className="cw-empty-card-top">
                <div className="cw-empty-avatar-wrap">
                  <ChatAvatar
                    user={selectedPeer}
                    size="lg"
                    isOnline={isPeerOnline}
                  />
                </div>
                <div className="cw-empty-card-intro">
                  <div className="cw-empty-script">{t.emptyWelcomeEyebrow}</div>
                  <h3>
                    {t.emptyWelcomeHeading(getDisplayName(selectedPeer))}
                  </h3>
                  {peerMeta && (
                    <span className="cw-empty-role-pill">{peerMeta}</span>
                  )}
                </div>
              </div>

              <div className="cw-empty-card-body">
                <p className="cw-empty-sub">{t.emptyWelcomeSub}</p>

                {isGuest && onLoginClick && (
                  <button
                    type="button"
                    className="cw-empty-login-btn"
                    onClick={onLoginClick}
                  >
                    <LogIn size={15} />
                    <span>{t.emptyLoginCta}</span>
                  </button>
                )}

                {quickReplies.length > 0 && onQuickSend && (
                  <div className="cw-empty-quick-wrap is-card-grid">
                    <div className="cw-empty-quick-title">
                      {t.emptyQuickTitle}
                    </div>
                    <div className="cw-empty-quick-grid">
                      {quickReplies.map((qr, idx) => (
                        <button
                          key={idx}
                          type="button"
                          className="cw-empty-quick-btn"
                          onClick={() => onQuickSend(qr)}
                        >
                          <span>{qr}</span>
                          <Send size={13} />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="cw-empty-trust-note">
                  <ShieldCheck size={14} />
                  <span>{t.emptyPrivacyNote}</span>
                </div>
              </div>
            </div>
          ) : (
            <>
              <div className="cw-empty-icon">
                <MessageCircle size={26} />
              </div>
              <p className="cw-empty-desc">{t.noMessagesYet}</p>
              {quickReplies.length > 0 && onQuickSend && (
                <div className="cw-empty-quick-wrap">
                  <div className="cw-empty-quick-title">
                    {t.emptyQuickTitle}
                  </div>
                  <div className="cw-empty-quick-list">
                    {quickReplies.map((qr, idx) => (
                      <button
                        key={idx}
                        type="button"
                        className="cw-empty-quick-btn"
                        onClick={() => onQuickSend(qr)}
                      >
                        <span>{qr}</span>
                        <Send size={13} />
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      ) : (
        messages.map((item, idx) => {
          const isSent =
            currentUserId && Number(item.sender?.id) === Number(currentUserId);
          const curDate = item.createdAt
            ? dayjs(item.createdAt).format("YYYY-MM-DD")
            : "";
          const prevDate =
            idx > 0 && messages[idx - 1].createdAt
              ? dayjs(messages[idx - 1].createdAt).format("YYYY-MM-DD")
              : "";
          const showDateDivider = curDate && curDate !== prevDate;
          const isImg =
            item.file_url && item.file_type && item.file_type.startsWith("image");

          return (
            <React.Fragment key={item.id || idx}>
              {showDateDivider && (
                <div className="cw-date-divider">
                  <span>{formatDateGroup(item.createdAt, t)}</span>
                </div>
              )}

              <div className={`cw-msg-row ${isSent ? "is-sent" : "is-recv"}`}>
                {!isSent && <ChatAvatar user={item.sender} size="sm" />}

                <div className="cw-msg-col">
                  <div
                    className={`cw-bubble ${isSent ? "is-sent" : "is-recv"} ${
                      item.file_url && !item.msg ? "is-media-only" : ""
                    }`}
                  >
                    {item.msg && (
                      <div className="cw-bubble-text">{item.msg}</div>
                    )}

                    {item.file_url && (
                      <div className="cw-bubble-media">
                        {isImg ? (
                          <img
                            src={item.file_url}
                            alt={item.file_name || "image"}
                            className="cw-img-thumb"
                            title={t.clickToZoom}
                            onClick={() =>
                              onPreviewImage && onPreviewImage(item.file_url)
                            }
                          />
                        ) : (
                          <a
                            href={item.file_url}
                            download={item.file_name || true}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="cw-file-link"
                          >
                            <FileText size={16} />
                            <span>{item.file_name || t.downloadFile}</span>
                            <Download size={14} />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  <div className="cw-msg-meta">
                    <span>
                      {item.createdAt
                        ? dayjs(item.createdAt).format("HH:mm")
                        : ""}
                    </span>
                    {isSent && onDeleteMessage && (
                      <button
                        type="button"
                        className="cw-del-btn"
                        onClick={() => handleDeleteClick(item.id)}
                        title={t.deleteMsgTitle}
                      >
                        <Trash2 size={12} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </React.Fragment>
          );
        })
      )}
    </div>
  );
}
